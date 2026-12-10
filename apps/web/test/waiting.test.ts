import { describe, expect, it } from "vitest";
import { waitingFor } from "../src/lib/waiting.js";

const NOW = Date.parse("2026-12-10T15:00:00Z");
const ago = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();

describe("waitingFor", () => {
  it("says nothing for a reply held today", () => {
    expect(waitingFor(ago(5), NOW)).toBeNull();
    expect(waitingFor(null, NOW)).toBeNull();
  });

  it("grows louder with age", () => {
    expect(waitingFor(ago(30), NOW)).toEqual({ label: "Waiting 1 day", tone: "plain" });
    expect(waitingFor(ago(60), NOW)).toEqual({ label: "Waiting 2 days", tone: "warning" });
    expect(waitingFor(ago(24 * 35), NOW)).toEqual({ label: "Waiting 35 days", tone: "danger" });
  });
});
