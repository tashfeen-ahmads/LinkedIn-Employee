import { z } from "zod";
import type { SellerBrief } from "./site-facts.js";

/**
 * One prospect's research file (rule 74): what a person writing to them by
 * hand would have read first. Stored once per prospect in
 * `prospect_research` and handed to every writer.
 */
export interface ProspectResearch {
  status: "done" | "partial" | "skipped" | "failed";
  profile: {
    headline: string | null;
    about: string | null;
    experience: Array<{ title: string | null; company: string | null; start: string | null; description: string | null }>;
  } | null;
  posts: Array<{ summary: string; hook: string | null; url: string | null; postedAt: string | null }>;
  company: { name: string; description: string | null; industry: string | null; size: string | null; website: string | null; specialties: string[] } | null;
  companySite: { url: string; summary: string } | null;
  hooks: ResearchHook[];
}

export type HookSource = "about" | "experience" | "post" | "company" | "company_site";

export interface ResearchHook {
  text: string;
  source: HookSource;
  /** Words copied from the source, which is what makes the hook checkable. */
  quote: string;
}

/** What the distilling call returns. Model-facing, so nullable rather than optional. */
export const ResearchDistillSchema = z.object({
  companySummary: z.string().nullable().describe("What their company does and for whom, in one sentence, from the company page and site. Null if not known."),
  siteSummary: z.string().nullable().describe("One or two sentences on what their company website says it does. Null if no site text."),
  posts: z.array(
    z.object({
      index: z.number().int().describe("The number of the post in the list."),
      summary: z.string().describe("What the post is about, in one sentence."),
      hook: z.string().nullable().describe("A short phrase copied word for word from the post that a message could mention. Null if nothing specific."),
    }),
  ),
  hooks: z
    .array(
      z.object({
        text: z.string().describe("One specific thing about them a message could mention, in plain words."),
        source: z.enum(["about", "experience", "post", "company", "company_site"]),
        quote: z.string().describe("A few words copied exactly from that source."),
      }),
    )
    .max(4),
});
export type ResearchDistill = z.infer<typeof ResearchDistillSchema>;

