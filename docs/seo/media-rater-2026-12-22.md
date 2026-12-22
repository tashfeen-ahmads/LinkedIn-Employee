# Cold rater and fact check, media pass, 2026-12-22

Scope: the changes in commit 5e53872 on four pages. Read from the diff, the prerendered HTML and the screenshots at 360 and 1280. Pass is 90 or more on every line.

## Scores

| | Withdraw | Limits | Pricing | Prospecting |
|---|---|---|---|---|
| Answers the gap fast | 95 | 94 | 93 | 92 |
| Information gain | 90 | 91 | **80** | 90 |
| Accuracy | 95 | **82** | 93 | **84** |
| Flow with the text around it | 92 | **84** | 90 | **88** |
| Human voice | 92 | **88** | 91 | 92 |
| Figure clarity | 95 | **85** | 91 | 90 |
| No overlap with our other pages | 92 | 92 | 92 | 91 |

## Must fix

### 1. /linkedin-automation-limits: figure caption (accuracy, flow, voice, clarity)

The figure draws Nora's dot at 35, past the cited 20 to 25, and does not say why. "The week binds first" is jargon, and it is untrue for a new account: at 10 a day, five days is 50, so the daily cap binds. The proper explanation exists ("One figure is above the usual guidance on purpose"), but it comes two paragraphs later, after the monthly arithmetic.

Replace the caption with:

> Actions a day. The ranges are commonly cited estimates, not LinkedIn figures. Nora's 35 is the most a fully warmed account can send on one day, not a daily pace: the limit of 100 in any seven days averages 20 a day over a five-day week.

Numbers from `invitesPerDayMax`, `invitesPerWeek` and `invitesPerWorkingDay`. Also move the "One figure is above the usual guidance on purpose" paragraph to directly after the figure, before "The monthly row is". No wording change to it.

### 2. /guides/linkedin-prospecting: likes and comments (accuracy, flow)

"Nora does this too" points back at commenting a few days before the invitation. The code does not time it that way: people waiting to be invited are eligible, but accepted people come first, then invited, then queued. The rest of the passage is correct.

Replace from "Nora does this too" to "the same courtesy." with:

> Nora likes and comments too while a campaign is running, but it does not time them to land before an invitation. It likes recent posts by the people in that campaign, starting with those who accepted, and leaves a short comment when a post says enough to respond to. Likes and comments are on by default, and each has its own off switch. What Nora can do shortly before an invitation is view the person's profile, a lighter version of the same courtesy.

### 3. /guides/linkedin-prospecting: daily routine, item 4 (accuracy)

"Drop anyone who has changed job" contradicts the warm signals section, which lists a job change as a reason to invite.

Replace the second sentence with:

> Drop anyone whose current role or company no longer fits.

### 4. /pricing: the Nora Pro paragraph (information gain)

It repeats the plan card and the FAQ, and the figure repeats six rows of the table under it. Say what the reader cannot see there: what happens to a pricing question on Pro, which the figure shows only as "Not included".

Replace with (prices still read from `PLANS`):

> Nora Pro is the plan for people who want to approve every reply and confirm every meeting themselves. Nora still writes the notes, the follow-ups and the reply drafts. A question about your prices waits for you, and nothing syncs to a CRM. It costs $99 a month, or $990 a year.

## Facts checked

- **Withdraw path:** matches LinkedIn Help a568295, read 2026-12-22, desktop and app. "You can't bulk withdraw invitations", recipient not notified, up to three weeks before a new invitation, "any time before it's accepted" and "can't be restored" are all on that page.
- **Invitations:** 10 rising to 35 over 35 days, 100 in a rolling seven days (`LINKEDIN_LIMITS`, `dailyInviteCap`). Correct.
- **Messages 50, profile views 40:** correct.
- **Hourly acceptance check:** `acceptance-hourly` in `apps/worker/src/queues.ts`. Correct.
- **20 to 90 minutes:** counted from when Nora notices, as drawn (`acceptance.ts`). Correct.
- **Day 14 withdrawal:** `withdrawAfterDays`, `withdraw.ts`. Correct; it happens that evening or on a day off, in small batches.
- **Not invited again:** `linkedin-action.ts` closes a queued person who has a `last_contacted_at`; `targeting.ts` leaves out people already in the workspace. Correct within one workspace. The 30-day block is for invitations sent outside Nora.
- **Reply approval:** `reply_mode` defaults to `approval`. Correct.
- **Plan steps:** all six rows match `PLAN_FEATURES` and `TIER_FEATURES`.
- **Likes and comments:** both default to true (migrations 0053, 0058), separate switches, accepted first (`engagement.ts`, rule 68). Correct apart from the timing in fix 2.

## Notes, not blocking

- `packages/shared/src/constants.ts` says 14 days is "the earliest LinkedIn lets an invitation be withdrawn". LinkedIn Help gives no minimum age. The page is right; the comment is not.
- /pricing says elsewhere that Pro users "approve every message", while the figure shows Nora sending follow-ups on Pro. That wording predates this commit.
- "LinkedIn has no separate unsend button" is a fair reading of the help page, which does not say it in words.

## Not checked

- LinkedIn's live screens (no signed-in session); the click path rests on the help page.
- The origin of the commonly cited ranges. This commit only moved them.

## Verdict

- /guides/withdraw-pending-linkedin-invitations: PASS
- /linkedin-automation-limits: NOT READY (fix 1)
- /pricing: NOT READY (fix 4)
- /guides/linkedin-prospecting: NOT READY (fixes 2 and 3)
