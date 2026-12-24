import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable } from "@/components/article";
import { PUBLIC_LIMITS } from "@/lib/site";
import { CopyButton } from "@/components/copy-button";
import { LINKEDIN_LIMITS } from "@le/shared";
import { backOff, classifyProviderError, dailyInviteCap } from "@le/linkedin";

const PATH = "/guides/linkedin-account-restricted";

export const metadata: Metadata = articleMeta(PATH);

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

/* The waits the sender really uses after LinkedIn's temporary-limit refusal. */
const THROTTLE = classifyProviderError("errors/cannot_resend_yet");
const FIRST_COOLDOWN_MS = THROTTLE.kind === "retry_later" ? THROTTLE.cooldownMs : 0;
const FIRST_COOLDOWN_H = Math.round(FIRST_COOLDOWN_MS / HOUR_MS);
const LONGEST_COOLDOWN_H = Math.round(backOff(FIRST_COOLDOWN_MS, Number.MAX_SAFE_INTEGER) / HOUR_MS);

/* The ramp the sender enforces, read at a few points rather than retyped. */
const REF = new Date("2026-01-01T12:00:00Z");
const capAfter = (days: number) => dailyInviteCap(new Date(REF.getTime() - days * DAY_MS), REF);
const CAP_DAY_7 = capAfter(7);
const CAP_DAY_14 = capAfter(14);

const FAQ = [
  {
    q: "How long does a LinkedIn restriction last?",
    a: "It depends on the kind. As of October 2026 LinkedIn's help center says most invitation restrictions lift automatically within a week: a first one after a few hours, several in one day after a few days, and one for too many outstanding invitations after up to a month. An automated-activity restriction ends at the time printed in the notice once the software is off. An identity check lasts until you complete it.",
  },
  {
    q: "Can a restricted LinkedIn account be recovered?",
    a: "Usually, yes. Invitation restrictions lift by themselves, automated-activity restrictions end on the date in the notice once the tool is disabled, and identity restrictions end when you verify. Accounts that stay restricted are mostly ones that kept sending into a restriction or were restricted repeatedly. If you think a restriction is a mistake, use the review route in the notice itself.",
  },
  {
    q: "Should I create a new LinkedIn account if mine is restricted?",
    a: "No. A second account does not lift the restriction on the first. It starts with no connections and no history, so it is the least trusted account you could send from, and running two profiles for one person adds a new problem on top of the one you have. Fix the cause, wait out the restriction and come back slowly on the account you already own.",
  },
  {
    q: "Will withdrawing pending invitations lift the restriction?",
    a: "No. LinkedIn's help center says withdrawing pending invitations does not remove an active restriction, and every withdrawal stops you inviting that person again for up to three weeks. Clearing very old invitations is still worth doing once you are sending again, a few at a time, because a large pile of ignored invitations is one of the reasons LinkedIn gives for restricting accounts.",
  },
  {
    q: "How do I get out of LinkedIn jail?",
    a: "\"LinkedIn jail\" is slang, usually for an invitation restriction. You get out by waiting: LinkedIn says most lift within a week and support will not remove one on request. Stop every tool, do not test the restriction by sending, and use the time to fix the list or the note. When it lifts, restart at the bottom of a warm-up ramp, not where you stopped.",
  },
  {
    q: "Can a LinkedIn Premium account be restricted?",
    a: "Yes. LinkedIn's help center says all members, Basic and Premium, are subject to the invitation limits, and that you cannot buy or acquire more invitations while restricted. Paying for a plan changes what you can do on LinkedIn, not the rules a restriction enforces.",
  },
  {
    q: "Can LinkedIn tell I used automation?",
    a: "LinkedIn names suspected automation as one of the reasons it restricts invitations, and its help center says it does not allow software that automates activity on the site. It does not publish how it detects it. What it can always see is the pattern: how many invitations, how fast, how many are ignored or reported. Those are the things you control.",
  },
];