function norm(value: string | null | undefined): string {
  return (value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Keeps only hooks whose quote really is in the material they name. Pure.
 *
 * `callStructured` casts, and a model asked for a quote writes a plausible
 * one. A hook built on a quote nobody wrote is an invented fact about a real
 * person, which is the one thing a first message must never contain.
 */
export function checkHooks(hooks: ResearchHook[], material: Partial<Record<HookSource, string>>): ResearchHook[] {
  const out: ResearchHook[] = [];
  for (const hook of hooks) {
    const quote = norm(hook.quote);
    const source = norm(material[hook.source]);
    if (quote.split(" ").length < 2 || !source.includes(quote) || !hook.text?.trim()) continue;
    out.push({ text: hook.text.trim().slice(0, 240), source: hook.source, quote: hook.quote.trim().slice(0, 160) });
  }
  return out.slice(0, 4);
}

/** Whether a file holds anything beyond the search row: something a message can be specific about. */
export function hasSpecifics(research: ProspectResearch | null | undefined): boolean {
  if (!research) return false;
  return Boolean(
    research.hooks.length ||
      research.posts.length ||
      research.profile?.about?.trim() ||
      research.company?.description?.trim() ||
      research.companySite?.summary?.trim(),
  );
}

/** The file as a writer reads it: short, labelled, no raw dumps. Pure. */
export function renderResearch(research: ProspectResearch | null | undefined): string | undefined {
  if (!research || !hasSpecifics(research)) return undefined;
  const lines: string[] = [];
  if (research.profile?.about) lines.push(`About (their words): ${research.profile.about.slice(0, 500)}`);
  const roles = (research.profile?.experience ?? []).slice(0, 3).filter((e) => e.title || e.company);
  if (roles.length) lines.push(`Experience: ${roles.map((e) => [e.title, e.company].filter(Boolean).join(" at ") + (e.start ? ` (since ${e.start})` : "")).join("; ")}`);
  if (research.posts.length) {
    lines.push(`Their recent posts:\n${research.posts.slice(0, 3).map((p) => `- ${p.summary}${p.hook ? ` (they wrote: "${p.hook}")` : ""}`).join("\n")}`);
  }
  if (research.company) {
    const c = research.company;
    lines.push(`Their company: ${c.name}${c.industry ? `, ${c.industry}` : ""}${c.size ? `, ${c.size} people` : ""}${c.description ? `. ${c.description.slice(0, 300)}` : ""}`);
  }
  if (research.companySite?.summary) lines.push(`Their company website says: ${research.companySite.summary}`);
  if (research.hooks.length) lines.push(`Specific things to mention (pick one):\n${research.hooks.map((h) => `- ${h.text} [${h.source}: "${h.quote}"]`).join("\n")}`);
  return lines.join("\n");
}

const STOP = new Set(
  "about above after again also always because been before being below between both came come could does doing down during each every from further have having here into just like made make many more most much must never only other over same should some such than that their them then there these they this those through under until very want were what when where which while will with would your yours ours work works working company business team role people help helps helping thanks connect connecting great love really based years year today across within".split(" "),
);

function contentWords(text: string): string[] {
  return norm(text)
    .split(" ")
    .filter((w) => w.length >= 4 && !STOP.has(w) && !/^\d+$/.test(w));
}

/**
 * Whether a first touch says something specific from the research file or
 * the seller's confirmed facts, beyond the headline. Pure (rule 74).
 *
 * The audit found 72% of notes cite only the headline, title, company or
 * place, which is the note everybody with that title gets. So the words of
 * the headline, title, company and location are not evidence here. A touch
 * passes when it shares two content words, or one run of two consecutive
 * content words, with a specific fact: a hook, a post, the about text,
 * experience, the company page or site, or one of the seller's services,
 * proof points or audiences.
 */
export function citesResearch(
  message: string,
  input: {
    research: ProspectResearch | null | undefined;
    seller?: SellerBrief | null;
    generic: Array<string | null | undefined>;
  },
): boolean {
  const generic = new Set(input.generic.flatMap((g) => contentWords(g ?? "")));
  const facts: string[] = [];
  const r = input.research;
  if (r) {
    facts.push(...r.hooks.flatMap((h) => [h.text, h.quote]));
    facts.push(...r.posts.flatMap((p) => [p.summary, p.hook ?? ""]));
    if (r.profile?.about) facts.push(r.profile.about);
    facts.push(...(r.profile?.experience ?? []).flatMap((e) => [e.description ?? "", e.start ? `${e.title ?? ""}` : ""]));
    if (r.company) facts.push(r.company.description ?? "", ...r.company.specialties, r.company.industry ?? "");
    if (r.companySite) facts.push(r.companySite.summary);
  }
  if (input.seller) facts.push(...input.seller.services, ...input.seller.proof, ...input.seller.whoWeServe);

  const said = contentWords(message).filter((w) => !generic.has(w));
  const saidSet = new Set(said);
  const pairs = new Set(said.slice(1).map((w, i) => `${said[i]} ${w}`));
  for (const fact of facts) {
    const words = contentWords(fact).filter((w) => !generic.has(w));
    const shared = new Set(words.filter((w) => saidSet.has(w)));
    if (shared.size >= 2) return true;
    for (let i = 1; i < words.length; i++) if (pairs.has(`${words[i - 1]} ${words[i]}`)) return true;
  }
  return false;
}

/** The sentence a writer is given when a touch cites nothing specific. */
export const CITE_RESEARCH_PROBLEM =
  "It only uses their headline, title, company or location, which everybody with that title would get. Use one specific thing from their research (a post, their about text, their experience, their company) in your own words.";

/**
 * Whether a note's grounding is nothing but the person's headline, title,
 * company or location: the note everybody with that headline gets. Pure.
 *
 * The 10 Dec check compared grounding with the title and company columns and
 * missed grounding quoted from the headline, so 8 notes were flagged thin
 * against 749 that were (audit 14 Dec 2026). The headline is a title here.
 */
export function groundedOnHeadlineOnly(
  grounding: readonly string[] | undefined,
  person: { headline?: string | null; title?: string | null; company?: string | null; location?: string | null } | undefined,
): boolean {
  if (!person || !grounding?.length) return false;
  const thin = [norm(person.title), norm(person.company), norm(person.headline), norm(person.location)].filter(Boolean);
  return grounding.every((g) => {
    const n = norm(g);
    return Boolean(n) && thin.some((t) => t === n || t.includes(n) || n.includes(t));
  });
}
