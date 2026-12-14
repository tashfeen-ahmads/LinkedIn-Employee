# Nora publish rulebook (norasdr.com)

**Scope:** every public page on norasdr.com and every change to one: home, how it works, the limits page, pricing, security, about, the four hubs (/guides, /alternatives, /tools, /for), every guide, alternatives page, tool, audience page and the free-tool landing page. A one-line edit is a change.

**Authority, in order:** (1) the owner's hard rules, (2) this rulebook, (3) the claude-seo add-on checks (`~/Documents/Textivo SEO/PLAYBOOK-ADDON-claude-seo.md`, playbook 4c). Where 1 and 3 clash, 1 wins. Parent playbook: `~/Documents/Blogging/SEO-Site-Playbook.md` sections 3, 3a to 3d, 4b. Where it and this file differ, the stricter rule wins. Background: `docs/audit-2026-12-14/seo.md`, `docs/seo/seo-plan.md`, CLAUDE.md rule 60.

Status tags: **[GATE]** = enforced by `scripts/seo-check.mjs`, so a page that breaks it fails `pnpm build` and cannot deploy. **[AGENT]** = checked by the agents in section 2. A machine passing a page is not the page being good.

## 1. The checklist

### Meta and headings
- **[GATE]** The H1 is the `<title>` word for word, on every indexable page except /privacy and /terms. There is no prop for a different H1: `ArticleLayout` and `HubLayout` render the registry title, and the core pages share one `TITLE` constant between `metadata` and `<h1>`.
- **[GATE]** Title 60 characters or fewer, description 155 or fewer, one `query` per page and no two pages sharing one (registry `apps/web/src/lib/seo-content.ts`).
- **[AGENT]** Title 30 to 60 characters, keyword first, no stacking. Description 120 to 155 characters, keyword once, one concrete promise, no hook or CTA tail.
- **[AGENT]** Title, H1, meta pattern and H2 order come from a SERP file (`docs/seo/serp/<slug>.md`: Google and Bing top 10 titles, metas, H1s, H2 lists, word counts, page type). The skeleton is the H2s that 3 or more of the top 6 share.
- **[AGENT]** Ranked pages (any query at position 20 or better with 50+ impressions in 90 days): title, H1, meta and H2s change only with the owner's OK, one page at a time, old against new. Body-only work is allowed and still runs section 2.

### Structure (every article: guides, alternatives, tools, /for pages, the landing page, /linkedin-automation-limits)
- Answer-first opening of 40 to 80 words (the `lede`).
- At least one value-add the top 3 lack: a table, worked example, checklist, calculator or drawn figure.
- **[GATE]** A FAQ (4 to 8 real questions from PAA and GSC, none repeating an H2) with FAQPage markup that matches the visible FAQ exactly. FAQ rich results ended in May 2026; never promise a SERP benefit from it.
- **[GATE]** A **Conclusion** H2 of 2 to 4 sentences in the page's own voice, with one in-sentence internal link. Not a template: never opening with "In conclusion", "To sum up", "In summary" or "Overall". `ArticleLayout` requires the `conclusion` prop.
- Length: 800 words is the floor. The target is the SERP median plus or minus 15% (3b). **Long pages are not cut until that median is measured** for the page.

### Writing
- **[GATE]** No em or en dashes and no spaced hyphen used as a dash, in the title, description or body. No emoji. Grade 7 to 8, short sentences.
- **[GATE]** Banned words: honest, honestly, honesty, verified, unverified, "sources say" (and other research-log lines such as "sources agree/disagree"), seamless (except inside the name Seamless.AI on /alternatives), unlock, dive in, deep dive, ultimate, game-changer, look no further, in today's world, unleash, complete guide, in conclusion, we tested, delve. The list lives in `BANNED` in the gate; add to both together.
- **[GATE]** **No Sources or References section, no heading saying "sources" or "sourced", no Source column in a table.** A claim from elsewhere carries its link in the sentence that makes it, as `<a rel="nofollow noopener" target="_blank">` with natural anchor words, never the word "source".
- Outbound links go to primary or neutral sources: LinkedIn Help and the User Agreement, laws and regulators, courts, news publications, research bodies. A vendor's own blog is never cited on a guide; keep the fact only if it stands without it.
- **[GATE]** **Competitor names and domains appear only on /alternatives and /alternatives/\*** (owner decision, 14 Dec 2026). Not in guides, /for pages, tools, home, pricing, security, about or the limits page: not in the body, title, description, a "Read next" card, a table or a link. On /alternatives pages, competitor facts are dated ("as of October 2026") and linked in the sentence to the competitor's own page where one exists, and re-checked every 90 days (`docs/seo/pricing-checks/`).
- Nora's numbers (caps, ramp, note length, trial length, plans) are imported from code (`PUBLIC_LIMITS`, `INVITE_NOTE_MAX_CHARS`, `lib/plans.ts`), never retyped. No dollar figure beside Nora's name (`team.test.ts`, rule 67).
- LinkedIn facts are dated and traced to a primary source. No results claims (meetings, reply rates, customer counts) unless the owner confirms the number and it is true on publish day.
- No invented people. Teammate bylines (Sage, Scout, Quinn, Reese) are parts of the product, and schema authorship stays the Organization.
- One home per fact (3a): a sub-topic the parent page answers is an H2 there, never a new article.

