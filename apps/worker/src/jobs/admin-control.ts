import { z } from "zod";
import type { WorkerContext } from "../context.js";
import { recordEvent } from "../context.js";
import { jobId, type Queues } from "../queues.js";
import { recoverAccounts } from "../accounts.js";
import { answerSupportTicket, sweepSupportTickets } from "./support.js";
import { startPendingSearches } from "./pending-searches.js";
import { unstickProspects } from "./unstick.js";
import { sendRecovery } from "./account-recovery.js";
import { jobDueAt } from "./campaign-tick.js";
import { REQUESTED_RELEASE_DETAIL } from "@le/shared";
import { enqueueOnce } from "../queues.js";
import { workspaceEntitlement } from "../billing.js";
import { outreachPause } from "../platform.js";
import { REFILL_SIZE } from "./refill.js";

/**
 * What an operator can do from the console without opening a SQL editor.
 *
 * Every op here is something an operator did by hand at least once, in SQL,
 * after a customer complained. The worker performs them because it holds the
 * service role; the route that calls this has already checked the caller is in
 * `platform_admins` (the second lock, as for announcements and issues).
 *
 * Two things are deliberately **not** here. Launching a campaign: it is the
 * one gate with no way round it (rule 58's tour, `YOUR_DECISIONS`), and an
 * operator launching for a customer is the product sending under somebody's
 * name without their yes. And granting platform admin: rule 15 — nothing
 * grants admin through the API.
 */
export const AdminControlSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("outreach-pause"), reason: z.string().trim().min(3).max(300) }),
  z.object({ op: z.literal("outreach-resume") }),
  z.object({ op: z.literal("support-autopilot"), on: z.boolean() }),
  z.object({ op: z.literal("support-redraft"), ticketId: z.string().uuid() }),
  z.object({ op: z.literal("support-sweep") }),
  z.object({ op: z.literal("campaign-pause"), campaignId: z.string().uuid() }),
  z.object({ op: z.literal("campaign-resume"), campaignId: z.string().uuid() }),
  /** Runs a launched campaign's next search now, as the hourly refill would. */
  z.object({ op: z.literal("campaign-search"), campaignId: z.string().uuid() }),
  z.object({ op: z.literal("workspace-pause"), workspaceId: z.string().uuid() }),
  /** `on` hides the workspace from every console list; false shows it again. */
  z.object({ op: z.literal("workspace-console-hidden"), workspaceId: z.string().uuid(), on: z.boolean() }),
  z.object({ op: z.literal("account-clear-hold"), accountId: z.string().uuid() }),
  /** A customer asked to be disconnected: released at the provider, campaigns on it paused. */
  z.object({ op: z.literal("account-disconnect"), accountId: z.string().uuid() }),
  z.object({ op: z.literal("accounts-recover") }),
  z.object({ op: z.literal("user-password-reset"), targetUserId: z.string().uuid() }),
  z.object({
    op: z.literal("run-task"),
    task: z.enum(["tick", "acceptance", "inbound-poll", "posts", "lifecycle", "nightly", "pending-searches", "unstick"]),
  }),
  z.object({
    op: z.literal("jobs-retry-failed"),
    queue: z.enum(["strategy", "targeting", "campaignTick", "linkedinAction", "inbound", "maintenance", "digest"]),
  }),
  z.object({
    op: z.literal("jobs-clean-failed"),
    queue: z.enum(["strategy", "targeting", "campaignTick", "linkedinAction", "inbound", "maintenance", "digest"]),
  }),
]);
export type AdminControl = z.infer<typeof AdminControlSchema>;

export type ControlResult = { ok: true; detail: string } | { ok: false; error: string };

