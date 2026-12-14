# Nora audit, 2026-12-14: research, profiling and personalisation

Read-only audit of live branch `claude/linkedin-sales-enablement-cpzkyu` at HEAD `e23843a`, against production
(Supabase `eurlrgolgntdngyaexqr`, schema `le`). No code, data or deploy changes. Items already fixed in
`docs/audit-2026-12-10.md` (fit cap, probe-shape notes, thin title-only flag, no-ask follow-ups, `sameBusiness`,
monetization field) are not re-reported; where they are only partly effective it is said so.

**Owner's complaint:** Nora acts like a message blaster, not an SDR. A real SDR researches (1) the user's own
business: onboarding, their LinkedIn profile, their website; and (2) each prospect: profile, posts, company,
company website. Only then does it write a message.

**Verdict: the complaint holds.** Research is thin on both sides. What little is gathered mostly never reaches
the model that writes the message. The writers are given almost nothing about what the user sells, so they could
not tie a prospect's business to the offer even if they knew more about the prospect.

---

## A. User-side profiling

### A1. What onboarding collects
`apps/web/src/app/onboarding/steps.tsx`:
- Step 1 (`BusinessForm`, :51-95) collects company name, website (`websiteUrl`, :62-72), LinkedIn company page
  (:75-85) and a free-text description (:89). The hint says a website or a description is required.
- Step 4 (`VoiceForm`, :409-433) collects the rep's name and a typed "how you would describe yourself" `bio`.
- Other steps cover LinkedIn connect/plan, hours and CTA. No other business facts are collected. There are no
  fields for services, prices, case studies, ICP, geography served or existing customers. `existingCustomers`
  exists on the Sage job input, but onboarding does not ask for it.

### A2. Is there a website fetch today? Yes, but it is hidden, shallow and thrown away
- `apps/worker/src/jobs/strategy.ts:11`: `PAGES_TO_READ = ["", "/about", "/pricing", "/customers", "/case-studies", "/product"]`.
- `fetchSite` (:418-443) does a plain GET of the typed URL plus those 6 fixed paths through `fetchVetted`
  (SSRF-safe). `cleanWebsiteText` (`packages/agents/src/strategy.ts:61-75`) strips tags and also drops
  `<nav>` and `<footer>`, which on most small-business sites is where the service list lives. Text is capped
  at 10k chars for the first page and 6k for each of the others.
- Gaps:
  - No sitemap or link discovery, so `/services`, `/solutions`, `/industries`, `/testimonials`, `/faq` and
    `/plans` are never read unless they happen to match the 6 fixed paths.
  - No JavaScript rendering, so SPA, Wix and Framer sites come back nearly empty.
  - The scraped text is passed once to Sage and then **discarded**. No table holds it (checked
    `information_schema`; there is no website/snapshot table).
  - Nothing tells the user what was read or missed, and there is no "Scrape my website" action. The only
    website-triggered action is brand colours (`brand-colors.ts`, profile/company page :190-197).
  - The text is used once, by Sage, and by no other agent.
- Prod evidence that the read is thin (`le.llm_calls`, agent `strategy`, 65 successful runs). The fixed system
  prompt is about 7.3k chars (about 1.8k tokens). 18 runs (28%) used under 2,600 input tokens in total, so they
  carried little or no website text. Only 23 (35%) used over 4,500 tokens.
  Caveat: the token totals also include description text and the expand-run JSON.

### A3. Where the business profile lives, and how complete it is in prod
- Table `le.business_profiles` (`website_url`, `linkedin_company_url`, `spec jsonb`, `approved_at`). The `spec`
  follows `BusinessProfileSchema` (`packages/shared/src/schemas.ts:17-27`): companyName, oneLiner, offering,
  pricingModel, proofPoints[], toneOfVoice, competitors[], commonObjections[], differentiators[]. There is no
  field for services list, price points, industries served, geography served, case studies or testimonials.
- Rep data: `le.profiles.bio` (typed by hand). Per-agent data: `le.agents.brand_name/brand_description/system_prompt`.
  Extra material: `le.knowledge_documents`.

