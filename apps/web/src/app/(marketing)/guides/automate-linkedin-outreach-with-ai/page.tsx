import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, Callout, CompareTable } from "@/components/article";
import { ClickPath, type PathRow } from "@/components/seo/media-figures";
import { FREE_NOTES_PER_MONTH, INVITE_NOTE_MAX_CHARS, LINKEDIN_LIMITS } from "@le/shared";
import { PUBLIC_LIMITS } from "@/lib/site";

const PATH = "/guides/automate-linkedin-outreach-with-ai";

export const metadata: Metadata = articleMeta(PATH);

/* Primary pages this guide cites, as read on 23 December 2026. */
const LI_PROHIBITED = "https://www.linkedin.com/help/linkedin/answer/a1341387";
const LI_AGREEMENT = "https://www.linkedin.com/legal/user-agreement";
const LI_API_ACCESS = "https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access";
const LI_API_INVITES = "https://learn.microsoft.com/en-us/linkedin/shared/integrations/communications/invitations";
const LI_API_MESSAGES = "https://learn.microsoft.com/en-us/linkedin/shared/integrations/communications/messages";
const N8N_NODE = "https://docs.n8n.io/integrations/builtin/app-nodes/n8n-nodes-base.linkedin";
const MCP_INTRO = "https://modelcontextprotocol.io/docs/getting-started/intro";

/* The site's one phrasing of the free note allowance (see /linkedin-automation-limits). */
const FREE_NOTES = `${FREE_NOTES_PER_MONTH} to 5`;
const MIN_GAP_MIN = Math.round(LINKEDIN_LIMITS.minGapMs / 60_000);

const FIRST_BATCH = 25;
/** Notes in the reading-time example, at a minute each. */
const REVIEW_NOTES = 100;

const JOBS = [
  {
    label: "Describe who you want to reach",
    values: ["Yes, as a first draft", "You correct it: AI describes the buyer your website implies, not the one who pays"],
  },
  {
    label: "Build the list",
    values: ["Partly", "It can sort and score a list you give it. Using software to copy profiles off LinkedIn is against LinkedIn’s rules"],
  },
  {
    label: "Write the note and first message",
    values: ["Yes", "Only from facts you hand it, or it will make some up"],
  },
  {
    label: "Send",
    values: ["No, leave it to fixed code or to you", "Counting, waiting and stopping have one right answer each. A model guesses"],
  },
  {
    label: "Sort the replies",
    values: ["Yes", "Check for “remove me” with a plain word match as well"],
  },
  {
    label: "Answer and offer a time",
    values: ["Drafts, yes", "Prices, links and free times come from your records, never from the model"],
  },
];

const LOOP: readonly PathRow[] = [
  { where: "Before launch", steps: ["AI drafts the buyer profile", "You correct it", "AI writes a note per person", "You read them and approve"] },
  { where: "Every send", steps: ["Code checks who was contacted before", "Code checks the day and week count", "Code waits a random gap", "One request goes out"] },
  { where: "Every reply", steps: ["Code looks for an opt-out", "AI sorts the reply and drafts an answer", "You approve it", "The answer goes out"] },
];

const SETUPS = [
  {
    label: "AI chat, and you send by hand",
    values: ["An afternoon", "You, one at a time", "Your first 100 people, or an account you can’t risk"],
  },
  {
    label: "AI agent working in your browser",
    values: ["Under an hour", "The agent, by clicking", "Research and drafts. Not sending"],
  },
  {
    label: "n8n or another workflow builder",
    values: ["Days, plus upkeep", "Whatever sender you connect", "Teams with someone technical"],
  },
  {
    label: "An AI SDR",
    values: ["Under an hour", "The product, inside its caps", "People who want the replies handled too"],
  },
];

const PROMPT = `Write a LinkedIn connection note to the person below.

Use only these facts about them: [headline, role, company, one recent post]
Why I am writing: [one sentence]

Rules:
1. ${INVITE_NOTE_MAX_CHARS} characters at most, counting spaces
2. One specific detail from the facts, then one question
3. No links, no pitch, no compliments
4. If the facts hold nothing specific, reply SKIP

After the note, list the facts you used.`;

