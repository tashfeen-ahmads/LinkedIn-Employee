import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable } from "@/components/article";
import { Gc1RequestFlow, type Gc1FlowStep } from "@/components/seo/gc1-request-flow";
import { FREE_NOTES_PER_MONTH, INVITE_NOTE_MAX_CHARS } from "@le/shared";

const PATH = "/guides/message-someone-on-linkedin-without-connecting";

export const metadata: Metadata = articleMeta(PATH);

/* LinkedIn Help pages this guide cites, as read on 22 December 2026. */
const HELP = "https://www.linkedin.com/help/linkedin/answer";
const LI_SEND = `${HELP}/a554575`;
/* Read on 30 December 2026. */
const LI_CONNECTIONS = `${HELP}/a541865`;
const LI_REQUESTS = `${HELP}/a552485`;
const LI_OPEN_PROFILE = `${HELP}/a541684`;
const LI_OPEN_SEND = `${HELP}/a544787`;
const LI_GROUP_FAQ = `${HELP}/a548266`;
const LI_GROUP_LIMITS = `${HELP}/a544801`;
const LI_EVENTS = `${HELP}/a570508`;
const LI_INMAIL = `${HELP}/a546814`;
const LI_NOTE = `${HELP}/a563153`;

/* The site's one phrasing of the free note allowance (see /linkedin-automation-limits). */
const FREE_NOTES = `${FREE_NOTES_PER_MONTH} to 5`;

const ROUTES = [
  {
    label: "Connection request with a note",
    values: ["Any account", "Free", `${FREE_NOTES} notes on a free plan, no note cap on Premium`],
  },
  {
    label: "Open Profile message",
    values: ["Any account, if the other person has Premium and switched the setting on", "Free, no InMail credit", "Limited, number not published"],
  },
  {
    label: "Group message request",
    values: ["Members of the same LinkedIn group", "Free", "No number published for ordinary members"],
  },
  {
    label: "Coworker message request",
    values: ["People who work at the same company now", "Free", "No number published"],
  },
  {
    label: "InMail",
    values: ["Paid plans only", "One credit per message", "The credits your plan includes"],
  },
];

const PATHWAY: readonly Gc1FlowStep[] = [
  {
    question: "Do you work at the same company now?",
    stopWhen: "Yes",
    cause: "send a coworker message request from Messaging.",
    fix: "free.",
    otherwise: "No: go to 2.",
  },
  {
    question: "Are you both in the same LinkedIn group?",
    stopWhen: "Yes",
    cause: "send a message request from the group’s member list.",
    fix: "free.",
    otherwise: "No: go to 3.",
  },
  {
    question: "Do they have Premium, and might Open Profile be on?",
    stopWhen: "Yes",
    cause: "try to message them from their profile.",
    fix: "free if the setting is on. If LinkedIn asks for a credit or an upgrade, go to 4.",
    otherwise: "No: go to 4.",
  },
  {
    question: "Do you have a note left this month?",
    stopWhen: "Yes",
    cause: "send a connection request with a note.",
    fix: "free, one note from your allowance.",
    otherwise: "No: go to 5.",
  },
  {
    question: "Are you on a paid plan with InMail credits?",
    stopWhen: "Yes",
    cause: "send an InMail, if this person is worth a credit.",
    fix: "one credit.",
    otherwise: "No: send a blank request, ask someone you both know, or use email.",
  },
];

const SAMPLE_NOTE =
  "Hi [name], your post on cutting onboarding from six weeks to two was useful. We are stuck at five. Which step did you drop first? Happy to connect either way.";

