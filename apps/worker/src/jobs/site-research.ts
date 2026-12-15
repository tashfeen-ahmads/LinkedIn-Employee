import { createHash } from "node:crypto";
import { extractSiteFacts, SITE_FACTS_PROMPT_VERSION } from "@le/agents";
import { loadBusinessProfile } from "@le/db";
import { countSiteFacts, EMPTY_SITE_FACTS, linkedinCompanySlug, linkedinCompanyUrl } from "@le/shared";
import type { WorkerContext } from "../context.js";
import { enqueueOnce, jobId, type Queues } from "../queues.js";
import { recordEvent } from "../context.js";
import { crawlSite, PAGE_TEXT_MAX, startUrlOf, vettedPageFetcher, type CrawledPage, type CrawlResult, type PageFetcher } from "../site-crawl.js";

/** "Scrape my website": one run, carried by the strategy queue under its own job name. */
export interface SiteResearchJob {
  workspaceId: string;
  userId: string;
  researchId: string;
}

export const SITE_RESEARCH_JOB = "site-research";

/** Said on the review screen when nothing on the site could be read. */
export const SITE_UNREADABLE =
  "We could not read any page of this site. Check the address, or paste a few sentences about what you sell instead.";
/** Said when the pages came back nearly empty: the site is drawn in the browser. */
export const SITE_SCRIPT_ONLY =
  "This site draws its pages with JavaScript, so almost no text came back. Check what was found, and add what is missing by hand.";

/**
 * Reads the owner's website and writes down what it sells (rule 74).
 *
 * The run is a row the screen polls: `reading` while pages are fetched (with
 * the count so far), `extracting` while the facts are written, then `done`
 * with every fact tied to the page it came from, or `failed` with a sentence.
 * Nothing here approves anything: the facts are a draft until the owner
 * confirms them, and only then do the writers receive them.
 */
