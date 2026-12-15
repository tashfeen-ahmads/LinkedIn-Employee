import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { SiteFacts } from "@le/shared";
import { progressSentence, readReviewForm, readRun, safeReturn, withMessage } from "../src/lib/site-research";

/*
 * Rule 74: "Scrape my website" sits wherever a website field does, shows what
 * it found with sources, and nothing reaches a message until an owner or
 * admin confirms it. Confirming can correct and remove facts but never move a
 * fact onto a page that was not read.
 */

const READ = ["https://lee.com/", "https://lee.com/pricing", "https://lee.com/case-studies"];
const FACTS: SiteFacts = {
  services: [
    { name: "Drain cleaning", description: "Clears drains.", price: "from $149", sourceUrl: "https://lee.com/pricing" },
    { name: "Water heaters", description: "Installs.", price: null, sourceUrl: "https://lee.com/" },
  ],
  pricing: { published: true, summary: "Service call $89", sourceUrl: "https://lee.com/pricing" },
  whoTheyServe: [{ text: "Charlotte homeowners", sourceUrl: "https://lee.com/" }],
  proof: [{ kind: "case_study", text: "40 units re-piped", client: "Oak Street", sourceUrl: "https://lee.com/case-studies" }],
  differentiators: [],
  tone: { summary: "Plain.", samples: [] },
};

describe("the review form", () => {
  it("keeps corrections and removals, and the sources stay the pages read", () => {
    const form = new FormData();
    form.set("services.0.name", "Drain and sewer cleaning");
    form.set("services.0.description", "Clears drains and sewer lines.");
    form.set("services.0.price", "from $149");
    form.set("services.1.remove", "on");
    form.set("proof.0.text", "40 apartments re-piped in two weeks");
    const out = readReviewForm(form, FACTS, READ);
    expect(out.services).toHaveLength(1);
    expect(out.services[0]).toMatchObject({ name: "Drain and sewer cleaning", sourceUrl: "https://lee.com/pricing" });
    expect(out.proof[0]!.text).toBe("40 apartments re-piped in two weeks");
    expect(out.whoTheyServe[0]!.text).toBe("Charlotte homeowners");
  });

  it("an emptied fact is removed rather than stored blank", () => {
    const form = new FormData();
    form.set("who.0.text", "  ");
    expect(readReviewForm(form, FACTS, READ).whoTheyServe).toHaveLength(0);
  });

  it("never attaches a fact to a page that was not read", () => {
    const out = readReviewForm(new FormData(), FACTS, ["https://lee.com/"]);
    expect(out.services.map((s) => s.name)).toEqual(["Water heaters"]);
    expect(out.pricing.published).toBe(false);
    expect(out.proof).toHaveLength(0);
  });

  it("cannot turn an unpublished price into a published one", () => {
    const form = new FormData();
    form.set("pricing.summary", "$10 a month");
    const facts = { ...FACTS, pricing: { published: false, summary: "Not published", sourceUrl: null } };
    expect(readReviewForm(form, facts, READ).pricing).toEqual({ published: false, summary: "Not published", sourceUrl: null });
  });
});

describe("where the panel sends somebody", () => {
  it("only back to a page that carries the panel", () => {
    expect(safeReturn("/onboarding?step=business")).toBe("/onboarding?step=business");
    expect(safeReturn("https://evil.example.com")).toBe("/app/profile/company");
  });

  it("onboarding gets a code, never the action's words in the address bar (rule 65)", () => {
    expect(withMessage("/onboarding?step=business", "error", "anything")).toBe("/onboarding?step=business&error=site-research#website-research");
    expect(withMessage("/app/profile/company", "notice", "Reading")).toBe("/app/profile/company?notice=Reading#website-research");
  });
});

describe("a run on the screen", () => {
  it("says how far it has got", () => {
    const run = readRun({ id: "r", url: "https://lee.com", status: "reading", pages_read: 4, created_at: "x" })!;
    expect(progressSentence(run)).toBe("Reading your site: 4 pages so far.");
  });

  it("reads a damaged row as empty rather than throwing", () => {
    const run = readRun({ id: "r", url: "u", status: "done", pages: "nope", facts: { services: "x" } })!;
    expect(run.pages).toEqual([]);
    expect(run.facts).toBeNull();
  });
});

describe("the button is where the website fields are", () => {
  const src = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

  it("on onboarding's first step and on Profile, Company", () => {
    // Onboarding's one button reads the site whenever a website was given.
    expect(src("src/app/onboarding/steps.tsx")).toMatch(/name="scrape" value="1"/);
    expect(src("src/app/onboarding/steps.tsx")).toMatch(/Learn my business/);
    expect(src("src/app/onboarding/page.tsx")).toMatch(/<SiteResearchPanel/);
    expect(src("src/app/app/profile/company/page.tsx")).toMatch(/Scrape my website/);
    expect(src("src/app/app/profile/company/page.tsx")).toMatch(/<SiteResearchPanel/);
  });

  it("confirming is an owner's or admin's, and is what stamps the business approved", () => {
    const actions = src("src/lib/site-research-actions.ts");
    expect(actions).toMatch(/\["owner", "admin"\]\.includes\(session\.role\)/);
    expect(actions).toMatch(/approved_at: now/);
  });
});
