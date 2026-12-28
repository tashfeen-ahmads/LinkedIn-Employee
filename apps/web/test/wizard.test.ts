import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  WIZARD_STEPS,
  alreadyRunningNotice,
  canDefer,
  currentStep,
  setupDeferred,
  gatesSetup,
  openDuringSetup,
  retryBackToOnboarding,
  setupRedirect,
  stepIndex,
  stepToShow,
  listWaitsOnReconnect,
  connectAbandoned,
  CONNECT_ABANDONED_MS,
  type WizardFacts,
} from "../src/lib/wizard";
import { readConfirmations, readOnboardingStash, stampConfirmation } from "../src/lib/onboarding-stash";
import { CAMPAIGN_SECTIONS, sectionHref } from "../src/app/app/campaigns/[id]/sections";

const here = dirname(fileURLToPath(import.meta.url));
const read = (...p: string[]) => readFileSync(join(here, "..", "src", ...p), "utf8");

/** A brand-new account: nothing done. */
const NOTHING: WizardFacts = {
  hasWorkspace: false,
  linkedInActive: false,
  confirmed: { hours: false, voice: false, cta: false },
  hasMeetingHours: false,
  hasApprovedStrategy: false,
  hasCampaign: false,
  hasLaunchedCampaign: false,
};
const ALL_BUT_LAUNCH: WizardFacts = {
  hasWorkspace: true,
  linkedInActive: true,
  confirmed: { hours: true, voice: true, cta: true },
  hasMeetingHours: true,
  hasApprovedStrategy: true,
  hasCampaign: true,
  hasLaunchedCampaign: false,
};

describe("onboarding is a sequence (rule 65)", () => {
  it("runs from the business to a live campaign, with LinkedIn before anything is searched", () => {
    const keys = WIZARD_STEPS.map((s) => s.key);
    expect(keys[0]).toBe("business");
    expect(keys.at(-1)).toBe("launch");
    for (const later of ["hours", "cta", "strategy", "prospects", "launch"] as const) {
      expect(stepIndex("linkedin")).toBeLessThan(stepIndex(later));
    }
    // The ask is chosen before a strategy is approved, so the search writes
    // its copy toward it (rule 29).
    expect(stepIndex("cta")).toBeLessThan(stepIndex("strategy"));
    expect(stepIndex("strategy")).toBeLessThan(stepIndex("prospects"));
  });

  it("is on the first step not done, in order", () => {
    expect(currentStep(NOTHING)).toBe("business");
    expect(currentStep({ ...NOTHING, hasWorkspace: true })).toBe("linkedin");
    expect(currentStep({ ...ALL_BUT_LAUNCH })).toBe("launch");
    // A dropped account puts somebody back on the LinkedIn step when there is
    // no list yet: nothing after it can work.
    expect(currentStep({ ...ALL_BUT_LAUNCH, hasCampaign: false, linkedInActive: false })).toBe("linkedin");
    // With a list built it keeps them on the launch step, which says to
    // reconnect (rule 79), rather than reading as setup starting over.
    expect(currentStep({ ...ALL_BUT_LAUNCH, linkedInActive: false })).toBe("launch");
    expect(currentStep({ ...ALL_BUT_LAUNCH, confirmed: { hours: true, voice: true, cta: false } })).toBe("cta");
  });

  it("is finished once a campaign is live, however it got there", () => {
    expect(currentStep({ ...NOTHING, hasWorkspace: true, hasLaunchedCampaign: true })).toBeNull();
    expect(stepToShow("hours", { ...ALL_BUT_LAUNCH, hasLaunchedCampaign: true })).toBeNull();
  });

  it("goes back freely and never forward past the current step", () => {
    const onHours: WizardFacts = { ...NOTHING, hasWorkspace: true, linkedInActive: true };
    expect(stepToShow("business", onHours)).toBe("business");
    expect(stepToShow("linkedin", onHours)).toBe("linkedin");
    expect(stepToShow("launch", onHours)).toBe("hours");
    expect(stepToShow("strategy", onHours)).toBe("hours");
    expect(stepToShow("nonsense", onHours)).toBe("hours");
    expect(stepToShow(undefined, onHours)).toBe("hours");
  });
});

