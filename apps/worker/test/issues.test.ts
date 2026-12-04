import { describe, expect, it } from "vitest";
import { FakeDb } from "./fake-db.js";
import { collectIssues, recentFailures } from "../src/jobs/issues.js";
import type { WorkerContext } from "../src/context.js";

/**
 * The operator's one list of what is wrong. Each case below is a fault this
 * deployment actually had, found by somebody running SQL after a complaint.
 */
const NOW = new Date("2026-10-05T18:00:00Z");
const WS = "11111111-1111-4111-8111-111111111111";

function harness(seed: (db: FakeDb) => void, env: Record<string, unknown> = {}) {
  const db = new FakeDb();
  for (const table of [
    "workspaces",
    "memberships",
    "profiles",
    "linkedin_accounts",
    "campaigns",
    "campaign_prospects",
    "worker_heartbeats",
    "events",
    "llm_calls",
    "email_sends",
  ]) {
    db.seed(table, []);
  }
  seed(db);
  const ctx = {
    db: db.asDb(),
    env: { EMAIL_PROVIDER: "resend", RESEND_API_KEY: "re_x", EMAIL_FROM: "Nora <n@x.com>", INTERNAL_API_SECRET: "s", ...env },
  } as unknown as WorkerContext;
  return collectIssues(ctx, NOW);
}

const ids = (issues: Array<{ id: string }>) => issues.map((i) => i.id);

