import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout, articleMeta, CompareTable, type Faq } from "@/components/article";
import { Gb1Timeline, type Gb1Step } from "@/components/seo/gb1-visuals";
import { PUBLIC_LIMITS } from "@/lib/site";

const PATH = "/guides/linkedin-automation-tool-bans";

export const metadata: Metadata = articleMeta(PATH);

const MARTECH_2025 = "https://martech.org/a-pair-of-lead-gen-providers-have-disappeared-from-linkedin/";
const LINKEDIN_AUTOMATION_HELP = "https://www.linkedin.com/help/linkedin/answer/a1340567";

const FAQ: readonly Faq[] = [
  {
    q: "Why did LinkedIn ban an automation tool in March 2026?",
    a: "Nobody outside LinkedIn knows, because LinkedIn has published no reason. On March 25, 2026, it removed a well-known LinkedIn automation vendor’s company page and restricted several of its executives’ personal profiles. Rival vendors have blamed the tool’s cloud and proxy setup, but that is inference. The vendor says it received no notice. The safe reading is that LinkedIn prohibits automation tools in general and acted against a prominent one.",
  },
  {
    q: "Were the tool’s customers affected?",
    a: "As of October 2026 we found no public evidence that customers’ LinkedIn accounts were restricted because of the March action, and no report that the vendor’s own page has been restored. The vendor says customer accounts, campaigns and its platform kept running normally. Individual accounts using any automation tool can still be restricted for what they send, exactly as before.",
  },
  {
    q: "Is LinkedIn cracking down on automation?",
    a: "Two vendor-level actions are documented: against two sales data vendors in March 2025 and against a LinkedIn automation vendor in March 2026. Each took down the vendor’s own LinkedIn presence, gave no public reason, and left the product reported as working. Two events are not a published policy. The rule itself has not changed: LinkedIn’s terms prohibit automated activity, and they did before either event.",
  },
  {
    q: "Has LinkedIn removed a sales tool’s page before?",
    a: "Yes. In March 2025 it removed the company pages of two sales data vendors, not their products. That is the closest precedent for the 2026 action: a vendor’s own presence on LinkedIn taken down without a published reason while the software kept working. One of those pages has reportedly returned since, which is one reason not to assume the 2026 removal is permanent.",
  },
];

const CLAIMS = [
  {
    label: "“The ban is permanent”",
    values: [
      "Not confirmed",
      "Some rival vendors’ blogs call it permanent. The vendor’s CEO called the restrictions temporary. LinkedIn has said nothing either way.",
    ],
  },
  {
    label: "“LinkedIn acted because of the tool’s cloud and proxy setup”",
    values: ["Not confirmed", "Inference by commentators, several of them rival vendors. LinkedIn has given no reason."],
  },
  {
    label: "“Customers’ LinkedIn accounts were banned”",
    values: ["No public evidence", "The vendor says customer accounts were unaffected, and we found no report of a customer-side outage tied to the removal."],
  },
  {
    label: "“Four executives were restricted”",
    values: ["The company’s own account", "The vendor’s own post names its CEO, CTO, CRO and CMO. Some third-party write-ups name fewer."],
  },
  {
    label: "“About 40% of automation users were restricted in early 2026”",
    values: ["Not confirmed", "Published by vendors without a method we could inspect. We could not trace it to any study."],
  },
  {
    label: "“LinkedIn flagged the accounts of the data vendors’ users” (2025)",
    values: ["Not confirmed", "One write-up says so; coverage at the time and the vendor’s own statement do not support it."],
  },
];

const STATUS_CLASS: Record<string, string> = {
  "Not confirmed": "is-unverified",
  "The company’s own account": "is-verified",
};

/*
 * The dated record the "known" section rests on. Dates are the ones every
 * account agrees on; a step we could not date is labeled as such rather than
 * given a date nobody reported.
 */
