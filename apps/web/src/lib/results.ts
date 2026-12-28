import {
  EXTERNAL_BOOKINGS_UNCOUNTED,
  countFunnel,
  funnelReport,
  periodReport,
  share,
  weeklyActivity,
  type CtaKind,
  type DatedFunnelRow,
  type FunnelStage,
  type ResultPeriod,
  type Share,
  type WeeklyStage,
} from "@le/shared";
import type { FunnelData } from "./funnel-data";
import { formatDate } from "./format";
import { toCsv, type CsvCell } from "./csv";

/** What each week's figure is called, on the chart and in the file. */
export const WEEKLY_LABELS: Record<WeeklyStage, string> = {
  invited: "Invited",
  accepted: "Accepted",
  replied: "Replied",
  meetings: "Meetings booked",
};

export const COHORT_EXPLAINED =
  "These rates follow the people invited in the period and count what they have done since, on whatever day. People invited recently are still answering, so the newest rates usually rise.";

export const WEEKLY_EXPLAINED =
  "Each bar is seven full days, ending now, and counts what happened in those days, whenever the person was invited. So a week can hold more acceptances than invitations.";

export const POSITIVE_EXPLAINED =
  "A positive reply is one Nora read as interest in your offer. Somebody who goes on to book a meeting still counts. Somebody who later says no or opts out does not.";

/** "20% of the 40 who replied", or why there is no percentage yet. */
export function describeShare(s: Share, who: string): string {
  if (s.value === null) {
    return `Too few to judge, out of ${s.denominator.toLocaleString()} ${who}`;
  }
  return `${Math.round(s.value * 100)}% of the ${s.denominator.toLocaleString()} ${who}`;
}

export interface StrategyFunnel {
  rows: DatedFunnelRow[];
  goals: Set<CtaKind>;
  name: string;
}

/**
 * The funnel's rows grouped by the strategy each campaign was built from. A
 * fit score means nothing without the strategy it was scored against, and
 * neither does a funnel.
 */
export function groupByStrategy(
  funnel: Pick<FunnelData, "campaigns" | "rowsByCampaign">,
  profiles: readonly { id: string; name: string }[],
): Map<string, StrategyFunnel> {
  const profileName = new Map(profiles.map((p) => [p.id, p.name]));
  const byStrategy = new Map<string, StrategyFunnel>();
  for (const campaign of funnel.campaigns) {
    const key = campaign.customer_profile_id ?? "none";
    const entry = byStrategy.get(key) ?? {
      rows: [],
      goals: new Set<CtaKind>(),
      name: key === "none" ? "No strategy" : profileName.get(key) ?? "Unnamed strategy",
    };
    // Not a spread: a campaign can hold more rows than a call takes arguments.
    for (const row of funnel.rowsByCampaign.get(campaign.id) ?? []) entry.rows.push(row);
    entry.goals.add(campaign.cta_kind);
    byStrategy.set(key, entry);
  }
  return byStrategy;
}

/**
 * The figures on Results as a file.
 *
 * One row per figure, each carrying what it is out of and how it was counted,
 * so a rate pasted into somebody else's sheet still says what it means. Takes
 * a funnel already scoped to the viewer: it never decides who may see what.
 */
export function resultsCsv({
  funnel,
  profiles,
  days,
  now,
  ownBookingLink,
  wholeTeam,
}: {
  funnel: FunnelData;
  profiles: readonly { id: string; name: string }[];
  days: ResultPeriod;
  now: number;
  ownBookingLink: boolean;
  wholeTeam: boolean;
}): string {
  const DAY = 86_400_000;
  const report = funnelReport(funnel.rows, funnel.goals, now);
  const period = periodReport(funnel.rows, days, now);
  const activity = weeklyActivity(funnel.rows, days, now);
  const hasMeetings = report.stages.some((stage) => stage.key === "meetings");
  const day = (at: number) => new Date(at).toISOString().slice(0, 10);

  const out: CsvCell[][] = [
    ["Section", "Name", "From", "To", "Figure", "Count", "Out of", "Rate", "How it is counted"],
  ];
  const note = (text: string) => out.push(["Note", "", "", "", "", "", "", "", text]);

  note(`Made ${formatDate(new Date(now))}. Dates are UTC.`);
  note(wholeTeam ? "Every campaign in the workspace." : "Your own campaigns only.");
  note(COHORT_EXPLAINED);
  note(POSITIVE_EXPLAINED);
  if (hasMeetings && ownBookingLink) note(EXTERNAL_BOOKINGS_UNCOUNTED);
  if (funnel.truncated) {
    note("There are more prospects than this file reads in one go, so these totals are a floor rather than the whole picture.");
  }

  const stageRows = (
    section: string,
    name: string,
    from: string,
    to: string,
    counts: ReturnType<typeof countFunnel>,
    stages: readonly FunnelStage[],
    how: string,
  ) => {
    const outOf: Partial<Record<FunnelStage["key"], [Share, string]>> = {
      accepted: [share(counts.accepted, counts.invited), "Rate is out of people invited."],
      replied: [share(counts.replied, counts.accepted), "Rate is out of people who accepted."],
      positive: [share(counts.positive, counts.replied), "Rate is out of people who replied."],
    };
    for (const stage of stages) {
      const [of, says] = outOf[stage.key] ?? [null, ""];
      out.push([
        section,
        name,
        from,
        to,
        stage.key === "positive" ? "Positive replies" : stage.label,
        counts[stage.key],
        of ? of.denominator : "",
        of ? (of.value === null ? "Too few to judge" : `${Math.round(of.value * 100)}%`) : "",
        [how, says].filter(Boolean).join(" "),
      ]);
    }
  };

  const invitedThen = "People invited between these dates, and what they have done since.";
  const start = now - days * DAY;
  stageRows("Period", `Last ${days} days`, day(start), day(now), period.current.counts, report.stages, invitedThen);
  stageRows("Period", `The ${days} days before`, day(start - days * DAY), day(start), period.previous.counts, report.stages, invitedThen);

  for (const week of activity.weeks) {
    for (const [stage, figure] of Object.entries(WEEKLY_LABELS) as [WeeklyStage, string][]) {
      if (stage === "meetings" && !hasMeetings) continue;
      out.push([
        "Week by week",
        `Week to ${day(week.to)}`,
        day(week.from),
        day(week.to),
        figure,
        week.counts[stage],
        "",
        "",
        "What happened in this week, whenever the person was invited.",
      ]);
    }
  }

  const ever = "Everything since the first invitation.";
  stageRows("All time", "All campaigns", "", "", report.counts, report.stages, ever);
  const stagesOf = (goals: ReadonlySet<CtaKind>) => funnelReport([], [...goals], now).stages;
  for (const entry of groupByStrategy(funnel, profiles).values()) {
    stageRows("By strategy", entry.name, "", "", countFunnel(entry.rows), stagesOf(entry.goals), ever);
  }
  for (const campaign of funnel.campaigns) {
    stageRows(
      "By campaign",
      campaign.name,
      "",
      "",
      countFunnel(funnel.rowsByCampaign.get(campaign.id) ?? []),
      stagesOf(new Set([campaign.cta_kind])),
      ever,
    );
  }

  return toCsv(out);
}
