import type { Metadata } from "next";
import Link from "next/link";
import { INVITE_NOTE_MAX_CHARS } from "@le/shared";
import { ArticleLayout, articleMeta, Callout, CompareTable, type Faq } from "@/components/article";
import { CostBars, type CostBar } from "@/components/seo/ga1-diagrams";
import { KIND_ORDER, KIND_PRICES, PLAN_FIGURES, PRICES_CHECKED, SALES_NAV_MONTHLY, type ToolKind } from "@/components/seo/ga1-prices";
import { TRIAL_DAYS } from "@/lib/plans";
import { PUBLIC_LIMITS } from "@/lib/site";

const PATH = "/guides/best-ai-sdr-for-linkedin";

export const metadata: Metadata = articleMeta(PATH);

const FAQ: readonly Faq[] = [
  {
    q: "What is the best AI SDR for LinkedIn?",
    a: "The one that keeps your account inside safe limits, writes to each person from their own details, and lets you approve the audience, the copy and the launch. For one person or a small team selling on LinkedIn, that usually means a LinkedIn-first AI SDR. Agencies running dozens of senders are better served by a sequence tool, and email-heavy teams by an email-first agent.",
  },
  {
    q: "Are AI SDRs fully autonomous?",
    a: "Some are sold that way, and most let you choose. Some email-first agents are pitched as fully autonomous; others offer review before sending. Full autonomy on LinkedIn is a bigger risk than on email, because every message goes out from your own personal account. At minimum you should approve who is targeted and what is said, and decide which replies wait for you.",
  },
  {
    q: "Which AI SDR works on LinkedIn?",
    a: "LinkedIn-first AI SDRs, Nora among them, are built around it. Most email-first agents include LinkedIn steps alongside email. LinkedIn sequence tools work on LinkedIn but leave targeting, writing and replies to you, often with AI writing help added on top. The comparison pages on our alternatives hub name the best-known tools in each group.",
  },
  {
    q: "Why do teams churn from AI SDRs?",
    a: "We have seen no independent churn study, and figures quoted online are mostly vendors describing competitors. What public reviews do show is why buyers leave: a long contract signed on a demo, before the tool had shown it could write and reply well enough to send under their name. A short first term and a trial run on your own account remove most of that risk.",
  },
  {
    q: "Is an AI BDR tool the same as an AI SDR?",
    a: "For buying purposes, yes. Inside a sales team an SDR often works inbound leads and a BDR goes after cold accounts, but tool vendors use both names for the same job: find people, write to them, follow up and book meetings. Judge an AI BDR tool on the same safety questions as an AI SDR, whatever the label says.",
  },
  {
    q: "What does an AI SDR need from you before it starts?",
    a: "What you sell, who buys it and why they buy it, plus the one thing you want a prospect to do next. A good tool gathers most of that itself and asks you to check it. Nora reads your website and your LinkedIn page, drafts customer profiles from them, and waits for you to approve one before it searches for anybody.",
  },
  {
    q: "How much does an AI SDR cost?",
    a: `As of October 2026, from free plans and about $40 a month up to about $45,000 a year at entry pricing. LinkedIn sequence tools cost roughly $40 to $100 per account a month, LinkedIn-first AI SDRs about $149 to $199 a seat, self-serve email-first agents start around $250 a month, and the priciest published entry tier is $3,750 a month billed annually. Larger volumes are quoted. Nora starts with a ${TRIAL_DAYS}-day free trial with no card, and its plans are on the pricing page.`,
  },
];

const PRICES = [
  ...KIND_ORDER.map((kind) => ({
    label: KIND_PRICES[kind].name,
    values: [KIND_PRICES[kind].model, KIND_PRICES[kind].price, KIND_PRICES[kind].billing],
  })),
  { label: "Nora", values: ["Two plans", "See the pricing page", `Monthly or yearly, after a ${TRIAL_DAYS}-day free trial with no card`] },
];

