# SERP: linkedin connection request not sending

Read 2026-12-21 via WebSearch (US) plus WebFetch of the ranking pages that would load. Bing not read separately (WebSearch only). Results, in order seen:

| # | Page | Type | H1 / title pattern | ~Words |
|---|---|---|---|---|
| 1 | grinfi help (intercom) "Troubleshooting connection requests not sending" | Vendor help | Troubleshooting connection requests not sending | 404 on fetch |
| 2 | apify actor issue thread | Forum / issue | Connection not being sent | n/a |
| 3 | phantombuster blog | Vendor blog (guide) | LinkedIn connection requests not sending? Here's how to diagnose CAP vs BLOCK vs FAIL | ~1,800 |
| 4 | getsales help "No connections sent" | Vendor help | No connections sent | short |
| 5 | linked helper (medium) | Vendor post | LinkedIn is stuck for the current profile after clicking send | short |
| 6 | salesrobot blog | Vendor blog (guide) | LinkedIn "Unable to Connect": 9 Reasons + 13 Fixes | ~3,500 |
| 7 | LinkedIn Help a550555 | Help center | Invitation limit reached | ~250 |
| 8 | topo support | Vendor help | Why are my LinkedIn connection request messages not being sent? | short |
| 9 | positioniseverything.net | Independent blog | Messages Not Sending on LinkedIn? How to Find and Fix the Problem | ~1,900 |
| 10 | snov.io knowledge base | Vendor help | Why LinkedIn Automation actions may be skipped | short |

Also seen: LinkedIn Help a1455996 (message sending issues), LinkedIn Help 118 (ways to connect), LinkedIn Help a548094 (missing Connect button).

Page-type consensus: troubleshooting guide or help article (10 of 10). Of the long-form guides (3, 6, 9) all are "symptom? causes + fixes" listicles.
Median word count of the three long-form guides: ~1,900. Target 1,600 to 2,100.

## Title / H1 pattern
Question + promise of causes and fixes: "X not sending? Here's how to diagnose...", "9 Reasons + 13 Fixes", "How to Find and Fix the Problem". Ours: "LinkedIn connection request not sending? 9 causes and fixes" (59 chars), keyword first, the same pattern.

## H2 skeleton (topics shared by 3+ of the top 6 that load: phantombuster, salesrobot, positioniseverything, LinkedIn help, getsales, linked helper)
- Reasons / causes, as a list or diagnostic table (phantombuster, salesrobot, positioniseverything, LinkedIn help) -> our H2 1 with the decision table
- Quick test to find which cause (phantombuster "manual parity test", positioniseverything "quickest useful test", salesrobot "what to do if you still can't") -> our H2 2
- Limits: weekly cap, pending backlog, sending too fast (phantombuster, salesrobot, LinkedIn help) -> our H2 3
- Restriction / account blocked (phantombuster, salesrobot, positioniseverything) -> our H2 6
- Connect button missing, already pending/connected, out of network, email (salesrobot, phantombuster, LinkedIn help a548094) -> our H2 5
- What not to do (phantombuster, positioniseverything) -> our H2 7
- FAQ (phantombuster, salesrobot)
- Gap none of them cover: the free-plan note allowance refused in rate-limit words, and the three-week block after a withdrawal. -> our H2 4 and part of H2 5 (3c value-add)

## PAA / FAQ questions seen on ranking pages
- Why did my requests stop sending mid-week? (phantombuster)
- Why does LinkedIn say "unable to connect, try again later"? (salesrobot)
- Why does LinkedIn ask for an email address to connect? (search results, LinkedIn help 62928)
- Why is there no Connect button on a profile? (salesrobot, LinkedIn help a548094)
- Can I resend an invitation I withdrew? (LinkedIn help 4800)
- Do connection requests without a note still go out on a free account? (topo, LinkedIn help a550555)

## Primary facts read (LinkedIn Help, 2026-12-21)
- 4800 Types of restrictions for sending invitations: many invitations in a short time; many ignored, left pending or marked spam; suspected automation; most lifted within one week; after a first restriction wait a few hours, several in a day a few days; too many outstanding invitations wait up to one month; after withdrawing, no re-invite for up to three weeks; LinkedIn won't remove restrictions on request.
- a550555 Invitation limit reached: restriction typically lasts one week; free members can add a personalized message to five requests a month (a563153 says three; site plans for FREE_NOTES_PER_MONTH = 3, wording "3 to 5"); Premium unlimited notes; cannot buy more invitations while restricted.
- 62928 Best practices: being required to enter an email address before inviting means LinkedIn determined the account violated the User Agreement when sending invitations; may be lifted automatically; repeated, may become permanent for all future invitations.
- a548094 Missing Connect button: unconfirmed/bounced primary email; already connected; already sent a request; over 500 connections with Follow swapped in (under More); Follow chosen as default; out of network.

## AI Overview / answer box (as read via WebSearch summary)
Weekly or monthly limits, free note cap (remove the note), sending too fast ("unable to complete your request, please try again later"), restriction, pending or duplicate request, primary email required.
