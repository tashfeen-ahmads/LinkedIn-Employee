"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/workspace";
import { callWorker } from "@/lib/worker";
import { relearnReturn } from "@/lib/relearn";

/*
 * "Rewrite the suggestions" (rule 80). The worker's own path, the one it takes
 * on its own when nothing is approved yet: approved strategies and ones with a
 * campaign stay exactly as they are, and the others are set aside only once
 * Sage has stored new ones. Owners and admins only, here and in the worker.
 */
export async function rewriteFromLearned(formData: FormData) {
  const session = await requireSession();
  const back = relearnReturn(formData.get("returnTo"));
  const onboarding = back.startsWith("/onboarding");
  const fail = (words: string): never =>
    // Onboarding shows a code mapped to words on its page, never text from the address bar (rule 65).
    redirect(onboarding ? `${back}&error=rewrite-failed` : `${back}?error=${encodeURIComponent(words)}`);
  if (!["owner", "admin"].includes(session.role)) fail("Only an owner or admin can rewrite the suggestions.");
  const queued = await callWorker<{ queued?: boolean }>("/jobs/strategy-relearn", {
    workspaceId: session.workspaceId,
    userId: session.userId,
  });
  if (!queued.ok) return fail(queued.error);
  revalidatePath(back.split("?")[0]!);
  redirect(
    onboarding
      ? back
      : `${back}?notice=${encodeURIComponent(
          queued.data?.queued
            ? "Sage is rewriting the suggestions from what Nora learned. They arrive here in a minute or two, unapproved like the others."
            : "There is nothing new to rewrite from just now.",
        )}`,
  );
}
