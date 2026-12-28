"use server";

import { requireSession } from "@/lib/workspace";
import { createClient } from "@/lib/supabase-server";
import { buildPersonFile, type PersonFile } from "@/lib/person-research";

export type PersonFileResult = { ok: true; file: PersonFile } | { ok: false; message: string };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const NOT_READ = "We could not load this just now. Close it and open it again.";

/**
 * One person's file, read when somebody opens it.
 *
 * One person at a time on purpose: the lists run to hundreds of rows, a file
 * is several kilobytes, and nearly all of them are never opened. It only
 * reads what the worker stored, so opening it spends no profile view.
 *
 * A failed read is said as one. "Nora has not read them" over a query that
 * failed is a false statement about the person (rule 17).
 */
export async function openPersonFile(prospectId: string, campaignId?: string): Promise<PersonFileResult> {
  if (!UUID.test(String(prospectId)) || (campaignId !== undefined && !UUID.test(String(campaignId)))) {
    return { ok: false, message: NOT_READ };
  }
  const session = await requireSession();
  const supabase = await createClient();

  let onCampaigns = supabase
    .from("campaign_prospects")
    .select(
      "campaign_id, status, invited_at, invite_note, invite_note_grounding, invite_note_edited, invite_note_sent, first_message",
    )
    .eq("workspace_id", session.workspaceId)
    .eq("prospect_id", prospectId);
  if (campaignId) onCampaigns = onCampaigns.eq("campaign_id", campaignId);

  const [person, research, placements, viewer] = await Promise.all([
    supabase
      .from("prospects")
      .select("first_name, last_name, headline, title, company, location, fit_score, fit_reasons, customer_profile_id")
      .eq("id", prospectId)
      .eq("workspace_id", session.workspaceId)
      .maybeSingle(),
    supabase
      .from("prospect_research")
      .select("status, profile, posts, company, company_site, hooks, researched_at")
      .eq("prospect_id", prospectId)
      .eq("workspace_id", session.workspaceId)
      .maybeSingle(),
    // The campaign that invited them, or the newest one they wait on.
    onCampaigns
      .order("invited_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(1),
    supabase.from("profiles").select("timezone").eq("id", session.userId).maybeSingle(),
  ]);

  const failed = person.error ?? research.error ?? placements.error;
  if (failed) {
    console.error(`[person file] ${failed.message}`);
    return { ok: false, message: NOT_READ };
  }
  if (!person.data) return { ok: false, message: "This person is no longer in your workspace." };

  const placement = placements.data?.[0] ?? null;
  const strategyId = person.data.customer_profile_id;
  const [strategy, campaign] = await Promise.all([
    strategyId
      ? supabase.from("customer_profiles").select("name").eq("id", strategyId).eq("workspace_id", session.workspaceId).maybeSingle()
      : null,
    placement
      ? supabase.from("campaigns").select("name").eq("id", placement.campaign_id).eq("workspace_id", session.workspaceId).maybeSingle()
      : null,
  ]);

  return {
    ok: true,
    file: buildPersonFile({
      person: person.data,
      research: research.data as Record<string, unknown> | null,
      placement,
      campaignName: campaign?.data?.name ?? null,
      strategyName: strategy?.data?.name ?? null,
      timezone: viewer.data?.timezone ?? null,
    }),
  };
}
