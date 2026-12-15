# 05 Cold rater + fact check: /how-it-works (2026-12-15)

I rated the rendered text of `.next/server/app/how-it-works.html` from a fresh `pnpm --filter @le/web build`, which passed the gate 18/0. I did not read the writer's notes.

## Round 1 scores
| Dimension | Score | Note |
|---|---|---|
| Answers fast | 93 | The lede answers in 30 words: an AI SDR for LinkedIn, three approvals, and capped limits. |
| Information gain | 93 | The new "reads your website and LinkedIn page first" section covers where the AI SDR's context comes from and how it is checked. None of the top 3 SERP pages covers that. |
| Accuracy | 86 | The numbers all trace to code. The LinkedIn Help sentence overstated the source: the article "recommends" the fields rather than "asks every admin", and it does not list specialties. |
| Flow | 91 | The order runs decisions, team, learn, timeline, gate, stages. "follow up" was spelled two ways on the page. |
| Voice | 92 | One person speaks plainly to one reader, with no hedges and no research-log lines. "made up" needed a hyphen. |
| Title and meta | 92 | The title is 59 characters and the H1 matches it. The meta is 149 characters, uses the keyword once, makes one promise and has no CTA tail. |
| Zero overlap | 95 | 1 of 132 body sentences is shared: the tour.ts caveat that home and the follow-up guide also render from the same constant. No new sentence is duplicated. |

## Numbers recomputed (all match code)
- Invitations: 10 to 35 a day and 100 a week. These match `LINKEDIN_LIMITS.invitesPerDayStart/Max/invitesPerWeek`. 100 / 5 working days = 20, which matches "about 20 a working day".
- Ramp: `warmupDays` 35 / 7 = 5 weeks.
- Website pages: `MAX_SITE_PAGES` = 20, now shared in `site-facts.ts`, and the crawler re-exports it.
- Facts: "six things" matches the six `SiteFactsSchema` keys (services, pricing, whoTheyServe, proof, differentiators, tone). Tone samples are "up to three", and pricing falls back to "Not published".
- Strategies: "three to five" matches `schemas.ts`, `queues.ts` and `tour.ts`.
- Decisions: 3 matches `YOUR_DECISIONS.length`. The trial is 14 days, matching `TRIAL_DAYS`.
- Engagement: 25 likes, 7 comments, and 2 in the first 14 days. These match `reactionsPerDay`, `commentsPerDay`, `commentsPerDayNew` and `commentsRampDays`.
- Withdrawals: 14 and 21 days, with a 30-day re-invite block. These match `withdrawAfterDays`, `withdrawOutsideAfterDays` and `reinviteBlockDays`.
- Timings: a 2-minute gap (`minGapMs`), a follow-up 20 to 90 minutes after acceptance, and a profile view 45 minutes to 4 hours before the invitation. All match the constants.
- Company page claims: it is read through the connected account, once per page per workspace, when the account connects and then hourly. It does not count against profile views. These match `site-research.ts` `queueCompanyPageResearch` and `readCompanyPage`. robots.txt is obeyed and nav and footer are kept, which matches `site-crawl.ts`.

## LinkedIn facts against primary sources (checked 2026-12-15)
- LinkedIn Help a553372, "Complete your LinkedIn Page", recommends industry, company size, description and website URL. It does not mention specialties. The fix below makes the sentence match.
- A withdrawn invitation cannot be re-sent to the same member for up to three weeks (LinkedIn Help, "Withdraw an invitation"). Nora's 30-day block fits inside that.
- LinkedIn publishes no fixed weekly number. The page presents 100 a week as Nora's own cap, not as LinkedIn's, so it is correct.

## Links
- An in-sentence home link ("AI SDR for LinkedIn") sits in the lede, inside the first 30%.
- The in-sentence internal links are /guides/ideal-customer-profile-for-linkedin, /guides/ai-personalized-linkedin-messages and /linkedin-automation-limits.

## Fixes (commit 400d1a2)
- The LinkedIn Help sentence now reads "recommends that every Page list its industry, company size, description and website URL", and "Nora reads those four fields plus your specialties".
- "made up page" became "made-up page", and "follow up" became "follow-up".
- `node scripts/seo-check.mjs`: 18 passed, 0 failed. Typecheck is clean.

## Round 2 (confirm)
| Dimension | Score |
|---|---|
| Answers fast | 93 |
| Information gain | 93 |
| Accuracy | 95 |
| Flow | 92 |
| Voice | 93 |
| Title and meta | 92 |
| Zero overlap | 95 |

**PASS**: every dimension is 90 or higher.

Owner item: none. One note: `tour.ts` stage 9 still writes "follow up" without the hyphen. That is shared app copy and was out of scope here.
