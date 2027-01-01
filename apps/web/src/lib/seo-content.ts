/**
 * Every search-facing page beyond the core six, in one list.
 *
 * The sitemap, the hubs (/guides, /alternatives, /tools), the footer's
 * Resources column, llms.txt and each article's "Read next" all read from
 * here. A page that exists but is missing from this list is invisible to all
 * of them at once, which is the failure worth designing against: an article
 * nobody links to and no crawler is told about ranks for nothing.
 *
 * `updated` is written by hand when the page's content changes, for the same
 * reason as `PAGES` in site.ts: a sitemap that claims every page changed on
 * every deploy teaches crawlers to ignore it.
 */
export type ContentKind = "guide" | "alternative" | "tool" | "audience" | "landing";

export interface ContentPage {
  path: string;
  kind: ContentKind;
  /** The <title> and the H1. Written for the query, then for the reader. */
  title: string;
  /** The meta description and the hub card text. 150 characters or so. */
  description: string;
  /** The search phrase the page is built around, for whoever edits it next. */
  query: string;
  published: string;
  updated: string;
  /** Paths of the pages this one should send readers to next. */
  related: readonly string[];
  /**
   * Which of Nora's four teammates the subject belongs to (lib/team.ts):
   * strategy and choosing tools to Sage, finding people to Scout, writing to
   * Quinn, sending, limits, replies and meetings to Reese. Shown as the
   * article's byline and colour; the structured-data author stays the
   * organisation, because a teammate is a part of the product, not a person.
   */
  owner: TeamKey;
}

export type TeamKey = "sage" | "scout" | "quinn" | "reese";

const D = "2026-10-12";

