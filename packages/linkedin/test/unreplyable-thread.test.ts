import { describe, expect, it } from "vitest";
import { UnipileProvider } from "../src/unipile.js";
import { chatInfoFrom } from "../src/provider.js";
import { describeReplyRefusal, threadRefusesReplies, UNREPLYABLE_THREAD } from "../src/provider-errors.js";

/**
 * A conversation LinkedIn takes no reply in (audit 14 Dec 2026, P0-2).
 *
 * All 27 failed replies in three weeks were one of three refusals, on
 * sponsored messages and adverts, and each one put the thread back in front
 * of the rep to try again.
 */
describe("a refusal about the thread", () => {
  it("is recognised in each form the provider sends it", () => {
    expect(threadRefusesReplies("Unipile POST /api/v1/chats/c/messages failed with 422: errors/invalid_message")).toBe(true);
    expect(threadRefusesReplies("failed with 422: Unprocessable Entity — unprocessable_entity")).toBe(true);
    expect(threadRefusesReplies("failed with 403: errors/resource_access_restricted")).toBe(true);
  });

  it("is not every refusal", () => {
    expect(threadRefusesReplies("429 too many requests")).toBe(false);
    expect(threadRefusesReplies("401 errors/disconnected_account")).toBe(false);
    expect(threadRefusesReplies("422: Recipient cannot be reached")).toBe(false);
    expect(threadRefusesReplies(null)).toBe(false);
  });

  it("is said without naming our supplier or a route (rule 54)", () => {
    for (const error of [
      "Unipile POST /api/v1/chats/c/messages failed with 422: errors/invalid_message",
      "401 errors/disconnected_account",
      "503 Service Unavailable",
      "something new",
    ]) {
      const said = describeReplyRefusal(error);
      expect(said).not.toMatch(/unipile|\/api\/|\b[45]\d\d\b|errors\//i);
    }
    expect(describeReplyRefusal("422 errors/invalid_message")).toBe(UNREPLYABLE_THREAD);
  });
});

describe("what a chat says about replies", () => {
  it("reads read-only, switched-off replies and sponsored content as unreplyable", () => {
    expect(chatInfoFrom({ read_only: 1 })).toEqual({ replyable: false, reason: "read_only" });
    expect(chatInfoFrom({ read_only: true })).toEqual({ replyable: false, reason: "read_only" });
    expect(chatInfoFrom({ disabledFeatures: ["reactions", "reply"] })).toEqual({ replyable: false, reason: "reply_disabled" });
    expect(chatInfoFrom({ content_type: "sponsored" })).toEqual({ replyable: false, reason: "sponsored" });
  });

  it("reads anything else, InMail included, as replyable", () => {
    expect(chatInfoFrom({ read_only: 0, content_type: "inmail" }).replyable).toBe(true);
    expect(chatInfoFrom({}).replyable).toBe(true);
    expect(chatInfoFrom(null).replyable).toBe(true);
  });
});

describe("sending into a sponsored chat", () => {
  it("does not report the account as restricted", async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ type: "errors/resource_access_restricted", title: "Access restricted" }), {
        status: 403,
      })) as unknown as typeof fetch;
    const provider = new UnipileProvider({ dsn: "https://api.test", accessToken: "t", fetchImpl });

    const result = await provider.sendMessage({ accountId: "acct", chatId: "chat_1", text: "Hi" });

    expect(result.ok).toBe(false);
    expect(result.health).toBeUndefined();
  });

  it("still reports a plain 403 as LinkedIn pushing back on the account", async () => {
    const fetchImpl = (async () => new Response("Forbidden", { status: 403 })) as unknown as typeof fetch;
    const provider = new UnipileProvider({ dsn: "https://api.test", accessToken: "t", fetchImpl });

    const result = await provider.sendMessage({ accountId: "acct", chatId: "chat_1", text: "Hi" });

    expect(result.health).toBe("restricted");
  });

  it("asks the chat itself", async () => {
    const seen: string[] = [];
    const fetchImpl = (async (url: string) => {
      seen.push(url);
      return new Response(JSON.stringify({ id: "chat_1", read_only: 1 }), { status: 200 });
    }) as unknown as typeof fetch;
    const provider = new UnipileProvider({ dsn: "https://api.test", accessToken: "t", fetchImpl });

    expect(await provider.getChatInfo({ accountId: "acct", chatId: "chat_1" })).toEqual({ replyable: false, reason: "read_only" });
    expect(seen[0]).toBe("https://api.test/api/v1/chats/chat_1");
  });
});

describe("migration 0068's backfill", () => {
  it("writes the same sentence the send path writes, so old and new rows read alike", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const sql = readFileSync(
      join(__dirname, "../../db/supabase/migrations/0068_unreplyable_conversations.sql"),
      "utf8",
    );
    expect(sql).toContain(`'${UNREPLYABLE_THREAD}'`);
  });
});
