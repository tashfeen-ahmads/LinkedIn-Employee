import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable } from "@/components/article";
import { PUBLIC_LIMITS } from "@/lib/site";
import { Gb1Summary, Gb1Timeline, type Gb1Step } from "@/components/seo/gb1-visuals";
import { ClickPath, type PathRow } from "@/components/seo/media-figures";
import { LINKEDIN_LIMITS } from "@le/shared";

const PATH = "/guides/withdraw-pending-linkedin-invitations";

export const metadata: Metadata = articleMeta(PATH);

const WITHDRAW_DAYS = LINKEDIN_LIMITS.withdrawAfterDays;
const OUTSIDE_DAYS = LINKEDIN_LIMITS.withdrawOutsideAfterDays;
const SENT_URL = "https://www.linkedin.com/mynetwork/invitation-manager/sent/";
const LI_WITHDRAW = "https://www.linkedin.com/help/linkedin/answer/a568295";
const LI_PROHIBITED = "https://www.linkedin.com/help/linkedin/answer/a1341387";
const LI_FAQ = "https://www.linkedin.com/help/linkedin/answer/a548242";

/** Six months, in weeks, as LinkedIn's FAQ states the expiry. */
const EXPIRY_WEEKS = 26;
const WEEKLY = PUBLIC_LIMITS.invitesPerWeek;
/** The most a pile can hold when everything older than the rule is withdrawn. */
const PILE_WITH_RULE = Math.round((WEEKLY * WITHDRAW_DAYS) / 7);
/** The most it can hold when nothing is withdrawn and invitations are left to expire. */
const PILE_IF_LEFT = WEEKLY * EXPIRY_WEEKS;
const TIMES_LONGER = Math.round((EXPIRY_WEEKS * 7) / WITHDRAW_DAYS);
const PILE_WARN = LINKEDIN_LIMITS.pendingInvitesWarn;
const REINVITE_BLOCK = LINKEDIN_LIMITS.reinviteBlockDays;
const PER_EVENING = LINKEDIN_LIMITS.withdrawPerDayEvening;
const PER_DAY_OFF = LINKEDIN_LIMITS.withdrawPerDayDayOff;
/** A Monday to Friday account: five evenings and two days off. */
const PER_WEEK = PER_EVENING * 5 + PER_DAY_OFF * 2;
const BACKLOGS = [100, 250, 500] as const;

const LIFE: readonly Gb1Step[] = [
  { when: "Day 0", title: "You send the invitation", body: <p>It joins your Sent tab and counts as pending.</p> },
  {
    when: `Day ${WITHDRAW_DAYS}`,
    title: "Our rule: withdraw it if nobody answered",
    body: <p>The recipient is not told. LinkedIn blocks a new invitation to them for up to three weeks.</p>,
    gap: { label: `${WITHDRAW_DAYS} days`, size: 1 },
  },
  {
    when: "Before month 6",
    title: "Left alone, it stays pending",
    body: <p>LinkedIn sends the recipient up to two reminders, and the invitation keeps adding to your pile.</p>,
    gap: { label: "about five months", size: 3 },
    tone: "muted",
  },
  {
    when: "Month 6",
    title: "It expires on its own",
    body: <p>It no longer shows as pending, and you can send a new one at once.</p>,
    tone: "end",
  },
];

/** LinkedIn Help a568295, re-read 22 December 2026; the numbered lists below say the same in full. */
const CLICK_PATH: readonly PathRow[] = [
  { where: "On desktop", steps: ["My Network", "Manage, or Show all", "Sent tab", "Withdraw, then confirm"] },
  { where: "In the app", steps: ["My Network", "Invitations", "Sent tab", "Withdraw, then confirm"] },
];