const FAQ = [
  {
    q: "Can you message someone on LinkedIn without Premium?",
    a: "Yes. A free account can send a connection request with a note, write to a member whose Open Profile is on, and send a message request to a current coworker or to someone in the same group. InMail is the only route here that needs a paid plan.",
  },
  {
    q: "Is it better to send an InMail or a connection request?",
    a: "Start with the connection request. It is free, and if they accept you can keep talking without spending anything. Save InMail for a few people who matter a lot.",
  },
  {
    q: "Can I message someone on LinkedIn if I only follow them?",
    a: "Following does not open a chat. It is missing from LinkedIn’s list of people you can message, so you still need one of the routes above. It does show you their posts, which gives you something real to write about.",
  },
  {
    q: "Will I know if someone declines my message request?",
    a: "No. They can decline in private and LinkedIn does not tell you. Treat a long silence as a no and move on.",
  },
  {
    q: "Can I attach a file to a message request?",
    a: "No. LinkedIn does not allow attachments in message requests. Say in one line what the file is and offer to send it.",
  },
  {
    q: "Can someone reply to my connection note without accepting?",
    a: "Yes. LinkedIn lets the person answer your note while the invitation is still pending. Ask something they can answer in one line.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="Yes, you can message someone on LinkedIn without connecting first. Put a note on a connection request, write to them free if their Open Profile is on, send a message request if you share a group or an employer, or pay for InMail. Which one works depends on your plan, their settings and what the two of you already have in common."
      faq={FAQ}
      cta={{
        title: "Let Nora send the connection requests",
        text: "It finds the people, sends connection requests with a note while your account has one left, and messages people once they accept. It does not send InMail or message requests.",
      }}
      conclusion={
        <p>
          Look for what you share before you look for a way to pay. A common employer or group gets you a free message
          request, a Premium member may have left the door open, and a short note covers most other people. Once
          somebody accepts, the hard part changes, and our guide to the{" "}
          <Link href="/guides/linkedin-follow-up-after-connection">first message after a LinkedIn connection</Link> picks
          up from there.
        </p>
      }
    >
      <h2 id="who">Who you can message on LinkedIn without connecting</h2>
      <p>
        Your 1st-degree connections and LinkedIn Pages are free to message on any account. For everyone else there is a
        condition. As of December 2026,{" "}
        <a href={LI_SEND} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s page on sending messages</a> lists
        three kinds of people outside your network you may still be able to write to: Premium members with Open Profile
        turned on, members of a group you belong to, and your current coworkers. Anyone else needs an InMail.
      </p>
      <p>
        That list leaves out the note on a connection request, since a note is part of asking to connect. We count it
        anyway. The person reads your words before they decide, and they can write back without accepting.
      </p>
      <CompareTable
        caption="Five ways to message someone on LinkedIn without connecting, from LinkedIn’s help center, December 2026"
        columns={["Who can use it", "Cost", "Monthly cap"]}
        rows={ROUTES}
      />
      <p>
        <Link href="/">Nora, our AI SDR for LinkedIn</Link>, uses only the first row. It sends
        connection requests, with a note while the account has one left, and messages people once they accept. The other
        four you do by hand.
      </p>
      <p>
        If more than one row fits, start with whatever you have in common. This is the order we would try them in:
      </p>
      <Gc1RequestFlow
        label="Decision path for messaging someone on LinkedIn without connecting, from coworker request to InMail"
        steps={PATHWAY}
        actionLabel="Cost"
        tone="route"
        caption="Stop at the first yes that works. If that route is blocked, go on to the next question. The free routes come first, and InMail waits until the end because it is the only one that costs money."
      />

      <h3 id="already-connected">How to send a message on LinkedIn if you are already connected</h3>
      <p>
        Check whether you are connected first, because then messaging is free and has no conditions. If the profile says <strong>1st</strong> beside the
        name, you are connected:
      </p>
      <ol>
        <li>Open the person&rsquo;s profile and click <strong>Message</strong>.</li>
        <li>Type in the box that opens and click <strong>Send</strong>.</li>
      </ol>
      <p>
        You can also start from the Messaging icon at the top of LinkedIn: click the compose icon, type the name and pick the
        person. The app works the same way.{" "}
        <a href={LI_CONNECTIONS} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s steps for messaging connections</a>{" "}
        add that your message may reach them by email too, depending on their settings. If the profile says 2nd or 3rd, use
        one of the routes below.
      </p>

      <h2 id="note">Send a connection request with a note</h2>
      <p>
        This route is open to almost everyone. You don&rsquo;t need a shared group or a paid plan, and a
        yes gives you a connection you can message for free from then on.
      </p>
      <ol>
        <li>Open the person&rsquo;s profile and select <strong>Connect</strong>. If you can&rsquo;t see it, look under <strong>More</strong>.</li>
        <li>Choose <strong>Add a note</strong>.</li>
        <li>Write your message and select <strong>Send invitation</strong>.</li>
      </ol>
      <p>
        On the phone app, tap <strong>More</strong> on the profile and then <strong>Personalize Invite</strong>.
      </p>
      <p>
        You get {INVITE_NOTE_MAX_CHARS} characters, so there is room for one reason and one question. LinkedIn&rsquo;s
        pages disagree on how many notes a free account has each month, and our guide to the{" "}
        <Link href="/guides/linkedin-connection-note-character-limit">LinkedIn connection note character limit</Link>{" "}
        explains both numbers. If you have nothing specific to
        say, read{" "}
        <Link href="/guides/should-you-add-a-note-linkedin">whether to add a note at all</Link> before you spend one.
      </p>
      <p>
        <a href={LI_NOTE} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s page on personalizing invitations</a>{" "}
        says the recipient can reply to your note without accepting it. So you may end up talking with someone who
        never joins your network. Every request still counts toward the{" "}
        <Link href="/guides/linkedin-weekly-invitation-limit">weekly invitation limit</Link>, with or without a note.
      </p>

      <h2 id="open-profile">Message an Open Profile for free</h2>
      <p>
        Open Profile is a setting for Premium members. When it is on,{" "}
        <a href={LI_OPEN_PROFILE} rel="nofollow noopener" target="_blank">anyone on LinkedIn can message that person for free</a>,
        connected or not, and no InMail credit is used.
      </p>
      <ol>
        <li>Go to the Premium member&rsquo;s profile.</li>
        <li>On a computer, click <strong>Message</strong>. In the phone app, the button is called <strong>InMail</strong>.</li>
        <li>Type your message and press <strong>Send</strong>.</li>
      </ol>
      <p>
        Those are the steps on{" "}
        <a href={LI_OPEN_SEND} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s Open Profile instructions</a>. The
        phone button looks as if you are about to be charged. If the setting is on, you won&rsquo;t be.
      </p>
      <p>
        The harder question is whether the setting is on. A Premium badge does not settle it: LinkedIn controls the badge
        and Open Profile separately, so somebody can show one without the other. Try the steps above. If LinkedIn asks you
        to upgrade or to use a credit, assume it is off and send a connection request.
      </p>
      <p>
        Free accounts can send only a limited number of these each month. LinkedIn doesn&rsquo;t say how many.
      </p>

      <h2 id="group">Message someone in a shared LinkedIn group</h2>
      <p>
        If you are both in the same group, you can send a message request straight from the member list. They choose
        whether to accept it, and our guide to{" "}
        <Link href="/guides/linkedin-message-requests">LinkedIn message requests</Link> shows what it looks like on their side.
      </p>
      <ol>
        <li>Open the group from your Groups page.</li>
        <li>Select <strong>See all</strong> next to the members.</li>
        <li>Find the person and click <strong>Message</strong> beside their name.</li>
        <li>Write your message and click <strong>Send</strong>.</li>
      </ol>
      <p>
        Two things can stop you.{" "}
        <a href={LI_GROUP_FAQ} rel="nofollow noopener" target="_blank">Members can opt out of messages from their groups</a>,
        and LinkedIn may limit how much you send to people you are not connected to. The only daily figure
        we found from LinkedIn is for the people who run the group:{" "}
        <a href={LI_GROUP_LIMITS} rel="nofollow noopener" target="_blank">admins can send 50 new message requests a day</a>{" "}
        to members they aren&rsquo;t connected to.
      </p>
      <p>
        If you joined only to reach one person, answer a question or two in the group first. Then your message comes from a
        name they may have seen.
      </p>

      <h3 id="coworkers">Current coworkers</h3>
      <p>
        You can write to people at your own company the same way. Open <strong>Messaging</strong>, start a new message, type the coworker&rsquo;s name and send.{" "}
        <a href={LI_REQUESTS} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s page on message requests</a> says
        current coworkers, so don&rsquo;t count on this for people from an old job.
      </p>

      <h3 id="events">Why the event route stopped working</h3>
      <p>
        Plenty of advice still tells you to join a LinkedIn event and message the other attendees. That no longer works. As of
        December 2026,{" "}
        <a href={LI_EVENTS} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s page on messaging event attendees</a>{" "}
        says an attendee can privately message only the attendees they are already connected to, and can no longer send a
        message request through the event. The organizer still can, one person at a time.
      </p>
      <p>
        If you are only attending, mention the event in a connection note instead.
      </p>

      <h2 id="inmail">Send an InMail</h2>
      <p>
        InMail is LinkedIn&rsquo;s paid way to write to someone you have no link with. You need a paid plan, and each
        message uses a credit. The plans LinkedIn lists include between 5 and 50 credits a month, and our page on{" "}
        <Link href="/linkedin-automation-limits">LinkedIn limits by account type</Link> has the figures for the main
        ones. If the person accepts, declines or answers within 90 days, you get the credit back.
      </p>
      <p>
        On a computer, open the profile, click <strong>More</strong>, then <strong>Message</strong> followed by their name.
        The subject line is optional. Fill it in anyway, in plain words, because it is the first thing they see.{" "}
        <a href={LI_INMAIL} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s InMail instructions</a> add one catch:
        you can&rsquo;t reach a member who has turned InMail off.
      </p>
      <p>
        We would keep it for a short list. For fifty people who are roughly right,
        connection requests cost nothing and leave you with contacts.
      </p>

      <h2 id="introduction">Ask a mutual connection, or use email</h2>
      <p>
        Open the person&rsquo;s profile and look at the
        connections you share. Pick someone you could phone without it being strange, then ask for a specific favor:
        &ldquo;Would you introduce me to your old colleague who runs operations at [company]? I want to ask how they chose their warehouse
        software.&rdquo; Offer two lines they can forward.
      </p>
      <p>
        For email, check the contact details on their profile and their company&rsquo;s
        website. If they have published a work address, use it, say where you found it, and stop if they ask you to.
      </p>

      <h2 id="what-to-write">What to write when you are not connected</h2>
      <p>
        The person doesn&rsquo;t know you, so they are asking two things: why me, and what do you want? Answer both in the
        first two sentences. Leave out the link, the calendar and the paragraph about your company.
      </p>
      <p>
        <strong>A connection note.</strong> This one is {SAMPLE_NOTE.length} characters, brackets included:
      </p>
      <blockquote>
        <p>{SAMPLE_NOTE}</p>
      </blockquote>
      <p>
        <strong>A group message request.</strong> Name the group, since it is the reason you can write at all:
      </p>
      <blockquote>
        <p>
          Hi [name], we are both in the freight operations group. You answered a question there about detention fees last
          week, and I have the same problem with two carriers. Did you put the rule in the contract, or deal with it case
          by case?
        </p>
      </blockquote>
      <p>
        <strong>An Open Profile message.</strong> There is no group to lean on, so lead with what you noticed:
      </p>
      <blockquote>
        <p>
          Hi [name], I saw you are hiring three account managers in Leeds. I place people in that market and know two who
          are looking to move this spring. Would a short summary of each be useful? If you have it covered, no reply
          needed.
        </p>
      </blockquote>
      <p>
        Each one points at something the reader can check, asks one question, and is easy to turn down. If you want more
        wording to borrow from, we keep a set of{" "}
        <Link href="/guides/linkedin-connection-request-templates">LinkedIn connection request templates</Link> sorted by
        situation.
      </p>
      <Callout tone="safety">
        <p>
          <strong>One route per person, then wait.</strong> A note on Monday, an InMail on Tuesday and an email on
          Wednesday feels like being followed. Give the first message a couple of weeks before you try anything else.
        </p>
      </Callout>

      <h2 id="cant-message">Why you can&rsquo;t message someone on LinkedIn</h2>
      <p>When there is no way to write, or the message won&rsquo;t send, it is usually one of these:</p>
      <ul>
        <li>
          <strong>None of the routes fits.</strong> You share no group or employer, their Open Profile is off, and you are
          on a free plan. Send a connection request.
        </li>
        <li>
          <strong>They switched it off.</strong> Members can turn off InMail, and they can opt out of messages from groups.
          Paying more won&rsquo;t change either setting.
        </li>
        <li>
          <strong>You have sent a lot lately.</strong> LinkedIn limits how many messages a member can send in a period and
          doesn&rsquo;t publish the number. Stop for the day, then send fewer.
        </li>
        <li>
          <strong>They blocked you.</strong> You can&rsquo;t message a member who has blocked you. Leave it there.
        </li>
        <li>
          <strong>You are out of credits.</strong> An InMail needs one. Wait for next month&rsquo;s batch or send a request
          instead.
        </li>
      </ul>
      <p>
        If it is the invitation that fails, the causes are different, and our guide to a{" "}
        <Link href="/guides/linkedin-connection-request-not-sending">LinkedIn connection request not sending</Link> sorts
        them out one by one.
      </p>
    </ArticleLayout>
  );
}
