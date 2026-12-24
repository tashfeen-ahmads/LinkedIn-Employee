import type { Metadata } from "next";
import { ArticleSchema, BreadcrumbSchema, FaqSchema } from "@/components/schema";
import Link from "next/link";
import { PAGES, PUBLIC_LIMITS, pageMeta } from "@/lib/site";
import { Faq, Glance, PageHero } from "@/components/marketing";
import { CompareTable } from "@/components/article";
import { WarmupRamp } from "@/components/diagrams";
import { DailyRanges, type DailyRange } from "@/components/seo/media-figures";
import { Forecast } from "@/components/forecast";
import { formatDate } from "@/lib/format";
import { BRAND, FREE_NOTES_PER_MONTH, LINKEDIN_LIMITS } from "@le/shared";

const DESCRIPTION =
  "The LinkedIn connection request limit per day and per week, why acceptance rate beats volume, and the warning signs that come before a restriction.";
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

/** The weekly ceiling carried across an average month: 52 weeks over 12 months. */
const MONTHLY_AVERAGE = Math.round((PUBLIC_LIMITS.invitesPerWeek * 52) / 12);

/** LinkedIn's published network size limit (LinkedIn Help answer 4800, checked December 2026). */
const CONNECTION_CAP = 30_000;

/** Years at the full weekly ceiling to reach the cap from zero, even if every invitation were accepted. */
const YEARS_TO_CAP = Math.round(CONNECTION_CAP / (PUBLIC_LIMITS.invitesPerWeek * 52));

const FAQ = [
  {
    q: "How many LinkedIn connection requests can I send per day in 2026?",
    a: `Most guidance puts it at 20 to 25 a day for an established account, with a new account starting nearer 10 and climbing over several weeks. ${BRAND.name} starts every account at ${PUBLIC_LIMITS.invitesPerDayStart} and ramps it over ${PUBLIC_LIMITS.warmupWeeks} weeks. A fully warmed account may send up to ${PUBLIC_LIMITS.invitesPerDayMax} on a single day, but never more than ${PUBLIC_LIMITS.invitesPerWeek} in a week, which averages ${WEEKDAY_AVERAGE} a day across a five-day working week.`,
  },
  {
    q: "What is the weekly connection request limit?",
    a: `LinkedIn does not publish one. Most guidance puts the weekly ceiling at 100 to 200, depending on the account. ${BRAND.name} holds every account to ${PUBLIC_LIMITS.invitesPerWeek} a week, the bottom of that range, because the weekly figure is the one that catches people who spread a large daily number across a few days.`,
  },
  {
    q: "When does the LinkedIn connection limit reset?",
    a: "LinkedIn does not say. The common reading is a rolling window: an invitation sent on a Tuesday stops counting the following Tuesday. Plan as if it rolls, because that reading keeps you safe whichever one is true.",
  },
  {
    q: "Does acceptance rate matter more than volume?",
    a: `Yes. LinkedIn's help center lists invitations that go ignored or get marked as spam among the reasons it restricts an account, and it names no plan or volume that is exempt. A common rule of thumb treats 30% acceptance or better as healthy and a rate sliding toward 15% as a warning, whatever the volume.`,
  },
  {
    q: "Will LinkedIn restrict my account without warning?",
    a: "It can, but there is often a short window first where the account behaves oddly: search results thinning, invitations silently failing, an unexpected verification screen. LinkedIn does not publish these signs, so treat any of them as the cue to stop sending for a few days.",
  },
  {
    q: "Is LinkedIn automation against the terms of service?",
    a: "LinkedIn's user agreement prohibits automated access, and no tool can promise zero risk. The most a tool can do is stay well under the commonly cited numbers, keep acceptance high, and pause at the first sign of pushback.",
  },
  {
    q: "How many connection requests can I send per month?",
    a: `LinkedIn publishes no monthly figure. The usual weekly guidance of 100 to 200 works out to about 430 to 870 a month. ${BRAND.name}'s weekly ceiling of ${PUBLIC_LIMITS.invitesPerWeek} averages about ${MONTHLY_AVERAGE} a month across a year, and a new account sends fewer than that in its first weeks, while its daily cap is still climbing.`,
  },
  {
    q: "What is the difference between a LinkedIn message and an InMail?",
    a: "A message goes to a first-degree connection, someone who accepted your invitation, and it costs nothing. An InMail goes to someone you are not connected to and uses a credit. As of December 2026, LinkedIn gives Premium Business 15 InMail credits a month and Sales Navigator Core 50, and no free plan appears on its credit list.",
  },
];

