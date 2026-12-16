import {
  countSiteFacts,
  readLinkedInPage,
  relearnPlan,
  RELEARN_QUEUED,
  SiteFactsSchema,
  type RelearnPlan,
  type SiteFacts,
} from "@le/shared";
import type { WorkerContext } from "../context.js";
import { recordEvent } from "../context.js";
import { enqueueOnce, jobId, type Queues, type StrategyJob } from "../queues.js";

/*
 * Sage writes the strategies at setup's first step from one quick read of the
 * homepage. The deeper reads (the whole site, the company's LinkedIn page and
 * the rep's own profile, rules 74 and 78) land only once LinkedIn connects,
 * and nothing asked Sage to write again once they had (rule 80).
 *
 * So a finished run that read LinkedIn queues one rewrite, keyed on the run:
 * Sage is handed what was learned and writes the suggestions again. Only while
 * nobody approved a strategy or built a campaign from one; after that the
 * suggestions are somebody's work, and the strategy screens ask instead.
 */

/** One rewrite per workspace and research run (rules 44 and 58). */
export function relearnJobId(workspaceId: string, researchId: string): string {
  return jobId("strategy", workspaceId, "relearn", researchId);
}

/** How a rewrite is queued: on the strategy queue, under its per-run id. */
export function strategyRelearnEnqueuer(queues: Pick<Queues, "strategy">) {
  return (data: StrategyJob) =>
    enqueueOnce(queues.strategy, "strategy", data, { jobId: relearnJobId(data.workspaceId, data.relearnFrom!) });
}

export interface RelearnState {
  plan: RelearnPlan;
  run: { id: string; requestedBy: string | null; businessProfileId: string | null; facts: SiteFacts } | null;
  /** Unapproved suggestions a rewrite would set aside. */
  replaceable: number;
}

/**
 * Where a workspace stands: its newest research run, and what `relearnPlan`
 * says about it. Any read that fails is `none` (rule 17): a rewrite is never
 * started on facts we could not see.
 */
export async function readRelearnState(ctx: Pick<WorkerContext, "db">, workspaceId: string): Promise<RelearnState> {
  const none: RelearnState = { plan: "none", run: null, replaceable: 0 };
  const { db } = ctx;
  const { data: runs, error: runError } = await db
    .from("website_research")
    .select("id, status, facts, pages, requested_by, business_profile_id, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(1);
  const latest = runs?.[0];
  if (runError || !latest) return none;
  // A run still reading is the one that matters; its facts are not in yet.
  const researchRunning = ["queued", "reading", "extracting"].includes(latest.status as string);
  if (latest.status !== "done" && !researchRunning) return none;
  const parsed = SiteFactsSchema.safeParse(latest.facts);
  const facts = parsed.success ? parsed.data : null;

  const [events, profiles, campaigns, businesses] = await Promise.all([
    db.from("events").select("id").eq("workspace_id", workspaceId).eq("name", RELEARN_QUEUED).eq("subject_id", latest.id as string).limit(1),
    db.from("customer_profiles").select("id, approved_at, do_not_pursue").eq("workspace_id", workspaceId),
    db.from("campaigns").select("id, customer_profile_id").eq("workspace_id", workspaceId).not("customer_profile_id", "is", null),
    db.from("business_profiles").select("id").eq("workspace_id", workspaceId).limit(1),
  ]);
  if (events.error || profiles.error || campaigns.error || businesses.error) return none;

  const rows = (profiles.data ?? []) as Array<{ id: string; approved_at: string | null; do_not_pursue: boolean | null }>;
  const used = new Set(((campaigns.data ?? []) as Array<{ customer_profile_id: string | null }>).map((c) => c.customer_profile_id));
  const plan = relearnPlan({
    facts: facts ? countSiteFacts(facts) : 0,
    alreadyRelearned: (events.data ?? []).length > 0,
    researchRunning,
    readLinkedIn: readLinkedInPage(latest.pages as Array<{ url?: unknown }> | null),
    hasBusiness: (businesses.data ?? []).length > 0,
    strategiesApproved: rows.filter((r) => r.approved_at && !r.do_not_pursue).length,
    campaignsFromStrategies: used.size,
  });
  return {
    plan,
    run: facts
      ? {
          id: latest.id as string,
          requestedBy: (latest.requested_by as string | null) ?? null,
          businessProfileId: (latest.business_profile_id as string | null) ?? null,
          facts,
        }
      : null,
    replaceable: rows.filter((r) => !r.approved_at && !r.do_not_pursue && !used.has(r.id)).length,
  };
}

/**
 * Queues the rewrite for every workspace whose newest run says `rewrite`, or,
 * pressed by a person, for one workspace whose run says `rewrite` or `offer`.
 *
 * Called when a research run finishes, after a Sage run, and hourly (rule 8).
 * Recorded once per run as `strategy.relearn_queued`, counts only (rule 15),
 * which is also what stops the next hour queueing it again.
 */
export async function relearnStrategies(
  ctx: Pick<WorkerContext, "db">,
  enqueue: (data: StrategyJob) => Promise<unknown>,
  scope: { workspaceId?: string; userId?: string; manual?: boolean; sinceDays?: number } = {},
): Promise<{ queued: number; plan: RelearnPlan }> {
  let workspaces: string[];
  if (scope.workspaceId) workspaces = [scope.workspaceId];
  else {
    // The sweep: workspaces with a run finished recently. An old run already
    // had its hour, and its strategies were rewritten or offered then.
    const since = new Date(Date.now() - (scope.sinceDays ?? 14) * 86_400_000).toISOString();
    const { data, error } = await ctx.db
      .from("website_research")
      .select("workspace_id")
      .eq("status", "done")
      .gte("finished_at", since)
      .limit(500);
    if (error) return { queued: 0, plan: "none" };
    workspaces = [...new Set((data ?? []).map((r) => r.workspace_id as string))];
  }

  let queued = 0;
  let last: RelearnPlan = "none";
  for (const workspaceId of workspaces) {
    try {
      const state = await readRelearnState(ctx, workspaceId);
      last = state.plan;
      const go = state.plan === "rewrite" || (scope.manual && state.plan === "offer");
      if (!go || !state.run) continue;
      const userId = (scope.manual ? scope.userId : null) ?? state.run.requestedBy ?? scope.userId ?? (await ownerOf(ctx, workspaceId));
      if (!userId) continue;
      await enqueue({
        workspaceId,
        userId,
        expand: true,
        businessProfileId: state.run.businessProfileId ?? undefined,
        relearnFrom: state.run.id,
        manual: Boolean(scope.manual),
      });
      await recordEvent(ctx.db, {
        workspaceId,
        name: RELEARN_QUEUED,
        actorUserId: userId,
        subjectType: "website_research",
        subjectId: state.run.id,
        payload: { facts: countSiteFacts(state.run.facts), replaceable: state.replaceable, manual: Boolean(scope.manual) },
      });
      queued += 1;
    } catch (err) {
      console.error("could not queue the strategy rewrite", { workspaceId, reason: String(err) });
    }
  }
  return { queued, plan: last };
}

async function ownerOf(ctx: Pick<WorkerContext, "db">, workspaceId: string): Promise<string | null> {
  const { data } = await ctx.db.from("memberships").select("user_id").eq("workspace_id", workspaceId).eq("role", "owner").limit(1);
  return (data?.[0]?.user_id as string | undefined) ?? null;
}
