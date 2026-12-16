import {
  LINKEDIN_LIMITS,
  SUSTAINED_INVITES_PER_DAY,
  dailySends,
  type DatedFunnelRow,
} from "@le/shared";
import {
  ACCOUNT_USAGE_COLUMNS,
  dailyCommentCap,
  dailyInviteCap,
  toUsage,
  type AccountRecord,
} from "@le/linkedin";
import Link from "next/link";
import { AllowanceMeter, StackedDays } from "@/components/charts";
import { Section } from "@/components/page";
import { requireSession } from "@/lib/workspace";
import { createClient } from "@/lib/supabase-server";
import { readFunnelData } from "@/lib/funnel-data";
import { countersForToday } from "@/lib/account-day";

/**
 * How close this account is to the lines, and what it did each day.
 *
 * The most expensive engineering in this repo — the caps, the ramp from first
 * action, the escalating backoff, the warm-up on its own allowance, the day's
 * work spread across the day — is invisible unless it fails. The category's
 * dirty number is that a third of one competitor's reviewers report being
 * restricted inside ninety days, and a customer who cannot see the guardrails
 * has no way to tell this product from the one that got them banned.
 *
 * A meter rather than a number, because "12" answers "how many" and the
 * question is "how close am I to the line". And the bar is the cap rather than
 * the largest value seen, or the meter always looks full.
 */
/**
 * The viewer's own account's counters for today, and which day of the ramp it
 * is on. One reading for both the full panel on Results and the short one on
 * the overview, so the two can never show different numbers.
 */
async function readAllowance() {
  const session = await requireSession();
  const supabase = await createClient();

  // The viewer's own account first. `.limit(1)` over every active account in
  // the workspace drew whichever row came back first, so on a team the meters
  // could be somebody else's allowance under "Today's allowance" on your screen.
  const { data: active } = await supabase
    .from("linkedin_accounts")
    .select(ACCOUNT_USAGE_COLUMNS)
    .eq("workspace_id", session.workspaceId)
    .eq("status", "active");
  const account = (active ?? []).find((a) => a.user_id === session.userId) ?? (active ?? [])[0] ?? null;

  // No connected account is not "0 of 14". The overview's list already says the
  // account needs reconnecting, and a row of empty meters underneath it would
  // be a second, quieter statement of the same thing.
  if (!account) return null;

  const { data: owner } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", account.user_id)
    .maybeSingle();
  const timezone = owner?.timezone ?? "UTC";

  const now = new Date();
  // Rolled over to the rep's today, as the worker does before its first send:
  // read as it stood, every morning opened on yesterday's count.
  const usage = toUsage(countersForToday(account as AccountRecord, timezone, now), timezone);
  const cap = dailyInviteCap(usage.firstActionAt, now);

  /*
   * Which day of the ramp this is.
   *
   * The ramp is measured from an account's first action rather than from when
   * it was connected (rule 3), and that difference is invisible from every
   * screen — somebody who connected three weeks ago and sent nothing sits at
   * the starting cap, correctly, and has no way to learn why.
   */
  const day = usage.firstActionAt
    ? Math.floor((now.getTime() - usage.firstActionAt.getTime()) / 86_400_000)
    : null;
  return { session, supabase, usage, cap, day, now };
}

/**
 * The overview's short version: today's invitations against today's cap, the
 * week against the week's, and one sentence. Everything else is on Results.
 */
export async function AccountSafety() {
  const read = await readAllowance();
  if (!read) return null;
  const { usage, cap, day } = read;
  return (
    <Section
      framed
      id="safety"
      title="Account safety"
      description="LinkedIn restricts accounts that send too much. Nora stays under these limits on its own."
    >
      <div className="allowance-stack">
        <AllowanceMeter label="Invitations today" used={usage.invitesToday} cap={cap} />
        <AllowanceMeter
          label="Invitations, last 7 days"
          used={usage.invitesThisWeek}
          cap={LINKEDIN_LIMITS.invitesPerWeek}
        />
      </div>
      <p className="small muted ramp-note">
        {day === null
          ? "Your account starts slowly and speeds up over a few weeks, from its first invitation."
          : day >= LINKEDIN_LIMITS.warmupDays
            ? "Fully warmed up."
            : `Warming up: day ${day + 1} of ${LINKEDIN_LIMITS.warmupDays + 1}. The daily limit rises on its own.`}{" "}
        <Link href="/app/analytics#allowance">See all limits</Link>
      </p>
    </Section>
  );
}