const FAQ = [
  {
    q: "Should I withdraw old LinkedIn invitations?",
    a: `Yes, on a schedule. LinkedIn names invitations left pending as one reason it restricts accounts, and too many outstanding invitations as the reason for its longest invitation restriction, up to a month. Withdrawing anything unanswered after ${WITHDRAW_DAYS} days keeps that pile small. Withdraw oldest first, and do not re-invite the same people.`,
  },
  {
    q: "Does withdrawing a LinkedIn request notify the person?",
    a: "No. LinkedIn’s help center says the recipient is not told when you withdraw an invitation. The invitation simply disappears from their list, and LinkedIn stops sending them reminder emails about it. If they had already seen it and chosen not to answer, nothing changes for them, which is one reason withdrawing old invitations is low cost.",
  },
  {
    q: "How long until I can re-invite someone on LinkedIn?",
    a: "After you withdraw an invitation, LinkedIn says you cannot invite the same person again for up to three weeks. An invitation that expires on its own, which LinkedIn’s FAQ puts at six months, can be sent again straight away, LinkedIn says. Either way, a second invitation to someone who ignored the first rarely does better.",
  },
  {
    q: "How many pending invitations can you have on LinkedIn?",
    a: "LinkedIn does not publish a number. It says too many outstanding invitations can restrict an account for up to a month. Figures quoted around the web differ widely, and none of them comes from LinkedIn. A safer target than any ceiling is a pile that never holds more than a few weeks of sending.",
  },
  {
    q: "Does withdrawing restore the weekly limit?",
    a: "There is no sign that it does. LinkedIn’s page on reaching the invitation limit says withdrawing pending invitations will not remove the restriction, and it publishes nothing suggesting a withdrawn invitation stops counting toward a weekly allowance. Plan as if every invitation you send is spent the moment it goes.",
  },
  {
    q: "Can you withdraw an invitation to a LinkedIn Page or event?",
    a: "Yes. LinkedIn’s help center says you can withdraw an invitation to connect, or to a LinkedIn Page or Event, at any time before it is accepted. They all sit in the same Sent tab under My Network, and the Withdraw button works the same way for each.",
  },
];

