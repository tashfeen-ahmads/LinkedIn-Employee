import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable, type Faq } from "@/components/article";
import { CostBars } from "@/components/seo/ga1-diagrams";
import {
  HUMAN_LINKS,
  KIND_ORDER,
  KIND_PRICES,
  PLAN_FIGURES,
  OUTSOURCED,
  PRICES_CHECKED,
  SALES_NAV_MONTHLY,
  SDR,
  SDR_LOADED,
  SDR_LOADED_MONTHLY,
  SDR_PRODUCTIVE_MONTHS,
  SDR_RAMP_COST,
  usd,
} from "@/components/seo/ga1-prices";
import { PUBLIC_LIMITS } from "@/lib/site";

const PATH = "/guides/ai-sdr-pricing";
export const metadata: Metadata = articleMeta(PATH);

/*
 * The worked example. Every input is either a figure from the dataset or an
 * assumption named as one on the page, so a reader can swap their own in.
 */
const MEETINGS_ASSUMED = 8;
const IN_HOUSE_MONTHLY = SDR_LOADED_MONTHLY + SALES_NAV_MONTHLY;
const AGENT_ENTRY = PLAN_FIGURES.agentMid;
const AGENT_TOP = PLAN_FIGURES.agentTop;
const SEQUENCER_MONTHLY = PLAN_FIGURES.sequencerSender + SALES_NAV_MONTHLY;
const perMeeting = (monthly: number) => usd(Math.round(monthly / MEETINGS_ASSUMED));
const timesAsMany = (monthly: number) => (IN_HOUSE_MONTHLY / monthly).toFixed(1);

/*
 * "Are AI SDRs worth it": the same booked meetings, discounted to the ones
 * that fit and turn up, set against what one of them is worth. Every input is
 * an assumption named on the page, for the reader to replace.
 */
const QUALIFIED_SHARE = 0.75;
const SHOW_RATE = 0.8;
// Rounded to one decimal so floating point cannot pull 187.5 down to 187.
const QUALIFIED_HELD = Math.round(MEETINGS_ASSUMED * QUALIFIED_SHARE * SHOW_RATE * 10) / 10;
const DEAL_VALUE = 12_000;
const CLOSE_RATE = 0.2;
const MEETING_VALUE = DEAL_VALUE * CLOSE_RATE;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const perQualified = (monthly: number) => usd(Math.round(monthly / QUALIFIED_HELD));
const breakEven = (monthly: number) => (monthly / MEETING_VALUE).toFixed(1);
const MARKET_EXAMPLE = 1_000;

/*
 * "LinkedIn outreach cost": one LinkedIn account sends at most the weekly cap,
 * whoever is paid to press send. Monthly ceiling = weekly cap x 52 / 12.
 */
const INVITES_MONTHLY = Math.round((PUBLIC_LIMITS.invitesPerWeek * 52) / 12);
const perInvite = (monthly: number) => `$${(monthly / INVITES_MONTHLY).toFixed(2)}`;
const MONTHS_TO_REACH = (MARKET_EXAMPLE / INVITES_MONTHLY).toFixed(1);

