import type { Metadata } from "next";
import Link from "next/link";
import { INVITE_NOTE_MAX_CHARS, NEW_ROLE_WINDOW_DAYS } from "@le/shared";
import { ArticleLayout, articleMeta, Callout, CompareTable, type Faq } from "@/components/article";
import { ClickPath } from "@/components/seo/media-figures";

const PATH = "/guides/track-job-changes-on-linkedin";

export const metadata: Metadata = articleMeta(PATH);

/* Primary pages this guide cites, as read on 1 January 2027. */
const HELP = "https://www.linkedin.com/help/linkedin/answer";
const SN_HELP = "https://www.linkedin.com/help/sales-navigator/answer";
const LI_SHARE = `${HELP}/a529062`;
const LI_CATCH_UP = `${HELP}/a795321`;
const LI_NOTIFICATIONS = `${HELP}/a597801`;
const LI_BELL = `${HELP}/a594247`;
const LI_PEOPLE = `${HELP}/a525054`;
const LI_PLANS = `${HELP}/a545596`;
const LI_LIMIT = `${HELP}/a564226`;
const LI_DATA = `${HELP}/a1339364`;
const LI_PROHIBITED = `${HELP}/a1341387`;
const SN_ALERTS = `${SN_HELP}/a105133`;
const SN_FILTERS = `${SN_HELP}/a1452817`;
const SN_SAVED = `${SN_HELP}/a102024`;
const BLS_TENURE = "https://www.bls.gov/news.release/tenure.nr0.htm";

/** US workers with a year or less at their employer, January 2026 (BLS, released 24 September 2026). */
const NEW_TO_EMPLOYER_PCT = 20.6;
const LIST_SIZE = 100;
const MOVERS_A_YEAR = Math.round((LIST_SIZE * NEW_TO_EMPLOYER_PCT) / 100);
const MOVERS_A_MONTH = Math.round(MOVERS_A_YEAR / 12);

/** Row 2 of the watch list: C and D are what you had on file, E and F what the profile says today. */
const CHECK = '=IF(TRIM(C2)="","",IF(OR(TRIM(E2)="",TRIM(F2)=""),"Check",IF(TRIM(E2)<>TRIM(C2),"New company",IF(TRIM(F2)<>TRIM(D2),"New title","Same"))))';

/** The same rule as CHECK, so the example table can't disagree with the formula. TRIM and case work as they do in a sheet. */
function check(onFile: readonly [string, string], today: readonly [string, string]): string {
  const trim = (text: string) => text.trim().replace(/ +/g, " ").toLowerCase();
  if (!trim(onFile[0])) return "";
  if (!trim(today[0]) || !trim(today[1])) return "Check";
  if (trim(today[0]) !== trim(onFile[0])) return "New company";
  return trim(today[1]) === trim(onFile[1]) ? "Same" : "New title";
}

const WATCHED: ReadonlyArray<{ name: string; onFile: readonly [string, string]; today: readonly [string, string]; next: string }> = [
  {
    name: "Renee Calloway",
    onFile: ["Corwick Foods", "Operations manager"],
    today: ["Halden Dairy", "Head of operations"],
    next: "Write to her, and find out who has her old job",
  },
  {
    name: "Paul Imre",
    onFile: ["Stanmore Labs", "Finance manager"],
    today: ["Stanmore Labs", "Finance director"],
    next: "Congratulate him. He may now sign things off himself",
  },
  {
    name: "Nadia Shaw",
    onFile: ["Pelham Freight", "Office lead"],
    today: ["Pelham Group", "Office lead"],
    next: "Look at the start date. It hasn't changed, so the company was probably renamed or bought",
  },
  {
    name: "Greg Lowe",
    onFile: ["Tarn Software", "Sales director"],
    today: ["Tarn Software", "Sales director"],
    next: "Nothing until next month",
  },
];

const NOTE =
  "Hi Simone, I saw you took over operations at Marlow in December. I work with food companies on shift planning and would like to follow what you build there.";

