# 05 Cold rater + fact checker: /guides/ai-sdr-pricing

Fresh agent, 2026-12-16. Read `rendered.txt` first as a reader, then checked numbers against code and primary sources.

## Round 1 scores

| Dimension | Score | Notes |
|---|---|---|
| Answers fast | 94 | 66-word lede gives the AI SDR range, the sequencer price and the fully loaded SDR cost; summary table follows. |
| Information gain | 93 | Cost per meeting, cost per qualified meeting held with break-even counts, and cost per invitation at one account's cap: none of these is a common SERP table. |
| Accuracy | 86 | Two defects (below). Everything else recomputed and traced. |
| Flow | 89 | New LinkedIn table called the $79 row "LinkedIn tool, one sender" while every other table says "LinkedIn sequencer, one sender". |
| Voice | 92 | One person helping a budget holder; short sentences; assumptions labelled as the reader's to replace. |
| Title and meta | 91 | Title 51 chars, keyword first, H1 = title. Meta 142 chars. Both unchanged (ranked-page rule); "where to start free" is a mild CTA tail, left for the owner. |
| Zero overlap | 94 | 6-word shingles of rendered `<article>`: 5.8% best-ai-sdr-for-linkedin, 3.5% ai-sdr-vs-human-sdr, 3.0% alternatives/artisan. |

### Defects found
1. **Rounding:** "AI SDR agent, a mid-tier plan, per qualified meeting held" showed $187. $900 / 4.8 = $187.50, which rounds to $188. Cause: `8 * 0.75 * 0.8` is `4.800000000000001` in floating point. Fixed: `QUALIFIED_HELD` rounded to one decimal in code.
2. **Unsourced LinkedIn claim:** "LinkedIn limits how many invitations one account can send in a week." LinkedIn does not publish a weekly number. Its Help Center (answer a550555, checked 2026-12-16) says invitation limits exist and that the restriction for going over "typically lasts one week". Fixed: the sentence now says exactly that, as of December 2026, with an in-sentence nofollow link. Nora's own 100-in-seven-days cap stays attributed to Nora, from `PUBLIC_LIMITS`.
3. **Flow:** row label renamed to "LinkedIn sequencer, one sender".

## Numbers recomputed (all match after the fix)
- Fully loaded SDR: 80,000 / 0.685 = 116,788, about $117,000; / 12 = 9,732, which code rounds via 117,000 / 12 = 9,750 to $9,800 a month. Ramp: 9,750 x 3 = 29,250, about $29,000. Productive months: 1.9 x 12 - 3 = 19.8, about 20.
- In-house with Sales Navigator: 9,800 + 120 = 9,920; x 12 = 119,040. Sequencer: 79 + 120 = 199; x 12 = 2,388. Agency 4,000 x 12 = 48,000. Top tier 3,750 x 12 = 45,000. Mid 900 x 12 = 10,800.
- Per meeting (8): 1,240 / 500 / 469 / 113 / 25. Ratios: 1,240 / 112.5 = 11.0; 1,240 / 468.75 = 2.6.
- Qualified held: 8 x 0.75 x 0.8 = 4.8. Per qualified: 2,067 / 833 / 781 / 188 / 41. Meeting value 12,000 x 0.2 = 2,400. Break-even: 4.1 / 1.7 / 1.6 / 0.4 / 0.1.
- Invitations: 100 x 52 / 12 = 433. Per invite: 79/433 = 0.18, 199/433 = 0.46, 4,000/433 = 9.24, 9,920/433 = 22.91. 1,000 / 433 = 2.3 months.

## LinkedIn limits and dated facts
- Code (`packages/shared/src/constants.ts` LINKEDIN_LIMITS, via `PUBLIC_LIMITS`): invitesPerDayStart 10, invitesPerDayMax 35, warmupDays 35 (5 weeks), invitesPerWeek 100. Page says 10, 35, about 5 weeks, 100 in any seven days: match, all interpolated from code. `INVITE_NOTE_MAX_CHARS` (200) is not used on this page.
- LinkedIn User Agreement: effective November 3, 2025; section 2.1 "only have one LinkedIn account, which must be in your real name"; 8.2 bars creating a profile "for anyone other than yourself" and bots/automated access. Match.
- LinkedIn Help a550555: limits exist, over-limit restriction typically one week. Now cited.
- Sales Navigator Core: US$119.99 a month on monthly billing (LinkedIn compare-plans page). Page says about $120. Match.
- BLS TED, June 2026: full-time private-industry wages = 68.5% of employer cost. Match.
- Bridge Group 2025: 351 companies, median OTE $80K ($55K/$25K), ramp 3.0 months, tenure 1.9 years, 60% at quota. Match.

## Round 2 scores (after fixes, rebuilt)

| Dimension | Score |
|---|---|
| Answers fast | 94 |
| Information gain | 93 |
| Accuracy | 95 |
| Flow | 92 |
| Voice | 92 |
| Title and meta | 91 |
| Zero overlap | 94 |

All 7 at 90 or above. PASS.
