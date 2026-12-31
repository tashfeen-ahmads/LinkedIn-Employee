import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable } from "@/components/article";
import { PUBLIC_LIMITS } from "@/lib/site";
import { Gb1Summary } from "@/components/seo/gb1-visuals";
import { ROLLING_EXAMPLE, RollingWindow } from "@/components/seo/gb2-rolling";
import { DEFAULT_WORKING_HOURS, INVITE_NOTE_MAX_CHARS, LINKEDIN_LIMITS } from "@le/shared";

const PATH = "/guides/linkedin-weekly-invitation-limit";

export const metadata: Metadata = articleMeta(PATH);

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WORKING_DAYS = DEFAULT_WORKING_HOURS.days.length;

/*
 * A fully warmed account spending every allowance the moment it is available:
 * the daily cap each working day, clamped by what is left of the week. This is
 * the limiter's arithmetic, not a recommendation, and the page says so.
 */
const FULL_WEEK = (() => {
  let sent = 0;
  return DEFAULT_WORKING_HOURS.days.map((weekday) => {
    const today = Math.min(PUBLIC_LIMITS.invitesPerDayMax, PUBLIC_LIMITS.invitesPerWeek - sent);
    sent += today;
    return { day: DAY_NAMES[weekday] ?? String(weekday), today, sent };
  });
})();
const LAST_SENDING_DAY = [...FULL_WEEK].reverse().find((d) => d.today > 0)?.day ?? "";
const EVEN_DAILY = Math.floor(PUBLIC_LIMITS.invitesPerWeek / WORKING_DAYS);
const EVEN_REMAINDER = PUBLIC_LIMITS.invitesPerWeek - EVEN_DAILY * WORKING_DAYS;
const WEEKLY_ACCEPTED = Math.round((PUBLIC_LIMITS.invitesPerWeek * PUBLIC_LIMITS.healthyAcceptance) / 100);

/*
 * The worked example: a week front-loaded at the daily maximum, read two ways.
 * Monday and Tuesday at the daily cap, the rest of the week on Wednesday.
 */
const EX_MON = PUBLIC_LIMITS.invitesPerDayMax;
const EX_TUE = PUBLIC_LIMITS.invitesPerDayMax;
const EX_WED = Math.max(0, Math.min(PUBLIC_LIMITS.invitesPerDayMax, PUBLIC_LIMITS.invitesPerWeek - EX_MON - EX_TUE));

const FAQ = [
  {
    q: "How many connection requests can I send per week on LinkedIn?",
    a: `LinkedIn does not publish a number. As of October 2026 third-party guides mostly report a ceiling of about 100 a week, with some reporting more for long-established or Sales Navigator accounts and older posts quoting 200. Nora holds every account to ${PUBLIC_LIMITS.invitesPerWeek} in any seven days in a row (a rolling week, counted in your time zone) across all its campaigns, and suggests spreading them over the working week rather than front-loading one or two days.`,
  },
  {
    q: "When does the LinkedIn weekly limit reset?",
    a: "LinkedIn does not say. Most third-party guides describe a rolling seven-day window, where each invitation stops counting seven days after it was sent, so room comes back gradually rather than on a fixed day. Others describe a reset seven days after the first invitation of a cycle. Neither is confirmed by LinkedIn. Plan as if it rolls, because that is the cautious reading.",
  },
  {
    q: "Is the weekly invitation limit a ban?",
    a: "No. Reaching it stops new connection requests for a while; messages, posts, replies and accepting other people’s invitations keep working. LinkedIn’s help center says an invitation restriction typically lasts about a week and most lift automatically. It is a signal about your pattern, though, and hitting it week after week is how longer restrictions start.",
  },
  {
    q: "Does withdrawing invitations restore my weekly quota?",
    a: "No. LinkedIn’s help center says withdrawing pending invitations will not remove an invitation restriction, and after withdrawing you cannot invite the same person again for up to three weeks. Withdrawing very old invitations is still worth doing for the account’s health, because invitations left pending are one of the reasons LinkedIn gives for restrictions.",
  },
  {
    q: "Can LinkedIn support remove an invitation restriction?",
    a: "No. As of December 2026 LinkedIn’s help center says it will not remove an invitation restriction on request, and that support cannot share more about the type of restriction or why it was applied. Most lift on their own within a week, so the useful work while you wait is on the list and the notes, not on a ticket.",
  },
  {
    q: "Does a higher SSI let you send more invitations?",
    a: "Not as far as anyone can show. LinkedIn’s Social Selling Index measures how you use the platform, and LinkedIn has never said it changes the invitation limit. As of December 2026, its own page on the score says it no longer reflects how selling works today. Vendor guides that tie a score of 70 or more to a higher allowance cite no source. A strong acceptance rate plausibly matters more, because ignored invitations are a trigger LinkedIn does name.",
  },
];

