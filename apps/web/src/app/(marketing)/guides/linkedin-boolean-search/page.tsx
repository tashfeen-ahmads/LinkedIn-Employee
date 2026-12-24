import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable } from "@/components/article";
import { SearchRecipe } from "@/components/seo/gb2-query";
import { ClickPath, type PathRow } from "@/components/seo/media-figures";

const PATH = "/guides/linkedin-boolean-search";

export const metadata: Metadata = articleMeta(PATH);

/* Primary pages this guide cites, as read on 24 December 2026. */
const LI_BOOLEAN = "https://www.linkedin.com/help/linkedin/answer/a524335";
const LI_BOOLEAN_LIMITS = "https://www.linkedin.com/help/linkedin/answer/a524411";
const LI_COMMERCIAL_LIMIT = "https://www.linkedin.com/help/linkedin/answer/a564226";
const LI_FREE_VS_PREMIUM = "https://www.linkedin.com/help/linkedin/answer/a545596";
const SN_BOOLEAN = "https://www.linkedin.com/help/sales-navigator/answer/a168061";
const GOOGLE_OPERATORS = "https://support.google.com/websearch/answer/2466433";

/** LinkedIn's published ceiling for one Sales Navigator search. */
const SN_MAX_OPERATORS = 15;

/** AND, OR and NOT in a string, so no count on the page is typed by hand. */
const operators = (s: string): number => (s.match(/\b(AND|OR|NOT)\b/g) ?? []).length;

const OPERATORS = [
  {
    label: "Quotes",
    values: [<code key="q">{'"head of sales"'}</code>, "The exact phrase, in that order"],
  },
  {
    label: "OR",
    values: [<code key="o">founder OR owner</code>, "People with either word. Makes the list longer"],
  },
  {
    label: "AND",
    values: [<code key="a">owner AND logistics</code>, "People with both words. Makes the list shorter"],
  },
  {
    label: "NOT",
    values: [<code key="n">owner NOT recruiter</code>, "Drops anyone with the word after NOT"],
  },
  {
    label: "Parentheses",
    values: [<code key="p">(founder OR owner) AND logistics</code>, "Keeps a group together, so it is read as one thing"],
  },
];

const READ_ORDER: readonly PathRow[] = [
  {
    where: "founder OR owner AND logistics",
    steps: ["AND is read first: owner and logistics", "OR is read last: that pair, or any founder", "You get founders from every industry"],
  },
  {
    where: "(founder OR owner) AND logistics",
    steps: ["The group is read first: founder or owner", "AND is read next: and logistics", "You get founders and owners who mention logistics"],
  },
];

const WHERE = [
  {
    label: "Free LinkedIn",
    values: ["The main search bar", "There is one, but LinkedIn doesn’t publish the number"],
  },
  {
    label: "Sales Navigator",
    values: ["The keyword, title and company fields", `${SN_MAX_OPERATORS} in one search`],
  },
  {
    label: "Recruiter and Recruiter Lite",
    values: ["The keyword field", "None"],
  },
];

const FREE_STRING = '("managing partner" OR owner OR founder) AND ("accounting firm" OR CPA) NOT (student OR intern)';
const SN_STRING = '"managing partner" OR owner OR founder';

const EXAMPLES = [
  {
    label: "Marketing agency owners",
    string: '(founder OR owner OR "managing director") AND "marketing agency"',
    slips: "People who sell to agencies, and owners who used to work at one",
  },
  {
    label: "Sales leaders at software companies",
    string: '("head of sales" OR "VP sales" OR "sales director") AND (SaaS OR software) NOT recruiter',
    slips: "Sales trainers and advisers",
  },
  {
    label: "Operations leaders in manufacturing",
    string: '("operations director" OR "plant manager" OR COO) AND manufacturing',
    slips: "Consultants who list manufacturing as a client industry",
  },
  {
    label: "Finance leaders on staff",
    string: '(CFO OR "finance director" OR "head of finance") NOT (fractional OR interim)',
    slips: "Anyone whose profile says they report to the CFO",
  },
  {
    label: "HR leaders",
    string: '("head of people" OR "HR director" OR CHRO) NOT (recruiter OR consultant)',
    slips: "HR software sellers who name their buyers",
  },
  {
    label: "IT leaders in healthcare",
    string: '("IT director" OR "head of IT" OR CIO) AND (healthcare OR hospital)',
    slips: "Vendors, and people who left healthcare",
  },
  {
    label: "Dental practice owners and managers",
    string: '("practice owner" OR "practice manager") AND (dental OR dentist)',
    slips: "Dental suppliers and practice coaches",
  },
  {
    label: "Online store founders",
    string: "(founder OR owner) AND (ecommerce OR Shopify) NOT agency",
    slips: "App makers and freelancers who build stores",
  },
];