export async function runAdminControl(
  ctx: WorkerContext,
  queues: Queues,
  userId: string,
  control: AdminControl,
): Promise<ControlResult> {
  const { db } = ctx;
  const now = new Date().toISOString();

  switch (control.op) {
    case "outreach-pause": {
      const { error } = await db
        .from("platform_settings")
        .update({
          outreach_paused_at: now,
          outreach_paused_reason: control.reason,
          outreach_paused_by: userId,
          updated_at: now,
        })
        .eq("id", true);
      if (error) return { ok: false, error: error.message };
      return { ok: true, detail: "Outreach is paused everywhere. Queued work waits; nothing is failed." };
    }
    case "outreach-resume": {
      const { error } = await db
        .from("platform_settings")
        .update({ outreach_paused_at: null, outreach_paused_reason: null, outreach_paused_by: null, updated_at: now })
        .eq("id", true);
      if (error) return { ok: false, error: error.message };
      // Asked now rather than in five minutes, so the screen that pressed the
      // button is not the one wondering whether it worked.
      await queues.campaignTick.add("tick", { workspaceId: "*", campaignId: "*" }, { jobId: jobId("resume", Date.now()) });
      return { ok: true, detail: "Outreach resumed. The pacing loop has been asked to run now." };
    }
    case "support-autopilot": {
      const { error } = await db
        .from("platform_settings")
        .update({ support_autopilot: control.on, updated_at: now })
        .eq("id", true);
      if (error) return { ok: false, error: error.message };
      return {
        ok: true,
        detail: control.on
          ? "Support autopilot is on: confident answers are sent, the rest wait for you."
          : "Support autopilot is off: every answer is drafted and waits for you.",
      };
    }
    case "support-redraft": {
      const outcome = await answerSupportTicket(ctx, control.ticketId, { redraft: true });
      const said: Record<typeof outcome, string> = {
        answered: "The assistant answered it.",
        held: "A fresh draft is waiting in the reply box.",
        failed: "The assistant could not answer it; the reason is on the ticket.",
        skipped: "That ticket is not open any more.",
      };
      return { ok: true, detail: said[outcome] };
    }
    case "support-sweep": {
      const tally = await sweepSupportTickets(ctx, 25);
      return {
        ok: true,
        detail: `Looked at ${tally.answered + tally.held + tally.failed} ticket(s): ${tally.answered} answered, ${tally.held} drafted for you, ${tally.failed} could not be answered.`,
      };
    }
    case "campaign-pause":
    case "campaign-resume": {
      const { data: campaign } = await db
        .from("campaigns")
        .select("id, workspace_id, name, status, launched_at")
        .eq("id", control.campaignId)
        .maybeSingle();
      if (!campaign) return { ok: false, error: "No such campaign." };
      if (control.op === "campaign-pause") {
        if (campaign.status !== "running") return { ok: false, error: `"${campaign.name}" is ${campaign.status}, not running.` };
        await db.from("campaigns").update({ status: "paused" }).eq("id", campaign.id).eq("status", "running");
      } else {
        // Resuming, never launching: a campaign nobody launched waits for its
        // owner's yes, which is the one gate this product has no way round.
        if (campaign.status !== "paused" || !campaign.launched_at) {
          return { ok: false, error: `"${campaign.name}" was never launched by its owner, so it cannot be resumed from here.` };
        }
        await db.from("campaigns").update({ status: "running" }).eq("id", campaign.id).eq("status", "paused");
      }
      await recordEvent(db, {
        workspaceId: campaign.workspace_id,
        name: control.op === "campaign-pause" ? "campaign.paused" : "campaign.resumed",
        actorUserId: userId,
        subjectType: "campaign",
        subjectId: campaign.id,
        payload: { by: "operator" },
      }).catch(() => undefined);
      return { ok: true, detail: `"${campaign.name}" ${control.op === "campaign-pause" ? "paused" : "resumed"}.` };
    }
    case "campaign-search": {
      /*
       * The refill's own search, now instead of within the day. A stop on the
       * Issues list stays until the campaign's next refill, which comes at most
       * once a day, so a fault fixed in the morning read as unfixed until the
       * evening. Every gate the refill keeps is kept here: a search spends a
       * page of the rep's seat and writes rows that take those people out of
       * every future search (rule 27), so one that cannot lead to an
       * invitation is never run. Same job id as Find more and the refill, so a
       * press never queues a second search beside one already running.
       */
      const { data: campaign } = await db
        .from("campaigns")
        .select("id, workspace_id, name, status, launched_at, owner_user_id, customer_profile_id, linkedin_account_id, search_exhausted")
        .eq("id", control.campaignId)
        .maybeSingle();
      if (!campaign) return { ok: false, error: "No such campaign." };
      if (!campaign.launched_at || !["running", "paused"].includes(String(campaign.status))) {
        return { ok: false, error: `"${campaign.name}" is ${campaign.status}; only a launched campaign is searched from here.` };
      }
      if (campaign.search_exhausted) return { ok: false, error: `LinkedIn has nobody left for "${campaign.name}"'s search.` };
      if (!campaign.customer_profile_id) return { ok: false, error: `"${campaign.name}" has no strategy to search with.` };
      if (await outreachPause(db)) return { ok: false, error: "Outreach is paused for every account, so nothing is searched." };
      const [{ data: profile }, { data: account }] = await Promise.all([
        db.from("customer_profiles").select("id, approved_at, do_not_pursue").eq("id", campaign.customer_profile_id).eq("workspace_id", campaign.workspace_id).maybeSingle(),
        campaign.linkedin_account_id
          ? db.from("linkedin_accounts").select("id, status, provider_account_id").eq("id", campaign.linkedin_account_id).eq("workspace_id", campaign.workspace_id).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      if (!profile?.approved_at || profile.do_not_pursue) return { ok: false, error: "Its strategy is not approved, so it is not searched (rule 9)." };
      if (!account || account.status !== "active" || !account.provider_account_id) {
        return { ok: false, error: "Its LinkedIn account cannot send right now, so a search would find people nobody can invite." };
      }
      if (!(await workspaceEntitlement(db, campaign.workspace_id))?.canSend) {
        return { ok: false, error: "This workspace's plan does not send right now, so nothing is searched." };
      }
      const data = {
        workspaceId: campaign.workspace_id,
        userId: campaign.owner_user_id,
        customerProfileId: campaign.customer_profile_id,
        linkedinAccountId: account.id,
        limit: REFILL_SIZE,
        campaignId: campaign.id,
      };
      const outcome = await enqueueOnce(queues.targeting, "targeting", data, {
        jobId: jobId("targeting", data.customerProfileId, campaign.id),
      });
      if (outcome === "already_pending") return { ok: true, detail: `A search for "${campaign.name}" is already running.` };
      await recordEvent(db, {
        workspaceId: campaign.workspace_id,
        name: "targeting.queued",
        actorUserId: userId,
        subjectType: "customer_profile",
        subjectId: data.customerProfileId,
        payload: { limit: REFILL_SIZE, campaignId: campaign.id, trigger: "operator" },
      }).catch(() => undefined);
      return { ok: true, detail: `Searching for "${campaign.name}" now. The result lands on Issues within a couple of minutes.` };
    }
    case "workspace-pause": {
      const { data: paused, error } = await db
        .from("campaigns")
        .update({ status: "paused" })
        .eq("workspace_id", control.workspaceId)
        .eq("status", "running")
        .select("id");
      if (error) return { ok: false, error: error.message };
      for (const row of paused ?? []) {
        await recordEvent(db, {
          workspaceId: control.workspaceId,
          name: "campaign.paused",
          actorUserId: userId,
          subjectType: "campaign",
          subjectId: row.id,
          payload: { by: "operator", scope: "workspace" },
        }).catch(() => undefined);
      }
      return { ok: true, detail: `${paused?.length ?? 0} running campaign(s) paused.` };
    }
    case "workspace-console-hidden": {
      const { data: changed, error } = await db
        .from("workspaces")
        .update({ console_hidden: control.on })
        .eq("id", control.workspaceId)
        .select("id, name");
      if (error) return { ok: false, error: error.message };
      const workspace = changed?.[0];
      if (!workspace) return { ok: false, error: "That workspace no longer exists." };
      await recordEvent(db, {
        workspaceId: workspace.id,
        name: control.on ? "workspace.console_hidden" : "workspace.console_shown",
        actorUserId: userId,
        subjectType: "workspace",
        subjectId: workspace.id,
        payload: { by: "operator" },
      }).catch(() => undefined);
      return {
        ok: true,
        detail: control.on
          ? `"${workspace.name}" is hidden from the console for every admin. Show it again from Settings.`
          : `"${workspace.name}" is back in the console.`,
      };
    }
    case "account-clear-hold": {
      const { data: account } = await db
        .from("linkedin_accounts")
        .select("id, workspace_id, invites_paused_until")
        .eq("id", control.accountId)
        .maybeSingle();
      if (!account) return { ok: false, error: "No such account." };
      await db
        .from("linkedin_accounts")
        .update({ invites_paused_until: null, invites_paused_reason: null })
        .eq("id", account.id);
      await recordEvent(db, {
        workspaceId: account.workspace_id,
        name: "linkedin.account.hold_cleared",
        actorUserId: userId,
        subjectType: "linkedin_account",
        subjectId: account.id,
        payload: { by: "operator", was: account.invites_paused_until },
      }).catch(() => undefined);
      const woken = await wakeParkedInvite(db, queues, account.id).catch(() => false);
      return {
        ok: true,
        detail: `Hold cleared${woken ? " and the waiting invitation released" : ""}. If LinkedIn is still refusing, the next refusal puts it straight back: that is the safety working.`,
      };
    }
    case "account-disconnect": {
      /*
       * A customer asked to stop (Terry, Palma, 20 Nov 2026: "How do I
       * disconnect you from my LinkedIn account"), and there was no way to
       * do it short of SQL. Released at the provider, so nothing is read or
       * sent and the seat stops being billed; every running campaign on it is
       * paused rather than left "running" on an account that cannot send.
       * Marked only while the row still holds the id that was released.
       */
      const { data: account } = await db
        .from("linkedin_accounts")
        .select("id, workspace_id, provider_account_id")
        .eq("id", control.accountId)
        .maybeSingle();
      if (!account) return { ok: false, error: "No such account." };
      const held = account.provider_account_id as string | null;
      if (held) {
        const result = await ctx.linkedin.deleteAccount(held);
        if (!result.ok) return { ok: false, error: `The provider refused the disconnect: ${result.error ?? "no reason given"}` };
      }
      let marking = db
        .from("linkedin_accounts")
        .update({ status: "disconnected", status_detail: REQUESTED_RELEASE_DETAIL, provider_account_id: null })
        .eq("id", account.id);
      marking = held ? marking.eq("provider_account_id", held) : marking.is("provider_account_id", null);
      const { error: markError } = await marking;
      if (markError) return { ok: false, error: `Disconnected at the provider, but the account row was not marked: ${markError.message}` };
      const { data: paused } = await db
        .from("campaigns")
        .update({ status: "paused" })
        .eq("linkedin_account_id", account.id)
        .eq("status", "running")
        .select("id");
      await recordEvent(db, {
        workspaceId: account.workspace_id,
        name: "linkedin.account.disconnected_on_request",
        actorUserId: userId,
        subjectType: "linkedin_account",
        subjectId: account.id,
        payload: { by: "operator", providerAccountId: held, campaignsPaused: paused?.length ?? 0 },
      }).catch(() => undefined);
      return {
        ok: true,
        detail: `LinkedIn disconnected${held ? " at the provider" : ""}${paused?.length ? `, and ${paused.length} running campaign(s) paused` : ""}. Nothing will be read or sent on it.`,
      };
    }
    case "user-password-reset": {
      const { data: person } = await db.from("profiles").select("email").eq("id", control.targetUserId).maybeSingle();
      if (!person?.email) return { ok: false, error: "No such person." };
      const outcome = await sendRecovery(ctx, { identifier: String(person.email), kind: "password" });
      const said: Record<typeof outcome, ControlResult> = {
        sent: { ok: true, detail: `A password reset link was emailed to ${person.email}.` },
        throttled: { ok: true, detail: `A reset link already went to ${person.email} in the last ten minutes.` },
        no_account: { ok: false, error: "That person has no sign-in to reset." },
        no_provider: { ok: false, error: "Email is switched off on this deployment." },
        failed: { ok: false, error: "The reset link could not be made or sent. Try again in a minute." },
      };
      return said[outcome];
    }
    case "accounts-recover": {
      const run = await recoverAccounts(db, ctx.linkedin);
      if (run.unreachable) return { ok: false, error: `Could not ask the provider: ${run.unreachable}` };
      return { ok: true, detail: `Checked ${run.checked} account(s); repaired ${run.repaired}.` };
    }
    case "run-task": {
      const id = jobId("operator", control.task, Date.now());
      switch (control.task) {
        case "tick":
          await queues.campaignTick.add("tick", { workspaceId: "*", campaignId: "*" }, { jobId: id });
          break;
        case "acceptance":
        case "inbound-poll":
        case "posts":
          await queues.maintenance.add(control.task, {}, { jobId: id });
          break;
        case "nightly":
          await queues.maintenance.add("maintenance", {}, { jobId: id });
          break;
        case "lifecycle":
          await queues.digest.add("lifecycle", {}, { jobId: id });
          break;
        case "pending-searches": {
          const started = await startPendingSearches(ctx, queues);
          return { ok: true, detail: `Started ${started} search(es) that were waiting.` };
        }
        case "unstick": {
          const repaired = await unstickProspects(db);
          return { ok: true, detail: `Re-armed ${repaired} stalled prospect(s).` };
        }
      }
      return { ok: true, detail: `Queued "${control.task}" to run now.` };
    }
    case "jobs-retry-failed": {
      const queue = queues[control.queue];
      const failed = await queue.getFailed(0, 499);
      let retried = 0;
      for (const job of failed) {
        if (!job) continue;
        try {
          await job.retry("failed");
          retried += 1;
        } catch {
          // A job removed between the read and the retry is not an error.
        }
      }
      return { ok: true, detail: `Retried ${retried} failed job(s) in ${control.queue}. Each re-runs every check it would have run the first time.` };
    }
    case "jobs-clean-failed": {
      const removed = await queues[control.queue].clean(0, 5_000, "failed");
      return { ok: true, detail: `Removed ${removed.length} failed job(s) from ${control.queue}.` };
    }
  }
}

export type QueueStats = Record<
  string,
  {
    waiting: number;
    active: number;
    delayed: number;
    failed: number;
    completed: number;
    recentFailures: Array<{ id: string | null; name: string; reason: string; at: number | null }>;
  }
>;

/** What every queue holds right now, with its newest failures. Bounded to three seconds. */
export async function queueStats(queues: Queues): Promise<QueueStats | null> {
  const ask = async (): Promise<QueueStats> => {
    const out: QueueStats = {};
    for (const [name, queue] of Object.entries(queues)) {
      const counts = await queue.getJobCounts("waiting", "active", "delayed", "failed", "completed");
      const failed: Array<{ id?: string; name: string; failedReason?: string; finishedOn?: number } | undefined> =
        (counts.failed ?? 0) > 0 ? await queue.getFailed(0, 9) : [];
      out[name] = {
        waiting: counts.waiting ?? 0,
        active: counts.active ?? 0,
        delayed: counts.delayed ?? 0,
        failed: counts.failed ?? 0,
        completed: counts.completed ?? 0,
        recentFailures: failed
          .filter((job): job is NonNullable<typeof job> => Boolean(job))
          .map((job) => ({
            id: job.id ?? null,
            name: job.name,
            reason: String(job.failedReason ?? "").slice(0, 240),
            at: job.finishedOn ?? null,
          })),
      };
    }
    return out;
  };
  try {
    return await Promise.race([ask(), new Promise<null>((resolve) => setTimeout(() => resolve(null), 3_000))]);
  } catch {
    return null;
  }
}

/**
 * The invitation parked on a hold that has just been cleared, released now.
 *
 * Invitations refused by a hold are rescheduled to its end. Cleared early,
 * they stay parked until a time that now means nothing, and while the account
 * is probing the loop waits for that one invitation before placing another:
 * three live accounts read "one invitation is on its way" for ten hours while
 * nothing was. Only the earliest is released: it is the probe, and every check
 * on the send path still runs when it does.
 */
async function wakeParkedInvite(db: WorkerContext["db"], queues: Queues, accountId: string): Promise<boolean> {
  const queue = queues.linkedinAction as unknown as {
    getJobs?: (types: readonly string[]) => Promise<
      Array<{ data?: { kind?: string; campaignProspectId?: string; dueAt?: number }; timestamp?: number; delay?: number; promote?: () => Promise<void> } | null>
    >;
  };
  if (typeof queue.getJobs !== "function") return false;
  const parked = (await queue.getJobs(["delayed"])).filter(
    (job): job is NonNullable<typeof job> => Boolean(job?.data?.campaignProspectId && job.data.kind === "invite"),
  );
  if (!parked.length) return false;
  const { data: campaigns } = await db.from("campaigns").select("id").eq("linkedin_account_id", accountId);
  const ours = new Set((campaigns ?? []).map((c) => c.id));
  if (!ours.size) return false;
  const { data: rows } = await db
    .from("campaign_prospects")
    .select("id, campaign_id")
    .in("id", parked.map((job) => job.data!.campaignProspectId!));
  const onAccount = new Set((rows ?? []).filter((r) => ours.has(r.campaign_id)).map((r) => r.id));
  // When each is really due, not `timestamp + delay`: a parked invitation has
  // been rescheduled, which is exactly when that sum reads early.
  const now = new Date();
  const due = (job: (typeof parked)[number]) => jobDueAt(job, now);
  const first = parked.filter((job) => onAccount.has(job.data!.campaignProspectId!)).sort((a, b) => due(a) - due(b))[0];
  if (!first || typeof first.promote !== "function") return false;
  await first.promote();
  return true;
}
