import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/workspace";
import { createClient } from "@/lib/supabase-server";
import { errorQuery, noticeQuery } from "@/lib/worker";
import { AUTONOMY_ROLES, setAutonomy } from "@/lib/autonomy";
import { readWorkspaceEntitlement, replyPlanNote } from "@/lib/entitlement";
import { alwaysHoldsSentence } from "@le/shared";
import { PageNotice, type NoticeParams } from "@/components/page-notice";
import { SubmitButton } from "@/components/submit-button";
import { Section } from "@/components/page";
import { readAutonomy } from "../autonomy-state";
import { PROFILE_SECTIONS } from "../sections";

const HERE = PROFILE_SECTIONS.replies;

/**
 * Who finishes a conversation: Nora on its own, or Nora with you reading the
 * uncertain ones first (rule 41).
 *
 * Two plain choices rather than a dropdown, because the difference between
 * them is the most consequential setting on this screen and a dropdown hides
 * the option you did not pick. What autopilot never does on its own is said
 * under both, from the one shared list (`alwaysHoldsSentence`).
 */
async function saveReplies(formData: FormData) {
  "use server";
  const session = await requireSession();
  if (!(AUTONOMY_ROLES as readonly string[]).includes(session.role)) {
    redirect(errorQuery(HERE, "Only an owner, admin or manager can change how replies are handled."));
  }
  const wanted = formData.get("autonomy");
  if (wanted !== "autonomous" && wanted !== "supervised") redirect(errorQuery(HERE, "Choose one of the two."));
  const supabase = await createClient();

  /* ---- how much the agent finishes on its own ---- */
  // On the workspace and on every campaign in it: one definition, shared with
  // onboarding, so neither writes half of it.
  const saved = await setAutonomy(supabase, session.workspaceId, wanted === "autonomous" ? "autonomous" : "supervised");
  if (!saved) {
    redirect(errorQuery(HERE, "That could not be saved on every campaign just now. Nothing you see here changed. Try again."));
  }

  revalidatePath("/app/profile", "layout");
  redirect(
    noticeQuery(
      HERE,
      wanted === "autonomous"
        ? "Saved. Nora answers and books on its own, on every campaign."
        : "Saved. Anything Nora is unsure of waits for you in the Inbox.",
    ),
  );
}

/** Owners and admins: only they may write the workspace row (RLS). */
const WAIT_ROLES = ["owner", "admin"] as const;
/** The one wait offered (audit 10 Dec 2026): the same working day, with a real window to step in. */
const AUTO_SEND_HOURS = 4;

/**
 * A reply waiting for approval goes out on its own after four hours, if the
 * owner says so (`auto_send_after_hours`, migration 0065). Only a reply whose
 * one reason for waiting is approval, to somebody interested or asking a
 * question; the worker decides that (`autoSendAt`), this only switches it.
 */
async function saveWaitingReplies(formData: FormData) {
  "use server";
  const session = await requireSession();
  if (!(WAIT_ROLES as readonly string[]).includes(session.role)) {
    redirect(errorQuery(HERE, "Only an owner or admin can change this."));
  }
  const on = formData.get("autoSend") === "on";
  const supabase = await createClient();
  const { data: changed, error } = await supabase
    .from("workspaces")
    .update({ auto_send_after_hours: on ? AUTO_SEND_HOURS : null })
    .eq("id", session.workspaceId)
    .select("id");
  if (error || !changed?.length) {
    redirect(errorQuery(HERE, "That could not be saved just now. Nothing changed. Try again."));
  }
  revalidatePath("/app/profile", "layout");
  revalidatePath("/app/inbox");
  redirect(
    noticeQuery(
      HERE,
      on
        ? `Saved. A clear reply to somebody interested, or to a question, goes out ${AUTO_SEND_HOURS} hours after it starts waiting, unless you send, edit or dismiss it first.`
        : "Saved. Replies waiting for you stay in the Inbox until you deal with them.",
    ),
  );
}

