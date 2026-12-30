import type { Metadata } from "next";
import Link from "next/link";
import { RATE_TARGETS } from "@le/shared";
import { ArticleLayout, articleMeta, Callout, CompareTable, type Faq } from "@/components/article";
import { ClickPath } from "@/components/seo/media-figures";
import { PUBLIC_LIMITS } from "@/lib/site";

const PATH = "/guides/linkedin-ssi-score-discontinued";

export const metadata: Metadata = articleMeta(PATH);

/* Pages this guide cites, as read on 30 December 2026. */
const LI_SSI = "https://business.linkedin.com/sell/resources/SSI";
const LI_CALC = "https://www.linkedin.com/help/linkedin/answer/a105145";
const RECORD = "https://rafalszymanski.pl/en/blog/ssi-behind-sales-navigator-paywall/";
const NEWS_2025 =
  "https://www.smartcompany.com.au/artificial-intelligence/linkedin-killed-trending-ssi-score-replaced-it-with-ai/";

const ACCEPT_TARGET = Math.round(RATE_TARGETS.acceptance * 100);
const REPLY_TARGET = Math.round(RATE_TARGETS.reply * 100);

/** One decimal, dropped when it is a zero. */
const pct = (part: number, whole: number) => Math.round((part / whole) * 1000) / 10;

/** Two invented months. Every rate in the text and the table is worked out from these. */
const MONTHS = [
  { invited: 160, accepted: 52, replied: 11, meetings: 3 },
  { invited: 300, accepted: 51, replied: 6, meetings: 1 },
] as const;
const [QUIET, BUSY] = MONTHS;
const each = (f: (m: (typeof MONTHS)[number]) => string) => MONTHS.map(f);

