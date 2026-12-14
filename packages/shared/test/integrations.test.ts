import { describe, expect, it } from "vitest";
import {
  INTEGRATION_PROVIDERS,
  configuredFromBeat,
  integrationCallbackError,
  integrationInfo,
  integrationsConfigured,
  readIntegration,
} from "../src/integrations.js";
import { isBookedElsewhere } from "../src/booking-link.js";

const KEY = "f".repeat(64);
const hubspot = integrationInfo("hubspot")!;
const google = integrationInfo("google")!;

describe("integrationsConfigured", () => {
  it("needs both halves of the client credentials and the encryption key", () => {
    expect(integrationsConfigured({ HUBSPOT_CLIENT_ID: "id", CREDENTIALS_KEY: KEY }).hubspot).toBe(false);
    expect(integrationsConfigured({ HUBSPOT_CLIENT_ID: "id", HUBSPOT_CLIENT_SECRET: "s" }).hubspot).toBe(false);
    expect(
      integrationsConfigured({ HUBSPOT_CLIENT_ID: "id", HUBSPOT_CLIENT_SECRET: "s", CREDENTIALS_KEY: KEY }),
    ).toEqual({ google: false, microsoft: false, hubspot: true, salesforce: false });
  });

  it("carries booleans only, never a value", () => {
    const out = integrationsConfigured({ GOOGLE_CLIENT_ID: "secret-id", GOOGLE_CLIENT_SECRET: "secret", CREDENTIALS_KEY: KEY });
    expect(JSON.stringify(out)).not.toContain("secret");
    expect(Object.values(out).every((v) => typeof v === "boolean")).toBe(true);
  });

  it("names the variables each provider needs", () => {
    expect(INTEGRATION_PROVIDERS.map((p) => p.env.join(","))).toEqual([
      "GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET",
      "MICROSOFT_CLIENT_ID,MICROSOFT_CLIENT_SECRET",
      "HUBSPOT_CLIENT_ID,HUBSPOT_CLIENT_SECRET",
      "SALESFORCE_CLIENT_ID,SALESFORCE_CLIENT_SECRET",
    ]);
  });
});

describe("configuredFromBeat", () => {
  it("reads the worker's answer, and nothing as nothing configured", () => {
    expect(configuredFromBeat({ integrations: { hubspot: true, google: "yes" } })).toEqual({
      google: false,
      microsoft: false,
      hubspot: true,
      salesforce: false,
    });
    for (const missing of [null, undefined, "x", {}, { integrations: null }]) {
      expect(Object.values(configuredFromBeat(missing)).some(Boolean)).toBe(false);
    }
  });
});

describe("readIntegration", () => {
  it("calls a provider this deployment cannot finish coming soon, never a button", () => {
    expect(readIntegration(hubspot, null, false).state).toBe("unavailable");
    expect(readIntegration(hubspot, null, false).connectable).toBe(false);
    expect(readIntegration(hubspot, null, true).state).toBe("not_connected");
    expect(readIntegration(hubspot, null, true).connectable).toBe(true);
    expect(readIntegration(hubspot, { kind: "hubspot", status: "active" }, false).connectable).toBe(false);
  });

  it("is failing while the row needs reconnecting", () => {
    const reading = readIntegration(google, { kind: "google_calendar", status: "reauth_required" }, true);
    expect(reading.state).toBe("failing");
    expect(reading.words).toMatch(/no times are offered/);
  });

  it("is failing while the last CRM write failed after the last success, even on an active row", () => {
    const row = {
      kind: "hubspot",
      status: "active",
      last_synced_at: "2026-12-10T10:00:00Z",
      last_error: "HubSpot was not answering.",
      last_error_at: "2026-12-11T10:00:00Z",
    };
    const reading = readIntegration(hubspot, row, true);
    expect(reading.state).toBe("failing");
    expect(reading.words).toContain("HubSpot was not answering.");
    expect(readIntegration(hubspot, { ...row, last_synced_at: "2026-12-12T10:00:00Z" }, true).state).toBe("connected");
  });

  it("is failing when connected once on a deployment that can no longer refresh it", () => {
    expect(readIntegration(hubspot, { kind: "hubspot", status: "active" }, false).state).toBe("failing");
  });
});

describe("integrationCallbackError", () => {
  it("maps a code to words written here, and anything else to nothing", () => {
    expect(integrationCallbackError("expired")).toMatch(/longer than an hour/);
    expect(integrationCallbackError("<script>")).toBeUndefined();
    expect(integrationCallbackError(undefined)).toBeUndefined();
  });
});

describe("isBookedElsewhere", () => {
  it("is a booking with no time we could trust: the prospect's own words, or a hold with no time", () => {
    expect(isBookedElsewhere({ external: true, source: "prospect_said_booked" })).toBe(true);
    expect(isBookedElsewhere({ manual: true })).toBe(true);
  });

  it("is never a booking that has a meetings row with its time", () => {
    expect(isBookedElsewhere({ manual: true, startsAt: "2026-12-20T10:00:00Z" })).toBe(false);
    expect(isBookedElsewhere({ startsAt: "2026-12-20T10:00:00Z", via: "link" })).toBe(false);
    expect(isBookedElsewhere(null)).toBe(false);
  });
});
