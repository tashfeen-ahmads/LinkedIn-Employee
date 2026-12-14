"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AUTO_SEND_WAIT_HOURS } from "@le/shared";
import { requireSession } from "@/lib/workspace";
import { createClient } from "@/lib/supabase-server";
import { callWorker, errorQuery, noticeQuery } from "@/lib/worker";
import { mayChangeAutoSend, setAutoSendWait } from "@/lib/auto-send";
import { applyInboxBulk, describeBulk, selectedConversations, type InboxBulkOp, type InboxBulkResult } from "@/lib/inbox-bulk";

const INBOX = "/app/inbox";

/** Where an action posted from another screen comes back to: app paths only. */
function backTo(form: FormData): string {
  const raw = String(form.get("back") ?? "");
  return /^\/app(\/[A-Za-z0-9/_-]*)?$/.test(raw) ? raw : INBOX;
}

/**
 * "Turn on auto-send after 4 hours", one press, from the inbox banner or
 * Needs you. The same write as Profile, Replies (`setAutoSendWait`), owners
 * and admins only, and it says what it does and does not change.
 */
export async function turnOnAutoSend(formData: FormData): Promise<void> {
  const back = backTo(formData);
  const session = await requireSession();
  if (!mayChangeAutoSend(session.role)) {
    redirect(errorQuery(back, "Only an owner or admin can turn on auto-send. Ask one to press it, or approve the replies below."));
  }
  const saved = await setAutoSendWait(await createClient(), session.workspaceId, true);
  if (!saved) redirect(errorQuery(back, "Auto-send could not be turned on just now. Nothing changed. Try again."));
  revalidatePath("/app", "layout");
  redirect(
    noticeQuery(
      back,
      `Auto-send is on. From now on a clear reply to somebody interested or asking goes out ${AUTO_SEND_WAIT_HOURS} hours after it starts waiting, unless you send, edit or dismiss it first. The replies already waiting still need you. You can turn it off on Profile, Replies.`,
    ),
  );
}

async function bulk(formData: FormData, op: InboxBulkOp): Promise<void> {
  const ids = selectedConversations(formData);
  if (!ids.length) redirect(errorQuery(INBOX, "Tick at least one conversation first. Nothing was changed."));
  const session = await requireSession();
  const supabase = await createClient();
  let result: InboxBulkResult;
  try {
    result = await applyInboxBulk(supabase, { workspaceId: session.workspaceId, userId: session.userId, conversationIds: ids, op });
  } catch (err) {
    console.error(`[inbox] bulk ${op}: ${(err as Error).message}`);
    redirect(errorQuery(INBOX, "That could not be done just now. Nothing was sent. Reload the inbox and try again."));
  }
  // Approved drafts go through the worker's one send path (rule 1). A failed
  // hand-off delays the send rather than losing it: the maintenance sweep
  // queues every approved draft it finds.
  let notQueued = 0;
  for (const draftId of result.approved) {
    const queued = await callWorker("/jobs/send-reply", { workspaceId: session.workspaceId, userId: session.userId, draftId });
    if (!queued.ok) notQueued += 1;
  }
  revalidatePath("/app", "layout");
  redirect(noticeQuery(INBOX, describeBulk(op, result, notQueued)));
}

export async function approveSelected(formData: FormData): Promise<void> {
  await bulk(formData, "approve");
}

export async function dismissSelected(formData: FormData): Promise<void> {
  await bulk(formData, "dismiss");
}

export async function markSelectedHandled(formData: FormData): Promise<void> {
  await bulk(formData, "handled");
}
