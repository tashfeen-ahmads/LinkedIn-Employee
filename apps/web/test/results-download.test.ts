import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import * as React from "react";

/**
 * The Results download: who gets which rows, past the thousand-row cap, and
 * nothing in it that a spreadsheet would run.
 */

const session = { userId: "me", workspaceId: "w1", role: "owner", workspaceName: "Acme" };
let rows: Record<string, unknown>[] = [];
let failing = false;
let queries: { table: string; eq: [string, unknown][] }[] = [];

vi.mock("@/lib/workspace", () => ({ requireSession: vi.fn(async () => session) }));
vi.mock("@/lib/supabase-server", () => ({
  createClient: async () => ({
    from(table: string) {
      const query = { table, eq: [] as [string, unknown][] };
      queries.push(query);
      let range: [number, number] = [0, 999];
      const answer = () => {
        if (failing && table === "campaign_prospects") return { data: null, error: { message: "secret detail" } };
        if (table === "campaign_prospects") return { data: rows.slice(range[0], Math.min(range[1] + 1, range[0] + 1000)), error: null };
        if (table === "campaigns") return { data: campaigns, error: null };
        if (table === "customer_profiles") return { data: [{ id: "s1", name: "+Founders, \"UK\"" }], error: null };
        return { data: [], error: null };
      };
      const builder: Record<string, unknown> = {
        select: () => builder,
        order: () => builder,
        in: () => builder,
        eq: (column: string, value: unknown) => (query.eq.push([column, value]), builder),
        range: (from: number, to: number) => ((range = [from, to]), builder),
        then: (resolve: (v: unknown) => unknown) => Promise.resolve(answer()).then(resolve),
      };
      return builder;
    },
  }),
}));

import { GET } from "../src/app/app/analytics/download/route";
import { csvCell } from "../src/lib/csv";
import { FunnelChart } from "../src/components/charts";
import { requireSession } from "../src/lib/workspace";

const campaign = (id: string, name: string, owner: string) => ({
  id, name, status: "running", owner_user_id: owner, customer_profile_id: "s1", launched_at: null,
  cta_id: null, cta_kind: "meeting", cta_label: null, cta_url: null,
});
const campaigns = [campaign("mine", "=HYPERLINK(1)", "me"), campaign("theirs", "Other rep", "them")];
const person = (campaign_id: string, extra = {}) => ({
  campaign_id, status: "invited", invited_at: new Date(Date.now() - 86_400_000).toISOString(),
  accepted_at: null, replied_at: null, closed_at: null, ...extra,
});
const get = async (query = "") => {
  const response = await GET(new Request(`https://app.test/app/analytics/download${query}`));
  return { response, text: await response.text() };
};
const line = (text: string, start: string) => text.split("\r\n").find((l) => l.startsWith(start));

beforeEach(() => {
  Object.assign(session, { role: "owner" });
  queries = [];
  failing = false;
  rows = [person("mine"), person("theirs"), person("theirs")];
});

describe("GET /app/analytics/download", () => {
  it("reads only the session's workspace, whatever the address says", async () => {
    await get("?days=7&workspace_id=w2&workspaceId=w2");
    for (const table of ["campaigns", "campaign_prospects", "customer_profiles", "memberships"]) {
      const asked = queries.filter((q) => q.table === table);
      expect(asked.length, table).toBeGreaterThan(0);
      for (const q of asked) expect(q.eq, table).toContainEqual(["workspace_id", "w1"]);
    }
  });

  it("gives a manager the team and a rep only their own campaigns", async () => {
    expect(line((await get("?days=7")).text, "Period,Last 7 days")).toMatch(/,Invited,3,/);
    session.role = "rep";
    const { text } = await get("?days=7");
    expect(line(text, "Period,Last 7 days")).toMatch(/,Invited,1,/);
    expect(line(text, "All time")).toMatch(/,Invited,1,/);
    expect(text).not.toContain("Other rep");
  });

  it("turns somebody signed out away before reading anything", async () => {
    vi.mocked(requireSession).mockRejectedValueOnce(new Error("NEXT_REDIRECT"));
    await expect(get()).rejects.toThrow("NEXT_REDIRECT");
    expect(queries).toHaveLength(0);
  });

  it("counts past the database's thousand-row page", async () => {
    rows = Array.from({ length: 2345 }, () => person("mine"));
    expect(line((await get()).text, "Period,Last 30 days")).toMatch(/,Invited,2345,/);
  });

  it("keeps a positive reply that became a meeting, and will not rate a handful", async () => {
    const at = person("mine").invited_at;
    rows = [person("mine", { status: "meeting_booked", accepted_at: at, replied_at: at, closed_at: at })];
    const positive = (await get()).text.split("\r\n").find((l) => l.includes("Positive replies,"));
    expect(positive).toMatch(/Positive replies,1,1,Too few to judge,/);
  });

  it("neutralises names somebody typed", async () => {
    const { response, text } = await get();
    expect(response.headers.get("content-type")).toContain("text/csv");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(text).toContain("By campaign,'=HYPERLINK(1),");
    expect(text).toContain(`By strategy,"'+Founders, ""UK""",`);
  });

  it("goes back to the page in plain words when the read fails", async () => {
    failing = true;
    const { response } = await get();
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toMatch(/^\/app\/analytics\?error=/);
    expect(response.headers.get("location")).not.toContain("secret");
  });
});

describe("csvCell", () => {
  it("makes text of anything a spreadsheet would run", () => {
    for (const bad of ["=1+1", "+1", "-1", "@SUM(A1)", " =1", "\t=1", "\uFF1D1"]) {
      expect(csvCell(bad).replace(/^"/, "")).toMatch(/^'/);
    }
    expect(csvCell("Plain name")).toBe("Plain name");
    expect(csvCell("a, \"b\"\nc")).toBe('"a, ""b""\nc"');
    expect(csvCell(12)).toBe("12");
  });
});

describe("the funnel's own rates", () => {
  it("print the two numbers, not a percentage, when there are too few", () => {
    // The app compiles JSX with the automatic runtime; the test runner does not.
    vi.stubGlobal("React", React);
    const html = (a: number, b: number) =>
      renderToStaticMarkup(React.createElement(FunnelChart, { steps: [{ label: "Replied", value: a }, { label: "Positive", value: b }] }));
    expect(html(1, 1)).toContain("1 of 1 replied");
    expect(html(1, 1)).not.toContain("100%</span>");
    expect(html(10, 5)).toContain("50% of replied");
  });
});
