# 06 Gatekeeper, 2026-12-23

Commit 591ee9e against origin/claude/linkedin-sales-enablement-cpzkyu. Evidence is the HTML served from the finished build on localhost:4391.

**The new guide passes. One phrase on /guides/linkedin-prospecting-without-sales-navigator still conflicts with the rest of that page.**

## Blocker, round 2

Round 1 found the page saying paid plans "raise the number of searches and profile views" (LinkedIn Help a564226) while four other places said unlimited. All four replacements, and the matching one in the /guides/linkedin-prospecting FAQ, are in the rendered HTML. They are uncommitted edits on top of 591ee9e.

One phrase remains, which round 1 missed. Below the plan table, in our own voice: "Premium Business buys volume: the same search you already run, as often as you like." The table now credits "unlimited" to LinkedIn's advertising, and the limit section says Premium Business only raises the number.

In `apps/web/src/app/(marketing)/guides/linkedin-prospecting-without-sales-navigator/page.tsx`, lines 296 to 297: `the same search you already run, as often as you like.` becomes `the same search you already run, more times a month.`

## Round 2 recheck

| Check | Result | Evidence |
|---|---|---|
| Build is newer than the edits | PASS | Edits 18:42:58, build 18:43:15; no web or package source file is newer; served text equals built text on both pages |
| linkedin-prospecting-without-sales-navigator | **FAIL** | Every mention of the limit read; only the phrase above conflicts. Lede 52 words, FAQ markup 7 of 7, dateModified 2026-12-23 |
| linkedin-prospecting | PASS | FAQ says "raises that limit"; no conflict. FAQ markup 7 of 7, dateModified 2026-12-23 |

## Must-fixes from 05-rater.md

| Fix | In the rendered page | Result |
|---|---|---|
| 1 FAQ on AI style | "Not often from the style. What gives it away is the content" | Resolved |
| 2 gap | "at least 2 minutes apart, the gaps are random"; matches `minGapMs` | Resolved |
| 3 refusal | "stop sending requests from that account in every campaign" | Resolved |
| 4 job table | "Using software to copy profiles off LinkedIn" | Resolved |
| 5 market claim | "Unless a vendor can show LinkedIn approved it, assume" | Resolved |
| 6 lede | "where most of the risk to your account sits" | Resolved |
| 7 Claude memory | "doesn't keep a reliable count" | Resolved |

Both optional edits are in too. Rescore: **Accuracy 85 to 95.** The other six keep their scores (91 to 95).

## Rulebook section 1, new guide

| Item | Result | Evidence |
|---|---|---|
| H1 = title, one H1 | PASS | Identical, 55 characters |
| Meta | PASS | 151 characters, keyword once |
| Query, skeleton | PASS | Unique query (build gate); SERP.md present |
| Length | PASS | About 2,430 words in `main`; shortfall accepted in 01-research.md |
| Lede 40 to 80 words | PASS | 63 |
| Value-add, own figure | PASS | Two tables, prompt, drawn figure (label 70 characters); no `<img>` |
| FAQ markup equals visible | PASS | 5 of 5 |
| Conclusion | PASS | 3 sentences, one in-sentence link |
| Dashes, emoji, banned words | PASS | None |
| No Sources, no competitor names | PASS | None seen; build gate passed |
| Outbound links | PASS | 7, all 200, all nofollow noopener and _blank |
| Internal links | PASS | 7 in-sentence plus home, each once, all 200 |
| Home link in first 30% | PASS | Word 280 of 2,433 (12%) |
| Links in | PASS | 4 in-sentence (personalized messages, AI SDR pricing, automation safety, prospecting) plus the /guides hub |
| og:image | PASS | 200, 43 KB |
| Canonical, robots | PASS | Self; index, follow |
| Sitemap, dates | PASS | Listed; lastmod, dateModified and datePublished all 2026-12-23 |
| JSON-LD | PASS | 5 blocks parse; `validate-schema.py` exit 0 |
| `page_checks.py` | PASS | 0 findings; 2 checks not run in file mode |
| Nora numbers from code | PASS | Limits, note length, free notes and gap imported |
| New URL pace | PASS | One new URL |

## Edited pages

| Page | Result | Evidence |
|---|---|---|
| /alternatives/dripify | PASS | New link 200; lists filters for your own and team members' campaigns; date moved |
| /alternatives | PASS | Link only; same page supports it; hub date follows its newest child by design |
| /alternatives/phantombuster | PASS | New link 200; says to click Re-connect; date moved |
| /for/small-business | PASS | New link 200, link only; date unchanged |
| /guides/ideal-customer-profile-for-linkedin | PASS | Link 200; names the three plans; date moved |
| /guides/linkedin-prospecting-without-sales-navigator | **FAIL** | Link 52950 redirects to a564226 and supports the text. See Blocker, round 2 |
| /guides/linkedin-prospecting | PASS | New sentence reads well; FAQ line fixed in round 2 |
| /guides/ai-personalized-linkedin-messages, ai-sdr-pricing, is-linkedin-automation-safe | PASS | New sentences read well; dates moved |

FAQ markup equals visible text on every edited page that has a FAQ.

## Not checked

- Build, typecheck and tests were not rerun: the 18 gate checks and 797 web tests are as reported to me.
- Gate output for the 18:43 rebuild was not seen.
- Screen widths: relies on 04-director.md (375 and 1280).

STATUS: NOT READY
