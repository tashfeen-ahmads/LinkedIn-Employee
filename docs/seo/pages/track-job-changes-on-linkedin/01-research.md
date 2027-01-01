# 01 Research: how to track job changes on linkedin

Read 2027-01-01. Intent in one line: a seller wants to know when people they care about move, without paying if possible. **Query** in no other registry entry and in no Search Console row.

## Facts, each opened today
"Updated" is LinkedIn's own relative label.

| Fact | Page | Wording |
|---|---|---|
| Sharing a job change is optional | linkedin a529062 (4 months ago) | "You can choose to notify your network about job changes, education changes, and work anniversaries." May generate "a post in your network's feed, an in-app notification, or an email notification" |
| The profile shows it regardless | same | "Anyone that views your profile will see your edits as soon as you save them, even if you haven't chosen to notify your network" |
| Delay | same | "may take up to two hours to be shared with your network" |
| Posts expire | same | "Automated profile update posts are available for up to 90 days. After 90 days, the post and any associated comments and reactions are deleted." |
| Catch up tab | linkedin a795321 (3 years ago) | "showing you the most relevant updates"; filter "for job changes, hiring opportunities, birthdays..."; More icon, "Don't show updates from [name]" |
| Manage notifications | linkedin a597801 (3 months ago) | "Click Manage notifications in the left pane. Under Notifications you receive, click a category" |
| Bell is for posts | linkedin a594247 (3 years ago) | "you'll receive a notification when that member posts any new content". No mention of job changes |
| Past company filter | linkedin a525054 (9 months ago) | All Filters: "Degree of connections, Actively hiring (a Premium feature), Locations, Current company, ... Past company" |
| Free saved searches | linkedin a545596 (1 month ago) | "Save up to three searches and get weekly alerts on those searches" |
| Search limit | linkedin a564226 (2 years ago) | Counts "Searching for LinkedIn profiles"; "resets at midnight PST on the 1st of each calendar month" |
| Export lost company and title | linkedin a1339364 | "Beginning December 20, 2026 ... you will no longer receive the email address, current company, and title" |
| Sales Navigator alerts | sales-navigator a105133 (3 months ago) | "you must save your leads and accounts"; Email notifications tab, Top Weekly Notifications; In-product notifications tab, Activity about saved leads, "A lead started a position at a new company" and "...at the same company" |
| Changed jobs filter | sales-navigator a1452817 | "Changed jobs (in the last 90 days)" |
| Saved lead search | sales-navigator a102024 (9 months ago) | "You'll receive weekly emails and alerts on your Sales Navigator homepage" |
| Prohibited tools | linkedin a1341387 (4 weeks ago) | "unauthorized third party software, including "crawlers", bots, browser plug-ins/extensions, or AI agents that copy data, modify the appearance of, or automate activity" |
| Profile viewing is visible | linkedin a568195, a567226 | What the other person sees depends on the viewer's own setting |
| Tenure | bls.gov/news.release/tenure.nr0.htm (24 September 2026) | January 2026: 20.6 percent with a year or less; median 4.1 years for all workers; management occupations 6.1 years median, the longest. Read through the web-fetch tool; the site refuses curl |

## Arithmetic
100 x 20.6% = 20.6, shown as 21 a year; 21 / 12 = 1.75, shown as 2 a month. A rough guide: it also counts people in a first job, and leaves out promotions. The page says both.

## Not confirmed, and how the page handles it
- Whether the free saved search still shows for everybody: the page says what to do if yours doesn't show the option.
- Whether every filter is free: LinkedIn marks only Actively hiring as Premium; the page says "should be open to you".
- Whether Sales Navigator alerts depend on the person's sharing switch: not claimed either way.
- No method was tried in a signed-in account. The page never says it was.

## Claims about Nora
| Claim | Code |
|---|---|
| "New role" on the card when a role started in the last 90 days and the date is there | `packages/linkedin/src/unipile.ts` `startedRoleRecently`, `toProspectCandidate`; label in `app/prospects/page.tsx` |
| It counts in who is written to first, and fit counts for more | `packages/agents/src/scoring.ts` `SIGNAL_WEIGHTS`, `rankScore` |
| It does not watch a list of names | no such job in the worker |
| Note length | `INVITE_NOTE_MAX_CHARS` |

## Overlap with our pages
linkedin-prospecting has one bullet on job changes, without-sales-navigator one paragraph on alerts. Both now link here. The export guide owns the export. first-message-after-connection owns the role change message; this page has two different examples and links there.
