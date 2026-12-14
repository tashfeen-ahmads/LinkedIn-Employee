import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { INTEGRATION_COLUMNS, integrationCards, mayManageCrm } from "../src/lib/integrations";
import { PROFILE_SECTIONS } from "../src/app/app/profile/sections";

/**
 * Rule 73: the worker had OAuth for four providers and no screen ever called
 * it, so `integrations` held no row on any deployment while pricing sold CRM
 * sync. These pin the screen to the routes, the plan and the worker's answer.
 */
const page = readFileSync(join(__dirname, "../src/app/app/profile/integrations/page.tsx"), "utf8");
const layout = readFileSync(join(__dirname, "../src/app/app/profile/layout.tsx"), "utf8");
const worker = readFileSync(join(__dirname, "../../worker/src/server.ts"), "utf8");
const meetings = readFileSync(join(__dirname, "../src/app/app/meetings/page.tsx"), "utf8");
const availability = readFileSync(join(__dirname, "../src/app/app/meetings/availability.tsx"), "utf8");

const ME = "me";
const NONE = { google: false, microsoft: false, hubspot: false, salesforce: false };
const row = (over: Record<string, unknown>) => ({
  id: "r",
  kind: "google_calendar",
  user_id: ME,
  status: "active",
  created_at: "2026-12-01T00:00:00Z",
  last_synced_at: null,
  last_error: null,
  last_error_at: null,
  ...over,
});

describe("integrationCards", () => {
  it("shows the viewer's own calendar, never a teammate's", () => {
    const cards = integrationCards([row({ user_id: "teammate" })] as never, ME, { ...NONE, google: true });
    expect(cards.find((c) => c.info.provider === "google")?.reading.state).toBe("not_connected");
    const mine = integrationCards([row({})] as never, ME, { ...NONE, google: true });
    expect(mine.find((c) => c.info.provider === "google")?.reading.state).toBe("connected");
  });

  it("reads the team's CRM from the row with no person on it", () => {
    const cards = integrationCards([row({ kind: "hubspot", user_id: null })] as never, ME, { ...NONE, hubspot: true });
    expect(cards.find((c) => c.info.provider === "hubspot")?.reading.state).toBe("connected");
  });

  it("says coming soon, with nothing to press, for a provider the worker cannot finish", () => {
    const cards = integrationCards([], ME, NONE);
    for (const card of cards) {
      expect(card.reading.state).toBe("unavailable");
      expect(card.reading.connectable).toBe(false);
    }
    expect(page).toMatch(/reading\.connectable \?/);
  });
});

describe("the Integrations section", () => {
  it("starts consent through the worker's own route, for the provider named in the list only", () => {
    expect(page).toMatch(/callWorker<\{ url\?: string \}>\(`\/auth\/\$\{info\.provider\}\/link`/);
    expect(page).toMatch(/integrationInfo\(String\(formData\.get\("provider"\)/);
  });

  it("never selects the encrypted credentials", () => {
    expect(INTEGRATION_COLUMNS).not.toMatch(/credentials/);
    expect(page).not.toMatch(/credentials_encrypted/);
    expect(layout).not.toMatch(/credentials_encrypted/);
  });

  it("lets only owners and admins connect the team's CRM, and only on a plan with CRM sync", () => {
    expect(mayManageCrm("owner")).toBe(true);
    expect(mayManageCrm("admin")).toBe(true);
    expect(mayManageCrm("member")).toBe(false);
    expect(page).toMatch(/entitlement\.features\.crmSync/);
  });

  it("disconnects a calendar from the viewer's own row and the CRM from the team's", () => {
    expect(page).toMatch(/info\.category === "calendar" \? query\.eq\("user_id", session\.userId\) : query\.is\("user_id", null\)/);
  });

  it("is where the worker's callbacks send people back to", () => {
    expect(PROFILE_SECTIONS.integrations).toBe("/app/profile/integrations");
    expect(worker).toContain(`export const INTEGRATIONS_PATH = "${PROFILE_SECTIONS.integrations}";`);
    expect(page).toMatch(/integrationCallbackError\(params\.error\)/);
  });

  it("is in the profile menu and reachable from Meetings", () => {
    expect(layout).toMatch(/href: PROFILE_SECTIONS\.integrations/);
    expect(meetings).toContain("/app/profile/integrations");
    expect(availability).toContain("/app/profile/integrations");
  });
});

describe("Needs you hears about a broken calendar", () => {
  const data = readFileSync(join(__dirname, "../src/lib/needs-you-data.ts"), "utf8");
  it("reads the meeting campaigns' owners' calendar connections, and a failed read raises nothing", () => {
    expect(data).toMatch(/\.in\("kind", \["google_calendar", "microsoft_calendar"\]\)\s*\.in\("user_id", owners\)/);
    expect(data).toMatch(/calendarFailing = !calendarError && /);
    expect(data).toMatch(/\n\s+calendarFailing,\n/);
  });
});
