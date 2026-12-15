# 05 Cold rater + fact check: /guides/linkedin-account-restricted

Date: 2026-12-15. Read the page component's text only, not the writer's notes.

## Round 1 scores

| Dimension | Score | Why |
|---|---|---|
| Answers fast | 94 | Lede gives the three actions in 60 words; "In short" box and the decision table come next |
| Information gain | 93 | Notice-to-action table, appeal routes by type, ID-loop checklist, sourced duration table, copyable appeal, real incident (7 invites in 27 min), Nora's real backoff numbers |
| Accuracy | 84 | Two claims cited to pages that do not say them (below) |
| Flow | 92 | Diagnose, first 48 hours, appeal, ID, duration, causes, restart, permanent, Nora |
| Voice | 92 | Plain, second person, no hedging or fluff |
| Title and meta | 92 | Title 55 chars, keyword first, H1 = title; meta 150 chars with one promise |
| Zero overlap | 86 | Nora section near-verbatim with /guides/is-linkedin-automation-safe (about 4% of words) plus short repeats on 4 other pages |

## Fact check

LinkedIn help pages fetched 2026-12-15:
- answer/4800 (invitation restrictions): the three reasons, a few hours / a few days / up to one month / most within one week, no removal on request, re-invite blocked up to three weeks after a withdrawal, Basic and Premium both covered, cannot buy more invitations, support will not disclose the reason. All match the page.
- answer/a550555 (invitation limit reached): "Withdrawing pending invitations will not remove the restriction", "typically lasts one week". **It says nothing about messages or posts still working.** The page credited that to it. Fixed.
- answer/90586 (automated activity): disable the software, account "automatically re-enabled at the time specified". Matches.
- answer/a1340522 (account restrictions): the four types, the compromised-account case, the appeal route per type. Matches.
- answer/a1342692 (identity verification): Persona, start in the app with a QR code on desktop, government ID / driver's license / passport, no library or school ID, possible selfie, affidavit for Canada, EU and UK, the data LinkedIn receives, deleted within 14 days. Matches. **The work email route is only linked from it, not described.** Reworded so the claim goes to the help center, not this page.

Nora numbers checked against code (`LINKEDIN_LIMITS`, `PUBLIC_LIMITS`, `provider-errors.ts`, `rate-limit.ts`):
- start cap 10 = `invitesPerDayStart` 10
- cap after 7 days: floor(10 + 25/35 x 7) = 15
- cap after 14 days: floor(10 + 25/35 x 14) = 20
- weekly ceiling 100 = `invitesPerWeek`
- healthy acceptance 30% = round(0.3 x 100)
- first cooldown 6 h = `COOLDOWNS.providerLimit`; longest 72 h = `MAX_COOLDOWN_MS`
- auto-withdraw after 14 days = `withdrawAfterDays`
- A restriction or sign-out sends an email and a warning does not: `applyHealth` in `apps/worker/src/accounts.ts`. Matches the page.
- The 7 invitations in 27 minutes story matches CLAUDE.md rule 48 and the safety guide.

Home link: `<Link href="/">Nora, our AI SDR for LinkedIn</Link>` sits in the first H2 paragraph, inside the first 30%. PASS.

## Fixes (commit 4937f5e, body only)

1. Weekly-limit H3: the a550555 citation now covers only what that page says (one week, withdrawing does not lift it). The "still works" sentence stands on its own. Decision-table row: "on invitations only", "Typically one week".
2. Withdrawal claim now uses the help page's own wording.
3. Work email route reworded as a separate help-center check.
4. Rewrote the overlapping lines: the Nora section's four bullets, the closing sentence, "a cap says how many", the summary box line, the three-reasons paraphrase, the "no reason" line and the return-plan spacing line.

`node scripts/seo-check.mjs`: 18 passed, 0 failed.

## Round 2 (confirm)

| Dimension | Score |
|---|---|
| Answers fast | 94 |
| Information gain | 93 |
| Accuracy | 93 |
| Flow | 92 |
| Voice | 92 |
| Title and meta | 92 |
| Zero overlap | 95 (the longest shared run is now a 7-word link anchor) |

**PASS** (90+ on every dimension).

## Owner / gatekeeper items
- The `updated` field for this page in `seo-content.ts` is still 2026-12-14, but the body changed visibly on 2026-12-15 (writer and rater). Under the rulebook it should move to 2026-12-15, written by hand. The gatekeeper should set it, then rebuild so the sitemap and `dateModified` match.
- The FAQ and the duration table still say "as of October 2026" for answer/4800. The page was re-checked today and is unchanged, so the date could move to December 2026. This is optional.
