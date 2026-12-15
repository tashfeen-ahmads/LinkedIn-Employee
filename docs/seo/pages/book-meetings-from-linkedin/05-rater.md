# 05 Cold rater + fact check: /guides/book-meetings-from-linkedin

Date: 2026-12-15. Rater: fresh agent (rulebook agent 5), read the page component text only, not the writer's notes.

## Round 1 scores (page as of b7c6146)

| Dimension | Score | Why |
|---|---|---|
| Answers fast | 93 | 58-word lede answers the query; "In short" box gives the four rules before the first H2. |
| Information gain | 92 | Six-step path table, objection table, confirmation/reminder/no-show templates, the never-invent-a-time mechanics. |
| Accuracy | 80 | See fixes 1 to 5. |
| Flow | 91 | Follows the reply-to-calendar order. |
| Voice | 91 | One person helping one reader; no banned words. |
| Title and meta | 90 | Title 52 chars, keyword first; meta 152 chars, one promise. Not changed (rulebook). |
| Zero overlap | 84 | 9-word matches with 3 pages (acceptance timing sentence), the legal guide (GDPR line), the follow-up guide (sequence link line), app copy in `cta.ts` (redirect line). |

## Fixes applied (body only, commit 79346da)

1. **Note length.** "200 characters on a free account (more on Premium)": LinkedIn's help page [46662](https://www.linkedin.com/help/linkedin/answer/46662) says "Each message can be up to 200 characters" with no Premium length. Replaced with a dated, linked statement of the 200 cap (`INVITE_NOTE_MAX_CHARS` = 200).
2. **165,000 Calendly profiles.** The Social Media Today link did not contain that number. Relinked to Calendly's 20 March 2025 press release, which states it word for word, and dated it to the day.
3. **Unlinked vendor advice** ("Even Calendly's own advice is...") came from a vendor blog. Cut (rulebook: vendor blog never cited on a guide).
4. **Contradiction.** The final list said replies send "inside working hours"; the code (`pipeline.test.ts`: "sends a reply on a Sunday night, outside the account's sending hours") and the page's own earlier section say answers do not wait. Fixed: follow-ups wait for working hours, answers to a reply do not; both share the daily cap.
5. **User Agreement line** now dated and linked to LinkedIn's User Agreement (8.2: "Use bots or other unauthorized automated methods to access the Services").
6. **Overlap.** Rewrote the acceptance-timing sentence, the sequence-guide link sentence, the GDPR Article 21 sentence, the click-tracking sentence and the User Agreement sentence. Re-run of the 9-word duplicate scan against every `apps/web/src` file and `packages/shared/src`: zero matches.

## Numbers recomputed (code and primary sources)

| Claim on page | Check | Result |
|---|---|---|
| First message {FOLLOW_UP_MIN} to {FOLLOW_UP_MAX} minutes after acceptance | `LINKEDIN_LIMITS.acceptFollowUpMinMs/MaxMs` = 20 and 90 min; hourly check per `tour.ts` | 20 to 90, correct |
| Note cap {INVITE_NOTE_MAX_CHARS} | constants.ts 200; LinkedIn help 46662 (Dec 2026) 200 | correct |
| Pitch at most {PITCH_MAX_CHARS} | constants.ts 90 | correct |
| {PUBLIC_LIMITS.messagesPerDay} messages a day, shared by replies and follow-ups | `messagesPerDay: 50`; `rate-limit.ts` daily_message_cap on message kinds | correct |
| 15-minute calendar reminder | `packages/calendar/src/ics.ts` VALARM `TRIGGER:-PT15M` | correct |
| Booking link per prospect, expires | `jobs/book.ts` LINK_TTL_DAYS = 14, token tied to prospect | correct |
| DB refuses second meeting at same start per rep | migration 0012 `meetings_one_per_rep_slot (rep_user_id, starts_at)` | correct |
| Opt-out phrase list | `OPT_OUT_PHRASES` imported, 8 phrases | correct |
| Objection/referral drafts: no pitch, link or times | `reply-playbook.ts` objection/referral: pitch/link/slots false | correct |
| Own scheduling link "not counted" note | `analytics-section.tsx` line 355 | correct |
| Read receipts / "Sent" indicator | LinkedIn help 71013 and a569649, fetched 2026-12-15 | correct |
| Custom profile button, Premium Business / Sales Navigator / Recruiter Lite, "Book an appointment" | LinkedIn help a1484520 | correct |
| Invitation feature not for promotional messages | Professional Community Policies, fetched 2026-12-15 | correct |
| 165,000 LinkedIn users with a Calendly link, March 2025 | Calendly press release 2025-03-20 | correct after relink |
| Example times: three options on three days | TIMES = Tue/Wed/Thu; confirmation and reminder both Thu 9:30 ET | consistent |

## Other checks
- In-sentence home link: `<Link href="/">Nora, an AI SDR for LinkedIn</Link>` in the first paragraph after the summary box, well inside the first 30%. PASS.
- Competitor names: none from `COMPETITOR_NAMES` (Calendly and Cal.com are scheduling tools, not on the list; the existing H2 names them and was not touched).
- `node scripts/seo-check.mjs`: 9 passed, 0 failed. `tsc --noEmit` on @le/web: clean.

## Round 2 scores (after 79346da)

| Dimension | Score |
|---|---|
| Answers fast | 93 |
| Information gain | 92 |
| Accuracy | 94 |
| Flow | 91 |
| Voice | 91 |
| Title and meta | 90 |
| Zero overlap | 95 |

**PASS** (90+ on every dimension).

## Items for the gatekeeper / owner
- Registry `updated` is still `2026-12-14` while the body changed on 2026-12-15 (writer commit b7c6146 and this one). Gatekeeper to move it by hand if the batch ships today.
- Meta description does not contain the focus query verbatim ("book meetings from LinkedIn"); left as is because meta changes are outside this agent's remit.