describe("the app waits for setup (rule 65)", () => {
  it("opens only support and a campaign's own review page before the first launch", () => {
    expect(openDuringSetup("/app/support")).toBe(true);
    expect(openDuringSetup("/app/campaigns/7d3c?notice=x")).toBe(true);
    // The trial runs from the first step, so paying never waits on setup.
    expect(openDuringSetup("/app/profile/billing")).toBe(true);
    expect(openDuringSetup("/app/profile")).toBe(false);
    for (const closed of ["/app", "/app/strategy", "/app/agents", "/app/campaigns", "/app/campaigns/new", "/app/campaigns/new/x", "/app/profile"]) {
      expect(openDuringSetup(closed), closed).toBe(false);
    }
  });

  it("opens every section of a campaign, because People is where each name is read", () => {
    // The campaign is a set of sections now, and the launch step links to it
    // to read every name. A section the gate did not know would send somebody
    // mid-review back to onboarding from the menu.
    for (const section of CAMPAIGN_SECTIONS) {
      const path = sectionHref("7d3c", section.slug);
      expect(openDuringSetup(`${path}?notice=x`), path).toBe(true);
    }
    // Adding your own people is part of People (rule 82).
    expect(openDuringSetup("/app/campaigns/7d3c/people/import")).toBe(true);
    expect(openDuringSetup("/app/campaigns/7d3c/goal/import")).toBe(false);
    expect(openDuringSetup("/app/campaigns/7d3c/elsewhere")).toBe(false);
    expect(openDuringSetup("/app/campaigns/new/people")).toBe(false);
  });

  it("carries LinkedIn's answer to the LinkedIn step, and nothing else", () => {
    expect(setupRedirect("/app/profile?connected=1#team")).toBe("/onboarding?connected=1&step=linkedin");
    expect(setupRedirect("/app/profile?error=Sign+in+failed")).toBe("/onboarding?error=Sign+in+failed&step=linkedin");
    // Another page's own error is not a failed LinkedIn sign-in.
    expect(setupRedirect("/app/campaigns?error=That+campaign+could+not+be+found.")).toBe("/onboarding");
    expect(setupRedirect("/app/agents?foo=bar")).toBe("/onboarding");
    expect(setupRedirect("")).toBe("/onboarding");
  });

  it("applies to app pages being loaded, never to a form being posted", () => {
    expect(gatesSetup("GET", "/app")).toBe(true);
    expect(gatesSetup("GET", "/app/agents")).toBe(true);
    // The Sage retry posts under /app; refusing it would strand a stuck step.
    expect(gatesSetup("POST", "/app/strategy/retry")).toBe(false);
    expect(gatesSetup("GET", "/app/support")).toBe(false);
    expect(gatesSetup("GET", "/application")).toBe(false);
    expect(gatesSetup("GET", "/onboarding")).toBe(false);
  });

  it("is enforced in the middleware, which every navigation passes through", () => {
    // Not the layout: a layout is not rendered again when somebody clicks
    // between the pages under it, so a check there could be walked past.
    const middleware = read("middleware.ts");
    expect(middleware).toMatch(/gatesSetup\(request\.method, request\.nextUrl\.pathname\)/);
    expect(middleware).toMatch(/const redirect = NextResponse\.redirect\(target\)/);
    // A lookup that fails lets the page through (rule 17), the profile read
    // included: it is what tells a person who deferred from one who did not.
    expect(middleware).toMatch(/if \(!error && data && !deferredUnknown\) \{/);
    expect(middleware).toMatch(/if \(profileError\) deferredUnknown = true;/);
    expect(read("app", "app", "layout.tsx")).not.toMatch(/setupRedirect/);
  });

  it("launches a first campaign where it was pressed once setup is done, asking who answers replies (rule 79)", () => {
    const page = read("app", "app", "campaigns", "[id]", "launch-campaign.ts");
    // An unfinished earlier step still goes to setup, which shows that step.
    expect(page).toMatch(
      /if \(currentStep\(wizard\.facts\) !== "launch"\) \{\s*redirect\(`\/onboarding\?step=launch&campaign=\$\{encodeURIComponent\(campaignId\)\}`\)/,
    );
    expect(page).toMatch(/if \(wizard\.unreadable\) redirect\("\/onboarding"\)/);
    // Otherwise no loop back into setup: the answer comes from this form, set
    // through the same path as setup's own step, and nothing is written
    // before the blockers are checked.
    expect(page).toMatch(/const handling = form\?\.get\("handling"\);/);
    expect(page).toMatch(/await setReplyHandling\(supabase, session\.workspaceId, campaignId, handling, mayWriteWorkspace\)/);
    expect(page.indexOf("launchBlockerList(state)")).toBeLessThan(page.indexOf("await setReplyHandling("));
    expect(page).toMatch(/await approveShownLines\(supabase, session\.workspaceId, session\.userId/);
    // The campaign page and the builder both carry the question.
    expect(read("app", "app", "campaigns", "[id]", "page.tsx")).toMatch(/<FirstLaunchFields/);
    expect(read("app", "app", "campaigns", "new", "page.tsx")).toMatch(/<ReplyHandlingChoice handling=\{firstLaunch\.handling\}/);
    expect(read("app", "app", "campaigns", "[id]", "actions.ts")).toMatch(/await launchCampaign\(campaignId, session, formData\)/);
    // And the launch step shows that campaign rather than whichever is newest.
    const onboarding = read("app", "onboarding", "page.tsx");
    expect(onboarding).toMatch(/launchReview\(workspaceId, extra\.campaignId \?\? null\)/);
    expect(onboarding).toMatch(/ready\.find\(\(d\) => d\.id === preferredId\)/);
  });
});

describe("each step is saved and checked on the server", () => {
  const route = read("app", "onboarding", "save", "route.ts");
  const page = read("app", "onboarding", "page.tsx");

  it("refuses a step past the one somebody is on", () => {
    // A form can be posted by anyone who can reach the route, and "launch" is
    // the one that reaches strangers.
    expect(route).toMatch(/if \(stepIndex\(step\) > stepIndex\(current\)\) return seeOther\("\/onboarding"\)/);
  });

  it("launches through the same helper as the campaign page", () => {
    expect(route).toMatch(/await launch\(id, \{ workspaceId, userId: user\.id \}, "onboarding"\)/);
    expect(read("app", "app", "campaigns", "[id]", "launch-campaign.ts")).toMatch(/await launch\(campaignId, session, source\)/);
  });

  it("searches through the same helper as the strategy page", () => {
    expect(route).toMatch(/await queueSearch\(/);
  });

  it("asks about competitors on its approval screen (rule 49)", () => {
    expect(page).toMatch(/describeCompetitorTargeting\(competitorTargeting\(/);
  });

  it("shows the person a code's own words, never the text in the address bar", () => {
    expect(page).toMatch(/Object\.prototype\.hasOwnProperty\.call\(ERRORS, params\.error\)/);
  });
});

describe("confirmations are per person, on their own profile row", () => {
  it("stamps one step for one workspace and keeps everything else", () => {
    const first = stampConfirmation({}, "w1", "hours", "2026-10-16T10:00:00Z");
    const second = stampConfirmation(first, "w1", "voice", "2026-10-16T10:01:00Z");
    const other = stampConfirmation(second, "w2", "hours", "2026-10-16T10:02:00Z");
    expect(other).toEqual({
      w1: { hours: "2026-10-16T10:00:00Z", voice: "2026-10-16T10:01:00Z" },
      w2: { hours: "2026-10-16T10:02:00Z" },
    });
    expect(readConfirmations(other, "w1")).toEqual({ hours: "2026-10-16T10:00:00Z", voice: "2026-10-16T10:01:00Z" });
    expect(readConfirmations(other, "w3")).toEqual({});
    expect(readConfirmations("nonsense", "w1")).toEqual({});
    expect(readConfirmations({ w1: { hours: 4, cta: "t" } }, "w1")).toEqual({ cta: "t" });
  });

  it("is written where the person may write, and checked", () => {
    // The workspace row is an owner's or admin's: a stamp written there for a
    // teammate matched nothing and showed them the same step for ever.
    const route = read("app", "onboarding", "save", "route.ts");
    expect(route).toMatch(/\.from\("profiles"\)\s*\.update\(\{ setup_confirmed:/);
    expect(route).toMatch(/return Boolean\(saved\?\.length\);\s*\};\s*\n\s*switch/);
  });

  it("reads the call to action onboarding stored, and nothing it did not", () => {
    const stash = readOnboardingStash({ cta: { kind: "link", url: "https://x.example/offer", label: "" } });
    expect(stash.cta).toEqual({ kind: "link", url: "https://x.example/offer", label: null });
    expect(readOnboardingStash({ cta: { kind: "fax" } }).cta).toBeNull();
  });
});

describe("the review's second pass", () => {
  it("brings a Sage retry pressed in onboarding back to onboarding, with its answer", () => {
    expect(retryBackToOnboarding("/app/strategy?notice=Sage+is+reading")).toBe("/onboarding");
    expect(retryBackToOnboarding("/app/strategy?error=Only+an+owner+or+admin+can+change")).toBe(
      "/onboarding?step=strategy&error=sage-admin-only",
    );
    expect(retryBackToOnboarding("/app/strategy?error=Tell+Sage+what+you+sell+first#details")).toBe(
      "/onboarding?step=strategy&error=sage-needs-source",
    );
    expect(retryBackToOnboarding("/app/strategy?error=Sage+could+not+be+started%3A+boom")).toBe(
      "/onboarding?step=strategy&error=sage-not-started",
    );
    // And every code it can produce has words on the page.
    const page = read("app", "onboarding", "page.tsx");
    for (const code of ["sage-admin-only", "sage-needs-source", "sage-not-started"]) {
      expect(page).toContain(`"${code}":`);
    }
  });

  it("asks about this person's own workspace, never any campaign they can see", () => {
    // A platform admin can read every workspace's campaigns (rule 15).
    expect(read("middleware.ts")).toMatch(/\.eq\("workspace_id", membership\.workspace_id\)\s*\.not\("launched_at", "is", null\)/);
  });

  it("keeps each person's own call to action, and applies it at approval", () => {
    const stamped = stampConfirmation({}, "w1", "cta", "t", { ctaChoice: { kind: "link", label: null, url: "https://a.example/x" } });
    expect(readConfirmations(stamped, "w1").ctaChoice).toEqual({ kind: "link", label: null, url: "https://a.example/x" });
    expect(read("app", "onboarding", "save", "route.ts")).toMatch(/wizard\.confirmations\.ctaChoice \?\? wizard\.stash\.cta/);
  });

  it("puts a teammate's own plan on their own account row after connecting", () => {
    expect(read("app", "onboarding", "save", "route.ts")).toMatch(
      /\.from\("linkedin_accounts"\)\s*\.update\(flags\)\s*\.eq\("workspace_id", workspaceId\)\s*\.eq\("user_id", user\.id\)/,
    );
  });
});

describe("every onboarding answer reaches the app (rule 65)", () => {
  const route = read("app", "onboarding", "save", "route.ts");

  it("puts the name and description on the agent that writes the messages", () => {
    // Sage seeds the agent at the first step, before the voice step is reached.
    expect(route).toMatch(/const carried = await carryVoiceToAgent\(/);
    expect(read("app", "app", "profile", "page.tsx")).toMatch(/await carryVoiceToAgent\(/);
  });

  it("lists the chosen call to action on Calls to action, and points strategies at it", () => {
    expect(route).toMatch(/const ctaId = await ensureCta\(supabase, workspaceId, user\.id, choice\)/);
    expect(route).toMatch(/cta_url: url, cta_id: ctaId \}/);
    expect(readFileSync(join(here, "..", "..", "worker", "src", "jobs", "targeting.ts"), "utf8")).toMatch(
      /cta_id: profileRow\.cta_id \?\? null,/,
    );
  });

  it("approves the opener and offer on the launch screen, only as shown", () => {
    // The lines shown are the lines awaiting approval, read once and handed to
    // the review (and to its message previews) as they are.
    const page = read("app", "onboarding", "page.tsx");
    expect(page).toMatch(/const lines = await linesAwaitingApproval\(supabase, workspaceId\)/);
    expect(page).toMatch(/return \{\s*lists,\s*lines,/);
    // Approved by the words posted, in the helper every launch screen uses (rule 79).
    expect(route).toMatch(/await approveShownLines\(supabase, workspaceId, user\.id, postedLines\(form\)\)/);
    expect(read("lib", "launch-lines.ts")).toMatch(/\.eq\("body", line\.body\)\s*\.is\("approved_at", null\)/);
  });
});

describe("meeting hours are set during setup", () => {
  it("keeps the hours step open until the meeting hours are saved", () => {
    // Confirmed sending hours with no meeting hours: the agent would offer
    // defaults the person never saw, so the step is not done.
    expect(currentStep({ ...ALL_BUT_LAUNCH, hasMeetingHours: false })).toBe("hours");
    expect(currentStep({ ...ALL_BUT_LAUNCH })).toBe("launch");
  });

  it("saves them through the same definition as the Meetings page", () => {
    const route = read("app", "onboarding", "save", "route.ts");
    expect(route).toMatch(/await saveAvailability\(supabase, workspaceId, user\.id, meetings\)/);
    expect(read("app", "app", "meetings", "availability.tsx")).toMatch(/await writeAvailability\(supabase, session\.workspaceId, session\.userId, input\)/);
  });
});

describe("launching later (rule 65)", () => {
  it("is offered from the strategy step on, where a step can fail for reasons nobody here can fix", () => {
    for (const key of ["business", "linkedin", "hours", "voice", "cta"] as const) expect(canDefer(key), key).toBe(false);
    for (const key of ["strategy", "prospects", "launch"] as const) expect(canDefer(key), key).toBe(true);
    expect(canDefer(null)).toBe(false);
  });

  it("is a stamp on the person's own confirmations, read back as deferred", () => {
    const stamped = stampConfirmation({}, "ws1", "deferred", "2026-10-26T10:00:00Z");
    expect(readConfirmations(stamped, "ws1").deferred).toBe("2026-10-26T10:00:00Z");
    expect(readConfirmations(stamped, "ws2").deferred).toBeUndefined();
  });

  it("leaves the steps where they were, and ends once something launches", () => {
    const facts = { ...ALL_BUT_LAUNCH, hasCampaign: false, deferred: true };
    expect(currentStep(facts)).toBe("prospects");
    expect(setupDeferred(facts)).toBe(true);
    expect(setupDeferred({ ...facts, hasLaunchedCampaign: true })).toBe(false);
  });

  it("is honoured by the middleware and by the campaign page's launch", () => {
    expect(read("middleware.ts")).toMatch(/readConfirmations\(me\?\.setup_confirmed, membership\.workspace_id\)\.deferred/);
    // A deferred person with a step still open is sent to it; one whose
    // only step left is the launch launches where they are (rule 79).
    expect(read("app", "app", "campaigns", "[id]", "launch-campaign.ts")).toMatch(/redirect\(`\/onboarding\?step=launch/);
  });
});

describe("a list waiting on a dropped account (rule 79)", () => {
  const dropped = { ...ALL_BUT_LAUNCH, linkedInActive: false };

  it("stays on the launch step only when every other step is done", () => {
    expect(listWaitsOnReconnect(dropped)).toBe(true);
    expect(stepToShow(undefined, dropped)).toBe("launch");
    // Going back to reconnect is allowed, as every step behind is.
    expect(stepToShow("linkedin", dropped)).toBe("linkedin");
    expect(listWaitsOnReconnect({ ...dropped, hasCampaign: false })).toBe(false);
    expect(listWaitsOnReconnect({ ...dropped, confirmed: { hours: true, voice: false, cta: true } })).toBe(false);
    expect(currentStep({ ...dropped, confirmed: { hours: true, voice: false, cta: true } })).toBe("linkedin");
    expect(listWaitsOnReconnect(ALL_BUT_LAUNCH)).toBe(false);
    expect(listWaitsOnReconnect({ ...dropped, hasLaunchedCampaign: true })).toBe(false);
  });

  it("puts a Reconnect LinkedIn banner on the launch step", () => {
    const steps = read("app", "onboarding", "steps.tsx");
    expect(steps).toMatch(/\{reconnect \? \(/);
    expect(steps).toMatch(/href="\/onboarding\?step=linkedin"/);
    expect(read("app", "onboarding", "page.tsx")).toMatch(/reconnect=\{listWaitsOnReconnect\(wizard\.facts\)\}/);
  });
});

describe("a sign-in that never came back (rule 79)", () => {
  const NOW = Date.parse("2026-12-16T12:00:00Z");
  const row = (over: Record<string, unknown> = {}) => ({
    status: "connecting",
    provider_account_id: null,
    pending_provider_account_id: null,
    created_at: "2026-12-16T11:00:00Z",
    ...over,
  });

  it("reads a connecting row older than half an hour with nothing behind it as not started", () => {
    expect(CONNECT_ABANDONED_MS).toBe(30 * 60_000);
    expect(connectAbandoned(row(), null, NOW)).toBe(true);
    expect(connectAbandoned(row({ created_at: "2026-12-16T11:45:00Z" }), null, NOW)).toBe(false);
    // Pressing Connect again keeps the row; the person's own stamp is the newer press.
    expect(connectAbandoned(row(), "2026-12-16T11:50:00Z", NOW)).toBe(false);
    expect(connectAbandoned(row({ pending_provider_account_id: "acc" }), null, NOW)).toBe(false);
    expect(connectAbandoned(row({ provider_account_id: "acc" }), null, NOW)).toBe(false);
    expect(connectAbandoned(row({ status: "active" }), null, NOW)).toBe(false);
    expect(connectAbandoned(row({ created_at: "not a date" }), null, NOW)).toBe(false);
    expect(connectAbandoned(null, null, NOW)).toBe(false);
  });

  it("is stamped on Connect and said on the LinkedIn step", () => {
    const stamped = stampConfirmation({}, "ws1", "linkedinStarted", "2026-12-16T11:00:00Z");
    expect(readConfirmations(stamped, "ws1").linkedinStarted).toBe("2026-12-16T11:00:00Z");
    expect(read("app", "onboarding", "save", "route.ts")).toMatch(/"linkedinStarted"/);
    expect(read("app", "onboarding", "page.tsx")).toMatch(/That sign-in did not finish\.<\/strong> Try again/);
  });
});

describe("a search already running (rule 65)", () => {
  const NOW = Date.parse("2026-10-26T12:00:00Z");

  it("is said, and refreshed for, only while the search has time left to finish", () => {
    expect(alreadyRunningNotice("already-running", String(NOW - 60_000), NOW)).toBe(true);
    expect(alreadyRunningNotice("already-running", String(NOW - 11 * 60_000), NOW)).toBe(false);
    // Undated, so unbounded: never shown.
    expect(alreadyRunningNotice("already-running", undefined, NOW)).toBe(false);
    expect(alreadyRunningNotice("already-running", "soon", NOW)).toBe(false);
    expect(alreadyRunningNotice("something-else", String(NOW), NOW)).toBe(false);
  });

  it("is dated by the press and renders its own refresh", () => {
    expect(read("app", "onboarding", "save", "route.ts")).toMatch(
      /notice=\$\{ALREADY_RUNNING_NOTICE\}&since=\$\{Date\.now\(\)\}/,
    );
    const page = read("app", "onboarding", "page.tsx");
    expect(page).toMatch(
      /alreadyRunningNotice\(params\.notice, params\.since\)[\s\S]{0,400}<AutoRefresh seconds=\{8\} \/>/,
    );
  });
});
