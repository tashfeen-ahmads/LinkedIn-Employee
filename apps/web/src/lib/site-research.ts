import { checkSiteFacts, SiteFactsSchema, type SiteFacts } from "@le/shared";

/**
 * "Scrape my website" on the web side (rule 74): where a run may send
 * somebody back to, how the review form becomes facts, and how a run reads on
 * the screen. Pure, so the confirmation path is testable without a server.
 */

/** The only places the panel lives, so a posted `returnTo` cannot send anybody elsewhere. */
export const SITE_RESEARCH_RETURNS = ["/app/profile/company", "/onboarding?step=business", "/onboarding?step=strategy"] as const;

export function safeReturn(value: unknown): string {
  return SITE_RESEARCH_RETURNS.find((r) => r === value) ?? SITE_RESEARCH_RETURNS[0];
}

/** What onboarding says when "Scrape my website" could not start or confirm. */
export const SITE_RESEARCH_ONBOARDING_ERROR =
  "Your website could not be read or confirmed just now. Check the address and try again, or describe what you sell instead.";

/** A path with one message added, whether or not it already carries a query. */
export function withMessage(path: string, kind: "error" | "notice", message: string): string {
  const [base, query = ""] = path.split("?");
  const params = new URLSearchParams(query);
  // Onboarding shows a code mapped to words written on its page, never text
  // from the address bar (rule 65); the panel itself says how the read went.
  if (base === "/onboarding") {
    if (kind === "error") params.set("error", "site-research");
  } else params.set(kind, message);
  return `${base}?${params.toString()}#website-research`;
}

export interface ResearchRun {
  id: string;
  url: string;
  status: "queued" | "reading" | "extracting" | "done" | "failed";
  pages_read: number;
  pages: Array<{ url: string; title: string }>;
  pages_failed: Array<{ url: string; reason: string }>;
  blocked_by_robots: string[];
  facts: SiteFacts | null;
  error: string | null;
  confirmed_at: string | null;
  created_at: string;
  business_profile_id: string | null;
}

/** A stored row, read tolerantly: anything unreadable is empty, never a throw. */
export function readRun(row: Record<string, unknown> | null | undefined): ResearchRun | null {
  if (!row || typeof row.id !== "string") return null;
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const facts = SiteFactsSchema.safeParse(row.facts);
  return {
    id: row.id,
    url: String(row.url ?? ""),
    status: (row.status as ResearchRun["status"]) ?? "failed",
    pages_read: Number(row.pages_read ?? 0),
    pages: arr<{ url: string; title: string }>(row.pages).map((p) => ({ url: String(p.url), title: String(p.title ?? "") })),
    pages_failed: arr<{ url: string; reason: string }>(row.pages_failed),
    blocked_by_robots: arr<string>(row.blocked_by_robots),
    facts: facts.success ? facts.data : null,
    error: typeof row.error === "string" ? row.error : null,
    confirmed_at: typeof row.confirmed_at === "string" ? row.confirmed_at : null,
    created_at: String(row.created_at ?? ""),
    business_profile_id: typeof row.business_profile_id === "string" ? row.business_profile_id : null,
  };
}

export function inProgress(run: ResearchRun | null): boolean {
  return Boolean(run && (run.status === "queued" || run.status === "reading" || run.status === "extracting"));
}

/** What the run is doing, in a sentence. */
export function progressSentence(run: ResearchRun): string {
  if (run.status === "queued") return "Starting to read your site…";
  if (run.status === "reading") return `Reading your site: ${run.pages_read} ${run.pages_read === 1 ? "page" : "pages"} so far.`;
  if (run.status === "extracting") return `Read ${run.pages_read} pages. Writing down what you sell…`;
  return "";
}

/**
 * The facts as the owner left them on the review form.
 *
 * Text can be corrected and any fact removed; a source cannot be changed,
 * because it is the record of where the fact was read. The result goes back
 * through `checkSiteFacts` against the pages the run actually read, so
 * nothing posted can attach a fact to a page nobody fetched. An empty fact is
 * a removed one.
 */
export function readReviewForm(form: FormData, original: SiteFacts, pagesRead: string[]): SiteFacts {
  const text = (name: string, fallback: string) => {
    const v = form.get(name);
    return typeof v === "string" ? v.trim().slice(0, 600) : fallback;
  };
  const kept = (name: string) => form.get(`${name}.remove`) !== "on";
  const edited: SiteFacts = {
    services: original.services
      .map((s, i) => ({
        keep: kept(`services.${i}`),
        value: { ...s, name: text(`services.${i}.name`, s.name), description: text(`services.${i}.description`, s.description), price: text(`services.${i}.price`, s.price ?? "") || null },
      }))
      .filter((x) => x.keep && x.value.name)
      .map((x) => x.value),
    pricing: (() => {
      const summary = text("pricing.summary", original.pricing.summary);
      return original.pricing.published && summary && summary !== "Not published"
        ? { ...original.pricing, summary }
        : { published: false, summary: "Not published", sourceUrl: null };
    })(),
    whoTheyServe: original.whoTheyServe
      .map((w, i) => ({ keep: kept(`who.${i}`), value: { ...w, text: text(`who.${i}.text`, w.text) } }))
      .filter((x) => x.keep && x.value.text)
      .map((x) => x.value),
    proof: original.proof
      .map((p, i) => ({ keep: kept(`proof.${i}`), value: { ...p, text: text(`proof.${i}.text`, p.text) } }))
      .filter((x) => x.keep && x.value.text)
      .map((x) => x.value),
    differentiators: original.differentiators
      .map((d, i) => ({ keep: kept(`diff.${i}`), value: { ...d, text: text(`diff.${i}.text`, d.text) } }))
      .filter((x) => x.keep && x.value.text)
      .map((x) => x.value),
    tone: { summary: text("tone.summary", original.tone.summary), samples: original.tone.samples },
  };
  return checkSiteFacts(edited, pagesRead);
}

/** A source as somebody reads it: the path, not the whole address. */
export function sourceLabel(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname === "/" ? u.host.replace(/^www\./, "") : u.pathname;
  } catch {
    return url;
  }
}

/** The workspace's latest run, or null. Reads through row-level security as the signed-in member. */
export async function latestRun(
  supabase: { from: (table: "website_research") => unknown },
  workspaceId: string,
): Promise<ResearchRun | null> {
  const query = (supabase.from("website_research") as {
    select: (c: string) => {
      eq: (k: string, v: string) => {
        order: (k: string, o: { ascending: boolean }) => { limit: (n: number) => PromiseLike<{ data: unknown[] | null }> };
      };
    };
  })
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(1);
  const { data } = await query;
  return readRun((data?.[0] ?? null) as Record<string, unknown> | null);
}
