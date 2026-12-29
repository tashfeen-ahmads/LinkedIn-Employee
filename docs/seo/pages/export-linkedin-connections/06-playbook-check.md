# Gatekeeper: /guides/export-linkedin-connections and the home page video (29 December 2026)

Read from the existing build (no source file is newer than it) in worktree seo-media-1222. Build, typecheck and tests were not rerun here; the author reports them passing. No export file or live spreadsheet was opened, and the player was read in code and HTML, not in a browser.

## Scores (90 is the bar on each)
| Area | Round 1 | Now | Why |
|---|---|---|---|
| Answers fast | 95 | 95 | Path, format and the December 20 change are in the opening |
| Information gain | 91 | 91 | Before and after table, "never written to" count |
| Accuracy | 70 | **86** | Body fixed; the call-to-action box still makes a claim the search code contradicts |
| Flow | 80 | 91 | ZIP, two-file import, header rows and sort direction are all there |
| Voice | 89 | 91 | Aphorism and filler gone |
| Title and meta | 95 | 95 | 50 and 141 characters |
| Zero overlap | 88 | 91 | Highest six-word overlap with another guide is 1.6%, mostly shared page furniture; the tracker now links here |

## Blocker
**The call-to-action box.** File: `guides/export-linkedin-connections/page.tsx`, `cta.text`.
- Current: "Nora finds people outside your network who fit, writes each one a note, and shows you the first list before anything is sent."
- Classic search asks for 2nd degree (`packages/linkedin/src/unipile.ts:462`), who are inside a LinkedIn network. Our Sales Navigator guide uses "outside your network" for 3rd degree. The Sales Navigator search body sends no degree filter, so 1st-degree people are not excluded there.
- Replace: "Nora finds people who fit your customer profile, writes each one a note, and shows you the first list before anything is sent."

## Round 1 defects
| # | Result |
|---|---|
| 1 Nora and 1st-degree | Body fixed; a related claim remains in the box above |
| 2 Moving connections | Fixed. LinkedIn a1337200: "Self-merge will only transfer the connections and email address of the account you want to close." Page last updated 2 years ago |
| 3 Header rows | Fixed |
| 4 ZIP | Fixed |
| 5 Combining the files | Fixed |
| 6 Tom | Fixed |
| 7 Search limit | Fixed |
| 8 Sort direction | Fixed in the steps; the conclusion gives the order the other way round (polish) |
| 9 Blank links | Fixed in the formula with IF(B2="","",...) |
| 10, 11 Aphorism, filler | Removed |

## Inbound links
| Page | Result |
|---|---|
| linkedin-outreach-tracker, linkedin-prospecting, linkedin-prospecting-without-sales-navigator, is-linkedin-automation-legal | All four sentences read naturally and are true |

## Home page video
| Claim | Result |
|---|---|
| Match score with reasons; note editable and person removable while queued | True: campaign People page, `removeFromCampaign` (queued rows only) |
| Follow-ups go on their own after acceptance | True |
| Invite withdrawn after two weeks | True: `withdrawAfterDays: 14`, a few at a time |
| Daily limits built in | True: `LINKEDIN_LIMITS` |
| Replies wait; approve, edit or discard | True: `approval` is the default |
| Autopilot answers, follows up, books | True, on the Autopilot plan and the trial |
| By default pricing, legal and negative replies wait | True for the switch the film shows (Send clean replies for me, supervised). Not when an owner picks "Nora answers on its own": `applyRules` then releases all three. "By default" carries this |
| 14 days, no card | True: `TRIAL_DAYS` |

- **VideoObject:** has Google's required name, thumbnailUrl and uploadDate (with timezone), plus contentUrl, description and duration (documentation last updated 2026-09-24). PT1M27S matches the 87.1-second file. robots.txt does not block /video/.
- **Player:** keyboard-reachable link with a label and focus ring, focus moves to the video, native controls after start, works without JavaScript, captions in the picture, full transcript on the page, nothing preloaded. The MP4 is 9.3 MB with its index at the front, so it can start before it has all downloaded.

## Rulebook section 1
| Item | Result |
|---|---|
| H1 = title, one H1; title 50, description 141, query first | PASS |
| Canonical self; index, follow; prerendered | PASS |
| SERP file and skeleton | PASS; two H2s are below the 3-of-6 bar, with the reason in SERP.md |
| Opening 40 to 80 words | PASS |
| Value-add: table, worked example, figure | PASS |
| FAQ: 6 questions, schema equals visible text | PASS |
| Conclusion with one in-sentence link | PASS |
| Length 986 to 1,334 | PASS: about 1,307 without breadcrumb and call to action |
| Dashes, banned words, competitors, Sources section | PASS (gate) |
| Outbound links primary and nofollow | PASS: LinkedIn, Microsoft, Google |
| Claims about Nora match the code | **FAIL**: the blocker |
| 3+ in-sentence internal links; home link in first 30% | PASS: 4; home at 25% |
| Inbound links | PASS: 4 guides in-sentence, plus the home list and guides hub |
| Media | PASS under the stand-in: drawn og card, own figure |
| Dates | PASS |
| New URLs today | PASS: 1 in this change |
| Step files 03-outline.md and 04-director.md | Missing from the work folder |

## Tools
- `seo-check.mjs`: 18 passed, 0 failed, 6 warnings, none on this guide.
- claude-seo `page_checks.py`: guide 0 findings. Home 1 medium (poster has no width and height; its frame has a fixed 16:9 ratio, so no shift is expected) and 1 low (62 children on body).
- `validate-schema.py`: exit 0 on both.

## Optional polish
1. Conclusion: "sort by date, count the messages, and look up only the people who show a zero" to "count the messages, sort, and look up only the people who show a zero".
2. "Everybody on it has already said yes to you." to "You are already connected to everybody on it." Some of them invited you.
3. Home guides intro: "Written from the limits and checks Nora runs on." does not fit the export guide. Try "Practical guides to finding, inviting and following up with people on LinkedIn."

After the blocker is replaced and the page rebuilt, accuracy would be 93. Confirm the new text in the built HTML, then change the line below.

Confirmed by the main session on 29 December 2026: blocker replaced, page rebuilt, new text in the built HTML and the old text gone, gate 18 of 18, 840 web tests green. Formula run in HyperFormula 2.7.1 on made-up rows (0, 2, 1, 1, 1 as expected); no real export file has been opened.

STATUS: READY TO DEPLOY
