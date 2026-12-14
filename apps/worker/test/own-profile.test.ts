import { describe, expect, it } from "vitest";
import { MockLinkedInProvider } from "@le/linkedin";
import { FakeDb } from "./fake-db.js";
import type { WorkerContext } from "../src/context.js";
import { readOwnProfiles, renderOwnProfile, repBioFrom } from "../src/jobs/own-profile.js";

/*
 * Rule 74: the rep's own LinkedIn profile is read, so the writers know who is
 * sending. `profile_url` was empty on every account and the bio was the only
 * description of the rep.
 */

const WORKSPACE = "11111111-1111-4111-8111-111111111111";
const USER = "77777777-7777-4777-8777-777777777777";

function harness(bio: string | null = null) {
  const db = new FakeDb();
  const linkedin = new MockLinkedInProvider();
  linkedin.ownProfile = {
    providerId: "ME1",
    linkedinUrl: "https://www.linkedin.com/in/sam-rep",
    firstName: "Sam",
    lastName: "Rep",
    headline: "Founder, Lee Plumbing",
    about: "I have fixed Charlotte's pipes for twenty years. Now I run a team of eight.",
    location: "Charlotte",
    experience: [{ title: "Founder", company: "Lee Plumbing", companyId: null, start: null, end: null, description: null }],
  };
  linkedin.posts = {
    ME1: [
      { socialId: "p1", url: null, text: "Winter is when pipes burst. Here is the one valve every homeowner should know about.", postedAt: null, isRepost: false, canReact: true, canComment: true },
      { socialId: "p2", url: null, text: "Someone else's words, reposted here for everyone to see today.", postedAt: null, isRepost: true, canReact: true, canComment: true },
    ],
  };
  db.seed("linkedin_accounts", [{ id: "acc", workspace_id: WORKSPACE, user_id: USER, provider_account_id: "prov", status: "active", profile_url: null, own_profile_read_at: null }]);
  db.seed("profiles", [{ id: USER, full_name: "Sam", bio }]);
  db.seed("events", []);
  const ctx = { db: db.asDb(), linkedin } as unknown as WorkerContext;
  return { db, ctx, linkedin };
}

describe("the rep's own profile", () => {
  it("is stored with their headline, about and own posts, and fills the empty profile address", async () => {
    const { db, ctx } = harness();
    expect(await readOwnProfiles(ctx)).toBe(1);
    const row = db.find("linkedin_accounts", { id: "acc" })!;
    expect(row.profile_url).toBe("https://www.linkedin.com/in/sam-rep");
    const own = row.own_profile as { headline: string; posts: string[] };
    expect(own.headline).toBe("Founder, Lee Plumbing");
    // Their own words only: a repost is somebody else's voice.
    expect(own.posts).toHaveLength(1);
    expect(row.own_profile_read_at).toBeTruthy();
  });

  it("fills an empty bio, and never overwrites one the rep wrote", async () => {
    const empty = harness(null);
    await readOwnProfiles(empty.ctx);
    expect(empty.db.find("profiles", { id: USER })!.bio).toMatch(/^Founder, Lee Plumbing/);

    const written = harness("I write my own bio.");
    await readOwnProfiles(written.ctx);
    expect(written.db.find("profiles", { id: USER })!.bio).toBe("I write my own bio.");
  });

  it("is read once, and a failed read is asked again later", async () => {
    const { db, ctx, linkedin } = harness();
    linkedin.ownProfile = null;
    expect(await readOwnProfiles(ctx)).toBe(0);
    expect(db.find("linkedin_accounts", { id: "acc" })!.own_profile_read_at).toBeNull();
    linkedin.ownProfile = { providerId: "ME1", linkedinUrl: "u", firstName: "S", lastName: "R", headline: "h", about: null, location: null, experience: [] };
    expect(await readOwnProfiles(ctx)).toBe(1);
    expect(await readOwnProfiles(ctx)).toBe(0);
  });

  it("renders for a writer", () => {
    expect(repBioFrom({ headline: "Founder", about: "I have fixed pipes for twenty years. And more.", location: null, experience: [], posts: [] })).toBe("Founder. I have fixed pipes for twenty years.");
    expect(renderOwnProfile({ headline: "Founder", posts: ["Winter pipes"] })).toContain('"Winter pipes"');
    expect(renderOwnProfile(null)).toBe("");
  });
});
