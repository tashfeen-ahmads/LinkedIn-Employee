# Research: /guides/export-linkedin-connections (29 December 2026)

- **Query:** `export linkedin connections`. In no registry entry, and no GSC query for the site contains "export", "download" or "csv" (checked in `2026-12-29-raw/gsc-page-query.json`).
- **Title and H1 (50 characters):** How to export LinkedIn connections to Excel or CSV
- **Description (141):** How to export LinkedIn connections to CSV or Excel, what the file still holds since December 20, 2026, and how to sort it without job titles.
- **Target:** 986 to 1,334 words, aim 1,250.
- **Lede (65 words):** To export LinkedIn connections, open LinkedIn on a computer and go to Me, Settings & Privacy, Data privacy, Download your data. Tick Connections and click Request archive. LinkedIn emails you a link that works for 72 hours, and the CSV opens in Excel or Google Sheets. Since December 20, 2026, it holds only names, profile links and connection dates: no email, company or job title.

"Today's" file was not seen: nobody opened an export made after 20 December. Every line about its contents rests on LinkedIn's help page. Do not write "we exported".

## What we add
**1. Before and after table (from LinkedIn Help a1339364)**

| In the file | Until December 19, 2026 | Since December 20, 2026 | Where to find it now |
|---|---|---|---|
| First and last name | Yes | Yes | In the file |
| Profile link | Yes | Yes | In the file |
| Date you connected | Yes | Yes | In the file |
| Email address | Only if that person allowed it | No | Contact info on their profile, if they share it |
| Current company | Yes | No | Their profile, or the Current company filter |
| Job title | Yes | No | Their profile |

The "until" cells for name, link, date, company and title are inferred from LinkedIn saying "you will no longer receive" three of them and "will still be able to" get the others.

**2. Which files to tick (a1339364)**

| File | What it gives you | LinkedIn's stated wait |
|---|---|---|
| Connections | Name, profile link, date connected | Within 48 hours |
| Messages | Date, content, the member's profile link | Within 48 hours |
| Invitations | Names, link, date sent, message | Within 10 minutes |

LinkedIn contradicts itself: the text says a single category is emailed "within minutes", the table lists Connections under "Available within 48 hours". Say both.

**3. Worked example: who have you never written to?** No guide we read does this. Put Connections and Messages in one workbook and count each profile link in the Messages tab: `=COUNTIF(Messages!F:F,B2)`, where column F is whichever column holds the profile links. 0 means no message in the file. Invented people, labelled so on the page:

| Name | Connected | Messages | You look up | Next step |
|---|---|---|---|---|
| Dana Ortiz | Dec 9, 2026 | 0 | Operations director, fits | Write a first message |
| Tom Reyes | Mar 3, 2025 | 0 | Changed jobs, fits now | Mention the new role |
| Priya Shah | Jun 14, 2024 | 6 | Not needed | Continue the old thread |
| Lee Novak | Jan 20, 2022 | 0 | Student, no fit | Leave alone |

The point: sort by date and count first, then look up company and title only for the short list. Before shipping, test the formula on made-up data in Excel and Sheets, including links that differ by a trailing slash or `www`.

**4. Own figure:** a drawn flow, request > email > 72 hours > open > count messages > look up only the zeros.

## Facts, each opened today
| Fact | Page | Sentence |
|---|---|---|
| The change | linkedin.com/help/linkedin/answer/a1339364 ("last updated 1 week ago") | "Beginning December 20, 2026, we will update the connections export... you will no longer receive the email address, current company, and title of the members you are connected with in your data downloads." |
| What stays | same | "You will still be able to download information about your connections, including their name, LinkedIn profile URL, and the date you connected with them." |
| File description | same | "Contains the first and last name, public profile URL and connection date for all 1st degree connections." |
| Menu label | same, and a566336 | "Under the How LinkedIn uses your data section, click Download your data." Older guides say "Get a copy of your data". |
| Wait and expiry | same | "If you select a specific type of data, we'll email you within minutes. If you select the larger download, you'll receive an email within 24 hours... available for download for 72 hours." |
| Not on mobile | same | "This feature is currently not available on mobile." |
| Messages file | same | "Messages include the date it was sent or received, subject line, content, and the member's public profile URL." |
| 1st degree only | a566336 | "You currently can't export a list of your contacts that aren't 1st-degree connections." |
| Garbled names | a566336 | "The CSV and vCard formats don't support all characters... (such as Chinese, Japanese, or Hebrew) aren't supported." |
| Filter connections on LinkedIn | a566261 (last updated 3 years ago, so date it) | "Search with filters: Click Search by filters to further refine your search by... Current company, Past company, School, Industry..." |
| 1,000 cap on that view | a566261 | "limited to 100 pages or 1000 results" |
| Browsing connections is free of the search limit | a564226 | Listed under activities that "do not count toward the limit": "Browsing your 1st-degree connections from the Connections page" |
| Contact info | a543988 | "only visible in the introduction section on their profile if they opt to share those details" |
| Sales Navigator | sales-navigator/answer/a102031 (2 years old) | "LinkedIn currently doesn't offer the option to export account and lead information from Sales Navigator into a CSV or XLS file." |
| Exporter add-ons | a1341387 | "we don't permit the use of unauthorized third party software, including "crawlers", bots, browser plug-ins/extensions, or AI agents that copy data" |
| Do not sell or pass on the list | linkedin.com/legal/user-agreement | Members agree not to "sell or transfer the personal data of others by transferring your connections" |
| EU, EEA, Switzerland | a6214075 (3 years old) | "only members located in the EU/EEA or Switzerland... can utilize this functionality" (the portability API) |
| Excel and accents | support.microsoft.com/en-us/excel/opening-csv-utf-8-files-correctly-in-excel | "Navigate to Data tab > Get Data > From file > Get Data from Text/CSV." |
| Google Sheets | support.google.com/docs/answer/40608 | File, Import; .csv listed |

