# 05 Cold rater and fact check: track-job-changes-on-linkedin

Round 1, 1 January 2027. Scored from the built page text before opening any other file in this folder.

| Dimension | Score |
|---|---|
| Answers fast | 94 |
| Information gain | 90 |
| Accuracy | 82 |
| Flow | 91 |
| Voice | 88 |
| Title and meta | 95 |
| Zero overlap | 93 |

Verdict: NOT YET. Accuracy and voice are under 90. Fixes 1 to 7 are required; 8 to 12 are smaller.

## Required fixes, in order

### 1. The Nora disclosure leaves out half of the rule
Quote: "The automation half of that rule covers Nora too, and we explain what it means in is LinkedIn automation safe."
Why: LinkedIn's page bars tools that "copy data" as well as tools that "automate activity". Nora reads and stores name, headline, title, company, location and about text (`toProspectCandidate` in packages/linkedin/src/unipile.ts; the prospects table). Saying only the automation half applies is wrong in our own favor. Our safety guide already says "the same rules apply to it".
Replace with: "Nora reads profiles and sends through your own account, so the same rule covers it too. We explain what that means in is LinkedIn automation safe." (keep the link on the last phrase)

### 2. The formula gives wrong answers on half-filled rows
Quote: `=IF(E2="","Check",IF(TRIM(E2)<>TRIM(C2),"New company",IF(TRIM(F2)<>TRIM(D2),"New title","Same")))`
Why: company typed but title left blank returns "New title"; no company on file returns "New company"; a stray space in E returns "New company"; every empty row it is filled down to returns "Check".
Replace with: `=IF(TRIM(C2)="","",IF(OR(TRIM(E2)="",TRIM(F2)=""),"Check",IF(TRIM(E2)<>TRIM(C2),"New company",IF(TRIM(F2)<>TRIM(D2),"New title","Same"))))`
Change the page's `check()` helper to match.

### 3. "Check" is never explained, and the last column does not prove a move
Quote: "Once a month, open each profile and type what it says today. The last column tells you who moved."
Why: readers will see "Check" with no meaning given. Different spelling ("Acme" and "Acme Inc.") also reads as a new company, and Nadia's row shows the column can be wrong.
Replace with: "Once a month, open each profile and type what it says today. The last column shows what changed. Check means you haven't filled in that row yet. Capital letters don't matter, but spelling does: Acme and Acme Inc. count as two companies."

### 4. Catch up is said to depend on the sharing switch, which LinkedIn does not say
Quotes: "That covers connections who chose to announce a move." (lede) and "Anybody who didn't share the news" (table)
Why: inferred. The sharing page names a feed post, an in-app notification and an email. The Catch up page says only "the most relevant updates". Neither links the two.
Replace the lede sentence with: "That covers your connections, but LinkedIn picks which updates to show."
Replace the table cell with: "Updates LinkedIn leaves out, and anybody you aren't connected to"
Replace the figure caption with: "The weekly look catches the moves LinkedIn shows you. The monthly one catches the rest of your list."

### 5. Sharing switched on does not guarantee an announcement
Quote: "So a quiet feed doesn't mean nobody moved. It means nobody said so."
Why: the same LinkedIn page says "Even if you've enabled sharing, some types of profile edits won't generate notifications to your network." The second sentence is therefore false, and the "doesn't mean X. It means Y" shape reads as AI.
Replace with: "Even with it on, LinkedIn says some edits don't notify anyone. So people can move without a word in your feed."

### 6. The BLS estimate needs its limits
Quote: "As a rough guide, a list of 100 people would give you about 21 moves a year, or 2 a month."
Why: the figures are right (20.6% gives 21; 21 / 12 = 1.75, rounds to 2). But BLS counts all wage and salary workers, including people in a first job, and time with an employer, so title changes inside a company are not in it.
Replace with: "As a rough guide, a list of 100 people would give you about 21 company moves a year, or 2 a month. That leaves out promotions, and it counts people in their first job."

### 7. Two people hold the same job in the examples
Quote: "Hi Simone, I saw you took over operations at Halden in December."
Why: Renee Calloway is already Head of operations at Halden Dairy in the table and the message above it.
Replace with: "Hi Simone, I saw you took over operations at Marlow in December. I work with food companies on shift planning and would like to follow what you build there." Still 156 characters, and the page computes the count.

## Smaller fixes

### 8. Nadia's row states a guess as fact
Quote: "Look at the start date. It hasn't changed, so the company only changed its name"
Why: the next paragraph says "bought or renamed".
Replace with: "Look at the start date. It hasn't changed, so the company was probably renamed or bought"

### 9. Nora's "recently" has an exact value in code
Quote: "when somebody it finds started their job recently and LinkedIn shows the date"
Why: `startedRoleRecently` uses 90 days. The rest of the paragraph matches the code: label "New role", rank = fit 0.7 + intent 0.3.
Replace with: "when somebody it finds started their job in the last 90 days and LinkedIn shows the date"

### 10. The saved search warning has nothing behind it
Quote: "Some people don't see the option. If you don't, bookmark the results page and open it once a month."
Why: no LinkedIn page says this, and the sentence pair repeats /guides/linkedin-prospecting-without-sales-navigator.
Replace with: "If yours doesn't show the option, bookmark the results page and open it once a month."

