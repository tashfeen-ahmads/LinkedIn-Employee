# 05 Cold rater + fact check: /guides/linkedin-acceptance-rate

Date: 2026-12-15. Rater read only the page component text (not the writer's notes).

## Round 1 scores

| Dimension | Score | Notes |
|---|---|---|
| Answers fast | 94 | Lede answers in the first sentence (about 30%, 28.5% average, below 30% worth fixing) |
| Information gain | 93 | Wilson range figure from product code, denominator worked example, outcome table, goal funnel table |
| Accuracy | 86 | Two loose claims: "about 200 invitations" (ranges separate from ~150); 29.6% row said "quoted secondhand by other vendors' blogs" when the vendor's own page states it (70,000+ campaigns) |
| Flow | 92 | Skeleton order holds; sections link forward |
| Voice | 92 | One helper to one reader; no hedging or research-log lines |
| Title and meta | 92 | Title 56 chars keyword first, H1 = title; description 150 chars, one promise |
| Zero overlap | 85 | Competitor/ICP sentence near-duplicate of /for/b2b-saas ("matches your ideal customer profile almost perfectly: same titles, same industry..."); expiry line echoed /guides/withdraw-pending-linkedin-invitations wording |

## Fixes (commit deae191, body only)
- Rewrote the peers paragraph opening so it no longer repeats /for/b2b-saas.
- FAQ A/B answer: "roughly 150 to 200 invitations per version"; body after the range figure states the ranges first stop touching at about 150.
- 29.6% row note: "An older dataset of 70,000+ campaigns, still quoted widely".
- Expiry sentence reworded (same facts, distinct wording from the withdraw guide).
- `node scripts/seo-check.mjs`: 18 passed, 0 failed.

## Numbers recomputed (Wilson 95%, same formula as packages/shared/src/variants.ts)
- 4/11 = 36%, range 15% to 65%. 0/8 upper bound 32%.
- Pairs: 3/11 27% [10,57] vs 6/11 55% [28,79] overlap; 10/40 25% [14,40] vs 16/40 40% [26,55] overlap; 50/200 25% [20,31] vs 80/200 40% [33,47] separated. First separation for 25% vs 40%: n = 150.
- Batch: 28/100 = 28%; answered-only 28/50 = 56%.
- Warm-up 35 days / 7 = 5 weeks.

## Limits against code
- PUBLIC_LIMITS.healthyAcceptance = round(0.3 x 100) = 30 (LINKEDIN_LIMITS.minHealthyAcceptanceRate).
- invitesPerDayStart 10, invitesPerDayMax 35, invitesPerWeek 100, warmupDays 35, withdrawAfterDays 14, acceptanceLookbackDays 60, minGapMs 2 min, MIN_SENDS_TO_COMPARE 20. All imported, none retyped.
- Competitor check on the strategy approval screen exists (app/app/strategy/[id]/page.tsx competitorTargeting).

## Dated primary sources (checked 2026-12-15)
- LinkedIn Help a540852: accept or ignore; sender not notified of ignore and may try again; "I don't know this person" blocks further invitations and gives feedback on restricting the sender. Matches.
- LinkedIn Help a540947: sender could be restricted from sending invitations if many choose IDK; members cannot see who chose it. Matches.
- LinkedIn Help a548242: invitations expire after six months, up to two reminders, can send a new one after expiry. Matches.
- LinkedIn Help a1341387: unauthorized bots and automation prohibited (User Agreement 8.2). Matches.
- LinkedIn Help a568295: withdrawal not notified to recipient. Matches "they are not told".
- Vendor 2026 benchmark (published 19 May 2026): 13,218,869 requests, 13,302 accounts, May 2025 to April 2026, 28.5%; 38 industries with 50+ accounts, 21.8% (Telecommunications) to 36.5% (Staffing, 423,792 requests, 462 accounts); Design 31.3% (148,589, 118 accounts); IT and services 28.4% (1,731,259). Vendor guide (16 June 2026): 30% to 45% good, below 20% restriction risk. Earlier 29.6% across 70,000+ campaigns. All match. Vendor not named or linked on the page (rule: competitor names only on /alternatives).

## Links
- In-sentence home link ("Nora, the AI SDR for LinkedIn") in the first H2, about 12% into the body: PASS.
- In-sentence internal links: 7 (templates, ICP, limits, automation safety x2, withdraw guide, how-it-works).

## Round 2 (after fixes)

| Dimension | Score |
|---|---|
| Answers fast | 94 |
| Information gain | 93 |
| Accuracy | 94 |
| Flow | 92 |
| Voice | 92 |
| Title and meta | 92 |
| Zero overlap | 93 |

**RESULT: PASS** (90+ on every dimension). Owner items: none.
