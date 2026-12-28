import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UnipileError } from "@le/linkedin";
import { IMPORT_FILE_MAX_BYTES, IMPORT_HOLD_UNTIL, IMPORT_MAX_WAITING } from "@le/shared";
import { ACCOUNT, CAMPAIGN, harness, memoryQueue, USER, WORKSPACE } from "./loop-harness.js";

/*
 * A customer's own people (rule 82). What must hold: nobody the workspace has
 * already dealt with is added or contacted, nobody is invited before LinkedIn
 * has said who they are, every look comes off the one viewing allowance, and
 * an upload sends nothing.
 */

const rewrite = vi.fn();
vi.mock("../src/jobs/rewrite-notes.js", async (original) => ({
  ...(await original<typeof import("../src/jobs/rewrite-notes.js")>()),
  rewriteCampaignNotes: (...args: unknown[]) => rewrite(...args),
}));

const { importLeads, LOOKUP_FAILED_EVENT, openImportedProfiles } = await import("../src/jobs/import-leads.js");
const { runCampaignTick } = await import("../src/jobs/campaign-tick.js");
const { runLinkedInAction } = await import("../src/jobs/linkedin-action.js");
const { sendOneNow } = await import("../src/jobs/send-one.js");
const { createServer } = await import("../src/server.js");

const NOW = new Date("2026-12-28T12:00:00Z");
const OTHER_WORKSPACE = "99999999-9999-4999-8999-999999999999";

type Setup = ReturnType<typeof harness>;

function setup(options: Parameters<typeof harness>[1] = {}, status = "draft"): Setup {
  const h = harness(NOW, options);
  Object.assign(h.db.find("campaigns", { id: CAMPAIGN })!, { status, name: "Owners", customer_profile_id: "cp-1" });
  return h;
}

function add(h: Setup, text: string, more: Partial<Parameters<typeof importLeads>[1]> = {}) {
  return importLeads(
    h.ctx,
    { workspaceId: WORKSPACE, userId: USER, campaignId: CAMPAIGN, text, mapping: { link: 0, company: 1, firstName: 2 }, hasHeader: false, confirm: true, acceptsNoReview: false, ...more },
    NOW,
  );
}

const reasons = (r: Awaited<ReturnType<typeof importLeads>>) => (r.ok ? r.summary.rows.map((row) => row.reason) : r.error);
const place = (h: Setup, index = 0) => h.db.rows("campaign_prospects")[index]!;

/** What LinkedIn answers for one public name. */
function onLinkedIn(h: Setup, slug: string, more: Record<string, unknown> = {}) {
  h.linkedin.profiles.set(slug, {
    providerId: `ACoAA${slug}`,
    linkedinUrl: `https://www.linkedin.com/in/${slug}`,
    firstName: "Real",
    lastName: "Name",
    headline: "Owner at Realco",
    title: "Owner",
    company: "Realco",
    ...more,
  } as never);
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  rewrite.mockReset().mockResolvedValue({ ok: true, rewritten: 1, unanswered: 0 });
});
afterEach(() => void vi.useRealTimers());

