import { distillResearch, RESEARCH_PROMPT_VERSION } from "@le/agents";
import { dailyInviteCap, localDate, type AccountRecord } from "@le/linkedin";
import { LINKEDIN_LIMITS, type ProspectResearch } from "@le/shared";
import type { WorkerContext } from "./context.js";
import { ACCOUNT_USAGE_COLUMNS, recordAction, resetCountersIfNeeded, toUsage } from "./accounts.js";
import { pageText, startUrlOf, vettedPageFetcher, type PageFetcher } from "./site-crawl.js";

/**
 * Research before the first touch (rule 74).
 *
 * A real SDR reads the person's profile, their recent posts, their company
 * page and their company's website before writing. Nora wrote from the search
 * row: a headline, and for most people nothing else. This reads each of those
 * once per prospect, caches the result in `prospect_research`, and hands it to
 * every writer.
 *
 * Every LinkedIn read here comes off the rep's seat and a profile read is a
 * visible view, so each is **counted** through `record_linkedin_action`
 * (rules 2 and 4), one `profile_view` per provider read, and research only
 * spends what the day's invitations do not need: the allowance left after the
 * day's invitation cap is reserved for warm-up views (`researchReadsLeft`).
 * The company website is not LinkedIn and costs no allowance; it goes through
 * `fetchVetted` (rule 19). Research is never a send and never touches
 * `linkedin-action.ts`, which is the one path for actions (rule 1).
 */

/** At most this many LinkedIn reads for one person: profile, posts, company page. */
export const RESEARCH_READS_PER_PROSPECT = 3;
/** A file younger than this is reused rather than read again. */
export const RESEARCH_FRESH_DAYS = 14;

/**
 * Research reads the account may still spend today. Pure.
 *
 * Views have one allowance (`profileViewsPerDay`), shared with the warm-up
 * view before each invitation. Research gets only what is left after a view
 * is set aside for every invitation the ramp allows today, so reading about
 * people never costs the warm-up of the people being invited.
 */
export function researchReadsLeft(usage: { profileViewsToday: number; firstActionAt: Date | null }, now: Date): number {
  const reserved = dailyInviteCap(usage.firstActionAt, now);
  return Math.max(0, LINKEDIN_LIMITS.profileViewsPerDay - usage.profileViewsToday - reserved);
}

export interface ResearchTarget {
  prospectId: string;
  providerId: string;
  name: string;
}

interface Budget {
  left: number;
  spent: number;
}

