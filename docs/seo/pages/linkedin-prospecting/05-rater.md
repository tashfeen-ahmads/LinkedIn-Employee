# 05 Cold rater + fact checker: /guides/linkedin-prospecting

Agent 5 (fresh), 2026-12-16. Read `rendered.txt` first, cold, as a reader. Then checked against code and LinkedIn Help pages, fetched on 2026-12-16.

## Round 1 (writer commit a554fac)

| Dimension | Score | Notes |
|---|---|---|
| Answers fast | 93 | 62-word lede defines the term and gives the seven steps. The gate figure follows at once. |
| Information gain | 91 | Peer-versus-buyer trap, profile-ID check, a send-time exclusion check, the warm-signal table, the traced 277% statistic. The profile-viewer bullet said "a few" where LinkedIn gives an exact number. |
| Accuracy | 88 | Every Nora number checks out (below). One line was too narrow: "Follow-up messages are capped separately at 50 a day". In code `messagesPerDay` covers follow-ups and replies together. |
| Flow | 87 | Event attendees bullet repeated the Groups and events H3 almost word for word ("a shared context the other person can check"). "Start every week with these people, then fill the rest of the day" mixes week and day. |
| Voice | 92 | Reads as one practitioner talking to one reader. Advice is stated as advice, for example the one-person-per-company line. |
| Title + meta | 92 | Title 56 characters, keyword first. Meta 153 characters, keyword once, concrete. Both are unchanged from live. |
| Zero overlap | 95 | Highest 6-word shingle overlap is 3.2%, with linkedin-follow-up-after-connection. Deep topics link out once instead of repeating. |

Fixes (body only, `page.tsx` + `rendered.txt`):
1. Profile viewers: "a few of its most recent viewers" changed to "its three most recent viewers from the last 90 days, while Premium shows the full list for up to 365 days" (LinkedIn Help a548046). Table cell changed to "only the three most recent".
2. Event attendees bullet now opens "People who confirmed the same event picked your topic for themselves.", which removes the repeat of the Groups H3.
3. "Start every week" changed to "Start each day with these people, then fill the rest of the allowance from search."
4. "Follow-up messages are capped" changed to "Messages, counting follow-ups and replies together, are capped". The number is still `PUBLIC_LIMITS.messagesPerDay`.

Rebuilt: gate 18 passed, 0 failed.

## Round 2 (after fixes)

| Dimension | Score |
|---|---|
| Answers fast | 93 |
| Information gain | 92 |
| Accuracy | 94 |
| Flow | 91 |
| Voice | 92 |
| Title + meta | 92 |
| Zero overlap | 96 (max 2.7%, linkedin-follow-up-after-connection, recomputed on the rebuilt page) |

**PASS: 90 or higher on every dimension.**

## Numbers recomputed
- Ramp: `rampCapOnDay` = floor(10 + (35 - 10) / 35 x days). Day 7 gives 15 and day 21 gives 25, which match "15 a day after a week, 25 after three". Day 35 gives 35, which matches "35 after about 5 weeks" (`warmupDays` 35 / 7 = 5).
- Weekly ceiling 100 (`invitesPerWeek`), start 10 (`invitesPerDayStart`), messages 50 (`messagesPerDay`), acceptance flag 30% (`minHealthyAcceptanceRate` 0.3). The page reads all of them from `PUBLIC_LIMITS`.
- Gap 2 to 9 minutes: `minGapMs` 2 min and `maxGapMs` 9 min. `rate-limit.ts` draws min + random x (max - min), so the gap stays inside 2 to 9.
- First message 20 to 90 minutes after an acceptance: `acceptFollowUpMinMs` and `acceptFollowUpMaxMs`. Acceptances are checked every hour: the worker queue is `acceptance-hourly`.
- Pending invitations withdrawn after 14 days: `withdrawAfterDays` 14.
- Note limit 200: `INVITE_NOTE_MAX_CHARS` = 200. The example note is 173 characters, counted again.
- 277% claim: 2.74% against the Facebook and Twitter average of (0.77 + 0.69) / 2 = 0.73% is 3.75x, about 275% more. That fits the quoted 277% as the vendor's rounding. 2026 - 2012 = 14 years, which matches "fourteen years old".

## LinkedIn facts checked against primary pages (fetched 2026-12-16)
- InMail FAQ a554514: Premium Business 15 a month, Sales Navigator Core 50. Credits expire after 90 days, and a credit comes back when the recipient accepts. Matches.
- Who viewed your profile a548046: a free account sees its three most recent viewers in 90 days, and Premium sees up to 365 days. Matches after fix 1.
- Event attendee list a548295: you see the full list only after you confirm your own attendance. Matches.
- Messaging attendees a570508: you can message only attendees you are already connected to. Matches.
- Invitation restrictions 4800: restrictions come from many invitations in a short time, or many ignored, pending or marked as spam. Support will not lift them on request. No daily or weekly number is published. Matches.
- Prohibited software a1341387: bars bots and automated methods that add contacts or send messages. Matches.
- Company Page People tab a1313436: shows employees' job titles, areas of study, skills and how you are connected. Matches.
- Sales Navigator glossary a122541: account lists, lead lists, saved searches, the spotlights "Changed jobs in the last 90 days" and "Posted on LinkedIn in 30 days", and TeamLink. Matches.

## Left to the owner
- Length: about 4,759 words of article text against a SERP median of about 2,400. Trimming would remove live text, so it is not done here. The candidates are the statistics H2 and the InMail H3.
