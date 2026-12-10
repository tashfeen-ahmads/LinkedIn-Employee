/*
 * Whether the product costs money, said once by Sage and checked in code
 * (audit 10 Dec 2026).
 *
 * Sage read free products' sites and wrote strategies selling "a paid audit",
 * "plans from $49" and "a 14-day trial" for things that cost nothing. The
 * approval screen showed it and a person approved it, because nothing said
 * the offer and the product disagreed. The business profile now carries
 * `monetization`, and a strategy for a free product that talks about prices
 * is named on the approval screen. A warning, never a refusal: a free product
 * with a paid service beside it is a real business.
 */

export const MONETIZATIONS = ["free", "freemium", "paid", "unknown"] as const;
export type Monetization = (typeof MONETIZATIONS)[number];

/** What a stored business spec says, defaulting to unknown for specs from before the field. */
export function monetizationOf(spec: unknown): Monetization {
  const value = spec && typeof spec === "object" ? (spec as { monetization?: unknown }).monetization : undefined;
  return (MONETIZATIONS as readonly unknown[]).includes(value) ? (value as Monetization) : "unknown";
}

const PAID_TERMS =
  /(?:[$€£]\s?\d|\b\d+\s?(?:usd|eur|gbp|dollars?)\b|\b(?:paid|pricing|priced|price[sd]?|per (?:month|year|seat|user)|\/mo\b|subscription|subscribe|fees?|trial|discount|\d+% off|invoice|plans? (?:start|from)|upgrade to)\b)/i;

/** The words in a line that say the product costs money, or null. */
export function paidTerm(text: string): string | null {
  return text.match(PAID_TERMS)?.[0] ?? null;
}

/** Lines of a strategy a prospect would read that talk about prices, for a product that is free. */
export function paidOfferOnFreeProduct(
  spec: {
    valueProposition?: string | null;
    connectionNote?: string | null;
    hooks?: readonly string[] | null;
    followUps?: ReadonlyArray<{ message?: string | null }> | null;
  },
  monetization: Monetization,
): string[] {
  if (monetization !== "free") return [];
  const lines = [
    spec.valueProposition,
    spec.connectionNote,
    ...(spec.hooks ?? []),
    ...(spec.followUps ?? []).map((f) => f.message),
  ].filter((l): l is string => Boolean(l?.trim()));
  return lines.filter((line) => paidTerm(line));
}

export function describePaidOffer(lines: readonly string[]): string | null {
  if (!lines.length) return null;
  return `Your product is free, but this strategy talks about prices: "${lines[0]}"${lines.length > 1 ? ` and ${lines.length - 1} more` : ""}. If there is a paid part, that is fine. If not, edit those lines before approving, or prospects will be offered something that does not exist.`;
}
