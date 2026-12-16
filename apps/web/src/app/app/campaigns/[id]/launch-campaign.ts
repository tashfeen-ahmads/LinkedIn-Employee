import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/workspace";
import { launch, launchState, recordLaunchBlocked, type LaunchSource } from "@/lib/launch";
import { launchBlockerList } from "@/lib/campaign";
import { approveShownLines, attachOpener, postedLines } from "@/lib/launch-lines";
import { AUTONOMY_ROLES, setReplyHandling } from "@/lib/autonomy";
import { currentStep } from "@/lib/wizard";
import { readWizard } from "@/lib/wizard-state";
import { createClient } from "@/lib/supabase-server";
import { errorQuery, noticeQuery } from "@/lib/worker";
import { sectionHref } from "./sections";

/**
 * Launches a campaign, or says exactly why it did not.
 *
 * The blockers are re-checked here and not only rendered as a disabled
 * button: a form can be submitted by anyone who can reach the route, and
 * launching is the action that reaches strangers. A refusal used to return
 * without a word, which from the other side of the glass is a Launch button
 * that does nothing.
 *
 * Not a server action itself: it takes a session, and a session is never
 * something a form may name. The campaign's own actions and the builder's
 * last step call it after reading the session themselves.
 */
export async function launchCampaign(
  campaignId: string,
  session: Awaited<ReturnType<typeof requireSession>>,
  /**
   * The launch form, when it carries the first launch's answers: who handles
   * replies (`handling`) and the opener and offer it showed (rule 79).
   */
  form: FormData | null = null,
  source: LaunchSource = "campaign",
  /** Where a first launch missing its answer goes back to, to give it. */
  askAt: string = sectionHref(campaignId),
): Promise<never> {
  const supabase = await createClient();
  const wizard = await readWizard(supabase, session.userId);
  // A read that failed is not permission: onboarding says it could not load,
  // which is better than a first campaign going live past unconfirmed steps.
  if (wizard.unreadable) redirect("/onboarding");

  const here = sectionHref(campaignId);
  if (!wizard.facts.hasLaunchedCampaign) {
    /*
     * The first launch (rules 65 and 79). A step still not done is where
     * setup's launch step sends them instead (`stepToShow`): the campaign is
     * open during setup so the person can read every name, and its button
     * must not be a way to finish setup past unconfirmed hours, voice or ask.
     */
    if (currentStep(wizard.facts) !== "launch") {
      redirect(`/onboarding?step=launch&campaign=${encodeURIComponent(campaignId)}`);
    }
    /*
     * Otherwise it launches here. It used to send every first launch to
     * setup's launch step, so somebody who had opened the app, built a
     * campaign and pressed Launch was taken back into setup: a loop out of
     * the page they were on. The two things that step adds are asked on this
     * page instead, the same way: who answers replies (`setReplyHandling`,
     * through `setAutonomy`), and the opener and offer, approved as shown.
     */
    const handling = form?.get("handling");
    if (handling !== "check" && handling !== "nora") {
      redirect(errorQuery(askAt, "Choose who answers replies, then launch. It is asked once, on your first campaign."));
    }
    // Checked before anything is written, so a refused press changes nothing.
    const state = await launchState(campaignId, session.workspaceId);
    if (!state) redirect(errorQuery("/app/campaigns", "That campaign could not be found."));
    const blockers = launchBlockerList(state);
    if (blockers.length > 0) {
      await recordLaunchBlocked(supabase, {
        workspaceId: session.workspaceId,
        userId: session.userId,
        campaignId,
        codes: blockers.map((b) => b.code),
        people: state.prospectCount,
        source,
      });
      redirect(errorQuery(here, `Not launched yet. ${blockers.map((b) => b.text).join(" ")}`));
    }
    const mayWriteWorkspace = (AUTONOMY_ROLES as readonly string[]).includes(session.role ?? "");
    if (!(await setReplyHandling(supabase, session.workspaceId, campaignId, handling, mayWriteWorkspace))) {
      redirect(errorQuery(askAt, "Who answers replies could not be saved, so nothing was launched. Try again."));
    }
    const lines = await approveShownLines(supabase, session.workspaceId, session.userId, form ? postedLines(form) : []);
    if (!lines.ok) {
      redirect(errorQuery(askAt, "How Nora starts the conversation, or what it says you do, changed since this page loaded, so nothing was launched. Read it again, then launch."));
    }
    if (lines.opener) await attachOpener(supabase, session.workspaceId, campaignId, lines.opener);
  }

  const outcome = await launch(campaignId, session, source);
  revalidatePath(here, "layout");
  // A first launch ends setup: the app opens on the tour, as from setup.
  const first = !wizard.facts.hasLaunchedCampaign;
  switch (outcome.status) {
    case "missing":
      redirect(errorQuery("/app/campaigns", "That campaign could not be found."));
    case "blocked":
      redirect(errorQuery(here, `Not launched yet. ${outcome.blockers.join(" ")}`));
    case "failed":
      redirect(errorQuery(here, "The campaign could not be launched. Nothing was sent. Try again."));
    case "launched":
      if (first) redirect(outcome.kicked ? "/app?tour=1&launched=1" : "/app?tour=1&launched=late");
      // Launched, and said so either way: the campaign really is running and
      // the loop picks it up when it is back. What must not happen is silence.
      redirect(
        outcome.kicked
          ? noticeQuery(
              here,
              "Launched. Invitations are paced a few minutes apart, so the first one takes a little while to appear on LinkedIn. This page says where it is up to.",
            )
          : errorQuery(
              here,
              "Launched, but sending has not started: the part of the product that sends did not answer. It picks this campaign up on its own when it is back. System check shows where it is up to.",
            ),
      );
  }
}