const FAQ: readonly Faq[] = [
  {
    q: "How much does an AI SDR cost per month?",
    a: `As of October 2026, entry plans for the best-known AI SDR agents run from about $250 a month on self-serve plans to $3,750 a month for the most expensive published entry tier, billed annually. LinkedIn sequencers usually cost under $100 per sender a month. Larger volumes are quoted, and several agents bill quarterly or annually rather than monthly.`,
  },
  {
    q: "How much does it cost to hire an SDR?",
    a: `The Bridge Group's 2025 report puts median SDR on-target earnings at ${usd(SDR.ote)}. Add payroll taxes and benefits, using the federal figure that pay is 68.5% of a full-time private-sector employee's cost, and that is about ${usd(SDR_LOADED)} a year before tools, management time or recruiting, with roughly ${SDR.rampMonths} months of it spent ramping.`,
  },
  {
    q: "Is an AI SDR cheaper than a human SDR?",
    a: "On price, almost always: even the most expensive published AI SDR tier costs less than one fully loaded hire. On cost per meeting it depends on how many meetings each actually books, which nobody can promise in advance. A person qualifies, handles nuance and builds relationships; an AI SDR researches and writes at volume. For many small teams the cheapest setup is software doing the volume with a person approving what goes out.",
  },
  {
    q: "Are there AI SDRs with no annual contract?",
    a: `Yes. As of October 2026, some self-serve agent plans and some agents priced by active contacts start monthly, while the enterprise-style agents bill quarterly or annually. Most LinkedIn sequencers bill monthly per sender. Nora starts with a 14-day free trial with no card, then bills monthly or yearly, as you choose. The pricing page lists both plans.`,
  },
  {
    q: "Is there a free AI SDR?",
    a: "Nora offers a 14-day free trial of the whole product, with no card, and then a paid plan. It is LinkedIn only: it drafts customer profiles from your website, finds people, writes one note per person, follows up, drafts replies from your documents for you to approve and books meetings, with you approving the strategy, the copy and the launch. Several other tools offer time-limited trials or a free plan with a small quota.",
  },
  {
    q: "Is per-meeting pricing better than a flat monthly fee?",
    a: "Per-meeting pricing puts the risk on the seller, which sounds safer, but you pay for every meeting the contract calls qualified. Read that definition first: who decides a meeting fits, and whether a no-show is still billed. A flat fee is easier to budget and leaves the risk with you. Either way, compare the two on cost per qualified meeting held, not on the headline rate.",
  },
  {
    q: "How long does an AI SDR take to pay for itself?",
    a: `Longer than the first invoice suggests. The first meetings come after the list is built and the first messages are answered, then each deal still runs your normal sales cycle before it pays. On LinkedIn the account sets the pace too: in Nora a new account starts at ${PUBLIC_LIMITS.invitesPerDayStart} invitations a day and reaches ${PUBLIC_LIMITS.invitesPerDayMax} over about ${PUBLIC_LIMITS.warmupWeeks} weeks. Judge it on qualified meetings held in the first two to three months, and on revenue once your usual cycle has passed.`,
  },
];

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} rel="noopener nofollow" target="_blank">
      {children}
    </a>
  );
}

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede={`AI SDR pricing in 2026 starts around $250 a month for self-serve plans and reaches $3,750 a month for the priciest published entry tier, often on quarterly or annual terms, while LinkedIn sequencers cost under $100 per sender. A human SDR costs about ${usd(SDR_LOADED)} a year once taxes and benefits are added to the median ${usd(SDR.ote)} pay package, before tools, management or the ${SDR.rampMonths} months it takes to ramp.`}
      faq={FAQ}
      conclusion={
        <p>
          The sticker price is the smallest number in this comparison. A hire costs about {usd(SDR_LOADED)} a year before
          ramp and churn, an agent costs what its contract term commits you to, and either one costs far more if it
          spends the LinkedIn account you sell from. Work out the cost per meeting with your own numbers, then start
          wherever you can stop cheaply: the <Link href="/pricing">Nora plans and free trial</Link> are one such place.
        </p>
      }
    >
      <h2 id="short-answer">The short answer</h2>
      <CompareTable
        caption={`What each way of staffing outbound costs, as of ${PRICES_CHECKED}`}
        columns={["Typical cost", "Commitment"]}
        rows={[
          { label: "In-house SDR", values: [`About ${usd(SDR_LOADED_MONTHLY)} a month fully loaded, before tools`, `A hire, a manager and about ${SDR.rampMonths} months of ramp`] },
          { label: "Outsourced SDR or agency", values: [`Roughly ${usd(OUTSOURCED.lowMonthly)} to ${usd(OUTSOURCED.highMonthly)} a month, or per meeting`, "Often 3 to 6 month minimums plus setup"] },
          { label: "AI SDR agent", values: ["About $250 to $3,750 a month at entry, more for volume", "Monthly to annual, depending on the vendor"] },
          { label: "LinkedIn sequencer", values: ["Often under $100 per sender a month", "Usually monthly"] },
          { label: "Nora", values: ["See the pricing page", "14-day free trial, no card, then monthly or yearly"] },
        ]}
      />
      <p>
        Each figure carries caveats, covered below. The tool prices are ranges read off vendors&rsquo; own published
        pricing pages, and the human figures come from salary research and federal statistics linked where they are
        used. And the monthly sticker is rarely the whole bill on either side. Nora, the{" "}
        <Link href="/">AI SDR for LinkedIn</Link> that publishes this guide, appears in each table without a figure,
        because its plans are listed on one page and nowhere else.
      </p>

      <h2 id="ai-sdr-prices">AI SDR pricing by type of tool, as of October 2026</h2>
      <p>
        These are the published ranges for the most-searched AI SDRs, grouped by kind of tool, with LinkedIn sequencers
        and data platforms for scale, checked in {PRICES_CHECKED}. Read a vendor&rsquo;s live pricing page before you
        budget: several changed during 2026. The same ranges appear in our{" "}
        <Link href="/guides/best-ai-sdr-for-linkedin">guide to the best AI SDR tools</Link>, with what each kind of tool
        is for.
      </p>
      <CompareTable
        caption={`AI SDR prices by type of tool as published in ${PRICES_CHECKED}`}
        columns={["Published price", "Billing", "Main channel"]}
        rows={[
          ...KIND_ORDER.map((kind) => ({
            label: KIND_PRICES[kind].name,
            values: [KIND_PRICES[kind].price, KIND_PRICES[kind].billing, KIND_PRICES[kind].channel],
          })),
          { label: "Nora", values: ["See the pricing page", "Monthly or yearly, after a 14-day free trial with no card", "LinkedIn"] },
        ]}
      />

      <h3 id="why-prices-vary">Why quoted prices for the big AI SDR agents range so widely</h3>
      <p>
        Search for the price of any well-known agent and you will find figures that differ by a factor of ten. There are
        three reasons. First, the larger agents sell volume through a sales call, so the number depends on volume, seats
        and negotiation: the priciest publishes an entry tier at $3,750 a month billed annually and quotes the tiers
        above it. Second, plans changed during 2026: one well-known agent moved from annual tiers and quote-only plans
        to a self-serve plan at $250 a month in May, so articles from earlier in the year quote prices that no longer
        exist. Third, articles about one vendor are often written by another, so check who published a price before
        trusting it.
      </p>
      <p>
        Vendors&rsquo; own write-ups on the subject tend to put most AI SDRs at $500 to $5,000 a month and a fully
        loaded human SDR at $120,000 to $200,000 a year. That human range sits above the arithmetic below, which leaves
        out tools and management time.
      </p>

      <h3 id="pricing-models">Per seat, per sender, per contract</h3>
      <ul>
        <li>
          <strong>Per contract with a volume allowance.</strong> Enterprise agents bundle a number of prospects, credits
          or messages a month into an annual or quarterly commitment. Cheap per message if you use it all; expensive if
          you are still finding out whether outbound works.
        </li>
        <li>
          <strong>Per active contact.</strong> Some multichannel agents charge by active contacts a month, the people
          being worked, not by seats.
        </li>
        <li>
          <strong>Per sender.</strong> LinkedIn tools usually charge for each LinkedIn account that sends. This scales
          with the number of profiles, which suits agencies and costs little for a team sending from one account.
        </li>
        <li>
          <strong>Credits.</strong> Each research, email or message action spends credits from a monthly pool. Ask what a
          full campaign to one person costs in credits before comparing.
        </li>
      </ul>
      <p>
        Whatever the model, price it at the volume your account can safely send, not the volume the plan allows. A
        LinkedIn account in Nora starts at {PUBLIC_LIMITS.invitesPerDayStart} connection requests a day and never passes{" "}
        {PUBLIC_LIMITS.invitesPerWeek} a week, and a plan priced for thousands of LinkedIn touches a month assumes volume
        no single account should send.
      </p>

      <h2 id="human-sdr-cost">What a human SDR costs, fully loaded</h2>

      <h3 id="salary-tools-management">Salary, tools and management</h3>
      <p>
        The most cited primary research is the Bridge Group&rsquo;s{" "}
        <Ext href={HUMAN_LINKS.bridge.url}>2025 SDR report</Ext>, covering 351 B2B companies. It puts median SDR
        on-target earnings at {usd(SDR.ote)}: {usd(SDR.base)} base and {usd(SDR.variable)} variable, unchanged since
        2022. Pay is not the whole cost of employing someone. The US Bureau of Labor Statistics reports that for{" "}
        <Ext href={HUMAN_LINKS.bls.url}>full-time private-industry workers in June 2026</Ext>, wages and salaries were
        68.5% of the employer&rsquo;s compensation cost, the rest being benefits and legally required contributions.
      </p>
      <p>
        Put those together and an SDR paid at target costs about {usd(SDR_LOADED)} a year, roughly{" "}
        {usd(SDR_LOADED_MONTHLY)} a month. That still leaves out the data and sequencing tools they need, a Sales
        Navigator seat, recruiting, and the share of a manager&rsquo;s week spent coaching them. The higher figures you
        will see on vendor pages include some of those, which is why they differ.
      </p>

      <h3 id="ramp-churn">Ramp time and churn</h3>
      <p>
        The same report puts average ramp at {SDR.rampMonths}.0 months and average tenure at {SDR.tenureYears} years, the
        longest in over a decade. So a typical hire costs about {usd(SDR_RAMP_COST)} before reaching full productivity,
        then works at full speed for around {SDR_PRODUCTIVE_MONTHS} months before you hire again. The report also found
        only {SDR.atQuotaPercent}% of SDRs at quota, the lowest in its history. None of that is a reason not to hire; it
        is the cost to compare against.
      </p>

      <h2 id="outsourced-cost">What an outsourced SDR costs</h2>
      <p>
        Outsourcing firms publish ranges rather than prices, and the ranges come from the firms themselves. As of{" "}
        {PRICES_CHECKED} outsourcing firms put SDR programs at {usd(OUTSOURCED.lowMonthly)} to{" "}
        {usd(OUTSOURCED.highMonthly)} a month depending on seniority and scope, and several offer per-meeting pricing as
        an alternative. Setup fees of $1,000 to $15,000 and three to six month minimums are common. The useful comparison is cost per qualified meeting, and the contract&rsquo;s definition of
        &ldquo;qualified&rdquo; matters more than the monthly figure.
      </p>
      <p>
        An agency also sends from somebody&rsquo;s LinkedIn account, often yours. Ask which account, at what daily
        volume, and who approves the messages before they go out under your name.
      </p>

      <h2 id="cost-per-meeting">Cost per meeting: a worked example</h2>
      <Callout tone="info">
        <p>
          <strong>An illustration, not a benchmark.</strong> It assumes every option books the same{" "}
          {MEETINGS_ASSUMED} meetings a month, which no vendor or agency can promise and which you should replace with
          your own number. Costs are this page&rsquo;s figures as of {PRICES_CHECKED}; the in-house SDR and the sequencer
          include a {usd(SALES_NAV_MONTHLY)} Sales Navigator seat, and nobody&rsquo;s own time is counted.
        </p>
      </Callout>
      <CompareTable
        caption={`Cost per meeting if each option books ${MEETINGS_ASSUMED} meetings a month (illustration)`}
        columns={["Monthly cost", "Cost per meeting"]}
        rows={[
          { label: "In-house SDR, fully loaded", values: [usd(IN_HOUSE_MONTHLY), perMeeting(IN_HOUSE_MONTHLY)] },
          { label: "Agency, low end of the published range", values: [usd(OUTSOURCED.lowMonthly), perMeeting(OUTSOURCED.lowMonthly)] },
          { label: "AI SDR agent, highest published entry tier", values: [usd(AGENT_TOP), perMeeting(AGENT_TOP)] },
          { label: "AI SDR agent, a mid-tier plan", values: [usd(AGENT_ENTRY), perMeeting(AGENT_ENTRY)] },
          { label: "LinkedIn sequencer, one sender", values: [usd(SEQUENCER_MONTHLY), `${perMeeting(SEQUENCER_MONTHLY)}, plus your hours writing and replying`] },
        ]}
      />
      <p>
        Read it the other way round and the question becomes how many more meetings the expensive option has to book. At
        these prices an in-house SDR needs about {timesAsMany(AGENT_ENTRY)} times as many meetings as the mid-tier agent
        plan, or {timesAsMany(AGENT_TOP)} times as many as the priciest entry tier, to match their cost per meeting. A good SDR selling a
        large deal can clear that bar; for a small team testing whether LinkedIn works at all, it is a lot to ask of one
        hire in their first {SDR.rampMonths} months.
      </p>
      <CostBars
        caption={`Yearly cost at the prices above, as of ${PRICES_CHECKED}`}
        bars={[
          { label: "In-house SDR, fully loaded, with Sales Navigator", value: IN_HOUSE_MONTHLY * 12, note: "Before recruiting, tools and management time" },
          { label: "Agency, low end", value: OUTSOURCED.lowMonthly * 12, note: "Before setup fees and minimum terms" },
          { label: "AI SDR agent, highest entry tier", value: AGENT_TOP * 12, note: "Billed annually" },
          { label: "AI SDR agent, mid-tier plan", value: AGENT_ENTRY * 12, note: "Quarterly, or less billed annually" },
          { label: "LinkedIn sequencer, one sender, with Sales Navigator", value: SEQUENCER_MONTHLY * 12, note: "You write the copy and answer the replies" },
          { label: "Nora", value: null, note: "14-day free trial, no card" },
        ]}
      />

      <h2 id="worth-it">Are AI SDRs worth it? Cost per qualified meeting</h2>
      <p>
        An AI SDR is worth it when the meetings it produces are worth more than everything it costs. The example above
        counts every booked meeting, and not every booked meeting is a sale waiting to happen. Some people book who
        will never buy, and some never turn up. So the number to judge any option on is the cost per qualified
        meeting held: a meeting with somebody who fits your customer profile, has the problem you solve, and shows up.
      </p>
      <Callout tone="info">
        <p>
          <strong>Assumptions, for you to replace.</strong> The same {MEETINGS_ASSUMED} booked meetings a month as
          above, {pct(QUALIFIED_SHARE)} of them qualified and {pct(SHOW_RATE)} of those held, which leaves{" "}
          {QUALIFIED_HELD.toFixed(1)} qualified meetings a month. A first-year deal worth {usd(DEAL_VALUE)} and{" "}
          {pct(CLOSE_RATE)} of qualified meetings closing makes each one worth about {usd(MEETING_VALUE)} in revenue.
          None of these is a benchmark.
        </p>
      </Callout>
      <CompareTable
        caption={`Cost per qualified meeting held, and how many a month each option needs to pay for itself (illustration, prices as of ${PRICES_CHECKED})`}
        columns={["Monthly cost", "Per qualified meeting held", "Qualified meetings to break even"]}
        rows={[
          { label: "In-house SDR, fully loaded", values: [usd(IN_HOUSE_MONTHLY), perQualified(IN_HOUSE_MONTHLY), breakEven(IN_HOUSE_MONTHLY)] },
          { label: "Agency, low end of the published range", values: [usd(OUTSOURCED.lowMonthly), perQualified(OUTSOURCED.lowMonthly), breakEven(OUTSOURCED.lowMonthly)] },
          { label: "AI SDR agent, highest published entry tier", values: [usd(AGENT_TOP), perQualified(AGENT_TOP), breakEven(AGENT_TOP)] },
          { label: "AI SDR agent, a mid-tier plan", values: [usd(AGENT_ENTRY), perQualified(AGENT_ENTRY), breakEven(AGENT_ENTRY)] },
          { label: "LinkedIn sequencer, one sender", values: [usd(SEQUENCER_MONTHLY), perQualified(SEQUENCER_MONTHLY), `${breakEven(SEQUENCER_MONTHLY)}, plus your hours`] },
        ]}
      />
      <p>
        Two things stand out. Cutting the booked meetings down to qualified ones held raises every cost per meeting by
        the same factor, so the order of the options does not change. What changes is the bar each one has to clear:
        at these assumptions a fully loaded SDR has to produce about {breakEven(IN_HOUSE_MONTHLY)} qualified meetings a
        month just to cover their cost, while the mid-tier agent plan needs well under one. Swap in your own deal size
        and close rate; a small deal value is what turns a cheap tool into a poor buy.
      </p>
      <p>An AI SDR is usually not worth it yet when:</p>
      <ul>
        <li>
          Your market is small. At one LinkedIn account&rsquo;s weekly cap you would reach{" "}
          {MARKET_EXAMPLE.toLocaleString("en-US")} people in about {MONTHS_TO_REACH} months, and a few hundred in weeks.
          After that the tool has nobody new to write to.
        </li>
        <li>Each deal is worth less than a few months of the tool. No cost per meeting saves a sale that small.</li>
        <li>Nobody has time for the replies. Somebody has to approve the copy and answer the people who want to talk.</li>
        <li>
          You cannot say who buys and why. Software sends what it is told to send, at volume, so an unclear offer fails
          faster, not slower.
        </li>
      </ul>

      <h2 id="linkedin-outreach-cost">LinkedIn outreach cost: tool vs agency vs SDR</h2>
      <p>
        On LinkedIn, paying more does not buy more reach from one profile. Whoever presses send, LinkedIn limits how
        many invitations one account can send, and as of December 2026 its Help Center says{" "}
        <Ext href="https://www.linkedin.com/help/linkedin/answer/a550555">an account that goes over is typically restricted for a week</Ext>.
        Nora caps every account at {PUBLIC_LIMITS.invitesPerWeek} connection requests in any seven days,
        which works out to about {INVITES_MONTHLY} a month, and our page on{" "}
        <Link href="/linkedin-automation-limits">LinkedIn automation limits</Link> explains where that number comes from.
        Divide each option&rsquo;s monthly cost by that ceiling and you see what one profile&rsquo;s outreach costs
        under each.
      </p>
      <CompareTable
        caption={`What one LinkedIn profile's outreach costs under each option, at about ${INVITES_MONTHLY} invitations a month (prices as of ${PRICES_CHECKED})`}
        columns={["Monthly cost", "Per invitation at the cap", "Who writes and answers"]}
        rows={[
          { label: "LinkedIn sequencer, one sender", values: [usd(PLAN_FIGURES.sequencerSender), perInvite(PLAN_FIGURES.sequencerSender), "You do"] },
          { label: "LinkedIn-first AI SDR, one seat", values: [usd(PLAN_FIGURES.linkedinFirstSeat), perInvite(PLAN_FIGURES.linkedinFirstSeat), "The software drafts; you approve or let it reply"] },
          { label: "Agency, low end of the published range", values: [usd(OUTSOURCED.lowMonthly), perInvite(OUTSOURCED.lowMonthly), "The agency, under your name"] },
          { label: "In-house SDR, fully loaded", values: [usd(IN_HOUSE_MONTHLY), perInvite(IN_HOUSE_MONTHLY), "The SDR"] },
        ]}
      />
      <p>
        The two software rows leave out a Sales Navigator seat, covered under hidden costs below; the SDR row includes
        one. The per-invitation figure is only the LinkedIn view. An SDR or an agency also writes email, makes calls and
        qualifies the people who answer, so their cost is not all LinkedIn cost. But if LinkedIn is the channel you are
        buying, the table shows what the higher price pays for: somebody else&rsquo;s time and judgment, not more
        invitations from your profile. Building your own is a fifth option, and our{" "}
        <Link href="/guides/automate-linkedin-outreach-with-ai">step-by-step guide to AI outreach on LinkedIn</Link> lists the checks it needs.
      </p>
      <p>
        Agencies that promise more volume usually get it by sending from more profiles. LinkedIn&rsquo;s{" "}
        <Ext href="https://www.linkedin.com/legal/user-agreement">User Agreement, effective November 3, 2025</Ext>, says
        each member may have only one account, in their real name, and may not create a profile for anyone other than
        themselves. So extra volume means extra real people lending their accounts, and each of those accounts carries
        its own risk. Our page on <Link href="/for/agencies">LinkedIn outreach for agencies</Link> covers how that works
        when you send for clients.
      </p>

      <h2 id="hidden-costs">Hidden costs nobody lists</h2>

      <h3 id="sales-navigator">A Sales Navigator seat</h3>
      <p>
        Most LinkedIn prospecting assumes Sales Navigator, which LinkedIn sells separately: about{" "}
        {usd(SALES_NAV_MONTHLY)} a month per seat for Core on monthly billing, less on annual billing, as of{" "}
        {PRICES_CHECKED}. Check <Ext href={HUMAN_LINKS.salesNav.url}>LinkedIn&rsquo;s own Sales Navigator plan page</Ext>{" "}
        before you buy. You do not
        need it for Nora. Without it, LinkedIn&rsquo;s standard search cannot filter by seniority, company size or
        excluded titles, so Nora names the filters it could not apply on the campaign before you launch, rather than
        handing you a list that only looks precise.
      </p>

      <h3 id="restricted-account">A restricted account</h3>
      <p>
        The cost nobody prices is the LinkedIn account itself. A profile with years of connections is the asset outbound
        runs on, and LinkedIn&rsquo;s User Agreement prohibits automated access, so any tool that sends for you, an AI
        SDR, a sequencer or an agency&rsquo;s software, puts it at some risk. A restriction costs the days or weeks of
        outreach it pauses and, at worst, the network. The cheapest tool is not cheap if it would let a week-old account
        send 75 invitations a day. Our guide to the{" "}
        <Link href="/guides/safest-linkedin-automation-tool">safest LinkedIn automation tool</Link> lists eight checks
        that keep that risk low.
      </p>

      <h2 id="free-ai-sdr">Is a free AI SDR worth it?</h2>
      <p>
        It depends on what &ldquo;free&rdquo; leaves out. Most free plans hold back the sending. Nora has no free plan for new
        workspaces, but its 14-day free trial is the whole product, with no card and the same limits for everyone,
        because the caps that protect a LinkedIn account are product rules rather than
        something a higher tier switches on. It does the whole job on LinkedIn: drafts customer profiles from your website,
        finds real people, writes each a note from their own profile, follows up, drafts replies from the documents you
        give it for you to approve, and books meetings. You approve the strategy, the copy and the launch. The{" "}
        <Link href="/pricing">pricing page</Link> lists the plans that follow the trial, and your data is always yours to
        export.
      </p>
      <p>What it will not do, so you can judge it before the trial ends:</p>
      <ul>
        <li>It is LinkedIn only. If your buyers answer email, an email-first agent fits better.</li>
        <li>
          It sends at a careful pace: {PUBLIC_LIMITS.invitesPerDayStart} invitations a day for a new account, rising to{" "}
          {PUBLIC_LIMITS.invitesPerDayMax} over about {PUBLIC_LIMITS.warmupWeeks} weeks. If you need thousands of touches
          a month, it is the wrong tool.
        </li>
        <li>It does not replace the judgment of someone who knows your buyers. It drafts; you approve.</li>
      </ul>
      <p>
        Weighing a hire against software? Read{" "}
        <Link href="/guides/ai-sdr-vs-human-sdr">AI SDR vs human SDR vs agency</Link>. Comparing agents? The{" "}
        <Link href="/alternatives">LinkedIn automation tools comparison</Link> sets the best-known ones beside Nora.
      </p>
    </ArticleLayout>
  );
}
