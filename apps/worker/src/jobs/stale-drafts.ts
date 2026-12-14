import type { WorkerContext } from "../context.js";
import { recordEvent } from "../context.js";

/*
 * A draft written for a conversation that has since moved on expires
 * (audit 14 Dec 2026, P0-3).
 *
 * 140 drafts were pending, 124 of them older than three days. Many answered a
 * message the prospect had already followed with another, or a conversation
 * somebody had since answered on LinkedIn itself: a Send there would put an
 * answer to last week's question under this week's. The inbound job replaces
 * a pending draft when it writes a new one, but when the newer message was
 * held without a draft (a standing hold, something the rep must answer) the
 * old one stayed, ready to go.
 *
 * So a pending machine draft is marked `superseded` when the conversation has
 * an inbound message newer than the one it answers, or any outbound message
 * sent after it was written. Never a draft the rep typed, never one already
 * approved or sending (the send path has its own check), and never a reply
 * newer than `SETTLE_MS`, so the inbound run for that message finishes first.
 * The conversation keeps its hold: the rep sees it with no draft and writes a
 * fresh reply, which is what the moved-on conversation needs.
 */

/** A newer message must be this old before it supersedes anything. */
export const SETTLE_MS = 15 * 60_000;

/** At most this many pending drafts are read per run. */
const BATCH = 500;

export const EXPIRED_EVENT = "reply.expired";

export async function expireSupersededDrafts(
  ctx: Pick<WorkerContext, "db">,
  now: Date = new Date(),
): Promise<{ expired: number }> {
  const { db } = ctx;
  const { data: drafts, error } = await db
    .from("reply_drafts")
    .select("id, workspace_id, conversation_id, in_reply_to, prompt_version, created_at")
    .eq("status", "pending")
    .order("created_at")
    .limit(BATCH);
  if (error || !drafts?.length) return { expired: 0 };
  const machine = drafts.filter((d) => d.prompt_version !== "manual");
  if (!machine.length) return { expired: 0 };

  const conversationIds = [...new Set(machine.map((d) => d.conversation_id as string))];
  const oldest = machine.reduce((min, d) => ((d.created_at as string) < min ? (d.created_at as string) : min), now.toISOString());
  // Answered messages can be older than the draft by however long the agent
  // took, so read from a day before the oldest draft.
  const from = new Date(Date.parse(oldest) - 24 * 3_600_000).toISOString();
  const { data: messages, error: messageError } = await db
    .from("messages")
    .select("id, conversation_id, direction, sent_at, created_at")
    .in("conversation_id", conversationIds)
    .gte("created_at", from);
  // A read that failed expires nothing: unknowable is not stale (rule 17).
  if (messageError) return { expired: 0 };

  const at = (m: { sent_at?: unknown; created_at?: unknown }) => Date.parse(String(m.sent_at ?? m.created_at ?? ""));
  const byId = new Map((messages ?? []).map((m) => [m.id as string, m]));
  const settled = now.getTime() - SETTLE_MS;

  const expiredBy = new Map<string, number>();
  let expired = 0;
  for (const draft of machine) {
    const written = Date.parse(draft.created_at as string);
    const answered = draft.in_reply_to ? byId.get(draft.in_reply_to as string) : undefined;
    const answeredAt = answered ? at(answered) : NaN;
    const thread = (messages ?? []).filter((m) => m.conversation_id === draft.conversation_id);
    const newerInbound = Number.isFinite(answeredAt)
      ? thread.some((m) => m.direction === "inbound" && m.id !== draft.in_reply_to && at(m) > answeredAt && at(m) <= settled)
      : false;
    const answeredSince = thread.some((m) => m.direction === "outbound" && at(m) > written && at(m) <= settled);
    if (!newerInbound && !answeredSince) continue;

    const { data: done } = await db
      .from("reply_drafts")
      .update({ status: "superseded", resolved_at: now.toISOString() })
      .eq("id", draft.id as string)
      .eq("status", "pending")
      .select("id");
    if (!done?.length) continue;
    expired += 1;
    expiredBy.set(draft.workspace_id as string, (expiredBy.get(draft.workspace_id as string) ?? 0) + 1);
  }

  for (const [workspaceId, count] of expiredBy) {
    await recordEvent(db, {
      workspaceId,
      name: EXPIRED_EVENT,
      subjectType: "workspace",
      subjectId: workspaceId,
      payload: { count },
    }).catch(() => undefined);
  }
  return { expired };
}
