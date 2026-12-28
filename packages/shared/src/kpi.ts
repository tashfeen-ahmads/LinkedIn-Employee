import {
  FUNNEL_STAGES,
  MIN_FOR_RATE,
  RATE_TARGETS,
  countFunnel,
  stagesFor,
  type FunnelRow,
  type FunnelStage,
} from "./funnel.js";
import type { CtaKind } from "./cta.js";

/**
 * What a dashboard is allowed to claim.
 *
 * Three rules, each of which this product got wrong on a screen somebody read:
 *
 *  1. A stage nobody in this workspace can reach is not shown. Rule 29 makes
 *     that true per campaign (`stagesFor`); a workspace runs several campaigns
 *     with different goals, so its stage list is the union of theirs. A
 *     workspace whose every campaign sends a link reported "Meetings 0" for
 *     ever, which reads as failure and is in fact the campaign working.
 *  2. A rate below `MIN_FOR_RATE` is not a rate. `funnelRates` has said so
 *     since the first week and the overview reimplemented it with
 *     `denominator === 0`, so three invitations and no acceptance rendered
 *     "0.0%" against a 30% target — a rep's first morning reported as a
 *     failing account.
 *  3. A total says nothing about now. Lifetime counts only ever go up, so a
 *     campaign that stopped sending a fortnight ago and one sending today are
 *     the same five numbers.
 */

/** The stages worth showing a workspace, given what its campaigns ask for. */
export function stagesForGoals(goals: readonly CtaKind[]): readonly FunnelStage[] {
  // No campaigns at all: show the full funnel. An empty dashboard is a preview
  // of what this will say, and cutting it to the stages of nothing would
  // rearrange itself the moment somebody built their first campaign.
  if (goals.length === 0) return FUNNEL_STAGES;
  const keys = new Set<FunnelStage["key"]>();
  for (const goal of goals) for (const stage of stagesFor(goal)) keys.add(stage.key);
  // Filtered from the canonical list rather than accumulated, so the order is
  // the funnel's own order however the goals arrived.
  return FUNNEL_STAGES.filter((stage) => keys.has(stage.key));
}

export type RateVerdict = "too-early" | "on-target" | "below";

export interface Rate {
  value: number | null;
  verdict: RateVerdict;
  numerator: number;
  denominator: number;
  target: number;
}

/**
 * One reading of "how is this rate doing", used by every rate on every screen.
 *
 * `too-early` is a third state and not a styling of `below`: a rep with four
 * invitations out has not failed, and the difference is the whole reason
 * `MIN_FOR_RATE` exists.
 */
export function rate(numerator: number, denominator: number, target: number): Rate {
  if (denominator < MIN_FOR_RATE) {
    return { value: null, verdict: "too-early", numerator, denominator, target };
  }
  const value = numerator / denominator;
  return {
    value,
    verdict: value >= target ? "on-target" : "below",
    numerator,
    denominator,
    target,
  };
}

/** A share with no target to be judged against: `rate` without the verdict. */
export interface Share {
  /** Null under `MIN_FOR_RATE`: too few to judge, on every screen and in the file. */
  value: number | null;
  numerator: number;
  denominator: number;
}

export function share(numerator: number, denominator: number): Share {
  return {
    value: denominator < MIN_FOR_RATE ? null : numerator / denominator,
    numerator,
    denominator,
  };
}

/** A row with the timestamps needed to place it in time. */
export interface DatedFunnelRow extends FunnelRow {
  invited_at?: string | null;
  /** On a `meeting_booked` row, when it was booked: every writer stamps both. */
  closed_at?: string | null;
}

/**
 * Invitations sent in a window, and in the window before it.
 *
 * Only invitations: an acceptance can land weeks after the invitation that
 * earned it, so attributing it to the week it arrived would credit a week that
 * sent nothing. "Did we send this week" is the question a silent system needs
 * answered, and it is answerable exactly.
 */
