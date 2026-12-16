# 01 Research: /guides/ai-sdr-pricing

**Focus query:** ai sdr pricing (registry query; no other registry page owns it; clusters file maps "how much does an AI SDR cost", "are AI SDRs worth it" (H2) and "LinkedIn outreach cost: tools vs agency vs SDR" (H2) here).
**Intent (one line):** commercial-informational; the reader is budgeting and wants what AI SDRs cost, what a human or agency costs, and whether it pays.
**Page type consensus:** guide with price table and cost-per-meeting math, 100% of the guides in the top results (`docs/seo/serp/ai-sdr-pricing.md`).
**Mode:** body-only upgrade. GSC and Bing have no query data yet (properties verified 2026-12-16), so nothing is "ranked", and the brief still forbids URL, title, H1, meta and existing H2 changes. None changed.

## Gaps against the top 3
1. "Are AI SDRs worth it": competitors give cost per qualified meeting and ROI; our page had cost per booked meeting only.
2. LinkedIn outreach cost, tool vs agency vs SDR: nobody in the top results measures cost against one profile's LinkedIn ceiling.
3. PAA not on the page: per-meeting vs flat fee; payback period.

## Facts and their primary sources
| Fact | Where it comes from |
|---|---|
| One LinkedIn account per member, in their real name (s.2.1); no profile for anyone other than yourself (s.8.2); effective November 3, 2025 | https://www.linkedin.com/legal/user-agreement (read 2026-12-16) |
| Price ranges, SDR pay, BLS wage share, Sales Navigator price | existing dataset `apps/web/src/components/seo/ga1-prices.ts` (October 2026, unchanged); new `PLAN_FIGURES.linkedinFirstSeat` = 199, the top of the dataset's existing "$149 to $199 a seat" range |
| Nora weekly cap 100, start 10/day, max 35/day, ~5 week ramp | `PUBLIC_LIMITS` (imported) |

## Assumptions (named on the page, not facts)
75% of booked meetings qualified, 80% of those held, $12,000 first-year deal, 20% close from a qualified meeting, 1,000-person market. All declared in a Callout as "for you to replace", none presented as a benchmark or a Nora result.

## Left out
- Vendor cost-per-meeting figures ($40 to $150 AI, $800 to $1,500 human; "$80 to $180 across 120+ customers"): vendor blogs only, results claims.
- "15 to 20 hours a month to run LinkedIn outreach yourself": vendor blog only.
- Agency per-meeting price lists: vendor-specific, and names would break the competitor rule.

## 3c uniqueness test
Value-adds the top 3 lack: (a) break-even table, qualified meetings a month each option needs at a stated deal value; (b) per-invitation cost against one LinkedIn account's weekly ceiling (computed from `PUBLIC_LIMITS.invitesPerWeek`); (c) the one-account rule from the User Agreement as the reason agency volume costs more than money. PASS.

Inbound links: 4+ content files already link here (best-ai-sdr, ai-sdr-vs-human-sdr, cloud-vs-browser, registry related); none added.
