import { describe, expect, it } from "vitest";
import {
  WEEK_MS,
  funnelReport,
  momentum,
  periodReport,
  resultPeriod,
  share,
  weeklyActivity,
  type DatedFunnelRow,
} from "../src/kpi.js";

const NOW = Date.UTC(2026, 11, 28, 14, 0, 0);
const ago = (days: number) => new Date(NOW - days * 86_400_000).toISOString();
const many = (n: number, row: DatedFunnelRow) => Array.from({ length: n }, () => ({ ...row }));

describe("positive replies", () => {
  it("still counts somebody whose positive reply became a booked meeting", () => {
    const before = [
      ...many(4, { status: "positive", invited_at: ago(10), accepted_at: ago(9), replied_at: ago(8) }),
      ...many(8, { status: "replied", invited_at: ago(10), accepted_at: ago(9), replied_at: ago(8) }),
    ];
    const after = before.map((row, i) =>
      i < 3 ? { ...row, status: "meeting_booked", closed_at: ago(1) } : row,
    );
    for (const rows of [before, after]) {
      const { current } = periodReport(rows, 30, NOW);
      expect(current.positive).toEqual({ value: 4 / 12, numerator: 4, denominator: 12 });
      // The lifetime funnel reads the same people the same way.
      expect(funnelReport(rows, ["meeting"], NOW).positive).toEqual(current.positive);
    }
    expect(periodReport(after, 30, NOW).current.counts.meetings).toBe(3);
  });

  it("has no rate from fewer than ten replies", () => {
    expect(share(1, 1).value).toBeNull();
    expect(share(9, 9).value).toBeNull();
    expect(share(5, 10).value).toBe(0.5);
  });
});

describe("periodReport", () => {
  it("follows the people invited in the period, whenever they answered", () => {
    const rows = [
      // Invited before the period, accepted inside it: the earlier cohort's.
      { status: "accepted", invited_at: ago(40), accepted_at: ago(2) },
      { status: "invited", invited_at: ago(5) },
    ];
    const { current, previous } = periodReport(rows, 30, NOW);
    expect(current.counts).toMatchObject({ invited: 1, accepted: 0 });
    expect(previous.counts).toMatchObject({ invited: 1, accepted: 1 });
  });

  it("agrees with the last-7-days figure on the same page, edges included", () => {
    const rows = [0, 3, 6.9, 7, 7.1, 14, 14.1].map((d) => ({ status: "invited", invited_at: ago(d) }));
    const m = momentum(rows, NOW, WEEK_MS);
    const p = periodReport(rows, 7, NOW);
    expect(p.current.counts.invited).toBe(m.current);
    expect(p.previous.counts.invited).toBe(m.previous);
    expect(m.current + m.previous).toBe(6);
  });

  it("leaves out anybody with no readable invitation date", () => {
    const rows = [{ status: "replied", invited_at: null }, { status: "replied", invited_at: "soon" }];
    expect(periodReport(rows, 90, NOW).current.counts.invited).toBe(0);
  });
});

describe("weeklyActivity", () => {
  it("puts each event in the week it happened, not the invitation's week", () => {
    const { weeks } = weeklyActivity(
      [{ status: "meeting_booked", invited_at: ago(25), accepted_at: ago(18), replied_at: ago(10), closed_at: ago(1) }],
      30,
      NOW,
    );
    expect(weeks.map((w) => [w.counts.invited, w.counts.accepted, w.counts.replied, w.counts.meetings])).toEqual([
      [0, 0, 0, 0],
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ]);
  });

  it("covers the period in whole weeks, never fewer than four, and joins them without a gap", () => {
    expect([7, 30, 90].map((d) => weeklyActivity([], d as 7, NOW).weeks.length)).toEqual([4, 5, 13]);
    const { weeks } = weeklyActivity([], 90, NOW);
    expect(weeks.at(-1)!.to).toBe(NOW);
    for (let i = 1; i < weeks.length; i += 1) expect(weeks[i]!.from).toBe(weeks[i - 1]!.to);
  });

  it("counts an event on a boundary once, and one at this instant", () => {
    const rows = [0, 7, 14].map((d) => ({ status: "invited", invited_at: ago(d) }));
    expect(weeklyActivity(rows, 30, NOW).weeks.map((w) => w.counts.invited)).toEqual([0, 0, 0, 1, 2]);
  });

  it("does not read the end of any other row as a booking", () => {
    const { weeks, undated } = weeklyActivity([{ status: "negative", invited_at: ago(9), closed_at: ago(1) }], 30, NOW);
    expect(weeks.every((w) => w.counts.meetings === 0)).toBe(true);
    expect(undated.meetings).toBe(0);
  });

  it("says how many it could not place", () => {
    const { undated } = weeklyActivity([{ status: "meeting_booked", invited_at: ago(3) }], 30, NOW);
    expect(undated).toEqual({ invited: 0, accepted: 1, replied: 1, meetings: 1 });
  });
});

describe("resultPeriod", () => {
  it("takes the three periods offered and nothing else", () => {
    expect(["7", "30", "90"].map(resultPeriod)).toEqual([7, 30, 90]);
    expect([undefined, null, "", "365", "-7", ["7", "90"]].map(resultPeriod)).toEqual([30, 30, 30, 30, 30, 30]);
  });
});