const FAQ: readonly Faq[] = [
  {
    q: "Can I still check my LinkedIn SSI score for free?",
    a: "No. The page at linkedin.com/sales/ssi still exists, but since September 8, 2026 it shows a score only to accounts with a Sales Navigator license.",
  },
  {
    q: "Does LinkedIn Premium include the SSI score?",
    a: "Not by LinkedIn's own wording. The notice it put on the page called SSI a Sales Navigator feature, and Premium Career and Premium Business are separate plans that don't include Sales Navigator.",
  },
  {
    q: "Is my account restricted if it says my access to SSI has been discontinued?",
    a: "No. The message is about one page. A restriction shows up when you sign in or try to send an invitation, and it says so.",
  },
  {
    q: "Can I get my old SSI score back?",
    a: "Not on a free account. If you once took a screenshot or wrote the number down, that is your only copy. LinkedIn's page about the score offers no export.",
  },
  {
    q: "Is it worth buying Sales Navigator to keep the score?",
    a: "Not for the score alone. Buy it if you need the search filters and saved lead lists. The score then comes along with it.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="LinkedIn discontinued the SSI score for every account without Sales Navigator on September 8, 2026. If your page says you do not have access to SSI, nothing is wrong with your account. Sales Navigator users can still see theirs. For everyone else, four numbers you can count yourself do the job better: acceptance rate, reply rate, good replies and meetings."
      faq={FAQ}
      cta={{
        title: "Let Nora keep these four numbers",
        text: "Nora finds people who fit, writes to them, and shows how many accepted, replied, replied well and booked over the period you pick.",
      }}
      conclusion={
        <p>
          The score mostly told you how busy you were on LinkedIn. Whether people wanted to hear from you was in there too,
          mixed in with everything else. A spreadsheet and ten minutes on a Friday will show it on its own. Start with the
          invitations you sent six weeks ago, and if the replies are there and the calls are not, our guide to{" "}
          <Link href="/guides/book-meetings-from-linkedin">booking meetings from LinkedIn</Link> covers that last step.
        </p>
      }
    >
      <h2 id="what-happened">What happened to the LinkedIn SSI score</h2>
      <p>
        LinkedIn had been backing away from the Social Selling Index for a while. In October 2025 an{" "}
        <a href={NEWS_2025} rel="nofollow noopener" target="_blank">Australian business news site</a> was already quoting
        LinkedIn as saying the score no longer reflected how selling works. The page itself kept loading for another ten
        months.
      </p>
      <p>
        Then it closed within days. Rafa&#322; Szyma&#324;ski, a LinkedIn sales trainer, has Sales Navigator on his own
        account and looked at the page from a second one without it. He{" "}
        <a href={RECORD} rel="nofollow noopener" target="_blank">kept a dated record</a> of what it showed.
      </p>
      <ClickPath
        label="How the LinkedIn SSI page changed up to September 2026 for an account without Sales Navigator"
        rows={[
          {
            where: "The SSI page, without Sales Navigator",
            steps: [
              "October 2025: LinkedIn already calls the score out of date",
              "September 7: the page loads, with a red notice that access ends soon",
              "September 8: the score is switched off",
              "Now: “You do not have access to SSI”",
            ],
          },
        ]}
        caption="The notice told people to get Sales Navigator to keep the score. With a license, the page never changed."
      />
      <p>
        We found no announcement or help article from LinkedIn about the cutoff. The date rests on people who watched the
        page. LinkedIn&rsquo;s{" "}
        <a href={LI_SSI} rel="nofollow noopener" target="_blank">own page about the score</a>, now titled &ldquo;From SSI to
        AI&rdquo;, still has a button to get your score and doesn&rsquo;t mention that most people can&rsquo;t.
      </p>

      <h2 id="who">Who can still see their SSI score</h2>
      <CompareTable
        caption="Who can see a LinkedIn SSI score, as of December 2026"
        columns={["Can you see it?", "Who else sees it"]}
        rows={[
          { label: "Free account", values: ["No", "Nobody"] },
          { label: "Premium Career or Premium Business", values: ["No, unless you also have Sales Navigator", "Nobody"] },
          { label: "Sales Navigator, on your own", values: ["Yes", "Nobody, unless you share it"] },
          { label: "Sales Navigator, on a company team", values: ["Yes", "Your team and your admin"] },
        ]}
      />
      <p>
        The last row catches people out. LinkedIn&rsquo;s help page on{" "}
        <a href={LI_CALC} rel="nofollow noopener" target="_blank">how the score is calculated</a> says a Sales Navigator team
        gets a leaderboard of everyone on it, and that admins may be shown how each person could score higher. The page
        is old, so ask your admin what they see today.
      </p>
      <p>
        Should you pay to get back in? Only if you would buy Sales Navigator anyway.{" "}
        <Link href="/">Nora, our AI SDR for LinkedIn</Link>, works with or without it, and our guide to{" "}
        <Link href="/guides/linkedin-prospecting-without-sales-navigator">prospecting without Sales Navigator</Link> shows how
        far a free account gets you.
      </p>

      <h2 id="measured">What the SSI score measured</h2>
      <p>
        It was a number from 0 to 100, made of four parts worth 25 points each. LinkedIn never published how much each action
        was worth. It did publish what goes in, and that list is more useful than the score.
      </p>
      <CompareTable
        caption="The four parts of the LinkedIn SSI score, and what LinkedIn says it counted"
        columns={["What LinkedIn counted", "Who decides it"]}
        rows={[
          { label: "Professional brand", values: ["A complete profile, endorsements, articles and the followers they bring", "Mostly you"] },
          { label: "Finding the right people", values: ["People searches, profile views, days active", "You"] },
          { label: "Engaging with insights", values: ["Shares, likes, comments, groups, messages sent and how many get a response", "You, except the responses"] },
          { label: "Building relationships", values: ["Connections, and how many of your requests are accepted", "The people you invite"] },
        ]}
      />
      <p>
        Read the right-hand column. Most of the list is about how much you did. Two items show whether the people you approach want to hear from you:
        the share of your requests that get accepted, and the share of your messages that get an answer. Those are the two to
        keep.
      </p>
      <p>
        They are also the first two rates Nora reports for a campaign.
      </p>

      <h3 id="good-score">What was a good SSI score?</h3>
      <p>
        LinkedIn compared you with your industry and your network, so a good score was one above theirs. The figure of 70 that
        gets passed around isn&rsquo;t on either of LinkedIn&rsquo;s pages. Szyma&#324;ski scores 65 against an industry
        average of 34, and says that pushing it to 85 once changed nothing in his sales.
      </p>

      <h2 id="why">Why LinkedIn moved away from the SSI</h2>
      <p>
        LinkedIn&rsquo;s page gives two reasons that matter here. A high score doesn&rsquo;t always go with measurable sales results. And chasing the score
        takes time away from closing deals and getting to know customers.
      </p>
      <p>
        There is also a commercial side. The same page goes on to sell Sales Navigator&rsquo;s AI features, and the notice
        told free users to buy a license to keep their score. You can accept the criticism of the score without taking the
        advice on what to buy.
      </p>

      <h2 id="affect">Does losing your SSI score affect your account?</h2>
      <p>
        Nothing suggests it does. Neither of LinkedIn&rsquo;s pages about the score says it changes who sees your posts or how
        many invitations you can send. The{" "}
        <Link href="/guides/linkedin-weekly-invitation-limit">weekly invitation limit</Link> is the same story: people still
        repeat that a high SSI raises it, and LinkedIn has never said so.
      </p>
      <p>
        If your posts have reached fewer people since September, look first at what you posted and how often.
      </p>

      <h2 id="track">What to track instead of the SSI score</h2>
      <p>
        Three rates and a count. You need nothing from LinkedIn except your sent invitations and your
        inbox.
      </p>
      <CompareTable
        caption="Four numbers that replace the LinkedIn SSI score for outreach"
        columns={["How to count it", "If it is low"]}
        rows={[
          {
            label: "Acceptance rate",
            values: ["People who accepted, divided by people you invited", "You are inviting the wrong people, or your profile doesn’t say who you help"],
          },
          {
            label: "Reply rate",
            values: ["People who answered, divided by people who accepted", "The first message is about you, or the people were never a fit"],
          },
          {
            label: "Good replies",
            values: ["Answers that ask something or say yes, divided by all answers", "People answer to be polite. What you offer doesn’t match a problem they have"],
          },
          {
            label: "Meetings",
            values: ["Calls booked, counted one by one", "You answer slowly, or you never suggest a time"],
          },
        ]}
      />
      <p>
        What counts as low? Nora aims for {ACCEPT_TARGET}% acceptance and {REPLY_TARGET}% replies, and treats anything under
        those as a reason to look again. Your market may sit higher or lower. Our guides to the{" "}
        <Link href="/guides/linkedin-acceptance-rate">LinkedIn acceptance rate</Link> and the{" "}
        <Link href="/guides/linkedin-reply-rate">LinkedIn reply rate</Link> have published figures to compare with.
      </p>

      <h3 id="example">Why a busier month can be a worse one</h3>
      <p>Here are two months from one invented salesperson. In the second, they nearly doubled their invitations.</p>
      <CompareTable
        caption="Two invented months of LinkedIn outreach: more activity, fewer meetings"
        columns={["Month 1", "Month 2"]}
        rows={[
          { label: "Invitations sent", values: each((m) => String(m.invited)) },
          { label: "Accepted", values: each((m) => `${m.accepted} (${pct(m.accepted, m.invited)}%)`) },
          { label: "Answered", values: each((m) => `${m.replied} (${pct(m.replied, m.accepted)}%)`) },
          { label: "Meetings", values: each((m) => String(m.meetings)) },
        ]}
      />
      <p>
        Month 2 has more searches behind it, more profile views and more days online, which are all things the SSI rewarded.
        It also has {BUSY.invited - QUIET.invited} extra invitations and one connection fewer. The list got longer and the
        people on it got less relevant. The acceptance rate would show it first, once the first
        week&rsquo;s invitations were three weeks old.
      </p>
      <Callout>
        <p>
          <strong>Don&rsquo;t fix a low rate with more invitations.</strong> Ignored requests are one of the reasons LinkedIn
          gives for restricting accounts. Nora stops at {PUBLIC_LIMITS.invitesPerWeek} a week however well a campaign is
          doing.
        </p>
      </Callout>

      <h3 id="weekly">How to keep the numbers in ten minutes a week</h3>
      <ol>
        <li>Write down everyone you invite, with the date. A name and a profile link are enough.</li>
        <li>When someone accepts, add that date. When they answer, add that one too.</li>
        <li>On Friday, take the people you invited three weeks ago and work out their acceptance rate.</li>
        <li>
          Do the reply rate for the people you invited six weeks ago, since answers to a follow-up come later. Put both under
          last week&rsquo;s.
        </li>
        <li>Change one thing at a time: who you invite, or what you write.</li>
      </ol>
      <p>
        Our free <Link href="/guides/linkedin-outreach-tracker">LinkedIn outreach tracker</Link> does the counting by week for
        you, in Google Sheets or Excel.
      </p>

      <h2 id="teams">If your sales team had an SSI target</h2>
      <p>
        Drop it from the scorecard now, even if everyone has a license. A target on the score rewards time spent on
        LinkedIn, and searches, profile views and active days all count toward it.
      </p>
      <p>
        Put acceptance rate and meetings in its place. The pair is hard to game: inviting everybody sinks the first, and
        inviting only friends leaves the second at zero. Give people two months to build their own baseline before you compare
        anyone, since a rep selling to hospital directors will never match one selling to startup founders. For the old
        numbers, write down each person&rsquo;s last score and stop there.
      </p>
    </ArticleLayout>
  );
}
