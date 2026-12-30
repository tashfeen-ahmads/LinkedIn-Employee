# Cold rating and fact check, 30 December 2026 (round 1)

**Verdict: NOT READY.** Page 1 misses 90 on accuracy. Six blocking text fixes, all short. Both edited pages pass.

## Scores, page 1
| Dimension | Score | Why |
|---|---|---|
| Answers fast | 95 | Date, who is affected, reassurance and replacement in the lede |
| Information gain | 92 | Inputs sorted by who controls them; worked example; team target section |
| Accuracy | 82 | B1 to B5 |
| Flow | 90 | Clear order; the example and the weekly steps disagree (B2) |
| Voice | 91 | One knowledgeable person; two lines overreach (B5, P1) |
| Title and meta | 95 | Title 54 characters, description 149, H1 the same |
| Zero overlap | 92 | SSI has no other home on the site; metric sections stay short and link out |

New text on linkedin-automation-tool-bans: **PASS**. On message-someone-on-linkedin-without-connecting: **PASS**. Link sentences on acceptance rate, reply rate and weekly limit: **PASS**.

## Blocking, page 1

**B1. False claim about the product (CTA).**
Current: "Nora finds people who fit, writes to them, and shows how many accepted, replied, replied well and booked, week by week."
Evidence: `WEEKLY_STAGES` in packages/shared/src/kpi.ts is invited, accepted, replied, meetings. Positive replies are on Results only by period, strategy, campaign and all time, never by week.
Replace: "Nora finds people who fit, writes to them, and shows how many accepted, replied, replied well and booked over the period you pick."

**B2. The weekly method contradicts itself and our tracker guide.**
Current, step 3: "On Friday, count the people you invited three weeks ago. Most who will accept have done it by then."
Current, step 4: "Work out the first two rates for that group only, and put them under last week’s."
Current, under the example: "Your own numbers show that by the second Friday."
Evidence: a group read at three weeks cannot show anything on the second Friday. /guides/linkedin-outreach-tracker says acceptances take about three weeks to settle and replies about six; /guides/linkedin-reply-rate says to wait for the sequence to end. "Most who will accept" has no support: our acceptance guide says LinkedIn publishes no figure.
Replace step 3: "On Friday, take the people you invited three weeks ago and work out their acceptance rate."
Replace step 4: "Do the reply rate for the people you invited six weeks ago, since answers to a follow-up come later. Put both under last week’s."
Replace the example line: "The acceptance rate would show it first, once the first week’s invitations were three weeks old."

**B3. The conclusion contradicts the page.**
Current: "The score told you how busy you were on LinkedIn. Whether anybody wanted to hear from you was always a separate question, and you can answer it with a spreadsheet and ten minutes on a Friday."
Evidence: the page's own table, and LinkedIn help a105145, say acceptance rate and response rate were inputs to the score.
Replace: "The score mostly told you how busy you were on LinkedIn. Whether people wanted to hear from you was in there too, mixed in with everything else. A spreadsheet and ten minutes on a Friday will show it on its own."

**B4. "Each a share of the one before" is false for meetings.**
Current: "Four numbers, each a share of the one before."
Evidence: the table below says meetings are "counted one by one".
Replace: "Three rates and a count."

**B5. A cause stated as fact with nothing behind it, and out of season.**
Current: "If your posts reach fewer people this autumn than last, look at what you posted and how often. The missing score is a coincidence."
Evidence: the page has only shown that LinkedIn's two pages do not mention an effect. It is published on 30 December.
Replace: "If your posts have reached fewer people since September, look first at what you posted and how often."

**B6. Home link too late (rulebook, Links).**
The only in-sentence home link is at word 602 of 1,653 (36%). The rule is the first 30%.
Current: "Should you pay to get back in? Only if you would buy Sales Navigator anyway."
Replace: "Should you pay to get back in? Only if you would buy Sales Navigator anyway. <Link href="/">Nora, our AI SDR for LinkedIn</Link>, works with or without it." (Supported by /free-linkedin-automation-tool and the prospecting guide.)
Then, since each URL is linked once, change "They are also the first two numbers Nora, the AI SDR for LinkedIn, reports for a campaign." to "They are also the first two rates Nora reports for a campaign.", with no link.

