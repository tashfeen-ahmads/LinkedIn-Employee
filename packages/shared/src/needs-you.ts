import { IDLE_RELEASE_TAGLINE } from "./idle-release.js";
import { LINKEDIN_LIMITS } from "./constants.js";
import { AUTO_SEND_WAIT_HOURS } from "./auto-send.js";
/**
 * What needs a person, as one ordered list.
 *
 * This is the question a rep arrives with, and until now the product answered
 * it in five places and nowhere. The overview opened with a next-step card, a
 * strategy panel, a six-item checklist, a row of counters and a table — five
 * sections of equal weight — and the answer to "what is stopped until I do
 * something" was distributed across all of them plus the sidebar's single dot.
 * Everything below was already in the database. Nobody had ever assembled it
 * into a list.
 *
 * Pure for the reason `report.ts` is: three callers read it — the overview, the
 * nav's count, and the weekly email later — and if each assembled its own
 * version they would disagree about how many things need you, with the rep
 * believing whichever they happened to look at. That is rule 32's whole
 * argument, applied to the thing the nav counts.
 *
 * Four rules, each of them a mistake made somewhere else in this product.
 *
 * A blocker comes first. A held reply matters and it matters less than nobody
 * being able to send the answer: while the sending loop is down or the LinkedIn
 * account is disconnected, every other row is a job that cannot complete. Rule
 * 21 is explicit that a dead loop outranks every gentler explanation.
 *
 * Nothing is hidden. Rule 32 lets a disconnected account silence every other
 * *mark*, because a sidebar with six dots has no dots — but this is a to-do
 * list, and dropping work from a to-do list because other work exists is how
 * something waits a fortnight. It is ordered, not filtered.
 *
 * Zero items is the good day and has to look like one. Not an empty state
 * apologising: a sentence. A dashboard that looks broken when everything is
 * fine teaches people to stop opening it.
 *
 * And every row names what happens if nobody does it. "1 strategy needs review"
 * is a chore; "nothing is searched for until one is approved" is a reason.
 */

/** The stable name of a thing that can be waiting. Used by tests and the nav. */
/**
 * What the webhook endpoint recorded about the last delivery, read once.
 *
 * Two screens ask this question — the operator console, and the facts behind
 * the overview — and they were asking it with two copies of the same
 * expression, which is the shape a rule takes just before the copies drift
 * and whichever one somebody happens to be looking at becomes the truth.
 *
 * Only a **refusal** counts. A delivery that verified and an endpoint nobody
 * has ever called are both "nothing to do here", and reporting the second as
 * a fault would put a permanent red row on every workspace whose first
 * campaign has not had a reply yet — rule 46's "never called reports
 * `waiting`, never `ok`", read from the other side.
 *
 * The two refusals are never merged, because they are two different people
 * doing two different things: **no header at all** is the webhook configured
 * without a signing secret, and **a header that does not verify** is the
 * wrong secret on one side. Telling somebody to re-copy a secret that was
 * already correct is its own wasted afternoon.
 */
export type WebhookRefusal = "no_signature" | "bad_signature" | null;

export function readWebhookRefusal(detail: unknown): WebhookRefusal {
  if (!detail || typeof detail !== "object") return null;
  const beat = detail as { ok?: unknown; hadSignature?: unknown };
  // `ok !== false` rather than "`ok` is falsy": the column is jsonb, so a row
  // whose detail never carried `ok` reads as unknown — and unknown is not a
  // refusal. Inventing one is the mirror of rule 17's disease: reporting a
  // fault because we could not look.
  if (beat.ok !== false) return null;
  return beat.hadSignature ? "bad_signature" : "no_signature";
}

/**
 * A refusal that still stands.
 *
 * The delivery beat keeps the last refusal for ever, so a webhook that was
 * fixed by re-registering it kept reporting "deliveries are being refused" on
 * the operator console for days afterwards — a fault that no longer existed,
 * on the screen meant to be trusted. A successful registration stamped after
 * the refusal is the repair, and the refusal stops counting from then on.
 */
