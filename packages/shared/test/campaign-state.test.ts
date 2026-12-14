import { describe, expect, it } from "vitest";
import {
  FINISHED_AFTER_DAYS,
  STARVED_AFTER_DAYS,
  campaignRunLabel,
  campaignRunSentence,
  campaignRunState,
  type CampaignRunFacts,
} from "../src/campaign-state.js";
import { needsYou, type NeedsYouFacts } from "../src/needs-you.js";

/**
 * "Running" is what somebody pressed; these are the three ways it sent nobody
 * in the 14 Dec 2026 audit, read from the same facts every screen has.
 */
const NOW = new Date("2026-12-14T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString();

const LIVE: CampaignRunFacts = {
  status: "running",
  canSend: true,
  queued: 20,
  searchExhausted: false,
  hasStrategy: true,
  lastInvitedAt: daysAgo(0.1),
  launchedAt: daysAgo(10),
  otherRunningOnAccount: 0,
  now: NOW,
};

describe("campaignRunState", () => {
  it("is sending for an ordinary running campaign", () => {
    expect(campaignRunState(LIVE)).toBe("sending");
    expect(campaignRunLabel("sending", "Running")).toBe("Running");
    expect(campaignRunSentence("sending", LIVE)).toBeNull();
  });

  it("says nothing extra about a campaign that is not running", () => {
    expect(campaignRunState({ ...LIVE, status: "paused", canSend: false, queued: 0 })).toBe("not_running");
  });

  it("waits for a plan when the workspace cannot send, ahead of every other reason", () => {
    // Expressions In: a trial that ended, a campaign launched anyway, a card
    // that read Running while every tick skipped it for the plan.
    const state = campaignRunState({ ...LIVE, canSend: false, queued: 0, searchExhausted: true });
    expect(state).toBe("waiting_for_plan");
    expect(campaignRunLabel(state, "Running")).toBe("Waiting for a plan");
    expect(campaignRunSentence(state, LIVE)).toMatch(/plan is chosen/);
  });

  it("says nothing about the plan when it could not be read", () => {
    expect(campaignRunState({ ...LIVE, canSend: null })).toBe("sending");
  });

  it("is finished the moment the search is exhausted and the list is empty", () => {
    // New York Life: four campaigns exhausted since October, still Running.
    const facts = { ...LIVE, queued: 0, searchExhausted: true, lastInvitedAt: daysAgo(0.5) };
    expect(campaignRunState(facts)).toBe("finished");
    expect(campaignRunLabel("finished", "Running")).toBe("Finished: nobody left");
    expect(campaignRunSentence("finished", facts)).toMatch(/no more people for this search/);
  });

  it("is finished at once without a strategy to search from", () => {
    // Nova First: launched with one prospect and no customer profile, so
    // refill could never search.
    const facts = { ...LIVE, queued: 0, hasStrategy: false, lastInvitedAt: null, launchedAt: daysAgo(0.2) };
    expect(campaignRunState(facts)).toBe("finished");
    expect(campaignRunSentence("finished", facts)).toMatch(/no strategy/);
  });

  it("gives refill its days before calling an empty list finished", () => {
    const fresh = { ...LIVE, queued: 0, lastInvitedAt: daysAgo(FINISHED_AFTER_DAYS - 1) };
    expect(campaignRunState(fresh)).toBe("sending");
    const stale = { ...LIVE, queued: 0, lastInvitedAt: daysAgo(FINISHED_AFTER_DAYS) };
    expect(campaignRunState(stale)).toBe("finished");
    expect(campaignRunSentence("finished", stale)).toMatch(/Find more/);
  });

  it("names the shared allowance when queued people get no turn on a shared account", () => {
    // Freelancer: 13 running campaigns on one account, six never refilled.
    const facts = { ...LIVE, otherRunningOnAccount: 12, lastInvitedAt: daysAgo(STARVED_AFTER_DAYS + 1) };
    expect(campaignRunState(facts)).toBe("sharing_allowance");
    expect(campaignRunSentence("sharing_allowance", facts)).toMatch(/12 other running campaigns/);
  });

  it("does not blame the shared allowance on a campaign alone on its account", () => {
    expect(campaignRunState({ ...LIVE, lastInvitedAt: daysAgo(10) })).toBe("sending");
  });

  it("does not blame the shared allowance on a campaign that invited recently", () => {
    expect(campaignRunState({ ...LIVE, otherRunningOnAccount: 4, lastInvitedAt: daysAgo(1) })).toBe("sending");
  });
});

const CALM: NeedsYouFacts = {
  loopStalled: false,
  linkedInConnected: true,
  webhookRefused: null,
  heldReplies: 0,
  heldBookings: 0,
  heldForCopy: 0,
  pitchesUnapproved: 0,
  hooksUnapproved: 0,
  strategiesUnapproved: 0,
  strategiesApproved: 1,
  campaignsUnlaunched: 0,
  campaignsWithThinNotes: 0,
  campaignsMissingCta: 0,
};

describe("Needs you: running campaigns sending nobody", () => {
  it("raises finished campaigns with Find more or pause", () => {
    const [row] = needsYou({ ...CALM, campaignsFinished: 4 });
    expect(row?.kind).toBe("campaign_finished");
    expect(row?.title).toBe("4 running campaigns have nobody left to invite.");
    expect(row?.action).toBe("Find more or pause");
  });

  it("explains the shared allowance", () => {
    const [row] = needsYou({ ...CALM, campaignsSharing: 1 });
    expect(row?.kind).toBe("campaign_sharing");
    expect(row?.why).toMatch(/one daily allowance/);
  });

  it("leaves both to the plan row while the plan stops sending", () => {
    const kinds = needsYou({ ...CALM, campaignsFinished: 2, campaignsSharing: 2, plan: { stopped: true, trialDaysLeft: 0 } }).map((i) => i.kind);
    expect(kinds).toEqual(["plan_needed"]);
  });
});
