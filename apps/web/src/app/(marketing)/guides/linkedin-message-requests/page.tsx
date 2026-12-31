import type { Metadata } from "next";
import Link from "next/link";
import { FREE_NOTES_PER_MONTH, INVITE_NOTE_MAX_CHARS } from "@le/shared";
import { ArticleLayout, articleMeta, Callout, CompareTable, type Faq } from "@/components/article";
import { ClickPath } from "@/components/seo/media-figures";

const PATH = "/guides/linkedin-message-requests";

export const metadata: Metadata = articleMeta(PATH);

/* LinkedIn Help pages this guide cites, as read on 31 December 2026. */
const HELP = "https://www.linkedin.com/help/linkedin/answer";
const LI_REQUESTS = `${HELP}/a552485`;
const LI_RECEIPTS = `${HELP}/a567370`;
const LI_EVENTS = `${HELP}/a570508`;
const LI_GROUP_LIMITS = `${HELP}/a544801`;
const LI_SETTINGS = `${HELP}/a547225`;
const LI_HARMFUL = `${HELP}/a1341705`;
const LI_REPORT = `${HELP}/a1344213`;
const LI_FILTERS = `${HELP}/a542831`;
const LI_DELETE = `${HELP}/a550661`;
const LI_INVITATIONS = `${HELP}/a542708`;

