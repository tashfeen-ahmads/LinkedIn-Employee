# 04 Director / editor pass

- Voice: one person helping one buyer; new sentences short, plain, no hedges, no research-log lines ("sources say" etc. absent).
- Self-edit cuts: dropped a planned line quoting a survey share of buyers with revenue from AI SDRs (results claim, vendor-relayed); dropped a news-report churn example (names a competitor); churn FAQ rewritten so the complaint list lives in one place (the new H2).
- No dashes, no emoji, no banned words: gate `seo-check.mjs --gate` on the final build, 18 passed, 0 failed.
- Competitor names and domains: none added. The new outbound link goes to a review platform category page (not a vendor, not in COMPETITOR_DOMAINS), nofollow noopener, target _blank, in the sentence. No Sources section, no Source column.
- Nora numbers: TRIAL_DAYS, PUBLIC_LIMITS, INVITE_NOTE_MAX_CHARS imported. No dollar figure beside Nora added. No results claims, no invented people.
- One home per fact: AI SDR vs AI BDR kept to one paragraph + one FAQ (full definition reserved for planned /guides/what-is-an-ai-sdr); worth-it/cost stays on /guides/ai-sdr-pricing; human vs AI stays on /guides/ai-sdr-vs-human-sdr; data the agent reads stays on /how-it-works (FAQ states it in one sentence, no link repeated).
- Overlap with our own pages (6-word shingles, rendered <article> text vs every other built page): max 5.4% (/guides/ai-sdr-pricing, the shared price figures pre-date this change), 3.5% (/guides hub), 2.7% (/guides/ai-sdr-vs-human-sdr). PASS (<= 10%).
- Each internal URL once in the body except pre-existing repeats (/alternatives twice, /guides/safest-linkedin-automation-tool in callout and conclusion); flagged for the gatekeeper, not changed (body-only, pre-existing).
- Length: rendered <article> words 3,185 -> 3,857 (breadcrumb, byline, FAQ, Read next included). Editorial top-4 median about 4,800; no cut.
