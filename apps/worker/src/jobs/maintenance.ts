import { LINKEDIN_LIMITS, MAINTENANCE_BEAT, countFunnel } from "@le/shared";
import { backfillProspectFields } from "./backfill-fields.js";
import type { WorkerContext } from "../context.js";
import { pollHealth, recoverAccounts } from "../accounts.js";
import { readOwnProfiles } from "./own-profile.js";
import { recordEvent } from "../context.js";
import { detectAcceptedInvitations } from "./acceptance.js";
import { recoverThrottledProspects, unstickProspects } from "./unstick.js";
import { seedMissingAgents } from "./seed-agent.js";
import { syncCalendarFeeds } from "./calendar-feed.js";
import { runLifecycleEmails } from "./lifecycle.js";
import { runRetentionSweep } from "./retention.js";
import { fillMissingNotes } from "./rewrite-notes.js";
import { repairCopy, repairSeededLines } from "./repair-copy.js";
import { fillFirstMessages } from "./first-message.js";
import { releaseIdleAccounts, releaseSignedOutAccounts } from "./idle-accounts.js";
import { writeWeeklyPosts } from "./weekly-posts.js";
import { releaseDuplicateAccounts } from "./duplicate-accounts.js";
import { enqueueOnce, jobId } from "../queues.js";
import type { Queues } from "../queues.js";
import { recordBeat } from "../heartbeat.js";
import { flagForHuman } from "../holds.js";
import { campaignSteps, ownSequence } from "../sequence.js";

/**
 * Nightly housekeeping:
 *  - poll every connected account's health, so a restriction is caught within
 *    a day even if no action happened to hit it;
 *  - notice which invitations were accepted, which is what starts the
 *    follow-up sequence;
 *  - close campaign prospects whose sequence has run out;
 *  - erase prospect data held past the workspace's retention limit;
 *  - re-enqueue approved replies that were never dispatched;
 *  - flag accounts whose acceptance rate has fallen far enough to attract
 *    LinkedIn's attention;
 *  - nudge a workspace stuck on one setup step, and warn a trial that is
 *    nearly up.
 *
 * **Every step is independent.** They used to run as a bare sequence after the
 * first three, so one throw — a 500 from the provider inside acceptance
 * detection is entirely ordinary — skipped everything below it: approved
 * replies left undispatched, invitations never withdrawn, nudges never sent,
 * and the retention sweep, which is a promise about other people's data, not
 * run at all. Silently, at three in the morning, for as many nights as it kept
 * throwing.
 *
 * And the run stamps a heartbeat carrying **which steps failed**, for the same
 * reason the pacing loop does (rule 21): a night where maintenance found
 * nothing to do and a month where it never ran are the same absence of output
 * from every screen in this product.
 */
