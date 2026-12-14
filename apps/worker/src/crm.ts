import {
  CrmError,
  HubSpotProvider,
  MockCrmProvider,
  SalesforceProvider,
  WebhookProvider,
  refreshHubSpotToken,
  refreshSalesforceToken,
  type CrmProvider,
} from "@le/crm";
import { BRAND } from "@le/shared";
import type { Db } from "@le/db";
import type { Env } from "./config.js";
import { loadRefreshedCredential } from "./oauth-credentials.js";
import { workspaceFeatures } from "./billing.js";

export interface CrmBinding {
  provider: CrmProvider;
  accessToken: string;
  /** The row this connection is, so its last success and last refusal can be said on screen. */
  integrationId?: string;
  /** "HubSpot", "Salesforce": the customer's own CRM, named in the words stored for them. */
  label?: string;
}

/**
 * Resolves whichever CRM a workspace has connected, refreshing tokens as
 * needed. Returns null when none is connected: CRM sync is an enhancement, and
 * its absence must never block an outreach action.
 */
export async function resolveCrm(db: Db, env: Env, workspaceId: string): Promise<CrmBinding | null> {
  // CRM sync is an Autopilot feature. A plan without it syncs nothing, which
  // is the same answer as no CRM connected and blocks nothing.
  if (!(await workspaceFeatures(db, workspaceId)).crmSync) return null;
  if (env.CRM_PROVIDER === "mock") {
    return { provider: new MockCrmProvider(), accessToken: "mock" };
  }

  const { data: integrations } = await db
    .from("integrations")
    .select("id, kind, credentials_encrypted, config, status")
    .eq("workspace_id", workspaceId)
    .in("kind", ["hubspot", "salesforce", "webhook"])
    .eq("status", "active");

  // HubSpot then Salesforce then webhook: a workspace should not have two
  // CRMs writing the same activity twice, so the first connected one wins.
  const oauthCrms = [
    {
      kind: "hubspot" as const,
      label: "HubSpot",
      clientId: env.HUBSPOT_CLIENT_ID,
      clientSecret: env.HUBSPOT_CLIENT_SECRET,
      refresh: refreshHubSpotToken,
      build: () => new HubSpotProvider(),
    },
    {
      kind: "salesforce" as const,
      label: "Salesforce",
      clientId: env.SALESFORCE_CLIENT_ID,
      clientSecret: env.SALESFORCE_CLIENT_SECRET,
      refresh: (input: { refreshToken: string; clientId: string; clientSecret: string }) =>
        // A sandbox org authenticates against test.salesforce.com; omitting
        // this sends the refresh to production and fails a working connection.
        refreshSalesforceToken({ ...input, loginUrl: env.SALESFORCE_LOGIN_URL }),
      build: (tokens: { instanceUrl?: string }) =>
        new SalesforceProvider({ instanceUrl: tokens.instanceUrl ?? "" }),
    },
  ];

  for (const crm of oauthCrms) {
    const integration = integrations?.find((i) => i.kind === crm.kind);
    if (!integration?.credentials_encrypted || !env.CREDENTIALS_KEY) continue;
    if (!crm.clientId || !crm.clientSecret) continue;

    const tokens = await loadRefreshedCredential<{
      accessToken: string;
      refreshToken?: string;
      expiresAt: number;
      instanceUrl?: string;
    }>(db, {
      integrationId: integration.id,
      credentialsEncrypted: integration.credentials_encrypted,
      key: env.CREDENTIALS_KEY,
      refresh: (current) =>
        crm.refresh({
          refreshToken: current.refreshToken!,
          clientId: crm.clientId!,
          clientSecret: crm.clientSecret!,
        }) as never,
    });
    if (!tokens) continue;

    return {
      provider: crm.build(tokens),
      accessToken: tokens.accessToken,
      integrationId: integration.id,
      label: crm.label,
    };
  }

  const webhook = integrations?.find((i) => i.kind === "webhook");
  const config = webhook?.config as { url?: string; secret?: string } | null;
  if (config?.url) {
    return {
      provider: new WebhookProvider({ url: config.url, secret: config.secret }),
      accessToken: "",
      integrationId: webhook?.id,
      label: "your webhook",
    };
  }

  return null;
}

/**
 * Pushes a prospect and the message that just happened into the CRM.
 *
 * Every failure is swallowed after logging: a CRM outage must never fail the
 * job that sent a LinkedIn message, because retrying that job would message the
 * prospect twice.
 */
export async function syncConversationToCrm(
  db: Db,
  env: Env,
  input: {
    workspaceId: string;
    prospectId: string;
    body: string;
    direction: "outbound" | "inbound";
    authoredBy: "agent" | "human";
    occurredAt: string;
  },
): Promise<void> {
  let binding: CrmBinding | null = null;
  try {
    binding = await resolveCrm(db, env, input.workspaceId);
    if (!binding) return;

    const { data: prospect } = await db
      .from("prospects")
      .select("id, first_name, last_name, title, company, linkedin_url, crm_contact_id")
      .eq("id", input.prospectId)
      .single();
    if (!prospect) return;

    const contactId = await resolveContactId(db, binding, prospect);

    await binding.provider.logActivity({
      accessToken: binding.accessToken,
      activity: {
        contactId,
        occurredAt: input.occurredAt,
        direction: input.direction,
        authoredBy: input.authoredBy,
        body: input.body,
      },
    });
    await recordCrmSync(db, binding, null);
  } catch (error) {
    logCrmFailure("conversation", error);
    await recordCrmSync(db, binding, error);
  }
}

