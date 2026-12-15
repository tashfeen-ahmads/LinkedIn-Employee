# 05 Cold rater + fact check: /guides/linkedin-connection-note-character-limit

Rated 15 Dec 2026 from the page component text only (writer notes not read). Fresh agent.

## Round 1 scores

| Dimension | Score | Notes |
|---|---|---|
| Answers fast | 93 | Lede answers in sentence one (200 free, 300 Premium) and gives the rule (aim 180 to 190, 200 hard stop). |
| Information gain | 93 | 222-character refusal case, 16 of 23 notes at 200 to 278, cut-down note figure counted in code, per-message-type table from LinkedIn Help. |
| Accuracy | 88 | All LinkedIn facts check (below). "Nora stays under 100 a week" contradicts code (`invitesPerWeek: 100` is a ceiling, "never more than"). |
| Flow | 91 | Logical order; the Nora paragraph before the last H2 is a little loose but reads fine. |
| Voice | 85 | Research-log line ("We could not confirm, as of October 2026, how LinkedIn's own invite box shows a count"); "probably date from" hedge; Sales Navigator "untested" said three times (table, body, FAQ). |
| Title and meta | 93 | Title 53 chars, keyword first, H1 = title; description 150 chars, keyword once. |
| Zero overlap | 88 | 8-gram scan of all marketing pages: "the invitation goes with no note at all, which is ordinary on LinkedIn" duplicates /tools/connection-note-checker; "the reasoning is on the LinkedIn automation limits page" duplicates /for/b2b-saas, /for/consultants, /guides/safest-linkedin-automation-tool. |

Home link: in-sentence `<Link href="/">Nora, the AI SDR for LinkedIn</Link>` at word ~170 of ~1,550 (about 11%). PASS.

## Fact check

Numbers recomputed:
- Example notes (`text.length`): 248, 181, 134. 248 is over 200 and under 300; 181 sits inside the 180 to 190 aim; 134 fits. Labels correct.
- `NOTE_AIM` = INVITE_NOTE_MAX_CHARS - 20 / - 10 = 180 / 190. Matches "about 180 to 190".
- "Alexandra-Louise" = 16 chars vs "Sam" = 3: a 13-character swing, consistent with keeping 10 to 20 spare.
- Emoji: "😀".length = 2 in UTF-16; one code point. "many count as two" is correct for a `.length` counter.
- InMail body vs note: 2,000 / 200 = 10, so "about ten connection notes long" holds.
- Sixteen of twenty-three notes at 200 to 278, and the 222-character refusal: recorded in `packages/shared/src/constants.ts` (comment above `INVITE_NOTE_MAX_CHARS`) and CLAUDE.md (PITCH_MAX_CHARS rule).

Code: `INVITE_NOTE_MAX_CHARS = 200` (packages/shared constants.ts:370); `LINKEDIN_NOTE_LIMITS = { free: 200, premium: 300 }` (lib/note-check.ts); `invitesPerDayStart: 10`, `invitesPerWeek: 100` (LINKEDIN_LIMITS / PUBLIC_LIMITS). All imported, none retyped.

LinkedIn Help, fetched 15 Dec 2026:
- a563153: "Each message can be up to 200 characters"; free accounts up to three personalized requests a month; Premium unlimited; People You May Know invites "can't be personalized"; desktop Connect > Add a note; mobile More > Personalize Invite. All match.
- billing a550555: Basic and free members, five a month; Premium unlimited. Matches.
- a546814: InMail subject 200, body 2,000. Matches.
- sales-navigator a411986: required subject 200, body 1,900. Matches.
- lms a427509: message ad subject 60, text 1,500, spaces and punctuation included. Matches.
- business.linkedin.com readability page: 50 to 75 words; phones truncate subjects at 30 to 40 characters. Matches.
- 300 for Premium: not on LinkedIn Help; the page labels it "reported" every time. Correct.

## Fixes applied (body only; title, H1, meta, H2s, URL untouched)

1. "Nora stays under 100 a week" -> "Nora never sends more than 100 a week", and reworded the limits-page link sentence (overlap).
2. "the invitation goes with no note at all, which is ordinary on LinkedIn" -> "the request is sent blank, which LinkedIn treats as a normal invitation" (overlap with the checker tool).
3. Research-log line replaced: "LinkedIn's help pages do not say whether the invite box shows a running count, so count the note before you paste it in."
4. "probably date from" hedge replaced with a plain statement about old pages.
5. Third "we have not tested Sales Navigator" removed from the FAQ (still stated in table and body).

`node scripts/seo-check.mjs`: 9 passed, 0 failed (rendered checks need a build; gatekeeper runs it). Commit 7d93a1e.

## Round 2 (fix-and-confirm)

| Dimension | Score |
|---|---|
| Answers fast | 93 |
| Information gain | 93 |
| Accuracy | 94 |
| Flow | 91 |
| Voice | 91 |
| Title and meta | 93 |
| Zero overlap | 95 |

Re-scan: no 8-word run shared with another marketing page outside imports.

**RESULT: PASS (90+ on every dimension).**

## Items for the gatekeeper / owner
- Registry `updated` for this path is still 2026-12-14 (set in batch 1) while the body changed visibly on 15 Dec (batch 2 deepen + these fixes). Per the rulebook, move it to 2026-12-15 by hand before deploy so dateModified and lastmod match the change.
