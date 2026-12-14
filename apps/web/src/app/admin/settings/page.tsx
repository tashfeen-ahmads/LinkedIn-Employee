import Link from "next/link";
import { BOOT_BEAT } from "@le/shared";
import { createClient } from "@/lib/supabase-server";
import { requirePlatformAdmin, ago, when } from "@/lib/admin";
import { PageHeader, Section } from "@/components/page";
import { PageNotice, type NoticeParams } from "@/components/page-notice";
import { SubmitButton } from "@/components/submit-button";
import { ControlButton } from "@/components/admin-control";
import { adminControl } from "../actions";

export const dynamic = "force-dynamic";

/** The worker refuses a longer reason (admin-control.ts). */
const OUTREACH_PAUSE_REASON_MAX = 300;

/**
 * The platform's switches.
 *
 * Two of them, and both are things an operator used to do in SQL: stopping
 * every account sending at once, and deciding whether the support assistant
 * may answer customers by itself.
 */
export default async function AdminSettingsPage({ searchParams }: { searchParams: NoticeParams }) {
  const params = await searchParams;
  await requirePlatformAdmin();
  const supabase = await createClient();

  const [{ data: settings, error: settingsError }, { data: users }, { data: boot }, { data: hiddenRows, error: hiddenError }] = await Promise.all([
    supabase
      .from("platform_settings")
      .select("outreach_paused_at, outreach_paused_reason, outreach_paused_by, support_autopilot, updated_at")
      .maybeSingle(),
    supabase.rpc("platform_users"),
    supabase.from("worker_heartbeats").select("beat_at, detail").eq("name", BOOT_BEAT).maybeSingle(),
    supabase.from("workspaces").select("id, name, created_at").eq("console_hidden", true).order("name"),
  ]);

  const admins = (users ?? []).filter((u) => u.is_admin);
  const pausedBy = settings?.outreach_paused_by
    ? (users ?? []).find((u) => u.user_id === settings.outreach_paused_by)
    : null;
  const bootDetail = (boot?.detail ?? {}) as { commit?: string | null; nodeEnv?: string | null };
  const autopilot = settings?.support_autopilot !== false;

  return (
    <>
      <PageHeader title="Settings" lede="Switches that apply to every workspace on the platform." />
      <PageNotice error={params.error} notice={params.notice} stay />

      {/* Rule 59: a settings row that cannot be read counts as paused on the
          send path. This screen said "Sending" over the same failure, which is
          the two readings disagreeing about the one switch that matters. */}
      {settingsError ? (
        <div className="notice danger" role="status">
          <p>
            <strong>The platform settings could not be read.</strong> The switches below may not
            be what is in force. If the worker cannot read them either, it treats outreach as
            paused until it can.
          </p>
        </div>
      ) : null}

      <Section
        title="Outreach"
        description="The kill switch. While it is on, every invitation, profile view and follow-up on every account waits — nothing is failed or dropped, and resuming picks the queue up where it stood. Replies a person approved still go."
      >
        {settings?.outreach_paused_at ? (
          <div className="card">
            <p>
              <span className="pill danger">Paused</span>{" "}
              <span className="small">
                since {when(settings.outreach_paused_at)} ({ago(settings.outreach_paused_at)})
                {pausedBy ? ` by ${pausedBy.full_name ?? pausedBy.email}` : ""}
              </span>
            </p>
            <p className="small muted">Reason: {settings.outreach_paused_reason ?? "none given"}</p>
            <p className="tiny subtle">Customers see only that sending is paused for a short while; the reason stays here.</p>
            <ControlButton
              op="outreach-resume"
              back="/admin/settings"
              label="Resume all outreach"
              tone="primary"
              confirm="Resume every account's outreach"
              pendingLabel="Resuming…"
            />
          </div>
        ) : (
          <form action={adminControl} className="card">
            <input type="hidden" name="op" value="outreach-pause" />
            <input type="hidden" name="back" value="/admin/settings" />
            <p>
              <span className="pill positive">Sending</span> <span className="small muted">Every account sends on its own schedule.</span>
            </p>
            <label className="field">
              <span>Why are you pausing? (only operators see this)</span>
              <input
                type="text"
                name="reason"
                required
                minLength={3}
                maxLength={OUTREACH_PAUSE_REASON_MAX}
                placeholder="LinkedIn is restricting accounts this morning; holding until it settles."
              />
            </label>
            <SubmitButton className="btn danger" pendingLabel="Pausing…">
              Pause all outreach
            </SubmitButton>
          </form>
        )}
      </Section>

      <Section
        title="Support autopilot"
        description="When on, the assistant sends an answer itself if it is sure, the question is a how-to, the ticket is under two days old and the answer names nothing internal. Bugs, billing, feature requests and anybody who said the last answer did not help always wait for a person. When off, every answer is drafted and waits for you."
      >
        <div className="card">
          <p>
            <span className={`pill ${autopilot ? "positive" : "plain"}`}>{autopilot ? "On" : "Off"}</span>
          </p>
          <ControlButton
            op="support-autopilot"
            fields={{ on: autopilot ? "false" : "true" }}
            back="/admin/settings"
            label={autopilot ? "Turn autopilot off" : "Turn autopilot on"}
          />
        </div>
      </Section>

      <Section
        title="Admins"
        description={`${admins.length} ${admins.length === 1 ? "person has" : "people have"} access to this console. Owners add, change and remove admins on the Admins page.`}
      >
        <div>
          <Link className="btn small secondary" href="/admin/team">
            Manage admins
          </Link>
        </div>
      </Section>

      <Section
        title="Hidden from the console"
        description="Workspaces an owner took out of every list here, such as the team's own test accounts. They keep working as normal."
      >
        {hiddenError ? (
          <p className="small warning-text">This list could not be read.</p>
        ) : !hiddenRows?.length ? (
          <p className="small muted">None. An owner can hide one from its page under Workspaces.</p>
        ) : (
          <ul className="stack-2">
            {hiddenRows.map((w) => (
              <li key={w.id} className="form-row">
                <Link href={`/admin/workspaces/${w.id}`}>{w.name}</Link>
                <ControlButton
                  op="workspace-console-hidden"
                  fields={{ workspaceId: w.id, on: "false" }}
                  back="/admin/settings"
                  label="Show again"
                  tone="ghost"
                  pendingLabel="Saving…"
                />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Deployment">
        <div className="table-scroll card-rows">
          <table>
            <tbody>
              <tr>
                <th scope="row">Worker build</th>
                <td className="mono small">{bootDetail.commit?.slice(0, 12) ?? "unknown"}</td>
              </tr>
              <tr>
                <th scope="row">Worker started</th>
                <td className="small">{when(boot?.beat_at)}</td>
              </tr>
              <tr>
                <th scope="row">Settings last changed</th>
                <td className="small">{when(settings?.updated_at)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
