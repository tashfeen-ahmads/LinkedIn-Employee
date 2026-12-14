import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FakeDb } from "../../worker/test/fake-db";
import { applyInboxBulk, describeBulk, selectedConversations } from "../src/lib/inbox-bulk";
import { readWarmWaiting, setAutoSendWait, warmWaitingNudge, mayChangeAutoSend } from "../src/lib/auto-send";

/**
 * The inbox's bulk actions and the auto-send offer (audit 14 Dec 2026, P0-3):
 * 140 drafts pending, 124 older than three days, auto-send on nowhere.
 */
const W = "11111111-1111-4111-8111-111111111111";
const OTHER = "99999999-9999-4999-8999-999999999999";
const USER = "22222222-2222-4222-8222-222222222222";
const C1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const C2 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2";
const C3 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3";
const C4 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4";
const FOREIGN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5";
const NOW = new Date("2026-12-14T12:00:00Z");
const ago = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();

function seeded() {
  const db = new FakeDb();
  db.seed("workspaces", [{ id: W, auto_send_after_hours: null }]);
  db.seed("conversations", [
    { id: C1, workspace_id: W, needs_human: true, needs_human_kind: "reply" },
    { id: C2, workspace_id: W, needs_human: true, needs_human_kind: "booking" },
    { id: C3, workspace_id: W, needs_human: true, needs_human_kind: "copy" },
    { id: C4, workspace_id: W, needs_human: true, needs_human_kind: "reply", unreplyable_at: ago(1) },
    { id: FOREIGN, workspace_id: OTHER, needs_human: true, needs_human_kind: "reply" },
  ]);
  db.seed("messages", [
    { id: "m1", workspace_id: W, conversation_id: C1, direction: "inbound", classification: { intent: "interested" } },
    { id: "m2", workspace_id: W, conversation_id: C2, direction: "inbound", classification: { intent: "question" } },
    { id: "m4", workspace_id: W, conversation_id: C4, direction: "inbound", classification: { intent: "spam" } },
  ]);
  db.seed("reply_drafts", [
    { id: "d1", workspace_id: W, conversation_id: C1, in_reply_to: "m1", status: "pending", created_at: ago(30) },
    { id: "d2", workspace_id: W, conversation_id: C2, in_reply_to: "m2", status: "pending", created_at: ago(2) },
    { id: "d4", workspace_id: W, conversation_id: C4, in_reply_to: "m4", status: "pending", created_at: ago(30) },
    { id: "dx", workspace_id: OTHER, conversation_id: FOREIGN, status: "pending", created_at: ago(30) },
  ]);
  return db;
}

const run = (db: FakeDb, op: "approve" | "dismiss" | "handled", ids = [C1, C2, C3, C4, FOREIGN]) =>
  applyInboxBulk(db.asDb() as never, { workspaceId: W, userId: USER, conversationIds: ids, op, now: NOW });

describe("approving the ticked conversations", () => {
  it("approves each newest pending draft as written, as Send does, and nothing elsewhere", async () => {
    const db = seeded();
    const result = await run(db, "approve");
    expect(result.approved.sort()).toEqual(["d1", "d2"]);
    expect(db.find("reply_drafts", { id: "d1" })).toMatchObject({ status: "approved", resolved_by: USER });
    // Another workspace's draft is never touched, whatever the form said.
    expect(db.find("reply_drafts", { id: "dx" })?.status).toBe("pending");
    // A conversation LinkedIn takes no reply in is skipped, not sent into.
    expect(db.find("reply_drafts", { id: "d4" })?.status).toBe("pending");
    // C3 has no draft, C4 refuses replies, FOREIGN is not ours.
    expect(result.skipped).toBe(3);
  });

  it("never re-approves a draft that was already dealt with", async () => {
    const db = seeded();
    db.find("reply_drafts", { id: "d1" })!.status = "sent";
    const result = await run(db, "approve", [C1]);
    expect(result.approved).toEqual([]);
    expect(db.find("reply_drafts", { id: "d1" })?.status).toBe("sent");
  });
});

describe("approving races nothing", () => {
  it("the approving write itself is conditional on the draft still being pending", async () => {
    // Read pending, then dismissed in another tab before the write: the write
    // must change nothing. The draft is turned the moment the write is built.
    const db = seeded();
    const raw = db.asDb() as unknown as { from: (table: string) => Record<string, unknown> };
    const racing = {
      ...raw,
      from(table: string) {
        const query = raw.from(table);
        if (table !== "reply_drafts") return query;
        const update = query.update as (...args: unknown[]) => unknown;
        query.update = (...args: unknown[]) => {
          db.find("reply_drafts", { id: "d1" })!.status = "dismissed";
          return update.apply(query, args);
        };
        return query;
      },
    };
    const result = await applyInboxBulk(racing as never, { workspaceId: W, userId: USER, conversationIds: [C1], op: "approve", now: NOW });
    expect(db.find("reply_drafts", { id: "d1" })?.status).toBe("dismissed");
    expect(result.approved).toEqual([]);
  });
});

