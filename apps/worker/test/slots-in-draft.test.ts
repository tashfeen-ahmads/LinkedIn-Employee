import { describe, expect, it } from "vitest";
import { slotsInDraft } from "../src/jobs/inbound.js";

const slots = {
  iso: ["2026-12-14T15:00:00.000Z", "2026-12-15T17:30:00.000Z"],
  readable: ["Mon 14 Dec, 10:00 AM", "Tue 15 Dec, 12:30 PM"],
};

describe("the times a draft offered (audit 10 Dec 2026)", () => {
  it("traces the readable text, as before", () => {
    expect(slotsInDraft("Mon 14 Dec, 10:00 AM works?", ["Mon 14 Dec, 10:00 AM"], slots)).toEqual({
      iso: ["2026-12-14T15:00:00.000Z"],
      unmapped: [],
    });
  });

  it("traces an ISO datetime the prompt asked for, in any spelling of the same instant", () => {
    const out = slotsInDraft("Mon 14 Dec, 10:00 AM or Tue 15 Dec, 12:30 PM?", ["2026-12-14T15:00:00Z", "2026-12-15T12:30:00-05:00"], slots);
    expect(out.unmapped).toEqual([]);
    expect(out.iso).toEqual(slots.iso);
  });

  it("drops a link put among the times instead of holding the draft for it", () => {
    const out = slotsInDraft("Mon 14 Dec, 10:00 AM?", ["Mon 14 Dec, 10:00 AM", "https://calendly.com/rep/30min"], slots);
    expect(out.unmapped).toEqual([]);
  });

  it("still refuses a time the calendar never produced", () => {
    expect(slotsInDraft("Wed at 9?", ["2026-12-16T14:00:00Z"], slots).unmapped).toHaveLength(1);
  });
});