export interface Momentum {
  current: number;
  previous: number;
  /** Null when the previous window sent nothing: there is no change from zero. */
  change: number | null;
}

export function momentum(rows: readonly DatedFunnelRow[], now: number, windowMs: number): Momentum {
  const start = now - windowMs;
  const previousStart = start - windowMs;
  let current = 0;
  let previous = 0;

  for (const row of rows) {
    if (!row.invited_at) continue;
    const at = new Date(row.invited_at).getTime();
    if (!Number.isFinite(at)) continue;
    // Half-open on both ends, so a row on the boundary is counted once.
    if (at >= start && at <= now) current += 1;
    else if (at >= previousStart && at < start) previous += 1;
  }

  return { current, previous, change: previous === 0 ? null : (current - previous) / previous };
}

export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Everything one funnel panel needs, computed once. */
export interface FunnelReport {
  stages: readonly FunnelStage[];
  counts: ReturnType<typeof countFunnel>;
  acceptance: Rate;
  reply: Rate;
  /** Positive replies out of everybody who replied. */
  positive: Share;
  momentum: Momentum;
}

export function funnelReport(
  rows: readonly DatedFunnelRow[],
  goals: readonly CtaKind[],
  now: number = Date.now(),
): FunnelReport {
  const counts = countFunnel(rows);
  return {
    stages: stagesForGoals(goals),
    counts,
    // The targets live in one place; a screen that wrote its own would be a
    // second reading of the number the first one is judged against.
    acceptance: rate(counts.accepted, counts.invited, RATE_TARGETS.acceptance),
    reply: rate(counts.replied, counts.accepted, RATE_TARGETS.reply),
    positive: share(counts.positive, counts.replied),
    momentum: momentum(rows, now, WEEK_MS),
  };
}


/** One day's sending, for the trend line. */
export interface DailyPoint {
  date: string;
  value: number;
}

/**
 * Invitations per day over a window, including the days nothing went out.
 *
 * The zero days are the point. Dropping them would join Friday to Monday with
 * a straight line and draw a weekend that looks like steady sending — and the
 * question this chart exists to answer is exactly "did anything leave
 * yesterday".
 */
export function dailySends(
  rows: readonly DatedFunnelRow[],
  now: number,
  days = 30,
): DailyPoint[] {
  const byDay = new Map<string, number>();
  for (let i = days - 1; i >= 0; i -= 1) {
    byDay.set(new Date(now - i * 86_400_000).toISOString().slice(0, 10), 0);
  }

  for (const row of rows) {
    if (!row.invited_at) continue;
    const at = new Date(row.invited_at).getTime();
    if (!Number.isFinite(at)) continue;
    const key = new Date(at).toISOString().slice(0, 10);
    // Only days inside the window: a prospect invited last year must not
    // create a bucket outside it.
    if (byDay.has(key)) byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }

  return [...byDay.entries()].map(([date, value]) => ({ date, value }));
}

/** The periods Results offers, in days. */
export const RESULT_PERIODS = [7, 30, 90] as const;
export type ResultPeriod = (typeof RESULT_PERIODS)[number];

/** What a URL asked for, or 30 days when it asked for nothing we offer. */
export function resultPeriod(value: unknown): ResultPeriod {
  return RESULT_PERIODS.find((days) => String(days) === value) ?? 30;
}

const DAY_MS = 86_400_000;

/** Epoch ms of a stored timestamp, or null when there is none we can read. */
function instant(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const at = new Date(iso).getTime();
  return Number.isFinite(at) ? at : null;
}

/**
 * The people invited in one window, and everything they have done since.
 *
 * A cohort: every figure is about the same people, so a rate can never pass
 * 100% and an acceptance is credited to the invitation that earned it, on
 * whichever day it came. `countFunnel` does the counting, so a stage means
 * here what it means in the funnel.
 */