/*
 * The low end of each range in KIND_PRICES, a month, drawn on one yearly
 * scale so the spread the FAQ describes is visible. The two agent figures come
 * from PLAN_FIGURES; the others are the low ends written in KIND_PRICES.
 * Nora has no bar: its plans are on /pricing, linked once in the body.
 */
const ENTRY_MONTHLY = { sequencer: 39, linkedinFirst: 149, data: 185, perContact: 500 } as const;
/** Weeks one account needs to invite the people a contact-priced plan works in a month, at Nora's weekly cap. */
const WEEKS_FOR_ENTRY_CONTACTS = Math.ceil(1_000 / PUBLIC_LIMITS.invitesPerWeek);
const ENTRY_BARS: readonly CostBar[] = [
  { label: "LinkedIn sequence tool, one account", value: ENTRY_MONTHLY.sequencer * 12, note: "You write the copy and answer the replies" },
  { label: "LinkedIn-first AI SDR, one seat", value: ENTRY_MONTHLY.linkedinFirst * 12, note: "Monthly or quarterly" },
  { label: "Data and enrichment platform", value: ENTRY_MONTHLY.data * 12, note: "Sends nothing itself; free plans exist" },
  { label: "Email-first AI SDR, self-serve plan", value: PLAN_FIGURES.agentSelfServe * 12, note: "Monthly on some plans" },
  { label: "AI SDR priced by active contacts", value: ENTRY_MONTHLY.perContact * 12, note: "For 1,000 active contacts a month" },
  { label: "Email-first AI SDR, annual entry tier", value: PLAN_FIGURES.agentTop * 12, note: "Billed annually" },
];

/*
 * The complaints that recur in public AI SDR reviews, as themes and never as
 * products (competitor names belong on /alternatives only), each mapped to the
 * question or test step on this page that would have caught it.
 */
const COMPLAINTS = [
  {
    label: "Messages read like a template",
    values: [
      "Notes that are one sentence with the name swapped, and follow-ups that drift away from what the first message said.",
      <>
        Read five notes from one campaign side by side (<a href="#approval">approval</a>, test step 2).
      </>,
    ],
  },
  {
    label: "Made-up details",
    values: [
      "Replies that quote a wrong price, describe a feature that does not exist or offer a time nobody is free.",
      <>
        Ask a question your website does not answer (<a href="#invent">invented details</a>, test step 5).
      </>,
    ],
  },
  {
    label: "Replies handled badly",
    values: [
      "A polite no answered with a pitch, an out-of-office read as interest, and someone having to watch the inbox anyway.",
      <>
        Send &ldquo;please remove me&rdquo; and a soft no on the trial (<a href="#opt-outs">opt-outs</a>, test step 4).
      </>,
    ],
  },
  {
    label: "Setup longer than the demo",
    values: [
      "Weeks of configuration, list cleanup and prompt tuning before the first campaign could go out.",
      "Time the trial from sign-up to a campaign you would launch as it stands.",
    ],
  },
  {
    label: "Paying before it is proven",
    values: [
      "A yearly term signed on a demo, credit pricing that is hard to predict, and strict refund terms.",
      <>
        Ask for a monthly plan or a short first term, and price it at a safe volume (<a href="#prices">prices</a>).
      </>,
    ],
  },
  {
    label: "Damage to the sender",
    values: [
      "On email, falling deliverability. On LinkedIn, warnings and restrictions on the profile that did the sending.",
      <>
        Ask for the <a href="#caps">caps</a>, the <a href="#ramp">ramp</a> and the <a href="#pace">pace</a> in numbers.
      </>,
    ],
  },
  {
    label: "Thin reporting",
    values: [
      "No clear view of what went out, who accepted and replied, or why each person was picked.",
      "Ask to see one finished campaign: every person, why they were chosen and what happened.",
    ],
  },
] as const;

/*
 * One card per kind of tool: what it is, who it suits and how it treats
 * LinkedIn, from the vendors' own pages as of PRICES_CHECKED. Kinds, not
 * vendors: competitor names belong on the /alternatives pages only. The price
 * line is read from the shared dataset so this page and the pricing guide
 * cannot disagree.
 */
