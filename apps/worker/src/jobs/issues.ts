import {
  BOOT_BEAT,
  MAINTENANCE_BEAT,
  MESSAGE_WEBHOOK_BEAT,
  PACING_LAST_FAILURE,
  PACING_LOOP,
  standingWebhookRefusal,
} from "@le/shared";
import type { WorkerContext } from "../context.js";
import { OBSERVED_ACCOUNTS_BEAT } from "../accounts.js";
import { WEBHOOKS_BEAT } from "../webhooks.js";
import { INBOUND_POLL_BEAT } from "./inbound-poll.js";
import { SALES_NAVIGATOR_PROBE_EVENT } from "./targeting.js";
import { WITHDRAW_REFUSED_EVENT } from "./withdraw.js";

/**
 * Everything wrong across the deployment, in one list, for the operator.
 *
 * Each fault this product has had was visible somewhere — a heartbeat row, an
 * event, a status column — and on no screen anybody read: a webhook refusing
 * every reply, a rep stuck at "connecting", a customer who signed up twice, a
 * campaign built and never launched, an account LinkedIn was throttling. They
 * were found by somebody running SQL after a customer complained. This reads
 * the same rows every hour-by-hour screen does and says, per workspace and per
 * person, what is wrong and how long it has been wrong.
 *
 * Read-only, operator-only, and counts rather than contents: it never reads a
 * message, a conversation or a prospect's details (rule 15).
 */
export type IssueSeverity = "critical" | "warning" | "info";
export type IssueArea = "Platform" | "Jobs" | "Replies" | "Unipile" | "AI" | "Campaigns" | "Email" | "Support";

export interface Issue {
  id: string;
  severity: IssueSeverity;
  area: IssueArea;
  title: string;
  detail: string;
  workspaceId?: string | null;
  workspace?: string | null;
  person?: string | null;
  since?: string | null;
  /** A console control that deals with this row, offered beside it. */
  action?: { op: string; label: string; fields: Record<string, string> };
}

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

type Beat = { name: string; beat_at: string; detail: unknown };

function detailOf(beat: Beat | undefined): Record<string, unknown> {
  return beat?.detail && typeof beat.detail === "object" ? (beat.detail as Record<string, unknown>) : {};
}

function age(at: string | null | undefined, now: Date): number {
  if (!at) return Infinity;
  const ms = Date.parse(at);
  return Number.isFinite(ms) ? now.getTime() - ms : Infinity;
}

/** The queues, asked how many jobs failed. Optional so the collector runs without Redis in tests. */
export type QueueCounts = Record<string, { failed: number; reasons: string[] }>;

/** How far back a failed job still counts as a fault rather than history. */
export const FAILED_JOB_WINDOW_MS = 24 * 60 * 60_000;

/**
 * The failures in one queue that happened inside the window, newest first.
 *
 * A job with no finish time cannot be placed, so it is counted rather than
 * hidden: a fault we cannot date is still a fault.
 */
export function recentFailures(
  jobs: ReadonlyArray<{ failedReason?: string; finishedOn?: number } | undefined>,
  now: Date,
): { failed: number; reasons: string[] } {
  const since = now.getTime() - FAILED_JOB_WINDOW_MS;
  const recent = jobs
    .filter((job): job is { failedReason?: string; finishedOn?: number } => Boolean(job))
    .filter((job) => typeof job.finishedOn !== "number" || job.finishedOn >= since)
    .sort((a, b) => (b.finishedOn ?? Infinity) - (a.finishedOn ?? Infinity));
  return {
    failed: recent.length,
    reasons: recent
      .slice(0, 3)
      .map((job) => String(job.failedReason ?? "").slice(0, 160))
      .filter(Boolean),
  };
}

