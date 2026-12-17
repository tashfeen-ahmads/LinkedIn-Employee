import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbSchema } from "@/components/schema";
import { Reveal } from "@/components/reveal";
import { AgentTimeline } from "@/components/agent-timeline";
import { Sequence, sequenceFor } from "@/components/sequence";
import { GateSimulator } from "@/components/gate-simulator";
import { NavIcon } from "@/components/icons";
import { PUBLIC_LIMITS, SITE, pageMeta } from "@/lib/site";
import { PLANS, TRIAL_DAYS } from "@/lib/plans";
import { TOUR_STAGES, YOUR_DECISIONS } from "@le/shared";
import { NORA, TEAM_MEMBER, type MemberKey } from "@/lib/team";
import { BRAND, MAX_SITE_PAGES } from "@le/shared";

/** The <title> and the H1, word for word (owner rule, docs/seo/RULEBOOK.md). */
const TITLE = "How an AI SDR works: LinkedIn automation with your approval";

/** The plan that holds every reply for a person (rule 67), named from lib/plans.ts. */
const PRO_NAME = PLANS.find((plan) => plan.key === "pro")!.name;

export const metadata: Metadata = pageMeta({
  title: TITLE,
  description:
    "How an AI SDR for LinkedIn works, step by step: you approve the strategy, the words and the launch, and Nora's team does the rest inside safe limits.",
  path: "/how-it-works",
});

/*
 * The four the product's dashboard introduces, with the detail this page has
 * room for. Names come from `lib/team.ts`; what each one hands over is said
 * here because it is the point of this page.
 *
 * Each wears the icon of the screen its work lands on rather than an initial:
 * Sage and Scout share a first letter, and two identical "S" plates side by
 * side read as one teammate drawn twice.
 */
const AGENTS: ReadonlyArray<{
  key: MemberKey | null;
  name: string;
  icon: string;
  job: string;
  detail: string;
  output: string;
  then: string;
}> = [
  {
    key: "sage",
    name: `${TEAM_MEMBER.sage.name}, the strategist`,
    icon: "strategies",
    job: "Learns what you sell and to whom",
    detail:
      "Reads your website and LinkedIn page, then writes a business profile and three to five customer strategies: the pains, the buying signals, the opening angles and the search filters. Ask for more and it extends the list.",
    output: "Business profile, 3 to 5 strategies, search filters",
    then: "You approve one, and only that starts the search.",
  },
  {
    key: "scout",
    name: `${TEAM_MEMBER.scout.name}, the prospector`,
    icon: "prospects",
    job: "Finds the people",
    detail:
      "Searches with Sales Navigator if your account has it, and regular LinkedIn search if not. Opens every profile before it reaches the list, removes anyone you have already contacted or excluded, and scores the rest on fit. Filters it could not apply are named on the campaign.",
    output: "Ranked prospects with reasons, filters it could not apply",
    then: "Quinn gets a ranked list of real, checked people.",
  },
  {
    key: "quinn",
    name: `${TEAM_MEMBER.quinn.name}, the campaign writer`,
    icon: "campaigns",
    job: "Writes to each person",
    detail:
      "Builds the campaign and writes every connection note from that person's own headline, role and company, plus the follow-ups. Split a campaign across angles and it keeps the groups even, so a result means something. It hands you a draft, never a running campaign.",
    output: "A note per person, follow-ups, angles to test",
    then: "You approve the words, then one click launches it. Inside your sending hours the first invitation goes within seconds, or after its profile view when views are on.",
  },
  {
    key: "reese",
    name: `${TEAM_MEMBER.reese.name}, the outreach lead`,
    icon: "inbox",
    job: "Sends, answers and books",
    detail:
      "Sends invitations and follow-ups under daily caps, spread across your working hours. Reads every reply before writing anything and drafts answers only from the documents you gave it. Offers only times you have open. Between conversations it likes and comments on your prospects' posts, publishes the posts you approve on a schedule, and withdraws invitations nobody answered.",
    output: "Paced invitations, drafted replies, booked meetings, likes, comments and posts",
    then: "Meetings it books land on your calendar and, if you chose to check replies, drafts wait in your Inbox.",
  },
  {
    key: null,
    name: "You",
    icon: "meetings",
    job: "Close",
    detail:
      "Booked meetings appear on your Meetings page with who the person is and why they matched, so you open the call knowing why they said yes.",
    output: "A booked meeting, context to open with",
    then: "The part that was never going to be automated.",
  },
];

/*
 * Where Nora learns a business, in the order a research run reads them
 * (rules 74 and 78). Every number is the crawler's own constant.
 */
