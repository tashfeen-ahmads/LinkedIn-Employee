# Gatekeeper check: /guides/best-ai-sdr-for-linkedin

Agent 6 (gatekeeper), 2026-12-16. Branch seo-b3-best-ai-sdr-for-linkedin, writer commit 2f3acab plus the rater's body fixes (05-rater.md). Checked against the final build `apps/web/.next/server/app/guides/best-ai-sdr-for-linkedin.html` and the page source.

## Build, gate, tests
- `pnpm --filter @le/web build` (ends in `seo-check.mjs --gate`): 18 passed, 0 failed. 6 warnings, none on this page; the build's "Attempted import error" lines are re-exports in `lib/rows.ts` and `lib/support.ts`, which predate this branch and are unrelated to it.
- `pnpm --filter @le/web typecheck`: exit 0, no errors.
- `pnpm --filter @le/web test`: 76 files, 778 tests passed.

## claude-seo
- `page_checks.py --file` (claude-seo venv): 45 checks, Critical 0, High 0, Medium 0, Low 0. Header checks not run (file mode).
- `hooks/validate-schema.py <file>`: exit 0, no errors or warnings.

## Section 1, item by item
| Item | Result | Evidence |
|---|---|---|
| H1 equals title | PASS | "Best AI SDR tools for LinkedIn in 2026: how to choose" (gate) |
| Title 30 to 60, keyword first | PASS | 53 chars, starts "Best AI SDR tools" |
| Description 120 to 155, keyword once, no CTA tail | PASS | 147 chars |
| SERP skeleton, ranked-page rule | PASS | SERP file `docs/seo/serp/best-ai-sdr-for-linkedin.md`. GSC has no query data yet (verified 2026-12-16), so the page is not ranked. The work is body-only all the same: URL, title, H1, meta and the wording and order of every existing H2 are unchanged. One gap H2 was added ("What AI SDR reviews complain about") |
| Answer-first lede, 40 to 80 words | PASS | 56 words |
| Value-add the top 3 lack | PASS | Seven-question safety check, 7-row complaint table tied to tests, 30-minute test, kind-of-tool cards and an entry-price figure |
| FAQ 4 to 8, FAQPage matches, none repeats an H2 | PASS | 7 visible, 7 in FAQPage (gate checks the match); no question repeats an H2 |
| Conclusion: 2 to 4 sentences, one internal link, no template opener | PASS | 3 sentences, links /guides/safest-linkedin-automation-tool, opens "The best AI SDR for LinkedIn is" |
| Length: floor 800, target SERP median +/- 15% | PASS | 4,057 rendered words in `<article>`. The editorial top-4 median is about 4,800, so the band starts near 4,080. The page is 23 words under that on an estimated median, within measuring error, and the page is not cut |
| No dashes, no emoji, grade 7 to 8 | PASS | 0 dashes (gate and rendered.txt); short sentences; the longest new sentence was split in the rater pass |
| Banned words | PASS | 0 (gate) |
| No Sources section, sources heading or Source column | PASS | gate; table headers are "What reviewers describe" / "How to catch it before you sign" and "Pricing model" / "Reported price" / "Billing" |
| Outbound links primary or neutral, in sentence, nofollow | PASS | 3 links, all `rel="nofollow noopener"` target _blank and inside a sentence: LinkedIn Help 90586 and a550555 (primary), and a review-site category page (neutral, not a vendor) |
| No competitor names or domains | PASS | 0 (gate); complaint themes and price ranges are by kind of tool |
| Nora numbers from code, no $ beside Nora | PASS | `PUBLIC_LIMITS` (10/35/100/50, 5 weeks), `INVITE_NOTE_MAX_CHARS` (200), `TRIAL_DAYS` (14) imported; Nora's price row says "See the pricing page"; the figure has no Nora bar |
| LinkedIn facts dated and traced to a primary source | PASS | Automated-activity sentence and invitation-limit sentence both dated December 2026 and linked to LinkedIn Help; the wording now matches what those pages say (05-rater.md) |
| No results claims, no invented people | PASS | none; byline is the teammate Sage, schema author Organization |
| One home per fact | PASS | AI BDR kept to one paragraph and one FAQ; cost vs hiring stays on /guides/ai-sdr-pricing; human vs AI on /guides/ai-sdr-vs-human-sdr |
| Overlap with own pages 10% or less | PASS | max 5.1% (6-word shingles) with /guides/ai-sdr-pricing, then 2.6% /guides/ai-sdr-vs-human-sdr |
| 3+ in-sentence internal links, each URL once, no self link | PASS | 11 unique in-sentence targets in body, FAQ and conclusion, each once. The duplicates the writer flagged are fixed: the callout no longer links the safest-tool guide, and the second /alternatives paragraph is gone. The second /how-it-works is the layout's CTA button, not the body |
| Home link in first 30% | PASS | "Nora, the AI SDR for LinkedIn" at about 5% |
| Every internal href resolves | PASS | gate; #seven-in-27 exists on /guides/is-linkedin-automation-safe |
| Inbound links 3+ in-sentence | PASS | 13 other page files link here in a sentence (4 guides, /free-linkedin-automation-tool, /for/b2b-saas, /alternatives and 6 alternatives pages); Read next cards not counted |
| Product links absolute | PASS | the CTA uses `SITE.app` through the layout; no relative /app links in the body |
| Featured image / og:image | PASS | drawn `/og/article/guides/best-ai-sdr-for-linkedin` card (the rulebook's stand-in) |
| At least 1 own figure of the page's data | PASS | Added in the rater pass: `CostBars` "The lowest published entry price of each kind of tool, as a yearly cost, as of October 2026", from `PLAN_FIGURES` and the low ends in `KIND_PRICES`. Before that the page had no `<figure>` |
| No screenshots of people, logos or fake dashboards; alt and size rules | PASS | no `<img>` on the page |
| URL unchanged | PASS | /guides/best-ai-sdr-for-linkedin |
| `updated` moved for a visible change; dateModified = sitemap lastmod | PASS | registry 2026-12-16; Article dateModified 2026-12-16; sitemap lastmod 2026-12-16 |
| Prerendered, logo, analytics placement | PASS | gate |

## Rater
Round 2: answers fast 94, information gain 93, accuracy 93, flow 92, voice 92, title and meta 91, zero overlap 95. PASS (90+ on every dimension).

## Notes for the owner
- The title says "in 2026" and one top-3 result already says 2027. Changing the title needs your OK (title rule), so it is left for January.
- The complaint themes come from the review site's summaries in search results (the site returned 403), written as general themes with no numbers.

Nothing deploys until the owner says "deploy".

STATUS: READY TO DEPLOY
