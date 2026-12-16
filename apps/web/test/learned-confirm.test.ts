import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { SiteFacts } from "@le/shared";
import { fakeSupabase, type FakeCall } from "./fake-supabase";
import { readRelearn, relearnReturn } from "../src/lib/relearn";
import { readLearnedUnconfirmed } from "../src/lib/needs-you-data";
import { readReviewForm, safeReturn } from "../src/lib/site-research";

/*
 * Rule 80, on the screens: what Nora learned is confirmed on setup's strategy
 * step through the same action as Profile, Company (which stamps the business
 * approved); a rewrite the worker stood aside from is offered to owners and
 * admins; and Needs you carries the unconfirmed facts until they are checked.
 */

const src = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

const FACTS: SiteFacts = {
  services: [{ name: "Drain cleaning", description: "Clears drains.", price: null, sourceUrl: "https://lee.com/" }],
  pricing: { published: false, summary: "Not published", sourceUrl: null },
  whoTheyServe: [{ text: "Charlotte homeowners", sourceUrl: "https://lee.com/" }],
  proof: [],
  differentiators: [],
  tone: { summary: "Plain.", samples: [] },
};

function db(tables: Partial<Record<string, unknown[]>>, error?: string) {
  return fakeSupabase((call: FakeCall) => (error === call.table ? { error: { message: "down" } } : { data: tables[call.table] ?? [] })).client;
}

const RUN = { id: "run-1", status: "done", facts: FACTS, pages: [{ url: "https://www.linkedin.com/company/lee" }] };

describe("the offer to rewrite", () => {
  it("is offered once a strategy is approved, and not after the rewrite was queued", async () => {
    const approved = { customer_profiles: [{ id: "p1", approved_at: "2026-12-01", do_not_pursue: false }], business_profiles: [{ id: "b" }] };
    expect((await readRelearn(db({ ...approved, website_research: [RUN] }), "w")).plan).toBe("offer");
    const queued = { name: "strategy.relearn_queued", subject_id: "run-1", created_at: new Date(Date.now() - 60 * 60_000).toISOString() };
    expect((await readRelearn(db({ ...approved, website_research: [RUN], events: [queued] }), "w")).plan).toBe("none");
  });

  it("says a rewrite is being written while it is, and stops saying it", async () => {
    const recent = { name: "strategy.relearn_queued", subject_id: "run-1", created_at: new Date().toISOString() };
    expect((await readRelearn(db({ website_research: [RUN], events: [recent], business_profiles: [{ id: "b" }] }), "w")).rewriting).toBe(true);
    const landed = [{ name: "strategy.relearned", subject_id: "run-1", created_at: new Date().toISOString() }, recent];
    expect((await readRelearn(db({ website_research: [RUN], events: landed, business_profiles: [{ id: "b" }] }), "w")).rewriting).toBe(false);
  });

  it("offers nothing when it could not look (rule 17)", async () => {
    const approved = { customer_profiles: [{ id: "p1", approved_at: "2026-12-01" }], business_profiles: [{ id: "b" }], website_research: [RUN] };
    expect(await readRelearn(db(approved, "events"), "w")).toEqual({ plan: "none", rewriting: false });
  });

  it("returns only to the two strategy screens, and is an owner's or admin's", () => {
    expect(relearnReturn("/onboarding?step=strategy")).toBe("/onboarding?step=strategy");
    expect(relearnReturn("https://evil.example.com")).toBe("/app/strategy");
    const action = src("src/lib/relearn-actions.ts");
    expect(action).toMatch(/\["owner", "admin"\]\.includes\(session\.role\)/);
    expect(action).toMatch(/"\/jobs\/strategy-relearn"/);
    expect(src("src/app/app/strategy/page.tsx")).toMatch(/relearn\.plan === "offer" && \["owner", "admin"\]\.includes\(session\.role\)/);
    expect(src("src/app/onboarding/page.tsx")).toMatch(/relearn\.plan === "offer" && canEdit/);
    expect(src("src/components/learned-confirm.tsx")).toContain("Nora has learned more about your business.</strong> Rewrite the suggestions?");
  });
});

describe("confirming during setup", () => {
  it("posts to the same action as Profile, Company, which stamps the business approved", () => {
    const component = src("src/components/learned-confirm.tsx");
    expect(component).toMatch(/action=\{confirmSiteResearch\}/);
    expect(component).toContain('value="/onboarding?step=strategy"');
    expect(component).toContain("Is this right about your business?");
    expect(src("src/app/onboarding/page.tsx")).toMatch(/<LearnedConfirm run=\{run\} canConfirm=\{canEdit\}/);
    expect(src("src/lib/site-research-actions.ts")).toMatch(/approved_at: now/);
    expect(safeReturn("/onboarding?step=strategy")).toBe("/onboarding?step=strategy");
  });

  it("Keep posts an empty value and Remove posts on, which the review form reads as kept and removed", () => {
    const form = new FormData();
    form.set("services.0.remove", "");
    form.set("who.0.remove", "on");
    const out = readReviewForm(form, FACTS, ["https://lee.com/"]);
    expect(out.services.map((s) => s.name)).toEqual(["Drain cleaning"]);
    expect(out.whoTheyServe).toEqual([]);
  });

  it("names no vendor on the screen (rule 54)", () => {
    const words = src("src/components/learned-confirm.tsx") + src("src/lib/relearn-actions.ts");
    expect(words).not.toMatch(/unipile|openai|anthropic|supabase|redis|resend/i);
  });
});

describe("Needs you", () => {
  it("raises unconfirmed facts from the newest finished read, and nothing once confirmed or empty", async () => {
    expect(await readLearnedUnconfirmed(db({ website_research: [{ status: "done", facts: FACTS, confirmed_at: null }] }) as never, "w")).toBe(true);
    expect(await readLearnedUnconfirmed(db({ website_research: [{ status: "done", facts: FACTS, confirmed_at: "x" }] }) as never, "w")).toBe(false);
    expect(await readLearnedUnconfirmed(db({ website_research: [{ status: "reading", facts: null, confirmed_at: null }] }) as never, "w")).toBe(false);
    const empty = { ...FACTS, services: [], whoTheyServe: [] };
    expect(await readLearnedUnconfirmed(db({ website_research: [{ status: "done", facts: empty, confirmed_at: null }] }) as never, "w")).toBe(false);
    expect(await readLearnedUnconfirmed(db({}, "website_research") as never, "w")).toBe(false);
  });
});
