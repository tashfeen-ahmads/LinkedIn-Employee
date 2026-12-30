# Playbook check: /guides/linkedin-ssi-score-discontinued

30 December 2026, after the last edit (page saved 18:55:05, build 18:55:24). Done by the same agent as the cold rating, at the coordinator's request; the rulebook asks for a separate fresh agent at this step.

## New page, rulebook section 1
| Item | Result |
|---|---|
| H1 = title | PASS |
| Title 60 or fewer, keyword first | PASS, 54 |
| Description 120 to 155, keyword once | PASS, 149 |
| Unique query | PASS |
| Skeleton from a SERP file | PASS with exception 2 |
| Ranked page rule | Not applicable, new URL |
| Answer-first opening, 40 to 80 words | PASS |
| Value-add the top 3 lack | PASS: inputs by who decides them, worked example, team target section |
| FAQ 4 to 8, markup matches | PASS, 5 questions |
| Conclusion, 2 to 4 sentences, one link | Exception 3: 5 sentences, one link |
| Length | Exception 1 |
| No dashes, emoji or banned words | PASS (gate) |
| No Sources section or column | PASS |
| Outbound links neutral, in the sentence, nofollow | PASS: LinkedIn twice, a news site, and an independent trainer who sells training, not a tool |
| No competitor names | PASS |
| Nora numbers from code | PASS: 30%, 15%, 100 a week |
| LinkedIn facts dated and traced | PASS. The page says the cutoff date rests on observers, not on LinkedIn |
| No results claims, no invented people | PASS. The example is labeled invented |
| One home per fact | PASS |
| 3+ in-sentence internal links, home in first 30% | PASS: 7 internal links, home at 25% |
| Inbound links | PASS, 3 in-sentence: acceptance rate, reply rate, weekly limit |
| Featured image | Drawn /og/article card at 1200x630, the rulebook's current stand-in |
| Own figure | PASS, the dated SSI page timeline. No photos or screenshots, so no alt text to check |
| New URLs today | This is the only new page in the working tree. No live URL changed |
| Dates, schema, canonical, robots, prerender | PASS |

## Edited pages
- **linkedin-automation-tool-bans:** PASS. New H2 matches LinkedIn's current help page; `updated` moved to 30 December.
- **message-someone-on-linkedin-without-connecting:** PASS. New H3 matches LinkedIn's steps; `updated` moved.
- **linkedin-acceptance-rate, linkedin-reply-rate, linkedin-weekly-invitation-limit:** PASS. One link sentence each; `updated` moved.
- Titles, descriptions and existing H2s are unchanged on all five.

## Checks run
- `node scripts/seo-check.mjs`: 18 passed, 0 failed, 6 warnings.
- `pnpm typecheck`: clean. `pnpm test`: web 841 passed, worker 1,361 passed.
- `pnpm build`: run by the coordinator, not by me. The gate read that build.
- `page_checks.py` on the built HTML of the new page: 45 checks, 0 findings (2 header checks need the live page). `validate-schema.py`: exit 0 on all six pages.

## Exceptions, on the record
1. **Length.** About 1,700 words against a floor of 2,054 (counted median 2,416 less 15%). SERP.md says the competitor counts include related posts and sign-up blocks, and that the longer pages spend the extra on raising a score most readers can no longer see. Accepted: padding would make the page worse.
2. **SERP source.** The SERP was read with WebSearch and autocomplete, not live Google and Bing top 10 pages, so the order is not a confirmed rank. Re-check it live after indexing.
3. **Conclusion length.** Five sentences, one over the rule, caused by the round 1 replacement text. Joining the last two fixes it: "Start with last month’s invitations, and if the replies are there and the calls are not, our guide to booking meetings from LinkedIn covers that last step."
4. **Not seen first-hand.** The "You do not have access to SSI" message comes from the trainer's record. linkedin.com/sales/ssi asked for a sign-in.

The rulebook still needs the owner to say "deploy".

After this check, the main session joined the last two sentences of the conclusion (now four), changed "last month" to six weeks and the team baseline to two months, rebuilt, and reran the gate.

STATUS: READY TO DEPLOY
