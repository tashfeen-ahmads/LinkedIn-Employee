# norasdr.com SEO audit, 14 Dec 2026 (read-only)

Scope: the live marketing site (Next.js 15 on Netlify, routes in `apps/web/src/app/(marketing)`, registry `apps/web/src/lib/seo-content.ts`). Nothing was deployed, committed or edited in site code. Measured against the 10-12 plan (`docs/seo/seo-plan.md`/`.json`, `seo-signals.md`), the Textivo system (`~/Documents/Textivo SEO/`), the ReferralNova system (`~/Documents/ReferralNova/seo/`) and `~/Documents/Blogging/SEO-Site-Playbook.md` (sections 3, 3a-3d, 4b, 4c, 4d).

How it was run: curl crawl of all 50 sitemap URLs with a Googlebot smartphone UA (raw HTML parsed for title, meta, H1/H2, canonical, robots, JSON-LD, links, images, words); redirect, 404, llms.txt, feed and app-host checks; PSI mobile through `~/tools-src/claude-seo` (`pagespeed_check.py`); a GSC API attempt on `sc-domain:norasdr.com`; `node scripts/seo-check.mjs` (read-only, no network); 2 web searches. No Semrush and no bulk keyword pulls.

---

## 0. Verdict in five lines

1. **Every one of the 47 planned URLs is live** (200, self canonical, indexable, in the sitemap), plus /privacy, /terms and /for. That is 50 sitemap URLs. Nothing is missing and nothing is thin by word count. The 10-12 plan was built in full, but nothing has moved since 5 Nov: 43 lastmods are 10-12, 2 are 10-13 and 5 are 11-05.
2. **There is no measurement.** Search Console has no data the API can reach. The account gets "Permission denied" on `sc-domain:norasdr.com`, there is no google-site-verification meta, no DNS TXT and no msvalidate tag, and `/BingSiteAuth.xml` returns 404. norasdr.com is not among the 13 sites `seo_pull.sh` knows. The marketing pages carry no analytics tag. CrUX has no data. A web search for "norasdr.com Nora AI SDR LinkedIn" does not return the site, and the name "Nora" collides with other "Nora AI" products.
3. **Technical health is good.** Home and a guide both score 100/100/100/100 on PSI mobile (LCP 1.2 s, CLS 0, TBT 0-60 ms). Canonicals, redirects, 404s, robots.txt, llms.txt, feed.xml and the IndexNow key are all in place. The weak spots: Netlify edge misses on 47 of 50 pages (TTFB up to 5.8 s, and 1 fetch failed once), and app.norasdr.com serves every marketing page with a 200.
4. **The content breaks most of the owner's hard rules.** Title differs from H1 on 41 of 50 pages. 38 pages have a "Sources" H2. No article has a Conclusion. Competitor names appear in non-comparison guides. Articles average about 2,300 words (range 1,972-3,855). Banned or style-list words appear: "honest" 22 times, "verified" 14, "sources say" 8. Content pages have no body `<img>` and no featured image (the og image is a generated text card). The plan predates playbook 3b (SERP-pattern titles), so no titles were checked against ranked competitors.
5. **The system is missing.** Nora has a good local check (`scripts/seo-check.mjs`, 8/8 PASS today) and a manual IndexNow script. It has none of the daily GSC report, Monday audit, 5-agent pipeline with fresh rater and gatekeeper, build-time publish gate, SERP files, AEO/GEO lane, off-site kit, video, extension or daily log that Textivo and ReferralNova run.

---

## 1. Current state

### 1.1 Technical

