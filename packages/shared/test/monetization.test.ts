import { describe, expect, it } from "vitest";
import { describePaidOffer, monetizationOf, paidOfferOnFreeProduct, paidTerm } from "../src/monetization.js";

describe("a free product is never sold (audit 10 Dec 2026)", () => {
  const spec = {
    valueProposition: "A free referral tracker for local businesses.",
    connectionNote: "Hi {{first_name}}, good to connect with another Austin founder.",
    hooks: ["Book a paid audit of your referral flow", "How did you get into running the shop?"],
    followUps: [{ message: "Plans start from $49 a month." }],
  };

  it("names the lines that talk about prices when the product is free", () => {
    expect(paidOfferOnFreeProduct(spec, "free")).toEqual(["Book a paid audit of your referral flow", "Plans start from $49 a month."]);
    expect(describePaidOffer(paidOfferOnFreeProduct(spec, "free"))).toMatch(/Your product is free/);
  });

  it("says nothing for a paid, freemium or unknown product", () => {
    for (const m of ["paid", "freemium", "unknown"] as const) expect(paidOfferOnFreeProduct(spec, m)).toEqual([]);
    expect(describePaidOffer([])).toBeNull();
  });

  it("reads specs from before the field as unknown", () => {
    expect(monetizationOf({ companyName: "Acme" })).toBe("unknown");
    expect(monetizationOf({ monetization: "free" })).toBe("free");
    expect(monetizationOf(null)).toBe("unknown");
  });

  it("does not take ordinary words for a price", () => {
    expect(paidTerm("Good to connect with somebody who pays attention to detail.")).toBeNull();
    expect(paidTerm("Try the 14-day trial")).toBe("trial");
  });
});
