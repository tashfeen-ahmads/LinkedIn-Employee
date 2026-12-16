# 06 Gatekeeper: /guides/linkedin-prospecting-without-sales-navigator

Checked 2026-12-16 by a fresh agent, on the built page (`apps/web/.next/server/app/guides/linkedin-prospecting-without-sales-navigator.html`) after the last edit, which was the rater round 1 fixes. Branch seo-b3-linkedin-prospecting-without-sales-navigator.

## Commands
- `pnpm --filter @le/web build`: PASS. The seo-check gate passed 18 checks with 0 failed. Its 6 warnings are all in other files (app anchors and format.ts), so none is new and none is on this page.
- `pnpm --filter @le/web typecheck`: PASS (`tsc --noEmit` clean).
- `pnpm --filter @le/web test`: PASS. 76 files and 778 tests passed.
- claude-seo `page_checks.py --file ... --base-url https://norasdr.com/guides/linkedin-prospecting-without-sales-navigator`: 45 checks ran. Critical 0, High 0, Medium 0, Low 0. Canonical is self. Not checked: response-header items, because this was a file run.
- claude-seo `hooks/validate-schema.py <file>`: exit 0, no errors.

## Section 1, item by item

### Meta and headings
| Item | Result | Evidence |
|---|---|---|
| [GATE] H1 = title word for word | PASS | Both read "LinkedIn prospecting without Sales Navigator: what you lose" |
| [GATE] Title <= 60, description <= 155, unique query | PASS | Title 59, description 153, gate "each registry query is unique" |
| [AGENT] Title 30 to 60 with the keyword first; description 120 to 155 with the keyword once and one promise, no CTA tail | PASS | 59 and 153, both unchanged |
| [AGENT] Title, H1, meta and H2 order taken from the SERP file | PASS | `docs/seo/serp/linkedin-prospecting-without-sales-navigator.md`. Existing H2s keep their wording and order. The new H2 covers a skeleton gap. |
| [AGENT] Ranked-page rule | PASS | The page has no GSC query data, so it is not ranked. Only body changes were made, and URL, title, H1 and meta are unchanged. |

### Structure
| Item | Result | Evidence |
|---|---|---|
| Answer-first lede of 40 to 80 words | PASS | 49 words |
| A value-add the top 3 lack | PASS | Three-plan table from LinkedIn's pages with an imported Nora row, a list of what counts toward the limit and what does not, the Core/Advanced price table, and the recipe figure |
| [GATE] FAQ of 4 to 8 questions with matching FAQPage markup, none repeating an H2 | PASS | 7 questions, 7 `Question` nodes in the markup, gate passes |
| [GATE] Conclusion of 2 to 4 sentences with one in-sentence internal link and no template opener | PASS | 3 sentences, linking /guides/ideal-customer-profile-for-linkedin |
| Length: 800 floor; target is the SERP median +/- 15% | PASS on the floor, NOTE on the target | Rendered `<article>` is 3,311 words, including byline, tables, FAQ and Read next. The body without FAQ and Read next is about 2,650 words. The SERP file's median of about 2,000 is an estimate from 5 WebFetch reads, and those reads exclude FAQs, so the two counts are not measured the same way. The measured range of the results is roughly 900 to 2,600. The rater's trim removed the repeated Premium Business paragraph. No further cut is made without the owner's OK, because this is the same treatment as earlier long guides that passed (4,619 and 3,165 words). Flagged for the owner below. |

### Writing
| Item | Result | Evidence |
|---|---|---|
| [GATE] No dashes and no emoji; grade 7 to 8 | PASS | Gate passes on dashes. No emoji. Sentences are short. |
| [GATE] Banned words | PASS | Gate check: 0 hits. A manual scan of the article also found none. |
| [GATE] No Sources section and no Source column | PASS | Gate passes. Citations are links in the sentence. |
| Outbound links go to primary or neutral sources, with rel="nofollow noopener" and target _blank | PASS | 13 outbound links, all to linkedin.com, business.linkedin.com or premium.linkedin.com. All 13 carry the rel and target. |
| [GATE] No competitor names or domains | PASS | Gate passes. The FAQ answer on free alternatives names no tool. |
| Nora's numbers come from code; no dollar figure beside Nora | PASS | The table row uses `PUBLIC_LIMITS.invitesPerWeek`. The ramp is 10, 35, 5 weeks and 100 a week, and the trial is 14 days (`TRIAL_DAYS`), all matching code. Every $ figure is a LinkedIn price, and `team.test.ts` passes. |
| LinkedIn facts are dated and traced; no results claims | PASS | Every fact is dated October or December 2026 and linked to LinkedIn Help or a LinkedIn plan page. Rechecked 2026-12-16 (see 05-rater.md). |
| No invented people | PASS | The byline is Scout, a teammate. |
| One home per fact | PASS | The weekly cap is linked out, InMail appears once, and the reset appears in the FAQ and in one body sentence. |

### Links
| Item | Result | Evidence |
|---|---|---|
| 3+ in-sentence internal links, the home link in the first 30%, each URL once, no self links | PASS | In-sentence links: /, /guides/linkedin-weekly-invitation-limit, /linkedin-automation-limits, /guides/linkedin-prospecting, /how-it-works, /guides, /guides/ideal-customer-profile-for-linkedin. Each appears once in the copy. The other repeats are only the breadcrumb, the byline and the CTA button. The home link sits at about 19% of the article. |
| [GATE] Internal hrefs resolve; 2+ inbound links | PASS | Gate passes |
| 3+ in-sentence inbound links | PASS | ideal-customer-profile-for-linkedin, linkedin-prospecting (3 anchors), for/small-business and linkedin-automation-limits, plus the home component. No links needed adding. |
| Product links are absolute | PASS | The only product link is https://app.norasdr.com/signup |

### Media
| Item | Result | Evidence |
|---|---|---|
| Featured image / og:image | PASS (standing rule) | The drawn `/og/article/guides/linkedin-prospecting-without-sales-navigator` card |
| 1+ own figure | PASS | The classic-search recipe `<figure>` and three comparison tables |
| No real people or logos; alt text and sizes | PASS | No `<img>` in the article |

### Indexing, dates, technical
| Item | Result | Evidence |
|---|---|---|
| URL unchanged; no new URL | PASS | Body-only change |
| `updated` moved only for a visible body change; [GATE] dateModified = lastmod | PASS | 2026-12-16 in both places, and the gate passes |
| [GATE] Prerendered, square logo, analytics only in the marketing layout | PASS | Gate passes |

## Owner note (not blocking)
The body runs above the estimated SERP median (about 2,000). The candidates to trim, if the owner wants it, are the Sales Navigator trial paragraph and the opening "Most articles" paragraph. The opening paragraph carries the home link, so the link would need to move.

STATUS: READY TO DEPLOY
