# 06 Playbook check, 28 December 2026

Self-check by the writer, not a fresh gatekeeper agent. Evidence is the final build after the last edit.

| Item | Result | Evidence |
|---|---|---|
| H1 = title, one H1 | PASS | 58 characters |
| Description | PASS | 150 characters |
| Query unique, skeleton from SERP.md | PASS | Gate; 8 H2s |
| Length | PASS | 2,196 words, band 1,664 to 2,251 |
| Lede 40 to 80 words | PASS | 63 words |
| Own figures | PASS | StatusVsDates (new), ClickPath, 2 tables, the .xlsx |
| FAQ, conclusion | PASS | 6 questions, FAQPage 6; one link in the conclusion |
| Dashes, banned words, competitor names, no Sources | PASS | Gate |
| Internal links | PASS | 5 guides in-sentence, home at about 14%, how-it-works |
| Links in | PASS | automate-linkedin-outreach-with-ai, linkedin-follow-up-sequence, linkedin-prospecting, linkedin-reply-rate |
| Outbound links | PASS | 4, all 200, nofollow noopener |
| og:image | PASS | 200, 42 KB, drawn card |
| Canonical, robots, sitemap, dates | PASS | Self; index, follow; 2026-12-28 |
| Schema | PASS | 5 blocks parse; validate-schema.py exit 0 |
| page_checks.py | PASS | 45 checks, 0 findings (2 header checks not run on a file) |
| Build and SEO gate | PASS | 18 passed, 0 failed, 6 warnings, none on this page |
| Typecheck | PASS | 18 of 18 tasks |
| Tests | PASS | All packages; web 804 of 804, 4 of them new |
| Layout | PASS | Seen in Chrome at 1470 px and in a 390 px frame, before the last wording edits. No sideways overflow. The download button's label was invisible at first; fixed and seen |

## Closed on 2026-12-28
1. Workbook: every formula run in a spreadsheet engine (HyperFormula 3) on test data. Next step, Due, weekly totals and the duplicate rule all correct, 0 error cells. Not opened in Google Sheets or Excel, so colors and the drop-down were read, not seen.
2. Fresh gatekeeper: one blocker (a sentence about who reads the follow-ups), fixed with its wording, plus three small ones (columns to clear, email in the export, when My date applies).

## Open
- The .xlsx is a public file with no noindex header.
- The home FAQ (`marketing.tsx`, "Can I approve every reply?") still says all notes and follow-ups are read before launch. The code writes first messages and later notes after launch. Owner's decision.

STATUS: READY TO DEPLOY