## Not confirmed
- The real column headings and order, before or after the change. Vendor help pages list First Name, Last Name, URL, Email Address, Company, Position, Connected On. Do not print headings as fact.
- A "Notes" block above the headings. Only vendor help says so. Safe wording: "If there is text above the column headings, delete those rows first."
- Whether the Messages links match the Connections links character for character, and which side of a chat each row's link names. The formula depends on it.
- Whether the EU portability API still returns company and position. Leave it out or say only that the API exists.
- News coverage: GeekWire returned 403 and Windows Central's article text did not load. Cite LinkedIn only.
- Whether LinkedIn restricts people for using an exporter add-on. It says it may; no case was checked.

## Overlap with our pages
| Page | It keeps | This page |
|---|---|---|
| linkedin-outreach-tracker `#backfill` | Filling the tracker from three files; two sentences on the change | Owns the export steps, the contents table, opening the file. Links there for tracking |
| linkedin-prospecting-without-sales-navigator | The search limit | One sentence and a link |
| linkedin-follow-up-after-connection | What to say to a new connection | Link only, no templates |
| is-linkedin-automation-legal | Prohibited software, GDPR | One sentence on add-ons and a link |
| message-someone-on-linkedin-without-connecting | People outside your network | Not covered |

## FAQ (6)
1. Is it free to export LinkedIn connections?
2. Can I export my LinkedIn connections from my phone?
3. Can I still get my connections' email addresses?
4. Can I export 2nd-degree connections?
5. Can I export leads from Sales Navigator?
6. Is it safe to use a browser extension to export connections?

For 1, LinkedIn's page names no price or plan; say that, not "LinkedIn says it is free".

## Links in (exact places)
1. `linkedin-outreach-tracker/page.tsx` line 286: "Since December 20, 2026, the connections file no longer includes email, company or job title, so older instructions that promise them are out of date." Link "the connections file".
2. `linkedin-prospecting/page.tsx`, the paragraph after the search tiers: "First-degree connections have already accepted, so they cannot be invited, and a campaign that spends its day on them sends nothing." Add after it: "To work through the people you already know, export your LinkedIn connections instead."
3. `linkedin-prospecting-without-sales-navigator/page.tsx` `#what-counts`: "browsing your own first-degree connections" is left out of the limit. Add a sentence with the link at the end of that paragraph.
4. `is-linkedin-automation-legal/page.tsx` `#prohibited-software`, first paragraph, after "what it describes is the behavior": add that LinkedIn's own export is the permitted way to get your list.
5. `message-someone-on-linkedin-without-connecting/page.tsx` `#who`: "Your 1st-degree connections and LinkedIn Pages are free to message on any account." Optional fifth.

## Claims about Nora
| Claim allowed | Code |
|---|---|
| Nora's own people search leaves out 1st-degree connections, because they cannot be invited | `packages/linkedin/src/unipile.ts:1970-1972` (2nd and 3rd degree) and `:462` (another search path, 2nd degree only) |
| You can add your own people to a campaign from a CSV, up to 500 rows a file | `packages/shared/src/lead-import.ts:16`, checked at line 280 |
| Only the LinkedIn link column is required | `lead-import.ts:247-248` |
| Nora opens each profile before anybody is invited, and LinkedIn's own title and company replace the file's | `apps/worker/src/jobs/import-leads.ts`, the comment "LinkedIn's own words win" and the update under it |
| Anybody already contacted from the workspace or on the exclusion list is left out | `import-leads.ts:521-524` |

**Do not suggest uploading the connections file to Nora.** The upload leads to invitations, and these people are already connected. I found no check in the import code that recognises an existing 1st-degree connection. The honest line is: Nora is for people you are not connected to yet; this list is yours to write to by hand.

**Do not say** the exclusion list takes a file. It takes one company or person at a time (`apps/web/src/app/app/exclusions/page.tsx`).