const DECISION = [
  {
    label: "\"You've reached the weekly invitation limit\"",
    values: [
      "Weekly invitation limit, on invitations only",
      "Stop inviting. Messages, posts and replies still work.",
      "Typically one week",
    ],
  },
  {
    label: "Invitations fail, or a notice says the account is temporarily restricted, and the rest of LinkedIn works",
    values: ["Invitation restriction", "Pause every tool and send nothing. Do not mass-withdraw.", "A few hours to a few days; most within a week"],
  },
  {
    label: "The notice names automation, third-party software or a browser extension",
    values: ["Automated-activity restriction", "Disable the software, disconnect its access, and wait.", "Until the time printed in the notice"],
  },
  {
    label: "You are asked to verify your identity before you can sign in",
    values: ["Identity verification", "Verify from the notice inside LinkedIn's own app or site, never from an emailed link.", "Until you verify"],
  },
  {
    label: "No end date and no verification step",
    values: ["Indefinite or permanent restriction", "Use the review or appeal link in the notice. Do not open a second account.", "Not published"],
  },
];

const APPEAL_TEMPLATE = [
  "Hello,",
  "",
  "My LinkedIn account [your profile URL] was restricted on [date]. I use it for [your role, for example sales at your company].",
  "",
  "[Only if true:] Before the restriction I had connected [tool name] to send connection requests. I have disconnected it and removed its access, and I will send invitations myself, at a lower volume, from now on.",
  "",
  "I have read the User Agreement and I am not using any other software on the account. I would be grateful if you could review the restriction.",
  "",
  "Thank you,",
  "[Your name]",
].join("\n");

const APPEAL_ROUTES = [
  {
    label: "Content you posted",
    values: [
      "Sign in and follow the prompts to ask LinkedIn to revisit its decision.",
      "Say why the post meets the policy. LinkedIn reviews it and tells you the outcome.",
    ],
  },
  {
    label: "Profile, identity, or an account that looks compromised",
    values: ["Verify your identity from the screen you see when you sign in.", "Complete the check. The next section covers it."],
  },
  {
    label: "Automated tools",
    values: ["Disable the software. The account comes back at the time in the notice.", "Appeal only if you used no tool at all."],
  },
  {
    label: "Invitation restriction",
    values: ["None. LinkedIn says it will not remove one on request.", "Wait it out. Most lift within a week."],
  },
  {
    label: "No end date and no other step",
    values: ["The review link in the notice, if it has one.", "Send the template below once, then wait."],
  },
];

const ID_CHECKS = [
  {
    label: "The document",
    values: ["Valid and not expired, and a type accepted in your country.", "Use a passport or driver's license. Library and school IDs never pass."],
  },
  {
    label: "The photo",
    values: ["Clear, in focus, the whole card in frame, nothing covering it.", "Retake it in daylight, flat on a dark surface, with no glare."],
  },
  {
    label: "Where you started",
    values: ["The LinkedIn app or the notice on screen.", "Start again there. Never use a link that came by email or message."],
  },
  {
    label: "The name on your profile",
    values: ["The same name as on the ID.", "Profiles must reflect your real identity. Explain any difference in a support case."],
  },
  {
    label: "Still looping",
    values: ["Another route.", "Ask for the work email check or, in Canada, the EU or the UK, the notarized affidavit."],
  },
];

const NO_REASON_CHECKS = [
  {
    label: "Browser extensions",
    values: [
      "Any extension that reads, changes or acts on LinkedIn pages",
      "LinkedIn bans software that scrapes, alters the look of, or automates the site, so a design extension counts too.",
    ],
  },
  {
    label: "Tools you stopped using",
    values: ["Old campaigns, schedulers and app connections that still have access", "A tool you forgot can keep sending."],
  },
  {
    label: "Who else signs in",
    values: ["An assistant, agency or teammate using your login", "LinkedIn may restrict an account that looks compromised."],
  },
  {
    label: "Your profile",
    values: ["The name, photo, background photo and job history", "Profile violations, repeated, can restrict an account."],
  },
  {
    label: "Recent posts and comments",
    values: ["Anything reported or removed", "Some content violations restrict an account after one incident."],
  },
  {
    label: "Pending invitations",
    values: ["A large pile of old, unanswered invitations", "Ignored and pending invitations are a published cause of invitation restrictions."],
  },
];

