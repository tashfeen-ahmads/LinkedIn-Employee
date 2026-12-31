import Image from "next/image";
import Link from "next/link";
import { BRAND, DEFAULT_WORKING_HOURS, FREE_NOTES_PER_MONTH, INVITE_NOTE_MAX_CHARS, LINKEDIN_LIMITS, POST_SPACING_DAYS, SUSTAINED_INVITES_PER_DAY, WEEKS_TO_CEILING } from "@le/shared";
import { NewYearNight } from "./new-year";
import { SITE } from "@/lib/site";
import { TRIAL_DAYS } from "@/lib/plans";
import {
  BOOKED_DAY_NAME,
  BOOKED_SLOT,
  EXAMPLE_DAY,
  EXAMPLE_DAY_CAP,
  EXAMPLE_DAY_NUMBER,
  EXAMPLE_NEXT,
  EXAMPLE_NOTES,
  EXAMPLE_SENT,
  EXAMPLE_SLOTS,
  EXAMPLE_SPREAD,
  HERO_NOTE,
  HERO_NOTE_TEXT,
  PEOPLE,
  SLOT_TZ_LABEL,
  meetingLines,
  slotLabel,
  twelveHour,
} from "@/lib/marketing-examples";
import { SEARCH_FILTERS } from "@le/linkedin";
import { RampChart } from "./diagrams";
import { HeroStage } from "./home-stage";
import { INTRO_TRANSCRIPT } from "@/lib/intro-video";
import { latestGuides } from "@/lib/seo-content";
import { NavIcon } from "./icons";
import { IntroPlayer } from "./intro-video";
import { LogoMark } from "./logo";
import { Reveal } from "./reveal";

/*
 * The home page, one section per reference frame, in the order a buyer asks
 * their questions: what is it, how much of it is mine to do, will it sound
 * like me, will it cost me my account, what happens when somebody answers.
 *
 * The bands alternate: the hero and every second section sit in the dark
 * world (`nx-dark`), the rest on the page's own ground, so the page reads as
 * a sequence of rooms rather than one long dark scroll. Every section header
 * is a pair, the heading on the left and what it means on the right, so no
 * band leaves half the screen empty.
 *
 * Every picture here is a real mini component fed by the worked example in
 * `lib/marketing-examples.ts`, which is computed by the sender's own
 * functions. The people in it are invented and labelled as examples. The
 * mockups borrow the shapes people know from a professional network (a
 * profile card, a note, a message tray) in this product's colours, and never
 * its logo or its look.
 */

const SIGNUP = `${SITE.app}/signup`;

/** A number as a fraction of its cap, for a meter's fill. */
function fill(value: number, of: number): React.CSSProperties {
  return { ["--fill" as string]: String(Math.min(1, value / of)) };
}

/* -------------------------------------------------------------- 1. hero */

/** The home page's <title> and, split across two lines, its H1. */
export const HOME_TITLE = `${BRAND.name}: AI SDR that books meetings from LinkedIn for you`;

export function Hero() {
  return (
    <section className="hm-hero nx-dark">
      <NewYearNight place="home" greet />
      <div className="container hm-hero-grid">
        <div className="hm-hero-copy">
          <p className="hm-badge">
            <span className="hm-badge-dot" aria-hidden="true" />
            {TRIAL_DAYS}-day free trial. No card.
          </p>
          {/*
            The outcome first: what somebody gets, before how it is made safe.
            The H1 is the page's <title> word for word (owner rule,
            docs/seo/RULEBOOK.md), so both read HOME_TITLE. It is the page's
            largest paint and is never animated.
          */}
          <h1 className="hm-display">
            <span className="mk-line">{BRAND.name}: AI SDR that</span>{" "}
            <span className="mk-line">
              <span className="hm-grad-text">books meetings</span> from LinkedIn for you
            </span>
          </h1>
          <p className="hm-kicker">The AI SDR for LinkedIn, built around account safety.</p>
          <p className="hm-sub">
            Meet {BRAND.name}, your AI-powered sales development rep. {BRAND.name} finds your ideal prospects,
            starts a personal LinkedIn conversation with each one and nurtures it into qualified leads and sales
            opportunities, automatically, while you stay in control.
          </p>
          <p className="hm-fast">
            <NavIcon name="campaigns" className="mk-icon" />
            <span>
              <strong>A few guided steps, then one click to go live.</strong> Your first invitation goes out
              within seconds, inside your sending hours.
            </span>
          </p>
          <div className="hm-actions">
            <Link href={SIGNUP} className="btn large hm-btn-glow">
              Get started with {BRAND.name}
            </Link>
            <Link href="/how-it-works" className="btn large secondary hm-btn-glass">
              See how it works <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ul className="hm-proof">
            <li>
              <NavIcon name="check" className="mk-icon" />
              You approve every launch
            </li>
            <li>
              <NavIcon name="check" className="mk-icon" />
              Never contacts anyone twice
            </li>
            <li>
              <NavIcon name="check" className="mk-icon" />
              <span>
                <span className="mk-num">
                  {LINKEDIN_LIMITS.invitesPerDayStart} to {LINKEDIN_LIMITS.invitesPerDayMax}
                </span>{" "}
                invitations a day
              </span>
            </li>
          </ul>
        </div>

        <HeroScene />
      </div>
    </section>
  );
}

