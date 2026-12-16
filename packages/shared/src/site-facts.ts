import { z } from "zod";

/**
 * What a business's own website says it sells, every fact with the page it
 * came from (rule 74).
 *
 * The Strategy Agent read six fixed paths, dropped the nav and the footer
 * (where a small business lists its services), summarised what was left into
 * a one-liner and threw the pages away. No writer was ever told a service, a
 * price or a case study, so no message could connect a prospect's business to
 * what the seller does. These are the facts a message needs, extracted once,
 * shown to the owner with their sources, and used only after the owner
 * confirms them.
 *
 * Model-facing, so every optional value is `.nullable()` (structured outputs
 * reject optional keys).
 */
/**
 * Most pages of one site a research run reads (rule 74). Shared so the crawler
 * and the public pages that describe it say the same number.
 */
export const MAX_SITE_PAGES = 20;

const Sourced = z.object({
  text: z.string().describe("The fact, in plain words, as the site says it."),
  sourceUrl: z.string().describe("The exact URL of the page it came from, copied from the page list."),
});

export const SiteFactsSchema = z.object({
  services: z
    .array(
      z.object({
        name: z.string(),
        description: z.string().describe("One sentence: what the service is and what it does for the client."),
        price: z.string().nullable().describe("The price as the site states it, or null when the site gives none."),
        sourceUrl: z.string(),
      }),
    )
    .describe("Every product or service the site offers, including the ones only listed in the menu or footer."),
  pricing: z.object({
    published: z.boolean().describe("True only when the site states a price or a price range."),
    summary: z.string().describe("How they charge, as the site says it, or 'Not published'."),
    sourceUrl: z.string().nullable(),
  }),
  whoTheyServe: z.array(Sourced).describe("Industries, roles, company sizes and places the site says it serves."),
  proof: z
    .array(
      z.object({
        kind: z.enum(["case_study", "testimonial", "client", "result", "award"]),
        text: z.string().describe("The result, quote or client, as the site states it. Quotes verbatim."),
        client: z.string().nullable(),
        sourceUrl: z.string(),
      }),
    )
    .describe("Case studies, testimonials, named clients, numbers and awards the site shows."),
  differentiators: z.array(Sourced),
  tone: z.object({
    summary: z.string().describe("How the site sounds, in a sentence."),
    samples: z.array(z.string()).describe("Up to three short sentences copied verbatim from the site."),
  }),
});
export type SiteFacts = z.infer<typeof SiteFactsSchema>;

/** The empty answer: what a site with nothing readable yields. */
export const EMPTY_SITE_FACTS: SiteFacts = {
  services: [],
  pricing: { published: false, summary: "Not published", sourceUrl: null },
  whoTheyServe: [],
  proof: [],
  differentiators: [],
  tone: { summary: "", samples: [] },
};

