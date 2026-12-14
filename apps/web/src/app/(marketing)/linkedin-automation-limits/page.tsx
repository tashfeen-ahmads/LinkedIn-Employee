import type { Metadata } from "next";
import { ArticleSchema, BreadcrumbSchema, FaqSchema } from "@/components/schema";
import Link from "next/link";
import { PAGES, PUBLIC_LIMITS, pageMeta } from "@/lib/site";
import { Faq, Glance, PageHero } from "@/components/marketing";
import { CompareTable } from "@/components/article";
import { WarmupRamp } from "@/components/diagrams";
import { Forecast } from "@/components/forecast";
import { formatDate } from "@/lib/format";
import { BRAND } from "@le/shared";

const DESCRIPTION =
  "The LinkedIn connection request limit per day and per week, why acceptance rate matters more than volume, and the warning signs that come before a restriction.";
const PATH = "/linkedin-automation-limits";
const PUBLISHED = "2026-09-10";
/** The sitemap's date for this page, so the schema and the sitemap never disagree. */
const UPDATED = PAGES.find((page) => page.path === PATH)!.updated;

/** The <title> and the H1, word for word (owner rule): keyword first, under 60 characters. */
const TITLE = "LinkedIn connection request limit in 2026: every number";

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: PATH });

/**
 * What the weekly ceiling works out to across a five-day working week.
 *
 * The daily cap at the top of the ramp is higher than the figure most guides
 * quote, and saying "we sit below every commonly cited figure" beside a table
 * showing 35 against 20 to 25 was a claim the page itself contradicted. The
 * accurate version is arithmetic: the week binds before the day does.
 */
const WEEKDAY_AVERAGE = Math.floor(PUBLIC_LIMITS.invitesPerWeek / 5);

const FAQ = [
  {
    q: "How many LinkedIn connection requests can I send per day in 2026?",
    a: `Most guidance puts it at 20 to 25 a day for an established account, with a new account starting nearer 10 and climbing over several weeks. We start every account at ${PUBLIC_LIMITS.invitesPerDayStart} and ramp it over ${PUBLIC_LIMITS.warmupWeeks} weeks. A fully warmed account may send up to ${PUBLIC_LIMITS.invitesPerDayMax} on a single day, but never more than ${PUBLIC_LIMITS.invitesPerWeek} in a week, which averages ${WEEKDAY_AVERAGE} a day across a five-day working week.`,
  },
  {
    q: "What is the weekly connection request limit?",
    a: `LinkedIn's own weekly ceiling sits around 100 to 200 depending on the account. We hold every account to ${PUBLIC_LIMITS.invitesPerWeek} a week, which is the bottom of that range, because the weekly figure is the one that catches people who spread a large daily number across a few days.`,
  },
  {
    q: "Does acceptance rate matter more than volume?",
    a: `Yes, and it is the part most people miss. Above roughly 30% acceptance an account reads as a person doing their job. Below about 15% it reads as a spammer regardless of how few invitations were sent. Volume is what people watch; acceptance is what LinkedIn watches.`,
  },
  {
    q: "Will LinkedIn restrict my account without warning?",
    a: "Rarely. There is usually a two to three day window where the account starts behaving oddly: search results thinning, invitations silently failing, an unexpected verification screen. That window is the chance to stop. An account that keeps sending through it is the one that gets restricted.",
  },
  {
    q: "Is LinkedIn automation against the terms of service?",
    a: "LinkedIn's user agreement prohibits automated access, and no tool can promise zero risk. What a tool can do is stay far enough under the thresholds that the behavior is indistinguishable from a person working their network, and stop the moment the platform pushes back. Anyone promising unlimited safe sending is selling you a restriction.",
  },
];

