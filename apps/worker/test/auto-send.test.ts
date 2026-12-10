import { describe, expect, it } from "vitest";
import { APPROVAL_MODE_HOLD } from "@le/agents";
import { FakeDb } from "./fake-db.js";
import { AUTO_SENT_EVENT, autoSendAt, sendDueDrafts } from "../src/jobs/auto-send.js";
import type { WorkerContext } from "../src/context.js";
import type { Queues } from "../src/queues.js";

const NOW = new Date("2026-12-11T15:00:00Z");
const base = {
  afterHours: 4,
  autopilotReplies: true,
  fromLaunchedCampaign: true,
  gateReason: APPROVAL_MODE_HOLD,
  decisionReason: APPROVAL_MODE_HOLD,
  intent: "interested" as const,
  buyer: true,
  now: NOW,
};

describe("when a held reply may go out on its own (audit 10 Dec 2026)", () => {
  it("four hours after it was held, for an interested buyer or a question", () => {
    expect(autoSendAt(base)?.toISOString()).toBe("2026-12-11T19:00:00.000Z");
    expect(autoSendAt({ ...base, intent: "question" })).not.toBeNull();
  });

  it("never unless the owner turned it on", () => {
    expect(autoSendAt({ ...base, afterHours: null })).toBeNull();
  });

  it("never when anything but approval held it", () => {
    expect(autoSendAt({ ...base, gateReason: "The reply carried a link nobody gave the agent" })).toBeNull();
    expect(autoSendAt({ ...base, gateReason: "pricing question", decisionReason: "pricing question" })).toBeNull();
  });

  it("never on a plan that holds every reply, from a draft campaign, to a non-buyer, or for other intents", () => {
    expect(autoSendAt({ ...base, autopilotReplies: false })).toBeNull();
    expect(autoSendAt({ ...base, fromLaunchedCampaign: false })).toBeNull();
    expect(autoSendAt({ ...base, buyer: false })).toBeNull();
    for (const intent of ["not_now", "objection", "referral", "other"] as const) expect(autoSendAt({ ...base, intent })).toBeNull();
  });
});

function harness(over: { afterHours?: number | null; plan?: string; holdKind?: string | null } = {}) {
  const db = new FakeDb();
  db.seed("workspaces", [{ id: "w", plan: over.plan ?? "free", seats: 1, auto_send_after_hours: over.afterHours === undefined ? 4 : over.afterHours }]);
  db.seed("conversations", [{ id: "c", workspace_id: "w", needs_human: true, needs_human_kind: over.holdKind === undefined ? "reply" : over.holdKind }]);
  db.seed("events", []);
  db.seed("reply_drafts", [
    { id: "due", workspace_id: "w", conversation_id: "c", status: "pending", auto_send_at: "2026-12-11T14:00:00Z" },
    { id: "later", workspace_id: "w", conversation_id: "c2", status: "pending", auto_send_at: "2026-12-11T18:00:00Z" },
    { id: "plain", workspace_id: "w", conversation_id: "c3", status: "pending", auto_send_at: null },
  ]);
  const added: Array<{ name: string; data: Record<string, unknown> }> = [];
  const queues = {
    linkedinAction: {
      add: async (name: string, data: Record<string, unknown>) => {
        added.push({ name, data });
        return { id: "job" };
      },
      getJob: async () => undefined,
    },
  } as unknown as Pick<Queues, "linkedinAction">;
  const ctx = { db: db.asDb() } as unknown as WorkerContext;
  return { db, added, run: () => sendDueDrafts(ctx, queues, NOW) };
}

describe("the sweep that sends them", () => {
  it("approves and queues only the draft whose wait is over, with no approver", async () => {
    const { db, added, run } = harness();
    expect(await run()).toEqual({ sent: 1, skipped: 0 });
    expect(db.find("reply_drafts", { id: "due" })?.status).toBe("approved");
    expect(db.find("reply_drafts", { id: "due" })?.resolved_by).toBeNull();
    expect(db.find("reply_drafts", { id: "later" })?.status).toBe("pending");
    expect(db.find("reply_drafts", { id: "plain" })?.status).toBe("pending");
    expect(added).toHaveLength(1);
    expect(added[0]?.data.draftId).toBe("due");
    expect(db.rows("events").some((e) => e.name === AUTO_SENT_EVENT)).toBe(true);
  });

  it("sends nothing once the owner turned it off, and takes the draft off the clock", async () => {
    const { db, added, run } = harness({ afterHours: null });
    expect(await run()).toEqual({ sent: 0, skipped: 1 });
    expect(added).toHaveLength(0);
    expect(db.find("reply_drafts", { id: "due" })?.status).toBe("pending");
    expect(db.find("reply_drafts", { id: "due" })?.auto_send_at).toBeNull();
  });

  it("sends nothing while the conversation holds something else for the rep", async () => {
    const { added, run } = harness({ holdKind: "booking" });
    await run();
    expect(added).toHaveLength(0);
  });

  it("never sends a draft the rep dismissed while the sweep was looking at it", async () => {
    const { db, added } = harness();
    const real = db.asDb();
    // The rep presses Dismiss after the sweep read the draft and before it
    // approved it: the approval must find nothing still pending.
    const racing = {
      ...real,
      from: (table: string) => {
        if (table === "conversations") db.find("reply_drafts", { id: "due" })!.status = "dismissed";
        return real.from(table as never);
      },
    };
    const ctx = { db: racing } as unknown as WorkerContext;
    const queues = { linkedinAction: { add: async (_n: string, data: Record<string, unknown>) => added.push({ name: _n, data }), getJob: async () => undefined } } as unknown as Pick<Queues, "linkedinAction">;
    await sendDueDrafts(ctx, queues, NOW);
    expect(added).toHaveLength(0);
    expect(db.find("reply_drafts", { id: "due" })?.status).toBe("dismissed");
  });
});
