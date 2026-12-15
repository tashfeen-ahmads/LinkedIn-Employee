# 05 Cold rater + fact check: /guides/withdraw-pending-linkedin-invitations

Rater: fresh agent (rulebook agent 5). Read only the page component's rendered text, the registry entry, the rulebook and the code constants. Writer and director notes were not read. Date: 15 Dec 2026.

## Round 1 scores (before fixes)

| Dimension | Score | Why |
|---|---|---|
| Answers fast | 93 | Lede answers when, why, and the cost in 3 sentences; summary box follows |
| Information gain | 92 | Pile math, paced backlog table, known/not-known table, invitation timeline |
| Accuracy | 76 | See fixes 1 to 6 |
| Flow | 86 | Desktop/app paths given twice (first H2 and how-to); "as of" dates mixed October and December |
| Voice | 90 | Plain, one reader; a few research-log lines ("third-party guides report") |
| Title and meta | 93 | Title 51 chars, keyword first, H1 = title; meta 149 chars, one promise |
| Zero overlap | 91 | 8-word shingle scan over all apps/web pages: only short shared phrases; "no tool can promise an account will never be restricted" repeated on 3 other pages |

FAIL on accuracy, flow.

## Numbers recomputed (all from code: PUBLIC_LIMITS / LINKEDIN_LIMITS)

| Claim | Inputs | Result | OK |
|---|---|---|---|
| Pile ceiling with the 14-day rule | 100/week x 14/7 | 200 | yes |
| Pile if nothing withdrawn | 100 x 26 weeks | 2,600 | yes |
| Times longer in the pile | 182 / 14 | 13 | yes |
| Paced withdrawals per week | 15 x 5 + 40 x 2 | 155 | yes (matches constants.ts comment) |
| 100 / 250 / 500 backlog | ceil(n/155 x 7) | 5 / 12 / 23 days | yes |
| Warning threshold | pendingInvitesWarn | 150 (code uses >=, so "reaches", not "passes") | fixed |
| Healthy acceptance flag | minHealthyAcceptanceRate 0.3 | 30% | yes |
| Outside-invite age | withdrawOutsideAfterDays | 21 | yes |

## LinkedIn facts checked against primary pages (fetched 15 Dec 2026)

| Fact on page | LinkedIn page | Result |
|---|---|---|
| Desktop and app paths, confirm pop-up | help a568295 | match |
| Recipient not notified | a568295 | match |
| No re-invite for up to three weeks | a568295, 4800 | match |
| No bulk withdraw | a568295 | match |
| Page and Event invitations can be withdrawn | a568295 | match |
| Expire after six months, up to two reminders, withdraw stops reminders, expired can be re-sent | a548242 | match |
| Ignored / left pending as a restriction reason; up to a month for too many outstanding | a551012, 4800 | match |
| Withdrawing does not remove a restriction | a550555 ("Withdrawing pending invitations will not remove the restriction") | page credited 4800, which does not say it; fixed |
| Support cannot remove restrictions on request | 4800 | match |
| Unauthorized tools can lead to restriction | a1341387 | match |

## Fixes made (body only; title, H1, meta, H2 wording, URL untouched)

1. Restriction section and FAQ: the "withdrawing will not remove the restriction" claim is now credited to the invitation limit page (a550555), where it is published; 4800 kept for "support cannot remove on request" and the up-to-a-month wait.
2. Removed the unlinked "one published study of 16,492 requests, 88% within a week" stat (no primary source; rulebook: every outside claim linked, no vendor studies on guides). Replaced with plain reasoning.
3. Removed the anonymous vendor "under 800" ceiling from the FAQ and the known/not-known table (vendor fact on a guide, unlinkable).
4. Removed "third-party guides report/say withdrawn invitations still count" research-log lines; kept the conclusion as advice.
5. Nora re-invite paragraph was too broad: Nora's own withdrawn invitees are never re-invited (rule 24), but people from the rep's older invitations are only kept out of searches for `reinviteBlockDays` (30). Now says both, number imported from code.
6. "once it passes 150" changed to "reaches" to match `>=` in needs-you.ts.
7. App steps: dropped unverifiable "on some versions" variants; LinkedIn's own steps kept.
8. Flow: first H2 no longer repeats the click paths (points to the how-to section); every "as of" date is now December 2026 (rechecked today).
9. Overlap: reworded the "no tool can promise..." sentence shared with 3 other pages.

`node scripts/seo-check.mjs`: 9 passed, 0 failed. Web typecheck clean. Commit dde9c47.

## Round 2 scores (after fixes)

| Dimension | Score |
|---|---|
| Answers fast | 94 |
| Information gain | 92 |
| Accuracy | 94 |
| Flow | 91 |
| Voice | 92 |
| Title and meta | 93 |
| Zero overlap | 95 |

**PASS** (90+ on every dimension).
