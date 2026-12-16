import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { IDLE_RELEASE_TAGLINE, INVITE_NOTE_MAX_CHARS, LINKEDIN_LIMITS } from "@le/shared";
import { daysToSendAll, isPlanBlocker, launchBlockerList, launchBlockers, planBlocker, type LaunchState } from "../src/lib/campaign.js";

function state(overrides: Partial<LaunchState> = {}): LaunchState {
  return {
    connectionNote: "Hi {{first_name}}, we work with ops leaders on the same problem.",
    steps: [
      { message: "Worth a look?", delayDays: 2 },
      { message: "Closing the loop.", delayDays: 4 },
    ],
    dailyInviteCap: 20,
    prospectCount: 120,
    accountStatus: "active",
    ...overrides,
  };
}

describe("launchBlockerList (rule 79)", () => {
  it("gives every sentence a code, in the same order, so a refusal can be counted", () => {
    const blocked = state({ prospectCount: 0, accountStatus: "disconnected", plan: { canSend: false, reason: "trial_expired" } });
    const list = launchBlockerList(blocked);
    expect(list.map((b) => b.text)).toEqual(launchBlockers(blocked));
    expect(list.map((b) => b.code)).toEqual(expect.arrayContaining(["plan", "no_people", "account_not_active"]));
    expect(launchBlockerList(state())).toEqual([]);
  });
});

describe("launchBlockers", () => {
  it("allows a campaign that is ready", () => {
    expect(launchBlockers(state())).toEqual([]);
    expect(launchBlockers(state({ plan: { canSend: true, reason: "free_plan" } }))).toEqual([]);
  });

  it("refuses a workspace whose plan cannot send, first, and says why with the way to billing", () => {
    // Audit 14 Dec 2026: an expired trial launched four campaigns that every
    // tick then skipped for the plan, while each read "running".
    const blockers = launchBlockers(state({ plan: { canSend: false, reason: "trial_expired" } }));
    expect(blockers[0]).toBe(planBlocker("trial_expired"));
    expect(blockers[0]).toContain("free trial has ended");
    expect(isPlanBlocker(blockers[0]!)).toBe(true);
    expect(planBlocker("subscription_canceled")).toContain("plan has ended");
  });

  it("refuses a resume too while the plan cannot send", () => {
    expect(
      launchBlockers(state({ resuming: true, plan: { canSend: false, reason: "subscription_canceled" } })).some(isPlanBlocker),
    ).toBe(true);
  });

  it("says nothing about a plan it could not read", () => {
    expect(launchBlockers(state({ plan: null }))).toEqual([]);
    expect(isPlanBlocker("There is nobody on the list yet.")).toBe(false);
  });

  it("refuses a campaign with nobody on it", () => {
    expect(launchBlockers(state({ prospectCount: 0 }))).toContain("There is nobody on the list yet.");
  });

  it("resumes a paused campaign with nobody left to invite, so follow-ups to people who accepted still go", () => {
    expect(launchBlockers(state({ prospectCount: 0, resuming: true }))).not.toContain("There is nobody on the list yet.");
    // Every other check still applies to a resume.
    expect(launchBlockers(state({ prospectCount: 0, resuming: true, connectionNote: "" }))).toContain(
      "The connection note is empty.",
    );
  });

  it("refuses an empty connection note", () => {
    expect(launchBlockers(state({ connectionNote: "   " }))).toContain("The connection note is empty.");
  });

  it("refuses a note LinkedIn would refuse", () => {
    const long = "a".repeat(INVITE_NOTE_MAX_CHARS + 1);
    expect(launchBlockers(state({ connectionNote: long })).join(" ")).toContain("LinkedIn allows");
  });

  it("accepts a note of exactly the maximum length", () => {
    expect(launchBlockers(state({ connectionNote: "a".repeat(INVITE_NOTE_MAX_CHARS) }))).toEqual([]);
  });

  it("holds the review screen to the send path's cap, not a bigger one", () => {
    // The screen read 300 while the send path drops anything over 200, so a
    // 250-character note passed review and then never went out. Asserted as a
    // number as well as through the constant, so a constant that drifted
    // upward with this test following it cannot pass.
    expect(INVITE_NOTE_MAX_CHARS).toBeLessThanOrEqual(200);
    expect(launchBlockers(state({ connectionNote: "a".repeat(250) })).join(" ")).toContain("LinkedIn allows 200");
  });

  it("names which follow-up is blank rather than just refusing", () => {
    const steps = [
      { message: "Worth a look?", delayDays: 2 },
      { message: "  ", delayDays: 4 },
    ];
    expect(launchBlockers(state({ steps }))).toContain("Follow-up 2 has no message.");
  });

  it("refuses to send from an account that is not connected", () => {
    expect(launchBlockers(state({ accountStatus: null }))).toContain(
      "No LinkedIn account is connected to this campaign.",
    );
  });

  it("tells a rep whose idle account was released to reconnect it (rule 63)", () => {
    const blockers = launchBlockers(state({ accountStatus: "disconnected", accountReleasedIdle: true }));
    expect(blockers).toContain(IDLE_RELEASE_TAGLINE);
  });

  it("refuses to send from a restricted account, and says so", () => {
    // The one case where launching would make a bad situation worse.
    expect(launchBlockers(state({ accountStatus: "restricted" })).join(" ")).toContain("restricted");
  });

  it("refuses a daily cap above the safe ceiling", () => {
    const blockers = launchBlockers(state({ dailyInviteCap: LINKEDIN_LIMITS.invitesPerDayMax + 1 }));
    expect(blockers.join(" ")).toContain("above the safe ceiling");
  });

  it("allows a cap below the ceiling, because slower is always permitted", () => {
    expect(launchBlockers(state({ dailyInviteCap: 5 }))).toEqual([]);
  });

  it("refuses a cap of zero", () => {
    expect(launchBlockers(state({ dailyInviteCap: 0 })).join(" ")).toContain("nothing would send");
  });

  it("refuses a campaign with no follow-up sequence at all", () => {
    // Invitations and then silence for everybody who accepts.
    expect(launchBlockers(state({ steps: [] })).join(" ")).toContain("no follow-up messages");
  });

  it("counts personalised notes LinkedIn would refuse, not only the template", () => {
    // A live draft had 11 of 18 per-person notes over the cap; every one would
    // have fallen back to the template at send time, with nothing on screen.
    const notes = ["a".repeat(INVITE_NOTE_MAX_CHARS + 1), "fine", null, "b".repeat(250)];
    const blockers = launchBlockers(state({ inviteNotes: notes }));
    expect(blockers.join(" ")).toContain("2 personalised notes are over");
  });

  it("passes personalised notes at exactly the limit, and people with none", () => {
    expect(launchBlockers(state({ inviteNotes: ["a".repeat(INVITE_NOTE_MAX_CHARS), null, "  "] }))).toEqual([]);
  });

  it("reports every problem at once, not the first one", () => {
    const blockers = launchBlockers(
      state({ prospectCount: 0, connectionNote: "", accountStatus: null }),
    );
    expect(blockers).toHaveLength(3);
  });
});