/** The commonly cited daily ranges, said once: the table and the drawn figure both read them. */
const CITED_DAILY = { invites: [20, 25], messages: [50, 100], profileViews: [80, 150] } as const;
const range = ([low, high]: readonly [number, number]) => `${low} to ${high}`;

/** The table: the industry's figures beside ours, ours read from the constants. */
const LIMIT_ROWS = [
  {
    label: "Connection requests a day",
    values: [range(CITED_DAILY.invites), `${PUBLIC_LIMITS.invitesPerDayStart} rising to ${PUBLIC_LIMITS.invitesPerDayMax}`],
  },
  { label: "Connection requests a week", values: ["100 to 200", `${PUBLIC_LIMITS.invitesPerWeek}`] },
  { label: "Connection requests a month", values: ["About 430 to 870", `About ${MONTHLY_AVERAGE} on average`] },
  { label: "Messages a day", values: [range(CITED_DAILY.messages), `${PUBLIC_LIMITS.messagesPerDay}`] },
  { label: "Profile views a day", values: [range(CITED_DAILY.profileViews), `${LINKEDIN_LIMITS.profileViewsPerDay}`] },
  { label: "Warm-up before full volume", values: ["2 to 4 weeks", `${PUBLIC_LIMITS.warmupWeeks} weeks`] },
  {
    // A warning, not a cap: nothing stops sending at this rate, it raises an alert.
    label: "Healthy acceptance rate",
    values: ["Above 30%", `Alert below ${PUBLIC_LIMITS.healthyAcceptance}%`],
  },
];

const DAILY_ROWS: readonly DailyRange[] = [
  {
    label: "Connection requests",
    cited: CITED_DAILY.invites,
    cap: [PUBLIC_LIMITS.invitesPerDayStart, PUBLIC_LIMITS.invitesPerDayMax],
    capText: `${PUBLIC_LIMITS.invitesPerDayStart} rising to ${PUBLIC_LIMITS.invitesPerDayMax}`,
  },
  { label: "Messages", cited: CITED_DAILY.messages, cap: PUBLIC_LIMITS.messagesPerDay, capText: `${PUBLIC_LIMITS.messagesPerDay}` },
  {
    label: "Profile views",
    cited: CITED_DAILY.profileViews,
    cap: LINKEDIN_LIMITS.profileViewsPerDay,
    capText: `${LINKEDIN_LIMITS.profileViewsPerDay}`,
  },
];

/**
 * What a paid plan changes, in LinkedIn's own figures as of December 2026:
 * notes from Help answers a550555 and a563153 (they disagree; FREE_NOTES_PER_MONTH is the lower), InMail from Help answer a541643.
 */
const PLAN_ROWS = [
  { label: "Free (Basic)", values: [`${FREE_NOTES_PER_MONTH} to 5 a month`, "None", "None"] },
  { label: "Premium Career", values: ["Every invitation", "5", "15"] },
  { label: "Premium Business", values: ["Every invitation", "15", "45"] },
  { label: "Sales Navigator Core", values: ["Not listed", "50", "150"] },
];

