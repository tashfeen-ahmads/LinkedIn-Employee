import { extractSiteFacts, SITE_FACTS_PROMPT_VERSION } from "@le/agents";
import { loadBusinessProfile } from "@le/db";
import { countSiteFacts, EMPTY_SITE_FACTS } from "@le/shared";
import type { WorkerContext } from "../context.js";
import { recordEvent } from "../context.js";
import { crawlSite, PAGE_TEXT_MAX, startUrlOf, vettedPageFetcher, type PageFetcher } from "../site-crawl.js";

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
    .select("id, workspace_id, url, status")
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
  const crawl = await crawlSite(row.url, fetchPage, {
    onPage: async (read) => {
      await db.from("website_research").update({ pages_read: read }).eq("id", row.id).eq("workspace_id", job.workspaceId);
    },
  });

  const stored = {
    pages: crawl.pages.map((p) => ({ url: p.url, title: p.title, text: p.text.slice(0, PAGE_TEXT_MAX), nav: p.nav, hash: p.hash })) as never,
    pages_failed: crawl.failed as never,
    blocked_by_robots: crawl.blockedByRobots as never,
    script_only: crawl.scriptOnly,
    pages_read: crawl.pages.length,
  };
  if (!crawl.pages.length) {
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
    facts = crawl.scriptOnly
      ? EMPTY_SITE_FACTS
      : await extractSiteFacts(ctx.agentsFor(job.workspaceId), { url: crawl.startUrl, pages: crawl.pages });
  } catch (err) {
    console.error("site facts could not be written", { workspaceId: job.workspaceId, reason: String(err) });
    return fail("We read your site but could not write down what it sells. Try again in a few minutes.", crawl.pages.length);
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
    payload: { pages: crawl.pages.length, failed: crawl.failed.length, robots: crawl.blockedByRobots.length, facts: countSiteFacts(facts) },
  }).catch(() => undefined);
  return { status: "done", pages: crawl.pages.length, facts: countSiteFacts(facts) };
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
  const url = input.url?.trim() || business?.website_url || "";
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
