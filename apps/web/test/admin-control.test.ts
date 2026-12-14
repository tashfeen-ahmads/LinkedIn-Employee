import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { controlFromForm, controlLanding, safeBack } from "../src/lib/admin-control";

/**
 * The operator console's buttons: what a form may send to the worker, and where
 * it may send the operator afterwards.
 */
const ADMIN = join(__dirname, "..", "src", "app", "admin");

describe("controlFromForm", () => {
  it("carries the op and only the fields a control may have", () => {
    const form = new FormData();
    form.set("op", "campaign-pause");
    form.set("campaignId", " 44444444-4444-4444-8444-444444444444 ");
    form.set("userId", "somebody-else");
    form.set("on", "true");
    expect(controlFromForm(form)).toEqual({
      op: "campaign-pause",
      campaignId: "44444444-4444-4444-8444-444444444444",
      on: true,
    });
  });

  it("is nothing without an op", () => {
    expect(controlFromForm(new FormData())).toBeNull();
  });
});

describe("safeBack", () => {
  it("returns to a console page", () => {
    expect(safeBack("/admin/campaigns?status=running")).toBe("/admin/campaigns?status=running");
    expect(safeBack("/admin")).toBe("/admin");
  });

  it("never sends an operator anywhere else", () => {
    for (const bad of ["https://evil.example/admin", "//evil.example", "/app/support", "/admin/../app", null]) {
      expect(safeBack(bad as never)).toBe("/admin");
    }
  });
});

describe("the console", () => {
  const layout = readFileSync(join(ADMIN, "layout.tsx"), "utf8");

  it("has a tab for every part of the product it controls", () => {
    for (const href of [
      "/admin",
      "/admin/issues",
      "/admin/support",
      "/admin/workspaces",
      "/admin/users",
      "/admin/campaigns",
      "/admin/accounts",
      "/admin/jobs",
      "/admin/spend",
      "/admin/settings",
    ]) {
      expect(layout).toContain(`href: "${href}"`);
    }
  });

  it("offers no way to launch a campaign or grant admin", () => {
    // Launch is the owner's yes (the one gate with no way round it), and
    // nothing grants admin through the product (rule 15).
    const control = readFileSync(join(__dirname, "..", "..", "worker", "src", "jobs", "admin-control.ts"), "utf8");
    expect(control).not.toMatch(/op: z\.literal\("campaign-launch"\)/);
    expect(control).not.toMatch(/from\("platform_admins"\)/);
  });
});

describe("after a control (audit 14 Dec 2026)", () => {
  /*
   * After "Disconnect LinkedIn" the workspace page still read "active" with
   * no confirmation, though the database had changed: the console was shown
   * the page from before the press.
   */
  it("lands on an address no earlier visit had, with the worker's own sentence", () => {
    const done = controlLanding("/admin/workspaces/w1", { ok: true, detail: "LinkedIn disconnected at the provider." }, 1234);
    const url = new URL(done, "http://x");
    expect(url.pathname).toBe("/admin/workspaces/w1");
    expect(url.searchParams.get("notice")).toBe("LinkedIn disconnected at the provider.");
    expect(url.searchParams.get("at")).toBe("1234");
    expect(controlLanding("/admin", { ok: true }, 1)).toContain("notice=Done.");
    const refused = new URL(controlLanding("/admin", { ok: false, error: "No such account." }, 2), "http://x");
    expect(refused.searchParams.get("error")).toBe("No such account.");
    expect(refused.searchParams.get("notice")).toBeNull();
  });

  it("throws away every cached console page, and every console page is read fresh", () => {
    const actions = readFileSync(join(ADMIN, "actions.ts"), "utf8");
    const control = actions.slice(actions.indexOf("export async function adminControl"), actions.indexOf("export async function adminTeam"));
    expect(control).toContain('revalidatePath("/admin", "layout")');
    expect(control).toContain("controlLanding(");
    expect(readFileSync(join(ADMIN, "layout.tsx"), "utf8")).toMatch(/export const dynamic = "force-dynamic"/);
  });

  it("keeps the sentence on screen, and clearing a notice anywhere never navigates", () => {
    const workspace = readFileSync(join(ADMIN, "workspaces", "[id]", "page.tsx"), "utf8");
    expect(workspace).toMatch(/<PageNotice[^>]*\bstay\b/);
    const notice = readFileSync(join(__dirname, "..", "src", "components", "page-notice.tsx"), "utf8");
    expect(notice).not.toMatch(/router\.(replace|push)\(/);
    expect(notice).toContain("window.history.replaceState(");
  });
});
