import Link from "next/link";
import { revalidatePath } from "next/cache";
import { Empty, PageHeader } from "@/components/page";
import { PersonAvatar, PersonHead } from "@/components/person";
import { requireSession } from "@/lib/workspace";
import { waitingFor } from "@/lib/waiting";
import { createClient } from "@/lib/supabase-server";
import { callWorker, errorQuery, noticeQuery } from "@/lib/worker";
import { redirect } from "next/navigation";
import { PageNotice } from "@/components/page-notice";
import { SubmitButton } from "@/components/submit-button";
import { ConfirmButton } from "@/components/confirm-button";
import { formatDate, formatDateTime, isoAttr } from "@/lib/format";
import { label } from "@/lib/labels";
import { AUTO_SEND_WAIT_HOURS, MANUAL_PROMPT_VERSION, profileHref } from "@le/shared";
import { recordManualBooking } from "@/lib/manual-booking";
import { inboxStageOf, type InboxStageRow } from "@/lib/inbox-stage";
import { CAMPAIGN_CTA_COLUMNS, campaignCtas } from "@/lib/campaign-cta";
import { mayChangeAutoSend, readWarmWaiting, warmWaitingNudge } from "@/lib/auto-send";
import { readWorkspaceEntitlement } from "@/lib/entitlement";
import { approveSelected, dismissSelected, markSelectedHandled, turnOnAutoSend } from "./actions";

/** How many invitations the stage tabs read. Said on screen when reached. */
const FUNNEL_LIMIT = 300;
/** How many held conversations and pending drafts are read. */
const HELD_LIMIT = 100;

/**
 * What a reply that was approved but not yet handed to the sender says.
 *
 * It used to append the worker's own error text — which often ended "Please
 * try again." — to "It will be retried automatically", so the banner told the
 * person to press Send again and not to, in one breath. Pressing again is the
 * one thing that would send a prospect two replies, so it says the true half.
 */
const SEND_DELAYED =
  "Your reply is approved but has not gone out yet. It will be sent automatically in the next few minutes, so there is no need to press Send again.";

/**
 * Everything waiting on a person.
 *
 * Driven by the conversation, not by the draft. A conversation can be held for
 * a human with no draft at all — the Reply Agent could not write one, or the
 * calendar refused a booking — and while this page listed drafts, those were
 * invisible: a warm reply that the product itself decided needed attention,
 * that nobody was ever shown.
 */

/**
 * Whether LinkedIn takes no reply in this conversation (migration 0068), and
 * the words that say so. Read on its own, so a database without the column
 * still sends; a read that fails is "not known to refuse" and the send path
 * learns it from the refusal.
 */