export async function runMaintenance(
  ctx: WorkerContext,
  queues: Queues,
  now: Date = new Date(),
): Promise<void> {
  const { db } = ctx;
  const failures: Record<string, string> = {};
  const done: Record<string, number> = {};

  /**
   * One step of the night. A failure is recorded and the night continues.
   *
   * The alternative is what this used to do: stop, having half-finished, with
   * nothing but a log line to say which half.
   */
  const step = async (name: string, run: () => Promise<number | void>): Promise<void> => {
    try {
      const count = await run();
      if (typeof count === "number") done[name] = count;
    } catch (err) {
      failures[name] = err instanceof Error ? err.message : String(err);
      console.error(`maintenance step failed: ${name}`, err);
    }
  };

  // Company and title, read out of the headline for every row that never got
  // them. Cheap, local, and it only ever fills a blank.
  await step("backfillProspectFields", () => backfillProspectFields(db));

  const { data: accounts } = await db
    .from("linkedin_accounts")
    .select("id, workspace_id, status, provider_account_id")
    // `restricted` too: a LinkedIn restriction usually lifts, and an account
    // left out of this poll could never be seen recovering (Monic, 16 Nov).
    .in("status", ["active", "warning", "restricted"]);

  // Before polling: repair any account whose stored id the provider has
  // replaced. Polling first asks about an id that is already gone, marks the
  // row dead, and never looks for the live account sitting beside it.
  await step("recover-accounts", async () => {
    const run = await recoverAccounts(db, ctx.linkedin);
    // A list call that was refused touched no row, which is correct — but it
    // is not a night with nothing to fix, and recording it as `0` is how this
    // deployment wrote down a clean sweep while the provider was answering
    // `401 Missing credentials` to everything. Raised so it lands in
    // `failed`, where the next step's own failure already lands.
    if (run.unreachable) throw new Error(`could not list provider accounts: ${run.unreachable}`);
    return run.repaired;
  });

  // Per account, not per loop: one restricted account must not stop the others
  // being checked.
  for (const account of accounts ?? []) {
    await step(`health:${account.id}`, () =>
      pollHealth(db, ctx.linkedin, account, { email: ctx.email, appUrl: ctx.env.APP_URL }),
    );
  }

  // Re-read every connected calendar feed before anything offers times today.
  // A failure here marks the feed and keeps yesterday's intervals.
  await step("calendar-feeds", () => syncCalendarFeeds(ctx));

  await step("acceptance", () => detectAcceptedInvitations(ctx, now));
  // Belt and braces: the hourly job does this too, and a stall is the one
  // failure that is invisible from every screen.
  await step("unstick", () => unstickProspects(ctx.db, now));
  await step("recover-throttled", () => recoverThrottledProspects(ctx.db, now));
  // A workspace that onboarded before agents existed still gets one.
  await step("seed-agents", () => seedMissingAgents(ctx.db));
  // Who is sending, from their own LinkedIn profile (rule 73).
  await step("own-profiles", () => readOwnProfiles(ctx, { limit: 50 }));
  await step("approved-drafts", () => sweepApprovedDrafts(ctx, queues, now));
  await step("stuck-sending-drafts", () => sweepStuckSendingDrafts(ctx, now));
  await step("acceptance-rates", () => flagPoorAcceptanceRates(ctx));
  // Invitations are withdrawn hourly inside each owner's working hours
  // (`withdrawStaleInvites`), not here at three in the morning.
  await step("close-exhausted", () => closeExhaustedSequences(ctx, now));
  // After acceptance and withdrawals, which still need the account. An account
  // with no running campaign and nothing done for a fortnight is billed for
  // nothing; it is released and the rep is told to reconnect (rule 63).
  await step("release-idle-accounts", async () => (await releaseIdleAccounts(ctx, now)).released);
  await step("release-signed-out-accounts", async () => (await releaseSignedOutAccounts(ctx, now)).released);
  // A second account for somebody who already has a working one is billed
  // monthly and used by nothing. After recovery, so a re-pointed row counts.
  await step("release-duplicate-accounts", async () => (await releaseDuplicateAccounts(ctx)).released);
  await step("lifecycle-emails", () => runLifecycleEmails(ctx, now));
  await step("repair-seeded-lines", async () => {
    const tally = await repairSeededLines(ctx);
    return tally.offers + tally.openers;
  });
  await step("repair-copy", async () => (await repairCopy(ctx)).repaired);
  // After the repair, so a note it could not fix and cleared is written again
  // tonight rather than sent as the campaign's standard line. A fresh note
  // passes the same checks on its way in (rule 66).
  await step("fill-missing-notes", () => fillMissingNotes(ctx, now));
  await step("first-messages", () => fillFirstMessages(ctx));
  // This week's posts for each rep's own profile, drafts only (rule 69).
  await step("weekly-posts", () => writeWeeklyPosts(ctx, now));
  // Failed jobs older than a week. `removeOnFail: { age }` only runs when
  // another job in the same queue fails, so a queue that stopped failing kept
  // its old failures indefinitely and they read as current faults.
  await step("clean-failed-jobs", () => cleanFailedJobs(queues));
  // Last, and never skipped because something above it threw: this one is a
  // promise about how long other people's data is kept.
  await step("retention", () => runRetentionSweep(ctx, now));

  const failed = Object.keys(failures);
  await recordBeat(
    db,
    MAINTENANCE_BEAT,
    {
      done,
      failed,
      failures,
      accounts: accounts?.length ?? 0,
      // Named rather than inferred from an empty `failures`, because "every
      // step worked" and "the stamp is from an older build that did not record
      // failures" are not the same claim.
      ok: failed.length === 0,
    },
    now,
  );

  if (failed.length) {
    console.error(`maintenance finished with ${failed.length} failed step(s): ${failed.join(", ")}`);
  }
}

