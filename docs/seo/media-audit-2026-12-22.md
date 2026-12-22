# Media audit, norasdr.com, 2026-12-22

Read only: no page, registry or component was changed. Counts come from the live HTML of all 51 sitemap URLs (fetched 12-22, all 200), checked against `apps/web/src`. Impressions: GSC, 2026-11-22 to 12-19 (125 impressions, 1 click). Query rows are partial: Google hides rare queries.

## Totals

- **20 of 51 pages have zero content figures.** Without /privacy and /terms: 18. Those are seven guides (account-restricted, book-meetings, follow-up-after-connection, safest-tool, should-you-add-a-note, request-templates, cloud-vs-extension), six /alternatives pages, three hubs (/for, /guides, /alternatives), /security and /about.
- **50 of 51 pages have no raster image in the body.** Only the home page has any: 12 `<img>` drawn from 4 example portraits.
- **Missing alts: 0 `<img>` without an alt attribute.** Seven home images have an empty alt: four sit inside `aria-hidden` blocks, three do not (`components/home.tsx` lines 233, 738, 784) and sit beside the person's printed name. That is valid HTML for a decorative repeat, but it fails the rulebook's 10 to 125 characters read literally.
- The five home images with alt text are 25 to 31 characters. All 12 have width and height. The first has no `loading` attribute (so eager); the other 11 are lazy.
- **Every content figure has a figcaption, an aria-label or an SVG title.** One defect: both row labels on the best-time pacing chart end in a double period ("5:15 p.m..").
- **og:image: 51 of 51 are drawn cards, none is a real featured image.** 39 use `/og/article/...` (1200x630 PNG, 39 to 47 KB), 12 use `/og?title=` (1200x630 PNG, 135 to 155 KB). The rulebook asks for 1200x675 WebP at 80 KB or less, so no card matches the size and format, and the 12 title cards are also over the weight.

## How the figures are built (match these)

All are server components, no chart library, colors from the CSS tokens in `globals.css`. Numbers are imported or passed in, and each value is printed beside its mark. Most are HTML, which wraps on a phone; SVG is the exception.

| Component | File (`apps/web/src/components/`) | Draws |
|---|---|---|
| `WarmupRamp` | `diagrams.tsx` | SVG ramp, wide and narrow versions, numbers table in `<details>` |
| `PacingDayFigure`, `ZoneOverlap` | `seo/ga1-diagrams.tsx` | sends across a day; working hours by time zone |
| `CostBars`, `RateBars` | `seo/ga1-diagrams.tsx` | bars on one scale; `RateBars` adds a threshold |
| `RangeFigure` | `seo/ga1-diagrams.tsx` | low to high bands with a dot, axis fixed at 0 to 100% |
| `RewritePairs` | `seo/ga1-diagrams.tsx` | template note beside rewritten note |
| `DayTimeline` | `seo/ga2-day-timeline.tsx` | burst against spread day |
| `Gb1Timeline` | `seo/gb1-visuals.tsx` | vertical timeline, connector grows with the wait |
| `Gb1LengthBars` | `seo/gb1-visuals.tsx` | note length against two limits |
| `ProspectingGates` | `seo/gb2-funnel.tsx` | seven linked steps |
| `RampChart`, `RollingWindow` | `seo/gb2-ramp.tsx`, `seo/gb2-rolling.tsx` | working-day bars; rolling seven days |
| `Gc1RequestFlow` | `seo/gc1-request-flow.tsx` | question, cause and fix flow; `aria-label` is its alt |
| `AudStats`, `AudNote` | `seo/aud-blocks.tsx` | stat row; example note |

`PageDrawing` / `ArticleVisual` (`article-visual.tsx`) is the tilted card drawing beside the H1. It is `aria-hidden` and carries no data, so this audit counts it as decorative, never as a figure. `Gb1Pairs`, `Gb1Situations`, `Gb1Message` and `Scorecard` are styled text or tables, also not counted.

For a new HTML figure, "alt" means the `aria-label` on `<figure>`, as `Gc1RequestFlow` does.

## All pages

Figures = content `<figure>` blocks, plus the ramp SVG on /tools. SVG charts = `<svg role="img">` (the limits page has one chart in two widths). Decor = aria-hidden or header drawings. Words = visible text in `<main>`, including FAQ, tables and cards, so higher than article body alone. Updated = sitemap lastmod. Impr = GSC impressions and average position; blank means none.