export default async function RepliesPage({ searchParams }: { searchParams: NoticeParams }) {
  const params = await searchParams;
  const session = await requireSession();
  const supabase = await createClient();
  const [{ data: wsRow }, { data: ruleRows }, entitlement] = await Promise.all([
    supabase.from("workspaces").select("onboarding, auto_send_after_hours").eq("id", session.workspaceId).maybeSingle(),
    supabase.from("campaigns").select("rules").eq("workspace_id", session.workspaceId),
    readWorkspaceEntitlement(supabase, session.workspaceId),
  ]);
  // The workspace's own answer first, its campaigns only when it has none.
  const autonomy = readAutonomy(wsRow?.onboarding, ruleRows);
  // A Pro workspace that picks "on its own" is held anyway (`rulesForPlan` in
  // the worker), so the screen says so rather than letting the choice look
  // like it took.
  const planNote = replyPlanNote(entitlement);
  const canChange = (AUTONOMY_ROLES as readonly string[]).includes(session.role);
  const canChangeWait = (WAIT_ROLES as readonly string[]).includes(session.role);
  const autoSendOn = Boolean(wsRow?.auto_send_after_hours);

  const choices = [
    {
      value: "autonomous",
      title: "Nora answers on its own",
      body: "Replies go out and meetings are booked without waiting for you. You can read every conversation in the Inbox.",
    },
    {
      value: "supervised",
      title: "Nora asks me when it is unsure",
      body: "Clear replies go out. Anything uncertain, like pricing or a complaint, waits in the Inbox for you to read first.",
    },
  ] as const;

  return (
    <>
      <PageNotice error={params.error} notice={params.notice} />
      <Section id="autonomy" title="Replies" description="What happens when somebody writes back. This applies to every campaign.">
        {canChange ? (
          <form action={saveReplies} className="card profile-card profile-form">
            <fieldset className="profile-choices">
              <legend>When a reply arrives</legend>
              {choices.map((choice) => (
                <label key={choice.value} className="profile-choice">
                  <input type="radio" name="autonomy" value={choice.value} defaultChecked={autonomy === choice.value} />
                  <span className="profile-choice-text">
                    <strong>{choice.title}</strong>
                    <span className="small muted">{choice.body}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <p className="small muted">{alwaysHoldsSentence()}</p>
            {planNote ? <p className="small warning-text">{planNote}</p> : null}
            <div className="profile-form-foot">
              <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
            </div>
          </form>
        ) : (
          <div className="card profile-card">
            <p>
              <strong>{autonomy === "autonomous" ? choices[0].title : choices[1].title}.</strong>{" "}
              <span className="muted">{autonomy === "autonomous" ? choices[0].body : choices[1].body}</span>
            </p>
            <p className="small muted">{alwaysHoldsSentence()}</p>
            {planNote ? <p className="small muted">{planNote}</p> : null}
            <p className="small muted">An owner, admin or manager can change this.</p>
          </div>
        )}
      </Section>
      <Section
        id="waiting"
        title="Replies waiting for you"
        description="When a reply waits for your approval and nobody looks, the person who wrote is left without an answer."
      >
        <form action={saveWaitingReplies} className="card profile-card profile-form">
          <label className="profile-choice">
            <input type="checkbox" name="autoSend" defaultChecked={autoSendOn} disabled={!canChangeWait} />
            <span className="profile-choice-text">
              <strong>Send a waiting reply on its own after {AUTO_SEND_HOURS} hours</strong>
              <span className="small muted">
                Only a reply to somebody interested or asking a question, that passed every check and was waiting only
                for your approval. Anything about pricing, a meeting change, a file or a person to talk to still waits
                for you. Sending, editing or dismissing it first always wins.
              </span>
            </span>
          </label>
          {planNote ? <p className="small warning-text">{planNote}</p> : null}
          {canChangeWait ? (
            <div className="profile-form-foot">
              <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
            </div>
          ) : (
            <p className="small muted">An owner or admin can change this.</p>
          )}
        </form>
      </Section>
    </>
  );
}
