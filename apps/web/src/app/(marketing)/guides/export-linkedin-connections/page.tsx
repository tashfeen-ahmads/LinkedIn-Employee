import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable, type Faq } from "@/components/article";
import { ClickPath } from "@/components/seo/media-figures";

const PATH = "/guides/export-linkedin-connections";

export const metadata: Metadata = articleMeta(PATH);

/* Primary pages this guide cites, as read on 29 December 2026. */
const LI_EXPORT = "https://www.linkedin.com/help/linkedin/answer/a566336";
const LI_DATA = "https://www.linkedin.com/help/linkedin/answer/a1339364";
const LI_CONNECTIONS = "https://www.linkedin.com/help/linkedin/answer/a566261";
const LI_PROHIBITED = "https://www.linkedin.com/help/linkedin/answer/a1341387";
const LI_AGREEMENT = "https://www.linkedin.com/legal/user-agreement";
const MS_CSV = "https://support.microsoft.com/en-us/excel/opening-csv-utf-8-files-correctly-in-excel";
const GOOGLE_IMPORT = "https://support.google.com/docs/answer/40608";

/**
 * Counts the cells on the Messages tab that hold the link in B2. Run on
 * made-up rows: it finds a link with a trailing slash and one inside a group
 * chat's list, and a short link also matches a longer one that starts the
 * same way, which the page says.
 */
const COUNT = '=IF(B2="","",COUNTIF(Messages!A:Z,"*"&B2&"*"))';

