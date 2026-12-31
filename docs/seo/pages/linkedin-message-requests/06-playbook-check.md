# Playbook check: /guides/linkedin-message-requests

31 December 2026, on the build of 19:01:14 (page saved 19:00:46; no web source file is newer than the build). Done by the gatekeeper agent. No source file was edited.

## New page, rulebook section 1
| Item | Result |
|---|---|
| H1 = title | PASS, word for word, one H1 |
| Title 30 to 60, keyword first | PASS, 54 |
| Description 120 to 155, keyword once | PASS, 149 |
| Unique query | PASS (gate) |
| Skeleton from a SERP file | PASS with exceptions 1 and 2 |
| Ranked page rule | Not applicable, new URL |
| Answer-first opening, 40 to 80 words | PASS, 64 |
| Value-add the top 3 lack | PASS: "What the sender can see" table, two example requests, where a missing request went |
| FAQ 4 to 8, markup matches | PASS, 4 questions, FAQPage text equals the visible text exactly, none repeats an H2 |
| Conclusion, 2 to 4 sentences, one link | PASS, 3 sentences, one link |
| Length | PASS: 1,147 words without FAQ and sign-up card, about 1,307 with the FAQ. Floor 800. Median of the six counted pages in SERP.md is about 1,500, so the range is 1,275 to 1,725; the page is inside it only with the FAQ counted |
| No dashes, emoji or banned words | PASS, 0 found in the rendered article, and gate |
| No Sources section or column | PASS |
| Outbound links neutral, in the sentence, nofollow | PASS, 10 links, all LinkedIn Help, all `nofollow noopener` and `_blank` |
| No competitor names | PASS (gate) |
| Nora numbers from code | PASS: note length and free notes a month are imported |
| LinkedIn facts dated and traced | PASS against 01-research.md; not re-read on LinkedIn in this check |
| No results claims, no invented people | PASS. The two messages are labeled invented |
| One home per fact | PASS: sending steps stay on the message-without-connecting guide |
| 3+ in-sentence internal links, each URL once, no self link | PASS, 5: message without connecting, home, follow-up sequence, automation limits, connection request templates |
| Home link in the first 30% | **FAIL: word 620 of 1,147, 54% (46% if the FAQ and sign-up card are counted)** |
| Inbound links | PASS, 3 in-sentence: message without connecting, weekly limit, note character limit |
| Featured image | Drawn /og/article card at 1200x630, the rulebook's current stand-in |
| Own figure | PASS, the click path figure. No img tags in the article, so no alt text to check |
| New URLs today | This is the only new page in the working tree, and no page was added in today's commits on this branch. No live URL changed |
| Dates, schema, canonical, robots, prerender | PASS: dateModified and sitemap lastmod are both 2026-12-31, self canonical, index and follow |

## Edited pages
- **message-someone-on-linkedin-without-connecting, linkedin-weekly-invitation-limit, linkedin-connection-note-character-limit:** PASS. Each gained one in-sentence link with visible new text, and `updated` moved to 31 December. Schema dateModified matches.
- Titles, descriptions and H2s are unchanged on all three.

## Checks run
- `node scripts/seo-check.mjs`: 18 passed, 0 failed, 6 warnings, none about these pages.
- `page_checks.py --file` on the new page: 45 checks, 0 findings (2 header checks need the live page).
- `validate-schema.py`: exit 0 on the new page and the three edited pages.
- Reported by the main session, not run here: web tests 847 passed, worker 1,365 passed, typecheck clean, and the build.

## Blocker and fix
The home link sits too deep. In `page.tsx`:
1. In the second paragraph under "What is a message request on LinkedIn?", after the link to messaging someone without connecting, add: `If outreach is part of your job, <Link href="/">Nora, our AI SDR for LinkedIn</Link>, can send the invitations for you.` That lands at roughly 15%.
2. Under "Which ones to accept", remove the old link so the URL appears once: "If you send outreach yourself, that is the test your own first line has to pass."
3. Rebuild, rerun the gate, and measure the position again.

## Exceptions, on the record
1. **SERP source.** The order came from WebSearch, not live Google or Bing results, so it is not a confirmed rank. Re-check it live after indexing.
2. **No shared H2 skeleton.** SERP.md found none for the receiving side. The outline is built from shared topics and the four queries.
3. **Not seen first-hand.** The click paths come from LinkedIn's help pages, not a logged-in account. The page says buttons may sit differently.

## After the gatekeeper's check (main session, 31 December 2026)
The gatekeeper stopped the page on one item, the home link at 54%. Its fix was applied as written: the link now sits at 7% of the article and appears once. The rater's two optional wording changes went in at the same time. Rebuilt: gate 18 passed, 0 failed; schema check exit 0; web tests 847 passed; typecheck clean. The gatekeeper did not run again after these edits.

The owner asked for this article to be written and published in today's request.

STATUS: READY TO DEPLOY
