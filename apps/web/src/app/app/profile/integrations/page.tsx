import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/workspace";
import { createClient } from "@/lib/supabase-server";
import { callWorker, errorQuery, noticeQuery } from "@/lib/worker";
import { readWorkspaceEntitlement } from "@/lib/entitlement";
import {
  INTEGRATION_COLUMNS,
  integrationCards,
  mayManageCrm,
  readConfiguredIntegrations,
  type IntegrationCard,
} from "@/lib/integrations";
import { formatDateTime } from "@/lib/format";
import { integrationCallbackError, integrationInfo } from "@le/shared";
import { PageNotice } from "@/components/page-notice";
import { Section } from "@/components/page";
import { SubmitButton } from "@/components/submit-button";
import { PROFILE_SECTIONS } from "../sections";

const HERE = PROFILE_SECTIONS.integrations;

/**
 * Starts a provider's consent through the worker's own route (rule 73).
 *
 * The worker has had `/auth/<provider>/link` for all four since the first
 * month; nothing called it, so `integrations` held no row on any deployment
 * while the pricing page sold CRM sync. The provider comes from the form, so it
 * is checked against the list here, and the worker checks membership and
 * whether it can finish this provider before handing back a URL.
 */
async function connectIntegration(formData: FormData) {
  "use server";
  const session = await requireSession();
  const info = integrationInfo(String(formData.get("provider") ?? ""));
  if (!info) redirect(errorQuery(HERE, "Choose one of the connections on this page."));
  if (info.category === "crm") {
    if (!mayManageCrm(session.role)) {
      redirect(errorQuery(HERE, "Only an owner or admin can connect the team's CRM."));
    }
    const supabase = await createClient();
    const entitlement = await readWorkspaceEntitlement(supabase, session.workspaceId);
    if (entitlement && !entitlement.features.crmSync) {
      redirect(errorQuery(HERE, "CRM sync is part of Nora Autopilot. Choose Autopilot on Billing to connect one."));
    }
  }
  const result = await callWorker<{ url?: string }>(`/auth/${info.provider}/link`, {
    workspaceId: session.workspaceId,
    userId: session.userId,
  });
  if (!result.ok) {
    redirect(
      errorQuery(
        HERE,
        /not configured/i.test(result.error)
          ? `${info.label} is not available on Nora yet.`
          : `${info.label} could not be started just now. Please try again.`,
      ),
    );
  }
  if (!result.data?.url) redirect(errorQuery(HERE, `${info.label} did not return a sign-in link. Please try again.`));
  redirect(result.data.url);
}

/**
 * Removes a connection. A calendar is the person's own row, a CRM the team's
 * and only for an owner or admin, and every delete is checked by the rows it
 * removed so "Disconnected" is never said over a row still there.
 */
async function disconnectIntegration(formData: FormData) {
  "use server";
  const session = await requireSession();
  const info = integrationInfo(String(formData.get("provider") ?? ""));
  if (!info) redirect(errorQuery(HERE, "Choose one of the connections on this page."));
  if (info.category === "crm" && !mayManageCrm(session.role)) {
    redirect(errorQuery(HERE, "Only an owner or admin can disconnect the team's CRM."));
  }
  const supabase = await createClient();
  let query = supabase.from("integrations").delete().eq("workspace_id", session.workspaceId).eq("kind", info.kind);
  query = info.category === "calendar" ? query.eq("user_id", session.userId) : query.is("user_id", null);
  const { data: removed, error } = await query.select("id");
  if (error || !removed?.length) redirect(errorQuery(HERE, `${info.label} could not be disconnected just now. Try again.`));

  revalidatePath("/app/profile", "layout");
  redirect(
    noticeQuery(
      HERE,
      info.category === "calendar"
        ? `Disconnected. Nora offers times from your own calendar here again.`
        : `Disconnected. Nothing new goes to ${info.label}; what is already there stays.`,
    ),
  );
}