export const CONTENT: readonly ContentPage[] = [
  {
    path: "/guides/best-ai-sdr-for-linkedin",
    kind: "guide",
    title: "Best AI SDR tools for LinkedIn in 2026: how to choose",
    description: "The best AI SDR tools for LinkedIn: what an AI SDR should do, seven safety questions to ask, what each type costs, and which kind suits which team.",
    query: "best ai sdr tools",
    published: D,
    updated: "2026-12-16",
    related: ["/guides/safest-linkedin-automation-tool", "/guides/ai-sdr-pricing", "/guides/ai-sdr-vs-human-sdr", "/guides/cloud-vs-browser-extension-linkedin-automation"],
    owner: "sage",
  },
  {
    path: "/guides/linkedin-account-restricted",
    kind: "guide",
    title: "LinkedIn account restricted? How to fix it and restart",
    description: "Restricted on LinkedIn? Identify the notice you got, what to do in the first 48 hours, how long each type lasts, and how to restart at a safe pace.",
    query: "linkedin account restricted",
    published: D,
    updated: "2026-12-21",
    related: ["/guides/is-linkedin-automation-safe", "/guides/linkedin-warm-up-schedule", "/guides/linkedin-weekly-invitation-limit", "/guides/withdraw-pending-linkedin-invitations"],
    owner: "reese",
  },
  {
    path: "/guides/book-meetings-from-linkedin",
    kind: "guide",
    title: "How to book meetings from LinkedIn: reply to calendar",
    description: "Turn a LinkedIn reply into a booked meeting: when to ask, offering real times instead of 'a quick call', where a booking link belongs, and handling a no.",
    query: "how to book meetings from linkedin",
    published: D,
    updated: "2026-12-15",
    related: ["/guides/linkedin-follow-up-after-connection", "/guides/linkedin-follow-up-sequence", "/how-it-works", "/guides/linkedin-connection-request-templates"],
    owner: "reese",
  },
  {
    path: "/guides/linkedin-follow-up-after-connection",
    kind: "guide",
    title: "Follow-up message after a LinkedIn connection is accepted",
    description: "What to send after someone accepts your LinkedIn request: within a few hours, no pitch, continuing the thread your note started. With examples.",
    query: "follow up message after linkedin connection accepted",
    published: D,
    updated: "2026-12-14",
    related: ["/guides/book-meetings-from-linkedin", "/guides/linkedin-follow-up-sequence", "/guides/linkedin-connection-request-templates", "/how-it-works"],
    owner: "quinn",
  },
  {
    path: "/guides/linkedin-prospecting",
    kind: "guide",
    title: "LinkedIn prospecting in 2026: a safe step-by-step system",
    description: "LinkedIn prospecting step by step: define who buys, search on your tier, check every profile, write one note per person, pace sends, never contact twice.",
    query: "linkedin prospecting",
    published: D,
    updated: "2027-01-01",
    related: ["/guides/ideal-customer-profile-for-linkedin", "/guides/linkedin-prospecting-without-sales-navigator", "/guides/linkedin-connection-request-templates", "/linkedin-automation-limits"],
    owner: "scout",
  },
  {
    path: "/guides/ideal-customer-profile-for-linkedin",
    kind: "guide",
    title: "Ideal customer profile for LinkedIn outreach (+ template)",
    description: "Build an ideal customer profile for LinkedIn that finds buyers, not competitors: the two fields most templates miss, and how to turn it into a search.",
    query: "ideal customer profile for linkedin outreach",
    published: D,
    updated: "2026-12-24",
    related: ["/guides/linkedin-prospecting", "/guides/linkedin-prospecting-without-sales-navigator", "/guides/linkedin-acceptance-rate", "/how-it-works"],
    owner: "sage",
  },
  {
    path: "/guides/linkedin-prospecting-without-sales-navigator",
    kind: "guide",
    title: "LinkedIn prospecting without Sales Navigator: what you lose",
    description: "Free LinkedIn search vs Sales Navigator: the filters you lose, the commercial use limit, boolean traps that return nobody, and when the seat is worth it.",
    query: "linkedin prospecting without sales navigator",
    published: D,
    updated: "2027-01-01",
    related: ["/guides/linkedin-prospecting", "/guides/ideal-customer-profile-for-linkedin", "/linkedin-automation-limits", "/guides/linkedin-weekly-invitation-limit"],
    owner: "scout",
  },
  {
    path: "/guides/linkedin-connection-note-character-limit",
    kind: "guide",
    title: "LinkedIn connection note character limit: 200 or 300?",
    description: "Is the LinkedIn connection note limit 200 or 300 characters? Why the numbers disagree, what happens when you go over, and why under 200 is safest.",
    query: "linkedin connection note character limit",
    published: D,
    updated: "2026-12-31",
    related: ["/tools/connection-note-checker", "/guides/linkedin-connection-request-templates", "/guides/should-you-add-a-note-linkedin", "/linkedin-automation-limits"],
    owner: "quinn",
  },
  {
    path: "/guides/safest-linkedin-automation-tool",
    kind: "guide",
    title: "Safest LinkedIn automation tool: 8 checks before you pick",
    description: "Every 'safest tool' list ranks its author first. Eight checks you can run on any LinkedIn automation tool, and a table of what each one publishes.",
    query: "safest linkedin automation tool",
    published: D,
    updated: "2026-12-14",
    related: ["/guides/is-linkedin-automation-safe", "/guides/cloud-vs-browser-extension-linkedin-automation", "/linkedin-automation-limits", "/alternatives"],
    owner: "sage",
  },
  {
    path: "/guides/best-time-to-send-linkedin-connection-requests",
    kind: "guide",
    title: "Best time to send LinkedIn connection requests, and pace",
    description: "The best time to send LinkedIn connection requests is spread across their working day, not one slot. How to pace a day's allowance and set delays.",
    query: "best time to send linkedin connection requests",
    published: D,
    updated: "2026-12-14",
    related: ["/guides/is-linkedin-automation-safe", "/linkedin-automation-limits", "/guides/linkedin-warm-up-schedule", "/how-it-works"],
    owner: "reese",
  },
  {
    path: "/guides/ai-sdr-pricing",
    kind: "guide",
    title: "AI SDR pricing in 2026 vs the cost of hiring an SDR",
    description: "What AI SDRs cost in 2026 by type of tool, what a human or outsourced SDR really costs, the hidden costs both carry, and where to start free.",
    query: "ai sdr pricing",
    published: D,
    updated: "2026-12-23",
    related: ["/pricing", "/guides/ai-sdr-vs-human-sdr", "/alternatives", "/guides/best-ai-sdr-for-linkedin"],
    owner: "sage",
  },
  {
    path: "/guides/withdraw-pending-linkedin-invitations",
    kind: "guide",
    title: "Withdraw pending LinkedIn invitations: when and why",
    description: "When to withdraw pending LinkedIn invitations, what it does not do to your weekly limit, the three-week resend lockout, and a safe housekeeping rule.",
    query: "withdraw pending linkedin invitations",
    published: D,
    updated: "2026-12-22",
    related: ["/guides/linkedin-weekly-invitation-limit", "/linkedin-automation-limits", "/guides/linkedin-account-restricted", "/guides/linkedin-acceptance-rate"],
    owner: "reese",
  },
  {
    path: "/guides/should-you-add-a-note-linkedin",
    kind: "guide",
    title: "Should you add a note to a LinkedIn connection request?",
    description: "A specific note beats no note, and no note beats a generic one. When to add a note to a LinkedIn connection request, and mistakes that cost acceptances.",
    query: "should i add a note to linkedin connection request",
    published: D,
    updated: "2026-12-14",
    related: ["/guides/linkedin-connection-request-templates", "/guides/linkedin-connection-note-character-limit", "/guides/linkedin-acceptance-rate", "/tools/connection-note-checker"],
    owner: "quinn",
  },
  {
    path: "/guides/ai-personalized-linkedin-messages",
    kind: "guide",
    title: "AI personalized LinkedIn messages you can actually check",
    description: "How AI can write each LinkedIn note from the person's own profile, how to check it is personal and not a template, and the guardrails that keep it safe.",
    query: "ai personalized linkedin messages",
    published: D,
    updated: "2026-12-23",
    related: ["/guides/linkedin-connection-request-templates", "/guides/linkedin-acceptance-rate", "/how-it-works", "/tools/connection-note-checker"],
    owner: "quinn",
  },
  {
    path: "/guides/linkedin-acceptance-rate",
    kind: "guide",
    title: "LinkedIn connection acceptance rate: benchmarks and fixes",
    description: "What a good LinkedIn acceptance rate is, how to read yours on small numbers, why a low rate is also a restriction risk, and how to test angles properly.",
    query: "linkedin connection acceptance rate",
    published: D,
    updated: "2026-12-30",
    related: ["/guides/linkedin-connection-request-templates", "/guides/ideal-customer-profile-for-linkedin", "/linkedin-automation-limits", "/guides/is-linkedin-automation-safe"],
    owner: "quinn",
  },
  {
    path: "/guides/linkedin-reply-rate",
    kind: "guide",
    title: "LinkedIn reply rate in 2026: what's good and how to raise it",
    description: "What a good LinkedIn reply rate is in 2026, why published benchmarks run from 7% to 22%, how to measure your own, and what to fix first when it is low.",
    query: "linkedin reply rate",
    published: "2026-12-25",
    updated: "2026-12-30",
    related: ["/guides/linkedin-acceptance-rate", "/guides/linkedin-follow-up-after-connection", "/guides/linkedin-follow-up-sequence", "/guides/book-meetings-from-linkedin"],
    owner: "quinn",
  },
  {
    path: "/guides/track-job-changes-on-linkedin",
    kind: "guide",
    title: "How to track job changes on LinkedIn: free and paid ways",
    description: "How to track job changes on LinkedIn with the Catch up tab, a past company search, a free watch list or Sales Navigator, and who each one misses.",
    query: "how to track job changes on linkedin",
    published: "2027-01-01",
    updated: "2027-01-01",
    related: ["/guides/export-linkedin-connections", "/guides/linkedin-follow-up-after-connection", "/guides/linkedin-prospecting-without-sales-navigator", "/guides/linkedin-outreach-tracker"],
    owner: "scout",
  },
  {
    path: "/guides/linkedin-message-requests",
    kind: "guide",
    title: "LinkedIn message requests: how to find and answer them",
    description: "Where LinkedIn message requests are on desktop and in the app, what happens when you accept or decline one, and where to look if one has disappeared.",
    query: "linkedin message requests",
    published: "2026-12-31",
    updated: "2026-12-31",
    related: ["/guides/message-someone-on-linkedin-without-connecting", "/guides/linkedin-connection-request-templates", "/guides/linkedin-reply-rate", "/guides/linkedin-weekly-invitation-limit"],
    owner: "sage",
  },
  {
    path: "/guides/linkedin-ssi-score-discontinued",
    kind: "guide",
    title: "LinkedIn SSI score discontinued: what to track instead",
    description: "LinkedIn's SSI score was discontinued in September 2026 for accounts without Sales Navigator. See who still has it and four numbers to track instead.",
    query: "linkedin ssi score discontinued",
    published: "2026-12-30",
    updated: "2026-12-30",
    related: ["/guides/linkedin-acceptance-rate", "/guides/linkedin-reply-rate", "/guides/linkedin-outreach-tracker", "/guides/linkedin-weekly-invitation-limit"],
    owner: "reese",
  },
  {
    path: "/guides/export-linkedin-connections",
    kind: "guide",
    title: "How to export LinkedIn connections to Excel or CSV",
    description: "How to export LinkedIn connections to CSV or Excel, what the file still holds since December 20, 2026, and how to sort it without job titles.",
    query: "export linkedin connections",
    published: "2026-12-29",
    updated: "2027-01-01",
    related: ["/guides/linkedin-outreach-tracker", "/guides/linkedin-follow-up-after-connection", "/guides/linkedin-prospecting-without-sales-navigator", "/guides/linkedin-boolean-search"],
    owner: "scout",
  },
  {
    path: "/guides/linkedin-outreach-tracker",
    kind: "guide",
    title: "LinkedIn outreach tracker template (Google Sheets + Excel)",
    description: "Free LinkedIn outreach tracker template for Google Sheets and Excel: 16 columns, formulas that show who to message today, and weekly acceptance rates.",
    query: "linkedin outreach tracker template",
    published: "2026-12-28",
    updated: "2026-12-28",
    related: ["/guides/linkedin-follow-up-sequence", "/guides/linkedin-reply-rate", "/guides/withdraw-pending-linkedin-invitations", "/guides/linkedin-prospecting"],
    owner: "quinn",
  },
  {
    path: "/guides/linkedin-follow-up-sequence",
    kind: "guide",
    title: "LinkedIn follow-up sequence: timing, count, when to stop",
    description: "A LinkedIn follow-up sequence that reads as a conversation: how long to wait, how many follow-ups, when to stop, and why a second campaign backfires.",
    query: "linkedin follow up sequence",
    published: D,
    updated: "2026-12-28",
    related: ["/guides/book-meetings-from-linkedin", "/guides/linkedin-follow-up-after-connection", "/guides/is-linkedin-automation-legal", "/how-it-works"],
    owner: "quinn",
  },
  {
    path: "/guides/is-linkedin-automation-legal",
    kind: "guide",
    title: "Is LinkedIn automation illegal? Terms, law and GDPR",
    description: "Illegal, or only against the terms? What LinkedIn's section 8.2 says, what hiQ v LinkedIn decided, and how GDPR applies to B2B outreach. Not legal advice.",
    query: "is linkedin automation illegal",
    published: D,
    updated: "2026-12-29",
    related: ["/guides/is-linkedin-automation-safe", "/security", "/guides/linkedin-follow-up-sequence", "/how-it-works"],
    owner: "reese",
  },
  {
    path: "/guides/ai-sdr-vs-human-sdr",
    kind: "guide",
    title: "AI SDR vs human SDR vs agency: cost, ramp and risk compared",
    description: "AI SDR, human SDR or outsourced agency? Cost, ramp time, quality and risk compared, and why the best setup keeps a human approving the work.",
    query: "ai sdr vs human sdr",
    published: D,
    updated: "2026-12-16",
    related: ["/guides/ai-sdr-pricing", "/guides/best-ai-sdr-for-linkedin", "/how-it-works", "/for/small-business"],
    owner: "sage",
  },
  {
    path: "/guides/is-linkedin-automation-safe",
    kind: "guide",
    title: "Is LinkedIn automation safe? What gets accounts restricted",
    description: "No tool is risk-free and LinkedIn's terms prohibit automation. What LinkedIn can see, which patterns get accounts restricted, and what keeps one working.",
    query: "is linkedin automation safe",
    published: D,
    updated: "2026-12-23",
    related: ["/linkedin-automation-limits", "/guides/linkedin-account-restricted", "/guides/cloud-vs-browser-extension-linkedin-automation", "/guides/is-linkedin-automation-legal"],
    owner: "reese",
  },
  {
    path: "/guides/linkedin-weekly-invitation-limit",
    kind: "guide",
    title: "LinkedIn weekly invitation limit in 2026: reset and recovery",
    description: "How LinkedIn's weekly invitation limit works, when it resets, what to do when you hit it, and why bypass tricks put the account at more risk.",
    query: "linkedin weekly invitation limit",
    published: D,
    updated: "2026-12-31",
    related: ["/linkedin-automation-limits", "/tools/linkedin-limit-calculator", "/guides/linkedin-warm-up-schedule", "/guides/withdraw-pending-linkedin-invitations"],
    owner: "reese",
  },
  {
    path: "/guides/linkedin-connection-request-not-sending",
    kind: "guide",
    title: "LinkedIn connection request not sending? 9 causes and fixes",
    description: "LinkedIn connection request not sending? Match what you see to one of 9 causes, from the weekly limit to a spent note allowance, then apply its fix.",
    query: "linkedin connection request not sending",
    published: "2026-12-21",
    updated: "2026-12-21",
    related: ["/guides/linkedin-weekly-invitation-limit", "/guides/withdraw-pending-linkedin-invitations", "/guides/linkedin-account-restricted", "/linkedin-automation-limits"],
    owner: "reese",
  },
  {
    path: "/guides/message-someone-on-linkedin-without-connecting",
    kind: "guide",
    title: "How to message someone on LinkedIn without connecting",
    description: "Learn how to message someone on LinkedIn without connecting: note, Open Profile, group, coworker and InMail routes, what each costs, and who can use it.",
    query: "how to message someone on linkedin without connecting",
    published: "2026-12-22",
    updated: "2026-12-31",
    related: ["/guides/linkedin-connection-request-templates", "/guides/linkedin-connection-note-character-limit", "/guides/should-you-add-a-note-linkedin", "/guides/linkedin-follow-up-after-connection"],
    owner: "quinn",
  },
  {
    path: "/guides/automate-linkedin-outreach-with-ai",
    kind: "guide",
    title: "How to automate LinkedIn outreach with AI, step by step",
    description: "Learn how to automate LinkedIn outreach with AI: which steps to hand over, what Claude, MCP and n8n can do, a prompt to copy, and LinkedIn's own rules.",
    query: "automate linkedin outreach with ai",
    published: "2026-12-23",
    updated: "2026-12-28",
    related: ["/guides/ai-personalized-linkedin-messages", "/guides/safest-linkedin-automation-tool", "/guides/best-ai-sdr-for-linkedin", "/guides/cloud-vs-browser-extension-linkedin-automation"],
    owner: "scout",
  },
  {
    path: "/guides/linkedin-boolean-search",
    kind: "guide",
    title: "LinkedIn Boolean search for sales: operators and examples",
    description: "LinkedIn Boolean search for sales: the five operators, the order LinkedIn reads them in, eight strings to copy, and how to fix one that finds nobody.",
    query: "linkedin boolean search",
    published: "2026-12-24",
    updated: "2026-12-24",
    related: ["/guides/linkedin-prospecting-without-sales-navigator", "/guides/ideal-customer-profile-for-linkedin", "/guides/linkedin-prospecting", "/guides/message-someone-on-linkedin-without-connecting"],
    owner: "scout",
  },
  {
    path: "/guides/linkedin-warm-up-schedule",
    kind: "guide",
    title: "How to warm up a LinkedIn account: week-by-week schedule",
    description: "A week-by-week warm-up schedule for a new or quiet LinkedIn account, from 10 invitations a day, and why the ramp starts at your first send.",
    query: "how to warm up linkedin account",
    published: D,
    updated: "2026-12-14",
    related: ["/tools/linkedin-limit-calculator", "/guides/linkedin-weekly-invitation-limit", "/guides/is-linkedin-automation-safe", "/linkedin-automation-limits"],
    owner: "reese",
  },
  {
    path: "/guides/linkedin-connection-request-templates",
    kind: "guide",
    title: "LinkedIn connection request templates under 200 characters",
    description: "LinkedIn connection request templates by situation, each under 200 characters, annotated with the detail it uses, and the rules that get a note accepted.",
    query: "linkedin connection request templates",
    published: D,
    updated: "2026-12-15",
    related: ["/tools/connection-note-checker", "/guides/linkedin-connection-note-character-limit", "/guides/should-you-add-a-note-linkedin", "/guides/ai-personalized-linkedin-messages"],
    owner: "quinn",
  },
  {
    path: "/guides/cloud-vs-browser-extension-linkedin-automation",
    kind: "guide",
    title: "Cloud vs Chrome extension LinkedIn automation: safer?",
    description: "How cloud and Chrome-extension LinkedIn tools differ in detection risk, reliability and control, and why pacing and caps matter more than either.",
    query: "cloud vs chrome extension linkedin automation",
    published: D,
    updated: "2026-12-14",
    related: ["/guides/is-linkedin-automation-safe", "/guides/safest-linkedin-automation-tool", "/guides/best-ai-sdr-for-linkedin", "/security"],
    owner: "sage",
  },
  {
    path: "/guides/linkedin-automation-tool-bans",
    kind: "guide",
    title: "LinkedIn automation tool bans in 2026: what happened",
    description: "What is known about LinkedIn's March 2026 action against an automation tool, what is not, the earlier precedents, and what it means for your account.",
    query: "linkedin automation tool ban",
    published: D,
    updated: "2026-12-30",
    related: ["/guides/is-linkedin-automation-safe", "/guides/safest-linkedin-automation-tool", "/guides/cloud-vs-browser-extension-linkedin-automation", "/linkedin-automation-limits"],
    owner: "reese",
  },
  {
    path: "/alternatives/artisan",
    kind: "alternative",
    title: "Artisan AI alternatives: an AI SDR built for LinkedIn",
    description: "Artisan and 11x are email-first AI SDRs on contracts. If your buyers answer on LinkedIn, here is a human-approved alternative you can try free for 14 days.",
    query: "artisan ai alternatives",
    published: D,
    updated: "2026-12-14",
    related: ["/alternatives", "/guides/ai-sdr-pricing", "/guides/best-ai-sdr-for-linkedin", "/pricing"],
    owner: "sage",
  },
  {
    path: "/alternatives/phantombuster",
    kind: "alternative",
    title: "PhantomBuster alternatives for outreach, not scraping",
    description: "PhantomBuster is built for scraping and workflows. If you need paced LinkedIn outreach with personal notes and booked meetings, see how Nora compares.",
    query: "phantombuster alternatives",
    published: D,
    updated: "2026-12-23",
    related: ["/alternatives", "/guides/is-linkedin-automation-legal", "/guides/cloud-vs-browser-extension-linkedin-automation", "/how-it-works"],
    owner: "sage",
  },
  {
    path: "/alternatives/heyreach",
    kind: "alternative",
    title: "HeyReach alternatives for a single rep on their own profile",
    description: "HeyReach suits agencies running many senders. If you are one rep who wants personal notes, human approval and published caps, here is how Nora compares.",
    query: "heyreach alternatives",
    published: D,
    updated: "2026-12-14",
    related: ["/guides/linkedin-automation-tool-bans", "/alternatives", "/linkedin-automation-limits", "/for/agencies"],
    owner: "sage",
  },
  {
    path: "/alternatives/waalaxy",
    kind: "alternative",
    title: "Waalaxy alternatives: a note for every person, free to try",
    description: "Nora vs Waalaxy: a 14-day free trial, a note written for each person instead of a template, reply handling, meeting booking and how each tool paces.",
    query: "waalaxy alternatives",
    published: D,
    updated: "2026-12-14",
    related: ["/free-linkedin-automation-tool", "/alternatives", "/guides/linkedin-connection-request-templates", "/guides/cloud-vs-browser-extension-linkedin-automation"],
    owner: "sage",
  },
  {
    path: "/alternatives/expandi",
    kind: "alternative",
    title: "Expandi alternatives: an AI SDR that writes and books",
    description: "Comparing Nora with Expandi: who each suits, how limits and warm-up work, and where an AI SDR that answers replies and books meetings changes the job.",
    query: "expandi alternatives",
    published: D,
    updated: "2026-12-14",
    related: ["/alternatives", "/guides/linkedin-warm-up-schedule", "/how-it-works", "/guides/linkedin-weekly-invitation-limit"],
    owner: "sage",
  },
  {
    path: "/alternatives/dripify",
    kind: "alternative",
    title: "Dripify alternatives: personal notes and human approval",
    description: "Comparing Nora with Dripify: template sequences versus an AI SDR, how each handles limits, and what you approve before anything reaches a real person.",
    query: "dripify alternatives",
    published: D,
    updated: "2026-12-23",
    related: ["/alternatives", "/guides/best-ai-sdr-for-linkedin", "/pricing", "/guides/ai-personalized-linkedin-messages"],
    owner: "sage",
  },
  {
    path: "/tools/connection-note-checker",
    kind: "tool",
    title: "LinkedIn connection note checker: length, links and pitch",
    description: "Paste a LinkedIn connection note and check it against the character limit, links and the pitch patterns that get invitations ignored. Free, nothing stored.",
    query: "linkedin connection note checker",
    published: D,
    updated: "2026-12-14",
    related: ["/guides/linkedin-connection-request-templates", "/guides/linkedin-connection-note-character-limit", "/tools/linkedin-limit-calculator", "/tools"],
    owner: "quinn",
  },
  {
    path: "/tools/linkedin-limit-calculator",
    kind: "tool",
    title: "LinkedIn connection limit calculator: safe daily and weekly",
    description: "Work out how many connection requests your LinkedIn account can safely send today, and when its rolling seven-day limit frees up. Free, nothing stored.",
    query: "linkedin connection limit calculator",
    published: D,
    updated: "2026-12-14",
    related: ["/guides/linkedin-weekly-invitation-limit", "/guides/linkedin-warm-up-schedule", "/linkedin-automation-limits", "/tools"],
    owner: "reese",
  },
  {
    path: "/for/small-business",
    kind: "audience",
    title: "LinkedIn lead generation for small business, no sales team",
    description: "LinkedIn lead generation with no sales team: find buyers, send each a personal note and book calls with an AI SDR, free for 14 days, inside safe limits.",
    query: "linkedin lead generation for small business",
    published: D,
    updated: "2026-12-14",
    related: ["/free-linkedin-automation-tool", "/how-it-works", "/guides/ai-sdr-vs-human-sdr", "/guides/linkedin-prospecting-without-sales-navigator"],
    owner: "scout",
  },
  {
    path: "/for/agencies",
    kind: "audience",
    title: "LinkedIn lead generation for agencies, without the risk",
    description: "How agencies win clients on LinkedIn with an AI SDR: personal notes, human approval, and caps that protect the founder's account doing the sending.",
    query: "linkedin lead generation for agencies",
    published: D,
    updated: "2026-12-14",
    related: ["/how-it-works", "/guides/is-linkedin-automation-safe", "/guides/safest-linkedin-automation-tool", "/guides/linkedin-prospecting"],
    owner: "scout",
  },
  {
    path: "/for/consultants",
    kind: "audience",
    title: "LinkedIn lead generation for consultants and coaches",
    description: "Find the clients who have the problem you solve, write each a note in your voice, and book calls from LinkedIn at a pace that keeps your profile safe.",
    query: "linkedin lead generation for consultants",
    published: D,
    updated: "2026-12-14",
    related: ["/how-it-works", "/guides/linkedin-connection-request-templates", "/free-linkedin-automation-tool", "/guides/book-meetings-from-linkedin"],
    owner: "scout",
  },
  {
    path: "/for/b2b-saas",
    kind: "audience",
    title: "LinkedIn outreach for SaaS founders: founder-led outbound",
    description: "Founder-led outbound on LinkedIn without a sales hire: customer profiles from your website, one note per buyer, replies answered and demos booked.",
    query: "linkedin outreach for saas founders",
    published: D,
    updated: "2026-12-14",
    related: ["/guides/best-ai-sdr-for-linkedin", "/how-it-works", "/guides/ideal-customer-profile-for-linkedin", "/guides/ai-sdr-vs-human-sdr"],
    owner: "scout",
  },
  {
    path: "/for/professional-services",
    kind: "audience",
    title: "LinkedIn lead generation for professional services firms",
    description: "For accountants, financial advisers and IT providers: reach decision makers on LinkedIn personally, with approval before send and no repeat contact.",
    query: "linkedin lead generation for professional services",
    published: D,
    updated: "2026-12-14",
    related: ["/how-it-works", "/security", "/guides/is-linkedin-automation-safe", "/guides/is-linkedin-automation-legal"],
    owner: "scout",
  },
  {
    path: "/free-linkedin-automation-tool",
    kind: "landing",
    title: "Free LinkedIn automation tool: try a full AI SDR for 14 days",
    description: "Try Nora free for 14 days with no card. It finds buyers, writes each a personal note, follows up and books meetings on LinkedIn inside safe limits.",
    query: "free linkedin automation tool",
    published: D,
    updated: "2026-12-14",
    related: ["/pricing", "/alternatives", "/how-it-works", "/linkedin-automation-limits"],
    owner: "sage",
  },
] as const;

