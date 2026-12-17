# 05 Cold rater + fact check: /linkedin-automation-limits

Rater: agent 5, fresh. Input: the rendered text of `apps/web/src/app/(marketing)/linkedin-automation-limits/page.tsx` only (writer notes not read). Date: 2026-12-15.

## Scores

| Dimension | Round 1 | After fixes (dbc74ea) |
|---|---|---|
| Answers fast | 92 | 93 |
| Information gain | 92 | 92 |
| Accuracy | 82 | 92 |
| Flow | 90 | 91 |
| Voice | 86 | 91 |
| Title and meta | 86 | 86 |
| Zero overlap | 95 | 95 |

**Result: FAIL on one dimension (title and meta), owner action needed.** Every body dimension is 90+.

## Title and meta (blocker, not fixable by the rater)
- Title: "LinkedIn connection request limit in 2026: every number", 55 characters, keyword first. OK.
- Description is **159 characters**; the rulebook ceiling is 155 (the gate does not catch it because the core pages keep the description outside the registry). This was already true before batch 1 (same string at fe01cdc). The rater may not change meta, and the page is likely ranked, so this needs the owner's OK.
- Proposed (147 characters, same promise, keyword once): "The LinkedIn connection request limit per day and per week, why acceptance rate beats volume, and the warning signs that come before a restriction."

## Numbers recomputed (all match the code)
Code: `LINKEDIN_LIMITS` in `packages/shared/src/constants.ts`, `PUBLIC_LIMITS` in `apps/web/src/lib/site.ts`.
1. Start 10 a day, top of ramp 35, warm-up 35 days = 5 weeks, weekly 100 (rolling 7 days), messages 50 a day, acceptance alert 0.3 = 30%. All rendered from the constants.
2. Weekday average: floor(100 / 5) = 20. Page: 20.
3. Monthly average: 100 x 52 / 12 = 433.3, rounded 433. Page: "about 433".
4. Industry monthly: 100 x 52 / 12 = 433, 200 x 52 / 12 = 867. Page: "about 430 to 870". OK.
5. Messages per five-day week: 50 x 5 = 250. Page: 250.
6. Year at weekly ceiling: 100 x 52 = 5,200; 30,000 / 5,200 = 5.77, rounded 6 years. Page: "about 6 years".
7. Year at 20 a day (260 working days) = 5,200 against six weeks at 50 (30 days) = 1,500. "Far more people" holds.
8. Profile views 40, likes 25, comments 7, comments 2 in the first 14 days: match `LINKEDIN_LIMITS`.

## LinkedIn facts against primary sources (checked 2026-12-15)
- Network cap 30,000 first-degree connections; Basic and Premium both subject to invitation limits; ignored or spam-marked invitations and automation as restriction causes: LinkedIn Help answer 4800. Match.
- InMail credits Premium Career 5/15, Premium Business 15/45, Sales Navigator Core 50/150; credit back if accepted, declined or answered within 90 days; no free tier listed: LinkedIn Help answer a541643. Match.
- Commercial use limit: counts profile searches and some browsing; name search and browsing your own connections do not count; resets midnight PST on the 1st of each month; points to Premium Business, Recruiter Lite, Sales Navigator: LinkedIn Help answer 52950. Match after fix (see 3 below).
- Free members can add a note to 5 requests a month, Premium to every request: LinkedIn billing answer a550555 (the page cited). Note: an older LinkedIn Help answer (46662) has carried a "three" figure; the page cites the billing answer, which says five. Re-check both at the next 90-day review.
- Product claims checked in code: acceptance below 30% after `MIN_INVITES_FOR_RATE` invitations records `linkedin.account.low_acceptance`, which the daily digest reports, and does not pause sending (`apps/worker/src/jobs/maintenance.ts`, `digest.ts`). Matches the page.

## Fixes made (body only; title, H1, meta, H2 wording and URL untouched)
1. Lede: "The daily, weekly and warm-up caps are also the ones Nora refuses to exceed" read as Nora never exceeding 20 to 25 a day, which the 35 cap contradicts. Now: "Beside each figure is the cap Nora ... enforces for every account."
2. FAQ (weekly): "LinkedIn's own weekly ceiling sits around 100 to 200" presented an industry estimate as a LinkedIn figure. Now says LinkedIn does not publish one and 100 to 200 is common guidance.
3. Commercial use: "Premium Business, Sales Navigator and Recruiter Lite raise the allowance; they do not remove it" is not in LinkedIn's page and contradicts our own /guides/linkedin-prospecting-without-sales-navigator (Premium FAQ: browse without the limit). Now states only what answer 52950 says: it points members who hit the limit to those plans.
4. FAQ (acceptance): unsourced "reads as a spammer below 15%" and "acceptance is what LinkedIn watches" replaced with LinkedIn's own listed cause (ignored or spam-marked invitations) plus the 30% / 15% figures labeled as a rule of thumb.
5. FAQ (restriction without warning) and the "two or three days" section body: "Rarely" and "almost always a window" were unsupported. Now: a restriction often follows a few days of odd behavior; LinkedIn does not publish these signs.
6. Signs list: "the metric LinkedIn weighs most heavily" and "single most reliable way to lose the account" softened to claims the help page supports.
7. Voice: removed "selling you a restriction (with extra steps)", used twice (FAQ and body), the "demonstrably" pair, and "the chain runs in that order every time".

## Checks after fixes
- `node scripts/seo-check.mjs`: 9 passed, 0 failed.
- `tsc --noEmit` on apps/web: clean.
- Overlap (10-word shingles against every marketing page, shared copy and components): only the shared phrase "our guide to LinkedIn prospecting without Sales Navigator" (a link anchor); no duplicated paragraphs.
- No competitor names or domains, no banned words, no dashes, no Sources section.

Commit with fixes: dbc74ea.

## Batch 4 (2026-12-17): reset passage + reset FAQ, branch seo-b4-1217

Fresh cold raters, each given only the rendered text of `.next/server/app/linkedin-automation-limits.html`. Scores: answers fast / info gain / accuracy / flow / voice / title+meta / zero overlap.

| Round | Scores | Main findings |
|---|---|---|
| 1 | 85 / 86 / 95 / 82 / 87 / 86 / 78 | Paragraph and FAQ repeated each other word for word; two hedges ("does not publish" + "has not confirmed"); paragraph broke the table walk-through |
| 2 | 84 / 87 / 85 / 88 / 92 / 86 / 85 | Reset answered only below the table; guide link missing from the reset paragraph; calculator month is 4 weeks against the page's 52/12; monthly FAQ "far fewer" overstated |
| 3 (fix and confirm) | 92 / 90 / 86 / 89 / 86 / 85 / 82 | Lede double hedge ("most guidance ... by most reports"); reset FAQ still close to the body; calculator ignores warm-up; free-plan note count "5 a month" vs rule 62 / FREE_NOTES_PER_MONTH = 3 (pre-existing) |

Fixes applied after round 3 (not re-rated: the rulebook allows 2 rounds plus one fix-and-confirm): lede now "100 to 200 in any rolling seven days" (single hedge); reset FAQ drops the restated Nora clause; calculator note says it assumes accounts past their warm-up.

**Result: NOT PASS.** Title and meta (85) cannot reach 90 body-only, because the meta never mentions the reset and the meta may not change on a page Google is testing. Accuracy 86 hinges on the pre-existing "5 a month" free-note figure (LinkedIn's pages say 3 to 5; code says 3), outside this edit. Both need an owner decision.