const FAQ: readonly Faq[] = [
  {
    q: "Does the bell on a profile tell me about a job change?",
    a: "Don't count on it. LinkedIn describes the bell as a notification for new posts, and its page says nothing about job changes. It helps only if the person writes a post about the move.",
  },
  {
    q: "How soon does LinkedIn announce a new job?",
    a: "LinkedIn says a job update can take up to two hours to reach someone's network, if they chose to share it. The profile itself shows the change as soon as it is saved.",
  },
  {
    q: "Can I see who left a company on LinkedIn?",
    a: "Partly. Search for people with that company under Past company. You get people who list it as a former employer, but not the date they left, so you have to open the profile for that.",
  },
  {
    q: "Will people know I'm tracking their job changes?",
    a: "A private spreadsheet tells them nothing. Opening their profile can, because you may appear among their recent viewers, depending on your own viewing setting.",
  },
  {
    q: "Is there a free job change alert for people I'm not connected to?",
    a: "Not for one named person, going by LinkedIn's help pages. In Sales Navigator you save them as a lead and switch the alert on. Without it, look at their profile once a month.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="To track job changes on LinkedIn for free, open My Network, click Catch up and filter by job changes. That covers your connections, but LinkedIn picks which updates to show. For everybody else, keep a short list of names with their company and title, and check it once a month. Sales Navigator can alert you instead, but only about people you have saved as leads."
      faq={FAQ}
      cta={{
        title: "Let Nora find the people you haven't met",
        text: "Nora searches LinkedIn for people who fit your customer profile, writes each one a note, and shows you the first list before anything is sent.",
      }}
      conclusion={
        <p>
          Start with ten people you would hate to lose touch with: customers who liked working with you, and the ones who
          nearly bought. Write down where they work today. Next month, open those ten profiles and see who has moved. Our{" "}
          <Link href="/guides/linkedin-outreach-tracker">free outreach tracker</Link> can hold the conversations that come
          out of it.
        </p>
      }
    >
      <h2 id="where">Where a job change shows up on LinkedIn</h2>
      <p>
        There are two places, and they don&rsquo;t always agree. One is the profile. The other is the announcement: a post in
        the feed, a notification or an email.
      </p>
      <p>
        The announcement is optional. LinkedIn gives every member a switch called{" "}
        <a href={LI_SHARE} rel="nofollow noopener" target="_blank">Share profile updates</a>, and if it is off, their network
        hears nothing. The profile changes either way, and anybody who opens it sees the new job as soon as it is saved. Even with the switch on, LinkedIn says some edits don&rsquo;t notify anyone. So people can move without a word in your feed.
      </p>
      <p>
        That is why you need more than one method. Here is what each one catches. If you would rather start with new people who
        fit, that is what <Link href="/">Nora, our AI SDR for LinkedIn</Link>, is for.
      </p>
      <CompareTable
        caption="Ways to track job changes on LinkedIn, and what each one misses"
        columns={["Who it covers", "What it misses", "Cost"]}
        rows={[
          { label: "Catch up tab", values: ["Your connections", "Updates LinkedIn leaves out, and anybody you aren't connected to", "Free"] },
          { label: "Past company search", values: ["People who list a company as a past employer", "The date they left", "Free, within the monthly search limit"] },
          { label: "Your own watch list", values: ["Anybody whose profile you can open", "Whatever happened since you last looked", "Free, and your time"] },
          { label: "Sales Navigator alert", values: ["People you saved as leads", "Everybody you didn't save", "Paid"] },
          { label: "Sales Navigator filter", values: ["People who match your search and moved in the last 90 days", "Older moves", "Paid"] },
        ]}
      />

      <h2 id="catch-up">See job changes in the Catch up tab</h2>
      <p>
        This is the quickest look, and it works on a computer and in the app.
      </p>
      <ol>
        <li>Open <strong>My Network</strong>.</li>
        <li>Choose <strong>Catch up</strong> at the top of the page.</li>
        <li>Filter by <strong>job changes</strong>, so birthdays and work anniversaries drop out.</li>
      </ol>
      <p>
        LinkedIn says the{" "}
        <a href={LI_CATCH_UP} rel="nofollow noopener" target="_blank">Catch up tab</a> shows the most relevant updates, so don&rsquo;t assume it shows all of them. If somebody&rsquo;s news never interests you, open the More menu
        beside it and stop seeing their updates.
      </p>
      <p>
        Want to be told instead of looking? On a computer, click <strong>Notifications</strong>, then{" "}
        <a href={LI_NOTIFICATIONS} rel="nofollow noopener" target="_blank">Manage notifications</a>, and open the categories
        one by one. If you once switched off updates about your network, this is where you turn them back on.
      </p>
      <p>
        Don&rsquo;t leave it for months. When a profile update turns into a post, LinkedIn deletes that post after 90 days, along
        with the comments under it.
      </p>

      <h2 id="past-company">Find people who have left a company you know</h2>
      <p>
        Your best job changer is often somebody who used your product at their last company. You can look for them directly,
        without waiting for news.
      </p>
      <ol>
        <li>Search for anything on LinkedIn and click <strong>People</strong>.</li>
        <li>Open <strong>All filters</strong>.</li>
        <li>Under <strong>Past company</strong>, choose one of your customers.</li>
        <li>Under connections, choose <strong>1st</strong> for people you know, or <strong>2nd</strong> for people they know.</li>
      </ol>
      <p>
        On LinkedIn&rsquo;s page about{" "}
        <a href={LI_PEOPLE} rel="nofollow noopener" target="_blank">searching for people</a>, the only filter marked as a
        Premium feature is Actively hiring, so this one should be open to you on a free account. The result has no dates in it.
        Somebody who left in 2015 sits next to somebody who left last week, so open the likely ones and read when the current
        job started.
      </p>
      <p>
        Can you save the search? LinkedIn&rsquo;s{" "}
        <a href={LI_PLANS} rel="nofollow noopener" target="_blank">comparison of free and Premium accounts</a> says a basic
        account can save up to three and get weekly alerts. If yours doesn&rsquo;t show the option, bookmark the results page and open it once a month. Searches like this count toward the{" "}
        <a href={LI_LIMIT} rel="nofollow noopener" target="_blank">commercial use limit</a>, which starts again on the 1st.
      </p>

      <h2 id="watch-list">Keep a free watch list</h2>
      <p>
        For people who matter, don&rsquo;t depend on an announcement. Keep a spreadsheet with seven columns: name, profile link,
        company on file, title on file, company today, title today, and result. Put this in the result column, G2, and fill it
        down:
      </p>
      <p>
        <code className="gb2-code">{CHECK}</code>
      </p>
      <p>
        Once a month, open each profile and type what it says today. The last column shows what changed. <strong>Check</strong> means you haven&rsquo;t filled in that row yet. Capital letters don&rsquo;t matter, but spelling does: Acme and Acme Inc. count as two companies. These four people are invented:
      </p>
      <CompareTable
        caption="A job change watch list after one monthly check, with invented people"
        columns={["On file", "Today", "Result", "What to do"]}
        rows={WATCHED.map(({ name, onFile, today, next }) => ({
          label: name,
          values: [`${onFile[1]}, ${onFile[0]}`, `${today[1]}, ${today[0]}`, check(onFile, today), next],
        }))}
      />
      <p>
        Nadia is the reason to look at the start date before you write. A company that is bought or renamed looks like a new job
        in a spreadsheet, and congratulating her on it would be awkward. When you have dealt with a row, copy today&rsquo;s
        company and title into the on file columns and clear the other two.
      </p>

      <h3 id="old-export">Don&rsquo;t compare two LinkedIn exports</h3>
      <p>
        Downloading your connections twice and comparing the company column sounds like a shortcut. It stopped working on
        December 20, 2026, when LinkedIn{" "}
        <a href={LI_DATA} rel="nofollow noopener" target="_blank">took company and title out of the file</a>. If you have a copy
        from before then, though, keep it. It is a ready-made on file column for everybody you knew that day. Our guide to{" "}
        <Link href="/guides/export-linkedin-connections">exporting LinkedIn connections</Link> covers what the file holds now.
      </p>

      <h3 id="how-often">How often to check</h3>
      <p>
        Monthly is enough for most lists. In January 2026,{" "}
        <a href={BLS_TENURE} rel="nofollow noopener" target="_blank">
          {NEW_TO_EMPLOYER_PCT}% of US employees had been with their employer for a year or less
        </a>
        . As a rough guide, a list of {LIST_SIZE} people would give you about {MOVERS_A_YEAR} company moves a year, or {MOVERS_A_MONTH} a month. That leaves out promotions, and it counts people in their first job.
        Expect fewer if your list is mostly managers, because they stay longest: a median of 6.1 years,
        against 4.1 for everybody.
      </p>

      <ClickPath
        label="A monthly routine for tracking job changes on LinkedIn without a paid plan"
        rows={[
          { where: "Every week", steps: ["Open Catch up", "Filter by job changes", "Write to anyone you know well"] },
          { where: "Every month", steps: ["Run your past company search", "Update the watch list", "Check start dates", "Write to the real movers"] },
        ]}
        caption="The weekly look catches the moves LinkedIn shows you. The monthly one catches the rest of your list."
      />

      <h2 id="sales-navigator">Track job changes in Sales Navigator</h2>
      <p>
        Sales Navigator does this in two ways: an alert and a filter.
      </p>
      <p>
        <strong>The alert is for people you already know about.</strong> Save someone as a lead and you can hear when they move
        to a new company or change roles inside the same one. LinkedIn&rsquo;s page on{" "}
        <a href={SN_ALERTS} rel="nofollow noopener" target="_blank">Sales Navigator alerts</a> says you have to switch it on.
        In Settings, turn on Top Weekly Notifications under email. Then, under in-product notifications, find Activity about
        saved leads and turn on both lines that begin &ldquo;A lead started a position&rdquo;.
      </p>
      <p>
        <strong>The filter is for people you don&rsquo;t know yet.</strong> In a lead search, add{" "}
        <a href={SN_FILTERS} rel="nofollow noopener" target="_blank">Changed jobs</a>, which keeps only people who moved in the
        last 90 days. Put it on top of the titles and industries you sell to.{" "}
        <a href={SN_SAVED} rel="nofollow noopener" target="_blank">Save the search</a> and you get new matches by email each
        week.
      </p>
      <p>
        Is that worth paying for? If you have a few dozen people to watch, the spreadsheet does the job. If you want strangers in
        new roles every week, LinkedIn&rsquo;s list of free search filters has nothing like it. We go through the rest of the trade in{" "}
        <Link href="/guides/linkedin-prospecting-without-sales-navigator">prospecting without Sales Navigator</Link>.
      </p>
      <Callout>
        <p>
          <strong>Be careful with tools that watch profiles for you.</strong> LinkedIn{" "}
          <a href={LI_PROHIBITED} rel="nofollow noopener" target="_blank">doesn&rsquo;t permit</a> unauthorized software,
          extensions or AI agents that copy data from its pages or automate activity, and your account carries the risk. Nora reads profiles and sends through your own account, so the same rule covers it too. We explain what that means in{" "}
          <Link href="/guides/is-linkedin-automation-safe">is LinkedIn automation safe</Link>.
        </p>
      </Callout>

      <h2 id="what-to-write">What to write when somebody changes jobs</h2>
      <p>
        A new job brings a wave of congratulations, and a lot of it is one tap on a button. Say something only you
        could say, and leave what you sell for later.
      </p>
      <p>
        <strong>A customer who moved.</strong> They know you, so remind them of the work and ask about the new place.
      </p>
      <Callout>
        <p>
          &ldquo;Congratulations on Halden, Renee. I still tell people how you got three sites onto one schedule in a month. What is
          first on your list there?&rdquo;
        </p>
      </Callout>
      <p>
        <strong>A stranger in a new role.</strong> You will need an invitation first. This note is {NOTE.length} characters,
        inside the {INVITE_NOTE_MAX_CHARS} you can count on.
      </p>
      <Callout>
        <p>&ldquo;{NOTE}&rdquo;</p>
      </Callout>
      <p>
        <strong>The company they left.</strong> When your contact leaves a customer, somebody else
        now decides whether to keep you. Ask who took over, this week, before the renewal comes around.
      </p>
      <p>
        If they reply, resist sending a calendar link straight away. New people are still learning where things are. Our{" "}
        <Link href="/guides/linkedin-follow-up-after-connection">first messages after a connection</Link> include one for a role
        change, and they all ask something that takes a line to answer.
      </p>
      <p>
        Nora uses the same signal, in a smaller way. It doesn&rsquo;t watch a list of names for you. But when somebody it finds
        started their job in the last {NEW_ROLE_WINDOW_DAYS} days and LinkedIn shows the date, their card says New role, and that counts in their favor when
        Nora decides who to write to first. Fit still counts for more.
      </p>
    </ArticleLayout>
  );
}