| Metric (prod, 18 workspaces) | Count |
|---|---|
| Business profiles | 31 across 18 workspaces (4 workspaces hold 2-6 each: Freelancer 2, Nova First 3, Glovecars 6, New York Life 6) |
| `approved_at` set on a business profile | **0 / 31** (only customer profiles are ever approved) |
| No `website_url` | 5 / 31 (workspaces: Korex Business Growth Strategist, Wisdom & Wealth) |
| Completely blank spec (oneLiner "") | 1 (Wisdom & Wealth, LLC) |
| `pricingModel` = "unknown" | 20 / 31 |
| `proofPoints` empty | 5 / 31 (Korex, ShyMarketing, Suco Copywrite, The Entrepreneur's Source, Wisdom & Wealth) |
| `competitors` empty | 8 / 31 |
| `monetization` key present | **0 / 31** (shipped 12-11, but Sage has not run since 12-01, so it has never been filled) |
| `profiles.bio` filled | 16 / 21 reps |
| `agents.brand_description` filled | 0 / 18 live agents |
| `knowledge_documents` | 18 docs in 4 / 18 workspaces |

The spec is mostly populated, but it is a **summary written by a model from at most 7 pages**. It has no concrete
services, prices or case studies, which are exactly the facts a message needs. Nobody confirms it
(0 approvals).

### A4. Is the user's own LinkedIn profile read? No
- `le.linkedin_accounts.profile_url` is empty on **17 / 17** accounts. No code calls Unipile's own-profile
  endpoint (no `users/me` anywhere in `packages/linkedin/src`). `ROUTES` (`unipile.ts:37-59`) has no own-profile
  or company route.
- The rep's identity comes only from the typed `bio` and the agent seed (`seed-agent.ts:262-285`). The rep's
  headline, about text, experience and own posts (their real voice) are never read.
- The LinkedIn company page URL is stored but never fetched. The code says so: "nothing fetches it"
  (`packages/agents/src/strategy.ts:28-34`).

---

## B. Prospect research

### B1. What is fetched per prospect before the first touch
- **Search row only, for most people.** Targeting calls `searchProspects` (`apps/worker/src/jobs/targeting.ts:239`).
  Classic search returns name, headline and location.
- `verifyProfiles` (`targeting.ts:1568-1611`) calls `getProfile` **only for candidates without a public URL**
  (out-of-network). Everyone else is stored straight from the search row.
- `getProfile` (`packages/linkedin/src/unipile.ts:609-625`) maps only headline, current title/company, location
  and `summary` → about. It does not request experience, education, skills or recent activity. The raw type at
  :113-127 has no such fields.
- **Posts:** read only by the hourly engagement job (`engagement.ts:166`, 5 posts, at most 12 people per run).
  Only the one post chosen for a like gets stored, as a 280-char `post_excerpt` on `engagement_actions`. The
  rest are discarded. `prospects.posts_checked_at` is the only trace.
- **Company page:** never fetched (no route). **Company website:** never fetched.

Prod, `le.prospects` (5,400 rows):

| Field | Filled |
|---|---|
| headline | 5,388 (99.8%) |
| title | 4,307 (80%, mostly parsed out of the headline) |
| company | 2,698 (50%) |
| **industry** | **0** |
| **company_size** | **0** |
| about | 688 (12.7%); about 10% per weekly cohort since 11-09 |
| signals (new role etc.) | 0 |
| posts read (`posts_checked_at`) | 4,220 |
| prospects with a stored post excerpt | 831 |

### B2. Is it passed into the prompts? Mostly no

| Writer | File | Prospect fields that reach the model | Seller fields that reach the model |
|---|---|---|---|
| Fit scorer (`targeting.fit`) | `packages/agents/src/targeting.ts:54-180`, view :182-194 | name, headline, title, company, companySize (always null), industry (always null), location, about[:400] | business `oneLiner` + `competitors` only (worker passes these at `jobs/targeting.ts:440-444`) |
| Connection note (`targeting.invite-note`) | `targeting.ts:413-600`, context :484-505, people via `toScoringView` | same as above | `companyName`, `oneLiner`, `toneOfVoice`, strategy name/summary, angle, openers. Offering, proof and pains are deliberately excluded |
| First message after accept | `packages/agents/src/first-message.ts:36-71`; worker `jobs/first-message.ts:34` selects `first_name, headline, title, company, location` | **firstName, headline, title, company, location. No `about`, no posts** | `companyName`, `toneOfVoice`, angle |
| Follow-ups (steps 2-3) | `jobs/linkedin-action.ts:1510-1515` `renderTemplate` | **none**. Campaign-level text with `{{first_name}}`/`{{company}}` merged | whatever the campaign copy says |
| Reply drafter | `packages/agents/src/reply.ts:167-243` `DraftInput`; call `jobs/inbound.ts:554-593` | **none** (only the conversation history and the conversation read) | full business profile, segment, pitch, knowledge |
| Comment on a post | `engagement.ts` → `writeComment` | the post text | voice |

So the one piece of real behavioural research Nora gathers (posts) feeds only likes and comments. The first
message, follow-ups and replies never see it. `about` is stored for 13% of prospects but **dropped before the
first message**.

### B3. Prod sample: messages vs. data held (prospect surnames omitted)

**Connection notes** (random 12 from the last 7 days). Every one is grounded only on the headline:
- Monic AI → "Vice President Enterprise Marketing": *"I work at the intersection of marketing and AI visibility.
  Your enterprise marketing focus gives me a good reason to connect."* Grounding = headline; no about, no company.
- New York Life → "Managing Partner at HMG": *"I'd like to connect with other New York business owners. What brought you to HMG?"*
- Monic AI → CRO at Onix: *"your revenue leadership at Onix caught my attention."*
- ShyMarketing → Clinic Director (about text present): *"I work with healthcare practices and saw you direct clinic
  operations at DirectDerm."* The about text was held but not used.
- Monic AI → "Franchise Operations-Red Roof": *"How did you get into operations at Red Roof?"*
- Best of the sample: Monic AI → CRO and author: *"How did your work at TrueRoll lead to writing Host Nation?"*
  This used a second headline clause.

Across 1,042 notes sent in 30 days, **749 (72%)** cite only headline, company or location. Only **8** were
flagged `invite_note_thin`. The 12-10 `titleOnly` check compares grounding with the `title`/`company` columns and
misses grounding quoted from the headline, so the thin flag under-reports roughly 90-fold.
258 notes cite about text, out of the 352 whose prospect had one. When the data exists, the writer uses it.

**First messages** (512 sent in 30 days, all distinct):
- *"Ilesh, thanks for connecting. What first drew you into healthcare operations?"* We had read 5 of their posts
  before this message. None were used.
- *"David, thanks for connecting. What got you into the automotive business?"*
- *"Chris, thanks for connecting. How long have you been with AutoNation Chevy North?"*
- *"Nicole, thanks for connecting. How did you get into growth work in North America?"*

87 of 512 are the "what got you into / how long have you been" origin-story question. 138 went to people whose
posts we had already read, and **4** mention a post at all. 17% name the prospect's company.

**Follow-ups** (911 outbound in 30 days with prompt_version null / `revise` / `targeting.campaign`). These have
only **211 distinct bodies** once the first name is removed. Samples:
- *"Would this be relevant to you?"* (New York Life → an incoming CFO)
- *"I can run a short scan and return a simple score and one action to improve AI recommendations. Would that help?"*
- *"Would a free way to find referral partners be relevant to you?"* This was sent from the **Glovecars** workspace
  to a realtor. It is another business's offer, a side effect of 6 business profiles in one workspace (related to
  12-10 item 10, still live).