const LEARN_SOURCES: ReadonlyArray<{ title: string; detail: string; fallback: string }> = [
  {
    title: `Your website, up to ${MAX_SITE_PAGES} pages`,
    detail:
      "It starts at the address you give and reads the site's robots.txt first, skipping any page the site asks bots to leave alone. Then it follows your sitemap and your own links, stays on your site, and reads the pages most likely to say what you sell before the rest. Menus and footers are kept, because that is where many small businesses list their services.",
    fallback:
      "A site drawn in the browser with JavaScript returns almost no text, and it tells you so and asks you to add what is missing. If no page can be read at all, a few sentences in your own words are enough to start.",
  },
  {
    title: "Your LinkedIn company page, once LinkedIn is connected",
    detail: `A company page cannot be read like a website, so ${BRAND.name} asks for it through your own connected account: the description, industry, company size, specialties and website. It is read automatically once, soon after you connect, in a fresh run together with your website, and the facts it adds wait for your check like the rest. Reading a company page notifies nobody, so it does not count against the profile views ${BRAND.name} allows itself each day.`,
    fallback:
      "If the page cannot be read, the run carries on with your website alone. With no website at all, the company page can start a run on its own once LinkedIn is connected.",
  },
  {
    title: "Your own words",
    detail:
      "A box for who you sell to, what you charge and what makes you different. It is optional when you gave a website, and it is the place for anything your site does not say, such as pricing that sits behind a login.",
    fallback: "A website or a few sentences is needed to start.",
  },
];

/**
 * Where this page already shows a stage's detail higher up (the sample
 * sequence in the hero, the reply check), the stage list points back to it
 * instead of saying it twice. The in-app tutorial keeps the full text.
 */
const STAGE_TEXT_HERE: Partial<Record<string, { text?: string; caveat?: string }>> = {
  business: {
    text: "Sage reads your site and drafts the strategies, as described under Who does what.",
    caveat: "Anything your site does not say goes in the box described above, or no message will mention it.",
  },
  build: { text: "Scout finds and checks the people and Quinn writes their notes, as described under Who does what." },
  words: { text: "The second decision above: you approve the words that go out under your name." },
  accept: {
    text: "It checks for new connections and writes to each person who accepted, as the first message in the sample above shows.",
    caveat: "LinkedIn sends no signal the moment somebody accepts, so the hourly check is a limit of the platform, not a setting.",
  },
  reply: {
    text: "Reese drafts each reply. Whether it waits in your Inbox or sends and books on its own is the choice you made at launch.",
    caveat: "It may never invent a price, a date or a link, and whatever the setting, the holds in the reply check above still apply.",
  },
};

/** The stage's own word for whose it is. */
function ownerLabel(owner: (typeof TOUR_STAGES)[number]["owner"]): string {
  if (owner === "agent") return "Runs by itself";
  if (owner === "setup") return "Once, at signup";
  if (owner === "outside") return "Yours";
  return "Your decision";
}

