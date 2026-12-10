import { waitingRepliesEmail } from "@le/email";
import type { WorkerContext } from "../context.js";
import { sendOnce } from "../email.js";

/** A held reply is chased once it has waited this long. */
export const WAITING_REMIND_AFTER_HOURS = 48;
/** And then at most once in this many hours while any still wait. */
export const WAITING_REMIND_EVERY_HOURS = 48;

const HOUR = 3_600_000;
const WARM = new Set(["interested", "question"]);

/**
 * Reminds an account's owner of replies Nora drafted and nobody sent.
 *
 * Every hold emails its reason once, the moment it happens (`held-message`),
 * and the inbox badge counts them. Neither gets louder with time, and on
 * 10 Dec 2026 130 drafts were waiting across six workspaces, a hundred of them
 * over three days and the oldest five weeks: prospects who had written "Sure!"
 * and "when might a phone chat work?" were never answered. So once a draft has
 * waited two days its owner hears about everything still waiting, every two
 * days until the inbox is clear, plainer once a week has gone.
 *
 * Transactional, like the hold email it follows up: it is about a person
 * waiting on the owner, not marketing. `sendOnce` claims the step before
 * sending, keyed by the two-day bucket, so a retry or a second run in the same
 * window sends nothing. Reads only: nothing here sends, edits or dismisses a
 * draft.
 */
export async function remindWaitingReplies(
  ctx: WorkerContext,
  now: Date = new Date(),
): Promise<{ owners: number; sent: number }> {
  if (!ctx.email) return { owners: 0, sent: 0 };
  const db = ctx.db;
  const cutoff = new Date(now.getTime() - WAITING_REMIND_AFTER_HOURS * HOUR).toISOString();

  const { data: drafts, error } = await db
    .from("reply_drafts")
    .select("id, conversation_id, in_reply_to, created_at")
    .eq("status", "pending");
  if (error || !drafts?.length) return { owners: 0, sent: 0 };

  const conversationIds = [...new Set(drafts.map((d) => d.conversation_id as string))];
  const { data: conversations } = await db
    .from("conversations")
    .select("id, linkedin_account_id, needs_human")
    .in("id", conversationIds);
  // Only drafts still in front of somebody: a cleared conversation's stale
  // draft is on no screen, and an email pointing at it would point at nothing.
  const held = new Map(
    (conversations ?? [])
      .filter((c) => c.needs_human === true && c.linkedin_account_id)
      .map((c) => [c.id as string, c.linkedin_account_id as string]),
  );

  const accountIds = [...new Set(held.values())];
  if (!accountIds.length) return { owners: 0, sent: 0 };
  const { data: accounts } = await db.from("linkedin_accounts").select("id, user_id").in("id", accountIds);
  const ownerOf = new Map((accounts ?? []).map((a) => [a.id as string, a.user_id as string]));

  const inboundIds = drafts.map((d) => d.in_reply_to as string | null).filter((id): id is string => Boolean(id));
  const { data: inbound } = inboundIds.length
    ? await db.from("messages").select("id, classification").in("id", inboundIds)
    : { data: [] };
  const intentOf = new Map(
    (inbound ?? []).map((m) => [m.id as string, (m.classification as { intent?: string } | null)?.intent ?? null]),
  );

  type Tally = { waiting: number; warm: number; oldest: number; due: boolean };
  const byOwner = new Map<string, Tally>();
  for (const draft of drafts) {
    const account = held.get(draft.conversation_id as string);
    const owner = account ? ownerOf.get(account) : undefined;
    if (!owner) continue;
    const created = Date.parse(draft.created_at as string);
    const tally = byOwner.get(owner) ?? { waiting: 0, warm: 0, oldest: now.getTime(), due: false };
    tally.waiting += 1;
    if (WARM.has(intentOf.get(draft.in_reply_to as string) ?? "")) tally.warm += 1;
    tally.oldest = Math.min(tally.oldest, created);
    if ((draft.created_at as string) < cutoff) tally.due = true;
    byOwner.set(owner, tally);
  }

  const bucket = Math.floor(now.getTime() / (WAITING_REMIND_EVERY_HOURS * HOUR));
  let sent = 0;
  let owners = 0;
  for (const [userId, tally] of byOwner) {
    if (!tally.due) continue;
    owners += 1;
    const { data: profile } = await db.from("profiles").select("email").eq("id", userId).maybeSingle();
    if (!profile?.email) continue;
    const outcome = await sendOnce(db, ctx.email, {
      userId,
      step: `waiting-replies:${bucket}`,
      kind: "transactional",
      message: waitingRepliesEmail({
        to: profile.email as string,
        appUrl: ctx.env.APP_URL,
        waiting: tally.waiting,
        warm: tally.warm,
        oldestDays: Math.max(1, Math.floor((now.getTime() - tally.oldest) / (24 * HOUR))),
      }),
    });
    if (outcome === "sent") sent += 1;
  }
  return { owners, sent };
}
