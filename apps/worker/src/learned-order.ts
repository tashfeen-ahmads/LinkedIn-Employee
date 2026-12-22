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

/** Learning is never worth holding the pacing loop for longer than this. */
export const LEARN_DEADLINE_MS = 20_000;

interface SentRow {
  prospect_id: string;
  campaign_id: string;
  /** Never null in what is read: the query asks for invitations before a date. */
  invited_at: string | null;
  accepted_at: string | null;
  replied_at: string | null;
}

/** A reply is an acceptance whether or not the acceptance was ever seen. */
const answered = (row: SentRow): string | null => row.accepted_at ?? row.replied_at;

/**
 * The invitations whose outcome could be seen. A disconnected account stops
 * reporting acceptances, so what it sent in its last week or later reads as
 * refused when nobody knows: those are left out, by the last answer it had.
 */
export function visibleOutcomes(rows: SentRow[], blindAccountOf: Map<string, string>): SentRow[] {
  const lastSeen = new Map<string, number>();
  for (const row of rows) {
    const account = blindAccountOf.get(row.campaign_id);
    const at = answered(row);
    if (account && at) lastSeen.set(account, Math.max(lastSeen.get(account) ?? 0, Date.parse(at)));
  }
  return rows.filter((row) => {
    const account = blindAccountOf.get(row.campaign_id);
    return !account || Date.parse(row.invited_at ?? "") < (lastSeen.get(account) ?? 0) - OUTCOME_AFTER_MS;
  });
}

async function learn(db: Db, now: Date): Promise<LearnedOrder | null> {
  const before = new Date(now.getTime() - OUTCOME_AFTER_MS).toISOString();
  const [sent, people, campaigns, accounts] = await Promise.all([
    fetchAllRows<SentRow>((from, to) =>
      db
        .from("campaign_prospects")
        .select("id, prospect_id, campaign_id, invited_at, accepted_at, replied_at")
        .lt("invited_at", before)
        .order("id")
        .range(from, to),
    ),
    // Only people somebody has written to: the rest have no outcome.
    fetchAllRows<ProspectRow>((from, to) =>
      db.from("prospects").select(COLUMNS).not("last_contacted_at", "is", null).order("id").range(from, to),
    ),
    fetchAllRows<{ id: string; linkedin_account_id: string | null }>((from, to) =>
      db.from("campaigns").select("id, linkedin_account_id").order("id").range(from, to),
    ),
    fetchAllRows<{ id: string; status: string }>((from, to) =>
      db.from("linkedin_accounts").select("id, status").order("id").range(from, to),
    ),
  ]);
  if (sent.truncated || people.truncated) {
    console.warn("[learned-order] too many rows to read them all; learning from part of the history");
  }
  const active = new Set(accounts.rows.filter((a) => a.status === "active").map((a) => a.id));
  const blind = new Map<string, string>();
  for (const c of campaigns.rows) {
    if (c.linkedin_account_id && !active.has(c.linkedin_account_id)) blind.set(c.id, c.linkedin_account_id);
  }
  const byId = new Map(people.rows.map((p) => [p.id, p]));
  return learnOrder(
    visibleOutcomes(sent.rows, blind).flatMap((row) => {
      const person = byId.get(row.prospect_id);
      return person ? [{ ...toFeatures(person), campaignId: row.campaign_id, accepted: Boolean(answered(row)) }] : [];
    }),
  );
}

/**
 * What outcomes teach, from memory for a day. Only rates per kind of profile
 * are kept: no name, no text and nothing that says whose prospect it was.
 */
export async function readLearnedOrder(
  db: Db,
  now: Date,
  deadlineMs: number = LEARN_DEADLINE_MS,
): Promise<LearnedOrder | null> {
  const held = cache.get(db);
  if (held && held.until > now.getTime()) return held.learned;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const learned = await Promise.race([
      learn(db, now),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`no answer in ${deadlineMs} ms`)), deadlineMs);
      }),
    ]);
    cache.set(db, { until: now.getTime() + RELEARN_EVERY_MS, learned });
    console.log(
      learned
        ? `[learned-order] ${learned.outcomes} outcomes: ${[...learned.lift].map(([c, l]) => `${c}=${l.toFixed(2)}`).join(" ")}`
        : "[learned-order] too few outcomes; queues stay oldest first",
    );
    return learned;
  } catch (error) {
    console.error("[learned-order] could not read outcomes; keeping what was known", error);
    cache.set(db, { until: now.getTime() + RELEARN_AFTER_FAILURE_MS, learned: held?.learned ?? null });
    return held?.learned ?? null;
  } finally {
    clearTimeout(timer);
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
  random: () => number = Math.random,
): Promise<T[]> {
  // Everybody goes today, so there is nothing to choose.
  if (rows.length <= places) return rows;
  try {
    const learned = await readLearnedOrder(db, now);
    if (!learned) return rows;
    const { data, error } = await db
      .from("prospects")
      .select(COLUMNS)
      .in("id", rows.map((r) => r.prospect_id));
    if (error || !data) return rows;
    const byId = new Map((data as ProspectRow[]).map((p) => [p.id, toFeatures(p)]));
    return orderQueue(rows, (row) => byId.get(row.prospect_id), learned, random);
  } catch (error) {
    console.error("[learned-order] could not order a queue; it goes oldest first", error);
    return rows;
  }
}