export async function collectIssues(
  ctx: WorkerContext,
  now: Date = new Date(),
  queueCounts: QueueCounts | null = null,
): Promise<Issue[]> {
  const { db } = ctx;
  const issues: Issue[] = [];
  const add = (issue: Issue) => issues.push(issue);

  const weekAgo = new Date(now.getTime() - 7 * DAY).toISOString();
  const [
    { data: workspaces },
    { data: profiles },
    { data: accounts },
    { data: campaigns },
    { data: campaignProspects },
    { data: beats },
    { data: events },
    { data: llmFailures },
    { data: stuckEmails },
    { data: openTickets },
    { data: settingsRow },
  ] = await Promise.all([
    db.from("workspaces").select("id, name, created_at"),
    db.from("profiles").select("id, email, full_name, created_at"),
    db
      .from("linkedin_accounts")
      .select(
        "id, workspace_id, user_id, status, status_detail, provider_account_id, invites_paused_until, invites_paused_reason, created_at",
      ),
    db.from("campaigns").select("id, workspace_id, name, status, launched_at, linkedin_account_id, created_at, updated_at"),
    db.from("campaign_prospects").select("campaign_id, status, updated_at").limit(20000),
    db.from("worker_heartbeats").select("name, beat_at, detail"),
    db
      .from("events")
      .select("workspace_id, name, actor_user_id, subject_id, payload, created_at")
      .in("name", [
        "campaign.notes_missing",
        "targeting.stopped",
        "targeting.queued",
        "campaign.created",
        "campaign.extended",
        "linkedin.account.reauth_required",
        SALES_NAVIGATOR_PROBE_EVENT,
        WITHDRAW_REFUSED_EVENT,
      ])
      .gte("created_at", weekAgo),
    db
      .from("llm_calls")
      .select("workspace_id, agent, error, created_at")
      .gte("created_at", new Date(now.getTime() - DAY).toISOString())
      .not("error", "is", null),
    db.from("email_sends").select("user_id, step, status, created_at").eq("status", "claimed"),
    db.from("support_tickets").select("id, workspace_id, drafted_at, created_at").eq("status", "open"),
    db.from("platform_settings").select("outreach_paused_at, outreach_paused_reason").maybeSingle(),
  ]);

  const workspaceName = new Map((workspaces ?? []).map((w) => [w.id, w.name]));
  const person = new Map(
    (profiles ?? []).map((p) => [p.id, p.full_name ? `${p.full_name} (${p.email ?? "no email"})` : (p.email ?? p.id)]),
  );
  const beat = (name: string) => (beats ?? []).find((b) => b.name === name) as Beat | undefined;
  const at = (workspaceId: string | null | undefined) => ({
    workspaceId: workspaceId ?? null,
    workspace: workspaceId ? (workspaceName.get(workspaceId) ?? null) : null,
  });

  // ── Platform ────────────────────────────────────────────────────────────
  const boot = beat(BOOT_BEAT);
  if (!boot) {
    add({ id: "platform:boot", severity: "warning", area: "Platform", title: "The worker has not reported starting", detail: "No boot stamp. Either the worker is down or its newest build has not deployed." });
  } else if (detailOf(boot).queueReachable === false) {
    add({ id: "platform:queue", severity: "critical", area: "Platform", title: "The worker cannot reach its queue", detail: "Nothing launched will be picked up. Check REDIS_URL on the worker.", since: boot.beat_at });
  }

  const pacing = beat(PACING_LOOP);
  if (age(pacing?.beat_at, now) > 15 * 60_000) {
    add({ id: "platform:pacing", severity: "critical", area: "Platform", title: "The sending loop has stopped", detail: pacing ? `Last ran ${pacing.beat_at}; it should run every five minutes. Nothing is being sent.` : "It has never reported. Nothing is being sent.", since: pacing?.beat_at ?? null });
  }
  const pacingFailure = beat(PACING_LAST_FAILURE);
  if (pacingFailure && age(pacingFailure.beat_at, now) < DAY) {
    add({ id: "platform:pacing-failure", severity: "warning", area: "Platform", title: "The sending loop threw in the last day", detail: String(detailOf(pacingFailure).failed ?? detailOf(pacingFailure).reason ?? "No reason recorded."), since: pacingFailure.beat_at });
  }

  const nightly = beat(MAINTENANCE_BEAT);
  const nightlyFailed = Array.isArray(detailOf(nightly).failed) ? (detailOf(nightly).failed as string[]) : [];
  if (!nightly || age(nightly.beat_at, now) > 26 * HOUR) {
    add({ id: "platform:maintenance", severity: "warning", area: "Platform", title: "Nightly housekeeping has not run", detail: nightly ? `Last finished ${nightly.beat_at}.` : "It has never reported.", since: nightly?.beat_at ?? null });
  } else if (nightlyFailed.length) {
    add({ id: "platform:maintenance-steps", severity: "warning", area: "Platform", title: "Nightly housekeeping had failing steps", detail: nightlyFailed.join(", "), since: nightly.beat_at });
  }

  if (settingsRow?.outreach_paused_at) {
    add({ id: "platform:outreach-paused", severity: "critical", area: "Platform", title: "Outreach is paused for every account", detail: `${settingsRow.outreach_paused_reason ?? "No reason given."} Lift it on the Settings tab.`, since: settingsRow.outreach_paused_at });
  }

  // ── Support ─────────────────────────────────────────────────────────────
  // A ticket the assistant held is a customer waiting on a person. Said here so
  // it is on the one list an operator reads, not only on the Support tab.
  const waiting = (openTickets ?? []).filter((t) => t.drafted_at);
  if (waiting.length) {
    const oldest = waiting.map((t) => t.created_at).sort()[0] ?? null;
    add({
      id: "support:waiting",
      severity: age(oldest, now) > DAY ? "warning" : "info",
      area: "Support",
      title: `${waiting.length} support ticket${waiting.length === 1 ? "" : "s"} waiting for a person`,
      detail: "The assistant drafted an answer and held it. Read it on the Support tab and send or edit it.",
      since: oldest,
    });
  }

  // ── Replies ─────────────────────────────────────────────────────────────
  const registration = beat(WEBHOOKS_BEAT);
  const registrationDetail = detailOf(registration);
  if (!registration) {
    add({ id: "replies:registration", severity: "warning", area: "Replies", title: "The worker has not registered its webhooks", detail: "Replies rely on the 15-minute poll until it does. Check UNIPILE_WEBHOOK_SECRET and WORKER_URL on the worker." });
  } else if (registrationDetail.ok === false) {
    add({ id: "replies:registration", severity: "critical", area: "Replies", title: "Registering the webhooks failed", detail: String(registrationDetail.reason ?? "No reason recorded."), since: registration.beat_at });
  }

  const delivery = beat(MESSAGE_WEBHOOK_BEAT);
  const deliveryDetail = detailOf(delivery);
  if (delivery && standingWebhookRefusal(delivery, registration)) {
    add({
      id: "replies:refused",
      severity: "critical",
      area: "Replies",
      title: "Reply deliveries are being refused",
      detail:
        deliveryDetail.hadSignature === false
          ? "Deliveries arrive with no credential. The webhook needs the Unipile-Auth header set to UNIPILE_WEBHOOK_SECRET; restarting the worker re-registers it."
          : `A credential arrived and did not verify (${String(deliveryDetail.reason ?? "no reason")}).`,
      since: delivery.beat_at,
    });
  }

  const poll = beat(INBOUND_POLL_BEAT);
  const pollDetail = detailOf(poll);
  if (poll && age(poll.beat_at, now) > HOUR) {
    add({ id: "replies:poll-stale", severity: "warning", area: "Replies", title: "Reply polling has stopped", detail: `Last ran ${poll.beat_at}; it should run every 15 minutes.`, since: poll.beat_at });
  }
  for (const failure of Array.isArray(pollDetail.failed) ? (pollDetail.failed as Array<{ account: string; error: string }>) : []) {
    const account = (accounts ?? []).find((a) => a.id === failure.account);
    add({
      id: `replies:poll-failed:${failure.account}`,
      severity: "warning",
      area: "Replies",
      title: "Could not check this account for replies",
      detail: failure.error,
      ...at(account?.workspace_id),
      person: account ? (person.get(account.user_id) ?? null) : null,
      since: poll?.beat_at ?? null,
    });
  }

  // ── Unipile ─────────────────────────────────────────────────────────────
  // Only what the provider did, never what a member has not done yet: an
  // account the provider stopped recognising is a system fault, a sign-in a
  // person never finished is not.
  // A LinkedIn account signed out (or released by us after it was) is the
  // customer's to reconnect, on their own dashboard, which says so with the
  // button. It is not a fault of ours, so it is not here, and neither are the
  // campaigns and the search waiting on it: one customer's sign-in used to
  // read as four critical rows.
  const signedOut = new Set<string>();
  const signedOutWorkspaces = new Set<string>();
  for (const account of accounts ?? []) {
    if (["reauth_required", "disconnected"].includes(account.status)) {
      signedOut.add(account.id);
      if (account.workspace_id) signedOutWorkspaces.add(account.workspace_id);
    }
  }

  const observed = detailOf(beat(OBSERVED_ACCOUNTS_BEAT));
  const held = new Set((accounts ?? []).map((a) => a.provider_account_id).filter(Boolean));
  for (const providerAccount of Array.isArray(observed.accounts)
    ? (observed.accounts as Array<{ providerAccountId: string; reference?: string }>)
    : []) {
    if (!held.has(providerAccount.providerAccountId)) {
      add({
        id: `linkedin:orphan:${providerAccount.providerAccountId}`,
        severity: "info",
        area: "Unipile",
        title: "The provider holds an account nobody here owns",
        detail: `Account ${providerAccount.providerAccountId}${providerAccount.reference ? ` labelled "${providerAccount.reference}"` : ""} is connected at the provider and attached to no member. It may be a duplicate connection worth deleting there.`,
      });
    }
  }

  // A Sales Navigator seat that refused the full search is probed field by
  // field once a week (targeting.ts). The answer used to be an event nobody
  // read; the latest one per workspace is said here whenever a field was
  // refused, because the customer's list is being built from a narrower search
  // until somebody fixes the mapping.
  const latestProbe = new Map<string, { created_at: string; payload: unknown }>();
  for (const event of (events ?? []).filter((e) => e.name === SALES_NAVIGATOR_PROBE_EVENT)) {
    const prev = latestProbe.get(event.workspace_id);
    if (!prev || event.created_at > prev.created_at) latestProbe.set(event.workspace_id, event);
  }
  for (const [workspaceId, event] of latestProbe) {
    const rows = event.payload && typeof event.payload === "object" ? (event.payload as Record<string, unknown>) : {};
    const refused = Object.entries(rows).filter(
      ([label, value]) => label === "probeFailed" || String(value).startsWith("refused"),
    );
    if (!refused.length) continue;
    const answered = Object.entries(rows)
      .filter(([label, value]) => label !== "probeFailed" && !String(value).startsWith("refused"))
      .map(([label]) => label);
    add({
      id: `unipile:sales-navigator-probe:${workspaceId}`,
      severity: "warning",
      area: "Unipile",
      title: `Sales Navigator refused ${refused.length} of ${Object.keys(rows).length} search fields`,
      detail: `Refused: ${refused.map(([label, value]) => `${label} (${String(value).replace(/^refused:\s*/, "").slice(0, 120)})`).join("; ")}.${answered.length ? ` Accepted: ${answered.join(", ")}.` : ""} Searches on this seat fall back to a narrower one until the mapping in unipile.ts is fixed.`,
      ...at(workspaceId),
      since: event.created_at,
    });
  }

  // ── Campaigns ───────────────────────────────────────────────────────────
  // A failure is a fault while it is recent. One from last month is history
  // on the campaign's own page, and kept here for ever it was a warning
  // nobody could clear.
  const failedSince = now.getTime() - 7 * 86_400_000;
  const counts = new Map<string, Record<string, number>>();
  for (const row of campaignProspects ?? []) {
    if (row.status === "failed" && !(Date.parse(row.updated_at ?? "") >= failedSince)) continue;
    const c = counts.get(row.campaign_id) ?? {};
    c[row.status] = (c[row.status] ?? 0) + 1;
    counts.set(row.campaign_id, c);
  }
  for (const campaign of campaigns ?? []) {
    const c = counts.get(campaign.id) ?? {};
    const account = (accounts ?? []).find((a) => a.id === campaign.linkedin_account_id);
    const base = { ...at(campaign.workspace_id) };
    if (
      campaign.status === "running" &&
      !(account && signedOut.has(account.id)) &&
      (!account || !["active", "warning"].includes(account.status) || !account.provider_account_id)
    ) {
      add({ id: `campaigns:running-dead:${campaign.id}`, severity: "critical", area: "Campaigns", title: `"${campaign.name}" is running on an account that cannot send`, detail: "The campaign says running and nothing will leave until its LinkedIn account is fixed.", ...base });
    }
    if ((c.failed ?? 0) > 0) {
      add({ id: `campaigns:failed:${campaign.id}`, severity: "warning", area: "Campaigns", title: `${c.failed} failed this week in "${campaign.name}"`, detail: "Rows marked failed are not retried; read the campaign's failures.", ...base });
    }
  }
  // One row per workspace, for its latest stop, and only while nothing has
  // happened since: a later search queued or a list built means it was dealt
  // with. One row per attempt listed a single refusal six times and never
  // cleared, so the list looked worse the more somebody tried.
  const searchEvents = [...(events ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const stops = new Map<string, { event: (typeof searchEvents)[number]; count: number }>();
  // What the workspace's last search could not apply, from whichever event
  // last recorded it: a stop from before stops carried notes still explains.
  const lastNotes = new Map<string, string[]>();
  for (const event of searchEvents) {
    if (!event.workspace_id) continue;
    const recorded = ((event.payload ?? {}) as { filterNotes?: unknown }).filterNotes;
    if (Array.isArray(recorded) && recorded.length) lastNotes.set(event.workspace_id, recorded.map(String));
    if (event.name === "targeting.stopped") {
      const prior = stops.get(event.workspace_id);
      stops.set(event.workspace_id, { event, count: (prior?.count ?? 0) + 1 });
    } else if (["targeting.queued", "campaign.created", "campaign.extended"].includes(event.name)) {
      stops.delete(event.workspace_id);
    }
  }
  for (const [workspaceId, { event, count }] of stops) {
    // A search stopped because the account is signed out is the account's
    // row above, said once.
    if (signedOutWorkspaces.has(workspaceId)) continue;
    const payload = (event.payload ?? {}) as Record<string, unknown>;
    add({
      id: `campaigns:targeting:${workspaceId}`,
      severity: "warning",
      area: "Campaigns",
      title: count > 1 ? `Finding prospects stopped (${count} times this week)` : "Finding prospects stopped",
      detail: explainSearchStop(payload, lastNotes.get(workspaceId) ?? []),
      ...at(workspaceId),
      since: event.created_at,
      // Its next refill is up to a day away; this runs it now.
      ...(typeof payload.campaignId === "string"
        ? { action: { op: "campaign-search", label: "Search again", fields: { campaignId: payload.campaignId } } }
        : {}),
    });
  }
  // A note that fell back to the campaign's own is the designed fallback
  // (rule 16), and the hourly fill keeps trying: not a fault of ours, so not
  // a row here. A writer that is down shows as failing AI calls above.

  // Withdrawals LinkedIn refused in the last day. These used to be skipped
  // without a word, and every one ever tried was refused: the address was
  // wrong, nothing was withdrawn on any account, and the piles grew until
  // LinkedIn stopped taking invitations (rule 70). One row per account, with
  // the provider's own words.
  const refusedWithdrawals = new Map<string, { event: (typeof searchEvents)[number]; count: number }>();
  for (const event of (events ?? []).filter((e) => e.name === WITHDRAW_REFUSED_EVENT && e.subject_id)) {
    if (Date.parse(event.created_at) < now.getTime() - DAY) continue;
    const key = event.subject_id as string;
    const seen = refusedWithdrawals.get(key);
    if (!seen || event.created_at > seen.event.created_at) refusedWithdrawals.set(key, { event, count: (seen?.count ?? 0) + 1 });
    else seen.count += 1;
  }
  for (const [accountId, { event, count }] of refusedWithdrawals) {
    const payload = (event.payload ?? {}) as { provider?: string; stop?: boolean };
    add({
      id: `accounts:withdraw:${accountId}`,
      severity: "warning",
      area: "Unipile",
      title: count > 1 ? `Invitation withdrawals refused (${count} today)` : "An invitation withdrawal was refused",
      detail: `${payload.provider || "No reason recorded."}${payload.stop ? " Withdrawals for this account wait until tomorrow." : ""}`,
      ...at(event.workspace_id),
      since: event.created_at,
    });
  }

  // ── Jobs ────────────────────────────────────────────────────────────────
  // Background work that threw past its retries. A failed job is a unit of
  // work the system promised and did not do. Counted over the last day only
  // (`recentFailures`), because the queue keeps old ones long after the cause
  // was fixed.
  for (const [queue, counts] of Object.entries(queueCounts ?? {})) {
    if (counts.failed > 0) {
      add({
        id: `jobs:failed:${queue}`,
        severity: "warning",
        area: "Jobs",
        title: `${counts.failed} failed job${counts.failed === 1 ? "" : "s"} in the ${queue} queue in the last day`,
        detail: counts.reasons.length ? `Most recent: ${counts.reasons.join(" · ")}` : "No reason recorded.",
      });
    }
  }

  // ── AI ──────────────────────────────────────────────────────────────────
  const byAgent = new Map<string, { count: number; last: string; error: string; workspaceId: string }>();
  for (const call of llmFailures ?? []) {
    const prev = byAgent.get(call.agent);
    if (!prev || call.created_at > prev.last) {
      byAgent.set(call.agent, { count: (prev?.count ?? 0) + 1, last: call.created_at, error: String(call.error), workspaceId: call.workspace_id ?? "" });
    } else {
      prev.count += 1;
    }
  }
  for (const [agent, info] of byAgent) {
    add({
      id: `ai:${agent}`,
      severity: info.count >= 5 ? "critical" : "warning",
      area: "AI",
      title: `${info.count} failed ${agent} call${info.count === 1 ? "" : "s"} in the last day`,
      detail: info.error.slice(0, 300),
      ...at(info.workspaceId || null),
      since: info.last,
    });
  }

  // ── Email ───────────────────────────────────────────────────────────────
  if (ctx.env.EMAIL_PROVIDER !== "resend") {
    add({ id: "email:off", severity: "warning", area: "Email", title: "Emails are switched off", detail: `EMAIL_PROVIDER is "${ctx.env.EMAIL_PROVIDER ?? "off"}". Welcome, onboarding, alerts and updates are not being sent. Set it to resend with RESEND_API_KEY and EMAIL_FROM.` });
  } else if (!ctx.env.RESEND_API_KEY || !ctx.env.EMAIL_FROM) {
    add({ id: "email:incomplete", severity: "critical", area: "Email", title: "Email is half configured", detail: "EMAIL_PROVIDER is resend but RESEND_API_KEY or EMAIL_FROM is missing." });
  }
  if (!ctx.env.INTERNAL_API_SECRET) {
    add({ id: "email:no-unsubscribe", severity: "warning", area: "Email", title: "Onboarding and update emails cannot be sent", detail: "INTERNAL_API_SECRET is missing, so no unsubscribe link can be signed." });
  }
  const stuck = (stuckEmails ?? []).filter((e) => age(e.created_at, now) > 30 * 60_000);
  if (stuck.length) {
    add({ id: "email:stuck", severity: "warning", area: "Email", title: `${stuck.length} email${stuck.length === 1 ? "" : "s"} claimed and never sent`, detail: `A run died between claiming and sending: ${[...new Set(stuck.map((e) => e.step))].slice(0, 5).join(", ")}.`, since: stuck.map((e) => e.created_at).sort()[0] ?? null });
  }

  const rank: Record<IssueSeverity, number> = { critical: 0, warning: 1, info: 2 };
  // A workspace an owner hid from the console (migration 0062) raises nothing
  // here either; platform-wide rows carry no workspace and always stay.
  // Read on its own: unreadable (no migration 0062 yet) hides nothing.
  const { data: hiddenRows } = await db.from("workspaces").select("id").eq("console_hidden", true);
  const hidden = new Set((hiddenRows ?? []).map((w) => w.id));
  return issues
    .filter((issue) => !(issue.workspaceId && hidden.has(issue.workspaceId)))
    .sort((a, b) => rank[a.severity] - rank[b.severity] || a.area.localeCompare(b.area));
}

/**
 * Why a search stopped, and what would fix it, for the operator reading Issues.
 *
 * "Nobody scored above the minimum fit of 60" was all the row said, for two
 * different problems (30 Nov 2026): New York Life's places had all been
 * dropped, so its searches ran nationwide and the scorer rightly turned the
 * people down; Nova First's search worked and its titles were simply too
 * broad for plain search. One is ours to fix, the other is the strategy's.
 * Pure: the stop's own counts and the last notes the search recorded.
 */
export function explainSearchStop(payload: Record<string, unknown>, notes: readonly string[]): string {
  const parts = [String(payload.reason ?? "No reason recorded.")];
  const scored = typeof payload.scored === "number" ? payload.scored : null;
  const best = typeof payload.bestScore === "number" ? payload.bestScore : null;
  const ruledOut = typeof payload.disqualified === "number" ? payload.disqualified : 0;
  if (scored !== null) {
    parts.push(`${scored} scored, best ${best ?? 0} of 100${ruledOut ? `, ${ruledOut} ruled out` : ""}.`);
  }

  const places = notes
    .map((n) => n.match(/no location called "([^"]+)"/)?.[1] ?? n.match(/The location "([^"]+)" could not be looked up/)?.[1])
    .filter((p): p is string => Boolean(p));
  const noIndustry = notes.some((n) => /industry filter was dropped/i.test(n));
  if (places.length) {
    parts.push(
      `Searched without ${places.join(", ")}, so it ran wider than the strategy asked. Builds from 30 Nov look these up again; if they still fail, rewrite them on the strategy as LinkedIn names them, like "New York, New York, United States".`,
    );
  } else if (scored !== null && ruledOut * 2 > scored) {
    parts.push("Most were ruled out as the wrong fit, often competitors. Check the strategy's titles and keywords.");
  } else if (scored !== null) {
    parts.push(
      `The search ran as asked${noIndustry ? " (without its industry filter)" : ""}, and the people it returns do not fit the strategy. Add a sharper keyword to its titles, like the kind of business, or use Sales Navigator on that account.`,
    );
  }
  return parts.join(" ");
}