export default async function IntegrationsSectionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string; calendar?: string; crm?: string }>;
}) {
  const params = await searchParams;
  const session = await requireSession();
  const supabase = await createClient();

  const [{ data: rows, error: rowsError }, configured, entitlement, { data: feed }, contacts, meetingsSynced] =
    await Promise.all([
      supabase.from("integrations").select(INTEGRATION_COLUMNS).eq("workspace_id", session.workspaceId),
      readConfiguredIntegrations(supabase),
      readWorkspaceEntitlement(supabase, session.workspaceId),
      supabase
        .from("calendar_feeds")
        .select("url_host, status, last_synced_at")
        .eq("workspace_id", session.workspaceId)
        .eq("user_id", session.userId)
        .maybeSingle(),
      supabase
        .from("prospects")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", session.workspaceId)
        .not("crm_contact_id", "is", null),
      supabase
        .from("meetings")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", session.workspaceId)
        .not("crm_event_id", "is", null),
    ]);

  const cards = integrationCards((rows ?? []) as never, session.userId, configured);
  const calendars = cards.filter((c) => c.info.category === "calendar");
  const crms = cards.filter((c) => c.info.category === "crm");
  const connectedCalendar = calendars.find((c) => c.id);
  const crmOnPlan = entitlement ? entitlement.features.crmSync : true;
  const manageCrm = mayManageCrm(session.role);
  const anyCrm = crms.some((c) => c.id);
  const lastCrmSync = crms
    .map((c) => c.lastSyncedAt)
    .filter((v): v is string => Boolean(v))
    .sort()
    .pop();

  // The callback's codes are said in words written here (`integrationCallbackError`),
  // never echoed from the address bar.
  const error = integrationCallbackError(params.error) ?? params.error;
  const notice =
    params.calendar === "connected"
      ? "Calendar connected. Nora now checks it before offering any time."
      : params.crm === "connected"
        ? "CRM connected. New contacts, messages and meetings go to it from now on."
        : params.notice;

  return (
    <>
      <PageNotice error={error} notice={notice} />
      {rowsError ? (
        <div className="notice warning">
          <p className="small">Your connections could not be read just now, so this page may be out of date. Reload to try again.</p>
        </div>
      ) : null}

      <Section
        id="calendar"
        title="Calendar"
        description="Where Nora checks that you are free before it offers anybody a time."
      >
        <div className="stack-3">
          <article className="card profile-card">
            <div className="between">
              <h3>Nora&apos;s calendar</h3>
              <span className={`pill tiny ${connectedCalendar ? "plain" : "positive"}`}>
                {connectedCalendar ? "Also used" : "In use"}
              </span>
            </div>
            <p className="small muted prose">
              {connectedCalendar
                ? "The meetings Nora books and the time you block out still count as busy, on top of your connected calendar."
                : feed?.status === "ok"
                  ? `Knows the meetings Nora books, the time you block out, and your published calendar from ${feed.url_host}.`
                  : "Knows the meetings Nora books and the time you block out, and nothing else. Connect your own calendar so a prospect is never offered a time you are already busy."}
            </p>
            <p className="small">
              <Link href="/app/meetings?tab=availability">Meeting hours and blocked time</Link>
            </p>
          </article>

          {calendars.map((card) => (
            <IntegrationCardView
              key={card.info.provider}
              card={card}
              canManage
              connectAction={connectIntegration}
              disconnectAction={disconnectIntegration}
            />
          ))}

          <article className="card profile-card">
            <div className="between">
              <h3>Published calendar address</h3>
              <span className={`pill tiny ${feed ? (feed.status === "ok" ? "positive" : "danger") : "plain"}`}>
                {feed ? (feed.status === "ok" ? "Connected" : "Not being read") : "Not connected"}
              </span>
            </div>
            <p className="small muted prose">
              {feed
                ? feed.status === "ok"
                  ? `Read from ${feed.url_host}${feed.last_synced_at ? `, last on ${formatDateTime(feed.last_synced_at)}` : ""}. No sign-in needed.`
                  : "The last read failed. The busy times from the read before are still avoided, but nothing you added since is. Paste the address again."
                : "Works with Google Calendar and Outlook with no sign-in: paste the secret address your calendar publishes and Nora reads when you are busy."}
            </p>
            <p className="small">
              <Link href="/app/meetings?tab=availability">{feed ? "Manage the address" : "Add the address"}</Link>
            </p>
          </article>
        </div>
      </Section>

      <Section
        id="crm"
        title="CRM"
        description="The people Nora talks to and the meetings they book, kept in the CRM your team already uses."
      >
        {!crmOnPlan ? (
          <div className="notice accent">
            <p className="small">
              CRM sync is part of Nora Autopilot. On your current plan nothing is sent to a CRM.{" "}
              <Link href={PROFILE_SECTIONS.billing}>See plans</Link>
            </p>
          </div>
        ) : null}
        {crmOnPlan && !manageCrm ? (
          <p className="small muted">Only an owner or admin can connect or disconnect the team&apos;s CRM.</p>
        ) : null}

        <div className="stack-3">
          {crms.map((card) => (
            <IntegrationCardView
              key={card.info.provider}
              card={card}
              canManage={manageCrm && crmOnPlan}
              connectAction={connectIntegration}
              disconnectAction={disconnectIntegration}
            />
          ))}
        </div>

        <article className="card profile-card">
          <h3>What goes to your CRM</h3>
          <dl className="profile-facts">
            <div>
              <dt>Contacts</dt>
              <dd>
                Everybody Nora writes to or hears from{anyCrm ? ` · ${contacts.count ?? 0} so far` : ""}
              </dd>
            </div>
            <div>
              <dt>Messages</dt>
              <dd>Every message sent and received, logged on the contact</dd>
            </div>
            <div>
              <dt>Meetings</dt>
              <dd>
                Every meeting booked here, with its time{anyCrm ? ` · ${meetingsSynced.count ?? 0} so far` : ""}
              </dd>
            </div>
            <div>
              <dt>Last update</dt>
              <dd>{anyCrm ? (lastCrmSync ? formatDateTime(lastCrmSync) : "Nothing sent yet") : "Not connected"}</dd>
            </div>
          </dl>
          <p className="tiny subtle prose">
            Nora only adds to your CRM. It never deletes or overwrites a record somebody on your team wrote, and a CRM
            that is down never stops a message going out.
          </p>
        </article>
      </Section>
    </>
  );
}

