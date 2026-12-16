/**
 * One price dataset for the AI SDR guides (/guides/ai-sdr-pricing,
 * /guides/best-ai-sdr-for-linkedin and /guides/ai-sdr-vs-human-sdr).
 *
 * The pages used to carry a table each, and the two tables disagreed. A
 * reader comparing the pages saw two answers to one question, so the figures
 * live here once.
 *
 * Prices are described by **kind of tool, never by vendor**: competitor names
 * appear only on the /alternatives pages (owner rule, docs/seo/RULEBOOK.md),
 * and these guides are not /alternatives pages. Every range was read off the
 * vendors' own published pricing pages in October 2026; the research notes
 * naming which vendor gave which end of a range are kept out of the shipped
 * code on purpose.
 *
 * Nothing in this file prices Nora: Nora's prices live on /pricing alone, and
 * these pages point there in words.
 */

export const PRICES_CHECKED = "October 2026";

export interface PriceLink {
  label: string;
  url: string;
}

export type ToolKind = "email-first" | "per-contact" | "linkedin-first" | "sequencer" | "data";

export interface KindPrice {
  /** What a reader would call this kind of tool. */
  name: string;
  /** How the bill is counted. */
  model: string;
  /** The published range, in words, as of PRICES_CHECKED. */
  price: string;
  /** Billing terms. */
  billing: string;
  /** Where it sends. */
  channel: string;
}

export const KIND_PRICES = {
  "email-first": {
    name: "Email-first AI SDR agents",
    model: "Per plan, by volume, seats or leads a month",
    price: "From about $250 a month on self-serve plans to $3,750 a month for an annual entry tier; larger volumes quoted",
    billing: "Monthly on some self-serve plans; quarterly or annual on most",
    channel: "Email first, most with LinkedIn steps",
  },
  "per-contact": {
    name: "AI SDRs priced by active contacts",
    model: "By the people being worked each month, not by seats",
    price: "About $500 a month for 1,000 active contacts",
    billing: "Monthly at entry; higher tiers through sales",
    channel: "Email and LinkedIn, some with calls",
  },
  "linkedin-first": {
    name: "LinkedIn-first AI SDRs",
    model: "Per seat",
    price: "About $149 to $199 a seat a month; higher tiers add email",
    billing: "Monthly or quarterly",
    channel: "LinkedIn first",
  },
  sequencer: {
    name: "LinkedIn sequence tools",
    model: "Per sender or per user",
    price: "About $39 to $99 per account a month at entry; flat agency plans from about $999 a month",
    billing: "Monthly, cheaper on longer terms; some have a small free plan",
    channel: "LinkedIn, a few with email on the top plan",
  },
  data: {
    name: "Data and enrichment platforms",
    model: "Credits, often with unlimited seats",
    price: "Free plans; paid plans from about $185 a month",
    billing: "Monthly or annual",
    channel: "None: they find and enrich lists for a sending tool",
  },
} as const satisfies Record<ToolKind, KindPrice>;

/** The order the guides list the kinds in. */
export const KIND_ORDER: readonly ToolKind[] = ["email-first", "per-contact", "linkedin-first", "sequencer", "data"];

/** Single plan figures the worked examples use, each the published price of a real plan of that kind. */
export const PLAN_FIGURES = {
  /** A self-serve email-first agent at its entry price, per month. */
  agentSelfServe: 250,
  /** A mid-tier email-first agent plan, per month, billed quarterly. */
  agentMid: 900,
  /** The highest published annual entry tier of an email-first agent, per month. */
  agentTop: 3_750,
  /** One sender on a cloud LinkedIn sequencer, per month. */
  sequencerSender: 79,
  /** One seat on a LinkedIn-first AI SDR, top of the published per-seat range, per month. */
  linkedinFirstSeat: 199,
} as const;

/*
 * The human-SDR arithmetic, from two primary sources and nothing else, so a
 * reader can redo it. Bridge Group 2025: median OTE $80K ($55K base, $25K
 * variable), 3.0 months to ramp, 1.9 years average tenure, 60% at quota. BLS
 * ECEC, June 2026: wages and salaries are 68.5% of compensation cost for
 * full-time private-industry workers.
 */
export const SDR = {
  ote: 80_000,
  base: 55_000,
  variable: 25_000,
  rampMonths: 3,
  tenureYears: 1.9,
  atQuotaPercent: 60,
  wageShareFullTime: 0.685,
} as const;

export const SDR_LOADED = Math.round(SDR.ote / SDR.wageShareFullTime / 1000) * 1000;
export const SDR_LOADED_MONTHLY = Math.round(SDR_LOADED / 12 / 100) * 100;
export const SDR_RAMP_COST = Math.round(((SDR_LOADED / 12) * SDR.rampMonths) / 1000) * 1000;
export const SDR_PRODUCTIVE_MONTHS = Math.round(SDR.tenureYears * 12 - SDR.rampMonths);

/** Outsourced SDR programs, as outsourcing firms publish them (a range, from the firms themselves). */
export const OUTSOURCED = { lowMonthly: 4_000, highMonthly: 18_000 } as const;

/** LinkedIn Sales Navigator Core, monthly billing, as reported in 2026. */
export const SALES_NAV_MONTHLY = 120;

/**
 * The primary and neutral references the guides link in the sentence that
 * uses them (never a Sources list, never a vendor's blog).
 */
export const HUMAN_LINKS = {
  bridge: { label: "The Bridge Group: 2025 SDR models and metrics report", url: "https://www.bridgegroupinc.com/research/2025-sdr-models-metrics-report-the-bridge-group" },
  bls: { label: "US Bureau of Labor Statistics: employer compensation costs, June 2026", url: "https://www.bls.gov/opub/ted/2026/compensation-costs-for-private-industry-workers-averaged-46-89-per-hour-worked-in-june-2026.htm" },
  salesNav: { label: "LinkedIn: Sales Navigator plans", url: "https://business.linkedin.com/sales-solutions/compare-plans" },
} as const satisfies Record<string, PriceLink>;

export const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