| Page | Figures | SVG charts | Decor | Raster | Tables | og:image | Words | Updated | Impr (pos) |
|---|---|---|---|---|---|---|---|---|---|
| / | 4 | 1 | 1 | 12 | 1 | title, 153 KB | 1,811 | 2026-12-14 | 5 (7.8) |
| /how-it-works | 2 | 0 | 0 | 0 | 0 | title, 153 KB | 2,776 | 2026-12-17 |  |
| /linkedin-automation-limits | 1 | 2 | 0 | 0 | 3 | title, 153 KB | 2,439 | 2026-12-17 | 40 (91.2) |
| /pricing | 1 | 0 | 1 | 0 | 2 | title, 151 KB | 956 | 2026-12-14 | 18 (13.9) |
| /security | 0 | 0 | 0 | 0 | 0 | title, 149 KB | 435 | 2026-12-14 |  |
| /about | 0 | 0 | 0 | 0 | 0 | title, 153 KB | 455 | 2026-12-14 |  |
| /privacy | 0 | 0 | 0 | 0 | 0 | title, 135 KB | 2,466 | 2026-12-14 |  |
| /terms | 0 | 0 | 0 | 0 | 0 | title, 135 KB | 1,560 | 2026-10-13 |  |
| /for | 0 | 0 | 1 | 0 | 0 | title, 148 KB | 204 | 2026-12-14 |  |
| /guides | 0 | 0 | 1 | 0 | 0 | title, 154 KB | 952 | 2026-12-21 |  |
| /alternatives | 0 | 0 | 1 | 0 | 1 | title, 155 KB | 1,886 | 2026-12-14 |  |
| /tools | 1 | 1 | 1 | 0 | 0 | title, 150 KB | 138 | 2026-12-14 | 5 (70.2) |
| /guides/best-ai-sdr-for-linkedin | 1 | 0 | 1 | 0 | 2 | article, 43 KB | 4,123 | 2026-12-16 | 2 (15.5) |
| /guides/linkedin-account-restricted | 0 | 0 | 1 | 0 | 5 | article, 42 KB | 4,265 | 2026-12-21 | 1 (68.0) |
| /guides/book-meetings-from-linkedin | 0 | 0 | 1 | 0 | 3 | article, 43 KB | 4,687 | 2026-12-15 |  |
| /guides/linkedin-follow-up-after-connection | 0 | 0 | 1 | 0 | 1 | article, 41 KB | 2,171 | 2026-12-14 | 1 (11.0) |
| /guides/linkedin-prospecting | 1 | 0 | 1 | 0 | 2 | article, 41 KB | 4,763 | 2026-12-16 | 35 (84.9) |
| /guides/ideal-customer-profile-for-linkedin | 1 | 0 | 1 | 0 | 3 | article, 42 KB | 2,439 | 2026-12-14 |  |
| /guides/linkedin-prospecting-without-sales-navigator | 1 | 0 | 1 | 0 | 3 | article, 43 KB | 3,335 | 2026-12-16 |  |
| /guides/linkedin-connection-note-character-limit | 1 | 0 | 1 | 0 | 2 | article, 42 KB | 2,393 | 2026-12-15 |  |
| /guides/safest-linkedin-automation-tool | 0 | 0 | 1 | 0 | 2 | article, 43 KB | 2,984 | 2026-12-14 | 1 (2.0) |
| /guides/best-time-to-send-linkedin-connection-requests | 2 | 2 | 1 | 0 | 2 | article, 41 KB | 2,420 | 2026-12-14 | 4 (8.0) |
| /guides/ai-sdr-pricing | 1 | 0 | 1 | 0 | 5 | article, 43 KB | 3,607 | 2026-12-16 |  |
| /guides/withdraw-pending-linkedin-invitations | 1 | 0 | 1 | 0 | 2 | article, 42 KB | 2,981 | 2026-12-21 | 7 (47.0) |
| /guides/should-you-add-a-note-linkedin | 0 | 0 | 1 | 0 | 1 | article, 42 KB | 1,863 | 2026-12-14 |  |
| /guides/ai-personalized-linkedin-messages | 2 | 0 | 1 | 0 | 0 | article, 41 KB | 2,806 | 2026-12-14 |  |
| /guides/linkedin-acceptance-rate | 2 | 0 | 1 | 0 | 3 | article, 41 KB | 3,007 | 2026-12-15 |  |
| /guides/linkedin-follow-up-sequence | 1 | 0 | 1 | 0 | 1 | article, 39 KB | 2,272 | 2026-12-14 |  |
| /guides/is-linkedin-automation-legal | 1 | 0 | 1 | 0 | 0 | article, 43 KB | 3,087 | 2026-12-14 | 4 (7.0) |
| /guides/ai-sdr-vs-human-sdr | 1 | 0 | 1 | 0 | 2 | article, 42 KB | 2,929 | 2026-12-16 |  |
| /guides/is-linkedin-automation-safe | 1 | 0 | 1 | 0 | 2 | article, 43 KB | 3,207 | 2026-12-15 |  |
| /guides/linkedin-weekly-invitation-limit | 1 | 0 | 1 | 0 | 3 | article, 41 KB | 3,381 | 2026-12-21 |  |
| /guides/linkedin-connection-request-not-sending | 1 | 0 | 1 | 0 | 1 | article, 43 KB | 2,358 | 2026-12-21 |  |
| /guides/linkedin-warm-up-schedule | 1 | 0 | 1 | 0 | 1 | article, 42 KB | 2,725 | 2026-12-14 |  |
| /guides/linkedin-connection-request-templates | 0 | 0 | 1 | 0 | 1 | article, 42 KB | 4,007 | 2026-12-15 |  |
| /guides/cloud-vs-browser-extension-linkedin-automation | 0 | 0 | 1 | 0 | 3 | article, 44 KB | 2,214 | 2026-12-14 |  |
| /guides/linkedin-automation-tool-bans | 1 | 0 | 1 | 0 | 2 | article, 44 KB | 1,917 | 2026-12-14 | 3 (7.7) |
| /alternatives/artisan | 0 | 0 | 1 | 0 | 2 | article, 44 KB | 2,276 | 2026-12-14 |  |
| /alternatives/phantombuster | 0 | 0 | 1 | 0 | 2 | article, 46 KB | 2,300 | 2026-12-14 |  |
| /alternatives/heyreach | 0 | 0 | 1 | 0 | 2 | article, 44 KB | 2,317 | 2026-12-14 |  |
| /alternatives/waalaxy | 0 | 0 | 1 | 0 | 2 | article, 43 KB | 2,279 | 2026-12-14 |  |
| /alternatives/expandi | 0 | 0 | 1 | 0 | 3 | article, 46 KB | 2,268 | 2026-12-14 |  |
| /alternatives/dripify | 0 | 0 | 1 | 0 | 2 | article, 47 KB | 2,195 | 2026-12-14 |  |
| /tools/connection-note-checker | 2 | 0 | 0 | 0 | 1 | article, 40 KB | 1,382 | 2026-12-14 |  |
| /tools/linkedin-limit-calculator | 1 | 0 | 0 | 0 | 0 | article, 42 KB | 1,408 | 2026-12-14 |  |
| /for/small-business | 2 | 0 | 1 | 0 | 0 | article, 42 KB | 1,393 | 2026-12-14 |  |
| /for/agencies | 2 | 0 | 1 | 0 | 0 | article, 44 KB | 1,575 | 2026-12-14 |  |
| /for/consultants | 2 | 0 | 1 | 0 | 0 | article, 44 KB | 1,316 | 2026-12-14 |  |
| /for/b2b-saas | 2 | 0 | 1 | 0 | 0 | article, 41 KB | 1,465 | 2026-12-14 |  |
| /for/professional-services | 2 | 0 | 1 | 0 | 0 | article, 42 KB | 1,329 | 2026-12-14 |  |
| /free-linkedin-automation-tool | 1 | 0 | 1 | 0 | 1 | article, 42 KB | 1,832 | 2026-12-14 |  |