describe("collectIssues", () => {
  it("never lists what a member simply has not done yet", async () => {
    // System bugs only. A signup with no workspace, an unfinished LinkedIn
    // sign-in, a paused or never-launched campaign are a person's choices.
    const issues = await harness((db) => {
      db.seed("profiles", [{ id: "brian", email: "brian@example.com", full_name: "Brian", created_at: "2026-10-02T17:20:00Z" }]);
      db.seed("linkedin_accounts", [
        { id: "a1", workspace_id: WS, user_id: "u1", status: "connecting", provider_account_id: null, created_at: "2026-10-05T10:00:00Z" },
      ]);
      db.seed("campaigns", [{ id: "c1", workspace_id: WS, name: "Agency founders", status: "paused", created_at: "2026-09-17T00:00:00Z", updated_at: "2026-09-28T00:00:00Z" }]);
      db.seed("campaign_prospects", [{ campaign_id: "c1", status: "accepted" }]);
    });
    expect(issues.filter((i) => ["Members", "Support"].includes(i.area))).toHaveLength(0);
    expect(ids(issues)).not.toContain("linkedin:unconnected:a1");
    expect(ids(issues)).not.toContain("campaigns:paused-waiting:c1");
  });

  it("leaves a signed-out LinkedIn account to its owner's dashboard, and what waits on it", async () => {
    // The customer reconnects it; their own screens say so with the button.
    // On the operator's list it read as a critical fault of ours, four times.
    const issues = await harness((db) => {
      db.seed("linkedin_accounts", [
        { id: "a2", workspace_id: WS, user_id: "u1", status: "reauth_required", provider_account_id: "acct_x", created_at: "2026-10-01T00:00:00Z" },
        { id: "a4", workspace_id: WS, user_id: "u2", status: "disconnected", provider_account_id: null, created_at: "2026-10-01T00:00:00Z" },
      ]);
      db.seed("campaigns", [
        { id: "c2", workspace_id: WS, name: "Live", status: "running", linkedin_account_id: "a2", created_at: "2026-09-17T00:00:00Z", updated_at: "2026-09-28T00:00:00Z" },
        { id: "c4", workspace_id: WS, name: "Released", status: "running", linkedin_account_id: "a4", created_at: "2026-09-17T00:00:00Z", updated_at: "2026-09-28T00:00:00Z" },
      ]);
      db.seed("events", [
        { workspace_id: WS, name: "targeting.stopped", payload: { reason: "LinkedIn needs you to sign in again." }, created_at: "2026-10-05T10:00:00Z" },
      ]);
    });
    expect(ids(issues).filter((id) => id.includes("a2") || id.includes("a4") || id.includes("c2") || id.includes("c4"))).toEqual([]);
    expect(ids(issues)).not.toContain(`campaigns:targeting:${WS}`);
  });

  it("reports a campaign running on an account that cannot send", async () => {
    const issues = await harness((db) => {
      db.seed("linkedin_accounts", [
        { id: "a3", workspace_id: WS, user_id: "u1", status: "connecting", provider_account_id: null, created_at: "2026-10-01T00:00:00Z" },
      ]);
      db.seed("campaigns", [{ id: "c2", workspace_id: WS, name: "Live", status: "running", linkedin_account_id: "a3", created_at: "2026-09-17T00:00:00Z", updated_at: "2026-09-28T00:00:00Z" }]);
    });
    expect(ids(issues)).toContain("campaigns:running-dead:c2");
  });


  it("reports failed people from this week only, never a month-old one for ever", async () => {
    const issues = await harness((db) => {
      db.seed("campaigns", [
        { id: "old", workspace_id: WS, name: "Old", status: "running", created_at: "2026-09-01T00:00:00Z", updated_at: "2026-09-01T00:00:00Z" },
        { id: "new", workspace_id: WS, name: "New", status: "running", created_at: "2026-09-01T00:00:00Z", updated_at: "2026-09-01T00:00:00Z" },
      ]);
      db.seed("campaign_prospects", [
        { campaign_id: "old", status: "failed", updated_at: "2026-09-20T00:00:00Z" },
        { campaign_id: "new", status: "failed", updated_at: "2026-10-04T00:00:00Z" },
      ]);
    });
    expect(ids(issues)).not.toContain("campaigns:failed:old");
    expect(ids(issues)).toContain("campaigns:failed:new");
  });


  it("reports background jobs that failed past their retries", async () => {
    const db = new FakeDb();
    for (const t of ["workspaces", "profiles", "linkedin_accounts", "campaigns", "campaign_prospects", "worker_heartbeats", "events", "llm_calls", "email_sends"]) db.seed(t, []);
    const ctx = { db: db.asDb(), env: { EMAIL_PROVIDER: "resend", RESEND_API_KEY: "x", EMAIL_FROM: "x", INTERNAL_API_SECRET: "s" } } as unknown as WorkerContext;
    const issues = await collectIssues(ctx, NOW, { linkedinAction: { failed: 3, reasons: ["422: Cannot send invitation"] } });
    expect(ids(issues)).toContain("jobs:failed:linkedinAction");
  });

  it("counts only the last day's failed jobs, never a fixed fault's leftovers", () => {
    // 220 "Custom Id cannot contain :" jobs from a bug fixed weeks earlier sat
    // in campaignTick, because BullMQ only ages failures out when another job
    // in the same queue fails. They read as a live fault.
    const old = NOW.getTime() - 8 * 24 * 60 * 60_000;
    const fresh = NOW.getTime() - 60 * 60_000;
    const counted = recentFailures(
      [
        ...Array.from({ length: 220 }, () => ({ failedReason: "Custom Id cannot contain :", finishedOn: old })),
        { failedReason: "422: Cannot send invitation", finishedOn: fresh },
      ],
      NOW,
    );
    expect(counted.failed).toBe(1);
    expect(counted.reasons).toEqual(["422: Cannot send invitation"]);
    expect(recentFailures([{ failedReason: "x", finishedOn: old }], NOW).failed).toBe(0);
  });

  it("never lists a note that fell back to the template: that is the designed fallback", async () => {
    const issues = await harness((db) => {
      db.seed("events", [{ workspace_id: WS, name: "campaign.notes_missing", subject_id: "c9", payload: {}, created_at: "2026-10-05T17:00:00Z" }]);
      db.seed("campaign_prospects", [{ campaign_id: "c9", status: "queued", invite_note: null }]);
    });
    expect(ids(issues)).not.toContain("campaigns:notes:c9");
  });

  it("lists repeated search stops once, and clears them when a later search starts", async () => {
    const stop = (at: string) => ({ workspace_id: WS, name: "targeting.stopped", subject_id: "cp1", payload: { reason: "LinkedIn refused the search." }, created_at: at });
    const repeated = await harness((db) =>
      db.seed("events", [stop("2026-10-03T17:24:00Z"), stop("2026-10-03T17:25:00Z"), stop("2026-10-04T15:48:00Z")]),
    );
    const rows = repeated.filter((i) => i.id.startsWith("campaigns:targeting:"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.title).toContain("3 times");

    const retried = await harness((db) =>
      db.seed("events", [
        stop("2026-10-03T17:24:00Z"),
        { workspace_id: WS, name: "targeting.queued", subject_id: "cp1", payload: {}, created_at: "2026-10-05T10:00:00Z" },
      ]),
    );
    expect(retried.filter((i) => i.id.startsWith("campaigns:targeting:"))).toHaveLength(0);
  });

  it("reports failing AI calls", async () => {
    const issues = await harness((db) =>
      db.seed("llm_calls", [{ workspace_id: WS, agent: "targeting.invite-note", error: "model returned no parsable output", created_at: "2026-10-05T17:00:00Z" }]),
    );
    expect(ids(issues)).toContain("ai:targeting.invite-note");
  });

  it("does not report a webhook refusal the worker has since repaired", async () => {
    const issues = await harness((db) =>
      db.seed("worker_heartbeats", [
        { name: "webhook:messages", beat_at: "2026-10-02T22:16:46Z", detail: { ok: false, hadSignature: false } },
        { name: "webhooks:registered", beat_at: "2026-10-02T22:49:06Z", detail: { ok: true } },
        { name: "campaign-tick", beat_at: "2026-10-05T17:58:00Z", detail: {} },
        { name: "worker-boot", beat_at: "2026-10-05T16:00:00Z", detail: { queueReachable: true } },
        { name: "maintenance", beat_at: "2026-10-05T03:00:00Z", detail: { ok: true, failed: [] } },
      ]),
    );
    expect(ids(issues)).not.toContain("replies:refused");
    expect(ids(issues)).not.toContain("platform:pacing");
  });

  it("does report a refusal that came after the registration", async () => {
    const issues = await harness((db) =>
      db.seed("worker_heartbeats", [
        { name: "webhooks:registered", beat_at: "2026-10-02T22:49:06Z", detail: { ok: true } },
        { name: "webhook:messages", beat_at: "2026-10-03T09:00:00Z", detail: { ok: false, hadSignature: false } },
      ]),
    );
    expect(ids(issues)).toContain("replies:refused");
  });

  it("says email is off when it is", async () => {
    const issues = await harness(() => undefined, { EMAIL_PROVIDER: "off" });
    expect(ids(issues)).toContain("email:off");
  });

  it("puts critical first", async () => {
    const issues = await harness(() => undefined, { EMAIL_PROVIDER: "off" });
    expect(issues[0]?.severity).toBe("critical");
  });

  it("says which Sales Navigator fields the latest weekly probe saw refused", async () => {
    const probe = (created_at: string, payload: Record<string, string>) => ({
      workspace_id: WS,
      name: "targeting.sales_navigator_probe",
      subject_id: "cp1",
      payload,
      created_at,
    });
    const issues = await harness((db) =>
      db.seed("events", [
        probe("2026-10-01T09:00:00Z", { "SN keywords only": "1", "SN title": "refused: Invalid parameters" }),
        probe("2026-10-04T09:00:00Z", { "SN keywords only": "1", "SN role": "1", "SN seniority owner/partner": "refused: Invalid parameters" }),
      ]),
    );
    const row = issues.find((i) => i.id === `unipile:sales-navigator-probe:${WS}`);
    expect(row?.detail).toContain("SN seniority owner/partner (Invalid parameters)");
    // The latest probe only: a field refused last week and accepted since is fixed.
    expect(row?.detail).not.toContain("SN title");
    expect(row?.since).toBe("2026-10-04T09:00:00Z");
  });

  it("says nothing about a probe that saw every field accepted", async () => {
    const issues = await harness((db) =>
      db.seed("events", [
        { workspace_id: WS, name: "targeting.sales_navigator_probe", subject_id: "cp1", payload: { "SN keywords only": "1" }, created_at: "2026-10-04T09:00:00Z" },
      ]),
    );
    expect(ids(issues).some((id) => id.startsWith("unipile:sales-navigator-probe"))).toBe(false);
  });
});

describe("why a search stopped (30 Nov 2026)", () => {
  it("names the places a search ran without, and what to do", async () => {
    const { explainSearchStop } = await import("../src/jobs/issues.js");
    const text = explainSearchStop(
      { reason: "Nobody scored above the minimum fit of 60.", scored: 49, bestScore: 35, disqualified: 45 },
      ['LinkedIn has no location called "New York, NY", so it was left out of the search.', 'LinkedIn has no location called "White Plains, NY", so it was left out of the search.'],
    );
    expect(text).toContain("49 scored, best 35 of 100, 45 ruled out.");
    expect(text).toContain("Searched without New York, NY, White Plains, NY");
  });

  it("says when the search worked and the strategy is too broad", async () => {
    const { explainSearchStop } = await import("../src/jobs/issues.js");
    const text = explainSearchStop(
      { reason: "Nobody scored above the minimum fit of 60.", scored: 10, bestScore: 45, disqualified: 0 },
      ["Nobody matched inside those industries, so the industry filter was dropped. Read the names carefully."],
    );
    expect(text).toContain("The search ran as asked (without its industry filter)");
    expect(text).toContain("Add a sharper keyword");
  });

  it("carries the notes of the last search into the row, even from an earlier event", async () => {
    const issues = await harness((db) =>
      db.seed("events", [
        { workspace_id: WS, name: "campaign.extended", subject_id: "c1", payload: { filterNotes: ['LinkedIn has no location called "Garden City, NY", so it was left out of the search.'] }, created_at: "2026-10-04T10:00:00Z" },
        { workspace_id: WS, name: "targeting.stopped", subject_id: "cp1", payload: { reason: "Nobody scored above the minimum fit of 60.", scored: 5, bestScore: 20, disqualified: 5 }, created_at: "2026-10-05T10:00:00Z" },
      ]),
    );
    const row = issues.find((i) => i.id.startsWith("campaigns:targeting:"));
    expect(row?.detail).toContain("Searched without Garden City, NY");
  });

  it("offers to search the stopped campaign again now (4 Dec 2026)", async () => {
    const CAMPAIGN = "44444444-4444-4444-8444-444444444444";
    const issues = await harness((db) =>
      db.seed("events", [
        { workspace_id: WS, name: "targeting.stopped", subject_id: "cp1", payload: { reason: "Nobody scored above the minimum fit of 60.", campaignId: CAMPAIGN }, created_at: "2026-10-05T10:00:00Z" },
      ]),
    );
    const row = issues.find((i) => i.id.startsWith("campaigns:targeting:"));
    expect(row?.action).toEqual({ op: "campaign-search", label: "Search again", fields: { campaignId: CAMPAIGN } });
  });
});
