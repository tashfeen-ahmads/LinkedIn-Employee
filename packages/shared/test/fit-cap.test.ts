import { describe, expect, it } from "vitest";
import { capUnevidencedFit, TITLE_ONLY_FIT_CAP } from "../src/fit-score.js";

describe("a title alone never earns a top fit (audit 10 Dec 2026)", () => {
  it("caps a title-only 92", () => {
    expect(capUnevidencedFit(92, {})).toBe(TITLE_ONLY_FIT_CAP);
    expect(capUnevidencedFit(92, { about: "Short bio." })).toBe(TITLE_ONLY_FIT_CAP);
  });
  it("keeps it when the industry, the size or a real about is known", () => {
    expect(capUnevidencedFit(92, { industry: "Real Estate" })).toBe(92);
    expect(capUnevidencedFit(92, { companySize: "1-10" })).toBe(92);
    expect(capUnevidencedFit(92, { about: "x".repeat(90) })).toBe(92);
  });
  it("never raises a low score", () => {
    expect(capUnevidencedFit(40, {})).toBe(40);
  });
});
