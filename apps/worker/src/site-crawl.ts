import { createHash } from "node:crypto";
import { MAX_SITE_PAGES } from "@le/shared";
import { fetchVetted } from "./vetted-fetch.js";

/**
 * Reads a business's own website properly (rule 74).
 *
 * Sage read the typed address plus six fixed paths and dropped every `<nav>`
 * and `<footer>`, which on most small-business sites is exactly where the
 * service list lives: `/services`, `/industries`, `/testimonials` and `/faq`
 * were never read unless they happened to be one of the six. This starts at
 * the page the owner gave, follows the site's own links and its sitemap within
 * the same host, ranks what it found by how much a page is likely to say about
 * what the business sells, and reads at most `MAX_SITE_PAGES`.
 *
 * Every request goes through `fetchVetted` (rule 19): https only, DNS resolved
 * and vetted, every redirect re-checked. robots.txt is read first and obeyed.
 * The fetcher is injected so the whole walk is testable without a network.
 */

export { MAX_SITE_PAGES };
/** Most a single page contributes, so one long blog post cannot crowd out the services page. */
export const PAGE_TEXT_MAX = 8_000;
/** Most a response body may be before it is not read: nobody's services page is ten megabytes. */
const BODY_MAX_BYTES = 1_500_000;
const BLOG_PAGES_MAX = 3;
export const CRAWLER_USER_AGENT = "NoraResearch/1.0 (+https://norasdr.com)";

export type PageFetch =
  | { ok: true; url: string; contentType: string; body: string }
  | { ok: false; reason: string };

export type PageFetcher = (url: string) => Promise<PageFetch>;

export interface CrawledPage {
  url: string;
  title: string;
  /** The page's readable text, nav and footer included. */
  text: string;
  /** Link labels from the page's navigation, header and footer: the service list, usually. */
  nav: string[];
  hash: string;
}

export interface CrawlResult {
  startUrl: string;
  pages: CrawledPage[];
  failed: Array<{ url: string; reason: string }>;
  /** Pages the site's robots.txt asked us not to read, which were not read. */
  blockedByRobots: string[];
  /** True when the pages read held almost no text: a site drawn by JavaScript. */
  scriptOnly: boolean;
}

/** The https address to start from, or null when the input is not a web address. */
export function startUrlOf(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.protocol = "https:";
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

function bareHost(host: string): string {
  return host.toLowerCase().replace(/^www\./, "");
}

/** One page's address, as a key: no fragment, no trailing slash, lower-case host. */
export function pageKey(url: string): string {
  try {
    const u = new URL(url);
    return `${bareHost(u.host)}${u.pathname.replace(/\/+$/, "")}${u.search}`;
  } catch {
    return url;
  }
}

// ---------- robots.txt ----------

export interface RobotsRules {
  allow: string[];
  disallow: string[];
  sitemaps: string[];
}

/**
 * The rules that apply to us: the group naming our agent, or `*` when none
 * does. Pure. A robots.txt nobody could read allows everything, which is what
 * every crawler does and what the standard says.
 */
export function parseRobots(text: string, agent = "NoraResearch"): RobotsRules {
  const groups: Array<{ agents: string[]; allow: string[]; disallow: string[] }> = [];
  const sitemaps: string[] = [];
  let current: { agents: string[]; allow: string[]; disallow: string[] } | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === "sitemap") {
      if (value) sitemaps.push(value);
      continue;
    }
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], allow: [], disallow: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if (key === "allow" && value) current.allow.push(value);
    if (key === "disallow" && value) current.disallow.push(value);
  }
  const ours = groups.find((g) => g.agents.some((a) => a !== "*" && agent.toLowerCase().includes(a)));
  const any = groups.find((g) => g.agents.includes("*"));
  const group = ours ?? any;
  return { allow: group?.allow ?? [], disallow: group?.disallow ?? [], sitemaps };
}

