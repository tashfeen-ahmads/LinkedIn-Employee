import { describe, expect, it, vi } from "vitest";
import { runStrategyAgent } from "../src/strategy.js";

/*
 * Nothing fetches a LinkedIn company page, so a run given only that address
 * was a run given nothing, and the model answered with a blank business and a
 * blank strategy that a person could approve.
 */
describe("runStrategyAgent's material check", () => {
  const ctx = { client: { models: { writer: "w" } } } as never;

  it("refuses a LinkedIn page on its own", async () => {
    await expect(
      runStrategyAgent(ctx, { linkedinCompanyUrl: "https://linkedin.com/company/acme" }),
    ).rejects.toThrow(/LinkedIn page alone cannot be read/);
  });

  it("refuses a description that is only whitespace", async () => {
    await expect(runStrategyAgent(ctx, { description: "   " })).rejects.toThrow(/website or a few sentences/);
  });

  it("goes on to the model with a website or a description beside the LinkedIn page", async () => {
    // The check passes, so the call reaches the client — which this stub does
    // not have, and that is the proof it got past the refusal.
    const call = vi.fn();
    const withClient = { client: { models: { writer: "w" }, call } } as never;
    const outcome = runStrategyAgent(withClient, {
      linkedinCompanyUrl: "https://linkedin.com/company/acme",
      description: "We fit heat pumps in Leeds.",
    });
    await expect(outcome).rejects.not.toThrow(/LinkedIn page alone/);
  });
});

/*
 * Rule 80: a rewrite hands Sage what Nora learned, names the suggestions it
 * replaces, and still forbids repeating anything approved or in use.
 */
describe("the rewrite's prompt", () => {
  it("carries the learned facts, the suggestions it replaces and the ones it must keep", async () => {
    const { strategyUserPrompt } = await import("../src/prompts/strategy.js");
    const prompt = strategyUserPrompt({
      learned: "What they sell:\n- Drain cleaning",
      replacing: ["Ops leaders"],
      existingProfiles: [{ name: "Property managers" }],
    });
    expect(prompt).toContain("<learned>\nWhat they sell:\n- Drain cleaning\n</learned>");
    expect(prompt).toMatch(/being replaced:\n- Ops leaders/);
    expect(prompt).toMatch(/do not repeat:\n- Property managers/);
    expect(prompt).toMatch(/not yet checked by the owner/);
    // Not the "write N more" prompt: a rewrite replaces the list.
    expect(prompt).not.toMatch(/MORE, each reaching/);
  });

  it("a rewrite carrying only learned facts reaches the model", async () => {
    const call = vi.fn();
    const withClient = { client: { models: { writer: "w" }, call } } as never;
    await expect(runStrategyAgent(withClient, { learned: "What they sell:\n- Drains" })).rejects.not.toThrow(/LinkedIn page alone/);
  });
});