function IntegrationCardView({
  card,
  canManage,
  connectAction,
  disconnectAction,
}: {
  card: IntegrationCard;
  canManage: boolean;
  connectAction: (formData: FormData) => Promise<void>;
  disconnectAction: (formData: FormData) => Promise<void>;
}) {
  const { info, reading } = card;
  const pill =
    reading.state === "connected"
      ? { tone: "positive", text: "Connected" }
      : reading.state === "failing"
        ? { tone: "danger", text: "Not working" }
        : reading.state === "unavailable"
          ? { tone: "plain", text: "Coming soon" }
          : { tone: "plain", text: "Not connected" };
  return (
    <article className="card profile-card" aria-label={info.label}>
      <div className="between">
        <h3>{info.label}</h3>
        <span className={`pill tiny ${pill.tone}`}>{pill.text}</span>
      </div>
      <p className="small muted prose">{reading.words}</p>
      {canManage ? (
        <div className="cluster">
          {reading.connectable ? (
            <form action={connectAction}>
              <input type="hidden" name="provider" value={info.provider} />
              <SubmitButton pendingLabel="Opening…">
                {reading.state === "failing" ? "Connect again" : `Connect ${info.label}`}
              </SubmitButton>
            </form>
          ) : null}
          {card.id ? (
            <form action={disconnectAction}>
              <input type="hidden" name="provider" value={info.provider} />
              <button className="btn ghost small" type="submit">
                Disconnect
              </button>
            </form>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
