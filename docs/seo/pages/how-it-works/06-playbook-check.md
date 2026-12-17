# Gatekeeper check: /how-it-works (batch 4b final, 2026-12-17)

Branch `seo-b4-1217`. Change reviewed: `git diff eb0be27` (commit 3e324c3 plus uncommitted work). Body only. Gatekeeper is a fresh agent; no page source was edited.

## Commands and results

| Command | Result |
|---|---|
| `pnpm build --force` | exit 0, 10/10 tasks. SEO gate: **18 passed, 0 failed**, 6 warnings, none on this page |
| `pnpm typecheck` | exit 0, 18/18 tasks |
| `pnpm test` | exit 0. 3,394 tests in 268 files, 0 failed (shared 608, web 794, worker 1,327, linkedin 248, agents 171, calendar 70, db 58, email 52, billing 44, crm 22). No worker timeout |
| `page_checks.py --file .next/server/app/how-it-works.html --base-url https://norasdr.com/how-it-works` | 45 checks, **0 findings**. 3 JSON-LD blocks, 0 invalid. 2,788 words. Title relevance 1.0, description relevance 0.86 |
| `validate-schema.py how-it-works.html` | exit 0, no errors printed |

## Section 1, item by item

| Item | Result | Evidence |
|---|---|---|
| H1 = title word for word | PASS | "How an AI SDR works: LinkedIn automation with your approval" (`TITLE` constant shared) |
| Title, unchanged vs eb0be27 | PASS | 59 chars, identical |
| Meta, unchanged vs eb0be27 | PASS | 149 chars, identical |
| Every H2 text unchanged | PASS | Same 7 H2s. "Who does what" moved below "Nora reads your website and LinkedIn page first"; its text is unchanged, and moving a section is allowed |
| New heading | PASS | H3 "Does Nora send messages without my approval?" under "What actually needs you". It is not an H2, and the page has no FAQ it could repeat |
| Lede | N/A, noted | 38 words. /how-it-works is a core page, not an article under the rulebook's Structure scope. It grew from the eb0be27 lede |
| FAQ / FAQPage / Conclusion | N/A | Not an article; no FAQ before or after. No FAQPage JSON-LD to mismatch |
| No dashes, no emoji, banned words, Sources, competitor names | PASS | Gate PASS; my scan of `<main>` agrees |
| Nora numbers from code | PASS | Pro plan name from `PLANS` (`PRO_NAME`), Autopilot name from `PLANS` in reply-gate, posts per week from `POST_DRAFTS_MIN`/`POST_DRAFTS_MAX` (2 to 3) in tour.ts, trial from `TRIAL_DAYS`. Removed the caps sentence instead of retyping it. Nothing retyped |
| No dollar figure beside Nora | PASS | No `$` in body; `team.test.ts` green |
| 3+ in-sentence internal links, home in first 30%, each URL once, no self links | PASS | In-sentence: / (lede), /guides/ideal-customer-profile-for-linkedin, /guides/ai-personalized-linkedin-messages, /linkedin-automation-limits ("Why those numbers"). The second /linkedin-automation-limits is the hero CTA button "Read the limits", and the second / is the breadcrumb. Both were there at eb0be27 and neither is body copy |
| Inbound links 3+ | PASS | 42 source files link to /how-it-works, 8+ marketing pages in body copy |
| `updated` moved only for a visible body change | PASS | 2026-12-15 to 2026-12-17, with a visible body change |
| Sitemap lastmod | PASS | 2026-12-17. The page has no Article schema, so there is no dateModified to compare |
| Prerendered, logo, analytics | PASS | Gate PASS |
| No other public page's rendered body changed | PASS | `GateSimulator` and `ReplyGate` render only here. `TOUR_STAGES` is read only here and by /app/tutorial (in-app, not indexed). The /for/* pages and /free-linkedin-automation-tool read `YOUR_DECISIONS` through `AudSteps`, which renders only `decision.title`, and no title changed |

## Rater (05-rater.md, Batch 4b): FAIL

Owner direction: every body dimension 90+, judged on a rating of the final text.

Last rating, round 12:

| Fast | Gain | Accuracy | Flow | Voice | Title+meta | Overlap |
|---|---|---|---|---|---|---|
| **88** | 93 | 95 | 90 | **86** | 90 | 90 |

- Answers fast is 88 and voice is 86, both under 90.
- Fixes were made after round 12: the H3 answer now says "send on their own from those approved lines", two sentences around the internal links were rewritten, and the step 1 caveat was trimmed. The log says "applied but not re-rated". By the rulebook, an unrated fix does not pass, and the page source (21:02:56) and tour.ts (21:00:23) were last edited after round 12's findings.
- No round in Batch 4b has every dimension at 90+ on the same text. Round 7 came closest (90/93/94/90/92/92/86), with overlap at 86.
- The log notes that raters do not converge on this page: each round raises new items in older copy, and round 9 and round 10 asked for opposite things. That is an owner question about scope or the stopping rule. It does not waive the bar.

## Issues

1. **Blocking:** last rating is 88 (answers fast) and 86 (voice), and the round 12 fixes are unrated. A fresh cold rater has to score the current rendered text at 90+ on every dimension. If a new round brings fixes, those need one more confirm.
2. Round count is well past the rulebook's 2 rounds plus one fix-and-confirm (rounds 4 to 12 in this batch), on the owner's approval to continue. The owner may want to decide whether to cap it.
3. Shared copy: the `tour.ts` edits also change /app/tutorial (in-app, not indexed). Tests are green, and no indexed page other than this one renders the changed fields.
4. The lede is 38 words. That is not blocking, because the article lede rule does not cover this core page. Noted in case the owner applies it.


## Batch 4c addendum (2026-12-17)
Round 13 accuracy fix applied (likes and short comments named in the H3 answer). `pnpm --filter @le/web build`: SEO gate 18 passed, 0 failed. `pnpm typecheck`: 18/18. Round 14 on the final text: 91/94/95/88/91/92/90.

## Batch 4c final (2026-12-17)
Flow fix applied (LinkedIn Page sentence reworded, the rater's exact wording). `pnpm build`: 10/10 tasks, SEO gate 18 passed, 0 failed. `pnpm typecheck`: 18/18. `pnpm test`: 3,394 passed, 0 failed (web 794, worker 1327, shared 608, linkedin 248, agents 171, calendar 70, db 58, email 52, billing 44, crm 22). Round 15 fresh rater on the final rendered text: 92/95/96/90/93/90/92, all 90+. Section 1 items unchanged since the batch 4b final gatekeeper check (body-only sentence edits).
STATUS: READY TO DEPLOY
