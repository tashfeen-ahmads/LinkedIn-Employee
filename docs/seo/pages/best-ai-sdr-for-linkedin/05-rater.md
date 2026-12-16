# 05 Cold rater + fact checker: /guides/best-ai-sdr-for-linkedin

Agent 5 (fresh), 2026-12-16. Branch seo-b3-best-ai-sdr-for-linkedin, from writer commit 2f3acab. Read `rendered.txt` first as a reader, then checked facts against code and LinkedIn's own pages.

## Round 1 (writer's page as committed)

| Dimension | Score | Notes |
|---|---|---|
| Answers fast | 94 | 56-word lede answers the query, then a 3-line summary |
| Information gain | 91 | Seven questions, complaint-theme table, 30-minute test; no drawn figure of the page's own data |
| Accuracy | 84 | 3 faults, below |
| Flow | 90 | /alternatives linked twice; safest-tool guide linked in the callout and the conclusion |
| Voice | 92 | One person helping one buyer; plain, no hedges |
| Title + meta | 91 | Title 53 chars, keyword first; meta 147 chars, keyword once |
| Zero overlap | 94 | Max 5.4% 6-word shingle overlap, with /guides/ai-sdr-pricing (shared price figures) |

Accuracy faults:
1. "LinkedIn's rules on automated activity prohibit automated sending": the linked LinkedIn Help page (answer 90586, "Automated activity on LinkedIn") says LinkedIn does not allow unauthorized third-party software that automates activity on the site. It does not mention sending. The claim also had no date.
2. "A single LinkedIn account should not send more than about 100 invitations a week" read as a LinkedIn fact. LinkedIn does not publish a number: its help page "Invitation limit reached" (answer a550555) gives none. 100 is Nora's own cap (`LINKEDIN_LIMITS.invitesPerWeek`).
3. The FAQ said prices run "from about $40 a month", but the summary and table show free plans (data platforms, some sequence tools).

## Fixes (body only; no title, H1, meta or H2 change)
- Automated-activity sentence now matches the help page and is dated: "LinkedIn's help page on automated activity says, as of December 2026, that it does not allow unauthorized software that automates activity on the site".
- Weekly line: LinkedIn limits invitations, and its help page on reaching the limit gives no number as of December 2026 (linked, nofollow). Nora never sends more than `PUBLIC_LIMITS.invitesPerWeek` a week from one account.
- FAQ cost: "from free plans and about $40 a month up to about $45,000 a year".
- Duplicate links removed: the callout names the safest-tool guide without a link (the conclusion links it), and the second /alternatives paragraph is gone.
- New own figure: `CostBars` showing the lowest published entry price of each kind of tool as a yearly cost (from `PLAN_FIGURES` and the low ends in `KIND_PRICES`). Nora has no bar. It is followed by one paragraph reading the bars: Sales Navigator adds `SALES_NAV_MONTHLY`, and 1,000 contacts take 10 weeks for one account at 100 a week.

## Numbers recomputed
| Claim on page | Check | Result |
|---|---|---|
| 10 a day at start, 35 max, 100 a week, 50 messages a day | `LINKEDIN_LIMITS` via `PUBLIC_LIMITS` (packages/shared/src/constants.ts) | 10 / 35 / 100 / 50, match |
| Ramp over 5 weeks from the first send | warmupDays 35 / 7 = 5; `dailyInviteCap` clock = first action (packages/linkedin/src/rate-limit.ts) | match |
| Notes of 200 characters or fewer | `INVITE_NOTE_MAX_CHARS` = 200 | match (Nora's own rule, imported) |
| 14-day trial | `TRIAL_DAYS` = 14 (lib/plans.ts, packages/billing) | match, imported 5 times |
| $3,750 a month = about $45,000 a year | 3,750 x 12 = 45,000 | match |
| Bars: 468 / 1,788 / 2,220 / 3,000 / 6,000 / 45,000 a year | 39, 149, 185, 250, 500, 3,750 x 12 | match the table's low ends |
| 1,000 contacts at 100 a week = 10 weeks | ceil(1000 / 100) | match |
| "$40 to $100" in FAQ vs $39 to $99 in table | rounding | consistent |
| Seven questions, six test steps, 7 complaint rows, 7 FAQs | counted on the page | match |
| Seven invitations in 27 minutes | anchor #seven-in-27 exists on /guides/is-linkedin-automation-safe | match |

LinkedIn primary sources (fetched 2026-12-16): Help answer 90586 "Automated activity on LinkedIn" (no software that automates activity); Help answer a550555 "Invitation limit reached" (limit exists, no number published).

## Round 2 (final page)

| Dimension | Score |
|---|---|
| Answers fast | 94 |
| Information gain | 93 |
| Accuracy | 93 |
| Flow | 92 |
| Voice | 92 |
| Title + meta | 91 |
| Zero overlap | 95 (max 5.1%, /guides/ai-sdr-pricing) |

PASS: 90+ on every dimension. Watch item for the owner, not fixed (title is locked under the body-only rule): one top-3 result already says "2027" in its title, so the "in 2026" title needs a decision in January.
