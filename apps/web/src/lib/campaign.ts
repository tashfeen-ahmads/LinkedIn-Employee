import {
  IDLE_RELEASE_TAGLINE,
  INVITE_NOTE_MAX_CHARS,
  LINKEDIN_LIMITS,
  matchExclusion,
  type ExclusionRule,
} from "@le/shared";

/**
 * What has to be true before a campaign may start sending.
 *
 * Pure, and separate from the page, because "Launch" is the one button in this
 * product that reaches strangers. Every reason it is refused is a sentence the
 * person reads, not a disabled button with no explanation.
 */
export interface LaunchState {
  connectionNote: string;
  steps: ReadonlyArray<{ message: string; delayDays: number }>;
  dailyInviteCap: number;
  prospectCount: number;
  /** People from the customer's own list whose profile is still to be opened (rule 82). Not in `prospectCount`. */
  openingProfiles?: number;
  /** The status of the LinkedIn account the campaign sends from, if connected. */
  accountStatus: string | null;
  /** The account was released after a fortnight unused (rule 63): say how to come back. */
  accountReleasedIdle?: boolean;
  /**
   * The personalised note on each queued prospect, null where there is none.
   *
   * Optional so a caller that has not read them yet still gets every other
   * check; a caller that has read them gets the one that matters most on a
   * list the agent wrote.
   */
  inviteNotes?: ReadonlyArray<string | null>;
  /**
   * The campaign has been launched before, so this is a resume. Its queue can
   * be empty while people who accepted are part-way through their follow-ups,
   * and refusing the resume would leave them stranded on a paused campaign.
   */
  resuming?: boolean;
  /**
   * Whether the workspace's plan sends (`entitlement.canSend`), and why not.
   * Absent or null when it could not be read: the worker waits on an
   * unreadable plan anyway, so the screen says nothing it cannot see (rule 17).
   */
  plan?: { canSend: boolean; reason: string } | null;
}

/**
 * The sentence Launch gives when the plan stops sending (audit 14 Dec 2026).
 *
 * A trial that had ended let its owner press Launch and read "running" while
 * every tick skipped the workspace for the plan. Each sentence starts with
 * `PLAN_BLOCKER_LEAD` so the screens can put the billing button beside it
 * (`isPlanBlocker`) without a second list of blockers.
 */
export const PLAN_BLOCKER_LEAD = "Nothing can send on your plan right now:";

export function planBlocker(reason: string): string {
  const why =
    reason === "trial_expired"
      ? "your free trial has ended."
      : reason === "subscription_canceled"
        ? "your plan has ended."
        : reason === "seat_limit_exceeded"
          ? "your team has more people than the plan covers."
          : "we could not confirm your plan.";
  return `${PLAN_BLOCKER_LEAD} ${why} Choose a plan in billing and this campaign can launch.`;
}

export function isPlanBlocker(blocker: string): boolean {
  return blocker.startsWith(PLAN_BLOCKER_LEAD);
}

/** Where a plan blocker sends somebody. */
export const BILLING_HREF = "/app/profile/billing";


/**
 * Why a launch is refused, as a code per blocker beside its sentence.
 *
 * The code is what `launch.blocked` records (rule 79): the sentence carries
 * counts written for the rep, and an event row holds codes and counts only
 * (rule 15). One definition, so the screen and the record never disagree
 * about what stopped a launch.
 */
export type LaunchBlockerCode =
  | "plan"
  | "no_people"
  | "profiles_opening"
  | "note_empty"
  | "note_too_long"
  | "personal_notes_too_long"
  | "no_steps"
  | "blank_step"
  | "account_released"
  | "no_account"
  | "account_not_active"
  | "cap_too_high"
  | "cap_zero";

