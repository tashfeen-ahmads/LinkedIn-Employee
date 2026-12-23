# 06 Gatekeeper, 2026-12-23

Commits 591ee9e and 1bd32cb against origin/claude/linkedin-sales-enablement-cpzkyu. Evidence is the HTML served from the finished build on localhost:4391.

**The new guide and all 10 edited pages pass. No blockers open.**

## Blockers found and closed

| Round | Page | Problem | Now in the rendered page |
|---|---|---|---|
| 1 | linkedin-prospecting-without-sales-navigator | New text says paid plans raise the search limit (LinkedIn Help a564226); lede, two tables and one bullet said unlimited | "a higher monthly search limit"; "Higher limit, number not published"; "Advertised as unlimited on LinkedIn's Premium Business page"; "A higher monthly limit on searches and profile views" |
| 1 | linkedin-prospecting | FAQ said Sales Navigator "removes that limit" | "raises that limit" |
| 2 | linkedin-prospecting-without-sales-navigator | "as often as you like", missed in round 1 | "the same search you already run, more times a month" |

Every mention of the limit on both pages was read; none conflict. FAQ markup is 7 of 7 and dateModified is 2026-12-23 on both.

## Final build

| Check | Result | Evidence |
|---|---|---|
| Build is newer than the edits | PASS | Last edit 18:44:39, build 18:45:00; no newer web or package source file; served text equals built text on both pages |
| Edits committed | PASS | 1bd32cb; its only site changes are the replacements above |
| SEO gate | PASS | gate.txt, 18:45:09: 18 passed, 0 failed |
| Web tests | PASS | test.log, 18:45:12: 797 of 797 in 77 files |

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
| /guides/linkedin-prospecting-without-sales-navigator | PASS | Link 52950 redirects to a564226 and supports the text; conflicts closed, see above |
| /guides/linkedin-prospecting | PASS | New sentence reads well; FAQ line fixed |
| /guides/ai-personalized-linkedin-messages, ai-sdr-pricing, is-linkedin-automation-safe | PASS | New sentences read well; dates moved |

FAQ markup equals visible text on every edited page that has a FAQ.

## Not checked

- Typecheck was not seen for the final build. It was reported green on 591ee9e; the later edits change text only.
- Tests outside apps/web: no run seen. This diff touches only apps/web and docs.
- Screen widths: relies on 04-director.md (375 and 1280). The longer table cell added in round 1 was not viewed on a phone.

STATUS: READY TO DEPLOY