describe("dismissing and marking handled", () => {
  it("dismiss throws the drafts away and clears reply holds only", async () => {
    const db = seeded();
    const result = await run(db, "dismiss");
    expect(db.find("reply_drafts", { id: "d1" })?.status).toBe("dismissed");
    expect(db.find("conversations", { id: C1 })?.needs_human).toBe(false);
    expect(db.find("conversations", { id: C3 })?.needs_human).toBe(true);
    expect(db.find("conversations", { id: C2 })?.needs_human).toBe(true);
    expect(db.find("conversations", { id: FOREIGN })?.needs_human).toBe(true);
    expect(result.cleared).toBe(2);
  });

  it("mark handled also takes copy holds off the list, and never a meeting to book", async () => {
    const db = seeded();
    await run(db, "handled");
    expect(db.find("conversations", { id: C3 })?.needs_human).toBe(false);
    expect(db.find("conversations", { id: C4 })?.needs_human).toBe(false);
    expect(db.find("conversations", { id: C2 })?.needs_human).toBe(true);
    expect(db.find("conversations", { id: C2 })?.needs_human_kind).toBe("booking");
  });

  it("says what happened and what did not", () => {
    expect(describeBulk("approve", { approved: ["a", "b"], dismissed: 0, cleared: 0, skipped: 1 })).toBe(
      "2 replies approved and sending. 1 conversation was left as it was (no reply ready, or LinkedIn takes no reply there).",
    );
    expect(describeBulk("handled", { approved: [], dismissed: 3, cleared: 4, skipped: 0 })).toMatch(/^Marked handled: 4 conversations, 3 drafts discarded. Nothing was sent.$/);
  });
});

describe("the form", () => {
  it("takes only real ids, once each, and at most a page", () => {
    const form = new FormData();
    form.append("conversationId", C1);
    form.append("conversationId", C1);
    form.append("conversationId", "'; drop table");
    for (let i = 0; i < 150; i += 1) form.append("conversationId", `bbbbbbbb-bbbb-4bbb-8bbb-${String(i).padStart(12, "0")}`);
    const ids = selectedConversations(form);
    expect(ids[0]).toBe(C1);
    expect(ids).toHaveLength(100);
    expect(ids).not.toContain("'; drop table");
  });
});

describe("the auto-send offer", () => {
  it("counts replies to warm leads that have waited over a day on a held conversation", async () => {
    const db = seeded();
    // d1: interested, 30h. d2: question but 2h. d4: spam.
    expect(await readWarmWaiting(db.asDb() as never, W, NOW)).toEqual({ waiting: 1, autoSendOn: false });
  });

  it("is offered only when it would change something", () => {
    expect(warmWaitingNudge({ waiting: 3, autoSendOn: false }, true)).toBe(3);
    expect(warmWaitingNudge({ waiting: 3, autoSendOn: true }, true)).toBeNull();
    // Pro holds every reply anyway (rule 67): the switch would do nothing.
    expect(warmWaitingNudge({ waiting: 3, autoSendOn: false }, false)).toBeNull();
    expect(warmWaitingNudge(null, true)).toBeNull();
    expect(warmWaitingNudge({ waiting: 0, autoSendOn: false }, true)).toBeNull();
  });

  it("is switched by owners and admins only, and writes the four hours", async () => {
    expect(mayChangeAutoSend("owner")).toBe(true);
    expect(mayChangeAutoSend("admin")).toBe(true);
    expect(mayChangeAutoSend("member")).toBe(false);
    expect(mayChangeAutoSend(undefined)).toBe(false);
    const db = seeded();
    expect(await setAutoSendWait(db.asDb() as never, W, true)).toBe(true);
    expect(db.find("workspaces", { id: W })?.auto_send_after_hours).toBe(4);
  });

  it("never touches a draft when it is switched on", async () => {
    // What may go on its own is decided by the worker when it writes a draft
    // (`autoSendAt`), so the drafts already waiting stay with the rep.
    const db = seeded();
    await setAutoSendWait(db.asDb() as never, W, true);
    expect(db.rows("reply_drafts").every((d) => !d.auto_send_at && d.status === "pending")).toBe(true);
  });
});

describe("the inbox page", () => {
  const page = readFileSync(join(__dirname, "../src/app/app/inbox/page.tsx"), "utf8");
  const action = (name: string) => {
    const start = page.indexOf(`async function ${name}`);
    return page.slice(start, page.indexOf("\nasync function", start + 10));
  };

  it("refuses a typed reply into a conversation LinkedIn takes no reply in, before writing anything", () => {
    const manual = action("sendManualReply");
    expect(manual.indexOf("refusesReplies(")).toBeGreaterThan(-1);
    expect(manual.indexOf("refusesReplies(")).toBeLessThan(manual.indexOf('.from("reply_drafts")'));
    const approve = action("approveDraft");
    expect(approve.indexOf("refusesReplies(")).toBeLessThan(approve.indexOf('status: "approved"'));
  });

  it("offers mark handled, and no reply box, on such a conversation", () => {
    const card = page.slice(page.indexOf("{closed && !booking ? ("), page.indexOf(") : booking ? ("));
    expect(card).toContain("markSelectedHandled");
    expect(card).not.toContain("textarea");
  });

  it("stores the rep's own reply under the manual version, which the worker sends as theirs", () => {
    expect(page).toContain("prompt_version: MANUAL_PROMPT_VERSION");
  });
});