describe("adding a list", () => {
  it("previews without writing, then saves each person held", async () => {
    const h = setup();
    const preview = await add(h, "linkedin.com/in/ann,Acme,Ann", { confirm: false });
    expect(preview).toMatchObject({ ok: true, summary: { adding: 1, days: 1 } });
    expect(h.db.rows("prospects")).toHaveLength(0);
    expect(h.db.rows("events")).toHaveLength(0);

    await add(h, "linkedin.com/in/ann,Acme,Ann");
    expect(h.db.rows("prospects")).toMatchObject([{ linkedin_url: "linkedin.com/in/ann", company: "Acme", first_name: "Ann", provider_id: null, workspace_id: WORKSPACE }]);
    expect(place(h)).toMatchObject({ status: "queued", next_action_at: IMPORT_HOLD_UNTIL, campaign_id: CAMPAIGN });
  });

  it("sends nothing, opens nothing and never launches the draft", async () => {
    const h = setup();
    await add(h, "linkedin.com/in/ann");
    expect(h.db.find("campaigns", { id: CAMPAIGN })!.status).toBe("draft");
    expect(h.linkedin.sentInvitations).toHaveLength(0);
    expect(h.db.find("linkedin_accounts", { id: ACCOUNT })!.profile_views_today).toBe(0);
  });

  it("answers every row, and refuses everybody the workspace has already dealt with", async () => {
    const h = setup();
    const person = (slug: string, more = {}, cp: Record<string, unknown> | null = null) => {
      h.db.seed("prospects", [{ id: slug, workspace_id: WORKSPACE, linkedin_url: `linkedin.com/in/${slug}`, do_not_contact: false, last_contacted_at: null, ...more }]);
      if (cp) h.db.seed("campaign_prospects", [{ workspace_id: WORKSPACE, prospect_id: slug, ...cp }]);
    };
    person("written", { last_contacted_at: "2026-01-01T00:00:00Z" });
    person("barred", { do_not_contact: true });
    person("stopped", {}, { campaign_id: "c-2", status: "opted_out" });
    person("elsewhere", {}, { campaign_id: "c-2", status: "queued" });
    person("here", {}, { campaign_id: CAMPAIGN, status: "queued" });
    person("found");
    person("josé");
    h.db.seed("exclusions", [
      { workspace_id: WORKSPACE, kind: "company", value: "bigco", raw_value: "BigCo", reason: null },
      { workspace_id: WORKSPACE, kind: "person", value: "linkedin.com/in/ex", raw_value: "ex", reason: null },
    ]);
    const before = h.db.rows("prospects").length;
    const result = await add(
      h,
      ["written", "barred", "stopped", "elsewhere", "here", "found", "jos%C3%A9", "ex", "new,BigCo Inc.", "fine", "FINE/?x=1"].map((s) => `https://www.linkedin.com/in/${s}`).join("\n") + "\nnot a link",
    );
    expect(reasons(result)).toEqual([
      "Already contacted",
      "Marked do not contact",
      "Asked not to be contacted",
      "Already on another campaign",
      "Already on this campaign",
      "Already in your prospects",
      "Already in your prospects",
      "On your exclusion list (excluded: ex)",
      "On your exclusion list (excluded: BigCo)",
      null,
      "The same person as row 10",
      "This is not a LinkedIn link",
    ]);
    expect(h.db.rows("prospects")).toHaveLength(before + 1);
  });

  it("does not see another workspace's people or campaigns", async () => {
    const h = setup();
    h.db.seed("prospects", [{ id: "x", workspace_id: OTHER_WORKSPACE, linkedin_url: "linkedin.com/in/ann", do_not_contact: true }]);
    expect(reasons(await add(h, "linkedin.com/in/ann"))).toEqual([null]);
    h.db.seed("workspaces", [{ id: OTHER_WORKSPACE, plan: "free", seats: 1 }]);
    expect(await add(h, "linkedin.com/in/bob", { workspaceId: OTHER_WORKSPACE })).toEqual({ ok: false, error: "That campaign is not in this workspace." });
    expect(h.db.rows("campaign_prospects")).toHaveLength(1);
  });

  it("needs the customer's word before adding to a running campaign", async () => {
    expect(await add(setup({}, "paused"), "linkedin.com/in/ann")).toMatchObject({ ok: false });
    const h = setup({}, "running");
    expect(await add(h, "linkedin.com/in/ann")).toMatchObject({ ok: false });
    expect(h.db.rows("prospects")).toHaveLength(0);
    expect(await add(h, "linkedin.com/in/ann", { acceptsNoReview: true })).toMatchObject({ ok: true });
    expect(h.db.rows("prospects")).toHaveLength(1);
  });

  it("adds nobody to a finished campaign, without a plan, or with LinkedIn disconnected", async () => {
    expect(await add(setup({}, "archived"), "linkedin.com/in/ann")).toMatchObject({ ok: false });
    expect(await add(setup({ account: { status: "reauth_required" } }), "linkedin.com/in/ann")).toMatchObject({ ok: false });
    const h = setup();
    Object.assign(h.db.find("workspaces", { id: WORKSPACE })!, { subscription_status: "canceled", plan: "pro" });
    expect(await add(h, "linkedin.com/in/ann")).toMatchObject({ ok: false });
    expect(h.db.rows("prospects")).toHaveLength(0);
  });

  it("adds nobody when it cannot read who is known", async () => {
    const h = setup();
    const from = h.db.from.bind(h.db);
    const failing: Record<string, unknown> = {};
    for (const step of ["select", "eq", "in"]) failing[step] = () => failing;
    failing.then = (done: (v: unknown) => void) => done({ data: null, error: { message: "timeout" } });
    h.ctx.db = { from: (t: string) => (t === "prospects" ? failing : from(t as never)), rpc: h.db.rpc.bind(h.db) } as never;
    await expect(add(h, "linkedin.com/in/ann")).rejects.toThrow("could not check");
    expect(h.db.rows("campaign_prospects")).toHaveLength(0);
  });

  it("never leaves a person on no campaign when their place cannot be written", async () => {
    const h = setup();
    const from = h.db.from.bind(h.db);
    h.ctx.db = {
      rpc: h.db.rpc.bind(h.db),
      from: (t: string) => {
        const table = from(t as never) as unknown as { insert: unknown };
        if (t === "campaign_prospects") table.insert = async () => ({ error: { message: "nope" } });
        return table;
      },
    } as never;
    await expect(add(h, "linkedin.com/in/ann")).rejects.toThrow("could not put");
    expect(h.db.rows("prospects")).toHaveLength(0);
  });

  it("holds the waiting list to its cap and records counts, never names", async () => {
    const h = setup();
    h.db.seed("campaign_prospects", Array.from({ length: IMPORT_MAX_WAITING }, () => ({ workspace_id: WORKSPACE, campaign_id: CAMPAIGN, prospect_id: "p", status: "queued", next_action_at: IMPORT_HOLD_UNTIL })));
    expect(await add(h, "linkedin.com/in/ann")).toMatchObject({ ok: false });
    const other = setup();
    await add(other, "linkedin.com/in/ann,Acme,Ann\nx");
    const event = other.db.find("events", { name: "campaign.people_imported" })!;
    expect(event.payload).toEqual({ rows: 2, added: 1, leftOut: 1 });
  });
});