const FAQ = [
  {
    q: "Can ChatGPT send LinkedIn messages for me?",
    a: "Not on its own. A chat assistant writes text; it needs a connected tool or a browser it can control before it can send anything. LinkedIn’s own message API is limited to approved partners, so most of those connections run outside the paths LinkedIn has approved.",
  },
  {
    q: "Is there a free way to automate LinkedIn outreach with AI?",
    a: "Yes, if you do the sending. Use a free AI chat to draft your buyer profile and your messages, keep the list in a spreadsheet, and send by hand. You pay in time, usually a few minutes per person.",
  },
  {
    q: "Can people tell that AI wrote my message?",
    a: "Not often from the style. What gives it away is the content: an invented detail, praise that fits anyone, or the same opener sent to two colleagues. Asking the AI to list the facts it used catches most of these before you send.",
  },
  {
    q: "Should AI answer replies without me checking?",
    a: "Not at first. Approve every answer for a few weeks and note what you change. If you then let some go out alone, start with simple questions and keep prices, complaints and anything unclear for yourself.",
  },
  {
    q: "Do I need Sales Navigator to use AI for outreach?",
    a: "No. AI can work from a list you build with free LinkedIn search. Sales Navigator adds filters such as seniority and company size, so the list starts cleaner and there are fewer people to remove by hand.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="To automate LinkedIn outreach with AI, let the AI do the reading and writing and keep it away from the send button. It can draft your buyer profile, score a list, write a note for each person and sort the replies. Sending belongs to you or to software with fixed limits, because that is where most of the risk to your account sits."
      faq={FAQ}
      conclusion={
        <p>
          Start with the writing, because that is where AI saves the most time and risks the least. Send the first{" "}
          {FIRST_BATCH} yourself, see who answers, and only then decide whether the sending is worth handing over. If it
          is, compare your options with the{" "}
          <Link href="/guides/safest-linkedin-automation-tool">eight safety checks for a LinkedIn automation tool</Link>{" "}
          before you connect your account to anything.
        </p>
      }
    >
      <h2 id="what-ai-can-automate">What LinkedIn outreach can AI automate?</h2>
      <p>
        Outreach looks like one task and is really six. AI is good at the ones made of words. It is poor at the ones made
        of counting and remembering, and sending is mostly counting and remembering.
      </p>
      <CompareTable
        caption="Which LinkedIn outreach jobs to give to AI, and what to watch on each"
        columns={["Give it to AI?", "What to watch"]}
        rows={JOBS}
      />
      <p>
        This is also how <Link href="/">Nora, our AI SDR for LinkedIn</Link>, is built. AI models write and sort. Ordinary
        code counts, waits and stops, and no model can talk it into one more invitation.
      </p>

      <h2 id="is-it-allowed">Is it allowed? What LinkedIn says about AI agents</h2>
      <p>
        Using AI to write is fine. Using it to act on LinkedIn mostly isn&rsquo;t. As of December 2026,{" "}
        <a href={LI_PROHIBITED} rel="nofollow noopener" target="_blank">LinkedIn&rsquo;s page on prohibited software</a>{" "}
        names AI agents alongside bots and browser extensions: unauthorized ones may not copy data or automate activity on
        the site. The{" "}
        <a href={LI_AGREEMENT} rel="nofollow noopener" target="_blank">User Agreement</a> also bans bots that add contacts
        or send messages.
      </p>
      <p>
        The same page now leaves a door open. Approved software, including what it calls authorized agentic tools, is
        permitted. Its one example is a hiring tool that connects Claude through LinkedIn&rsquo;s own sign-in. We found no
        equivalent for sales outreach.
      </p>
      <p>
        To place a tool, look at how it connects. LinkedIn&rsquo;s warning sign is one that skips its approved
        paths and asks for your password or session instead. Unless a vendor can show LinkedIn approved it, assume a tool that sends for you is on the
        wrong side of that line. Nora is not a LinkedIn partner either. What that means in practice is covered in{" "}
        <Link href="/guides/is-linkedin-automation-safe">what gets accounts restricted</Link>.
      </p>

      <h2 id="step-by-step">Six steps to automate LinkedIn outreach with AI</h2>
      <p>
        These steps work with any AI chat and a spreadsheet, and our{" "}
        <Link href="/guides/linkedin-outreach-tracker">LinkedIn outreach tracker template</Link> saves you building the
        second. A paid tool can take over some of them later, but the order stays the same.
      </p>

      <h3 id="step-1">1. Write down who you want to reach</h3>
      <p>
        Give the AI your website and your last five good customers, then ask what they have in common. Correct what comes
        back. It tends to describe companies like yours, which are your competitors. Our{" "}
        <Link href="/guides/ideal-customer-profile-for-linkedin">ideal customer profile template</Link> has the
        two fields that stop this.
      </p>

      <h3 id="step-2">2. Build a short list</h3>
      <p>
        Search LinkedIn yourself, with a{" "}
        <Link href="/guides/linkedin-boolean-search">Boolean search string</Link> for the job titles you want, and start
        with {FIRST_BATCH} people. For each one, put four things in the
        spreadsheet: their role, their company, one thing they said or did lately, and why you are writing to them. That
        last column is the one people skip, and without it the AI has nothing to say.
      </p>

      <h3 id="step-3">3. Have AI write one message per person</h3>
      <p>
        Give the AI one row at a time. This prompt keeps it to your facts and gives it a way out when they are thin:
      </p>
      <p>
        <code className="gb2-code">{PROMPT}</code>
      </p>
      <p>
        The SKIP line matters most. Without it, a model asked for a personal detail will supply one whether or not it
        exists. The list of facts at the end lets you check a note in seconds, and our{" "}
        <Link href="/tools/connection-note-checker">connection note checker</Link> counts the characters.
      </p>
      <p>
        On a free LinkedIn account, put your effort into the message you send after they accept. You only get{" "}
        {FREE_NOTES} notes a month with your requests, so most of your notes would never be sent. For that message, use
        the same prompt, change the first line to &ldquo;Write a first message to someone who just accepted my
        request&rdquo;, and drop the {INVITE_NOTE_MAX_CHARS} character rule.
      </p>

      <h3 id="step-4">4. Read every message before it goes</h3>
      <p>
        At a minute each, {REVIEW_NOTES} notes take about {Math.floor(REVIEW_NOTES / 60)} hour and {REVIEW_NOTES % 60}{" "}
        minutes to read. Look for a detail that isn&rsquo;t in the spreadsheet, a question you
        wouldn&rsquo;t ask, and an opener you have already read twice. If you change the same thing three times, change the
        prompt.
      </p>

      <h3 id="step-5">5. Send slowly, with gaps</h3>
      <p>
        Send by hand, or use a tool that publishes its limits. Nora starts an account at{" "}
        {PUBLIC_LIMITS.invitesPerDayStart} requests a day, takes {PUBLIC_LIMITS.warmupWeeks} weeks to reach{" "}
        {PUBLIC_LIMITS.invitesPerDayMax}, and stops at {PUBLIC_LIMITS.invitesPerWeek} in any seven days. Any two actions are at least {MIN_GAP_MIN} minutes apart,
        the gaps are random, and the day&rsquo;s requests are spread across your working hours. Our page on{" "}
        <Link href="/linkedin-automation-limits">LinkedIn connection request limits</Link> explains where those numbers
        come from.
      </p>

      <h3 id="step-6">6. Let AI sort the replies, then answer them</h3>
      <p>
        Paste in a reply and ask for one label: interested, question, not now, or no. Then ask for a draft. Before it
        goes out, check any price, link or time against your own records. Nora&rsquo;s model never gets to
        write a meeting time at all: it picks from a list of free slots that code has already checked.
      </p>
      <ClickPath
        label="Who does each step of AI LinkedIn outreach: you, the AI, or plain code"
        rows={LOOP}
        caption="Three loops. AI writes and sorts, code counts and stops, and you approve what people will read."
      />

      <h2 id="claude-mcp-n8n">Can Claude, MCP or n8n automate LinkedIn outreach?</h2>
      <p>
        They can run most of the work around it. The sending is where each one stops, and the reason is the same for all
        three: LinkedIn doesn&rsquo;t offer the public a way in.{" "}
        <a href={LI_API_ACCESS} rel="nofollow noopener" target="_blank">The permissions any developer can get</a>{" "}
        cover sign-in, posting, commenting and liking.{" "}
        <a href={LI_API_INVITES} rel="nofollow noopener" target="_blank">Connection requests are restricted to approved partners</a>, and so are messages.
      </p>
      <p>
        Even those partners can&rsquo;t run a sequence on a timer. LinkedIn&rsquo;s{" "}
        <a href={LI_API_MESSAGES} rel="nofollow noopener" target="_blank">rules for its message API</a> say each message
        must follow a specific action by the member, and that a scheduled or automated event doesn&rsquo;t count as one.
      </p>
      <h3 id="claude">Claude and other AI assistants</h3>
      <p>
        An assistant can research a company, draft the buyer profile, write notes from your spreadsheet and sort replies.
        Some can also control your browser. That makes sending possible, and it makes the assistant an AI agent
        automating activity on LinkedIn, which is what the prohibited software page describes. It also doesn&rsquo;t keep a reliable count of
        how many requests you sent on Tuesday.
      </p>
      <h3 id="mcp">MCP servers</h3>
      <p>
        <a href={MCP_INTRO} rel="nofollow noopener" target="_blank">MCP is an open standard</a> for connecting an AI
        assistant to other software. An MCP server for LinkedIn gives your assistant buttons to press. It
        doesn&rsquo;t change whether LinkedIn approved the tool behind those buttons. Before you add one, ask how it signs
        in to LinkedIn and where the daily cap is enforced. If the answer is &ldquo;in the prompt&rdquo;, there is no
        cap.
      </p>
      <h3 id="n8n">n8n and workflow builders</h3>
      <p>
        <a href={N8N_NODE} rel="nofollow noopener" target="_blank">n8n&rsquo;s built-in LinkedIn node</a> does one thing:
        it creates posts. A workflow that sends connection requests needs a separate sending service, and that service
        carries the account risk. n8n is still useful for the rest: pick up a new row, ask the model for a note, put it in
        a queue for approval, log the result.
      </p>

      <h2 id="build-or-buy">Should you build it or buy an AI SDR?</h2>
      <CompareTable
        caption="Four ways to set up AI for LinkedIn outreach (setup times are our estimates)"
        columns={["Setup time", "Who sends", "Best for"]}
        rows={SETUPS}
      />
      <p>
        Building the writing half is a pleasant weekend. The sending half is where home-made setups go wrong, because the
        failures are quiet. If you build one, copy these checks from ours:
      </p>
      <ul>
        <li>
          <strong>Check the limit again at the moment of sending.</strong> Minutes pass between scheduling a request and
          sending it, and other requests go out in between.
        </li>
        <li>
          <strong>Add to the count in one step.</strong> If two jobs both read 34 and both write 35, you have sent 36
          and recorded 35. Let the database do the adding.
        </li>
        <li>
          <strong>Treat a refusal as a stop.</strong> When LinkedIn says to try later, stop sending requests
          from that account in every campaign. Retrying is what a bot does.
        </li>
        <li>
          <strong>Keep one list of everyone contacted.</strong> Every campaign has to read it, or two of them will write
          to the same person.
        </li>
        <li>
          <strong>Match opt-outs in code.</strong> &ldquo;Remove me&rdquo; should stop the messages even on a day the model
          misreads it.
        </li>
        <li>
          <strong>Fail closed.</strong> If the count can&rsquo;t be read, nothing goes out.
        </li>
      </ul>
      <p>
        If that list sounds like a job, buying is cheaper than it looks. We break the numbers down in{" "}
        <Link href="/guides/ai-sdr-pricing">what an AI SDR costs</Link>, and compare the software with a person in{" "}
        <Link href="/guides/ai-sdr-vs-human-sdr">AI SDR vs human SDR</Link>.
      </p>

      <h2 id="is-it-working">How to tell if it is working</h2>
      <p>Three numbers are enough, read in this order:</p>
      <ol>
        <li>
          <strong>Acceptance rate.</strong> Accepted requests divided by requests sent. Nora treats anything under{" "}
          {PUBLIC_LIMITS.healthyAcceptance}% as a warning. A low figure usually means the wrong people, so fix the list
          before you touch the wording.
        </li>
        <li>
          <strong>Reply rate.</strong> People who answered divided by people who accepted. If they accept and then go
          quiet, your first message is the problem. See what a{" "}
          <Link href="/guides/linkedin-reply-rate">good LinkedIn reply rate</Link> looks like before you judge yours.
        </li>
        <li>
          <strong>Meetings booked.</strong> If you get replies and no meetings, look at how long you take to answer
          and whether you offered a time.
        </li>
      </ol>
      <p>
        Wait before you judge. In a batch of {FIRST_BATCH}, one extra acceptance moves the rate by {100 / FIRST_BATCH}{" "}
        points.
      </p>

      <h2 id="mistakes">Common mistakes when you automate LinkedIn outreach with AI</h2>
      <ul>
        <li>
          <strong>Automating the sending first.</strong> A weak message sent faster just reaches more people who will
          ignore it.
        </li>
        <li>
          <strong>Asking for &ldquo;personalized&rdquo; without giving facts.</strong> You get &ldquo;I was impressed by your
          journey&rdquo;, which fits everyone.
        </li>
        <li>
          <strong>Pitching in the note.</strong> Models love to sell. Tell yours not to, in the prompt, every time.
        </li>
        <li>
          <strong>Running two tools on one account.</strong> Each keeps its own count, and LinkedIn sees the total.
        </li>
        <li>
          <strong>Letting follow-ups run past a reply.</strong> Once somebody answers, the sequence is over and a
          conversation has started.
        </li>
      </ul>
      <Callout tone="safety">
        <p>
          <strong>Never paste your LinkedIn password into an AI chat or a workflow.</strong> The same goes for the session
          cookie. Anyone who holds either one can act as you.
        </p>
      </Callout>
    </ArticleLayout>
  );
}