const CARDS: ReadonlyArray<{ kind: ToolKind; slug: string; what: string; suits: string; linkedin: string }> = [
  {
    kind: "email-first",
    slug: "email-first",
    what: "Autonomous agents that prospect, research and write, built around email. The biggest are sold as outbound SDR capacity on annual contracts; newer ones offer self-serve monthly plans with larger volumes quoted.",
    suits: "Teams whose buyers answer email, with budget for a contract, or who want to start on a monthly plan first.",
    linkedin: "One channel among several. Ask what it sends on LinkedIn, and at what daily volume, before you sign.",
  },
  {
    kind: "per-contact",
    slug: "per-contact",
    what: "Multichannel agents that build and run sequences across email, LinkedIn and sometimes calls, priced by the people being worked each month. Some offer a mode that waits for your approval and a mode that does not.",
    suits: "Teams already running sequences across several channels.",
    linkedin: "Connection requests, profile views and messages as sequence steps, with branches when someone accepts.",
  },
  {
    kind: "linkedin-first",
    slug: "linkedin-first",
    what: "Outreach agents built around LinkedIn, priced per seat, some adding email on higher tiers.",
    suits: "Founders and small teams for whom LinkedIn is the channel that works.",
    linkedin: "The main channel; the product is built around it and its limits.",
  },
  {
    kind: "sequencer",
    slug: "sequencers",
    what: "Cloud or extension tools that send connection requests and a fixed series of follow-ups, priced per account or per user. Some give each account a fixed address in its own country; agency plans spread campaigns across many senders.",
    suits: "People who write their own copy and want direct control of each step, and agencies running many client profiles.",
    linkedin: "LinkedIn only, or nearly. You set the volume, so check its settings against the caps further up this page.",
  },
  {
    kind: "data",
    slug: "data",
    what: "Not AI SDRs: platforms that find and enrich lists, then hand them to a sending tool. Often shortlisted beside AI SDRs.",
    suits: "Operations-minded teams building precise lists for another tool to send.",
    linkedin: "Sends nothing itself, so the account risk sits with whichever tool does the sending.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="The best AI SDR tools for LinkedIn keep your account inside safe limits, write to each person from their own details, and let you approve the audience, the copy and the launch before anyone is contacted. Which one suits you depends on whether LinkedIn or email is your channel and how many sending accounts you run."
      faq={FAQ}
      conclusion={
        <p>
          The best AI SDR for LinkedIn is the one whose answers to the seven questions you would sign your own name
          under, because every message it sends carries it. Price and feature lists come second to caps, pacing and
          who approves the copy. Run the 30-minute test on two or three tools, then read the{" "}
          <Link href="/guides/safest-linkedin-automation-tool">eight safety checks</Link> before you commit to one.
        </p>
      }
    >
      <Callout tone="info">
        <div className="ga1-summary">
          <p>
            <strong>The short version</strong>
          </p>
          <ul>
            <li>
              <strong>Three kinds of tool:</strong> email-first AI SDRs that add LinkedIn steps, LinkedIn-first AI SDRs,
              and LinkedIn sequence tools that send what you write.
            </li>
            <li>
              <strong>Judge each on seven questions</strong> about caps, ramp, pacing, approval, repeat contact, opt-outs
              and invented details.
            </li>
            <li>
              <strong>Prices as of {PRICES_CHECKED}</strong> run from free plans to $3,750 a month at entry, set out{" "}
              <a href="#prices">by type of tool</a>.
            </li>
          </ul>
        </div>
      </Callout>
      <p>
        Most &ldquo;best AI SDR tools&rdquo; lists are written by vendors and rank their author first, and almost all are email-first:
        LinkedIn account safety barely appears. This guide is written by a vendor too, so it gives you the questions to rank
        tools yourself, including us, and says plainly where <Link href="/">Nora, the AI SDR for LinkedIn</Link>, is the
        wrong choice.
      </p>

      <h2 id="ai-sdr-vs-automation">AI SDR or LinkedIn automation tool? The difference</h2>
      <p>
        A <strong>LinkedIn automation tool</strong> sends what you tell it: a connection request, then a series of templated
        follow-ups on a timer. You choose the audience, write the copy and answer the replies. An <strong>AI SDR</strong> does the
        job of a sales development rep: it decides or proposes who to go after, finds them, writes to each one, follows up, reads
        replies, answers the ones it can and books meetings. The line is blurring, because most sequence tools now add AI writing.
      </p>
      <p>
        You will also see the same products sold as <strong>AI BDR tools</strong>. A business development rep and a sales
        development rep do much the same outbound work, and the lists of best AI BDR tools and best AI SDR tools name
        largely the same products. Treat the two labels as one category and judge the tool, not the title.
      </p>
      <p>The job an AI SDR is doing on LinkedIn is the same whatever the product calls itself:</p>
      <ol>
        <li>Decide who to go after, from what your business sells and who actually buys it.</li>
        <li>Find real people who match, and drop anybody already contacted or excluded.</li>
        <li>Write a connection request each person would recognize as written to them.</li>
        <li>Follow up after they accept, at a pace that reads as a person.</li>
        <li>Read replies correctly, answer the ones it can, and stop at &ldquo;no&rdquo;.</li>
        <li>Offer real times and book the meeting.</li>
      </ol>
      <p>
        Every step can go wrong in front of a real person under your name, from your personal account. That is the difference
        from email, where a bad message costs a sending domain. On LinkedIn it costs the profile you built your career on.
      </p>

      <h2 id="seven-questions">Seven questions that separate a safe AI SDR from a risky one</h2>
      <p>
        LinkedIn&rsquo;s{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a1340567" rel="nofollow noopener" target="_blank">
          help page on automated activity
        </a>{" "}
        says, as of December 2026, that it does not allow unauthorized software that automates activity on the site, so
        no tool can promise zero risk. These questions decide how much risk a
        tool adds. Ask them in the demo and ask to be shown, not told.
      </p>

      <h3 id="caps">Are the caps published?</h3>
      <p>
        Ask for the daily and weekly invitation caps in numbers, whether they are enforced or only suggested, and whether a
        pricier plan raises them. A daily cap with no weekly ceiling lets a busy Monday spend the week. Nora&rsquo;s are published
        and are product rules: {PUBLIC_LIMITS.invitesPerDayStart} invitations a day at the start, at most{" "}
        {PUBLIC_LIMITS.invitesPerDayMax} after the warm-up, never more than {PUBLIC_LIMITS.invitesPerWeek} a week, and{" "}
        {PUBLIC_LIMITS.messagesPerDay} messages a day. The <Link href="/linkedin-automation-limits">LinkedIn limits page</Link>{" "}
        explains each one.
      </p>

      <h3 id="ramp">When does the ramp start?</h3>
      <p>
        A warm-up measured from the day you connected an account hands one that has never sent anything its full allowance on its
        first day of sending. Ask whether the clock starts at connection or at the first send. Nora&rsquo;s ramp runs over{" "}
        {PUBLIC_LIMITS.warmupWeeks} weeks from the first send.
      </p>

      <h3 id="pace">How is a day paced?</h3>
      <p>
        A cap says how many, not when. Ask how a day&rsquo;s allowance is spread: our own first live account was refused invitations
        for days after sending seven in 27 minutes inside its cap, as{" "}
        <Link href="/guides/is-linkedin-automation-safe#seven-in-27">our safety guide explains</Link>. Nora now divides a
        day&rsquo;s allowance across your working hours. Ask too what happens on LinkedIn&rsquo;s first &ldquo;try again later&rdquo;: hours of
        silence, or another attempt in minutes.
      </p>

      <h3 id="approval">Does a human approve strategy, copy and launch?</h3>
      <p>
        The safest tools make three decisions yours: the audience, the words and the launch. A tool that writes its own strategy
        should not also approve it, and a campaign should arrive as a draft you can read, not something already running. Ask to
        see five notes from one campaign side by side; if they are the same sentence with a different name, it personalizes a
        template, not a message. In Nora each note is written from the person&rsquo;s own details, in {INVITE_NOTE_MAX_CHARS}{" "}
        characters or fewer, with the details it used shown on the review screen.
      </p>

      <h3 id="twice">Does it ever contact someone twice?</h3>
      <p>
        The second message a stranger gets from the same company under a different pretext makes the first look like a mail
        merge. Ask whether a person contacted by one campaign can be reached by another, and whether exclusions are checked
        immediately before each send or only when a list is built. In Nora, once somebody has been contacted from a workspace, no
        campaign can invite them again, checked right before the send.
      </p>

      <h3 id="opt-outs">How are opt-outs detected?</h3>
      <p>
        &ldquo;Please remove me&rdquo; must stop everything, every time. Ask whether that depends on the model reading the message
        correctly, or whether there is a plain check in code as well. Nora does both: an opt-out phrase is caught before any model
        is asked, and the model&rsquo;s reading is a second line, not the only one.
      </p>

      <h3 id="invent">Can it invent links or meeting times?</h3>
      <p>
        Language models write a plausible date or URL fluently and wrongly. Ask where offered meeting times come from, and what
        stops a made-up link or price. In Nora the times offered come only from a list of free slots computed from your calendar,
        booking re-checks the slot before it is taken, and a draft containing a link the agent was not given is held for you
        rather than sent.
      </p>
      <Callout tone="safety">
        <p>
          The guide to the safest LinkedIn automation tool, linked at the end of this page, turns these into eight checks
          and a table of what each vendor publishes.{" "}
          <Link href="/guides/cloud-vs-browser-extension-linkedin-automation">Cloud vs Chrome extension automation</Link> covers
          the architecture question, which matters less than these.
        </p>
      </Callout>

      <h2 id="reviews">What AI SDR reviews complain about</h2>
      <p>
        Read the low and middling reviews on the{" "}
        <a href="https://www.g2.com/categories/ai-sdrs" rel="nofollow noopener" target="_blank">
          AI SDR category of a large software review site
        </a>{" "}
        and the same complaints come back across products, as of December 2026. Few are about the model being weak.
        Most are about what the tool was allowed to do with nobody checking, or what the buyer agreed to before seeing
        it work. Each one below can be caught before you pay, with a question from this guide or a step from the test
        at the end.
      </p>
      <CompareTable
        caption="Common complaints in public AI SDR reviews, December 2026, and how to catch each one first"
        columns={["What reviewers describe", "How to catch it before you sign"]}
        rows={COMPLAINTS}
      />
      <p>
        Two cautions when you read reviews yourself. Many pages titled as a review of one AI SDR are written by a rival
        selling its own, so read reviews posted by named users on a review site, not articles. And a category average
        mixes email agents with LinkedIn tools, so filter for reviewers who used the product on LinkedIn. A complaint
        about a restricted profile from one of them tells you more than ten five-star ratings for email volume.
      </p>

      <h2 id="approaches">Best AI SDR tools: the main approaches compared</h2>

      <h3 id="email-first">Email-first AI SDRs</h3>
      <p>
        Autonomous agents that prospect, research and write across channels, built around email. The best known are pitched
        at replacing outbound SDR capacity; others offer a choice between autonomous and reviewed sending. LinkedIn is one
        channel among several. Their strength is volume and research across email; if LinkedIn is your main channel, put the
        seven questions above to them before you sign. The multichannel agents priced by active contacts belong here too:
        each runs LinkedIn steps inside an email-led sequence.
      </p>

      <h3 id="linkedin-first">LinkedIn-first AI SDRs</h3>
      <p>
        Agents built around LinkedIn: they plan the audience, write per person, follow up and handle replies, with
        LinkedIn&rsquo;s limits as the central constraint. Most publish per-seat pricing, and some add email on higher
        tiers. Nora is one of them: LinkedIn only, approval-first and free to try for {TRIAL_DAYS} days. They suit founders,
        consultants and small teams for whom LinkedIn is the channel that works.
      </p>

      <h3 id="sequence-tools">LinkedIn sequence tools</h3>
      <p>
        Tools that send connection requests and a fixed series of follow-ups, increasingly with AI writing help. You keep
        targeting, copy and replies. They are cheaper per account and give direct control of every step. Flat multi-sender
        pricing suits agencies; the per-user tools suit individuals and small teams who already know what they want to say.
        Scraping and data workflow tools are a different job again. Our{" "}
        <Link href="/alternatives">comparison of LinkedIn automation tools</Link> names the best-known ones in each group
        and sets them beside Nora.
      </p>

      <h2 id="tools">Each type of tool, side by side</h2>
      <p>
        What each kind of tool is, who it suits and how it treats LinkedIn, from the vendors&rsquo; own pages as of{" "}
        {PRICES_CHECKED}. No ratings: the seven questions above are the test, and you are better placed to run it than
        we are to score competitors. Data platforms are here because they are often shortlisted next to AI SDRs, though
        they send nothing themselves. Prices follow in <a href="#prices">one table</a>.
      </p>
      <ul className="ga1-tools">
        {CARDS.map((card) => {
          const tool = KIND_PRICES[card.kind];
          return (
            <li key={card.kind} className="ga1-tool">
              <h3 id={`tool-${card.slug}`}>{tool.name}</h3>
              <p>{card.what}</p>
              <dl>
                <div>
                  <dt>Best for</dt>
                  <dd>{card.suits}</dd>
                </div>
                <div>
                  <dt>On LinkedIn</dt>
                  <dd>{card.linkedin}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>

      <h2 id="prices">Prices as of October 2026, by type of tool</h2>
      <p>
        The ranges below come from vendors&rsquo; own published pricing pages, checked in {PRICES_CHECKED}, and are the
        same figures our <Link href="/guides/ai-sdr-pricing">AI SDR pricing guide</Link> uses. Check the live pricing page
        before you buy; these change often.
      </p>
      <CompareTable
        caption={`AI SDR and LinkedIn outreach tool prices by type, as published in ${PRICES_CHECKED}`}
        columns={["Pricing model", "Reported price", "Billing"]}
        rows={PRICES}
      />
      <CostBars
        caption={`The lowest published entry price of each kind of tool, as a yearly cost, as of ${PRICES_CHECKED}`}
        bars={ENTRY_BARS}
      />
      <p>
        Read the bars as floors, not quotes. The sequence tool bar is one account without Sales Navigator, which adds
        about ${SALES_NAV_MONTHLY} a month if you need its filters. The contact-priced bar covers 1,000 people a month, and
        on LinkedIn alone one account needs {WEEKS_FOR_ENTRY_CONTACTS} weeks to invite that many at{" "}
        {PUBLIC_LIMITS.invitesPerWeek} a week. The annual tier is paid for the year, so the first-year commitment is the
        full bar whatever the tool delivers.
      </p>
      <p>
        Price the plan at the volume your account can safely send, not the volume the plan allows. LinkedIn limits how many
        invitations an account can send, and its{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a550555" rel="nofollow noopener" target="_blank">
          help page on reaching the invitation limit
        </a>{" "}
        gives no number as of December 2026. Nora never sends more than {PUBLIC_LIMITS.invitesPerWeek} a week from one
        account, however many credits a plan includes.
        The pricing guide compares these with the cost of hiring, including a worked cost-per-meeting example, and{" "}
        <Link href="/guides/ai-sdr-vs-human-sdr">AI SDR vs human SDR</Link> covers when a person is still the better hire.
      </p>

      <h2 id="who-suits">Who each suits</h2>
      <ul>
        <li>
          <strong>You sell to people who answer email, have budget and want volume:</strong> an email-first agent. Negotiate a
          short first term.
        </li>
        <li>
          <strong>You run outreach for clients from many LinkedIn profiles:</strong> a multi-sender sequence tool with flat pricing.
        </li>
        <li>
          <strong>You are one person who writes well and wants control of every message:</strong> a low-cost sequence tool, used
          slowly.
        </li>
        <li>
          <strong>You are a founder, consultant or small team, LinkedIn is where your buyers answer, and you want the targeting,
          writing and replies done for you with your approval:</strong> a LinkedIn-first AI SDR.
        </li>
        <li>
          <strong>You cannot afford any restriction on your profile:</strong> none of them. Send by hand.
        </li>
      </ul>

      <h2 id="where-nora-fits">Where Nora fits, and where it does not (no email channel)</h2>
      <p>
        Nora is a LinkedIn-first AI SDR. It reads your website and drafts customer profiles; you approve one before anything is
        searched. It finds real people, opens each profile before it reaches the list, and writes one connection note per person.
        You launch the campaign. It sends inside the caps above, spread across your working hours, and drafts each reply from the
        facts you gave it for you to approve; switch on autopilot and the clean ones go out on their own. It offers meeting times
        only from the free slots in its booking calendar. Between conversations it likes and comments on your prospects&rsquo;
        posts, writes LinkedIn posts for your buyers each week with a designed graphic and publishes the ones you approve on a
        schedule, and withdraws old invitations nobody answered so LinkedIn keeps accepting new ones.{" "}
        <Link href="/how-it-works">How Nora works</Link> covers every step, and you can try it free for {TRIAL_DAYS} days with no
        card. The <Link href="/free-linkedin-automation-tool">free LinkedIn automation tool</Link> page says what the trial
        includes, and the <Link href="/pricing">pricing page</Link> lists the plans after it.
      </p>
      <p>What it does not do, as of October 2026:</p>
      <ul>
        <li>
          <strong>No email channel.</strong> Nora works on LinkedIn only. Following up by email with people who accept and go quiet
          is on the roadmap, not in the product. If your buyers live in their inbox, choose an email-first tool.
        </li>
        <li>
          <strong>Not built around dozens of senders in one place.</strong> Each LinkedIn account is connected by its own owner
          and runs under its own caps; an agency managing many client profiles is better served by a multi-sender tool.
        </li>
        <li>
          <strong>Clicks are not measured.</strong> Nora does not wrap your links in a tracking redirect.
        </li>
        <li>
          <strong>It does not read your Google Calendar.</strong> Its booking calendar knows the meetings it booked, the times you
          block out and any calendar feed you add, and nothing else; meetings booked on your own scheduling link are not counted.
        </li>
        <li>
          <strong>Search is only as precise as your LinkedIn tier.</strong> Without Sales Navigator, seniority and company size
          cannot be filtered, and the campaign names the filters it dropped before you launch.
        </li>
      </ul>

      <h2 id="test">A 30-minute test you can run on any tool</h2>
      <p>
        Six steps that put most of the seven questions to work on a trial account. Pacing needs a full day of sending to judge,
        so check the first day&rsquo;s send times separately.
      </p>
      <ol>
        <li>Connect an account and check what the first day&rsquo;s allowance is (caps and ramp).</li>
        <li>Build a campaign and read ten notes. Count how many could only be for that person (approval).</li>
        <li>Find the launch button and confirm nothing has gone out before you press it (approval).</li>
        <li>Send a test reply saying &ldquo;please remove me&rdquo; and see what happens next (opt-outs).</li>
        <li>Ask a pricing question that is not on your website and see whether it invents an answer (invented details).</li>
        <li>Add a contacted person to a second campaign and see whether they are dropped (repeat contact).</li>
      </ol>
      <p>Run it on Nora too: nothing is sent until you launch.</p>
    </ArticleLayout>
  );
}
