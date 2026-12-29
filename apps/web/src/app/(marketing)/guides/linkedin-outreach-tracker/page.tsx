import type { Metadata } from "next";
import Link from "next/link";
import { LINKEDIN_LIMITS, MIN_FOR_RATE, RATE_TARGETS } from "@le/shared";
import { ArticleLayout, articleMeta, Callout, CompareTable, type Faq } from "@/components/article";
import { ClickPath, StatusVsDates } from "@/components/seo/media-figures";
import tracker from "@/lib/outreach-tracker.json";

const PATH = "/guides/linkedin-outreach-tracker";

export const metadata: Metadata = articleMeta(PATH);

/* Primary pages this guide cites, as read on 28 December 2026. */
const GOOGLE_IMPORT = "https://support.google.com/docs/answer/40608";
const LI_DATA = "https://www.linkedin.com/help/linkedin/answer/a1339364";
const LI_PROHIBITED = "https://www.linkedin.com/help/linkedin/answer/a1341387";
const LI_WITHDRAW = "https://www.linkedin.com/help/linkedin/answer/a568295";

/** Rows on the Weekly tab, as scripts/make-outreach-tracker.py writes them. */
const WEEKS = 26;

const WITHDRAW_DAYS = LINKEDIN_LIMITS.withdrawAfterDays;

/** "2026-12-08" as "Dec 8", with the year only when it is not the example's own. */
function short(iso: string): string {
  if (!/^\d{4}-/.test(iso)) return iso;
  const text = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(iso));
  return iso.startsWith(tracker.exampleDay.slice(0, 4)) ? text : `${text}, ${iso.slice(0, 4)}`;
}

/** The date columns in the order they happen, as the example table words them. */
const DATED = [
  [5, "invited"],
  [6, "accepted"],
  [7, "message 1"],
  [8, "message 2"],
  [10, "replied"],
] as const;

const EXAMPLE = tracker.example.map((row) => {
  const typed = DATED.flatMap(([i, name]) => (row.cells[i] ? [`${name} ${short(row.cells[i])}`] : []));
  if (row.cells[11]) typed.push(`outcome ${row.cells[11]}`);
  if (row.cells[13]) typed.push(`my date ${short(row.cells[13])}`);
  const text = typed.join(", ");
  return {
    label: row.cells[0]!,
    values: [text[0]!.toUpperCase() + text.slice(1), row.next, row.due ? short(row.due) : "Nothing due"],
  };
});

/**
 * Forty invented people, by where each one stands today. Both sets of bars
 * are added up from these, so the figure and the text cannot disagree.
 */
const NOW = { invited: 8, withdrawn: 18, accepted: 2, messaged: 8, replied: 1, meeting: 1, no: 2 };
const TOTAL = Object.values(NOW).reduce((sum, n) => sum + n, 0);
const REPLIED = NOW.replied + NOW.meeting + NOW.no;
const ACCEPTED = NOW.accepted + NOW.messaged + REPLIED;

const pct = (part: number, whole: number) => Math.round((part / whole) * 100);

/** One week on the Weekly tab. */
const WEEK = { invited: 60, accepted: 17, replied: 4 };

/** Typing at a steady pace: one date per invitation, four per acceptance, one per withdrawal. */
const PACE = 50;
const PACE_ACCEPTED = PACE * RATE_TARGETS.acceptance;
const PACE_DATES = PACE + PACE_ACCEPTED * 4 + (PACE - PACE_ACCEPTED);