const FAQ: readonly Faq[] = [
  {
    q: "Is it free to export LinkedIn connections?",
    a: "LinkedIn's help page does not ask for a paid plan or mention a price. The download sits in the ordinary account settings.",
  },
  {
    q: "Can I export my LinkedIn connections from my phone?",
    a: "No. LinkedIn says the download is not available on mobile. Use a computer, and one that is yours, because the file is a list of everybody you know there.",
  },
  {
    q: "Can I still get my connections' email addresses?",
    a: "Not in the export. If somebody shares an email address with their connections, you can read it under Contact info on their profile, one person at a time.",
  },
  {
    q: "Can I export 2nd-degree connections?",
    a: "No. LinkedIn only exports people you are already connected to at 1st degree.",
  },
  {
    q: "Why have I not received the file yet?",
    a: "Check the inbox of your main LinkedIn email address, including spam. Then give it two days: LinkedIn's table puts the Connections file in its 48-hour group, even though the steps above it say minutes.",
  },
  {
    q: "Can I move my connections to another LinkedIn account?",
    a: "If you have a duplicate account, ask LinkedIn to merge the two. Its help page says a merge moves your connections across. The exported file is a record of who you know, not a way to carry them over.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="To export LinkedIn connections, open LinkedIn on a computer and go to Me, Settings & Privacy, Data privacy, then Download your data. Choose Connections and click Request archive. LinkedIn emails you a link, and the CSV file opens in Excel or Google Sheets. Since December 20, 2026, LinkedIn says the file holds only names, profile links and connection dates. Email, company and job title are gone."
      faq={FAQ}
      cta={{
        title: "Reach the people you don't know yet",
        text: "Nora finds people who fit your customer profile, writes each one a note, and shows you the first list before anything is sent.",
      }}
      conclusion={
        <p>
          Request both files today, because the wait is the slowest part. When they arrive, count the messages, sort,
          and look up only the people who show a zero. When you
          start writing, log it in our free <Link href="/guides/linkedin-outreach-tracker">LinkedIn outreach tracker</Link>{" "}
          so the next export isn&rsquo;t the only record you have.
        </p>
      }
    >
      <h2 id="steps">How to export LinkedIn connections, step by step</h2>
      <p>
        The export lives in your settings. Older guides call the button &ldquo;Get a copy of your data&rdquo;. LinkedIn&rsquo;s
        page on <a href={LI_EXPORT} rel="nofollow noopener" target="_blank">exporting connections</a> now calls it Download
        your data.
      </p>
      <ol>
        <li>On a computer, click the <strong>Me</strong> icon at the top of LinkedIn.</li>
        <li>Choose <strong>Settings &amp; Privacy</strong>, then <strong>Data privacy</strong> on the left.</li>
        <li>Under &ldquo;How LinkedIn uses your data&rdquo;, click <strong>Download your data</strong>.</li>
        <li>
          Select <strong>Connections</strong>. Select <strong>Messages</strong> too, because you will want it for the list
          below.
        </li>
        <li>Click <strong>Request archive</strong> and wait for the email.</li>
        <li>Open the link in the email within 72 hours and download the file. If it is a ZIP, unzip it to find the CSV files.</li>
      </ol>
      <p>
        How long is the wait? LinkedIn gives two answers. The steps say a single type of data arrives within minutes. The table
        on its <a href={LI_DATA} rel="nofollow noopener" target="_blank">download page</a> puts Connections and Messages under
        48 hours. Plan for two days.
      </p>
      <ClickPath
        label="The way from requesting your LinkedIn connections to a short list of people to write to"
        rows={[
          { where: "On LinkedIn", steps: ["Select Connections and Messages", "Request archive", "Download within 72 hours"] },
          { where: "In the spreadsheet", steps: ["Put both files in one workbook", "Count messages per person", "Look up only the zeros"] },
        ]}
        caption="Three steps on LinkedIn, three in the spreadsheet. The lookups come last, when the list is short."
      />
      <p>
        The export covers people who have already accepted you. LinkedIn won&rsquo;t export anybody at 2nd or 3rd degree, so a
        list of new people has to come from a search. That search is the part{" "}
        <Link href="/">Nora, the AI SDR for LinkedIn</Link>, does for you.
      </p>

      <h2 id="contents">What the LinkedIn connections file contains now</h2>
      <p>
        Less than it did. LinkedIn announced that from December 20, 2026 you no longer receive the email address, current
        company or title of the people you are connected with. It gives their privacy as the reason.
      </p>
      <CompareTable
        caption="What the LinkedIn connections export holds before and after December 20, 2026"
        columns={["Before", "Now", "Where to find it"]}
        rows={[
          { label: "First and last name", values: ["Yes", "Yes", "In the file"] },
          { label: "Profile link", values: ["Yes", "Yes", "In the file"] },
          { label: "Date you connected", values: ["Yes", "Yes", "In the file"] },
          { label: "Email address", values: ["If they allowed it", "No", "Contact info, if they share it"] },
          { label: "Current company", values: ["Yes", "No", "Their profile"] },
          { label: "Job title", values: ["Yes", "No", "Their profile"] },
        ]}
      />
      <p>
        Did you export before that date? Keep that copy. It is the only version with companies and titles in it, though every
        month a few more of them will be out of date. That makes it useful in another way: compare it with today&rsquo;s
        profiles and you can{" "}
        <Link href="/guides/track-job-changes-on-linkedin">see who has changed jobs</Link> since.
      </p>

      <h2 id="excel">How to open LinkedIn connections in Excel or Google Sheets</h2>
      <p>
        The file is a CSV, which both programs read. In Excel, don&rsquo;t double-click it if you know people with accents in
        their names. Open a blank workbook and bring it in through the Data tab, using{" "}
        <a href={MS_CSV} rel="nofollow noopener" target="_blank">Get Data from Text/CSV</a>, so M&uuml;ller stays
        M&uuml;ller. In Google Sheets, use File, then{" "}
        <a href={GOOGLE_IMPORT} rel="nofollow noopener" target="_blank">Import</a>.
      </p>
      <p>
        Look at the first rows before you sort. If there is text above the column headings, click Transform Data in
        Excel&rsquo;s import window, choose Remove Top Rows, then Use First Row as Headers. In Google Sheets, delete those
        rows. Names in Chinese,
        Japanese or Hebrew may still come out wrong. LinkedIn says its export doesn&rsquo;t support them, so no setting on your
        side will bring them back.
      </p>

      <h2 id="use">What to do with your exported connections</h2>
      <p>
        Without titles, you can&rsquo;t filter for every operations director any more. You can still answer a better question:
        who did you connect with and never write to?
      </p>
      <ol>
        <li>
          Import both files into one workbook: repeat Get Data in Excel, or choose Insert new sheets in Google Sheets. Name
          the tabs <strong>Connections</strong> and <strong>Messages</strong>.
        </li>
        <li>
          On the Connections tab, find the column with the profile links. This formula assumes it is column B, so change the
          letter if yours differs:
          <br />
          <code className="gb2-code">{COUNT}</code>
        </li>
        <li>Fill it down. A zero means the Messages file has nothing with that person&rsquo;s link.</li>
        <li>Sort by the count, smallest first, then by the date you connected, newest first.</li>
      </ol>
      <p>
        Test it on somebody you know you have written to. If they show zero, the two files write the link differently, so
        compare the two cells and fix the pattern before you trust the rest. A very short profile link can also match a longer one
        that starts the same way.
      </p>
      <p>Now look up companies and titles, but only for the zeros. Four invented people show how it goes:</p>
      <CompareTable
        caption="Sorting exported LinkedIn connections, with invented people"
        columns={["Connected", "Messages", "What you find", "Next step"]}
        rows={[
          { label: "Dana Ortiz", values: ["Dec 9, 2026", "0", "Operations director, a good fit", "Write a first message"] },
          { label: "Tom Reyes", values: ["Mar 3, 2025", "0", "New job, fits now", "Ask about the new role"] },
          { label: "Lee Novak", values: ["Jan 20, 2022", "0", "Student, no fit", "Leave alone"] },
          { label: "Priya Shah", values: ["Jun 14, 2024", "6", "No need to look", "Pick up the old thread"] },
        ]}
      />
      <p>
        Dana is the easy one, because a recent yes is still warm. Our guide to the{" "}
        <Link href="/guides/linkedin-follow-up-after-connection">first message after a connection</Link> has wording for her. For
        Tom, open with the new role, because he may not remember connecting with you.
      </p>

      <h2 id="titles">How to find companies and job titles without the export</h2>
      <p>
        Search from the other end. Your Connections page on LinkedIn has{" "}
        <a href={LI_CONNECTIONS} rel="nofollow noopener" target="_blank">Search with filters</a>, which narrows the list by
        current company, location or industry. LinkedIn caps those results at 1,000. Browsing the Connections page doesn&rsquo;t
        use up the{" "}
        <Link href="/guides/linkedin-prospecting-without-sales-navigator">monthly search limit</Link> on a free account. LinkedIn doesn&rsquo;t say
        whether a filtered search does.
      </p>
      <Callout>
        <p>
          <strong>Skip the add-ons that promise the old columns.</strong> LinkedIn{" "}
          <a href={LI_PROHIBITED} rel="nofollow noopener" target="_blank">doesn&rsquo;t permit</a> browser extensions or bots
          that copy data from its pages, and your account carries the risk. Its{" "}
          <a href={LI_AGREEMENT} rel="nofollow noopener" target="_blank">User Agreement</a> also forbids selling or
          transferring your connections&rsquo; personal data.
        </p>
      </Callout>
      <p>
        This is also a list to write to by hand. You are already connected to everybody on it. Nora is for the other list: people
        you haven&rsquo;t met yet.
      </p>
    </ArticleLayout>
  );
}
