"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/workspace";
import { createClient } from "@/lib/supabase-server";
import { callWorker } from "@/lib/worker";
import { readReviewForm, readRun, safeReturn, withMessage } from "@/lib/site-research";
import { countSiteFacts } from "@le/shared";

/*
 * "Scrape my website" (rule 73). Starting a run goes through the worker, which
 * owns every fetch of a typed address (rule 19); confirming is a person's
 * statement about particular facts, so it is made here, by an owner or admin,
 * and it is the only thing that stamps a business profile approved.
 */

export async function startSiteResearch(formData: FormData) {
  const session = await requireSession();
  const back = safeReturn(formData.get("returnTo"));
  if (!["owner", "admin"].includes(session.role)) {
    redirect(withMessage(back, "error", "Only an owner or admin can read the company website."));
  }
  const url = String(formData.get("websiteUrl") ?? "").trim().slice(0, 500);
  const started = await callWorker<{ researchId?: string; alreadyRunning?: boolean; error?: string }>(
    "/jobs/site-research",
    { workspaceId: session.workspaceId, userId: session.userId, url: url || null },
  );
  revalidatePath(back.split("?")[0]!);
  if (!started.ok) redirect(withMessage(back, "error", started.error));
  redirect(
    withMessage(
      back,
      "notice",
      started.data?.alreadyRunning
        ? "Your site is already being read. What we find appears below."
        : "Reading your site now. What we find appears below in a minute or two, for you to check.",
    ),
  );
}

export async function confirmSiteResearch(formData: FormData) {
  const session = await requireSession();
  const back = safeReturn(formData.get("returnTo"));
  if (!["owner", "admin"].includes(session.role)) {
    redirect(withMessage(back, "error", "Only an owner or admin can confirm what your website says."));
  }
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("website_research")
    .select("*")
    .eq("id", String(formData.get("researchId") ?? ""))
    .eq("workspace_id", session.workspaceId)
    .maybeSingle();
  const run = readRun(row as Record<string, unknown> | null);
  if (!run || run.status !== "done" || !run.facts) {
    redirect(withMessage(back, "error", "That read of your site is not finished, so there is nothing to confirm yet."));
  }
  const facts = readReviewForm(formData, run.facts, run.pages.map((p) => p.url));
  if (!countSiteFacts(facts)) {
    redirect(withMessage(back, "error", "Nothing is left to confirm. Keep at least one fact, or add a description of what you sell instead."));
  }

  // The business this run was for, else the workspace's first.
  const { data: businesses } = await supabase
    .from("business_profiles")
    .select("id, spec, website_url, created_at")
    .eq("workspace_id", session.workspaceId)
    .order("created_at", { ascending: true });
  const business = (businesses ?? []).find((b) => b.id === run.business_profile_id) ?? businesses?.[0];
  if (!business) {
    redirect(withMessage(back, "error", "Sage is still writing your business profile. Confirm again in a minute."));
  }
  const spec = (business.spec && typeof business.spec === "object" ? business.spec : {}) as Record<string, unknown>;
  const now = new Date().toISOString();
  const { data: saved } = await supabase
    .from("business_profiles")
    .update({
      spec: { ...spec, siteFacts: facts } as never,
      // The approval stamp is a person's statement about these facts. Nothing
      // else sets it.
      approved_at: now,
      ...(business.website_url ? {} : { website_url: run.url }),
    })
    .eq("id", business.id)
    .eq("workspace_id", session.workspaceId)
    .select("id");
  if (!saved?.length) redirect(withMessage(back, "error", "What you confirmed could not be saved. Try again."));

  await supabase
    .from("website_research")
    .update({ confirmed_at: now, confirmed_by: session.userId, business_profile_id: business.id })
    .eq("id", run.id)
    .eq("workspace_id", session.workspaceId);

  revalidatePath(back.split("?")[0]!);
  redirect(withMessage(back, "notice", "Confirmed. Every message Nora writes now draws on these services and this proof."));
}
