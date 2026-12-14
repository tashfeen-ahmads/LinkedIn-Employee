import { describe, expect, it } from "vitest";
import { FakeDb } from "./fake-db.js";
import { EXPIRED_EVENT, expireSupersededDrafts, SETTLE_MS } from "../src/jobs/stale-drafts.js";

/**
 * A draft the conversation has moved past expires rather than waiting to be
 * sent (audit 14 Dec 2026, P0-3: 140 pending, 124 older than three days).
 */
const NOW = new Date("2026-12-14T12:00:00Z");
const ago = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000).toISOString();

function seed(messages: Array<Record<string, unknown>>, draft: Record<string, unknown> = {}) {
  const db = new FakeDb();
  db.seed("events", []);
  db.seed("conversations", [{ id: "c", workspace_id: "w", needs_human: true, needs_human_kind: "reply" }]);
  db.seed("messages", [
    { id: "m1", workspace_id: "w", conversation_id: "c", direction: "inbound", body: "How much?", sent_at: ago(72), created_at: ago(72) },
    ...messages,
  ]);
  db.seed("reply_drafts", [
    {
      id: "d",
      workspace_id: "w",
      conversation_id: "c",
      in_reply_to: "m1",
      prompt_version: "reply.draft/2026-12-10",
      status: "pending",
      created_at: ago(71),
      ...draft,
    },
  ]);
  return db;
}

const run = (db: FakeDb) => expireSupersededDrafts({ db: db.asDb() }, NOW);

describe("a pending draft the conversation has moved past", () => {
  it("expires when they have written again since", async () => {
    const db = seed([
      { id: "m2", workspace_id: "w", conversation_id: "c", direction: "inbound", body: "Anyone there?", sent_at: ago(24), created_at: ago(24) },
    ]);
    expect(await run(db)).toEqual({ expired: 1 });
    expect(db.find("reply_drafts", { id: "d" })?.status).toBe("superseded");
    // The conversation stays in front of the rep, now to write a fresh reply.
    expect(db.find("conversations", { id: "c" })?.needs_human).toBe(true);
    expect(db.rows("events").find((e) => e.name === EXPIRED_EVENT)?.payload).toEqual({ count: 1 });
  });

  it("expires when somebody answered on LinkedIn after it was written", async () => {
    const db = seed([
      { id: "o1", workspace_id: "w", conversation_id: "c", direction: "outbound", body: "Sent by hand", sent_at: ago(48), created_at: ago(48) },
    ]);
    await run(db);
    expect(db.find("reply_drafts", { id: "d" })?.status).toBe("superseded");
  });

  it("stays while it is still the answer to their latest message", async () => {
    const db = seed([]);
    expect(await run(db)).toEqual({ expired: 0 });
    expect(db.find("reply_drafts", { id: "d" })?.status).toBe("pending");
  });

  it("waits for the newer message's own run to settle", async () => {
    const fresh = new Date(NOW.getTime() - SETTLE_MS / 2).toISOString();
    const db = seed([{ id: "m2", workspace_id: "w", conversation_id: "c", direction: "inbound", body: "?", sent_at: fresh, created_at: fresh }]);
    await run(db);
    expect(db.find("reply_drafts", { id: "d" })?.status).toBe("pending");
  });

  it("never touches a reply the rep typed, or one already approved", async () => {
    const newer = [{ id: "m2", workspace_id: "w", conversation_id: "c", direction: "inbound", body: "?", sent_at: ago(24), created_at: ago(24) }];
    const typed = seed(newer, { prompt_version: "manual" });
    await run(typed);
    expect(typed.find("reply_drafts", { id: "d" })?.status).toBe("pending");
    const approved = seed(newer, { status: "approved" });
    await run(approved);
    expect(approved.find("reply_drafts", { id: "d" })?.status).toBe("approved");
  });
});
