# Gatekeeper check: /how-it-works (batch 4, 2026-12-17)

Agent 6 (gatekeeper), fresh agent. Branch seo-b4-1217, uncommitted working tree. This is a core page, not an article. Change under review (`git diff`): a new H3 passage "Does Nora send messages without my approval?" after the decisions list in "What actually needs you", a new Reese `then` line ("Replies wait for your approval unless you chose to let Nora answer and book. On Nora Pro every reply waits, and a few kinds wait for you on any plan."), imports of `PLANS` and `NORA` (the plan name comes from `lib/plans.ts`), and `lib/site.ts` `updated` 2026-12-15 to 2026-12-17. No page source was edited by the gatekeeper.

## Commands and results
- `pnpm build`: first run was a full turbo cache replay (10/10 cached), so it was rerun as `pnpm build --force`: 10/10 tasks, 0 cached, exit 0. SEO gate (`seo-check.mjs --gate`): **18 passed, 0 failed**, 6 known warnings (two `/app#...` anchors in product components, four "—" in `lib/format.ts`), none on this page.
- `pnpm typecheck`: 18/18 tasks, exit 0.
- `pnpm test`: 18/18 tasks, exit 0. web 794, worker 1327, shared 608, linkedin 248, agents 171, calendar 70, db 58, billing 44, email 52, crm 22; 0 failed.
- `page_checks.py --file apps/web/.next/server/app/how-it-works.html --base-url https://norasdr.com/how-it-works` (claude-seo `.venv`): 45 checks, Critical 0, High 0, Medium 0, Low 0 (headers not checked in file mode).
- `hooks/validate-schema.py <same html>`: exit 0, no errors or warnings.

## Section 1, item by item
| Item | Result | Evidence |
|---|---|---|
| H1 = title | PASS | "How an AI SDR works: LinkedIn automation with your approval" (59 chars), shared `TITLE` constant |
| Title / meta unchanged | PASS | `metadata` untouched in the diff; description 149 chars, unchanged |
| No H2 changed | PASS | the 6 body H2s and the CTA are identical to HEAD; the new heading is an H3 |
| FAQ / Conclusion | N/A | core page, not an article (no FAQPage on this page; the gate's article checks don't apply) |
| No dashes, banned words, competitor names | PASS | gate PASS; rendered `<main>` scan found no en/em dash or spaced hyphen |
| Nora numbers and names from code | PASS | `NORA` from `lib/team`, plan name `PRO_NAME` from `PLANS` in `lib/plans.ts`; option labels match `reply-handling-choice.tsx` word for word ("I'll check each reply first", "Let Nora run it and fill my calendar"); "ticked by default" matches `defaultChecked={handling !== "nora"}`; "a few kinds wait for you on any plan" matches `AUTOPILOT_ALWAYS_HOLDS` (`packages/shared/src/autopilot.ts`); "on Pro every reply waits" matches `auto-send.ts:22` (rule 67) |
| No dollar figure beside Nora | PASS | no `$` amount in rendered main |
| Each internal URL once in-sentence, no self link | PASS | `/` in-sentence once (other is the breadcrumb); `/linkedin-automation-limits` twice (CTA button + one in-sentence), the same as HEAD; no new links in this diff; no self link |
| Every internal href resolves | PASS | gate |
| dateModified = sitemap lastmod | PASS (N/A for Article) | no Article schema on this core page; sitemap lastmod 2026-12-17T00:00:00.000Z = `PAGES.updated` 2026-12-17 |
| 3+ inbound links | PASS | 40+ files link here (guides, tools, /for, /alternatives, home, nav) |
| `updated` moved only for a visible body change | PASS | new visible H3 passage and Reese line |
| Prerendered, Organization logo, analytics in layout | PASS | gate |
| Rater bar (90+ on all 7 dimensions) | **FAIL** | `05-rater.md` Batch 4: round 3 (fix and confirm) 90 / 93 / 86 / 88 / 87 / 90 / 80; recorded result NOT PASS; post-round-3 fixes were not re-rated |

## Issues
1. **Rater bar not met (blocking).** Accuracy 86, flow 88, voice 87, zero overlap 80. The rulebook allows no further rounds, so this needs an owner decision.
2. **Accuracy 86 traces to copy outside this edit:** the gate simulator and reply-flow footer lines imply anyone can let Reese answer pricing (Autopilot only, per `plans.ts` and rule 67), and `tour.ts` stage 9 writes "autopilot" in lowercase. Fixing these means widening the scope beyond this change.
3. **Overlap 80:** reply approval is explained in four places (decision list, new H3, step 9, reply-flow footer). The new H3 adds a fourth.
4. The new passage's claims were checked against code and are accurate. The blocking items are the rater scores, not a factual error in the diff.

Blocking: rater bar not met (Batch 4 round 3: accuracy 86, flow 88, voice 87, zero overlap 80; result NOT PASS); owner decision needed on widening scope to the pre-existing pricing/Autopilot lines and the repeated reply-approval copy.
STATUS: NOT READY
