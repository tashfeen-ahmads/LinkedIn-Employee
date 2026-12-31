import { describe, expect, it } from "vitest";
import { clockFace, inOldYear, localDay, newYearPhase, secondsToMidnight } from "../src/lib/season";

const at = (iso: string) => new Date(iso);

describe("the New Year window", () => {
  it("follows the reader's own calendar, not the server's", () => {
    // 20:00 UTC on the 31st: already the new year in Karachi, still the eve in Chicago.
    const now = at("2026-12-31T20:00:00Z");
    expect(newYearPhase(now, "Asia/Karachi")).toBe("day");
    expect(newYearPhase(now, "America/Chicago")).toBe("eve");
  });

  it("opens on the 31st and takes itself down after the 5th", () => {
    expect(newYearPhase(at("2026-12-30T23:59:59Z"), "UTC")).toBeNull();
    expect(newYearPhase(at("2026-12-31T00:00:00Z"), "UTC")).toBe("eve");
    expect(newYearPhase(at("2027-01-01T00:00:00Z"), "UTC")).toBe("day");
    expect(newYearPhase(at("2027-01-05T23:59:59Z"), "UTC")).toBe("day");
    expect(newYearPhase(at("2027-01-06T00:00:00Z"), "UTC")).toBeNull();
    expect(newYearPhase(at("2027-12-31T12:00:00Z"), "UTC")).toBeNull();
  });

  it("counts down to the reader's midnight", () => {
    expect(secondsToMidnight(at("2026-12-31T23:59:50Z"), "UTC")).toBe(10);
    expect(secondsToMidnight(at("2026-12-31T18:00:00Z"), "Asia/Karachi")).toBe(3600);
    expect(clockFace(18_341)).toBe("05:05:41");
    expect(clockFace(-3)).toBe("00:00:00");
  });

  it("does not break a page over a zone it does not know", () => {
    const now = at("2026-12-31T12:00:00Z");
    expect(localDay(now, "Not/AZone")).toBe("2026-12-31");
    expect(secondsToMidnight(now, "Not/AZone")).toBe(43_200);
  });

  it("counts only the old year in the year's numbers", () => {
    expect(inOldYear("2026-11-02T10:00:00Z", "UTC")).toBe(true);
    expect(inOldYear("2027-01-01T00:30:00Z", "UTC")).toBe(false);
    expect(inOldYear("2027-01-01T00:30:00Z", "America/New_York")).toBe(true);
    expect(inOldYear(null, "UTC")).toBe(false);
  });
});