/** The table: the industry's figures beside ours, ours read from the constants. */
const LIMIT_ROWS = [
  {
    label: "Connection requests a day",
    values: ["20 to 25", `${PUBLIC_LIMITS.invitesPerDayStart} rising to ${PUBLIC_LIMITS.invitesPerDayMax}`],
  },
  { label: "Connection requests a week", values: ["100 to 200", `${PUBLIC_LIMITS.invitesPerWeek}`] },
  { label: "Messages a day", values: ["50 to 100", `${PUBLIC_LIMITS.messagesPerDay}`] },
  { label: "Warm-up before full volume", values: ["2 to 4 weeks", `${PUBLIC_LIMITS.warmupWeeks} weeks`] },
  {
    // A warning, not a cap: nothing stops sending at this rate, it raises an alert.
    label: "Healthy acceptance rate",
    values: ["Above 30%", `Alert below ${PUBLIC_LIMITS.healthyAcceptance}%`],
  },
];

const SIGNS = [
  {
    sign: "Invitations stop being accepted at the usual rate",
    why: "The first thing to move, and the metric LinkedIn weighs most heavily. A rate sliding toward 15% is a targeting or copy problem that becomes a safety problem.",
  },
  {
    sign: "Search returns fewer results than it did",
    why: "Commercial search limits are applied quietly. Fewer results for the same query is a soft throttle, not a coincidence.",
  },
  {
    sign: "An unexpected verification or captcha screen",
    why: "The platform is checking whether a human is present. Continuing to send after one of these is the single most reliable way to lose the account.",
  },
  {
    sign: "Invitations appear sent but never arrive",
    why: "A shadow limit. The interface accepts the action and nothing reaches the recipient, so the only visible symptom is a collapsing acceptance rate.",
  },
];

