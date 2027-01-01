# norasdr.com SEO progress log

Rules: `docs/seo/RULEBOOK.md`. Last audit: `docs/audit-2026-12-14/seo.md`. Keyword plan: `docs/seo/seo-plan.md`. Newest entry first.

## 2027-01-01: New prices with a Referral Nova member rate, job changes guide

- Report `daily/2027-01-01.md`: 708 impressions, 3 clicks, position 68.8. Data ends 12-29. 52 of 59 indexed. Bing 65 in index, 0 impressions.
- **/guides/linkedin-prospecting, the biggest page by impressions, left the index on 1 January** ("Crawled - currently not indexed"). No technical fault. First job next session: shorten and sharpen the body, same URL, title and H1.
- Prices: Pro $49 a month or $490 a year, Autopilot $79 or $790. Referral Nova members $29 or $290, and $59 or $590. Rules in CLAUDE.md 67 and 84. Title, H1 and meta of /pricing unchanged. Check: `pages/pricing/06-playbook-check-2027-01-01.md`.
- New: `/guides/track-job-changes-on-linkedin`. Rater round 1: accuracy 82, voice 88, twelve fixes; round 2: 91 to 95. Links in from linkedin-prospecting, prospecting-without-sales-navigator, export-linkedin-connections. Rejected: AI comments (news sites lead), who viewed your profile (ten near-identical guides), commercial use limit (overlap).
- Deployed 28efe4c, web and worker. IndexNow 200 for 6 URLs. Live checkout checked as a member ($29, $590) and a non-member ($49, $790; refused when claiming the member price). Bing console signed out, figures from its API.
- GSC Request indexing order, after Lori: track-job-changes-on-linkedin, pricing, linkedin-message-requests, linkedin-reply-rate, automate-linkedin-outreach-with-ai, ai-sdr-vs-human-sdr, tools/connection-note-checker. Hold linkedin-prospecting until its rewrite is live.

## 2026-12-31: Message requests guide, 404 fixed, New Year theme

- Report `daily/2026-12-31.md`: 662 impressions, 3 clicks, position 68.5. Data ends 12-29. 54 of 58 indexed. Bing 65 in index, 0 impressions.
- 404 from the Search Console email: /privacy-policy now 301s to /privacy. "Validate fix" started 12-31.
- New: `/guides/linkedin-message-requests`. Rater round 2: 90 to 95. Links in from message-someone, weekly-invitation-limit, note-character-limit. Rejected: Focused inbox (weak demand).
- New Year theme (`components/new-year.tsx`, `lib/season.ts`, `lib/fireworks.ts`): on until 5 January in the reader's own time, then renders nothing. Safe to delete after that.
- Worker rule 83: a follow-up more than 7 days past its delay ends the sequence.
- GSC Request indexing order, after Lori: linkedin-message-requests, linkedin-reply-rate, automate-linkedin-outreach-with-ai, ai-sdr-vs-human-sdr, tools/connection-note-checker, linkedin-automation-tool-bans, message-someone-on-linkedin-without-connecting, withdraw-pending-linkedin-invitations.
- Next: links are the limit now, not pages. Off-page is on hold by the owner.

## 2026-12-30: SSI score guide, tool-bans and message guide upgraded

