import { z } from "zod";
import {
  RAPPORT_RULE,
  VOICE_RULES,
  extractLinks,
  hasSpecifics,
  renderResearch,
  renderSellerBrief,
  rewriteInstruction,
  tidyVoice,
  voiceProblems,
  type ProspectResearch,
  type SellerBrief,
} from "@le/shared";
import { callStructured, type AgentContext } from "./client.js";

export const FOLLOW_UPS_PROMPT_VERSION = "follow-ups/2026-12-14-research";

const FOLLOW_UPS_SYSTEM = `You adapt a campaign's follow-up messages for one person who accepted a LinkedIn connection and has not replied yet.

Each follow-up below was written and approved for everybody on the campaign. Rewrite each one for this person, using what was read about them: their posts, their about text, their experience, their company. The job and the ask of each message stay exactly the same; only the detail becomes theirs.

- Keep every {{placeholder}} exactly as written, and add none. {{pitch}} and {{cta_link}} are filled in later.
- Add no link and no web address.
- Never invent a fact about them. Use only what you were given, in your own words.
- Keep each one as short as the original or shorter.
- ${RAPPORT_RULE}

${VOICE_RULES}`;

const FollowUpsSchema = z.object({
  messages: z.array(z.object({ step: z.number().int(), message: z.string() })),
});

const PLACEHOLDER = /\{\{\s*[a-z_]+\s*\}\}/gi;

/** Whether a personal version keeps the template's placeholders and adds no link or placeholder. Pure. */
export function keepsTemplate(template: string, personal: string): boolean {
  const norm = (m: string) => m.replace(/\s+/g, "").toLowerCase();
  const want = new Set((template.match(PLACEHOLDER) ?? []).map(norm));
  const got = new Set((personal.match(PLACEHOLDER) ?? []).map(norm));
  if (want.size !== got.size || [...want].some((p) => !got.has(p))) return false;
  const allowed = new Set(extractLinks(template));
  return extractLinks(personal).every((link) => allowed.has(link));
}

/**
 * Each later follow-up, adapted for one person from their research (rule 74).
 *
 * Steps 2 onward were the campaign's template for everybody. With a research
 * file, each is rewritten for the person, keeping its job, placeholders and
 * ask; each is checked in code (voice, placeholders, no new link) and a step
 * that fails twice is left out, so the campaign's approved step goes instead.
 * No research, no call: there is nothing to make specific.
 */
export async function writeFollowUps(
  ctx: AgentContext,
  input: {
    steps: Array<{ step: number; message: string }>;
    firstName: string;
    research: ProspectResearch | null | undefined;
    seller?: SellerBrief | null;
    repName: string;
    voice?: string;
    model?: string;
  },
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const steps = input.steps.filter((s) => s.step >= 2 && s.message.trim());
  if (!steps.length || !hasSpecifics(input.research)) return out;
  let pending = steps;
  let extra = "";
  for (let attempt = 0; attempt < 2 && pending.length; attempt++) {
    const result = await callStructured(ctx, {
      agent: "follow-ups",
      model: input.model ?? ctx.client.models.writer,
      promptVersion: FOLLOW_UPS_PROMPT_VERSION,
      schema: FollowUpsSchema,
      system: [
        { text: FOLLOW_UPS_SYSTEM, cached: true },
        ...(input.voice ? [{ text: input.voice, cached: true }] : []),
        ...(input.seller
          ? [{ text: `Sent by ${input.repName}. What their company does (context only):\n${renderSellerBrief(input.seller)}`, cached: true }]
          : []),
      ],
      userContent: [
        `Their first name: ${input.firstName}`,
        `What we read about them:\n${renderResearch(input.research)}`,
        `\nThe follow-ups to adapt:\n${pending.map((s) => `Step ${s.step}:\n"""\n${s.message}\n"""`).join("\n\n")}`,
        extra,
        "\nReturn one entry per step.",
      ].join("\n"),
      effort: "low",
      maxTokens: 3000,
    });
    const failed: Array<{ step: number; message: string }> = [];
    const notes: string[] = [];
    for (const step of pending) {
      const written = tidyVoice(result.messages?.find((m) => m.step === step.step)?.message ?? "");
      const problems = written
        ? voiceProblems(written, "follow_up", { template: true, noProbe: step.step === 2 })
        : ["It is missing."];
      if (written && !keepsTemplate(step.message, written)) problems.push("It changed the {{placeholders}} or added a link. Keep them exactly.");
      if (!problems.length) out[String(step.step)] = written;
      else {
        failed.push(step);
        notes.push(`Step ${step.step}: ${rewriteInstruction(problems)}`);
      }
    }
    pending = failed;
    extra = notes.length ? `\nFix these:\n${notes.join("\n")}` : "";
  }
  return out;
}
