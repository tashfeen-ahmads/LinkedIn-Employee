import {
  profileSlug,
  FIRST_STEP_DELAY_DAYS,
  LINKEDIN_LIMITS,
  canTransition,
  type CampaignProspectStatus,
} from "@le/shared";
import type { WorkerContext } from "../context.js";
import { recordEvent } from "../context.js";
import { writeFirstMessages } from "./first-message.js";

/**
 * Notices that an invitation was accepted.
 *
 * Nothing else did. `invited` was set when the invitation went out and no code
 * path ever moved a prospect to `accepted` — which is the status the follow-up
 * scheduler waits for, so no campaign ever sent its second message. The
 * sequence stopped at the connection request, silently, for every prospect.
 *
 * LinkedIn sends no acceptance event and an invitation leaving the pending list
 * could equally mean it was declined, so acceptance is read from the one
 * unambiguous fact: the person is now a connection.
 */
export async function detectAcceptedInvitations(ctx: WorkerContext, now: Date = new Date()): Promise<number> {
  const { db } = ctx;

  const { data: accounts } = await db
    .from("linkedin_accounts")
    .select("id, workspace_id, provider_account_id, status")
    .in("status", ["active", "warning"]);

  let accepted = 0;
  for (const account of accounts ?? []) {
    if (!account.provider_account_id) continue;
    try {
      accepted += await detectForAccount(ctx, account, now);
    } catch (error) {
      // One provider failure must not stop the other accounts being checked.
      console.error("acceptance check failed", account.id, error);
    }
  }
  return accepted;
}

async function detectForAccount(
  ctx: WorkerContext,
  account: { id: string; workspace_id: string; provider_account_id: string | null },
  now: Date,
): Promise<number> {
  const { db } = ctx;

  const { data: campaigns } = await db
    .from("campaigns")
    .select("id")
    .eq("linkedin_account_id", account.id);
  const campaignIds = (campaigns ?? []).map((campaign) => campaign.id);
  if (campaignIds.length === 0) return 0;

  // Invitations still outstanding, as far back as one can still be accepted
  // before it is withdrawn. Never the withdrawal window itself: a withdrawal
  // that failed leaves a live invitation, and a yes to it must still count.
  const oldest = new Date(now.getTime() - LINKEDIN_LIMITS.acceptanceLookbackDays * 86_400_000);
  const { data: outstanding } = await db
    .from("campaign_prospects")
    .select("id, campaign_id, prospect_id, status, variant_id")
    .in("campaign_id", campaignIds)
    .eq("status", "invited")
    .gte("invited_at", oldest.toISOString())
    // Newest first: a yes almost always comes in the first days, so if an
    // account ever holds more than this, the ones left unread are the oldest.
    .order("invited_at", { ascending: false })
    .limit(1000);
  if (!outstanding?.length) return 0;

  // In slices: hundreds of ids in one `in` filter is a URL the server refuses,
  // and a refused read here is every acceptance on the account missed.
  const providerIdByProspect = new Map<string, string | null>();
  const slugByProspect = new Map<string, string | null>();
  const prospectIds = [...new Set(outstanding.map((row) => row.prospect_id))];
  for (let i = 0; i < prospectIds.length; i += 200) {
    const { data: prospects, error } = await db
      .from("prospects")
      .select("id, provider_id, linkedin_url")
      .in("id", prospectIds.slice(i, i + 200));
    if (error) throw new Error(`could not read prospects: ${error.message}`);
    for (const p of prospects ?? []) {
      providerIdByProspect.set(p.id, p.provider_id);
      slugByProspect.set(p.id, profileSlug(p.linkedin_url, p.provider_id));
    }
  }

  const relations = await ctx.linkedin.listRelations({
    accountId: account.provider_account_id!,
    since: oldest.toISOString(),
  });
  const connected = new Set(relations.map((relation) => relation.providerId));
  if (connected.size === 0) return 0;
  // Matched by public name as well: a Sales Navigator search stores `ACwAA…`
  // ids and the connections list carries `ACoAA…`, so by id alone an account
  // searching on Sales Navigator never saw anybody accept (`profileSlug`).
  const connectedSlugs = new Set(
    relations.map((relation) => relation.publicIdentifier?.toLowerCase()).filter((slug): slug is string => Boolean(slug)),
  );

  let count = 0;
  const acceptedIds: string[] = [];
  for (const row of outstanding) {
    const providerId = providerIdByProspect.get(row.prospect_id);
    const slug = slugByProspect.get(row.prospect_id);
    const matched = (providerId && connected.has(providerId)) || (slug && connectedSlugs.has(slug));
    if (!matched) continue;
    if (!canTransition(row.status as CampaignProspectStatus, "accepted")) continue;

    // Not read off the campaign. Step 1 has no configurable delay, because
    // what precedes it is the acceptance rather than a message (rule 43) — and
    // left configurable it was written as three days into every campaign this
    // deployment built.
    const delayDays = FIRST_STEP_DELAY_DAYS;
    const { data: moved } = await db
      .from("campaign_prospects")
      .update({
        status: "accepted",
        accepted_at: now.toISOString(),
        // A fresh stage: whatever the invitation was waiting on is over, and a
        // reason left from it would read as a fault on an accepted row.
        status_reason: null,
        // What makes the follow-up scheduler pick them up. Without it the
        // prospect sits in `accepted` and is still never messaged.
        next_action_at: followUpDueAt(now, delayDays).toISOString(),
      })
      .eq("id", row.id)
      // Only if nothing moved it since the read (audit 10 Dec 2026). A reply
      // landing in between set `replied`; overwritten with `accepted` and a
      // due follow-up, somebody who had already answered got the sequence.
      .eq("status", row.status)
      .select("id");
    if (!moved?.length) continue;

    await recordEvent(db, {
      workspaceId: account.workspace_id,
      name: "invite.accepted",
      subjectType: "campaign_prospect",
      subjectId: row.id,
    });
    acceptedIds.push(row.id);
    count++;
  }
  // A message written for each person who accepted, before step 1 falls due.
  // Never fatal: without one, step 1 is sent as the campaign wrote it.
  await writeFirstMessages(ctx, account.workspace_id, acceptedIds).catch((err) =>
    console.error("could not write first messages", err),
  );
  return count;
}

/**
 * When the first follow-up falls due.
 *
 * A delay of zero does not mean "this second". A message arriving in the same
 * second as the acceptance is a robot announcing itself — it is the pattern
 * LinkedIn's own heuristics watch for, on the account this product exists to
 * protect. So zero means soon and human: twenty to ninety minutes, jittered,
 * with the working-hours check still applied on top by the limiter.
 */
export function followUpDueAt(now: Date, delayDays: number, random = Math.random): Date {
  if (delayDays > 0) return new Date(now.getTime() + delayDays * 86_400_000);
  const { acceptFollowUpMinMs, acceptFollowUpMaxMs } = LINKEDIN_LIMITS;
  const spread = acceptFollowUpMaxMs - acceptFollowUpMinMs;
  return new Date(now.getTime() + acceptFollowUpMinMs + Math.floor(random() * spread));
}