| Check | Result | Note |
|---|---|---|
| robots.txt | 200. `*` allow, disallows /app/ /admin/ /api/ /auth/ /invite/ /book/ /unsubscribe /onboarding /login /signup /forgot /reset-password. Separate group for Bingbot, OAI-SearchBot, PerplexityBot. Sitemap line present | Fine. GPTBot, ClaudeBot and Claude-SearchBot fall under `*` (allowed). |
| sitemap.xml | 200, 50 URLs, all 200, all match canonicals. 38 `image:image` entries pointing to `/og/article/...` | lastmod is date-only midnight UTC. `priority` and `changefreq` are present (the Textivo add-on says drop them). No content date after 2026-11-05. |
| Canonical | Self canonical on all 50, absolute https apex | OK |
| Host variants | http to https 301; www to apex 301; trailing slash 308 to no-slash; `/Pricing` 404; unknown path 404; `/index.html` 404 | OK |
| **app.norasdr.com** | `/pricing`, `/how-it-works`, `/guides/...` return **200** with canonical to the apex. `/login` is `index, follow`. The subdomain also serves `/sitemap.xml` | The 10-12 plan asked for a 301 from the app host. Today it is a full duplicate host held together only by canonicals. **MED** |
| robots meta | **No `<meta name="robots">` on any page.** The root layout sets `max-image-preview:large, max-snippet:-1`, but page-level metadata drops it | LOW. Default behaviour is fine. The plan wanted max-image-preview:large. |
| Caching / TTFB | `cache-control: public,max-age=0,must-revalidate`. Netlify Edge `fwd=miss` on 47/50 (only "Next.js; hit"). TTFB median 0.88 s, 5 pages over 3 s (max 5.8 s), total up to 9.6 s. 1 of 50 fetches failed on the first crawl (`/guides/safest-linkedin-automation-tool`, fine on retry). PSI failed twice with dropped connections | **MED.** Same class of risk as Textivo's stall item H-1: slow or failed fetches throttle crawl rate on a new domain. |
| PSI mobile (lab) | `/`: perf 100, a11y 100, BP 100, SEO 100. FCP/LCP 1.2 s, TBT 60 ms, CLS 0, SI 1.8 s. `/guides/linkedin-prospecting`: 100/100/100/100, LCP 1.2 s. `/pricing`: PSI request dropped twice | Lab is excellent. Field (CrUX) has no data for the origin. |
| llms.txt | 200, generated from the registry | OK. Not a ranking lever. |
| feed.xml | 200, 32 items | No `<link rel="alternate" type="application/rss+xml">` in the head (the plan asked for it). LOW |
| IndexNow | Key `c3fdb5b9...txt` live (200). `scripts/indexnow.mjs` exists, run by hand | No record of runs. Not wired to deploy. |
| HSTS | `max-age=31536000` (no includeSubDomains) | Owner decision 12-11 says HSTS 1 year + includeSubDomains. LOW |
| Search Console / Bing | No verification tag (`NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and `NEXT_PUBLIC_BING_SITE_VERIFICATION` unset), no DNS TXT (DNS on Vercel), GSC API permission denied, Bing API error | **HIGH: no measurement.** Owner action (section 3, P0-1). |
| Analytics | No GA4, gtag or Plausible script on marketing pages | **HIGH** for conversion measurement. Owner decision. |
| Schema | Home: Organization, WebSite, SoftwareApplication (+Offer), FAQPage. Guides: Article + WebPage + BreadcrumbList + FAQPage. Tools: + WebApplication/Offer. Hubs: CollectionPage + ItemList. All parse; @context https | Issues: (a) **Organization logo = `https://norasdr.com/og`**, a 1200x630 text card, not a square logo. (b) `/linkedin-automation-limits` Article `datePublished/dateModified = 2026-09-10`, while the sitemap says 2026-10-12, and its schema `image` still uses the old title. (c) author = Organization (correct under the owner's no-invented-people rule). (d) No `sameAs` (no LinkedIn page or profile URLs). FAQ rich results are retired (May 2026), so FAQPage is Info only. |
| og/twitter | Every page has og:image (dynamic `/og?title=` or `/og/article/<path>`) and twitter card summary_large_image. og:type article on content pages | og image is a generated text card. There is no real featured image. |
| Internal links (seo-check) | 8/8 PASS: every registry path has a page, titles ≤60, descriptions ≤155, unique query per page, 0 broken hrefs, ≥2 inbound links from files, one H1, no dashes in page files | Body inbound links per content page are 3-9 (lowest: ai-personalized-linkedin-messages, linkedin-automation-tool-bans, best-time-to-send, withdraw-pending, artisan and should-you-add-a-note have 3 each). The other 21 pages get 49 each through nav/footer. |
| Dashes | No em/en dashes in rendered text | OK |

### 1.2 Content vs the owner's hard rules (measured on the live HTML)

| Rule (source) | Live state | Count |
|---|---|---|
| H1 = meta title, word for word (memory `feedback_h1_equals_meta_title`, playbook 4b agent 2, RN rulebook §1) | Title differs from H1 | **41 of 50.** Only /for, /guides, /tools, should-you-add-a-note, alternatives/waalaxy, expandi, dripify, for/consultants and for/professional-services match. The 10-12 plan itself wrote different H1s for 45 of 47 pages. |
| Title/meta/H1/H2 follow ranked competitors (3b, memory `feedback_competitor_structure_hard_rule`) | The plan has a "beat" list of 3 URLs per page (strengths and misses) but no SERP file with the top-10 titles, H1s, H2 lists and word counts | 0 of 47 pages have a 3b SERP file |
| No Sources section (memory `feedback_no_sources_section`, `feedback_no_sources_in_articles`, 4b) | "Sources" H2 at the end of every guide, alternative, tool and audience page and on /alternatives. Several H2s also carry "sources" in the heading ("Prices as of October 2026, with sources", "Cost and ramp time, sourced", "Why sources disagree...") | **38 pages** |
| FAQ + Conclusion on every article (3, 4b) | FAQ present on 41 pages; **no Conclusion H2 anywhere** (the last H2s are "Sources", "Read next" and a CTA heading) | 0 Conclusions |
| Articles 800-1,500 words; length = SERP median ±15% (3d, 3b) | Content articles 1,972-3,855 words with nav (seo-check: 88,238 article words over 38 pages, about 2,320 average). Hubs /for 353 and /tools 332, both nav-heavy | 38 pages over 1,500. 3d is a floor plus a target band. Whether these are "too long" depends on each SERP's median (3b), which was never measured. |
| No competitor names/domains in body (3d, 4b) | Names appear outside the /alternatives pages: best-ai-sdr-for-linkedin (HeyReach 9, Expandi 10, Waalaxy 9, Dripify 8, Artisan 9), safest-linkedin-automation-tool (HeyReach 6, Expandi 7, Waalaxy 7, Dripify 7), cloud-vs-browser-extension (Waalaxy 8, Linked Helper 4), ai-sdr-pricing (Artisan 14, 11x 12, Valley 6), linkedin-acceptance-rate (Expandi 12), linkedin-automation-tool-bans (HeyReach 39, Apollo 14), free-linkedin-automation-tool (Waalaxy 10), /guides hub | 6 /alternatives pages + the hub are the planned exception (see 3.4 tension). About 8 guides need a decision. |
| Banned and style words (3, RN §1, Textivo add-on) | "honest" ×22 (/security, /guides, best-ai-sdr, book-meetings, safest, ai-sdr-pricing...), "verified" ×14 (incl. the tool-bans title "what is verified"), "sources say" ×8 (a research-log phrase, on 5 alternatives pages + the note-limit guide), "seamless" ×7 (probably the company name Seamless.AI in the HeyReach story; check) | |
| Outbound links nofollow, neutral sources only (3, RN §1) | All outbound links are nofollow (OK). The alternatives and pricing pages link to competitor pricing pages | Allowed by the Textivo add-on for compare pages, banned by playbook 3 "Never a competitor". Tension, see 3.4. |
| Media: featured 1200x675 WebP ≤80 KB + 1 own infographic (4b agent 3, RN §1) | **0 `<img>` on any content page.** 28 pages have HTML/SVG figures (charts or tables in `<figure>`). og = generated text card | 38 pages without a featured image |
| Honest dates (3d) | Visible "Updated" dates on guides. lastmod moved only on 5 pages on 11-05. /linkedin-automation-limits schema date 09-10 does not match | 1 mismatch |
| Max 1 new URL/day; no templated families (3c) | All 19 "new" pages and 19 retitles shipped by 10-13 (the plan ran 1-25 as a wave). 5 /for/* audience pages share a template | Already done, so nothing to undo (URLs are never changed). It does raise the bar for anything added now. The /for/* pages need a 3c uniqueness check before any 6th. |

### 1.3 The 47 planned URLs: live status

All 47 exist. Status by plan column: **exists live: 47/47, missing: 0.** Thin by word count: none. The thinnest are the hubs /tools (332 words incl. nav), /for (353, not in the plan's 47), /security (579) and /about (603). Each is under 800 words, but hubs and trust pages are not articles under 3d.

\*Words = all visible text, nav and footer included (about 330 words of chrome per page). Sources H2 = a literal "Sources" heading.

| # | Path | Live | Title (chars) | H1 = title | Words* | Sources H2 | Lastmod | Planned kw |
|---|---|---|---|---|---|---|---|---|
| 1 | `/` | 200 | Nora: AI SDR that books meetings from LinkedIn for you (54) | NO | 1922 |  | 2026-10-12 | ai sdr for linkedin |
| 2 | `/how-it-works` | 200 | How an AI SDR works: LinkedIn automation with your approval (59) | NO | 2354 |  | 2026-10-12 | linkedin automation with human approval |
| 3 | `/linkedin-automation-limits` | 200 | LinkedIn connection request limit in 2026: every number (55) | NO | 1479 |  | 2026-10-12 | linkedin connection request limit |
| 4 | `/pricing` | 200 | Nora pricing: Pro and Autopilot, 14-day free trial (50) | NO | 1106 |  | 2026-10-12 | free ai sdr for linkedin |
| 5 | `/security` | 200 | Is an AI SDR safe for LinkedIn? Security at Nora (48) | NO | 579 |  | 2026-10-12 | is ai sdr safe for linkedin |
| 6 | `/about` | 200 | About Nora: the AI SDR built around account safety (50) | NO | 603 |  | 2026-10-12 | nora ai sdr |
| 7 | `/privacy` | 200 | Privacy Policy: Nora (20) | NO | 2439 |  | 2026-10-13 | (not in plan) |
| 8 | `/terms` | 200 | Terms of Service: Nora (22) | NO | 1693 |  | 2026-10-13 | (not in plan) |
| 9 | `/for` | 200 | LinkedIn lead generation by business type (41) | yes | 353 |  | 2026-10-12 | (not in plan) |
| 10 | `/guides` | 200 | LinkedIn outreach guides: limits, notes and prospecting (55) | yes | 1066 |  | 2026-11-05 | linkedin outreach guides |
| 11 | `/alternatives` | 200 | LinkedIn automation tools compared on safety and price (54) | NO | 2040 | yes | 2026-10-12 | linkedin automation tools |
| 12 | `/tools` | 200 | Free LinkedIn outreach tools: limits and note checker (53) | yes | 332 |  | 2026-10-12 | free linkedin outreach tools |
| 13 | `/guides/best-ai-sdr-for-linkedin` | 200 | Best AI SDR tools for LinkedIn in 2026: how to choose (53) | NO | 3819 | yes | ? | best ai sdr tools |
| 14 | `/guides/linkedin-account-restricted` | 200 | LinkedIn account restricted? How to fix it and restart (54) | NO | 3215 | yes | ? | linkedin account restricted |
| 15 | `/guides/book-meetings-from-linkedin` | 200 | How to book meetings from LinkedIn: reply to calendar (53) | NO | 3855 | yes | ? | how to book meetings from linkedin |
| 16 | `/guides/linkedin-follow-up-after-connection` | 200 | Follow-up message after a LinkedIn connection is accepted (57) | NO | 2287 | yes | ? | follow up message after linkedin connection accepted |
| 17 | `/guides/linkedin-prospecting` | 200 | LinkedIn prospecting in 2026: a safe step-by-step system (56) | NO | 3790 | yes | ? | linkedin prospecting |
| 18 | `/guides/ideal-customer-profile-for-linkedin` | 200 | Ideal customer profile for LinkedIn outreach (+ template) (57) | NO | 2554 | yes | ? | ideal customer profile for linkedin outreach |
| 19 | `/guides/linkedin-prospecting-without-sales-navigator` | 200 | LinkedIn prospecting without Sales Navigator: what you lose (59) | NO | 2665 | yes | ? | linkedin prospecting without sales navigator |
| 20 | `/guides/linkedin-connection-note-character-limit` | 200 | LinkedIn connection note character limit: 200 or 300? (53) | NO | 2088 | yes | ? | linkedin connection note character limit |
| 21 | `/guides/safest-linkedin-automation-tool` | 200 | Safest LinkedIn automation tool: 8 checks before you pick (57) | NO | 3136 | yes | ? | safest linkedin automation tool |
| 22 | `/guides/best-time-to-send-linkedin-connection-requests` | 200 | Best time to send LinkedIn connection requests, and pace (56) | NO | 2493 | yes | ? | best time to send linkedin connection requests |
| 23 | `/guides/ai-sdr-pricing` | 200 | AI SDR pricing in 2026 vs the cost of hiring an SDR (51) | NO | 2801 | yes | ? | ai sdr pricing |
| 24 | `/guides/withdraw-pending-linkedin-invitations` | 200 | Withdraw pending LinkedIn invitations: when and why (51) | NO | 2197 | yes | ? | withdraw pending linkedin invitations |
| 25 | `/guides/should-you-add-a-note-linkedin` | 200 | Should you add a note to a LinkedIn connection request? (55) | yes | 2025 | yes | ? | should i add a note to linkedin connection request |
| 26 | `/guides/ai-personalized-linkedin-messages` | 200 | AI personalized LinkedIn messages you can actually check (56) | NO | 2932 | yes | ? | ai personalized linkedin messages |
| 27 | `/guides/linkedin-acceptance-rate` | 200 | LinkedIn connection acceptance rate: benchmarks and fixes (57) | NO | 2402 | yes | ? | linkedin connection acceptance rate |
| 28 | `/guides/linkedin-follow-up-sequence` | 200 | LinkedIn follow-up sequence: timing, count, when to stop (56) | NO | 2358 | yes | ? | linkedin follow up sequence |
| 29 | `/guides/is-linkedin-automation-legal` | 200 | Is LinkedIn automation illegal? Terms, law and GDPR (51) | NO | 3309 | yes | ? | is linkedin automation illegal |
| 30 | `/guides/ai-sdr-vs-human-sdr` | 200 | AI SDR vs human SDR vs agency: an honest comparison (51) | NO | 2357 | yes | ? | ai sdr vs human sdr |
| 31 | `/guides/is-linkedin-automation-safe` | 200 | Is LinkedIn automation safe? What gets accounts restricted (58) | NO | 2906 | yes | ? | is linkedin automation safe |
| 32 | `/guides/linkedin-weekly-invitation-limit` | 200 | LinkedIn weekly invitation limit in 2026: reset and recovery (60) | NO | 2984 | yes | ? | linkedin weekly invitation limit |
| 33 | `/guides/linkedin-warm-up-schedule` | 200 | How to warm up a LinkedIn account: week-by-week schedule (56) | NO | 2827 | yes | ? | how to warm up linkedin account |
| 34 | `/guides/linkedin-connection-request-templates` | 200 | LinkedIn connection request templates under 200 characters (58) | NO | 3214 | yes | ? | linkedin connection request templates |
| 35 | `/guides/cloud-vs-browser-extension-linkedin-automation` | 200 | Cloud vs Chrome extension LinkedIn automation: safer? (53) | NO | 2384 | yes | ? | cloud vs chrome extension linkedin automation |
| 36 | `/guides/linkedin-automation-tool-bans` | 200 | HeyReach ban: what is verified about LinkedIn's 2026 action (59) | NO | 1972 | yes | ? | heyreach ban |
| 37 | `/alternatives/artisan` | 200 | Artisan AI alternatives: an AI SDR built for LinkedIn (53) | NO | 2488 | yes | ? | artisan ai alternatives |
| 38 | `/alternatives/phantombuster` | 200 | PhantomBuster alternatives for outreach, not scraping (53) | NO | 2510 | yes | ? | phantombuster alternatives |
| 39 | `/alternatives/heyreach` | 200 | HeyReach alternatives for a single rep on their own profile (59) | NO | 2559 | yes | ? | heyreach alternatives |
| 40 | `/alternatives/waalaxy` | 200 | Waalaxy alternatives: a note for every person, free to try (58) | yes | 2524 | yes | ? | waalaxy alternatives |
| 41 | `/alternatives/expandi` | 200 | Expandi alternatives: an AI SDR that writes and books (53) | yes | 2495 | yes | ? | expandi alternatives |
| 42 | `/alternatives/dripify` | 200 | Dripify alternatives: personal notes and human approval (55) | yes | 2431 | yes | ? | dripify alternatives |
| 43 | `/tools/connection-note-checker` | 200 | LinkedIn connection note checker: length, links and pitch (57) | NO | 1458 | yes | ? | linkedin connection note checker |
| 44 | `/tools/linkedin-limit-calculator` | 200 | LinkedIn connection limit calculator: safe daily and weekly (59) | NO | 1482 | yes | ? | linkedin connection limit calculator |
| 45 | `/for/small-business` | 200 | LinkedIn lead generation for small business, no sales team (58) | NO | 1484 | yes | ? | linkedin lead generation for small business |
| 46 | `/for/agencies` | 200 | LinkedIn lead generation for agencies, without the risk (55) | NO | 1658 | yes | ? | linkedin lead generation for agencies |
| 47 | `/for/consultants` | 200 | LinkedIn lead generation for consultants and coaches (52) | yes | 1378 | yes | ? | linkedin lead generation for consultants |
| 48 | `/for/b2b-saas` | 200 | LinkedIn outreach for SaaS founders: founder-led outbound (57) | NO | 1518 | yes | ? | linkedin outreach for saas founders |
| 49 | `/for/professional-services` | 200 | LinkedIn lead generation for professional services firms (56) | yes | 1396 | yes | ? | linkedin lead generation for professional services |
| 50 | `/free-linkedin-automation-tool` | 200 | Free LinkedIn automation tool: try a full AI SDR for 14 days (60) | NO | 1951 | yes | ? | free linkedin automation tool |

The plan rows that did not ship as written: the `/` title is "Nora: AI SDR that books meetings from LinkedIn for you" (plan: "...that keeps your account safe"), and its H1 "Turn LinkedIn connections into real sales opportunities with AI." matches neither the plan nor the title. /security H1 "Your account, your data, your call." and /about H1 "Built around the thing that actually goes wrong." are slogans, not keyword H1s. /pricing H1 is just "Pricing".

### 1.4 Visibility

- GSC: not readable. The plan's measurement items (verify GSC + Bing, submit sitemap, watch Bing AI Performance) have no evidence of being done.
- Web search: the site does not appear for its own name plus domain. "Nora" is taken by several unrelated AI products, so the entity needs a qualifier ("Nora SDR", "Nora AI SDR for LinkedIn") everywhere off-site.
- The 6-week freeze since 11-05 plus no indexing requests means Google is probably holding most of the 50 URLs as "Discovered/Crawled, not indexed". RN saw the same on a young domain. Confirm in GSC first (P0).

### 1.5 Product truth note (for the rater, not a finding against the site)

The 12-10 product audit (memory) recorded 3,604 invites, 711 accepted, 127 replies and 0 meetings booked across live workspaces. Home and title copy says Nora "books meetings from LinkedIn for you". That is a capability claim, not a results claim, so it is allowed. The fact checker (agent 4) must still make sure no page implies results, numbers of customers or meetings that are not real. RN's 12-10 "public truth" pass is the model. Publishing Nora's own aggregate data (for example an acceptance-rate benchmark) would be strong first-party content, but only with the owner's OK and only if it is true at publish time.

---

## 2. Gap vs the Textivo and ReferralNova systems

### 2.1 What the Textivo "daily automation" actually is (for replication)

It is **not a cron job.** There is no crontab, launchd agent or scheduled task on this Mac for Textivo. It is a **daily Claude session on weekdays, started by the owner**, that follows a fixed order and writes dated folders. Evidence: 23 daily logs in `05-daily/` (2026-11-11 to 2026-12-14, Mon-Fri). The scripts are plain Python/zsh, run by the session. Textivo is also NOT in `seo_pull.sh`: its GSC data comes from Search Console exports in Chrome ("Tashfeen's MacBook Air" profile).

**Daily order (from `05-daily/2026-12-14.md`):**

1. **GSC progress report** to `01-gsc-<date>/`
   - Input: GSC UI exports (Queries, Pages, Countries, Devices, Search appearance, Filters CSVs) for 4 windows into `raw-28v28/`, `raw-14v14/`, `raw-7v7/`, `raw-90d/`.
   - `scripts/analyze.py <dir>`: splits brand and non-brand with a regex, classifies each query as improving (+3 pos), declining (-3), new, lost or flat, and writes `00-all-queries-14v14.csv`, `01-improving.csv`, `02-declining.csv`, `03-new-queries.csv`, `04-lost-queries.csv`, `05-top10-zero-clicks.csv` (pos ≤10, ≥5 impr, 0 clicks), `06-longtail-top6-no-click-gain.csv` (4+ words, pos ≤6), `07-striking-distance-pos8-20.csv` (≥20 impr), `08-pages-14v14.csv`, plus non-brand impressions by position bucket (1-3/4-10/11-20/21-50/51+).
   - Output: `GSC-REPORT-<date>.md` with a headline table (28v28/14v14/7v7), a "why" diagnosis (brand spike, AI Overview checks), improving/declining/zero-click lists and a decision (for example "no retitles until 24 Dec").
2. **Monday full technical audit** to `00-audit/audit-<date>/`
   - `scripts/crawl.py`: every sitemap URL with a Googlebot smartphone UA and a Chrome UA, 30 s timeout, 1 retry, raw HTML saved per URL, `pages.json` + `links.json`.
   - `analyze.py`: status, canonical, noindex, H1 count, title/meta lengths and duplicates, JSON-LD parse, broken links, contextual (body-only) inbound counts, click depth, orphans.
   - `tech.sh`: headers, redirects, TLS, robots, sitemap. `stall.sh`: 50 sequential new-connection requests (connect/TLS/TTFB/total). `lh.sh`/`lh2.sh` + `lh_table.py`: local Lighthouse, 2 runs, mobile and desktop on 5 page types. `render_og.py`: og image. PSI JSON when the keyless quota allows.
   - Output: `AUDIT-<date>.md` with HIGH/MED/LOW findings, "checks that passed", drafted fixes (commit list) and DEV items for the developer.
   - Weekly add-on checks (`PLAYBOOK-ADDON-claude-seo.md` §A): drift baseline and compare after every publish, robots 5xx watch, AI crawler groups (RFC 9309), schema hygiene, image byte budgets, CWV p75 + 20% regression gate, click depth ≤3, GSC URL Inspection on key URLs, TLS expiry, back-button hijack check.
3. **One article a day through the 5-agent pipeline** to `06-content/dayNN-<slug>/`
   - Agent 1: `SERP.md` + `dfs_dayNN.py` (DataForSEO: SERP, PAA, volume; spend logged to `spend.csv`, about $0.02-0.03 per article) + `fetch_pages.py` (competitor text into `competitors/`) leading to `01-research.md`.
   - Agent 2: `03-outline.md`, then `04-article.js` (v1..vN), built against `06-content/BLOG-WRITER-BRIEF.md` + `04-rewrite/WRITER-BRIEF.md` + `keyword-owners.md`.
   - Agent 3: media, `render_media.py` (cover WebP + own SVG charts).
   - `check.py` (mechanical gate, exit 1 on fail): keyword in title/H1/intro, band 1,100-1,900 words, banned and forbidden claim lists, GSM-7 template lengths, link allowlist, legal line, 7-gram overlap vs competitor pages, 8-gram overlap vs all live pages.
   - Agent 4: fresh cold rater per round (`05-audit-vN.md`, `COLD-READ-BRIEF.md`), every dimension 90+.
   - Agent 5: gatekeeper, `REPORT.md` with commits, preview checks (200, title/meta, 1 H1, canonical, JSON-LD parse, image md5, sitemap, inbound links).
   - **Draft only. Publish only on the owner's word.** After publish: GSC Request indexing + Bing.
4. **Comparison and pricing posts** (`08-compare-pages/`): `COMPETITOR-POST-BRIEF.md`, dated `pricing-checks/` (re-read on publish day, 90-day freshness rule), research, research audit, outline, cold read (6 dimensions incl. Fairness), `06-playbook-check-*.md`, `STATUS.md`.
5. **Video and social** (`10-youtube/`): `yt_suggest.py`/`yt_serp.py` keyword pull, `render_queue.sh` + `watchdog.sh`, `shorts-kit/make_short.py`, `build_daily.py` into dated `publish/` folders, `POSTED-LOG.md`. 1 long + 2 Shorts a day prepared; posted only on the owner's word.
6. **Off-page** (`09-offpage/`): `TEXTIVO-LINK-PLAN.md`, `links-log.csv`, `daily/<date>-plan.csv`. Note: the add-on's owner rules say "no off-page work for Textivo". The folder exists, so check which rule is current before copying it.
7. **Chrome extension** (`12-chrome-extension/`): a keyword-led MV3 tool (SMS character counter) whose Web Store listing links to the site. Owner pays the $5 fee and uploads.
8. Supporting: `scripts/` (DataForSEO seeds, volume, competitors, `cluster.py`, `build_master_keywords.py`, `page_gates.py`, `overlap_links.py`, `onpage.py`), `report/` PDFs, and `11-mca-engine/` (a niche programmatic plan).

### 2.2 ReferralNova system (summary)

- `RULEBOOK.md`: one checklist for every public page and change. The 6-agent system (research+SERP, writer, director/editor, media, fresh cold rater with 7 dimensions at 90+, fresh gatekeeper ending in `STATUS: READY TO DEPLOY`).
- **Build-time publish gate** `apps/web/scripts/publish-gate.mjs`: runs inside the Netlify/CI build. Checks title = H1, lengths, canonical, noindex, dashes, emoji, banned words, alt/width/height, body image, own og image, FAQ, 3+ in-sentence links, home link, nofollow outbound, duplicates and 3+ inbound links. Baseline JSON may only shrink.
- Deploy protocol: owner says "deploy", health check, live check, IndexNow, GSC Request indexing (shared quota order in `indexing-*.md`), Bing URL submission, PROGRESS.md log, 7-day read.
- claude-seo gate layer (playbook 4c): page_checks, validate-schema, content_quality/verify, drift baseline/compare, agentic_check, PSI + 375 px screenshot.
- SEO API: `seo_pull.sh referralnova.com` (GSC, GA4, PSI, Bing).
- `SEO-PLAN-2026-12-09.md`: lanes A (indexing) to G (measurement), daily order, targets, owner decisions.
- `AEO-GEO-PLAN-2026-12-11.md` (Lane H): answer capsules, llms.txt v2, entity sameAs, facts block, question FAQs from GSC AI-style queries, Bing AI Performance and GSC generative-AI report weekly, monthly 20-prompt panel.
- `OFFSITE-AI-KIT-2026-12-11.md`: standard facts block, profile order (Crunchbase, G2, Capterra, AlternativeTo, Product Hunt, SaaSHub), listicle outreach email, review asks. Owner or founder sends.
- Free tools lane, browser smoke test before pushing main, design skill.

### 2.3 Gap matrix

| Capability | Textivo | ReferralNova | Nora today | Gap |
|---|---|---|---|---|
| GSC access | Chrome exports | API (seo_pull) + Chrome for Request indexing | **None** (no verification evidence, API denied) | P0 |
| Bing Webmaster | Yes | Yes (IndexNow + submit) | Env var unset, API error | P0 |
| Analytics | GA4 | GA4 + server attribution | **None** on marketing pages | P0 (owner) |
| Daily GSC report (improving/declining/zero-click/striking) | `analyze.py`, daily | weekly | No | P0 |
| Monday technical audit (crawl, stall, Lighthouse) | Yes | audit folders | No (this audit is the first) | P1 |
| Drift baseline/compare | Add-on §A | 4c | No | P1 |
| SERP files (3b skeleton) per page | `03-serp/*.md` (77) | `SERP.md` per article | **0** | P0 before any title or H1 change |
| Keyword-owner map | `keyword-owners.md` | GSC query map | Registry `query` field + seo-check uniqueness (good) | Keep it, add a GSC overlap check |
| 5/6-agent pipeline, fresh rater, gatekeeper | Yes | Yes | Plan has "writing standard" only; no rater/gatekeeper record | P0 |
| Mechanical gate | `check.py`, `page_gates.py` (manual) | **publish-gate.mjs in the build**, shrink-only baseline | `seo-check.mjs` (manual, not in build; 7 checks) | P0: extend and wire into build |
| Owner-rule checks (title=H1, no Sources, Conclusion, banned words, competitor names, images) | In check.py | In the gate | **Not checked** | P0 |
| IndexNow on deploy | DEV item | `pnpm indexnow` per deploy | Script exists, manual, no log | P1 |
| GSC Request indexing routine | After publish | Lane A, quota order | None | P0 after verification |
| Daily log + PROGRESS | `05-daily/` | `PROGRESS.md` | None | P0 |
| Draft-only / owner "publish" | Yes | Owner "deploy" | Live branch pushes deploy straight to Netlify | P0 process rule |
| Browser smoke before push | n/a | Yes (12-10 outage rule) | `scripts/preflight.mjs` exists (check scope) | P1 |
| AEO/GEO lane | Add-on §C monthly snapshot | Lane H plan | llms.txt only | P1 |
| Off-site entity kit | n/a | Yes | None (and name collision) | P1 |
| Compare/pricing freshness rule | 90-day recheck | n/a | Competitor facts "as of October 2026", 2 months old | P1 |
| Off-page links | Plan + log | Lane E | None | P2, owner decision |
| YouTube / Shorts | Full kit | Tutorials | None | P2 |
| Chrome extension | Built | n/a | None | P2 (careful, see 3.5) |
| Free tools | Calculators | 2 live + toolkit | 2 live (note checker, limit calculator) | P1-P2 more |
| SEO API mapping | n/a (Chrome) | seo_pull | **Not mapped** | P0 |

---

## 3. Proposed Nora SEO rulebook and automation plan

Authority order (same as the other sites): (1) owner rules, (2) this rulebook, (3) the claude-seo add-on checks (`PLAYBOOK-ADDON-claude-seo.md`, playbook 4c). Where 1 and 3 clash, 1 wins.

### 3.1 Nora rulebook (draft for owner approval; proposed file `docs/seo/RULEBOOK.md`)

**Scope:** every public page on norasdr.com and every change to one: guides, alternatives, tools, /for pages, home, pricing, security, about and hubs.

**Meta and headings**
- Title = H1 word for word (the template may add a brand suffix to the title only). 30-60 characters, one focus keyword (the registry `query`), front-loaded.
- Title, H1, meta pattern and H2 order come from a SERP file (`docs/seo/serp/<slug>.md`: Google + Bing top 10 titles, metas, H1s, H2 lists and word counts). The skeleton is the H2s that 3+ of the top 6 share. Length is the median ±15% with an 800 floor.
- Description 120-155 characters (seo-check limit), keyword once, one concrete promise, no hook or CTA tail.
- Ranked pages (any query at pos ≤20 with 50+ impressions in 90 days, once GSC exists): title/H1/meta/H2 only with the owner's OK. Body-only work allowed.

**Structure**
- Answer-first intro of 40-80 words. One value-add (a table, worked example, checklist or tool) that the top 3 lack.
- FAQ of 4-8 real questions (from PAA and GSC), none repeating an H2. FAQPage markup must exactly match the visible FAQ.
- **Conclusion H2 of 2-4 sentences** with one contextual link.
- Articles 800-1,500 prose words unless the 3b SERP median is higher (then median ±15%).
- **No Sources section.** Citations go inline as nofollow links in the sentence that uses them, to neutral or primary sources: LinkedIn Help, LinkedIn User Agreement, GDPR text, court rulings.

**Writing**
- No em/en dashes, no emoji, no "!". Grade 7-8.
- Banned: unlock, seamless (except as a proper name), dive in, ultimate, game-changer, look no further, in today's world, unleash, complete guide, in conclusion, honest/honestly, verified, we tested, "sources say" and other research-log lines.
- Nora numbers (caps, ramp, note length) are imported from code (`PUBLIC_LIMITS`, `INVITE_NOTE_MAX_CHARS`), never retyped. This is already a Nora rule; keep it.
- LinkedIn facts are dated ("as of <month year>") and traced to the research file.
- Competitor names: only on the /alternatives/* pages and /alternatives (see 3.4). Never in guides, /for pages, home, pricing or tools.
- No results claims (meetings, reply rates, customer counts) unless the owner confirms the number and it is true on publish day.
- No invented people. Teammate bylines (Sage/Scout/Quinn/Reese) stay product parts and schema author stays Organization, as today.

**Links**
- 3+ in-sentence internal links, one in-sentence home link in the first 30%, each URL once, no self-links.
- 3+ in-sentence inbound links from related live pages, added the day a new page ships. "Read next" cards do not count (seo-check already separates them).
- Outbound links nofollow noopener, primary or neutral sources only. Competitor pricing links only on /alternatives/* (tension 3.4).

**Media**
- Featured image 1200x675 WebP ≤80 KB as og:image (replacing the text card on articles).
- At least 1 own infographic or diagram of the page's data (the existing `<figure>` charts count if exported as images with alt).
- No LinkedIn UI screenshots that show real people, no competitor logos, no fake dashboards. Every image has alt (10-125 characters), width and height. The first image is eager, the rest lazy.

**Indexing and dates**
- Max 1 new URL a day. No new templated families: /for/* stays at 5 unless a SERP proves a distinct intent and the page carries unique data.
- Never change, redirect or prune a live URL.
- lastmod and dateModified move only on a visible body change, written by hand in the registry (`updated`). Schema dates come from the same field (fixes the 09-10 mismatch).

**Agent system** (copy of RN §2 / playbook 4b):
1. Research + SERP (`SERP.md`, `01-research.md`, 3c test, overlap check vs the registry).
2. Writer.
3. Director/editor (overlap with own pages ≤10%, voice).
4. Media.
5. Fresh cold rater + fact checker (7 dimensions, 90+ each; recompute 5+ numbers; check every LinkedIn limit against code and dated sources).
6. Fresh gatekeeper (checklist + build gate green + 3 inbound links + `STATUS: READY TO DEPLOY`).

Then **draft only**: the owner says "deploy", followed by the live check, IndexNow, GSC Request indexing and Bing, and a log entry.

**Build gate:** extend `scripts/seo-check.mjs` into a rendered-HTML publish gate (like RN's) and run it in the Netlify build with a shrink-only baseline of today's failures (41 title≠H1, 38 Sources, 38 no Conclusion, 38 no featured image, etc.). New pages may never add to the baseline.

### 3.2 Nora-specific keyword research method (no other niche's rules reused)

Nora's niche is LinkedIn-native B2B outbound. The searchers are founders, consultants, agency owners and SDR managers. The query families that fit what the product actually does:
- (a) LinkedIn limits and account safety (product proof: caps and ramp in code).
- (b) Connection notes and follow-ups (product: per-person notes, note checker).
- (c) Choosing an AI SDR or automation tool (commercial).
- (d) Prospecting without heavy tooling (search filters, ICP).

Out of scope, as in the 10-12 plan: email outreach, data enrichment, recruiting, white-label.

Sources, in order, with no scripted bulk pulls:
1. **GSC queries** once verified: the first real demand signal. Apply Textivo's `analyze.py` buckets (striking distance, top-10 zero-click, long-tail top-6).
2. **Semrush sr04, manual UI only**: one keyword at a time for volume/KD on that day's candidate (memory rule: no scripted pulls).
3. **SERP reading by hand** for the 3b file (Google + Bing top 10, PAA, AI Overview presence and cited sources).
4. Optional **DataForSEO** with a per-article spend cap (Textivo pattern, about $0.03/article). It is not Semrush, but it needs owner OK for this project.
5. Community questions: r/sales, r/SaaS, r/LinkedInTips, LinkedIn Help forum. They count as PAA-style questions, not as volume.
6. **First-party data** (owner OK required): aggregate, anonymized acceptance and reply rates by note type or ramp week from Nora's own sends. This is the one asset no competitor page has.

Candidate gaps to research (not to build blindly; each must pass the 3c and overlap test against the 47 registry queries):
- "linkedin connection request generator" (deferred in the plan; needs the AI tool).
- "linkedin outreach benchmarks 2026" (needs own data).
- "linkedin inmail vs connection request" (merged as a FAQ; split only if the SERP shows its own intent).
- "how many linkedin connections per day", "linkedin pending invitations limit", "linkedin search limit / commercial use limit" (check overlap with /linkedin-automation-limits and the weekly-limit guide first; most become H2s there, not new URLs).
- "sales navigator alternatives" (data intent; probably drop).

### 3.3 Automation plan (phased)

**P0: this week (measurement + guardrails; mostly owner access, then code on a branch, draft only)**
1. **Owner:** verify `sc-domain:norasdr.com` in GSC with a DNS TXT record (DNS is on Vercel) or set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`. Add the claude-seo service account (or aimcarrom89) as a user. Import the site into Bing Webmaster from GSC. Submit the sitemap in both.
2. Add norasdr.com to `~/.config/claude-seo/google-api.json` "sites" (GSC + GA4 if one exists) and to playbook table 4d, so `seo_pull.sh norasdr.com 28` works. Owner decides on analytics: GA4 (as on the other sites) or none.
3. Baseline read: GSC Pages report (indexed vs Discovered/Crawled-not-indexed per URL), 90-day queries. Then a **Lane A indexing list** in the shared quota order (Lori first, then RN, then Nora, per existing owner priority; ask where Nora sits).
4. Create `docs/seo/PROGRESS.md` and `docs/seo/daily/<date>.md`, like Textivo `05-daily`.
5. Extend `seo-check.mjs` into a build gate. Add: title = H1, no "Sources" H2, Conclusion present, banned words, competitor names outside /alternatives, featured image + alt/width/height, 3 in-sentence inbound links, schema date = registry `updated`, Organization logo square. Shrink-only baseline. Wire it into the Netlify build command.
6. Technical fixes (one PR, owner deploy): 301 `app.norasdr.com/<marketing path>` to the apex (or noindex the marketing routes on the app host); edge caching for static marketing pages (`s-maxage` / ISR so Netlify Edge hits); square logo for Organization; `/linkedin-automation-limits` schema date and image; robots meta max-image-preview:large on pages; RSS `<link rel=alternate>`; HSTS includeSubDomains.

**P1: weeks 2-4 (conformity + daily rhythm)**
1. **Daily routine** (a weekday Claude session, owner-started; the Textivo model, no cron needed):
   - (a) `seo_pull.sh norasdr.com 28` + an adapted `analyze.py` producing the 00-08 CSVs and `GSC-REPORT-<date>.md` (brand regex `nora ?sdr|norasdr`).
   - (b) GSC Request indexing per the Lane A list.
   - (c) One new URL or 5 body-only upgrades through the 6-agent system.
   - (d) Deploy on the owner's word, then IndexNow (`node scripts/indexnow.mjs <paths>`), GSC + Bing, and a log entry.
   - If the owner wants it unattended later, the read-only part (pull + analyze + report) can become a scheduled cloud task. Publishing stays manual.
2. **Monday audit:** copy Textivo `audit-2026-12-14/scripts` (crawl.py, analyze.py, tech.sh, stall.sh, lh.sh, lh_table.py) with Nora's paths. Add drift baseline/compare (claude-seo) and the weekly CWV gate.
3. **Conformity batches, 5 pages a day, body-only first:**
   - Replace each Sources section with inline citations.
   - Add a Conclusion.
   - Remove "honest", "verified" and "sources say".
   - Strip competitor names from the non-alternatives guides.
   - Add a featured image + 1 own infographic.
   - Order: by GSC impressions once available. Before that: /linkedin-automation-limits, best-ai-sdr, linkedin-account-restricted, connection-request-templates, is-linkedin-automation-safe.
4. **Title = H1 alignment:** build a 3b SERP file per page first, then align title and H1 to the SERP pattern. Pages with no GSC traction go automatically. Pages with 50+ impressions go to the owner one by one (old vs new), the rule RN uses.
5. **AEO/GEO (RN Lane H, adapted):**
   - Entity: Organization sameAs (LinkedIn company page, founder profile only if the owner wants it), the consistent name "Nora SDR" in the description to separate it from other "Nora AI" products.
   - Answer capsules on /, /how-it-works, /linkedin-automation-limits and /security.
   - A dated facts block (caps, ramp, note length, trial, plans) on /pricing or /security.
   - Monthly prompt panel (ChatGPT, Perplexity, Gemini, Copilot, Claude; 15-20 category questions such as "safest LinkedIn automation tool", "AI SDR for LinkedIn", "Waalaxy alternative") and the weekly Bing AI Performance report.
6. **Competitor freshness:** re-check every competitor price/fact on the /alternatives pages (from October 2026, 90-day rule due January). Date each check in `docs/seo/pricing-checks/`.

**P2: month 2+ (authority and channels; each needs an owner decision)**
1. **Off-site entity kit (RN model):** Crunchbase, G2 (category: Sales Engagement / LinkedIn automation), Capterra, AlternativeTo (as an alternative to Waalaxy, Expandi, Dripify, HeyReach), Product Hunt launch, SaaSHub. Same name, line and logo. The owner creates the accounts; we draft every text.
2. **Off-page links:** 5-10/day naked or brand anchors on relevant threads only (memory rules 11-11, 12-10), logged in `docs/seo/offpage-log.csv`. The owner must say whether the network-site link rule applies to Nora (Textivo's owner rules say no off-page).
3. **Tools:** the AI connection-note writer (deferred in the plan; uses the day's URL slot) and a LinkedIn ramp/warm-up planner, only if the SERPs show tool intent. Each through the 6 agents.
4. **YouTube:** screen walkthroughs of the limit calculator and note checker, plus "is LinkedIn automation safe" explainers, with full transcripts and chapter titles that match questions. Use the Textivo `10-youtube` kit; the owner posts.
5. **Chrome extension (careful):** a standalone popup "LinkedIn connection note counter + limit tracker" that never reads or acts on linkedin.com pages, so it cannot be seen as automation and cannot contradict Nora's safety positioning. Web Store listing links to the site. Owner pays and uploads.
6. **Comparison "X vs Y" pages** stay deferred (the plan's rule: no first-hand testing). Revisit only with real tests the owner approves.

### 3.4 Tensions that need the owner's decision

1. **Competitor names vs /alternatives pages.** Owner rule 3d bans competitor names and domains in content. Nora has 6 /alternatives/* pages + the /alternatives hub (planned exception, as with RN /compare and Textivo compare posts), *and* about 8 guides that name competitors. `/guides/linkedin-automation-tool-bans` targets "heyreach ban" and names HeyReach 39 times; the keyword itself is a competitor name. Decide: keep alternatives only, or also the tool-bans page; scrub the rest.
2. **Outbound links to competitor pricing pages** (allowed by the Textivo add-on on compare pages, banned by playbook 3 "never a competitor").
3. **Sources sections** were a deliberate trust choice in the 10-12 plan ("every claim sourced and dated"). Owner rule: no Sources sections, citations inline only. Proposal: move each citation inline as a nofollow link. No facts are lost.
4. **Length:** articles run 2,000-3,800 words, against a target of 800-1,500. 3b says the SERP median wins. Proposal: measure each SERP before cutting anything, and never cut content that the SERP median supports.
5. **Title = H1 on 41 pages:** the plan deliberately split them. Bulk alignment is a heading change on possibly ranked pages. Needs GSC data first, then the owner's OK per page (RN rule).
6. **Analytics:** GA4 or none.
7. **Off-page for Nora:** yes or no.
8. **First-party data publication** (aggregate acceptance/reply rates).

### 3.5 What not to do (from the owner rules)

- Do not change, redirect, prune or merge any of the 50 live URLs.
- Do not add more /for/* or "LinkedIn automation for <industry>" pages (no templated families).
- No new URL wave: max 1 a day.
- Do not run scripted Semrush pulls.
- No invented reviewers, authors, ratings or testimonials. No AggregateRating.
- No date bumps without a visible change.
- No deploy without the gate PASS, the gatekeeper READY and the owner's "deploy".

---

## Files

- This report: `~/LinkedIn-Employee/docs/audit-2026-12-14/seo.md`
- Crawl data (temporary): `/private/tmp/claude-501/s/162414170175/scratchpad/pages.json`, `/private/tmp/claude-501/s/162414170175/scratchpad/raw/`, `/private/tmp/claude-501/s/162414170175/scratchpad/psi_bbaddf.json` (home PSI)
- Site checks: `~/LinkedIn-Employee/scripts/seo-check.mjs`, `~/LinkedIn-Employee/scripts/indexnow.mjs`, registry `~/LinkedIn-Employee/apps/web/src/lib/seo-content.ts`
- Textivo system: `~/Documents/Textivo SEO/PLAYBOOK-ADDON-claude-seo.md`, `05-daily/2026-12-14.md`, `01-gsc-2026-12-14/scripts/analyze.py`, `00-audit/audit-2026-12-14/scripts/`, `06-content/BLOG-WRITER-BRIEF.md`, `06-content/day09-mca-leads/check.py`
- ReferralNova system: `~/Documents/ReferralNova/seo/RULEBOOK.md`, `SEO-PLAN-2026-12-09.md`, `AEO-GEO-PLAN-2026-12-11.md`, `OFFSITE-AI-KIT-2026-12-11.md`
