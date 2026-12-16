# 05 Cold rater + fact checker: /guides/ai-sdr-vs-human-sdr

Fresh agent, 2026-12-16. Read `rendered.txt` first as a reader, then checked the numbers against code and primary sources.

## Round 1 (writer's build 95b15dd)

| Dimension | Score | Notes |
|---|---|---|
| Answers fast | 93 | Lede (about 60 words) answers the query in the first sentence and gives the recommendation in the second. The comparison table sits right under the first H2. |
| Information gain | 91 | The new "who does each part" table with a do-it-yourself column and the hours worked example are not on the top 3. Also has cost bars and a stage-by-stage chooser. |
| Accuracy | 86 | Numbers check out (below). One fail: "LinkedIn's 200-character limit" was a LinkedIn fact with no date and no primary source in the sentence. |
| Flow | 88 | "so they need to book that many times as many meetings to match it per meeting" is clumsy. There are also 3 links to /guides/ai-sdr-pricing and 2 to /how-it-works, which is repetitive and breaks the rulebook's "each URL once". |
| Voice | 91 | One person writing to one reader, disclosure up front, no hype. |
| Title and meta | 92 | Title 59 characters, keyword first. Meta 140 characters, keyword once, one promise. H1 equals the title. |
| Zero overlap | 93 | The Gartner H2 is the only "replacing SDRs" content on the site (grep). Price detail and cost per meeting are pointed to /guides/ai-sdr-pricing, not restated. The director measured 4.8% max shingle overlap. |

### Numbers recomputed
1. $80,000 OTE / 0.685 (BLS ECEC wage share, June 2026) = $116,788, shown as about $117,000. Correct.
2. $4,000 and $18,000 a month x 12 = $48,000 and $216,000. Correct.
3. $3,750 a month x 12 = $45,000. $900 x 12 = $10,800. Correct.
4. $117,000 / $45,000 = 2.6. Correct.
5. Do-it-yourself: 100 x 3 min = 300 min = 5 h. 30% of 100 = 30, x 2 min = 60 min, total 6 h. Correct.
6. Ramp: 10 a day to 35 over 35 days = 5 weeks (`LINKEDIN_LIMITS.invitesPerDayStart` 10, `invitesPerDayMax` 35, `warmupDays` 35, through `PUBLIC_LIMITS`). Matches code.

### LinkedIn limits and dated claims
- Note length 200: `INVITE_NOTE_MAX_CHARS` = 200 (packages/shared/src/constants.ts). LinkedIn Help a563153 ("personalizing invitations") fetched 2026-12-16 says each note can be up to 200 characters. True, but the page gave no date or link, so it failed the rulebook.
- 100 invitations a week and 30% acceptance are framed as Nora's own pace and floor, not as LinkedIn limits. They come from `PUBLIC_LIMITS.invitesPerWeek` (100) and `healthyAcceptance` (30). Correct.
- Gartner "Stop Replacing SDRs With AI", 30 July 2026 (gartner.com/en/documents/8202329): the abstract title and date match on search. Its summary is to automate routine top-of-funnel work and use SDRs as buyer concierges, which matches the page.
- Gartner press release of 28 July 2026: AI agents will outnumber sellers 10 to 1 by 2028, and fewer than 40% of sellers will say agents improved productivity. Matches the page.
- Bridge Group 2025: median OTE $80K, 3.0 months ramp, 1.9 years tenure, 60% at quota. Matches published coverage.
- The User Agreement prohibits automated access. This was already on the page and is linked to linkedin.com/legal/user-agreement.

## Fixes (body only)
- 200 characters is now dated and linked in the sentence: "stays within the 200 characters that LinkedIn's help page on [personalizing invitations] allows as of December 2026". The link is nofollow noopener with target _blank, and the number still comes from `INVITE_NOTE_MAX_CHARS`.
- The cost-per-meeting sentence now reads "the hire has to book that many times as many meetings to cost the same per meeting".
- Duplicate internal links are removed. /guides/ai-sdr-pricing is now linked once (#human-sdr-cost), and the two later mentions are plain text. /how-it-works is now linked once, in the Conclusion. The body sentence "See how Nora works step by step." is cut.
- Rebuilt: gate 18 passed, 0 failed. rendered.txt is regenerated from the built HTML.

## Round 2 (final)

| Dimension | Score |
|---|---|
| Answers fast | 93 |
| Information gain | 92 |
| Accuracy | 94 |
| Flow | 91 |
| Voice | 92 |
| Title and meta | 92 |
| Zero overlap | 93 |

All 7 dimensions are 90 or higher. PASS.
