import { describe, expect, it } from "vitest";
import { CrmError, MockCrmProvider } from "@le/crm";
import type { CalendarProvider } from "@le/calendar";
import { FakeDb } from "./fake-db.js";
import { encryptJson } from "../src/crypto.js";
import { BusyUnionProvider, resolveCalendar } from "../src/calendar.js";
import { crmFailureWords, recordCrmSync } from "../src/crm.js";
import { createServer, saveIntegration, INTEGRATIONS_PATH } from "../src/server.js";
import type { Env } from "../src/config.js";
import type { WorkerContext } from "../src/context.js";
import type { Queues } from "../src/queues.js";

/**
 * Rule 73: what the Integrations page says has to be what the worker does.
 *
 * A calendar the screen calls connected is read when times are offered, a
 * connection that broke offers nothing rather than everything, a CRM reconnect
 * is one row, and a CRM refusal is written where a person can read it.
 */

const WORKSPACE = "11111111-1111-4111-8111-111111111111";
const REP = "22222222-2222-4222-8222-222222222222";
const KEY = "a".repeat(64);

function ctxWith(db: FakeDb, env: Record<string, unknown> = {}): WorkerContext {
  return {
    db: db.asDb(),
    linkedin: null,
    email: null,
    env: { APP_URL: "http://app.test", WORKER_URL: "http://worker.test", CREDENTIALS_KEY: KEY, ...env } as unknown as Env,
    agentsFor: () => ({ client: {} as never }),
  } as unknown as WorkerContext;
}

describe("saveIntegration", () => {
  it("reconnecting a CRM replaces the workspace's row instead of adding a second", async () => {
    // user_id is null for a CRM, and two nulls never conflicted on the old
    // unique constraint, so every reconnect inserted another HubSpot row.
    const db = new FakeDb();
    db.seed("integrations", [
      { id: "old", workspace_id: WORKSPACE, user_id: null, kind: "hubspot", status: "reauth_required", last_error: "x", last_error_at: "2026-12-01T00:00:00Z" },
    ]);
    const ctx = ctxWith(db);

    const ok = await saveIntegration(ctx, {
      workspaceId: WORKSPACE,
      userId: null,
      kind: "hubspot",
      credentialsEncrypted: "blob",
      connectedFlag: "crm",
    });

    expect(ok).toBe(true);
    const rows = db.rows("integrations");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: "old", status: "active", credentials_encrypted: "blob", last_error: null, last_error_at: null });
  });

  it("collapses duplicates that already exist", async () => {
    const db = new FakeDb();
    db.seed("integrations", [
      { id: "a", workspace_id: WORKSPACE, user_id: null, kind: "salesforce", status: "active" },
      { id: "b", workspace_id: WORKSPACE, user_id: null, kind: "salesforce", status: "active" },
    ]);
    await saveIntegration(ctxWith(db), {
      workspaceId: WORKSPACE,
      userId: null,
      kind: "salesforce",
      credentialsEncrypted: "blob",
      connectedFlag: "crm",
    });
    expect(db.rows("integrations")).toHaveLength(1);
  });

  it("a rep has one calendar: connecting Outlook removes Google", async () => {
    const db = new FakeDb();
    db.seed("integrations", [
      { id: "g", workspace_id: WORKSPACE, user_id: REP, kind: "google_calendar", status: "active" },
      { id: "other-rep", workspace_id: WORKSPACE, user_id: "someone-else", kind: "google_calendar", status: "active" },
    ]);
    await saveIntegration(ctxWith(db), {
      workspaceId: WORKSPACE,
      userId: REP,
      kind: "microsoft_calendar",
      credentialsEncrypted: "blob",
      connectedFlag: "calendar",
    });
    const kinds = db.rows("integrations").map((r) => `${r.user_id}:${r.kind}`).sort();
    expect(kinds).toEqual([`${REP}:microsoft_calendar`, "someone-else:google_calendar"]);
  });
});

describe("the consent link refuses a provider it cannot finish", () => {
  function app(env: Record<string, unknown>) {
    const db = {
      from: () => ({
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: "m1" } }) }) }) }),
      }),
    } as unknown as WorkerContext["db"];
    const ctx = {
      db,
      linkedin: null,
      email: null,
      env: { INTERNAL_API_SECRET: "s".repeat(48), APP_URL: "http://app.test", WORKER_URL: "http://worker.test", ...env },
      agentsFor: () => ({ client: {} as never }),
    } as unknown as WorkerContext;
    return createServer(ctx, {} as Queues);
  }
  const request = (path: string) => ({
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${"s".repeat(48)}` },
    body: JSON.stringify({ workspaceId: WORKSPACE, userId: REP }),
  });

  it("answers 501 when only the client id is set, before anybody is sent to consent", async () => {
    // The id alone produced a consent URL; the missing secret then failed at
    // the callback, after the person had said yes on HubSpot's own page.
    const res = await app({ CREDENTIALS_KEY: KEY, HUBSPOT_CLIENT_ID: "id" }).request("/auth/hubspot/link", request(""));
    expect(res.status).toBe(501);
  });

  it("hands back a consent URL once both halves and the key are set", async () => {
    const res = await app({ CREDENTIALS_KEY: KEY, HUBSPOT_CLIENT_ID: "id", HUBSPOT_CLIENT_SECRET: "secret" }).request(
      "/auth/hubspot/link",
      request(""),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { url?: string };
    expect(body.url).toContain("hubspot");
    expect(body.url).toContain(encodeURIComponent("http://worker.test/auth/hubspot/callback"));
  });

  it("sends every callback answer to the Integrations section", async () => {
    const res = await app({ CREDENTIALS_KEY: KEY }).request("/auth/google/callback");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`http://app.test${INTEGRATIONS_PATH}?error=missing_code`);
  });
});

