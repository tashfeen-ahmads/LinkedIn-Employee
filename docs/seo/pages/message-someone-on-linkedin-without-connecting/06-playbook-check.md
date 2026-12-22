# 06 Gatekeeper, 2026-12-22

Commit 69e8221 against b205459. Evidence is the built HTML in `apps/web/.next`, served locally with `next start`.

## Must-fixes from 05-rater.md

| Fix | In the rendered page | Result |
|---|---|---|
| M1 offer | "Let Nora send the connection requests"; says it does not send InMail or message requests; trial line kept | Resolved |
| M2 step 3 | "Do they have Premium, and might Open Profile be on?"; Yes: try, then go to 4 if LinkedIn asks for a credit; No: go to 4 | Resolved |
| M3 caption | "Stop at the first yes that works. If that route is blocked, go on to the next question." | Resolved |
| S1, S2, S3 | Credit refund within 90 days, "Limited, number not published", "That no longer works." | Applied |

Rescore: **Accuracy 88 to 95. Flow 87 to 93.** The other five keep their round 1 scores (92 to 96).

Shared offer: all 40 pages that render it were read. Only this page differs; 25 guides keep "Let Nora run this for you" and 14 other pages keep the compact text.

## Rulebook section 1

| Item | Result | Evidence |
|---|---|---|
| H1 = title, one H1 | PASS | Identical, 53 characters |
| Meta | PASS | 152 characters, keyword once |
| Query unique | PASS | Gate |
| Skeleton from SERP, length | PASS | SERP.md present; 2,145 words by the director's count, about 2,250 for all of `main`; guide median 2,230 |
| Lede 40 to 80 words | PASS | 62 |
| Value-add and own figure | PASS | Route table and decision path |
| FAQ markup equals visible | PASS | 6 of 6 questions and answers match |
| Conclusion | PASS | 3 sentences, one in-sentence link |
| Dashes, emoji, banned words | PASS | None |
| No Sources, no competitor names | PASS | None; 47 names checked |
| Outbound links | PASS | 9, all LinkedIn Help, all nofollow noopener |
| Internal links out | PASS | 7 in-sentence guide and limits links plus home; all resolve |
| Home link in first 30% | PASS | At 14% |
| Each URL once | PASS | No repeat in sentences. "Read next" and the template's byline and button are shared layout |
| Links in | PASS | 4 in-sentence (limits, prospecting, weekly limit, note limit) plus the /guides hub |
| Images | PASS | No `<img>`; figure label 99 characters |
| og:image | PASS | `/og/article/...` returns 200, 44 KB PNG |
| Canonical, robots | PASS | Self; index, follow |
| Sitemap, dates | PASS | Listed; lastmod, dateModified and datePublished all 2026-12-22 |
| JSON-LD | PASS | 5 blocks parse; author is the Organization |
| Nora numbers from code | PASS | Note length and free notes imported |
| New URL pace | PASS | One new URL in this diff |

## Tools and tests

- `seo-check.mjs --gate`: 18 passed, 0 failed.
- `page_checks.py`: 45 checks, 0 findings. Two header checks not run (file mode).
- `validate-schema.py`: exit 0, no warnings.
- Typecheck: 18 of 18.
- Tests: the first full run had one failure, `apps/worker/test/retention.test.ts`, "says so when it gave up rather than handing over a partial file", while other work was running. The worker suite then passed alone, 1333 of 1333. Every other package passed the first time.

## Screens at 360 and 1280

No page overflow, no clipping in the figure, table or offer. The only clipped elements are screen-reader-only labels. `/guides/linkedin-connection-request-not-sending`, which shares the figure component, also measures clean.

## Notes, not blocking

- The Conclusion link looks like plain text because the shared layout does not style it. Same on every guide.
- A WebP featured image is still a site-wide next step.

## Not checked

- LinkedIn's signed-in screens. LinkedIn Help pages were not fetched again; this relies on round 1.

STATUS: READY TO DEPLOY
