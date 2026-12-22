/**
 * Who is contacted next, learned from who answered (rule 81).
 *
 * Every invitation ever sent has an outcome, and until 22 Dec 2026 nothing
 * read them: a queue went out oldest first. Trained on invitations before
 * 14 Nov and tested on the 1,451 sent after it and before 3 Dec, the thirds it
 * ranks first, second and last were accepted 26.1%, 22.6% and 18.8% of the
 * time, and replied at 6.5%, 3.7% and 2.5%.
 *
 * Deliberately small: a handful of cells counted and shrunk, not a model
 * nobody can read. It orders people the rep already approved and never adds,
 * drops or rescores anybody.
 */

/** What is known about a person before they are contacted. */
export interface OrderFeatures {
  headline: string | null;
  about: string | null;
  company: string | null;
  fitScore: number | null;
}

export interface OutcomeRow extends OrderFeatures {
  campaignId: string;
  accepted: boolean;
}

export interface LearnedOrder {
  /** Acceptance against the campaign's own rate, per cell. 1 is no difference. */
  lift: Map<string, number>;
  outcomes: number;
}

/** Fewer outcomes than this and the queue stays oldest first. */
export const MIN_OUTCOMES_TO_LEARN = 500;
/** A campaign's own rate is noise below this many answered-or-not invitations. */
export const MIN_CAMPAIGN_OUTCOMES = 30;
/** Expected acceptances of "no difference" added to every cell, so a thin one stays near 1. */
export const LIFT_PRIOR = 10;
/**
 * One place in this many goes to whoever has waited longest. It keeps a
 * low-ranked person from waiting for ever, and keeps outcomes arriving for the
 * cells ranked last, without which a wrong lesson could never be unlearned.
 *
 * A chance per place, not a count: a run of the loop often has one to three
 * places, and a count that starts again each run never reaches the fourth.
 */
export const OLDEST_EVERY = 4;

/** Null when the row holds nothing to judge: a missing headline is not a short one. */
export function orderCell(row: OrderFeatures): string | null {
  const headline = row.headline?.trim();
  if (!headline || row.fitScore === null) return null;
  const length = headline.length < 50 ? "short" : headline.length < 110 ? "medium" : "long";
  return [
    length,
    (row.about?.trim().length ?? 0) >= 80 ? "about" : "-",
    row.company?.trim() ? "company" : "-",
    // Read, not assumed: the 90+ band is accepted less than the rest.
    row.fitScore >= 90 ? "fit90" : "-",
  ].join("|");
}

/**
 * Lift per cell, each invitation compared with its own campaign's rate, so a
 * campaign that converts well does not lend its rate to whoever was in it.
 * Null when there is too little to learn from.
 */
export function learnOrder(rows: readonly OutcomeRow[]): LearnedOrder | null {
  const campaigns = new Map<string, { n: number; accepted: number }>();
  for (const row of rows) {
    const c = campaigns.get(row.campaignId) ?? { n: 0, accepted: 0 };
    c.n += 1;
    if (row.accepted) c.accepted += 1;
    campaigns.set(row.campaignId, c);
  }
  const cells = new Map<string, { accepted: number; expected: number }>();
  let outcomes = 0;
  for (const row of rows) {
    const campaign = campaigns.get(row.campaignId)!;
    const cell = orderCell(row);
    if (!cell || campaign.n < MIN_CAMPAIGN_OUTCOMES) continue;
    const seen = cells.get(cell) ?? { accepted: 0, expected: 0 };
    seen.expected += campaign.accepted / campaign.n;
    if (row.accepted) seen.accepted += 1;
    cells.set(cell, seen);
    outcomes += 1;
  }
  if (outcomes < MIN_OUTCOMES_TO_LEARN) return null;
  const lift = new Map<string, number>();
  for (const [cell, s] of cells) lift.set(cell, (s.accepted + LIFT_PRIOR) / (s.expected + LIFT_PRIOR));
  return { lift, outcomes };
}

/**
 * The queue in the order it should go out. `rows` arrives oldest first, and
 * with nothing learned it leaves the same way. Never adds or drops a row.
 */
export function orderQueue<T>(
  rows: readonly T[],
  featuresOf: (row: T) => OrderFeatures | undefined,
  learned: LearnedOrder | null,
  random: () => number = Math.random,
): T[] {
  if (!learned) return [...rows];
  const liftOf = (row: T): number => {
    const features = featuresOf(row);
    const cell = features ? orderCell(features) : null;
    return (cell ? learned.lift.get(cell) : undefined) ?? 1;
  };
  // Array.prototype.sort is stable, so equals stay oldest first.
  const ranked = rows.map((row, at) => ({ at, lift: liftOf(row) })).sort((a, b) => b.lift - a.lift);
  const taken = new Set<number>();
  const out: T[] = [];
  let oldest = 0;
  let best = 0;
  while (out.length < rows.length) {
    const oldestTurn = random() < 1 / OLDEST_EVERY;
    if (oldestTurn) {
      while (taken.has(oldest)) oldest += 1;
      taken.add(oldest);
      out.push(rows[oldest]!);
    } else {
      while (taken.has(ranked[best]!.at)) best += 1;
      const at = ranked[best]!.at;
      taken.add(at);
      out.push(rows[at]!);
    }
  }
  return out;
}
