# 01 Research: /guides/linkedin-connection-note-character-limit

**Focus query:** linkedin connection note character limit (registry query; no other registry page owns it).
**Intent (one line):** informational; the reader wants the exact note length for their account, plus the other LinkedIn message limits in one place.
**Page type consensus:** blog guide 100% of top 6 (SERP file `docs/seo/serp/linkedin-connection-note-character-limit.md`).
**Mode:** body-only upgrade. URL, title, H1, meta and existing H2 wording/order unchanged (no GSC data).

## Keyword rows (2026-12-15-keywords.csv) mapped
- linkedin connection note character limit (primary), connection request character limit (+11 variants): existing sections.
- linkedin message character limit (+6 variants), linkedin inmail character limit (+ word limit): NEW H2 "Other LinkedIn message limits: messages, InMail and message ads" (clusters file H2 gap).

## Primary sources per new or changed fact (checked 2026-12-15)
| Fact | URL |
|---|---|
| Each invitation note can be up to 200 characters; no separate Premium length listed; free = 3 notes a month; Premium unlimited personalized invitations; PYMK invites in the mobile app cannot be personalized; desktop and mobile steps | https://www.linkedin.com/help/linkedin/answer/a563153 |
| Basic and free members can personalize 5 connection requests a month; Premium unlimited | https://www.linkedin.com/help/billing/answer/a550555 |
| Message to a connection: no length limit stated | https://www.linkedin.com/help/linkedin/answer/1645 |
| InMail (Premium): 200 character subject, 2,000 character body | https://www.linkedin.com/help/linkedin/answer/a546814 |
| InMail (Sales Navigator): required 200 character subject, 1,900 character body | https://www.linkedin.com/help/sales-navigator/answer/a411986 |
| InMail advice: aim for 50 to 75 words; mobile truncates subjects at 30 to 40 characters | https://business.linkedin.com/sales-solutions/resources/improve-inmail-response-rates/keep-readability-in-mind |
| Message ads: 60 character subject, 1,500 character message text | https://www.linkedin.com/help/lms/answer/a427509 |

## Correction made
The page said LinkedIn's help pages (October 2026) give 300 characters for Premium. As of 2026-12-15, a563153 says "up to 200 characters" with no Premium length. Lede, FAQ 1, FAQ 3 and the "why the numbers disagree" paragraph now attribute 300 to reports, not to LinkedIn. `LINKEDIN_NOTE_LIMITS.premium` (300) is unchanged in code; Nora's own cap (`INVITE_NOTE_MAX_CHARS`) is unaffected. Lead should decide whether the checker tool copy also needs the same softening.

## Left out (could not trace to a primary source)
- 8,000 character limit for direct messages (third-party only; LinkedIn Help 1645 states no limit).
- A 300 character Premium note limit stated by LinkedIn itself.
- InMail credit counts (live on /linkedin-automation-limits; one home per fact).

## 3c uniqueness test
Value-adds the top 3 lack: the 222-character refusal case (existing), the cut-down note figure counted in code (existing), and now a per-message-type table built only from LinkedIn Help with the Premium vs Sales Navigator InMail body difference (2,000 vs 1,900). PASS.

Inbound links: 4 files link here (checker tool, should-you-add-a-note, templates, limits page) >= 3; none added.
