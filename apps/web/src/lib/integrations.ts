import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@le/db";
import {
  BOOT_BEAT,
  INTEGRATION_PROVIDERS,
  configuredFromBeat,
  readIntegration,
  type ConfiguredIntegrations,
  type IntegrationProviderInfo,
  type IntegrationReading,
} from "@le/shared";

/**
 * Which calendars and CRMs this deployment can connect, as the worker says it
 * (rule 76).
 *
 * The client secrets are the worker's and never this app's, exactly as the
 * Stripe keys are, so the answer is read off the worker's boot heartbeat
 * (`integrations`), as `readTrialEnforced` reads `trialEnforced`. A missing
 * or unreadable stamp offers nothing: a "coming soon" over a provider that
 * works costs a click, a Connect button over one that does not costs a
 * customer's trust in every other button.
 */
export async function readConfiguredIntegrations(supabase: SupabaseClient<Database>): Promise<ConfiguredIntegrations> {
  try {
    const { data, error } = await supabase.from("worker_heartbeats").select("detail").eq("name", BOOT_BEAT).maybeSingle();
    if (error || !data) return configuredFromBeat(null);
    return configuredFromBeat(data.detail);
  } catch {
    return configuredFromBeat(null);
  }
}

/** The columns a screen may read. Never `credentials_encrypted`. */
export const INTEGRATION_COLUMNS = "id, kind, user_id, status, created_at, last_synced_at, last_error, last_error_at";

export interface IntegrationCard {
  info: IntegrationProviderInfo;
  id: string | null;
  reading: IntegrationReading;
  connectedAt: string | null;
  lastSyncedAt: string | null;
}

type Row = {
  id: string;
  kind: string;
  user_id: string | null;
  status: string;
  created_at: string;
  last_synced_at: string | null;
  last_error: string | null;
  last_error_at: string | null;
};

/**
 * One card per provider: a calendar is the viewer's own (`user_id`), a CRM
 * is the workspace's (`user_id` null). A teammate's Google calendar is never
 * shown as this person's.
 */
export function integrationCards(rows: Row[], userId: string, configured: ConfiguredIntegrations): IntegrationCard[] {
  return INTEGRATION_PROVIDERS.map((info) => {
    const row =
      rows.find((r) => r.kind === info.kind && (info.category === "calendar" ? r.user_id === userId : r.user_id === null)) ??
      null;
    return {
      info,
      id: row?.id ?? null,
      reading: readIntegration(info, row, configured[info.provider]),
      connectedAt: row?.created_at ?? null,
      lastSyncedAt: row?.last_synced_at ?? null,
    };
  });
}

/** Owners and admins connect and disconnect the team's CRM: it carries every rep's conversations. */
export const CRM_ROLES = ["owner", "admin"] as const;

export function mayManageCrm(role: string): boolean {
  return (CRM_ROLES as readonly string[]).includes(role);
}