## The five pages to work on today

Order weighs position and impressions first, then missing media. No title, H1, meta or URL changes. New H2 or H3 headings below are additions; no page here meets the rulebook's ranked-page test (position 20 or better with 50+ impressions), so none needs the owner's sign-off for that reason. All still go through the section 2 agents.

### 1. /guides/withdraw-pending-linkedin-invitations

**Why:** 7 impressions, page position 47, but "withdrawing linkedin invitations" is at 20 and "withdraw linkedin request" at 24 (1 impression each). Closest non-brand queries to page one. The searches are how-to; the only figure is a timeline far down the page.

- **Figure:** the click path, two rows of four numbered steps. Desktop: My Network, Manage (or Show all), Sent, Withdraw then confirm. App: My Network, Invitations, Sent, Withdraw then confirm. Under both: "One at a time. LinkedIn has no bulk option."
- **Data:** the two ordered lists already under `#how-to`, from LinkedIn Help a568295 (December 2026). No new facts. Draw plain numbered chips, not a mock LinkedIn screen.
- **Build:** new small HTML component in the `Gc1RequestFlow` style; rows stack on a phone.
- **Where:** directly under the H2 `#how-to`, before the "On desktop" H3.
- **Alt (98):** `Steps to withdraw a LinkedIn invitation on desktop and in the app, from My Network to the Sent tab`
- **Body gap:** "unsend linkedin invite" (2 impressions, position 65.5), and the word "unsend" appears nowhere on the page. Add an H3 after the app steps on unsending an invitation just sent, for example to the wrong person: same route, possible any time before it is accepted, the person is not told, it cannot be undone, and you cannot re-invite them for up to three weeks. All five facts are already on the page.