async function closeExhaustedSequences(ctx: WorkerContext, now: Date): Promise<void> {
  const { data: rows } = await ctx.db
    .from("campaign_prospects")
    .select("id, campaign_id, variant_id, status, last_step_sent")
    .in("status", ["messaged_1", "messaged_2", "messaged_3"])
    .is("next_action_at", null)
    .limit(500);

  // One read per distinct campaign, not one per prospect: 500 exhausted
  // prospects usually belong to a handful of campaigns.
  const stepsByCampaign = new Map<string, Awaited<ReturnType<typeof campaignSteps>>>();
  for (const campaignId of new Set((rows ?? []).map((row) => row.campaign_id))) {
    stepsByCampaign.set(campaignId, await campaignSteps(ctx.db, campaignId));
  }

  for (const row of rows ?? []) {
    /*
     * Over when *this person's* sequence has no next step, resolved exactly as
     * the send path resolves it (rule 28).
     *
     * It counted every step on the campaign, angles and all. A campaign with
     * two angles of three steps each has six rows in `campaign_steps`, nobody
     * on it ever sends six messages, and so nobody on an angled campaign was
     * ever closed — they sat in `messaged_3` for ever, counted by the funnel
     * as a conversation still in progress.
     */
    const own = ownSequence(stepsByCampaign.get(row.campaign_id) ?? [], row.variant_id ?? null);
    const next = (row.last_step_sent ?? 0) + 1;
    if (own.some((step) => step.step_number === next)) continue;

    // This exact reason is what lets a reply to the last message reopen the
    // row (`SEQUENCE_COMPLETED` in inbound.ts): the sequence ran out, nobody
    // said no, so an answer is still this campaign's reply to count.
    await ctx.db
      .from("campaign_prospects")
      .update({ status: "closed", status_reason: "sequence completed", closed_at: now.toISOString() })
      .eq("id", row.id)
      // Only if nothing moved it since the read. A reply that landed in
      // between is a conversation, and closing it would end one in progress.
      .eq("status", row.status)
      .is("next_action_at", null);
  }
}

/**
 * Re-enqueues replies a human approved but that never reached LinkedIn.
 *
 * The web app enqueues the send itself; if the worker was down at that moment
 * the row sits approved forever and the prospect is simply left hanging. This
 * is the safety net the inbox promises.
 *
 * A short grace period avoids racing the enqueue that just happened.
 */
/**
 * A reply claimed for sending that never finished: the worker stopped between
 * the claim and the provider's answer. Whether it reached LinkedIn is unknown,
 * so it is never sent again by a machine; the rep is asked to look, which
 * costs a glance, where guessing wrong costs the same message twice.
 */
export async function sweepStuckSendingDrafts(ctx: WorkerContext, now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - 30 * 60_000).toISOString();
  const { data: stuck } = await ctx.db
    .from("reply_drafts")
    .select("id, conversation_id, workspace_id")
    .eq("status", "sending")
    .lt("sending_at", cutoff)
    .limit(100);
  let held = 0;
  for (const draft of stuck ?? []) {
    const { data: moved } = await ctx.db
      .from("reply_drafts")
      .update({ status: "failed" })
      .eq("id", draft.id)
      .eq("status", "sending")
      .select("id");
    if (!moved?.length) continue;
    held += 1;
    await flagForHuman(
      ctx.db,
      draft.conversation_id,
      "A reply was being sent when the system restarted, and it may or may not have reached them. Check the conversation on LinkedIn before replying again.",
      "reply",
    );
  }
  return held;
}

