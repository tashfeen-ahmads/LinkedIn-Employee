# Research (28 December 2026)

Intent: get a working sheet to track LinkedIn outreach by hand, and know how to run it.

Uniqueness (3c): the three tracker layouts we read in full (traxy, linktrack, fluidcrm) keep a status or stage cell. This one has none: it stores dates and works the next step out from them, which is how Nora counts its own funnel (`packages/shared/src/funnel.ts`). Also new against those pages: withdrawing as a dated step, weekly rates grouped by the week of the invitation inside the same file, and filling the sheet from LinkedIn's own archive, including its 20 December 2026 change.

Overlap: sequence guide owns message gaps and wording, acceptance-rate and reply-rate own benchmarks, withdraw guide owns the how-to and the reasons. This page links to each. Query is no other page's query.

| Fact | Where it was read |
|---|---|
| Sheets import: File, Import, "Create new spreadsheet"; .xlsx supported | support.google.com/docs/answer/40608 |
| Connections file: name, profile URL, connection date. Invitations file: sent and received, with date. Email within minutes, link lasts 72 hours. From 20 December 2026 no email, company or title | LinkedIn Help a1339364 (page text read directly) |
| No re-invite for up to three weeks | LinkedIn Help a568295 |
| 14 days to withdraw, 10 people minimum for a rate, 30% acceptance target | `constants.ts`, `funnel.ts`, imported |
| 4 working days, then about 7 days | our own follow-up sequence guide |

All people, companies and counts in the examples are invented and labelled so on the page.

The download is built by `scripts/make-outreach-tracker.py` from `apps/web/src/lib/outreach-tracker.json`, which the page prints from too. `apps/web/test/outreach-tracker.test.ts` runs both formulas against every printed example and fails if the file and the page drift apart.
