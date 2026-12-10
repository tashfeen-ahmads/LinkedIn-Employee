import { REQUESTED_RELEASE_DETAIL } from "@le/shared";
import type { WorkerContext } from "../context.js";
import { recordEvent } from "../context.js";

export type DisconnectOutcome =
  | { ok: true; releasedAtProvider: boolean; campaignsPaused: number }
  | { ok: false; error: string };

/**
 * Hands a LinkedIn account back: released at the provider, marked in the rep's
 * words, every running campaign on it paused.
 *
 * One definition for the two people who may ask. An operator, from the console
 * (`account-disconnect`), and since the 10 Dec 2026 audit the rep themselves,
 * from Profile → LinkedIn: Terry and Palma both had to write to support to
 * leave, and a product that takes over somebody's LinkedIn must let them take
 * it back without asking anybody.
 *
 * Released first and marked second, and marked only while the row still holds
 * the id that was released: a reconnect in between is never overwritten. A
 * provider that refuses leaves everything exactly as it was.
 */
export async function disconnectAccount(
  ctx: WorkerContext,
  accountId: string,
  by: { userId: string; who: "operator" | "rep" },
): Promise<DisconnectOutcome> {
  const { db } = ctx;
  const { data: account } = await db
    .from("linkedin_accounts")
    .select("id, workspace_id, provider_account_id")
    .eq("id", accountId)
    .maybeSingle();
  if (!account) return { ok: false, error: "No such account." };
  const held = account.provider_account_id as string | null;
  if (held) {
    const result = await ctx.linkedin.deleteAccount(held);
    if (!result.ok) return { ok: false, error: `The provider refused the disconnect: ${result.error ?? "no reason given"}` };
  }
  let marking = db
    .from("linkedin_accounts")
    .update({ status: "disconnected", status_detail: REQUESTED_RELEASE_DETAIL, provider_account_id: null })
    .eq("id", account.id);
  marking = held ? marking.eq("provider_account_id", held) : marking.is("provider_account_id", null);
  const { error: markError } = await marking;
  if (markError) return { ok: false, error: `Disconnected at the provider, but the account row was not marked: ${markError.message}` };
  const { data: paused } = await db
    .from("campaigns")
    .update({ status: "paused" })
    .eq("linkedin_account_id", account.id)
    .eq("status", "running")
    .select("id");
  await recordEvent(db, {
    workspaceId: account.workspace_id,
    name: "linkedin.account.disconnected_on_request",
    actorUserId: by.userId,
    subjectType: "linkedin_account",
    subjectId: account.id,
    payload: { by: by.who, providerAccountId: held, campaignsPaused: paused?.length ?? 0 },
  }).catch(() => undefined);
  return { ok: true, releasedAtProvider: Boolean(held), campaignsPaused: paused?.length ?? 0 };
}
