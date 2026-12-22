import { fetchAllRows, type Db } from "@le/db";
import { learnOrder, orderQueue, type LearnedOrder, type OrderFeatures } from "@le/shared";

/** Outcomes arrive a few dozen a day, so what they teach is re-read once a day. */
export const RELEARN_EVERY_MS = 24 * 60 * 60_000;
/** After a failed read, so a database fault is not asked about on every tick. */
export const RELEARN_AFTER_FAILURE_MS = 60 * 60_000;
/** An invitation younger than this may still be accepted, so it teaches nothing yet. */
export const OUTCOME_AFTER_MS = 7 * 24 * 60 * 60_000;
/** How many waiting people are read to choose from: a tick's few places need a real choice. */
export const ORDER_POOL = 150;

interface ProspectRow {
  id: string;
  headline: string | null;
  about: string | null;
  company: string | null;
  fit_score: number | null;
}

const COLUMNS = "id, headline, about, company, fit_score";
const toFeatures = (p: ProspectRow): OrderFeatures => ({
  headline: p.headline,
  about: p.about,
  company: p.company,
  fitScore: p.fit_score,
});

/** Per database, so one test's outcomes never order another's queue. */
const cache = new WeakMap<object, { until: number; learned: LearnedOrder | null }>();

/**
 * What outcomes teach, from memory for a day. Only rates per kind of profile
 * are kept: no name, no text and nothing that says whose prospect it was.
 */
export async function readLearnedOrder(db: Db, now: Date): Promise<LearnedOrder | null> {
  const held = cache.get(db);
  if (held && held.until > now.getTime()) return held.learned;
  try {
    const before = new Date(now.getTime() - OUTCOME_AFTER_MS).toISOString();
    const [sent, people] = await Promise.all([
      fetchAllRows<{ prospect_id: string; campaign_id: string; accepted_at: string | null }>((from, to) =>
        db
          .from("campaign_prospects")
          .select("id, prospect_id, campaign_id, accepted_at")
          .lt("invited_at", before)
          .order("id")
          .range(from, to),
      ),
      fetchAllRows<ProspectRow>((from, to) => db.from("prospects").select(COLUMNS).order("id").range(from, to)),
    ]);
    const byId = new Map(people.rows.map((p) => [p.id, p]));
    const learned = learnOrder(
      sent.rows.flatMap((row) => {
        const person = byId.get(row.prospect_id);
        return person
          ? [{ ...toFeatures(person), campaignId: row.campaign_id, accepted: row.accepted_at !== null }]
          : [];
      }),
    );
    cache.set(db, { until: now.getTime() + RELEARN_EVERY_MS, learned });
    console.log(
      learned
        ? `[learned-order] ${learned.outcomes} outcomes: ${[...learned.lift].map(([c, l]) => `${c}=${l.toFixed(2)}`).join(" ")}`
        : "[learned-order] too few outcomes; queues stay oldest first",
    );
    return learned;
  } catch (error) {
    console.error("[learned-order] could not read outcomes; queues stay oldest first", error);
    cache.set(db, { until: now.getTime() + RELEARN_AFTER_FAILURE_MS, learned: held?.learned ?? null });
    return held?.learned ?? null;
  }
}

/**
 * `rows` (oldest first) in the order they should go out (rule 81). It never
 * throws and never loses anybody: sending in the old order is always better
 * than a pacing run that fails.
 */
export async function inLearnedOrder<T extends { prospect_id: string }>(
  db: Db,
  rows: T[],
  places: number,
  now: Date,
): Promise<T[]> {
  // Everybody goes today, so there is nothing to choose.
  if (rows.length <= places) return rows;
  const learned = await readLearnedOrder(db, now);
  if (!learned) return rows;
  const { data, error } = await db
    .from("prospects")
    .select(COLUMNS)
    .in("id", rows.map((r) => r.prospect_id));
  if (error || !data) return rows;
  const byId = new Map((data as ProspectRow[]).map((p) => [p.id, toFeatures(p)]));
  return orderQueue(rows, (row) => byId.get(row.prospect_id), learned);
}