/**
 * Nora at work, as one layered scene: the person found (a profile card), the
 * note written for her with the words taken from her profile marked, the
 * account's day paced across working hours behind, her reply arriving in a
 * message tray, and the meeting it became. Every number is the sender's own
 * (the ramp's cap for the example day, the spread's real times, the note's
 * length against the real limit, a slot `findFreeSlots` offered); the person
 * is an invented example.
 */
function HeroScene() {
  const { startMin, endMin, minutes } = EXAMPLE_SPREAD;
  const span = endMin - startMin;
  const at = (minute: number) => `${(((minute - startMin) / span) * 100).toFixed(2)}%`;
  const next = minutes[EXAMPLE_SENT];
  const maya = HERO_NOTE.person;
  const meeting = BOOKED_SLOT ? meetingLines(BOOKED_SLOT) : null;

  return (
    <HeroStage label="Example: one person found, one note written for her, her reply and the meeting it became">
      {/* Back layer: the account's day. */}
      <div className="hm-card hm-card-day">
        <div className="hm-day-head">
          <p className="hm-card-title">Your day</p>
          <p className="hm-day-count mk-num">
            {EXAMPLE_SENT} of {EXAMPLE_DAY_CAP} sent
          </p>
        </div>
        <div className="hm-track" aria-hidden="true">
          {minutes.map((minute, index) => (
            <span
              key={minute}
              className={`hm-track-dot${index < EXAMPLE_SENT ? " is-sent" : ""}${index === EXAMPLE_SENT ? " is-next" : ""}`}
              style={{ left: at(minute) }}
            />
          ))}
          {next !== undefined ? <span className="hm-track-tick" style={{ left: at(next) }} /> : null}
        </div>
        <div className="hm-track-axis mk-num" aria-hidden="true">
          <span>{EXAMPLE_DAY.start}</span>
          <span>{EXAMPLE_DAY.end}</span>
        </div>
        <p className="hm-day-next">
          <NavIcon name="clock" className="mk-icon" />
          <span>
            Next invitation <strong className="mk-num">{EXAMPLE_NEXT}</strong>
          </span>
        </p>
      </div>

      {/* The person, as a profile card. */}
      <div className="hm-card hm-card-profile">
        <div className="hm-profile-cover" aria-hidden="true" />
        <Image
          src={maya.photo}
          alt={`Example prospect ${maya.name}`}
          width={64}
          height={64}
          priority
          className="hm-profile-photo"
        />
        <p className="hm-profile-name">{maya.name}</p>
        <p className="hm-profile-role">
          {maya.role}, {maya.company}
        </p>
        <span className="hm-connect" aria-hidden="true">
          <NavIcon name="invite" className="mk-icon" />
          Connect
        </span>
      </div>

      {/* Front and centre: the note written for her. */}
      <div className="hm-card hm-card-note">
        <p className="hm-card-label">
          <NavIcon name="posts" className="mk-icon" />
          Invitation note
        </p>
        <p className="hm-note-text">
          {HERO_NOTE.parts.map((part) =>
            part.from ? (
              <mark key={part.text} className="hm-mark" title={`From ${part.from}`}>
                {part.text}
                <span className="sr-only"> (from {part.from})</span>
              </mark>
            ) : (
              <span key={part.text}>{part.text}</span>
            ),
          )}
        </p>
        <div className="hm-note-foot">
          <span className="mk-num">
            {HERO_NOTE_TEXT.length} / {INVITE_NOTE_MAX_CHARS} characters
          </span>
          <span className="hm-ok">
            <NavIcon name="check" className="mk-icon" />
            Approved by you
          </span>
        </div>
      </div>

      {/* Her answer, in a message tray. */}
      <div className="hm-card hm-card-reply">
        <Image src={maya.photo} alt="" width={36} height={36} className="hm-reply-photo" />
        <div className="hm-reply-body">
          <p className="hm-reply-who">
            {maya.name} <span className="mk-num">{twelveHour(9, 41)}</span>
          </p>
          <p className="hm-reply-bubble">This is timely. Could we find half an hour next week?</p>
        </div>
      </div>

      {/* What it became. */}
      {meeting ? (
        <div className="hm-card hm-card-booked">
          <span className="hm-booked-icon" aria-hidden="true">
            <NavIcon name="meetings" className="mk-icon" />
          </span>
          <div>
            <p className="hm-booked-label">Meeting booked</p>
            <p className="hm-booked-day">{meeting.day}</p>
            <p className="hm-booked-time mk-num">{meeting.time}</p>
          </div>
        </div>
      ) : null}

      <p className="hm-card hm-card-chip">
        <NavIcon name="shield" className="mk-icon" />
        <span>
          Day {EXAMPLE_DAY_NUMBER} of warm-up <span aria-hidden="true">·</span>{" "}
          <span className="mk-num">{EXAMPLE_DAY_CAP}</span> a day
        </span>
      </p>
    </HeroStage>
  );
}

