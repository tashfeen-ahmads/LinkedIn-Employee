/**
 * An idle LinkedIn account is handed back, and the rep is told how to return.
 *
 * Every connected account is paid for every month whether it sends or not, so
 * an account that has done nothing for a fortnight is released: disconnected
 * at the provider and marked here (rule 63). Reconnecting is the ordinary
 * Connect button, and every screen that would otherwise say "disconnected"
 * says why and what to press instead, because a rep who comes back to a dead
 * account with no explanation reads it as the product breaking.
 */
export const IDLE_RELEASE_DAYS = 14;

/**
 * `status_detail` on a released row. The marker the screens read, so it is
 * one definition: two spellings of it and the banner falls back to the
 * generic sentence.
 */
export const IDLE_RELEASE_DETAIL = `Disconnected after ${IDLE_RELEASE_DAYS} days with no running campaign and no activity. Reconnect it to start campaigns again.`;

/** What the rep reads, in their words, wherever the account is shown. */
export const IDLE_RELEASE_TAGLINE = `Your LinkedIn account was disconnected after ${IDLE_RELEASE_DAYS} days without a running campaign. Please reconnect it on your Profile (Settings) to start your campaigns.`;

export function isIdleReleased(account: { status?: string | null; status_detail?: string | null } | null | undefined): boolean {
  return account?.status === "disconnected" && account.status_detail === IDLE_RELEASE_DETAIL;
}

/**
 * An account LinkedIn signed out, left signed out this long, is handed back
 * the same way: the provider bills a signed-out account exactly like a
 * working one, and nothing can be sent from it until the rep signs in again,
 * which is the ordinary Connect button either way.
 */
export const SIGNED_OUT_RELEASE_DAYS = 3;

/** `status_detail` on such a row, written for the rep: the profile shows it as it is. */
export const SIGNED_OUT_RELEASE_DETAIL = `LinkedIn signed this account out and it was not reconnected for ${SIGNED_OUT_RELEASE_DAYS} days, so it was disconnected. Press Connect LinkedIn to sign in again; your campaigns carry on from where they stopped.`;

/** Released by this product for either reason: the rep's to-do, never a fault of ours. */
/** Said on the rep's screens after an operator disconnected the account at their request. */
export const REQUESTED_RELEASE_DETAIL =
  "Disconnected at your request. Nora no longer reads or sends anything on this LinkedIn account. Press Connect LinkedIn if you want it back.";

export function isReleasedByUs(account: { status?: string | null; status_detail?: string | null } | null | undefined): boolean {
  return (
    isIdleReleased(account) ||
    (account?.status === "disconnected" &&
      (account.status_detail === SIGNED_OUT_RELEASE_DETAIL || account.status_detail === REQUESTED_RELEASE_DETAIL))
  );
}

export interface IdleActivity {
  /** Campaigns on this account with status `running`. */
  runningCampaigns: number;
  connectedAt: string | null;
  lastActionAt: string | null;
  /** The newest create, update or launch of any campaign on this account. */
  lastCampaignTouch: string | null;
  /** The newest message in any conversation on this account. */
  lastMessageAt: string | null;
  /** The rep's newest sign-in or session refresh. Undefined when it could not be read. */
  lastSeenAt: string | null | undefined;
  /**
   * The workspace has launched a campaign at some point. False keeps the
   * account for `SETUP_GRACE_DAYS` from connecting; undefined (a read that
   * failed) keeps it, as every unread signal does (rule 17).
   */
  everLaunched: boolean | undefined;
  /**
   * When the rep was last warned that this account is about to be released
   * (`linkedin.account.idle_warned`), or null if never. A warning older than
   * the newest signal belongs to an earlier quiet stretch and does not count.
   */
  warnedAt: string | null | undefined;
}

