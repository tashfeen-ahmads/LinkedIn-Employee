import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LINKEDIN_LIMITS } from "@le/shared";
import { fakeSupabase, type FakeCall, type FakeResult } from "./fake-supabase";
import { buildPersonFile, webHref, type PersonFileInput } from "../src/lib/person-research";
import { PersonFileView } from "../src/components/person-file";

/*
 * A customer can see what Nora read about a person and why it wrote what it
 * wrote (rule 74), and is told the truth when nothing was read.
 */

// The app's tsconfig leaves JSX to Next, so the component compiled here looks for a global.
vi.stubGlobal("React", React);

let db: ReturnType<typeof fakeSupabase>;
vi.mock("@/lib/supabase-server", () => ({ createClient: async () => db.client }));
vi.mock("@/lib/workspace", () => ({ requireSession: async () => ({ userId: "user-1", workspaceId: "ws-1" }) }));
const { openPersonFile } = await import("../src/lib/person-research-actions");

const PERSON_ID = "11111111-1111-4111-8111-111111111111";
const CAMPAIGN_ID = "22222222-2222-4222-8222-222222222222";

const person = {
  first_name: "Jane",
  last_name: "Lee",
  headline: "Owner, Lee RV",
  title: "Owner",
  company: "Lee RV",
  location: "Dayton, Ohio",
  fit_score: 88,
  fit_reasons: ["Runs an independent dealership"],
};

const research = {
  status: "done",
  profile: {
    headline: "Owner, Lee RV",
    about: "We just opened a second lot in Dayton.",
    experience: [{ title: "Owner", company: "Lee RV", start: "2014", description: null }],
  },
  posts: [
    { summary: "Hiring technicians before spring", hook: "three technicians before spring", url: "https://www.linkedin.com/posts/1", postedAt: "2026-12-01T10:00:00Z" },
  ],
  company: { name: "Lee RV", description: "Sells used motorhomes.", industry: "Retail", size: "11-50", website: "https://leerv.com", specialties: [] },
  company_site: { url: "https://www.leerv.com/", summary: "Family dealership with a workshop." },
  hooks: [
    { text: "Opened another lot", source: "about", quote: "opened a second lot" },
    { text: "Runs a workshop", source: "company_site", quote: "dealership with a workshop" },
  ],
  researched_at: "2026-12-10T12:00:00Z",
};

const placement = {
  status: "accepted",
  invited_at: "2026-12-11T12:00:00Z",
  invite_note: "Hi Jane, congrats on the second lot, that is a big step.",
  invite_note_grounding: ["We just opened a second lot in Dayton."],
  invite_note_edited: false,
  invite_note_sent: true,
  first_message: "Thanks Jane. Finding three technicians before spring sounds hard, how is it going?",
};

const build = (over: Partial<PersonFileInput> = {}) =>
  buildPersonFile({ person, research, placement, campaignName: "Ohio dealers", strategyName: "RV dealers", timezone: "UTC", ...over });
const html = (over: Partial<PersonFileInput> = {}, onCampaign = false) =>
  renderToStaticMarkup(React.createElement(PersonFileView, { file: build(over), onCampaign }));

describe("what the file shows", () => {
  it("shows the role, About, posts, company, website, hooks with their source, and the day it was read", () => {
    const out = html();
    for (const text of [
      "Nora read this on Dec 10, 2026.",
      "Owner, Lee RV",
      "We just opened a second lot in Dayton.",
      "Owner at Lee RV, since 2014",
      "Hiring technicians before spring",
      'href="https://www.linkedin.com/posts/1"',
      "Sells used motorhomes.",
      "Family dealership with a workshop.",
      "“opened a second lot”",
      "Their About section",
      "Match 88 out of 100 for RV dealers",
      "Runs an independent dealership",
    ]) {
      expect(out).toContain(text);
    }
  });

  it("marks which hook the note used and which post the first message used, and no others", () => {
    const file = build();
    expect(file.hooks.map((h) => [h.inNote, h.inFirstMessage])).toEqual([
      [true, false],
      [false, false],
    ]);
    expect(file.posts.map((p) => [p.inNote, p.inFirstMessage])).toEqual([[false, true]]);
    const out = html();
    expect(out.match(/Used in the note/g)).toHaveLength(1);
    expect(out.match(/Used in the first message/g)).toHaveLength(1);
  });

  it("does not credit a headline-only note to a hook", () => {
    const file = build({ placement: { ...placement, invite_note: "Hi Jane, always good to meet the owner of Lee RV.", invite_note_grounding: ["Owner, Lee RV"], first_message: null } });
    expect(file.hooks.some((h) => h.inNote)).toBe(false);
    expect(file.writing?.remarks).toContain("None of these was recognised in what was written to them.");
  });

  it("never says a note came from a reading made after it was sent", () => {
    const file = build({ placement: { ...placement, invited_at: "2026-12-01T12:00:00Z" } });
    expect([...file.hooks, ...file.posts].some((item) => item.inNote)).toBe(false);
    expect(file.writing?.remarks.join(" ")).toContain("after the invitation went out");
  });

  it("says when the invitation carried no note", () => {
    expect(build({ placement: { ...placement, invite_note_sent: false } }).writing?.remarks).toContain("The invitation went out without a note.");
  });

  it("does not repeat on a campaign card what the card already says", () => {
    const out = html({}, true);
    expect(out).not.toContain("Connection note");
    expect(out).not.toContain("Match 88");
    expect(out).toContain("Finding three technicians before spring");
  });
});

