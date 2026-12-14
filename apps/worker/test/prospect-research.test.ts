import { describe, expect, it } from "vitest";
import { MockLinkedInProvider } from "@le/linkedin";
import { LINKEDIN_LIMITS, citesResearch, groundedOnHeadlineOnly, renderResearch, type ProspectResearch } from "@le/shared";
import { FakeDb } from "./fake-db.js";
import type { WorkerContext } from "../src/context.js";
import { loadResearch, researchProspects, researchReadsLeft } from "../src/research.js";

/*
 * Rule 74: each prospect is read before the first touch, once, on the
 * campaign's seat, and every LinkedIn read is counted against the view
 * allowance the warm-up shares (rules 2 and 4).
 */

const WORKSPACE = "11111111-1111-4111-8111-111111111111";
const USER = "77777777-7777-4777-8777-777777777777";
const NOW = new Date("2026-12-14T15:00:00Z");

function harness(options: { viewsToday?: number; distill?: unknown } = {}) {
  const db = new FakeDb();
  const linkedin = new MockLinkedInProvider();
  db.seed("linkedin_accounts", [
    {
      id: "acc",
      workspace_id: WORKSPACE,
      user_id: USER,
      provider_account_id: "prov",
      status: "active",
      connected_at: "2026-11-01T00:00:00Z",
      first_action_at: "2026-11-01T00:00:00Z",
      invites_today: 0,
      invites_this_week: 0,
      messages_today: 0,
      profile_views_today: options.viewsToday ?? 0,
      counters_reset_on: "2026-12-14",
    },
  ]);
  db.seed("profiles", [{ id: USER, timezone: "UTC" }]);
  db.seed("prospects", [
    { id: "pa", workspace_id: WORKSPACE, provider_id: "A", about: null, industry: null, company_size: null },
    { id: "pb", workspace_id: WORKSPACE, provider_id: "B", about: null, industry: null, company_size: null },
  ]);
  db.seed("prospect_research", []);
  linkedin.profiles.set("A", {
    providerId: "A",
    linkedinUrl: "https://www.linkedin.com/in/jane",
    firstName: "Jane",
    lastName: "Lee",
    headline: "Owner, Lee RV",
    about: "Twenty years selling RVs in Ohio. We just opened a second lot in Dayton.",
  });
  linkedin.experience = { A: [{ title: "Owner", company: "Lee RV", companyId: "c1", start: "2015", end: null, description: null }] };
  linkedin.posts = {
    A: [{ socialId: "s1", url: "https://li/p/1", text: "Our Dayton lot opened Saturday and we sold four travel trailers before noon.", postedAt: "2026-12-10", isRepost: false, canReact: true, canComment: true }],
  };
  linkedin.companies = { c1: { id: "c1", name: "Lee RV", description: "RV dealer in Ohio.", industry: "Retail", size: "11-50", website: null, specialties: [] } };
  const calls: string[] = [];
  const ctx = {
    db: db.asDb(),
    linkedin,
    agentsFor: () => ({
      workspaceId: WORKSPACE,
      recordCall: async () => {},
      client: {
        models: { writer: "w", classifier: "c" },
        complete: async (request: { user: string }) => {
          calls.push(request.user);
          return {
            usage: { inputTokens: 1, outputTokens: 1, cacheReadTokens: 0 },
            refusal: null,
            incomplete: null,
            parsed: options.distill ?? {
              companySummary: "An RV dealer with two lots in Ohio.",
              siteSummary: null,
              posts: [{ index: 0, summary: "Their new Dayton lot opened.", hook: "sold four travel trailers before noon" }],
              hooks: [
                { text: "They just opened a second lot in Dayton", source: "about", quote: "opened a second lot in Dayton" },
                { text: "Invented award", source: "about", quote: "won dealer of the year" },
              ],
            },
          };
        },
      },
    }),
  } as unknown as WorkerContext;
  return { db, ctx, linkedin, calls };
}

const targets = [
  { prospectId: "pa", providerId: "A", name: "Jane Lee" },
  { prospectId: "pb", providerId: "B", name: "Bo Kim" },
];

