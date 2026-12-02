import { describe, expect, it } from "vitest";
import { SUPPORT_SYSTEM } from "../src/prompts/support.js";

/**
 * The support assistant answers only from its guide, so a feature missing
 * from the guide is a feature it tells customers does not exist. Suco was told
 * a campaign cannot be deleted, and BeenThere that there is nowhere to give
 * Nora writing instructions (2 Dec and 25 Nov 2026); both exist.
 */
describe("the support guide", () => {
  it("says how to pause, resume and delete a campaign, and what delete keeps", () => {
    expect(SUPPORT_SYSTEM).toMatch(/Pause, resume or delete a campaign/);
    expect(SUPPORT_SYSTEM).toMatch(/archived instead/);
  });

  it("says where writing instructions for every campaign go, and how to rewrite notes", () => {
    expect(SUPPORT_SYSTEM).toContain('"How it writes"');
    expect(SUPPORT_SYSTEM).toContain('"Rewrite notes"');
  });

  it("names the reply settings as the screens name them", () => {
    expect(SUPPORT_SYSTEM).toContain('"Nora answers on its own"');
    expect(SUPPORT_SYSTEM).toContain('"Hold for my approval"');
  });
});
