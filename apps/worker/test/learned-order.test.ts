import { describe, expect, it, vi } from "vitest";
import { FakeDb } from "./fake-db.js";
import { inLearnedOrder, readLearnedOrder, visibleOutcomes } from "../src/learned-order.js";

const NOW = new Date("2026-12-22T10:00:00Z");
const OLD = "2026-12-01T10:00:00Z";
const LONG = "x".repeat(120);

function harness(invitedAt = OLD) {
  const db = new FakeDb();
  const sent = Array.from({ length: 800 }, (_, i) => ({ id: `sent-${i}`, long: i < 400, accepted: i % 400 < (i < 400 ? 120 : 40) }));
  db.seed("prospects", [
    ...sent.map((s) => ({ id: `p-${s.id}`, headline: s.long ? LONG : "Owner", about: null, company: null, fit_score: 70, last_contacted_at: OLD })),
    { id: "short", headline: "Owner", about: null, company: null, fit_score: 70 },
    { id: "long", headline: LONG, about: null, company: null, fit_score: 70 },
  ]);
  db.seed(
    "campaign_prospects",
    sent.map((s) => ({
      id: s.id,
      prospect_id: `p-${s.id}`,
      campaign_id: "c",
      invited_at: invitedAt,
      accepted_at: s.accepted ? "2026-12-03T10:00:00Z" : null,
    })),
  );
  return db;
}
const never = () => 0.9;
const QUEUE = [{ prospect_id: "short" }, { prospect_id: "long" }];

describe("the learned send order (rule 81)", () => {
  it("puts the kind of person who accepts ahead of an older one who rarely does", async () => {
    const out = await inLearnedOrder(harness().asDb(), QUEUE, 1, NOW, never);
    expect(out.map((r) => r.prospect_id)).toEqual(["long", "short"]);
  });

  it("learns nothing from invitations too recent to have been answered", async () => {
    const out = await inLearnedOrder(harness("2026-12-20T10:00:00Z").asDb(), QUEUE, 1, NOW, never);
    expect(out).toEqual(QUEUE);
  });

  it("reads nothing when everybody goes today", async () => {
    const db = { from: vi.fn() };
    expect(await inLearnedOrder(db as never, QUEUE, 2, NOW)).toEqual(QUEUE);
    expect(db.from).not.toHaveBeenCalled();
  });

  it("keeps the old order, and does not ask again at once, when outcomes cannot be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const db = { from: vi.fn(() => { throw new Error("down"); }) };
    expect(await inLearnedOrder(db as never, QUEUE, 1, NOW)).toEqual(QUEUE);
    const asked = db.from.mock.calls.length;
    await inLearnedOrder(db as never, QUEUE, 1, NOW);
    expect(db.from.mock.calls.length).toBe(asked);
  });

  it("reads the history once a day", async () => {
    const db = harness().asDb();
    const first = await readLearnedOrder(db, NOW);
    expect(await readLearnedOrder(db, new Date(NOW.getTime() + 23 * 3_600_000))).toBe(first);
    expect(await readLearnedOrder(db, new Date(NOW.getTime() + 25 * 3_600_000))).not.toBe(first);
  });

  it("counts a reply as an acceptance even when the acceptance was never seen", async () => {
    const db = harness();
    for (let i = 0; i < 800; i++) {
      const row = db.find("campaign_prospects", { id: `sent-${i}` })!;
      row.replied_at = row.accepted_at;
      row.accepted_at = null;
    }
    const out = await inLearnedOrder(db.asDb(), QUEUE, 1, NOW, never);
    expect(out.map((r) => r.prospect_id)).toEqual(["long", "short"]);
  });

  it("leaves out what a disconnected account sent too late to see answered", () => {
    const row = (id: string, campaign_id: string, invited_at: string, accepted_at: string | null = null) => ({
      prospect_id: id, campaign_id, invited_at, accepted_at, replied_at: null,
    });
    const rows = [
      row("early", "gone", "2026-11-01T00:00:00Z"),
      row("last-answer", "gone", "2026-11-10T00:00:00Z", "2026-12-01T00:00:00Z"),
      row("too-late", "gone", "2026-11-28T00:00:00Z"),
      row("live", "active", "2026-11-28T00:00:00Z"),
    ];
    const kept = visibleOutcomes(rows, new Map([["gone", "account-1"]])).map((r) => r.prospect_id);
    expect(kept).toEqual(["early", "last-answer", "live"]);
  });

  it("gives up on a read that hangs, so the loop never waits on it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const hangs: Record<string, unknown> = {};
    for (const m of ["select", "lt", "not", "order", "range"]) hangs[m] = () => hangs;
    hangs.then = () => {};
    expect(await readLearnedOrder({ from: () => hangs } as never, NOW, 10)).toBeNull();
  });
});