export interface Cohort {
  counts: ReturnType<typeof countFunnel>;
  acceptance: Share;
  reply: Share;
  positive: Share;
}

function cohort(rows: readonly DatedFunnelRow[], isIn: (at: number) => boolean): Cohort {
  const counts = countFunnel(
    rows.filter((row) => {
      const at = instant(row.invited_at);
      return at !== null && isIn(at);
    }),
  );
  return {
    counts,
    acceptance: share(counts.accepted, counts.invited),
    reply: share(counts.replied, counts.accepted),
    positive: share(counts.positive, counts.replied),
  };
}

/**
 * This period's cohort beside the one before it.
 *
 * The window rolls back from now with the same bounds as `momentum`, so
 * "invited in the last 7 days" is one number wherever it is printed.
 */
export interface PeriodReport {
  days: ResultPeriod;
  current: Cohort;
  previous: Cohort;
}

export function periodReport(
  rows: readonly DatedFunnelRow[],
  days: ResultPeriod,
  now: number,
): PeriodReport {
  const start = now - days * DAY_MS;
  const previousStart = start - days * DAY_MS;
  return {
    days,
    current: cohort(rows, (at) => at >= start && at <= now),
    previous: cohort(rows, (at) => at >= previousStart && at < start),
  };
}

export const WEEKLY_STAGES = ["invited", "accepted", "replied", "meetings"] as const;
export type WeeklyStage = (typeof WEEKLY_STAGES)[number];

/** When a row reached a stage, or null when it did not or nobody recorded it. */
function reachedAt(row: DatedFunnelRow, stage: WeeklyStage): number | null {
  if (stage === "invited") return instant(row.invited_at);
  if (stage === "accepted") return instant(row.accepted_at);
  if (stage === "replied") return instant(row.replied_at);
  // `closed_at` is also when a row ended for any other reason, so it is a
  // booking date only on a booked row.
  return row.status === "meeting_booked" ? instant(row.closed_at) : null;
}

export interface ActivityWeek {
  /** Epoch ms. The first instant of the week, and the first after it. */
  from: number;
  to: number;
  counts: Record<WeeklyStage, number>;
}

export interface WeeklyActivity {
  /** Oldest first. A week with nothing in it is here, at zero. */
  weeks: ActivityWeek[];
  /** Reached the stage, but with no date to place it in a week. */
  undated: Record<WeeklyStage, number>;
}

/**
 * What happened in each week, by the date it happened.
 *
 * The other reading of the same rows: an acceptance is counted in the week it
 * arrived, whoever it came from. Never divide one of these by another; the
 * people are not the same people.
 *
 * Weeks are seven full days rolling back from now, as `momentum` counts them,
 * so the newest is comparable with the rest instead of starting again at zero
 * every Monday. At least four are returned, because one bar is not a
 * direction.
 */
export function weeklyActivity(
  rows: readonly DatedFunnelRow[],
  days: ResultPeriod,
  now: number,
): WeeklyActivity {
  const none = (): Record<WeeklyStage, number> => ({ invited: 0, accepted: 0, replied: 0, meetings: 0 });
  const span = Math.max(4, Math.ceil(days / 7));
  const weeks: ActivityWeek[] = Array.from({ length: span }, (_, i) => ({
    from: now - (span - i) * WEEK_MS,
    to: now - (span - i - 1) * WEEK_MS,
    counts: none(),
  }));
  const undated = none();

  for (const row of rows) {
    const reached = countFunnel([row]);
    for (const stage of WEEKLY_STAGES) {
      if (!reached[stage]) continue;
      const at = reachedAt(row, stage);
      if (at === null) {
        undated[stage] += 1;
        continue;
      }
      // Half-open, except that the newest week includes this very instant.
      const week = weeks.find((w) => at >= w.from && (at < w.to || (at === now && w.to === now)));
      if (week) week.counts[stage] += 1;
    }
  }

  return { weeks, undated };
}
