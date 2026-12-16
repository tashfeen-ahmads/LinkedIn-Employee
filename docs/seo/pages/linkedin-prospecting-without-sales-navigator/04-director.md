# 04 Director / editor pass

- Voice: one person helping one reader; new sentences short, grade 7 to 8. Cut in self-edit: "Second-degree people are cheaper to search and more likely to accept" (unsourced) rewritten to LinkedIn's own third-degree statement plus the plain fact of a shared contact; "used up" -> "spent"; "as far as we could find" hedge replaced with LinkedIn's plan table.
- No dashes, no emoji, no banned words: `pnpm --filter @le/web build` gate, rendered checks included: 18 passed, 0 failed.
- Competitor names: none added; SERP vendors kept out of the repo files. FAQ on alternatives names no tool.
- Every new LinkedIn fact dated (December 2026) and linked in the sentence (nofollow noopener, target _blank). No Sources section. No results claims, no invented people. No dollar figure beside Nora (new table has no price row; Nora row is the imported weekly cap).
- One home per fact: InMail numbers on this page now appear once (table); the limits page keeps notes per plan and InMail balances; weekly invitation limit stays owned by /guides/linkedin-weekly-invitation-limit; intent signals and the list workflow stay owned by /guides/linkedin-prospecting (linked). Reset time stays in this page's FAQ only, not repeated in the new H3.
- Each internal URL once in the body: duplicate ICP link removed.
- Overlap with our own pages (6-word shingles, rendered `<article>` text vs every other built page): max 3.8% (/guides/linkedin-prospecting), 3.0% (/guides/ideal-customer-profile-for-linkedin), 2.6% (/guides/linkedin-acceptance-rate); shared chrome included. Before this batch: 4.9%. PASS (<= 10%).
- Length: rendered `<article>` words 2,484 -> 3,336. Above the ~2,000 SERP median (+15% = 2,300); the page was already above it. Rulebook: long pages are not cut until the median is measured for the page; flagged for the lead (candidates to trim later: the Core/Advanced trial paragraph, the opening "Most articles" paragraph).