### 11. Filler a busy founder would skip
- "The list gets more useful each time you do." Delete.
- "Sales Navigator does this in two ways, and people mix them up." Replace with: "Sales Navigator does this in two ways: an alert and a filter."
- "which is a polite way of saying it may not show all of them" Replace with: "so don't assume it shows all of them"
- "This is the one people forget." Delete.

### 12. Overclaims
- "nothing on a free account replaces that filter" Replace with: "LinkedIn's list of free search filters has nothing like it"
- "Next month, ten minutes with that list will tell you more than a year of hoping the news turns up in your feed, and our" Replace with: "Next month, open those ten profiles and see who has moved. Our" (the link and the rest of the sentence stay)

## What was checked

- All 12 cited LinkedIn and Sales Navigator Help pages opened on 1 January 2027. These match: sharing switch, two hour delay, 90 day deletion, Catch up steps and filter, Manage notifications, bell, Past company filter and Actively hiring as the one marked Premium, three saved searches with weekly alerts, limit resetting on the 1st, export change on December 20, 2026, both alert toggles and the weekly email toggle, Changed jobs in the last 90 days, weekly emails for saved searches.
- The Catch up page was last updated 3 years ago and the bell page 3 years ago, so the live screens may differ. Not checked in a signed-in account.
- BLS release of September 24, 2026: 20.6% with a year or less, 4.1 years median, 6.1 years for management occupations, the longest. All match.
- Numbers recomputed: 21, 2, 156 characters, note limit 200 (`INVITE_NOTE_MAX_CHARS`), title 56 characters, description 145.
- Formula: both versions parsed and ran in a JavaScript formula engine on 11 test rows, with blanks passed as empty text. That engine compares case-sensitively; Excel and Google Sheets do not, so the case row was judged from known behavior. IF, OR, TRIM and <> exist in both apps. Not opened in Excel or Google Sheets themselves. Locales that use a semicolon between arguments need semicolons.
- Overlap: highest shared 6-word phrases with another guide is 6.3% (export-linkedin-connections), mostly the shared "Read next" and trial text.
- The linked follow-up guide does include a role change message, and every sample there asks a question.

# Round 2

1 January 2027, by the gatekeeper, on the built page at 3cea9f8. Cited pages were opened again, not taken from round 1.

| Dimension | Round 1 | Round 2 |
|---|---|---|
| Answers fast | 94 | 95 |
| Information gain | 90 | 91 |
| Accuracy | 82 | 93 |
| Flow | 91 | 92 |
| Voice | 88 | 91 |
| Title and meta | 95 | 95 |
| Zero overlap | 93 | 92 |

Verdict: PASS, 90 or more on every dimension. One rulebook item is still open (the typed "90 days"); see `06-playbook-check.md`.

## The 12 fixes
All 12 are in the built text and none of the old phrases remain.

| Fix | Checked against | Result |
|---|---|---|
| 1 Nora disclosure | a1341387: tools that "copy data, modify the appearance of, or automate activity" | Correct |
| 2 Formula | Built text matches the proposed formula; straight quotes, 12 opening and 12 closing brackets | Correct |
| 3 "Check" explained | Formula logic | Correct |
| 4 Catch up | a795321: "the most relevant updates" | Correct |
| 5 Sharing switch | a529062: setting named "Share profile updates"; "some types of profile edits won't generate notifications" | Correct |
| 6 BLS limits | BLS, 24 September 2026: 20.6%, 4.1 years, 6.1 for management | Correct; 21 and 2 recomputed |
| 7 Marlow note | 156 characters, limit 200 | Correct |
| 8 Nadia | Agrees with the next paragraph | Correct |
| 9 90 days | `startedRoleRecently` | Correct, but typed |
| 10 Saved search | a545596: "Save up to three searches and get weekly alerts" | Correct |
| 11 Filler | Four lines gone or replaced | Correct |
| 12 Overclaims | a525054 lists no job change filter | Correct |

The other cited pages also match: notifications, bell, search limit reset, export change, both Sales Navigator alert lines, Changed jobs, weekly saved-search emails.

## The formula in Excel and Google Sheets
| Point | Evidence | Result |
|---|---|---|
| `<>` means not equal | Microsoft's operator table; Google's NE page, "Equivalent to the "<>" operator" | Confirmed for both |
| TRIM removes leading, trailing and repeated spaces | Both TRIM pages | Confirmed for both |
| IF takes test, true, false | Google's IF page. Excel's IF page was not opened | Confirmed for Sheets; standard in Excel |
| Capital letters don't matter | Not stated on the vendors' operator pages. Journal of Accountancy says it for Excel; Tiller and OWOX for Sheets. Both vendors describe EXACT as the case-sensitive one | Supported by secondary sources |
| Result on blanks, spaces, case, spelling | 9 rows worked through the same logic in Python | As the page says |

Not run in Excel or Google Sheets. Two limits, neither a blocker: TRIM leaves a nonbreaking space in both apps, so pasted text can read as "New company" (the page says to type it), and some regional settings need semicolons instead of commas.

## Overlap
Shared 6-word phrases, whole article element including "Read next": 9.1% with export-linkedin-connections, 4.7% or less with every other page. Under the 10% bar.