function normalizeUrl(url: string | null | undefined): string {
  if (!url) return "";
  // No `URL` here: this package compiles without the DOM or Node libraries.
  const m = /^(?:[a-z][a-z0-9+.-]*:\/\/)?([^/?#]+)([^?#]*)(\?[^#]*)?/i.exec(url.trim());
  if (!m) return url.trim().toLowerCase();
  const host = m[1]!.toLowerCase().replace(/^www\./, "");
  return `${host}${(m[2] ?? "").replace(/\/+$/, "")}${m[3] ?? ""}`;
}

/**
 * Keeps only facts whose source is a page that was actually read. Pure.
 *
 * `callStructured` casts rather than parses, and a model asked for a source
 * writes a plausible one: `/case-studies` on a site that has none. A fact with
 * an invented source is worse than a fact with none, because the review
 * screen links it and the owner confirms what they think they checked. So a
 * source must be one of the pages read, and the stored URL is the read page's
 * own, never the model's spelling of it. Pricing never invents a price: a
 * claim of published pricing with no source read is "Not published".
 */
export function checkSiteFacts(facts: SiteFacts, pagesRead: readonly string[]): SiteFacts {
  const read = new Map(pagesRead.map((url) => [normalizeUrl(url), url]));
  const source = (url: string | null | undefined): string | null => read.get(normalizeUrl(url)) ?? null;
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const sourced = <T extends { sourceUrl: string; text?: string; name?: string }>(items: T[] | undefined): T[] => {
    const out: T[] = [];
    for (const item of items ?? []) {
      const url = source(item.sourceUrl);
      if (!url || !text(item.text ?? item.name)) continue;
      out.push({ ...item, sourceUrl: url });
    }
    return out;
  };

  const pricingSource = source(facts.pricing?.sourceUrl);
  const published = Boolean(facts.pricing?.published) && Boolean(pricingSource);
  return {
    services: sourced(facts.services).map((s) => ({
      name: text(s.name),
      description: text(s.description),
      price: text(s.price) || null,
      sourceUrl: s.sourceUrl,
    })),
    pricing: published
      ? { published: true, summary: text(facts.pricing.summary) || "Published", sourceUrl: pricingSource }
      : { published: false, summary: "Not published", sourceUrl: null },
    whoTheyServe: sourced(facts.whoTheyServe).map((w) => ({ text: text(w.text), sourceUrl: w.sourceUrl })),
    proof: sourced(facts.proof).map((p) => ({
      kind: p.kind,
      text: text(p.text),
      client: text(p.client) || null,
      sourceUrl: p.sourceUrl,
    })),
    differentiators: sourced(facts.differentiators).map((d) => ({ text: text(d.text), sourceUrl: d.sourceUrl })),
    tone: {
      summary: text(facts.tone?.summary),
      samples: (facts.tone?.samples ?? []).map(text).filter(Boolean).slice(0, 3),
    },
  };
}

/** How many facts a set holds, for "what we found" and for "found nothing". */
export function countSiteFacts(facts: SiteFacts): number {
  return (
    facts.services.length +
    facts.whoTheyServe.length +
    facts.proof.length +
    facts.differentiators.length +
    (facts.pricing.published ? 1 : 0)
  );
}

/**
 * The confirmed facts stored on a business profile's spec, or null.
 *
 * They live at `spec.siteFacts` beside the Strategy Agent's fields rather
 * than inside `BusinessProfileSchema`, because that schema is also the
 * agent's output shape and a structured output refuses optional keys. Read
 * tolerantly: anything unreadable is no facts, never a throw.
 */
export function siteFactsOf(spec: unknown): SiteFacts | null {
  if (!spec || typeof spec !== "object") return null;
  const parsed = SiteFactsSchema.safeParse((spec as { siteFacts?: unknown }).siteFacts);
  return parsed.success ? parsed.data : null;
}

/**
 * What every writer is told about the seller (rule 74): the services, proof
 * and audience in a few short lines. Pure.
 *
 * Only confirmed facts: a business profile nobody approved hands over the
 * Strategy Agent's own summary fields and nothing scraped, because a fact the
 * owner has not checked is a fact that may reach a prospect wrong. Short on
 * purpose: a writer handed a whole website argues all of it.
 */
export interface SellerBrief {
  companyName: string;
  oneLiner: string;
  services: string[];
  proof: string[];
  whoWeServe: string[];
  differentiators: string[];
  pricing: string;
  /** Whether these came from facts the owner confirmed. */
  confirmed: boolean;
}

export function sellerBrief(
  spec: unknown,
  options: { confirmed: boolean },
): SellerBrief | null {
  if (!spec || typeof spec !== "object") return null;
  const s = spec as {
    companyName?: string;
    oneLiner?: string;
    offering?: string;
    proofPoints?: string[];
    differentiators?: string[];
    pricingModel?: string;
  };
  const facts = options.confirmed ? siteFactsOf(spec) : null;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : []);
  if (facts) {
    return {
      companyName: s.companyName ?? "",
      oneLiner: s.oneLiner ?? "",
      services: facts.services.slice(0, 8).map((sv) => (sv.price ? `${sv.name}: ${sv.description} (${sv.price})` : `${sv.name}: ${sv.description}`)),
      proof: facts.proof.slice(0, 5).map((p) => (p.client ? `${p.client}: ${p.text}` : p.text)),
      whoWeServe: facts.whoTheyServe.slice(0, 6).map((w) => w.text),
      differentiators: facts.differentiators.slice(0, 4).map((d) => d.text),
      pricing: facts.pricing.summary,
      confirmed: true,
    };
  }
  return {
    companyName: s.companyName ?? "",
    oneLiner: s.oneLiner ?? "",
    services: s.offering?.trim() ? [s.offering.trim()] : [],
    proof: list(s.proofPoints).slice(0, 5),
    whoWeServe: [],
    differentiators: list(s.differentiators).slice(0, 4),
    pricing: s.pricingModel && s.pricingModel !== "unknown" ? s.pricingModel : "Not published",
    confirmed: false,
  };
}

/** The brief as the lines a prompt carries. */
export function renderSellerBrief(brief: SellerBrief | null | undefined): string {
  if (!brief) return "";
  const lines = [`Seller: ${brief.companyName}. ${brief.oneLiner}`.trim()];
  if (brief.services.length) lines.push(`Services:\n${brief.services.map((s) => `- ${s}`).join("\n")}`);
  if (brief.whoWeServe.length) lines.push(`Who they serve: ${brief.whoWeServe.join("; ")}`);
  if (brief.proof.length) lines.push(`Proof:\n${brief.proof.map((p) => `- ${p}`).join("\n")}`);
  if (brief.differentiators.length) lines.push(`Differentiators: ${brief.differentiators.join("; ")}`);
  lines.push(`Pricing: ${brief.pricing}`);
  return lines.join("\n");
}

/**
 * What a research run learned, as the lines Sage reads when it rewrites the
 * strategies (rule 80). Pure.
 *
 * Whole facts or none: a list is capped by count, never a fact cut mid-way
 * (rule 11). These are facts Nora read, not facts the owner confirmed, so
 * they go only to the agent that writes *suggestions* a person then approves
 * (rule 9), never to a writer whose words reach a prospect.
 */
export function learnedFactsText(facts: SiteFacts): string {
  const lines: string[] = [];
  if (facts.services.length) {
    lines.push(
      `What they sell:\n${facts.services
        .slice(0, 12)
        .map((s) => `- ${s.name}${s.description ? `: ${s.description}` : ""}${s.price ? ` (${s.price})` : ""}`)
        .join("\n")}`,
    );
  }
  if (facts.whoTheyServe.length) lines.push(`Who they say they serve:\n${facts.whoTheyServe.slice(0, 10).map((w) => `- ${w.text}`).join("\n")}`);
  if (facts.proof.length) {
    lines.push(`Proof they show:\n${facts.proof.slice(0, 8).map((p) => `- ${p.client ? `${p.client}: ` : ""}${p.text}`).join("\n")}`);
  }
  if (facts.differentiators.length) lines.push(`What they say makes them different:\n${facts.differentiators.slice(0, 6).map((d) => `- ${d.text}`).join("\n")}`);
  lines.push(`Pricing: ${facts.pricing.published ? facts.pricing.summary : "Not published"}`);
  return lines.join("\n\n");
}

/**
 * What to do with a finished research run the strategies have not been
 * rewritten from (rule 80). Pure: the worker's automatic rewrite, the button
 * it offers instead, and the notice on the strategy screens all read it.
 *
 * - `none`: nothing to learn from, already done for this run, still reading,
 *   or no business for Sage to write under yet.
 * - `offer`: a person decides. Somebody approved a strategy or built a
 *   campaign from one, so the suggestions are somebody's work now; or the run
 *   never read LinkedIn, so the deeper read may still be coming.
 * - `rewrite`: Sage rewrites the suggestions on its own, once.
 */
export type RelearnPlan = "none" | "offer" | "rewrite";

export function relearnPlan(input: {
  /** `countSiteFacts` of the run. */
  facts: number;
  /** A rewrite was already queued for this run. */
  alreadyRelearned: boolean;
  /** A research run is still reading. */
  researchRunning: boolean;
  /** The run read the company's LinkedIn page or the rep's own profile. */
  readLinkedIn: boolean;
  hasBusiness: boolean;
  strategiesApproved: number;
  /** Campaigns built from any strategy, launched or not. */
  campaignsFromStrategies: number;
}): RelearnPlan {
  if (input.facts <= 0 || input.alreadyRelearned || input.researchRunning || !input.hasBusiness) return "none";
  if (input.strategiesApproved > 0 || input.campaignsFromStrategies > 0) return "offer";
  return input.readLinkedIn ? "rewrite" : "offer";
}

/** The events a rewrite leaves: queued (keyed on the research run) and done. */
export const RELEARN_QUEUED = "strategy.relearn_queued";
export const RELEARN_DONE = "strategy.relearned";
export const RELEARN_SKIPPED = "strategy.relearn_skipped";

/** Whether a run's pages include a LinkedIn read (rule 78): a company page or a personal profile. */
export function readLinkedInPage(pages: readonly { url?: unknown }[] | null | undefined): boolean {
  return (pages ?? []).some(
    (p) => typeof p?.url === "string" && /^https?:\/\/([a-z0-9-]+\.)?linkedin\.com\/(company|showcase|in)\//i.test(p.url),
  );
}
