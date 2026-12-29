# Cold rater: /guides/export-linkedin-connections (29 December 2026)

**Overall: 83. Below the 90 bar.** Defects 1 to 4 block it. No export file and no live spreadsheet was opened in this review.

## Scores
| Area | Score | Why |
|---|---|---|
| Answers fast | 95 | The path, the format and the December 20 change are all in the opening |
| Information gain | 91 | The before and after table and the "never written to" count are useful and new |
| Accuracy | 70 | A Nora claim is false on Sales Navigator; the import FAQ points to a route LinkedIn's current help does not describe |
| Flow | 80 | ZIP step missing, two files into one workbook not explained, header advice breaks after the Excel import it recommends |
| Voice | 89 | Plain and short; a few aphoristic lines |
| Title and meta | 95 | 50 and 141 characters, query first, H1 is the registry title |
| Zero overlap | 88 | Distinct intent; the 48 hours, 72 hours, December 20 and add-on facts repeat the tracker's #backfill |

## Defects, most serious first
1. **False on one search tier.** "Nora's own search leaves out your 1st-degree connections for that reason and looks for people you haven't met."
   Classic search sends `network_distance: [2, 3]` (packages/linkedin/src/unipile.ts:1972) or `[2]` (:462). The Sales Navigator bodies (:1843-1849 and :1927-1944) send no degree filter, and a text search found no other 1st-degree check in the packages or the worker.
   Replace: "Nora is for the other list: people you haven't met yet." (Or fix the code, then keep the claim.)
2. **Import FAQ.** "LinkedIn suggests it for people with a duplicate account: export the list, import it into the account you are keeping, then close the extra one. Keep both open until you have checked that the import worked."
   a566336 does say "import your connections list to another LinkedIn account". But LinkedIn's import page (a547065, 9 months old) covers only a phone's address book, and the CSV now has no email. LinkedIn's merge page (answer/1275) says: "Self-merge will only transfer the connections and email address of the account you want to close."
   Replace: "LinkedIn's export page mentions it, but its current import page only covers contacts on your phone. If you have a duplicate account, ask LinkedIn to merge the two instead. Its help page says a merge moves your connections across."
3. **Header advice fails after the recommended Excel import.** "If there is text above the column headings, delete those rows first or sorting won't work."
   By my knowledge of Excel, Get Data can load such a file as a table headed Column1, Column2, leaving the real headings as a data row that gets sorted. Not run here.
   Replace: "If there is text above the column headings, click Transform Data in the import window, use Remove Top Rows, then Use First Row as Headers. In Google Sheets, just delete those rows."
4. **ZIP not mentioned.** "Open the link in the email and download the file. The link works for 72 hours."
   Two import guides (Affinity, Juicebox) say the download can be a ZIP. LinkedIn's page does not say.
   Replace: "Open the link in the email within 72 hours and download the file. If it is a ZIP, unzip it to find the CSV files."
5. **How to combine the files is missing.** "Put the two files in one workbook, on tabs named Connections and Messages."
   Replace: "Import both files into one workbook: repeat Get Data in Excel, or choose Insert new sheets in Google Sheets. Name the tabs Connections and Messages."
6. **Link promises what the target lacks.** "has wording for her and for people like Tom, who said yes long ago."
   linkedin-follow-up-after-connection has no example for an old connection; its role-change example assumes a note that congratulated the new role.
   Replace: "has wording for her. For Tom, open with the new role, since the old yes is too far back to lean on."
7. **Search limit is misleading.** "Browsing the Connections page doesn't use up the monthly search limit on a free account."
   a564226 exempts "Browsing your 1st-degree connections from the Connections page" but counts "Searching for LinkedIn profiles". It does not say which side a filtered search falls on.
   Replace: "Browsing the Connections page doesn't use up the monthly search limit on a free account. LinkedIn doesn't say whether a filtered search does."
8. **Sort direction.** "Sort by the count, then by the date you connected, newest first."
   Replace: "Sort by the count, smallest first, then by the date you connected, newest first."
9. **Blank links.** "Fill it down. A zero means none of your messages is with that person."
   With an empty B2 the pattern is "**", which matches every text cell.
   Replace: "Fill it down. A zero means the Messages file has nothing with that person's link. Ignore rows with no profile link."
10. **Aphorism.** "Ten names you chose are more use than two thousand you exported." Delete.
11. **Filler.** "Plan for two days and be pleased if it is sooner." Replace: "Plan for two days."

## Claims checked
| Claim | Result | Evidence |
|---|---|---|
| Menu path, Request archive | OK | a566336: "Under the How LinkedIn uses your data section, click Download your data" |
| Minutes, 72 hours | OK | a1339364: "we'll email you within minutes"; "available for download for 72 hours" |
| Connections and Messages under 48 hours | OK | Both listed under "Available within 48 hours" |
| December 20 change and reason | OK | "you will no longer receive the email address, current company, and title"; "improving the privacy protections of your connections" |
| What remains | OK | "their name, LinkedIn profile URL, and the date you connected with them" |
| Email before the change | OK | "privacy settings will continue to determine whether their email addresses are included" |
| Not on mobile, own computer | OK | "currently not available on mobile"; "a personal computer and not a public computer" |
| 1st degree only | OK | "can't export a list of your contacts that aren't 1st-degree connections" |
| Chinese, Japanese, Hebrew | OK | "aren't supported" |
| Contact info | OK | a543988: visible "if they opt to share those details" |
| Filters and 1,000 cap | OK, page 3 years old | a566261: "limited to 100 pages or 1000 results" |
| Add-ons | OK | a1341387: "we don't permit... browser plug-ins/extensions... that copy data" |
| Selling or transferring | OK | User Agreement: not "sell or transfer the personal data of others by transferring your connections" |
| Excel route | OK | Microsoft: "Data tab > Get Data > From file > Get Data from Text/CSV"; a file saved with a BOM opens normally |
| Sheets route | OK | Google: "click File Import"; .csv listed |
| Free to export | OK as worded | No price or plan on the page |
| 14-day trial | OK | apps/web/src/lib/plans.ts:45 |
| Nothing sent before you see it | OK | Product copy, apps/web/src/lib/team.ts:96: "Nothing is sent until you press Launch." Launch code not traced |

## Overlap
- linkedin-outreach-tracker: #backfill repeats the 48 hours, 72 hours, December 20 change and add-on warning. Tolerable; trim it there to one line and the link.
- linkedin-follow-up-after-connection: none, but see defect 6.
- linkedin-prospecting-without-sales-navigator: one shared fact, linked.
- is-linkedin-automation-legal: one shared fact on prohibited software.
