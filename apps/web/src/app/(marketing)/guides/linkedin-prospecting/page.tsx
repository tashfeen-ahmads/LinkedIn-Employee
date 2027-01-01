import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable, type Faq } from "@/components/article";
import { ProspectingGates } from "@/components/seo/gb2-funnel";
import { Gb1Message, Gb1Timeline, type Gb1Step } from "@/components/seo/gb1-visuals";
import { PUBLIC_LIMITS } from "@/lib/site";
import { INVITE_NOTE_MAX_CHARS, LINKEDIN_LIMITS, alwaysHoldsSentence } from "@le/shared";
import { dailyInviteCap } from "@le/linkedin";

const PATH = "/guides/linkedin-prospecting";

export const metadata: Metadata = articleMeta(PATH);

/** The step 5 example. Its count is computed from the text, never typed. */
const EXAMPLE_NOTE =
  "Hi Priya, saw you took on operations at a 40-person logistics firm in March. Curious how you are handling carrier onboarding with a team that size. Would be good to connect.";

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

/*
 * The ramp quoted in step 6 is the sender's own function, called for a few
 * days after a first send. The date is arbitrary; only the distance matters.
 */
const FIRST_SEND = new Date("2026-01-05T09:00:00Z");
const capOnDay = (day: number) => dailyInviteCap(FIRST_SEND, new Date(FIRST_SEND.getTime() + day * DAY_MS));
const CAP_DAY_8 = capOnDay(7);
const CAP_DAY_22 = capOnDay(21);
const MIN_GAP_MIN = Math.round(LINKEDIN_LIMITS.minGapMs / MINUTE_MS);
const MAX_GAP_MIN = Math.round(LINKEDIN_LIMITS.maxGapMs / MINUTE_MS);
const FOLLOW_MIN = Math.round(LINKEDIN_LIMITS.acceptFollowUpMinMs / MINUTE_MS);
const FOLLOW_MAX = Math.round(LINKEDIN_LIMITS.acceptFollowUpMaxMs / MINUTE_MS);

const ONE_PROSPECT: readonly Gb1Step[] = [
  {
    when: "Day 0",
    title: "The invitation goes out",
    body: <p>It counts toward the day&rsquo;s allowance: {PUBLIC_LIMITS.invitesPerDayStart} a day for a new account.</p>,
  },
  {
    when: "When they accept",
    title: "Nora notices at its next hourly check",
    gap: { label: "their decision", size: 2 },
  },
  {
    when: "Inside working hours",
    title: "The first message, with no pitch",
    gap: { label: `${FOLLOW_MIN} to ${FOLLOW_MAX} minutes`, size: 1 },
  },
  {
    when: "When they reply",
    title: "An answer is drafted for you",
    body: <p>You approve it, unless you switched on autopilot for clean replies.</p>,
    gap: { label: "their decision", size: 2 },
  },
  {
    when: `The other path: day ${LINKEDIN_LIMITS.withdrawAfterDays}, no answer`,
    title: "The invitation is withdrawn",
    body: <p>It comes off the pending pile, and that person is not invited again.</p>,
    gap: { label: "or, if they never accept", size: 1 },
    tone: "muted",
  },
];

