# Gatekeeper check: /how-it-works

Agent 6 (gatekeeper), 2026-12-15. Branch seo-b2-meta at a692440 plus this commit. Core page (not an article). Checked against the built HTML `apps/web/.next/server/app/how-it-works.html` and `apps/web/src/app/(marketing)/how-it-works/page.tsx`. Live baseline: norasdr.com (origin/claude/linkedin-sales-enablement-cpzkyu at ba6236f). No content was edited.

## Build, gate, tests
- `pnpm --filter @le/web build` (next build + `seo-check.mjs --gate`), rerun by the gatekeeper after its fixes: 18 passed, 0 failed (6 known warnings, none on this page).
- `pnpm typecheck`: exit 0. `pnpm test`: all green (web 778, worker 1301, shared 588, agents 163, db 58).
- Sitemap lastmod and registry `updated` read 2026-12-15 (commit a692440).

## claude-seo
- `page_checks.py --file --base-url https://norasdr.com/how-it-works`: 45 checks, Critical 0, High 0, Medium 0, Low 0. Not checked: response header items (file mode).
- `hooks/validate-schema.py <file>`: exit 0, no errors or warnings.

## Section 1, item by item
| Item | Result | Evidence |
|---|---|---|
| H1 equals title | PASS | "How an AI SDR works: LinkedIn automation with your approval" (shared TITLE constant) |
| Title 30 to 60 | PASS | 59 chars |
| Description 120 to 155 | PASS | 149 chars |
| Existing title, H1, meta, H2s unchanged | PASS | built HTML vs live: title and description identical; 1 H2 added (Nora reads your website and LinkedIn page first); none of the 6 live H2s removed or reworded |
| Lede, FAQ, Conclusion | N/A | core page; it did not use a FAQ or Conclusion before and does not now (no FAQPage) |
| No em or en dash, no spaced hyphen, no emoji | PASS | gate check 13: 0 |
| Banned words | PASS | gate check 14: 0 |
| No Sources section or Source column | PASS | gate check 10 |
| No competitor names or domains | PASS | gate check 12: 0 |
| Outbound links nofollow and in sentence | PASS | 1 outbound, rel nofollow noopener, target _blank, in a sentence |
| Nora numbers from code | PASS | imports PUBLIC_LIMITS, TRIAL_DAYS and plans |
| 3+ in-sentence internal links, each once, no self link | PASS | 4 unique in-sentence targets: /, /guides/ai-personalized-linkedin-messages, /guides/ideal-customer-profile-for-linkedin, /linkedin-automation-limits. /linkedin-automation-limits also appears as the hero "Read the limits" text link beside the trial button (a CTA, not in a sentence, unchanged from live) |
| In-sentence home link in first 30% | PASS | anchor "AI SDR for LinkedIn" at 0.4% of the page text |
| Every internal href resolves | PASS | 0 unresolved; gate check 5 PASS |
| Inbound links 3+ from other pages | PASS | 38 other source files link here |
| dateModified equals sitemap lastmod | PASS (N/A schema) | no Article schema on this core page (JSON-LD WebSite, Organization, BreadcrumbList); sitemap lastmod 2026-12-15 from `PAGES` in lib/site.ts, moved for the visible body change |
| robots index,follow; self canonical | PASS | "index, follow, max-image-preview:large, max-snippet:-1"; canonical https://norasdr.com/how-it-works |
| Prerendered, logo | PASS | static .html; Organization logo /logo.png |
| Media | PASS | 2 drawn figures, no <img>; og:image is the drawn /og card |

## Rater (05-rater.md)
Round 2 (confirm): 93, 93, 95, 92, 93, 92, 95. PASS (90+ on every dimension).

## Issues
None blocking. Rater note (out of scope): `tour.ts` stage 9 writes "follow up" without the hyphen in shared app copy. Nothing deploys until the owner says "deploy".

STATUS: READY TO DEPLOY