describe("daysToSendAll", () => {
  it("rounds up, because a partial day is still a day", () => {
    expect(daysToSendAll(41, 20)).toBe(3);
  });

  it("says nothing rather than dividing by a cap of zero", () => {
    expect(daysToSendAll(100, 0)).toBeNull();
    expect(daysToSendAll(0, 20)).toBeNull();
  });
});

describe("isAppConfigured", () => {
  it("is false until Supabase credentials exist", async () => {
    // The marketing site deploys before its database. Every screen behind it
    // reads this rather than building a client from undefined and throwing.
    const { isAppConfigured } = await import("../src/lib/config.js");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    try {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      expect(isAppConfigured()).toBe(false);

      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
      expect(isAppConfigured(), "a url with no key is not configured").toBe(false);

      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
      expect(isAppConfigured()).toBe(true);
    } finally {
      if (url) process.env.NEXT_PUBLIC_SUPABASE_URL = url;
      else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (key) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = key;
      else delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    }
  });
});

/**
 * One cap for the connection note, everywhere in the web app.
 *
 * `CONNECTION_NOTE_MAX` was a second definition, 300, beside the send path's
 * `INVITE_NOTE_MAX_CHARS`, 200 — and the textarea, its counter, the save
 * action and launchBlockers all followed the wrong one. A note the review
 * screen accepted was one the send path dropped.
 */
describe("the connection note cap", () => {
  const SRC = join(__dirname, "..", "src");
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
    });

  it("has no second definition in the web app", () => {
    const offenders = files(SRC).filter((path) => /CONNECTION_NOTE_MAX|maxLength=\{300\}/.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("is what the campaign screen's fields and save actions use", () => {
    // The template field (Settings), each per-prospect textarea (People), and
    // both save actions, now that the campaign is a set of sections.
    const page = ["actions.ts", join("settings", "page.tsx"), join("people", "page.tsx")]
      .map((file) => readFileSync(join(SRC, "app", "app", "campaigns", "[id]", file), "utf8"))
      .join("\n");
    expect(page.match(/maxLength=\{INVITE_NOTE_MAX_CHARS\}/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(page.match(/note\.length > INVITE_NOTE_MAX_CHARS/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});

describe("launch reads the plan", () => {
  it("re-checks the worker's own reading of the plan at the moment of the press", () => {
    // The blocker is only as good as the state it is handed: the launch path
    // and the campaign page must both pass the entitlement in.
    const root = join(__dirname, "..", "src");
    const launch = readFileSync(join(root, "lib", "launch.ts"), "utf8");
    expect(launch).toContain("readWorkspaceEntitlement(supabase, workspaceId)");
    expect(launch).toMatch(/plan: entitlement \?/);
    const page = readFileSync(join(root, "app", "app", "campaigns", "[id]", "data.ts"), "utf8");
    expect(page).toMatch(/plan: entitlement \?/);
    expect(page).toContain("planStopped:");
  });
});