async function refusesReplies(conversationId: string, workspaceId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select("unreplyable_at, unreplyable_reason")
    .eq("id", conversationId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (error || !data?.unreplyable_at) return null;
  return data.unreplyable_reason ?? "LinkedIn does not allow replies in this conversation.";
}

async function approveDraft(formData: FormData) {
  "use server";
  const draftId = String(formData.get("draftId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  // Said, never a silent return: a Send that does nothing looks exactly like
  // one that worked.
  if (!draftId) redirect(errorQuery("/app/inbox", "That draft could not be found. Reload the inbox and try again."));
  if (!body) redirect(errorQuery("/app/inbox", "The reply is empty, so nothing was sent. Write something, then press Send."));

  const session = await requireSession();
  const supabase = await createClient();

  // Nothing typed into a conversation LinkedIn takes no reply in can be
  // delivered, so it is not approved (migration 0068).
  const { data: target } = await supabase
    .from("reply_drafts")
    .select("conversation_id")
    .eq("id", draftId)
    .eq("workspace_id", session.workspaceId)
    .maybeSingle();
  const closed = target?.conversation_id ? await refusesReplies(target.conversation_id, session.workspaceId) : null;
  if (closed) redirect(errorQuery("/app/inbox", `Nothing was sent. ${closed}`));

  // The edited body is what gets sent; the worker reads the row, not the form.
  //
  // Pending drafts only. The worker sends whatever is `approved`, so an update
  // that matched any status turned a draft already sent back into one waiting
  // to send: a second Send from a stale tab, a colleague pressing it on the
  // same conversation, or the back button resubmitting the form, and the
  // prospect received the same reply twice. A dismissed draft came back to
  // life the same way.
  const { data: approved, error: saveError } = await supabase
    .from("reply_drafts")
    .update({ body, status: "approved", resolved_by: session.userId, resolved_at: new Date().toISOString() })
    .eq("id", draftId)
    .eq("workspace_id", session.workspaceId)
    .eq("status", "pending")
    .select("id");
  if (saveError) {
    console.error(`[inbox] approve draft: ${saveError.message}`);
    redirect(errorQuery("/app/inbox", "Your reply could not be saved, so nothing was sent. Try again."));
  }
  if (!approved?.length) {
    revalidatePath("/app/inbox");
    redirect(
      errorQuery(
        "/app/inbox",
        "That reply was already sent or dismissed, so nothing more was sent. The inbox below is up to date.",
      ),
    );
  }

  // The draft is approved in the database either way, and the worker's
  // maintenance sweep re-enqueues approved drafts — so a failure here delays the
  // send rather than losing it. Said plainly, because "approved" and "sent" are
  // not the same thing and the person who clicked is entitled to know which
  // happened.
  const queued = await callWorker("/jobs/send-reply", {
    workspaceId: session.workspaceId,
    userId: session.userId,
    draftId,
  });
  if (!queued.ok) {
    console.error(`[inbox] send-reply not queued: ${queued.error}`);
    revalidatePath("/app/inbox");
    redirect(errorQuery("/app/inbox", SEND_DELAYED));
  }

  revalidatePath("/app/inbox");
  redirect(noticeQuery("/app/inbox", "Approved and sending."));
}

/** A reply a person wrote themselves, for a conversation with no draft. */
async function sendManualReply(formData: FormData) {
  "use server";
  const conversationId = String(formData.get("conversationId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!conversationId) {
    redirect(errorQuery("/app/inbox", "That conversation could not be found. Reload the inbox and try again."));
  }
  if (!body) redirect(errorQuery("/app/inbox", "The reply is empty, so nothing was sent. Write something, then press Send."));

  const session = await requireSession();
  const supabase = await createClient();

  // The loop the audit found: a sponsored message, a reply typed, refused,
  // the box offered again. Refused here before anything is written.
  const closed = await refusesReplies(conversationId, session.workspaceId);
  if (closed) redirect(errorQuery("/app/inbox", `Nothing was sent. ${closed}`));

  const { data: draft, error: insertError } = await supabase
    .from("reply_drafts")
    .insert({
      workspace_id: session.workspaceId,
      conversation_id: conversationId,
      body,
      prompt_version: MANUAL_PROMPT_VERSION,
      status: "approved",
      resolved_by: session.userId,
      resolved_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (!draft) {
    if (insertError) console.error(`[inbox] manual reply: ${insertError.message}`);
    redirect(errorQuery("/app/inbox", "Your reply could not be saved, so nothing was sent. Try again."));
  }

  // Sent through the same path as everything else, so it still passes the rate
  // limiter and lands in the message history. Rule 1 in CLAUDE.md.
  const queued = await callWorker("/jobs/send-reply", {
    workspaceId: session.workspaceId,
    userId: session.userId,
    draftId: draft.id,
  });
  if (!queued.ok) {
    console.error(`[inbox] send-reply not queued: ${queued.error}`);
    revalidatePath("/app/inbox");
    redirect(errorQuery("/app/inbox", SEND_DELAYED));
  }

  revalidatePath("/app/inbox");
  redirect(noticeQuery("/app/inbox", "Your reply is sending."));
}

async function dismissDraft(formData: FormData) {
  "use server";
  const draftId = String(formData.get("draftId") ?? "");
  const conversationId = String(formData.get("conversationId"));
  const session = await requireSession();
  const supabase = await createClient();

  if (draftId) {
    await supabase
      .from("reply_drafts")
      .update({ status: "dismissed", resolved_by: session.userId, resolved_at: new Date().toISOString() })
      .eq("id", draftId)
      .eq("workspace_id", session.workspaceId);
  }
  await clearConversationHold(conversationId, session.workspaceId, "reply");

  revalidatePath("/app/inbox");
  redirect(noticeQuery("/app/inbox", draftId ? "Draft discarded. Nothing was sent." : "Dismissed. Nothing was sent."));
}

/**
 * Takes a follow-up held for copy off the waiting list.
 *
 * Its own action, because the hold it clears is its own kind. The dismiss
 * button on these used to clear kind "reply", which matched nothing, and the
 * page then said "Dismissed." over a conversation that was still there.
 * Dismissing does not release the message — only approving a pitch does — so
 * the next tick will hold it again if nothing has changed, and the notice says
 * that rather than implying the follow-up is dealt with.
 */
async function dismissCopyHold(formData: FormData) {
  "use server";
  const conversationId = String(formData.get("conversationId"));
  const session = await requireSession();
  await clearConversationHold(conversationId, session.workspaceId, "copy");
  revalidatePath("/app/inbox");
  redirect(
    noticeQuery(
      "/app/inbox",
      "Dismissed. The follow-up still waits for an approved pitch and will come back here if it is due again.",
    ),
  );
}

async function markBooked(formData: FormData) {
  "use server";
  const conversationId = String(formData.get("conversationId"));
  const session = await requireSession();
  // Recorded as a booking, not only un-held, so the funnel and the reports
  // count the meeting the rep booked by hand (`recordManualBooking`).
  const booked = await recordManualBooking(await createClient(), {
    workspaceId: session.workspaceId,
    conversationId,
    userId: session.userId,
  });
  if (!booked.ok) {
    console.error(`[inbox] mark booked: ${booked.reason}`);
    redirect(
      errorQuery("/app/inbox", booked.message ?? "That booking could not be saved. Reload the inbox and try again."),
    );
  }
  await clearConversationHold(conversationId, session.workspaceId, "booking");
  revalidatePath("/app/inbox");
  redirect(noticeQuery("/app/inbox", "Marked as booked. It counts toward this campaign's meetings."));
}

/**
 * Clears one kind of hold. Scoped by kind for the same reason the worker's is:
 * dismissing a draft says nothing about whether a meeting reached a diary.
 */
async function clearConversationHold(
  conversationId: string,
  workspaceId: string,
  kind: "reply" | "booking" | "copy",
) {
  const supabase = await createClient();
  await supabase
    .from("conversations")
    .update({ needs_human: false, needs_human_reason: null, needs_human_kind: null })
    .eq("id", conversationId)
    .eq("workspace_id", workspaceId)
    .eq("needs_human_kind", kind);
}

/**
 * Which slice of the funnel the page is showing.
 *
 * "Waiting" is the default because it is the only one that needs a decision,
 * but it was also the only one that existed — and a rep who has messaged forty
 * people and been shown none of them cannot tell a quiet week from a broken
 * product. Every other stage is read-only history.
 */
const STAGES = [
  { key: "waiting", label: "Waiting on you" },
  { key: "invited", label: "Invited" },
  { key: "accepted", label: "Accepted" },
  { key: "messaged", label: "Messaged" },
  { key: "replied", label: "Replied" },
  { key: "booked", label: "Meeting booked" },
] as const;
type StageKey = (typeof STAGES)[number]["key"];

/**
 * Where one prospect has actually got to, ended rows included: one definition
 * (`inboxStageOf`), so a closed or negative row is still somebody written to.
 */
function stageOf(row: InboxStageRow): Exclude<StageKey, "waiting"> | null {
  return inboxStageOf(row);
}

/** What a hold asks for, as the chip on its row (rule 50's three kinds). */
const HOLD_KINDS: Record<string, { key: string; label: string }> = {
  reply: { key: "reply", label: "Needs a reply" },
  booking: { key: "booking", label: "Finish the booking" },
  copy: { key: "copy", label: "Approve a pitch" },
};

function nameOf(p: { first_name?: string | null; last_name?: string | null } | undefined): string {
  return `${p?.first_name ?? ""} ${p?.last_name ?? ""}`.trim() || "Prospect";
}

function whenOf(row: { invited_at?: string | null; accepted_at?: string | null; replied_at?: string | null }): string | null {
  return row.replied_at ?? row.accepted_at ?? row.invited_at ?? null;
}

export default async function InboxPage({
  searchParams,
}: {
  // NoticeParams is itself a Promise, so wrapping it again made `await`
  // unwrap straight past `stage`. Declared flat instead.
  searchParams: Promise<{ error?: string; notice?: string; stage?: string; c?: string }>;
}) {
  const params = await searchParams;
  const session = await requireSession();
  const supabase = await createClient();

  const stage: StageKey = (STAGES.find((s) => s.key === params.stage)?.key ?? "waiting") as StageKey;

  const [{ data: held }, { data: funnelRows }, { data: me }, { data: workspace }, { data: goals }] = await Promise.all([
    supabase
      .from("conversations")
      .select("id, prospect_id, needs_human_reason, needs_human_kind, last_message_at")
      .eq("workspace_id", session.workspaceId)
      .eq("needs_human", true)
      .order("last_message_at", { ascending: true })
      .limit(HELD_LIMIT),
    // Everyone this workspace has actually contacted. `campaign_prospects` is
    // the record rather than `conversations`, because an invitation that has
    // not been accepted has no conversation at all — and those are most of the
    // people a rep wants to see.
    supabase
      .from("campaign_prospects")
      .select("id, prospect_id, campaign_id, status, invited_at, accepted_at, replied_at, last_step_sent")
      .eq("workspace_id", session.workspaceId)
      .not("invited_at", "is", null)
      .order("invited_at", { ascending: false })
      .limit(FUNNEL_LIMIT),
    // Dates in the rep's own timezone, not the server's.
    supabase.from("profiles").select("timezone").eq("id", session.userId).maybeSingle(),
    // What the agent is allowed to finish on its own, so the empty state below
    // describes the holds this workspace actually has (rule 41).
    supabase.from("workspaces").select("onboarding").eq("id", session.workspaceId).maybeSingle(),
    // Whether any campaign here can reach a meeting. A "Meeting booked" tab
    // that can only ever read zero reports a link campaign as failing at
    // something it never asked for (rule 29). Every campaign's columns, read
    // through `campaignCtas` below: the column alone goes stale once a
    // campaign points at a library entry (rule 36).
    supabase.from("campaigns").select(`id, ${CAMPAIGN_CTA_COLUMNS}`).eq("workspace_id", session.workspaceId).limit(500),
  ]);
  const ctaByCampaign = await campaignCtas(supabase, session.workspaceId, goals ?? []);
  // Replies to warm leads waiting a day with auto-send off, on a plan where
  // the switch changes something: offered here, where the backlog is.
  const [warmRead, entitlement] = await Promise.all([
    readWarmWaiting(supabase, session.workspaceId).catch(() => null),
    readWorkspaceEntitlement(supabase, session.workspaceId),
  ]);
  const warmWaiting = warmWaitingNudge(warmRead, entitlement?.features.autopilotReplies);
  const canSwitchAutoSend = mayChangeAutoSend(session.role);
  const asksForMeetings = [...ctaByCampaign.values()].some((cta) => cta.kind === "meeting");
  const timezone = me?.timezone ?? null;
  const autonomous =
    (workspace?.onboarding as { autonomy?: string } | null)?.autonomy === "autonomous";
  const funnelCut = (funnelRows ?? []).length >= FUNNEL_LIMIT;
  const heldCut = (held ?? []).length >= HELD_LIMIT;

  /*
   * Held conversations, and only those (rules 10 and 50).
   *
   * This list used to be held conversations *plus* every conversation with a
   * pending draft, which is not what the badge counts: a draft left pending on
   * a conversation whose hold had been cleared was listed here and counted
   * nowhere, with a Send button on a reply to a conversation that had moved on.
   * And the drafts were the oldest hundred in the workspace rather than the
   * ones for these conversations, so past a hundred stale drafts a held
   * conversation that had one was shown as "the agent did not write a reply".
   */
  const conversationIds = (held ?? []).map((c) => c.id);
  const { data: drafts } = conversationIds.length
    ? await supabase
        .from("reply_drafts")
        .select("id, conversation_id, body, proposes_meeting, unanswered_questions, created_at, auto_send_at")
        .eq("workspace_id", session.workspaceId)
        .eq("status", "pending")
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: true })
    : { data: [] as Array<{ id: string; conversation_id: string; body: string; proposes_meeting: boolean; unanswered_questions: unknown; created_at: string; auto_send_at: string | null }> };
  // The newest pending draft per conversation, since they are read oldest first.
  const draftByConversation = new Map((drafts ?? []).map((d) => [d.conversation_id, d]));

  const heldById = new Map((held ?? []).map((c) => [c.id, c]));
  // Read on its own so the inbox still lists everything on a database
  // without migration 0068: unreadable reads as "not known to refuse".
  const { data: closedRows } = conversationIds.length
    ? await supabase
        .from("conversations")
        .select("id, unreplyable_at, unreplyable_reason")
        .eq("workspace_id", session.workspaceId)
        .in("id", conversationIds)
    : { data: [] as Array<{ id: string; unreplyable_at: string | null; unreplyable_reason: string | null }> };
  const unreplyableBy = new Map(
    (closedRows ?? []).filter((c) => c.unreplyable_at).map((c) => [c.id, c.unreplyable_reason ?? "LinkedIn does not allow replies in this conversation."]),
  );
  const [{ data: conversations }, { data: messages }] = await Promise.all([
    conversationIds.length
      ? supabase.from("conversations").select("id, prospect_id").in("id", conversationIds)
      : Promise.resolve({ data: [] as Array<{ id: string; prospect_id: string }> }),
    conversationIds.length
      ? supabase
          .from("messages")
          .select("conversation_id, direction, body, created_at")
          .in("conversation_id", conversationIds)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as Array<{ conversation_id: string; direction: string; body: string; created_at: string }> }),
  ]);

  // One fetch for every person named anywhere on the page.
  const prospectIds = [
    ...new Set([
      ...(conversations ?? []).map((c) => c.prospect_id),
      ...(funnelRows ?? []).map((r) => r.prospect_id),
    ]),
  ];
  const { data: prospects } = prospectIds.length
    ? await supabase
        .from("prospects")
        .select("id, first_name, last_name, title, company, linkedin_url")
        .in("id", prospectIds)
    : { data: [] as Array<Record<string, string | null>> };

  const prospectById = new Map((prospects ?? []).map((p) => [p.id as string, p]));
  const prospectByConversation = new Map(
    (conversations ?? []).map((c) => [c.id, prospectById.get(c.prospect_id)]),
  );

  const stages = STAGES.filter(
    (s) =>
      s.key !== "booked" ||
      asksForMeetings ||
      (funnelRows ?? []).some((r) => stageOf(r) === "booked"),
  );
  const counts = stages.reduce<Record<string, number>>((acc, s) => {
    acc[s.key] =
      s.key === "waiting"
        ? conversationIds.length
        : (funnelRows ?? []).filter((r) => stageOf(r) === s.key).length;
    return acc;
  }, {});

  const listed = (funnelRows ?? []).filter((r) => stageOf(r) === stage);
  // The open conversation: the one asked for, else the oldest waiting.
  const selectedId = conversationIds.includes(params.c ?? "") ? (params.c as string) : conversationIds[0];
  const stageHref = (key: string) => (key === "waiting" ? "/app/inbox" : `/app/inbox?stage=${key}`);

  return (
    <>
      <PageHeader
        title="Inbox"
        lede="Everyone you have written to, and what happened next. Replies that need you wait under “Waiting on you”."
      />
      <PageNotice error={params.error} notice={params.notice} />

      {/* One row of stages, each carrying its own count. A stage with nobody in
          it still shows, because "zero replied" is an answer and a missing tab
          is not. */}
      {/*
        `tabs`, which is what this row of filters is called everywhere else.

        Prospects and Meetings both build this pattern with `.tabs`; the inbox
        built the identical thing out of `.cluster`. One component written two
        ways means a fix reaches one of them — the tap-target floor for a phone
        landed on `.tabs` and left the inbox's chips at thirty pixels, on the
        screen a rep opens more than any other.
      */}
      <nav className="tabs" aria-label="Funnel stage">
        {stages.map((s) => (
          <Link
            key={s.key}
            href={stageHref(s.key)}
            className={`pill ${s.key === stage ? "accent" : ""}`}
            aria-current={s.key === stage ? "page" : undefined}
          >
            {s.label} · {counts[s.key] ?? 0}
          </Link>
        ))}
      </nav>

      {/* The lists stop reading at a limit, and used to stop silently: the
          counts above looked like totals when they were a window. */}
      {stage === "waiting" && heldCut ? (
        <p className="small muted">
          Showing the first {HELD_LIMIT} conversations waiting on you, oldest first. Deal with these
          and the rest appear.
        </p>
      ) : stage !== "waiting" && funnelCut ? (
        <p className="small muted">
          Showing the {FUNNEL_LIMIT} most recent invitations; the counts above cover those, not
          everyone ever invited.
        </p>
      ) : null}

      {stage === "waiting" && warmWaiting ? (
        <div id="auto-send" className="notice accent cluster between">
          <p className="small">
            {warmWaiting === 1 ? "1 reply" : `${warmWaiting} replies`} to somebody interested or asking{" "}
            {warmWaiting === 1 ? "has" : "have"} waited over a day. With auto-send on, a clear reply like these goes
            out {AUTO_SEND_WAIT_HOURS} hours after it starts waiting unless you step in first. Anything held for
            another reason still waits for you, and the replies already here still need you.
          </p>
          {canSwitchAutoSend ? (
            <form action={turnOnAutoSend}>
              <input type="hidden" name="back" value="/app/inbox" />
              <SubmitButton className="btn small" pendingLabel="Turning on…">
                Turn on auto-send after {AUTO_SEND_WAIT_HOURS} hours
              </SubmitButton>
            </form>
          ) : (
            <p className="small muted">Only an owner or admin can turn it on, on Profile, Replies.</p>
          )}
        </div>
      ) : null}

      {/* Acting on many at once: the boxes on each card belong to this form
          (`form="inbox-bulk"`), so one press approves, dismisses or marks
          handled every ticked conversation (`applyInboxBulk`). */}
      {stage === "waiting" && conversationIds.length > 1 ? (
        <form id="inbox-bulk" className="cluster" aria-label="Act on the ticked conversations">
          <span className="small muted">Ticked conversations:</span>
          <SubmitButton className="btn small" formAction={approveSelected} pendingLabel="Sending…">
            Approve and send
          </SubmitButton>
          <ConfirmButton
            className="btn small secondary"
            formAction={dismissSelected}
            confirmLabel="Discard their drafts"
            pendingLabel="Dismissing…"
          >
            Dismiss
          </ConfirmButton>
          <ConfirmButton
            className="btn small ghost"
            formAction={markSelectedHandled}
            confirmLabel="Take them off this list"
            pendingLabel="Saving…"
          >
            Mark handled
          </ConfirmButton>
        </form>
      ) : null}

      {stage === "waiting" ? (
        conversationIds.length === 0 ? (
          <Empty title="Nothing is waiting for you.">
            {autonomous
              ? "Reese answers on its own, so only a message it could not read with confidence, a prospect asking to speak to a person, or a booking that needs finishing by hand waits here. Use the stages above to see everyone you have written to."
              : "Anything Reese will not answer on its own (a price, a legal question, anything negative, or simply low confidence) is held here rather than guessed at. Use the stages above to see everyone you have written to."}
          </Empty>
        ) : (
          /*
            A messaging screen, the shape every LinkedIn user already knows:
            conversations down the left, the open one on the right with its
            composer at the foot. Every held conversation is in the list
            (rule 10), each with the kind of hold it is (rule 50), so a booking
            to finish by hand never reads as a reply to write.
          */
          <div className="ib-split" data-open={params.c ? "thread" : "list"}>
            <aside className="ib-list" aria-label="Conversations waiting on you">
              <ul>
                {conversationIds.map((conversationId) => {
                  const hold = heldById.get(conversationId);
                  const person = prospectByConversation.get(conversationId);
                  const thread = (messages ?? []).filter((m) => m.conversation_id === conversationId);
                  const last = thread[thread.length - 1];
                  // Unread: the last word in the thread is theirs.
                  const theirTurn = last?.direction !== "outbound" && Boolean(last);
                  const kind = HOLD_KINDS[(hold?.needs_human_kind as string) ?? "reply"] ?? HOLD_KINDS.reply!;
                  const at = last?.created_at ?? hold?.last_message_at ?? null;
                  const name = nameOf(person as never);
                  return (
                    <li key={conversationId} className={`ib-item${conversationId === selectedId ? " is-active" : ""}`}>
                      {conversationIds.length > 1 ? (
                        <input
                          className="ib-check"
                          type="checkbox"
                          name="conversationId"
                          value={conversationId}
                          form="inbox-bulk"
                          aria-label={`Select the conversation with ${name}`}
                        />
                      ) : null}
                      <Link
                        className="ib-link"
                        href={`/app/inbox?c=${conversationId}`}
                        aria-current={conversationId === selectedId ? "true" : undefined}
                      >
                        <PersonAvatar name={name} size="md" />
                        <span className="ib-text">
                          <span className="ib-row">
                            <span className="ib-name">{name}</span>
                            {at ? (
                              <time className="ib-when" dateTime={isoAttr(at)} title={formatDateTime(at, timezone)}>
                                {formatDate(at, timezone)}
                              </time>
                            ) : null}
                          </span>
                          <span className="ib-snippet">
                            {last ? `${last.direction === "outbound" ? "You: " : ""}${last.body}` : "No messages recorded yet"}
                          </span>
                          <span className="ib-row">
                            <span className={`ib-kind is-${kind.key}`}>{kind.label}</span>
                            {theirTurn ? (
                              <span className="ib-unread">
                                <span className="ib-dot" aria-hidden="true" />
                                <span className="sr-only">Their message is unanswered</span>
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </aside>
        {(selectedId ? [selectedId] : []).map((conversationId) => {
          const hold = heldById.get(conversationId);
          const draft = draftByConversation.get(conversationId);
          const prospect = prospectByConversation.get(conversationId);
          const thread = (messages ?? []).filter((m) => m.conversation_id === conversationId);
          const questions = Array.isArray(draft?.unanswered_questions)
            ? (draft.unanswered_questions as string[])
            : [];
          const booking = hold?.needs_human_kind === "booking";
          // A follow-up held because the copy it is built from has not been
          // approved. Nothing to write here: the act that releases it is
          // approving a line on the Agents screen, so that is what it asks for.
          const copy = hold?.needs_human_kind === "copy";
          // The draft's age, or the last message's when there is no draft.
          const waited = waitingFor(draft?.created_at ?? hold?.last_message_at);
          // LinkedIn takes no reply here (migration 0068): no reply box, the
          // reason in words, and the one act that finishes it.
          const closed = unreplyableBy.get(conversationId) ?? null;

          return (
            <article key={conversationId} className="ib-pane">
              <header className="ib-pane-head">
                {/* Phone: the thread replaces the list, so it needs a way back. */}
                <Link className="ib-back small" href={stageHref("waiting")}>
                  ← All conversations
                </Link>
                <PersonHead
                  label={nameOf(prospect as never)}
                  name={
                    prospect?.linkedin_url ? (
                      <a href={profileHref(prospect.linkedin_url as string) ?? undefined} target="_blank" rel="noreferrer">
                        {nameOf(prospect as never)}
                      </a>
                    ) : undefined
                  }
                  headline={[prospect?.title, prospect?.company].filter(Boolean).join(" · ") || "—"}
                />
                <div className="ib-pane-chips">
                  {waited ? <span className={`pill ${waited.tone}`}>{waited.label}</span> : null}
                  {hold?.needs_human_reason && !closed ? (
                    <span className={`pill ${booking ? "danger" : "warning"}`}>{hold.needs_human_reason}</span>
                  ) : null}
                  {closed ? <span className="pill plain">Cannot be answered on LinkedIn</span> : null}
                  {draft?.proposes_meeting ? <span className="pill accent">Proposes a meeting</span> : null}
                  {/* The owner asked for a waiting reply to go on its own (Profile, Replies). */}
                  {draft?.auto_send_at ? (
                    <span className="pill accent">{autoSendLabel(draft.auto_send_at as string)}</span>
                  ) : null}
                </div>
              </header>

              {/*
                Rule 10 says a conversation can be flagged with nothing in it,
                and this is what that looked like: an empty sunken box above
                the reply field, on the screen a rep works all day. A box
                around nothing reads as a thread that failed to load — so when
                there is nothing to show, it says so instead of drawing one.
              */}
              {thread.length ? (
                // Focusable and named, so a keyboard can scroll a long thread
                // and a screen reader knows whose it is.
                <div
                  className="ib-thread inbox-thread"
                  tabIndex={0}
                  role="region"
                  aria-label={`Conversation with ${nameOf(prospect as never)}`}
                >
                  {thread.map((message, index) => (
                    <p key={index} className={`small inbox-bubble ${message.direction === "outbound" ? "is-out" : "is-in"}`}>
                      <span className="inbox-bubble-who">{message.direction === "outbound" ? "You" : "Them"}</span>
                      <span className="sr-only">: </span>
                      {message.body}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="small subtle">
                  No messages have been recorded on this conversation yet.
                </p>
              )}

              {questions.length ? (
                <div className="notice warning">
                  The agent could not answer: {questions.join("; ")}
                </div>
              ) : null}

              {closed && !booking ? (
                <>
                  <p className="small">{closed}</p>
                  <form action={markSelectedHandled}>
                    <input type="hidden" name="conversationId" value={conversationId} />
                    <SubmitButton className="btn small secondary" pendingLabel="Saving…">
                      Mark handled
                    </SubmitButton>
                  </form>
                </>
              ) : booking ? (
                <>
                  <p className="small">
                    They accepted a time and it could not be booked automatically, so this meeting is on
                    nobody&apos;s calendar. Put it on yours, or offer them another time, then mark it done.
                  </p>
                  <form action={markBooked}>
                    <input type="hidden" name="conversationId" value={conversationId} />
                    <SubmitButton pendingLabel="Saving…">I have booked it</SubmitButton>
                  </form>
                </>
              ) : copy && !draft ? (
                <>
                  <p className="small">
                    Approve a pitch to send the next follow-up. It is written around your approved offer,
                    and none is approved yet, so it is waiting rather than going out half-written. Its
                    schedule is unchanged: approving one sends it.
                  </p>
                  <div className="cluster">
                    <Link className="btn" href="/app/agents">
                      Approve a pitch
                    </Link>
                    <form action={dismissCopyHold}>
                      <input type="hidden" name="conversationId" value={conversationId} />
                      <SubmitButton className="btn secondary small" pendingLabel="Dismissing…">
                        Dismiss
                      </SubmitButton>
                    </form>
                  </div>
                </>
              ) : draft ? (
                // One row under the reply: Send, and the way out on the right.
                // Two forms stacked put a full-width outlined button under
                // Send, which read as a second, equal choice.
                <div className="inbox-reply">
                  <form action={approveDraft}>
                    <input type="hidden" name="draftId" value={draft.id} />
                    <label className="field">
                      <span>Reply</span>
                      <textarea name="body" rows={4} defaultValue={draft.body} required />
                    </label>
                    {/* Disabled while it runs: a second press here is a second
                        LinkedIn message to a real person. */}
                    <SubmitButton pendingLabel="Sending…">Send</SubmitButton>
                  </form>
                  <form action={dismissDraft}>
                    <input type="hidden" name="draftId" value={draft.id} />
                    <input type="hidden" name="conversationId" value={conversationId} />
                    {/* Two presses: this throws the draft away and takes the
                        conversation off this list, and neither comes back. */}
                    <ConfirmButton
                      className="btn ghost"
                      confirmLabel="Discard the draft"
                      pendingLabel="Discarding…"
                    >
                      I&rsquo;ll answer on LinkedIn
                    </ConfirmButton>
                  </form>
                </div>
              ) : (
                <>
                  <p className="small muted">
                    The agent did not write a reply for this one. Yours goes out through the same
                    account and the same daily limits.
                  </p>
                  <div className="inbox-reply">
                  <form action={sendManualReply}>
                    <input type="hidden" name="conversationId" value={conversationId} />
                    <label className="field">
                      <span>Your reply</span>
                      <textarea name="body" rows={4} required />
                    </label>
                    <SubmitButton pendingLabel="Sending…">Send</SubmitButton>
                  </form>
                  <form action={dismissDraft}>
                    <input type="hidden" name="conversationId" value={conversationId} />
                    <ConfirmButton
                      className="btn ghost"
                      confirmLabel="Take it off this list"
                      pendingLabel="Dismissing…"
                    >
                      I&rsquo;ll answer on LinkedIn
                    </ConfirmButton>
                  </form>
                  </div>
                </>
              )}
            </article>
          );
        })}
          </div>
        )
      ) : listed.length === 0 ? (
        <Empty title={`Nobody is at “${STAGES.find((s) => s.key === stage)?.label}” yet.`}>
          This is history, not a queue. Nothing here needs a decision from you.
        </Empty>
      ) : (
        <ul className="ib-people">
          {listed.map((row) => {
            const p = prospectById.get(row.prospect_id);
            const when = whenOf(row);
            const name = nameOf(p as never);
            const ended = ["closed", "failed", "opted_out", "negative"].includes(row.status);
            return (
              <li key={row.id} className="ib-person">
                <PersonHead
                  label={name}
                  name={
                    p?.linkedin_url ? (
                      <a href={profileHref(p.linkedin_url as string) ?? undefined} target="_blank" rel="noreferrer">
                        {name}
                      </a>
                    ) : undefined
                  }
                  headline={[p?.title as string | null, p?.company as string | null].filter(Boolean).join(" · ") || "—"}
                />
                <span className="ib-person-stage">
                  <span className={`pill ${stageOf(row) === "booked" ? "positive" : stageOf(row) === "replied" ? "accent" : "plain"}`}>
                    {STAGES.find((s) => s.key === stageOf(row))?.label ?? label(row.status)}
                  </span>
                  {/* Where they got to, and that it has since ended. */}
                  {ended ? <span className="tiny subtle">{label(row.status)}</span> : null}
                </span>
                <span className="ib-person-when small subtle">
                  {when ? (
                    <time dateTime={isoAttr(when)} title={formatDateTime(when, timezone)}>
                      {formatDate(when, timezone)}
                    </time>
                  ) : (
                    "Not yet"
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/** When a waiting reply goes out on its own, said plainly. */
function autoSendLabel(at: string): string {
  const ms = Date.parse(at) - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return "Sending on its own now";
  const minutes = Math.round(ms / 60_000);
  return minutes < 60
    ? `Sends on its own in ${minutes} min`
    : `Sends on its own in ${Math.round(minutes / 60)} h`;
}