const FAQ: readonly Faq[] = [
  {
    q: "Is this LinkedIn outreach tracker free?",
    a: "Yes. The file downloads straight away, with no sign-up and no email address. Change it however you like, including for client work.",
  },
  {
    q: "Why are the last two columns blank when I open it in Excel?",
    a: "Excel opens downloaded files in a protected view and has not run the formulas yet. Click Enable Editing at the top and they fill in. If you retype a formula yourself and it fails, your sheet may expect semicolons where these use commas.",
  },
  {
    q: "Can I add my own columns?",
    a: "Yes. Add them to the right of Due, so the letters in this guide still match your sheet. Renaming a heading is safe. Deleting one of the date columns breaks the formulas that read it.",
  },
  {
    q: "Should I track LinkedIn and email in the same sheet?",
    a: "Keep one row per person even if you use both. Add an Emailed column on the right and look at it before you send. Two sheets is how somebody says no by email and gets a connection request the next morning.",
  },
  {
    q: "How do I compare two connection notes?",
    a: "Give each note a short name in the Angle column, then filter by it and count the dates under Invited and Accepted. Send both notes in the same weeks to the same kind of person, or you are comparing the people and calling it the note.",
  },
  {
    q: "Can the tracker fill itself in from LinkedIn?",
    a: "No. You type the dates, or paste them from the archive LinkedIn gives you.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="This LinkedIn outreach tracker template gives each person one row and asks you for dates: when you invited them, when they accepted, when you wrote and when they replied. Two formulas turn those dates into the next step and the day it is due. A second tab adds up acceptance and reply rates by week. It works in Google Sheets and Excel."
      faq={FAQ}
      cta={{
        title: "Let Nora keep the record",
        text: "It finds the people, writes to each one and logs every invitation, acceptance and reply for you.",
      }}
      conclusion={
        <p>
          Start with the next ten people you invite and type a date each time something happens. By the second week the Due
          column is your to-do list. Once enough of them accept, the Weekly tab shows a reply rate too. If that rate
          disappoints, look at what you send after somebody accepts: our guide to the{" "}
          <Link href="/guides/linkedin-follow-up-after-connection">first message after a connection</Link> is the place to
          begin.
        </p>
      }
    >
      <h2 id="download">Download the LinkedIn outreach tracker template</h2>
      <p>
        One Excel file with two tabs. <strong>People</strong> has {tracker.columns.length} columns and 1,500 rows ready to
        fill. <strong>Weekly</strong> does the counting. The first {tracker.example.length} rows are invented people, there
        to show how it behaves, so clear them before you start.
      </p>
      <p>
        <a className="btn aud-cta-link" href={tracker.file} download>
          Download the tracker (.xlsx)
        </a>
      </p>
      <ClickPath
        label="How to open the LinkedIn outreach tracker in Google Sheets and in Excel"
        rows={[
          { where: "Google Sheets", steps: ["Open a blank sheet", "File, then Import", "Upload the file", "Create new spreadsheet"] },
          { where: "Excel", steps: ["Open the file", "Click Enable Editing", "Clear columns A to N", "Save your own copy"] },
        ]}
        caption="Four steps in either one. In Google Sheets, clear the example rows once the new spreadsheet opens. Leave columns O and P alone: they hold the formulas."
      />
      <p>
        Google&rsquo;s help page on{" "}
        <a href={GOOGLE_IMPORT} rel="nofollow noopener" target="_blank">importing files into Sheets</a> covers the other
        import options, such as adding the tabs to a spreadsheet you already have. When you clear the examples, empty
        columns A to N only. O and P hold the formulas. Then open Weekly and type the Monday of your first week in A2. It covers {WEEKS} weeks from
        there.
      </p>

      <h2 id="columns">What columns should a LinkedIn outreach tracker have?</h2>
      <p>
        Enough to answer three questions: why this person, what has happened so far, and what comes next. The first five
        columns answer the first, the dates answer the second, and the last two work out the third. It is the same kind of
        record{" "}
        <Link href="/">Nora, the AI SDR for LinkedIn</Link>, keeps for every person it writes to.
      </p>
      <CompareTable
        caption={`The ${tracker.columns.length} columns in the LinkedIn outreach tracker`}
        columns={["What goes in it"]}
        rows={tracker.columns.map(([name, what], i) => ({ label: `${String.fromCharCode(65 + i)}. ${name}`, values: [what] }))}
      />
      <p>
        <strong>Why them</strong> does the most work. Write the fact while their profile is still open, because you will not
        remember it in two weeks, when you need something to say in a follow-up.
      </p>

      <h2 id="example">A filled-in example</h2>
      <p>
        Here are the {tracker.example.length} example rows as they read on Monday, {short(tracker.exampleDay)}. You type
        the dates and the outcome. The sheet writes the next step and when it is due.
      </p>
      <CompareTable
        caption="LinkedIn outreach tracker example with invented people"
        columns={["Dates typed in", "Next step", "Due"]}
        rows={EXAMPLE}
      />
      <p>
        Three rows need you that morning. Priya&rsquo;s second message is six days late. Ana wants to talk and you promised
        her times by today. Tom has ignored his invitation for {WITHDRAW_DAYS} days, so take it back. Everybody else can
        wait, and Lena waits until March because she asked you to.
      </p>

      <h2 id="formulas">The follow-up formulas: who to message today</h2>
      <p>
        Both are already in every row of the file. They are printed here so you can change them, or paste them into a tracker
        you already use.
      </p>

      <h3 id="next-step">Next step</h3>
      <p>
        This one reads the row from the end backwards and stops at the first thing it finds. A reply beats a sent message,
        and a sent message beats an acceptance. That is why it tells you to answer somebody even if a follow-up was planned.
      </p>
      <p>
        <code className="gb2-code">{tracker.next.replaceAll("{r}", "2")}</code>
      </p>

      <h3 id="due">Due</h3>
      <p>
        <code className="gb2-code">{tracker.due.replaceAll("{r}", "2")}</code>
      </p>
      <p>The waits inside it are the ones we would use by hand:</p>
      <ul>
        <li>
          <strong>Message 1:</strong> the day they accept.
        </li>
        <li>
          <strong>Message 2:</strong> four working days after the first.
        </li>
        <li>
          <strong>Message 3:</strong> seven days after the second. Then it ends.
        </li>
        <li>
          <strong>Withdraw the invitation:</strong> {WITHDRAW_DAYS} days after you sent it, if they never accepted.
        </li>
      </ul>
      <p>
        To change a wait, change its number in row 2 and fill the column down. Our{" "}
        <Link href="/guides/linkedin-follow-up-sequence">LinkedIn follow-up sequence</Link> explains the gaps and what each
        message should add.
      </p>

      <h3 id="colors">The two colors</h3>
      <p>
        A row turns amber when its due date is today or earlier. A profile link turns red when the same profile is already in the
        sheet, with or without the https:// at the front. That is your warning before you invite somebody twice.
      </p>

      <h2 id="no-status">Why this tracker has no status column</h2>
      <p>
        Most trackers have a drop-down for where each person stands. It is easy to read and it loses your history. The moment
        somebody replies, the cell stops saying Accepted, and your count of accepted invitations falls by one.
      </p>
      <p>
        Take {TOTAL} invented people a few weeks in. Their status cells say Invited {NOW.invited}, Withdrawn {NOW.withdrawn},
        Accepted {NOW.accepted}, Messaged {NOW.messaged}, Replied {NOW.replied}, Meeting {NOW.meeting} and No {NOW.no}. In
        fact everybody was invited, {ACCEPTED} accepted, and {REPLIED} of those replied.
      </p>
      <StatusVsDates
        caption={`The same ${TOTAL} people, counted from a status column and from dates`}
        total={TOTAL}
        rows={[
          { label: "Invited", status: NOW.invited, dates: TOTAL },
          { label: "Accepted", status: NOW.accepted, dates: ACCEPTED },
          { label: "Replied", status: NOW.replied, dates: REPLIED },
        ]}
      />
      <p>
        Count the status column and {NOW.accepted} people accepted. Count the dates and it was {ACCEPTED}, a{" "}
        {pct(ACCEPTED, TOTAL)}% acceptance rate. The dates of what happened only ever get added, so nothing disappears as people move on.{" "}
        Nora counts its own campaigns this way for the same reason.
      </p>

      <h2 id="daily">How to use the tracker each day</h2>
      <p>Sort by Due, oldest first, and work down in this order:</p>
      <ol>
        <li>
          <strong>Type in what came back.</strong> Open LinkedIn, then add a date for every new acceptance and reply. Do
          this first, or the sheet will tell you to chase somebody who answered last night.
        </li>
        <li>
          <strong>Clear the amber rows.</strong> Answers first, then messages. Read Why them before you write.
        </li>
        <li>
          <strong>Set an outcome for every reply.</strong> For Not now, put the day you will check back in My date. For
          Interested, offer times, then put the day you will chase in My date.
        </li>
        <li>
          <strong>Withdraw what has run out.</strong> LinkedIn&rsquo;s help page on{" "}
          <a href={LI_WITHDRAW} rel="nofollow noopener" target="_blank">withdrawing invitations</a> says you can&rsquo;t
          invite that person again for up to three weeks. Type the date and leave the row where it is.
        </li>
        <li>
          <strong>Add new people last.</strong> Fill in Why them before you send the request.
        </li>
      </ol>
      <p>
        My date overrides the worked-out one, except when the sheet asks for a reply date, so move it forward each time you act on it. And never delete a row. A person you removed in spring is a person you will invite again in the fall.
      </p>

      <h3 id="backfill">Filling in the people you already contacted</h3>
      <p>
        You don&rsquo;t have to start empty. LinkedIn will send you{" "}
        <a href={LI_DATA} rel="nofollow noopener" target="_blank">a copy of your data</a>, and three of its files hold
        the dates this tracker needs. <strong>Connections</strong> lists each person&rsquo;s name, profile link and the date you
        connected. <strong>Invitations</strong> lists the ones you sent, with the date. <strong>Messages</strong> has
        when you wrote and when they answered. Don&rsquo;t skip that one, or the sheet will tell you to send a first message to
        people who already had it.
      </p>
      <p>
        LinkedIn lists Invitations as ready within 10 minutes and the other two within 48 hours. The download link lasts 72
        hours.
        Since December 20, 2026, the{" "}
        <Link href="/guides/export-linkedin-connections">connections file</Link> no longer includes email, company or job title, so older instructions that
        promise them are out of date. Look up company and title only for people you still plan to write to, and
        look them up yourself: browser add-ons that copy them off the page are{" "}
        <a href={LI_PROHIBITED} rel="nofollow noopener" target="_blank">software LinkedIn prohibits</a>.
      </p>

      <h2 id="weekly">How to track acceptance and reply rate by week</h2>
      <p>
        The Weekly tab groups people by the week you <em>invited</em> them. If somebody invited on December 1 accepts on the
        12th, the acceptance goes back to the week of November 30, beside the invitation that earned it. This is the formula
        for accepted:
      </p>
      <p>
        <code className="gb2-code">{tracker.weekly[2]![1]!.replaceAll("{r}", "2")}</code>
      </p>
      <p>
        Say a week shows {WEEK.invited} invited, {WEEK.accepted} accepted and {WEEK.replied} replied. That is{" "}
        {pct(WEEK.accepted, WEEK.invited)}% acceptance, and {pct(WEEK.replied, WEEK.accepted)}% of the people who accepted
        wrote back. To judge those, see what counts as a good{" "}
        <Link href="/guides/linkedin-acceptance-rate">LinkedIn acceptance rate</Link> and a good{" "}
        <Link href="/guides/linkedin-reply-rate">reply rate</Link>.
      </p>
      <p>
        The tab prints &ldquo;Too few&rdquo; until there are {MIN_FOR_RATE} people to divide by, because one yes out of
        three is not a 33% acceptance rate in any useful sense.
      </p>
      <Callout>
        <p>
          <strong>Leave recent weeks alone.</strong> With these waits, a week&rsquo;s acceptances take about three weeks to
          settle and its replies about six. Last week always looks worse than it is.
        </p>
      </Callout>

      <h2 id="outgrown">When a spreadsheet stops being enough</h2>
      <p>
        The sheet is only as good as your typing. At {PACE} invitations a week, with {pct(PACE_ACCEPTED, PACE)}% accepting
        and nobody replying, that is up to {PACE_DATES} dates a week, on top of the names. Three signs tell you it has stopped
        working:
      </p>
      <ul>
        <li>
          <strong>Amber rows pile up.</strong> You know who is due and still don&rsquo;t get to them.
        </li>
        <li>
          <strong>You fill it in on Fridays.</strong> Dates typed from memory make every due date wrong.
        </li>
        <li>
          <strong>Two people send from it.</strong> A sheet can&rsquo;t stop a colleague inviting somebody you wrote to an
          hour ago.
        </li>
      </ul>
      <p>
        Nora does the sending and the record keeping together. It logs each invitation as it goes out, and each acceptance and reply once it notices them. It also checks before every invitation that nobody in your workspace has contacted that person through it already. You
        read the first list, its notes and the planned follow-ups before a campaign launches. After that, Nora adds people, writes to them and adapts each follow-up on its own. On the Pro plan you
        approve every reply. <Link href="/how-it-works">How Nora works</Link> shows each step.
      </p>
    </ArticleLayout>
  );
}