describe("before a profile is opened", () => {
  it("nobody is invited or viewed, by the loop, the send path or Send one now", async () => {
    const h = setup({}, "running");
    await add(h, "linkedin.com/in/ann", { acceptsNoReview: true });
    const { queues, jobs } = memoryQueue();
    await runCampaignTick(h.db.asDb(), queues, NOW);
    expect(jobs.size).toBe(0);
    for (const kind of ["invite", "warm_up"] as const) {
      await runLinkedInAction(h.ctx, { kind, workspaceId: WORKSPACE, campaignProspectId: place(h).id as string });
    }
    expect(place(h).status).toBe("queued");
    expect(await sendOneNow(h.ctx, { workspaceId: WORKSPACE, campaignId: CAMPAIGN })).toMatchObject({ ok: false, detail: expect.stringContaining("still opening") });
    expect(h.linkedin.sentInvitations).toHaveLength(0);
  });

  it("does not keep people who are ready waiting behind a long list", async () => {
    const h = setup({}, "running");
    for (let i = 0; i < 160; i++) h.prospect({ next_action_at: IMPORT_HOLD_UNTIL, created_at: "2026-12-01T00:00:00Z" }, { provider_id: null });
    h.prospect({ id: "ready", created_at: "2026-12-20T00:00:00Z" });
    const { queues, jobs } = memoryQueue();
    await runCampaignTick(h.db.asDb(), queues, NOW);
    expect([...jobs.values()].map((j) => (j.data as { campaignProspectId: string }).campaignProspectId)).toEqual(["ready"]);
  });
});