/** The hub pages, which list the content above by kind. */
export const HUBS = [
  { path: "/for", kind: "audience", title: "LinkedIn lead generation by business type", description: "How agencies, consultants, SaaS founders, professional firms and small businesses use Nora to book meetings on LinkedIn without risking the account." },
  { path: "/guides", kind: "guide", title: "LinkedIn outreach guides: limits, notes and prospecting", description: "Guides to LinkedIn outreach, from the rules Nora enforces: limits and safety, connection notes, follow-ups, prospecting and choosing a tool." },
  { path: "/alternatives", kind: "alternative", title: "LinkedIn automation tools compared on safety and price", description: "LinkedIn automation tools compared on what they publish about caps, warm-up, pacing and do-not-contact rules, with dated prices. Who each tool suits." },
  { path: "/tools", kind: "tool", title: "Free LinkedIn outreach tools: limits and note checker", description: "Free calculators and checkers built on the same rules Nora runs: a safe connection-limit calculator and a connection note checker. Nothing stored." },
] as const satisfies ReadonlyArray<{ path: string; kind: ContentKind; title: string; description: string }>;

export function contentOfKind(kind: ContentKind): ContentPage[] {
  return CONTENT.filter((page) => page.kind === kind);
}

export function contentAt(path: string): ContentPage {
  const page = CONTENT.find((p) => p.path === path);
  if (!page) throw new Error(`${path} is not in CONTENT; add it before building the page`);
  return page;
}