- From the Freelancer workspace to a law-firm partner: *"Would improving that be useful? If yes, happy to grab 20
  minutes. https://calendly.com/implenix/…"* A cross-business link plus a meeting ask in a follow-up.

**Judgement:** notes and first messages are "personalised" only to the job title. Follow-ups are templates.
Replies know the seller but not the prospect. None of them connects *this prospect's business* to *what the user
sells*.

---

## C. Lead-list building and fit

- **Pipeline** (`apps/worker/src/jobs/targeting.ts`):
  1. Sage writes `salesNavFilters` (titles, industries, headcount, geos, keywords, excludeTitles) from the
     summary profile.
  2. Search runs on the account's tier, `searchProspects` (:239). Classic search drops industry and size, partly
     patched 12-11.
  3. `verifyProfiles` (:383).
  4. `excludedByTitle` (:431).
  5. `scoreProspects` (:440), then `MIN_FIT_TO_QUEUE = 60`.
  6. Insert, then `personalizeInvites` (:1255).
- **The scorer uses the business profile only as `oneLiner` + `competitors`** (:440-444). It is not given
  `offering`, the industries or places the business actually serves, case studies or pricing. And industry and
  company size are **null for every prospect** (B1), so it scores the headline.
- Prod evidence (3,846 invited prospects):
  - 1,624 (42%) fit reasons are speculative ("likely", "suggests", "indicates", "may"). Example: *"Senior finance
    executive likely has substantial retirement assets"* scored 86 against New York Life's "Pre-retirees 50-65"
    strategy. Age and wealth are unknowable from a headline.
  - 2,218 (58%) of fit reasons cite **location** as a reason.
  - 1,505 (39%) have neither about text nor a company.
  - 1,511 (39%) have a headline containing none of the strategy's job titles. That is a crude proxy: many are
    fine, for example "Internet Manager / BDC Director". But it includes speculative matches: a Krispy Kreme VP
    Marketing for "franchise and multi-location brands" (79), and a wellness hospitality consultant (91).
  - Fit is not predictive (12-10 item 10). The 75 cap added 12-10 only applies when industry, size and about
    are all missing. Because industry and size are never filled, the cap is effectively the only guard, and the
    weekly over-75 share has not moved (431/909 in the week of 12-07).
