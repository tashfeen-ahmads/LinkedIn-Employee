import type { Metadata } from "next";
import Link from "next/link";
import { INVITE_NOTE_MAX_CHARS } from "@le/shared";
import { HubLayout, hubMeta, CompareTable, Callout, type Faq } from "@/components/article";
import { FaqSchema } from "@/components/schema";
import { PUBLIC_LIMITS } from "@/lib/site";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = hubMeta("alternative");

/** The day every vendor figure below was last checked. Change it only when they are re-checked. */
const CHECKED = "2026-10-12";

const LI_PROHIBITED = "https://www.linkedin.com/help/linkedin/answer/a1341387";
const LI_AGREEMENT = "https://www.linkedin.com/legal/user-agreement";
const HEYREACH_LIMITS = "https://help.heyreach.io/en/articles/15128619-how-do-connection-request-limits-work-in-heyreach";
const HEYREACH_EXCLUDE = "https://help.heyreach.io/en/articles/9877952-how-to-launch-your-first-campaign";
const WAALAXY_LIMITS = "https://blog.waalaxy.com/en/what-is-the-linkedin-maximum-connections-per-day/";
const WAALAXY_CLOUD = "https://intercom.help/waalaxy/en/articles/15587366-waalaxy-is-now-fully-cloud-based";
const WAALAXY_BLACKLIST = "https://blog.waalaxy.com/en/how-to-create-a-blacklist-with-prospectin/";
const EXPANDI_LIMITS = "https://help.expandi.io/en/articles/9688856-recommended-limits";
const EXPANDI_WARMUP = "https://help.expandi.io/en/articles/5405001-account-warm-up";
const EXPANDI_BLACKLIST = "https://help.expandi.io/en/articles/5405272-blacklists";
const DRIPIFY_LIMITS = "https://help.dripify.com/en/articles/8201637-how-dripify-daily-limits-safeguard-your-linkedin-account";
const DRIPIFY_DUPES = "https://help.dripify.com/en/articles/6367147-how-to-avoid-adding-the-same-leads-within-a-team";
const PB_PRICING = "https://phantombuster.com/blog/ai-automation/phantombuster-pricing-explained";
const PB_LIMITS = "https://phantombuster.com/blog/linkedin-automation/linkedin-automation-safe-limits-2026/";

const FAQ: readonly Faq[] = [
  {
    q: "What is the best LinkedIn automation tool?",
    a: "There is no single best one, because the tools do different jobs. Agencies running many sender accounts want a multi-sender platform such as HeyReach. People who design their own LinkedIn and email sequences want Expandi or Dripify. Scrapers want PhantomBuster. A founder who wants the prospecting, the writing and the reply drafts done, with a person approving each stage, wants an AI SDR such as Nora.",
  },
  {
    q: "Which LinkedIn automation tool is safest?",
    a: "No independent body measures it, and every ranking you will find is written by a vendor, this one included. Compare what each tool enforces: a daily cap it will not let you exceed, a weekly ceiling across campaigns, a warm-up that starts at the first send, a rule against contacting anyone twice, and an approval step before launch. The table on this page shows who publishes what.",
  },
  {
    q: "What is the cheapest LinkedIn automation tool?",
    a: "As of October 2026, Nora starts with a 14-day free trial with no card, and its plans are on the pricing page. Among the other tools in the table, the lowest listed entry prices are Waalaxy's, though published figures disagree on its exact price and on whether its free plan still runs campaigns. Per-seat tools such as Dripify, Expandi and HeyReach run from $59 to $99 a month per user or sender on monthly billing.",
  },
  {
    q: "Is LinkedIn automation legal?",
    a: "Using an automation tool is generally a breach of LinkedIn's User Agreement, which prohibits bots and automated access, rather than a crime. The usual consequence is an account restriction, not a lawsuit against the user. Data protection law such as GDPR still applies to how you store and contact people. Our guide on whether LinkedIn automation is legal covers the detail; it is not legal advice.",
  },
];

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} rel="noopener nofollow" target="_blank">
      {children}
    </a>
  );
}