/* ------------------------------------------------------------ 2. the film */

/**
 * The introduction, straight after the hero and in the same dark room, so the
 * first thing below the promise is the product doing it. The transcript is
 * there for anybody who cannot listen, and it is closed until asked for.
 */
export function Intro() {
  return (
    <section className="hm-band hm-band-dark hm-intro nx-dark" id="video">
      <div className="container hm-stack hm-intro-stack">
        <header className="hm-head">
          <h2 className="hm-h2 hm-h2-mid">See {BRAND.name} work, from first search to booked call</h2>
          <p className="hm-lede">
            One campaign in under two minutes: who {BRAND.name} finds, what it writes, and where it stops to ask you.
          </p>
        </header>
        <IntroPlayer />
        <details className="hm-transcript">
          <summary>Read the transcript</summary>
          <div className="hm-transcript-body">
            {INTRO_TRANSCRIPT.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
}

/* ---------------------------------------------------- 3. three decisions */

const RAIL = [
  { icon: "profile", label: "Finds real people" },
  { icon: "posts", label: "Writes one note per person" },
  { icon: "campaigns", label: "Follows up" },
  { icon: "support", label: "Drafts every reply" },
  { icon: "meetings", label: "Books the call" },
] as const;

/** The photos on the strategy card: the kind of people it finds. */
const STRATEGY_FACES = [PEOPLE.daniel, PEOPLE.ingrid, PEOPLE.marco, PEOPLE.maya];

export function Decisions() {
  return (
    <section className="hm-band" id="decisions">
      <div className="container hm-stack">
        <Reveal>
          <header className="hm-head">
            <h2 className="hm-h2">
              <span className="mk-line">You make three decisions.</span>{" "}
              <span className="mk-line">{BRAND.name} does the rest.</span>
            </h2>
            <p className="hm-lede">
              Nothing is sent until you have approved who to reach, what they read, and the launch.
            </p>
          </header>
        </Reveal>

        <ol className="hm-decide">
          <Reveal as="li" delay={0}>
            <div className="hm-decide-card">
              <span className="hm-step" aria-hidden="true">1</span>
              <h3>Approve who to reach</h3>
              <div className="hm-decide-visual" aria-hidden="true">
                <div className="hm-strategy">
                  <div className="hm-strategy-top">
                    <span className="hm-strategy-icon">
                      <NavIcon name="strategies" className="mk-icon" />
                    </span>
                    <span>Owners of 5 to 40 person dental groups, US</span>
                  </div>
                  <span className="hm-faces">
                    {STRATEGY_FACES.map((person) => (
                      <Image key={person.name} src={person.photo} alt="" width={30} height={30} className="hm-face" />
                    ))}
                  </span>
                </div>
                <span className="hm-fakebtn">Approve</span>
              </div>
              <p className="hm-decide-note">{BRAND.name} drafts the strategies. Only you approve one.</p>
            </div>
          </Reveal>

          <Reveal as="li" delay={0.08}>
            <div className="hm-decide-card">
              <span className="hm-step" aria-hidden="true">2</span>
              <h3>Approve what they read</h3>
              <div className="hm-decide-visual" aria-hidden="true">
                <p className="hm-note-sample">
                  Hi Priya, saw you opened a <mark>second clinic</mark> in <mark>Austin</mark> this
                  spring. How are you handling recall across both?
                </p>
                <span className="hm-fakebtn">Approve</span>
              </div>
              <p className="hm-decide-note">
                You approve the opener and the offer, then choose: check each reply yourself, or let {BRAND.name}{" "}
                answer and book on its own.
              </p>
            </div>
          </Reveal>

          <Reveal as="li" delay={0.16}>
            <div className="hm-decide-card">
              <span className="hm-step" aria-hidden="true">3</span>
              <h3>One click to go live</h3>
              <div className="hm-decide-visual" aria-hidden="true">
                <dl className="hm-launch">
                  <div>
                    <dt>Sends</dt>
                    <dd>
                      {twelveHour(DEFAULT_WORKING_HOURS.start, 0)} to{" "}
                      {twelveHour(DEFAULT_WORKING_HOURS.end, 0)}, weekdays
                    </dd>
                  </div>
                  <div>
                    <dt>Starts at</dt>
                    <dd>{LINKEDIN_LIMITS.invitesPerDayStart} invitations a day</dd>
                  </div>
                  <div>
                    <dt>First invitation</dt>
                    <dd>Within seconds</dd>
                  </div>
                </dl>
                <span className="hm-fakebtn is-launch">Launch my first campaign</span>
              </div>
              <p className="hm-decide-note">
                Nothing sends until you press it. Then your first invitation goes within seconds, the rest are
                spread across your hours.
              </p>
            </div>
          </Reveal>
        </ol>

        <Reveal>
          <div className="hm-after">
            <p className="hm-after-label">After launch, {BRAND.name}:</p>
            <ol className="hm-rail" aria-label={`What ${BRAND.name} does after launch`}>
              {RAIL.map((item, index) => (
                <li key={item.label}>
                  <span className="hm-rail-icon">
                    <NavIcon name={item.icon} className="mk-icon" />
                  </span>
                  <span className="hm-rail-n mk-num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{item.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------ 2b. Sales Navigator */

/*
 * The search tier, said where somebody deciding "who to reach" will see it.
 * The rows are SEARCH_FILTERS, which a test holds to what the search really
 * applies, so this table cannot promise a filter the product drops.
 */
export function SalesNavigator() {
  return (
    <section className="hm-band nx-dark hm-band-dark" id="sales-navigator">
      <div className="container hm-split hm-split-stretch">
        <Reveal>
          <div className="hm-sn-copy">
            <span className="hm-eyebrow">Sales Navigator</span>
            <h2 className="hm-h2 hm-h2-mid">Have Sales Navigator? {BRAND.name} searches with it.</h2>
            <p className="hm-lede">
              Tick one box and every search runs on Sales Navigator: tighter lists, and fewer
              invitations spent on the wrong people. No Sales Navigator? {BRAND.name} still works
              on a regular LinkedIn account.
            </p>
            <ul className="hm-checks">
              <li>
                <NavIcon name="check" className="mk-icon" />
                <span>One tick in your settings. Nothing else to set up.</span>
              </li>
              <li>
                <NavIcon name="check" className="mk-icon" />
                <span>Without it, each campaign names the filters it could not apply, before you launch.</span>
              </li>
              <li>
                <NavIcon name="check" className="mk-icon" />
                <span>Premium or Sales Navigator also lifts LinkedIn&rsquo;s monthly limit on invitation notes.</span>
              </li>
              <li>
                <NavIcon name="check" className="mk-icon" />
                <span>Sales Navigator is sold by LinkedIn, not by us.</span>
              </li>
            </ul>
            <Link href="/guides/linkedin-prospecting-without-sales-navigator" className="mk-textlink small">
              Prospecting without Sales Navigator <span aria-hidden="true">→</span>
            </Link>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <figure className="hm-glass hm-sn-card">
            {/* Kept to one line: the table-scroll test looks for the <figure> just above. */}
            <figcaption className="hm-sn-caption"><span className="hm-window-dots" aria-hidden="true"><span /><span /><span /></span>What each search can filter on</figcaption>
            <table className="hm-sn-table">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">Filter</span>
                  </th>
                  <th scope="col">Regular LinkedIn</th>
                  <th scope="col" className="is-sn">
                    Sales Navigator
                  </th>
                </tr>
              </thead>
              <tbody>
                {SEARCH_FILTERS.map((filter) => (
                  <tr key={filter.label}>
                    <th scope="row">{filter.label}</th>
                    <td>
                      {filter.classic ? (
                        <>
                          <NavIcon name="check" className="hm-sn-yes" />
                          <span className="sr-only">Yes</span>
                        </>
                      ) : (
                        <span className="hm-sn-no">No</span>
                      )}
                    </td>
                    <td className="is-sn">
                      <NavIcon name="check" className="hm-sn-yes" />
                      <span className="sr-only">Yes</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------- 3. one note per person */

export function Notes() {
  return (
    <section className="hm-band" id="notes">
      <div className="container hm-stack">
        <Reveal>
          <header className="hm-head">
            <h2 className="hm-h2">One note per person, not one template for everyone.</h2>
            <p className="hm-lede">
              Each invitation is written from that person&rsquo;s own headline, role and company.
            </p>
          </header>
        </Reveal>

        <ul className="hm-notes">
          {EXAMPLE_NOTES.map(({ person, note, grounding }, index) => (
            <Reveal as="li" key={person.name} delay={index * 0.08}>
              <div className="hm-invite">
                <div className="hm-invite-cover" aria-hidden="true" />
                <div className="hm-invite-person">
                  <Image
                    src={person.photo}
                    alt={`Example prospect ${person.name}`}
                    width={72}
                    height={72}
                    className="hm-invite-photo"
                  />
                  <div>
                    <p className="hm-invite-name">{person.name}</p>
                    <p className="hm-invite-role">
                      {person.role}, {person.company}
                    </p>
                  </div>
                </div>
                <p className="hm-invite-note">{note}</p>
                <p className="hm-invite-ground">
                  <span>Written from:</span>
                  {grounding.map((field) => (
                    <span key={field} className="hm-chip">
                      {field}
                    </span>
                  ))}
                </p>
              </div>
            </Reveal>
          ))}
        </ul>

        <Reveal>
          <div className="hm-notes-foot">
            <ul className="hm-notes-facts">
              <li>
                <span className="hm-fact-icon">
                  <NavIcon name="posts" className="mk-icon" />
                </span>
                <span>Up to {INVITE_NOTE_MAX_CHARS} characters each</span>
              </li>
              <li>
                <span className="hm-fact-icon">
                  <NavIcon name="shield" className="mk-icon" />
                </span>
                <span>No link and no pitch in a connection request</span>
              </li>
              <li>
                <span className="hm-fact-icon">
                  <NavIcon name="profile" className="mk-icon" />
                </span>
                <span>You read the first ones before launch</span>
              </li>
              <li>
                <span className="hm-fact-icon">
                  <NavIcon name="clock" className="mk-icon" />
                </span>
                <span>
                  On a free LinkedIn account, notes on {FREE_NOTES_PER_MONTH} invitations a month, LinkedIn&rsquo;s
                  limit. After that invitations still go, without a note.
                </span>
              </li>
            </ul>
            <p className="hm-caption-wide">
              Example people. Your campaign shows its real notes on the review screen before launch.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------- 4. safety */

/** What a fully warmed account would send in a five-day week with no weekly cap. */
const UNCAPPED_WEEK = LINKEDIN_LIMITS.invitesPerDayMax * 5;

export function SafetyBento() {
  return (
    <section className="hm-band nx-dark hm-band-dark" id="safety">
      <div className="container hm-stack">
        <Reveal>
          <header className="hm-head">
            <h2 className="hm-h2">Built so your account is not the price.</h2>
            <p className="hm-lede">
              LinkedIn watches for bursts. {BRAND.name} ramps up from your first send and spreads each
              day across your working hours.
            </p>
          </header>
        </Reveal>

        <div className="hm-bento">
          <figure className="hm-glass hm-tile hm-tile-ramp">
            <figcaption className="hm-tile-head">
              <span className="hm-tile-icon">
                <NavIcon name="shield" className="mk-icon" />
              </span>
              <div>
                <h3 className="hm-tile-title">Warm-up from your first send</h3>
                <p className="hm-tile-sub">
                  {LINKEDIN_LIMITS.invitesPerDayStart} a day at first, up to {LINKEDIN_LIMITS.invitesPerDayMax} after{" "}
                  {WEEKS_TO_CEILING} weeks, never more than {LINKEDIN_LIMITS.invitesPerWeek} a week (about{" "}
                  {SUSTAINED_INVITES_PER_DAY} a working day)
                </p>
              </div>
            </figcaption>
            <RampChart />
            <Link href="/linkedin-automation-limits" className="mk-textlink small">
              How the LinkedIn limits work <span aria-hidden="true">→</span>
            </Link>
          </figure>

          <figure className="hm-glass hm-tile hm-tile-day">
            <figcaption className="hm-tile-head">
              <span className="hm-tile-icon">
                <NavIcon name="clock" className="mk-icon" />
              </span>
              <div>
                <h3 className="hm-tile-title">Spread across your day</h3>
                <p className="hm-tile-sub">
                  {EXAMPLE_DAY.times.length} invitations, {EXAMPLE_DAY.start} to {EXAMPLE_DAY.end}
                </p>
              </div>
            </figcaption>
            <ol className="hm-day">
              {EXAMPLE_DAY.times.map((time, index) => (
                <li key={time}>
                  <span className="mk-num">{time}</span>
                  <span className="hm-day-dot" aria-hidden="true" />
                  <span className="hm-day-what">Invitation {index + 1}</span>
                </li>
              ))}
            </ol>
          </figure>

          <div className="hm-tile hm-tile-never">
            <span className="hm-never-mark" aria-hidden="true">
              <NavIcon name="shield" className="mk-icon" />
            </span>
            <div>
              <h3 className="hm-tile-title">Never twice.</h3>
              <p>Once someone has been contacted, no campaign contacts them again.</p>
            </div>
          </div>

          <div className="hm-glass hm-tile hm-tile-week">
            <div className="hm-tile-head">
              <span className="hm-tile-icon">
                <NavIcon name="shield" className="mk-icon" />
              </span>
              <h3 className="hm-tile-title">Weekly ceiling</h3>
            </div>
            <p className="hm-big mk-num">{LINKEDIN_LIMITS.invitesPerWeek}</p>
            <div className="hm-meter">
              <div className="hm-meter-row">
                <span>Invitations a week</span>
                <span className="mk-num">
                  {LINKEDIN_LIMITS.invitesPerWeek} of a possible {UNCAPPED_WEEK}
                </span>
              </div>
              <span className="hm-meter-track" aria-hidden="true">
                <span className="hm-meter-fill" style={fill(LINKEDIN_LIMITS.invitesPerWeek, UNCAPPED_WEEK)} />
              </span>
            </div>
            <p className="hm-tile-sub">
              {LINKEDIN_LIMITS.invitesPerDayMax} a day for five days would be {UNCAPPED_WEEK}. The week
              stops at {LINKEDIN_LIMITS.invitesPerWeek}, shared by every campaign on the account.
            </p>
          </div>
        </div>

        <p className="hm-trust">
          <span>
            No customer logos yet, and no borrowed ones. We publish the limits we enforce and no
            results we have not measured.
          </span>{" "}
          <Link href="/about" className="mk-textlink small">
            Why we built it this way <span aria-hidden="true">→</span>
          </Link>
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------ 5. replies and meetings */

const FACTS = [
  {
    icon: "shield",
    title: "Opt-outs stop everything",
    body: "Somebody who asks to be removed is never written to again, checked against a fixed phrase list as well as by the model.",
  },
  {
    icon: "support",
    title: "Pricing and legal can wait for you",
    body: "By default those questions are held for you. Switch to autopilot and it answers from the facts you gave it.",
  },
  {
    icon: "meetings",
    title: "Times come from your calendar",
    body: `${BRAND.name} picks from the free slots your calendar gives it and never writes a time of its own.`,
  },
] as const;

export function Replies() {
  const meeting = BOOKED_SLOT ? meetingLines(BOOKED_SLOT) : null;
  const maya = PEOPLE.maya;

  return (
    <section className="hm-band" id="replies">
      <div className="container hm-split hm-split-replies">
        <div className="hm-replies-copy">
          <Reveal>
            <h2 className="hm-h2 hm-h2-mid">
              <span className="mk-line">Replies drafted for you.</span>{" "}
              <span className="mk-line">Meetings booked for you.</span>
            </h2>
          </Reveal>
          <ul className="hm-facts-list">
            {FACTS.map((fact, index) => (
              <Reveal as="li" key={fact.title} delay={index * 0.08}>
                <span className="hm-fact-icon">
                  <NavIcon name={fact.icon} className="mk-icon" />
                </span>
                <div>
                  <h3>{fact.title}</h3>
                  <p>{fact.body}</p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>

        <Reveal delay={0.1}>
          <div className="hm-tray">
            <div className="hm-tray-bar">
              <Image src={maya.photo} alt="" width={32} height={32} className="hm-tray-photo" />
              <div>
                <p className="hm-tray-name">{maya.name}</p>
                <p className="hm-tray-sub">
                  {maya.role}, {maya.company}
                </p>
              </div>
              <span className="hm-tray-tag" aria-hidden="true">
                Messaging
              </span>
            </div>

            <div className="hm-thread">
              <div className="hm-msg">
                <Image src={maya.photo} alt={`Example prospect ${maya.name}`} width={36} height={36} className="hm-msg-photo" />
                <div className="hm-msg-body">
                  <p className="hm-msg-who">
                    {maya.name} <span className="mk-num">{twelveHour(9, 41)}</span>
                  </p>
                  <p className="hm-bubble">This is timely. Could we find half an hour next week?</p>
                </div>
              </div>

              <div className="hm-msg is-mine">
                <span className="hm-msg-photo hm-msg-mark" aria-hidden="true">
                  <LogoMark size={24} />
                </span>
                <div className="hm-msg-body">
                  <p className="hm-msg-who">{BRAND.name}</p>
                  <div className="hm-draft">
                    <p className="hm-draft-label">
                      Drafted by {BRAND.name}. Sends when you approve, or by itself on autopilot.
                    </p>
                    <p>Glad it landed, Maya. Here are three times that work on my side ({SLOT_TZ_LABEL}):</p>
                    <ul className="hm-slots" aria-label="Times offered">
                      {EXAMPLE_SLOTS.map((slot) => (
                        <li key={slot} className={slot === BOOKED_SLOT ? "is-picked" : undefined}>
                          <span className="mk-num">{slotLabel(slot)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="hm-msg">
                <Image src={maya.photo} alt="" width={36} height={36} className="hm-msg-photo" />
                <div className="hm-msg-body">
                  <p className="hm-msg-who">{maya.name}</p>
                  <p className="hm-bubble">{BOOKED_DAY_NAME} works. Talk then.</p>
                </div>
              </div>
            </div>

            <div className="hm-meeting">
              <div className="hm-meeting-head">
                <span className="hm-booked-icon">
                  <NavIcon name="meetings" className="mk-icon" />
                </span>
                <span className="hm-meeting-cal">Your calendar</span>
                <span className="pill positive">Booked</span>
              </div>
              <p className="hm-meeting-title">Intro call with {maya.name}</p>
              {meeting ? (
                <ul className="hm-meeting-rows">
                  <li>
                    <NavIcon name="meetings" className="mk-icon" />
                    <span>{meeting.day}</span>
                  </li>
                  <li>
                    <NavIcon name="clock" className="mk-icon" />
                    <span className="mk-num">{meeting.time}</span>
                  </li>
                  <li>
                    <NavIcon name="profile" className="mk-icon" />
                    <span>
                      {maya.name}, {maya.company}
                    </span>
                  </li>
                  <li>
                    <NavIcon name="strategies" className="mk-icon" />
                    <span>Matched against a time that was offered</span>
                  </li>
                </ul>
              ) : null}
            </div>
            <p className="mk-caption">Example conversation.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/*
 * What runs between conversations, on both plans: the presence a prospect
 * sees when they look the sender up after an invitation, and the cleanup
 * that keeps LinkedIn accepting new invitations. Every number is the
 * product's own.
 */
const PRESENCE = [
  {
    icon: "view",
    title: "Likes and comments that are earned",
    body: `Up to ${LINKEDIN_LIMITS.reactionsPerDay} likes a day on recent posts from the people you are talking to, and a few short comments that respond to what they actually wrote. A comment never sells.`,
  },
  {
    icon: "posts",
    title: "Posts written for your buyers, every week",
    body: "How-tos, myths corrected, checklists and this week's real news in their industry, written for the people your strategies reach rather than about you.",
  },
  {
    icon: "pitch",
    title: "A designed graphic with every post",
    body: "Each picture is drawn from what the post says, in your brand colours. No stock photos, and no invented faces or text.",
  },
  {
    icon: "clock",
    title: "Scheduled and published for you",
    body: `Approve a post and it goes out on its own, one every ${POST_SPACING_DAYS} days, so your profile stays active without a content calendar.`,
  },
  {
    icon: "invite",
    title: "Old invitations withdrawn for you",
    body: `Invitations nobody answered are withdrawn after ${LINKEDIN_LIMITS.withdrawAfterDays} days, a few at a time in the evenings and at weekends, so LinkedIn keeps accepting new ones from your account.`,
  },
  {
    icon: "shield",
    title: "Yours to switch off",
    body: "Likes, comments, posts and cleanup each have their own switch, and all of them are on both plans.",
  },
] as const;

export function Presence() {
  return (
    <section className="hm-band nx-dark hm-band-dark" id="presence">
      <div className="container hm-stack">
        <Reveal>
          <header className="hm-head">
            <h2 className="hm-h2">
              <span className="mk-line">It keeps working</span>{" "}
              <span className="mk-line">between conversations.</span>
            </h2>
            <p className="hm-lede">
              When somebody looks you up after an invitation, they find an active profile, not a sales
              account. {BRAND.name} keeps it that way, and keeps your account healthy while it does.
            </p>
          </header>
        </Reveal>

        <div className="hm-presence">
          <Reveal>
            <PostMock />
          </Reveal>
          <ul className="hm-presence-grid">
            {PRESENCE.map((item, index) => (
              <Reveal as="li" key={item.title} delay={(index % 2) * 0.06 + Math.floor(index / 2) * 0.06}>
                <span className="hm-fact-icon">
                  <NavIcon name={item.icon} className="mk-icon" />
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/**
 * A drawing of a scheduled post in a feed: the author row, the post's lines
 * as placeholders (the words are the customer's, so none are invented here),
 * its drawn graphic, and the row of reactions. Decorative, and hidden from
 * assistive technology: everything it shows is said in the list beside it.
 */
function PostMock() {
  return (
    <figure className="hm-post" aria-hidden="true">
      <div className="hm-post-head">
        <span className="hm-post-avatar">
          <LogoMark size={26} />
        </span>
        <div className="hm-post-who">
          <span className="hm-skel is-name" />
          <span className="hm-skel is-meta" />
        </div>
        <span className="hm-post-tag">
          <NavIcon name="clock" className="mk-icon" />
          Scheduled
        </span>
      </div>
      <div className="hm-post-lines">
        <span className="hm-skel" />
        <span className="hm-skel" />
        <span className="hm-skel is-short" />
      </div>
      <div className="hm-post-graphic">
        <span className="hm-post-kicker">Checklist</span>
        <span className="hm-post-title">
          <span className="hm-skel is-title" />
          <span className="hm-skel is-title-short" />
        </span>
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className="hm-post-row">
            <span className="hm-post-n mk-num">{n}</span>
            <span className="hm-skel is-light" />
          </span>
        ))}
      </div>
      <div className="hm-post-actions">
        <span className="is-on">
          <NavIcon name="check" className="mk-icon" />
          Like
        </span>
        <span>
          <NavIcon name="support" className="mk-icon" />
          Comment
        </span>
        <span>
          <NavIcon name="posts" className="mk-icon" />
          Repost
        </span>
      </div>
    </figure>
  );
}

/* ------------------------------------------------------- the newest guides */

/**
 * The six newest guides, read from the registry. Crawlers come back to the
 * home page far more often than to the /guides hub (the hub had not been read
 * for two months on 29 Dec 2026, while the home page was read weekly), so a
 * new guide is one link from the page they do visit from the day it ships.
 */
export function LatestGuides() {
  return (
    <section className="hm-band hm-latest" id="guides">
      <div className="container hm-stack">
        <header className="hm-head">
          <h2 className="hm-h2 hm-h2-mid">New LinkedIn outreach guides</h2>
          <p className="hm-lede">
            Practical guides to finding, inviting and following up with people on LinkedIn. <Link href="/guides" className="mk-textlink">See all the guides</Link>.
          </p>
        </header>
        <ul className="hub-index">
          {latestGuides(6).map((page) => (
            <li key={page.path}>
              <Link href={page.path}>
                <strong>{page.title}</strong>
                <span>{page.description}</span>
                <span className="hub-index-arrow" aria-hidden="true">
                  &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