describe("opening profiles", () => {
  const views = (h: Setup) => h.db.find("linkedin_accounts", { id: ACCOUNT })!.profile_views_today;

  it("takes LinkedIn's words over the file's, writes the note, then lets them be invited", async () => {
    const h = setup();
    await add(h, "linkedin.com/in/ann,Filed Co,Annie");
    onLinkedIn(h, "ann");
    rewrite.mockImplementation(async () => {
      expect(place(h).next_action_at).toBe(IMPORT_HOLD_UNTIL);
      return { ok: true, rewritten: 1, unanswered: 0 };
    });
    expect(await openImportedProfiles(h.ctx, NOW)).toBe(1);
    expect(h.db.rows("prospects")[0]).toMatchObject({ provider_id: "ACoAAann", company: "Realco", first_name: "Real" });
    expect(rewrite.mock.calls[0]![1]).toMatchObject({ campaignProspectId: place(h).id, onlyMissing: true, workspaceId: WORKSPACE });
    expect(place(h)).toMatchObject({ status: "queued", next_action_at: null, status_reason: null });
    expect(views(h)).toBe(1);
  });

  it("releases somebody whose note could not be written, on the campaign's own", async () => {
    const h = setup();
    await add(h, "linkedin.com/in/ann");
    onLinkedIn(h, "ann");
    rewrite.mockRejectedValue(new Error("model down"));
    await openImportedProfiles(h.ctx, NOW);
    expect(place(h).next_action_at).toBeNull();
  });

  it("opens one an account a run, and none with the day's spare views spent", async () => {
    const h = setup();
    await add(h, "linkedin.com/in/ann\nlinkedin.com/in/bob");
    onLinkedIn(h, "ann");
    onLinkedIn(h, "bob");
    await openImportedProfiles(h.ctx, NOW);
    expect(views(h)).toBe(1);
    // The gap every action keeps.
    await openImportedProfiles(h.ctx, NOW);
    expect(views(h)).toBe(1);

    // Five left of forty: they belong to the day's invitations.
    const spent = setup({ account: { profile_views_today: 35 } });
    await add(spent, "linkedin.com/in/ann");
    onLinkedIn(spent, "ann");
    await openImportedProfiles(spent.ctx, NOW);
    expect(views(spent)).toBe(35);
    expect(place(spent).next_action_at).toBe(IMPORT_HOLD_UNTIL);
  });

  it("waits outside sending hours, under a LinkedIn hold, a pause, a stopped plan and a paused campaign", async () => {
    const cases: Array<[string, (h: Setup) => void]> = [
      ["hours", (h) => (h.db.find("linkedin_accounts", { id: ACCOUNT })!.working_hours = { start: 1, end: 2, days: [1] })],
      ["hold", (h) => (h.db.find("linkedin_accounts", { id: ACCOUNT })!.invites_paused_until = "2026-12-29T00:00:00Z")],
      ["pause", (h) => h.db.seed("platform_settings", [{ outreach_paused_at: "2026-12-28T00:00:00Z", outreach_paused_reason: null, support_autopilot: true }])],
      ["plan", (h) => Object.assign(h.db.find("workspaces", { id: WORKSPACE })!, { subscription_status: "canceled", plan: "pro" })],
      ["campaign", (h) => (h.db.find("campaigns", { id: CAMPAIGN })!.status = "paused")],
    ];
    for (const [name, change] of cases) {
      const h = setup();
      await add(h, "linkedin.com/in/ann");
      onLinkedIn(h, "ann");
      change(h);
      await openImportedProfiles(h.ctx, NOW);
      expect(views(h), name).toBe(0);
      expect(place(h).next_action_at, name).toBe(IMPORT_HOLD_UNTIL);
    }
  });

  it("leaves out whoever turns out to be barred, known, hidden or lately withdrawn", async () => {
    const cases: Array<[string, (h: Setup) => void, string]> = [
      ["real company", (h) => h.db.seed("exclusions", [{ workspace_id: WORKSPACE, kind: "company", value: "realco", raw_value: "Realco", reason: null }]), "excluded"],
      ["known id", (h) => h.db.seed("prospects", [{ id: "old", workspace_id: WORKSPACE, linkedin_url: "linkedin.com/in/ann-old", provider_id: "ACoAAann" }]), "another link"],
      ["known address", (h) => {
        onLinkedIn(h, "ann", { linkedinUrl: "https://www.linkedin.com/in/ann-new" });
        h.db.seed("prospects", [{ id: "old", workspace_id: WORKSPACE, linkedin_url: "linkedin.com/in/ann-new", provider_id: "ACwAAother" }]);
      }, "another link"],
      ["hidden", (h) => onLinkedIn(h, "ann", { linkedinUrl: "https://www.linkedin.com/search/results/all/?keywords=x" }), "hides"],
      ["withdrawn", (h) => h.db.seed("events", [{ workspace_id: WORKSPACE, name: "linkedin.invitations_withdrawn", payload: { people: ["ACoAAann"] }, created_at: NOW.toISOString() }]), "withdrawn"],
      ["marked since", (h) => (h.db.rows("prospects")[0]!.do_not_contact = true), "do not contact"],
    ];
    for (const [name, change, said] of cases) {
      const h = setup();
      await add(h, "linkedin.com/in/ann");
      onLinkedIn(h, "ann");
      change(h);
      await openImportedProfiles(h.ctx, NOW);
      expect(place(h), name).toMatchObject({ status: "closed", next_action_at: null });
      expect(String(place(h).status_reason), name).toContain(said);
      expect(rewrite, name).not.toHaveBeenCalled();
    }
  });

  it("counts a look LinkedIn refused, closes a dead link and rests one that failed", async () => {
    const dead = setup();
    await add(dead, "linkedin.com/in/ann");
    dead.linkedin.profileError = new UnipileError("404: not found", 404, "not found");
    await openImportedProfiles(dead.ctx, NOW);
    expect(place(dead).status).toBe("closed");
    expect(views(dead)).toBe(1);

    // A fault with the account is not a fact about the person.
    const refused = setup();
    await add(refused, "linkedin.com/in/ann");
    refused.linkedin.profileError = new UnipileError("422: invalid account", 422, "invalid account");
    await openImportedProfiles(refused.ctx, NOW);
    expect(place(refused)).toMatchObject({ status: "queued", next_action_at: IMPORT_HOLD_UNTIL });

    const busy = setup();
    await add(busy, "linkedin.com/in/ann");
    busy.linkedin.profileError = new UnipileError("503", 503, "busy");
    await openImportedProfiles(busy.ctx, NOW);
    expect(place(busy)).toMatchObject({ status: "queued", next_action_at: IMPORT_HOLD_UNTIL });
    const later = new Date(NOW.getTime() + 3_600_000);
    await openImportedProfiles(busy.ctx, later);
    expect(views(busy)).toBe(1);
    busy.db.seed("events", Array.from({ length: 3 }, () => ({ workspace_id: WORKSPACE, name: LOOKUP_FAILED_EVENT, subject_id: place(busy).id, created_at: "2026-12-01T00:00:00Z" })));
    await openImportedProfiles(busy.ctx, new Date(NOW.getTime() + 7 * 3_600_000));
    expect(place(busy).status).toBe("closed");
  });

  it("asks for an accented name as one address part, and never looks twice after a restart", async () => {
    const h = setup();
    await add(h, "linkedin.com/in/josé");
    const asked: string[] = [];
    const get = h.linkedin.getProfile.bind(h.linkedin);
    h.linkedin.getProfile = async (input) => (asked.push(input.providerId), get(input));
    onLinkedIn(h, "jos%C3%A9");
    await openImportedProfiles(h.ctx, NOW);
    expect(asked).toEqual(["jos%C3%A9"]);

    place(h).next_action_at = IMPORT_HOLD_UNTIL;
    await openImportedProfiles(h.ctx, new Date(NOW.getTime() + 3_600_000));
    expect(asked).toHaveLength(1);
    expect(place(h).next_action_at).toBeNull();
  });
});

