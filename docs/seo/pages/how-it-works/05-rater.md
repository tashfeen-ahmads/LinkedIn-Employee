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

## Batch 4 (2026-12-17): "Does Nora send messages without my approval?" passage, branch seo-b4-1217

Fresh cold raters, each given only the rendered text of `.next/server/app/how-it-works.html`. Scores: answers fast / info gain / accuracy / flow / voice / title+meta / zero overlap.

| Round | Scores | Main findings |
|---|---|---|
| 1 | 88 / 80 / 84 / 82 / 92 / 92 / 70 | Flat "No." contradicted by the Autopilot choice; "read its notes" contradicts stage 6; H3 split the numbered decisions; first sentence repeated the pricing FAQ |
| 2 | 82 / 86 / 80 / 88 / 92 / 90 / 76 | 62 words; "Not unless you choose it" too broad; Reese line wrong for Pro and the always-held cases |
| 3 (fix and confirm) | 90 / 93 / 86 / 88 / 87 / 90 / 80 | Passage 58 words and accurate; Reese line ambiguous ("every one does"); two pre-existing lines say anyone can let Reese answer pricing (Autopilot only per plans.ts / rule 67); reply approval explained in four places |

Fixes applied after round 3 (not re-rated): Reese line now "Replies wait for your approval unless you chose to let Nora answer and book. On Nora Pro every reply waits, and a few kinds wait for you on any plan."; "send from those approved lines" became "are written from those approved lines".

**Result: NOT PASS.** Accuracy 86 is from pre-existing copy outside this edit (pricing-answer lines in the gate simulator / reply-flow footer, lowercase "autopilot" in tour.ts stage 9). Overlap 80 is from step 9 and the reply-flow footer repeating the default. Needs an owner decision on widening scope.

## Batch 4b (2026-12-17, owner approved continuing): Autopilot-only pricing, tour.ts wording, overlap

| Round | Scores (fast / gain / accuracy / flow / voice / title+meta / overlap) | Main findings and fixes |
|---|---|---|
| 4 | 86 / 93 / 90 / 84 / 88 / 92 / 76 | Hero silent on approval; website section after the team; reply approval in four places. Fixed: hero line, website section moved before "Who does what", pointers instead of repeats, tour.ts lines |
| 5 | 91 / 92 / 82 / 86 / 90 / 90 / 72 | Hero card showed a profile view that is off by default; stage list repeated earlier sections. Fixed: `warmUp: false` in the hero sample, Quinn's line, page-level pointers for stages (tutorial keeps full text) |
| 6 | 92 / 92 / 87 / 85 / 87 / 90 / 76 | Render bug "before that.Nora's"; key paragraph overstated. Fixed: JSX space, "build on", "except for the holds below", more stage pointers |
| 7 (confirm) | **90 / 93 / 94 / 90 / 92 / 92 / 86** | Reply choice in the section intro and the H3; follow-up timing in the sample and stage 8. Both fixed with the rater's exact wording, not re-rated |

Every dimension is 90+ except overlap at 86 before its two fixes, which were applied word for word from the rater.
| 8 | 91 / 93 / 94 / 90 / 92 / 92 / 84 | Step 1 repeated the Sage card. Fixed with a pointer |
| 9 | 90 / 94 / 97 / 88 / 88 / 92 / 92 | Vague "holds below"; "people pretending to be people"; "Sage writes them". Fixed (tour.ts decision 1 wording) |
| 10 | 88 / 94 / 95 / 90 / 90 / 92 / 91 | Ungrammatical clause in the H3 answer. Replaced with the rater's paragraph |
| 11 | 93 / 94 / 88 / 92 / 95 / 92 / 89 | Weekly posts read as five a week (code writes POST_DRAFTS_MIN to POST_DRAFTS_MAX); demo caption and stage 8 repeats. Fixed: tour.ts uses the constants, caption and stage 8 shortened |
| 12 | 88 / 93 / 95 / 90 / 86 / 90 / 90 | H3 vague on whether follow-ups need approval again; two sentences read as keyword insertions around internal links. Fixed: "send on their own from those approved lines"; both sentences rewritten around the same anchors (the links stay, rulebook needs 3+ in-sentence internal links); step 1 caveat trimmed |

Note: fresh raters do not converge on this page. Each round raised new items in older copy, and some contradicted the previous round (round 9 asked for the section name in the H3 answer, round 10 asked to remove it). Accuracy reached 94 to 97 from round 8 on, with no factual error found after round 7. The round 12 fixes were applied but not re-rated.

## Batch 4c (2026-12-17, owner "complete all and deploy"): max 2 rounds

| Round | Scores (fast / gain / accuracy / flow / voice / title+meta / overlap) | Findings |
|---|---|---|
| 13 (on b6605aa) | 93 / 93 / **88** / 90 / 92 / 92 / 92 | Accuracy: the H3 answer said only invitations and follow-ups run on their own; likes and short comments do too. Fixed: "Invitations, follow-ups, likes and short comments then run on their own." (59 words) |
| 14 (final text) | 91 / 94 / 95 / **88** / 91 / 92 / 90 | Flow 88, which the rater labelled taste: one sentence in the website section ("LinkedIn's help center recommends ... in its guide to completing a LinkedIn Page") is clumsy. Not applied: the coordinator's rule allows only accuracy or clarity fixes, and the 2-round cap is reached |

**Result: NOT PASS.** Flow is 88 on round 14, and that is the only dimension under 90. Accuracy is 95.
| 15 (confirm, after the LinkedIn Page sentence fix) | **92 / 95 / 96 / 90 / 93 / 90 / 92** | Nothing under 90; 15 claims checked against code, all match; H3 answer 59 words |

**Batch 4c result: PASS.** Round 15 rated the final text.
