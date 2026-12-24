import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable } from "@/components/article";
import { PUBLIC_LIMITS } from "@/lib/site";
import { Gb1Summary } from "@/components/seo/gb1-visuals";
import { Gc1RequestFlow, type Gc1FlowStep } from "@/components/seo/gc1-request-flow";
import { FREE_NOTES_PER_MONTH, LINKEDIN_LIMITS } from "@le/shared";

const PATH = "/guides/linkedin-connection-request-not-sending";

export const metadata: Metadata = articleMeta(PATH);

/* LinkedIn Help pages this guide cites, as read on 21 December 2026. */
const LI_RESTRICTIONS = "https://www.linkedin.com/help/linkedin/answer/a551012";
const LI_LIMIT_REACHED = "https://www.linkedin.com/help/billing/answer/a550555";
const LI_PERSONALIZE = "https://www.linkedin.com/help/linkedin/answer/a563153";
const LI_BEST_PRACTICES = "https://www.linkedin.com/help/linkedin/answer/a1340458";
const LI_MISSING_CONNECT = "https://www.linkedin.com/help/linkedin/answer/a548094";

/* The site's one phrasing of the free note allowance (see /linkedin-automation-limits). */
const FREE_NOTES = `${FREE_NOTES_PER_MONTH} to 5`;

/* Every cause, the sign you see, and the fix. LinkedIn Help 4800, a550555, a563153, 62928, a548094. */
const CAUSES = [
  {
    label: "Weekly invitation limit",
    values: [
      "A notice that you have reached the weekly invitation limit, or every request failing late in the week",
      "Stop inviting until it lifts, usually within a week. Messages and replies still work.",
    ],
  },
  {
    label: "Sending too fast",
    values: [
      "Requests fail right after a quick run of them, often with a general “try again later” error",
      "Stop for a few hours, then spread requests across the working day.",
    ],
  },
  {
    label: "Too many pending invitations",
    values: [
      "Requests refused even early in the week, with a long Sent list that nobody has answered",
      "Withdraw the oldest invitations a few at a time. Too many pending can block new invites for up to a month.",
    ],
  },
  {
    label: "Free plan notes used up",
    values: [
      "Requests with a note fail and the same request without a note goes through. A tool may report it as a limit.",
      "Send without a note until the month turns, or move to a paid plan.",
    ],
  },
  {
    label: "You withdrew this person recently",
    values: ["One person cannot be invited again while everyone else can", "Wait. LinkedIn blocks a new invite for up to three weeks."],
  },
  {
    label: "Already pending or connected",
    values: ["Pending shows where Connect was, or the profile offers Message", "Check your Sent list. If you are connected, send a message."],
  },
  {
    label: "Connect button hidden",
    values: [
      "Only Follow or Message shows on the profile",
      "Look under More. Confirm your primary email if it bounced or is new.",
    ],
  },
  {
    label: "Email address required",
    values: [
      "LinkedIn asks for the person’s email address before it will send",
      "Invite only people whose address you have, and slow down until the prompt stops.",
    ],
  },
  {
    label: "Account restriction",
    values: ["A restriction notice, repeated sign-in checks or a forced logout", "Turn off every tool and follow what the notice says."],
  },
];

const FLOW: readonly Gc1FlowStep[] = [
  {
    question: "Does one request, sent by hand to someone new with no note, go through?",
    stopWhen: "No",
    cause: "the account is held by the weekly limit, a burst, a pending backlog or a restriction. If LinkedIn asked for an email, that is the cause.",
    fix: "stop inviting from every tool, read any notice, and wait it out.",
    otherwise: "Yes: go to 2.",
  },
  {
    question: "Do your failed requests fail only when they carry a note?",
    stopWhen: "Yes",
    cause: "on a free account, the month’s notes are spent.",
    fix: "send without a note until next month.",
    otherwise: "No: go to 3.",
  },
  {
    question: "Does only one person fail, and is there a Connect button on their profile?",
    stopWhen: "No button",
    cause: "the request is already pending, you are connected, Connect sits under More, or your email needs confirming.",
    fix: "check Sent, the More menu and your primary email.",
    otherwise: "Button there but refused: most likely you withdrew this person in the last three weeks. Wait.",
  },
];

