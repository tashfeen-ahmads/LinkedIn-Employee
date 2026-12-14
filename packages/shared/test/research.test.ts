import { describe, expect, it } from "vitest";
import {
  EMPTY_SITE_FACTS,
  capUncitedFit,
  checkHooks,
  checkSiteFacts,
  citesResearch,
  groundedOnHeadlineOnly,
  type ProspectResearch,
} from "../src/index.js";

/* Rule 73: every fact the research produces is checked in code. */

describe("site facts keep only what a read page says", () => {
  it("drops a fact whose source page was never read, and an unsourced price", () => {
    const out = checkSiteFacts(
      {
        ...EMPTY_SITE_FACTS,
        services: [
          { name: "Drain cleaning", description: "", price: null, sourceUrl: "https://lee.com/services/" },
          { name: "Invented", description: "", price: null, sourceUrl: "https://lee.com/never-read" },
        ],
        pricing: { published: true, summary: "$99 call-out", sourceUrl: "https://lee.com/made-up" },
      },
      ["https://lee.com/services"],
    );
    expect(out.services.map((s) => s.name)).toEqual(["Drain cleaning"]);
    expect(out.pricing).toEqual({ published: false, summary: "Not published", sourceUrl: null });
  });
});

describe("research hooks and citations", () => {
  it("keeps a hook only when its quote is in its source", () => {
    const hooks = checkHooks(
      [
        { text: "New lot", source: "about", quote: "opened a second lot" },
        { text: "Award", source: "about", quote: "dealer of the year" },
      ],
      { about: "We just opened a second lot in Dayton." },
    );
    expect(hooks.map((h) => h.text)).toEqual(["New lot"]);
  });

  const research: ProspectResearch = {
    status: "done",
    profile: { headline: "Owner, Lee RV", about: "We just opened a second lot in Dayton.", experience: [] },
    posts: [],
    company: null,
    companySite: null,
    hooks: [],
  };
  const generic = ["Owner, Lee RV", "Owner", "Lee RV", "Jane"];

  it("a note citing the research passes and a headline-only note fails", () => {
    expect(citesResearch("Hi Jane, congrats on the second lot in Dayton.", { research, generic })).toBe(true);
    expect(citesResearch("Hi Jane, great to see another owner at Lee RV.", { research, generic })).toBe(false);
  });

  it("the headline is a title for the thin-note check", () => {
    expect(groundedOnHeadlineOnly(["Owner, Lee RV"], { headline: "Owner, Lee RV" })).toBe(true);
  });
});

describe("a fit above the cap quotes the profile", () => {
  const person = { headline: "Owner", about: "I run a two-agent residential brokerage in Austin; almost all our listings come from past clients." };
  it("keeps a quoted score and caps an unquoted or invented one", () => {
    expect(capUncitedFit(92, ["residential brokerage in Austin"], person)).toBe(92);
    expect(capUncitedFit(92, null, person)).toBe(75);
    expect(capUncitedFit(92, ["forty car dealerships"], person)).toBe(75);
  });
});
