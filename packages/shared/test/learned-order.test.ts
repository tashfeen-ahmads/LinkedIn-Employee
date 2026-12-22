import { describe, expect, it } from "vitest";
import { learnOrder, MIN_OUTCOMES_TO_LEARN, orderCell, orderQueue, type OutcomeRow } from "../src/index.js";

const LONG = { headline: "x".repeat(120), about: null, company: null, fitScore: 70 };
const SHORT = { headline: "Owner", about: null, company: null, fitScore: 70 };

const outcomes = (campaignId: string, base: typeof LONG, n: number, accepted: number): OutcomeRow[] =>
  Array.from({ length: n }, (_, i) => ({ ...base, campaignId, accepted: i < accepted }));

describe("what outcomes teach (rule 81)", () => {
  it("ranks the kind of profile that accepts more above the kind that accepts less", () => {
    const learned = learnOrder([...outcomes("c", LONG, 400, 120), ...outcomes("c", SHORT, 400, 40)])!;
    expect(learned.lift.get(orderCell(LONG)!)!).toBeGreaterThan(1.2);
    expect(learned.lift.get(orderCell(SHORT)!)!).toBeLessThan(0.8);
  });

  it("compares each person with their own campaign, not with everybody", () => {
    // Long headlines sit in the campaign that converts; within each campaign
    // nothing differs, so there is nothing to learn.
    const learned = learnOrder([
      ...outcomes("good", LONG, 400, 160),
      ...outcomes("bad", SHORT, 400, 20),
    ])!;
    expect(learned.lift.get(orderCell(LONG)!)!).toBeCloseTo(1, 5);
    expect(learned.lift.get(orderCell(SHORT)!)!).toBeCloseTo(1, 5);
  });

  it("learns nothing from too few outcomes", () => {
    expect(learnOrder(outcomes("c", LONG, MIN_OUTCOMES_TO_LEARN - 1, 50))).toBeNull();
  });

  it("keeps a thin cell close to no difference", () => {
    const learned = learnOrder([...outcomes("c", SHORT, 600, 120), ...outcomes("c", LONG, 3, 3)])!;
    expect(learned.lift.get(orderCell(LONG)!)!).toBeLessThan(1.3);
  });

  it("judges nobody whose profile was never read or has been erased", () => {
    expect(orderCell({ ...LONG, headline: null })).toBeNull();
    expect(orderCell({ ...LONG, fitScore: null })).toBeNull();
  });
});

describe("the queue it orders", () => {
  const learned = learnOrder([...outcomes("c", LONG, 400, 120), ...outcomes("c", SHORT, 400, 40)]);
  const queue = ["s1", "s2", "s3", "l1", "l2", "l3", "l4"];
  const features = (id: string) => (id.startsWith("l") ? LONG : SHORT);

  it("sends the better kind first, and a place the draw gives away goes to the oldest", () => {
    expect(orderQueue(queue, features, learned, () => 0.9)).toEqual(["l1", "l2", "l3", "l4", "s1", "s2", "s3"]);
    const draws = [0.9, 0.9, 0.9, 0.1, 0.9, 0.9, 0.9];
    expect(orderQueue(queue, features, learned, () => draws.shift()!)).toEqual(["l1", "l2", "l3", "s1", "l4", "s2", "s3"]);
  });

  it("gives the oldest about one place in four even when a run has only one", () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const oldestFirst = Array.from({ length: 2000 }, () => orderQueue(queue, features, learned, random)[0]).filter((id) => id === "s1");
    expect(oldestFirst.length).toBeGreaterThan(400);
    expect(oldestFirst.length).toBeLessThan(600);
  });

  it("neither loses nor repeats anybody", () => {
    expect(orderQueue(queue, features, learned).sort()).toEqual([...queue].sort());
  });

  it("stays oldest first with nothing learned, or nothing known about anybody", () => {
    expect(orderQueue(queue, features, null)).toEqual(queue);
    expect(orderQueue(queue, () => undefined, learned)).toEqual(queue);
  });
});
