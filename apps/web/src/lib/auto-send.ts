import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@le/db";
import { AUTO_SEND_INTENTS, AUTO_SEND_ROLES, AUTO_SEND_WAIT_HOURS, WARM_WAIT_NUDGE_HOURS } from "@le/shared";

/**
 * Auto-send after a wait, read and switched in one place for every screen
 * that offers it: Profile, Replies; the inbox banner; Needs you.
 *
 * Switching it never touches a draft. The worker decides, when it writes a
 * draft, whether that draft may go on its own (`autoSendAt`: only one whose
 * single hold was approval, to somebody interested or asking, from a launched
 * campaign, on a plan that answers on its own). So turning it on changes the
 * replies written from then on, and the ones already waiting stay with the
 * rep, which is what every screen offering the switch says.
 */

export function mayChangeAutoSend(role: string | null | undefined): boolean {
  return Boolean(role) && AUTO_SEND_ROLES.includes(role as string);
}

/** Turns it on or off. True only when the row really changed (RLS refuses a member silently). */
export async function setAutoSendWait(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  on: boolean,
): Promise<boolean> {
  const { data: changed, error } = await supabase
    .from("workspaces")
    .update({ auto_send_after_hours: on ? AUTO_SEND_WAIT_HOURS : null })
    .eq("id", workspaceId)
    .select("id");
  return !error && Boolean(changed?.length);
}

/**
 * How many replies to somebody interested or asking have waited longer than
 * `WARM_WAIT_NUDGE_HOURS` on a conversation still in front of the rep, and
 * whether auto-send is on. Null when any read failed: a screen then offers
 * nothing rather than a number it could not count (rule 17).
 */
export async function readWarmWaiting(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  now: Date = new Date(),
): Promise<{ waiting: number; autoSendOn: boolean } | null> {
  const before = new Date(now.getTime() - WARM_WAIT_NUDGE_HOURS * 3_600_000).toISOString();
  const [{ data: workspace, error: wsError }, { data: drafts, error: draftError }] = await Promise.all([
    supabase.from("workspaces").select("auto_send_after_hours").eq("id", workspaceId).maybeSingle(),
    supabase
      .from("reply_drafts")
      .select("conversation_id, in_reply_to")
      .eq("workspace_id", workspaceId)
      .eq("status", "pending")
      .lt("created_at", before)
      .not("in_reply_to", "is", null)
      .limit(500),
  ]);
  if (wsError || draftError || !workspace) return null;
  const autoSendOn = Boolean(workspace.auto_send_after_hours);
  if (!drafts?.length) return { waiting: 0, autoSendOn };

  const conversationIds = [...new Set(drafts.map((d) => d.conversation_id))];
  const messageIds = drafts.map((d) => d.in_reply_to).filter((id): id is string => Boolean(id));
  const [{ data: held, error: heldError }, { data: messages, error: messageError }] = await Promise.all([
    supabase
      .from("conversations")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("needs_human", true)
      // A conversation LinkedIn takes no reply in has no pending draft left
      // (`markUnreplyable` closes them), so it needs no filter here.
      .in("id", conversationIds),
    supabase.from("messages").select("id, classification").in("id", messageIds),
  ]);
  if (heldError || messageError) return null;
  const onScreen = new Set((held ?? []).map((c) => c.id));
  const warm = new Set(
    (messages ?? [])
      .filter((m) => AUTO_SEND_INTENTS.includes((m.classification as { intent?: string } | null)?.intent as never))
      .map((m) => m.id),
  );
  const waiting = drafts.filter((d) => onScreen.has(d.conversation_id) && d.in_reply_to && warm.has(d.in_reply_to)).length;
  return { waiting, autoSendOn };
}

/** What the inbox and Needs you offer, or null when the switch would change nothing. */
export function warmWaitingNudge(
  read: { waiting: number; autoSendOn: boolean } | null,
  autopilotReplies: boolean | null | undefined,
): number | null {
  if (!read || read.autoSendOn || !autopilotReplies || read.waiting <= 0) return null;
  return read.waiting;
}
