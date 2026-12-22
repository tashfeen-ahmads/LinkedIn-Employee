# 05 Cold rater and fact check, round 1 (2026-12-22)

Read as a searcher from the prerendered HTML first, then checked against the rulebook, code and LinkedIn Help (raw page text fetched today).

| Dimension | Score | What cost points |
|---|---|---|
| Answers fast | 95 | Lede answers in 62 words; table follows quickly. |
| Information gain | 92 | Event correction, route table and order are real additions. The InMail section leaves out that a credit can come back. |
| Accuracy | 88 | LinkedIn facts hold. The call-to-action misdescribes Nora on this page (M1). Smaller: S1, S2. |
| Flow | 87 | The decision path contradicts the Open Profile section and has no way on when a "yes" route is blocked (M2, M3). |
| Human voice | 93 | Plain and specific. "That has closed." is slightly stiff. |
| Title and meta | 96 | Title 53, H1 identical, meta 152, keyword once. |
| Zero overlap | 95 | Six-word sequences shared with our other guides are mostly the shared call-to-action; the event rule is the main content match. |

## Must fix

**M1. Accuracy: the call-to-action.** "Let Nora run this for you" / "It finds the people, writes one note per person and paces the sending inside these limits."
On this page "this" means all five routes, InMail and message requests to strangers included. It contradicts the body ("The other four you do by hand"). A free account also sends only 3 notes a month (`noteAllowance`), then blank requests. The text is shared (`ArticleCta`, `apps/web/src/components/article.tsx`), so give this page an override and leave the default alone.
- Title: `Let Nora send the connection requests`
- Text: `It finds the people, sends connection requests with a note while your account has one left, and messages people once they accept. It does not send InMail or message requests. 14-day free trial, no card.` (keep `TRIAL_DAYS`)

**M2. Flow: figure, step 3.** "No, or you can't tell: go to 4." The Open Profile section says a badge does not settle it and to "Try the steps above", so a reader who can't tell gets two different instructions.
- Question: `Do they have Premium, and might Open Profile be on?`
- Yes: `try to message them from their profile.` Cost: `free if the setting is on. If LinkedIn asks for a credit or an upgrade, go to 4.`
- No: `go to 4.`

**M3. Flow: figure caption.** "Stop at the first yes." Fails when a group member has opted out of messages.
- `Stop at the first yes that works. If that route is blocked, go on to the next question. The free routes come first, and InMail waits until the end because it is the only one that costs money.`

## Should fix (not blocking)

- **S1.** "Plans include between 5 and 50 credits a month, and our page on LinkedIn limits by account type lists them plan by plan." The range matches a541643, but our table leaves out Premium All-in-One (30) and Recruiter Lite (30). Use: `The plans LinkedIn lists include between 5 and 50 credits a month, and our page on LinkedIn limits by account type has the figures for the main ones. If the person accepts, declines or answers within 90 days, you get the credit back.` This also closes the information-gain gap.
- **S2.** Table, Open Profile cap: "Limited on a free plan, number not published". a544787 describes a limit without restricting it to free accounts. Use: `Limited, number not published`.
- **S3.** "That has closed." Use: `That no longer works.`

## Claims checked

| Claim | Checked against | Result |
|---|---|---|
| Attendees can message only attendees they are connected to, no request via the event; organizer can, one at a time | a570508 | Correct |
| Group members can be sent a request; members can opt out | a548266, a552485 | Correct |
| 50 new requests a day is for group admins | a544801 | Correct |
| Open Profile: free for anyone, no InMail; badge and setting separate; free accounts limited | a541684 | Correct |
| Open Profile steps; phone button named InMail | a544787 | Correct |
| InMail needs a paid plan, optional subject, blocked if turned off | a546814 | Correct |
| 5 to 50 InMail credits a month | a541643 | Correct for the plans listed |
| Current coworkers by message request; steps | a554575, a552485 | Correct |
| Decline is private; no attachments | a552485 | Correct |
| 3 to 5 free notes; no note cap on Premium | a563153 (3), a550555 (5); `FREE_NOTES_PER_MONTH` = 3 | Correct |
| 200-character note | a563153; `INVITE_NOTE_MAX_CHARS` = 200 | Correct |
| Reply to a note without accepting | a563153 | Correct |
| Sending limit without a number; blocked members | a554575 | Correct |
| Sample note is 158 characters | Counted | Correct |
| Nora sends a note while one is left, then a blank request | `apps/worker/src/jobs/linkedin-action.ts` | Correct in the body |

## Linking pages (531bfc9..83777d5)

- **Weekly invitation limit:** the corrected event paragraph matches a570508. Group sentence is right; "can still get a message request" would be safer as `can still get a message request from you, unless they have opted out`.
- **Prospecting:** correct, and keeps "Nora does not send InMail".
- **Note character limit:** "the others are free" is correct.
- **Automation limits:** correct. "Nora does not send InMail" follows directly.
- None implies Nora sends InMail or messages strangers.

## Could not check

- LinkedIn's live screens (button names, what appears when Open Profile is off). Help pages only; several are 2 or more years old. The "asks you to upgrade or to use a credit" test is our inference, not a LinkedIn statement.
- InMail allotments for corporate Recruiter seats: not in a541643.

NOT READY
