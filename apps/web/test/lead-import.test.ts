import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { IMPORT_FILE_MAX_BYTES, IMPORT_WAITING_REASON, LINK_PROBLEMS } from "@le/shared";
import { plainReason } from "@le/linkedin";

/* Adding your own people (rule 82): what the screen promises, and what it may ask for. */

const h = vi.hoisted(() => ({ calls: [] as Array<[string, Record<string, unknown>]> }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("@/lib/workspace", () => ({ requireSession: async () => ({ workspaceId: "ws", userId: "me", role: "member" }) }));
vi.mock("@/lib/worker", () => ({
  callWorker: async (path: string, body: Record<string, unknown>) => {
    h.calls.push([path, body]);
    return { ok: true, data: { adding: 1 } };
  },
}));

const { importLeads } = await import("../src/app/app/campaigns/[id]/people/import/actions");
const { waitSentence, whatHappensNext } = await import("../src/app/app/campaigns/[id]/people/import/words");
const { launchBlockerList } = await import("../src/lib/campaign");
const { describePacing } = await import("../src/lib/pacing");

const form = { campaignId: "c", text: "linkedin.com/in/ann", mapping: { link: 0 }, hasHeader: false, confirm: false, acceptsNoReview: false };

beforeEach(() => void (h.calls.length = 0));

describe("the action", () => {
  it("takes the workspace and the person from the session, never from the form", async () => {
    await importLeads({ ...form, workspaceId: "other", userId: "other" } as never);
    expect(h.calls[0]).toMatchObject(["/jobs/import-leads", { workspaceId: "ws", userId: "me", confirm: false, acceptsNoReview: false }]);
  });
  it("saves only on a plain yes, and drops a column that is not a number", async () => {
    await importLeads({ ...form, confirm: "yes", acceptsNoReview: "yes", mapping: { link: 0, title: "x" } } as never);
    expect(h.calls[0]![1]).toMatchObject({ confirm: false, acceptsNoReview: false, mapping: { link: 0 } });
    expect(h.calls[0]![1].mapping).not.toHaveProperty("title");
  });
  it("refuses a file over the cap before calling anything", async () => {
    expect(await importLeads({ ...form, text: "é".repeat(IMPORT_FILE_MAX_BYTES / 2 + 1) })).toMatchObject({ ok: false });
    expect(await importLeads({ ...form, text: " " })).toMatchObject({ ok: false });
    expect(h.calls).toHaveLength(0);
  });
});

describe("what the customer is told", () => {
  it("says how long the list takes, and that a running campaign has no review step", () => {
    const words = waitSentence({ waiting: 0, perDay: 20, days: 15, campaignStatus: "draft" });
    expect(words).toContain("about 20 a day");
    expect(words).toContain("15 working days");
    expect(whatHappensNext("running")).toContain("no further review step");
    expect(whatHappensNext("paused")).toContain("no further review step");
    expect(whatHappensNext("draft")).toContain("until you launch");
  });
  it("asks for the tick before a running campaign can be added to", () => {
    const source = readFileSync(join(__dirname, "../src/app/app/campaigns/[id]/people/import/lead-import.tsx"), "utf8");
    expect(source).toContain("!summary.adding || (noReview && !accepted)");
  });
  it("shows our own reasons as written", () => {
    for (const reason of [IMPORT_WAITING_REASON, ...Object.values(LINK_PROBLEMS), "LinkedIn has no profile at this link", "LinkedIn did not open this profile after several tries", "LinkedIn hides this profile, so it cannot be checked before inviting"]) {
      expect(plainReason(reason)).toBe(reason);
    }
  });
});

describe("a campaign whose people are all still to be opened", () => {
  const state = { connectionNote: "Hi", steps: [{ message: "Hi", delayDays: 0 }], dailyInviteCap: 10, prospectCount: 0, accountStatus: "active" };
  it("does not launch yet, and says why", () => {
    expect(launchBlockerList({ ...state, openingProfiles: 3 }).map((b) => b.code)).toEqual(["profiles_opening"]);
    expect(launchBlockerList({ ...state, prospectCount: 1, openingProfiles: 3 })).toEqual([]);
    expect(launchBlockerList({ ...state, openingProfiles: 3, resuming: true })).toEqual([]);
  });
  it("does not say everybody has been invited", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    const said = describePacing({
      status: "running", queued: 0, openingProfiles: 3, account: { status: "active" }, timezone: "UTC", lastBeatAt: now.toISOString(),
      boot: null, dailyCap: 10, now,
    } as never);
    expect(said?.title).toContain("opening the profiles");
  });
});
