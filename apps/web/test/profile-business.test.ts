import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readBusinessForm } from "../src/lib/profile-business";
import { profileSources } from "./profile-sources";

/**
 * Everything asked during setup can be changed afterwards, on Profile.
 *
 * A customer signed up with the wrong company name and had nowhere to fix it:
 * the name, the website and the description were asked once at onboarding and
 * then shown on no screen that could edit them.
 */
const SRC = join(__dirname, "..", "src", "app");
// The onboarding page and its step screens, read together.
const onboarding = [join(SRC, "onboarding", "page.tsx"), join(SRC, "onboarding", "steps.tsx"), join(SRC, "..", "components", "reply-handling-choice.tsx")]
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
// Every section of the profile, read as the one screen it is.
const profile = profileSources();
// The strategy screens: the business profile, each strategy's own page (where
// its search and its ask are edited) and Ask Sage for more.
const strategy = [["page.tsx"], ["[id]", "page.tsx"], ["more", "page.tsx"]]
  .map((parts) => readFileSync(join(SRC, "app", "strategy", ...parts), "utf8"))
  .join("\n");

const form = (fields: Record<string, string>) => ({ get: (name: string) => fields[name] ?? null });

describe("the profile edits every onboarding answer", () => {
  const asked = [...onboarding.matchAll(/name="([A-Za-z]+)"/g)].map((m) => m[1]!);

  it("asks something at onboarding at all", () => {
    expect(asked).toEqual(expect.arrayContaining(["companyName", "websiteUrl", "fullName", "handling"]));
  });

  it("has a field on the profile for each of them", () => {
    // Day checkboxes are named `day-${n}` in both and the timezone comes from
    // the shared picker, so they are checked by their own names.
    // Hidden fields that route a step's form are plumbing, not questions.
    const plumbing = new Set(["action", "profileId", "campaignId", "lineTable", "lineId", "lineBody"]);
    // What a campaign asks for is per strategy after onboarding, so it is
    // changed on the strategy page rather than the profile.
    const perStrategy = new Set(["ctaKind", "ctaLabel", "ctaUrl"]);
    // A request to Sage to write new strategies, not an answer that is stored.
    plumbing.add("guidance");
    // "Scrape my website" is a button, not an answer: Profile, Company has its own (rule 74).
    plumbing.add("scrape");
    // Who answers replies is asked on the launch step as a choice between two
    // ways of working; the profile changes the same setting as "autonomy".
    const renamed: Record<string, string> = { handling: "autonomy" };
    // When prospects can book a call is changed on Meetings, which owns the
    // rest of that row (notice, buffer, blocked-out time).
    const meetings = readFileSync(join(SRC, "app", "meetings", "availability.tsx"), "utf8");
    const onMeetings: Record<string, string> = {
      meetStart: "start",
      meetEnd: "end",
      meetingMinutes: "meetingMinutes",
      location: "location",
    };
    for (const asked_ of asked) {
      const name = renamed[asked_] ?? asked_;
      if (plumbing.has(name)) continue;
      if (onMeetings[name]) {
        expect(meetings, `onboarding asks "${name}" and Meetings cannot change it`).toContain(`name="${onMeetings[name]}"`);
        continue;
      }
      if (perStrategy.has(name)) {
        expect(strategy, `onboarding asks "${name}" and the strategy page cannot change it`).toContain(`name="${name}"`);
        continue;
      }
      expect(profile, `onboarding asks "${name}" and the profile cannot change it`).toContain(`name="${name}"`);
    }
    expect(profile).toContain('name="linkedinPlan"');
    expect(profile).toContain("name={`day-${day.value}`}");
    expect(profile).toContain("<TimezoneSelect");
  });

  it("renames the workspace and the agents' company name together", () => {
    expect(profile).toMatch(/\.from\("workspaces"\)\s*\.update\(\{ name: business\.companyName \}\)/);
    expect(profile).toMatch(/spec: \{ \.\.\.spec, companyName: business\.companyName \}/);
  });

  it("never rewrites strategies a campaign that reached anybody was built from", () => {
    const rebuild = readFileSync(join(__dirname, "..", "src", "lib", "rebuild-business.ts"), "utf8");
    // Launched, running or paused: refused.
    expect(rebuild).toMatch(/c\.launched_at \|\| c\.status === "running" \|\| c\.status === "paused"\)\) \{\s*return \{ ok: false, reason: "campaigns" \}/);
    // A draft somebody on was invited from: refused.
    expect(rebuild).toMatch(/if \(reached\) return \{ ok: false, reason: "campaigns" \}/);
    // Only never-launched drafts are removed, re-checked in the delete itself.
    expect(rebuild).toMatch(/\.is\("launched_at", null\)\s*\.eq\("status", "draft"\)/);
    expect(profile).toContain("rebuildBusiness as rebuild");
  });

  it("lets setup's first step correct the business, through the same rebuild (BeenThere, 23 Nov 2026)", () => {
    const save = readFileSync(join(SRC, "onboarding", "save", "route.ts"), "utf8");
    expect(onboarding).toContain('name="action" value="business"');
    expect(onboarding).toContain("<BusinessEdit");
    expect(save).toMatch(/business: "business"/);
    expect(save).toContain("await rebuildBusiness(supabase");
  });
});

describe("readBusinessForm", () => {
  it("accepts a corrected company and its addresses", () => {
    expect(
      readBusinessForm(
        form({ companyName: " Ron's Work Perks ", websiteUrl: "https://ronsworkperks.com", description: "Perks for teams." }),
      ),
    ).toEqual({
      ok: true,
      companyName: "Ron's Work Perks",
      websiteUrl: "https://ronsworkperks.com",
      linkedinCompanyUrl: null,
      description: "Perks for teams.",
    });
  });

  it("refuses a blank company name", () => {
    expect(readBusinessForm(form({ companyName: "  " })).ok).toBe(false);
  });

  it("refuses an address Sage could not fetch", () => {
    expect(readBusinessForm(form({ companyName: "Acme", websiteUrl: "not a url" })).ok).toBe(false);
  });
});
