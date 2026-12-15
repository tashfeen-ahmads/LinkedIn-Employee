# 01 Research: /how-it-works

**Focus query:** how an AI SDR works (core page title; registry `lib/site.ts` PAGES). Secondary: "how do ai sdrs work". No other registry page owns either; `/guides/what-is-an-ai-sdr` (planned) takes the definition intent.
**Intent (one line):** a buyer who is weighing an AI SDR wants to see, step by step, what the product does, what it needs from them and where the human stays in charge.
**Page type consensus:** explainer 50%, vendor product page 50% (`docs/seo/serp/how-it-works.md`).
**Mode:** body only. URL, title, H1, meta description and existing H2 wording and order unchanged (no GSC data proving the page unranked). No FAQ or Conclusion on this core page, none added.

## Keyword rows (2026-12-15-keywords.csv, target_url /how-it-works)
- how do ai sdrs work: existing page, now with the learn-your-business step the SERP explainers skip.
- ai sdr that learns your business from website: NEW H2 "Nora reads your website and LinkedIn page first" (clusters file, H2 gaps line).

## What the new H2 says, and the code behind each claim
| Claim on the page | Code |
|---|---|
| Up to 20 pages of your site | `MAX_SITE_PAGES` (moved to `packages/shared/src/site-facts.ts`, re-exported by `apps/worker/src/site-crawl.ts`, imported by the page) |
| robots.txt read first and obeyed; sitemap and own links; same site; best pages first; menus and footers kept | `crawlSite`, `robotsAllows`, header comment of `site-crawl.ts`; CLAUDE.md rule 74 |
| JavaScript-drawn site: says so, asks you to add what is missing; nothing readable: a few sentences | `SITE_SCRIPT_ONLY`, `SITE_UNREADABLE` in `jobs/site-research.ts` |
| Company page read through your own connected account; description, industry, size, specialties, website | `readCompanyPage`, `companyPageText`; rule 78 |
| Read automatically once soon after connecting, in a fresh run with the site; draft waits for your check | `queueCompanyPageResearch` (connect + hourly, once per workspace per page) |
| Not counted as a profile view; notifies nobody | rule 78 |
| Failed company read: run goes on with the site; no website: the page alone can start a run once connected | `readCompanyPage` catch; `openSiteResearch` |
| Six kinds of facts; price only when stated, else "Not published"; quotes verbatim; up to three tone sentences | `SiteFactsSchema`, `checkSiteFacts` |
| Fact naming a page that was not read is dropped | `checkSiteFacts` |
| Edit, tick Remove, confirm; confirm is the only thing that approves the profile; unconfirmed = writers get nothing scraped | `components/site-research.tsx`, rule 74, `sellerBrief({ confirmed })` |
| Re-read and correct later from the company profile | rule 74 ("Profile, Company") |
| Website or a few sentences needed to start; nothing sent until launch | `BusinessForm` in `onboarding/steps.tsx` |
| Notes, follow-ups and replies get the confirmed facts plus the person's research | rule 74, `brand.ts` `sellerFor` |

## LinkedIn fact (checked 2026-12-15)
| Fact | URL |
|---|---|
| LinkedIn asks Page admins to complete industry, company size, description and website URL (among other sections) | https://www.linkedin.com/help/linkedin/answer/a553372/ |

## Left out
- LinkedIn's "30% more weekly views" figure for complete Pages (a results claim not needed here).
- Description length limits and specialty counts (third-party only or conflicting).
- That LinkedIn company pages need sign-in to view (said as Nora behavior only: "cannot be read like a website").
- The blog-post cap (3) and per-page text cap: internal tuning, not useful to the reader.
- Any claim that Sage's strategies are written from the confirmed facts (the strategy job reads the profile spec; not traced end to end).

## 3c uniqueness test
None of the top 3 says where the AI SDR's knowledge of the seller comes from or how it is checked. This section names the sources, the page cap, the robots rule, the six fact types, the drop-unread-source rule and the confirm gate. PASS.

Focus query clash: none. Inbound links: 20 files already link to /how-it-works (>= 3); none added.
