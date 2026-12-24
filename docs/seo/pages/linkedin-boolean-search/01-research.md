# 01 Research: /guides/linkedin-boolean-search (2026-12-24)

**VERDICT: BUILD.** Candidate 7 in the clusters file. No registry query clash; no GSC query contains "boolean" yet.
- Query: linkedin boolean search. Intent: a salesperson wants strings that work, and to know why theirs does not.
- Uniqueness: the without-Sales-Navigator page has a short Boolean section. It keeps it and links here; this page is the home for operators, order, strings and fixes.

- Length: about 2,230 words in `main`, at the floor of the 3b band (2,228). Nothing the ranking pages cover is missing, so it was not padded.

## Facts (all read 2026-12-24)
| Fact | Page |
|---|---|
| Uppercase operators; no braces, brackets, angle brackets or wildcards; + and - not officially supported; stop words skipped; order quotes, parentheses, NOT, AND, OR | LinkedIn Help a524335 (updated 9 months ago) |
| Free search has an unpublished operator limit; Sales Navigator 15; Recruiter and Recruiter Lite none | LinkedIn Help a524411 |
| Straight quotes only; AND implied between terms; works in company, title and keyword fields in Sales Navigator, keyword field on LinkedIn.com and Recruiter | Sales Navigator Help a168061 (5 years old) |
| Commercial use limit resets on the 1st | LinkedIn Help a564226 |
| A free account can save three searches with weekly alerts | LinkedIn Help a545596 |
| Google: minus sign, site: | Google Search Help 2466433 |
| Nora: Sales Navigator titles go to the title filter; free search asks one term at a time and merges | packages/linkedin/src/unipile.ts, classicTerms() |

## Value-add the ranking pages lack
1. A figure of how LinkedIn reads the same three words with and without parentheses, and the NOT version of the same mistake.
2. "Who slips through" beside every string.
3. One buyer written twice, free and Sales Navigator, with operator counts computed in code.
4. A symptom, cause and fix table.

## Not done
Result counts from a live LinkedIn search. That needs a real member account and its monthly search allowance.

## Inbound links added
linkedin-prospecting-without-sales-navigator, ideal-customer-profile-for-linkedin, linkedin-prospecting, automate-linkedin-outreach-with-ai, plus the /guides hub.
