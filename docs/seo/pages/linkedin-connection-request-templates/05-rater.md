# 05 Cold rater + fact check: /guides/linkedin-connection-request-templates

Rater: fresh agent, read only the page component text (page.tsx, guide2-templates.ts). Date: 15 Dec 2026.

## Round 1 scores

| Dimension | Score | Why |
|---|---|---|
| Answers fast | 92 | Lede gives the three rules and the count in 60 words; summary box follows. |
| Information gain | 92 | 24 annotated notes with computed counts, "Uses" line, before/after rewrites, buyer table. |
| Accuracy | 82 | Said LinkedIn's help gives 200 "on a free account"; the help page gives 200 and no higher Premium figure. Misquoted help 62928 ("when too many recipients say they do not know you"). Told readers to aim for 180 to 190 while all 24 notes on the page run 119 to 164. |
| Flow | 89 | The aim figure contradicted the templates that follow it. |
| Voice | 88 | Research-log line ("collections we read in October 2026"); engagement template "glad the post landed" broke the page's own rule to leave the reaction unsaid. |
| Title and meta | 92 | Title 54 chars, keyword first, H1 = title; description 152 chars, one promise. |
| Zero overlap | 84 | Length FAQ answer near-verbatim with /guides/linkedin-connection-note-character-limit FAQ ("treat 200 as the hard stop: that works on every account, and it is the cap Nora enforces"); "guides list 300 for Premium" shared with /tools/connection-note-checker; withdraw sentence shared with /guides/withdraw-pending-linkedin-invitations; "from that person's own profile" shared with two guides. |

## Numbers recomputed (from code, not the page)
- 24 templates on page (`everyTemplate()`), lede prints COUNT: 24. Correct.
- Lengths 119 to 165 after fix (was 119 to 164); max 165 + headroom 20 = 185 <= 200. Correct.
- Rewrite counts: Sam 130, Dana 145, Chris 138, Ana 138; page computes them with `noteLength`. Correct.
- `INVITE_NOTE_MAX_CHARS` = 200, `FREE_NOTES_PER_MONTH` = 3 (packages/shared/src/constants.ts). The page uses no `PUBLIC_LIMITS` value.
- `LINKEDIN_NOTE_LIMITS` = {free 200, premium 300} (lib/note-check.ts).

## LinkedIn facts against primary sources (fetched 15 Dec 2026)
- a563153: "Each message can be up to 200 characters", no Premium length given; free accounts personalize 3 requests a month, Premium unlimited. Page now says exactly this, 300 attributed to "some guides".
- 46662: free and Basic up to three personalized requests a month; Premium unlimited. Matches `FREE_NOTES_PER_MONTH` 3.
- 62008: "won't be able to send a new invitation to the same member for up to three weeks". Matches.
- 62928: "most common reason for an invitation restriction is sending too many invitations to people you don't know". Page reworded to match.
- a1341387: LinkedIn does not permit unauthorized third party software that automates activity. Matches.

## Fixes (body only; title, H1, meta, H2s, URL untouched)
1. Length FAQ rewritten in this page's words: write to 200, help page names no higher Premium figure, notes here run SHORTEST to LONGEST (computed).
2. Four-rules length card: dropped the 180 to 190 aim, states the computed range and headroom, help page wording corrected.
3. 62928 sentence corrected to LinkedIn's own reason.
4. Withdraw sentence reworded (no shared phrasing).
5. "we read in October 2026" research-log line removed.
6. At-scale bullet reworded (no shared phrasing).
7. Engagement reaction template rewritten so it no longer names the reaction (165 chars, test passes).
8. Unused `NOTE_AIM` import removed.

`node scripts/seo-check.mjs`: 18 passed, 0 failed. `vitest test/seo-templates.test.ts`: 52 passed.

## Round 2 scores (after fixes)

| Dimension | Score |
|---|---|
| Answers fast | 93 |
| Information gain | 92 |
| Accuracy | 93 |
| Flow | 91 |
| Voice | 91 |
| Title and meta | 92 |
| Zero overlap | 91 |

**PASS** (90+ on every dimension).