describe("POST /jobs/import-leads", () => {
  const SECRET = "internal-secret-at-least-32-characters-long";
  const body = { workspaceId: WORKSPACE, userId: USER, campaignId: CAMPAIGN, text: "linkedin.com/in/ann", mapping: { link: 0 }, hasHeader: false, confirm: true };
  function post(h: Setup, more = {}, secret = SECRET) {
    Object.assign(h.ctx.env, { INTERNAL_API_SECRET: SECRET, WORKER_URL: "http://worker.test" });
    return createServer(h.ctx, {} as never).request("/jobs/import-leads", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${secret}` },
      body: JSON.stringify({ ...body, ...more }),
    });
  }
  it("takes a member, and nobody else", async () => {
    const h = setup();
    expect((await post(h)).status).toBe(403);
    expect((await post(h, {}, "wrong")).status).toBe(401);
    h.db.seed("memberships", [{ workspace_id: WORKSPACE, user_id: USER, role: "member" }]);
    const res = await post(h);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ adding: 1, waiting: 1 });
  });
  it("refuses a file over the size cap, in words", async () => {
    const h = setup();
    h.db.seed("memberships", [{ workspace_id: WORKSPACE, user_id: USER, role: "member" }]);
    for (const size of [IMPORT_FILE_MAX_BYTES + 1, IMPORT_FILE_MAX_BYTES * 3]) {
      const res = await post(h, { text: "x".repeat(size) });
      expect(res.status).toBe(413);
      expect(((await res.json()) as { error: string }).error).toContain("500 KB");
    }
    expect(h.db.rows("prospects")).toHaveLength(0);
  });
});