export async function LimitsSection() {
  const read = await readAllowance();
  if (!read) return null;
  const { session, supabase, usage, cap, day, now } = read;
  const rampNote =
    day === null ? (
      <>
        <strong className="ramp-day">Day 1</strong> until this account sends something. The ramp
        starts at your first invitation, not at connection.
      </>
    ) : day >= LINKEDIN_LIMITS.warmupDays ? (
      <>Fully warmed up.</>
    ) : (
      <>
        <strong className="ramp-day">Day {day + 1}</strong> of the warm-up.{" "}
        It rises on its own to {LINKEDIN_LIMITS.invitesPerDayMax} by day {LINKEDIN_LIMITS.warmupDays + 1}. The{" "}
        {LINKEDIN_LIMITS.invitesPerWeek}-a-week limit covers all your campaigns, so a full working week averages about{" "}
        {SUSTAINED_INVITES_PER_DAY} a day.
      </>
    );

  const funnel = await readFunnelData(supabase, session.workspaceId);
  const days = stackDays(funnel.rows, now.getTime(), 14);

  /*
   * Two panels side by side: how close today is to the line, and what went out
   * on each of the last fourteen days. They answer one question from two ends,
   * so they share a row; on a narrow screen they stack.
   */
  return (
    <div className="rs-limits" id="limits">
      <Section
        framed
        id="allowance"
        title="Today’s allowance"
        description="LinkedIn restricts accounts that send too much, so Nora stays under these limits and nobody can raise them. New accounts start slowly and speed up over a few weeks. All your campaigns share them."
      >
        <div className="rs-meters">
          <div className="rs-meter">
            <AllowanceMeter label="Invitations today" used={usage.invitesToday} cap={cap} />
          </div>
          <div className="rs-meter">
            <AllowanceMeter
              label="Messages today"
              used={usage.messagesToday}
              cap={LINKEDIN_LIMITS.messagesPerDay}
            />
          </div>
          <div className="rs-meter">
            <AllowanceMeter
              label="Profile views today"
              used={usage.profileViewsToday}
              cap={LINKEDIN_LIMITS.profileViewsPerDay}
              note="Warm-ups have their own allowance and never cost an invitation."
            />
          </div>
          <div className="rs-meter">
            <AllowanceMeter
              label="Likes today"
              used={usage.reactionsToday}
              cap={LINKEDIN_LIMITS.reactionsPerDay}
            />
          </div>
          <div className="rs-meter">
            <AllowanceMeter
              label="Comments today"
              used={usage.commentsToday}
              cap={dailyCommentCap(usage.firstActionAt, now)}
              note={`${LINKEDIN_LIMITS.commentsPerDayNew} a day for a new account's first ${LINKEDIN_LIMITS.commentsRampDays} days, then ${LINKEDIN_LIMITS.commentsPerDay}.`}
            />
          </div>
          <div className="rs-meter">
            <AllowanceMeter
              label="Invitations, last 7 days"
              used={usage.invitesThisWeek}
              cap={LINKEDIN_LIMITS.invitesPerWeek}
            />
          </div>
        </div>
        <p className="small muted ramp-note">{rampNote}</p>
      </Section>

      <Section
        framed
        id="days"
        title="Last 14 days"
        description="What went out each day, and what came back."
      >
        {days.length ? (
          <StackedDays days={days} series={["Invited", "Accepted", "Replied"]} height={220} />
        ) : null}
      </Section>
    </div>
  );
}

/**
 * Recent days of work, including the days nothing happened.
 *
 * The zero days are the point: dropping them joins Friday to Monday with a
 * straight line and draws a weekend that looks like steady sending, when the
 * question this chart answers is exactly "did anything leave yesterday".
 * `dailySends` already does that walk for invitations, so the other two series
 * are counted the same way rather than a second time in a second shape.
 */
function stackDays(rows: readonly DatedFunnelRow[], now: number, span: number) {
  const invited = dailySends(rows, now, span);
  const byDate = new Map<string, number[]>(invited.map((d) => [d.date, [d.value, 0, 0]]));

  const bump = (iso: string | null | undefined, slot: 1 | 2) => {
    if (!iso) return;
    // Only days inside the window have a slot. An acceptance can land weeks
    // after the invitation that earned it, so a row older than the chart is
    // ordinary rather than an error.
    const day = byDate.get(iso.slice(0, 10));
    if (!day) return;
    day[slot] = (day[slot] ?? 0) + 1;
  };
  for (const row of rows) {
    bump(row.accepted_at, 1);
    bump(row.replied_at, 2);
  }

  return invited.map((d) => ({ date: d.date, values: byDate.get(d.date) ?? [0, 0, 0] }));
}