export async function syncMeetingToCrm(
  db: Db,
  env: Env,
  input: { workspaceId: string; meetingId: string },
): Promise<void> {
  let binding: CrmBinding | null = null;
  try {
    binding = await resolveCrm(db, env, input.workspaceId);
    if (!binding) return;

    const { data: meeting } = await db
      .from("meetings")
      .select("id, prospect_id, starts_at, ends_at, meeting_url")
      .eq("id", input.meetingId)
      .single();
    if (!meeting) return;

    const { data: prospect } = await db
      .from("prospects")
      .select("id, first_name, last_name, title, company, linkedin_url, crm_contact_id")
      .eq("id", meeting.prospect_id)
      .single();
    if (!prospect) return;

    const contactId = await resolveContactId(db, binding, prospect);

    const name = `${prospect.first_name ?? ""} ${prospect.last_name ?? ""}`.trim() || "LinkedIn contact";
    const crmEventId = await binding.provider.logMeeting({
      accessToken: binding.accessToken,
      meeting: {
        contactId,
        title: `Intro call with ${name}`,
        startsAt: meeting.starts_at,
        endsAt: meeting.ends_at,
        meetingUrl: meeting.meeting_url ?? undefined,
        notes: `Booked by the ${BRAND.name} reply agent.`,
      },
    });

    await db.from("meetings").update({ crm_event_id: crmEventId }).eq("id", meeting.id);
    await recordCrmSync(db, binding, null);
  } catch (error) {
    logCrmFailure("meeting", error);
    await recordCrmSync(db, binding, error);
  }
}

/**
 * The CRM's answer, written where the Integrations section reads it (rule 76).
 *
 * Every failure here is swallowed, rightly: a CRM outage must never fail the
 * send that triggered it. But swallowed into a log only, a CRM refusing every
 * write for a week read as "Connected" on every screen. So the last success
 * and the last refusal are stamped on the row, the refusal in words a customer
 * can act on, never the provider's raw body. A refusal of the credentials
 * themselves marks the connection for reconnecting, exactly as a failed
 * token refresh does. Never throws: this is a note about the sync.
 */
export async function recordCrmSync(db: Db, binding: CrmBinding | null, error: unknown): Promise<void> {
  if (!binding?.integrationId) return;
  try {
    const now = new Date().toISOString();
    if (!error) {
      await db.from("integrations").update({ last_synced_at: now }).eq("id", binding.integrationId);
      return;
    }
    const status = error instanceof CrmError ? error.status : null;
    const unauthorised = status === 401 || status === 403;
    await db
      .from("integrations")
      .update({
        last_error: crmFailureWords(binding.label ?? "Your CRM", status),
        last_error_at: now,
        ...(unauthorised ? { status: "reauth_required" } : {}),
      })
      .eq("id", binding.integrationId);
  } catch (writeError) {
    console.error("could not record the CRM sync outcome", writeError);
  }
}

/** A CRM's refusal as a customer reads it. Never the response body, which can carry anything. */
export function crmFailureWords(label: string, status: number | null): string {
  if (status === 401 || status === 403) return `${label} no longer accepts Nora's connection. Connect it again.`;
  if (status === 429) return `${label} asked Nora to slow down.`;
  if (status !== null && status >= 500) return `${label} was not answering.`;
  if (status !== null && status >= 400) return `${label} refused the record Nora sent (error ${status}).`;
  return `Nora could not reach ${label}.`;
}

function logCrmFailure(what: string, error: unknown): void {
  if (error instanceof CrmError) {
    console.error(`crm ${what} sync failed (${error.status}, retryable=${error.retryable}):`, error.message);
    return;
  }
  console.error(`crm ${what} sync failed:`, error);
}

/**
 * The CRM's id for this prospect, creating the record if it does not exist yet
 * and remembering it so the next sync does not look it up again.
 *
 * Both sync paths needed this and each had its own copy; the meeting one had
 * already lost the job title.
 */
async function resolveContactId(
  db: Db,
  binding: CrmBinding,
  prospect: {
    id: string;
    linkedin_url: string;
    first_name: string | null;
    last_name: string | null;
    company: string | null;
    title?: string | null;
    crm_contact_id: string | null;
  },
): Promise<string> {
  if (prospect.crm_contact_id) return prospect.crm_contact_id;

  const contactId = await binding.provider.upsertContact({
    accessToken: binding.accessToken,
    contact: {
      linkedinUrl: prospect.linkedin_url,
      firstName: prospect.first_name ?? undefined,
      lastName: prospect.last_name ?? undefined,
      company: prospect.company ?? undefined,
      jobTitle: prospect.title ?? undefined,
      source: BRAND.full,
    },
  });

  await db.from("prospects").update({ crm_contact_id: contactId }).eq("id", prospect.id);
  return contactId;
}
