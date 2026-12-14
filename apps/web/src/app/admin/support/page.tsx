import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SUPPORT_CATEGORY_LABEL, type SupportCategory } from "@le/shared";
import { createClient } from "@/lib/supabase-server";
import { requirePlatformAdmin, ago, when, hiddenWorkspaces, shown } from "@/lib/admin";
import { isoAttr } from "@/lib/format";
import { errorQuery, noticeQuery } from "@/lib/worker";
import { PageHeader, Section, Empty } from "@/components/page";
import { PageNotice, type NoticeParams } from "@/components/page-notice";
import { SubmitButton } from "@/components/submit-button";
import { Kpi } from "@/components/charts";
import { ControlButton } from "@/components/admin-control";
import { describeTicketContext } from "@/lib/support";

export const dynamic = "force-dynamic";

/**
 * Answering goes through a definer function, not an update: RLS cannot restrict
 * columns, and the customer's own account of what went wrong is the one field
 * in the row that must survive being replied to.
 */
async function answerTicket(formData: FormData) {
  "use server";
  await requirePlatformAdmin();
  const ticketId = String(formData.get("ticketId") ?? "");
  const answer = String(formData.get("answer") ?? "").trim();
  const status = String(formData.get("status") ?? "answered");
  if (!ticketId || !answer) {
    redirect(errorQuery("/admin/support", "An answer with no words in it is not an answer."));
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("answer_support_ticket", {
    p_ticket_id: ticketId,
    p_answer: answer,
    p_status: status,
  });
  if (error) {
    // Said rather than swallowed: a reply that silently did not save is a
    // customer waiting on an answer that was written and never sent.
    redirect(errorQuery("/admin/support", `That did not save: ${error.message}`));
  }

  revalidatePath("/admin/support");
  redirect(noticeQuery("/admin/support", "Answered. It is on their Support page now."));
}

function categoryLabel(category: string | null): string | null {
  return category && category in SUPPORT_CATEGORY_LABEL ? SUPPORT_CATEGORY_LABEL[category as SupportCategory] : null;
}

/**
 * The support queue.
 *
 * Every ticket is read by the assistant within minutes of being raised. When it
 * is sure, the question is a how-to and autopilot is on, the answer goes
 * straight to the customer; otherwise its answer waits here, prefilled, with the
 * reason it was held. So the list below is only what genuinely needs a person,
 * and an operator's job is to read a draft rather than write from nothing.
 */
export default async function AdminSupportPage({ searchParams }: { searchParams: NoticeParams }) {
  const params = await searchParams;
  await requirePlatformAdmin();
  const supabase = await createClient();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();

  const columns =
    "id, workspace_id, raised_by, subject, body, status, answer, answered_by, answered_at, context, created_at, category, drafted_at, reopened_at, followup";
  /*
   * Open tickets are read on their own and in full. They were cut from the
   * newest hundred of every ticket, so once a hundred newer ones existed an
   * old unanswered ticket fell off the queue and off this screen, which is
   * precisely how a ticket waits four days. The answered list is history and
   * keeps its limit.
   */
  const [{ data: workspaces }, { data: allOpen }, { data: allTickets }, { data: settings }, { data: users }, hidden] =
    await Promise.all([
      supabase.from("workspaces").select("id, name"),
      supabase.from("support_tickets").select(columns).eq("status", "open").order("created_at", { ascending: true }),
      supabase.from("support_tickets").select(columns).order("created_at", { ascending: false }).limit(100),
      supabase.from("platform_settings").select("support_autopilot").maybeSingle(),
      supabase.rpc("platform_users"),
      hiddenWorkspaces(),
    ]);
  const openRows = shown(allOpen, hidden);
  const tickets = shown(allTickets, hidden);
  /*
   * The assistant's drafts live in their own table (migration 0044), readable
   * only by a platform admin: on the ticket they were a column every customer
   * could read off their own row. Fetched for the open tickets and matched by
   * id, never embedded.
   */
  const openIds = (openRows ?? []).map((t) => t.id);
  const { data: draftRows } = openIds.length
    ? await supabase
        .from("support_ticket_drafts")
        .select("ticket_id, draft_answer, draft_confidence, draft_reason")
        .in("ticket_id", openIds)
    : { data: [] };
  const drafts = new Map((draftRows ?? []).map((d) => [d.ticket_id, d]));

  const names = new Map((workspaces ?? []).map((w) => [w.id, w.name]));
  const who = new Map((users ?? []).map((u) => [u.user_id, u.full_name ? `${u.full_name} · ${u.email}` : u.email]));
  const autopilot = settings?.support_autopilot !== false;

  const open = openRows ?? [];
  const closed = (tickets ?? []).filter((t) => t.status !== "open");
  // The same reading as the sidebar's count: an open ticket the assistant has
  // drafted and held. One it has not looked at yet is open, not waiting on you.
  const held = open.filter((t) => t.drafted_at).length;
  const thisWeek = (tickets ?? []).filter((t) => t.created_at >= weekAgo);
  const byAssistant = thisWeek.filter((t) => t.answered_by === "agent").length;
  const byYou = thisWeek.filter((t) => t.answered_by === "operator").length;
  const reopened = thisWeek.filter((t) => t.reopened_at).length;

  return (
    <>
      <PageHeader
        title="Support"
        lede="The assistant reads every ticket first. What it answered is below; what it was not sure about waits here with its draft."
        actions={<ControlButton op="support-sweep" back="/admin/support" label="Ask the assistant now" pendingLabel="Answering…" />}
      />
      <PageNotice error={params.error} notice={params.notice} stay />

      <Section title="The queue, and this week">
        <div className="kpi-row">
          <Kpi
            label="Waiting for you"
            value={String(held)}
            tone={held ? "warning" : "neutral"}
            note={`${open.length} open in total`}
          />
          <Kpi label="Answered by the assistant" value={String(byAssistant)} />
          <Kpi label="Answered by you" value={String(byYou)} />
          <Kpi label="Said it did not help" value={String(reopened)} note="reopened with Still stuck" />
          <Kpi
            label="Autopilot"
            value={autopilot ? "On" : "Off"}
            note={<Link href="/admin/settings">{autopilot ? "confident answers are sent" : "every answer waits for you"}</Link>}
          />
        </div>
      </Section>

      <Section title="Open" description="Each one carries what the product believed when it was raised.">
        {!open.length ? (
          <Empty title="Nothing waiting.">Every ticket has an answer.</Empty>
        ) : (
          <div className="stack-3">
            {open.map((ticket) => {
              const category = categoryLabel(ticket.category);
              const heldDraft = drafts.get(ticket.id);
              const draftAnswer = heldDraft?.draft_answer ?? null;
              const draftConfidence = heldDraft?.draft_confidence ?? null;
              return (
                <article key={ticket.id} className="card">
                  <div className="between">
                    <strong>{ticket.subject}</strong>
                    <span className="cluster">
                      {category ? <span className="pill tiny plain">{category}</span> : null}
                      {ticket.reopened_at ? <span className="pill tiny danger">still stuck</span> : null}
                      <span className="tiny subtle">{ago(ticket.created_at)}</span>
                    </span>
                  </div>
                  <p className="tiny subtle">
                    <Link href={`/admin/workspaces/${ticket.workspace_id}`}>{names.get(ticket.workspace_id) ?? "—"}</Link>
                    {ticket.raised_by ? ` · ${who.get(ticket.raised_by) ?? ""}` : ""}
                  </p>
                  <p className="small prewrap">{ticket.body}</p>
                  {ticket.reopened_at ? (
                    <div className="panel stack-1">
                      <p className="tiny subtle">We answered:</p>
                      <p className="small muted prewrap">{ticket.answer ?? "—"}</p>
                      <p className="tiny subtle">They said it did not help, {ago(ticket.reopened_at)}:</p>
                      <p className="small prewrap">{ticket.followup}</p>
                    </div>
                  ) : null}
                  <ul className="tiny subtle inline-list">
                    {describeTicketContext(ticket.context).map((fact) => (
                      <li key={fact}>{fact}</li>
                    ))}
                  </ul>

                  {ticket.drafted_at ? (
                    <p className="small">
                      <span className="pill tiny warning">held</span>{" "}
                      <span className="muted">
                        {heldDraft?.draft_reason ?? "The assistant held this for you."}
                        {draftConfidence !== null ? ` Confidence ${Math.round(draftConfidence * 100)}%.` : ""}
                      </span>
                    </p>
                  ) : (
                    <p className="small muted">The assistant has not looked at this one yet.</p>
                  )}

                  <form action={answerTicket} className="stack-2">
                    <input type="hidden" name="ticketId" value={ticket.id} />
                    <label className="field">
                      <span className="tiny">{draftAnswer ? "The assistant's draft — edit it or send it as it is" : "Answer"}</span>
                      <textarea
                        name="answer"
                        rows={draftAnswer ? 7 : 3}
                        defaultValue={draftAnswer ?? ""}
                        placeholder="What you found and what you did."
                      />
                    </label>
                    <div className="row">
                      <label className="field">
                        <span className="tiny">Then</span>
                        <select name="status" defaultValue="answered">
                          <option value="answered">mark answered</option>
                          <option value="closed">close it</option>
                        </select>
                      </label>
                      <SubmitButton pendingLabel="Sending…">Send answer</SubmitButton>
                    </div>
                  </form>
                  <div className="cluster">
                    <ControlButton
                      op="support-redraft"
                      fields={{ ticketId: ticket.id }}
                      back="/admin/support"
                      label={ticket.drafted_at ? "Draft again" : "Ask the assistant"}
                      pendingLabel="Drafting…"
                      tone="ghost"
                      // A new draft replaces the one in the box above, and
                      // whatever was typed into it, when the page comes back.
                      confirm={ticket.drafted_at ? "Replace your edits with a new draft" : undefined}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Section>

      {closed.length ? (
        <Section title="Answered">
          <div className="table-scroll card-rows">
            <table>
              <thead>
                <tr>
                  <th>Raised</th>
                  <th>Workspace</th>
                  <th>Subject</th>
                  <th>Answer</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {closed.map((t) => (
                  <tr key={t.id}>
                    <td data-label="Raised" className="small subtle">
                      <time dateTime={isoAttr(t.created_at)}>{when(t.created_at)}</time>
                    </td>
                    <td data-label="Workspace">
                      <Link href={`/admin/workspaces/${t.workspace_id}`}>{names.get(t.workspace_id) ?? "—"}</Link>
                    </td>
                    <td data-label="Subject" className="small">
                      {t.subject}
                      {categoryLabel(t.category) ? <p className="tiny subtle">{categoryLabel(t.category)}</p> : null}
                    </td>
                    <td data-label="Answer" className="small muted">{t.answer ?? "—"}</td>
                    <td data-label="By">
                      <span className={`pill tiny ${t.answered_by === "agent" ? "plain" : "positive"}`}>
                        {t.answered_by === "agent" ? "assistant" : t.answered_by === "operator" ? "you" : t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      ) : null}
    </>
  );
}