export function standingWebhookRefusal(
  delivery: { detail: unknown; beat_at: string } | null | undefined,
  registration: { detail: unknown; beat_at: string } | null | undefined,
): WebhookRefusal {
  const refusal = readWebhookRefusal(delivery?.detail ?? null);
  if (!refusal || !delivery) return refusal;
  const registered = registration?.detail as { ok?: unknown } | null | undefined;
  const repaired =
    registered?.ok === true && Date.parse(registration!.beat_at) > Date.parse(delivery.beat_at);
  return repaired ? null : refusal;
}

export type NeedsYouKind =
  | "loop_stalled"
  | "linkedin_disconnected"
  | "webhook_refused"
  | "held_reply"
  | "held_booking"
  | "pitch_unapproved"
  | "hook_unapproved"
  | "strategy_unapproved"
  | "meeting_hours_unset"
  | "calendar_failing"
  | "campaign_unlaunched"
  | "thin_notes"
  | "cta_missing"
  | "setup_unfinished"
  | "posts_unapproved"
  | "plan_needed"
  | "invite_backlog"
  | "campaign_finished"
  | "campaign_sharing"
  | "warm_replies_waiting"
  | "learned_unconfirmed";

export interface NeedsYouItem {
  kind: NeedsYouKind;
  /** The row's sentence, already counted and plural-correct. */
  title: string;
  /** What happens if nobody does it. Never a restatement of the title. */
  why: string;
  href: string;
  /** The button. A verb, and the same verb the destination screen uses. */
  action: string;
  /**
   * `blocker` is the class of thing that stops every other row completing, and
   * it is the only tone that may sort above a held conversation.
   */
  tone: "blocker" | "warning";
  /** How many. One row per kind, never one row per instance. */
  count: number;
}