const TIMELINE: readonly Gb1Step[] = [
  {
    when: "Around March 6, 2025",
    dateTime: "2025-03-06",
    title: "Two sales data vendors’ company pages disappear from LinkedIn",
    body: (
      <p>
        <a href={MARTECH_2025} rel="nofollow noopener" target="_blank">
          MarTech reported the removals at the time
        </a>
        , noting that both companies sold sales data and that coverage linked the removals to LinkedIn&rsquo;s stance on
        scraping. That link was inference: LinkedIn gave no reason. One vendor&rsquo;s CEO said the company was working with
        LinkedIn to understand the restriction and that its services were not disrupted.
      </p>
    ),
  },
  {
    when: "Later, date not reported",
    title: "One of the two pages is reported restored",
    body: <p>Neither side has explained the removal or the return.</p>,
    gap: { label: "Months later", size: 1 },
    tone: "muted",
  },
  {
    when: "March 25, 2026",
    dateTime: "2026-03-25",
    title: "An automation vendor’s company page removed; executives’ profiles restricted",
    body: (
      <ul>
        <li>The date comes from the vendor&rsquo;s own posts, and every third-party account we read agrees.</li>
        <li>
          The vendor&rsquo;s later post names its CEO, CTO, CRO and CMO as restricted. Some third-party write-ups name fewer,
          so treat the list as the company&rsquo;s own account.
        </li>
        <li>The vendor says there was no notice beforehand, and we found no statement from LinkedIn about the action.</li>
        <li>
          The vendor says only its own presence was hit (no page, posts or ads) while customer accounts, campaigns and the
          platform carried on, and its CEO called the restrictions temporary the same day. We cannot check that, and found no
          report contradicting it.
        </li>
      </ul>
    ),
    gap: { label: "About a year after the 2025 removals", size: 3 },
  },
  {
    when: "As of October 2026",
    dateTime: "2026-10",
    title: "No reported restoration and no statement from LinkedIn",
    body: (
      <p>
        The vendor&rsquo;s own account still describes the page as gone. We could not check LinkedIn directly, so read this
        as the latest reported state. If the page returns, it would follow the 2025 precedent: a removal and a return,
        neither explained.
      </p>
    ),
    gap: { label: "Seven months on", size: 2 },
    tone: "muted",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede="In March 2026 LinkedIn removed a well-known LinkedIn automation vendor’s company page and restricted several of its executives’ personal profiles. The vendor says its product and its customers’ campaigns kept running; LinkedIn has published no reason, and as of October 2026 we found no report that the page has been restored."
      faq={FAQ}
      conclusion={
        <p>
          Both documented actions hit vendors&rsquo; own pages, and neither has been shown to reach a customer&rsquo;s
          account. What does reach accounts is the pattern they send, so the useful question is not which tool LinkedIn acts
          against next but whether yours paces, caps and stops on a refusal. Our guide to the{" "}
          <Link href="/guides/safest-linkedin-automation-tool">safest LinkedIn automation tool</Link> turns that into
          checks you can run on any vendor, including us.
        </p>
      }
    >
      <p>
        This page separates what is documented from what is claimed, then turns to what it means for the LinkedIn account
        you send from. We make a LinkedIn automation tool ourselves, and much of what was written about these events came
        from the vendor involved or from its rivals, so we say whose account each claim is. As of October 2026 no general
        news outlet had covered the 2026 event; the 2025 removals were covered by the trade press at the time.
      </p>

      <h2 id="known">What is known about the March 2026 action, with dates</h2>
      <Gb1Timeline label="LinkedIn’s actions against automation and data vendors, 2025 to October 2026" steps={TIMELINE} />

      <h2 id="claimed">What is claimed but not confirmed</h2>
      <p>
        A lot has been written about these events, much of it by tools selling an alternative. These are the claims we could
        not confirm, and why.
      </p>
      <CompareTable
        caption="Claims about LinkedIn’s action against automation vendors, and their status as of October 2026"
        columns={["Status", "Why"]}
        rows={CLAIMS.map((claim) => ({
          label: claim.label,
          values: [<span key="status" className={`gb1-status ${STATUS_CLASS[claim.values[0] ?? ""] ?? ""}`}>{claim.values[0]}</span>, claim.values[1]],
        }))}
      />
      <p>
        The pattern to notice: the claims that would sell a competing product most effectively (permanent, caused by the very
        architecture the rival does not use, harming customers) are the ones with the least evidence behind them.
      </p>

      <h2 id="two-levels">Platform-level enforcement versus account-level restriction</h2>
      <p>
        Two different things get called a &ldquo;ban&rdquo;, and confusing them is where most of the panic comes from.
      </p>
      <CompareTable
        caption="Vendor-level action compared with account-level restriction"
        columns={["Vendor-level action", "Account-level restriction"]}
        rows={[
          { label: "Who it hits", values: ["The tool company’s own page and its executives’ profiles", "Your personal LinkedIn account"] },
          { label: "How often", values: ["Rare: two documented events in two years", "Routine, every day, across every tool"] },
          { label: "What triggers it", values: ["Not published", "Published in outline: volume, speed, ignored or reported invitations, suspected automation"] },
          { label: "Whether you control it", values: ["No", "Mostly: it follows what your account sends"] },
          { label: "What it costs you", values: ["Vendor risk: the tool may change or stop", "Days to weeks without invitations, or worse"] },
        ]}
      />
      <p>
        As far as the public evidence goes, both documented actions targeted companies, not the people using their products.
        Individual accounts are restricted for what they do, and{" "}
        <a href={LINKEDIN_AUTOMATION_HELP} rel="nofollow noopener" target="_blank">
          LinkedIn&rsquo;s help page on automated activity
        </a>{" "}
        says it does not allow unauthorized third-party software that automates activity on its site. That rule applies to
        every tool LinkedIn has not approved, including ours, and was true before March 2026.
      </p>

      <h2 id="warning">What to do if LinkedIn warns you about an automation tool</h2>
      <p>
        A warning about a tool is aimed at your account, so the vendor&rsquo;s news doesn&rsquo;t matter here. The same
        help page, updated in December 2026, names three things that can follow from using an unauthorized tool: a worse
        experience on the site, restricted features, or a restricted account.
      </p>
      <ol>
        <li>Turn the tool off, and remove any browser extension that touches LinkedIn. Pausing one campaign is not enough.</li>
        <li>Save the exact wording of the notice, with the date. On a suspension notice, look for the time access comes back.</li>
        <li>Change your LinkedIn password. LinkedIn suggests it on the same page, to keep out anything that still has access.</li>
        <li>Send nothing by hand to make up the numbers until the notice is gone.</li>
      </ol>
      <p>
        Tools LinkedIn has approved are allowed, and it invites you to get in touch if you think yours should be. If you are
        already locked out, go to our guide to a{" "}
        <Link href="/guides/linkedin-account-restricted">restricted LinkedIn account</Link>, which matches each notice to its
        next step.
      </p>

      <h2 id="if-affected">If your tool is affected</h2>
      <p>
        Whether your vendor is the one hit in March or the next company this happens to, the steps are the same.
      </p>
      <ol>
        <li>
          <strong>Export your data today.</strong> Prospect lists, conversations, who was contacted and when. A vendor losing
          its LinkedIn presence is the vendor&rsquo;s business risk; it becomes yours if your history lives only inside it.
        </li>
        <li>
          <strong>Check your own account, not the news.</strong> Can you send an invitation by hand? Any notice on login? If
          the account is fine, nothing about it changed when the vendor&rsquo;s page disappeared.
        </li>
        <li>
          <strong>Do not switch in a panic.</strong> Moving tools mid-campaign often means re-importing prospects into a tool
          that does not know who was already contacted, and the second message under a different pretext is how a careful
          campaign starts to look like spam. Finish or pause what is running, export, then decide.
        </li>
        <li>
          <strong>Never run two tools on one account at once.</strong> Each counts only its own sends and believes it has the
          whole day and week to itself.
        </li>
        <li>
          <strong>If you do move, restart low.</strong> The new tool does not know your history. Start near{" "}
          {PUBLIC_LIMITS.invitesPerDayStart} invitations a day and ramp, as described in{" "}
          <Link href="/guides/linkedin-warm-up-schedule">how to warm up a LinkedIn account</Link>.
        </li>
        <li>
          <strong>Ask any vendor five questions.</strong> What are the daily and weekly caps, and can a plan raise them? Does
          the warm-up start from my first send? What happens on LinkedIn&rsquo;s first refusal? Do you store my LinkedIn
          password? Can I export everything today without asking support?
        </li>
      </ol>
      <p>
        If you are comparing replacements, our <Link href="/alternatives">LinkedIn automation tools comparison</Link> sets out
        who each kind of tool suits, and{" "}
        <Link href="/guides/cloud-vs-browser-extension-linkedin-automation">cloud vs browser-extension automation</Link>{" "}
        covers the architecture argument rival vendors made after March.
      </p>

      <h2 id="lesson">The lesson: behavior matters more than which vendor you use</h2>
      <p>
        Neither documented action reached an individual account as far as anyone has shown. What reaches individual
        accounts, every day, is the pattern they send: a burst of invitations from an account with no history, a list of
        people who do not accept, a refusal answered with another attempt five minutes later. Those patterns travel with you
        from tool to tool. Our guide to{" "}
        <Link href="/guides/is-linkedin-automation-safe">whether LinkedIn automation is safe</Link> sets out what LinkedIn
        can observe and a checklist to hold any tool to.
      </p>
      <p>
        Nora is subject to the same rules as every tool on the market, and LinkedIn could act against us the same way. What
        we can control is how an account behaves while it uses us. Every account starts at{" "}
        {PUBLIC_LIMITS.invitesPerDayStart} connection requests a day, ramps to at most {PUBLIC_LIMITS.invitesPerDayMax} over{" "}
        {PUBLIC_LIMITS.warmupWeeks} weeks counted from its first send, and never passes {PUBLIC_LIMITS.invitesPerWeek} a
        week. Those caps are product rules, not a plan setting. A warning or restriction reported by LinkedIn pauses the
        account, and a restriction emails you. An owner or admin can export the whole workspace as a file at any time, so
        your work never depends on any single vendor, including us. The numbers are explained on the{" "}
        <Link href="/linkedin-automation-limits">LinkedIn limits page</Link>, <Link href="/how-it-works">how Nora works</Link>{" "}
        covers the rest, and more safety guides are in the <Link href="/guides">LinkedIn outreach guides</Link>.
      </p>
    </ArticleLayout>
  );
}