/** Reads what the account may still spend today, with the counters rolled to the rep's day. */
async function readBudget(ctx: WorkerContext, linkedinAccountId: string, workspaceId: string, now: Date): Promise<{ budget: Budget; providerAccountId: string } | null> {
  const { data: account } = await ctx.db
    .from("linkedin_accounts")
    .select(ACCOUNT_USAGE_COLUMNS)
    .eq("id", linkedinAccountId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  const row = account as (AccountRecord & { provider_account_id?: string | null; status?: string; user_id?: string }) | null;
  if (!row?.provider_account_id || row.status !== "active") return null;
  const { data: profile } = await ctx.db.from("profiles").select("timezone").eq("id", row.user_id ?? "").maybeSingle();
  const timezone = profile?.timezone ?? "UTC";
  const rolled = await resetCountersIfNeeded(ctx.db, row, localDate(now, timezone));
  return { budget: { left: researchReadsLeft(toUsage(rolled, timezone), now), spent: 0 }, providerAccountId: row.provider_account_id };
}

/**
 * Researches each person not already researched in the last fortnight, while
 * the allowance lasts. Never throws: a person whose research failed is a
 * person written to from what is already known, as before. Returns the files
 * by prospect id, fresh ones and cached ones alike.
 */
export async function researchProspects(
  ctx: WorkerContext,
  input: {
    workspaceId: string;
    linkedinAccountId: string;
    targets: ResearchTarget[];
    now?: Date;
    fetchPage?: PageFetcher;
  },
): Promise<Map<string, ProspectResearch>> {
  const now = input.now ?? new Date();
  const out = await loadResearch(ctx, input.workspaceId, input.targets.map((t) => t.prospectId), now);
  const todo = input.targets.filter((t) => !out.has(t.prospectId) && t.providerId);
  if (!todo.length) return out;

  const read = await readBudget(ctx, input.linkedinAccountId, input.workspaceId, now).catch(() => null);
  if (!read) return out;
  const { budget, providerAccountId } = read;
  const companies = new Map<string, ProspectResearch["company"]>();
  const fetchPage = input.fetchPage ?? vettedPageFetcher;

  for (const target of todo) {
    // A whole pass or none: a profile read with no allowance left for the
    // posts is a view spent on half a file.
    if (budget.left - budget.spent < 2) break;
    const file = await researchOne(ctx, { ...input, providerAccountId, target, budget, companies, fetchPage }).catch((err) => {
      console.error("prospect research failed", { prospectId: target.prospectId, reason: String(err) });
      return null;
    });
    if (file) out.set(target.prospectId, file);
  }
  return out;
}

async function researchOne(
  ctx: WorkerContext,
  input: {
    workspaceId: string;
    linkedinAccountId: string;
    providerAccountId: string;
    target: ResearchTarget;
    budget: Budget;
    companies: Map<string, ProspectResearch["company"]>;
    fetchPage: PageFetcher;
  },
): Promise<ProspectResearch | null> {
  const { db, linkedin } = ctx;
  const { target, budget } = input;
  const spend = async () => {
    // Counted in the one statement every action is counted in (rule 2), after
    // the read succeeded, as every action is.
    await recordAction(db, input.linkedinAccountId, "profile_view");
    budget.spent += 1;
  };
  let reads = 0;

  const details = await linkedin.getProfileDetails({ accountId: input.providerAccountId, providerId: target.providerId });
  await spend();
  reads += 1;

  const posts =
    budget.left - budget.spent >= 1
      ? await linkedin
          .listPosts({ accountId: input.providerAccountId, userId: target.providerId, limit: 5 })
          .then(async (p) => {
            await spend();
            reads += 1;
            return p;
          })
          .catch(() => [])
      : [];
  const ownPosts = posts.filter((p) => !p.isRepost && p.text.trim().length > 30).slice(0, 5);

  // The company page, once per company per run, and from an earlier file
  // when one in this workspace already has it.
  const companyId = details.experience.find((e) => e.companyId)?.companyId ?? null;
  let company: ProspectResearch["company"] = null;
  if (companyId) {
    if (input.companies.has(companyId)) company = input.companies.get(companyId) ?? null;
    else if (budget.left - budget.spent >= 1) {
      company = await linkedin
        .getCompany({ accountId: input.providerAccountId, identifier: companyId })
        .then(async (c) => {
          await spend();
          reads += 1;
          return { name: c.name, description: c.description, industry: c.industry, size: c.size, website: c.website, specialties: c.specialties };
        })
        .catch(() => null);
      input.companies.set(companyId, company);
    }
  }

  // Their company's own website: homepage and about page, through the vetted fetch.
  let siteText = "";
  let siteUrl: string | null = null;
  const start = company?.website ? startUrlOf(company.website) : null;
  if (start) {
    siteUrl = start;
    for (const url of [start, new URL("/about", start).toString()]) {
      const got = await input.fetchPage(url).catch(() => null);
      if (got?.ok && /html/i.test(got.contentType)) siteText += `${pageText(got.body, 3000)}\n`;
    }
  }

  const experienceText = details.experience
    .slice(0, 4)
    .map((e) => [e.title, e.company].filter(Boolean).join(" at ") + (e.start ? ` since ${e.start}` : "") + (e.description ? `: ${e.description}` : ""))
    .join("\n");
  const material = {
    about: details.about ?? null,
    experience: experienceText || null,
    posts: ownPosts.map((p) => ({ text: p.text })),
    company: company ? [company.name, company.industry, company.description, company.specialties.join(", ")].filter(Boolean).join(". ") : null,
    companySite: siteText.trim() || null,
  };

  let distilled: Awaited<ReturnType<typeof distillResearch>> | null = null;
  if (material.about || material.posts.length || material.company || material.companySite) {
    distilled = await distillResearch(ctx.agentsFor(input.workspaceId), { name: target.name, material }).catch(() => null);
  }

  const file: ProspectResearch = {
    status: reads >= 2 ? "done" : "partial",
    profile: {
      headline: details.headline ?? null,
      about: details.about ? details.about.slice(0, 1500) : null,
      experience: details.experience.slice(0, 4).map((e) => ({ title: e.title, company: e.company, start: e.start, description: e.description })),
    },
    posts: ownPosts.map((p, i) => {
      const d = distilled?.distill.posts.find((x) => x.index === i);
      return {
        summary: d?.summary ?? p.text.replace(/\s+/g, " ").slice(0, 200),
        hook: d?.hook ?? null,
        url: p.url,
        postedAt: p.postedAt,
      };
    }),
    company: company
      ? { ...company, description: distilled?.distill.companySummary ?? company.description }
      : null,
    companySite: siteUrl && material.companySite
      ? { url: siteUrl, summary: distilled?.distill.siteSummary ?? material.companySite.slice(0, 400) }
      : null,
    hooks: distilled?.hooks ?? [],
  };

  await db.from("prospect_research").upsert(
    {
      prospect_id: target.prospectId,
      workspace_id: input.workspaceId,
      linkedin_account_id: input.linkedinAccountId,
      status: file.status,
      profile: file.profile as never,
      posts: file.posts as never,
      company: file.company as never,
      company_site: file.companySite as never,
      hooks: file.hooks as never,
      reads_spent: reads,
      prompt_version: distilled ? RESEARCH_PROMPT_VERSION : null,
      researched_at: new Date().toISOString(),
    },
    { onConflict: "prospect_id" },
  );

  // The columns the audit found empty on every prospect, filled where blank.
  const fill: Record<string, string> = {};
  if (details.about) fill.about = details.about.slice(0, 2000);
  if (company?.industry) fill.industry = company.industry;
  if (company?.size) fill.company_size = company.size;
  for (const [column, value] of Object.entries(fill)) {
    await db
      .from("prospects")
      .update({ [column]: value } as never)
      .eq("id", target.prospectId)
      .eq("workspace_id", input.workspaceId)
      .is(column as never, null);
  }
  return file;
}

/** Files already held for these people and still fresh. */
export async function loadResearch(
  ctx: WorkerContext,
  workspaceId: string,
  prospectIds: string[],
  now: Date = new Date(),
): Promise<Map<string, ProspectResearch>> {
  const out = new Map<string, ProspectResearch>();
  if (!prospectIds.length) return out;
  const { data } = await ctx.db
    .from("prospect_research")
    .select("prospect_id, status, profile, posts, company, company_site, hooks, researched_at")
    .eq("workspace_id", workspaceId)
    .in("prospect_id", prospectIds);
  const freshAfter = now.getTime() - RESEARCH_FRESH_DAYS * 86_400_000;
  for (const row of data ?? []) {
    if (row.status !== "done" && row.status !== "partial") continue;
    if (Date.parse(row.researched_at as string) < freshAfter) continue;
    out.set(row.prospect_id as string, toResearch(row));
  }
  return out;
}

/** One stored file, read tolerantly. */
export function toResearch(row: Record<string, unknown>): ProspectResearch {
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const site = row.company_site as { url?: string; summary?: string } | null;
  return {
    status: (row.status as ProspectResearch["status"]) ?? "partial",
    profile: (row.profile as ProspectResearch["profile"]) ?? null,
    posts: arr(row.posts),
    company: (row.company as ProspectResearch["company"]) ?? null,
    companySite: site?.url && site.summary ? { url: site.url, summary: site.summary } : null,
    hooks: arr(row.hooks),
  };
}