export default function Page() {
  return (
    <>
      <FaqSchema items={FAQ} />
      <HubLayout kind="alternative">
        <div className="hub-body article-body">
          <p>
            LinkedIn automation tools all send invitations and messages for you; what separates them
            is what they refuse to do. Most comparisons rank features. This one compares the
            guardrails each vendor publishes, the daily and weekly caps, the warm-up, the
            do-not-contact rules, and the price on a stated date, because those decide whether the
            account doing the sending is still working in three months.
          </p>

          <h2 id="how-we-compared">How we compared, and what we could not confirm</h2>
          <p>
            Every figure for another vendor comes from that vendor&rsquo;s own help center or blog,
            or, for prices we could not read first-hand, from dated third-party reviews, and each
            vendor&rsquo;s own page is linked where its figure appears. We checked all of them on{" "}
            <time dateTime={CHECKED}>{formatDate(CHECKED)}</time>. We did not run test campaigns
            through competitors&rsquo; products, so this is a comparison of what each publishes, not
            of what each does under load. &ldquo;Not published&rdquo; means we could not find it, not
            that it does not exist.
          </p>
          <p>
            Two warnings before the table. Vendors&rsquo; own pages often disagree with each other,
            and where they do we say so rather than pick the flattering number. And we make one of
            the products in the table. Nora&rsquo;s figures are not typed into this page: they are
            read from the same rules the product enforces when it sends, so this page cannot quote a
            number the product does not keep.
          </p>
          <div className="alt-hub-note">
            <Callout tone="safety">
              <p>
                LinkedIn&rsquo;s <Ext href={LI_AGREEMENT}>User Agreement</Ext> prohibits automated
                access, and its <Ext href={LI_PROHIBITED}>help center</Ext> says accounts using
                third-party automation can be restricted. No tool in this table, Nora included, can
                promise an account will never be restricted.
              </p>
            </Callout>
          </div>

        </div>

        <div className="article-body">
          <h2 id="comparison-table">The comparison table</h2>
          <div className="alt-table">
            <CompareTable
              caption={`LinkedIn automation tools by published guardrails and price, checked ${formatDate(CHECKED)}`}
              columns={["Daily and weekly caps", "Warm-up and pacing", "Do-not-contact rules", "Price (monthly billing)"]}
              rows={[
                {
                  label: "Nora",
                  values: [
                    <span key="nora" className="alt-nora">
                      {`${PUBLIC_LIMITS.invitesPerDayStart} to ${PUBLIC_LIMITS.invitesPerDayMax} a day, ${PUBLIC_LIMITS.invitesPerWeek} a week; can only be lowered`}
                    </span>,
                    `Automatic, about ${PUBLIC_LIMITS.warmupWeeks} weeks from the first send; spread across working hours`,
                    "Never invites anyone already contacted; exclusion list checked before every send",
                    <span key="nora-price">
                      14-day free trial, no card. <Link href="/pricing">See pricing</Link>
                    </span>,
                  ],
                },
                {
                  label: "HeyReach",
                  values: [
                    <>
                      25 a day by default, up to 40, and 200 a week, per <Ext href={HEYREACH_LIMITS}>HeyReach&rsquo;s help center</Ext>
                    </>,
                    "Advice to stay at the default; no automatic ramp found",
                    <>
                      An optional <Ext href={HEYREACH_EXCLUDE}>filter to skip leads</Ext> already in other campaigns
                    </>,
                    <>
                      $79 per sender (Growth), as reported; agency bundles vary
                    </>,
                  ],
                },
                {
                  label: "Waalaxy",
                  values: [
                    <>
                      80 to 100 a day on top plans and 200 a week, per <Ext href={WAALAXY_LIMITS}>Waalaxy&rsquo;s blog</Ext>
                    </>,
                    "Overflow waits for the next week; no ramp found",
                    <>
                      One list per prospect, plus a <Ext href={WAALAXY_BLACKLIST}>do-not-contact list</Ext> you keep
                    </>,
                    <>
                      From about €19 (roughly $22) per user, as reported; published figures disagree
                    </>,
                  ],
                },
                {
                  label: "Expandi",
                  values: [
                    <>
                      Under 100 a week, as <Ext href={EXPANDI_LIMITS}>Expandi&rsquo;s help center</Ext> recommends
                    </>,
                    <>
                      An <Ext href={EXPANDI_WARMUP}>optional ramp</Ext>: 2 more a day every 1 to 3 days, up to 21
                    </>,
                    <>
                      Duplicates blocked across a company&rsquo;s accounts by default, plus <Ext href={EXPANDI_BLACKLIST}>blacklists</Ext>
                    </>,
                    <>
                      $99 per LinkedIn account, as reported
                    </>,
                  ],
                },
                {
                  label: "Dripify",
                  values: [
                    <>
                      Up to 75 a day, in a random range you set, per <Ext href={DRIPIFY_LIMITS}>Dripify&rsquo;s help center</Ext>
                    </>,
                    "Randomized daily volume; no ramp found",
                    <>
                      <Ext href={DRIPIFY_DUPES}>Skip leads</Ext> in your or teammates&rsquo; campaigns, plus a blacklist
                    </>,
                    <>
                      $59 to $99 per user, as reported; 7-day trial
                    </>,
                  ],
                },
                {
                  label: "PhantomBuster",
                  values: [
                    <>
                      15 to 25 a day for accounts over 90 days old, as <Ext href={PB_LIMITS}>PhantomBuster&rsquo;s blog</Ext> suggests
                    </>,
                    "Scheduling controls; volume is yours to set",
                    "Not published",
                    <>
                      <Ext href={PB_PRICING}>$69, $159 or $439 a month</Ext>; a small free plan
                    </>,
                  ],
                },
                {
                  label: "Artisan",
                  values: [
                    "Not published for LinkedIn",
                    "Email warm-up only; LinkedIn pacing not published",
                    "Not published",
                    <>
                      Self-serve plans or a quote; reported figures disagree
                    </>,
                  ],
                },
              ]}
            />
          </div>
        </div>

        <div className="hub-body article-body">
          <h3 id="caps">Published daily and weekly caps</h3>
          <p>
            The spread is wider than most people expect. Published daily maximums run from{" "}
            {PUBLIC_LIMITS.invitesPerDayMax} to 100, and weekly ceilings from{" "}
            {PUBLIC_LIMITS.invitesPerWeek} to 200. The difference is mostly who decides: in most tools
            the cap is a setting with a recommended value, and the user can turn it up. In Nora the
            number is a product rule, and an owner can only lower it for an account or a campaign.
            LinkedIn itself publishes no number, which is why the ceiling a tool lets you reach
            matters more than the one it recommends.
          </p>

          <h3 id="warm-up">Warm-up and pacing</h3>
          <p>
            A warm-up raises a new or quiet account&rsquo;s volume gradually rather than on day one.
            Expandi publishes an optional ramp you switch on; we could not find an automatic one in
            the other vendors&rsquo; documentation. Nora&rsquo;s ramp is not optional and starts at an
            account&rsquo;s first send, not the day it was connected, so an account connected weeks
            ago that has never sent still begins at {PUBLIC_LIMITS.invitesPerDayStart} a day. Pacing
            within the day matters as much: a day&rsquo;s allowance sent in one burst is the pattern a
            platform watches for, so Nora spreads it across your working hours. The{" "}
            <Link href="/guides/safest-linkedin-automation-tool">eight checks for a safe LinkedIn automation tool</Link>{" "}
            go through each guardrail in more depth.
          </p>

          <h3 id="do-not-contact">Do-not-contact and exclusion rules</h3>
          <p>
            Contacting the same person twice, from two campaigns or two teammates, is what makes
            outreach read as a mail merge. Every sequence tool here offers a way to avoid it: HeyReach
            and Dripify as filters you choose when building a campaign, Expandi as a default you can
            override, Waalaxy by keeping each prospect in one list. The difference in Nora is when the
            check runs. Its rule that nobody already contacted gets a second invitation, and its
            shared exclusion list, are both checked immediately before each send, so a name added to
            the list at 10 a.m. stops a send queued for 10:05 a.m.
          </p>

          <h3 id="price">Price as of the date shown</h3>
          <p>
            Prices are monthly-billing list prices, from the vendor&rsquo;s own page where the table links one and from dated reviews otherwise, checked on{" "}
            {formatDate(CHECKED)}. Annual billing is cheaper with every paid vendor here. Three pricing
            models are in play: per user (Dripify, Waalaxy), per LinkedIn sender or account
            (HeyReach, Expandi), and per plan with usage credits (PhantomBuster, Artisan). Nora starts
            with a 14-day free trial with no card, and <Link href="/pricing">the pricing page</Link>{" "}
            lists its plans.
          </p>

          <h2 id="who-each-suits">Who each LinkedIn automation tool suits</h2>
          <ul>
            <li>
              <strong>Nora</strong> suits a founder or small team sending from their own profiles who
              wants the prospects found, a note of up to {INVITE_NOTE_MAX_CHARS} characters written for
              each person, and each reply drafted for them to approve, with autopilot available once
              they trust it. They approve the strategy, the copy and the launch.
              It works on LinkedIn only. See <Link href="/free-linkedin-automation-tool">what the free LinkedIn automation tool includes</Link>.
            </li>
            <li>
              <strong>HeyReach</strong> suits agencies running many sender accounts for clients, with
              sender rotation and one inbox across all of them.
            </li>
            <li>
              <strong>Waalaxy</strong> suits beginners who want ready-made campaigns, and anyone who
              wants an email finder and email steps in the same tool on its top plan.
            </li>
            <li>
              <strong>Expandi</strong> suits growth teams who design branching LinkedIn and email
              sequences themselves, with if-then conditions on what each prospect did.
            </li>
            <li>
              <strong>Dripify</strong> suits sales teams who want drip sequences with team dashboards,
              roles and A/B testing.
            </li>
            <li>
              <strong>PhantomBuster</strong> suits operations people extracting and enriching data
              across platforms more than people holding conversations.
            </li>
            <li>
              <strong>Artisan</strong> suits teams that sell mainly by email at volume and want a
              contact database bundled with the agent (<Link href="/alternatives/artisan">Artisan compared</Link>).
            </li>
          </ul>
          <p>
            If you are choosing an agent rather than a sequencer, the{" "}
            <Link href="/guides/best-ai-sdr-for-linkedin">guide to the best AI SDR tools for LinkedIn</Link>{" "}
            lists the questions worth putting to any vendor, including us.
          </p>

          <p>
            Each card at the top of this page compares one of these tools with Nora in detail: who it
            suits, its dated pricing, how it handles limits, and how to switch without contacting
            anyone twice. Before you connect an account to any of them, read{" "}
            <Link href="/guides/is-linkedin-automation-legal">whether LinkedIn automation is legal</Link>.
          </p>
        </div>

        <div className="hub-body">
          <section className="article-faq" aria-labelledby="alt-hub-faq-heading">
            <h2 id="alt-hub-faq-heading">Questions about LinkedIn automation tools</h2>
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </section>
        </div>

        <div className="hub-body article-body">
          <h2 id="conclusion">Conclusion</h2>
          <p>
            Every tool in this table sends invitations; the choice comes down to who sets the limits
            and who reads the words before they go out. A multi-sender platform, a sequence builder
            and a scraper each do their own job well, and the right one depends on yours. If you sell
            from your own profile and want the caps enforced rather than suggested, start with{" "}
            <Link href="/how-it-works">how Nora runs a campaign</Link> and compare it against the rows
            above.
          </p>
        </div>
      </HubLayout>
    </>
  );
}