### Links
- 3 or more in-sentence internal links, one in-sentence link to the home page in the first 30%, each URL once, no self links.
- **[GATE]** Every internal href resolves; every content page has 2 or more inbound links from other files (target 3+ in-sentence, added the day a page ships). "Read next" cards do not count.
- Links into the product are absolute (`SITE.app`), never relative (`host-split.test.ts`).

### Media
- A featured image 1200x675 WebP at 80 KB or less as og:image (today the drawn `/og/article` card stands in; real featured images are a next step).
- At least 1 own figure of the page's data (the existing `<figure>` charts count).
- No screenshots showing real people, no competitor logos, no fake dashboards. Alt 10 to 125 characters, width and height on every image, first image eager, the rest lazy.

### Indexing, dates, technical
- **Never change, redirect or remove a live URL.** New pages only. At most 1 new URL a day. No new templated families: /for/\* stays at 5 unless a SERP proves a distinct intent and the page carries unique data.
- `updated` in the registry (or `PAGES` in `lib/site.ts`) moves only for a visible body change, written by hand. **[GATE]** Article schema `dateModified` equals the sitemap's lastmod.
- **[GATE]** Every indexable page is prerendered (static), so the CDN can keep it.
- **[GATE]** The Organization logo is the square `/logo.png`.
- **[GATE]** Analytics (GA4 behind the consent banner) is rendered by the marketing layout only, never inside the product (rule 15).
- app.norasdr.com answers marketing paths with a 301 to norasdr.com (`netlify.toml`); product paths stay on the app host.

## 2. The agent system (one agent per step; each must PASS before the next)

Work folder per page: `docs/seo/pages/<slug>/`.

| # | Agent | Output | PASS bar |
|---|---|---|---|
| 1 | Research + SERP | `SERP.md`, `01-research.md` | Skeleton from the top 6; intent in one line; page-type consensus %; PAA; a primary source per number; 3c uniqueness test; the focus query is no other registry page's query and overlaps none in GSC |
| 2 | Writer | `03-outline.md`, the page file | Section 1; skeleton kept; Nora numbers from code |
| 3 | Director / editor | `04-director.md` | Reads as one knowledgeable person helping one reader; fluff, hedges and research-log lines cut; overlap with our own pages 10% or less |
| 4 | Media | specs, WebP, alt list | Media rules in section 1 |
| 5 | Cold rater + fact checker (fresh agent, given only the rendered page text) | `05-rater.md` | 7 dimensions 0 to 100: answers fast, information gain, accuracy (recompute 5+ numbers, every LinkedIn limit against code and a dated source), flow, voice, title and meta, zero overlap. **90+ on every dimension**, at most 2 rounds plus one fix-and-confirm |
| 6 | Gatekeeper (fresh agent) | `06-playbook-check.md` | Section 1 item by item after the last edit; `pnpm build && pnpm typecheck && pnpm test` green, which includes the gate; claude-seo `page_checks.py` and `validate-schema.py` on the built HTML; 3+ inbound links; last line `STATUS: READY TO DEPLOY` |

**Draft only.** Nothing deploys without `STATUS: READY TO DEPLOY` and the owner saying "deploy".

## 3. The gate

`node scripts/seo-check.mjs` runs the source checks, plus the rendered checks when a build exists. `pnpm --filter @le/web build` runs `next build && node ../../scripts/seo-check.mjs --gate`, where a missing build is itself a failure, so the Netlify build fails on any [GATE] item above. There is no baseline file: on 14 Dec 2026 every page passed, so any failure is new. Lists to keep in step with this file: `BANNED`, `COMPETITOR_NAMES`, `COMPETITOR_DOMAINS` in the script.

## 4. Deploy and after
1. Owner says "deploy". Push, wait for the Netlify deploy, confirm it is live.
2. Live check: each changed URL returns 200, self canonical, index,follow, in the sitemap; app.norasdr.com/pricing returns 301 to norasdr.com/pricing; app.norasdr.com/app still works signed in; `cache-status` on a guide shows an edge hit on the second request.
3. IndexNow: `node scripts/indexnow.mjs <paths>`.
4. GSC (Mac Chrome): URL Inspection, then Request indexing, in the shared quota order (Lori first at reset, then the order the owner set).
5. Bing Webmaster: URL Submission.
6. Log it in `docs/seo/PROGRESS.md`. After 7 days, compare the URL's impressions and clicks against its baseline.

## 5. Environment (Netlify, site settings)
- `NEXT_PUBLIC_GA4_ID`: the GA4 measurement id (`G-...`). Unset, no analytics and no "Cookie settings" button render.
- `NEXT_PUBLIC_GSC_VERIFICATION`: the google-site-verification token. `NEXT_PUBLIC_BING_VERIFICATION`: the msvalidate.01 token. Unset, no tag renders. The older names `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and `NEXT_PUBLIC_BING_SITE_VERIFICATION` are still read.
- They are build-time variables: set them, then redeploy.