const FIXES = [
  {
    label: "Almost nobody comes back",
    values: ["Several titles typed with spaces. LinkedIn asks for all of them at once", "Put OR between the titles"],
  },
  {
    label: "Far too many people, from any industry",
    values: ["OR and AND mixed with no parentheses", "Wrap the OR group"],
  },
  {
    label: "People you excluded are still there",
    values: ["NOT was attached to the last title only", "Wrap the titles, then put NOT after the group"],
  },
  {
    label: "The operators seem to do nothing",
    values: ["They are in lower case", "Type AND, OR and NOT in capitals"],
  },
  {
    label: "A pasted string finds the wrong people",
    values: ["Your notes app turned the quotes curly", "Delete the quotes and type them again in the search box"],
  },
  {
    label: "A shortened word finds nothing useful",
    values: ["LinkedIn has no wildcard, so manag* is not read as manager or management", "Write out each version with OR"],
  },
  {
    label: "Results stop partway through the month",
    values: ["You have reached the commercial use limit. The string is fine", "Wait for the 1st, or move to Premium Business, Sales Navigator or Recruiter Lite"],
  },
];

const FAQ = [
  {
    q: "Is LinkedIn Boolean search free?",
    a: "Yes. The operators work in the main search bar on a free account. What a free account runs into is LinkedIn’s monthly commercial use limit on people searches, and it has no seniority or company size filter to put beside the string.",
  },
  {
    q: "Can I use a plus or minus sign instead of AND and NOT?",
    a: "It is better not to. LinkedIn says the signs may appear to work in some cases but are not officially supported. Type AND and NOT in capitals and you know how the string will be read.",
  },
  {
    q: "Do I have to type AND between words?",
    a: "Not always. LinkedIn’s Sales Navigator help says two or more terms are already treated as if AND sat between them. Typing it still helps when the string also has an OR in it, because you can see which words belong together.",
  },
  {
    q: "Can ChatGPT write a LinkedIn Boolean string?",
    a: "Yes, and it is good at suggesting titles you forgot. Check three things before you paste: the operators are in capitals, every OR group is in parentheses, and the quotes are straight. Then remove any title you wouldn’t sell to.",
  },
  {
    q: "Can I save a Boolean search on LinkedIn?",
    a: "Sales Navigator saves lead searches and alerts you to new matches. LinkedIn says a free account can save up to three searches and get weekly alerts on them. Keep your best strings in a note too, and type the quotes again after you paste.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="LinkedIn Boolean search uses three words in capitals, AND, OR and NOT, with quotes and parentheses, to say exactly who you want to see. For sales, one pattern covers most searches: job titles joined with OR inside parentheses, then AND and a word for the industry, then NOT and the people you don’t sell to. It works on a free account."
      faq={FAQ}
      conclusion={
        <p>
          Start with the titles in one group, add one industry word, and read the first page before you add anything else.
          A string that brings back forty right people beats one that brings back four thousand. When the names look right,
          the next job is the note, and our{" "}
          <Link href="/guides/linkedin-connection-request-templates">connection request templates</Link> are a good place to
          begin.
        </p>
      }
    >
      <h2 id="operators">LinkedIn Boolean search operators</h2>
      <p>
        There are five, and most sales searches need only four of them. The capitals matter: LinkedIn&rsquo;s{" "}
        <a href={LI_BOOLEAN} rel="nofollow noopener" target="_blank">help page on Boolean search</a> says AND, OR and NOT
        must be typed in uppercase to work correctly.
      </p>
      <CompareTable
        caption="The five LinkedIn Boolean search operators, with a sales example of each"
        columns={["Example", "What you get"]}
        rows={OPERATORS}
      />
      <p>
        In the main search bar, all of this is matched against words in the profile, not only the current job title. Somebody who
        was an owner in 2014 can still match <code>owner</code>. Keep that in mind and most odd results explain themselves.
      </p>

      <h3 id="order">The order LinkedIn reads them in</h3>
      <p>
        LinkedIn doesn&rsquo;t read a string from left to right. It takes quotes first, then parentheses, then NOT, then
        AND, and OR last. That order is why two strings with the same words can return very different people.
      </p>
      <ClickPath
        label="How LinkedIn reads the same three words with and without parentheses"
        rows={READ_ORDER}
        caption="Same three words. The parentheses decide whether logistics applies to both titles or to one."
      />
      <p>
        NOT follows the same rule, and it catches more people out. In <code>founder OR owner NOT recruiter</code>, the NOT
        belongs to <code>owner</code> alone, so founders who recruit stay in. Write{" "}
        <code>(founder OR owner) NOT recruiter</code> instead.
      </p>

      <h3 id="ignored">What LinkedIn ignores</h3>
      <ul>
        <li>
          <strong>Wildcards.</strong> An asterisk does nothing, so write out <code>manager OR management</code>.
        </li>
        <li>
          <strong>Other brackets.</strong> Square, curly and angle brackets don&rsquo;t group words. Only parentheses do.
        </li>
        <li>
          <strong>Small words.</strong> LinkedIn skips words such as &ldquo;by&rdquo;, &ldquo;in&rdquo; and
          &ldquo;with&rdquo;. Don&rsquo;t count on one of them to tell two titles apart.
        </li>
        <li>
          <strong>Curly quotes.</strong> LinkedIn&rsquo;s{" "}
          <a href={SN_BOOLEAN} rel="nofollow noopener" target="_blank">page for Sales Navigator</a> says only straight
          quotes work there. Word processors and notes apps swap them for curly ones as you type.
        </li>
      </ul>

      <h2 id="where-it-works">Where you can use Boolean search on LinkedIn</h2>
      <p>
        What you can type depends on your account. <Link href="/">Nora, our AI SDR for LinkedIn</Link>, uses Sales
        Navigator when your account has it and free search when it doesn&rsquo;t.
      </p>
      <CompareTable
        caption="Where Boolean search works on LinkedIn, and how many operators one search can hold"
        columns={["Where to type it", "Limit on operators"]}
        rows={WHERE}
      />
      <p>
        The limits come from LinkedIn&rsquo;s page on{" "}
        <a href={LI_BOOLEAN_LIMITS} rel="nofollow noopener" target="_blank">Boolean query limitations</a>, as of December 2026.{" "}
        {SN_MAX_OPERATORS}{" "}
        sounds like plenty until you list titles. {SN_MAX_OPERATORS + 1} titles joined with OR use all {SN_MAX_OPERATORS},
        with nothing left for an exclusion.
      </p>
      <p>
        The job title filter is what you will notice most. In Sales Navigator you can match <code>owner</code> against the
        job title alone, and leave titles out as well. That removes many of the wrong people the main search bar returns. If you are deciding whether that is
        worth paying for, see{" "}
        <Link href="/guides/linkedin-prospecting-without-sales-navigator">what free LinkedIn search can and can&rsquo;t do</Link>.
      </p>

      <h2 id="build-a-string">How to build a Boolean string for sales</h2>
      <p>
        Begin with a sentence about your buyer, not with operators. Say you sell payroll software, and your buyer is this:
        people who run accounting firms in Texas with 11 to 50 staff.
      </p>
      <ol>
        <li>
          <strong>Take out everything a filter can do.</strong> Texas is a location and accounting is an industry, so pick
          both from LinkedIn&rsquo;s own lists. The string is for what is left.
        </li>
        <li>
          <strong>List the titles they use, not the title you use.</strong> Nobody at an accounting firm is called
          &ldquo;decision maker&rdquo;. They are a managing partner, an owner or a founder. Three to five titles is enough.
        </li>
        <li>
          <strong>Quote the phrases, join them with OR, wrap the group.</strong> One-word titles don&rsquo;t need quotes.
        </li>
        <li>
          <strong>Add one group for context.</strong> On a free account this confirms the industry, because
          &ldquo;owner&rdquo; alone could own anything.
        </li>
        <li>
          <strong>Add NOT last, and only for people you have seen.</strong> Look at the first page, find the wrong names,
          then exclude the word they share.
        </li>
      </ol>
      <SearchRecipe
        title="The finished search on a free account"
        keywords={FREE_STRING}
        filters={[
          { label: "Locations", value: "Texas, United States" },
          { label: "Industry", value: "Accounting" },
          { label: "Connections", value: "2nd and 3rd" },
          { label: "Company size", value: "No filter for it, so check each company" },
        ]}
      />
      <p>
        That string holds {operators(FREE_STRING)} operators. In Sales Navigator the same buyer needs {operators(SN_STRING)},
        because filters carry the rest:
      </p>
      <SearchRecipe
        title="The same buyer in Sales Navigator"
        field="Title field"
        keywords={SN_STRING}
        filters={[
          { label: "Geography", value: "Texas, United States" },
          { label: "Industry", value: "Accounting" },
          { label: "Company headcount", value: "11 to 50" },
        ]}
      />
      <p>
        Nora starts from the same sentence. With Sales Navigator, it puts your buyer&rsquo;s titles in the job title filter. On
        a free account, it searches the titles one at a time and merges the results. Places and industries go to
        LinkedIn&rsquo;s own filters. If the
        sentence about your buyer is the part you are stuck on, work through the{" "}
        <Link href="/guides/ideal-customer-profile-for-linkedin">ideal customer profile template</Link> first.
      </p>

      <h2 id="examples">LinkedIn Boolean search examples for sales prospecting</h2>
      <p>
        Paste one, swap the titles or the industry word, then set your location as a filter. The last column tells you who
        to watch for on the first page.
      </p>
      <CompareTable
        caption="Eight LinkedIn Boolean search strings to copy, and the wrong people each one lets in"
        columns={["String to copy", "Who slips through"]}
        rows={EXAMPLES.map((e) => ({ label: e.label, values: [<code key="s">{e.string}</code>, e.slips] }))}
      />
      <p>
        Every one of these fits inside Sales Navigator&rsquo;s limit. The longest uses{" "}
        {Math.max(...EXAMPLES.map((e) => operators(e.string)))} operators.
      </p>
      <Callout>
        <p>
          <strong>Go easy on NOT.</strong> It removes anyone who has the word on their profile, whatever the reason.{" "}
          <code>NOT student</code> also drops the owner who mentors students. If a word could sit on a good
          buyer&rsquo;s profile, leave it in and skip the wrong people by eye.
        </p>
      </Callout>

      <h2 id="not-working">Why your LinkedIn Boolean search isn&rsquo;t working</h2>
      <p>Match what you see to the row. Start with the first three, which are the quickest to check.</p>
      <CompareTable
        caption="Common LinkedIn Boolean search problems, with the cause and the fix"
        columns={["Likely cause", "Fix"]}
        rows={FIXES}
      />
      <p>
        If none of these fit, strip the string back to the title group and add one piece at a time. The piece that breaks it
        is the one you added last. On a free account each rerun counts as another search, so read the string through once before you run it. Once a string works, save it. As of December 2026, LinkedIn says a{" "}
        <a href={LI_FREE_VS_PREMIUM} rel="nofollow noopener" target="_blank">free account can save up to three searches</a>.
      </p>

      <h3 id="google">Searching LinkedIn through Google</h3>
      <p>
        When you reach the month&rsquo;s{" "}
        <a href={LI_COMMERCIAL_LIMIT} rel="nofollow noopener" target="_blank">commercial use limit</a>, Google can search
        public LinkedIn profiles for you. It has its own
        rules: a{" "}
        <a href={GOOGLE_OPERATORS} rel="nofollow noopener" target="_blank">minus sign excludes a word</a>, and{" "}
        <code>site:</code> keeps the results on one website.
      </p>
      <p>
        <code className="gb2-code">{'site:linkedin.com/in "managing partner" "accounting firm" Texas -student'}</code>
      </p>
      <p>
        Expect a rougher list. Google shows only profiles that are public, and its copy can be out of date, so check the
        person&rsquo;s job on LinkedIn before you write to them.
      </p>

      <h2 id="after">What to do with the list</h2>
      <p>
        A string finds words, not buyers. Open each profile and check three things: the job is current, the company is the
        right kind, and you can name a reason to write to this person. Drop anyone who fails one. Our guide to{" "}
        <Link href="/guides/linkedin-prospecting">LinkedIn prospecting</Link> covers that check in full.
      </p>
      <p>
        Then keep the batch small. LinkedIn limits how many people you can invite in a week, so a list of 500 is more than
        a month of work. The safe pace is on our page about{" "}
        <Link href="/linkedin-automation-limits">LinkedIn connection limits</Link>. Watch how many accept, too. If few do,
        the string is letting in the wrong people, and the last column of the examples table is the first place to look.
      </p>
    </ArticleLayout>
  );
}
