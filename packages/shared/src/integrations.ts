/**
 * The calendars and CRMs a workspace can connect, and how each is said on a
 * screen (rule 73).
 *
 * The worker has carried OAuth for all four since the first month and no page
 * ever called it, so `integrations` held no row on any deployment while the
 * pricing page sold CRM sync. A button that starts a consent flow the
 * deployment cannot finish is the same failure the other way round, so the
 * worker states which providers it can complete (`integrationsConfigured`, in
 * its boot heartbeat, exactly as `trialEnforced`) and a provider it cannot is
 * shown as not available yet rather than as a button that fails.
 */

export type IntegrationProvider = "google" | "microsoft" | "hubspot" | "salesforce";

export type IntegrationKind = "google_calendar" | "microsoft_calendar" | "hubspot" | "salesforce";

export interface IntegrationProviderInfo {
  provider: IntegrationProvider;
  kind: IntegrationKind;
  /** A calendar is one rep's; a CRM is the whole team's. */
  category: "calendar" | "crm";
  label: string;
  /** The credentials the worker needs before it can finish this provider's consent. */
  env: readonly [string, string];
}

export const INTEGRATION_PROVIDERS: readonly IntegrationProviderInfo[] = [
  {
    provider: "google",
    kind: "google_calendar",
    category: "calendar",
    label: "Google Calendar",
    env: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  },
  {
    provider: "microsoft",
    kind: "microsoft_calendar",
    category: "calendar",
    label: "Outlook / Microsoft 365",
    env: ["MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET"],
  },
  {
    provider: "hubspot",
    kind: "hubspot",
    category: "crm",
    label: "HubSpot",
    env: ["HUBSPOT_CLIENT_ID", "HUBSPOT_CLIENT_SECRET"],
  },
  {
    provider: "salesforce",
    kind: "salesforce",
    category: "crm",
    label: "Salesforce",
    env: ["SALESFORCE_CLIENT_ID", "SALESFORCE_CLIENT_SECRET"],
  },
] as const;

export function integrationInfo(provider: string): IntegrationProviderInfo | null {
  return INTEGRATION_PROVIDERS.find((p) => p.provider === provider) ?? null;
}

export type ConfiguredIntegrations = Record<IntegrationProvider, boolean>;

const NONE: ConfiguredIntegrations = { google: false, microsoft: false, hubspot: false, salesforce: false };

/**
 * Which providers this deployment can take all the way through consent.
 *
 * Both halves of the client credentials and the key that encrypts the tokens:
 * the link route answers 501 without the id, but a missing secret fails at the
 * callback, after the person has already said yes on the provider's own page.
 * Booleans only. Nothing about the values leaves the worker.
 */
export function integrationsConfigured(env: Record<string, string | undefined>): ConfiguredIntegrations {
  const set = (name: string) => typeof env[name] === "string" && env[name]!.trim().length > 0;
  const key = typeof env.CREDENTIALS_KEY === "string" && env.CREDENTIALS_KEY.length === 64;
  const out = { ...NONE };
  for (const p of INTEGRATION_PROVIDERS) out[p.provider] = key && p.env.every(set);
  return out;
}

/**
 * The worker's answer, read off its boot heartbeat. A missing stamp, one from
 * a build before the field existed, or anything malformed reads as nothing
 * configured: no screen offers a button it cannot see working (rule 17).
 */
export function configuredFromBeat(detail: unknown): ConfiguredIntegrations {
  if (!detail || typeof detail !== "object") return { ...NONE };
  const field = (detail as { integrations?: unknown }).integrations;
  if (!field || typeof field !== "object") return { ...NONE };
  const out = { ...NONE };
  for (const p of INTEGRATION_PROVIDERS) out[p.provider] = (field as Record<string, unknown>)[p.provider] === true;
  return out;
}

export interface IntegrationRow {
  kind: string;
  status: string | null;
  last_synced_at?: string | null;
  last_error?: string | null;
  last_error_at?: string | null;
}

export type IntegrationState = "connected" | "failing" | "not_connected" | "unavailable";

export interface IntegrationReading {
  state: IntegrationState;
  /** One plain sentence: what this means for the person reading it. */
  words: string;
  /** Whether pressing Connect could fix or start it. Never for "coming soon" or a fault that is ours. */
  connectable: boolean;
}

/**
 * Connected, failing, not connected or not available here, in words (rule 54).
 *
 * A CRM whose last attempt failed after its last success is failing even while
 * the row says `active`: the tokens are fine and HubSpot is still refusing the
 * write, and a green "Connected" over that is the screen rule 17 forbids.
 */
export function readIntegration(
  info: IntegrationProviderInfo,
  row: IntegrationRow | null,
  configured: boolean,
): IntegrationReading {
  if (!row) {
    if (!configured) {
      return {
        state: "unavailable",
        words: `${info.label} is not available on Nora yet. It is coming soon.`,
        connectable: false,
      };
    }
    return {
      state: "not_connected",
      connectable: true,
      words:
        info.category === "calendar"
          ? `Not connected. Connect it and Nora never offers a time you are already busy in ${info.label}.`
          : `Not connected. Connect it and the people Nora talks to, and the meetings they book, appear in ${info.label}.`,
    };
  }
  // Connected once, and this deployment can no longer refresh it: that is ours
  // to fix, and it is still not working.
  if (!configured) {
    return {
      state: "failing",
      words: `Nora cannot reach ${info.label} right now. This one is on our side; nothing for you to do.`,
      connectable: false,
    };
  }
  if (row.status !== "active") {
    return {
      state: "failing",
      connectable: true,
      words:
        info.category === "calendar"
          ? `${info.label} stopped letting Nora read your calendar, so no times are offered until you connect it again.`
          : `${info.label} stopped accepting updates from Nora. Nothing new reaches it until you connect it again.`,
    };
  }
  const failedAt = row.last_error_at ? Date.parse(row.last_error_at) : NaN;
  const syncedAt = row.last_synced_at ? Date.parse(row.last_synced_at) : NaN;
  if (Number.isFinite(failedAt) && !(syncedAt > failedAt)) {
    return {
      state: "failing",
      connectable: true,
      words: `The last update to ${info.label} did not go through${row.last_error ? `: ${row.last_error}` : "."} Nora tries again with the next message.`,
    };
  }
  return {
    state: "connected",
    connectable: false,
    words:
      info.category === "calendar"
        ? `Connected. Nora reads when you are busy in ${info.label} and puts the meetings it books there.`
        : `Connected. New contacts, messages and meetings go to ${info.label}.`,
  };
}

/** What a callback's `?error=` code means, in words written here and never taken from the address bar. */
export const INTEGRATION_CALLBACK_ERRORS: Record<string, string> = {
  missing_code: "The connection was cancelled before it finished. Nothing was connected.",
  not_configured: "That connection is not available on Nora yet.",
  bad_state: "That connection link was not valid. Start again from this page.",
  expired: "That connection took longer than an hour to finish, so it was not saved. Start again from this page.",
  no_refresh_token:
    "The provider did not let Nora stay connected. Remove Nora from its connected apps, then connect again from this page.",
  exchange_failed: "The provider did not finish the connection. Please try again.",
};

export function integrationCallbackError(code: string | undefined): string | undefined {
  if (!code) return undefined;
  return INTEGRATION_CALLBACK_ERRORS[code];
}
