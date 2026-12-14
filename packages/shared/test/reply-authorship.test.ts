import { describe, expect, it } from "vitest";
import { MANUAL_PROMPT_VERSION, replySourceFor } from "../src/reply-authorship.js";

/** A reply the rep typed is stored as theirs (audit 14 Dec 2026). */
describe("replySourceFor", () => {
  it("is the rep's for a reply they typed, the agent's for anything written for them", () => {
    expect(replySourceFor(MANUAL_PROMPT_VERSION)).toBe("human");
    expect(replySourceFor("reply.draft/2026-12-10")).toBe("agent");
    expect(replySourceFor(null)).toBe("agent");
    expect(replySourceFor(undefined)).toBe("agent");
  });
});
