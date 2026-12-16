import "server-only";
import type { createClient } from "@/lib/supabase-server";

type Client = Awaited<ReturnType<typeof createClient>>;

/** One line shown on a first launch: the agent's opener or offer, unapproved. */
export interface ShownLine {
  table: "hooks" | "pitches";
  id: string;
  body: string;
  title: string;
}

/**
 * The opener and the offer Sage seeded on the workspace's agent, if nobody has
 * approved them yet — the newest of each.
 *
 * They are what the invitation writer leans on and what a prospect hears when
 * they ask what this is, and they arrive unapproved because an approval is a
 * person reading those exact words (rule 40). Shown on every screen a first
 * campaign launches from (setup's last step, the campaign page, the builder;
 * rule 79), and the launch approves the words that were on it.
 */
export async function linesAwaitingApproval(supabase: Client, workspaceId: string): Promise<ShownLine[]> {
  const { data: agent } = await supabase
    .from("agents")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("is_default", true)
    .is("archived_at", null)
    .limit(1)
    .maybeSingle();
  if (!agent) return [];
  const [{ data: hook }, { data: pitch }] = await Promise.all([
    supabase
      .from("hooks")
      .select("id, body")
      .eq("workspace_id", workspaceId)
      .eq("agent_id", agent.id)
      .is("approved_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("pitches")
      .select("id, body")
      .eq("workspace_id", workspaceId)
      .eq("agent_id", agent.id)
      .is("approved_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const lines: ShownLine[] = [];
  // Approved here, the opener is the agent's, used by every strategy it runs,
  // so it is offered to the note writer as a shape to use only where its
  // question fits the person, never as the line every invitation opens with:
  // one written for founders went to recruiters that way. The title says so.
  if (hook?.body?.trim()) {
    lines.push({ table: "hooks", id: hook.id, body: hook.body, title: "How Nora starts the conversation, used where it fits the person" });
  }
  if (pitch?.body?.trim()) {
    lines.push({ table: "pitches", id: pitch.id, body: pitch.body, title: "What Nora says you do, when they ask" });
  }
  return lines;
}

/** The lines a launch form posted back: table, id and the exact words shown. */
export function postedLines(form: FormData): Array<{ table: string; id: string; body: string }> {
  const tables = form.getAll("lineTable").map(String);
  const ids = form.getAll("lineId").map(String);
  const bodies = form.getAll("lineBody").map(String);
  return ids.map((id, i) => ({ table: tables[i] ?? "", id, body: bodies[i] ?? "" }));
}

/**
 * Approves the opener and offer a launch screen showed, as shown: matched on
 * the words posted, so a line edited since the page loaded is never approved
 * unread (rule 40). Already approved is fine; changed since is a refusal, and
 * nothing is launched over it.
 *
 * Returns the opener approved, if any, so the caller can attach it to the
 * angles of the campaigns this press launches.
 */
export async function approveShownLines(
  supabase: Client,
  workspaceId: string,
  userId: string,
  lines: ReadonlyArray<{ table: string; id: string; body: string }>,
): Promise<{ ok: true; opener: string | null } | { ok: false }> {
  for (const line of lines) {
    const table = line.table;
    if (table !== "hooks" && table !== "pitches") continue;
    const { data: approvedNow } = await supabase
      .from(table)
      .update({ approved_at: new Date().toISOString(), approved_by: userId })
      .eq("id", line.id)
      .eq("workspace_id", workspaceId)
      .eq("body", line.body)
      .is("approved_at", null)
      .select("id");
    if (approvedNow?.length) continue;
    // Nothing matched: approved already is fine, changed since is not.
    const { data: row } = await supabase
      .from(table)
      .select("approved_at")
      .eq("id", line.id)
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    if (!row?.approved_at) return { ok: false };
  }
  return { ok: true, opener: lines.find((line) => line.table === "hooks")?.id ?? null };
}

/**
 * Attaches the opener approved on a launch to this campaign's angles that
 * carry none. Attached, it is this audience's line: a campaign for another
 * strategy is not given it to borrow (rule 40), which is how a founders
 * question once reached recruiters. Failing to attach changes nothing about
 * the launch.
 */
export async function attachOpener(supabase: Client, workspaceId: string, campaignId: string, opener: string): Promise<void> {
  await supabase
    .from("campaign_variants")
    .update({ hook_id: opener })
    .eq("campaign_id", campaignId)
    .eq("workspace_id", workspaceId)
    .is("hook_id", null);
}

/**
 * What a campaign page or the builder needs to launch a workspace's first
 * campaign where it stands (rule 79): whether this is the first, what the
 * workspace already answered about replies, and the lines to approve.
 *
 * A read that failed is read as "not the first": the page then offers the
 * ordinary Launch, and `launchCampaign` asks the database again and sends a
 * first launch without its answer back to this page to give it.
 */
export async function readFirstLaunch(
  supabase: Client,
  workspaceId: string,
): Promise<{ first: boolean; handling: "check" | "nora" | null; lines: ShownLine[] }> {
  const [{ count, error }, { data: workspace }] = await Promise.all([
    supabase
      .from("campaigns")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .not("launched_at", "is", null),
    supabase.from("workspaces").select("onboarding").eq("id", workspaceId).maybeSingle(),
  ]);
  if (error || (count ?? 0) > 0) return { first: false, handling: null, lines: [] };
  const answers = (workspace?.onboarding && typeof workspace.onboarding === "object" ? workspace.onboarding : {}) as {
    autonomy?: unknown;
  };
  return {
    first: true,
    handling: answers.autonomy === "autonomous" ? "nora" : answers.autonomy === "supervised" ? "check" : null,
    lines: await linesAwaitingApproval(supabase, workspaceId),
  };
}
