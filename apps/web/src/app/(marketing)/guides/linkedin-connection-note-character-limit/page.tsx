import type { Metadata } from "next";
import Link from "next/link";
import { INVITE_NOTE_MAX_CHARS } from "@le/shared";
import { ArticleLayout, articleMeta, CompareTable, type Faq } from "@/components/article";
import { LINKEDIN_NOTE_LIMITS } from "@/lib/note-check";
import { Gb1LengthBars, NOTE_AIM } from "@/components/seo/gb1-visuals";
import { PUBLIC_LIMITS } from "@/lib/site";

const PATH = "/guides/linkedin-connection-note-character-limit";

export const metadata: Metadata = articleMeta(PATH);

const FREE = LINKEDIN_NOTE_LIMITS.free;
const PREMIUM = LINKEDIN_NOTE_LIMITS.premium;
/** The one rule this page gives: aim for this range, never pass the hard stop. */
const AIM = `about ${NOTE_AIM.low} to ${NOTE_AIM.high}`;

/*
 * Example notes for the "full thought" section. Their counts are computed the
 * way Nora measures a note (`text.length`), so the page cannot claim a length
 * the text does not have.
 */
const EXAMPLES = [
  {
    label: "Too long",
    text: "Hi Sam, I came across your profile and was really impressed by your background in operations and the work you have been doing at Northwind over the last few years. I work with a lot of operations leaders and I would love to connect and share ideas.",
  },
  {
    label: "Cut to one thought",
    text: "Hi Sam, your post on moving Northwind’s onboarding to async video was the clearest version of that argument I have read. I run ops at a similar-sized team. Would be glad to connect.",
  },
  {
    label: "Shorter still",
    text: "Hi Sam, your post on async onboarding at Northwind answered a question my team has argued about for a month. Would be glad to connect.",
  },
] as const;

const FAQ: readonly Faq[] = [
  {
    q: "Is the LinkedIn connection note limit 200 or 300 characters?",
    a: `Both numbers are in use. LinkedIn’s help page on personalizing invitations, as of December 2026, says each note can be up to ${FREE} characters and gives no separate Premium figure, while most guides report ${PREMIUM} for Premium and some still say ${PREMIUM} for everyone. Aim for ${AIM} characters and treat ${INVITE_NOTE_MAX_CHARS} as the hard stop: that works on every account, and it is the cap Nora enforces on every note.`,
  },
  {
    q: "Do spaces and emojis count toward the limit?",
    a: `Spaces count, as do punctuation and line breaks. Emojis count too, and some counters treat one emoji as two characters because of how text is stored, so a note full of emojis can run out sooner than it looks. The safe habit is to aim for ${AIM} characters and skip emojis in a first message to a stranger.`,
  },
  {
    q: "Does Premium increase the connection note limit?",
    a: `Premium removes the monthly cap on notes: LinkedIn’s help page, as of December 2026, says Premium members can send unlimited personalized invitations. The longer ${PREMIUM} character note is widely reported for Premium, but that page does not list it, so write to ${FREE} anyway. Sales Navigator is a Premium product, and guides that list it give it the same ${PREMIUM}.`,
  },
  {
    q: "Why was my LinkedIn invitation refused or cut off?",
    a: `The most common cause is a note over your account’s limit. A note we sent at 222 characters from a free account was refused outright, with a “too many characters” error, rather than trimmed. Other causes include the weekly invitation limit and invitations restricted after many recipients clicked “I don’t know this person”.`,
  },
  {
    q: "How many personalized notes can a free account send?",
    a: "A small number each month, but published figures disagree on how many. LinkedIn help text and recent guides we found in October 2026 cite three, five and ten. After that, a free account can still send invitations, just without a note. Spend the notes on people where you have something specific to say.",
  },
];