export default function LimitsPage() {
  return (
    <>
      <ArticleSchema headline={TITLE} description={DESCRIPTION} path={PATH} published={PUBLISHED} modified={UPDATED} />
      <BreadcrumbSchema
        trail={[
          { name: "Home", path: "/" },
          { name: "LinkedIn automation limits", path: PATH },
        ]}
      />
      <FaqSchema items={FAQ} />

      <PageHero
        crumb="LinkedIn limits"
        lede={
          <>
            <p>
              The safe numbers, where they come from, and the warning signs that arrive two or three
              days before a restriction does. The daily, weekly and warm-up caps below are also the
              ones {BRAND.name} refuses to exceed.
            </p>
            <p className="mk-caption">
              Published {formatDate(PUBLISHED)}. Updated <time dateTime={UPDATED}>{formatDate(UPDATED)}</time>
            </p>
          </>
        }
        aside={
          <Glance
            title={`What ${BRAND.name} enforces`}
            items={[
              { label: "New account", value: `${PUBLIC_LIMITS.invitesPerDayStart} invitations a day` },
              {
                label: "Warm-up",
                value: `Up to ${PUBLIC_LIMITS.invitesPerDayMax} a day over ${PUBLIC_LIMITS.warmupWeeks} weeks`,
              },
              { label: "Weekly ceiling", value: `${PUBLIC_LIMITS.invitesPerWeek} invitations` },
              { label: "Messages", value: `${PUBLIC_LIMITS.messagesPerDay} a day` },
              { label: "Acceptance alert", value: `Below ${PUBLIC_LIMITS.healthyAcceptance}%` },
            ]}
          />
        }
      >
        <h1>{TITLE}</h1>
      </PageHero>

      <article className="mk-section mk-article">
        <div className="container mk-article-grid">
          <section className="mk-article-block">
            <h2 className="mk-h2-sm">The LinkedIn connection request limit, and the other numbers</h2>
            <CompareTable
              caption={`Commonly cited figures, and what ${BRAND.name} does`}
              columns={["Commonly cited as safe", `What ${BRAND.name} enforces`]}
              rows={LIMIT_ROWS}
            />
            <p>
              One figure is above the usual guidance on purpose: a fully warmed account may send up
              to {PUBLIC_LIMITS.invitesPerDayMax} invitations on a single day. It cannot keep that
              up, because the weekly ceiling of {PUBLIC_LIMITS.invitesPerWeek} averages{" "}
              {WEEKDAY_AVERAGE} a day across a five-day week, and no account reaches that daily
              maximum until it has been sending for {PUBLIC_LIMITS.warmupWeeks} weeks. Everything
              else sits at or below the commonly cited figures. That is a deliberate trade: a
              campaign that runs for a year at twenty a day reaches far more people than one that
              runs for six weeks at fifty and then loses the account.
            </p>
          </section>

          <section className="mk-article-block fx4-ramp">
            <WarmupRamp />
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm">Acceptance rate is the real limit</h2>
            <p>
              Volume is what operators watch. Acceptance is what LinkedIn watches. An account sending
              fifteen invitations a day at 12% acceptance is in more danger than one sending thirty at
              40%, because the first is demonstrably contacting people who do not want to hear from it
              and the second is demonstrably not.
            </p>
            <p>
              This is why targeting and copy are safety features rather than performance features. A
              vague ideal customer profile produces a list of near-misses, a list of near-misses
              produces a low acceptance rate, and a low acceptance rate produces a restriction. The
              chain runs in that order every time.
            </p>
            <p className="fx4-rule">
              <strong>What we do about it.</strong> Acceptance is checked every night for each
              account. Once there are enough invitations to judge, a rate below{" "}
              {PUBLIC_LIMITS.healthyAcceptance}% puts a warning in your daily summary email, while
              there is still time to fix the targeting rather than after the account is gone. It is
              a warning, not a cap: nothing stops sending at that number.
            </p>
          </section>

          <section className="mk-article-block is-wide">
            <h2 className="mk-h2-sm">Move the sliders until it hits the ceiling</h2>
            <p>
              The daily slider stops at {PUBLIC_LIMITS.invitesPerDayMax} because the product stops
              there, and the weekly ceiling clamps the total underneath it.
            </p>
            <Forecast />
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm">The two or three days before a restriction</h2>
            <p>
              LinkedIn rarely restricts an account with no signal beforehand. There is almost always a
              window where things behave oddly first, and it is a window most tools sail straight
              through, because they are counting sends rather than watching outcomes.
            </p>
          </section>
          <ol className="mk-signs is-wide">
            {SIGNS.map((item) => (
              <li key={item.sign}>
                <h3>{item.sign}</h3>
                <p>{item.why}</p>
              </li>
            ))}
          </ol>
          <section className="mk-article-block">
            <p className="fx4-rule">
              <strong>What we do about it.</strong> Account health is checked every night and on the
              response to every single send. Anything other than a clean result pauses the account
              immediately and emails the rep. Sending resumes by itself once the platform reports
              the account healthy again.
            </p>
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm">What no tool can promise</h2>
            <p>
              LinkedIn&rsquo;s user agreement prohibits automated access. That is a fact about the
              platform, not a detail a vendor can engineer away, and any tool claiming unlimited safe
              sending is selling you a restriction with extra steps.
            </p>
            <p>
              What a tool can offer is this: stay far enough under the thresholds that the
              pattern is indistinguishable from a person working their own network, randomize the
              timing so it never looks like a scheduler, keep the acceptance rate high enough that
              nobody is reporting the messages, and stop the moment the platform pushes back. That is
              the whole safety model, and everything above is how it is enforced.
            </p>
            <p>
              These limits are the product. {BRAND.name}&rsquo;s own figures on this page (the daily
              and weekly caps, the message cap and the warm-up) come from the same rules the sender
              checks before each action. They are not settings a campaign can raise; an
              account&rsquo;s own limits may only be set lower. The commonly cited figures are the
              industry&rsquo;s, not ours.
            </p>
          </section>
        </div>
      </article>

      <Faq items={FAQ} title="Common questions about LinkedIn limits" />

      <section className="mk-section mk-article" aria-labelledby="conclusion">
        <div className="container mk-article-grid">
          <section className="mk-article-block">
            <h2 className="mk-h2-sm" id="conclusion">Conclusion</h2>
            <p>
              The daily number gets the attention, but the week and the acceptance rate are what decide
              whether an account keeps sending. Start low, let the ramp do its work, and treat a falling
              acceptance rate as the earliest warning you will get. If you want the arithmetic for your
              own account, the <Link href="/tools/linkedin-limit-calculator">LinkedIn limit calculator</Link>{" "}
              runs these same caps on your numbers.
            </p>
          </section>
        </div>
      </section>
    </>
  );
}
