# 01 Research: /guides/linkedin-prospecting-without-sales-navigator

**Focus query:** linkedin prospecting without sales navigator (registry query; no other registry page owns it; GSC and Bing have no query data yet, properties verified 2026-12-16).
**Intent (one line):** informational with a buying question inside it; the reader wants to know whether free LinkedIn is enough, what they lose, and whether Premium Business or Sales Navigator is the right upgrade.
**Page type consensus:** guide / how-to article, 6 of 6 read (100%) (SERP file `docs/seo/serp/linkedin-prospecting-without-sales-navigator.md`).
**Mode:** body-only upgrade. URL, title, H1, meta and existing H2 wording and order unchanged (no page counts as ranked: zero query data).

## Keyword rows (2026-12-15 clusters) mapped
- linkedin prospecting without sales navigator (existing-primary): this page.
- Premium vs SN vs free (existing-H2 gap): NEW H2 "Premium Business vs Sales Navigator vs free LinkedIn" with a 3-column table.
- commercial use limit (+ search limit) (secondary): existing H2 "The commercial use limit" deepened with NEW H3s "What counts toward the search limit" and "Making a free allowance last the month".
- free leads / Sales Navigator alternatives (secondary only; SERP is data tools): NEW FAQ "Is there a free alternative to Sales Navigator?", no tool names.
- sales navigator boolean search: moved to planned /guides/linkedin-boolean-search per clusters file; not deepened here.

## Primary sources per new fact (checked 2026-12-16)
| Fact | URL |
|---|---|
| What counts toward the commercial use limit (people searches web and app, People Also Viewed, company People tab); what does not (name search in top box, own 1st-degree connections, jobs); warning may not display if fast; cannot show searches left; cannot lift on request; cancelling Premium does not reset | https://www.linkedin.com/help/linkedin/answer/52950 (linked in-sentence as "commercial use limit", existing) |
| Searching outside network (3rd degree) and viewing many non-1st-degree profiles drive the limit; upgrading increases searches and views | https://www.linkedin.com/help/linkedin/answer/a524372 (new in-sentence link) |
| Filters rated Basic (free) / Limited (Premium Business) / Advanced, 50+ (Sales Navigator); InMail 15 vs 50; profile view history 365 days on paid plans; price from $69.99 PB (page updated 1 Aug 2026) | https://business.linkedin.com/sell/sales-navigator/premium-versus-sales-navigator (new in-sentence link) |
| Free: save up to 3 searches with weekly alerts; "Advanced search" listed for Premium All-in-One, Sales Navigator, Recruiter Lite and not Premium Business; InMail credits per plan | https://www.linkedin.com/help/linkedin/answer/a545596 (existing link, now also linked in the new H2) |
| Premium Business, Sales Navigator, Recruiter Lite: "unlimited people browsing" | https://premium.linkedin.com/professional/faq (existing link; page 404s to a fetcher, wording confirmed via search snippet 2026-12-16; help page a524372 says "increase", so the table says "per LinkedIn") |
| site: operator returns public profiles | general Google search behaviour; stated in FAQ without a number |

## Nora facts (from code, imported or described, not typed)
- Invitations a week `PUBLIC_LIMITS.invitesPerWeek` in the new table row (same on every plan; rule 4).
- Search keeps its place and continues (CLAUDE.md rule 20, `search_cursor`).
- A refusal for the monthly limit is said in words: `describeRefusal` kind `search_limit`, title "LinkedIn's monthly search limit was reached" (packages/linkedin/src/provider-errors.ts), surfaced by targeting.ts.

## Left out (could not trace to a primary source)
- Third-party numbers for the commercial use limit (30, 300 searches a month), results shown after the limit (3 or 4 profiles): user reports only.
- Third-party Premium Business price of $59.99: stale; LinkedIn lists from $69.99.
- Whether profiles opened from a Google result count toward the limit: LinkedIn's list does not say; the FAQ says only that.

## Rule fixes found in passing
- No in-sentence home link in the first 30%: added ("Nora, the AI SDR for LinkedIn") in the opening paragraph.
- /guides/ideal-customer-profile-for-linkedin linked twice (body and Conclusion): body link removed, Conclusion keeps it.
- Hedge "as far as we could find" in the Premium Business H3 replaced with LinkedIn's own plan table.
- InMail figures appeared in three places on the page: now once, in the new table.

## 3c uniqueness test
Value-adds the top 3 lack: three-plan table built only from LinkedIn's own pages with a row for Nora's invitation cap (the same on every plan, imported from code); counted vs not counted list from LinkedIn Help; the Core/Advanced price table (existing); the classic-search recipe figure (existing). PASS.

Inbound links: 4 other page files link here in content (linkedin-prospecting, ideal-customer-profile-for-linkedin, linkedin-automation-limits, for/small-business) (>= 3); none added.