- Bad-fit and wrong-business leakage: 4 workspaces run strategies from 2-6 business profiles. The writer picks
  the business by agent (`businessFor`), so one workspace sends another business's offer (B3).

---

## D. Gaps, ranked

### P0
1. **Seller context withheld from the writers.** The note writer gets only `oneLiner` + tone
   (`agents/src/targeting.ts:484-505`). The first message gets only company name + tone
   (`first-message.ts:83-87`). None gets services, proof, or "who we help with what". Without them, no message can
   connect the prospect's business to the offer, so the output reads as a blast.
2. **Prospect research is the search row.** `getProfile` is spent only on out-of-network candidates
   (`targeting.ts:1568-1611`). It requests no sections. Company page and company website are never read.
   Result: industry and size are 0/5,400, about is 13%, and 72% of notes are headline-only.
3. **What is known is dropped before writing.** First message: `about` is not selected (`jobs/first-message.ts:34`)
   and posts are not passed. Reply drafter: no prospect facts (`reply.ts:167`). Follow-ups: templates (211
   distinct of 911). 831 prospects have post excerpts that only ever fed a like or comment.
4. **No real "understand my business" step.** Sage reads 6 fixed paths, with no sitemap, no JS and no storage, and
   shows the user nothing. 28% of Sage runs carried about no site text. Pricing is unknown on 20/31 profiles,
   monetization on 31/31, and the business profile is never confirmed (0/31 approved).

### P1
5. The user's LinkedIn profile and posts are never read (`profile_url` 0/17, no own-profile call). Voice relies
   on a typed bio (16/21).
6. One business per workspace is still not enforced for existing data: 4 workspaces hold 2-6 profiles and live
   follow-ups carry another business's offer or link.
7. The scorer is given almost no seller facts and fills the gaps with speculation (42% "likely"-style reasons,
   58% cite location). It needs the served industries and geos plus prospect company data, and an "unknown → not
   evidence" rule.
8. The `titleOnly` thin flag misses headline-quoted grounding (8 flagged vs 749 headline-only).
9. Research reads are not counted. `getProfile` and `listPosts` in targeting and engagement never call
   `recordAction`; only `warm_up` counts as `profile_view` (`linkedin-action.ts:256,381`). Scaling research
   without a budget would push uncounted visible profile views (`profileViewsPerDay: 40`, `constants.ts:38`).

### P2
10. `cleanWebsiteText` drops `<nav>`/`<footer>` (service lists). There is no re-scrape schedule and no diff.
11. Engagement keeps only the 280-char excerpt of the chosen post. The other 4 posts read are discarded.
12. `knowledge_documents` is used by 4/18 workspaces. Case studies scraped from the site could seed it.
13. `existingCustomers` is supported by Sage but never asked for on onboarding.

---

## Proposed design

### What Unipile already gives us (`packages/linkedin/src/unipile.ts`)
- In use: `GET /api/v1/users/{id}` (`getProfile`, :609), `GET /api/v1/users/{id}/posts` (`listPosts`, used by
  engagement), search, chats/messages, relations.
- Not used, and available per Unipile's docs (confirm parameter names against the current API reference before
  building):
  - `linkedin_sections` on the profile call (experience, education, skills, etc.).
  - `GET /api/v1/users/me`: the connected account's own profile.
  - `GET /api/v1/linkedin/company/{identifier}`: company page with description, industry, size, website and
    specialties.
  - The user posts endpoint, which we already call, applied to the rep's own id.
- All of these are reads through the rep's seat. A profile fetch registers a view, so each read must be budgeted
  and recorded (P1-9), but none needs a second "action" path (rule 1 covers sends).

### 1. "Scrape my website"
- **UI:**
  - Onboarding step 1: a button beside the Website field. It runs the scrape and shows a "What we found" card
    (services, prices, who you help, proof, tone, pages read and pages that failed) for the user to edit and
    confirm before Sage writes strategies.
  - The same button on `/app/profile/company`, on each agent's brand panel, and anywhere a website field exists
    (Add business, the CTA URL).
  - The button shows progress, the page count and a "could not read: JS-only site, paste text instead"
    fallback.
