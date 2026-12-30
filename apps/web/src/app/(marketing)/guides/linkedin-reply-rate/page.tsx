import type { Metadata } from "next";
import Link from "next/link";
import { LINKEDIN_LIMITS, MIN_FOR_RATE, RATE_TARGETS, wilson } from "@le/shared";
import { ArticleLayout, articleMeta, Callout, CompareTable, type Faq } from "@/components/article";
import { RateBars } from "@/components/seo/ga1-diagrams";
import { SameReplies } from "@/components/seo/media-figures";

const PATH = "/guides/linkedin-reply-rate";

export const metadata: Metadata = articleMeta(PATH);

/* Primary pages this guide cites, as read on 25 December 2026. */
const LI_INMAIL_RATE = "https://www.linkedin.com/help/linkedin/answer/a414226";
const LI_INMAIL_PERIOD = "https://www.linkedin.com/help/recruiter/answer/a413271";
const LI_INMAIL_CREDITS = "https://www.linkedin.com/help/linkedin/answer/a541643";

const TARGET = Math.round(RATE_TARGETS.reply * 100);
const WAIT_MIN = Math.round(LINKEDIN_LIMITS.acceptFollowUpMinMs / 60_000);
const WAIT_MAX = Math.round(LINKEDIN_LIMITS.acceptFollowUpMaxMs / 60_000);

/** One decimal, dropped when it is a zero. */
function pct(part: number, whole: number): number {
  return Math.round((part / whole) * 1000) / 10;
}

/**
 * One batch, start to finish. Every other number about it is worked out from
 * these, so the text, the table and the figure cannot disagree.
 */
const INVITED = 200;
const ACCEPTED = 56;
/** People who answered the first message, the second and the third. */
const REPLIES = [5, 3, 2] as const;
const REPLIED = REPLIES.reduce((sum, n) => sum + n, 0);
/** Each message goes only to the people who have not answered yet. */
const SENT = REPLIES.map((_, i) => ACCEPTED - REPLIES.slice(0, i).reduce((sum, n) => sum + n, 0));
const MESSAGES = SENT.reduce((sum, n) => sum + n, 0);

const PER_PERSON = pct(REPLIED, ACCEPTED);
const PER_MESSAGE = pct(REPLIED, MESSAGES);
const PER_INVITE = pct(REPLIED, INVITED);

const BENCHMARKS = [
  {
    label: "Conversations started",
    values: ["22.2%", "Median of 96,051 campaigns, 2025 to 2026"],
  },
  {
    label: "Accepted connections",
    values: ["18.1%", "Median of the same 96,051 campaigns"],
  },
  {
    label: "All outbound messages, including follow-ups, InMails and some emails",
    values: ["10.4%", "6.7 million messages, May 2025 to April 2026"],
  },
  {
    label: "Messages sent, across all campaign types",
    values: ["7.2%", "15.1 million contacts, 2025"],
  },
  {
    label: "Messages sent to people already connected",
    values: ["12.2%", "The same 2025 study"],
  },
  {
    label: "Connection requests, counting replies to the note",
    values: ["3.0%", "13.2 million requests, May 2025 to April 2026"],
  },
];

const WHO = [
  { label: "HR and talent", value: 10.9, note: "The most responsive role" },
  { label: "C-level executives", value: 7, note: "Close to the average, once they are reached" },
  { label: "Founders and owners", value: 6.4, note: "Below the average" },
  { label: "Netherlands", value: 10.5, note: "Among the highest of 17 countries" },
  { label: "Canada", value: 7.1, note: "Close to the average" },
  { label: "Australia", value: 6.4, note: "Below the average" },
  { label: "United Kingdom", value: 6.1, note: "Below the average" },
  { label: "United States", value: 6, note: "5.3 million of the 15.1 million contacts" },
];

const SAMPLES = (
  [
    [2, 10],
    [9, 50],
    [18, 100],
    [36, 200],
  ] as const
).map(([replied, accepted]) => {
  const { low, high } = wilson(replied, accepted);
  return {
    label: `${replied} replies from ${accepted} people`,
    values: [`${pct(replied, accepted)}%`, `${Math.round(low * 100)}% to ${Math.round(high * 100)}%`],
  };
});