export function launchBlockerList(state: LaunchState): Array<{ code: LaunchBlockerCode; text: string }> {
  const list: Array<{ code: LaunchBlockerCode; text: string }> = [];
  const blockers = { push: (code: LaunchBlockerCode, text: string) => list.push({ code, text }) };

  // First, because nothing else on the list matters while nothing can send.
  // A resume is refused too: "running" over a workspace the loop skips is the
  // screen this exists to stop.
  if (state.plan && !state.plan.canSend) blockers.push("plan", planBlocker(state.plan.reason));

  if (state.prospectCount === 0 && !state.resuming) {
    // Launched now, there would be nobody to read and nothing to send.
    if (state.openingProfiles) {
      blockers.push(
        "profiles_opening",
        "Nora is still opening the profiles of the people you added. You can launch once the first of them has been checked and has a note to read.",
      );
    } else blockers.push("no_people", "There is nobody on the list yet.");
  }

  const note = state.connectionNote.trim();
  if (!note) {
    blockers.push("note_empty", "The connection note is empty.");
  } else if (note.length > INVITE_NOTE_MAX_CHARS) {
    // The send path's own cap, imported rather than retyped. This read 300
    // while the send path drops anything over 200, so the review screen
    // passed notes that LinkedIn then refused outright — the whole invitation,
    // not the tail of it — or that went out as no note at all.
    blockers.push(
      "note_too_long",
      `The connection note is ${note.length} characters. LinkedIn allows ${INVITE_NOTE_MAX_CHARS}.`,
    );
  }

  /*
   * The notes written per person, held to the same cap as the template.
   *
   * Checking only the campaign's template passed a live draft on which 11 of
   * 18 personalised notes were over the limit. The send path does not send
   * those — LinkedIn refuses the whole invitation — so each one silently fell
   * back to the template: a list reviewed as personalised that would mostly
   * have gone out generic, which is the silent degradation rule 27 forbids.
   * Said here, with the count, so it is fixed (shortened by hand, or Rewrite
   * notes) before anybody presses Launch.
   */
  const overLength = (state.inviteNotes ?? []).filter(
    (personal) => (personal?.trim().length ?? 0) > INVITE_NOTE_MAX_CHARS,
  ).length;
  if (overLength > 0) {
    blockers.push(
      "personal_notes_too_long",
      `${overLength} personalised ${overLength === 1 ? "note is" : "notes are"} over LinkedIn's ${INVITE_NOTE_MAX_CHARS}-character limit, so ${overLength === 1 ? "it" : "they"} would go out as the campaign template instead. Shorten ${overLength === 1 ? "it" : "them"} or rewrite the notes.`,
    );
  }

  // No sequence at all is a campaign that invites people and then says
  // nothing to anybody who accepts — the one outcome it exists to produce.
  if (state.steps.length === 0) {
    blockers.push("no_steps", "This campaign has no follow-up messages, so nobody who accepts would hear from you.");
  }

  // A blank follow-up would send an empty message to someone who accepted.
  const blank = state.steps.findIndex((step) => !step.message.trim());
  if (blank !== -1) {
    blockers.push("blank_step", `Follow-up ${blank + 1} has no message.`);
  }

  if (state.accountStatus !== "active") {
    blockers.push(
      state.accountReleasedIdle ? "account_released" : state.accountStatus === null ? "no_account" : "account_not_active",
      state.accountReleasedIdle
        ? IDLE_RELEASE_TAGLINE
        : state.accountStatus === null
        ? "No LinkedIn account is connected to this campaign."
        : `The LinkedIn account for this campaign is ${state.accountStatus}.`,
    );
  }

  // The caps are product rules; a campaign may ask for less, never for more.
  if (state.dailyInviteCap > LINKEDIN_LIMITS.invitesPerDayMax) {
    blockers.push(
      "cap_too_high",
      `A daily cap of ${state.dailyInviteCap} is above the safe ceiling of ${LINKEDIN_LIMITS.invitesPerDayMax}.`,
    );
  }
  if (state.dailyInviteCap < 1) {
    blockers.push("cap_zero", "The daily cap is zero, so nothing would send.");
  }

  return list;
}