export default function HowItWorksPage() {
  return (
    <>
      <BreadcrumbSchema
        trail={[
          { name: "Home", path: "/" },
          { name: "How it works", path: "/how-it-works" },
        ]}
      />

      {/*
        The hero carries the one picture that explains the product fastest:
        what a single prospect actually receives, drawn by the same function
        the campaign screen uses, with the timings the product owns.
      */}
      <section className="mk-page-hero hero-wash nx-dark">
        <div className="container hiw-hero">
          <div className="mk-page-hero-inner">
            <nav className="mk-crumb hiw-hero-crumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">How it works</span>
            </nav>
            <h1>{TITLE}</h1>
            <div className="mk-page-lede">
              <p>
                {BRAND.name} is an <Link href="/">AI SDR for LinkedIn</Link> that works under your own
                name. You approve a strategy, the words and the launch, and nothing is sent before that.{" "}
                {BRAND.name}&rsquo;s team does the rest, inside daily limits nobody can raise.
              </p>
            </div>
            <div className="mk-actions">
              <Link href={`${SITE.app}/signup`} className="btn large">
                Start a {TRIAL_DAYS}-day free trial
              </Link>
              <Link href="/linkedin-automation-limits" className="mk-textlink">
                Read the limits <span aria-hidden="true">→</span>
              </Link>
            </div>
            <dl className="hiw-glance">
              <div>
                <dt>Decisions that are yours</dt>
                <dd className="mk-num">{YOUR_DECISIONS.length}</dd>
              </div>
              <div>
                <dt>Invitations a day</dt>
                <dd className="mk-num">
                  {PUBLIC_LIMITS.invitesPerDayStart} to {PUBLIC_LIMITS.invitesPerDayMax}
                </dd>
              </div>
              <div>
                <dt>Weekly ceiling</dt>
                <dd className="mk-num">{PUBLIC_LIMITS.invitesPerWeek}</dd>
              </div>
            </dl>
          </div>
          <figure className="card raised hiw-hero-card">
            <figcaption className="hiw-card-title">What one prospect receives</figcaption>
            <Sequence
              steps={sequenceFor({
                // Profile views before an invitation are off until a workspace turns them on.
                warmUp: false,
                connectionNote:
                  "Hi Priya, saw you run partnerships at Calder & Finch. Curious how you keep track of who actually sends you work.",
                steps: [
                  {
                    step_number: 1,
                    delay_days: 0,
                    message:
                      "Thanks for connecting, Priya. Is partner referrals something you own there, or does it sit with marketing?",
                  },
                  {
                    step_number: 2,
                    delay_days: 4,
                    message:
                      "No worries if the timing is off. Here is the short version if it is ever useful: {{cta_link}}",
                  },
                ],
              })}
            />
          </figure>
        </div>
      </section>

      {/*
        The three, said before anything else rather than left to be counted
        out of the stages. Each is a gate in the code rather than a promise in
        a paragraph.
      */}
      <section className="mk-section">
        <div className="container mk-stack">
          <header className="mk-head">
            <h2 className="mk-h2">What actually needs you</h2>
            <p className="mk-lede">
              Three decisions. Everything else can run without you, apart from posts, which wait for your
              yes, and replies, answered just below. You can take any of it over: cut names off a list, or
              write a reply yourself.
            </p>
          </header>
          <ol className="mk-index">
            {YOUR_DECISIONS.map((decision, index) => (
              <li key={decision.title}>
                <span className="mk-index-n mk-num" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="mk-index-main">
                  <h3>{decision.title}</h3>
                  <p>{decision.detail}</p>
                </div>
                <p className="mk-index-why">
                  <strong>Why you and not us.</strong> {decision.because}
                </p>
              </li>
            ))}
          </ol>
          {/*
            The question buyers ask first, answered in the product's own words:
            the first-launch choice (reply-handling-choice.tsx, rules 65 and 79),
            Pro holding every reply (rule 67), strategies and Launch gating (rule 9).
          */}
          <div className="mk-prose">
            <h3>Does {NORA} send messages without my approval?</h3>
            <p>
              Nothing goes out until you approve the words and press Launch. Invitations and follow-ups then
              send on their own from those approved lines. At first launch you pick &ldquo;I&rsquo;ll check
              each reply first&rdquo;, ticked by default, or &ldquo;Let {NORA} run it and fill my
              calendar&rdquo;, which answers and books itself, except the holds below. On {PRO_NAME}, every
              reply waits.
            </p>
          </div>
        </div>
      </section>

      {/*
        The learn-your-business step (rules 74 and 78), said as the code does
        it: apps/worker/src/jobs/site-research.ts reads the site and the
        company page, packages/shared/src/site-facts.ts keeps only facts whose
        page was read, and nothing reaches a writer until the owner confirms.
      */}
      <section className="mk-section">
        <div className="container mk-stack">
          <header className="mk-head">
            <h2 className="mk-h2">{BRAND.name} reads your website and LinkedIn page first</h2>
            <p className="mk-lede">
              Before it writes a word, {BRAND.name} learns what you sell from what you have already
              published. You check what it found, and none of it reaches a message until you confirm it.
            </p>
          </header>
          <ol className="mk-index">
            {LEARN_SOURCES.map((source, index) => (
              <li key={source.title}>
                <span className="mk-index-n mk-num" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="mk-index-main">
                  <h3>{source.title}</h3>
                  <p>{source.detail}</p>
                </div>
                <p className="mk-index-why">
                  <strong>When it cannot.</strong> {source.fallback}
                </p>
              </li>
            ))}
          </ol>
          <div className="mk-prose">
            <p>
              LinkedIn&rsquo;s help center recommends that every Page list its industry, company
              size, description and website URL, as of December 2026, in its guide to{" "}
              <a
                href="https://www.linkedin.com/help/linkedin/answer/a553372/"
                rel="nofollow noopener"
                target="_blank"
              >
                completing a LinkedIn Page
              </a>
              . {BRAND.name} reads those four fields plus your specialties, so a page you keep up to
              date can fill gaps your website leaves.
            </p>
            <h3>What it writes down</h3>
            <p>
              From those pages {BRAND.name} writes down six things: the services you offer, how you
              charge, who you serve, your proof (case studies, testimonials, named clients, results and
              awards, with quotes kept word for word), what makes you different, and how you sound, with
              up to three sentences copied from your own site. A price is written down only when a page
              states one. If none does, pricing reads &ldquo;Not published&rdquo; rather than a guess.
            </p>
            <p>
              Every fact carries a link to the page it came from. If the model names a page that was
              never read, the fact is dropped, because a fact with a made-up page is worse than no fact
              at all.
            </p>
            <h3>You confirm before any message uses it</h3>
            <p>
              The facts arrive as a draft, each with its page linked so you can check it. Correct
              anything wrong, tick Remove on anything you do not want said, then confirm. That press is
              the only thing that marks your business profile approved, and until then no writer
              receives anything taken from your pages. It is part of setup rather than one of the three decisions above,
              and you can read your site again and correct the facts later from your company profile.
            </p>
            <p>
              The list of who you serve deserves the most care: it is where your{" "}
              <Link href="/guides/ideal-customer-profile-for-linkedin">ideal customer profile for LinkedIn</Link>{" "}
              begins. Once confirmed, the facts go to every writer. Each note, follow-up and reply is
              written from your facts and from what {BRAND.name} read about the person it is for. That
              is what lets{" "}
              <Link href="/guides/ai-personalized-linkedin-messages">AI personalized LinkedIn messages</Link>{" "}
              connect their business to yours instead of repeating their headline.
            </p>
          </div>
        </div>
      </section>

      <section className="mk-section hm-band-dark nx-dark">
        <div className="container mk-stack">
          <header className="mk-head">
            <h2 className="mk-h2">Who does what</h2>
            <p className="mk-lede">
              {BRAND.name}&rsquo;s team is four jobs with names, each handing its work to the next.
              None of them pretends to be a person: every message goes out under your own
              name.
            </p>
          </header>
          <ol className="mk-team">
            {AGENTS.map((agent) => (
              <li key={agent.name} className={agent.key ? "mk-team-card" : "mk-team-card is-you"}>
                <div className="mk-team-head">
                  <span className="hiw-avatar" aria-hidden="true">
                    <NavIcon name={agent.icon} />
                  </span>
                  <div>
                    <h3>{agent.name}</h3>
                    <p className="mk-muted">{agent.job}</p>
                  </div>
                </div>
                <p>{agent.detail}</p>
                <dl className="mk-team-out">
                  <div>
                    <dt>Hands over</dt>
                    <dd>{agent.output}</dd>
                  </div>
                  <div>
                    <dt>Then</dt>
                    <dd>{agent.then}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ol>
        </div>
      </section>


      <section className="mk-section">
        <div className="container mk-stack">
          <header className="mk-head">
            <h2 className="mk-h2">Watch one campaign, day by day</h2>
            <p className="mk-lede">
              Step through one example. Each step names who acted, and the square markers are the
              moments that wait for you.
            </p>
          </header>
          <Reveal>
            <AgentTimeline />
          </Reveal>
        </div>
      </section>

      <section className="mk-section hm-band-dark nx-dark">
        <div className="container mk-stack">
          <header className="mk-head">
            <h2 className="mk-h2">It knows when to stop</h2>
            <p className="mk-lede">
              Anyone can draft a reply. What matters is what it refuses to answer. Type something a
              prospect might send and watch which rule catches it.
            </p>
          </header>
          <GateSimulator />
        </div>
      </section>

      {/*
        The same list the tutorial inside the app renders, from
        packages/shared/src/tour.ts, caveats included: every limit below is one
        a customer meets in week one, and meeting it having been told is a
        different experience from meeting it having been sold the opposite.
      */}
      <section className="mk-section">
        <div className="container mk-stack">
          <header className="mk-head">
            <h2 className="mk-h2">Step by step, including the parts we cannot do</h2>
            <p className="mk-lede">Every stage from signing up to closing, marked with whose it is.</p>
          </header>

          <ol className="hiw-steps">
            {TOUR_STAGES.map((stage, index) => (
              <li key={stage.id} className="hiw-step">
                <span className="hiw-step-n mk-num" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="hiw-step-body">
                  <h3>{stage.title}</h3>
                  <span className="hiw-step-owner">{ownerLabel(stage.owner)}</span>
                  <p>{STAGE_TEXT_HERE[stage.id]?.text ?? (stage.owner === "decision" ? stage.youDo : stage.weDo)}</p>
                  <p className="hiw-step-caveat">
                    <strong>Worth knowing.</strong> {STAGE_TEXT_HERE[stage.id]?.caveat ?? stage.caveat}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <p className="hiw-note">
            <strong>Sending is capped the whole way through.</strong> Whatever a campaign asks for,
            those caps hold for every campaign on the account combined. <Link href="/linkedin-automation-limits">Why those numbers</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
