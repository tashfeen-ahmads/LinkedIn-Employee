# 01 Research: /guides/withdraw-pending-linkedin-invitations

Intent (one line): someone with unanswered LinkedIn invitations wants to know how and when to withdraw them, and what it does.
Focus query: "withdraw pending linkedin invitations" (registry query, unique). Page-type consensus: how-to guide (about 70% of the top 10).
Ranked status: unknown (no GSC data), so title, H1, meta and existing H2s were left untouched; body-only upgrade.

## Gap topics from the cluster file
do invitations expire (6 months, two reminders, LinkedIn FAQ dated); where to find sent invitations; bulk withdraw.

## Primary-source facts (all fetched 2026-12-15)
| Fact | Source |
|---|---|
| Invitations expire after six months; up to two reminders; reminders stop if accepted or archived; expired ones no longer appear as pending and a new one can be sent; to stop reminders, withdraw | https://www.linkedin.com/help/linkedin/answer/a548242 (LinkedIn connections and invitations FAQ) |
| Steps desktop/mobile; Sent tab under Manage invitations; invitations to people, Pages and Events can be withdrawn any time before accepted; no bulk withdraw; recipient not notified; withdrawing stops reminder emails; up to three weeks before re-inviting | https://www.linkedin.com/help/linkedin/answer/a568295 |
| Pending/ignored invitations as a restriction reason; too many outstanding = wait up to one month | https://www.linkedin.com/help/linkedin/answer/a551012 (already linked) |
| Withdrawing does not remove a restriction | https://www.linkedin.com/help/linkedin/answer/a550555 (already linked) |

Note: the older standalone "Expiration of Invitations" page (a546712) now returns 404; the FAQ above is the live primary source. The page previously cited the six-month rule "as quoted in a third-party guide"; that wording is replaced.

Left out (could not trace to LinkedIn): any pending-invitation ceiling (vendors say 1,500 or 3,000), whether the Sent tab shows each invitation's age, withdrawing from the profile's Pending button, whether anyone is notified on expiry.

## Nora numbers (from code)
withdrawAfterDays, withdrawOutsideAfterDays, withdrawPerDayEvening, withdrawPerDayDayOff, pendingInvitesWarn (LINKEDIN_LIMITS); invitesPerWeek (PUBLIC_LIMITS). Worked example values are computed in the page, never typed.

## 3c uniqueness
Value-adds the top 3 lack: pile-size arithmetic tied to sending volume (two weeks of sending vs six months), a paced backlog-clearing table from Nora's real withdrawal rates, a drawn timeline of one invitation's life, and the known/not-known table.

## Overlap check
No other registry page owns expiry, sent-tab or bulk queries. /guides/linkedin-account-restricted has an H3 "Do not withdraw invitations in bulk" (restricted-account context, links here); consistent, not duplicated.