const DIAGNOSIS = [
  {
    label: "Few accept, few reply",
    values: ["The list. These people don’t need what you sell", "Rework who you search for before you touch a word"],
  },
  {
    label: "Many accept, few reply",
    values: ["The first message. It pitched, or it asked nothing", "Rewrite it around one easy question"],
  },
  {
    label: "People reply only to the last message",
    values: ["The opener. The final message made the point the first one should have", "Move that point to the front"],
  },
  {
    label: "Many reply, few are interested",
    values: ["The offer, or a question so broad that anybody would answer it", "Ask about the problem you solve"],
  },
  {
    label: "Replies fell and nothing changed",
    values: ["Often a small batch. Sometimes a list that is running out of good fits", "Check the range, then look at the newest names"],
  },
];

const FAQ: readonly Faq[] = [
  {
    q: "Is a 10% response rate good on LinkedIn?",
    a: "It depends what was divided. Ten replies for every hundred messages is about average in the 2026 data. Ten replies for every hundred people who accepted your request is low, because a typical campaign hears back from about eighteen.",
  },
  {
    q: "Do automatic replies count towards my reply rate?",
    a: "Leave them out. An out-of-office message or a one-tap thanks tells you nothing about what you wrote. LinkedIn does count quick replies as responses to InMail, so an InMail rate will look a little better than the conversations behind it.",
  },
  {
    q: "Do follow-ups lower my reply rate?",
    a: "Counted per message, usually yes, because each one adds to the total sent and later messages tend to earn fewer answers. Counted per person, they can only raise it. That is the best reason to count people.",
  },
  {
    q: "Is LinkedIn outreach still working in 2026?",
    a: "Yes. Across 6.7 million outbound messages, the reply rate held between 10% and 11% from May 2025 to April 2026. Replies to the note on a connection request fell over the same months, from 3.5% to 2.2%.",
  },
  {
    q: "What is the difference between reply rate and response rate?",
    a: "Nothing, in most guides. LinkedIn says response rate when it talks about InMail, and there a tap on Not Interested counts as a response too. For ordinary messages, reply rate normally means somebody wrote back.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="A LinkedIn reply rate is the share of people who write back. In a typical campaign, a little under one in five of the people who accept your request will reply, and close to three in ten is strong. Averages counted per message run lower, at about 7% to 10%, so find out how a number was counted before you compare yours with it."
      faq={FAQ}
      conclusion={
        <p>
          Pick one way to count, people who replied out of people who accepted, and keep to it. Judge a batch once its last
          message has had a week to be answered, and compare it with your own last batch before anybody&rsquo;s benchmark. If
          plenty accept and few write back, start with the{" "}
          <Link href="/guides/linkedin-follow-up-after-connection">first message after they accept</Link>. It is the one
          they chose not to answer.
        </p>
      }
    >
      <h2 id="what-it-is">What is a LinkedIn reply rate?</h2>
      <p>
        It is replies divided by something, and the something is where the trouble starts. Some tools divide by the people you
        wrote to. Others divide by every message you sent, follow-ups included. A few go back to the invitations.
      </p>
      <p>
        Take one batch. You invite {INVITED} people and {ACCEPTED} accept. You write to all {ACCEPTED}, follow up twice with
        whoever is still quiet, and {REPLIED} people answer along the way. That took {MESSAGES} messages.
      </p>
      <SameReplies
        caption={`${REPLIED} replies from one batch, counted three ways`}
        rows={[
          { label: "Per person who accepted", part: REPLIED, whole: ACCEPTED, value: PER_PERSON },
          { label: "Per message sent", part: REPLIED, whole: MESSAGES, value: PER_MESSAGE },
          { label: "Per invitation sent", part: REPLIED, whole: INVITED, value: PER_INVITE },
        ]}
      />
      <p>
        All three are correct. Only the first tells you whether your messages work, because it leaves out the people who never
        saw one and doesn&rsquo;t punish you for following up. It is also how{" "}
        <Link href="/">Nora, the AI SDR for LinkedIn</Link>, reports replies: people who answered, out of people who
        accepted.
      </p>

      <h2 id="good">What is a good LinkedIn reply rate in 2026?</h2>
      <p>
        Match your own counting to a row below, then read across. Comparing a per-person rate with a per-message benchmark is
        how people decide they are doing twice as well as they are.
      </p>
      <CompareTable
        caption="LinkedIn reply rate benchmarks by what they divide by, as published by December 2026"
        columns={["Reply rate", "What was measured"]}
        rows={BENCHMARKS}
      />
      <p>
        The company behind the first two rows also says where weak and strong begin. Per conversation, under about 13% is weak
        and over 33% is strong. Per accepted connection, the lines are about 10% and 29%. Half of all campaigns sit below the
        medians in the table, so roughly one reply from every five or six people who accept is a normal result.
      </p>
      <p>
        Nora marks a strategy as on target once {TARGET}% of the people who accepted have replied. That is a little under the
        published median, so treat it as a floor.
      </p>
      <Callout>
        <p>
          <strong>Who is in these numbers.</strong> They come from companies that sell outreach tools or run campaigns for
          clients, measured on their own customers. We found no figures as large for people who write by hand. Treat them
          as a rough guide to what is normal.
        </p>
      </Callout>

      <h2 id="by-audience">LinkedIn reply rate by role, country and industry</h2>
      <p>
        Who you write to moves the number as much as what you write. The 2025 study of 15.1 million contacts split its results
        by job and by country. It counts per message sent, so compare these with its 7.2% average, not your per-person rate. It gives its
        size in contacts, so read the figures as a way to rank audiences.
      </p>
      <RateBars
        caption="LinkedIn reply rate by role and by country, one study of 2025 campaigns, replies divided by messages sent"
        bars={WHO}
        threshold={7.2}
        thresholdLabel="The study’s overall average, 7.2%"
      />
      <p>
        Industry spreads them further still, from 4.2% at the bottom to 10.5% at the top. Venture capital, staffing and
        professional services answered most. Retail and consumer electronics answered least. The study puts the usual American rate at about
        6%, so if you sell in the US, a figure below the global average can still be a good one.
      </p>

      <h2 id="inmail">What counts as a good InMail response rate</h2>
      <p>
        InMail is the one place where LinkedIn sets a number itself. As of December 2026, its help page on the{" "}
        <a href={LI_INMAIL_RATE} rel="nofollow noopener" target="_blank">InMail response rate</a> says recruiters must stay at
        13% or higher once they send 100 or more InMails in a 14-day period. Fall short and you get a warning, then a grace period, and if nothing improves{" "}
        <a href={LI_INMAIL_PERIOD} rel="nofollow noopener" target="_blank">bulk InMail is switched off for two weeks</a>.
      </p>
      <p>
        That rule is for Recruiter seats, not for a salesperson sending ordinary messages. It is still a useful marker
        for how low LinkedIn will let a response rate go.
      </p>
      <p>
        LinkedIn also counts generously. A tap on Not Interested is a response, and only replies in the first 30 days are
        included. There is a small reward for being answered at all: an InMail that gets any response within 90 days{" "}
        <a href={LI_INMAIL_CREDITS} rel="nofollow noopener" target="_blank">returns its credit</a>.
      </p>

      <h2 id="measure">How to measure your LinkedIn reply rate</h2>
      <ol>
        <li>
          <strong>Group people by the week you invited them.</strong> Mixing a new batch into an old one hides both.
          Our <Link href="/guides/linkedin-outreach-tracker">outreach tracker spreadsheet</Link> has a tab that does the
          grouping.
        </li>
        <li>
          <strong>Count people, not messages.</strong> Somebody who answers your third message counts once, the same as
          somebody who answers your first.
        </li>
        <li>
          <strong>Divide by the people who accepted.</strong> Whoever ignored the request belongs in your{" "}
          <Link href="/guides/linkedin-acceptance-rate">acceptance rate</Link>.
        </li>
        <li>
          <strong>Wait for the sequence to end.</strong> Give the last follow-up a week. A batch read on day three has not had
          its second message yet.
        </li>
        <li>
          <strong>Keep a second column for good replies.</strong> &ldquo;Please stop&rdquo; is a reply. Count the ones that ask
          something or say yes on their own.
        </li>
      </ol>

      <h3 id="sample-size">How many people you need before it means anything</h3>
      <p>
        More than one good week. Every row here is close to the same rate, and what changes is how far the true figure could
        sit from the one you see.
      </p>
      <CompareTable
        caption="The same LinkedIn reply rate at four sizes, with its likely range (95% Wilson interval)"
        columns={["Rate you see", "Where the true rate likely sits"]}
        rows={SAMPLES}
      />
      <p>
        Two replies from ten people could be a weak campaign or an excellent one. Nora shows no reply rate at all until{" "}
        {MIN_FOR_RATE} people have accepted, and even then we would wait for fifty before changing anything because of it.
      </p>

      <h2 id="why-low">Why your LinkedIn reply rate is low</h2>
      <p>
        Read it next to your acceptance rate. One number alone can&rsquo;t tell you whether the people are wrong or the words
        are, which was also the trouble with{" "}
        <Link href="/guides/linkedin-ssi-score-discontinued">LinkedIn&rsquo;s SSI score</Link>.
      </p>
      <CompareTable
        caption="What a low LinkedIn reply rate usually points to, and what to change first"
        columns={["Look at", "Change first"]}
        rows={DIAGNOSIS}
      />
      <p>
        The first row is the one people skip. Rewriting the message feels like progress, but no wording gets an answer from
        somebody who has no use for the product. If both numbers are low, go back to your{" "}
        <Link href="/guides/ideal-customer-profile-for-linkedin">ideal customer profile</Link>.
      </p>

      <h2 id="improve">How to improve your LinkedIn reply rate</h2>

      <h3 id="first-message">Make the first message easy to answer</h3>
      <p>
        A stranger gives you a few seconds, probably on a phone. Three things lose them: a paragraph about your company, a link,
        and a request for a call. Here is the same opener written both ways.
      </p>
      <blockquote>
        <p>
          <strong>Skipped:</strong> &ldquo;Thanks for connecting, Dana! We help agencies like yours scale onboarding with our
          award-winning platform. Do you have 15 minutes this week?&rdquo;
        </p>
        <p>
          <strong>Answered:</strong> &ldquo;Thanks for connecting, Dana. You wrote that you moved client onboarding to video.
          Did the bigger accounts go along with it?&rdquo;
        </p>
      </blockquote>
      <p>
        The second is shorter and proves you read something. Dana can answer it in one line without agreeing to anything.
      </p>

      <h3 id="timing">Write while they still remember you</h3>
      <p>
        Somebody who accepted an hour ago knows who you are. By Thursday you are one more name in the list. Nora checks for new
        connections every hour and writes {WAIT_MIN} to {WAIT_MAX} minutes after it sees one, inside your working hours. If you do this by hand, put ten
        minutes for new connections in your calendar each morning.
      </p>

      <h3 id="follow-up">Follow up once or twice, with something new</h3>
      <p>
        In the 2025 study, campaigns that messaged people who were already connected got 8.7% on the first message and another
        3.5% on the later ones. Stop after one and you give up more than a quarter of the answers. In campaigns that began
        with a connection request, about half of all replies came after the first step. A reminder that says only &ldquo;any thoughts?&rdquo; earns
        nothing, though. Our{" "}
        <Link href="/guides/linkedin-follow-up-sequence">follow-up sequence</Link> shows how far apart to space them and when to
        stop.
      </p>

      <h3 id="note">Give a reason in the request itself</h3>
      <p>
        The same study found that people who accepted a request with a note replied more often than people who accepted a blank
        one, 8.2% against 5.3%, while slightly fewer accepted. That doesn&rsquo;t prove the note caused it. It does fit with
        what happens next: somebody who read your reason and still said yes may already be interested. See{" "}
        <Link href="/guides/should-you-add-a-note-linkedin">when a note is worth adding</Link>.
      </p>

      <h3 id="answer-fast">Answer the replies you already have</h3>
      <p>
        This changes no percentage, and it is often the quickest win here. A reply left for three days is a conversation
        you paid for and dropped. Clear them before you send anything new, then use our guide to{" "}
        <Link href="/guides/book-meetings-from-linkedin">turning a LinkedIn reply into a meeting</Link>.
      </p>

      <h2 id="to-meetings">From reply rate to meetings: working out what you need</h2>
      <p>
        A reply rate becomes useful when you run it backwards. Say you want four meetings a month and one in four replies turns
        into a meeting. You need 16 replies. At 18% of accepted connections that is about 89 new connections, and at a 28%
        acceptance rate about 318 invitations.
      </p>
      <p>
        Now change one thing at a time. Lift the reply rate from 18% to 24% and the same four meetings take about 239
        invitations, nearly 80 fewer. LinkedIn caps how many you can send, so once you reach that cap, better rates are the only
        way to get more meetings from one account. The one-in-four is only an example, so put your own numbers in. The{" "}
        <Link href="/linkedin-automation-limits">LinkedIn connection limits</Link> page shows how many invitations a month you
        have to work with.
      </p>
    </ArticleLayout>
  );
}
