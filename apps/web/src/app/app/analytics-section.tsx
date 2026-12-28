import Link from "next/link";
import type { ReactNode } from "react";
import {
  CLICKS_ARE_INVISIBLE,
  CTA_DEFINITIONS,
  EXTERNAL_BOOKINGS_UNCOUNTED,
  MIN_FOR_RATE,
  RATE_TARGETS,
  countFunnel,
  dailySends,
  funnelReport,
  periodReport,
  rate,
  share,
  stagesForGoals,
  weeklyActivity,
  type FunnelReport,
  type Rate,
  type ResultPeriod,
  type Share,
} from "@le/shared";
import { requireSession } from "@/lib/workspace";
import { createClient } from "@/lib/supabase-server";
import { readFunnelData } from "@/lib/funnel-data";
import { workspaceUsesOwnBookingLink } from "@/lib/booking-link";
import { canSeeTeamFunnel, scopeFunnel } from "@/lib/funnel-scope";
import { groupByStrategy } from "@/lib/results";
import { PeriodSection } from "./period-section";
import { Section, Empty } from "@/components/page";
import { FunnelChart, RankedBars, Sparkline, TrendChart, type SeriesPoint } from "@/components/charts";
import { NavIcon } from "@/components/icons";
import { label } from "@/lib/labels";

export const dynamic = "force-dynamic";

/**
 * Results. One page, and the only one.
 *
 * There were two: a KPI block on the dashboard and a Reporting screen, each
 * computing the same five numbers from its own query. Two readings of one set
 * of facts always end up disagreeing, and the one somebody believes is
 * whichever they happened to open — so the dashboard now leads with the next
 * action and links here, and every number lives on this page.
 *
 * It answers three questions, in the order they get asked: is it running, what
 * is it producing, and which strategy is producing it.
 *
 * Not what it costs. What the agents cost is our margin, not the customer's
 * bill: a rep pays a seat price that does not move with it, so a token total on
 * their dashboard is a number they cannot act on, cannot change, and will
 * reasonably read as something they are being charged for. `/app/usage` was
 * redirected away for exactly that reason and the tile stayed behind, which is
 * the worse half of the two — a removed screen is obvious, a surviving number
 * on the screen everybody opens is not. It lives in the operator console, on
 * `platform_workspace_spend()`, where somebody can do something about it.
 */