/**
 * A workspace that has never launched is still setting up, and is not
 * released until this long after its account connected. Fourteen days was
 * shorter than some setups take: 21 drafts stood built and never launched on
 * 16 Dec 2026, and releasing the account under them sent each owner back to
 * the LinkedIn step to start again (rule 79).
 */
export const SETUP_GRACE_DAYS = 30;

/** The rep is told this long before any idle release, and nothing is released sooner after telling them. */
export const IDLE_WARNING_DAYS = 3;

const DAY_MS = 86_400_000;

/** The newest activity signal, -Infinity when none ever happened, null when one cannot be read. */
function latestSignal(activity: IdleActivity): number | null {
  let latest = Number.NEGATIVE_INFINITY;
  for (const at of [
    activity.connectedAt,
    activity.lastActionAt,
    activity.lastCampaignTouch,
    activity.lastMessageAt,
    activity.lastSeenAt,
  ]) {
    if (!at) continue;
    const t = Date.parse(at);
    // An unreadable date is read as activity, never as idleness.
    if (!Number.isFinite(t)) return null;
    latest = Math.max(latest, t);
  }
  return latest;
}

/**
 * The moment this account becomes idle enough to release, in ms, or null
 * when it never will on what is known now: a running campaign, a signal that
 * could not be read, or not knowing whether the workspace ever launched.
 *
 * Every signal must be `IDLE_RELEASE_DAYS` old, and a workspace that has
 * never launched gets `SETUP_GRACE_DAYS` from connecting on top. Pure.
 */
export function idleReleaseDueAt(activity: IdleActivity): number | null {
  if (activity.runningCampaigns > 0) return null;
  if (activity.lastSeenAt === undefined) return null;
  if (activity.everLaunched === undefined) return null;
  const latest = latestSignal(activity);
  if (latest === null) return null;
  let due = latest + IDLE_RELEASE_DAYS * DAY_MS;
  if (!activity.everLaunched) {
    const connected = activity.connectedAt ? Date.parse(activity.connectedAt) : Number.NaN;
    if (Number.isFinite(connected)) due = Math.max(due, connected + SETUP_GRACE_DAYS * DAY_MS);
  }
  return due;
}

/** A warning about this quiet stretch: given after its newest signal. */
function warnedThisStretch(activity: IdleActivity): number | null {
  if (!activity.warnedAt) return null;
  const warned = Date.parse(activity.warnedAt);
  const latest = latestSignal(activity);
  if (!Number.isFinite(warned) || latest === null) return null;
  return warned > latest ? warned : null;
}

/**
 * Whether the rep should be told now that this account is about to be
 * released: inside `IDLE_WARNING_DAYS` of the release (or past it, for an
 * account that went quiet before the warning existed) and not yet told about
 * this quiet stretch. Pure.
 */
export function idleWarningDue(activity: IdleActivity, now: Date): boolean {
  const due = idleReleaseDueAt(activity);
  if (due === null) return false;
  if (now.getTime() < due - IDLE_WARNING_DAYS * DAY_MS) return false;
  return warnedThisStretch(activity) === null;
}

/**
 * Whether an account has been idle long enough to release.
 *
 * Pure, and every signal must be old: a running campaign, a send, a reply, a
 * campaign being built, a connection made or the rep signing in within the
 * window each keep it. A signal that could not be read keeps it too — an
 * account released because a lookup failed is a rep's live conversations cut
 * off for nothing (rule 17). A workspace that never launched is kept for
 * `SETUP_GRACE_DAYS` from connecting, and nothing is released until the rep
 * was warned about this quiet stretch at least `IDLE_WARNING_DAYS` ago
 * (rule 79).
 */
export function isIdleForRelease(activity: IdleActivity, now: Date): boolean {
  const due = idleReleaseDueAt(activity);
  if (due === null || now.getTime() <= due) return false;
  const warned = warnedThisStretch(activity);
  return warned !== null && warned <= now.getTime() - IDLE_WARNING_DAYS * DAY_MS;
}
