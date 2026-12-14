import { writeFirstMessage, writeFollowUps, FIRST_MESSAGE_PROMPT_VERSION, FOLLOW_UPS_PROMPT_VERSION } from "@le/agents";
import type { WorkerContext } from "../context.js";
import { sendingWorkspaces } from "../billing.js";
import { recordEvent } from "../context.js";
import { agentForCampaign, modelFor, voiceOf } from "../agent.js";
import { businessForCampaign, sellerFor } from "../brand.js";
import { loadResearch, researchProspects } from "../research.js";
import { campaignSteps, ownSequence } from "../sequence.js";

/**
 * Writes the first message for each person who has just accepted (rule 66).
 *
 * Here rather than on the send path, which never waits on a model (rule 1's
 * reason: a slow answer there is a missed send), and here rather than at
 * build time, because only the people who accept ever need one. The step goes
 * twenty to ninety minutes after acceptance, which is the time this has.
 *
 * Best effort by construction. Any failure leaves the row without one, and
 * the send path sends the campaign's own step 1, exactly as before.
 */
export async function writeFirstMessages(ctx: WorkerContext, workspaceId: string, campaignProspectIds: string[]): Promise<number> {
  if (!campaignProspectIds.length) return 0;
  const { db } = ctx;
  const { data: rows } = await db
    .from("campaign_prospects")
    .select("id, campaign_id, prospect_id, variant_id, invite_note, invite_note_sent, status, last_step_sent")
    .eq("workspace_id", workspaceId)
    .in("id", campaignProspectIds);

  let written = 0;
  for (const row of rows ?? []) {
    if (row.status !== "accepted" || row.last_step_sent) continue;
    try {
      const [{ data: prospect }, { data: campaign }, { data: variant }] = await Promise.all([
        db
          .from("prospects")
          .select("first_name, last_name, headline, title, company, location, provider_id")
          .eq("id", row.prospect_id)
          .eq("workspace_id", workspaceId)
          .maybeSingle(),
        db
          .from("campaigns")
          .select("name, owner_user_id, agent_id, rules, linkedin_account_id")
          .eq("id", row.campaign_id)
          .eq("workspace_id", workspaceId)
          .maybeSingle(),
        row.variant_id
          ? db.from("campaign_variants").select("angle").eq("id", row.variant_id).eq("workspace_id", workspaceId).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      if (!prospect?.first_name || !campaign) continue;

      const agent = await agentForCampaign(db, row.campaign_id);
      // Only the business this campaign's strategy belongs to (rule 74).
      const business = await businessForCampaign(db, workspaceId, agent?.id ?? null, row.campaign_id);
      if (!business) continue;
      const seller = await sellerFor(db, workspaceId, agent?.id ?? null, row.campaign_id);
      // Their research file, read now if the build could not afford it,
      // on the campaign's seat and counted (rule 74).
      let research = (await loadResearch(ctx, workspaceId, [row.prospect_id])).get(row.prospect_id) ?? null;
      const accountId = (campaign as { linkedin_account_id?: string | null }).linkedin_account_id;
      const providerId = (prospect as { provider_id?: string | null }).provider_id;
      if (!research && accountId && providerId) {
        research =
          (
            await researchProspects(ctx, {
              workspaceId,
              linkedinAccountId: accountId,
              targets: [{ prospectId: row.prospect_id, providerId, name: prospect.first_name }],
            }).catch(() => new Map())
          ).get(row.prospect_id) ?? null;
      }
      const { data: rep } = await db.from("profiles").select("full_name").eq("id", campaign.owner_user_id).maybeSingle();
      const agents = ctx.agentsFor(workspaceId);

      const message = await writeFirstMessage(agents, {
        business,
        repName: agent?.fromName?.trim() || rep?.full_name || business.companyName,
        angle:
          (variant as { angle?: string } | null)?.angle ??
          ((campaign.rules as { angle?: string } | null)?.angle?.trim() || campaign.name),
        // Only a note that went with the invitation (audit 10 Dec 2026). A
        // free account's month of notes runs out and the invitation goes
        // without one, and 475 first messages were written as a follow-on to
        // a note the person never saw, 84 of them reusing its words.
        inviteNote: row.invite_note_sent === false ? null : row.invite_note,
        voice: voiceOf(agent),
        model: modelFor(agents.client, agent).model,
        prospect: {
          firstName: prospect.first_name,
          headline: prospect.headline,
          title: prospect.title,
          company: prospect.company,
          location: prospect.location,
        },
        research,
        seller,
      });

      // The later follow-ups, adapted for this person from the same file.
      // Best effort: any that fail leave the campaign's approved step.
      let followUps: Record<string, string> = {};
      if (research) {
        const steps = ownSequence(await campaignSteps(db, row.campaign_id), row.variant_id ?? null)
          .filter((s) => s.step_number >= 2)
          .map((s) => ({ step: s.step_number, message: s.message }));
        followUps = await writeFollowUps(agents, {
          steps,
          firstName: prospect.first_name,
          research,
          seller,
          repName: agent?.fromName?.trim() || rep?.full_name || business.companyName,
          voice: voiceOf(agent),
          model: modelFor(agents.client, agent).model,
        }).catch(() => ({}));
      }
      if (Object.keys(followUps).length) {
        await db
          .from("campaign_prospects")
          .update({ follow_ups: followUps as never, follow_ups_prompt_version: FOLLOW_UPS_PROMPT_VERSION })
          .eq("id", row.id)
          .eq("workspace_id", workspaceId);
      }
      if (!message) continue;

      const { error } = await db
        .from("campaign_prospects")
        .update({ first_message: message, first_message_prompt_version: FIRST_MESSAGE_PROMPT_VERSION })
        .eq("id", row.id)
        .eq("workspace_id", workspaceId)
        // Only while it is still ahead of them: never rewrite what was sent.
        .eq("status", "accepted");
      if (!error) written += 1;
    } catch (err) {
      console.error("could not write a first message", { campaignProspectId: row.id, reason: String(err) });
    }
  }
  if (written) {
    await recordEvent(db, {
      workspaceId,
      name: "first_message.written",
      subjectType: "workspace",
      subjectId: workspaceId,
      payload: { written },
    }).catch(() => undefined);
  }
  return written;
}

/** Everybody who has accepted and not yet been written to, without one: written now. */
export async function fillFirstMessages(ctx: WorkerContext): Promise<number> {
  const { data: rows } = await ctx.db
    .from("campaign_prospects")
    .select("id, workspace_id, last_step_sent")
    .eq("status", "accepted")
    .is("first_message", null)
    .limit(200);
  const byWorkspace = new Map<string, string[]>();
  for (const row of rows ?? []) {
    if (row.last_step_sent) continue;
    byWorkspace.set(row.workspace_id, [...(byWorkspace.get(row.workspace_id) ?? []), row.id]);
  }
  // Nothing written for a workspace whose plan does not send (rule 67).
  const sending = await sendingWorkspaces(ctx.db, byWorkspace.keys());
  let written = 0;
  for (const [workspaceId, ids] of byWorkspace) {
    if (!sending.has(workspaceId)) continue;
    written += await writeFirstMessages(ctx, workspaceId, ids);
  }
  return written;
}
