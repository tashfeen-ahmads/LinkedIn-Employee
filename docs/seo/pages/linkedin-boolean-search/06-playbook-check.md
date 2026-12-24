# 06 Gatekeeper, 2026-12-24

Commit 4548920 plus the uncommitted round 2 text edits, against origin/claude/linkedin-sales-enablement-cpzkyu. Evidence is the HTML served from the finished build on localhost:4391.

**The new guide and all edited pages pass. Both round 1 blockers are closed.**

## Blockers found and closed

Rule for both: "LinkedIn facts are dated and traced to a primary source" (rulebook, Writing).

| # | Problem in round 1 | Now in the rendered page |
|---|---|---|
| 1 | The FAQ on saved searches said "some people don't see it at all", with no source and no link | FAQ: "LinkedIn says a free account can save up to three searches and get weekly alerts on them". Body: "As of December 2026, LinkedIn says a free account can save up to three searches", linked to a545596, which says so |
| 2 | No LinkedIn fact in the text carried a date | "Boolean query limitations, as of December 2026" |

## Must-fixes from 05-rater.md

| Fix | In the rendered page | Result |
|---|---|---|
| 1 Nora claim | "puts your buyer's titles in the job title filter"; "searches the titles one at a time and merges the results" | Resolved |
| 2 title field | "The job title filter is what you will notice most" | Resolved, see below |
| 3 notes app | "read the string through once before you run it" | Resolved |
| 4 paid plan | "Premium Business, Sales Navigator or Recruiter Lite"; matches a564226 | Resolved |
| 5 frequency claim | "Start with the first three, which are the quickest to check" | Resolved |
| 6 two links | Commercial use limit is linked. Three saved searches is linked to a545596 | Resolved in round 2 |
| 7 home link | 22% of the way down `main` | Resolved |

**Nora against the code:** Sales Navigator titles go out as `role.include`, the current-job-title filter. Free search sends one `classicTerms()` term per request and merges by profile. It sends at most 6 terms, keywords included, and pairs a generic title with the first keyword; the page does not say otherwise. Location is always sent. Industry is sent first and can be dropped on a later pass.

**Title filter against the sibling pages:** no conflict left. The page no longer says free search lacks a title field. It lists only the main search bar for free, where the siblings also list a title keyword field. That is an omission, not a contradiction. LinkedIn's help pages do not settle it.

**Accuracy: 78 to 94** (92 in round 1). Points are held back for the free title field, which nobody has checked signed in.

## Rulebook section 1, new guide

| Item | Result | Evidence |
|---|---|---|
| H1 = title, one H1 | PASS | Identical, 57 characters |
| Meta | PASS | 149 characters, keyword once |
| Query, skeleton | PASS | Unique query (build gate); SERP.md present |
| Length | PASS | 2,231 words in `main`; band starts at 2,228. 2,095 before "Read next"; recorded in 01-research.md, not padded |
| Lede 40 to 80 words | PASS | 61 |
| Value-add, own figure | PASS | Four tables, reading-order figure, two search recipes; no `<img>` |
| FAQ markup equals visible | PASS | 5 of 5 |
| Conclusion | PASS | 3 sentences, one in-sentence link |
| Dashes, banned words | PASS | None in `main`; build gate passed |
| No Sources, no competitor names | PASS | Build gate passed |
| LinkedIn facts dated and traced | PASS | Closed in round 2 |
| Outbound links | PASS | 6, all 200, all nofollow noopener and _blank |
| Internal links | PASS | 5 in-sentence plus home, each once in the text, all 200 |
| Home link in first 30% | PASS | 22% |
| Links in | PASS | 4 in-sentence plus the /guides hub |
| og:image | PASS | 200, 44 KB, 1200x630 PNG (the drawn card the rulebook allows for now) |
| Canonical, robots | PASS | Self; index, follow |
| Sitemap, dates | PASS | Listed; lastmod, dateModified and datePublished all 2026-12-24 |
| JSON-LD | PASS | 5 blocks parse |
| New URL pace | PASS | One new URL |

## Edited pages

| Change | Result | Evidence |
|---|---|---|
| New sentence: linkedin-prospecting, linkedin-prospecting-without-sales-navigator, ideal-customer-profile-for-linkedin, automate-linkedin-outreach-with-ai | PASS | All four read well; dateModified and lastmod 2026-12-24 |
| LinkedIn Help link swaps | PASS | Every old address redirects to exactly the new one, so the topic is unchanged; all new ones return 200 |
| Pricing wording | PASS | "approve every reply" in the meta, trial step, FAQ and Pro section, and in `lib/plans.ts`; lastmod 2026-12-24 |
| `SearchRecipe` field label | PASS | Defaults to "Keyword box"; the new guide shows "Title field" for Sales Navigator |

Across all 54 sitemap URLs, dateModified equals lastmod and FAQ markup equals the visible text.

## Final build

| Check | Result | Evidence |
|---|---|---|
| Newer than the last source edit (20:04:03) | PASS | test.log 20:04:06, BUILD_ID 20:04:22, build.log 20:04:29, tc.log 20:04:30; no source file is newer than the build |
| Edits committed | TO DO | The round 2 edits to page.tsx and 01-research.md must be committed as they stand, with this file |
| SEO gate | PASS | 18 passed, 0 failed |
| Web tests | PASS | 798 of 798 in 77 files |
| Typecheck | PASS | 18 of 18 tasks |

## Reported by the coordinator, not seen here

- `page_checks.py`: 0 findings.
- Worker and package tests: green.
- Layout viewed at 1470 and 375 wide, before the round 2 text edits.

## Not checked

- No string was run on a live LinkedIn account, and the free All filters panel was not opened.
- `validate-schema.py` was not run; JSON-LD was only parsed.

STATUS: READY TO DEPLOY