## Optional polish, page 1
- **P1.** "A target on the score pays people to click around LinkedIn, because clicking is the cheapest way to move it." The reason is unsupported; the trainer's record shows one post moving a part from 5 to 9.7. Replace: "A target on the score rewards people for being active on LinkedIn, whether or not anyone answers them."
- **P2.** Good replies, if low: "They are curious, but not about what you sell". A low share means few asked anything. Replace: "People answer to be polite or to say no, so check who you invite and what you offer".
- **P3.** Reply rate, if low: "The first message is about you". Our reply-rate guide puts the wrong people first. Replace: "The wrong people accepted, or the first message is about you".
- **P4.** "Two items depend on somebody else saying yes". Endorsements and followers depend on others too. Replace: "Two items show how people respond when you contact them:".
- **P5.** "LinkedIn gives two reasons." The page also names changing buyer behavior and longer, more complex sales. Replace: "LinkedIn’s page gives two main reasons."

## Optional polish, edited pages
- Acceptance rate: "LinkedIn used to fold acceptance into one score" is still true for Sales Navigator users. Replace "used to fold acceptance into one score" with "folds acceptance into its SSI score", and "lost that SSI score" with "lost sight of it".
- Message guide: "Check this first, because it is free and has no conditions." has no clear "this". Replace: "Check whether you are already connected first, because then messaging is free and needs none of these routes."
- Tool bans: step 2 and the account-restricted guide both say to save the notice. Short, and the new section covers a warning before a lockout, so no change needed.

## Checked and correct
- LinkedIn SSI page: 0 to 100, "From SSI to AI", "no longer accurately reflects", both reasons, the "Get your SSI score" button, no cutoff notice.
- Help a105145: every input in the table, the team leaderboard, admin insights, "Last updated: 7 years ago".
- Szymański: 7 September banner, 8 September cutoff, the current message, 65 against 34, 85 with no change in sales. SmartCompany: 28 October 2025, quote matches.
- Help a1340567: "unauthorized" wording, three consequences, password advice, re-enabled at the time on the notice, contact route; updated 3 weeks ago.
- Help a541865: profile and Messaging steps, app steps, email copy.
- Sums: 52/160 = 32.5%, 51/300 = 17%, 11/52 = 21.2%, 6/51 = 11.8%, 300 - 160 = 140, 52 - 51 = 1; 300/160 = 1.875, "nearly doubled".
- Code: acceptance 30%, reply 15%, below target flagged, 100 invitations a week.
- `node scripts/seo-check.mjs`: 18 passed, 0 failed.

## Not a text defect, for the gatekeeper
- Length is about 1,650 words against a counted median of 2,416, under the rulebook's 15% band (2,054). SERP.md gives a reason and notes that the counts run high. I would not pad it; record it as an accepted exception.
- SERP.md came from WebSearch, with no live Google or Bing page. The rulebook asks for both.
- The live message at linkedin.com/sales/ssi was not seen first-hand by anyone on our side.

# Round 2, 30 December 2026 (after the fixes)

**Verdict: PASS.** 90 or more on every dimension, no blocker left.

| Dimension | Round 1 | Round 2 |
|---|---|---|
| Answers fast | 95 | 95 |
| Information gain | 92 | 92 |
| Accuracy | 82 | 94 |
| Flow | 90 | 93 |
| Voice | 91 | 92 |
| Title and meta | 95 | 95 |
| Zero overlap | 92 | 92 |

- **B1 fixed.** The CTA says "over the period you pick", which is what Results shows.
- **B2 fixed.** Acceptance is read at three weeks and replies at six, matching the tracker guide. The "second Friday" line is gone.
- **B3 fixed.** The conclusion now says the response signals were in the score, mixed with the rest.
- **B4 fixed.** "Three rates and a count."
- **B5 fixed.** The coincidence claim and "this autumn" are gone.
- **B6 fixed.** The home link is at word 420 of 1,702 (25%), linked once in the text.
- Polish P1 to P5 and the two edited-page lines are applied and read correctly. The new October 2025 step in the figure matches the SmartCompany article.

Optional, not needed for deploy: "Start with last month’s invitations" (conclusion) and "Give people a month to build their own baseline" (teams) sit a little short of the six weeks replies need. "Start with invitations from six weeks ago" and "Give people two months" would line up.