describe("prospect research", () => {
  it("reads profile, posts and company, counts every read as a view, and keeps only real hooks", async () => {
    const { db, ctx } = harness();
    const files = await researchProspects(ctx, { workspaceId: WORKSPACE, linkedinAccountId: "acc", targets: [targets[0]!], now: NOW });
    const file = files.get("pa")!;
    expect(file.status).toBe("done");
    expect(file.posts[0]!.hook).toBe("sold four travel trailers before noon");
    expect(file.company?.name).toBe("Lee RV");
    // A quote nobody wrote is an invented fact about a real person.
    expect(file.hooks.map((h) => h.quote)).toEqual(["opened a second lot in Dayton"]);
    // Profile, posts, company page: three reads, three views counted (rule 2).
    expect(db.find("linkedin_accounts", { id: "acc" })!.profile_views_today).toBe(3);
    expect(db.find("prospect_research", { prospect_id: "pa" })!.reads_spent).toBe(3);
    // The empty columns the audit found are filled.
    expect(db.find("prospects", { id: "pa" })!.industry).toBe("Retail");
  });

  it("reads each person once: a fresh file is reused and costs nothing", async () => {
    const { db, ctx, linkedin } = harness();
    await researchProspects(ctx, { workspaceId: WORKSPACE, linkedinAccountId: "acc", targets: [targets[0]!], now: NOW });
    const again = await researchProspects(ctx, { workspaceId: WORKSPACE, linkedinAccountId: "acc", targets: [targets[0]!], now: NOW });
    expect(again.has("pa")).toBe(true);
    expect(linkedin.detailReads).toEqual(["A"]);
    expect(db.find("linkedin_accounts", { id: "acc" })!.profile_views_today).toBe(3);
  });

  it("never spends the views the day's invitations need", async () => {
    const reserved = LINKEDIN_LIMITS.profileViewsPerDay - researchReadsLeft({ profileViewsToday: 0, firstActionAt: new Date("2026-11-01") }, NOW);
    expect(reserved).toBeGreaterThan(0);
    const { ctx, linkedin } = harness({ viewsToday: LINKEDIN_LIMITS.profileViewsPerDay - reserved - 1 });
    const files = await researchProspects(ctx, { workspaceId: WORKSPACE, linkedinAccountId: "acc", targets, now: NOW });
    // One read left is not a whole pass: nobody is half-researched.
    expect(files.size).toBe(0);
    expect(linkedin.detailReads).toEqual([]);
  });

  it("a person whose profile cannot be read is written to as before", async () => {
    const { ctx, linkedin } = harness();
    linkedin.profileError = new Error("422 cannot access profile");
    const files = await researchProspects(ctx, { workspaceId: WORKSPACE, linkedinAccountId: "acc", targets, now: NOW });
    expect(files.size).toBe(0);
  });

  it("an old file is read again", async () => {
    const { db, ctx } = harness();
    db.seed("prospect_research", [
      { prospect_id: "pa", workspace_id: WORKSPACE, status: "done", profile: null, posts: [], company: null, company_site: null, hooks: [], researched_at: "2026-10-01T00:00:00Z" },
    ]);
    expect((await loadResearch(ctx, WORKSPACE, ["pa"], NOW)).size).toBe(0);
  });
});

describe("a first touch cites the research (rule 74)", () => {
  const research: ProspectResearch = {
    status: "done",
    profile: { headline: "Owner, Lee RV", about: "Twenty years selling RVs in Ohio. We just opened a second lot in Dayton.", experience: [] },
    posts: [{ summary: "Their new Dayton lot opened.", hook: "sold four travel trailers before noon", url: null, postedAt: null }],
    company: null,
    companySite: null,
    hooks: [{ text: "They just opened a second lot in Dayton", source: "about", quote: "opened a second lot in Dayton" }],
  };
  const generic = ["Owner, Lee RV", "Owner", "Lee RV", "Columbus, Ohio", "Jane", "Lee"];

  it("passes a note that mentions something only the research says", () => {
    expect(citesResearch("Hi Jane, congrats on the second lot in Dayton. Four trailers before noon is a strong opening.", { research, generic })).toBe(true);
  });

  it("fails a note built from the headline alone", () => {
    expect(citesResearch("Hi Jane, saw you own Lee RV in Ohio. Would be good to connect.", { research, generic })).toBe(false);
  });

  it("renders a file for a writer and nothing for an empty one", () => {
    expect(renderResearch(research)).toContain("second lot in Dayton");
    expect(renderResearch({ ...research, profile: null, posts: [], hooks: [] })).toBeUndefined();
  });

  it("calls a note grounded on the headline thin (titleOnly missed it)", () => {
    expect(groundedOnHeadlineOnly(["Owner, Lee RV"], { headline: "Owner, Lee RV", title: null, company: null })).toBe(true);
    expect(groundedOnHeadlineOnly(["opened a second lot in Dayton"], { headline: "Owner, Lee RV", title: "Owner", company: "Lee RV" })).toBe(false);
  });
});
