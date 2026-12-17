# Gatekeeper check: /linkedin-automation-limits (batch 4, 2026-12-17)

Agent 6 (gatekeeper), fresh agent. Branch seo-b4-1217, uncommitted working tree. Change under review (`git diff`): reset paragraph under "The LinkedIn connection request limit, and the other numbers", new FAQ "When does the LinkedIn connection limit reset?", lede clause ("100 to 200 in any rolling seven days"), monthly FAQ wording, the weekly-limit guide link moved from the account-type section into the reset paragraph, `components/forecast.tsx` ("In four weeks", warm-up note), `lib/site.ts` `updated` 2026-12-15 to 2026-12-17. No page source was edited by the gatekeeper.

## Commands and results
- `pnpm build`: first run was a full turbo cache replay (10/10 cached), so it was rerun as `pnpm build --force`: 10/10 tasks, 0 cached, exit 0. SEO gate (`seo-check.mjs --gate`): **18 passed, 0 failed**, 6 known warnings (two `/app#...` anchors in product components, four "—" in `lib/format.ts`), none on this page.
- `pnpm typecheck`: 18/18 tasks, exit 0.
- `pnpm test`: 18/18 tasks, exit 0. web 794, worker 1327, shared 608, linkedin 248, agents 171, calendar 70, db 58, billing 44, email 52, crm 22; 0 failed.
- `page_checks.py --file apps/web/.next/server/app/linkedin-automation-limits.html --base-url https://norasdr.com/linkedin-automation-limits` (claude-seo `.venv`): 45 checks, Critical 0, High 0, Medium 0, Low 0 (headers not checked in file mode).
- `hooks/validate-schema.py <same html>`: exit 0, no errors or warnings.

## Section 1, item by item
| Item | Result | Evidence |
|---|---|---|
| H1 = title | PASS | "LinkedIn connection request limit in 2026: every number" (55 chars), one H1 |
| Title / meta unchanged | PASS | `git diff` touches no `metadata`, title or description; built description 147 chars, unchanged |
| No H2 changed | PASS | 9 body H2s + FAQ + Conclusion identical to HEAD; no H2 lines in the diff |
| Lede 40 to 80 words, answer first | PASS | 71 words, opens with the answer |
| FAQ 4 to 8, none repeats an H2 | PASS | 8 items (at the ceiling); no question equals an H2 |
| FAQPage JSON-LD = visible FAQ | PASS | 8 of 8 questions and answers found verbatim in the visible text |
| Conclusion present, own voice, one in-sentence link | PASS | "Conclusion" H2, link to /tools/linkedin-limit-calculator |
| No dashes, banned words, competitor names | PASS | gate PASS on all three; rendered `<main>` scan found no en/em dash or spaced hyphen |
| Nora numbers from code | PASS | reset paragraph uses `PUBLIC_LIMITS.invitesPerWeek`; forecast note uses `LINKEDIN_LIMITS.warmupDays` (35/7 = 5, same value as `PUBLIC_LIMITS.warmupWeeks`); "20 to 25", "100 to 200", "430 to 870" are LinkedIn guidance figures, not Nora's |
| Claim "Nora counts its ceiling the same way" (rolling 7 days) | PASS | `constants.ts:18` "any rolling seven days (the last seven, today included)"; `send-one.ts:208` |
| No dollar figure beside Nora | PASS | no `$` amount in rendered main |
| Each internal URL once in-sentence, no self link | PASS | `/` in-sentence once (second is the breadcrumb); weekly-limit guide now once (moved, old link removed); note-limit, follow-up, prospecting, calculator once each; no self link |
| Every internal href resolves | PASS | gate |
| Article dateModified = sitemap lastmod | PASS | Article `dateModified` 2026-12-17; sitemap lastmod 2026-12-17T00:00:00.000Z; gate PASS |
| 3+ inbound links | PASS | 30+ files link here (guides, /for, /alternatives, about, security, how-it-works, home) |
| `updated` moved only for a visible body change | PASS | new paragraph, new FAQ, lede and FAQ wording all visible |
| Prerendered, Organization logo, analytics in layout | PASS | gate |
| Rater bar (90+ on all 7 dimensions) | **FAIL** | `05-rater.md` Batch 4: round 3 (fix and confirm) 92 / 90 / 86 / 89 / 86 / 85 / 82; recorded result NOT PASS; post-round-3 fixes were not re-rated |

## Issues
1. **Rater bar not met (blocking).** Accuracy 86, flow 89, voice 86, title+meta 85, zero overlap 82. The rulebook allows no further rounds, so this needs an owner decision.
2. **Accuracy item before this change (blocking only through the rater score):** the account-type table row `{ label: "Free (Basic)", values: ["5 a month", ...] }` (page.tsx line 101) conflicts with `FREE_NOTES_PER_MONTH = 3` (`packages/shared/src/constants.ts:382`). This was outside this edit. It needs the owner's call on whether to state LinkedIn's "3 to 5" range or the code's 3.
3. **Title/meta 85:** this can't reach 90 body-only, because the meta doesn't mention the reset and must not change while the page is being tested.
4. Minor, not blocking: the reset is now covered twice (body paragraph and FAQ). The rater's overlap score reflects this.

Blocking: rater bar not met (Batch 4 round 3: accuracy 86, flow 89, voice 86, title+meta 85, zero overlap 82; result NOT PASS); owner decision needed on the free-plan "5 a month" vs FREE_NOTES_PER_MONTH = 3 and on the meta.
STATUS: NOT READY