async function sweepApprovedDrafts(ctx: WorkerContext, queues: Queues, now: Date): Promise<void> {
  const cutoff = new Date(now.getTime() - 10 * 60_000).toISOString();
  const { data: stranded } = await ctx.db
    .from("reply_drafts")
    .select("id, workspace_id, conversation_id, resolved_at")
    .eq("status", "approved")
    .lt("resolved_at", cutoff)
    .limit(100);

  for (const draft of stranded ?? []) {
    // The job id is the same one the web app would have used, so a queued job
    // is not duplicated by this sweep. `enqueueOnce` rather than `add`, because
    // a stranded draft is usually stranded *by* a finished job under that id —
    // one that ran before the draft was approved, or found the account paused
    // — and `add` would hand that job back and sweep nothing (rule 44).
    await enqueueOnce(
      queues.linkedinAction,
      "reply",
      {
        kind: "reply",
        workspaceId: draft.workspace_id,
        conversationId: draft.conversation_id,
        draftId: draft.id,
      },
      { jobId: jobId("reply", draft.id) },
    );
  }
}

/**
 * Warns about an account whose invitations are being ignored.
 *
 * A low acceptance rate is the signal LinkedIn itself watches: it means the
 * targeting is wrong or the note reads as spam, and continuing at volume is
 * how an account gets restricted. This does not pause anything — the rate is a
 * judgement about campaign quality, not evidence of a violation — but the rep
 * is told, and the digest carries it.
 */
async function flagPoorAcceptanceRates(ctx: WorkerContext): Promise<void> {
  const { data: accounts } = await ctx.db
    .from("linkedin_accounts")
    .select("id, workspace_id, status")
    .eq("status", "active");

  for (const account of accounts ?? []) {
    const { data: campaigns } = await ctx.db
      .from("campaigns")
      .select("id")
      .eq("linkedin_account_id", account.id);
    const campaignIds = (campaigns ?? []).map((campaign) => campaign.id);
    if (campaignIds.length === 0) continue;

    const { data: rows } = await ctx.db
      .from("campaign_prospects")
      .select("status, invited_at, accepted_at, replied_at")
      .in("campaign_id", campaignIds);

    // The same funnel the reporting page shows. This had its own fourth
    // definition, which counted a withdrawn invitation as never sent and an
    // excluded prospect as never accepted — so it warned about accounts whose
    // real acceptance rate was fine.
    const counts = countFunnel(rows ?? []);
    // Below this there is not enough signal to judge a campaign by.
    if (counts.invited < MIN_INVITES_FOR_RATE) continue;

    const rate = counts.accepted / counts.invited;
    if (rate >= LINKEDIN_LIMITS.minHealthyAcceptanceRate) continue;

    await recordEvent(ctx.db, {
      workspaceId: account.workspace_id,
      name: "linkedin.account.low_acceptance",
      subjectType: "linkedin_account",
      subjectId: account.id,
      payload: { lowAcceptanceRate: Number(rate.toFixed(3)), invited: counts.invited },
    });
  }
}

/** Fewer invitations than this and the rate is noise, not a signal. */
const MIN_INVITES_FOR_RATE = 40;

/** How long a failed job is kept for somebody to read before it is deleted. */
export const FAILED_JOB_KEEP_MS = 7 * 24 * 60 * 60_000;

/** Delete failed jobs older than a week from every queue; returns how many. */
export async function cleanFailedJobs(queues: Queues): Promise<number> {
  let removed = 0;
  for (const queue of Object.values(queues)) {
    const clean = (queue as { clean?: (grace: number, limit: number, type: "failed") => Promise<string[]> }).clean;
    if (typeof clean !== "function") continue;
    removed += (await clean.call(queue, FAILED_JOB_KEEP_MS, 5_000, "failed")).length;
  }
  return removed;
}
