import { ResearchDistillSchema, checkHooks, type HookSource, type ResearchDistill, type ResearchHook } from "@le/shared";
import { callStructured, type AgentContext } from "./client.js";

export const RESEARCH_PROMPT_VERSION = "prospect-research/2026-12-14";

const RESEARCH_SYSTEM = `You prepare a short research note on one person before a salesperson writes to them on LinkedIn.

You are given what was read: their profile (about text, experience), their recent posts, their company page and their company website.

- Summarise only what the material says. Never guess what they want, what they earn, how old they are or what they need.
- For each post, one sentence on what it is about, and a short phrase copied word for word from it that a message could mention, or null.
- Hooks: up to four specific things about them or their company a message could mention, each with the source and a few words copied exactly from it. Prefer recent posts, then their about text, then their company. Never a job title alone.
- Plain words. No praise.`;

export interface ResearchMaterial {
  about: string | null;
  experience: string | null;
  posts: Array<{ text: string }>;
  company: string | null;
  companySite: string | null;
}

/**
 * One distilling call per prospect (rule 73): post summaries, a company line
 * and up to four hooks. Every hook's quote is checked against the material it
 * names (`checkHooks`), and a post hook that is not in its post is dropped.
 */
export async function distillResearch(
  ctx: AgentContext,
  input: { name: string; material: ResearchMaterial },
): Promise<{ distill: ResearchDistill; hooks: ResearchHook[] }> {
  const m = input.material;
  const blocks = [
    m.about ? `ABOUT:\n${m.about.slice(0, 1500)}` : "",
    m.experience ? `EXPERIENCE:\n${m.experience}` : "",
    m.posts.length ? `POSTS:\n${m.posts.map((p, i) => `[${i}] ${p.text.slice(0, 900)}`).join("\n\n")}` : "",
    m.company ? `COMPANY PAGE:\n${m.company.slice(0, 1500)}` : "",
    m.companySite ? `COMPANY WEBSITE:\n${m.companySite.slice(0, 3000)}` : "",
  ].filter(Boolean);
  const distill = await callStructured(ctx, {
    agent: "prospect.research",
    model: ctx.client.models.classifier,
    promptVersion: RESEARCH_PROMPT_VERSION,
    schema: ResearchDistillSchema,
    system: [{ text: RESEARCH_SYSTEM, cached: true }],
    userContent: `Person: ${input.name}\n\n${blocks.join("\n\n")}\n\nWrite the research note.`,
    effort: "minimal",
    maxTokens: 3000,
  });
  const material: Partial<Record<HookSource, string>> = {
    about: m.about ?? "",
    experience: m.experience ?? "",
    post: m.posts.map((p) => p.text).join("\n"),
    company: m.company ?? "",
    company_site: m.companySite ?? "",
  };
  const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const posts = (distill.posts ?? [])
    .filter((p) => Number.isInteger(p.index) && m.posts[p.index])
    .map((p) => ({ ...p, hook: p.hook && norm(m.posts[p.index]!.text).includes(norm(p.hook)) ? p.hook : null }));
  return { distill: { ...distill, posts }, hooks: checkHooks(distill.hooks ?? [], material) };
}
