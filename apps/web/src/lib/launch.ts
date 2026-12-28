import "server-only";
import { isIdleReleased, isImportHold } from "@le/shared";
import { createClient } from "@/lib/supabase-server";
import { callWorker } from "@/lib/worker";
import { launchBlockerList, type LaunchBlockerCode, type LaunchState } from "@/lib/campaign";
import { readWorkspaceEntitlement } from "@/lib/entitlement";

/**
 * Launching a campaign, in one definition.
 *
 * Two screens launch: the campaign page, and the last step of onboarding,
 * where a new customer's first campaign goes live. They must refuse for the
 * same reasons and start sending the same way, so neither carries its own
 * copy — two copies of the one action that reaches strangers is how one of
 * them comes to skip a check.
 */
export type LaunchOutcome =
  | { status: "missing" }
  | { status: "blocked"; blockers: string[]; codes: LaunchBlockerCode[] }
  | { status: "failed" }
  /** Running. `kicked` is whether the sending loop answered the press. */
  | { status: "launched"; kicked: boolean };

/** Which screen a launch was pressed on, for `launch.blocked`. */
export type LaunchSource = "onboarding" | "campaign" | "builder";

/**
 * Records a refused launch (rule 79): which blockers, how many people were
 * waiting on the list and where it was pressed. Codes and counts only, never
 * a name or a note (rule 15). 21 drafts sat built and never launched on 16 Dec
 * 2026 and nothing recorded a single refused press, so nobody could say which
 * blocker was costing the launches.
 *
 * Never fails the press: the refusal is already the answer the person gets.
 */
export async function recordLaunchBlocked(
  supabase: Awaited<ReturnType<typeof createClient>>,
  input: {
    workspaceId: string;
    userId: string;
    campaignId: string;
    codes: readonly LaunchBlockerCode[];
    people: number;
    source: LaunchSource;
  },
): Promise<void> {
  const { error } = await supabase.from("events").insert({
    workspace_id: input.workspaceId,
    name: "launch.blocked",
    actor_user_id: input.userId,
    subject_type: "campaign",
    subject_id: input.campaignId,
    payload: { codes: [...input.codes], people: input.people, source: input.source } as never,
  });
  if (error) console.error(`[campaign] launch.blocked event: ${error.message}`);
}

/** Reads exactly what launchBlockers needs, for the re-check at the moment of the press. */
export async function launchState(campaignId: string, workspaceId: string): Promise<LaunchState | null> {
  const supabase = await createClient();
  const { data: campaign } = await supabase
    .from("campaigns")
    .select("connection_note, daily_invite_cap, linkedin_account_id, launched_at")
    .eq("id", campaignId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!campaign) return null;

  const [{ data: steps }, { data: queuedNotes, count }, { data: account }, entitlement] = await Promise.all([
    supabase.from("campaign_steps").select("message, delay_days").eq("campaign_id", campaignId),
    supabase
      .from("campaign_prospects")
      // The notes as well as the count: launchBlockers holds each person's
      // note to LinkedIn's cap, and the re-check must see what the page saw.
      .select("invite_note, next_action_at", { count: "exact" })
      .eq("campaign_id", campaignId)
      .eq("status", "queued"),
    supabase
      .from("linkedin_accounts")
      .select("status, status_detail")
      .eq("id", campaign.linkedin_account_id)
      .maybeSingle(),
    // The worker's own reading of the plan (rule 67): launching a campaign the
    // loop will skip every tick is a "running" that sends nobody.
    readWorkspaceEntitlement(supabase, workspaceId),
  ]);

  // At most a few hundred can wait (`IMPORT_MAX_WAITING`), so the rows show them all.
  const opening = (queuedNotes ?? []).filter((row) => isImportHold(row.next_action_at)).length;
  return {
    connectionNote: campaign.connection_note,
    steps: (steps ?? []).map((s) => ({ message: s.message, delayDays: s.delay_days })),
    dailyInviteCap: campaign.daily_invite_cap,
    prospectCount: Math.max(0, (count ?? 0) - opening),
    openingProfiles: opening,
    accountStatus: account?.status ?? null,
    accountReleasedIdle: isIdleReleased(account),
    inviteNotes: (queuedNotes ?? []).map((row) => row.invite_note),
    resuming: Boolean(campaign.launched_at),
    plan: entitlement ? { canSend: entitlement.canSend, reason: entitlement.reason } : null,
  };
}

/**
 * Re-checks the blockers, sets the campaign running and tells the worker.
 *
 * The blockers are re-checked here and not only rendered as a disabled button:
 * a form can be submitted by anyone who can reach the route, and launching is
 * the action that reaches strangers.
 */
export async function launch(
  campaignId: string,
  session: { workspaceId: string; userId: string },
  source: LaunchSource = "campaign",
): Promise<LaunchOutcome> {
  const state = await launchState(campaignId, session.workspaceId);
  if (!state) return { status: "missing" };
  const supabase = await createClient();
  const list = launchBlockerList(state);
  if (list.length > 0) {
    const codes = list.map((blocker) => blocker.code);
    await recordLaunchBlocked(supabase, {
      workspaceId: session.workspaceId,
      userId: session.userId,
      campaignId,
      codes,
      people: state.prospectCount,
      source,
    });
    return { status: "blocked", blockers: list.map((blocker) => blocker.text), codes };
  }

  // The first launch only, and before the status. Every reader of
  // `launched_at` means "first went live" (refill's day of grace, idle
  // release, the console's "launched", the end of setup), and stamping it on
  // every resume held a resumed campaign's refill off for a day. Stamped
  // first and checked, so a campaign is never running with no launch on
  // record, which would send its owner back to setup while it sends.
  const { error: stampError } = await supabase
    .from("campaigns")
    .update({ launched_at: new Date().toISOString() })
    .eq("id", campaignId)
    .eq("workspace_id", session.workspaceId)
    .is("launched_at", null);
  if (stampError) {
    console.error(`[campaign] launch stamp: ${stampError.message}`);
    return { status: "failed" };
  }

  // Checked by the rows it changed: an update that matched nothing (refused,
  // or the campaign gone since the read above) launched nothing, and saying
  // "launched" over it is a live campaign on no screen but this one.
  const { data: updated, error } = await supabase
    .from("campaigns")
    .update({ status: "running" })
    .eq("id", campaignId)
    .eq("workspace_id", session.workspaceId)
    .select("id");
  if (error || !updated?.length) {
    if (error) console.error(`[campaign] launch: ${error.message}`);
    return { status: "failed" };
  }
  // A round trip to the worker rather than a row the schedule notices later:
  // a worker that was not running used to produce no error at all, and the
  // first invitation is paced from the press rather than the next tick.
  const kicked = await callWorker("/jobs/campaign-tick", {
    workspaceId: session.workspaceId,
    userId: session.userId,
    campaignId,
  });
  if (!kicked.ok) console.error(`[campaign] campaign-tick not reached: ${kicked.error}`);
  return { status: "launched", kicked: kicked.ok };
}