const FAQ: readonly Faq[] = [
  {
    q: "How do you prospect on LinkedIn?",
    a: "Decide who actually buys from you, turn that into a search on the LinkedIn tier you have, open and check every profile, remove anyone you have contacted or must not contact, write one short note per person from their own profile, send at a steady pace inside your daily and weekly limits, then follow up promptly once they accept and book a call once they reply.",
  },
  {
    q: "What is LinkedIn prospecting?",
    a: "LinkedIn prospecting is finding the people on LinkedIn who are likely to buy what you sell and starting a one-to-one conversation with each of them, usually through a connection request with a short note. It is the LinkedIn version of outbound sales: you go to the buyer, rather than waiting for them to find your company.",
  },
  {
    q: "Do I need Sales Navigator to prospect on LinkedIn?",
    a: "No. As of October 2026, free search can filter by keywords, location, industry, current company and connection degree, and supports OR, NOT and quotes in the keyword box. What it cannot filter by is seniority, company headcount or excluded titles, and a free account runs into LinkedIn’s monthly commercial use limit on searches. Sales Navigator adds those filters and raises that limit.",
  },
  {
    q: "How many prospects should I contact per day?",
    a: `LinkedIn publishes no number. Nora starts every account at ${PUBLIC_LIMITS.invitesPerDayStart} connection requests a day from its first send, ramps to ${PUBLIC_LIMITS.invitesPerDayMax} over about ${PUBLIC_LIMITS.warmupWeeks} weeks, and never sends more than ${PUBLIC_LIMITS.invitesPerWeek} in any seven days in a row. Spread the day’s requests across working hours rather than sending them in one sitting.`,
  },
  {
    q: "Is LinkedIn prospecting allowed?",
    a: "Prospecting by hand is ordinary use of LinkedIn: searching, inviting people with a note and messaging your connections. What LinkedIn bars is software that does it for you. As of October 2026, its help page on prohibited software lists bots and automated methods that send messages or add contacts, so any tool carries some restriction risk, however carefully it paces.",
  },
  {
    q: "What is the difference between prospecting and networking on LinkedIn?",
    a: "Networking builds relationships with no particular sale in mind, and often with peers. Prospecting starts from a defined buyer and aims at a conversation about a specific problem you solve. The habits overlap, since a good prospecting note reads like networking, but prospecting is judged by replies and meetings with buyers, not by how many connections you add.",
  },
  {
    q: "How do I generate B2B leads on LinkedIn?",
    a: "Target people who have the problem you solve and the authority to buy, not people whose profile looks like yours. Send a note that mentions something specific about them and asks for nothing. Make the offer only once they reply, in one line, and offer real meeting times. Track acceptances, replies and meetings on your own numbers rather than industry averages.",
  },
];

const WARM_SIGNALS = [
  {
    label: "Profile viewers",
    values: [
      "Who viewed your profile, from your own profile. A free account sees only the three most recent.",
      "Nothing about the view itself. Mention the work you have in common.",
    ],
  },
  {
    label: "People who engage with your posts",
    values: ["The reactions and comments under your own posts, on any account.", "The post, and their comment if they left one."],
  },
  {
    label: "Event attendees",
    values: ["The event page, once you have confirmed you are attending.", "The event or the session you both chose."],
  },
  {
    label: "Job changes",
    values: [
      "A new-position post in your feed. On Sales Navigator, lead alerts and the changed jobs spotlight.",
      "The new role, without asking what they plan to change.",
    ],
  },
  {
    label: "Recent posters",
    values: [
      "The activity section of their profile. On Sales Navigator, the posted on LinkedIn spotlight.",
      "One specific line from what they wrote.",
    ],
  },
];

