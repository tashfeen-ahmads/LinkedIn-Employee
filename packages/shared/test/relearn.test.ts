import { describe, expect, it } from "vitest";
import { learnedFactsText, readLinkedInPage, relearnPlan, sellerBrief, type SiteFacts } from "../src/site-facts.js";

/*
 * Rule 80: Sage writes the strategies again from what Nora learned, on its
 * own only while nothing is approved or built, and the facts reach the
 * writers only once the owner confirms them.
 */

const BASE = {
  facts: 4,
  alreadyRelearned: false,
  researchRunning: false,
  readLinkedIn: true,
  hasBusiness: true,
  strategiesApproved: 0,
  campaignsFromStrategies: 0,
};

describe("relearnPlan", () => {
  it("rewrites on its own only with nothing approved or built and LinkedIn read", () => {
    expect(relearnPlan(BASE)).toBe("rewrite");
  });

  it("asks a person once a strategy is approved or a campaign built", () => {
    expect(relearnPlan({ ...BASE, strategiesApproved: 1 })).toBe("offer");
    expect(relearnPlan({ ...BASE, campaignsFromStrategies: 1 })).toBe("offer");
  });

  it("asks rather than rewrites when the run never read LinkedIn", () => {
    expect(relearnPlan({ ...BASE, readLinkedIn: false })).toBe("offer");
  });

  it("does nothing while reading, after a rewrite, with no facts or with no business", () => {
    for (const change of [{ researchRunning: true }, { alreadyRelearned: true }, { facts: 0 }, { hasBusiness: false }]) {
      expect(relearnPlan({ ...BASE, ...change })).toBe("none");
      expect(relearnPlan({ ...BASE, ...change, strategiesApproved: 2 })).toBe("none");
    }
  });
});

const FACTS: SiteFacts = {
  services: [{ name: "Drain cleaning", description: "Clears drains.", price: "from $149", sourceUrl: "https://lee.com/" }],
  pricing: { published: true, summary: "Service call $89", sourceUrl: "https://lee.com/pricing" },
  whoTheyServe: [{ text: "Charlotte homeowners", sourceUrl: "https://lee.com/" }],
  proof: [{ kind: "result", text: "40 units re-piped", client: "Oak Street", sourceUrl: "https://lee.com/" }],
  differentiators: [{ text: "Family owned since 1998", sourceUrl: "https://lee.com/" }],
  tone: { summary: "Plain.", samples: [] },
};

describe("learnedFactsText", () => {
  it("names every kind of fact, whole", () => {
    const text = learnedFactsText(FACTS);
    expect(text).toContain("- Drain cleaning: Clears drains. (from $149)");
    expect(text).toContain("- Charlotte homeowners");
    expect(text).toContain("- Oak Street: 40 units re-piped");
    expect(text).toContain("- Family owned since 1998");
    expect(text).toContain("Pricing: Service call $89");
  });

  it("caps a long list by count and never cuts a fact (rule 11)", () => {
    const long = "x".repeat(900);
    const many = { ...FACTS, services: Array.from({ length: 30 }, (_, i) => ({ ...FACTS.services[0]!, name: `S${i}`, description: long })) };
    const text = learnedFactsText(many);
    expect(text.split("\n").filter((l) => l.startsWith("- S"))).toHaveLength(12);
    expect(text).toContain(long);
  });
});

describe("readLinkedInPage", () => {
  it("is a company page, a showcase page or a profile, and nothing else", () => {
    expect(readLinkedInPage([{ url: "https://www.linkedin.com/company/acme" }])).toBe(true);
    expect(readLinkedInPage([{ url: "https://linkedin.com/in/sam" }])).toBe(true);
    expect(readLinkedInPage([{ url: "https://acme.test/linkedin.com/in/x" }, { url: 3 }])).toBe(false);
    expect(readLinkedInPage(null)).toBe(false);
  });
});

describe("sellerBrief and the approval stamp", () => {
  const spec = { companyName: "Lee", oneLiner: "Plumbing.", offering: "Plumbing", siteFacts: FACTS };
  it("confirmed, the writers get the facts", () => {
    const brief = sellerBrief(spec, { confirmed: true })!;
    expect(brief.confirmed).toBe(true);
    expect(brief.services[0]).toContain("Drain cleaning");
  });
  it("unconfirmed, stored facts are never used as if confirmed", () => {
    const brief = sellerBrief(spec, { confirmed: false })!;
    expect(brief.confirmed).toBe(false);
    expect(JSON.stringify(brief)).not.toContain("Drain cleaning");
    expect(brief).toEqual(sellerBrief({ ...spec, siteFacts: undefined }, { confirmed: false }));
  });
});