const PUBLISHED = [
  {
    label: "Why invitations get restricted",
    values: ["Published", "Many invitations in a short time; many ignored, left pending or marked as spam; suspected automation."],
  },
  {
    label: "How long a restriction lasts",
    values: [
      "Published, roughly",
      "Typically about a week. A first one often a few hours, several in one day a few days, too many outstanding invitations up to a month.",
    ],
  },
  { label: "Whether support can lift one", values: ["Published", "No. LinkedIn will not remove an invitation restriction on request."] },
  { label: "Re-inviting after a withdrawal", values: ["Published", "Not possible for up to three weeks."] },
  { label: "A weekly number", values: ["Not published", "Third-party reports cluster around 100 a week and range higher."] },
  { label: "When the week resets", values: ["Not published", "Most reports describe a rolling seven-day window. Unconfirmed."] },
  { label: "Whether paid plans or SSI get more", values: ["Not published", "Reports conflict, and none cite LinkedIn."] },
];

/* Invitation restriction against account restriction, from LinkedIn Help 4800, a550555 and 90586. */
const RESTRICTION_KINDS = [
  {
    label: "What stops",
    values: ["New connection requests only", "Some or all of the account, as the notice describes"],
  },
  {
    label: "What still works",
    values: ["Messages, replies, posts and accepting invitations", "Only what the notice leaves open"],
  },
  {
    label: "Usual cause",
    values: [
      "Many invitations in a short time, or many ignored, left pending or marked as spam",
      "Suspected automation, or other behavior LinkedIn treats as harmful",
    ],
  },
  {
    label: "How it ends",
    values: ["Most lift on their own within a week; too many pending can mean a month", "At the time given in the notice"],
  },
  {
    label: "What to do",
    values: ["Stop inviting and wait; support cannot lift it", "Turn off the tool or extension, then wait for that time"],
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede={`The LinkedIn weekly invitation limit is not published: LinkedIn confirms only that it restricts invitations sent too fast or too often ignored. Third-party reports put the practical ceiling at about 100 a week, freed up over a rolling seven days rather than on Monday. Nora counts the same way: every account is held to ${PUBLIC_LIMITS.invitesPerWeek} in the last seven days across all its campaigns, so it stays under the line rather than finding it.`}
      faq={FAQ}
      conclusion={
        <p>
          Nobody outside LinkedIn knows the exact weekly number, so the safe plan is to stay well under the one most
          reports describe and to spread the week rather than spend it on Monday. If you do hit the banner, wait it out,
          leave the pending list alone and lower the pace before you start again. The{" "}
          <Link href="/guides/linkedin-acceptance-rate">guide to LinkedIn acceptance rates</Link> shows how to make each of
          those fewer invitations count for more.
        </p>
      }
    >
      <Gb1Summary>
        <ul>
        <li>
          <strong>The number:</strong> unpublished. About 100 a week is the common report as of October 2026.
        </li>
        <li>
          <strong>The reset:</strong> unpublished. Most reports say it rolls: each invitation stops counting seven days after it was sent.
        </li>
        <li>
          <strong>When you hit it:</strong> stop inviting, keep messaging. Withdrawing does not give the week back.
        </li>
        <li>
          <strong>Bypass tricks:</strong> mostly gone, and the ones left move the problem rather than solve it.
        </li>
        <li>
          <strong>Paid plans and SSI:</strong> no evidence from LinkedIn that either raises it.
        </li>
        </ul>
      </Gb1Summary>

      <h2 id="what-linkedin-says">What the LinkedIn weekly invitation limit is, and what LinkedIn actually says</h2>
      <p>
        The weekly invitation limit is the point at which LinkedIn stops accepting new connection requests from your account for
        a while. You find out from a banner saying you have reached the weekly invitation limit, or from invitations that
        quietly fail in a tool. As of October 2026,{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a551012" rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s help center is clear about causes and durations</a> and
        silent about numbers.
      </p>
      <CompareTable
        caption="What LinkedIn’s help center says about invitation limits, as of October 2026"
        columns={["Status", "What is known"]}
        rows={PUBLISHED}
      />
      <p>
        So &ldquo;100 a week&rdquo; is not a LinkedIn rule. It is what people running outreach have observed, and LinkedIn&rsquo;s own triggers
        suggest why it varies: an account whose invitations are mostly accepted gives a different picture from one whose
        invitations are mostly ignored, at the same volume. Treat any number, including the caps{" "}
        <Link href="/">Nora, our AI SDR for LinkedIn</Link>, works within, as a ceiling to stay under rather than a quota to fill.
      </p>

      <h2 id="reset">When it resets: rolling seven days or a fixed day?</h2>
      <p>
        LinkedIn does not say. Most third-party guides describe a <strong>rolling seven-day window</strong>: an invitation sent
        on Tuesday at 10 a.m. stops counting the following Tuesday at about 10 a.m., so room comes back a few invitations at a time.
        A minority describe a reset seven days after the first invitation of a cycle. Almost nobody still argues for a fixed
        Monday reset. If you plan as if the window rolls, you are safe under every reading.
      </p>

      <h3 id="worked-example">A worked example</h3>
      <p>
        Say a fully warmed account sends {EX_MON} invitations on Monday, {EX_TUE} on Tuesday and {EX_WED} on Wednesday:{" "}
        {PUBLIC_LIMITS.invitesPerWeek} in three days.
      </p>
      <ul>
        <li>
          <strong>If LinkedIn&rsquo;s window rolls,</strong> nothing frees up until the next Monday, and then only Monday&rsquo;s{" "}
          {EX_MON}, hour by hour as each one turns seven days old. Tuesday frees another {EX_TUE}. Send the same way again and
          you are back at the edge by Wednesday, every week, with no slack.
        </li>
        <li>
          <strong>If it reset on Monday,</strong> the whole {PUBLIC_LIMITS.invitesPerWeek} would come back at once, which is the
          reading that tempts people to send it all again on Monday morning. That is the burst LinkedIn names first, and
          for an account that launched midweek it puts {ROLLING_EXAMPLE.calendarPeak} invitations into seven days in a row, as
          the figure below shows.
        </li>
        <li>
          <strong>Spread evenly instead,</strong> at {EVEN_DAILY} a day across {WORKING_DAYS} working days, any seven days in a row
          hold at most {PUBLIC_LIMITS.invitesPerWeek}, whichever way LinkedIn counts.
        </li>
      </ul>
      <RollingWindow />
      <Callout tone="info">
        <p>
          <strong>How Nora counts the week.</strong> Nora counts a rolling seven days, matching what most reports say about
          LinkedIn&rsquo;s own window. Before every invitation it totals the current day and the six before it, in your
          time zone and across every campaign on the account, and sends only while that total is below{" "}
          {PUBLIC_LIMITS.invitesPerWeek}. There is no Monday refill: a day&rsquo;s invitations drop out of the total a week
          after they went. An account that spends the whole {PUBLIC_LIMITS.invitesPerWeek} from a {ROLLING_EXAMPLE.launchDay}{" "}
          launch sends again on the following {ROLLING_EXAMPLE.resumeDay}, not the following Monday, and no seven days in a row
          ever hold more than {PUBLIC_LIMITS.invitesPerWeek}.
        </p>
      </Callout>

      <h2 id="reached-it">&ldquo;You&rsquo;ve reached the weekly invitation limit&rdquo;: what to do now</h2>
      <ol>
        <li>
          <strong>Stop inviting from every tool.</strong> Each further attempt is a refused request on an account LinkedIn is
          already slowing down.
        </li>
        <li>
          <strong>Keep everything else going.</strong> Messages to people who accepted, replies, posts and accepting invitations
          all still work. Follow-ups are messages, not invitations; Nora caps them separately at {PUBLIC_LIMITS.messagesPerDay} a
          day.
        </li>
        <li>
          <strong>Do not mass-withdraw.</strong> LinkedIn says withdrawing pending invitations does not lift the restriction,
          and{" "}
          <a href="https://www.linkedin.com/help/linkedin/answer/a568295" rel="nofollow noopener" target="_blank">a withdrawn invitation locks you out of re-inviting that person</a>{" "}
          for up to three weeks. Our guide to{" "}
          <Link href="/guides/withdraw-pending-linkedin-invitations">withdrawing pending LinkedIn invitations</Link> covers when it
          does make sense.
        </li>
        <li>
          <strong>Check acceptance.</strong> If fewer than {PUBLIC_LIMITS.healthyAcceptance}% of recent invitations were accepted,
          the list is the problem, not the week.
        </li>
        <li>
          <strong>Come back below the old pace.</strong> When it lifts, send less than the week that caused it, spread evenly.
        </li>
      </ol>
      <p>
        Third-party guides quote the banner in slightly different words, some with a date after which you can send again;
        LinkedIn does not publish the text, so go by what your own account shows. If requests fail with no banner at
        all, our guide to a <Link href="/guides/linkedin-connection-request-not-sending">LinkedIn connection request not sending</Link> matches
        the other causes to their fixes.
      </p>
      <h3 id="check-sent">How to check what you have sent in the last seven days</h3>
      <p>
        LinkedIn shows no counter of invitations left for the week, and its help center describes none, so the only way to
        know is to count. On desktop, open <strong>My Network</strong>, choose <strong>Manage</strong> next to Invitations, then the{" "}
        <strong>Sent</strong> tab (on the app: My Network, Invitations, Sent). It lists only the invitations still waiting for
        an answer, so it undercounts: anyone who accepted since has left that list and joined your connections. To count the
        week, add the pending invitations sent in the last seven days to the people who connected with you in the same days. A
        tool&rsquo;s own log is the fuller record, but only for what that tool sent.
      </p>

      <h2 id="invitation-vs-account">Invitation restriction vs account restriction</h2>
      <p>
        People use &ldquo;restricted&rdquo; for two different things, and the fix depends on which one you have. The weekly
        banner and an invitation restriction only stop new connection requests. An account restriction reaches further, and the
        notice usually says so in its first line. As of December 2026, LinkedIn&rsquo;s page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a1340567" rel="nofollow noopener" target="_blank">automated activity on LinkedIn</a>{" "}
        tells you to turn off the tool or browser extension involved, and says the account comes back on its own at the time
        given in the notice.
      </p>
      <CompareTable
        caption="How an invitation restriction differs from an account restriction, from LinkedIn’s help center as of December 2026"
        columns={["Invitation restriction", "Account restriction"]}
        rows={RESTRICTION_KINDS}
      />
      <p>
        The weekly limit sits on the left of that table, and it stays there if you stop when the banner appears. The usual way
        to cross to the right is to keep a tool pushing invitations into a refused account, or to hit the limit week after week.
        If your notice is the right-hand kind, our{" "}
        <Link href="/guides/linkedin-account-restricted">plan for a restricted LinkedIn account</Link> has the first 48 hours.
      </p>

      <h2 id="bypass">Why bypass tricks are a bad trade</h2>
      <p>
        Much of the advice on this topic leads with ways around the limit. As of October 2026 most of the tricks have been closed,
        and some vendors that used to sell them now say so. The deeper problem is that the triggers LinkedIn names are about
        behavior (how many invitations, how fast, how they are received), so a workaround that pushes more invitations through
        changes none of that. It moves the restriction later, onto an account that now has more ignored invitations behind it.
      </p>

      <h3 id="email-invitations">Email-address invitations</h3>
      <p>
        The classic trick was inviting people through their email address, by upload or contact sync, on the theory that those
        did not count. Vendor guides now report that inviting by CSV upload is no longer available, and the remaining
        contact-sync route depends on you already having the person&rsquo;s address. If you have their email, you have a better
        channel than a connection request anyway.
      </p>

      <h3 id="events-groups">Event and group invitations</h3>
      <p>
        Messaging fellow group members or event attendees is often suggested as a way around the limit. For events it no
        longer works: as of December 2026, LinkedIn&rsquo;s page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a570508" rel="nofollow noopener" target="_blank">messaging event attendees</a>{" "}
        says an attendee can message only the attendees they are already connected to, and only the organizer can write to
        the rest. A member of a group you share can still get a message request from you, unless they have opted out, and our guide on{" "}
        <Link href="/guides/message-someone-on-linkedin-without-connecting">how to message someone on LinkedIn without connecting</Link>{" "}
        shows how. It lands in{" "}
        <Link href="/guides/linkedin-message-requests">their list of message requests</Link>, not their inbox. Keep it for people you have a real reason to write to. Sent in volume, it is a stranger&rsquo;s message
        arriving uninvited, which is the reaction LinkedIn&rsquo;s triggers are built around.
      </p>

      <h3 id="inmail">Swapping invitations for InMail</h3>
      <p>
        InMail does not use the invitation allowance, and on a paid plan it is a legitimate channel. It is also metered by
        credits, lands in a separate tab many people rarely open, and builds no connection you can follow up with later. Use it
        for a handful of high-value people, not as a way to keep the week&rsquo;s volume up.
      </p>

      <h2 id="paid-plans-ssi">Does Sales Navigator, Premium or a high SSI raise it?</h2>
      <p>
        LinkedIn does not publish a different number for any plan, and the vendor reports disagree. Some say Premium and Sales
        Navigator change nothing about invitations and only improve targeting. Others report 150 to 250 a week for Sales
        Navigator accounts with a strong Social Selling Index. None cite LinkedIn.
      </p>
      <p>
        LinkedIn itself points the other way. As of December 2026, its help page on{" "}
        <a href="https://www.linkedin.com/help/billing/answer/a550555" rel="nofollow noopener" target="_blank">what happens when you reach the invitation limit</a>{" "}
        says the limits apply to all members, Basic and Premium alike, and that you cannot buy more invitations while you are
        restricted. What Premium does change, on the same page, is the note: free members can add a personal message to five
        connection requests a month, and Premium members can add one to every request. That changes how each invitation reads,
        not how many you can send.
      </p>
      <p>
        The SSI version is the most repeated and the least supported. SSI is LinkedIn&rsquo;s score for how you use the platform, and
        LinkedIn has never tied it to the invitation limit. As of December 2026, LinkedIn&rsquo;s own{" "}
        <a href="https://business.linkedin.com/sell/resources/SSI" rel="nofollow noopener" target="_blank">page about the Social Selling Index</a>{" "}
        goes further and says the score no longer reflects how selling works today and does not always match sales results. A
        score LinkedIn steps back from is a poor key to a hidden allowance, and since September 2026 most accounts{" "}
        <Link href="/guides/linkedin-ssi-score-discontinued">can no longer see their SSI score</Link> at all. The likelier explanation for the anecdotes is that people
        with high scores also tend to have high acceptance rates, and acceptance is a factor LinkedIn does name. Nora applies the
        same weekly ceiling to every account, paid or not. Where a paid plan does matter is search: Sales Navigator filters find
        better-fit people, and better-fit people accept.
      </p>

      <h2 id="planning">Planning a week around {PUBLIC_LIMITS.invitesPerWeek} invitations</h2>
      <p>
        {PUBLIC_LIMITS.invitesPerWeek} a week sounds small until you do the math. At an acceptance rate of {PUBLIC_LIMITS.healthyAcceptance}%, the
        level below which Nora flags an account, that is about {WEEKLY_ACCEPTED} new connections a week, every one of them
        someone who chose to connect. The constraint is not volume; it is whether each invitation goes to the right person.
      </p>

      <h3 id="five-days">Spread over five working days</h3>
      <ul>
        <li>
          <strong>{EVEN_DAILY} a day, Monday to Friday</strong>
          {EVEN_REMAINDER > 0 ? `, with the remaining ${EVEN_REMAINDER} wherever they fit` : ""}. Spread through the working day,
          minutes to an hour apart, never in one sitting.
        </li>
        <li>
          <strong>Best-fit people first.</strong> A ranked list plus a hard ceiling means you reach the top of it, not the bottom.
        </li>
        <li>
          <strong>Write to the person.</strong> A note that mentions something real about them is the difference between accepted
          and ignored. Our{" "}
          <Link href="/guides/linkedin-connection-request-templates">connection request templates</Link>, each up to{" "}
          {INVITE_NOTE_MAX_CHARS} characters, show what that looks like.
        </li>
        <li>
          <strong>Count everything.</strong> Invitations sent by hand, from your phone or from a second tool draw on the same
          week. A tool only knows what it sent itself, so after a conference, lower your campaigns&rsquo; daily limits by roughly the
          number you sent by hand, and never run two automation tools on one account.
        </li>
        <li>
          <strong>Need more reach? Add people, not volume.</strong> A colleague with their own account has their own week.
        </li>
      </ul>

      <h3 id="week-binds">Why the week binds before the day</h3>
      <p>
        Most advice is phrased per day, and that is where people get caught. A fully warmed account in Nora may send up to{" "}
        {PUBLIC_LIMITS.invitesPerDayMax} invitations on one day. Every working day at that pace would be{" "}
        {PUBLIC_LIMITS.invitesPerDayMax * WORKING_DAYS}, which is{" "}
        {PUBLIC_LIMITS.invitesPerDayMax * WORKING_DAYS - PUBLIC_LIMITS.invitesPerWeek} more than the week allows, so a week
        sent at the daily cap stops partway through.
      </p>
      <CompareTable
        caption={`The same ${PUBLIC_LIMITS.invitesPerWeek} invitations, spread evenly or sent as fast as the daily cap allows (${PUBLIC_LIMITS.invitesPerDayMax} a day)`}
        columns={["Spread evenly (the plan)", "As fast as allowed"]}
        rows={[
          ...FULL_WEEK.map((d, i) => ({
            label: d.day,
            values: [EVEN_DAILY + (i < EVEN_REMAINDER ? 1 : 0), d.today],
          })),
          {
            label: "Week total",
            values: [PUBLIC_LIMITS.invitesPerWeek, FULL_WEEK[FULL_WEEK.length - 1]?.sent ?? PUBLIC_LIMITS.invitesPerWeek],
          },
        ]}
      />
      <p>
        Both weeks hold {PUBLIC_LIMITS.invitesPerWeek}. The fast one is spent by {LAST_SENDING_DAY} and is the burst LinkedIn
        names first; the even one never sends more than {EVEN_DAILY + (EVEN_REMAINDER > 0 ? 1 : 0)} in a day. The right-hand
        column is the limiter&rsquo;s arithmetic for a week that follows a quiet one, not a plan to aim for. Every
        Nora campaign has its own daily limit you can set to {EVEN_DAILY} or lower, and the weekly ceiling is shared by every
        campaign on the account, so two campaigns at {EVEN_DAILY} a day do not get twice the week. A new account starts lower
        still, at {PUBLIC_LIMITS.invitesPerDayStart} a day, and reaches the full daily allowance after{" "}
        {PUBLIC_LIMITS.warmupWeeks} weeks of sending; the{" "}
        <Link href="/guides/linkedin-warm-up-schedule">week-by-week warm-up schedule</Link> shows where the weekly ceiling starts
        to bind. Invitations still pending after {LINKEDIN_LIMITS.withdrawAfterDays} days are withdrawn automatically, in small
        batches.
      </p>
      <p>
        To see what your own account can send today and this week, use the{" "}
        <Link href="/tools/linkedin-limit-calculator">LinkedIn connection limit calculator</Link>, and the{" "}
        <Link href="/linkedin-automation-limits">full table of LinkedIn limits Nora enforces</Link> shows how the daily, weekly and
        message caps fit together. <Link href="/how-it-works">How Nora paces a week for you</Link> covers the rest, and there is
        more in the <Link href="/guides">LinkedIn outreach guides</Link>.
      </p>
    </ArticleLayout>
  );
}