const SIGNS = [
  {
    sign: "Invitations stop being accepted at the usual rate",
    why: "Usually the first thing to move. A rate sliding toward 15% is a targeting or copy problem that becomes a safety problem.",
  },
  {
    sign: "Search returns fewer results than it did",
    why: "Commercial search limits are applied quietly. Fewer results for the same query can be a soft throttle rather than a coincidence.",
  },
  {
    sign: "An unexpected verification or captcha screen",
    why: "The platform is checking whether a human is present. Sending on after one of these is the quickest way to turn a check into a restriction.",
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
              LinkedIn does not publish a daily connection request limit. Most guidance puts a safe
              pace at 20 to 25 requests a day and 100 to 200 a week. LinkedIn does not say when the
              week resets either; most reports describe a rolling seven days. Its one hard number is a
              cap of {CONNECTION_CAP.toLocaleString("en-US")} first-degree connections. Beside each
              figure is the cap {BRAND.name}, an <Link href="/">AI SDR for LinkedIn</Link>, enforces for
              every account.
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
            <p>
              Yes, LinkedIn limits the number of connection requests you can send. It also limits the
              number of connections you can have, and the two are easy to mix up. The request limit
              covers invitations you send, and LinkedIn does not publish the number. The{" "}
              <a href="#connection-cap">connection cap</a> covers people already in your network, and
              it is {CONNECTION_CAP.toLocaleString("en-US")}. The table below is about the first one,
              along with messages and profile views.
            </p>
            <CompareTable
              caption={`Commonly cited figures, and what ${BRAND.name} does`}
              columns={["Commonly cited as safe", `What ${BRAND.name} enforces`]}
              rows={LIMIT_ROWS}
            />
            <DailyRanges
              label="Commonly cited daily ranges for LinkedIn requests, messages and profile views, with the cap Nora sets for each"
              name={BRAND.name}
              rows={DAILY_ROWS}
              max={CITED_DAILY.profileViews[1]}
              caption={`Actions a day. The ranges are commonly cited estimates, not LinkedIn figures. ${BRAND.name}'s ${PUBLIC_LIMITS.invitesPerDayMax} is the most a fully warmed account can send on one day, not a daily pace: the limit of ${PUBLIC_LIMITS.invitesPerWeek} in any seven days averages ${WEEKDAY_AVERAGE} a day over a five-day week.`}
            />
            <p>
              One figure is above the usual guidance on purpose: a fully warmed account may send up
              to {PUBLIC_LIMITS.invitesPerDayMax} invitations on a single day. It cannot keep that
              up, because the weekly ceiling of {PUBLIC_LIMITS.invitesPerWeek} averages{" "}
              {WEEKDAY_AVERAGE} a day across a five-day week, and no account reaches that daily
              maximum until it has been sending for {PUBLIC_LIMITS.warmupWeeks} weeks. Everything
              else sits at or below the commonly cited figures, and the warm-up runs longer than usual. That is a deliberate trade: a
              campaign that runs for a year at 20 a day, about{" "}
              {(20 * 5 * 52).toLocaleString("en-US")} invitations, reaches far more people than one
              that runs for six weeks at 50, about {(50 * 5 * 6).toLocaleString("en-US")}, and then
              loses the account.
            </p>
            <p>
              The monthly row is the weekly figure carried across a month: {PUBLIC_LIMITS.invitesPerWeek}{" "}
              a week over 52 weeks, divided by 12, is about {MONTHLY_AVERAGE} a month. LinkedIn
              publishes no monthly number of its own, so any monthly figure you read elsewhere is the
              same arithmetic.
            </p>
            <p>
              Under a rolling seven days, each invitation stops counting a week after it was sent, so
              room comes back a day at a time rather than all at once on Monday. {BRAND.name} counts its ceiling of{" "}
              {PUBLIC_LIMITS.invitesPerWeek} the same way, so there is never a Monday refill to spend.
              Our guide to the{" "}
              <Link href="/guides/linkedin-weekly-invitation-limit">LinkedIn weekly invitation limit</Link>{" "}
              works through what each reading means for a real week.
            </p>
          </section>

          <section className="mk-article-block fx4-ramp">
            <WarmupRamp />
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm">LinkedIn limits by account type: free, Premium and Sales Navigator</h2>
            <p>
              Paying for LinkedIn changes less than most people expect.{" "}
              <a href="https://www.linkedin.com/help/linkedin/answer/a551012" rel="nofollow noopener" target="_blank">
                LinkedIn&rsquo;s page on invitation restrictions
              </a>{" "}
              says basic and Premium members are both subject to invitation limits, and it gives no
              higher weekly number for any plan. What a paid plan does change is how many invitations
              can carry a note, and how many InMail credits arrive each month. The figures below are
              LinkedIn&rsquo;s own, as of December 2026.
            </p>
            <CompareTable
              caption="What each LinkedIn plan includes, as of December 2026"
              columns={["Notes on invitations", "InMail credits a month", "Most InMail credits held"]}
              rows={PLAN_ROWS}
            />
            <p>
              LinkedIn&rsquo;s own pages disagree on the free note count.{" "}
              <a href="https://www.linkedin.com/help/billing/answer/a550555" rel="nofollow noopener" target="_blank">
                LinkedIn&rsquo;s page on reaching the invitation limit
              </a>{" "}
              says free members can add a personal note to five connection requests a month, while its{" "}
              <a href="https://www.linkedin.com/help/linkedin/answer/a563153" rel="nofollow noopener" target="_blank">
                page on personalizing invitations
              </a>{" "}
              says three. Both say Premium members can add one to every request. {BRAND.name} plans for
              the lower figure, {FREE_NOTES_PER_MONTH} a month, and once a free account has used its
              notes, invitations still go out, just without one. Our guide to the{" "}
              <Link href="/guides/linkedin-connection-note-character-limit">LinkedIn connection note character limit</Link>{" "}
              covers what fits in one.
            </p>
            <p>
              The InMail numbers come from{" "}
              <a href="https://www.linkedin.com/help/linkedin/answer/a541643" rel="nofollow noopener" target="_blank">
                LinkedIn&rsquo;s page on InMail credits
              </a>
              . A new batch arrives every month, and unused credits build up until you hold the number
              in the last column. An InMail that is accepted, declined or answered within 90 days gives
              its credit back, so you pay only for the ones that go unanswered. If you have no credits,
              there are free ways to{" "}
              <Link href="/guides/message-someone-on-linkedin-without-connecting">
                message someone on LinkedIn without connecting
              </Link>
              .
            </p>
            <p>
              {BRAND.name} does not send InMail, and it holds every account to the same weekly
              ceiling whatever the plan.
            </p>
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm">LinkedIn message limits: how many a day is safe</h2>
            <p>
              LinkedIn publishes no daily limit for messages to people you are already connected to.
              The figures online are estimates, mostly 50 to 100 a day, and they vary because nobody
              outside LinkedIn knows the real line. A safe number depends less on the count than on who
              gets the messages. A note to someone who accepted your invitation yesterday is expected.
              The same text pasted to a hundred old connections who never asked for it is how accounts
              get reported.
            </p>
            <p>
              {BRAND.name} caps every account at {PUBLIC_LIMITS.messagesPerDay} messages a day,
              follow-ups and replies counted together. That is the bottom of the usual range on
              purpose, and it is a separate allowance that never draws on the invitation budget. At the
              cap, a five-day working week tops out at {PUBLIC_LIMITS.messagesPerDay * 5} messages.
              Because {BRAND.name} writes only to people who accepted an invitation, the message count
              can never outrun the people who said yes. For how to space those messages, see our{" "}
              <Link href="/guides/linkedin-follow-up-sequence">LinkedIn follow-up sequence</Link> guide.
            </p>
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm">LinkedIn profile view limits and other daily actions</h2>
            <p>
              Viewing profiles has no published daily cap either. The nearest official rule is the{" "}
              <a href="https://www.linkedin.com/help/billing/answer/a564226" rel="nofollow noopener" target="_blank">
                commercial use limit
              </a>
              . On a free account, LinkedIn counts profile searches and some profile browsing each
              calendar month. Past a number it does not disclose, search is limited until midnight
              Pacific time on the first of the next month. Searching by name and browsing your own
              first-degree connections do not count. LinkedIn&rsquo;s own fix is an upgrade: the same page
              points members who hit the limit to Premium Business, Sales Navigator or Recruiter Lite.
            </p>
            <p>
              The figure most often quoted for safe profile views is 80 to 150 a day. {BRAND.name}{" "}
              views {LINKEDIN_LIMITS.profileViewsPerDay} a day at most, as a light warm-up before an
              invitation, from an allowance kept apart from the invitation cap. Likes and comments are
              held tighter still: {LINKEDIN_LIMITS.reactionsPerDay} likes and{" "}
              {LINKEDIN_LIMITS.commentsPerDay} comments a day, and only{" "}
              {LINKEDIN_LIMITS.commentsPerDayNew} comments a day in an account&rsquo;s first{" "}
              {LINKEDIN_LIMITS.commentsRampDays} days of sending. These are the cheapest actions on
              LinkedIn and the easiest to overdo, so they get the smallest numbers. If you prospect on
              a free account, our guide to{" "}
              <Link href="/guides/linkedin-prospecting-without-sales-navigator">LinkedIn prospecting without Sales Navigator</Link>{" "}
              shows how to work inside the search allowance.
            </p>
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm" id="connection-cap">The 30,000 connection cap</h2>
            <p>
              There is one hard number LinkedIn does publish. As of December 2026,{" "}
              <a href="https://www.linkedin.com/help/linkedin/answer/a551012" rel="nofollow noopener" target="_blank">
                LinkedIn&rsquo;s help center sets a network size limit
              </a>{" "}
              of {CONNECTION_CAP.toLocaleString("en-US")} first-degree connections for every member, and
              it recommends keeping only quality connections.
            </p>
            <p>
              Outreach alone will not get you there. At {BRAND.name}&rsquo;s weekly ceiling, even if
              every invitation were accepted, a new network would take about {YEARS_TO_CAP} years to
              reach the cap. The cap matters if your network is already large. Near{" "}
              {CONNECTION_CAP.toLocaleString("en-US")}, clearing out connections you no longer know
              leaves room for the people you are trying to reach.
            </p>
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm">Acceptance rate is the real limit</h2>
            <p>
              Volume is what operators watch. Acceptance is what LinkedIn watches. An account sending
              15 invitations a day at 12% acceptance is in more danger than one sending 25 at
              40%, because the first keeps reaching people who do not want to hear from it and the
              second does not. LinkedIn&rsquo;s invitation page names that as a cause of
              restriction; it says nothing about a safe volume.
            </p>
            <p>
              This is why targeting and copy are safety features rather than performance features. A
              vague ideal customer profile produces a list of near-misses, a list of near-misses
              produces a low acceptance rate, and a low acceptance rate produces a restriction.
            </p>
            <p className="fx4-rule">
              <strong>What {BRAND.name} does about it.</strong> Acceptance is checked every night for each
              account. Once there are enough invitations to judge, a rate below{" "}
              {PUBLIC_LIMITS.healthyAcceptance}% puts a warning in your daily summary email, while
              there is still time to fix the targeting rather than after the account is gone. It is
              a warning, not a cap: nothing stops sending at that number.
            </p>
          </section>

          <section className="mk-article-block is-wide">
            <h2 className="mk-h2-sm">Move the sliders until it hits the ceiling</h2>
            <p>
              Set a daily pace above {WEEKDAY_AVERAGE} and the weekly ceiling of{" "}
              {PUBLIC_LIMITS.invitesPerWeek} holds each rep&rsquo;s total down before the daily cap does.
            </p>
            <Forecast />
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm">The two or three days before a restriction</h2>
            <p>
              LinkedIn does not publish a warning sequence, but a restriction often follows a few days
              of odd behavior. A tool that only counts sends will go straight through that window,
              because it is not watching outcomes. These are the four signs to watch for.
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
              <strong>What {BRAND.name} does about it.</strong> Account health is checked every night and on the
              response to every single send. Anything other than a clean result pauses the account
              immediately and emails the rep. Sending resumes by itself once the platform reports
              the account healthy again.
            </p>
          </section>

          <section className="mk-article-block">
            <h2 className="mk-h2-sm">What no tool can promise</h2>
            <p>
              LinkedIn&rsquo;s user agreement prohibits automated access. That is a fact about the
              platform, not a detail a vendor can engineer away, and a tool that claims unlimited safe
              sending is making a promise it has no power to keep.
            </p>
            <p>
              What a tool can offer is this: stay far enough under the thresholds that the
              pattern is indistinguishable from a person working their own network, randomize the
              timing so it never looks like a scheduler, keep the acceptance rate high enough that
              nobody is reporting the messages, and stop the moment the platform pushes back. That is
              the whole safety model, and everything above is how it is enforced.
            </p>
            <p>
              These limits are the product: a campaign cannot raise them, and an account&rsquo;s own
              limits may only be set lower. The commonly cited figures are the
              industry&rsquo;s, not ours.
            </p>
          </section>
        </div>
      </article>

      <Faq items={FAQ} title="Common questions about LinkedIn limits" wide />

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