describe("resolveCalendar reads the calendar the screen says is connected", () => {
  const input = { workspaceId: WORKSPACE, userId: REP, timezone: "UTC" };
  const googleEnv = { CALENDAR_PROVIDER: "own", GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" };
  const tokens = () => encryptJson({ accessToken: "tok", refreshToken: "r", expiresAt: Date.now() + 3_600_000 }, KEY);

  it("uses the own calendar when nothing is connected (rule 18's default)", async () => {
    const db = new FakeDb();
    const binding = await resolveCalendar(db.asDb(), ctxWith(db, googleEnv).env, input);
    expect(binding?.provider.name).toBe("own");
    expect(binding?.ownOnly).toBe(true);
  });

  it("uses a connected Google calendar on an own-calendar deployment, with our busy time laid over it", async () => {
    const db = new FakeDb();
    db.seed("integrations", [
      { id: "g", workspace_id: WORKSPACE, user_id: REP, kind: "google_calendar", status: "active", credentials_encrypted: tokens() },
    ]);
    const binding = await resolveCalendar(db.asDb(), ctxWith(db, googleEnv).env, input);
    expect(binding?.provider).toBeInstanceOf(BusyUnionProvider);
    expect(binding?.provider.name).toBe("google_calendar");
    expect(binding?.ownOnly).toBe(false);
    expect(binding?.accessToken).toBe("tok");
  });

  it("offers nothing while a connected calendar needs reconnecting, never the own calendar's free week", async () => {
    const db = new FakeDb();
    db.seed("integrations", [
      { id: "g", workspace_id: WORKSPACE, user_id: REP, kind: "google_calendar", status: "reauth_required", credentials_encrypted: tokens() },
    ]);
    expect(await resolveCalendar(db.asDb(), ctxWith(db, googleEnv).env, input)).toBeNull();
  });
});

describe("BusyUnionProvider", () => {
  const theirs: CalendarProvider = {
    name: "google_calendar",
    getBusy: async () => [{ start: "2026-12-15T10:00:00Z", end: "2026-12-15T11:00:00Z" }],
    createMeeting: async () => ({ eventId: "g-event" }),
  };
  const ours: CalendarProvider = {
    name: "own",
    getBusy: async () => [{ start: "2026-12-15T14:00:00Z", end: "2026-12-15T15:00:00Z" }],
    createMeeting: async () => ({ eventId: "own" }),
  };

  it("is busy whenever either calendar is, and books into the connected one", async () => {
    const union = new BusyUnionProvider(theirs, ours);
    const busy = await union.getBusy({ accessToken: "t", from: "2026-12-15T00:00:00Z", to: "2026-12-16T00:00:00Z" });
    expect(busy).toHaveLength(2);
    const made = await union.createMeeting({
      accessToken: "t",
      request: { startsAt: "", endsAt: "", summary: "", description: "", timezone: "UTC" },
    });
    expect(made.eventId).toBe("g-event");
  });

  it("throws when the connected calendar cannot be read, so nothing is offered", async () => {
    const broken = { ...theirs, getBusy: async () => Promise.reject(new Error("401")) };
    await expect(
      new BusyUnionProvider(broken, ours).getBusy({ accessToken: "t", from: "a", to: "b" }),
    ).rejects.toThrow();
  });
});

describe("recordCrmSync", () => {
  function seeded() {
    const db = new FakeDb();
    db.seed("integrations", [{ id: "h", workspace_id: WORKSPACE, user_id: null, kind: "hubspot", status: "active" }]);
    return db;
  }
  const binding = { provider: new MockCrmProvider(), accessToken: "t", integrationId: "h", label: "HubSpot" };

  it("stamps the last success", async () => {
    const db = seeded();
    await recordCrmSync(db.asDb(), binding, null);
    expect(db.rows("integrations")[0]?.last_synced_at).toBeTruthy();
  });

  it("writes a refusal in words, never the response body, and keeps the connection", async () => {
    const db = seeded();
    await recordCrmSync(db.asDb(), binding, new CrmError("bad", 400, '{"secret":"internal detail"}', false));
    const row = db.rows("integrations")[0]!;
    expect(row.last_error).toBe("HubSpot refused the record Nora sent (error 400).");
    expect(String(row.last_error)).not.toContain("internal detail");
    expect(row.last_error_at).toBeTruthy();
    expect(row.status).toBe("active");
  });

  it("marks a refused credential for reconnecting", async () => {
    const db = seeded();
    await recordCrmSync(db.asDb(), binding, new CrmError("no", 401, "", false));
    expect(db.rows("integrations")[0]?.status).toBe("reauth_required");
    expect(db.rows("integrations")[0]?.last_error).toBe(crmFailureWords("HubSpot", 401));
  });
});