function ruleMatches(rule: string, path: string): boolean {
  const anchored = rule.endsWith("$");
  const body = anchored ? rule.slice(0, -1) : rule;
  const pattern = body.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
  return new RegExp(`^${pattern}${anchored ? "$" : ""}`).test(path);
}

/** Whether a path may be read: the longest matching rule wins, and Allow wins a tie. Pure. */
export function robotsAllows(rules: RobotsRules, path: string): boolean {
  let best: { length: number; allow: boolean } | null = null;
  for (const rule of rules.disallow) {
    if (ruleMatches(rule, path) && (!best || rule.length > best.length)) best = { length: rule.length, allow: false };
  }
  for (const rule of rules.allow) {
    if (ruleMatches(rule, path) && (!best || rule.length >= best.length)) best = { length: rule.length, allow: true };
  }
  return best?.allow ?? true;
}

// ---------- HTML ----------

const ENTITIES: Record<string, string> = { "&nbsp;": " ", "&amp;": "&", "&#39;": "'", "&apos;": "'", "&quot;": '"', "&lt;": "<", "&gt;": ">", "&rsquo;": "'", "&lsquo;": "'", "&ldquo;": '"', "&rdquo;": '"', "&ndash;": "-", "&mdash;": "-" };

function decode(text: string): string {
  return text
    .replace(/&[a-z#0-9]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? (/^&#(\d+);$/.test(m) ? String.fromCharCode(Number(m.slice(2, -1))) : " "))
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(html: string): string {
  return decode(html.replace(/<[^>]+>/g, " "));
}

/** Removes what is never copy: scripts, styles, inline drawings, templates. */
function withoutChrome(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|iframe)[\s\S]*?<\/\1>/gi, " ");
}

export function pageTitle(html: string): string {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? stripTags(m[1]!).slice(0, 200) : "";
}

/**
 * A page's readable text, **with** its navigation and footer. Pure.
 *
 * `cleanWebsiteText` dropped `<nav>` and `<footer>` so the Strategy Agent
 * would read copy rather than chrome, and on a small business's site that
 * threw away the one list of everything it sells. They are kept here; the
 * labels are also returned on their own (`navLabels`) so the extractor can
 * see the menu as a list rather than as words run into the body.
 */
export function pageText(html: string, max = PAGE_TEXT_MAX): string {
  const body = withoutChrome(html)
    // Block-level ends become line breaks, so a list stays a list.
    .replace(/<\/(p|li|h[1-6]|div|section|tr|br|header|footer|nav|article)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n");
  const text = body
    .split("\n")
    .map((line) => stripTags(line))
    .filter(Boolean)
    .join("\n");
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** The labels of links inside a page's nav, header and footer. Pure. */
export function navLabels(html: string): string[] {
  const clean = withoutChrome(html);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const block of clean.matchAll(/<(nav|header|footer)[\s\S]*?<\/\1>/gi)) {
    for (const link of block[0].matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
      const label = stripTags(link[1]!);
      const key = label.toLowerCase();
      if (!label || label.length > 60 || seen.has(key)) continue;
      seen.add(key);
      out.push(label);
    }
  }
  return out.slice(0, 80);
}

const SKIP_EXTENSIONS = /\.(png|jpe?g|gif|webp|svg|ico|pdf|zip|mp4|mp3|mov|avi|css|js|json|xml|woff2?|ttf|eot|docx?|xlsx?|pptx?)$/i;

/** Every same-site page a page links to, absolute and without fragments. Pure. */
export function extractLinks(html: string, pageUrl: string): string[] {
  let base: URL;
  try {
    base = new URL(pageUrl);
  } catch {
    return [];
  }
  const host = bareHost(base.host);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const m of withoutChrome(html).matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#][^"']*)["']/gi)) {
    let url: URL;
    try {
      url = new URL(m[1]!.trim(), base);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") continue;
    if (bareHost(url.host) !== host) continue;
    if (SKIP_EXTENSIONS.test(url.pathname)) continue;
    url.protocol = "https:";
    url.hash = "";
    // Tracking parameters make one page look like many.
    for (const key of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$)/i.test(key)) url.searchParams.delete(key);
    const key = pageKey(url.toString());
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(url.toString());
  }
  return out;
}

/** The `<loc>` entries of a sitemap or sitemap index. Pure. */
export function sitemapLocs(xml: string): { pages: string[]; sitemaps: string[] } {
  const isIndex = /<sitemapindex/i.test(xml);
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => decode(m[1]!));
  return isIndex ? { pages: [], sitemaps: locs } : { pages: locs, sitemaps: [] };
}

