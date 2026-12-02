import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Every campaign can be deleted, from its card, its header and its settings
 * (Suco, 2 Dec 2026: "How do I delete a campaign?" was answered "you can't").
 * A campaign that reached nobody is removed; one that reached anybody is
 * archived, so the record of who was contacted outlives it (rules 24 and 28).
 */
const read = (...parts: string[]) => readFileSync(join(__dirname, "..", "src", ...parts), "utf8");
const actions = read("app", "app", "campaigns", "[id]", "actions.ts");
const action = actions.slice(actions.indexOf("export async function deleteCampaign"));

describe("deleting a campaign", () => {
  it("removes only a campaign that was never launched and invited nobody", () => {
    expect(action).toMatch(/if \(\(reached \?\? 0\) === 0\) \{[\s\S]*?\.delete\(\)[\s\S]*?\.is\("launched_at", null\)/);
  });

  it("archives everything else, never erasing who was contacted", () => {
    expect(action).toMatch(/\.update\(\{ status: "archived" \}\)/);
    expect(action.indexOf('update({ status: "archived" })')).toBeGreaterThan(action.indexOf(".delete()"));
  });

  it("is offered on the card, the header and the settings", () => {
    expect(read("components", "campaign-card.tsx")).toContain("<form action={deleteAction}");
    expect(read("app", "app", "campaigns", "page.tsx")).toContain("deleteAction={deleteCampaign}");
    expect(read("app", "app", "campaigns", "[id]", "layout.tsx")).toContain("<form action={deleteCampaign}>");
    const settings = read("app", "app", "campaigns", "[id]", "settings", "page.tsx");
    expect(settings).toContain("<form action={deleteCampaign}>");
    expect(settings).not.toMatch(/\{deletable \? \(\s*<form action=\{deleteCampaign\}/);
  });

  it("leaves the campaign list once archived", () => {
    expect(read("app", "app", "campaigns", "page.tsx")).toContain('.neq("status", "archived")');
  });
});
