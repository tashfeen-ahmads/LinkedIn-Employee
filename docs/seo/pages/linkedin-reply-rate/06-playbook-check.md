# 06 Gatekeeper, 2026-12-25

Uncommitted working tree on top of 2e9ced2. Evidence is the HTML served from the 20:22:19 build on localhost:4391, then the prerendered HTML of the final build (BUILD_ID 20:25:39), whose text differs only in the blocker 1 sentence.

**All six round 1 must-fixes are resolved, and both blockers found here are closed.**

## Blockers found and closed

| # | Problem | How it was closed |
|---|---|---|
| 1 | "From reply rate to meetings", second paragraph (page.tsx lines 359 to 360): "LinkedIn caps how many you can send, so a better reply rate is often the only way to get more meetings from one account." Not true. The paragraph above multiplies three rates, and a better acceptance rate or more replies turning into meetings adds meetings under the same cap | Now in the built page: "LinkedIn caps how many you can send, so once you reach that cap, better rates are the only way to get more meetings from one account." |
| 2 | The rulebook (section 2, row 6) wants the tests green after the last edit. The web test log is from 20:18:25; the guide's page.tsx was edited at 20:22:01. Tests in `team.test.ts`, `host-split.test.ts` and `page-structure.test.ts` read that file | Rerun after the fix: page.tsx saved 20:25:20, web tests started 20:25:20 and finished 20:25:23, build 20:25:39 |

## Must-fixes from 05-rater.md

| Fix | In the rendered page | Result |
|---|---|---|
| 1 Lede | "a little under one in five of the people who accept your request will reply, and close to three in ten is strong. Averages counted per message run lower, at about 7% to 10%". Study: 18.10% and 28.89%; 10.4% and 7.2% | Resolved |
| 2 Table row 3 | "All outbound messages, including follow-ups, InMails and some emails" | Resolved |
| 3 FAQ, still working | "Across 6.7 million outbound messages, the reply rate held between 10% and 11%"; note replies 3.5% to 2.2% | Resolved |
| 4 Weak and strong | "Per conversation, under about 13% is weak and over 33% is strong. Per accepted connection, the lines are about 10% and 29%." Study: 13.37%, 33.33%, 9.62%, 28.89% | Resolved |
| 5 Nora's target | "Nora marks a strategy as on target once 15% of the people who accepted have replied"; matches `RATE_TARGETS.reply` and the per-strategy table | Resolved |
| 6 Follow-ups | 8.7% and 3.5% now tied to people already connected; "about half of all replies came after the first step" matches 4.0% of 7.9% | Resolved |

**New wording:** no new error. The FAQ's "ten per hundred who accepted is low" agrees with the 9.62% weak line. Blocker 1 is older text that round 1 missed.

**Recomputed:** 10/56 = 17.9%, 10/155 = 6.5%, 10/200 = 5%; all four Wilson rows; 89 connections, 318 and 239 invitations. All correct. Study figures were matched to the saved copies of the three studies.

**LinkedIn Help, read today:** 13% on 100 or more InMails per 14 days, first 30 days, Not Interested, warning then grace period, bulk InMail off for 2 weeks, credit back within 90 days, quick replies count. All stated there, including the two weeks round 1 could not confirm.

**Nora against the code:** replied over accepted, minimum 10, 15% target, 20 to 90 minutes and the hourly check all match, and the numbers are imported except the hourly check, which is plain text.

## Scores

| Dimension | Round 1 | Now | Why |
|---|---|---|---|
| Answers fast | 88 | 95 | Both numbers and the counting warning in the first paragraph, correctly labelled |
| Information gain | 94 | 94 | One batch counted three ways, ranges by sample size, sums run backwards |
| Accuracy | 80 | 94 | Labels fixed, and the blocker 1 sentence corrected (88 before that) |
| Flow | 93 | 93 | Each section leads to the next |
| Voice | 90 | 91 | One clear person; a few "X, not Y" lines remain |
| Title and meta | 95 | 95 | 60 and 151 characters, keyword first |
| Zero overlap | 95 | 95 | Six-word matches with five sibling guides at 0.2% or less |

## Rulebook section 1, new guide

| Item | Result | Evidence |
|---|---|---|
| H1 = title, one H1 | PASS | Identical, 60 characters |
| Meta | PASS | 151 characters, keyword once |
| Query, skeleton | PASS | Unique query (build gate); H2s follow SERP.md |
| Length | PASS | 2,186 words from H1 to "Read next", band 1,600 to 2,200. Whole `main` is about 2,340. No room to add text |
| Lede 40 to 80 words | PASS | 64 words |
| Value-add, own figure | PASS | Three tables, three figures; no `<img>` |
| FAQ markup equals visible | PASS | 5 of 5 |
| Conclusion | PASS | 4 sentences, one in-sentence link |
| Dashes, banned words | PASS | No dashes in `main`; build gate passed |
| No Sources, no vendor names | PASS | Build gate passed; studies are described, not named |
| LinkedIn facts dated and linked | PASS | "As of December 2026", three LinkedIn Help links |
| Outbound links | PASS | 3, all 200, nofollow noopener and _blank |
| Internal links | PASS | 6 in-sentence plus home, each once in the text, all 200 |
| Home link in first 30% | PASS | About 10% of the words in |
| Links in | PASS | 4 in-sentence, plus the /guides hub |
| og:image | PASS | 200, 41 KB PNG, the drawn card |
| Canonical, robots | PASS | Self; index, follow |
| Sitemap, dates | PASS | Listed; lastmod, dateModified and datePublished all 2026-12-25 |
| JSON-LD | PASS | 5 blocks parse; `validate-schema.py` exit 0 |
| `page_checks.py` | PASS | 45 checks, 0 findings |
| New URL pace | PASS | One new URL |

## Edited pages

| Page | Result | Evidence |
|---|---|---|
| linkedin-acceptance-rate, automate-linkedin-outreach-with-ai, linkedin-prospecting, linkedin-follow-up-sequence | PASS | One link each to the new guide, reads well, agrees with it; H1 = title; dateModified and lastmod 2026-12-25 |

## Final build

| Check | Result | Evidence |
|---|---|---|
| Build newer than last source edit | PASS | No .ts or .tsx file is newer than BUILD_ID |
| SEO gate | PASS | 18 passed, 0 failed |
| Web types | PASS | `next build` checks them and finished. The separate log, webtsc.log, shows only missing `.next/types` files |
| Web tests | PASS | 799 of 799 in 77 files, rerun after the last edit |
| Edits committed | TO DO | Everything is still uncommitted |

## Not checked

- Layout was not viewed here. The coordinator reports viewing it in Chrome on desktop: figures and tables render, no sideways overflow. No mobile check was reported.
- No build or test was run here, by instruction.

STATUS: READY TO DEPLOY
