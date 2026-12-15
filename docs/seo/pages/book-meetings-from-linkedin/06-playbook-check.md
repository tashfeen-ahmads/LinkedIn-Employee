# Gatekeeper check: /guides/book-meetings-from-linkedin

Agent 6 (gatekeeper), 2026-12-15. Branch seo-b2-meta at a692440 plus this commit. Checked against the built HTML `apps/web/.next/server/app/guides/book-meetings-from-linkedin.html` and the page source. Live baseline for "unchanged" items: norasdr.com (origin/claude/linkedin-sales-enablement-cpzkyu at ba6236f).

## Build, gate, tests
- `pnpm --filter @le/web build` (next build + `seo-check.mjs --gate`), rerun by the gatekeeper after its fixes: 18 passed, 0 failed (6 known warnings, none on this page).
- `pnpm typecheck`: exit 0. `pnpm test`: all green (web 778, worker 1301, shared 588, agents 163, db 58).
- Sitemap lastmod and registry `updated` read 2026-12-15 (commit a692440).

## claude-seo
- `page_checks.py --file --base-url https://norasdr.com/guides/book-meetings-from-linkedin` (claude-seo venv): 45 checks, Critical 0, High 0, Medium 0, Low 1 (wide-dom-node: article body has more than 60 direct children; layout cost only, not a rulebook item). Not checked: response header items (file mode).
- `hooks/validate-schema.py <file>`: exit 0, no errors or warnings.

## Section 1, item by item
| Item | Result | Evidence |
|---|---|---|
| H1 equals title | PASS | "How to book meetings from LinkedIn: reply to calendar" |
| Title 30 to 60 | PASS | 53 chars |
| Description 120 to 155 | PASS | 153 chars |
| Existing title, H1, meta, H2s unchanged | PASS | built HTML vs live norasdr.com: title and description identical; 2 H2s added (How to respond to a positive reply on LinkedIn; Answering objections before the meeting); none removed or reworded |
| Answer first lede 40 to 80 words | PASS | 61 words |
| Value add the top 3 lack | PASS | 3 tables |
| FAQ 4 to 8, FAQPage matches visible text | PASS | 6 visible, 6 in FAQPage; every question and answer matches word for word (whitespace normalized); none repeats an H2 |
| Conclusion H2, 2 to 4 sentences, one internal link, no template opener | PASS | 3 sentences, link /guides/linkedin-follow-up-after-connection; opens "A LinkedIn reply turns into a meeting" |
| No em or en dash, no spaced hyphen, no emoji | PASS | gate check 13: 0 in title, description or rendered body |
| Banned words | PASS | gate check 14: 0 hits on BANNED |
| No Sources section or Source column | PASS | gate check 10: no sources heading, references section or Source column |
| No competitor names or domains | PASS | gate check 12: 0 hits against COMPETITOR_NAMES and COMPETITOR_DOMAINS |
| Outbound links nofollow and in sentence | PASS | 9 outbound, all rel nofollow noopener, target _blank, inside a sentence |
| Nora numbers from code | PASS | page imports PUBLIC_LIMITS, LINKEDIN_LIMITS, INVITE_NOTE_MAX_CHARS |
| 3+ in-sentence internal links, each once, no self link | PASS | 7 unique in-sentence targets: /, /guides/is-linkedin-automation-legal, /guides/linkedin-connection-request-templates, /guides/linkedin-follow-up-after-connection, /guides/linkedin-follow-up-sequence, /how-it-works, /linkedin-automation-limits. Fixed by the gatekeeper, see below. |
| In-sentence home link in first 30% | PASS | anchor "Nora, an AI SDR for LinkedIn" at 4.3% of the article text (breadcrumb not counted) |
| Every internal href resolves | PASS | 0 unresolved against the built routes and public/; gate check 5 PASS |
| Inbound links 3+ from other pages | PASS | 4 other source files link here (registry Read next cards not counted) |
| Article dateModified equals sitemap lastmod (2026-12-15) | PASS | dateModified 2026-12-15, sitemap 2026-12-15 |
| robots index,follow; self canonical | PASS | "index, follow, max-image-preview:large, max-snippet:-1"; canonical https://norasdr.com/guides/book-meetings-from-linkedin |
| Prerendered, logo, schema | PASS | static .html in the build; Organization logo /logo.png; JSON-LD WebSite, Organization, Article, BreadcrumbList, FAQPage |
| Media | PASS | 3 tables, no <img>. og:image is the drawn /og/article card |
| Length 800+ | PASS | about 4619 words of rendered article text |

## Rater (05-rater.md)
Round 2 (after 79346da): 93, 92, 94, 91, 91, 90, 95. PASS (90+ on every dimension).

## Gatekeeper fix
- /guides/linkedin-follow-up-after-connection was linked twice (body "follow-up message after a connection is accepted" and the Conclusion). The body occurrence was turned into plain text; the Conclusion keeps the one link. Wording unchanged. File: `apps/web/src/app/(marketing)/guides/book-meetings-from-linkedin/page.tsx`. Title, H1, meta, H2s and URL untouched. Rebuilt and rechecked after the edit.

## Issues
None blocking. Nothing deploys until the owner says "deploy".

STATUS: READY TO DEPLOY
