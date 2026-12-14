import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@le/db";

/**
 * Acting on several waiting conversations at once (audit 14 Dec 2026).
 *
 * 140 drafts were waiting across six workspaces, 124 of them older than three
 * days, and the inbox offered one Send and one Dismiss per card. A rep coming
 * back to forty is not going to press eighty buttons, so they pressed none.
 *
 * Three acts, each the same as its one-card button, never more:
 *
 * - **approve**: the newest pending draft on each, exactly as written, the
 *   same conditional update as Send (pending only, so a draft already sent or
 *   dismissed is never sent again). A person approving is the approval the
 *   gate asked for; nothing the gate held is sent without one (rule 5).
 *   Conversations with no draft, or that LinkedIn takes no reply in, are
 *   skipped and counted.
 * - **dismiss**: the drafts are thrown away and the reply hold cleared, as
 *   "I'll answer on LinkedIn" does on one card.
 * - **handled**: the same, and a follow-up held for copy is taken off the
 *   list too. A booking hold is never cleared here: that meeting is in
 *   nobody's diary until somebody presses "I have booked it" (rule 10).
 *
 * Scoped by workspace on every statement, because the ids come from a form.
 */
export type InboxBulkOp = "approve" | "dismiss" | "handled";

export interface InboxBulkResult {
  /** Drafts moved to approved, for the caller to hand to the worker. */
  approved: string[];
  /** Drafts thrown away. */
  dismissed: number;
  /** Conversations taken off the waiting list. */
  cleared: number;
  /** Conversations the op did not apply to, and why in one word. */
  skipped: number;
}

/** The most one press acts on: the page shows a hundred at a time. */
export const BULK_LIMIT = 100;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The selected conversation ids from a form, deduplicated and bounded. */
export function selectedConversations(form: FormData): string[] {
  const ids = form
    .getAll("conversationId")
    .map((value) => String(value).trim())
    .filter((value) => UUID.test(value));
  return [...new Set(ids)].slice(0, BULK_LIMIT);
}

export async function applyInboxBulk(
  supabase: SupabaseClient<Database>,
  input: { workspaceId: string; userId: string; conversationIds: string[]; op: InboxBulkOp; now?: Date },
): Promise<InboxBulkResult> {
  const out: InboxBulkResult = { approved: [], dismissed: 0, cleared: 0, skipped: 0 };
  const ids = input.conversationIds.slice(0, BULK_LIMIT);
  if (!ids.length) return out;
  const at = (input.now ?? new Date()).toISOString();

  const { data: conversations, error } = await supabase
    .from("conversations")
    .select("id, needs_human, needs_human_kind")
    .eq("workspace_id", input.workspaceId)
    .in("id", ids);
  if (error) throw new Error(error.message);
  const known = new Set((conversations ?? []).map((c) => c.id));
  out.skipped += ids.filter((id) => !known.has(id)).length;
  const mine = [...known];
  if (!mine.length) return out;

  if (input.op === "approve") {
    // Read on its own, so a database without migration 0068 still approves.
    const { data: closed } = await supabase
      .from("conversations")
      .select("id, unreplyable_at")
      .eq("workspace_id", input.workspaceId)
      .in("id", mine);
    const refusing = new Set((closed ?? []).filter((c) => c.unreplyable_at).map((c) => c.id));
    const { data: drafts, error: draftError } = await supabase
      .from("reply_drafts")
      .select("id, conversation_id, created_at")
      .eq("workspace_id", input.workspaceId)
      .eq("status", "pending")
      .in("conversation_id", mine)
      .order("created_at", { ascending: true });
    if (draftError) throw new Error(draftError.message);
    // The newest pending draft per conversation, as the card shows it.
    const newest = new Map((drafts ?? []).map((d) => [d.conversation_id, d.id]));
    for (const conversationId of mine) {
      const draftId = newest.get(conversationId);
      if (!draftId || refusing.has(conversationId)) {
        out.skipped += 1;
        continue;
      }
      const { data: approved } = await supabase
        .from("reply_drafts")
        .update({ status: "approved", resolved_by: input.userId, resolved_at: at })
        .eq("id", draftId)
        .eq("workspace_id", input.workspaceId)
        .eq("status", "pending")
        .select("id");
      if (approved?.length) out.approved.push(draftId);
      else out.skipped += 1;
    }
    return out;
  }

  const { data: dismissed } = await supabase
    .from("reply_drafts")
    .update({ status: "dismissed", resolved_by: input.userId, resolved_at: at })
    .eq("workspace_id", input.workspaceId)
    .eq("status", "pending")
    .in("conversation_id", mine)
    .select("id");
  out.dismissed = dismissed?.length ?? 0;

  const kinds: Array<"reply" | "copy"> = input.op === "handled" ? ["reply", "copy"] : ["reply"];
  const { data: cleared } = await supabase
    .from("conversations")
    .update({ needs_human: false, needs_human_reason: null, needs_human_kind: null })
    .eq("workspace_id", input.workspaceId)
    .in("id", mine)
    .in("needs_human_kind", kinds)
    .select("id");
  // Rows from before hold kinds existed are replies (rule 50).
  const { data: unkinded } = await supabase
    .from("conversations")
    .update({ needs_human: false, needs_human_reason: null })
    .eq("workspace_id", input.workspaceId)
    .in("id", mine)
    .eq("needs_human", true)
    .is("needs_human_kind", null)
    .select("id");
  out.cleared = (cleared?.length ?? 0) + (unkinded?.length ?? 0);
  out.skipped += Math.max(0, mine.length - out.cleared);
  return out;
}

/** The sentence a bulk press ends on. Counts first, and what did not happen said too. */
export function describeBulk(op: InboxBulkOp, result: InboxBulkResult, queuedFailed = 0): string {
  const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  const skipped = result.skipped
    ? ` ${n(result.skipped, "conversation was left as it was", "conversations were left as they were")}${
        op === "approve" ? " (no reply ready, or LinkedIn takes no reply there)" : op === "handled" ? " (a meeting still to book stays until you mark it booked)" : ""
      }.`
    : "";
  if (op === "approve") {
    if (!result.approved.length) return `Nothing was sent.${skipped}`;
    const later = queuedFailed ? ` ${n(queuedFailed, "goes", "go")} out in the next few minutes, so there is no need to press again.` : "";
    return `${n(result.approved.length, "reply", "replies")} approved and sending.${later}${skipped}`;
  }
  const verb = op === "handled" ? "Marked handled" : "Dismissed";
  return `${verb}: ${n(result.cleared, "conversation", "conversations")}, ${n(result.dismissed, "draft", "drafts")} discarded. Nothing was sent.${skipped}`;
}