// ---------- ranking ----------

const RANKED: Array<[RegExp, number]> = [
  [/servic|solution|what-we-do|offer|capabilit|treatment|practice-area/, 100],
  [/pric|plans?\b|packages?|rates|fees|cost/, 95],
  [/product|platform|features?/, 85],
  [/industr|who-we-serve|who-we-help|sectors?|markets?|clients?|customers?/, 80],
  [/case-stud|success|results|portfolio|our-work|work\b|projects?/, 80],
  [/testimonial|reviews?|stories/, 75],
  [/about|team|company|why-us|approach|our-story|mission/, 70],
  [/faq|questions|how-it-works|process/, 60],
  [/contact|book|schedule|consult/, 40],
  [/blog|news|insights|articles|resources|posts?/, 10],
];
const NEVER = /(login|signin|sign-in|signup|register|cart|checkout|account|privacy|terms|cookie|legal|wp-admin|wp-json|feed|tag\/|category\/|author\/|search|\?replytocom)/i;

/** How much a page is likely to say about what the business sells. Pure. 0 = do not read. */
export function rankPage(url: string): number {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return 0;
  }
  const path = u.pathname.toLowerCase();
  if (NEVER.test(path + u.search)) return 0;
  if (path === "/" || path === "") return 200;
  const depth = path.split("/").filter(Boolean).length;
  for (const [re, score] of RANKED) if (re.test(path)) return score - depth;
  return 30 - depth * 2;
}

