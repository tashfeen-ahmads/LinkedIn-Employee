# Gatekeeper check: /guides/linkedin-weekly-invitation-limit

Agent 6 (gatekeeper), 2026-12-15. Branch onboarding-redesign at a9a692b. Checked against the built HTML `apps/web/.next/server/app/guides/linkedin-weekly-invitation-limit.html` and the page source. No content was edited.

## Build, gate, tests
- `pnpm build` (with `seo-check.mjs --gate`): passed per the batch run; rerun of `node scripts/seo-check.mjs` against the existing build: 18 passed, 0 failed.
- `pnpm typecheck`: exit 0. `pnpm test`: exit 0 (web 778, worker 1300, db 58 tests passed).
- Build carries the 2026-12-15 dates from a9a692b (sitemap lastmod and Article dateModified both read 2026-12-15).

## claude-seo
- `page_checks.py --file` (claude-seo venv): 45 checks run, findings Critical 0, High 0, Medium 0, Low 0. JSON-LD blocks 5, invalid 0. Not checked: response header items (file mode).
- `hooks/validate-schema.py <file>`: exit 0, no errors or warnings.

## Section 1, item by item
| Item | Result | Evidence |
|---|---|---|
| H1 equals title | PASS | "LinkedIn weekly invitation limit in 2026: reset and recovery" |
| Title 30 to 60 | PASS | 60 chars |
| Description 120 to 155 | PASS | 141 chars |
| Existing title, H1, meta, H2s unchanged | PASS | diff fe01cdc..HEAD: no title, description or existing H2 removed or reworded; new gap H2s added only (ranked status unknown, no GSC data) |
| Answer first lede 40 to 80 words | PASS | 74 words |
| Value add the top 3 lack | PASS | 3 tables, 1 drawn figure (rolling week vs Monday reset) |
| FAQ 4 to 8, FAQPage matches visible text | PASS | 6 visible questions, 6 in FAQPage; every question and answer matches word for word (whitespace normalized); none repeats an H2 |
| Conclusion H2, 2 to 4 sentences, one internal link, no template opener | PASS | 3 sentences, link /guides/linkedin-acceptance-rate; opens "Nobody outside LinkedIn" |
| No em or en dash, no spaced hyphen, no emoji | PASS | 0 found in title, description or rendered main text |
| Banned words | PASS | 0 hits on the BANNED list |
| No Sources section or Source column | PASS | no heading or table header with source, sourced or references; one body use of "cite no source" in prose, not a section or column |
| No competitor names or domains | PASS | 0 hits against COMPETITOR_NAMES and COMPETITOR_DOMAINS |
| Outbound links nofollow and in sentence | PASS | 5 outbound, all LinkedIn primary pages, all rel nofollow noopener, target _blank, inside a sentence |
| Nora numbers from code | PASS | page imports PUBLIC_LIMITS or INVITE_NOTE_MAX_CHARS |
| 3+ in-sentence internal links, each once, no self link | PASS | 9 unique in-sentence targets: /guides, /guides/linkedin-acceptance-rate, /guides/linkedin-account-restricted, /guides/linkedin-connection-request-templates, /guides/linkedin-warm-up-schedule, /guides/withdraw-pending-linkedin-invitations, /how-it-works, /linkedin-automation-limits, /tools/linkedin-limit-calculator. The byline link to /how-it-works is not counted. |
| In-sentence home link in first 30% | FAIL | no in-sentence link to / anywhere in the body; the only / link is the breadcrumb "Home". Also missing at fe01cdc, but the page was rewritten in this batch and the rule applies to every change |
| Every internal href resolves | PASS | 0 unresolved against the built routes and public/ |
| Inbound links 3+ from other pages | PASS | 8 other source files link here in content (registry Read next cards not counted) |
| Article dateModified equals sitemap lastmod (2026-12-15) | PASS | dateModified 2026-12-15, sitemap 2026-12-15 |
| robots index,follow; self canonical | PASS | "index, follow, max-image-preview:large, max-snippet:-1"; canonical https://norasdr.com/guides/linkedin-weekly-invitation-limit |
| Prerendered, logo, schema | PASS | static .html in the build; Organization logo /logo.png; JSON-LD types WebSite, Organization, Article, BreadcrumbList, FAQPage |
| Media | PASS | 3 tables, 1 drawn figure (rolling week vs Monday reset). No <img>. og:image is the drawn /og card. |

## Rater (05-rater.md)
Round 2: 92, 93, 94, 92, 92, 92, 91. PASS (90+ on every dimension).

## Issues
- BLOCKER: add one in-sentence link to the home page (/) in the first 30% of the body, for example on the first mention of Nora. Then rebuild and rerun this check. Body-only edit; no title, H1, meta or H2 change needed.

Nothing deploys until the owner says "deploy".


## Recheck 2026-12-15
Blocker fixed: in-sentence home link added in the body at 18% of the rendered article text (breadcrumb not counted). Rebuild: SEO gate 18 passed, 0 failed; web tests 778 passed. Every other item unchanged from the check above.

STATUS: READY TO DEPLOY
