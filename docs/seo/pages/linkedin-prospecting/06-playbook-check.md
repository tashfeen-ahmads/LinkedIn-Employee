# Gatekeeper check: /guides/linkedin-prospecting

Agent 6 (gatekeeper), 2026-12-16. Branch seo-b3-linkedin-prospecting, writer commit a554fac plus this commit. Checked against the built HTML `apps/web/.next/server/app/guides/linkedin-prospecting.html` and the page source. The live baseline for "unchanged" is 491f69e (claude/linkedin-sales-enablement-cpzkyu).

## Build, gate, tests
- `pnpm --filter @le/web build` (next build + `seo-check.mjs --gate`), run again after the last edit: 18 passed, 0 failed. The 6 warnings are known and none is on this page.
- `pnpm --filter @le/web typecheck`: exit 0. `pnpm --filter @le/web test`: 76 files, 778 tests, all passed.
- Sitemap lastmod is 2026-12-16 and Article `dateModified` is 2026-12-16. They match.

## claude-seo
- `page_checks.py --file <html> --base-url https://norasdr.com/guides/linkedin-prospecting` (claude-seo venv): 45 checks. Critical 0, High 0, Medium 0, Low 1. The Low is wide-dom-node: the article body has 74 direct children. That is a layout cost only and not a rulebook item. Response headers are not checked in file mode.
- `hooks/validate-schema.py <html>`: exit 0, no errors.

## Section 1, item by item
| Item | Result | Evidence |
|---|---|---|
| H1 equals title | PASS | "LinkedIn prospecting in 2026: a safe step-by-step system" |
| Title 30 to 60 | PASS | 56 chars, keyword first |
| Description 120 to 155 | PASS | 153 chars, keyword once |
| One unique query | PASS | "linkedin prospecting", gate check 4 |
| SERP file and skeleton | PASS | `docs/seo/serp/linkedin-prospecting.md`. The 4 new H2s come from the top-6 shared H2s (01-research.md) |
| Ranked-page rule | PASS | GSC and Bing hold no query data for this page (01-research.md, 2026-12-16), so it is unranked. Title, H1, meta and URL are unchanged anyway. All 11 existing H2s keep their wording and order. 4 H2s were added |
| Answer-first lede 40 to 80 words | PASS | 62 words |
| Value-add the top 3 lack | PASS | seven-gate figure, warm-signal table, metrics table, worked 173-character note |
| FAQ 4 to 8, FAQPage matches visible text | PASS | 7 visible and 7 in FAQPage, matching word for word. No question repeats an H2 |
| Conclusion H2, 2 to 4 sentences, one link, no template opener | PASS | 3 sentences. The one link goes to /guides/ideal-customer-profile-for-linkedin. It opens "LinkedIn prospecting rewards the dull parts" |
| Length | PASS (floor), flagged | About 4,759 words against a SERP median of about 2,400, roughly twice the median. Trimming removes live text, so that is the owner's call. The candidates are the statistics H2 and the InMail H3 |
| No dashes, no emoji | PASS | gate checks 7 and 13 |
| Banned words | PASS | gate check 14 |
| No Sources section or Source column | PASS | gate check 10. The tables' first column header is a screen-reader-only "Compared" |
| Outbound links primary or neutral, in sentence, nofollow | PASS | 14 citations: 12 LinkedIn Help, RecruitingDaily and Social Media Today (news). All are rel nofollow noopener with target _blank. The only other outbound link is the product signup CTA (`SITE.app`), which is not a citation |
| No competitor names or domains | PASS | gate check 12 |
| Nora numbers from code | PASS | `PUBLIC_LIMITS`, `LINKEDIN_LIMITS`, `INVITE_NOTE_MAX_CHARS` and `dailyInviteCap` are imported. 05-rater.md recomputes them |
| LinkedIn facts dated and traced | PASS | each is dated ("As of October/December 2026") and linked. Re-fetched 2026-12-16 (05-rater.md) |
| No results claims, no invented people | PASS | the example note is labelled invented. The byline is Scout (a product teammate) |
| One home per fact | PASS | Sales Navigator pricing and filters, note mistakes, first message, follow-ups and withdrawal each link out to their own page |
| 3+ in-sentence internal links, each URL once, no self link | PASS | 19 unique URLs in-sentence (21 hrefs, counting the 2 section anchors). Gatekeeper fix: the duplicate ICP link and the 4th link to the without-Sales-Navigator page were removed (see below). The pre-existing #taxonomy and #boolean section links are kept as links to distinct sections |
| Home link in first 30% | PASS | "Nora, the AI SDR for LinkedIn" sits at 2.8% of the article text |
| Every internal href resolves | PASS | gate check 5 |
| Inbound links 3+ | PASS | 3 other files hold 4 in-sentence links: ideal-customer-profile-for-linkedin (2), linkedin-prospecting-without-sales-navigator, for/agencies. Read next cards are not counted |
| Product links absolute | PASS | signup goes to https://app.norasdr.com/signup |
| Media | PASS | the drawn `/og/article` card is the og:image, plus the page's own seven-gate figure and 2 tables. No `<img>`, no screenshots, no logos |
| URL unchanged, prerendered, logo, analytics | PASS | static .html in the build. Organization logo /logo.png. Gate checks 8, 15 and 16 |
| Overlap with own pages 10% or less | PASS | 2.7% max (linkedin-follow-up-after-connection), 6-word shingles on the rebuilt page |

## Rater (05-rater.md)
Round 2: answers fast 93, information gain 92, accuracy 94, flow 91, voice 92, title and meta 92, zero overlap 96. PASS (90 or higher on every dimension).

## Gatekeeper fixes (body only)
- Step 1 linked /guides/ideal-customer-profile-for-linkedin, and so did the Conclusion. This was already on the live page. The Step 1 sentence is now plain text: "...is in our guide to building an ideal customer profile, linked in the conclusion below."
- The new Sales Navigator H2 added a 4th link to the without-Sales-Navigator page (#worth-it). It is now plain text: "...covered once, in the guide to prospecting without Sales Navigator linked in step 2."
- `rendered.txt` was updated to match. Rebuilt and every check above run again after the edit.

## Issues
None blocking. Length is flagged for the owner (above). Nothing deploys until the owner says "deploy".

STATUS: READY TO DEPLOY
