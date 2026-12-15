# 05 Cold rater + fact check: /guides/linkedin-weekly-invitation-limit

Rated 2026-12-15 from the page component text only (writer notes not read). Rulebook: docs/seo/RULEBOOK.md.

## Round 1 scores

| Dimension | Score | Why |
|---|---|---|
| Answers fast | 88 | Lede 82 words, over the 40 to 80 range; answer itself is in sentence one |
| Information gain | 92 | Published vs not-published table, rolling-window figure, invitation vs account restriction table, even vs fast week table, Sent-tab undercount tip |
| Accuracy | 82 | Three faults (below) |
| Flow | 90 | Clean H2 order; FAQ on SSI was a two-"and" run-on |
| Voice | 89 | "we found no LinkedIn statement" is a research-log line |
| Title and meta | 92 | Title 60 chars, keyword first; meta 142 chars, one promise; not changed (out of scope) |
| Zero overlap | 87 | Nora-counting callout and the "multiply by working days, far more than 100" line near-paraphrase the /tools/linkedin-limit-calculator text |

### Accuracy faults found
1. Step 3 of "what to do now" attributed "withdrawing does not lift the restriction" to LinkedIn Help a568295. That page only says a withdrawn invitation cannot be re-sent for up to three weeks. The not-lift statement is on a550555 ("Withdrawing pending invitations will not remove the restriction").
2. FAQ "Can LinkedIn support remove an invitation restriction?" said LinkedIn "cannot shorten the wait". Help 4800 does not say that. It says LinkedIn "won't be able to remove invitation restrictions upon request" and support "cannot disclose any additional information regarding the type or reason".
3. Worked example (Monday launch, 35/35/30) said a Monday-reset resend "puts 170 into seven days in a row". With a Monday launch and a Monday reset, every seven-day span holds 100. The 170 is the figure's Wednesday-launch case.
4. Minor: the first a550555 anchor quoted "you have reached the weekly invitation limit" as if from that page; the page (titled "Invitation limit reached") never uses that phrase. Link removed there; a550555 stays linked once, in the paid-plans section.

## Fixes (commit 2f9f1ed, body only; title, H1, meta, H2s, URL untouched)
- Lede trimmed to about 77 words.
- Step 3 reworded: the not-lift claim stands unlinked (backed by a550555, linked in the paid-plans section), the a568295 link now anchors the three-week re-invite claim it supports.
- FAQ support answer: dropped "cannot shorten the wait", added "the type of restriction or why".
- Worked example: 170 now scoped to "an account that launched midweek, as the figure below shows".
- SSI FAQ split into two sentences; "we found no LinkedIn statement" replaced by "LinkedIn has never tied it to the invitation limit".
- Nora callout reworded away from the calculator page's phrasing; "stays under 100" made exact ("while that total is below 100", matching rate-limit.ts `invitesThisWeek >= invitesPerWeek` refuses).
- Week-binds line now computes 35 x 5 = 175, 75 over the ceiling, instead of repeating the calculator's "far more than".
- `node scripts/seo-check.mjs`: 9 passed, 0 failed.

## Numbers recomputed (from code: LINKEDIN_LIMITS, PUBLIC_LIMITS, DEFAULT_WORKING_HOURS)
| Number on page | Source | Recomputed |
|---|---|---|
| Weekly ceiling 100 | invitesPerWeek 100 | 100 |
| Daily max 35, start 10, warm-up 5 weeks | invitesPerDayMax 35, invitesPerDayStart 10, warmupDays 35 / 7 | 35, 10, 5 |
| Worked example 35 + 35 + 30 = 100 | min(35, 100 - 70) | 30, total 100 |
| Even spread 20 a day, remainder 0 | floor(100 / 5) | 20, 0 |
| Fast week spent by Wednesday | 35, 35, 30, 0, 0 | Wednesday |
| ~30 accepted a week at 30% | 100 x 0.3 | 30 |
| Figure: Wednesday launch, Monday reset peak 170, resume Wednesday under rolling count | simulate both counters | Wed..Tue = 35+35+30+0+0+35+35 = 170; rolling: next Mon/Tue blocked (100 counted), Wed frees 35 |
| 175 at daily cap, 75 over | 35 x 5, 175 - 100 | 175, 75 |
| Messages 50/day, note 200 chars, auto-withdraw 14 days | messagesPerDay, INVITE_NOTE_MAX_CHARS, withdrawAfterDays | 50, 200, 14 |

## LinkedIn facts checked (fetched 2026-12-15)
- Help 4800: causes (many in short time; ignored, pending or spam; automation), durations (few hours, few days, up to a month, most within a week), no removal on request, support cannot disclose reason, three-week re-invite wait. Matches page.
- Help a550555: "typically lasts one week"; Basic and Premium both subject; cannot buy more while restricted; free members 5 personalized notes a month, Premium unlimited; withdrawing will not remove the restriction. Matches page.
- Help a568295: up to three weeks before re-inviting the same member. Matches page (after fix).
- Help 90586: disable the software or extension; re-enabled at the time in the notice. Matches page.
- business.linkedin.com/sell/resources/SSI: score "no longer accurately reflects the modern sales environment" and does not always correlate with outcomes. Matches page. No invitation-limit link on that page.
- No weekly number on any LinkedIn page, as the page says.

## Round 2 scores (after fixes)

| Dimension | Score |
|---|---|
| Answers fast | 92 |
| Information gain | 93 |
| Accuracy | 94 |
| Flow | 92 |
| Voice | 92 |
| Title and meta | 92 |
| Zero overlap | 91 |

**PASS** (90+ on every dimension). Fix commit 2f9f1ed.
