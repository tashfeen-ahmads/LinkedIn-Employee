import { SiteFactsSchema, checkSiteFacts, type SiteFacts } from "@le/shared";
import { callStructured, type AgentContext } from "./client.js";

export const SITE_FACTS_PROMPT_VERSION = "site-facts/2026-12-14";

/** Most page text handed to the extractor in one call. */
const SITE_TEXT_BUDGET = 70_000;

const SITE_FACTS_SYSTEM = `You read a business's own website and write down what it sells, exactly as the site says it, so a salesperson can talk about it accurately.

Rules:
- Every fact needs the URL of the page it came from, copied exactly from the page list. Never write a URL that is not in the list.
- Use only what the pages say. Never guess a price, a client, a number or an industry. If the site does not say it, leave it out.
- Services: list every product or service, including the ones that only appear in the menu or the footer. One sentence each on what it does for the client.
- Pricing: published is true only when a page states a price or a price range. Otherwise the summary is exactly "Not published".
- Who they serve: industries, roles, company sizes and places the site names.
- Proof: case studies, testimonials (quoted word for word), named clients, numbers and awards the site shows.
- Differentiators: what the site says makes them different, in their words.
- Tone: one sentence on how the site sounds, and up to three short sentences copied word for word from it.
- Write in plain English, no marketing adjectives of your own.`;

export interface SitePageInput {
  url: string;
  title: string;
  text: string;
  nav: string[];
}

/**
 * The structured business facts on a website (rule 73), every one tied to a
 * page that was read. The result is checked in code (`checkSiteFacts`): a
 * fact whose source is not a page we read is dropped, because the review
 * screen links it and the owner confirms what they think they checked.
 */
export async function extractSiteFacts(
  ctx: AgentContext,
  input: { url: string; pages: SitePageInput[]; model?: string },
): Promise<SiteFacts> {
  let budget = SITE_TEXT_BUDGET;
  const blocks: string[] = [];
  // The menu once, from the first page: it is the same list on every page.
  const nav = input.pages.find((p) => p.nav.length)?.nav ?? [];
  if (nav.length) blocks.push(`Site menu and footer links:\n${nav.map((n) => `- ${n}`).join("\n")}`);
  for (const page of input.pages) {
    if (budget <= 0) break;
    const text = page.text.slice(0, budget);
    budget -= text.length;
    blocks.push(`=== PAGE ${page.url}\nTitle: ${page.title}\n${text}`);
  }

  const raw = await callStructured(ctx, {
    agent: "site.facts",
    model: input.model ?? ctx.client.models.writer,
    promptVersion: SITE_FACTS_PROMPT_VERSION,
    schema: SiteFactsSchema,
    system: [{ text: SITE_FACTS_SYSTEM, cached: true }],
    userContent: [
      `Website: ${input.url}`,
      `Pages read (the only URLs you may cite):\n${input.pages.map((p) => `- ${p.url}`).join("\n")}`,
      blocks.join("\n\n"),
      "Write down what this business sells.",
    ].join("\n\n"),
    effort: "low",
    maxTokens: 8000,
  });
  return checkSiteFacts(raw, input.pages.map((p) => p.url));
}
