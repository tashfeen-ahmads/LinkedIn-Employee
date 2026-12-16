import "server-only";
import {
  IDLE_RELEASE_DETAIL,
  CTA_PLACEHOLDER,
  MESSAGE_WEBHOOK_BEAT,
  PACING_LOOP,
  PACING_STALE_MS,
  ctaLinkMissing,
  campaignRunState,
  countSiteFacts,
  SiteFactsSchema,
  FINISHED_AFTER_DAYS,
  STARVED_AFTER_DAYS,
  needsYou,
  readWebhookRefusal,
  type NeedsYouFacts,
  type NeedsYouItem,
} from "@le/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@le/db";
import { localMonth, localMonthStart, noteAllowance, planOf } from "@le/linkedin";
import { CAMPAIGN_CTA_COLUMNS, campaignCtas, type CampaignCtaColumns } from "./campaign-cta";
import { readWorkspaceEntitlement } from "./entitlement";
import { readWarmWaiting, warmWaitingNudge } from "./auto-send";
import { chargesOnChoosing } from "./plans";

/**
 * The facts behind "what needs you", gathered for one workspace.
 *
 * The prose and the ordering live in `@le/shared`; this is the reading. Same
 * split as the daily report, for the same reason: the words are the part three
 * callers must never disagree about, and the queries are a handful of counts.
 *
 * Nothing here is new instrumentation. Every row was already being written —
 * held conversations since the reply gate, unapproved lines since pitches,
 * unlaunched campaigns since week one. The product has been recording what it
 * needs from a person for months and only ever mentioned it one dot at a time.
 *
 * Read from the layout on every page load, so it stays counts and small selects.
 */
export interface NeedsYouResult {
  items: NeedsYouItem[];
  facts: NeedsYouFacts;
}

