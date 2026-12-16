# 05 Cold rater + fact check: /guides/linkedin-prospecting-without-sales-navigator

Rated 2026-12-16 by a fresh agent. I read only `rendered.txt` first, then checked the facts against code and LinkedIn's own pages. Rulebook: docs/seo/RULEBOOK.md.

## Round 1 scores

| Dimension | Score | Notes |
|---|---|---|
| Answers fast | 93 | The lede (49 words) answers the question in its first sentence: free search works, and here is what you lose. |
| Information gain | 94 | It has a three-plan table taken only from LinkedIn's pages, LinkedIn Help's lists of what counts and what does not, the classic-search recipe figure, and the "dropped filter" and "taxonomy id" traps. Of the top results read, none has the counts list or the taxonomy trap. |
| Accuracy | 89 | Every number checked out (see below). Two problems. (1) "a Premium All-in-One plan that its plan page lists with advanced search" was ambiguous: help page a545596 lists advanced search for All-in-One, but the Premium versus Sales Navigator page rates its filters as **Limited**. (2) The price tables and the Premium Business price were dated October 2026, but they were rechecked today. |
| Flow | 88 | The H3 "The middle option: Premium Business" repeated the new H2 two sections above it: the FAQ claim about browsing without the limit, the missing filters, and "fixes how much you can search". The reader got the same point three times. |
| Voice | 92 | One person talking to one reader, in short sentences. No hedging and no research-log lines. |
| Title + meta | 92 | Title 59 characters with the keyword first, and the H1 matches it. Meta 153 characters with one concrete promise. Both are unchanged and owned by the SERP pattern. |
| Zero overlap | 92 | The director measured overlap at 3.8% at most, against /guides/linkedin-prospecting. The weekly cap is stated in one sentence and then linked out to /guides/linkedin-weekly-invitation-limit. InMail now appears once. |

## Fixes (body only, round 1)
1. The All-in-One sentence now names both LinkedIn pages and what each one says: the help page lists advanced search, the comparison page rates the filters limited.
2. The "The middle option: Premium Business" H3 is cut to the price plus one line pointing to the table. The repeated FAQ claim and the repeated filter list are removed. The H3 wording is unchanged.
3. The Sales Navigator price table caption, its intro sentence and the Premium Business price now read "as of December 2026", because they were rechecked against LinkedIn's pages today. The October dates stay on the free-search filter facts, which were not rechecked today.

Rebuilt with `pnpm --filter @le/web build`: the gate passes 18 checks with 0 failures. Rendered `<article>` words went from 3,336 to 3,311.

## Round 2 scores (after fixes)

| Dimension | Score |
|---|---|
| Answers fast | 93 |
| Information gain | 94 |
| Accuracy | 95 |
| Flow | 92 |
| Voice | 92 |
| Title + meta | 92 |
| Zero overlap | 93 |

Every dimension is 90 or higher. PASS.

## Numbers recomputed (8)
- Core yearly $1,079.88 / 12 = $89.99. The page says "about $90 a month". Correct.
- Advanced yearly $1,799.88 / 12 = $149.99. The page says "about $150 a month". Correct.
- Premium Business yearly $539.88 against $69.99 x 12 = $839.88. The yearly price is lower, and the page claims nothing else about it. Correct.
- Ramp: `invitesPerDayStart` 10 rises to `invitesPerDayMax` 35 over `warmupDays` 35 / 7 = 5 weeks (`PUBLIC_LIMITS.warmupWeeks`). The page says "10 ... rising to 35 over about 5 weeks". Correct.
- Weekly cap `LINKEDIN_LIMITS.invitesPerWeek` = 100. The page says "never more than 100 a week", and the table row "Up to 100" is imported from `PUBLIC_LIMITS.invitesPerWeek`. Correct.
- Trial `TRIAL_DAYS` = 14 (lib/plans.ts). The CTA says "14-day free trial". Correct.
- InMail: Premium Business 15 and Sales Navigator Core 50 (LinkedIn Help a545596 and the Premium versus Sales Navigator page). Correct.
- Free saved searches: "up to three ... weekly alerts" (a545596). Correct.

## LinkedIn facts against dated primary sources (checked 2026-12-16)
- Sales Navigator prices: Core US$119.99 a month or US$1,079.88 a year, Advanced US$159.99 or US$1,799.88, Advanced Plus on request (business.linkedin.com/sales-solutions/compare-plans). The trial is for members on no paid plan and with no free trial in the past 365 days. Matches.
- Premium Business at US$69.99 a month or US$539.88 a year: LinkedIn's Premium Business page, confirmed by search. Matches.
- Premium versus Sales Navigator page (updated 1 Aug 2026): filters Basic, Limited and Advanced (50+), profile view history of 365 days on paid plans, Premium Business priced "from $69.99". Matches the new table.
- Commercial use limit (Help 52950): counts people searches on web and mobile, People Also Viewed and the People tab of Pages. It does not count name search in the top box, browsing first-degree connections or job search. It resets on the 1st of the month. The warning may not display if you search fast, the remaining count is not shown, the limit cannot be lifted on request, and cancelling Premium does not reset it. Matches.
- Help a524372: third-degree searches and viewing many profiles outside first degree drive usage. Matches.
- "Unlimited people browsing" for Premium Business and Sales Navigator rests on the Premium FAQ. Help 52950 says upgrading "increases" searches. The page attributes the claim ("per LinkedIn", "Its Premium FAQ says"), which is acceptable.
- `INVITE_NOTE_MAX_CHARS` (200) is not stated on this page. Nothing to check.
- The page claims no results (meetings, reply rates, customers).