/** Title and description for any path the site links to, for "Read next" cards. */
export function linkCard(path: string): { path: string; title: string; description: string } | null {
  const page = CONTENT.find((p) => p.path === path) ?? HUBS.find((h) => h.path === path);
  if (page) return { path: page.path, title: page.title, description: page.description };
  const core: Record<string, { title: string; description: string }> = {
    "/how-it-works": { title: "How an AI SDR for LinkedIn works", description: "Three decisions are yours. The rest runs on its own, inside your limits." },
    "/linkedin-automation-limits": { title: "LinkedIn connection request limits in 2026", description: "Daily and weekly limits, acceptance rate, and the signs before a restriction." },
    "/pricing": { title: "Pricing", description: "A 14-day free trial with no card, then Nora Pro or Nora Autopilot." },
    "/security": { title: "Security and data", description: "Where your data sits and who can reach it." },
  };
  return core[path] ? { path, ...core[path] } : null;
}

/**
 * How /guides groups its articles: the topic clusters from the keyword plan
 * (docs/seo/seo-plan.json), pillar first. Twenty-four identical cards in one
 * grid gave a reader no way in.
 */
export const GUIDE_GROUPS: ReadonlyArray<{ name: string; paths: readonly string[] }> = [
  {
    "name": "Prospecting and targeting",
    "paths": [
      "/guides/linkedin-prospecting",
      "/guides/ideal-customer-profile-for-linkedin",
      "/guides/linkedin-prospecting-without-sales-navigator",
      "/guides/linkedin-boolean-search",
      "/guides/export-linkedin-connections"
    ]
  },
  {
    "name": "Connection notes and personalization",
    "paths": [
      "/guides/linkedin-connection-request-templates",
      "/guides/linkedin-connection-note-character-limit",
      "/guides/should-you-add-a-note-linkedin",
      "/guides/message-someone-on-linkedin-without-connecting",
      "/guides/ai-personalized-linkedin-messages",
      "/guides/linkedin-acceptance-rate"
    ]
  },
  {
    "name": "Follow-ups, replies and meetings",
    "paths": [
      "/guides/book-meetings-from-linkedin",
      "/guides/linkedin-follow-up-after-connection",
      "/guides/linkedin-follow-up-sequence",
      "/guides/linkedin-reply-rate",
      "/guides/linkedin-outreach-tracker"
    ]
  },
  {
    "name": "Limits and account safety",
    "paths": [
      "/guides/is-linkedin-automation-safe",
      "/guides/linkedin-account-restricted",
      "/guides/linkedin-weekly-invitation-limit",
      "/guides/linkedin-connection-request-not-sending",
      "/guides/linkedin-warm-up-schedule",
      "/guides/linkedin-automation-tool-bans",
      "/guides/is-linkedin-automation-legal",
      "/guides/withdraw-pending-linkedin-invitations",
      "/guides/best-time-to-send-linkedin-connection-requests"
    ]
  },
  {
    "name": "Choosing a tool",
    "paths": [
      "/guides/best-ai-sdr-for-linkedin",
      "/guides/automate-linkedin-outreach-with-ai",
      "/guides/safest-linkedin-automation-tool",
      "/guides/cloud-vs-browser-extension-linkedin-automation",
      "/guides/ai-sdr-vs-human-sdr",
      "/guides/ai-sdr-pricing"
    ]
  }
];

/** The newest guides first; guides from the same day keep the list's order. */
export function latestGuides(count: number): ContentPage[] {
  return CONTENT.filter((page) => page.kind === "guide")
    .sort((a, b) => b.published.localeCompare(a.published))
    .slice(0, count);
}
