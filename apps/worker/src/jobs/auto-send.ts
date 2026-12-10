import { APPROVAL_MODE_HOLD } from "@le/agents";
import type { ReplyIntent } from "@le/shared";
import { workspaceFeatures } from "../billing.js";
import type { WorkerContext } from "../context.js";
import { recordEvent } from "../context.js";
import { enqueueOnce, jobId, type Queues } from "../queues.js";

/*
 * A reply nobody approved goes out after a wait, if the owner asked for that
 * (audit 10 Dec 2026).
 *
 * Two workspaces on "I'll check each one" had approved nothing since 20 Nov,
 * and seven people who had written "I'm interested in learning more" were
 * never answered. Approval mode is a full stop when nobody is looking, and
 * the reminder emails only say so.
 *
 * Opt-in, per workspace (`auto_send_after_hours`, migration 0065), and narrow
 * on purpose. Only a draft whose single reason for waiting was approval mode:
 * the link, voice, slot, booking, group, standing-hold and playbook checks all
 * passed, so it is the same draft autopilot would have sent. Only to somebody
 * interested in the offer or asking a question, from a launched campaign, and
 * only on a plan that answers on its own (Pro holds every reply, rule 67). A
 * person's Send, edit or Dismiss in the window always wins, because the sweep
 * approves only a draft that is still pending.
 */

export const AUTO_SEND_INTENTS: readonly ReplyIntent[] = ["interested", "question"];

/** When a freshly held draft may go out on its own, or null when it never may. Pure. */
export function autoSendAt(input: {
  afterHours: number | null | undefined;
  autopilotReplies: boolean;
  fromLaunchedCampaign: boolean;
  /** The final gate's reason, and the classifier gate's. Equal only when nothing else held it. */
  gateReason: string | undefined;
  decisionReason: string | undefined;
  intent: ReplyIntent;
  /** Somebody weighing our offer, not hiring the rep or selling to us. */
  buyer: boolean;
  now: Date;
}): Date | null {
  if (!input.afterHours || input.afterHours < 1) return null;
  if (!input.autopilotReplies || !input.fromLaunchedCampaign || !input.buyer) return null;
  if (input.gateReason !== APPROVAL_MODE_HOLD || input.decisionReason !== APPROVAL_MODE_HOLD) return null;
  if (!AUTO_SEND_INTENTS.includes(input.intent)) return null;
  return new Date(input.now.getTime() + input.afterHours * 60 * 60_000);
}

export const AUTO_SENT_EVENT = "reply.auto_sent_after_wait";

/**
 * Approves and queues every draft whose wait is over. Every condition is asked
 * again here, because the owner can turn the setting off, the plan can change
 * and the conversation can move on while the draft waits.
 */
export async function sendDueDrafts(
  ctx: WorkerContext,
  queues: Pick<Queues, "linkedinAction">,
  now: Date = new Date(),
): Promise<{ sent: number; skipped: number }> {
  const { db } = ctx;
  const out = { sent: 0, skipped: 0 };
  const { data: due, error } = await db
    .from("reply_drafts")
    .select("id, workspace_id, conversation_id, in_reply_to, auto_send_at")
    .eq("status", "pending")
    .not("auto_send_at", "is", null)
    .lte("auto_send_at", now.toISOString())
    .order("auto_send_at")
    .limit(50);
  if (error || !due?.length) return out;

  const setting = new Map<string, boolean>();
  for (const draft of due) {
    const ws = draft.workspace_id as string;
    if (!setting.has(ws)) {
      const { data: row, error: wsError } = await db
        .from("workspaces")
        .select("auto_send_after_hours")
        .eq("id", ws)
        .maybeSingle();
      const features = await workspaceFeatures(db, ws, now);
      // Unreadable is off: a failed read is not permission to send.
      setting.set(ws, !wsError && Boolean(row?.auto_send_after_hours) && features.autopilotReplies);
    }
    // Something else now holds the conversation (a booking to make by hand, a
    // pitch to approve): the rep has more to do than this one reply.
    const { data: conversation } = await db
      .from("conversations")
      .select("needs_human_kind")
      .eq("id", draft.conversation_id as string)
      .maybeSingle();
    const otherHold = conversation?.needs_human_kind && conversation.needs_human_kind !== "reply";
    if (!setting.get(ws) || otherHold) {
      // Taken off the clock rather than asked about every quarter of an hour;
      // the draft stays pending for the rep.
      await db.from("reply_drafts").update({ auto_send_at: null }).eq("id", draft.id as string).eq("status", "pending");
      out.skipped += 1;
      continue;
    }
    const { data: approved } = await db
      .from("reply_drafts")
      .update({ status: "approved", resolved_at: now.toISOString(), resolved_by: null })
      .eq("id", draft.id as string)
      .eq("status", "pending")
      .select("id");
    if (!approved?.length) continue;
    await enqueueOnce(
      queues.linkedinAction,
      "reply",
      { kind: "reply", workspaceId: ws, conversationId: draft.conversation_id as string, draftId: draft.id as string },
      { jobId: jobId("reply", draft.id as string) },
    );
    await recordEvent(db, {
      workspaceId: ws,
      name: AUTO_SENT_EVENT,
      subjectType: "conversation",
      subjectId: draft.conversation_id as string,
      payload: { draftId: draft.id, dueAt: draft.auto_send_at },
    }).catch(() => undefined);
    out.sent += 1;
  }
  return out;
}
