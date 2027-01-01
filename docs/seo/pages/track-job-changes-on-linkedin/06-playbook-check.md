# 06 Playbook check: track-job-changes-on-linkedin

Gatekeeper, 1 January 2027, branch article-0101 at 3cea9f8. Checked on a fresh build.

## Blocker
**"90 days" in the last section is typed.** The rulebook says Nora's numbers "are imported from code, never retyped". Its bracket names caps, ramp, note length, trial length and plans; I read those as examples, because the reason is the same: if the window in `startedRoleRecently` changes, this page would be wrong with nothing to catch it. The value is correct today.

Smallest fix, three places:
1. `packages/shared/src/constants.ts`: `export const NEW_ROLE_WINDOW_DAYS = 90;`
2. `packages/linkedin/src/unipile.ts`: import it as a value (the current `@le/shared` import is type-only) and use `NEW_ROLE_WINDOW_DAYS * 86_400_000` in `startedRoleRecently`.
3. The page: import it beside `INVITE_NOTE_MAX_CHARS` and write `started their job in the last {NEW_ROLE_WINDOW_DAYS} days`.

Leave the other "90 days" on the page alone: those are LinkedIn's.

## Rulebook section 1
| Item | Result | Evidence |
|---|---|---|
| H1 = title, one H1 | PASS | Built HTML |
| Title 30 to 60, description 120 to 155, query first | PASS | 56 and 145 |
| One query per page, unique | PASS | Gate |
| SERP file and skeleton | PASS | `SERP.md`, 8 pages opened. Its limits are stated: order from a search tool, no Bing or PAA seen |
| Ranked pages | PASS | New page; the three edited guides changed in the body only |
| Opening 40 to 80 words | PASS | 65 |
| Value-add | PASS | Two tables, formula, worked example, figure |
| FAQ 4 to 8, schema equals visible text | PASS | 5; gate |
| Conclusion, 2 to 4 sentences, one link | PASS | 4 sentences, links the tracker |
| Length | PASS | About 2,126 for the whole article element; band 1,618 to 2,188 |
| Dashes, emoji, banned words | PASS | Gate |
| No Sources section or column | PASS | Gate |
| Outbound links primary, nofollow | PASS | 12: 11 LinkedIn, 1 BLS |
| No competitor names | PASS | Gate |
| Nora's numbers from code | **FAIL** | The blocker above. Note limit and note length are from code |
| LinkedIn facts traced and dated | PASS | Every cited page opened again |
| No results claims; invented people labelled | PASS | Read in full |
| One home per fact | PASS | Highest overlap 9.1% |
| 3+ in-sentence links, home link in first 30%, each once | PASS | 6; home at about 22% |
| Inbound links | PASS | 3 guides, in-sentence. All three sentences read naturally and are true |
| Featured image | PASS under the stand-in | Drawn og card |
| Own figure | PASS | `ClickPath` |
| Screenshots, logos, alt text | PASS | No images on the page |
| URL rules | PASS | No URL changed; 1 new URL today |
| Dates | PASS | New page and the 3 edited guides are 2027-01-01; each has a visible change |
| Prerendered, logo, analytics | PASS | Gate |

## Section 2 and tools
| Item | Result | Evidence |
|---|---|---|
| Steps 1 to 5 | PASS | Files present; round 2 scores 91 to 95 |
| `pnpm build` (uncached) | PASS | Gate 18 passed, 0 failed, 6 warnings, none on this page |
| `pnpm typecheck`, `pnpm test` (tests uncached) | PASS | Exit 0; 848 web tests |
| `page_checks.py` | PASS | 45 checks, 0 findings |
| `validate-schema.py` | PASS | Exit 0 |
| Rendered page | PASS | Looked at on desktop, 1280 wide. Not looked at on a phone |
| Merge with pricing-0101 | PASS | Test merge has no conflict |

To close: apply the fix, rebuild, run typecheck and tests, and confirm the built page still says "in the last 90 days". Nothing else needs another round.

STATUS: NOT READY
