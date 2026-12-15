# 01 Research: /guides/book-meetings-from-linkedin

**Focus query:** how to book meetings from linkedin (registry query; no other registry page owns it).
**Intent (one line):** informational; a seller has LinkedIn conversations and wants them to turn into booked calls.
**Page type consensus:** blog guide 100% of the guide-type top 6 (SERP file `docs/seo/serp/book-meetings-from-linkedin.md`).
**Mode:** body-only upgrade. URL, title, H1, meta and existing H2 wording/order unchanged (no GSC data).

## Keyword rows (2026-12-15-keywords.csv) mapped
- how to book meetings from linkedin (primary): whole page.
- best linkedin message to get a meeting (secondary): NEW FAQ "What is the best LinkedIn message to get a meeting?" plus the existing templates H3.
- how to respond to a positive reply on linkedin (H2 gap, clusters file: "answering a positive reply (propose two times, short call)"): NEW H2 "How to respond to a positive reply on LinkedIn".
- not interested linkedin reply (secondary): existing H2 "When the answer is no" and FAQ, unchanged.

## Primary sources per new fact (checked 2026-12-15)
| Fact | URL |
|---|---|
| When the recipient has read your message, a small profile photo appears next to it; if indicators are off, no one in the conversation can see whether messages were read | https://www.linkedin.com/help/linkedin/answer/71013 |
| A message keeps the "Sent" status when the recipient turned off read receipts | https://www.linkedin.com/help/linkedin/answer/a569649 |
| "Do not use our invitation feature to send promotional messages to people you don't know" | https://www.linkedin.com/legal/professional-community-policies |

## Nora facts used (from code / CLAUDE.md, no numbers typed)
- A reply goes at any hour; the daily message cap still applies (rule 71, `checkAction(..., { answering: true })`).
- Objection and referral replies carry no pitch, no link, no times (rule 66, `replyMove`).
- Price mentions wait for a person by default (already on the page; rule 41 / reply gate).

## Left out (no primary source)
- Reply-speed conversion figures and "50 to 70% of positive replies book" (vendor blogs only).
- Whether turning read receipts off hides others' receipts from you (third-party only; LinkedIn's page only says no one in the conversation can see read status when off, which is what the page says).

## 3c uniqueness test
Value-adds the top 3 lack: the six-step path table, the goals table read from code (CTA_DEFINITIONS), the objections table (what it means vs how to answer), Nora's never-invent rules for times and links, and LinkedIn's read-indicator behaviour applied to a quiet prospect. PASS.

Inbound links: 5 other files link here (follow-up-after-connection, follow-up-sequence, linkedin-prospecting, for/consultants, components/marketing.tsx) plus registry related cards; no inbound links added.
