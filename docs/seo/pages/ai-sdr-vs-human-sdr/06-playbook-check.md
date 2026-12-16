# 06 Gatekeeper: /guides/ai-sdr-vs-human-sdr

Fresh agent, 2026-12-16. Checked against RULEBOOK.md section 1, item by item, on the final page (the rater fixes included). Built HTML: `apps/web/.next/server/app/guides/ai-sdr-vs-human-sdr.html`.

## Meta and headings
- PASS [GATE] H1 = title word for word: "AI SDR vs human SDR vs agency: cost, ramp and risk compared".
- PASS [GATE] Title is 59 characters and the description 140. The registry query "ai sdr vs human sdr" belongs to this page only.
- PASS [AGENT] Title is 30 to 60 characters, keyword first, no stacking. Description is 120 to 155 characters, keyword once, one promise, no CTA tail.
- PASS [AGENT] SERP file `docs/seo/serp/ai-sdr-vs-human-sdr.md` exists. The existing H2 skeleton kept its order and wording.
- PASS [AGENT] Ranked-page rule: GSC has no query data yet (properties verified 2026-12-16), so the page is not ranked. The change is body-only anyway: URL, title, H1 and meta are unchanged.

## Structure
- PASS: answer-first lede of about 60 words.
- PASS: value-adds the top 3 lack. The three-way "who does each part" table with a do-it-yourself column, the hours worked example built from code, plus the cost bars and comparison table.
- PASS [GATE]: FAQ with 6 questions. None repeats an H2 ("Will AI replace SDRs?" was removed because the new H2 covers it). FAQPage markup lists the same 6 questions. No SERP benefit is promised.
- PASS [GATE]: Conclusion is 3 sentences in the page's own voice with one in-sentence internal link (/how-it-works). It has no template opener.
- PASS: length is 2,897 words in the rendered `<article>`, against a measured SERP median of about 3,000 (within 15%).

## Writing
- PASS [GATE]: no dashes and no emoji. Grade level is plain, with short sentences.
- PASS [GATE]: no banned words.
- PASS [GATE]: no Sources section or Source column. Every outside claim is linked in its own sentence with rel nofollow noopener and target _blank (Bridge Group, BLS, both Gartner links, the LinkedIn User Agreement, and LinkedIn Help a563153).
- PASS: outbound links go to primary or neutral sources only (research bodies, the regulator, LinkedIn). No vendor blogs.
- PASS [GATE]: no competitor names or domains. Prices are given by type of tool only.
- PASS: Nora's numbers come from code: `PUBLIC_LIMITS` (10, 35, 5 weeks, 100 a week, 30%) and `INVITE_NOTE_MAX_CHARS` (200). No dollar figure sits beside Nora's name (`team.test.ts` green).
- PASS: LinkedIn facts are dated and sourced. The 200 characters is dated December 2026 and links LinkedIn Help (fixed by the rater). The User Agreement is linked. No results claims.
- PASS: no invented people. The Sage byline is a teammate, and schema authorship is the Organization.
- PASS: one home per fact. Prices and cost per meeting point to /guides/ai-sdr-pricing, pacing to /linkedin-automation-limits, and notes to /guides/linkedin-connection-request-templates. Overlap is at most 4.8%, under the 10% limit.

## Links
- PASS: 7 in-sentence internal links, each URL once, no self links. They are /, /guides/ai-sdr-pricing#human-sdr-cost, /guides/linkedin-connection-request-templates, /linkedin-automation-limits, /for/small-business, /guides/best-ai-sdr-for-linkedin and /how-it-works. The rater removed the repeat links to /guides/ai-sdr-pricing and /how-it-works. The home link is at about 9% of the article words, inside the first 30%.
- PASS [GATE]: every internal href resolves. There are 4 inbound in-sentence links from other files: /guides/best-ai-sdr-for-linkedin, /guides/ai-sdr-pricing, /for/small-business and /for/b2b-saas. That meets the 3+ target, so no new links were needed.
- PASS: links into the product: none in the body. The CTA block uses the shared component.

## Media
- PASS (stand-in, per rulebook): og:image is the drawn `/og/article` card. Real featured images are a next step across the site.
- PASS: own figures are the comparison table, the CostBars chart, the who-does-what table and the stage chooser.
- PASS: no `<img>` elements (page_checks: 0 images), so the alt and dimension rules have nothing to apply to. No screenshots, logos or fake dashboards.

## Indexing, dates, technical
- PASS: the URL is unchanged and no new URL was added.
- PASS: `updated` is 2026-12-16 for a visible body change. [GATE] Article dateModified 2026-12-16 matches the sitemap.
- PASS [GATE]: the page is prerendered, the logo is /logo.png, and analytics run in the marketing layout only.

## Commands
- `pnpm --filter @le/web build`: green. SEO gate 18 passed, 0 failed (6 warnings, all pre-existing and none on this page).
- `pnpm --filter @le/web typecheck`: exit 0.
- `pnpm --filter @le/web test`: 76 files, 778 tests passed.
- claude-seo `page_checks.py --file` on the built HTML: 45 checks, 0 findings. Self canonical, index,follow.
- claude-seo `hooks/validate-schema.py` on the built HTML: exit 0. JSON-LD has WebSite, Organization, Article (dateModified 2026-12-16), BreadcrumbList, and FAQPage (6 questions, the same as the visible FAQ).

## Rater
05-rater.md final scores: 93, 92, 94, 91, 92, 92, 93. All are 90 or higher.

Draft only: nothing is pushed or deployed until the owner says "deploy".

STATUS: READY TO DEPLOY