const MEASURES = [
  {
    label: "Acceptance rate",
    values: [
      "Accepted invitations divided by invitations sent, withdrawn ones included.",
      `Whether you are writing to the right people. Below ${PUBLIC_LIMITS.healthyAcceptance}%, Nora flags the account.`,
    ],
  },
  {
    label: "Reply rate",
    values: ["Conversations with a reply, divided by acceptances.", "Whether the first message after the acceptance is worth answering."],
  },
  {
    label: "Positive replies",
    values: ["Replies that ask a question or say yes, divided by all replies.", "Whether the offer lands, once someone is talking to you."],
  },
  {
    label: "Meetings per 100 invitations",
    values: ["Meetings booked for every hundred invitations sent.", "The whole chain in one number; the one to compare month to month."],
  },
  {
    label: "Pending pile",
    values: ["Invitations still waiting for an answer.", "A pile that only grows is a targeting problem, and a restriction risk."],
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="LinkedIn prospecting is finding the people on LinkedIn who would buy what you sell and starting a one-to-one conversation with each of them. Done well it is seven steps: decide who buys, search on the tier you have, check every profile, exclude and contact each person once, write one note per person, pace the sending, then follow up and book the call."
      faq={FAQ}
      conclusion={
        <p>
          LinkedIn prospecting rewards the dull parts: a buyer defined before the search, every profile opened before it is
          invited, one note per person, and a pace slow enough that nobody notices the system behind it. Skip a gate and the
          numbers that follow stop meaning anything. If you only fix one thing this week, fix who you are searching for, starting
          with an <Link href="/guides/ideal-customer-profile-for-linkedin">ideal customer profile that finds buyers</Link>.
        </p>
      }
    >
      <p>
        This guide is a sequence rather than a list of tactics. It starts with what to set up before you search, then walks
        through the seven gates every prospect should pass, each one written from a rule Nora enforces because it stopped
        something going wrong for a real account. Where we say what{" "}
        <Link href="/">Nora, the AI SDR for LinkedIn</Link>, does, you can do the same by hand with a LinkedIn account and a
        spreadsheet. It ends with the numbers worth measuring.
      </p>
      <ProspectingGates />
      <Callout tone="warning">
        <strong>A word on risk.</strong> As of October 2026, LinkedIn&rsquo;s User Agreement and its help page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a1341387" rel="nofollow noopener" target="_blank">prohibited software</a> bar bots and automated methods that send messages or add contacts, so no tool can promise an account will never
        be restricted. Everything below lowers the risk; nothing removes it.
      </Callout>

      <h2 id="before-you-search">Before you search: your profile and the warm signals you already have</h2>
      <p>
        Cold outreach works better when it is not entirely cold. Two things are worth an afternoon before the first search: the
        profile every invitation sends people to, and the people who are already showing interest.
      </p>

      <h3 id="your-profile">Make your own profile the landing page</h3>
      <p>
        Everyone you invite looks at your profile before deciding, usually for a few seconds and usually on a phone. Use a real,
        recent photo. Write the headline for the buyer: who you help and with what, not only your job title. Make the first two
        lines of the about section say the same thing in plain words, and keep your current role and company filled in, because
        a sparse profile reads as a new or throwaway account. You are not optimizing for search here, only for the one person
        deciding whether to accept.
      </p>

      <h3 id="engage-first">Engage with their content before you connect</h3>
      <p>
        For your best-fit people, a useful comment on something they posted, a few days before the invitation, turns a stranger
        into a name they have seen. It also gives the note something true to refer to. Keep it real: a comment that only exists
        to set up a pitch reads as exactly that. Nora likes and comments too while a
        campaign is running, but it does not time them to land before an invitation. It likes recent posts by the people in
        that campaign, starting with those who accepted, and leaves a short comment when a post says enough to respond to.
        Likes and comments are on by default, and each has its own off switch. What Nora can do shortly before an invitation
        is view the person&rsquo;s profile, a lighter version of the same courtesy.
      </p>

      <h3 id="inmail">InMail: for the few, not the many</h3>
      <p>
        InMail lets a paid account message someone it is not connected to, metered by credits: LinkedIn&rsquo;s{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a554514" rel="nofollow noopener" target="_blank">InMail FAQ</a> lists 15 a month on Premium Business and 50 on Sales Navigator Core as of October 2026, with unused credits expiring
        after 90 days and a credit returned when the recipient accepts. That makes it worth using for a handful of people where
        a connection request is unlikely to land, such as senior buyers with thousands of pending invitations, and a poor fit
        for volume. Nora does not send InMail. Before you spend a credit, check whether a free route fits; our guide to{" "}
        <Link href="/guides/message-someone-on-linkedin-without-connecting">messaging someone on LinkedIn without connecting</Link>{" "}
        puts them in order.
      </p>

      <h3 id="groups-events">Groups and events</h3>
      <p>
        A group you genuinely take part in, or an event you both attended, is a shared context and a reason to connect that the
        other person can check. Use it that way: a note that mentions the session you were both at. Treating a large group as a
        list of people to message is the same cold outreach through a side door, and it draws the same reaction.
      </p>

      <h2 id="warm-signals">Warm signals: profile viewers, post engagers and event attendees</h2>
      <p>
        A warm signal is anything a person did that put your name, your company or your topic in front of them before you
        wrote. Start each day with these people, then fill the rest of the allowance from search.
      </p>
      <ul>
        <li>
          <strong>Profile viewers.</strong> Someone who looked at your profile has already met your name. As of October 2026,
          LinkedIn&rsquo;s help page on{" "}
          <a href="https://www.linkedin.com/help/linkedin/answer/a548046" rel="nofollow noopener" target="_blank">who viewed your profile</a> says a free account sees
          only its three most recent viewers from the last 90 days, while Premium shows the full list for up to
          365 days.
        </li>
        <li>
          <strong>People who engage with your posts.</strong> Likes and comments on your own posts are visible on any account,
          and a commenter who fits your buyer profile is the easiest invitation you will send all week.
        </li>
        <li>
          <strong>Event attendees.</strong> People who confirmed the same event picked your topic for themselves.
          As of December 2026, LinkedIn&rsquo;s page on{" "}
          <a href="https://www.linkedin.com/help/linkedin/answer/a548295" rel="nofollow noopener" target="_blank">viewing an event&rsquo;s attendee list</a> says
          you see the full list only once you confirm your own attendance, and its page on{" "}
          <a href="https://www.linkedin.com/help/linkedin/answer/a570508" rel="nofollow noopener" target="_blank">messaging event attendees</a> says an
          attendee can message only the attendees they are already connected to. So the event gives you the reason; the
          connection request is still the way in.
        </li>
        <li>
          <strong>Job changes.</strong> A buyer in a new role is often reviewing what the last person bought. Sales Navigator
          can{" "}
          <a href="https://www.linkedin.com/help/sales-navigator/answer/a105133" rel="nofollow noopener" target="_blank">alert you when a saved lead changes jobs</a>; on a free account, the same signal shows up as a new-position post in
          your feed, if the person chose to share it. Our guide to{" "}
          <Link href="/guides/track-job-changes-on-linkedin">tracking job changes on LinkedIn</Link> shows how to catch the
          ones who didn&rsquo;t.
        </li>
      </ul>
      <CompareTable
        caption="Where to find each warm signal, and what to say about it (LinkedIn Help, December 2026)"
        columns={["Where to find it", "What to say in the note"]}
        rows={WARM_SIGNALS}
      />
      <p>
        The last column is the whole point. A warm signal only helps if the note names it, in one plain clause, and then
        stops. &ldquo;Saw you at the onboarding session on Tuesday&rdquo; is a reason to connect; a paragraph about why you
        noticed them is a pitch.
      </p>

      <h2 id="who-buys">Step 1: decide who buys (not who resembles you)</h2>
      <p>
        The first step of LinkedIn prospecting is the one people rush, and it decides everything
        after it. The usual advice is &ldquo;define your ideal customer profile&rdquo;. The usual
        failure is subtler: you describe a customer using your own vocabulary, and the people who
        share your vocabulary are your peers.
      </p>
      <p>
        We saw this happen inside a single strategy. A business listed networking groups as a
        competitor, and the same document made networking group leaders the top segment to pursue.
        On LinkedIn the two read identically: same titles, same industry, often the same headline.
        A competitor matches an ideal customer profile almost perfectly, which is why no fit score
        will catch it. The score measures resemblance to the profile, and the profile is what is
        wrong.
      </p>
      <p>Two questions separate a buyer from a peer, and every segment should answer both in plain words:</p>
      <ul>
        <li>
          <strong>What do they pay you for?</strong> In their words, not yours. Somebody who sells
          what you sell has no answer.
        </li>
        <li>
          <strong>What do they do about the problem today?</strong> A tool, a spreadsheet, a
          freelancer, or nothing. That is what your offer replaces, and it is the most useful line
          you will ever write in a connection note.
        </li>
      </ul>
      <p>
        Nora&rsquo;s customer profiles carry both fields, and the approval screen compares each
        segment against the competitors your own business profile names. It warns rather than
        blocks, because some companies really do sell to their competitors. The full method,
        with a template, is in our guide to building an ideal customer profile, linked in the conclusion below.
      </p>

      <h2 id="search">Step 2: turn that into a LinkedIn search</h2>
      <p>
        A profile is a description. LinkedIn needs a query, and the translation loses more than
        people expect. Three things decide whether the query returns the people you described.
      </p>

      <h3 id="search-tier">Classic search versus Sales Navigator</h3>
      <p>
        As of October 2026, free LinkedIn search can filter people by keywords, location, industry,
        current and past company, school and connection degree. Sales Navigator, LinkedIn&rsquo;s separate paid seat,
        adds{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a104003" rel="nofollow noopener" target="_blank">structured filters</a> including seniority, company headcount and job titles to exclude.
        Free search cannot express those three at all: if your profile says &ldquo;directors and
        above at companies of 11 to 50 people&rdquo;, a free account can type
        &ldquo;director&rdquo; as a keyword, which is a hint, not a filter. Free accounts also run into a monthly{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a564226" rel="nofollow noopener" target="_blank">commercial use limit</a> on people searches.
      </p>
      <p>
        Whichever tier you search on, set connection degree to second and third. First-degree connections have already
        accepted, so they cannot be invited, and a campaign that spends its day on them sends nothing. To work
        through the people you already know,{" "}
        <Link href="/guides/export-linkedin-connections">export your LinkedIn connections</Link> instead. Nora searches on the tier
        your account actually has and lists every filter that tier dropped on the campaign before you launch. What you lose
        without the paid seat, what it costs and when it pays for itself are in our guide to{" "}
        <Link href="/guides/linkedin-prospecting-without-sales-navigator">LinkedIn prospecting without Sales Navigator</Link>.
      </p>

      <h3 id="search-names">LinkedIn&rsquo;s own location and industry names</h3>
      <p>
        LinkedIn filters places and industries by its own list, not by whatever you type, so a location of &ldquo;USA&rdquo; or
        an industry of &ldquo;SaaS&rdquo; filters nothing until it is matched to an entry LinkedIn recognizes. By hand: pick from
        LinkedIn&rsquo;s filter suggestions, never type and hope. Nora looks every term up in LinkedIn&rsquo;s list first and
        tells you on the campaign when one was left out or searched under a different name; the{" "}
        <Link href="/guides/linkedin-prospecting-without-sales-navigator#taxonomy">guide to searching without Sales Navigator</Link>{" "}
        explains how a typed location once returned nobody at all.
      </p>

      <h3 id="search-or">OR between titles, not spaces</h3>
      <p>
        Several titles typed with spaces between them ask for profiles containing all of those words, which is almost nobody. A
        list of titles is a list of alternatives, so join them with a capitalized <code>OR</code>:
      </p>
      <p>
        <code className="gb2-code">{'"head of operations" OR "operations director" OR "COO"'}</code>
      </p>
      <p>
        LinkedIn documents{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a524335" rel="nofollow noopener" target="_blank">Boolean search</a> itself; quotes, <code>NOT</code> and
        parentheses, with examples, are in the{" "}
        <Link href="/guides/linkedin-boolean-search">guide to LinkedIn Boolean search</Link>.
      </p>

      <h2 id="decision-maker">Finding the decision maker</h2>
      <p>
        A search returns people with the right words in their title. The person you want is narrower: the one who can say yes
        to spending money on the problem you solve. In a company of ten that is nearly always the owner or founder. In a
        company of two hundred it is usually the head of the team that feels the problem, not the most senior name on the
        page and not the person who would use the product every day.
      </p>
      <ul>
        <li>
          <strong>Start from the company, not the title.</strong> Open the company&rsquo;s LinkedIn Page and its People tab,
          which LinkedIn&rsquo;s page on{" "}
          <a href="https://www.linkedin.com/help/linkedin/answer/a1313436" rel="nofollow noopener" target="_blank">using Pages as a member</a> describes as
          showing employees&rsquo; job titles, skills and how you are connected to them. Read the titles that actually exist
          there before you guess at one.
        </li>
        <li>
          <strong>Match the title to the budget.</strong> &ldquo;Head of&rdquo;, &ldquo;director&rdquo; and
          &ldquo;VP&rdquo; mean different levels at different sizes. A director at a 40-person firm may own the budget; a
          director at a 4,000-person firm usually does not.
        </li>
        <li>
          <strong>One person per company at a time.</strong> Invite the most likely buyer first and wait for an answer before
          trying a second. Two strangers from the same sender in one week compare notes, and the second invitation makes the
          first look like a list.
        </li>
        <li>
          <strong>A wrong person can point to the right one.</strong> If someone replies that it is not their area, ask who
          it is. A name passed on by a colleague is the warmest introduction you will get from a cold start.
        </li>
      </ul>

      <h2 id="sales-navigator">Sales Navigator for prospecting</h2>
      <p>
        Sales Navigator is LinkedIn&rsquo;s paid prospecting seat. Used well, it is a short loop rather than a bigger search
        box. The terms below are LinkedIn&rsquo;s own, from its{" "}
        <a href="https://www.linkedin.com/help/sales-navigator/answer/a122541" rel="nofollow noopener" target="_blank">Sales Navigator glossary</a> as of
        December 2026.
      </p>
      <ol>
        <li>Search for accounts first, then save the companies that fit to an account list.</li>
        <li>Run a lead search inside that list, filtered by seniority and function, and save the people who fit to a lead list.</li>
        <li>Save the search itself, so new people who match are found for you instead of searched for again.</li>
        <li>
          Narrow with spotlights such as &ldquo;changed jobs in the last 90 days&rdquo; and &ldquo;posted on LinkedIn in 30
          days&rdquo;, the two warm signals Sales Navigator can filter by.
        </li>
        <li>Check TeamLink for a colleague already connected to the lead before you send a cold invitation.</li>
      </ol>
      <p>
        What the seat costs, which filters a free account lacks and whether it is worth it for a small business are covered
        once, in the guide to prospecting without Sales Navigator linked in step 2.
      </p>

      <h2 id="check-profiles">Step 3: check every profile before it enters a list</h2>
      <p>
        A search result is a lead, not a person you have checked. Before anybody goes on a list,
        someone should be able to open their profile and confirm three things: the role is current,
        the company fits, and the person is the one the search meant.
      </p>
      <p>
        That sounds obvious until a search returns people with no profile address. In our search
        integration, some results arrive without the public link to the person, typically when they
        are outside the searching account&rsquo;s network. They are real people. But a reviewer
        cannot open them, and an invitation costs a slot from a capped daily allowance plus a little
        restriction risk for the sender. So Nora first asks for the full profile, which usually
        supplies the missing address, and only drops the people it still cannot open. The campaign
        reports how many were dropped, rather than quietly shrinking the list.
      </p>
      <p>
        One check worth stealing for a spreadsheet: a link of the form{" "}
        <code>linkedin.com/in/</code> followed by a long internal ID looks like a profile address and
        does not open. Nora&rsquo;s profile check compares the link against the person&rsquo;s
        internal ID for exactly that reason.
      </p>

      <h2 id="contact-once">Step 4: an exclusion list and a contact-once rule</h2>
      <p>
        Two lists protect you from the most embarrassing mistakes in outbound, and both should be
        checked at the moment of sending, not only when the list is built.
      </p>
      <ul>
        <li>
          <strong>The exclusion list:</strong> customers, partners, suppliers, open deals,
          and anyone a colleague promised would not be contacted. Add by
          company name or by profile. Nora checks it immediately before every send, because a
          campaign built this morning already has invitations queued, and a customer added at 10 a.m.
          has to stop the 10:05 a.m. send.
        </li>
        <li>
          <strong>The contact-once rule:</strong> once anyone in your workspace has invited a
          person, nobody invites them again, from any campaign. A second approach from the same
          company under a different pretext makes the first look like a mail merge. Two campaigns
          built from the same profile can both pick up one person, so this check also runs right
          before the send, the only moment it has a settled answer.
        </li>
      </ul>
      <p>
        The rule covers invitations, not conversations. Somebody who accepted keeps getting the
        follow-ups they were promised; what never happens is a second, unrelated first contact.
      </p>

      <h2 id="one-note">Step 5: one note per person</h2>
      <p>
        A connection note is the only part of LinkedIn prospecting the prospect actually reads. Keep
        it to {INVITE_NOTE_MAX_CHARS} characters or fewer, mention one specific thing from their profile,
        and ask for nothing but the connection. Leave out links: Nora&rsquo;s invite writer drops a
        note that contains one and sends no note instead, because a link in a connection request
        reads as a pitch.
      </p>
      <div className="gb1-stack">
        <Gb1Message>&ldquo;{EXAMPLE_NOTE}&rdquo;</Gb1Message>
        <p className="gb1-msg-meta">
          An invented example, {EXAMPLE_NOTE.length} characters: one fact from the profile, one question, no offer.
        </p>
      </div>
      <p>
        Nora writes one note per prospect from their headline, title, company and about text, and
        records which of those details each note used, so &ldquo;personalized&rdquo; is something
        you can check on the review screen. A note that used none of them is flagged. If the writer
        fails, the campaign falls back to the template you approved and records that it did. For worked
        examples, see our{" "}
        <Link href="/guides/linkedin-connection-request-templates">connection request templates</Link>, each up to{" "}
        {INVITE_NOTE_MAX_CHARS} characters. If you would rather set up your own AI writer, there is a prompt to copy in
        our guide to <Link href="/guides/automate-linkedin-outreach-with-ai">automating LinkedIn outreach with AI</Link>.
      </p>

      <h2 id="pace">Step 6: pace the sending</h2>
      <p>
        LinkedIn does not publish a daily or weekly number. As of October 2026, its help page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a551012" rel="nofollow noopener" target="_blank">invitation restrictions</a> says invitations get
        restricted when an account sends many in a short time, or when many are ignored, left
        pending or marked as spam, and that support will not lift those restrictions on request.
        So pacing is two things: how many, and how spread out.
      </p>
      <ul>
        <li>
          <strong>How many:</strong> Nora starts every account at{" "}
          {PUBLIC_LIMITS.invitesPerDayStart} invitations a day, counted from its first send rather
          than from when it connected. It is at {CAP_DAY_8} a day after a week, {CAP_DAY_22} after
          three, and {PUBLIC_LIMITS.invitesPerDayMax} after about {PUBLIC_LIMITS.warmupWeeks} weeks,
          with a hard ceiling of {PUBLIC_LIMITS.invitesPerWeek} in any rolling seven days across all campaigns.
          Messages, counting follow-ups and replies together, are capped separately at {PUBLIC_LIMITS.messagesPerDay} a day.
        </li>
        <li>
          <strong>How spread out:</strong> the day&rsquo;s allowance is spread across the working
          hours left, and no two invitations are ever closer than {MIN_GAP_MIN} minutes (a random gap of {MIN_GAP_MIN} to{" "}
          {MAX_GAP_MIN} minutes is the floor).
        </li>
        <li>
          <strong>Housekeeping:</strong> invitations still pending after{" "}
          {LINKEDIN_LIMITS.withdrawAfterDays} days are withdrawn, and an account whose acceptance
          rate falls below {PUBLIC_LIMITS.healthyAcceptance}% is flagged for a look at targeting.
        </li>
      </ul>
      <p>
        The week-by-week ramp is in our <Link href="/guides/linkedin-warm-up-schedule">LinkedIn warm-up schedule</Link>, and
        the reasoning behind every number is on our page about{" "}
        <Link href="/linkedin-automation-limits">LinkedIn connection request limits</Link>.
      </p>

      <h2 id="follow-up">Step 7: follow up, answer and book</h2>
      <p>
        An acceptance is the moment the whole campaign exists for, and most outreach wastes it with
        either silence or a pitch. Nora checks for acceptances every hour and sends the first message {FOLLOW_MIN} to{" "}
        {FOLLOW_MAX} minutes after it notices one, inside working hours, so it usually arrives within a couple of hours of the
        acceptance. That message continues the note rather than selling. The offer arrives when they reply, as a single line you
        approved.
      </p>
      <Gb1Timeline
        label="What happens to one prospect, from invitation to reply"
        alt="Timeline of one LinkedIn prospect: invitation, acceptance, first message, reply, or withdrawal at day 14"
        steps={ONE_PROSPECT}
      />
      <p>
        From there, answer the question they asked, offer two or three real times rather than
        &ldquo;a quick call sometime&rdquo;, and stop the moment anyone says no. Nora drafts each reply from your own documents
        for you to approve, unless you switch on autopilot for clean replies. It checks every reply for an opt-out in code
        before any model reads it. {alwaysHoldsSentence()} If you also have someone&rsquo;s
        email address, that is a second channel worth using by hand; Nora works on LinkedIn only. Our guide on{" "}
        <Link href="/guides/book-meetings-from-linkedin">booking meetings from LinkedIn</Link> covers
        the last mile in detail.
      </p>

      <h2 id="daily-routine">A daily LinkedIn prospecting routine</h2>
      <p>
        The seven steps set a campaign up. On a normal working day, using LinkedIn for sales prospecting comes down to six
        jobs. Do them in this order, so the people already talking to you come before anyone new.
      </p>
      <ol>
        <li>
          <strong>Answer replies.</strong> Someone who wrote back is closer to a meeting than anyone on your list.
        </li>
        <li>
          <strong>Message new acceptances.</strong> Continue the note, with no pitch.
        </li>
        <li>
          <strong>Check your <a href="#warm-signals">warm signals</a>.</strong> Add the people who fit to today&rsquo;s
          list.
        </li>
        <li>
          <strong>Open the profiles you plan to invite.</strong> Drop anyone whose current role or company no longer
          fits.
        </li>
        <li>
          <strong>Send the day&rsquo;s invitations.</strong> Spread them across your working hours.
        </li>
        <li>
          <strong>Withdraw old invitations.</strong> Clear those past {LINKEDIN_LIMITS.withdrawAfterDays} days, a few at a
          time, once you have finished sending.
        </li>
      </ol>

      <h2 id="mistakes">LinkedIn outreach mistakes that sink a campaign</h2>
      <p>
        Most failed campaigns fail in the same few places. None of these is about wording; each is a decision made before
        the first message was written.
      </p>
      <ul>
        <li>
          <strong>Inviting everyone the search returned.</strong> A list nobody opened is mostly people who will never
          answer, and every ignored invitation adds to the pending pile LinkedIn watches.
        </li>
        <li>
          <strong>Asking about their business before they know you.</strong> &ldquo;How do you handle leads today?&rdquo; in
          a connection note reads as a discovery call. The note is for a reason to connect; the common note mistakes are in
          our guide on{" "}
          <Link href="/guides/should-you-add-a-note-linkedin">whether to add a note to a LinkedIn invitation</Link>.
        </li>
        <li>
          <strong>Pitching the minute they accept.</strong> The first message continues the note. What to say instead is in
          our guide to the{" "}
          <Link href="/guides/linkedin-follow-up-after-connection">first message after someone accepts</Link>.
        </li>
        <li>
          <strong>Follow-ups that only bump.</strong> &ldquo;Just checking in&rdquo; adds nothing to answer. Each follow-up
          needs one new thing, as the{" "}
          <Link href="/guides/linkedin-follow-up-sequence">LinkedIn follow-up sequence</Link> lays out.
        </li>
        <li>
          <strong>Leaving invitations pending for months.</strong> Old invitations nobody will answer still count against
          you. Clear them on a schedule, as our guide to{" "}
          <Link href="/guides/withdraw-pending-linkedin-invitations">withdrawing pending invitations</Link> explains.
        </li>
        <li>
          <strong>Changing everything at once.</strong> A new audience, a new note and a new offer in the same week leave
          you with a result and no idea which change caused it. Change one thing, then wait for enough sends to read it.
        </li>
      </ul>

      <h2 id="measure">What to measure</h2>
      <p>
        Five numbers tell you which gate is failing. Measure them on your own campaigns, by angle and by month, rather than
        against anybody&rsquo;s published benchmark. If you send by hand, a{" "}
        <Link href="/guides/linkedin-outreach-tracker">LinkedIn outreach tracker</Link> will work out the first two from the
        dates you type.
      </p>
      <CompareTable caption="LinkedIn prospecting metrics and what each one tells you" columns={["How to count it", "What it tells you"]} rows={MEASURES} />
      <p>
        Read them in order. Low acceptance points back to steps 1 to 5: the wrong people, or a note that reads like a template.
        Healthy acceptance with few replies points to the first message. Replies without meetings point to the offer or the
        times you proposed. And compare one angle against another only once both have enough sends to mean something; our guide
        to <Link href="/guides/linkedin-acceptance-rate">LinkedIn acceptance rates</Link> goes deeper on the first number, and
        the one on <Link href="/guides/linkedin-reply-rate">LinkedIn reply rates</Link> on the second.
      </p>

      <h2 id="statistics">The unsourced statistics you will see quoted, and why we do not repeat them</h2>
      <p>
        Read enough LinkedIn prospecting guides and the same numbers appear in all of them, usually
        without a date or a link. Two are worth tracing.
      </p>
      <ul>
        <li>
          <strong>&ldquo;LinkedIn is 277% more effective for lead generation.&rdquo;</strong> It
          comes from a marketing software vendor&rsquo;s blog post published in 2012, which compared the visitor-to-lead conversion
          rate of website traffic arriving from LinkedIn (2.74%) with Facebook and Twitter. It says
          nothing about outreach, connection requests or replies, and it is fourteen years old, a point{" "}
          <a href="https://recruitingdaily.com/linkedin-is-277-more-effective-than-just-about-everything-wait-what" rel="nofollow noopener" target="_blank">RecruitingDaily picked apart</a> at the time.
        </li>
        <li>
          <strong>&ldquo;Four out of five LinkedIn members drive business decisions.&rdquo;</strong>{" "}
          It is LinkedIn&rsquo;s own marketing claim,{" "}
          <a href="https://www.socialmediatoday.com/news/what-influences-a-b2b-purchase-decision-infographic/607725/" rel="nofollow noopener" target="_blank">repeated by trade press</a>; we could not find
          the research behind it. Even if accurate, it describes members in general, not the people
          who will answer you.
        </li>
      </ul>
      <p>
        Acceptance and reply &ldquo;benchmarks&rdquo; have the same problem: they come from
        vendors&rsquo; own customers, with unpublished samples and definitions. The five numbers above, on your own campaigns,
        are worth more than any of them.
      </p>

      <h2 id="nora">Where Nora fits into LinkedIn prospecting</h2>
      <p>
        Nora runs these seven steps for you and leaves three decisions with you: which strategy to
        pursue, which words go out under your name, and when to launch. See{" "}
        <Link href="/how-it-works">how the AI SDR works end to end</Link>, or read the version of
        this guide for{" "}
        <Link href="/for/agencies">agencies</Link>, <Link href="/for/consultants">consultants and coaches</Link>,{" "}
        <Link href="/for/b2b-saas">SaaS founders</Link>,{" "}
        <Link href="/for/professional-services">professional services firms</Link> or{" "}
        <Link href="/for/small-business">small businesses without a sales team</Link>. Every other
        topic is in the <Link href="/guides">LinkedIn outreach guides</Link>.
      </p>
    </ArticleLayout>
  );
}