### 2. /linkedin-automation-limits

**Why:** 40 impressions, the most on the site, position 91. The ramp chart shows only Nora's cap; nothing draws the comparison the queries ask for. Expect depth, not a quick ranking gain: the daily log puts the head-term gap down to authority.

- **Figure:** "Actions a day: the commonly cited range and Nora's cap", three rows on one scale of 0 to 150 a day.

| Row | Cited band | Nora | Constant |
|---|---|---|---|
| Connection requests | 20 to 25 | 10 rising to 35 | `PUBLIC_LIMITS.invitesPerDayStart`, `.invitesPerDayMax` |
| Messages | 50 to 100 | 50 | `PUBLIC_LIMITS.messagesPerDay` |
| Profile views | 80 to 150 | 40 | `LINKEDIN_LIMITS.profileViewsPerDay` |

- **Data:** cited bands are strings in `LIMIT_ROWS` today. Lift them into one numeric constant that feeds both the table and the figure. Leave the weekly numbers out: a different unit breaks the one-scale rule. Print a line under the chart: "The week binds first: never more than {invitesPerWeek} invitations in seven days." Say in the caption that the bands are commonly cited estimates, not LinkedIn figures.
- **Build:** the band and dot marks of `RangeFigure` with a configurable maximum (its axis is fixed at 100%).
- **Where:** first section, straight after the `LIMIT_ROWS` table.
- **Alt (110):** `Commonly cited daily ranges for LinkedIn requests, messages and profile views, with the cap Nora sets for each`
- **Body gap:** "does linkedin limit the number of connection requests" (94), "linkedin connections limit" (43, the best position on this page), "linkedin maximum connections per day" (97), "maximum linkedin connections" (98.5). Searchers mix up two limits. Add a short passage near the top that opens with "Yes" and separates them: requests you send (restricted, number not published, LinkedIn Help 4800) and connections you hold (`CONNECTION_CAP`, 30,000). Link down to the 30,000 section instead of repeating it.

### 3. /pricing

**Why:** 18 impressions, position 13.9; "nora pro" 10 impressions at 10.7, "how much does nora cost" 1 at 11. Nearest to page one with real volume. Caution: "nora pro" may be a search for another product called Nora, so clicks are not assured.

- **Figure:** "Who does each step on Nora Pro and Nora Autopilot", two lanes by six rows, marked Nora, You or Not included.

| Step | Pro | Autopilot |
|---|---|---|
| Personal note for every person | Nora | Nora |
| Follow-ups | Nora | Nora |
| Replies | Nora drafts, you approve | Nora sends |
| Meetings | You confirm | Nora books |
| Pricing questions | Not included | Nora answers |
| CRM sync | Not included | Nora |

- **Data:** `PLAN_FEATURES` in `lib/plans.ts`. Pick rows by label and read the values; do not type a second copy. No prices in the figure.
- **Build:** HTML grid using the page's `pr-` styles, word plus tint in each cell as `Scorecard` does.
- **Where:** after the plan cards, before the full comparison table, which stays.
- **Alt (98):** `Which steps Nora does and which you approve on the Pro and Autopilot plans, from first note to CRM`
- **Body gap:** no sentence on the page answers "how much does nora cost" or says what Nora Pro is; the price sits only in the card. Add one FAQ item giving both monthly and yearly prices from `PLANS`, and a short paragraph under the cards on what Nora Pro includes and who it suits. Interpolate every price: `team.test.ts` fails on a typed dollar figure.

