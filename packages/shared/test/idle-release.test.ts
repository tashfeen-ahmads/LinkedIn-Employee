import { describe, expect, it } from "vitest";
import {
  IDLE_RELEASE_DETAIL,
  SETUP_GRACE_DAYS,
  idleReleaseDueAt,
  idleWarningDue,
  isIdleForRelease,
  isIdleReleased,
} from "../src/idle-release.js";

const NOW = new Date("2026-10-30T03:00:00Z");
const OLD = "2026-10-01T12:00:00Z";
const RECENT = "2026-10-25T12:00:00Z";
const base = {
  runningCampaigns: 0,
  connectedAt: OLD,
  lastActionAt: OLD,
  lastCampaignTouch: OLD,
  lastMessageAt: OLD,
  lastSeenAt: OLD,
  everLaunched: true,
  // Warned four days ago, after every signal: the release may go.
  warnedAt: "2026-10-26T03:00:00Z",
};

describe("isIdleForRelease (rule 63)", () => {
  it("releases only when every signal is older than the window", () => {
    expect(isIdleForRelease(base, NOW)).toBe(true);
    for (const key of ["connectedAt", "lastActionAt", "lastCampaignTouch", "lastMessageAt", "lastSeenAt"] as const) {
      expect(isIdleForRelease({ ...base, [key]: RECENT }, NOW)).toBe(false);
    }
  });

  it("never releases an account with a running campaign", () => {
    expect(isIdleForRelease({ ...base, runningCampaigns: 1 }, NOW)).toBe(false);
  });

  it("keeps an account whose sign-in could not be read, or whose dates cannot be", () => {
    expect(isIdleForRelease({ ...base, lastSeenAt: undefined }, NOW)).toBe(false);
    expect(isIdleForRelease({ ...base, lastActionAt: "garbage" }, NOW)).toBe(false);
  });

  it("treats a signal that never happened as old", () => {
    expect(isIdleForRelease({ ...base, lastActionAt: null, lastMessageAt: null, lastSeenAt: null }, NOW)).toBe(true);
  });

  it("is exactly fourteen days", () => {
    const edge = new Date(NOW.getTime() - 14 * 86_400_000 + 60_000).toISOString();
    expect(isIdleForRelease({ ...base, lastSeenAt: edge }, NOW)).toBe(false);
    const past = new Date(NOW.getTime() - 14 * 86_400_000 - 60_000).toISOString();
    expect(isIdleForRelease({ ...base, lastSeenAt: past }, NOW)).toBe(true);
  });
});

const DAY = 86_400_000;
const ago = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();

/*
 * Rule 79. On 16 Dec 2026 only 3 of 18 workspaces had a running campaign and
 * 21 drafts sat built and never launched; releasing the account under a
 * workspace still setting up sent its owner back to the LinkedIn step.
 */
describe("a workspace that never launched is setting up, not idle", () => {
  const setup = { ...base, everLaunched: false, connectedAt: ago(20), lastSeenAt: ago(20), lastActionAt: null, lastCampaignTouch: ago(20), lastMessageAt: null };

  it("is kept for thirty days from connecting, however quiet", () => {
    expect(SETUP_GRACE_DAYS).toBe(30);
    expect(isIdleForRelease({ ...setup, warnedAt: ago(4) }, NOW)).toBe(false);
    expect(idleReleaseDueAt(setup)).toBe(Date.parse(setup.connectedAt) + 30 * DAY);
  });

  it("is released after thirty days once warned", () => {
    const old = { ...setup, connectedAt: ago(31), lastSeenAt: ago(31), lastCampaignTouch: ago(31), warnedAt: ago(3.5) };
    expect(isIdleForRelease(old, NOW)).toBe(true);
  });

  it("a workspace that launched before keeps the fourteen days", () => {
    expect(isIdleForRelease({ ...setup, everLaunched: true, warnedAt: ago(4) }, NOW)).toBe(true);
  });

  it("keeps an account when nobody could read whether it ever launched", () => {
    expect(isIdleForRelease({ ...base, everLaunched: undefined }, NOW)).toBe(false);
    expect(idleWarningDue({ ...base, everLaunched: undefined, warnedAt: null }, NOW)).toBe(false);
  });
});

describe("nobody is released without three days' warning", () => {
  it("is not released when never warned, and is due a warning", () => {
    const quiet = { ...base, warnedAt: null };
    expect(isIdleForRelease(quiet, NOW)).toBe(false);
    expect(idleWarningDue(quiet, NOW)).toBe(true);
  });

  it("waits three whole days after the warning", () => {
    expect(isIdleForRelease({ ...base, warnedAt: ago(2.9) }, NOW)).toBe(false);
    expect(isIdleForRelease({ ...base, warnedAt: ago(3.1) }, NOW)).toBe(true);
  });

  it("a warning from an earlier quiet stretch does not count", () => {
    // Warned, then the rep signed in, then went quiet again.
    const again = { ...base, warnedAt: ago(20), lastSeenAt: ago(16), connectedAt: ago(40) };
    expect(isIdleForRelease(again, NOW)).toBe(false);
    expect(idleWarningDue(again, NOW)).toBe(true);
  });

  it("warns three days ahead, never sooner, and once per stretch", () => {
    // Quiet for ten days: the release is four days out.
    const young = { ...base, connectedAt: ago(10), lastActionAt: ago(10), lastCampaignTouch: ago(10), lastMessageAt: ago(10), lastSeenAt: ago(10), warnedAt: null };
    expect(idleWarningDue(young, NOW)).toBe(false);
    const eleven = { ...young, connectedAt: ago(11.5), lastActionAt: ago(11.5), lastCampaignTouch: ago(11.5), lastMessageAt: ago(11.5), lastSeenAt: ago(11.5) };
    expect(idleWarningDue(eleven, NOW)).toBe(true);
    expect(idleWarningDue({ ...eleven, warnedAt: ago(0.1) }, NOW)).toBe(false);
  });

  it("never warns an account with a running campaign", () => {
    expect(idleWarningDue({ ...base, runningCampaigns: 1, warnedAt: null }, NOW)).toBe(false);
  });
});

describe("isIdleReleased", () => {
  it("recognises the release and nothing else", () => {
    expect(isIdleReleased({ status: "disconnected", status_detail: IDLE_RELEASE_DETAIL })).toBe(true);
    expect(isIdleReleased({ status: "active", status_detail: IDLE_RELEASE_DETAIL })).toBe(false);
    expect(isIdleReleased({ status: "disconnected", status_detail: null })).toBe(false);
    expect(isIdleReleased(null)).toBe(false);
  });
});