const KNOWN = [
  { label: "Can pending invitations get an account restricted?", values: ["Published", "Yes. LinkedIn lists invitations ignored or left pending among its reasons."] },
  { label: "How long is the longest invitation restriction?", values: ["Published", "Up to a month, for too many outstanding invitations."] },
  { label: "Does the recipient get notified of a withdrawal?", values: ["Published", "No."] },
  { label: "Can you re-invite someone you withdrew?", values: ["Published", "Not for up to three weeks."] },
  { label: "Do unanswered invitations expire?", values: ["Published", "Yes, after six months, with up to two reminders first."] },
  { label: "How many pending invitations are too many?", values: ["Not published", "Figures quoted elsewhere differ, and none comes from LinkedIn."] },
  { label: "Can you withdraw in bulk on LinkedIn?", values: ["Published", "No. LinkedIn’s help center says there is no bulk option."] },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede={`Withdraw pending LinkedIn invitations once they have gone unanswered for ${WITHDRAW_DAYS} days, oldest first, because LinkedIn names invitations left pending as a reason it restricts accounts. Withdrawing keeps that pile small, but it does not give back invitations you already spent or lift a restriction you already have. After a withdrawal, LinkedIn blocks you from re-inviting that person for up to three weeks.`}
      faq={FAQ}
      conclusion={
        <p>
          Withdrawing is housekeeping, not a way to send more: it keeps the pile of unanswered invitations small, and that pile
          is one of the reasons LinkedIn gives for restricting an account. Clear the old ones in small batches, never re-invite
          the people you withdrew, and put the real effort into notes that get accepted the first time. Our{" "}
          <Link href="/guides/linkedin-connection-request-templates">connection request templates</Link> are a good place to
          start on that.
        </p>
      }
    >
      <Gb1Summary>
        <ul>
        <li>
          <strong>Where:</strong> My Network, then Manage, then the Sent tab, then Withdraw. One at a
          time; LinkedIn has no bulk option.
        </li>
        <li>
          <strong>When:</strong> anything still pending after {WITHDRAW_DAYS} days, oldest first, in small
          regular batches.
        </li>
        <li>
          <strong>What it changes:</strong> a smaller pending pile. It does not refund this week&rsquo;s
          invitations or lift a restriction you already have.
        </li>
        <li>
          <strong>What it costs:</strong> you cannot invite that person again for up to three weeks, and
          you should not want to.
        </li>
        </ul>
      </Gb1Summary>

      <h2 id="sent-invitations">Where to find your sent LinkedIn invitations</h2>
      <p>
        Every invitation you have sent that nobody has answered yet lives in one place: the <strong>Sent</strong> tab of
        LinkedIn&rsquo;s invitation manager, under <strong>My Network</strong>. The click by click route for desktop and
        the app is in the next section.
      </p>
      <p>
        The list holds three kinds of invitation: to connect with a person, to follow a LinkedIn Page and to join an Event.
        Only the first kind is what this guide is about, and it is the kind LinkedIn&rsquo;s restriction rules talk about.
        Two things take an invitation off the list without you doing anything. When someone accepts, it goes, because you
        are now connected. When six months pass, it expires, and{" "}
        <a href={LI_FAQ} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s connections and invitations FAQ</a>{" "}
        says expired invitations &ldquo;no longer appear as pending.&rdquo; Everything else stays until you withdraw it.
      </p>
      <p>
        So the length of the list is your pile. A quick way to judge it is to compare it with how much you send. At{" "}
        {WEEKLY} invitations a week, a pile cleared at {WITHDRAW_DAYS} days can never hold more than about{" "}
        {PILE_WITH_RULE}, and every acceptance makes it smaller. The same sending with nothing withdrawn can build to{" "}
        {PILE_IF_LEFT.toLocaleString("en-US")} before the first ones expire. If your Sent tab is much longer than two weeks of
        your own sending, you have a backlog, most likely from months ago. <Link href="/">Nora</Link> reads that number for every connected account
        and tells the owner once it reaches {PILE_WARN}, unless cleanup of older invitations is already switched on.
      </p>

      <h2 id="how-to">How to withdraw pending LinkedIn invitations, on desktop and mobile</h2>
      <ClickPath
        label="Steps to withdraw a LinkedIn invitation on desktop and in the app, from My Network to the Sent tab"
        rows={CLICK_PATH}
        caption="One at a time. LinkedIn has no bulk option."
      />
      <h3 id="desktop">On desktop</h3>
      <p>
        As <a href={LI_WITHDRAW} rel="noopener nofollow" target="_blank">LinkedIn&rsquo;s withdrawal help page</a> describes it as of
        December 2026:
      </p>
      <ol>
        <li>
          Click <strong>My Network</strong> in the top bar, or go straight to the Sent invitations page at{" "}
          <a href={SENT_URL} rel="noopener nofollow" target="_blank">
            linkedin.com/mynetwork/invitation-manager/sent
          </a>{" "}
          and skip to step 4.
        </li>
        <li>
          Next to Invitations, click <strong>Manage</strong> (it may read <strong>Show all</strong> when invitations are
          waiting for you).
        </li>
        <li>
          Open the <strong>Sent</strong> tab. It lists invitations to people, pages and events that are still waiting for an
          answer.
        </li>
        <li>
          Click <strong>Withdraw</strong> next to the person, then <strong>Withdraw</strong> again to confirm. LinkedIn
          cannot undo it.
        </li>
      </ol>
      <h3 id="mobile">In the LinkedIn app</h3>
      <ol>
        <li>
          Tap <strong>My Network</strong> in the bottom bar.
        </li>
        <li>
          Tap <strong>Invitations</strong> at the top of the screen.
        </li>
        <li>
          Tap the <strong>Sent</strong> tab.
        </li>
        <li>
          Tap <strong>Withdraw</strong> next to the invitation, then confirm in the pop-up.
        </li>
      </ol>
      <p>
        LinkedIn has no bulk withdraw of its own, so a long list is cleared one at a time. Clear the oldest first: they are the
        least likely ever to be accepted.
      </p>

      <h3 id="unsend">How to unsend a LinkedIn invite you just sent</h3>
      <p>
        LinkedIn has no separate unsend button. If an invite went to the wrong person, withdraw it by the same steps, at any
        time before they accept. They are not told. Check the name before you confirm: you cannot undo it, and you may have
        to wait up to three weeks to invite that person again.
      </p>

      <h3 id="bulk-tools">Bulk-withdraw extensions and scripts</h3>
      <p>
        Because the Sent tab works one invitation at a time, browser extensions and copy-and-paste scripts that click
        Withdraw down the list for you are easy to find. They are automation in the plainest sense: software acting on
        LinkedIn&rsquo;s pages in your name, which LinkedIn&rsquo;s{" "}
        <a href={LI_PROHIBITED} rel="noopener nofollow" target="_blank">
          help page on prohibited software and extensions
        </a>{" "}
        says can get an account restricted. They also tend to run hundreds of withdrawals in one sitting, which is exactly the
        burst of activity you are trying to avoid. If the pile is large, clear it by hand over a few days, a batch at a time,
        or use a tool that withdraws in small paced batches as part of its normal running.
      </p>

      <h2 id="bulk">How to withdraw LinkedIn invitations in bulk without a burst</h2>
      <p>
        LinkedIn&rsquo;s help center says it plainly: you can&rsquo;t bulk withdraw invitations. A big backlog is still
        cleared in bulk in one sense, a lot of invitations over a short stretch of days, and the safe way to do that is the
        same whether your hands or a tool do the clicking. Spread it out, start with the oldest, and keep withdrawals away
        from the hours you send.
      </p>
      <p>
        Here is the pace Nora itself uses as a worked example. It withdraws up to {PER_EVENING} an evening after a sending
        day and up to {PER_DAY_OFF} on a day the account does not send, a few each hour rather than all at once. For an
        account that sends Monday to Friday, that is about {PER_WEEK} a week. At that pace:
      </p>
      <CompareTable
        caption="How long a backlog takes to clear at a paced withdrawal rate"
        columns={["Time to clear"]}
        rows={BACKLOGS.map((size) => ({
          label: `${size} invitations`,
          values: [`About ${Math.ceil((size / PER_WEEK) * 7)} days`],
        }))}
      />
      <p>
        By hand, the same rhythm works: a short batch most evenings, a longer one at the weekend, oldest first, and no
        withdrawals in the same hour as new invitations. Two habits make it easier. Note each name you withdraw in your list
        or CRM, so nobody gets invited again by mistake. And stop adding to the pile while you clear it, by sending fewer
        invitations to better matched people for a week or two. What to avoid is the single sitting that withdraws hundreds,
        which is what the extensions and scripts above tend to do.
      </p>

      <h2 id="how-many">How many pending invitations is too many? What is known and what is not</h2>
      <p>
        This is where most guides state a number with confidence. LinkedIn does not publish one. Here is
        what is published and what is not, as of December 2026.
      </p>
      <CompareTable
        caption="What is known about pending LinkedIn invitations, as of December 2026"
        columns={["Status", "What is known"]}
        rows={KNOWN}
      />
      <p>
        The useful conclusion is that there is no safe number to fill up to. LinkedIn&rsquo;s description of the{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a551012" rel="nofollow noopener" target="_blank">restriction triggers</a> is behavioral: many invitations that nobody answers. An account sending a steady{" "}
        {PUBLIC_LIMITS.invitesPerWeek} invitations a week to people who mostly ignore them builds the pile
        fast, whatever the exact ceiling is. The two levers are the same as always: invite people with a
        real reason to accept, and clear what they did not.
      </p>
      <Callout tone="info">
        <p>
          <strong>The pile includes invitations from before you started using a tool.</strong> LinkedIn
          counts every outstanding invitation on the account, whether you sent it by hand two years ago or
          another tool sent it last month. If an account is restricted sooner than its recent sending
          explains, an old backlog nobody remembered is a likely suspect. Check your Sent tab before you
          blame the software.
        </p>
      </Callout>

      <h2 id="what-it-does-not-do">What withdrawing does not do</h2>

      <h3 id="weekly-quota">It does not restore your weekly quota</h3>
      <p>
        Withdrawing is sometimes sold as a way to send more. LinkedIn&rsquo;s page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a550555" rel="nofollow noopener" target="_blank">reaching the invitation limit</a> says nothing that
        supports it. Nothing LinkedIn publishes suggests a withdrawn invitation stops counting, so treat each one as spent
        the moment it is sent. Withdrawing a hundred invitations on Monday morning does not turn into
        a hundred more to send on Monday afternoon. How the week is counted, and why it binds before the
        daily number, is in our guide to the{" "}
        <Link href="/guides/linkedin-weekly-invitation-limit">LinkedIn weekly invitation limit</Link>.
      </p>
      <p>
        Whether withdrawing changes how LinkedIn itself sees your acceptance rate is not published either. LinkedIn names
        invitations that are ignored or left pending as a cause of restrictions, and says nothing about how a withdrawn one is
        scored, so assume it still counts as an invitation nobody accepted.
      </p>
      <p>
        Nor should it flatter your own numbers. Nora counts a withdrawn invitation as sent and not accepted when
        it works out an account&rsquo;s acceptance rate, and flags an account below{" "}
        {PUBLIC_LIMITS.healthyAcceptance}%. Treating withdrawn invitations as never sent would make the rate
        look healthiest on exactly the accounts that send the most invitations nobody wants. Our guide to{" "}
        <Link href="/guides/linkedin-acceptance-rate">LinkedIn acceptance rates</Link> covers what a good rate
        looks like and how to raise it.
      </p>

      <h3 id="restriction">It does not lift a restriction</h3>
      <p>
        If LinkedIn has already stopped you sending invitations, withdrawing pending ones will not lift it. The same
        invitation limit page says withdrawing &ldquo;will not remove the restriction,&rdquo; and LinkedIn&rsquo;s help
        page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a551012" rel="nofollow noopener" target="_blank">invitation restrictions</a> adds that its support team cannot remove one on request. For too many outstanding
        invitations, that page says to wait up to a month.
        Withdrawing still helps the next week, because the outstanding pile is one of the named causes. What
        to do while you wait is in{" "}
        <Link href="/guides/linkedin-account-restricted">what to do when your LinkedIn account is restricted</Link>.
      </p>

      <h2 id="expire">Do LinkedIn invitations expire?</h2>
      <p>
        Yes. As of December 2026,{" "}
        <a href={LI_FAQ} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s connections and invitations FAQ</a> says
        invitations expire after six months. Before that, LinkedIn sends the recipient up to two reminders, and the
        reminders stop if the invitation is accepted or archived. Once it expires, it no longer appears as pending, and you
        can send a new one to the same person. Withdrawing also stops the reminders, the same FAQ says, which is the only
        way to stop them from your side.
      </p>
      <Gb1Timeline label="The life of one unanswered LinkedIn invitation" steps={LIFE} />
      <p>
        Expiry is why some guides tell you to just wait. The trouble is the length of the wait. An invitation left to
        expire sits in your pile for about {TIMES_LONGER} times as long as one withdrawn at {WITHDRAW_DAYS} days, and the
        pile is what LinkedIn counts against you. Waiting also means the recipient gets reminded about an invitation they
        already passed on, which does your name no favors. Expiry is a backstop for invitations you forgot, not a plan.
      </p>
      <p>
        It also explains a common puzzle: an old invitation that seems to vanish from the Sent tab without anyone
        accepting it. After six months that is the expected result, not a bug.
      </p>

      <h2 id="resend-lockout">The three-week resend lockout, and why you should not resend anyway</h2>
      <p>
        After you withdraw an invitation, LinkedIn will not let you invite the same person again for up to
        three weeks. An invitation that is left alone instead expires after six months and can be sent
        again once it has gone, as covered above. A request to that person inside the lockout simply fails, which is
        one of the causes in our guide to a <Link href="/guides/linkedin-connection-request-not-sending">LinkedIn connection request not sending</Link>.
      </p>
      <p>
        Both rules answer a question that rarely needs asking. Somebody who saw your invitation for{" "}
        {WITHDRAW_DAYS} days and did not accept has given you an answer. A second invitation is a second contact from the
        same person with the same ask, and it is the kind of thing people report. If the first note was
        weak, the fix is a better first note to the next person, not a second note to this one.
      </p>
      <p>
        Nora takes the stricter line. A person Nora has invited from a workspace is never invited again by any campaign
        there, so when Nora withdraws one of its own invitations, that person is closed as not accepted and the three-week
        lockout never comes into play. When cleanup withdraws one of your older invitations, the person is kept out of
        Nora&rsquo;s searches for {REINVITE_BLOCK} days, past LinkedIn&rsquo;s three weeks.
      </p>

      <h2 id="rule">A conservative housekeeping rule</h2>
      <p>If you want one rule to follow, by hand or with any tool, this is ours:</p>
      <ul>
        <li>
          <strong>Withdraw anything still pending after {WITHDRAW_DAYS} days.</strong> Two weeks is time enough for
          the person to see it, and people who mean to accept usually do so soon after they see it. An invitation still
          waiting after {WITHDRAW_DAYS} days is unlikely to turn.
        </li>
        <li>
          <strong>Do it regularly and in small batches,</strong> oldest first, rather than hundreds in one
          sitting every few months.
        </li>
        <li>
          <strong>Never re-invite the people you withdrew.</strong> Note them so a later list does not
          bring them back.
        </li>
        <li>
          <strong>Clear the backlog you inherited.</strong> Invitations you sent before you used a tool
          count against your account just the same. In Nora that is one switch: turn on cleanup and your own
          older invitations are withdrawn too, once LinkedIn says they are {OUTSIDE_DAYS} days old, never one
          whose age LinkedIn does not show.
        </li>
        <li>
          <strong>Fix the cause.</strong> A pile that keeps growing means invitations are going to people
          with no reason to accept. Tighten who you invite and what the note says.
        </li>
      </ul>
      <p>
        Nora does all of this automatically on every connected account. It withdraws a few at a time in the
        evenings after a sending day and through the days you do not send, never while you are sending and
        never overnight, and nothing sent in the last week is ever touched. That sits alongside the daily
        and weekly caps on the{" "}
        <Link href="/linkedin-automation-limits">LinkedIn automation limits page</Link>. LinkedIn&rsquo;s user
        agreement prohibits automated activity, so restriction is always possible with any tool; keeping the pending pile
        small removes one of the reasons LinkedIn names. See{" "}
        <Link href="/how-it-works">how Nora handles withdrawals for you</Link>, or browse more{" "}
        <Link href="/guides">LinkedIn outreach guides</Link>.
      </p>
    </ArticleLayout>
  );
}
