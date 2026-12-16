# 04 Director / editor pass

- Voice: one person helping one reader; new sentences short, plain, no hedges or research-log lines.
- Cut in self-edit: the Gartner 10-to-1 prediction first landed inside the new conversation FAQ, where it did not answer the question; moved into the new "Is AI replacing SDRs?" H2 and the H3 pointer updated. "adds 1 more" (hours) rewritten to a total ("about 6 hours a week") so the number reads cleanly. A repeat of "insist on approving the list and the messages" (already in the by-stage agency card) dropped from the new agency paragraph.
- Gate rule caught at build: the table row "Whose account sends" tripped the no "Whose" column rule; renamed "The account that sends".
- No dashes, no emoji, no banned words: `pnpm --filter @le/web build` gate 18 passed, 0 failed.
- Competitor names: none added (gate check PASS). The ranking vendors are described by type only, in the SERP file too.
- New outbound link (Gartner note) is in the sentence, rel nofollow noopener, target _blank, dated "30 July 2026". No Sources section.
- No results claims, no dollar figure beside Nora. The do-it-yourself hours are a labelled illustration: minutes per task are assumptions the reader replaces; volume and acceptance floor come from code.
- One home per fact: prices and cost per meeting stay owned by /guides/ai-sdr-pricing (the new H2 compares who does the work and the hours, not prices); safe pacing stays owned by /linkedin-automation-limits (linked, not restated); note writing by /guides/linkedin-connection-request-templates (linked).
- Overlap with our own pages (6-word shingles, rendered <article> text vs every other built page, shared chrome included): max 4.8% (/for/b2b-saas and /guides/ai-sdr-pricing), 4.5% (/guides/ai-personalized-linkedin-messages), 4.3% (/guides/linkedin-follow-up-after-connection). PASS (<= 10%).
- Length: rendered <article> words 2,221 -> 2,886, near the ~3,000 measured SERP median.