function isBlog(url: string): boolean {
  try {
    return /\/(blog|news|insights|articles|posts?)\//i.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

// ---------- the walk ----------

/**
 * Reads the site: the page given, robots.txt, the sitemap and the links the
 * pages carry, best-ranked first, at most `maxPages`. Never throws: a page
 * that fails is reported in `failed`, and a site that fails entirely is a
 * result with no pages.
 */
export async function crawlSite(
  input: string,
  fetchPage: PageFetcher,
  options: { maxPages?: number; onPage?: (read: number) => void | Promise<void> } = {},
): Promise<CrawlResult> {
  const maxPages = Math.max(1, Math.min(options.maxPages ?? MAX_SITE_PAGES, MAX_SITE_PAGES));
  const start = startUrlOf(input);
  const result: CrawlResult = { startUrl: start ?? input, pages: [], failed: [], blockedByRobots: [], scriptOnly: false };
  if (!start) {
    result.failed.push({ url: input, reason: "not a web address" });
    return result;
  }
  const origin = new URL(start).origin;

  const robotsFetch = await fetchPage(`${origin}/robots.txt`).catch(() => ({ ok: false as const, reason: "no response" }));
  const robots = robotsFetch.ok && /text\/plain|^$/i.test(robotsFetch.contentType) ? parseRobots(robotsFetch.body) : parseRobots("");

  const queued = new Map<string, { url: string; rank: number }>();
  const visited = new Set<string>();
  const offer = (url: string, boost = 0) => {
    const key = pageKey(url);
    if (visited.has(key) || queued.has(key)) return;
    const rank = rankPage(url);
    if (rank <= 0) return;
    queued.set(key, { url, rank: rank + boost });
  };

  // The page the owner named is read first whatever it is: it is the one they
  // chose to describe themselves with.
  offer(start, 1_000);

  // The sitemap, one level of index deep. Optional: most small sites have none.
  const sitemapUrls = robots.sitemaps.length ? robots.sitemaps.slice(0, 2) : [`${origin}/sitemap.xml`];
  for (const sm of sitemapUrls) {
    const got = await fetchPage(sm).catch(() => null);
    if (!got?.ok) continue;
    let locs = sitemapLocs(got.body);
    if (locs.sitemaps.length) {
      const child = await fetchPage(locs.sitemaps.find((s) => /page|post-?type|main/i.test(s)) ?? locs.sitemaps[0]!).catch(() => null);
      locs = child?.ok ? sitemapLocs(child.body) : { pages: [], sitemaps: [] };
    }
    for (const loc of locs.pages.slice(0, 300)) {
      try {
        if (bareHost(new URL(loc).host) === bareHost(new URL(start).host)) offer(loc);
      } catch {
        /* not an address */
      }
    }
  }

  let blogRead = 0;
  let host = bareHost(new URL(start).host);
  while (result.pages.length < maxPages && queued.size) {
    const next = [...queued.values()].sort((a, b) => b.rank - a.rank)[0]!;
    queued.delete(pageKey(next.url));
    visited.add(pageKey(next.url));
    if (isBlog(next.url)) {
      if (blogRead >= BLOG_PAGES_MAX) continue;
      blogRead += 1;
    }
    const path = new URL(next.url).pathname + new URL(next.url).search;
    if (!robotsAllows(robots, path)) {
      result.blockedByRobots.push(next.url);
      continue;
    }
    const got = await fetchPage(next.url).catch(() => ({ ok: false as const, reason: "no response" }));
    if (!got.ok) {
      result.failed.push({ url: next.url, reason: got.reason });
      continue;
    }
    if (!/html/i.test(got.contentType)) {
      result.failed.push({ url: next.url, reason: "not a web page" });
      continue;
    }
    // A redirect to www (or away from it) is the same site; follow its host.
    const finalKey = pageKey(got.url);
    if (finalKey !== pageKey(next.url) && result.pages.some((p) => pageKey(p.url) === finalKey)) continue;
    visited.add(finalKey);
    if (result.pages.length === 0) host = bareHost(new URL(got.url).host);
    if (bareHost(new URL(got.url).host) !== host) {
      result.failed.push({ url: next.url, reason: "redirected to another site" });
      continue;
    }
    const text = pageText(got.body);
    result.pages.push({
      url: got.url,
      title: pageTitle(got.body),
      text,
      nav: navLabels(got.body),
      hash: createHash("sha256").update(text).digest("hex").slice(0, 16),
    });
    await options.onPage?.(result.pages.length);
    for (const link of extractLinks(got.body, got.url)) offer(link);
  }

  const words = result.pages.reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0);
  result.scriptOnly = result.pages.length > 0 && words < 80;
  return result;
}

/**
 * The fetcher the worker uses: `fetchVetted` (rule 19), a body cap, and the
 * text decoded. Any failure is a reason, never a throw.
 */
export const vettedPageFetcher: PageFetcher = async (url) => {
  const fetched = await fetchVetted(url, { timeoutMs: 10_000, headers: { "user-agent": CRAWLER_USER_AGENT, accept: "text/html,text/plain,application/xml;q=0.9,*/*;q=0.5" } });
  if (!fetched.ok) return { ok: false, reason: fetched.kind === "private" ? "points at a private address" : fetched.kind.replaceAll("_", " ") };
  const response = fetched.response;
  if (!response.ok) return { ok: false, reason: `the site answered ${response.status}` };
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (declared > BODY_MAX_BYTES) return { ok: false, reason: "too large to read" };
  const body = await response.text();
  if (body.length > BODY_MAX_BYTES) return { ok: false, reason: "too large to read" };
  return { ok: true, url: fetched.url.toString(), contentType: response.headers.get("content-type") ?? "", body };
};
