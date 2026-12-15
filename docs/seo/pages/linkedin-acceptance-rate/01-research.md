# 01 Research: /guides/linkedin-acceptance-rate

**Focus query:** linkedin connection acceptance rate (registry query; no other registry page owns it).
**Intent (one line):** informational; the reader wants to know if their acceptance rate is good, why requests are not accepted, and what to fix.
**Page type consensus:** blog guide / benchmark article 100% of top 6 (SERP file `docs/seo/serp/linkedin-acceptance-rate.md`).
**Mode:** body-only upgrade. URL, title, H1, meta and existing H2 wording/order unchanged (no GSC data proves the page unranked).

## Keyword rows (2026-12-15-keywords.csv) mapped
- linkedin connection request acceptance rate (existing-primary): existing page; new H3 "How to work out your rate".
- linkedin connection request not accepted (+ declined, rejected) (existing-H2): existing H2 "Why requests are not being accepted" + NEW H2 "Declined, ignored or still pending: what happened to your request" + new FAQ.
- linkedin response rate benchmark: moved to planned /guides/linkedin-reply-rate per clusters file; not added here.

## Primary sources per new fact (checked 2026-12-15)
| Fact | URL |
|---|---|
| Recipient can accept or ignore; the sender is not notified of an ignore and may try to connect again | https://www.linkedin.com/help/linkedin/answer/a540852 |
| After Ignore, "I don't know this person" stops further invitations from that member and gives LinkedIn feedback on whether to restrict the sender | https://www.linkedin.com/help/linkedin/answer/a540852 |
| Members cannot see who chose "I don't know this person" (existing link) | https://www.linkedin.com/help/linkedin/answer/a540947 |
| Invitations expire after six months; up to two reminders to the recipient first; a new one can be sent after expiry | https://www.linkedin.com/help/linkedin/answer/a548242 |
| Recipient is not notified of a withdrawal (table row "they are not told") | https://www.linkedin.com/help/linkedin/answer/a568295 (fact owned and linked by /guides/withdraw-pending-linkedin-invitations; linked from our new H2) |

## Nora facts (from code, imported, not typed)
- Withdraw after `LINKEDIN_LIMITS.withdrawAfterDays` (14).
- Acceptance poll lookback `LINKEDIN_LIMITS.acceptanceLookbackDays` (60).
- Acceptance rate = accepted / invited, withdrawn invitations still counted as invited (`countFunnel` in packages/shared/src/funnel.ts; maintenance.ts comment confirms).
- Health floor `PUBLIC_LIMITS.healthyAcceptance` (30).

## Left out (could not trace to a primary source)
- Vendor timing figures ("most acceptances within 24 hours / first week"): vendor blogs only.
- Whether the Connect button reappears after an ignore: third-party heuristic only.
- Code comment "almost every acceptance arrives inside the first week": internal observation, a results claim; not used.
- The `MIN_INVITES_FOR_RATE` worker constant is not exported to web; not quoted.

## Rule fix found in passing
The existing "Generic notes" H3 named an outreach vendor in a guide (rulebook: competitor names only on /alternatives; the gate list spells it with spaces, so it slipped through). Name removed; advice kept.

## 3c uniqueness test
Value-adds the top 3 lack: Wilson range figure computed by Nora's own function, industry bars with a threshold line, an outcome table (accepted / ignored / IDK / pending / withdrawn / expired and how each counts in the rate) built only from LinkedIn Help, and a worked denominator example (28 of 100 = 28% vs 56% if pending is dropped). PASS.

Inbound links: 7 other page files link here in content (>= 3); none added.
