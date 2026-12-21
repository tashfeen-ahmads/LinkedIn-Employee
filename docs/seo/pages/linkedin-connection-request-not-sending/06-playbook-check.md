# 06 Playbook check: /guides/linkedin-connection-request-not-sending

Gatekeeper (agent 6), fresh context, 2026-12-21, against commit e667753 (branch `seo-new-1221-request-not-sending`). Read-only.

| Item | Result | Evidence |
|---|---|---|
| H1 = title word for word | PASS | "LinkedIn connection request not sending? 9 causes and fixes"; gate check passes |
| Title 30 to 60, keyword first | PASS | 59 chars |
| Description 120 to 155, keyword once, no CTA tail | PASS | 148 chars |
| Unique registry query (rule 60) | PASS | registered once; gate passes |
| SERP file drives title/H1/H2 | PASS | docs/seo/serp/linkedin-connection-request-not-sending.md |
| Lede 40 to 80 words | PASS | 64 words |
| Value-add the top 3 lack | PASS | 9-row cause/sign/fix table, 3-question flow figure, note refusal read as a rate limit |
| FAQ 4 to 8, none repeats an H2 | PASS | 6 |
| FAQPage markup = visible FAQ | PASS | all 6 names and answers verbatim |
| Conclusion 2 to 4 sentences, in-sentence link | PASS | 3 sentences, links /guides/linkedin-acceptance-rate |
| Length 800+, SERP median 1,900 ±15% | PASS (NOTE) | 2,170 with FAQ, 1,915 without; inside ±15%, slightly above the SERP file's 2,100 target |
| No dashes, emoji, banned words, Sources section | PASS | own scan + gate |
| No competitor names or domains | PASS | none of the SERP vendors or COMPETITOR_NAMES |
| LinkedIn facts dated, in-sentence, nofollow | PASS | 4800, a550555, a563153, a548094, 62928 |
| Nora numbers imported from code | PASS | PUBLIC_LIMITS, LINKEDIN_LIMITS, FREE_NOTES_PER_MONTH; no dollar figure |
| 3+ in-sentence internal links, home link in first 30%, each URL once, no self link | PASS | 6 links; home at 8.7% |
| 3+ inbound in-sentence links | PASS | weekly-invitation-limit, withdraw-pending-linkedin-invitations, linkedin-account-restricted |
| Edited pages body-only | PASS | one `<p>` each; `updated` 2026-12-15 to 2026-12-21 (visible change) |
| Own figure with label | PASS | `Gc1RequestFlow` figure, aria-label + figcaption, no `<img>` |
| Featured/OG image | PASS (NOTE) | /og/article PNG 1200x630, og:image + Article.image; drawn card as the rulebook allows today |
| dateModified = sitemap lastmod | PASS | 2026-12-21 |
| Prerendered, self canonical, index,follow | PASS | |
| One new URL, no live URL changed | PASS | |
| Schema author = Organization | PASS | |
| Pipeline files | NOTE | director step recorded in 04-director.md (added after this check) |

## Commands
- `pnpm build`: exit 0; seo-check gate 18 passed, 0 failed (6 pre-existing WARN on other files). Gate also run standalone: 18/0.
- `pnpm typecheck`: exit 0, 18/18 tasks.
- `pnpm --filter @le/web test`: 77 files, 795 tests passed.
- claude-seo `page_checks.py --file <built html>`: 45 checks, 0 findings; 5 JSON-LD blocks, 0 invalid.
- claude-seo `hooks/validate-schema.py`: no errors, no warnings.
- JSON-LD: WebSite, Organization, Article, BreadcrumbList, FAQPage; all consistent.

## Blocking issues
None. Nothing deploys until the owner says "deploy".

STATUS: READY TO DEPLOY