export default function Page() {
  return (
    <ArticleLayout
      path={PATH}
      lede={`The LinkedIn connection note character limit is ${FREE} characters on a free account and ${PREMIUM} on Premium. LinkedIn’s own help page, as of December 2026, gives ${FREE} and lists no separate Premium length, so treat ${PREMIUM} as reported. Aim for ${AIM} characters and treat ${FREE} as the hard stop: that works on every account, and a note over the limit can get the whole invitation refused rather than trimmed.`}
      faq={FAQ}
      conclusion={
        <p>
          Whatever number a guide quotes, {FREE} characters is the one that works on every account, and writing to {AIM}{" "}
          leaves room for a long name. Going over does not shorten the note; it can lose the invitation. Count before you send,
          with the <Link href="/tools/connection-note-checker">connection note checker</Link> or by hand, and spend the extra
          effort on the one specific line that makes the note worth reading.
        </p>
      }
    >
      <h2 id="short-answer">The short answer: the LinkedIn connection note character limit by account</h2>
      <CompareTable
        caption="Connection note limits by account type, as reported in October 2026"
        columns={["Note length", "Personalized notes per month"]}
        rows={[
          { label: "Free (basic) account", values: [`${FREE} characters`, "Capped; reported as 3, 5 or 10"] },
          { label: "Premium", values: [`${PREMIUM} characters`, "No monthly cap on notes"] },
          { label: "Sales Navigator", values: [`${PREMIUM} characters, as listed by guides (untested by us)`, "Treated as Premium"] },
          { label: "Nora, any account", values: [`${INVITE_NOTE_MAX_CHARS} characters, enforced in code`, "One written per prospect"] },
        ]}
      />
      <p>
        The one rule: aim for {AIM} characters; {FREE} is the hard stop. A Premium user who writes to
        that loses nothing anyone notices. A free user who writes to {PREMIUM} loses the invitation.
        It is the same cap <Link href="/">Nora, the AI SDR for LinkedIn</Link>, holds every note to, whatever
        account sends it.
      </p>

      <h2 id="why-sources-disagree">Why the numbers disagree: free, Premium and Sales Navigator</h2>
      <p>
        Look the limit up and you will find confident answers in both directions. Several popular
        guides, as of October 2026, give {PREMIUM} characters for every account. Others say {FREE} for free accounts and {PREMIUM} for Premium. LinkedIn&rsquo;s own help page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a563153" rel="nofollow noopener" target="_blank">personalizing invitations</a>{" "}
        says, as of December 2026, that each note can be up to {FREE} characters, and it lists no longer
        limit for Premium. It also says free accounts can add a note to three requests a month, while Premium
        members can personalize every invitation.
      </p>
      <p>Three things explain most of the disagreement:</p>
      <ul>
        <li>
          <strong>Old pages stay up.</strong> A page written before free accounts got the lower limit
          keeps saying {PREMIUM} for everyone until someone updates it.
        </li>
        <li>
          <strong>Many writers test from a paid account.</strong> Sales tools and the people who review
          them tend to use Premium or Sales Navigator, where {PREMIUM} is correct.
        </li>
        <li>
          <strong>LinkedIn rolls changes out gradually.</strong> One vendor reported the {FREE}-character
          limit, plus a monthly cap on notes, as a LinkedIn test. While a change is rolling out, two people
          checking on the same day can see different things.
        </li>
      </ul>
      <p>
        Sales Navigator is sold as a Premium product, and guides that list it give it the Premium figure.
        We have not sent from a Sales Navigator account to confirm it, so treat that row as reported, not
        tested.
      </p>

      <h2 id="over-the-limit">What actually happens over the limit</h2>
      <p>
        The risk is mostly text written somewhere else: a template in a spreadsheet, a note drafted by a
        tool, a paragraph pasted in a hurry. Some guides say text past the limit is cut off. What we saw
        was worse.
      </p>

      <h3 id="refused-not-truncated">A 222-character note: the whole invitation refused, not truncated</h3>
      <p>
        An early version of Nora wrote connection notes to {PREMIUM} characters, because that was the
        number it had been given and every check downstream trusted it. The first live campaign sent from a
        free account. A 222-character note came back with a &ldquo;too many characters&rdquo; error, and the
        invitation did not go at all. Nothing was trimmed; the request simply failed, and it still used up
        one of that day&rsquo;s limited invitations on a real person someone had chosen for the campaign.
      </p>
      <p>
        When we checked, sixteen of the first twenty-three notes written had been between 200 and 278
        characters: inside the limit we believed in, outside the one that was real. The fix was to cap
        every note at {INVITE_NOTE_MAX_CHARS}, for every account, and to check that cap at the moment of
        sending rather than trusting the writer. A note over it is never shortened, because a sentence cut
        mid-word reaches a real person under a real name. It is replaced by the campaign&rsquo;s approved
        fallback, and if that does not fit either, the request is sent blank, which LinkedIn treats as a
        normal invitation.
      </p>

      <h2 id="what-counts">What counts: spaces, emojis, line breaks</h2>
      <ul>
        <li>
          <strong>Spaces and punctuation</strong> count, every one. A note with double spaces after
          periods is longer than it looks.
        </li>
        <li>
          <strong>Line breaks</strong> are characters in any counter. LinkedIn does not document how its own
          limit treats them, so count them and keep the note to one paragraph anyway; it reads better in a
          notification.
        </li>
        <li>
          <strong>Emojis</strong> count, and many count as two. Text on the web is stored in units where most
          emojis take two, and a counter that measures those units (as Nora&rsquo;s does, deliberately)
          will report a single emoji as two characters. Being conservative here costs a character; being
          optimistic costs the invitation.
        </li>
        <li>
          <strong>Names you merge in</strong> count at their real length. A template that fits with
          &ldquo;Sam&rdquo; can fail with &ldquo;Alexandra-Louise&rdquo;. That is why the aim is {AIM},
          not {FREE}.
        </li>
      </ul>
      <p>
        LinkedIn&rsquo;s help pages do not say whether the invite box shows a running count, so count the
        note before you paste it in. The free connection note checker counts a note
        the same way Nora does, tells you whether it fits a free account, Premium or neither, and flags
        links and sales phrases. Nothing you paste is stored.
      </p>
      <p>
        Where you send from matters too. LinkedIn&rsquo;s help page says invitations sent from People You May
        Know in the mobile app cannot carry a note at all. To add one on a phone, open the person&rsquo;s
        profile, tap the More icon, then Personalize Invite. On desktop, it is Connect, then Add a note.
      </p>

      <h2 id="notes-per-month">How many personalized notes a free account gets each month</h2>
      <p>
        The character limit is not the only constraint on free accounts. LinkedIn also caps how many
        invitations a free account can personalize each month. LinkedIn&rsquo;s own pages disagree. As of
        December 2026, the help page on personalizing invitations says three a month, while the{" "}
        <a href="https://www.linkedin.com/help/billing/answer/a550555" rel="nofollow noopener" target="_blank">invitation limit page</a>{" "}
        says Basic and free members can add a note to five requests a month. Older vendor documentation says
        five to ten. Both LinkedIn pages agree that Premium removes the cap.
      </p>
      <p>
        We would not plan around any single figure. What is consistent is the shape: a free account gets a
        handful of notes a month, and once they are used, invitations still go, just blank. So the
        practical question is not &ldquo;how long can my note be&rdquo; but &ldquo;which people deserve one
        of my few notes&rdquo;. The guide on{" "}
        <Link href="/guides/should-you-add-a-note-linkedin">whether to add a note to a connection request</Link>{" "}
        covers when a blank request is the better choice anyway.
      </p>
      <p>
        Separately from notes, there is a weekly ceiling on invitations of any kind, which LinkedIn does
        not publish. Nora never sends more than {PUBLIC_LIMITS.invitesPerWeek} a week and starts new accounts at{" "}
        {PUBLIC_LIMITS.invitesPerDayStart} a day. Why those numbers, and not higher ones, is laid out on the{" "}
        <Link href="/linkedin-automation-limits">LinkedIn automation limits page</Link>.
      </p>

      <h2 id="writing-in-200">Writing a full thought in 200 characters</h2>
      <p>
        {FREE} characters is about two short sentences. That is enough for exactly one idea, which is all
        a connection note needs: one specific, true reason you are writing to this person, and a
        low-pressure close. Here is one note cut down twice, counted the way Nora counts.
      </p>
      <Gb1LengthBars
        caption="The same note, cut down, against the two published limits"
        notes={EXAMPLES.map((example) => ({ label: example.label, length: example.text.length, text: example.text }))}
        free={FREE}
        premium={PREMIUM}
      />
      <p>What came out, and why:</p>
      <ul>
        <li>
          <strong>&ldquo;I came across your profile&rdquo;.</strong> They know; that is how invitations
          work.
        </li>
        <li>
          <strong>Praise without content.</strong> &ldquo;Really impressed by your background&rdquo; could
          be sent to anyone. Naming the post they wrote could not.
        </li>
        <li>
          <strong>&ldquo;I work with a lot of operations leaders&rdquo;.</strong> A pitch in disguise. Save
          what you do for after they accept.
        </li>
      </ul>
      <p>
        For ready-made shapes that fit, see the{" "}
        <Link href="/guides/linkedin-connection-request-templates">connection request templates</Link>, each
        shown with its character count.
      </p>

      <p>
        Nora writes one note per prospect from that person&rsquo;s own profile, holds every one to{" "}
        {INVITE_NOTE_MAX_CHARS} characters at the moment it is sent, and shows them all to you before
        launch; <Link href="/how-it-works">how Nora works</Link> covers the rest. Like any automation tool,
        it carries some risk under LinkedIn&rsquo;s User Agreement. More on notes is in the{" "}
        <Link href="/guides">LinkedIn outreach guides</Link>.
      </p>

      <h2 id="other-message-limits">Other LinkedIn message limits: messages, InMail and message ads</h2>
      <p>
        The connection note is the tightest limit LinkedIn has. Every other place you can write to someone
        allows far more, which is why a draft written for one place rarely fits another. Here is each limit
        as LinkedIn&rsquo;s help center gave it in December 2026.
      </p>
      <CompareTable
        caption="LinkedIn message limits by message type, from LinkedIn's help center as of December 2026"
        columns={["Subject line", "Message body"]}
        rows={[
          { label: "Connection note", values: ["No subject", `${FREE} characters (${PREMIUM} reported for Premium)`] },
          { label: "Message to a connection", values: ["No subject", "No length limit published"] },
          { label: "InMail from Premium", values: ["200 characters", "2,000 characters"] },
          { label: "InMail from Sales Navigator", values: ["200 characters, required", "1,900 characters"] },
          { label: "Message ad", values: ["60 characters", "1,500 characters"] },
        ]}
      />
      <p>
        <strong>Messages to connections.</strong> LinkedIn&rsquo;s help page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a541865" rel="nofollow noopener" target="_blank">messaging your connections</a>{" "}
        gives no length limit. Once someone accepts, the cap stops mattering; what matters is that the
        first message reads like a reply to the note, not a second pitch.
      </p>
      <p>
        <strong>Message requests.</strong> Coworkers and members of a shared group can write to you without connecting. LinkedIn
        gives no length limit for these either, but they can&rsquo;t carry attachments. Here is{" "}
        <Link href="/guides/linkedin-message-requests">how message requests work</Link> on the receiving end.
      </p>
      <p>
        <strong>InMail.</strong> InMail reaches people you are not connected to and needs a paid plan. The
        help page on{" "}
        <a href="https://www.linkedin.com/help/linkedin/answer/a546814" rel="nofollow noopener" target="_blank">sending an InMail</a>{" "}
        allows 200 characters in the subject and 2,000 in the body. The{" "}
        <a href="https://www.linkedin.com/help/sales-navigator/answer/a411986" rel="nofollow noopener" target="_blank">Sales Navigator help page</a>{" "}
        gives a required 200 character subject and a 1,900 character body. If you write for both, write to
        1,900. LinkedIn&rsquo;s own{" "}
        <a href="https://business.linkedin.com/sales-solutions/resources/improve-inmail-response-rates/keep-readability-in-mind" rel="nofollow noopener" target="_blank">InMail writing advice</a>{" "}
        suggests 50 to 75 words and warns that phones cut subject lines at 30 to 40 characters, so the
        real limit is far below the one in the box. InMail is also only one of the ways to{" "}
        <Link href="/guides/message-someone-on-linkedin-without-connecting">message someone on LinkedIn without connecting</Link>,
        and the others are free.
      </p>
      <p>
        <strong>Message ads.</strong> Sponsored messages bought through LinkedIn&rsquo;s ad tools follow the{" "}
        <a href="https://www.linkedin.com/help/lms/answer/a427509" rel="nofollow noopener" target="_blank">message ad specifications</a>:
        a 60 character subject and 1,500 characters of text, spaces and punctuation included.
      </p>
      <p>
        A full InMail body is about ten connection notes long. Pasting one into the invite box is the most
        common way a note ends up over {FREE}. Nora writes connection notes and the messages that follow
        acceptance, and does not send InMail.
      </p>
    </ArticleLayout>
  );
}