const FAQ: readonly Faq[] = [
  {
    q: "Do LinkedIn message requests expire?",
    a: "LinkedIn's help pages give no expiry for them. The six-month limit you may have read about belongs to connection invitations, which are a different thing.",
  },
  {
    q: "Will I get a notification for a message request?",
    a: "Yes, LinkedIn notifies you when one arrives. If you may have missed one, open Messaging and look for the request count.",
  },
  {
    q: "Is there a character limit on a message request?",
    a: `LinkedIn's page on message requests doesn't give one. The ${INVITE_NOTE_MAX_CHARS} characters people quote are the limit for the note on a connection invitation, and free accounts get as few as ${FREE_NOTES_PER_MONTH} of those notes a month.`,
  },
  {
    q: "Is a message request the same as InMail?",
    a: "No. InMail comes with a paid plan and uses a credit. A message request is free, but it only works between current coworkers and people who share a group.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="A LinkedIn message request is a message from somebody you aren't connected to, usually a coworker or a member of one of your groups. It waits outside your inbox until you accept it. To find yours, open Messaging and click the line that says how many message requests you have. Nobody is told if you decline, and they can't see that you read it."
      faq={FAQ}
      cta={{
        title: "Let Nora watch the inbox",
        text: "Nora reads every reply to your LinkedIn outreach, drafts the answer and tells you which ones need you.",
      }}
      conclusion={
        <p>
          Check for the request count whenever you open Messaging, since it is easy to scroll past. Accept the ones you would
          have answered at a conference and decline the rest without guilt, because nobody is told. If you want to stay in
          touch with someone after the chat, send them an invitation too, and our{" "}
          <Link href="/guides/linkedin-connection-request-templates">connection request examples</Link> will save you staring
          at the empty note.
        </p>
      }
    >
      <h2 id="what">What is a message request on LinkedIn?</h2>
      <p>
        Most people have to connect with you before they can write to you for free. Message requests are an exception for two
        groups:{" "}
        <a href={LI_REQUESTS} rel="nofollow noopener" target="_blank">
          current coworkers and members of a group you both belong to
        </a>
        . Their first message arrives as a request, so you can read it and decide before a conversation starts.
      </p>
      <p>
        That is different from a connection invitation, which asks to join your network and sits under My Network. If you came
        here to write to a stranger yourself, we cover that in{" "}
        <Link href="/guides/message-someone-on-linkedin-without-connecting">messaging someone without connecting</Link>. If
        outreach is part of your job, <Link href="/">Nora, our AI SDR for LinkedIn</Link>, can send the invitations for you.
      </p>
      <p>
        Older advice says anyone at the same LinkedIn event can send you one. That has changed. An organizer can still write to
        the people attending, but{" "}
        <a href={LI_EVENTS} rel="nofollow noopener" target="_blank">
          attendees can no longer send each other requests through the event
        </a>
        .
      </p>

      <h2 id="see">How to see message requests on LinkedIn</h2>
      <p>
        They have their own list, separate from your normal messages. On a computer it opens from a line of text, and in the app
        from an icon.
      </p>
      <ClickPath
        label="Where to find and accept a LinkedIn message request, on a computer and in the app"
        rows={[
          {
            where: "On a computer",
            steps: ["Click Messaging", "Click the line with the number of message requests", "Open the request", "Click Accept"],
          },
          {
            where: "In the app",
            steps: ["Tap the Messaging icon", "Tap the Message Request icon at the top", "Open the request", "Tap Accept"],
          },
        ]}
        caption="Based on LinkedIn's help page, read December 31, 2026. LinkedIn moves buttons around, so yours may sit a little differently."
      />
      <p>
        Can&rsquo;t see the line? Most likely nothing is waiting, as the label is a count of open requests. Look in Spam as well
        before you give up on a message you were expecting.
      </p>

      <h2 id="accept-or-decline">How to accept or decline a message request</h2>
      <p>
        Open it and read it first. Reading commits you to nothing. If you choose <strong>Accept</strong>, the conversation moves
        to your main inbox and carries on like any other. If you decline, it leaves the list and LinkedIn doesn&rsquo;t notify
        the sender.
      </p>
      <p>
        Declined the wrong one? You can get it back. In the messaging window, open the <strong>More</strong> menu, choose{" "}
        <strong>Declined message requests</strong>, open the message and accept it. The same menu exists in the app.
      </p>
      <h3 id="sender-sees">What the sender can see</h3>
      <CompareTable
        caption="What the other person finds out"
        columns={["What the sender sees"]}
        rows={[
          { label: "Read it and leave it", values: ["Nothing. Read receipts don't start until you accept"] },
          { label: "Accept it", values: ["Read receipts, if you both have them switched on"] },
          { label: "Decline it", values: ["Nothing. LinkedIn sends no notice"] },
          { label: "Report it", values: ["Not told who reported them"] },
        ]}
      />
      <p>
        The setting behind the first two rows is{" "}
        <a href={LI_RECEIPTS} rel="nofollow noopener" target="_blank">
          Delivery and typing indicators
        </a>
        , under Data privacy. Turn it off and nobody sees when you have read something. You lose sight of theirs too.
      </p>
      <h3 id="which">Which ones to accept</h3>
      <p>
        Look at two things: is the group or company you share real to you, and does the message say why it was sent to you in
        particular? Here are two invented examples from the same marketing group.
      </p>
      <Callout>
        <p>
          <strong>Worth accepting:</strong> &ldquo;Hi Dana, you said in the group that your webinar sign-ups halved after the
          form change. We had that in May. Want to hear what fixed it?&rdquo;
        </p>
        <p>
          <strong>Safe to decline:</strong> &ldquo;Hi, I help companies like yours grow. When are you free for a quick
          call?&rdquo;
        </p>
      </Callout>
      <p>
        The first could only have gone to Dana. The second could have gone to the whole member list, and probably did. If you
        send outreach yourself, that is the test your own first line has to pass.
      </p>

      <h2 id="accepted">What does &ldquo;message request accepted&rdquo; mean on LinkedIn?</h2>
      <p>
        It means the two of you can carry on the conversation. LinkedIn describes accepting as continuing the chat and says
        nothing about joining each other&rsquo;s network. Becoming a 1st-degree connection comes from{" "}
        <a href={LI_INVITATIONS} rel="nofollow noopener" target="_blank">
          accepting an invitation
        </a>
        , which is a separate step either of you can take.
      </p>
      <p>
        If you were the sender, answer while they still remember you. They opened the door to one conversation, so reply to what
        they said and leave the pitch for later. Our guide to{" "}
        <Link href="/guides/linkedin-follow-up-sequence">LinkedIn follow-up messages</Link> has timings and wording.
      </p>

      <h2 id="disappeared">Why did a LinkedIn message request disappear?</h2>
      <p>
        It may have moved rather than gone. Check these places in order.
      </p>
      <ol>
        <li>
          <strong>Your main inbox.</strong> If you accepted it, it moved there. Look under Focused, Other and Archived.
        </li>
        <li>
          <strong>Declined message requests.</strong> One wrong tap puts it there. Open it from the More menu.
        </li>
        <li>
          <strong>Spam.</strong> With harmful message detection switched on,{" "}
          <a href={LI_HARMFUL} rel="nofollow noopener" target="_blank">
            a flagged message from somebody new goes straight to the spam folder
          </a>
          . A request may be caught the same way. Choose{" "}
          <a href={LI_FILTERS} rel="nofollow noopener" target="_blank">
            Spam from the category menu
          </a>{" "}
          above your messages.
        </li>
        <li>
          <strong>Your invitations.</strong> It may have been a connection request with a note. Those are under My Network, then
          Invitations.
        </li>
        <li>
          <strong>The sender took it back.</strong> People can{" "}
          <a href={LI_DELETE} rel="nofollow noopener" target="_blank">
            delete a message within 60 minutes of sending it
          </a>
          , and it goes for both sides. You may still see a line saying &ldquo;This message has been deleted&rdquo;.
        </li>
      </ol>

      <h2 id="limit">How many message requests can you send on LinkedIn?</h2>
      <p>
        LinkedIn says it may limit messages to people you aren&rsquo;t connected to, and gives no number for ordinary members.
        The one figure it publishes is for people who run a group:{" "}
        <a href={LI_GROUP_LIMITS} rel="nofollow noopener" target="_blank">
          admins can send up to 50 new requests a day
        </a>{" "}
        to members they aren&rsquo;t connected to. You will see 10 or 15 a month quoted for everyone else. We couldn&rsquo;t find
        either on LinkedIn&rsquo;s own pages, so don&rsquo;t plan around them.
      </p>
      <p>
        Invitations do have limits you can plan for, and we list them by account type in{" "}
        <Link href="/linkedin-automation-limits">LinkedIn limits</Link>.
      </p>

      <h2 id="turn-off">How to turn off or report message requests</h2>
      <p>
        On a computer, click <strong>Me</strong>, then <strong>Settings &amp; Privacy</strong>, then{" "}
        <strong>Data privacy</strong>. Under &ldquo;Who can reach you&rdquo;, open <strong>Messages</strong>.{" "}
        <a href={LI_SETTINGS} rel="nofollow noopener" target="_blank">
          Each type of message has its own switch
        </a>
        . In the app, tap your photo to reach the same settings. Your connections can always write to you, so with them the
        answer is to block the person.
      </p>
      <p>
        If a request looks like a scam, don&rsquo;t follow its links or move the chat to another app. To{" "}
        <a href={LI_REPORT} rel="nofollow noopener" target="_blank">
          report a conversation
        </a>
        , open it, click <strong>More</strong>, then <strong>Report this conversation</strong>, and pick a reason. If you don&rsquo;t see that menu before accepting, report the person from their
        profile instead.
      </p>
    </ArticleLayout>
  );
}