export async function loadNeedsYou(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  now: Date = new Date(),
  /** The reader, whose own profile's posts are counted. */
  userId?: string,
): Promise<NeedsYouResult> {
  const head = { count: "exact" as const, head: true };

  const [
    { data: beat },
    { data: webhookBeat },
    account,
    { data: holds },
    pitches,
    hooks,
    strategies,
    approvedStrategies,
    { data: unlaunched },
    { data: thin },
    released,
    launched,
    posts,
    entitlement,
    { data: trial },
  ] = await Promise.all([
    supabase.from("worker_heartbeats").select("beat_at").eq("name", PACING_LOOP).maybeSingle(),
    // What the webhook endpoint itself recorded, not whether a secret is set
    // (rule 46). A check that asks about configuration passes while every
    // delivery is being refused.
    supabase
      .from("worker_heartbeats")
      .select("detail")
      .eq("name", MESSAGE_WEBHOOK_BEAT)
      .maybeSingle(),
    supabase
      .from("linkedin_accounts")
      .select("id", head)
      .eq("workspace_id", workspaceId)
      .eq("status", "active"),
    /*
     * The holds themselves rather than a count, because the kind decides which
     * row a hold belongs to and which button it carries. A null kind is an
     * older row from before kinds existed, and it is read as a reply — that is
     * what those were.
     */
    supabase
      .from("conversations")
      .select("needs_human_kind")
      .eq("workspace_id", workspaceId)
      .eq("needs_human", true)
      .limit(500),
    supabase
      .from("pitches")
      .select("id", head)
      .eq("workspace_id", workspaceId)
      .is("approved_at", null),
    supabase.from("hooks").select("id", head).eq("workspace_id", workspaceId).is("approved_at", null),
    // A strategy somebody has explicitly set aside is not waiting for them.
    supabase
      .from("customer_profiles")
      .select("id", head)
      .eq("workspace_id", workspaceId)
      .is("approved_at", null)
      .eq("do_not_pursue", false),
    supabase
      .from("customer_profiles")
      .select("id", head)
      .eq("workspace_id", workspaceId)
      .not("approved_at", "is", null),
    supabase
      .from("campaigns")
      .select(`id, ${CAMPAIGN_CTA_COLUMNS}`)
      .eq("workspace_id", workspaceId)
      .eq("status", "draft")
      .limit(200),
    /*
     * People about to be invited with no note of their own, who would get
     * the campaign's standard line (rule 16). A note a person cleared on
     * purpose (`invite_note_edited`) is their choice and is not raised.
     *
     * Blank only, never `invite_note_thin`: a thin note was written for the
     * person from all there is to know about them, and rewriting it finds
     * nothing new, so a row offering to was a promise with no action behind
     * it. Queued only: a note already sent cannot be rewritten. Distinct in
     * memory because PostgREST has no `distinct`.
     */
    supabase
      .from("campaign_prospects")
      .select("campaign_id")
      .eq("workspace_id", workspaceId)
      .eq("status", "queued")
      .is("invite_note", null)
      .eq("invite_note_edited", false)
      .limit(1000),
    // Released after a fortnight unused (rule 63): the row says reconnect to
    // start campaigns rather than reading as a fault.
    supabase
      .from("linkedin_accounts")
      .select("id", head)
      .eq("workspace_id", workspaceId)
      .eq("status", "disconnected")
      .eq("status_detail", IDLE_RELEASE_DETAIL),
    // Nothing launched yet: somebody who opened the app before launching
    // (rule 65) still has setup to finish, and the list says so.
    supabase.from("campaigns").select("id", head).eq("workspace_id", workspaceId).not("launched_at", "is", null),
    // The reader's own unread posts: a post goes on one person's profile.
    userId
      ? supabase
          .from("linkedin_posts")
          .select("id", head)
          .eq("workspace_id", workspaceId)
          .eq("user_id", userId)
          .eq("status", "draft")
          .is("approved_at", null)
      : Promise.resolve({ count: 0, error: null }),
    // Read through the worker's own rule, so the list never says paused while
    // the campaigns are sending, or the reverse.
    readWorkspaceEntitlement(supabase, workspaceId),
    supabase.from("workspaces").select("trial_ends_at").eq("id", workspaceId).maybeSingle(),
  ]);

  const stamped = beat?.beat_at ? Date.parse(beat.beat_at) : null;

  // One reading, shared with the operator console. Two copies of this
  // expression is one rule with two answers, and the screen somebody happens
  // to be looking at becomes the true one.
  const webhookRefused = readWebhookRefusal(webhookBeat?.detail ?? null);

  let heldReplies = 0;
  let heldBookings = 0;
  let heldForCopy = 0;
  for (const row of holds ?? []) {
    if (row.needs_human_kind === "booking") heldBookings += 1;
    else if (row.needs_human_kind === "copy") heldForCopy += 1;
    else heldReplies += 1;
  }

  /*
   * A campaign asking somebody to click a link it does not have.
   *
   * Read through `campaignCtas` and `ctaLinkMissing` rather than by testing the
   * columns here: the linked library row wins over the campaign's own (rule
   * 36), and a meeting campaign with no URL of its own still sends one — the
   * rep's scheduling link or this product's booking page — so it is never
   * missing a destination. The campaign page reads the same two.
   */
  const unlaunchedCtas = await campaignCtas(supabase, workspaceId, (unlaunched ?? []) as CampaignCtaColumns[]);

  const unlaunchedIds = (unlaunched ?? []).map((c) => c.id);
  // A draft is a list once somebody is on it (rule 79): an empty one is a
  // search still building, and "ready but not launched" over it is untrue.
  // Counted per draft, so a thousand-row cap never hides one.
  const readyLists = (
    await Promise.all(
      unlaunchedIds.slice(0, 50).map(async (id) => {
        const { count } = await supabase
          .from("campaign_prospects")
          .select("id", { count: "exact", head: true })
          .eq("workspace_id", workspaceId)
          .eq("campaign_id", id)
          .eq("status", "queued");
        return (count ?? 0) > 0;
      }),
    )
  ).filter(Boolean).length;
  const { data: steps } = unlaunchedIds.length
    ? await supabase
        .from("campaign_steps")
        .select("campaign_id, message")
        .in("campaign_id", unlaunchedIds)
        .limit(1000)
    : { data: [] };

  const usesPlaceholder = new Set(
    (steps ?? [])
      .filter((step) => (step.message ?? "").includes(CTA_PLACEHOLDER))
      .map((step) => step.campaign_id),
  );

  const campaignsMissingCta = (unlaunched ?? []).filter((campaign) => {
    if (!usesPlaceholder.has(campaign.id)) return false;
    const cta = unlaunchedCtas.get(campaign.id);
    return cta ? ctaLinkMissing(cta) : false;
  }).length;

  /*
   * Meeting campaigns running on hours nobody chose: an owner with neither
   * saved availability nor their own scheduling link (rule 31). "Meeting" is
   * what the campaign actually asks for, through its library entry.
   */
  const { data: runningCampaigns } = await supabase
    .from("campaigns")
    .select(`id, owner_user_id, search_exhausted, customer_profile_id, launched_at, linkedin_account_id, ${CAMPAIGN_CTA_COLUMNS}`)
    .eq("workspace_id", workspaceId)
    .eq("status", "running");
  const runningCtas = await campaignCtas(supabase, workspaceId, (runningCampaigns ?? []) as CampaignCtaColumns[]);
  const meetingCampaigns = (runningCampaigns ?? []).filter((c) => runningCtas.get(c.id)?.kind === "meeting");
  const owners = [...new Set(meetingCampaigns.map((c) => c.owner_user_id).filter(Boolean))] as string[];
  let meetingHoursUnset = false;
  let calendarFailing = false;
  if (owners.length) {
    // A connected calendar that broke offers nobody a time (rule 76).
    const { data: calendars, error: calendarError } = await supabase
      .from("integrations")
      .select("user_id, status")
      .eq("workspace_id", workspaceId)
      .in("kind", ["google_calendar", "microsoft_calendar"])
      .in("user_id", owners);
    calendarFailing = !calendarError && (calendars ?? []).some((row) => row.status !== "active");
  }
  if (owners.length) {
    const [{ data: set, error: setError }, { data: links, error: linkError }] = await Promise.all([
      supabase.from("availability").select("user_id").eq("workspace_id", workspaceId).in("user_id", owners),
      supabase.from("profiles").select("id, booking_url").in("id", owners),
    ]);
    // A read that failed says nothing either way, so it raises nothing.
    if (!setError && !linkError) {
      const covered = new Set([
        ...(set ?? []).map((row) => row.user_id),
        ...(links ?? []).filter((row) => row.booking_url).map((row) => row.id),
      ]);
      meetingHoursUnset = owners.some((owner) => !covered.has(owner));
    }
  }

  const inviteBacklog = await readInviteBacklog(supabase, workspaceId, now);
  // Warm replies waiting a day with auto-send off, on a plan where turning it
  // on would change something (`warmWaitingNudge`).
  const warmRepliesWaiting = warmWaitingNudge(
    await readWarmWaiting(supabase, workspaceId, now).catch(() => null),
    entitlement?.features.autopilotReplies,
  );

  const quietRunning = await quietRunningCampaigns(
    supabase,
    workspaceId,
    (runningCampaigns ?? []) as unknown as RunningCampaign[],
    entitlement ? entitlement.canSend : null,
    now,
  );

  const thinNotes = await thinNoteCampaigns(
    supabase,
    workspaceId,
    [...new Set((thin ?? []).map((row) => row.campaign_id))],
    now,
  );

  const learnedUnconfirmed = await readLearnedUnconfirmed(supabase, workspaceId);

  const facts: NeedsYouFacts = {
    loopStalled: stamped === null || now.getTime() - stamped > PACING_STALE_MS,
    linkedInConnected: (account.count ?? 0) > 0,
    linkedInReleasedIdle: (released.count ?? 0) > 0,
    webhookRefused,
    heldReplies,
    heldBookings,
    // A conversation held for copy is the follow-up itself waiting, which is
    // why it is counted here and not as a reply: the action is on the Agents
    // screen, and there is no draft in the inbox to read.
    heldForCopy,
    pitchesUnapproved: pitches.count ?? 0,
    hooksUnapproved: hooks.count ?? 0,
    strategiesUnapproved: strategies.count ?? 0,
    strategiesApproved: approvedStrategies.count ?? 0,
    meetingHoursUnset,
    calendarFailing,
    campaignsUnlaunched: readyLists,
    campaignsWithThinNotes: thinNotes.total,
    campaignsWithThinNotesDraft: thinNotes.drafts,
    campaignsMissingCta,
    // A read that failed is not "never launched": that would put a setup row
    // on a workspace with live campaigns.
    setupUnfinished: !launched.error && (launched.count ?? 0) === 0,
    postsWaiting: posts.error ? 0 : (posts.count ?? 0),
    plan: entitlement
      ? {
          stopped: !entitlement.canSend,
          trialDaysLeft: entitlement.trialDaysLeft,
          chargesNow: chargesOnChoosing(trial?.trial_ends_at ?? null, now),
        }
      : null,
    inviteBacklog,
    campaignsFinished: quietRunning.finished,
    campaignsSharing: quietRunning.sharing,
    warmRepliesWaiting,
    learnedUnconfirmed,
  };

  return { items: needsYou(facts), facts };
}

