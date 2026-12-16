# 01 Research: /guides/best-ai-sdr-for-linkedin

**Focus query:** best ai sdr tools (registry query; no other registry page owns it).
**Intent (one line):** commercial investigation; the reader is shortlisting AI SDR tools and wants to know which kind suits them and how to judge one.
**Page type consensus:** listicle / buyer's guide 4 of 6 (67%), review directories 2 of 6 (SERP file `docs/seo/serp/best-ai-sdr-for-linkedin.md`).
**Mode:** body-only upgrade. URL, title, H1, meta and existing H2 wording/order unchanged. GSC and Bing hold no query data yet (properties verified 2026-12-16), so the page is not "ranked", but the owner rule for this batch is body-only.

## Keyword rows (clusters 2026-12-15, cluster 2) mapped
- best ai sdr tools (+2026, best/top, companies): existing primary; title and lede unchanged.
- ai bdr tools: NEW paragraph in H2 "AI SDR or LinkedIn automation tool? The difference" + NEW FAQ "Is an AI BDR tool the same as an AI SDR?". The full AI SDR vs AI BDR definition stays reserved for the planned /guides/what-is-an-ai-sdr; this page says only what a buyer needs.
- ai sdr reviews (H2, generic): NEW H2 "What AI SDR reviews complain about" with a 7-row table, no product names.
- are AI SDRs worth it, cost: owned by /guides/ai-sdr-pricing (linked once in body, not repeated).
- AI SDR vs human / replace SDRs: owned by /guides/ai-sdr-vs-human-sdr (linked once in body, not repeated).

## PAA used
- What data does an AI SDR need? -> NEW FAQ "What does an AI SDR need from you before it starts?" (Nora facts from /how-it-works and CLAUDE.md rules 9, 78: reads website and LinkedIn page, drafts profiles, waits for approval; no numbers).
- AI SDR vs AI BDR / AI sales agent -> NEW FAQ (above).
- Implementation challenges / what happens when tools fail -> NEW H2 table.

## Primary sources per new fact (checked 2026-12-16)
| Fact | URL |
|---|---|
| Recurring complaint themes in public AI SDR reviews (generic or inaccurate content, reply timing needing a person, learning curve, credit pricing and refunds, deliverability, missing reporting) | https://www.g2.com/categories/ai-sdrs (review platform category; fetch returned 403, themes read from the platform's review summaries in search results). Stated as themes, no numbers, dated "as of December 2026". |
No other new external facts. No numbers added.

## Nora facts (from code, imported, not typed)
- `TRIAL_DAYS` (14) from `lib/plans.ts` now replaces four hand-typed "14" in the page (rendered text identical).
- Existing: `PUBLIC_LIMITS`, `INVITE_NOTE_MAX_CHARS`, `KIND_PRICES`/`PRICES_CHECKED`.

## Left out
- Survey figures on AI SDR outcomes (share of buyers with closed revenue, etc.): results claims from a community survey quoted by a vendor; not used.
- News report of a named AI SDR's customer churn: names a competitor; the article URL carries the name. Not used on a guide.
- Star ratings and review counts per product: names products; belong on /alternatives if anywhere.

## Rule fixes found in passing
- No in-sentence link to the home page existed; added "Nora, the AI SDR for LinkedIn" in the intro paragraph (5% into article text).
- Hand-typed trial length replaced with `TRIAL_DAYS`.
- Pre-existing, not changed (flag for the gatekeeper): the FAQ "How much does an AI SDR cost?" has competitor-type dollar figures and Nora's trial in the same answer, with no dollar figure attached to Nora; gate and team.test pass.

## 3c uniqueness test
Value-adds the top 3 lack: seven safety questions with Nora's caps from code, the complaint-to-check table (no top-6 page maps review complaints to a test), a 30-minute trial test, kinds-of-tool price table. PASS.

Inbound links: 16 other source files reference this path (12 page files) (>= 3); none added.