- **Worker job** `site-research` (new queue in `apps/worker/src/queues.ts`):
  1. `fetchVetted` the URL, then `robots.txt` and `sitemap.xml`, then same-origin links from the nav (keep the
     nav this time).
  2. Rank paths: services, solutions, pricing, plans, about, industries, case studies, testimonials, FAQ, contact,
     then the 3 newest blog posts.
  3. Read at most 25 pages, each through `fetchVetted`.
  4. Optional render fallback for JS sites behind a flag.
  5. Store the raw pages in a new `le.website_snapshots` table (workspace_id, business_profile_id, url, pages
     jsonb [{url,title,text,hash}], status, fetched_at).
  6. Re-run monthly or on demand, and show a diff.
- **Extraction** (structured LLM call → extend `BusinessProfileSchema`, all fields nullable for old rows):
  - `services[] {name, description, priceFrom?, unit?}`, `monetization`, `pricingModel`.
  - `industriesServed[]`, `rolesServed[]`, `companySizesServed[]`, `geographyServed[]`.
  - `caseStudies[] {client?, industry, problem, result, url}`, `testimonials[] {quote, who, url}`, `logos[]`.
  - `ctas[]` (booking links found), `faqs[]` → objections, `toneSamples[]` (3 verbatim sentences), `differentiators`.
  - Every fact carries `sourceUrl` so the UI can link it and the writers can cite it.
- **Approval:** confirming the card sets `business_profiles.approved_at` (currently 0/31). Sage strategies are
  generated from the approved, extracted facts, not from raw HTML. The raw snapshot is also handed to Sage.
- **Rep profile:** on LinkedIn connect, call `users/me` and the rep's own last 10 posts. Store them in
  `rep_profiles` (headline, about, experience, posts). Pre-fill `profiles.bio` (the user edits it) and keep
  3 post excerpts as voice samples for every writer. Fill `linkedin_accounts.profile_url`.

### 2. Per-prospect research dossier
- **New table** `le.prospect_research` (prospect_id PK, workspace_id, profile jsonb, posts jsonb [last 5 own, text,
  date, url], company jsonb, company_site jsonb {url, summary, services}, dossier jsonb, researched_at, cost,
  status). The company cache is keyed by LinkedIn company id across the workspace, so one company is read once.
- **When:** after the fit shortlist and **before note writing**, only for the people about to be invited in the
  next 1-2 days. Volume is bounded by the invite cap (about 20/day/account), which fits inside a counted research
  budget (`profile_views_today` incremented via `record_linkedin_action`, cap 40). Re-research at acceptance if
  the data is more than 14 days old (posts change).
- **Steps:**
  1. `getProfile` with sections.
  2. `listPosts` (reuse the engagement read: store all 5, not one excerpt).
  3. Company page.
  4. Company website (`fetchVetted`, homepage + /about, 6k chars).
  5. One distilling LLM call, `prospect.dossier`, that outputs:
     - what their company does and for whom;
     - their recent topics (from posts);
     - a role-change or hiring signal;
     - a `relevance` field: which of **our** services, case studies or industries matches them, and why;
     - 2-3 `hooks {text, source: 'post'|'about'|'experience'|'company'|'company_site', quote, url}`.
- **Fit rescoring:** score again with the dossier and the seller's `industriesServed`/`services`. Unknown is not
  evidence. Drop speculative "likely" reasons, using a schema field `evidence: quote[]`.

### 3. Messages must cite the dossier
- Every writer (note, first message, **per-prospect follow-ups**, reply) gets three inputs:
  1. the prospect dossier;
  2. the matched seller facts (one service, one proof point matching their industry, tone samples);
  3. a rule to use at least one non-headline hook.
- Output schema gains `citations[] {source, quote}`. **Code check:** each quote must be a substring of the
  dossier or the seller facts (extending today's `grounding`). If no citation comes from post, about, experience,
  company or site, the message is `thin`: it is rewritten once, then held for approval or falls back to the
  template. Fix `titleOnly` to treat the headline as a title.
- Follow-ups 2-3 become per-prospect LLM writes, stored on `campaign_prospects` like `first_message`. Write them
  from the dossier and the matched case study, keeping the 12-10 no-ask rule.
- Reply drafter: add `prospect: {headline, company, dossier.summary}` to `DraftInput`.
- Measure by citation source: store `citations` on `messages` and report accept and reply rates per source on the
  campaign screen. This lets the system learn which research pays off (ties to 12-10 item 15).

### Suggested order
1. Seller facts into the writers (cheap and immediate).
2. Pass `about` and the stored posts into the first message, and the prospect into the reply.
3. Fix `titleOnly`.
4. Build `site-research` and the "Scrape my website" card plus approval.
5. Build the `prospect_research` dossier with a counted view budget.
6. Per-prospect follow-ups and citation checks.
7. Rep `users/me` profile.
8. Clean up multi-business workspaces.