const DURATIONS = [
  {
    label: "First invitation restriction",
    values: ["A few hours", "Wait, then send far fewer invitations than before."],
  },
  {
    label: "Several invitation restrictions in one day",
    values: ["A few days", "Treat it as a warning about the pattern, not bad luck."],
  },
  {
    label: "Too many outstanding invitations",
    values: ["Up to a month", "The longest one. The pending pile is the cause."],
  },
  {
    label: "Invitation restriction, in general",
    values: ["Most lift within a week", "Support will not lift it on request."],
  },
  {
    label: "Automated activity",
    values: ["Until the time in the notice", "Re-enabled automatically once the software is disabled."],
  },
  {
    label: "Identity verification",
    values: ["Until you verify", "No published review time. Estimates from other sites vary and are not reliable."],
  },
  {
    label: "Indefinite or permanent",
    values: ["Not published", "Nobody outside LinkedIn knows the criteria."],
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="If your LinkedIn account is restricted, stop every tool that touches it, read the exact notice to see which restriction you have, and take only the step that notice asks for: wait out an invitation restriction, disable the software if automation is named, verify your identity if asked. Most restrictions are temporary; the ones that drag on are usually the ones somebody kept sending into."
      faq={FAQ}
      conclusion={
        <p>
          A restriction is LinkedIn asking you to stop, and the accounts that recover fastest are the ones that do exactly that:
          read the notice, take the one step it names, and send nothing until it lifts. When you start again, start lower than
          before and let the pace rise slowly, the way our{" "}
          <Link href="/guides/linkedin-warm-up-schedule">week by week warm-up schedule</Link> lays out. The aim is not to get
          back to the old volume quickly, but to never need this page twice.
        </p>
      }
    >
      <Callout tone="info">
        <p className="ga2-summary-title">In short</p>
        <ul className="ga2-callout-list">
          <li>
            <strong>Invitation restriction</strong> (the common one): the rest of the account works. Wait. LinkedIn says most
            lift within a week, and support cannot lift one early.
          </li>
          <li>
            <strong>Automated activity</strong>: disable the tool. The account comes back at the time printed in the notice.
          </li>
          <li>
            <strong>Identity check</strong>: complete it from the notice inside LinkedIn, nowhere else.
          </li>
          <li>
            <strong>Afterwards</strong>: restart at around {PUBLIC_LIMITS.invitesPerDayStart} invitations a day, not where you
            stopped.
          </li>
        </ul>
      </Callout>

      <h2 id="which-restriction">Which restriction do you have? Match the exact notice</h2>
      <p>
        &quot;Restricted&quot; covers several different things with different fixes, and most guides blend them together. The
        wording LinkedIn shows you, or the error you get when you try to invite someone, tells you which one you are dealing
        with. Screenshot it before you do anything else, then find it in the table. The wording on screen varies, so match on
        what the notice says rather than the exact words. If software sends for you, from a browser extension to a cloud
        service like <Link href="/">Nora, our AI SDR for LinkedIn</Link>, pause it before you read on.
      </p>
      <CompareTable
        caption="Which LinkedIn restriction you have, by what the notice says, and what to do first (durations from LinkedIn's help center, as of October 2026)"
        columns={["What it is", "First action", "Typical duration"]}
        rows={DECISION}
      />
      <p>
        No notice at all, just requests that will not go through? That is often not a restriction, and our guide to a{" "}
        <Link href="/guides/linkedin-connection-request-not-sending">LinkedIn connection request not sending</Link> sorts out the other causes first.
      </p>
      <p>Each notice in more detail:</p>

      <h3 id="weekly-limit-notice">&quot;You&apos;ve reached the weekly invitation limit&quot;</h3>
      <p>
        This one stops invitations and nothing else, so you can still message, post, reply and accept invitations people send
        you. As of December 2026, LinkedIn&apos;s own page on{" "}
        <a href="https://www.linkedin.com/help/billing/answer/a550555" rel="nofollow noopener" target="_blank">reaching the invitation limit</a>{" "}
        says it typically lasts one week and that withdrawing pending invitations will not remove it. LinkedIn does not publish
        the number. Our{" "}
        <Link href="/guides/linkedin-weekly-invitation-limit">guide to the weekly invitation limit</Link> covers when it resets and
        how to plan a week so you do not meet it. The fix is simply to stop inviting until it clears.
      </p>

      <h3 id="temporarily-restricted">&quot;Your account has been temporarily restricted&quot; (unusual activity)</h3>
      <p>
        This one has two common shapes. If you can still use LinkedIn but invitations fail, it is an <strong>invitation
        restriction</strong>. LinkedIn&apos;s help page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a551012" rel="nofollow noopener" target="_blank">invitation restrictions</a> gives three reasons for
        those, as of October 2026: too many invitations sent too fast, invitations that people ignore, leave pending or flag
        as spam, and suspected automation. LinkedIn
        says it cannot share more about the specific reason.
      </p>
      <p>
        If the notice names automation, third-party software or a browser extension, it is an <strong>automated-activity
        restriction</strong>. LinkedIn&apos;s instruction on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a1340567" rel="nofollow noopener" target="_blank">automated activity</a> is to review the software,
        disable it, and wait: the account is
        re-enabled automatically at the time the notice states.
      </p>

      <h3 id="id-verification">ID verification requested</h3>
      <p>
        You are asked to prove who you are before you can sign in. Start it from the notice in the LinkedIn app or site, never
        from a link that arrives by email or message: a fake &quot;verify your account&quot; page is a common way to steal a
        login. What the check asks for, and what to do when it keeps failing, is in{" "}
        <a href="#verify-identity-loop">the identity verification section</a> below.
      </p>

      <h3 id="permanently-restricted">Permanently restricted</h3>
      <p>
        A notice that gives no end date and offers no verification step. It is rare compared with the others, and LinkedIn does
        not publish what leads to it. It has its own section{" "}
        <a href="#permanent">further down</a>, and the <a href="#appeal">appeal section</a> covers where its review route is.
      </p>

      <h2 id="first-48-hours">The first 48 hours</h2>
      <p>
        The instinct is to do something fast: write to support, log in from another device, try one more invitation. Most of
        that makes things worse. Here is what helps, in order.
      </p>
      <Callout tone="safety">
        <p>
          <strong>The one rule for the first hour:</strong> nothing sends. Pause every campaign in every tool connected to the
          account, including the ones you think are idle. An invitation sent into a restriction is one more request logged against
          an account LinkedIn has already decided to slow down.
        </p>
      </Callout>

      <h3 id="stop-everything">Stop every tool and every scheduled action</h3>
      <ol>
        <li>
          <strong>Pause everything.</strong> Every campaign, every scheduler, every browser extension that can act on LinkedIn.
          Jobs placed earlier in the day may still be waiting to fire, so pause the campaign, not just the next step. If you are
          not sure a tool still has access, disconnect it.
        </li>
        <li>
          <strong>Write down what was running.</strong> Invitations sent today and this week, how many are still pending, your
          acceptance rate over the last few weeks, and the date the account first started sending through a tool. Those numbers
          are how you find the cause.
        </li>
        <li>
          <strong>Do not test the restriction.</strong> Sending one invitation every hour to see whether it has lifted adds a
          refused attempt each time.
        </li>
      </ol>

      <h3 id="do-not-withdraw">Do not withdraw invitations in bulk</h3>
      <p>
        Mass-withdrawing pending invitations is the most common panic move, and it does not work. LinkedIn&apos;s help center says
        withdrawing will not remove the restriction, and each withdrawal stops you inviting that person again for up to
        three weeks. The pile still matters, because LinkedIn names ignored and pending invitations as a reason for restrictions,
        so clear the oldest ones later, a few at a time, once you are sending again. Our guide to{" "}
        <Link href="/guides/withdraw-pending-linkedin-invitations">withdrawing pending LinkedIn invitations</Link> has a simple
        housekeeping rule.
      </p>

      <h3 id="what-to-send">What to send LinkedIn</h3>
      <ul>
        <li>
          <strong>Invitation restriction:</strong> nothing. LinkedIn says it will not remove invitation restrictions on request.
          A ticket does not shorten the wait.
        </li>
        <li>
          <strong>Automated activity:</strong> nothing beyond disabling the software. The notice already carries the date.
        </li>
        <li>
          <strong>Identity verification:</strong> the verification itself, from the notice.
        </li>
        <li>
          <strong>A restriction you believe is wrong:</strong> an appeal, through the route the next section describes.
        </li>
      </ul>

      <h2 id="appeal">How to appeal a LinkedIn restriction</h2>
      <p>
        There is no single appeal form. As of December 2026, LinkedIn&apos;s help page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a1340522" rel="nofollow noopener" target="_blank">account restrictions</a>{" "}
        says that if you think a restriction was a mistake, you sign in and follow the steps on screen. Those steps depend on
        why the account was restricted, so the route is different for each kind.
      </p>
      <CompareTable
        caption="Where the appeal route is for each kind of LinkedIn restriction, from LinkedIn's help center as of December 2026"
        columns={["The route LinkedIn gives", "What to do"]}
        rows={APPEAL_ROUTES}
      />
      <p>Before you press anything, get three things ready:</p>
      <ol>
        <li>
          <strong>The notice itself.</strong> The screenshot you took, with the date. It is the only record of what LinkedIn
          told you.
        </li>
        <li>
          <strong>What was connected.</strong> Every tool and extension that had access to the account in the last month, and
          the day you removed each one.
        </li>
        <li>
          <strong>What you changed.</strong> One or two plain sentences. A short, factual appeal is easier to act on than a
          long one.
        </li>
      </ol>
      <p>
        Keep it accurate. If a tool was connected, say so and say you have disconnected it. An appeal that is later
        contradicted by what LinkedIn already logged does not help you. This is the shape that works: who you are, what
        happened, what you changed. Fill in the brackets and delete any line that is not true for you.
      </p>
      <blockquote className="ga2-template">
        {APPEAL_TEMPLATE.split("\n\n").map((para) => (
          <p key={para}>{para}</p>
        ))}
      </blockquote>
      <div className="ga2-actions">
        <CopyButton value={APPEAL_TEMPLATE} label="Copy appeal template" />
      </div>
      <p>
        Send it once, then wait. LinkedIn does not publish a review time for any kind of appeal. While you wait, keep every
        tool off and do not open a new account.
      </p>

      <h2 id="verify-identity-loop">Identity verification loop: when the check keeps coming back</h2>
      <p>
        As of December 2026, LinkedIn&apos;s page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a1342692" rel="nofollow noopener" target="_blank">verifying your identity to recover account access</a>{" "}
        says the check is run by Persona, an outside identity provider, and starts in the LinkedIn app. On a computer, you scan
        a QR code with your phone. You photograph a valid, unexpired government ID, driver&apos;s license or passport, or use a
        digital ID, and you may be asked for a selfie to match the face on it. Library and school ID cards are not accepted,
        and the accepted types vary by country.
      </p>
      <p>
        LinkedIn does not say how many tries you get or what happens when a check fails. When the same request keeps coming
        back, these are the things worth checking before you try again:
      </p>
      <CompareTable
        caption="What to check when LinkedIn's identity verification keeps failing, based on LinkedIn's help center as of December 2026"
        columns={["What to check", "What to do"]}
        rows={ID_CHECKS}
      />
      <p>
        If you cannot or will not upload an ID, there are two other routes. LinkedIn&apos;s help center has a separate
        workplace check that uses a work email. And the same help page says people in Canada, the EU or the UK can print LinkedIn&apos;s
        Affidavit of Identity, sign it in front of a notary public, and attach a scan to their support case.
      </p>
      <p>
        On privacy, LinkedIn says it receives the result, your name, year of birth, location, the ID type and a redacted copy,
        not your biometric data or the ID number, and that the data is generally deleted within 14 days of submission.
      </p>

      <h2 id="how-long">How long each restriction lasts (and what nobody knows)</h2>
      <p>
        Most articles quote durations with no source. These are the only ones LinkedIn publishes, as of October 2026. Anything
        more precise, such as &quot;24 to 48 hours&quot; for ID checks, is somebody&apos;s experience rather than a rule.
      </p>
      <CompareTable
        caption="How long LinkedIn restrictions last, as of October 2026. Every duration is from LinkedIn's help center; for the last row LinkedIn publishes none."
        columns={["How long", "What it means for you"]}
        rows={DURATIONS}
      />
      <p>
        What nobody outside LinkedIn knows: the thresholds. LinkedIn does not say how many invitations is &quot;many&quot;, how many
        ignored invitations is too many, or how a restriction feeds into the next one. Treat any tool or article that claims to
        know the exact line with suspicion, including this one.
      </p>

      <h2 id="linkedin-jail">&quot;LinkedIn jail&quot;: what people mean by it</h2>
      <p>
        &quot;LinkedIn jail&quot; is slang, not a LinkedIn term. People mostly use it for the invitation restriction: you can read and
        post, but you cannot grow your network for a while. Some use it for any restriction at all, which is why advice written
        under that phrase is often confused. If someone tells you how to &quot;get out of LinkedIn jail&quot;, check first which of the
        notices above they mean. For the invitation restriction there is no way out except time.
      </p>

      <h2 id="why">Why a LinkedIn account gets restricted: automation patterns that lead here</h2>
      <p>
        Hold the notes from your first hour against LinkedIn&apos;s three reasons. In our experience running a sender, the cause is
        usually one of these:
      </p>
      <ul>
        <li>
          <strong>A burst inside a daily cap.</strong> A daily cap limits the count, never the timing. The first account Nora ever ran sent seven
          invitations in 27 minutes on its first day of sending, well inside its daily limit, and LinkedIn was still refusing its
          invitations five days later. Nora now spreads a day&apos;s allowance across the working day. The story is in{" "}
          <Link href="/guides/is-linkedin-automation-safe">is LinkedIn automation safe?</Link>
        </li>
        <li>
          <strong>Full volume from day one.</strong> An account that sent nothing for months and then 30 invitations a day looks
          nothing like the person who owns it. A ramp exists for this.
        </li>
        <li>
          <strong>Low acceptance.</strong> If fewer than {PUBLIC_LIMITS.healthyAcceptance}% of invitations are accepted, the list is
          reaching people who see no reason to connect. That is ignored, pending and reported invitations, which is exactly what
          LinkedIn names.
        </li>
        <li>
          <strong>A big pending pile.</strong> Months of unanswered invitations. LinkedIn&apos;s longest invitation restriction, up to
          a month, is for exactly this.
        </li>
        <li>
          <strong>Template notes and links.</strong> The same sentence to everyone, or a URL in a connection note, is what gets
          ignored or reported.
        </li>
      </ul>
      <p>
        Compare your numbers with the{" "}
        <Link href="/linkedin-automation-limits">daily and weekly limits we enforce, and why</Link>.
      </p>

      <h2 id="no-reason">Restricted for no reason? Where to look</h2>
      <p>
        &quot;Restricted for no reason&quot; usually means LinkedIn did not give the reason. That is by design: LinkedIn support will not disclose anything more about the type of restriction or what caused it. There is
        almost always a cause, though, and LinkedIn&apos;s restrictions page names four kinds: content, the profile, identity,
        and automated tools. It adds that an account that looks compromised may be restricted on purpose, to protect it.
      </p>
      <p>Work down this list. Between them, the rows cover every cause LinkedIn publishes.</p>
      <CompareTable
        caption="Where to look when a LinkedIn restriction came with no reason, mapped to the causes in LinkedIn's help center as of December 2026"
        columns={["What to look for", "Why it counts"]}
        rows={NO_REASON_CHECKS}
      />
      <p>
        If the list turns up nothing, the invitation pattern is the next place to look. Check how many of your recent invitations
        were accepted against the benchmarks in our{" "}
        <Link href="/guides/linkedin-acceptance-rate">guide to LinkedIn acceptance rates</Link>, then follow the notice. Opening
        a new account is never the fix.
      </p>

      <h2 id="restart">Restarting safely</h2>
      <p>
        When the restriction lifts, do not resume where you stopped. Nothing about the account has changed except that it has now
        been restricted once, and the behavior that caused it will cause it again.
      </p>

      <h3 id="starting-cap">Back to the starting cap</h3>
      <p>
        Go back to the bottom of a warm-up ramp: around {PUBLIC_LIMITS.invitesPerDayStart} invitations a day, spread across your
        working hours, and climb from there. That is the same number Nora gives an account on the first day it ever sends. The full ramp is in the warm-up schedule linked at the end of this page, and the{" "}
        <Link href="/tools/linkedin-limit-calculator">LinkedIn limit calculator</Link> works out a safe number for any day.
      </p>

      <h3 id="two-week-plan">A two-week return plan</h3>
      <ol>
        <li>
          <strong>Days 1 to 3 after it lifts: no invitations.</strong> Answer messages, accept invitations people sent you, post
          if you normally post. Fix the cause: tighten the list, rewrite the note, delete any link from it.
        </li>
        <li>
          <strong>Days 4 to 7: {PUBLIC_LIMITS.invitesPerDayStart} a day.</strong> Spread across the working day with long, uneven gaps
          between them, not sent in one batch. Only send to people with an obvious reason to accept.
        </li>
        <li>
          <strong>Week 2: hold, then climb slowly.</strong> If acceptance stays at or above {PUBLIC_LIMITS.healthyAcceptance}%,
          move toward {CAP_DAY_7} a day, which is where Nora&apos;s ramp sits after one week of sending. If acceptance drops, stay at{" "}
          {PUBLIC_LIMITS.invitesPerDayStart}.
        </li>
        <li>
          <strong>From week 3: follow the ramp.</strong> About {CAP_DAY_14} a day by the end of the second week of sending, and never
          more than {PUBLIC_LIMITS.invitesPerWeek} a week in total.
        </li>
        <li>
          <strong>Every week: clear the oldest pending invitations</strong>, a handful at a time, and check acceptance.
        </li>
      </ol>
      <Callout tone="info">
        <p>
          <strong>How Nora handles a restart.</strong> Nora&apos;s ramp is measured from the account&apos;s first send, and a
          restriction does not reset it, because LinkedIn does not tell anyone what the restriction changed. To come back slower
          than the account&apos;s current allowance, lower each campaign&apos;s daily invitation limit before it resumes. A
          campaign&apos;s limit can always go below the ramp; nothing can go above it.
        </p>
      </Callout>

      <h2 id="permanent">Permanent restriction: appeal, and why a second account makes it worse</h2>
      <p>
        If the notice offers no end date and no verification, the only route is the review or appeal link inside it. Be factual
        and brief, and expect to wait: LinkedIn does not publish a review time. Third-party guides quote anything from days to
        weeks, which mostly tells you nobody knows.
      </p>
      <p>
        Do not open a second account while you wait. It does not lift the restriction on the first, and if the first is ever
        restored you then have two profiles for one person to explain. The account you have, restarted slowly, is worth more
        than a new one restarted fast.
      </p>

      <h2 id="what-nora-does">What Nora does if a connected account is restricted</h2>
      <p>
        Nora assumes a restriction can happen to any account, so it is built to stop first and explain second.
      </p>
      <ul>
        <li>
          <strong>It notices on the send itself.</strong> Each action reports the account&apos;s health back,
          and a nightly check asks again. The moment LinkedIn flags the account, Nora stops sending from it, and if the account
          is restricted or signed out you get an email the same day, so a silent campaign is never how you find out.
        </li>
        <li>
          <strong>It backs off, then further.</strong> If LinkedIn refuses invitations with a temporary limit, Nora stops inviting
          from that account for {FIRST_COOLDOWN_H} hours, and doubles the wait on each repeat, up to {LONGEST_COOLDOWN_H} hours.
          It never knocks every few minutes.
        </li>
        <li>
          <strong>Nobody is lost.</strong> Prospects who had not been invited yet keep their place in the
          queue. Nothing about them is marked as failed, and the invitation goes when the account is cleared to send.
        </li>
        <li>
          <strong>It clears old invitations.</strong> Once an invitation Nora sent has gone {LINKEDIN_LIMITS.withdrawAfterDays} days with
          no answer, Nora withdraws it, a handful per hour outside your sending hours, so the pending pile never grows.
        </li>
      </ul>
      <p>
        No tool can promise an account is never restricted: LinkedIn&apos;s terms prohibit automation in the first place, and
        Nora is no exception. The most any tool can do is keep your sending pattern well clear of the one that ends on this page.{" "}
        <Link href="/how-it-works">How Nora paces and approves outreach</Link> explains the rest.
      </p>
    </ArticleLayout>
  );
}
