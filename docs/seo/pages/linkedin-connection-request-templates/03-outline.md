# 03 Outline (writer)

Frozen: URL, title, H1, meta, existing H2 wording and order. New H2s marked NEW; all sit before the FAQ, which ArticleLayout renders after the body.

1. Lede (updated count: every template on the page, now 24; adds "or by who you are writing to").
2. In short (unchanged).
3. H2 Templates are shapes, not text (deepened: one in-sentence home link, "Nora, the AI SDR for LinkedIn").
4. H2 Four rules every note follows (unchanged).
5. H2 LinkedIn connection request templates by situation (unchanged, 18 templates in 11 groups).
6. NEW H2 Templates for sales outreach to business owners and founders (`#for-sales`): why selling changes the reader; CompareTable buyer x inbox x what to build on (owner, founder, team lead); 4 NoteCard templates (`RECIPIENT_TEMPLATES`). Targets "best linkedin connection request message for sales", "... for business owners".
7. NEW H2 After a profile view or post engagement (`#engagement`): signal strength comment > reaction > profile view, in-page link to the existing profile view template; how to write each; 2 NoteCard templates (`ENGAGEMENT_TEMPLATES`). Targets "... after viewing profile".
8. H2 Before and after: generic notes rewritten (unchanged).
9. H2 What not to write (unchanged).
10. NEW H2 LinkedIn connection request best practices and etiquette (`#etiquette`): profile first; spend notes (LinkedIn Help 46662, FREE_NOTES_PER_MONTH); steady pace (link best-time guide); no resend after withdraw (LinkedIn Help 62008, link withdraw guide); accept silence; reply within a few hours of acceptance. Targets "best practices", "etiquette".
11. H2 Writing one note per person at scale (unchanged).
12. FAQ: 6 questions (added "What is the best LinkedIn connection request message for sales?"; "Should I add a note" now states the monthly free note count from code). None repeats an H2. FAQPage JSON is generated from the same array.
13. Conclusion (unchanged).

New internal links (each URL once on the page): `/`, `/guides/best-time-to-send-linkedin-connection-requests`, `/guides/withdraw-pending-linkedin-invitations`. Inbound links to this page: 15+ files already, none added.

Code: new templates live in `components/seo/guide2-templates.ts` beside the others; `test/seo-templates.test.ts` now holds every template on the page (`everyTemplate()`) to the length, headroom, no-link, slot and no-dash checks.