export interface NeedsYouFacts {
  /** The pacing loop has not stamped recently (rule 21). */
  loopStalled: boolean;
  /** A LinkedIn account exists and is active. */
  linkedInConnected: boolean;
  /** The rep's account was released after a fortnight unused (rule 63), so the row says why and how to return. */
  linkedInReleasedIdle?: boolean;
  /**
   * The last webhook delivery was refused, and why (rule 46).
   *
   * Surfaced here rather than left on `/app/system`, because repair must never
   * depend on somebody finding a screen (rule 8) — and this is the failure
   * least likely to send anybody looking. Everything appears to work: campaigns
   * send, invitations are accepted, and the replies simply never arrive, so the
   * funnel reads a plausible zero and the product looks like it is running.
   *
   * `no_signature` and `bad_signature` are two different people doing two
   * different things, so they are never merged: one is the webhook configured
   * without a secret, the other is the wrong secret on one side, and telling
   * somebody to re-copy a secret that is already correct is its own wasted
   * afternoon.
   */
  webhookRefused: WebhookRefusal;
  /** Conversations held right now for a reply, and for a manual booking. */
  heldReplies: number;
  heldBookings: number;
  /**
   * An approved pitch or opener is missing while a campaign step needs one.
   *
   * Counted as a blocker rather than a chore, because rule 40 makes the pitch
   * the entire body of the message: a follow-up with no approved pitch is
   * **held**, its schedule untouched, and there is no second chance at a first
   * follow-up. The hold is correct and it was invisible — nothing on any screen
   * said a real conversation was stopped waiting for somebody to read one line.
   */
  heldForCopy: number;
  /** Written by an agent, never approved. Nothing is sent from these. */
  pitchesUnapproved: number;
  hooksUnapproved: number;
  /** Strategies the Strategy Agent wrote that nobody has approved (rule 9). */
  strategiesUnapproved: number;
  /** Strategies already approved: with one, the rest are more options, not a stop. */
  strategiesApproved: number;
  /**
   * A running campaign asks for a meeting and the rep who owns it has neither
   * saved when they can be booked nor given their own scheduling link, so the
   * agent offers default hours. Optional so older callers read as false.
   */
  meetingHoursUnset?: boolean;
  /**
   * The owner of a running meeting campaign connected Google or Outlook and
   * the connection has stopped working, so no time is offered to anybody on
   * it until it is reconnected (rule 76). Optional so older callers read as false.
   */
  calendarFailing?: boolean;
  /** Drafts with somebody queued on them, never launched: a list ready to go (rule 79). */
  campaignsUnlaunched: number;
  /**
   * Campaigns whose queued notes fell back to the template (no personal note
   * at all), or whose notes cite nothing about the person (rules 16 and 27).
   * Accounts whose free notes are spent this month are left out: their
   * invitations go without any note, so the note is not what anybody reads.
   */
  campaignsWithThinNotes: number;
  /**
   * How many of those have not launched yet. A draft is not sending anything,
   * so the row must not say it is. Optional so older callers read as none.
   */
  campaignsWithThinNotesDraft?: number;
  /** Campaigns whose copy carries {{cta_link}} with no destination (rule 29). */
  campaignsMissingCta: number;
  /** Nothing in the workspace has launched yet (rule 65). */
  setupUnfinished?: boolean;
  /**
   * Posts written for the reader's own profile that nobody has read yet
   * (rule 69). The weekly writer adds them unasked, so without a row here a
   * week's posts would wait on a page nobody had a reason to open.
   */
  postsWaiting?: number;
  /**
   * The plan stops sending (a trial that ended, a plan that ended), or a trial
   * ends within three days. Null or absent says nothing: the plan could not be
   * read, or there is nothing to say.
   */
  plan?: {
    stopped: boolean;
    trialDaysLeft: number | null;
    /** Choosing a plan now charges at once (inside the trial's last 49 hours). */
    chargesNow?: boolean;
  } | null;
  /**
   * The largest pile of unanswered invitations LinkedIn holds for an account
   * here, whether LinkedIn is refusing that account's invitations right now,
   * and whether the owner has let Nora clear the old ones. Null when it could
   * not be read.
   */
  inviteBacklog?: { pending: number; held: boolean; cleanupOn: boolean } | null;
  /**
   * Running campaigns with nobody left to invite and nothing able to find more
   * on its own (`campaignRunState` = `finished`). They read "running" for
   * weeks while sending nobody (audit 14 Dec 2026). Optional: absent is none.
   */
  campaignsFinished?: number;
  /**
   * Running campaigns with people queued that get no turn, because other
   * campaigns on the same account spend its allowance first.
   */
  campaignsSharing?: number;
  /**
   * Replies to somebody interested or asking that have waited longer than
   * `WARM_WAIT_NUDGE_HOURS` for approval, on a workspace whose plan answers on
   * its own and where auto-send is off. Null or absent says nothing: the read
   * failed, auto-send is on, or the plan holds every reply anyway.
   */
  warmRepliesWaiting?: number | null;
  /**
   * Nora read the business (site, company page, the rep's own profile) and
   * nobody has confirmed what it found, so every writer still works from the
   * one-line offer (rules 74 and 80). Optional: absent is nothing to check.
   */
  learnedUnconfirmed?: boolean;
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

const isare = (n: number) => (n === 1 ? "is" : "are");

/**
 * The list, ordered by what is most expensive to leave undone.
 *
 * Blockers, then the warm leads going cold, then the work that has not started.
 * Within a tone the order is fixed rather than by count: a list that reorders
 * itself as numbers move is a list somebody has to read from the top every
 * time.
 */
export function needsYou(facts: NeedsYouFacts): NeedsYouItem[] {
  const items: NeedsYouItem[] = [];

  /*
   * The deployment first, because every row below it is a job that cannot
   * finish. A campaign launched into a dead worker and a campaign correctly
   * waiting out its gap are the same screen, and the first live launch was
   * spent on that question.
   */
  if (facts.loopStalled) {
    items.push({
      kind: "loop_stalled",
      title: "Nothing is being sent: the sending loop is not running.",
      why: "This is on our side, not your campaigns. Nothing goes out until it is running again.",
      href: "/app/system",
      action: "Open the system check",
      tone: "blocker",
      count: 1,
    });
  }

  // A plan that stops sending is a blocker like a disconnected account: every
  // row below it is work that cannot go out until it is chosen.
  if (facts.plan?.stopped) {
    items.push({
      kind: "plan_needed",
      title: "Your campaigns are paused until you choose a plan.",
      why: "Nothing has been deleted. Choosing a plan starts sending again where it stopped.",
      href: "/app/profile/billing",
      action: "Choose a plan",
      tone: "blocker",
      count: 1,
    });
  }

  if (!facts.linkedInConnected) {
    items.push({
      kind: "linkedin_disconnected",
      title: facts.linkedInReleasedIdle
        ? "Please reconnect your LinkedIn account to start your campaigns."
        : "Your LinkedIn account is not connected.",
      why: facts.linkedInReleasedIdle
        ? IDLE_RELEASE_TAGLINE
        : "Nora sends everything through it, so nothing goes out until you reconnect.",
      href: "/app/profile/linkedin",
      action: "Reconnect LinkedIn",
      tone: "blocker",
      count: 1,
    });
  }

  /*
   * A pile of unanswered invitations LinkedIn is holding for the account.
   *
   * LinkedIn counts every invitation the rep ever sent, not only Nora's, and
   * refuses new ones from an account carrying a large backlog. On 30 October
   * four of five sending accounts were refused all day under piles of 150 to
   * 258, and the only thing that clears one is withdrawing the old
   * invitations, which for the ones sent outside Nora is the owner's choice.
   * So the row appears only while that choice is still open: once cleanup is
   * on there is nothing left for anybody to do, and a row with nothing to do
   * does not belong on this list.
   */
  const backlog = facts.inviteBacklog;
  if (backlog && !backlog.cleanupOn && backlog.pending >= LINKEDIN_LIMITS.pendingInvitesWarn) {
    items.push({
      kind: "invite_backlog",
      title: backlog.held
        ? `LinkedIn has paused new invitations from your account. It is holding ${backlog.pending} that nobody answered.`
        : `LinkedIn is holding ${backlog.pending} invitations from your account that nobody answered.`,
      why: `A pile this size is one of the main reasons LinkedIn stops taking new invitations. Turn on cleanup and Nora withdraws the ones over ${LINKEDIN_LIMITS.withdrawOutsideAfterDays} days old, in the evenings and at weekends, never while you are sending.`,
      href: "/app/profile/activity#cleanup",
      action: "Turn on cleanup",
      tone: "warning",
      count: backlog.pending,
    });
  }

  /*
   * Deliveries being refused is deliberately NOT a row here.
   *
   * It used to be, written carefully in the customer's own words — "replies
   * are not reaching your inbox" — with "tell us" as its action, because
   * naming a webhook and a signing secret on a business owner's dashboard was
   * worse (rule 54). But the action was still the give-away: the only thing
   * the reader could do was report a fault to the people who already have the
   * telemetry. That is not a to-do, it is us asking the customer to notice our
   * plumbing for us, in the one list that is supposed to mean "these are the
   * things only you can do".
   *
   * So it belongs to the operator, and `facts.webhookRefused` is still
   * gathered and still tells the two refusals apart — `/admin` renders it, and
   * `/app/system` keeps it behind the platform-admin flag. Removing it from
   * this list is only safe because somebody else is looking; a fault nobody
   * can see is rule 8's disease, and moving it without a home would be worse
   * than leaving it here.
   */

  /*
   * A conversation stopped mid-flow, which is the most expensive row here.
   *
   * A prospect who asked "how much is it?" on a Friday and is never answered is
   * not a conversation being handled carefully, it is a warm lead lost — and the
   * funnel then reads 0% for a reason no screen explains.
   */
  if (facts.heldReplies > 0) {
    items.push({
      kind: "held_reply",
      title: `${plural(facts.heldReplies, "reply", "replies")} ${isare(facts.heldReplies)} waiting for you.`,
      why: "Each has a reply ready. Read it and press Send before the lead goes cold.",
      href: "/app/inbox",
      action: "Open the inbox",
      tone: "warning",
      count: facts.heldReplies,
    });
  }

  /*
   * The same warm replies, and the one switch that stops the next ones
   * waiting (audit 14 Dec 2026). Auto-send after four hours shipped on 11 Dec
   * and was on in none of 18 workspaces three days later, while 64 replies to
   * warm leads sat in approval. Offered here, where the backlog is, rather
   * than on a Profile tab. It never changes what counts as a clean reply
   * (rule 5): only a draft whose one hold was approval qualifies.
   */
  if ((facts.warmRepliesWaiting ?? 0) > 0) {
    const n = facts.warmRepliesWaiting!;
    items.push({
      kind: "warm_replies_waiting",
      title: `${plural(n, "reply", "replies")} to interested people ${n === 1 ? "has" : "have"} waited over a day for you.`,
      why: `Turn on auto-send and a clear reply to somebody interested or asking goes out ${AUTO_SEND_WAIT_HOURS} hours after it starts waiting, unless you send, edit or dismiss it first. Anything held for another reason still waits for you.`,
      href: "/app/inbox#auto-send",
      action: "Turn on auto-send",
      tone: "warning",
      count: n,
    });
  }

  if (facts.heldBookings > 0) {
    items.push({
      kind: "held_booking",
      title: `${plural(facts.heldBookings, "meeting")} ${isare(facts.heldBookings)} waiting to be put in a diary.`,
      why: "Somebody agreed to a time. Put it in your calendar to confirm it. Replying does not clear this.",
      href: "/app/inbox?stage=waiting",
      action: "Open the inbox",
      tone: "warning",
      count: facts.heldBookings,
    });
  }

  /*
   * A follow-up held for want of an approved line.
   *
   * Rule 40 holds the message rather than failing it, and leaves its schedule
   * untouched, because approving a pitch is the whole of what it takes to send
   * it. That is right and it was silent: a real accepted connection sat waiting
   * on somebody reading ninety characters, and no screen said so.
   *
   * There is no equivalent for the opener, deliberately. A missing approved
   * opener holds nothing — the invite writer falls back to the strategy's own
   * and then to the campaign template (rule 40), so a field for it would be a
   * number wired to zero, which is how a setting comes to exist and mean
   * nothing.
   */
  if (facts.heldForCopy > 0) {
    items.push({
      kind: "pitch_unapproved",
      title: `${plural(facts.heldForCopy, "conversation")} ${isare(facts.heldForCopy)} waiting for you to approve your offer.`,
      why: "Their follow-up is your offer, and it has not been approved yet. Approve it and they go out on time.",
      href: "/app/agents",
      action: "Read and approve the offer",
      tone: "blocker",
      count: facts.heldForCopy,
    });
  } else if (facts.pitchesUnapproved > 0) {
    items.push({
      kind: "pitch_unapproved",
      title: `${plural(facts.pitchesUnapproved, "offer")} ${isare(facts.pitchesUnapproved)} written and waiting for you.`,
      why: "Nora wrote them but only you can approve them. Until then, Nora explains what you do from your business profile instead.",
      href: "/app/agents",
      action: "Review the offers",
      tone: "warning",
      count: facts.pitchesUnapproved,
    });
  }

  if (facts.hooksUnapproved > 0) {
    items.push({
      kind: "hook_unapproved",
      title: `${plural(facts.hooksUnapproved, "opener")} ${isare(facts.hooksUnapproved)} written and waiting for you.`,
      why: "Nora uses approved openers in invitations. Until you approve one, invitations use the campaign's standard line.",
      href: "/app/agents",
      action: "Review the openers",
      tone: "warning",
      count: facts.hooksUnapproved,
    });
  }

  /*
   * Notes that read as personalised and are not.
   *
   * Above the unlaunched campaign deliberately: this is a campaign that will
   * launch and send the wrong thing, which is worse than one that has not
   * launched at all.
   */
  if (facts.campaignsWithThinNotes > 0) {
    // A draft sends nothing, so it is never "sending" (only a launched one is).
    const total = facts.campaignsWithThinNotes;
    const drafts = Math.max(0, Math.min(facts.campaignsWithThinNotesDraft ?? 0, total));
    const sending = total - drafts;
    const have = total === 1 ? "has" : "have";
    items.push({
      kind: "thin_notes",
      title:
        sending === total
          ? `${plural(total, "campaign")} ${isare(total)} sending notes that are not personalised.`
          : sending === 0
            ? `${plural(total, "campaign")} ${have} notes ready that are not personalised.`
            : `${plural(total, "campaign")} ${have} notes that are not personalised, ${sending} of them already sending.`,
      why:
        sending === 0
          ? "Nora writes these within the hour. Any it cannot write get the campaign's standard line, so look them over before you launch."
          : "Those people would get a standard line, not a note written for them. Nora can rewrite them before they are invited.",
      href: "/app/campaigns",
      action: "Review the notes",
      tone: "warning",
      count: facts.campaignsWithThinNotes,
    });
  }

  if (facts.campaignsMissingCta > 0) {
    items.push({
      kind: "cta_missing",
      title: `${plural(facts.campaignsMissingCta, "campaign")} ${isare(facts.campaignsMissingCta)} asking people to click a link that is not set.`,
      why: "Their messages ask people to click a link that is not set, so those messages wait until you add it.",
      href: "/app/cta",
      action: "Add the link",
      tone: "warning",
      count: facts.campaignsMissingCta,
    });
  }

  /*
   * Meetings offered on hours nobody chose.
   *
   * The agent offers only times from the rep's availability (rule 6), and with
   * none saved it falls back to nine to five on weekdays. Booked inside the
   * defaults is a prospect turning up at a time the rep never said they were
   * free, so it is said, with the place to set them.
   */
  if (facts.meetingHoursUnset) {
    items.push({
      kind: "meeting_hours_unset",
      title: "Prospects are offered meeting times on default hours.",
      why: "Until you say when you take calls, the agent offers 9 to 5 on weekdays, 30 minutes each, in your timezone. Connecting your calendar too keeps it off the times you are already busy.",
      href: "/app/meetings?tab=availability",
      action: "Set your meeting hours",
      tone: "warning",
      count: 1,
    });
  }

  /*
   * A connected calendar that stopped working (rule 76). Nothing is offered
   * from it rather than offering a week it can no longer see, which is the
   * safe failure and a silent one: a prospect who says yes hears no times.
   */
  if (facts.calendarFailing) {
    items.push({
      kind: "calendar_failing",
      title: "Your calendar connection stopped working.",
      why: "Nora cannot see when you are busy, so it offers prospects no times until you connect it again.",
      href: "/app/profile/integrations",
      action: "Connect it again",
      tone: "warning",
      count: 1,
    });
  }

  /*
   * Only while none is approved, because that is when it stops anything.
   *
   * Sage writes three to five and onboarding asks for one. Shown after that,
   * every workspace finished setup into "strategies are waiting for you" with
   * a reason — nothing is searched for until one is approved — that had
   * stopped being true. The rest are on the strategy page, as more people to
   * go after when somebody wants them.
   */
  if (facts.strategiesUnapproved > 0 && facts.strategiesApproved === 0) {
    items.push({
      kind: "strategy_unapproved",
      title: `${plural(facts.strategiesUnapproved, "strategy", "strategies")} ${isare(facts.strategiesUnapproved)} written and waiting for you.`,
      why: "Nora finds nobody until you approve one. Pick people who would buy from you, not people who do what you do.",
      href: "/app/strategy",
      action: "Read and approve",
      tone: "warning",
      count: facts.strategiesUnapproved,
    });
  }

  /*
   * What Nora read about the business, waiting for a yes (rule 80). Until it
   * is confirmed no message uses it, and on 16 Dec 2026 nobody in production
   * had confirmed one, so every note fell back to the one-line offer.
   */
  if (facts.learnedUnconfirmed) {
    items.push({
      kind: "learned_unconfirmed",
      title: "Check what Nora learned about your business.",
      why: "Your messages use only what you confirm. Until then Nora describes you in one line.",
      href: LEARNED_CONFIRM_HREF,
      action: "Check it",
      tone: "warning",
      count: 1,
    });
  }

  /*
   * Setup put off. The app opens before launching for somebody whose search
   * failed or who wants to look around first (rule 65), and the steps left are
   * still the only way anything is ever sent. Said once, here, so the way back
   * is never a screen somebody has to remember.
   */
  if (facts.setupUnfinished && facts.campaignsUnlaunched === 0) {
    items.push({
      kind: "setup_unfinished",
      title: "Setup is not finished.",
      why: "Nobody is invited until your first campaign is launched. The steps you have done are saved.",
      href: "/onboarding",
      action: "Finish setup",
      tone: "warning",
      count: 1,
    });
  }

  /*
   * Lists with people on them that nobody launched (rule 79). 21 sat built,
   * noted and queued on 16 Dec 2026, most of them the second or third
   * strategy somebody approved in setup, whose launch step showed only one.
   */
  if (facts.campaignsUnlaunched > 0) {
    const n = facts.campaignsUnlaunched;
    items.push({
      kind: "campaign_unlaunched",
      title: `${n === 1 ? "1 list is" : `${n} lists are`} ready but not launched.`,
      why: "The people are found and each has a note. Nobody is invited until you launch.",
      href: "/app/campaigns",
      action: "Launch",
      tone: "warning",
      count: facts.campaignsUnlaunched,
    });
  }

  if (!facts.plan?.stopped && facts.plan?.trialDaysLeft !== null && facts.plan?.trialDaysLeft !== undefined && facts.plan.trialDaysLeft <= 3) {
    const left = facts.plan.trialDaysLeft;
    items.push({
      kind: "plan_needed",
      title: left === 0 ? "Your free trial ends today." : `Your free trial ends in ${plural(left, "day")}.`,
      why: facts.plan.chargesNow
        ? "Choose a plan now and your campaigns carry on without a gap. This close to the end, billing starts the day you choose."
        : "Choose a plan now and your campaigns carry on without a gap. You are not charged until the trial ends.",
      href: "/app/profile/billing",
      action: "Choose a plan",
      tone: "warning",
      count: 1,
    });
  }

  /*
   * Running and sending nobody. Not while the plan stops sending: then every
   * campaign is waiting for the plan, and the plan row above already says so.
   */
  const finished = facts.plan?.stopped ? 0 : (facts.campaignsFinished ?? 0);
  if (finished > 0) {
    items.push({
      kind: "campaign_finished",
      title: `${plural(finished, "running campaign")} ${finished === 1 ? "has" : "have"} nobody left to invite.`,
      why: "They say running and send nothing. Press Find more on each to grow the list, or pause the ones that are done.",
      href: "/app/campaigns",
      action: "Find more or pause",
      tone: "warning",
      count: finished,
    });
  }
  const sharing = facts.plan?.stopped ? 0 : (facts.campaignsSharing ?? 0);
  if (sharing > 0) {
    items.push({
      kind: "campaign_sharing",
      title: `${plural(sharing, "campaign")} ${isare(sharing)} waiting for a turn on a shared LinkedIn account.`,
      why: "One account has one daily allowance, and the campaigns on it with the best acceptance go first. Pause the ones you care about least.",
      href: "/app/campaigns",
      action: "Choose what to pause",
      tone: "warning",
      count: sharing,
    });
  }

  // Last: a post waiting stops no conversation, and nothing goes on the
  // profile until it is approved.
  if ((facts.postsWaiting ?? 0) > 0) {
    const n = facts.postsWaiting!;
    items.push({
      kind: "posts_unapproved",
      title: `${plural(n, "post")} for your profile ${isare(n)} written and waiting for you.`,
      why: "Useful posts for the people you reach, with a picture each. Nothing goes on your profile until you approve it.",
      href: "/app/profile/activity/posts",
      action: "Read the posts",
      tone: "warning",
      count: n,
    });
  }

  return items;
}

/*
 * There is no `needsYouCount`, deliberately.
 *
 * The plan called for the nav to carry "how many things need you", and writing
 * it made the argument against it: the nav already has exactly one number, the
 * Inbox badge, and a second badge reading 8 beside it reading 3 invites
 * arithmetic nobody wants to do — which is rule 32's point about marks applied
 * to counts. The two answer different questions and neither sums with the
 * other.
 *
 * `items.length` is one expression at the one call site that wants it. A
 * function wrapping it, exported and tested, would have been a thing that
 * exists and changes nothing.
 */

/** The sentence for a day with nothing on the list. Never the word "None". */
/** Where learned facts are confirmed once the app is open (Profile, Company). */
export const LEARNED_CONFIRM_HREF = "/app/profile/company#website-research";

export const NOTHING_NEEDS_YOU = "Nothing needs your attention. Here is what your agent did.";