/**
 * The newest read of the business finished, found something, and nobody
 * confirmed it (rule 80). A read that failed says nothing, so it raises nothing.
 */
export async function readLearnedUnconfirmed(supabase: SupabaseClient<Database>, workspaceId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("website_research")
    .select("status, facts, confirmed_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(1);
  const run = data?.[0];
  if (error || !run || run.status !== "done" || run.confirmed_at) return false;
  const facts = SiteFactsSchema.safeParse(run.facts);
  return facts.success && countSiteFacts(facts.data) > 0;
}

type RunningCampaign = {
  id: string;
  search_exhausted: boolean | null;
  customer_profile_id: string | null;
  launched_at: string | null;
  linkedin_account_id: string | null;
};

/**
 * Running campaigns that send nobody: nobody left (`finished`) or starved by
 * the other campaigns on their account (`sharing_allowance`), read through
 * `campaignRunState`, the cards' own reading. Queued is the raw status here,
 * not net of exclusions: the overview reads counts, never the people. A read
 * that failed raises nothing (rule 17).
 */
async function quietRunningCampaigns(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  running: RunningCampaign[],
  canSend: boolean | null,
  now: Date,
): Promise<{ finished: number; sharing: number }> {
  if (!running.length || canSend === false) return { finished: 0, sharing: 0 };
  const ids = running.map((c) => c.id);
  const windowDays = Math.max(FINISHED_AFTER_DAYS, STARVED_AFTER_DAYS) + 1;
  const since = new Date(now.getTime() - windowDays * 86_400_000).toISOString();
  const [{ data: queued, error: queuedError }, { data: invited, error: invitedError }] = await Promise.all([
    supabase
      .from("campaign_prospects")
      .select("campaign_id")
      .eq("workspace_id", workspaceId)
      .eq("status", "queued")
      .in("campaign_id", ids)
      .limit(5000),
    // Only inside the window: an invitation older than it is the same answer
    // as none, and the window keeps this to a handful of rows.
    supabase
      .from("campaign_prospects")
      .select("campaign_id, invited_at")
      .eq("workspace_id", workspaceId)
      .in("campaign_id", ids)
      .gte("invited_at", since)
      .limit(5000),
  ]);
  if (queuedError || invitedError) return { finished: 0, sharing: 0 };
  const queuedBy = new Map<string, number>();
  for (const row of queued ?? []) queuedBy.set(row.campaign_id, (queuedBy.get(row.campaign_id) ?? 0) + 1);
  const lastBy = new Map<string, string>();
  for (const row of invited ?? []) {
    const at = row.invited_at as string | null;
    if (at && (!lastBy.has(row.campaign_id) || at > lastBy.get(row.campaign_id)!)) lastBy.set(row.campaign_id, at);
  }
  const onAccount = new Map<string, number>();
  for (const c of running) if (c.linkedin_account_id) onAccount.set(c.linkedin_account_id, (onAccount.get(c.linkedin_account_id) ?? 0) + 1);

  let finished = 0;
  let sharing = 0;
  for (const c of running) {
    const state = campaignRunState({
      status: "running",
      canSend,
      queued: queuedBy.get(c.id) ?? 0,
      searchExhausted: Boolean(c.search_exhausted),
      hasStrategy: Boolean(c.customer_profile_id),
      lastInvitedAt: lastBy.get(c.id) ?? null,
      launchedAt: c.launched_at,
      otherRunningOnAccount: Math.max(0, (onAccount.get(c.linkedin_account_id ?? "") ?? 0) - 1),
      now,
    });
    if (state === "finished") finished += 1;
    else if (state === "sharing_allowance") sharing += 1;
  }
  return { finished, sharing };
}

/**
 * The largest pile of unanswered invitations on any of the workspace's
 * accounts, and whether its owner has let Nora clear the old ones.
 *
 * Read on its own, from columns migration 0063 added, so a database without
 * them answers null here and every other row on the list still renders. A
 * read that failed says nothing rather than "no backlog" (rule 17).
 */
async function readInviteBacklog(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  now: Date,
): Promise<NeedsYouFacts["inviteBacklog"]> {
  const [{ data: accounts, error: accountError }, { data: ws, error: wsError }] = await Promise.all([
    supabase
      .from("linkedin_accounts")
      .select("pending_invites, invites_paused_until")
      .eq("workspace_id", workspaceId)
      .eq("status", "active"),
    supabase.from("workspaces").select("withdraw_old_invites").eq("id", workspaceId).maybeSingle(),
  ]);
  if (accountError || wsError || !ws) return null;
  const largest = (accounts ?? [])
    .filter((a) => typeof a.pending_invites === "number")
    .sort((a, b) => (b.pending_invites ?? 0) - (a.pending_invites ?? 0))[0];
  if (!largest) return null;
  return {
    pending: largest.pending_invites ?? 0,
    held: Boolean(largest.invites_paused_until && Date.parse(largest.invites_paused_until) > now.getTime()),
    cleanupOn: ws.withdraw_old_invites === true,
  };
}

/**
 * Which of the campaigns with blank queued notes are worth raising.
 *
 * Not one whose account's free notes are spent for the month: LinkedIn
 * then takes the invitation without any note (rule 62), so nobody reads the
 * note whatever it says, and rewriting it would be work with no effect. The
 * month is read through `noteAllowance`, the send path's own reading, in the
 * account owner's zone.
 */
async function thinNoteCampaigns(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  ids: string[],
  now: Date,
): Promise<{ total: number; drafts: number }> {
  if (!ids.length) return { total: 0, drafts: 0 };
  const { data: campaigns } = await supabase
    .from("campaigns")
    .select("id, status, linkedin_account_id")
    .eq("workspace_id", workspaceId)
    .in("id", ids);
  // Drafts only. On a launched campaign Nora writes the missing notes itself
  // within the hour (`fillMissingNotes`), so a row there was a chore nobody
  // had to do, and it sat on the overview every day. Before launch is when a
  // person reads the list, and a gap the writer could not fill is theirs to see.
  const live = (campaigns ?? []).filter((c) => c.status === "draft");
  const accountIds = [...new Set(live.map((c) => c.linkedin_account_id).filter(Boolean))] as string[];
  const { data: accounts } = accountIds.length
    ? await supabase
        .from("linkedin_accounts")
        .select("id, user_id, has_premium, has_sales_navigator, notes_exhausted_month")
        .eq("workspace_id", workspaceId)
        .in("id", accountIds)
    : { data: [] as Array<{ id: string; user_id: string; has_premium: boolean | null; has_sales_navigator: boolean | null; notes_exhausted_month: string | null }> };
  const userIds = [...new Set((accounts ?? []).map((a) => a.user_id).filter(Boolean))];
  const { data: owners } = userIds.length
    ? await supabase.from("profiles").select("id, timezone").in("id", userIds)
    : { data: [] as Array<{ id: string; timezone: string | null }> };
  const zone = new Map((owners ?? []).map((o) => [o.id, o.timezone || "UTC"]));
  const zoneOf = (userId: string) => {
    const tz = zone.get(userId) ?? "UTC";
    try {
      localMonth(now, tz);
      return tz;
    } catch {
      return "UTC";
    }
  };
  const verdicts = await Promise.all(
    (accounts ?? []).map(async (a) => {
      const tz = zoneOf(a.user_id);
      const plan = planOf(a);
      // The send path's own count: invitations this month that carried a note.
      const sent = plan === "basic" ? await notesSentThisMonth(supabase, a.id, tz, now) : 0;
      const allowance = noteAllowance({
        plan,
        notesSentThisMonth: sent,
        exhaustedMonth: a.notes_exhausted_month,
        month: localMonth(now, tz),
      });
      return allowance.allowed ? null : a.id;
    }),
  );
  const spent = new Set(verdicts.filter((id): id is string => Boolean(id)));
  const raised = live.filter((c) => !c.linkedin_account_id || !spent.has(c.linkedin_account_id));
  return { total: raised.length, drafts: raised.filter((c) => c.status === "draft").length };
}

/**
 * Invitations an account sent this month with a note, in its owner's month.
 * The same reading as the send path's (`notesSentThisMonth` in the worker's
 * `linkedin-action.ts`): invited this month, less those that went without one.
 */
async function notesSentThisMonth(
  supabase: SupabaseClient<Database>,
  accountId: string,
  timezone: string,
  now: Date,
): Promise<number> {
  const { data: campaigns } = await supabase.from("campaigns").select("id").eq("linkedin_account_id", accountId);
  const ids = (campaigns ?? []).map((c) => c.id);
  if (!ids.length) return 0;
  const since = localMonthStart(now, timezone).toISOString();
  const [{ count: invited }, { count: withoutNote }] = await Promise.all([
    supabase.from("campaign_prospects").select("id", { count: "exact", head: true }).in("campaign_id", ids).gte("invited_at", since),
    supabase
      .from("campaign_prospects")
      .select("id", { count: "exact", head: true })
      .in("campaign_id", ids)
      .gte("invited_at", since)
      .eq("invite_note_sent", false),
  ]);
  return Math.max(0, (invited ?? 0) - (withoutNote ?? 0));
}