export function launchBlockers(state: LaunchState): string[] {
  return launchBlockerList(state).map((blocker) => blocker.text);
}

/**
 * How long the queue takes to work through at the campaign's own cap. Reps
 * consistently expect a list of 400 to go out this week; saying so up front is
 * cheaper than explaining it afterwards.
 */
export function daysToSendAll(prospectCount: number, dailyInviteCap: number): number | null {
  if (prospectCount === 0 || dailyInviteCap < 1) return null;
  return Math.ceil(prospectCount / dailyInviteCap);
}

/**
 * A queued row as the send path will judge it.
 *
 * `prospect` is the joined `prospects` row; only the fields the send path
 * reads before it sends an invitation are needed.
 */
export interface QueuedRow {
  invited_at?: string | null;
  prospect: {
    do_not_contact?: boolean | null;
    last_contacted_at?: string | null;
    company?: string | null;
    linkedin_url?: string | null;
  } | null;
}

/**
 * How many queued people will actually be invited, and how many the send path
 * will close instead.
 *
 * The pacing loop queues every `queued` row, and the send path then closes
 * three kinds without sending: somebody marked do not contact, somebody this
 * workspace has already contacted (rule 24), and somebody on the exclusion
 * list (rule 14). Counting them as "still to invite" promised invitations
 * that were never going to go out, and stretched the days estimate with them.
 * Judged with the same `matchExclusion` the send path calls, never a second
 * reading of it.
 */
export function actionableQueue(
  rows: ReadonlyArray<QueuedRow>,
  exclusions: ReadonlyArray<ExclusionRule>,
): { actionable: number; skipped: number } {
  let skipped = 0;
  for (const row of rows) {
    const p = row.prospect;
    const skip =
      Boolean(p?.do_not_contact) ||
      Boolean(!row.invited_at && p?.last_contacted_at) ||
      Boolean(
        p && matchExclusion(exclusions, { company: p.company ?? null, linkedinUrl: p.linkedin_url ?? null }),
      );
    if (skip) skipped += 1;
  }
  return { actionable: rows.length - skipped, skipped };
}

export const SKIPPED_AT_SEND_REASONS =
  "on your exclusion list, marked do not contact, or already contacted";

/**
 * How long the queue takes, in working days, at the pace the loop will keep.
 *
 * Two ceilings, not one. `perDay` is the campaign's cap or the account's ramp;
 * the rolling week (`LINKEDIN_LIMITS.invitesPerWeek`) is shared by everything
 * the account sends, and spread over the account's own working days it is the
 * lower of the two for any account past its first week of ramp: 35 a day five
 * days a week is 175, and the week stops at 100. An estimate at the daily cap
 * promised a list of 400 in twelve days that takes twenty.
 *
 * Other running campaigns on the same account draw on the same two
 * allowances. How the loop divides them depends on whose prospects come due
 * first, so the estimate does not guess a split; it says the count, and the
 * screen says the number is the best case.
 */
export function sendEstimate(input: {
  remaining: number;
  perDay: number;
  workingDaysPerWeek: number;
  otherRunningOnAccount?: number;
}): { days: number; perDay: number; weeklyLimited: boolean; shared: number } | null {
  if (input.remaining <= 0 || input.perDay < 1) return null;
  const workingDays = Math.min(7, Math.max(1, Math.floor(input.workingDaysPerWeek) || 5));
  const weeklyPerDay = Math.floor(LINKEDIN_LIMITS.invitesPerWeek / workingDays);
  const pace = Math.max(1, Math.min(input.perDay, weeklyPerDay));
  return {
    days: Math.ceil(input.remaining / pace),
    perDay: pace,
    weeklyLimited: weeklyPerDay < input.perDay,
    shared: Math.max(0, input.otherRunningOnAccount ?? 0),
  };
}