### 4. /guides/linkedin-prospecting

**Why:** 35 impressions, position 84.9, second most on the site. It has the seven-gates figure, but that shows order only, with no timing. At about 4,760 words it needs a sharper answer more than length.

- **Figure:** "What happens to one prospect, from invitation to reply", vertical timeline.
  1. Day 0: invitation sent, inside the day's allowance (10 a day at first; `invitesPerDayStart`).
  2. They accept: noticed at the next hourly check.
  3. 20 to 90 minutes later, in working hours: first message, no pitch (`FOLLOW_MIN`, `FOLLOW_MAX`).
  4. They reply: an answer is drafted for you to approve.
  5. Day 14 with no answer: invitation withdrawn (`LINKEDIN_LIMITS.withdrawAfterDays`), tone `muted`, labelled as the other path so it does not read as following step 4.
- **Data:** all constants already imported on the page.
- **Build:** `Gb1Timeline` as is, plus an optional `aria-label`.
- **Where:** in Step 7 (`#follow-up`), after its first paragraph.
- **Alt (104):** `Timeline of one LinkedIn prospect: invitation, acceptance, first message, reply, or withdrawal at day 14`
- **Body gap:** "linkedin for sales prospecting" (6 impressions, 86.3), "how to use linkedin for sales prospecting" (2, 76.5), "linkedin prospecting best practices" (3, 81.3). The page explains the seven steps but never shows a working day. Add a short daily routine: answer replies, message new acceptances, check warm signals, open profiles, send the day's allowance spread out, withdraw what is past 14 days. Do not invent minutes per task. Trim repeated text to pay for it.
- **Fix in the same edit:** `#engage-first` says "Nora does not comment or like on your behalf". `PLAN_FEATURES` and /how-it-works say it likes and comments on prospects' posts; `packages/shared/src/tour.ts` describes this as people in live conversations. Correct the sentence against the code.

### 5. /guides/linkedin-follow-up-after-connection

**Why:** 1 impression at position 11 and zero content figures. A thin signal, chosen because it is the zero-figure guide closest to page one with an obvious chart to draw.

- **Figure:** "How long after they accept the first message arrives", two bands on one 0 to 48 hour scale. Nora: 20 minutes to 2 hours 30 minutes. Commonly advised: 24 to 48 hours.
- **Data:** low end `acceptFollowUpMinMs` (20 minutes). High end is up to 60 minutes for the hourly check plus `acceptFollowUpMaxMs` (90 minutes) = 150 minutes. The advised band is the "24 to 48 hours" already in `#how-soon` (October 2026). Caption: "Inside working hours. Someone who accepts at night is written to the next working morning."
- **Build:** the same configurable band figure as page 2, so one component serves both.
- **Where:** under the H3 `#window`, after its first paragraph.
- **Alt (110):** `First message after a LinkedIn acceptance: Nora writes within about 2.5 hours, common advice is 24 to 48 hours`
- **Body gap:** GSC shows no query for this page, so this rests on its focus query, "follow up message after linkedin connection accepted", not on query data. The page has eight situations, but none for someone who accepts weeks after the invitation. Add one to `Gb1Situations`: restate the original reason in one clause, since they will not remember the note, then ask one question.

## Not chosen, and why

- **/guides/linkedin-account-restricted:** no content figure and five tables, but 1 impression at position 68, edited 12-21. Next in line; a notice-to-action flow with `Gc1RequestFlow` fits.
- **/guides/safest-linkedin-automation-tool:** position 2 on 1 impression. No figure, but its scorecard does that job.
- **best-time (8.0), is-linkedin-automation-legal (7.0), tool-bans (7.7):** 3 to 4 impressions each and already have figures. Leave stable.
- **/tools:** 138 words, "get linkedin connections free" at 87. A hub text problem, not a media one.

## Site-wide, later

1. Real featured images: 1200x675 WebP, 80 KB or less. Start with the 12 title cards at 135 to 155 KB.
2. The six /alternatives pages have no content figure. One shared component with different data per page would cover them.
3. Fix the double period in the `PacingDayFigure` labels.
