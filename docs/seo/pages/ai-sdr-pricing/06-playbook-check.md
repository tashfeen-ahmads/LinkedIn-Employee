# 06 Gatekeeper: /guides/ai-sdr-pricing

Fresh agent, 2026-12-16, after the last edit (rater fixes). Branch seo-b3-ai-sdr-pricing.

## Commands
- `pnpm --filter @le/web build`: PASS, SEO gate 18 passed, 0 failed (6 warnings, all in product files, none on this page).
- `pnpm --filter @le/web typecheck`: PASS.
- `pnpm --filter @le/web test`: PASS, 76 files, 778 tests (includes team.test, page-structure, host-split).
- claude-seo `scripts/page_checks.py --file` on the built HTML: 45 checks, 0 findings (2 header checks not run, no headers on a file).
- claude-seo `hooks/validate-schema.py` on the built HTML: exit 0, no issues.

## Section 1, item by item
### Meta and headings
- PASS H1 = title word for word ("AI SDR pricing in 2026 vs the cost of hiring an SDR"). [GATE]
- PASS title 51 chars, description 142 chars, unique query. [GATE]
- PASS title keyword first, no stacking; meta keyword once. Note for owner: meta ends "and where to start free", a soft CTA tail; unchanged from live, not touched because of the ranked-page rule.
- PASS SERP file `docs/seo/serp/ai-sdr-pricing.md` exists; skeleton kept.
- PASS ranked-page rule: title, H1, meta and existing H2 wording/order unchanged; work is body-only (two new H2s inserted, no existing H2 changed).
### Structure
- PASS answer-first lede, 66 words.
- PASS value-add the top 3 lack: cost per meeting, per qualified meeting with break-even, per invitation tables, yearly-cost figure.
- PASS FAQ: 7 questions, FAQPage markup matches (gate), none repeats an H2. Note: FAQ "Is there a free AI SDR?" sits close to the existing H2 "Is a free AI SDR worth it?" (existence vs worth; pre-existing, gate passes).
- PASS Conclusion H2, 3 sentences, own voice, one in-sentence internal link (/pricing). [GATE]
- PASS length: 3,571 rendered article words, over the 800 floor. Above the ~1,830 SERP median; rulebook says do not cut until measured per page. Flagged for the owner, not cut.
### Writing
- PASS no dashes, no emoji, no banned words. [GATE]
- PASS no Sources section or Source column. [GATE] External claims carry in-sentence nofollow links (Bridge Group, BLS, LinkedIn User Agreement, LinkedIn Help, Sales Navigator plans).
- PASS outbound links are primary (research body, federal agency, LinkedIn legal/help/plans). No vendor blog.
- PASS no competitor names or domains. [GATE]
- PASS Nora numbers from code (`PUBLIC_LIMITS`); no dollar figure beside Nora (team.test).
- PASS LinkedIn facts dated and traced (User Agreement Nov 3, 2025; Help Center as of Dec 2026). No results claims; assumptions labelled as the reader's.
- PASS no invented people; byline is Sage (product teammate).
- PASS one home per fact: cap derivation on /linkedin-automation-limits, agency detail on /for/agencies, linked not repeated.
### Links
- PASS in-sentence internal links: home (first 30%, "AI SDR for LinkedIn", no price beside it), /guides/best-ai-sdr-for-linkedin, /linkedin-automation-limits, /for/agencies, /guides/safest-linkedin-automation-tool, /guides/ai-sdr-vs-human-sdr, /pricing. No self links.
- PASS inbound: 4 in-sentence links from other pages (best-ai-sdr-for-linkedin, ai-sdr-vs-human-sdr, cloud-vs-browser-extension-linkedin-automation, alternatives/artisan). 3+ required. [GATE] all hrefs resolve.
- PASS product links absolute (host-split test green).
### Media
- PASS og:image is the drawn `/og/article/guides/ai-sdr-pricing` card (the rulebook's interim stand-in).
- PASS own figure of the page's data (yearly-cost chart `<figure>`). No screenshots, logos or fake dashboards; no `<img>` in the article.
### Indexing, dates, technical
- PASS URL unchanged; no new URL.
- PASS `updated` 2026-12-16 for a visible body change; dateModified 2026-12-16 = sitemap lastmod. [GATE]
- PASS prerendered static; Organization logo /logo.png; analytics in marketing layout only. [GATE]
- PASS self canonical https://norasdr.com/guides/ai-sdr-pricing.

## For the owner before merge
- Branch base is 491f69e (live branch tip), not the worktree's original HEAD; confirm before merging.
- Nothing pushed or deployed. Deploy waits for the owner to say "deploy".

STATUS: READY TO DEPLOY
