# 05 Cold rater + fact check: /guides/is-linkedin-automation-safe

Rater: agent 5 (fresh, page text only). Date: 2026-12-15. Writer commit rated: d5c79cb. Fix commit: 3ef9c6c.

## Round 1 scores (d5c79cb)

| Dimension | Score | Note |
|---|---|---|
| Answers fast | 94 | Lede answers in 2 sentences; short-answer bullets follow at once |
| Information gain | 93 | First-account incident with timeline, stats provenance table, copyable checklist, enforcement table |
| Accuracy | 86 | Prohibited-software page claim wrong (see below); all other facts check out |
| Flow | 91 | Skeleton in order, H3s sized well |
| Voice | 91 | One person talking, plain, no hedging |
| Title and meta | 92 | Title 58 chars keyword first, H1 = title, description 152 chars, one promise |
| Zero overlap | 78 | 8 sentences duplicated or near-duplicated on other Nora pages |

FAIL on accuracy and overlap. Fixed the body (title, H1, meta, H2s, URL untouched).

## Fact check

### Numbers recomputed from code (`packages/shared`, `@le/linkedin` dist)
| Page claim | Code | Result |
|---|---|---|
| Start 10/day, ramp to 35 over 5 weeks | invitesPerDayStart 10, invitesPerDayMax 35, warmupDays 35 / 7 = 5 | OK |
| 100 a week, 50 messages a day | invitesPerWeek 100, messagesPerDay 50 | OK |
| Gap at least 2 min, random 2 to 9 | minGapMs 2 min, maxGapMs 9 min, nextGapMs = min + r*(max-min) | OK |
| Cooldown 6 h, then 12, doubling up to 72 | classifyProviderError("errors/cannot_resend_yet").cooldownMs = 6 h; backOff(6h,1) = 12 h; cap 72 h | OK |
| Ten on an 8-hour day about 34 min apart | invitePaceMs(10, 8 h) = 480 / (10 x 1.4) = 34.3 min | OK |
| Acceptance flag below 30% | minHealthyAcceptanceRate 0.3 | OK |
| Note 200 chars or fewer | INVITE_NOTE_MAX_CHARS 200 | OK |
| Pending withdrawn after 14 days | withdrawAfterDays 14 | OK |
| 7 invitations in 27 min (4:52 to 5:19 p.m.) | BURST_FIRST_MIN 16:52, BURST_LAST_MIN 17:19 = 27 min; matches CLAUDE.md rule 48 | OK |
| Unknown refusal treated as final | classifyProviderError(unknown) = permanent | OK |

### LinkedIn facts against primary sources (fetched 2026-12-15)
- User Agreement: effective November 3, 2025; section 3.4 reserves restrict, suspend or terminate; section 8.2 bans bots or unauthorized automated methods to add contacts or send messages. OK.
- Help 4800 (invitation restrictions): three reasons as stated; "Most restrictions will automatically be removed within one week"; "won't be able to remove invitation restrictions upon request"; "All LinkedIn members (Basic and Premium) are subject to invitation limits". OK (FAQ 1 and table).
- Help 90586 (automated activity): degraded experience, restricted functionality or account restriction; more harmful behavior; re-enabled at the time in the notice; second review. OK.
- Help 62928: use I Don't Know only for a true stranger; most common reason is too many invitations to people you don't know. OK.
- Help a1341387 (prohibited software): approved software incl. official APIs and authorized agentic tools permitted. Page said it "does not ... say how a tool qualifies". Wrong: it gives one example and a test (official connection paths vs. asking for credentials or session). FIXED.
- Stats: 83%/17% of 1,000+ accounts traced to a vendor post (confirmed in search). 23% of 50 accounts not re-found in a fresh search; the page already labels it a vendor test with no method, so the claim stays within what is known. PLAUSIBLE, no change.

### Home link
In-sentence `<Link href="/">Nora, our AI SDR for LinkedIn</Link>` in the first short-answer bullet, well inside the first 30%. OK.

## Overlap fixes (each rewritten in this page's own words)
1. Short-answer bullet "A tool that does is telling you something LinkedIn has not said" (also on /guides/is-linkedin-automation-legal).
2. Enforcement table "Most lift within a week. Support will not remove one on request" (also on /guides/linkedin-account-restricted).
3. Unusual-activity H3 same sentence (also on /guides/linkedin-account-restricted).
4. "I don't know" H3 and FAQ "most common reason ... people you do not know" (also on /guides/linkedin-connection-request-templates).
5. "In Nora, once somebody has been contacted from a workspace" (also on /guides/best-ai-sdr-for-linkedin).
6. "The people waiting stay on the campaign and are invited once the account is sending again" and "a restriction emails you rather than waiting" (also on /guides/linkedin-account-restricted).
7. "You approve the strategy, the copy and the launch" (also on /guides/ai-sdr-pricing).
8. "Invitations still pending after N days are withdrawn automatically" (also on /guides/linkedin-weekly-invitation-limit).

Remaining shared phrases are short paraphrases of LinkedIn's three named reasons, which several guides cite; under 10%.

`node scripts/seo-check.mjs`: 9 passed, 0 failed. `tsc --noEmit -p apps/web`: clean.

## Round 2 scores (3ef9c6c, fix-and-confirm)

| Dimension | Score |
|---|---|
| Answers fast | 94 |
| Information gain | 93 |
| Accuracy | 93 |
| Flow | 91 |
| Voice | 91 |
| Title and meta | 92 |
| Zero overlap | 92 |

**PASS** (90+ on every dimension).

## Items for the gatekeeper / owner
- The registry `updated` for this page is still 2026-12-14 while the body changed visibly on 2026-12-15 (writer commit d5c79cb and this fix). Per rulebook it should move to 2026-12-15 by hand before deploy; the rater did not touch the registry.
- 23% figure: no primary trace re-found today; acceptable as framed, re-check at the next 90-day stats audit.
