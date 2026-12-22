# Gatekeeper, edited pages, 2026-12-22

Commit 69e8221 against b205459. Evidence is the built HTML, the diff, and the live pages fetched today.

Changed pages, confirmed from the diff: the new guide (own file), the six below, and the `/guides` hub, which gains one card and a new lastmod. The shared offer text is unchanged on every page except the new guide.

## Must-fixes from media-rater-2026-12-22.md

| Fix | Result |
|---|---|
| 1. Limits caption, and the "above the usual guidance on purpose" paragraph directly after the figure | Resolved; wording as asked, paragraph text unchanged |
| 2. Prospecting likes and comments | Resolved; timing claim removed, matches `engagement.ts` |
| 3. Prospecting routine, item 4 | Resolved; "whose current role or company no longer fits" |
| 4. Pricing Pro paragraph | Resolved; prices read from `PLANS`; pricing questions are handed over on Pro (`handOffOnPricing`) |

## Rescores (sub-90 lines only)

| Page | Line | Before | Now |
|---|---|---|---|
| Limits | Accuracy | 82 | 95 |
| Limits | Flow | 84 | 91 |
| Limits | Human voice | 88 | 92 |
| Limits | Figure clarity | 85 | 92 |
| Pricing | Information gain | 80 | 90 |
| Prospecting | Accuracy | 84 | 95 |
| Prospecting | Flow | 88 | 93 |

Pricing is a bare pass: the new fact is that a price question waits for the user on Pro.

## Rulebook section 1

| Item | Limits | Pricing | Prospecting | Withdraw | Weekly limit | Note limit |
|---|---|---|---|---|---|---|
| Title, H1, meta, canonical same as live; no title, meta or path change in the diff | PASS | PASS | PASS | PASS | PASS | PASS |
| H1 = title; title length | PASS 55 | PASS 50 | PASS 56 | PASS 51 | PASS 60 | PASS 53 |
| Meta length | PASS 147 | PASS 134 | PASS 153 | PASS 149 | PASS 141 | PASS 146 |
| Robots index, follow | PASS | PASS | PASS | PASS | PASS | PASS |
| Sitemap lastmod 2026-12-22 | PASS | PASS | PASS | PASS | PASS | PASS |
| JSON-LD parses; dateModified matches | PASS | PASS, no Article | PASS | PASS | PASS | PASS |
| FAQ markup equals visible | PASS 8 | n/a, no FAQPage | PASS 7 | PASS 6 | PASS 6 | PASS 5 |
| Headings removed | None | None | None | None | None | None |
| Headings added | None | None | H2 daily routine | H3 unsend | None | None |
| Internal links and anchors resolve | PASS | PASS | PASS | PASS | PASS | PASS |
| Home link in first 30% | PASS 3% | n/a, not an article | PASS 3% | PASS 13% | PASS 13% | PASS 9% |
| No URL repeated by this diff | PASS | PASS | PASS | PASS | PASS | PASS |
| Outbound nofollow noopener | PASS | n/a | PASS | PASS | PASS | PASS |
| New figure label, 10 to 125 characters | PASS 110 | PASS 98 | PASS 104 | PASS 98 | n/a | n/a |
| Dashes, emoji, banned words, competitor names, Sources section | PASS | PASS | PASS | PASS | PASS | PASS |

The gate script passes 18 of 18. Typecheck passes. For tests, see `06-playbook-check.md` in the new guide's folder: one worker test failed in the first full run and passed on the rerun.

## Screens at 360 and 1280

All six pages and the four figures: no page overflow, nothing clipped. On the limits page the plan table scrolls sideways inside its own box at 360.

## Notes, older than this diff

- Limits links LinkedIn Help 4800 twice; the live page does too.
- Withdraw links LinkedIn Help a548242 twice, and the guides link `/how-it-works` in both the byline and the body.
- Prospecting has the heading "The unsourced statistics you will see quoted". The gate allows it; the rule's wording is close to it.
- Pricing says Pro users "approve every message" while follow-ups send on their own. The owner may want to reword that.
- The diff also contains worker code (learned send order). It was not reviewed here beyond typecheck and tests.

## Not checked

- LinkedIn's signed-in screens. SERP length medians for the edited pages.

STATUS: READY TO DEPLOY
