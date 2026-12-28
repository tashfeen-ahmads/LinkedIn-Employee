import Link from "next/link";
import {
  EXTERNAL_BOOKINGS_UNCOUNTED,
  MIN_FOR_RATE,
  RESULT_PERIODS,
  WEEKLY_STAGES,
  type Cohort,
  type PeriodReport,
  type WeeklyActivity,
} from "@le/shared";
import { Section } from "@/components/page";
import { WeeklyBars } from "@/components/charts";
import { formatDate } from "@/lib/format";
import {
  COHORT_EXPLAINED,
  POSITIVE_EXPLAINED,
  WEEKLY_EXPLAINED,
  WEEKLY_LABELS,
  describeShare,
} from "@/lib/results";

/**
 * "Is it getting better", which a total cannot answer because it only goes up.
 *
 * Two readings, kept apart and each saying which it is. The figures follow the
 * people invited in the period, so their rates are honest; the weeks count
 * events on the day they happened, so they show activity and carry no rate.
 */
export function PeriodSection({
  period,
  activity,
  hasMeetings,
  ownBookingLink,
}: {
  period: PeriodReport;
  activity: WeeklyActivity;
  /** False when no campaign here asks for a meeting (rule 29). */
  hasMeetings: boolean;
  ownBookingLink: boolean;
}) {
  const { days, current, previous } = period;
  const figures: { label: string; count: (c: Cohort) => number; said?: (c: Cohort) => string }[] = [
    { label: "Invited", count: (c) => c.counts.invited },
    { label: "Accepted", count: (c) => c.counts.accepted, said: (c) => describeShare(c.acceptance, "invited") },
    { label: "Replied", count: (c) => c.counts.replied, said: (c) => describeShare(c.reply, "who accepted") },
    { label: "Positive replies", count: (c) => c.counts.positive, said: (c) => describeShare(c.positive, "who replied") },
    ...(hasMeetings ? [{ label: "Meetings booked", count: (c: Cohort) => c.counts.meetings }] : []),
  ];

  const stages = WEEKLY_STAGES.filter((stage) => stage !== "meetings" || hasMeetings);
  const missing = stages
    .filter((stage) => activity.undated[stage] > 0)
    .map((stage) => `${activity.undated[stage].toLocaleString()} ${WEEKLY_LABELS[stage].toLowerCase()}`);

  return (
    <>
      <Section
        framed
        id="period"
        title={`People invited in the last ${days} days`}
        description={COHORT_EXPLAINED}
        action={
          <a className="btn ghost small" href={`/app/analytics/download?days=${days}`}>
            Download CSV
          </a>
        }
      >
        <nav className="tabs" aria-label="Period">
          {RESULT_PERIODS.map((option) => (
            <Link
              key={option}
              href={`/app/analytics?days=${option}`}
              scroll={false}
              className="pill"
              aria-current={option === days ? "page" : undefined}
            >
              {option} days
            </Link>
          ))}
        </nav>
        <div className="table-scroll card-rows">
          <table>
            <thead>
              <tr>
                <th>Figure</th>
                <th>Last {days} days</th>
                <th>The {days} days before</th>
              </tr>
            </thead>
            <tbody>
              {figures.map((figure) => (
                <tr key={figure.label}>
                  <td data-label="Figure">{figure.label}</td>
                  {[current, previous].map((group, i) => (
                    <td key={i} data-label={i === 0 ? `Last ${days} days` : `The ${days} days before`}>
                      <span className="rs-period-cell">
                        <strong className="nums">{figure.count(group).toLocaleString()}</strong>
                        {figure.said ? <span className="small muted">{figure.said(group)}</span> : null}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="tiny subtle">{POSITIVE_EXPLAINED} A percentage shows once there are {MIN_FOR_RATE} people to count from.</p>
        {hasMeetings && ownBookingLink ? <p className="tiny subtle">{EXTERNAL_BOOKINGS_UNCOUNTED}</p> : null}
      </Section>

      <Section framed id="weeks" title="Week by week" description={WEEKLY_EXPLAINED}>
        <div className="rs-weeks">
          {stages.map((stage, i) => (
            <WeeklyBars
              key={stage}
              label={WEEKLY_LABELS[stage]}
              series={i}
              weeks={activity.weeks.map((week) => ({ to: week.to, value: week.counts[stage] }))}
            />
          ))}
        </div>
        <details>
          <summary className="small">Show these weeks as a table</summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Week to</th>
                  {stages.map((stage) => (
                    <th key={stage} className="num">
                      {WEEKLY_LABELS[stage]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activity.weeks.map((week) => (
                  <tr key={week.to}>
                    <th scope="row">{formatDate(new Date(week.to))}</th>
                    {stages.map((stage) => (
                      <td key={stage} className="num">
                        {week.counts[stage].toLocaleString()}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        {missing.length ? (
          <p className="tiny subtle">
            Not in any week, because no date was recorded: {missing.join(", ")}. They are in your totals.
          </p>
        ) : null}
      </Section>
    </>
  );
}