export async function runSiteResearch(
  ctx: WorkerContext,
  job: SiteResearchJob,
  fetchPage: PageFetcher = vettedPageFetcher,
): Promise<{ status: "done" | "failed"; pages: number; facts: number }> {
  const { db } = ctx;
  const { data: row } = await db
    .from("website_research")
    .select("id, workspace_id, business_profile_id, url, status")
    .eq("id", job.researchId)
    // The id arrived from a request, and the worker holds the service role.
    .eq("workspace_id", job.workspaceId)
    .maybeSingle();
  if (!row) return { status: "failed", pages: 0, facts: 0 };

  const fail = async (error: string, pages = 0) => {
    await db
      .from("website_research")
      .update({ status: "failed", error, finished_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("workspace_id", job.workspaceId);
    await recordEvent(db, {
      workspaceId: job.workspaceId,
      name: "site_research.failed",
      actorUserId: job.userId,
      subjectType: "website_research",
      subjectId: row.id,
      payload: { pages },
    }).catch(() => undefined);
    return { status: "failed" as const, pages, facts: 0 };
  };

  if (!startUrlOf(row.url)) return fail("That is not a web address we can read.");

  await db.from("website_research").update({ status: "reading", pages_read: 0 }).eq("id", row.id).eq("workspace_id", job.workspaceId);

  // The company's LinkedIn page, read through the rep's own account when one
  // is connected (rule 78). Read first so it is never squeezed out of the
  // extractor's text budget by twenty pages of the site, and never fatal: a
  // page that could not be read leaves the run exactly what it was before.
  const linkedInPages = await readLinkedInPages(ctx, {
    workspaceId: job.workspaceId,
    userId: job.userId,
    businessProfileId: (row.business_profile_id as string | null) ?? null,
    researchId: row.id as string,
  });

  // A run opened on the LinkedIn address itself has no site to crawl: that
  // host is never fetched, only asked through the provider.
  const crawl: CrawlResult = isLinkedInAddress(row.url)
    ? { startUrl: row.url, pages: [], failed: [], blockedByRobots: [], scriptOnly: false }
    : await crawlSite(row.url, fetchPage, {
        onPage: async (read) => {
          await db.from("website_research").update({ pages_read: read + linkedInPages.length }).eq("id", row.id).eq("workspace_id", job.workspaceId);
        },
      });
  const pages: CrawledPage[] = [...linkedInPages, ...crawl.pages];

  const stored = {
    pages: pages.map((p) => ({ url: p.url, title: p.title, text: p.text.slice(0, PAGE_TEXT_MAX), nav: p.nav, hash: p.hash })) as never,
    pages_failed: crawl.failed as never,
    blocked_by_robots: crawl.blockedByRobots as never,
    script_only: crawl.scriptOnly,
    pages_read: pages.length,
  };
  if (!pages.length) {
    await db.from("website_research").update(stored).eq("id", row.id).eq("workspace_id", job.workspaceId);
    return fail(SITE_UNREADABLE);
  }

  await db
    .from("website_research")
    .update({ ...stored, status: "extracting" })
    .eq("id", row.id)
    .eq("workspace_id", job.workspaceId);

  let facts;
  try {
    facts =
      crawl.scriptOnly && !linkedInPages.length
        ? EMPTY_SITE_FACTS
        : await extractSiteFacts(ctx.agentsFor(job.workspaceId), { url: crawl.startUrl, pages });
  } catch (err) {
    console.error("site facts could not be written", { workspaceId: job.workspaceId, reason: String(err) });
    return fail("We read your site but could not write down what it sells. Try again in a few minutes.", pages.length);
  }

  await db
    .from("website_research")
    .update({
      status: "done",
      facts: facts as never,
      prompt_version: SITE_FACTS_PROMPT_VERSION,
      error: crawl.scriptOnly ? SITE_SCRIPT_ONLY : null,
      finished_at: new Date().toISOString(),
    })
    .eq("id", row.id)
    .eq("workspace_id", job.workspaceId);
  await recordEvent(db, {
    workspaceId: job.workspaceId,
    name: "site_research.done",
    actorUserId: job.userId,
    subjectType: "website_research",
    subjectId: row.id,
    // Counts, never the words: the event log is read by more people than the page.
    payload: {
      pages: pages.length,
      failed: crawl.failed.length,
      robots: crawl.blockedByRobots.length,
      facts: countSiteFacts(facts),
      linkedin: linkedInPages.length > 0,
    },
  }).catch(() => undefined);
  return { status: "done", pages: pages.length, facts: countSiteFacts(facts) };
}

/**
 * Opens a run: the row the screen polls, for the workspace's business (the
 * one named, scoped to the workspace, or the oldest). The address is the one
 * typed, else the business profile's own.
 */
export async function openSiteResearch(
  ctx: WorkerContext,
  input: { workspaceId: string; userId: string; url?: string | null; businessProfileId?: string | null },
): Promise<{ id: string } | { error: string }> {
  const business = await loadBusinessProfile(ctx.db, input.workspaceId, input.businessProfileId ?? null);
  let url = input.url?.trim() || business?.website_url || "";
  // No website: the company's LinkedIn page is enough to start from, once
  // there is a connected account to read it with (rule 78).
  if (!url && (await activeReaderFor(ctx, input.workspaceId, input.userId))) {
    const address = await companyAddressFor(ctx, input.workspaceId, business?.id ?? null);
    const slug = linkedinCompanySlug(address);
    // Without a company page the rep's own profile leads (never fetched: the
    // run sees a LinkedIn address and asks the provider instead).
    url = slug ? linkedinCompanyUrl(slug) : isLinkedInAddress(address) ? address! : "https://www.linkedin.com/in/me";
  }
  if (!startUrlOf(url)) return { error: "Add your website address first." };
  const { data, error } = await ctx.db
    .from("website_research")
    .insert({
      workspace_id: input.workspaceId,
      business_profile_id: business?.id ?? null,
      requested_by: input.userId,
      url: startUrlOf(url)!,
      status: "queued",
    })
    .select("id")
    .single();
  if (error || !data) return { error: "Could not start reading your site. Try again." };
  return { id: data.id as string };
}

/*
 * The company's own LinkedIn page (rule 78).
 *
 * The onboarding form has always asked for it, and nothing read it: the
 * address went to Sage as a bare line of text. A LinkedIn page cannot be
 * fetched like a website (it answers a sign-in wall), but it can be asked
 * through the rep's own connected account, which is how every other LinkedIn
 * read here works. One read of a company page notifies nobody, so it is not
 * counted against the view allowance, as the rep's own profile is not.
 */

/** Read as a page: what the extractor sees, cited by the company page's address. Pure. */
export function companyPageText(company: {
  name: string;
  description: string | null;
  industry: string | null;
  size: string | null;
  website: string | null;
  specialties: string[];
}): string {
  const lines = [`${company.name} on LinkedIn.`];
  if (company.description) lines.push(company.description.trim());
  if (company.industry) lines.push(`Industry: ${company.industry}.`);
  if (company.size) lines.push(`Company size: ${company.size} employees.`);
  if (company.specialties.length) lines.push(`Specialties: ${company.specialties.join(", ")}.`);
  if (company.website) lines.push(`Website: ${company.website}`);
  return lines.join("\n");
}

/** The LinkedIn company address a workspace gave: its business profile's, else what setup kept. */
export async function companyAddressFor(
  ctx: WorkerContext,
  workspaceId: string,
  businessProfileId: string | null,
): Promise<string | null> {
  let query = ctx.db.from("business_profiles").select("id, linkedin_company_url, created_at").eq("workspace_id", workspaceId);
  if (businessProfileId) query = query.eq("id", businessProfileId);
  const { data: rows } = await query.order("created_at", { ascending: true }).limit(1);
  const fromProfile = (rows?.[0]?.linkedin_company_url as string | null | undefined) ?? null;
  if (fromProfile?.trim()) return fromProfile.trim();
  const { data: ws } = await ctx.db.from("workspaces").select("onboarding").eq("id", workspaceId).maybeSingle();
  const onboarding = (ws?.onboarding ?? null) as { source?: { linkedinCompanyUrl?: unknown } } | null;
  const stashed = onboarding?.source?.linkedinCompanyUrl;
  return typeof stashed === "string" && stashed.trim() ? stashed.trim() : null;
}

/** A working account to read with: the person's own first, else any in the workspace. */
async function activeReaderFor(
  ctx: WorkerContext,
  workspaceId: string,
  userId: string | null,
): Promise<{ providerAccountId: string; userId: string } | null> {
  const { data: accounts } = await ctx.db
    .from("linkedin_accounts")
    .select("user_id, provider_account_id, status")
    .eq("workspace_id", workspaceId)
    .eq("status", "active");
  const usable = (accounts ?? []).filter((a) => a.provider_account_id);
  const pick = usable.find((a) => a.user_id === userId) ?? usable[0];
  return pick ? { providerAccountId: pick.provider_account_id as string, userId: pick.user_id as string } : null;
}

/** linkedin.com in any form: only ever asked through the provider, never fetched (rule 78). */
export function isLinkedInAddress(url: string | null | undefined): boolean {
  return typeof url === "string" && /^(https?:\/\/)?([a-z0-9-]+\.)?linkedin\.com(\/|$)/i.test(url.trim());
}

/** The rep's own profile as one page Nora reads: who they are and what they do (rule 78). */
export function ownProfileText(own: {
  headline: string | null;
  about: string | null;
  experience: Array<{ title: string | null; company: string | null; end?: string | null }>;
}): string {
  const lines: string[] = [];
  if (own.headline) lines.push(own.headline.trim());
  if (own.about) lines.push(own.about.trim().slice(0, 1500));
  for (const e of own.experience.slice(0, 4)) {
    const role = [e.title, e.company].filter(Boolean).join(" at ");
    if (role) lines.push(`${e.end ? "Was" : "Now"}: ${role}.`);
  }
  return lines.join("\n");
}

function pageOf(url: string, title: string, text: string): CrawledPage {
  return { url, title, text, nav: [], hash: createHash("sha256").update(text).digest("hex").slice(0, 16) };
}

/**
 * The LinkedIn pages for a run, read through the rep's own connected account
 * (rule 78): their own profile, and their company's page.
 *
 * The company page is the one the owner gave when it is a company page. Most
 * owners pasted their personal profile into that field instead (14 of 16
 * workspaces, 15 Dec 2026), so without a company address the company is the
 * one the rep's profile says they work at now. Viewing your own profile
 * notifies nobody. Nothing here is fatal: a failed read is recorded and the
 * website alone is still worth reading.
 */
async function readLinkedInPages(
  ctx: WorkerContext,
  input: { workspaceId: string; userId: string; businessProfileId: string | null; researchId: string },
): Promise<CrawledPage[]> {
  const reader = await activeReaderFor(ctx, input.workspaceId, input.userId).catch(() => null);
  if (!reader) return [];
  const pages: CrawledPage[] = [];
  const note = (name: string, payload: Record<string, unknown>) =>
    recordEvent(ctx.db, {
      workspaceId: input.workspaceId,
      name,
      actorUserId: input.userId,
      subjectType: "website_research",
      subjectId: input.researchId,
      // An identifier, never the provider's words (rule 54).
      payload,
    }).catch(() => undefined);

  const own = await ctx.linkedin.getOwnProfile({ accountId: reader.providerAccountId }).catch((err) => {
    console.error("could not read the rep's own profile for research", { workspaceId: input.workspaceId, reason: String(err) });
    return null;
  });
  let profilePage: CrawledPage | null = null;
  if (own) {
    const text = ownProfileText(own);
    if (text.trim()) {
      const name = [own.firstName, own.lastName].filter(Boolean).join(" ").trim() || "Your profile";
      profilePage = pageOf(own.linkedinUrl, `${name} on LinkedIn`, text);
      await note(PROFILE_PAGE_READ, {});
    }
  }

  const address = await companyAddressFor(ctx, input.workspaceId, input.businessProfileId).catch(() => null);
  const given = linkedinCompanySlug(address);
  const current = own?.experience.find((e) => e.companyId && !e.end) ?? own?.experience.find((e) => e.companyId);
  const identifier = given ?? current?.companyId ?? null;
  if (identifier) {
    try {
      const company = await ctx.linkedin.getCompany({ accountId: reader.providerAccountId, identifier });
      pages.push(pageOf(linkedinCompanyUrl(identifier), `${company.name} on LinkedIn`, companyPageText(company)));
      await note(COMPANY_PAGE_READ, { slug: identifier, from: given ? "given" : "profile" });
    } catch (err) {
      console.error("could not read the company's LinkedIn page", { workspaceId: input.workspaceId, reason: String(err) });
      await note(COMPANY_PAGE_FAILED, { slug: identifier });
    }
  }
  // The company page first, so it is never squeezed out of the extractor's budget.
  if (profilePage) pages.push(profilePage);
  return pages;
}

/** Recorded when a run read the company page, and when one was queued for it. */
export const COMPANY_PAGE_READ = "site_research.linkedin_read";
export const COMPANY_PAGE_QUEUED = "site_research.linkedin_queued";
export const COMPANY_PAGE_FAILED = "site_research.linkedin_failed";
export const PROFILE_PAGE_READ = "site_research.profile_read";
/** The dedupe key for a workspace that gave no company page: its rep's own profile leads the way. */
export const FROM_PROFILE = "own-profile";

/**
 * Once LinkedIn is connected, read what Nora could not read at step 1 (rule
 * 78): a new run over the website and the company page together, so the facts
 * the owner confirms come from both. Called when an account connects and
 * hourly, so nothing depends on that moment going right (rule 8).
 *
 * Once per workspace per company page, ever: a run already queued for this
 * page, or one that already read it (a manual "Scrape my website" counts), is
 * the answer, and re-reading on every refresh would replace a draft the owner
 * may be halfway through checking. A run already going is left to finish and
 * asked again next hour. Returns how many runs it queued.
 */
export async function queueCompanyPageResearch(
  ctx: WorkerContext,
  enqueue: (data: SiteResearchJob) => Promise<unknown>,
  scope: { workspaceId?: string; limit?: number } = {},
): Promise<number> {
  let query = ctx.db
    .from("linkedin_accounts")
    .select("workspace_id, user_id, provider_account_id, status")
    .eq("status", "active");
  if (scope.workspaceId) query = query.eq("workspace_id", scope.workspaceId);
  const { data: accounts } = await query.limit(scope.limit ?? 200);
  const workspaces = new Map<string, string>();
  for (const a of accounts ?? []) {
    if (a.provider_account_id && !workspaces.has(a.workspace_id as string)) workspaces.set(a.workspace_id as string, a.user_id as string);
  }

  let queued = 0;
  for (const [workspaceId, userId] of workspaces) {
    try {
      // No company page given (most owners pasted their own profile): the
      // rep's profile and the company it names are read instead, once.
      const slug = linkedinCompanySlug(await companyAddressFor(ctx, workspaceId, null)) ?? FROM_PROFILE;

      const { data: seen, error: seenError } = await ctx.db
        .from("events")
        .select("name, payload")
        .eq("workspace_id", workspaceId)
        .in("name", [COMPANY_PAGE_QUEUED, COMPANY_PAGE_READ]);
      // Unreadable is not "never": asked again next hour (rule 17).
      if (seenError) continue;
      if ((seen ?? []).some((e) => (e.payload as { slug?: unknown } | null)?.slug === slug)) continue;

      const since = new Date(Date.now() - 15 * 60_000).toISOString();
      const { data: running } = await ctx.db
        .from("website_research")
        .select("id")
        .eq("workspace_id", workspaceId)
        .in("status", ["queued", "reading", "extracting"])
        .gte("created_at", since)
        .limit(1);
      if (running?.[0]) continue;

      const opened = await openSiteResearch(ctx, { workspaceId, userId });
      if ("error" in opened) continue;
      await recordEvent(ctx.db, {
        workspaceId,
        name: COMPANY_PAGE_QUEUED,
        actorUserId: userId,
        subjectType: "website_research",
        subjectId: opened.id,
        payload: { slug },
      });
      await enqueue({ workspaceId, userId, researchId: opened.id });
      queued += 1;
    } catch (err) {
      console.error("could not queue the company page read", { workspaceId, reason: String(err) });
    }
  }
  return queued;
}

/** The one way a research run is queued: the button's job id, one attempt. */
export function siteResearchEnqueuer(queues: Pick<Queues, "strategy">) {
  return (data: SiteResearchJob) =>
    enqueueOnce(queues.strategy as never, SITE_RESEARCH_JOB, data as never, {
      jobId: jobId(SITE_RESEARCH_JOB, data.researchId),
      // A failed read is reported on the row, never retried behind the screen's back.
      attempts: 1,
    });
}