const FAQ = [
  {
    q: "Why does LinkedIn say unable to connect, try again later?",
    a: "It usually follows a fast run of invitations. It is a slow-down signal, not a fault in the button. Stop for a few hours, then send one request by hand to check the account is clear before going back to a steady pace.",
  },
  {
    q: "Why is my LinkedIn connection request stuck on pending?",
    a: "Pending means it was sent and the other person has not answered. Nothing is broken. LinkedIn counts invitations that are ignored or left pending against you, so withdraw ones that are weeks old, a few at a time. Withdrawing locks that person out for a while, so pick the oldest ones.",
  },
  {
    q: "Why does LinkedIn ask for an email address to connect?",
    a: "It is a restriction on your account, not a setting on theirs. Send fewer invitations, only to people you know, and it may lift. If it keeps coming back it can become permanent for every invitation you send.",
  },
  {
    q: "Can I send a connection request without a note on a free account?",
    a: `Yes. A free (Basic) account can add a note to only ${FREE_NOTES} invitations a month, depending on which LinkedIn help page you read, but invitations without a note have no such allowance. Once the notes are spent, send the request blank. A blank request is ordinary on LinkedIn.`,
  },
  {
    q: "How long until I can send connection requests again?",
    a: "Usually within a week, by LinkedIn’s own account. A first restriction can clear in a few hours, while a backlog of pending invitations can take up to a month.",
  },
  {
    q: "Can LinkedIn support make my connection requests send again?",
    a: "No. LinkedIn’s help center says it cannot remove an invitation restriction on request. A ticket will not speed it up, so spend the wait on the list and on clearing old pending invitations.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="A LinkedIn connection request that will not send comes down to one of nine causes: the weekly limit, sending too fast, too many pending invitations, a free plan’s monthly notes used up, a person you withdrew recently, a request already pending or accepted, a hidden Connect button, an email prompt, or a restriction. Each one shows a different sign and has its own fix."
      faq={FAQ}
      conclusion={
        <p>
          A request that will not send is LinkedIn telling you something specific, and the one-request test tells you
          what. Fix that cause, come back slower than before, and spend the invitations you do send on people likely to
          say yes. Our <Link href="/guides/linkedin-acceptance-rate">guide to LinkedIn acceptance rates</Link> shows what
          a healthy rate looks like and how to raise yours.
        </p>
      }
    >
      <h2 id="why">Why your LinkedIn connection request is not sending</h2>
      <p>
        Test one request by hand to find the cause. If nothing goes through to anyone, the account is limited, so stop
        and wait. If only requests with a note fail on a free account, the month&rsquo;s notes are spent, so send without
        one. If one person fails, the problem is that profile or your history with it.
      </p>
      <p>
        The table matches what you see on screen to its cause and fix. LinkedIn does not publish the exact text of most
        of its errors, and tools word them differently again, so go by the pattern: who fails, when, and whether a note
        is involved. It is the same check{" "}
        <Link href="/">Nora, our AI SDR for LinkedIn</Link>, runs on every refused invitation before it decides whether
        to wait, retry without a note, or leave one person out.
      </p>
      <CompareTable
        caption="Why a LinkedIn connection request is not sending: what you see and the fix. Causes and wait times from LinkedIn’s help center, December 2026; the signs and fixes are ours."
        columns={["What you see", "The fix"]}
        rows={CAUSES}
      />
      <Gc1RequestFlow
        label="Flow chart: three questions that lead from a connection request that will not send to its cause and its fix"
        steps={FLOW}
        caption="Three questions in order. Each one either stops on a cause with its fix or sends you to the next question."
      />

      <h2 id="test">Find the cause in two minutes: the one-request test</h2>
      <p>
        Most people jump to fixes like clearing the browser cache or signing out. Start with a test that tells you which
        kind of problem you have, because the fixes for each kind point in different directions.
      </p>
      <ol>
        <li>
          <strong>Pause every tool and extension.</strong> You want to see what LinkedIn does with one request, not what
          a queue does with fifty.
        </li>
        <li>
          <strong>Run the three questions above in order, by hand:</strong> one blank request to someone new, then one with
          a note, then a look at one of the profiles that failed. If the first fails, read the limits and account
          sections below.
        </li>
      </ol>
      <Gb1Summary title="Before you retry">
        <ul>
          <li>Count your pending invitations on the Sent tab under My Network, Manage invitations.</li>
          <li>Count the requests sent in the last seven days, by hand and by every tool together.</li>
          <li>Note whether a notice appeared, and copy its exact words.</li>
        </ul>
      </Gb1Summary>

      <h2 id="limits">Limits and pace: the weekly cap, bursts and a pending backlog</h2>
      <p>
        These three stop every request from the account at once. As of December 2026,{" "}
        <a href={LI_RESTRICTIONS} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s page on invitation restrictions</a>{" "}
        names three triggers: many invitations in a short time, many that were ignored, left pending or marked as spam,
        and an excessive number sent where it suspects an automation tool.
        It says most restrictions lift on their own within a week, a first one often after a few hours, several in one
        day after a few days, and too many outstanding invitations after up to a month.
      </p>
      <p>
        <strong>The weekly limit</strong> has no published number, so plan around {PUBLIC_LIMITS.invitesPerWeek} a week
        counted over the last seven days, the ceiling Nora holds every account to. Our guide to the{" "}
        <Link href="/guides/linkedin-weekly-invitation-limit">LinkedIn weekly invitation limit</Link> covers the reset and
        what to do while you wait. <strong>Sending too fast</strong> is the same trigger squeezed into a short run: a
        burst of requests back to back can read as a script even when the week is nearly empty.
      </p>
      <p>
        <strong>A pending backlog</strong> is the one people miss, because it builds over months. Invitations left
        pending are a trigger LinkedIn names, and that means every one the account sent, by hand or by any tool. Withdraw the oldest ones slowly, never all
        in one sitting; our guide to{" "}
        <Link href="/guides/withdraw-pending-linkedin-invitations">withdrawing pending LinkedIn invitations</Link> has a
        safe routine.
      </p>
      <Callout tone="info">
        <p>
          <strong>How Nora stays clear of all three.</strong> Every account is held to {PUBLIC_LIMITS.invitesPerWeek}{" "}
          invitations in any seven days in a row, across all its campaigns. A new account starts at{" "}
          {PUBLIC_LIMITS.invitesPerDayStart} a day and reaches {PUBLIC_LIMITS.invitesPerDayMax} only after{" "}
          {PUBLIC_LIMITS.warmupWeeks} weeks, spread across the working day. Nora withdraws its own invitations still
          pending after {LINKEDIN_LIMITS.withdrawAfterDays} days, a handful at a time outside sending hours, and, until the owner
          turns on cleanup of invitations sent outside Nora (withdrawn at {LINKEDIN_LIMITS.withdrawOutsideAfterDays}{" "}
          days), warns the owner once an account carries {LINKEDIN_LIMITS.pendingInvitesWarn} or more pending. The{" "}
          <Link href="/linkedin-automation-limits">full table of LinkedIn limits Nora enforces</Link> lists every cap.
        </p>
      </Callout>

      <h2 id="note-allowance">The free plan note allowance: the cause that looks like a limit</h2>
      <p>
        A free (Basic) account can add a personal note to only a few connection requests a month, and LinkedIn&rsquo;s own
        pages disagree on how many.{" "}
        <a href={LI_LIMIT_REACHED} rel="nofollow noopener" target="_blank">The page on reaching the invitation limit</a>{" "}
        says five, while{" "}
        <a href={LI_PERSONALIZE} rel="nofollow noopener" target="_blank">the page on personalizing invitations</a> says
        three. So plan for {FREE_NOTES} a month. Premium members can add a note to every request.
      </p>
      <p>
        On LinkedIn itself the note box just will not let you add one. Through an automation tool it is harder to read: the whole
        request is refused, and the error can look exactly like a rate limit. A tool that reads it that way pauses the
        account for hours or days, tries the same noted request again, gets refused again, and pauses again, while the
        account was never limited at all. The test is the same request without the note. If it goes through, the notes
        were the problem.
      </p>
      <p>
        Nora counts the notes a free account has sent this month and, once {FREE_NOTES_PER_MONTH} are spent, sends the
        rest without one. When a noted request is refused in words that can mean the notes are spent, on any plan, it asks once more without the note before it
        treats the account as limited.
      </p>

      <h2 id="one-person">Problems with one person: pending, connected, withdrawn or no button</h2>
      <p>
        When the account sends fine but one person will not take a request, look at their profile.{" "}
        <a href={LI_MISSING_CONNECT} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s page on a missing Connect button</a>{" "}
        gives these reasons:
      </p>
      <ul>
        <li>
          <strong>You already sent a request.</strong> It shows as Pending. Sending again does nothing; wait or withdraw.
        </li>
        <li>
          <strong>You are already connected.</strong> Send a message instead.
        </li>
        <li>
          <strong>The member has over 500 connections or has set Follow as their default.</strong> Connect moves under the More
          button in the profile&rsquo;s introduction.
        </li>
        <li>
          <strong>They are out of your network.</strong> LinkedIn may not offer Connect to members it treats as outside it.
        </li>
        <li>
          <strong>Your primary email is unconfirmed, bounced or new.</strong> Confirm it in your settings and Connect
          comes back.
        </li>
      </ul>
      <p>
        There is one more case with the button in place. The restrictions page says that after you withdraw an invitation
        you cannot invite the same person again for up to three weeks. A request to someone you withdrew last week fails
        while everyone else goes through. Nora leaves anyone it withdrew out of new searches for{" "}
        {LINKEDIN_LIMITS.reinviteBlockDays} days, so the lockout is never hit.
      </p>

      <h2 id="account">Account problems: the email prompt and a restriction</h2>
      <p>
        If LinkedIn asks for the person&rsquo;s email address before it will send, read it as a warning about your
        account. As of December 2026,{" "}
        <a href={LI_BEST_PRACTICES} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s best practices page for connecting</a>{" "}
        says the prompt means it has found your account in breach of its User Agreement when sending invitations. It may
        lift on its own, and if it keeps coming back, the account can be required to give an email for every future
        invitation. Invite only people you know, and send fewer.
      </p>
      <p>
        A full restriction goes further than invitations: a notice, repeated sign-in checks, or being logged out. Turn
        off every tool, follow the notice, and do not open a second account. Our plan for a{" "}
        <Link href="/guides/linkedin-account-restricted">restricted LinkedIn account</Link> walks through the first 48
        hours and a safe restart.
      </p>

      <h2 id="avoid">What not to do while requests are failing</h2>
      <ul>
        <li>
          <strong>Do not keep pressing Send.</strong> Each refused attempt is one more signal on an account LinkedIn is
          already slowing down.
        </li>
        <li>
          <strong>Do not mass-withdraw.</strong> Clearing hundreds in one sitting is a burst of its own, and it locks you
          out of every one of those people.
        </li>
        <li>
          <strong>Do not run two tools on one account.</strong> Neither knows what the other sent, so together they pass
          the limits each one was set to respect.
        </li>
        <li>
          <strong>Do not come back at the old pace.</strong> When requests send again, start below the week that caused
          the problem and build up.
        </li>
      </ul>
    </ArticleLayout>
  );
}