export async function ResultsSection({
  limits,
  days = 30,
}: {
  limits?: ReactNode;
  /** The period chosen above the figures (`?days=`). */
  days?: ResultPeriod;
} = {}) {
  const session = await requireSession();
  const supabase = await createClient();
  const now = Date.now();

  const [everything, { data: profiles }, { data: memberships }, ownBookingLink] = await Promise.all([
    readFunnelData(supabase, session.workspaceId),
    supabase
      .from("customer_profiles")
      .select("id, name, priority")
      .eq("workspace_id", session.workspaceId)
      .order("priority", { ascending: true }),
    supabase.from("memberships").select("user_id, role").eq("workspace_id", session.workspaceId),
    workspaceUsesOwnBookingLink(supabase, session.workspaceId),
  ]);

  // Scoped once, before anything is counted: a rep reads their own campaigns
  // in every figure on this page, not only in the total row.
  const canSeeTeam = canSeeTeamFunnel(session.role);
  const funnel = scopeFunnel(everything, { userId: session.userId, canSeeTeam });
  const report = funnelReport(funnel.rows, funnel.goals, now);
  const period = periodReport(funnel.rows, days, now);
  const activity = weeklyActivity(funnel.rows, days, now);
  const trend = dailySends(funnel.rows, now, 30);
  const visibleRows = funnel.rows;

  const byStrategy = groupByStrategy(funnel, profiles ?? []);

  const strategyBars = [...byStrategy.entries()]
    .map(([id, entry]) => {
      const counts = countFunnel(entry.rows);
      const acceptance = rate(counts.accepted, counts.invited, RATE_TARGETS.acceptance);
      return {
        label: entry.name,
        value: counts.invited,
        note:
          counts.invited === 0
            ? "nothing sent yet"
            : `${counts.accepted} accepted · ${describeRate(acceptance)}`,
        href: id === "none" ? undefined : `/app/prospects?strategy=${id}`,
      };
    })
    .sort((a, b) => b.value - a.value);

  const campaignBars = funnel.campaigns
    .map((c) => {
      const counts = countFunnel(funnel.rowsByCampaign.get(c.id) ?? []);
      return {
        label: c.name,
        value: counts.invited,
        href: `/app/campaigns/${c.id}`,
        note: `${CTA_DEFINITIONS[c.cta_kind].label} · ${label(c.status)}${
          counts.accepted ? ` · ${counts.accepted} accepted` : ""
        }`,
      };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const funnelSteps = report.stages.map((stage) => ({
    label: stage.label,
    value: report.counts[stage.key],
    hint: stage.label,
  }));

  const nothingYet = report.counts.invited === 0;

  return (
    <>

      {funnel.truncated ? (
        <div className="notice warning">
          <p className="small">
            There are more prospects here than this page reads in one go, so these totals are a
            floor rather than the whole picture.
          </p>
        </div>
      ) : null}

      <ResultsHero report={report} />

      <PeriodSection
        period={period}
        activity={activity}
        hasMeetings={report.stages.some((stage) => stage.key === "meetings")}
        ownBookingLink={ownBookingLink}
      />

      {/* The guardrails, read through the same allowance as the overview's
          short version (rule 51), directly under the figures they protect. */}
      {limits}

      {/*
        "This week" moved to the top of the overview as its stat row
        (`HeadlineStats` below), so the four figures are read once, in the
        place somebody looks first, rather than twice on one screen.
      */}

      <Section
        framed
        id="sending"
        title="Invitations per day"
        description="How many invitations went out each day for the last 30 days. A line at zero means nothing was sent that day."
      >
        <TrendChart points={trend} label="Invitations per day" />
      </Section>

      <Section
        framed
        id="funnel"
        title="Where people get to"
        description={[
          funnel.goals.includes("link")
            ? CLICKS_ARE_INVISIBLE
            : "Out of everyone invited, how many said yes, replied and booked.",
          // Rule 31: a meetings stage beside a rep's own scheduling link
          // undercounts, and says so rather than reading as a campaign that
          // booked nobody.
          ownBookingLink && funnel.goals.includes("meeting") ? EXTERNAL_BOOKINGS_UNCOUNTED : null,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {nothingYet ? (
          <Empty title="Nobody has been invited yet." action="Open campaigns" href="/app/campaigns">
            Every stage below fills in once a campaign starts sending. Stages a campaign cannot
            reach are never shown, so a link campaign is not reported as failing to book meetings.
          </Empty>
        ) : (
          <FunnelChart steps={funnelSteps} />
        )}
      </Section>

      <div className="rs-pair">
      <Section
        framed
        id="by-strategy"
        title="By strategy"
        description="How many people each strategy has reached, and how many said yes."
        action={
          <Link className="btn ghost small" href="/app/strategy">
            Manage strategies
          </Link>
        }
      >
        {strategyBars.length ? (
          <RankedBars data={strategyBars} />
        ) : (
          <Empty title="No campaign has been built yet." action="Approve a strategy" href="/app/strategy">
            A strategy produces a campaign, and a campaign produces the numbers above.
          </Empty>
        )}
      </Section>

      {campaignBars.length ? (
        <Section framed id="campaigns" title="By campaign" description="Your eight busiest campaigns.">
          <RankedBars data={campaignBars} />
        </Section>
      ) : null}
      </div>

      <Section
        id="table"
        title="All the numbers"
        description={`Everything in one table. A percentage shows once there are ${MIN_FOR_RATE} people to count from.`}
      >
        <div className="table-scroll card-rows">
          <table>
            <thead>
              <tr>
                <th>Strategy</th>
                <th>Asking for</th>
                {report.stages.map((stage) => (
                  <th key={stage.key} className="num">
                    {stage.label}
                  </th>
                ))}
                <th className="num">Acceptance</th>
                <th className="num">Reply</th>
                <th className="num">Positive, of replies</th>
              </tr>
            </thead>
            <tbody>
              {[...byStrategy.entries()].map(([id, entry]) => {
                const counts = countFunnel(entry.rows);
                const reachable = new Set(stagesForGoals([...entry.goals]).map((s) => s.key));
                return (
                  <tr key={id}>
                    <td data-label="Strategy">{entry.name}</td>
                    <td data-label="Asking for" className="small muted">
                      {[...entry.goals].map((g) => CTA_DEFINITIONS[g].label).join(", ")}
                    </td>
                    {report.stages.map((stage) =>
                      reachable.has(stage.key) ? (
                        <td key={stage.key} data-label={stage.label} className="num">
                          {counts[stage.key].toLocaleString()}
                        </td>
                      ) : (
                        <td
                          data-label={stage.label}
                          key={stage.key}
                          className="num subtle"
                          title="Not what these campaigns are asking for"
                        >
                          n/a
                        </td>
                      ),
                    )}
                    <td data-label="Acceptance" className="num">
                      <RatePill rate={rate(counts.accepted, counts.invited, RATE_TARGETS.acceptance)} />
                    </td>
                    <td data-label="Reply" className="num">
                      <RatePill rate={rate(counts.replied, counts.accepted, RATE_TARGETS.reply)} />
                    </td>
                    <td data-label="Positive, of replies" className="num">
                      <ShareCell of={share(counts.positive, counts.replied)} />
                    </td>
                  </tr>
                );
              })}
              <tr className="row-total">
                <td data-label="Strategy">
                  <strong>All</strong>
                </td>
                <td data-label="Asking for" />
                {report.stages.map((stage) => (
                  <td key={stage.key} data-label={stage.label} className="num">
                    <strong>{countFunnel(visibleRows)[stage.key].toLocaleString()}</strong>
                  </td>
                ))}
                <td data-label="Acceptance" className="num">
                  <RatePill rate={report.acceptance} />
                </td>
                <td data-label="Reply" className="num">
                  <RatePill rate={report.reply} />
                </td>
                <td data-label="Positive, of replies" className="num">
                  <ShareCell of={report.positive} />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        {!canSeeTeam ? (
          <p className="tiny subtle">
            Showing your own campaigns. Team-wide figures are visible to managers.
          </p>
        ) : null}
        <p className="tiny subtle">
          {(memberships ?? []).length} member{(memberships ?? []).length === 1 ? "" : "s"} ·{" "}
          {funnel.campaigns.length} campaign{funnel.campaigns.length === 1 ? "" : "s"}
        </p>
      </Section>
    </>
  );
}

/**
 * The overview's four figures, in the words a business owner uses.
 *
 * Counts first and percentages second: "22 said yes" means something to
 * anybody, "Acceptance 62.9%" only to somebody who already runs outreach. All
 * four are totals from the same `funnelReport` the Results page reads, so a
 * figure here and the funnel there can never disagree, and Meetings only
 * appears where a campaign here can reach that stage (rule 29).
 */
export function HeadlineStats({
  report,
  ownBookingLink = false,
  trend,
}: {
  report: FunnelReport;
  /** Invitations per day, drawn under the first figure as a direction, not a chart. */
  trend?: SeriesPoint[];
  /** Somebody here sends their own scheduling link, whose bookings are not counted (rule 31). */
  ownBookingLink?: boolean;
}) {
  const week = report.momentum.current;
  return (
    <Section
      id="how-its-going"
      title="How it’s going"
      action={
        <Link className="btn ghost small" href="/app/analytics">
          See full results
        </Link>
      }
    >
      <div className="headline-stats" role="group" aria-label="Totals so far">
        <HeadlineStat
          icon="invite"
          trend={trend}
          label="People invited"
          value={report.counts.invited.toLocaleString()}
          note={week ? `${week.toLocaleString()} in the last 7 days.` : "None in the last 7 days."}
        />
        <HeadlineStat
          icon="check"
          rate={report.acceptance}
          label="Said yes"
          value={report.counts.accepted.toLocaleString()}
          tone={toneFor(report.acceptance)}
          note={plainRate(report.acceptance, "of the people invited")}
        />
        <HeadlineStat
          icon="inbox"
          rate={report.reply}
          label="Replied"
          value={report.counts.replied.toLocaleString()}
          tone={toneFor(report.reply)}
          note={plainRate(report.reply, "of the people who said yes")}
        />
        {report.stages.some((stage) => stage.key === "meetings") ? (
          <HeadlineStat
            icon="meetings"
            label="Meetings booked"
            value={report.counts.meetings.toLocaleString()}
            note={
              ownBookingLink
                ? "Meetings booked through your own scheduling link are not counted."
                : "Across every campaign."
            }
          />
        ) : null}
      </div>
    </Section>
  );
}

/** A rate as a sentence: the share, and whether that is good, in words. */
function plainRate(r: Rate, ofWhom: string): string {
  if (r.verdict === "too-early") {
    return `A percentage shows once there are ${MIN_FOR_RATE} to count from.`;
  }
  const share = `${Math.round((r.value ?? 0) * 100)}% ${ofWhom}.`;
  return r.verdict === "on-target"
    ? `${share} Better than the usual ${Math.round(r.target * 100)}%.`
    : `${share} The usual is about ${Math.round(r.target * 100)}%.`;
}

/** One figure in the row. The tone is a state, and the note always says it in words. */
function HeadlineStat({
  label,
  value,
  note,
  tone = "neutral",
  icon,
  rate: shown,
  trend,
}: {
  label: string;
  value: string;
  note: string;
  tone?: "positive" | "warning" | "neutral";
  icon: string;
  /** A rate with enough behind it draws a meter, with the usual rate marked on it. */
  rate?: Rate;
  trend?: SeriesPoint[];
}) {
  const meter = shown && shown.verdict !== "too-early" && shown.value !== null;
  return (
    <div className={`headline-stat${tone === "neutral" ? "" : ` is-${tone}`}`}>
      <span className="headline-top">
        <span className="headline-icon" aria-hidden="true">
          <NavIcon name={icon} className="nav-icon" />
        </span>
        <span className="headline-label">{label}</span>
      </span>
      <span className={`headline-value${tone === "neutral" ? "" : ` is-${tone}`}`}>{value}</span>
      {trend && trend.some((point) => point.value > 0) ? (
        <span className="headline-graphic">
          <Sparkline points={trend} height={30} />
        </span>
      ) : meter ? (
        <span className="headline-graphic headline-meter" aria-hidden="true">
          <span className="headline-meter-fill" style={{ width: `${Math.min(100, Math.round((shown.value ?? 0) * 100))}%` }} />
          <span className="headline-meter-mark" style={{ left: `${Math.round(shown.target * 100)}%` }} />
        </span>
      ) : (
        <span className="headline-graphic" aria-hidden="true" />
      )}
      <span className="headline-note">{note}</span>
    </div>
  );
}

function toneFor(r: Rate): "positive" | "warning" | "neutral" {
  if (r.verdict === "too-early") return "neutral";
  return r.verdict === "on-target" ? "positive" : "warning";
}

/** Why there is no rate, or how this one sits against its target. */
function describeRate(r: Rate): string {
  if (r.verdict === "too-early") {
    return `${r.denominator.toLocaleString()} so far. A rate appears at ${MIN_FOR_RATE}.`;
  }
  return `${r.numerator.toLocaleString()} of ${r.denominator.toLocaleString()} · ${
    r.verdict === "on-target" ? "on target" : "below"
  } ${(r.target * 100).toFixed(0)}%`;
}

/** Status colour plus the word, so the state never rests on colour alone. */
function RatePill({ rate }: { rate: Rate }) {
  if (rate.verdict === "too-early") {
    return (
      <span className="small subtle" title={`${rate.denominator} so far; a rate appears at ${MIN_FOR_RATE}`}>
        Not yet
      </span>
    );
  }
  return (
    <span className={`pill tiny ${rate.verdict === "on-target" ? "positive" : "warning"}`}>
      {((rate.value ?? 0) * 100).toFixed(0)}%
    </span>
  );
}

/** A share nobody set a target for: plain, because there is no good or bad to colour. */
function ShareCell({ of }: { of: Share }) {
  return of.value === null ? (
    <span className="small subtle" title={`${of.denominator} so far; a rate appears at ${MIN_FOR_RATE}`}>
      Not yet
    </span>
  ) : (
    <>{Math.round(of.value * 100)}%</>
  );
}

/**
 * The four figures that answer "is it working", on the brand's dark band at
 * the top of Results: counts first, each with the rate it implies and the
 * usual rate beside it, so a number is never read without its yardstick.
 */
export function ResultsHero({ report }: { report: FunnelReport }) {
  const meetings = report.stages.some((stage) => stage.key === "meetings");
  const figures: Array<{ label: string; value: number; note: string; rate?: Rate }> = [
    {
      label: "People invited",
      value: report.counts.invited,
      note: report.momentum.current ? `${report.momentum.current.toLocaleString()} in the last 7 days` : "None in the last 7 days",
    },
    { label: "Said yes", value: report.counts.accepted, note: heroRate(report.acceptance, "of invited"), rate: report.acceptance },
    { label: "Replied", value: report.counts.replied, note: heroRate(report.reply, "of those who said yes"), rate: report.reply },
    meetings
      ? { label: "Meetings booked", value: report.counts.meetings, note: "Across every campaign" }
      : { label: "Interested", value: report.counts.positive, note: "Replied wanting to hear more" },
  ];
  return (
    <div className="rs-hero nx-dark" role="group" aria-label="Totals so far">
      {figures.map((figure) => {
        const shown = figure.rate && figure.rate.verdict !== "too-early" && figure.rate.value !== null ? figure.rate : null;
        return (
          <div key={figure.label} className={`rs-figure${shown ? ` is-${shown.verdict}` : ""}`}>
            <span className="rs-figure-label">{figure.label}</span>
            <span className="rs-figure-value nums">{figure.value.toLocaleString()}</span>
            {shown ? (
              <span className="rs-figure-meter" aria-hidden="true">
                <span className="rs-figure-fill" style={{ width: `${Math.min(100, Math.round((shown.value ?? 0) * 100))}%` }} />
                <span className="rs-figure-mark" style={{ left: `${Math.round(shown.target * 100)}%` }} />
              </span>
            ) : null}
            <span className="rs-figure-note">{figure.note}</span>
          </div>
        );
      })}
    </div>
  );
}

function heroRate(r: Rate, ofWhom: string): string {
  if (r.verdict === "too-early") return `A rate shows at ${MIN_FOR_RATE}`;
  return `${Math.round((r.value ?? 0) * 100)}% ${ofWhom} · usual ${Math.round(r.target * 100)}%`;
}