describe("a person who was not fully read", () => {
  it("says nobody read them, with the real daily limit, and shows no findings", () => {
    const out = html({ research: null, placement: { ...placement, status: "queued", invited_at: null, first_message: null } });
    expect(out).toContain("Nora has not read this person");
    expect(out).toContain(`at most ${LINKEDIN_LIMITS.profileViewsPerDay} profile visits a day`);
    expect(out).toContain("only some of the people on a list are read");
    expect(out).toContain("If they accept, Nora tries again");
    expect(out).not.toContain("Nora picked out");
    expect(out).not.toContain("Their role and About");
  });

  it("does not promise another try to somebody past their first message", () => {
    expect(build({ research: null, placement: { ...placement, status: "messaged_1" } }).status).not.toContain("tries again");
  });

  it("tells partial, skipped and failed apart from read", () => {
    const status = (value: string) => build({ research: { status: value, researched_at: research.researched_at } }).status;
    expect(status("partial")).toContain("read only part of this");
    expect(status("skipped")).toContain("the day's reading had run out");
    expect(status("failed")).toContain("could not");
    for (const value of ["partial", "skipped", "failed"]) expect(status(value)).not.toContain("Nora read this");
  });

  it("names what a file does not hold", () => {
    const file = build({ research: { ...research, posts: [], company_site: null } });
    expect(file.missing).toContain("recent posts of their own or a company website");
  });
});

describe("text somebody else wrote", () => {
  it("links only to web addresses", () => {
    expect(webHref("https://example.com/a")).toBe("https://example.com/a");
    for (const bad of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "//evil.com", "leerv.com", "https://linkedin.com@evil.com/", "", null, 7]) {
      expect(webHref(bad)).toBeNull();
    }
    const out = html({
      research: {
        ...research,
        posts: [{ ...research.posts[0], url: "javascript:alert(1)" }],
        company_site: { url: "javascript:alert(2)", summary: "Family dealership." },
      },
    });
    expect(out).not.toMatch(/href="javascript/i);
    expect(out).toContain("Family dealership.");
  });

  it("is drawn as text, and a malformed row does not break the screen", () => {
    const out = html({ research: { ...research, hooks: [{ text: "<img src=x>", source: "about", quote: "a <b>quote</b>" }] } });
    expect(out).not.toContain("<img");
    expect(out).not.toContain("<b>");
    expect(() => html({ research: { status: "odd", profile: "x", posts: { a: 1 }, company: [], company_site: 4, hooks: [null, "x", { text: 3 }, { text: "a", quote: "b", source: "toString" }] } })).not.toThrow();
  });
});

describe("opening a file", () => {
  let answers: Record<string, FakeResult>;
  beforeEach(() => {
    answers = {
      prospects: { data: { ...person, customer_profile_id: null } },
      prospect_research: { data: research },
      campaign_prospects: { data: [{ ...placement, campaign_id: CAMPAIGN_ID }] },
      campaigns: { data: { name: "Ohio dealers" } },
      profiles: { data: { timezone: "UTC" } },
    };
    db = fakeSupabase((call: FakeCall) => answers[call.table]);
  });

  it("reads one person, inside the caller's workspace", async () => {
    const result = await openPersonFile(PERSON_ID, CAMPAIGN_ID);
    expect(result.ok && result.file.hooks).toHaveLength(2);
    for (const table of ["prospects", "prospect_research", "campaign_prospects", "campaigns"]) {
      const call = db.calls.find((c) => c.table === table)!;
      expect(call.filters, table).toContainEqual(["eq", "workspace_id", "ws-1"]);
    }
    expect(db.calls.find((c) => c.table === "prospect_research")!.filters).toContainEqual(["eq", "prospect_id", PERSON_ID]);
    expect(db.calls.find((c) => c.table === "campaign_prospects")!.filters).toContainEqual(["eq", "campaign_id", CAMPAIGN_ID]);
    expect(db.calls.every((c) => c.op === "select")).toBe(true);
  });

  it("says a failed read failed, never that nobody was read (rule 17)", async () => {
    answers.prospect_research = { error: { message: "timeout" } };
    const result = await openPersonFile(PERSON_ID);
    expect(result).toEqual({ ok: false, message: expect.stringContaining("could not load") });
  });

  it("refuses an id that is not one", async () => {
    expect((await openPersonFile("x,y")).ok).toBe(false);
    expect(db.calls).toHaveLength(0);
  });
});

describe("where it is", () => {
  const read = (path: string) => readFileSync(join(__dirname, "../src/app/app", path), "utf8");

  it("is on every person on both lists, and neither list loads the files itself", () => {
    const people = read("campaigns/[id]/people/page.tsx");
    const prospects = read("prospects/page.tsx");
    expect(people).toMatch(/<PersonResearch prospectId=\{prospect\.id\} campaignId=\{campaign\.id\}/);
    expect(prospects).toMatch(/<PersonResearch prospectId=\{prospect\.id\} name=/);
    for (const source of [people, prospects, read("campaigns/[id]/data.ts")]) expect(source).not.toContain("prospect_research");
  });
});