- Report `daily/2026-12-30.md`: 662 impressions, 3 clicks, position 68.5. Data ends 12-28. 52 of 57 indexed: connection-request-not-sending and export-linkedin-connections were crawled and indexed on 12-30.
- New: `/guides/linkedin-ssi-score-discontinued`. Rater round 1: accuracy 82, six fixes; final scores in `pages/linkedin-ssi-score-discontinued/`. Links in from acceptance-rate, reply-rate, weekly-invitation-limit.
- Upgraded: linkedin-automation-tool-bans (what to do after a LinkedIn warning; LinkedIn's December 2026 "unauthorized tools" wording) and message-someone-without-connecting (steps for people already connected).
- Rejected topic: InMail vs connection request (about 15 vendor guides, and a FAQ on message-someone covers it).
- GSC Request indexing order, after Lori: linkedin-reply-rate, automate-linkedin-outreach-with-ai, ai-sdr-vs-human-sdr, tools/connection-note-checker, linkedin-automation-tool-bans, message-someone-on-linkedin-without-connecting, withdraw-pending-linkedin-invitations.
- Deployed 36b6d55. IndexNow 200 for 8 URLs. /guides Request indexing accepted 12-30 19:53 PKT (priority crawl queue). Then linkedin-ssi-score-discontinued and linkedin-outreach-tracker accepted the same evening; linkedin-reply-rate got Quota Exceeded.
- Recheck 01-06: tool-bans on "linkedin automation tool warning" (82.5), message-someone on "how to send a message on linkedin" (48).

## 2026-12-29: Intro video on the home page, export connections guide

- Report `daily/2026-12-29.md`. No new Google day (data still ends 12-26). 50 indexed. The API sign-in works again.
- **Cause found for the unindexed guides:** Google last read `/guides` on 24 October. Fix: the home page lists the six newest guides (`LatestGuides`, automatic from the registry), and the footer links two more.
- Home: 87-second intro film after the hero (`components/intro-video.tsx`, `lib/intro-video.ts`, `public/video/`), transcript, VideoObject. Nothing downloads before play. Source: `~/nora-video`, branch `homepage-intro`. To change the narration, change the film and `INTRO_TRANSCRIPT` together.
- New: `/guides/export-linkedin-connections`, on LinkedIn's 20 December 2026 export change. Rater: accuracy 70, then 86, then the last blocker fixed. Links in from outreach-tracker, prospecting, without-sales-navigator, is-linkedin-automation-legal.
- Found, not fixed: Nora's Sales Navigator search sends no connection-degree filter (`packages/linkedin/src/unipile.ts`), so never claim it leaves out 1st-degree people. Lead upload has no check for people already connected.
- GSC Request indexing order, after Lori: /guides, export-linkedin-connections, linkedin-connection-request-not-sending, linkedin-outreach-tracker, linkedin-reply-rate, automate-linkedin-outreach-with-ai, ai-sdr-vs-human-sdr, withdraw-pending-linkedin-invitations, tools/connection-note-checker.

## 2026-12-28: LinkedIn outreach tracker guide

- Report `daily/2026-12-28.md`: 532 impressions, 2 clicks, position 66.6. Data ends 12-26. 49 indexed. First 2 organic sessions in GA4. Read from the screens: the API sign-in expired.

- New: `/guides/linkedin-outreach-tracker` with a downloadable workbook, `/templates/linkedin-outreach-tracker.xlsx`. Separate rater: accuracy 76, then 92; every dimension 92 or more in round 2. Links in from automate-linkedin-outreach-with-ai, linkedin-follow-up-sequence, linkedin-prospecting, linkedin-reply-rate.
- Chosen over what-is-an-ai-sdr: that search belongs to Salesforce and IBM under an AI Overview. Reasons in `pages/linkedin-outreach-tracker/SERP.md`.
- Fresh gatekeeper: one blocker, fixed. Workbook formulas run on test data, all correct.
- GSC Request indexing, after Lori: linkedin-outreach-tracker, automate-linkedin-outreach-with-ai, linkedin-connection-request-not-sending, ai-sdr-vs-human-sdr, tools/connection-note-checker.
- To change the workbook, edit `apps/web/src/lib/outreach-tracker.json` and run `scripts/make-outreach-tracker.py`.

## 2026-12-25: LinkedIn reply rate guide, worker fixes

- Report `daily/2026-12-25.md`: 265 impressions, 1 click, position 63.2. Data ends 12-22. 49 of 54 indexed. Bing 61 in index, 0 impressions. External links 2. AI answers 0 of 3.
- The Pages report's 10 "crawled, not indexed" are share images and an icon, not pages. No action.
- New: `/guides/linkedin-reply-rate` (rater round 1: accuracy 80, fixed; final scores in `pages/linkedin-reply-rate/06-playbook-check.md`). Links in from linkedin-acceptance-rate, linkedin-prospecting, linkedin-follow-up-sequence, automate-linkedin-outreach-with-ai.
- Strategy: new guides go to narrow searches with their own results, where the site reaches positions 2 to 11. Head terms wait for links.
- Worker: the stuck-people sweep skips paused campaigns; copy repair no longer reports unchanged messages as repaired; a hold reason is stated once.
- Open, owner's decision: about 75 approved follow-ups are flagged by copy repair every night and never rewritten, because `reviseForVoice` is not told about the step 2 question rule or repeated openers. Fixing it rewrites approved copy.
- GSC Request indexing, after Lori: linkedin-reply-rate, linkedin-boolean-search, automate-linkedin-outreach-with-ai, linkedin-connection-request-not-sending, ai-sdr-vs-human-sdr, tools/connection-note-checker.
- Next guides: what-is-an-ai-sdr, then more from the clusters file.

## 2026-12-24: Boolean search guide, LinkedIn Help links updated (deployed 4fced13)

- Report `daily/2026-12-24.md`: 206 impressions, 1 click, position 62.0. Data ends 12-21. 49 of 53 indexed. First 2 external links (lipperville.com, novafirsttech.com, both to home). Bing 60 in index, 0 impressions.
- New: `/guides/linkedin-boolean-search` (accuracy 78, then 94 after fixes; gate READY). Links in from without-sales-navigator, ideal-customer-profile, prospecting, automate-linkedin-outreach-with-ai.
- 40 LinkedIn Help links moved to their live address. Pricing: Pro says "approve every reply" (follow-ups send on their own).
- Live check: 54 of 54 return 200; IndexNow 200 and Bing 200 for 7 URLs; app and worker 200.
- GSC Request indexing: none sent on 12-24, held for Lori's queue. Next, after Lori: linkedin-boolean-search, automate-linkedin-outreach-with-ai, linkedin-connection-request-not-sending, ai-sdr-vs-human-sdr, tools/connection-note-checker.
- Next guides: linkedin-reply-rate, what-is-an-ai-sdr.
- Later on 12-24 ("fix all"): "approve every message" became "approve every reply" in the trial ending email and the home FAQ, which now also says notes and follow-ups are read before launch and then go out on their own. Body-only; no title, H1, meta or heading changed. Checks: build gate 18 of 18, web tests 798 of 798, all package tests and typecheck green. No separate rater run for these two lines.
- help.expandi.io: the whole help centre answers 502, its home page included, so the 3 links stay as they are. Recheck 12-25.

## 2026-12-23: new guide on automating outreach with AI, dead links fixed

- Report `daily/2026-12-23.md`: 161 impressions, 1 click, position 62.5. Data ends 12-20. 48 of 52 indexed. Bing 60 in index, 0 impressions. External links 0.
- New: `/guides/automate-linkedin-outreach-with-ai` (accuracy 85 to 95 after fixes, all other dimensions 91+; gate READY). In-sentence links from ai-personalized-linkedin-messages, is-linkedin-automation-safe, ai-sdr-pricing, linkedin-prospecting.
- Fixed: 3 dead outbound links on 6 pages. "Unlimited search on paid plans" corrected on without-sales-navigator and prospecting (LinkedIn Help a564226 says the paid plans raise the number).
- GSC Request indexing: quota already used up on 12-23. Queue for 12-24, after Lori: automate-linkedin-outreach-with-ai, message-someone-on-linkedin-without-connecting, linkedin-connection-request-not-sending, ai-sdr-vs-human-sdr, tools/connection-note-checker.
- Next guides: linkedin-boolean-search, linkedin-reply-rate, what-is-an-ai-sdr. Also about 12 old LinkedIn Help links that redirect.

## 2026-12-22: new guide, figures on four pages, Scout learns from outcomes (prepared, see git for the deploy)

- Report `daily/2026-12-22.md`: 125 impressions, 1 click, position 62.2. Data ends 12-19.
- New: `/guides/message-someone-on-linkedin-without-connecting` (rater: accuracy 88 to 95, flow 87 to 93; gate READY).
- Figure plus one body gap: withdraw-pending, linkedin-automation-limits, pricing, linkedin-prospecting. Gate READY.
- Corrected: event attendees cannot message each other unless connected (weekly limit guide); Nora does like and comment (prospecting guide).
- Worker: CLAUDE.md rule 81, the learned send order.
- After the deploy: IndexNow for the 7 URLs and /guides; GSC Request indexing for the new guide, connection-request-not-sending, ai-sdr-vs-human-sdr, connection-note-checker (after Lori).
- Queue: pricing says Pro users "approve every message" but follow-ups send on their own; 12 og images over 80 KB; figures for the other pages in `media-audit-2026-12-22.md`; `OPENAI_API_KEY` GitHub secret for the agent evals.

## 2026-12-21: Daily board, new guide, DB hygiene (deployed e20a06c)

**Daily board:** https://claude.ai/artifact/FPbFEJQ8cVLxtaERiP1ALb, report `docs/seo/daily/2026-12-21.md`. GSC 28d: 72 impr (12-17: 6), 1 click, pos 61.1 (90.3). Indexed 48/50 (ai-sdr-vs-human-sdr, connection-note-checker still discovered-not-indexed). Crawl clean (0 broken, 0 orphans, depth <=3). PSI mobile 98-99. Bing links 0. GA4 mapped in claude-seo (properties/570765177), 0 organic sessions. Bottleneck still authority.
**New URL (1/day guardrail):** /guides/linkedin-connection-request-not-sending, "LinkedIn connection request not sending? 9 causes and fixes", ~2,170 words, 9-cause table, own flow figure (Gc1RequestFlow), 6 FAQ. Rater r3 91/93/94/90/92/95/97, gatekeeper READY. In-sentence links added from weekly-invitation-limit, withdraw-pending, account-restricted (updated 12-21). Home meta 160 to 146 chars. Live: 200, self canonical, index/follow, in sitemap, OG 200. IndexNow 200 (5 URLs). GSC Request indexing pending quota (Lori first).
**Next candidates:** message-someone-without-connecting, what-is-an-ai-sdr, linkedin-reply-rate (clusters file). Weak-inlink pages: alternatives/artisan, phantombuster, tool-bans.

## 2026-12-17: SEO is the 2-day focus (dashboard/ML audit lowered)

Baseline: 45/50 indexed, 6 impressions at position 90, PSI 99, 0 links, no brand entity. Plan: `docs/seo/plan-2026-12-17.md`. Daily: `docs/seo/daily/2026-12-17.md`.

**DNS moved to Netlify (12-17, owner approved):** norasdr.com is registered through Vercel (team "Virtual Pros", aimcarrom89 login; registrar backend Name.com). Nameservers changed from ns1/ns2.vercel-dns.com to dns1-4.p05.nsone.net (Netlify zone `6b23e3cfb7676ae57c018d5b`, account aimcarrom89). All 10 Vercel records copied 1:1 and compared answer by answer before the switch (apex A 75.2.60.5, 3 CAA, www/app CNAME Netlify, api CNAME Render worker, Resend send MX + SPF + resend._domainkey). .com registry delegation confirmed; norasdr.com 200, www 301, app login 200, api /health 200 after the switch. Rollback: Vercel > norasdr.com > Nameservers > Restore Original Nameservers.
**Batch 4 LIVE 12-17 (ce3c710):** /linkedin-automation-limits (reset answer in lede + FAQ, free notes "3 to 5" from FREE_NOTES_PER_MONTH, both LinkedIn help pages linked) and /how-it-works (59-word approval H3, pricing answers Autopilot only, overlap cut). Both READY (limits r8 95/93/94/90/92/91/92, how-it-works r15 92/95/96/90/93/90/92), 3,394 tests green. Live checks pass; IndexNow sent. GA4 G-LJFP6XV9YB (property 570765177) now renders behind consent. GSC Request indexing: 3 of 5 unindexed guides done 12-17; ai-sdr-vs-human-sdr, connection-note-checker, then these two pages, next quota. Owner hold: no more listings/branding until told. Open: 8 pages say lowercase "switch on autopilot".
**Search Console Domain property (12-17):** `sc-domain:norasdr.com` verified by DNS TXT (aimcarrom89 account), sitemap present; claude-seo `sites` maps norasdr.com to it, so `seo_pull.sh norasdr.com` pulls the whole domain. Keep the google-site-verification TXT in the Netlify zone. The URL-prefix property and its HTML file stay too.
**Off-page (owner approved 7 listings, brand/naked links only):** kit in `docs/seo/offpage/listing-kit.md`. AlternativeTo submitted 12-17 (alternativeto.net/software/nora-sdr, user NoraSDR via aimcarrom89 Google sign-in, alternatives PhantomBuster + Bearconnect), free review queue. Still to do: LinkedIn company page (needs an admin profile), Product Hunt, G2, Capterra, SourceForge, Crunchbase (password sign-ups are the owner's step). Add each live URL to Organization sameAs.
**Batch 4 (branch `seo-b4-1217`, 3e324c3, not deployed):** limits pillar reset paragraph + reset FAQ; /how-it-works approval H3. Build, gate, typecheck, all tests green; gatekeeper NOT READY because cold raters stayed under 90 on some dimensions. Found pre-existing accuracy issues: the limits page says free accounts get notes on "5 a month" while code `FREE_NOTES_PER_MONTH` is 3; /how-it-works implies pricing answers on any plan (Autopilot only).
**Mail:** hello@norasdr.com forwards to the aimcarrom89 Gmail via forwardemail.net (MX mx1/mx2, encrypted forward-email TXT, apex SPF include:spf.forwardemail.net -all, _dmarc p=none). Product mail still sends from send.norasdr.com via Resend.


## 2026-12-16 (later): Batch 3 + launch funnel fixes (deployed b96c5b1)

**Daily pull:** GSC and Bing 0 data (verified today; GSC says "processing data"). URL Inspection: 44 of 50 indexed. Report `docs/seo/daily/2026-12-16.md`. GA4 still not installed (owner decision pending).

**Batch 3** (body-only, 6 agents each, every rater dimension 90+, gatekeeper READY): linkedin-prospecting, linkedin-prospecting-without-sales-navigator, best-ai-sdr-for-linkedin, ai-sdr-pricing, ai-sdr-vs-human-sdr. Owner items: linkedin-prospecting about 4,760 words (about 2x SERP median) and without-sales-navigator about 3,300 (median about 2,000); left uncut.

**Live check:** 5 URLs 200, self canonical, index/follow, in sitemap; app.norasdr.com/pricing 301; edge cache hit. IndexNow 200 (5 URLs). Bing SubmitUrlBatch 200 (all 50 sitemap URLs earlier today, then the 5). GSC Request indexing: best-ai-sdr-for-linkedin done; quota exceeded after that.

**GSC queue for 2026-12-17:** linkedin-prospecting, ai-sdr-vs-human-sdr, withdraw-pending-linkedin-invitations, linkedin-automation-tool-bans, tools/connection-note-checker.

**Product (same deploy, rule 79):** launch step launches every built list; first launch works on the campaign page; reconnect banner keeps a built list on the launch step; stuck LinkedIn sign-in offers Try again after 30 min; `launch.blocked` events; "Your list is ready" email; idle release waits 30 days for workspaces that never launched, with a warning email 3 days first; plain wording on the launch step.

## 2026-12-16: Search Console and Bing verified

- **Google:** URL-prefix property `https://norasdr.com/` (account A, beside implenix.net). Verified by the HTML file `apps/web/public/googleb8fa6336a30fd348.html`. **Never delete that file**, or the property loses verification. A Domain property was not possible: norasdr.com DNS is on Vercel nameservers in an account we cannot reach. `sitemap.xml` submitted.
- **Bing:** added manually (no GSC import, to avoid giving Bing Search Console access). Meta tag through the Netlify env var `NEXT_PUBLIC_BING_VERIFICATION`, read in `app/layout.tsx`.

## 2026-12-15 (later): Batch 2, meta fix, LinkedIn profile reading (deployed 42eaf46)

**Batch 2** (owner said "deploy all", then chose batch 2 + meta fix). Body-only, writer, fresh cold rater, gatekeeper; every rater dimension 90+ and every gatekeeper READY:
- `/guides/linkedin-account-restricted`: two wrong citations fixed (a550555 does not say messages still work during the weekly limit; the work-email route is a separate help check). 93 to 95.
- `/guides/is-linkedin-automation-safe`: prohibited-software page (a1341387) does give a test; eight sentences that copied other Nora pages rewritten. 91 to 94.
- `/guides/linkedin-connection-note-character-limit`: other LinkedIn message limits added (InMail 200/2,000, Sales Navigator InMail 1,900, message ads 60/1,500), so this page is the one home for every character limit. 91 to 95.
- `/guides/linkedin-acceptance-rate` and `/guides/book-meetings-from-linkedin`: PASS after one round each.
- `/how-it-works`: new section on Nora learning the business first (website, then the LinkedIn page and the rep's profile once connected).
- Gatekeeper fixes: three duplicate internal links removed (each URL once).
- `/linkedin-automation-limits` description 159 to 147 chars (owner approved). `updated` not moved (no visible body change).

**Live check:** 7 pages 200, self canonical, index/follow, in sitemap; app.norasdr.com/pricing 301. IndexNow 200 for 7 URLs. GSC and Bing still unverified.

**Product finding:** 14 of 16 workspaces typed a personal profile (linkedin.com/in/...) in the company page field, so rule 78 as first shipped read nothing for any connected account. Fixed in the same deploy: every run also reads the rep's own profile, and with no company page the company read is the rep's current one from that profile (rule 78 updated).

**Batch 3 queue:** linkedin-prospecting, linkedin-prospecting-without-sales-navigator, best-ai-sdr-for-linkedin, ai-sdr-pricing, ai-sdr-vs-human-sdr (H2 gaps in the clusters file).

## 2026-12-15: Keyword research, batch 1 article upgrades, Learn-your-business onboarding

**Keyword research** (owner choice: SERP + autocomplete only, no Semrush): 163 rows (about 487 phrases with variants) in `docs/seo/keywords/2026-12-15-keywords.csv`, cluster map, 10 ranked new-page candidates and H2 gaps per existing page in `docs/seo/keywords/2026-12-15-clusters.md`. No volume or KD numbers (none invented). Bing autosuggest returned nothing on the day.

**Batch 1** (owner pace: 5 pages per batch, deploy each). Body-only; no URL, title, H1, meta or existing H2 changed. Writer, then a fresh cold rater + fact checker, then gatekeeper:
- `/linkedin-automation-limits`: gap H2s (per month, plan table, messages, InMail, 30,000 cap); accuracy fixes (no LinkedIn weekly figure is published; commercial use limit wording). Rater: body 91 to 95. **Owner item:** description is 159 chars (rule 155, pre-existing); proposed 147-char text in `docs/seo/pages/linkedin-automation-limits/05-rater.md`.
- `/guides/linkedin-weekly-invitation-limit`: PASS (92 to 94).
- `/guides/withdraw-pending-linkedin-invitations`: PASS (91 to 95).
- `/guides/linkedin-connection-request-templates`: 3 new H2s (business owners and founders, after a profile view or engagement, etiquette), 6 new notes, 3,120 to 4,041 words. PASS (91 to 93).
- `/guides/linkedin-account-restricted`: writer failed on an API timeout; moves to batch 2.
- `updated` moved to 2026-12-15 on those four.

**Product (same deploy):** onboarding step 1 is "Teach Nora your business" (website + LinkedIn company page + own words, one button); the LinkedIn page is read through the rep's account once LinkedIn connects (rule 78); What Nora learned is a brief with each fact's source. `/how-it-works` should gain a section on this (next batch, through the agents).

**Deployed 2026-12-15 (a8b8d18):** Netlify live in about 2 minutes; Render worker booted on a8b8d18 (worker-boot beat). Live check: the 4 pages 200, self canonical, index/follow, in sitemap, edge cache hit; app.norasdr.com/pricing 301 to norasdr.com. IndexNow 202 for the 4 URLs. GSC and Bing not submitted: the site is still not verified in either (owner action from 12-14). Re-check impressions on 12-22 once GSC exists.

**Batch 2 queue:** account-restricted, is-linkedin-automation-safe, connection-note-character-limit, acceptance-rate, book-meetings-from-linkedin (H2 gaps listed in the clusters file).

## 2026-12-14: Phase 5, the rulebook applied and made a build gate (branch `phase5-seo`, not deployed)

**Done (code, on the branch; nothing pushed, deployed or submitted):**
- **Owner rules on all 38 registered content pages** (24 guides, 6 alternatives, 2 tools, 5 /for pages, the free-tool landing page) and the /alternatives hub:
  - H1 = title word for word. `ArticleLayout` lost its `h1` prop, so the registry title is the H1 on every article. The four hubs, home, how it works, the limits page, pricing, security and about now share one `TITLE` between `<title>` and `<h1>`. Title changes where the old title broke a rule: `/guides/ai-sdr-vs-human-sdr` ("honest") and `/guides/linkedin-automation-tool-bans` (a competitor name and "verified"; its query moved from "heyreach ban" to "linkedin automation tool ban", because the page can no longer name the vendor). No URL changed.
  - Every Sources section is gone (the `sources` prop no longer exists). Primary and neutral citations (LinkedIn Help and User Agreement, GDPR, the ICO, courts and law firm write-ups, BLS, Bridge Group, news publications) are now nofollow links inside the sentence that uses them. Citations of vendor blogs were dropped; the facts stay only where they stand on their own. No table has a source column.
  - Competitor names and domains removed from every page outside /alternatives (owner decision, 14 Dec). Rewritten by tool type, or as "Tool A to E", or as "a well-known automation vendor". Names stay on /alternatives and /alternatives/*, where their facts are dated and linked in the sentence.
  - Banned words removed (honest/honestly, verified/unverified, "sources say/agree/disagree", unlock, and the rest of the list).
  - Every article has a FAQ and a new Conclusion of 2 to 4 sentences in its own voice with one internal link (`conclusion` is a required prop).
  - Long articles were not cut (length waits for SERP medians).
  - `updated` moved to 2026-12-14 on every page whose visible body changed, so the sitemap, the visible date and the schema agree.
- **Technical:**
  - app.norasdr.com now 301s every marketing path (pricing, guides, alternatives, tools, for, about, security, privacy, terms, the limits page, the landing page, sitemap.xml, feed.xml, llms.txt) to norasdr.com (`netlify.toml`). Product paths are untouched.
  - Organization schema logo is a square 512px `/logo.png` (new route), not the 1200x630 `/og` card.
  - `/linkedin-automation-limits` schema `dateModified` now reads the sitemap's date; its H1 is its title.
  - Robots meta is explicit on every marketing page (index, follow, max-image-preview large); sign-in, sign-up, password pages and the app and admin shells are noindex.
  - Edge caching: `Netlify-CDN-Cache-Control: public, durable, s-maxage=86400, stale-while-revalidate=604800` on marketing paths (`next.config.mjs`). Check `cache-status` after the deploy.
  - GA4 with Consent Mode v2: the owner's shared module (`public/js/ga-consent.js`, v2.1, byte-identical) loaded by `components/ga-consent.tsx` from the marketing layout only, never in the app; the country comes from a Netlify edge function at `/cdn-cgi/trace`. A "Cookie settings" button sits in the footer and the privacy policy describes the analytics, both only when an id is set.
  - Google and Bing verification meta tags from env vars.
- **The gate:** `scripts/seo-check.mjs` now also reads the prerendered HTML and fails on H1 not equal to title, a Sources heading or Source column, an article without FAQ and Conclusion, a competitor name or domain outside /alternatives, dashes, banned words, schema `dateModified` not matching the sitemap, a non-square Organization logo, a page that is not prerendered, and analytics outside the marketing layout. It runs at the end of `pnpm --filter @le/web build` with `--gate`, so the Netlify build fails on any of them.
- `docs/seo/RULEBOOK.md` written (Nora's adaptation of the ReferralNova rulebook and the audit's draft).

**Owner actions before any of this measures anything:**
1. Create the Nora GA4 property (aimcarrom89, Routers Network account, 14-month retention, signals off) and set `NEXT_PUBLIC_GA4_ID` on Netlify.
2. Verify `sc-domain:norasdr.com` in GSC (DNS TXT, or the meta tag through `NEXT_PUBLIC_GSC_VERIFICATION`), add the claude-seo service account as a user, import the site into Bing Webmaster (or `NEXT_PUBLIC_BING_VERIFICATION`), submit the sitemap in both.
3. Map norasdr.com in `~/.config/claude-seo/google-api.json` and playbook table 4d so `seo_pull.sh norasdr.com 28` works.
4. Say "deploy" for this branch. After it: live check (section 4 of the rulebook), IndexNow for the 38 changed pages and the core pages, then GSC Request indexing in quota order.

## Next

### Daily routine (weekdays, an owner-started session; no cron)
1. `seo_pull.sh norasdr.com 28`, then an adapted Textivo `analyze.py` (brand regex `nora ?sdr|norasdr`): improving, declining, new, lost, top-10 zero-click, long-tail top 6, striking distance 8 to 20, pages. Write `docs/seo/daily/<date>.md` with the headline numbers and one decision.
2. GSC Request indexing for the next URLs on the Lane A list, in the shared quota order (Lori first at reset).
3. One unit of work through the 6 agents of the rulebook: one new URL, or up to 5 body-only upgrades. Draft only.
4. On the owner's "deploy": live check, IndexNow, GSC and Bing, a line here.

### Monday audit
- Crawl every sitemap URL with a Googlebot smartphone UA and a Chrome UA (Textivo `audit-*/scripts`: `crawl.py`, `analyze.py`, `tech.sh`, `stall.sh`, `lh.sh`), plus claude-seo drift baseline and compare, PSI mobile on home and one guide, the CWV regression gate, click depth 3 or less, and a check that app.norasdr.com marketing paths still 301 and the edge cache hits. Write `docs/seo/audit-<date>/AUDIT.md` with HIGH/MED/LOW and the fixes.

### Keyword research method (Nora's niche, no other site's rules reused)
- Families that fit what the product does: LinkedIn limits and account safety; connection notes and follow-ups; choosing an AI SDR or automation tool; prospecting without heavy tooling. Out of scope: email outreach, data enrichment, recruiting, white label.
- Order of sources: GSC queries once verified (the first real demand signal); Semrush sr04 by hand, one keyword at a time, never scripted; the SERP read by hand into `docs/seo/serp/<slug>.md` (Google and Bing top 10, PAA, AI Overview and its citations, page-type consensus); community questions (r/sales, r/SaaS, LinkedIn Help forum) as questions, not volume; Nora's own aggregate data only with the owner's OK.
- Every candidate passes the 3c uniqueness test and an overlap check against the 38 registry queries before it gets a URL; most become H2s on an existing page.
- Candidates to research: "linkedin connection request generator" (needs the AI tool), "linkedin outreach benchmarks 2026" (needs own data), "how many linkedin connections per day" and "linkedin pending invitations limit" (check overlap with the limits page first).

### Open items, in order
1. SERP files for the 38 pages, then the title pattern check (3b) once GSC shows which are ranked; ranked pages change title only with the owner's OK.
2. Real featured images (1200x675 WebP) and alt-texted own figures on every article.
3. Length against the SERP median per page, only after the SERP files exist.
4. Competitor fact re-check on /alternatives (October 2026 figures; the 90-day recheck is due in January), dated in `docs/seo/pricing-checks/`.
5. AEO/GEO lane: Organization sameAs once a LinkedIn company page exists, answer capsules, a dated facts block, the monthly prompt panel.
6. Owner decisions still open from the audit: off-page work for Nora, and publishing Nora's own aggregate data.
