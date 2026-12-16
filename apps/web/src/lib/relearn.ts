import {
  countSiteFacts,
  readLinkedInPage,
  relearnPlan,
  RELEARN_DONE,
  RELEARN_QUEUED,
  RELEARN_SKIPPED,
  SiteFactsSchema,
  type RelearnPlan,
} from "@le/shared";

/**
 * Whether the strategy screens should offer "Rewrite the suggestions?" (rule
 * 80), and whether a rewrite is being written right now.
 *
 * The worker rewrites on its own only while nobody approved a strategy or
 * built a campaign; after that the same `relearnPlan` answers `offer`, and
 * this is that reading through the signed-in member's own rows. Any read that
 * fails offers nothing (rule 17).
 */
export interface RelearnReading {
  plan: RelearnPlan;
  /** A rewrite was queued in the last fifteen minutes and has not landed. */
  rewriting: boolean;
}

const REWRITE_STALLED_MS = 15 * 60_000;

type Reader = { from: (table: string) => unknown };
type Query = {
  select: (c: string) => Query;
  eq: (k: string, v: unknown) => Query;
  in: (k: string, v: unknown[]) => Query;
  not: (k: string, op: string, v: unknown) => Query;
  order: (k: string, o: { ascending: boolean }) => Query;
  limit: (n: number) => PromiseLike<{ data: Array<Record<string, unknown>> | null; error: unknown }>;
} & PromiseLike<{ data: Array<Record<string, unknown>> | null; error: unknown }>;

export async function readRelearn(supabase: Reader, workspaceId: string, now: number = Date.now()): Promise<RelearnReading> {
  const none: RelearnReading = { plan: "none", rewriting: false };
  const q = (table: string) => (supabase.from(table) as Query);
  const [runs, events, profiles, campaigns, businesses] = await Promise.all([
    q("website_research")
      .select("id, status, facts, pages")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(1),
    q("events")
      .select("name, subject_id, created_at")
      .eq("workspace_id", workspaceId)
      .in("name", [RELEARN_QUEUED, RELEARN_DONE, RELEARN_SKIPPED])
      .order("created_at", { ascending: false })
      .limit(20),
    q("customer_profiles").select("id, approved_at, do_not_pursue").eq("workspace_id", workspaceId),
    q("campaigns").select("id").eq("workspace_id", workspaceId).not("customer_profile_id", "is", null),
    q("business_profiles").select("id").eq("workspace_id", workspaceId).limit(1),
  ]);
  if (runs.error || events.error || profiles.error || campaigns.error || businesses.error) return none;

  const newest = (events.data ?? [])[0];
  const rewriting =
    newest?.name === RELEARN_QUEUED && now - Date.parse(String(newest.created_at)) < REWRITE_STALLED_MS;

  const run = runs.data?.[0];
  if (!run) return { ...none, rewriting };
  const parsed = SiteFactsSchema.safeParse(run.status === "done" ? run.facts : null);
  const plan = relearnPlan({
    facts: parsed.success ? countSiteFacts(parsed.data) : 0,
    alreadyRelearned: (events.data ?? []).some((e) => e.name === RELEARN_QUEUED && e.subject_id === run.id),
    researchRunning: ["queued", "reading", "extracting"].includes(String(run.status)),
    readLinkedIn: readLinkedInPage(run.pages as Array<{ url?: unknown }> | null),
    hasBusiness: (businesses.data ?? []).length > 0,
    strategiesApproved: (profiles.data ?? []).filter((p) => p.approved_at && !p.do_not_pursue).length,
    campaignsFromStrategies: (campaigns.data ?? []).length,
  });
  return { plan, rewriting };
}

/** Where "Rewrite the suggestions" may return to. */
export const RELEARN_RETURNS = ["/app/strategy", "/onboarding?step=strategy"] as const;

export function relearnReturn(value: unknown): (typeof RELEARN_RETURNS)[number] {
  return RELEARN_RETURNS.find((r) => r === value) ?? RELEARN_RETURNS[0];
}
