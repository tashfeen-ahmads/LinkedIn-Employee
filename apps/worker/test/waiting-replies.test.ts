import { describe, expect, it } from "vitest";
import { MockEmailProvider } from "@le/email";
import { FakeDb } from "./fake-db.js";
import { remindWaitingReplies } from "../src/jobs/waiting-replies.js";
import type { WorkerContext } from "../src/context.js";

/**
 * Replies held for a person and never sent (audit, 10 Dec 2026): 130 drafts,
 * a hundred over three days, including people who had said "Sure!".
 */

const NOW = new Date("2026-12-10T15:00:00Z");
const HOUR = 3_600_000;
const ago = (hours: number) => new Date(NOW.getTime() - hours * HOUR).toISOString();
const OWNER = "owner-1";

function harness(drafts: Array<{ id: string; hours: number; intent?: string; held?: boolean }>) {
  const db = new FakeDb();
  const email = new MockEmailProvider();
  db.seed("profiles", [{ id: OWNER, email: "owner@acme.test" }]);
  db.seed("linkedin_accounts", [{ id: "acct-1", user_id: OWNER }]);
  db.seed(
    "conversations",
    drafts.map((d) => ({ id: `conv-${d.id}`, linkedin_account_id: "acct-1", needs_human: d.held ?? true })),
  );
  db.seed(
    "messages",
    drafts.map((d) => ({ id: `msg-${d.id}`, classification: d.intent ? { intent: d.intent } : null })),
  );
  db.seed(
    "reply_drafts",
    drafts.map((d) => ({
      id: d.id,
      conversation_id: `conv-${d.id}`,
      in_reply_to: `msg-${d.id}`,
      status: "pending",
      created_at: ago(d.hours),
    })),
  );
  const ctx = { db: db.asDb(), email, env: { APP_URL: "https://app.example" } } as unknown as WorkerContext;
  return { db, email, ctx };
}

describe("remindWaitingReplies", () => {
  it("says nothing while every draft is under two days old", async () => {
    const { email, ctx } = harness([{ id: "d1", hours: 30, intent: "interested" }]);
    expect(await remindWaitingReplies(ctx, NOW)).toEqual({ owners: 0, sent: 0 });
    expect(email.sent).toHaveLength(0);
  });

  it("emails the owner once about everything waiting, naming the warm ones", async () => {
    const { email, ctx } = harness([
      { id: "d1", hours: 60, intent: "interested" },
      { id: "d2", hours: 200, intent: "question" },
      { id: "d3", hours: 5, intent: "objection" },
    ]);
    await remindWaitingReplies(ctx, NOW);
    expect(email.sent).toHaveLength(1);
    expect(email.sent[0]!.to).toBe("owner@acme.test");
    expect(email.sent[0]!.text).toContain("3 replies are waiting");
    expect(email.sent[0]!.text).toContain("2 of them answer somebody");
    // Over a week: the subject says so.
    expect(email.sent[0]!.subject).toContain("over a week");

    // The next hourly run in the same two days sends nothing more.
    await remindWaitingReplies(ctx, new Date(NOW.getTime() + HOUR));
    expect(email.sent).toHaveLength(1);
  });

  it("ignores a draft whose conversation is no longer held", async () => {
    const { email, ctx } = harness([{ id: "d1", hours: 100, intent: "interested", held: false }]);
    await remindWaitingReplies(ctx, NOW);
    expect(email.sent).toHaveLength(0);
  });
});
