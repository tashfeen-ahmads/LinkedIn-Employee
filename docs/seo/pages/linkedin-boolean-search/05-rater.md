# 05 Rater: /guides/linkedin-boolean-search (2026-12-24)

**VERDICT: FAIL. Accuracy is under 90. Fix items 1 to 4, then re-check those lines only.**

| Dimension | Score |
|---|---|
| Answers fast | 95 |
| Information gain | 91 |
| Accuracy | 78 |
| Flow | 92 |
| Voice | 92 |
| Title and meta | 95 |
| Zero overlap (copied text) | 93 |

## Must fix

1. **The Nora claim is not what the code does.** `packages/linkedin/src/unipile.ts`: on Sales Navigator, titles go to the current-job-title filter as a plain list (`role.include`); only keywords pass through `anyOf()` (quotes plus OR). On a free account `classicTerms()` asks one title or keyword at a time and merges the answers; the quoted OR body is built but, per its own comment, "is not what is sent". The industry filter can also be dropped on a second free pass.
   - Old: "Nora, our AI SDR for LinkedIn, writes its searches the same way. It puts every title from your customer profile in quotes, joins them with OR, and leaves places and industries to the filters."
   - New: "Nora, our AI SDR for LinkedIn, starts from the same sentence. With Sales Navigator, it puts your buyer's titles in the job title filter. On a free account, it searches the titles one at a time and merges the results. Places and industries go to LinkedIn's own filters."
2. **Contradicts our own page on the title field.** This page says "The title field is the real difference" and lists only the main search bar for free. `linkedin-prospecting-without-sales-navigator` (FILTERS, "Job title") gives free search a "Title keyword field, include only", and the ICP page says "Title or keyword field, joined with OR". LinkedIn's Boolean pages do not settle it. Look at the free All filters panel signed in, then make all three pages agree. Wording that is safe either way:
   - Old: "The title field is the real difference. In Sales Navigator, owner can be matched against the job title and nothing else, which removes most of the wrong people a free search returns."
   - New: "The job title filter is what you will notice most. In Sales Navigator you can match owner against the job title alone, and leave titles out as well. That removes many of the wrong people the main search bar returns."
3. **The advice causes the fault the table warns about.** The page says notes apps turn quotes curly, then says to fix the string in a notes app.
   - Old: "so fix the string in a notes app before you run it."
   - New: "so read the string through once before you run it."
4. **"A paid plan" is too broad.** LinkedIn's commercial use limit page names only Premium Business, Sales Navigator and Recruiter Lite as plans that raise it.
   - Old: "Wait for the 1st, or use a paid plan"
   - New: "Wait for the 1st, or move to Premium Business, Sales Navigator or Recruiter Lite"
5. **No support for a frequency claim.**
   - Old: "Most broken strings are one of the first three."
   - New: "Start with the first three, which are the quickest to check."
6. **Two LinkedIn facts carry no link (rulebook, Writing).** Link "commercial use limit" to answer/a564226 where the body first uses it (the table row, or the Google section: "When you reach the month's commercial use limit, Google can search public LinkedIn profiles for you."). The three saved searches fact comes from answer/a545596.
7. **Home link is 43% of the way down; the rule is the first 30%.** Move it to the start of "Where you can use Boolean search on LinkedIn", before the table, and leave "Nora" unlinked in item 1 (this section starts at about 23%):
   - New: "What you can type depends on your account. [Nora, our AI SDR for LinkedIn], uses Sales Navigator when your account has it and free search when it doesn't."

## Optional

- "A note with your best strings in it always works." Add: "Retype the quotes after you paste."
- "its copy can be months old": Google's help page does not say this. "its copy can be out of date" is enough.
- "with nothing left for an industry or an exclusion": in Sales Navigator industry is a filter, as the page shows later. "nothing left for an exclusion" is tighter.
- The curly quote rule and the implied AND come from a Sales Navigator help page last updated 5 years ago. The page attributes both correctly.
- About 2,070 words before "Read next", under the 2,228 floor of the SERP band. Nothing is missing, so do not pad.

## Checked and correct

- Operators, capitals, order, brackets, wildcards, skipped words, plus and minus signs, 15 / none / unpublished limits, reset on the 1st, three saved searches.
- Reading-order figure and the NOT example. All 8 strings parse as described; counts are 3, 5, 3, 4, 4, 4, 3, 4. Worked example 6 and 2. 16 titles need 15 ORs.
- Google: site: and the minus sign match its help page.
- 500 invitations at 100 a week is five weeks.
- No copied sentences: the only 7-word matches with the three sibling pages are stock phrases. No banned words or dashes. Title 57 characters, meta 149.
- Information gain: the order figure, "Who slips through" and the one-buyer-twice example are not on the four pages read. Strings and the operator list are, and at least one gives the reading order.

## Not checked

- No string was run on a live LinkedIn account. A comment in `unipile.ts` says a Boolean string of eight titles sent through the API to free search returned nobody. That is the API, not the website, but run the worked example once by hand before publishing.
- Layout and phone width were not viewed.
