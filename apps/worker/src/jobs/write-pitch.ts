import { writePitch, PITCH_PROMPT_VERSION } from "@le/agents";
import type { WorkerContext } from "../context.js";
import { businessFor, sellerFor } from "../brand.js";
import { recordEvent } from "../context.js";
import { knowledgeFor } from "../knowledge.js";

export interface WritePitchInput {
  workspaceId: string;
  userId: string;
  /** What the person asked to change about the pitches they are looking at. */
  instruction?: string;
  /**
   * The agent these lines belong to, or null for the workspace's own set.
   *
   * Scopes the read, the replacement and the write together, for the reason it
   * does on the openers: the agent's lines are the ones somebody chose for
   * that agent, and a rewrite for one must not delete another's drafts.
   */
  agentId?: string | null;
}

export type WritePitchResult =
  | { ok: true; written: number; kept: number }
  | { ok: false; reason: string };

/**
 * Writes this workspace's pitches, on the request thread, and says what it did.
 *
 * Synchronous rather than queued on purpose. A queued run leaves the person who
 * pressed the button looking at an unchanged page, which is indistinguishable
 * from a button that did nothing — the disease rule 25 exists for. It takes a
 * few seconds and the result is the point of the click.
 *
 * It approves none of what it writes. Every row comes back with `approved_at`
 * null and the screen asks somebody to read it, exactly as rule 9 holds for the
 * customer profiles the Strategy Agent writes.
 */
export async function writeWorkspacePitch(
  ctx: WorkerContext,
  input: WritePitchInput,
): Promise<WritePitchResult> {
  // The agent's brand when it speaks for one, the workspace's business
  // otherwise: an offer line for brand B written from brand A's profile is an
  // offer for a product the prospect was never shown.
  const business = await businessFor(ctx.db, input.workspaceId, input.agentId ?? null);
  if (!business) {
    // Named, not guessed at. Without a business profile the agent would write
    // pitches for a company it knows nothing about — fluent, entirely
    // invented, and then offered to a person for approval as though they had
    // come from somewhere.
    return {
      ok: false,
      reason: "Tell us what you sell first — the pitches are written from your business profile.",
    };
  }

  const mine = () => {
    const q = ctx.db
      .from("pitches")
      .select("id, body, is_default, approved_at")
      .eq("workspace_id", input.workspaceId);
    return input.agentId ? q.eq("agent_id", input.agentId) : q.is("agent_id", null);
  };

  const [{ data: knowledge }, { data: rep }, { data: existing }, { data: profiles }] =
    await Promise.all([
      // This brand's documents and the shared ones, never another brand's:
      // a pitch for one product argued from another's facts is the same leak
      // the reply path closed.
      knowledgeFor(ctx.db, input.workspaceId, input.agentId ?? null).then((data) => ({ data })),
      ctx.db.from("profiles").select("full_name").eq("id", input.userId).maybeSingle(),
      mine(),
      // The opening angles a person already approved on /app/strategy. Written
      // without them, the pitches are bets nobody placed — and a prospect who
      // accepted because of one pain would hear an offer arguing another.
      ctx.db
        .from("customer_profiles")
        .select("spec")
        .eq("workspace_id", input.workspaceId)
        .not("approved_at", "is", null)
        .limit(5),
    ]);

  const hooks = (profiles ?? [])
    .flatMap((row) => {
      const spec = row.spec as { hooks?: unknown } | null;
      return Array.isArray(spec?.hooks) ? (spec.hooks as unknown[]) : [];
    })
    .filter((hook): hook is string => typeof hook === "string" && hook.trim().length > 0)
    .slice(0, 12);

  const agents = ctx.agentsFor(input.workspaceId);
  const set = await writePitch(agents, {
    business,
    // The confirmed facts, when the owner confirmed them (rule 80); unconfirmed, the prompt is unchanged.
    seller: await sellerFor(ctx.db, input.workspaceId, input.agentId ?? null, null),
    knowledge: knowledge ?? [],
    repName: rep?.full_name ?? undefined,
    hooks,
    instruction: input.instruction?.trim() || undefined,
    // Only when they are asking for a change. A blank instruction with the old
    // lines attached invites a light edit of them, and "write me new ones"
    // returns the same four with two words moved.
    current: input.instruction?.trim() ? (existing ?? []).map((row) => row.body) : undefined,
  });

  /*
   * Unapproved drafts are replaced wholesale; approved lines are left alone.
   *
   * The set is the unit — lines written together are different bets, and two
   * old ones beside two new ones is a comparison whose arms were written
   * against different prompts. But an approved pitch may already be attached
   * to an angle whose results are the reason the test was run, and rule 28 is
   * explicit that a comparison which loses its loser is not a comparison.
   */
  const kept = (existing ?? []).filter((row) => row.approved_at).length;
  const stale = ctx.db
    .from("pitches")
    .delete()
    .eq("workspace_id", input.workspaceId)
    .is("approved_at", null);
  await (input.agentId ? stale.eq("agent_id", input.agentId) : stale.is("agent_id", null));

  const rows = set.variants.map((pitch) => ({
    workspace_id: input.workspaceId,
    agent_id: input.agentId ?? null,
    name: pitch.name,
    body: pitch.body,
    angle: pitch.angle,
    written_by: "agent" as const,
    facts_used: pitch.factsUsed as never,
    // Explicit, never merely absent: these are words nobody has read yet.
    approved_at: null,
    approved_by: null,
    is_default: false,
  }));
  const { error } = await ctx.db.from("pitches").insert(rows);
  if (error) throw new Error(`could not save the pitches: ${error.message}`);

  await recordEvent(ctx.db, {
    workspaceId: input.workspaceId,
    name: "pitch.written",
    actorUserId: input.userId,
    subjectType: "workspace",
    subjectId: input.workspaceId,
    payload: {
      promptVersion: PITCH_PROMPT_VERSION,
      written: rows.length,
      longest: rows.reduce((max, row) => Math.max(max, row.body.length), 0),
      rewrite: Boolean(input.instruction?.trim()),
      hooksUsed: hooks.length,
      kept,
      // Empty grounding is reported rather than hidden — rule 16's habit. A
      // pitch citing nothing looks exactly like one citing everything, and the
      // difference is whether a prospect is about to be told something nobody
      // can check.
      ungrounded: set.variants.filter((pitch) => pitch.factsUsed.length === 0).length,
    },
  }).catch((err) => console.error("could not record pitch.written", err));

  return { ok: true, written: rows.length, kept };
}
