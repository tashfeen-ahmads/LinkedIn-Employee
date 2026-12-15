# 01 Research: /linkedin-automation-limits (2026-12-15)

**Focus query:** linkedin connection request limit (registry query unchanged; no other registry page uses it).
**Intent (one line):** a person running LinkedIn outreach wants the safe daily, weekly and monthly numbers for invitations, messages and views, and whether their plan changes them.
**Page-type consensus:** 80% vendor blog guides (see `docs/seo/serp/linkedin-automation-limits.md`).
**Status:** no GSC data on hand to prove the page unranked, so title, H1, meta and the five existing H2s are frozen. Body-only upgrade.

## Gaps from the cluster file (H2 gaps line) and what was done
| Gap | SERP support | Action |
|---|---|---|
| Per-month equivalents row | keyword row, existing-H2 | Row added to the limits table + one paragraph (arithmetic from `PUBLIC_LIMITS.invitesPerWeek`) + FAQ |
| Free vs Premium vs Sales Navigator table | 4/6 | New H2 with a plan table (LinkedIn's own figures) |
| Safe daily message volume | 2/6 + assigned Med query | New H2 using `PUBLIC_LIMITS.messagesPerDay` |
| InMail row + message vs InMail FAQ | keyword row (LinkedIn Help ranks #1) | InMail columns in plan table + FAQ |
| 30,000 connection cap | 3/6 | New H2 with dated LinkedIn Help link |
| Sales Navigator message row | keyword row | Sales Navigator Core row in the plan table (InMail); LinkedIn publishes no separate Sales Navigator message cap, so none is invented |
| Profile view limit (existing-secondary) | 2/6 | Table row + new H2 including LinkedIn's commercial use limit |

## Facts added, each with a primary source (checked 2026-12-15 by WebFetch)
1. Basic and Premium members are both subject to invitation limits; network cap 30,000 first-degree connections; LinkedIn recommends keeping quality connections. https://www.linkedin.com/help/linkedin/answer/4800
2. Free/basic members can add a personalized note to five connection requests a month; Premium members unlimited. https://www.linkedin.com/help/billing/answer/a550555
3. InMail monthly allotment: Premium Career 5, Premium Business 15, Sales Navigator Core 50 (also All-in-One 30, Recruiter Lite 30). Max held: Career 15, Business 45, Sales Navigator 150. New allotment monthly; credit returned when an InMail is accepted, declined or answered within 90 days. https://www.linkedin.com/help/linkedin/answer/a541643
4. Commercial use limit: counts profile searches, People Also Viewed browsing and People tab views on Pages; name search, 1st-degree browsing and job search do not count; resets midnight PST on the 1st of each month; Premium Business, Recruiter Lite and Sales Navigator increase searches and views. https://www.linkedin.com/help/billing/answer/52950

Left out (could not confirm on a LinkedIn page): what happens to invitations at the 30,000 cap; personalized-note allowance on Sales Navigator (table says "Not listed"); whether Premium credits work inside Sales Navigator; any official daily message number (none exists).

## Nora numbers (all imported, none retyped)
`PUBLIC_LIMITS.invitesPerDayStart/Max/invitesPerWeek/messagesPerDay/warmupWeeks/healthyAcceptance` from `lib/site.ts`; `LINKEDIN_LIMITS.profileViewsPerDay/reactionsPerDay/commentsPerDay/commentsPerDayNew/commentsRampDays` from `@le/shared`. "Nora does not send InMail" and "writes only to people who accepted" match the existing warm-up guide wording.

## Commonly cited (industry) figures used
Messages 50 to 100 a day (WebSearch survey of vendor help pages, matches the existing table row); profile views 80 to 150 a day (same range as the research note in `packages/shared/src/constants.ts`); monthly 430 to 870 is arithmetic from the page's own 100 to 200 weekly row.

## 3c uniqueness
Value the top 3 lack: one table of LinkedIn's own per-plan figures (notes + InMail + cap), every Nora cap from code, and the years-to-cap arithmetic. No competitor names on the page.

## Overlap check
Plan question "does Premium raise the weekly limit" is owned by /guides/linkedin-weekly-invitation-limit (linked, not repeated). Note-length detail owned by /guides/linkedin-connection-note-character-limit (linked). Follow-up spacing owned by /guides/linkedin-follow-up-sequence (linked). Commercial use detail kept to one paragraph; prospecting guide linked.

Note for the lead: /guides/linkedin-connection-note-character-limit FAQ says published figures for free notes "disagree (three, five and ten)". LinkedIn Help a550555 says five as of today; that guide may want the same dated fact in its own upgrade.
