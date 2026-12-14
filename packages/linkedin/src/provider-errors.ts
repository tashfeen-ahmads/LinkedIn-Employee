import { BRAND } from "@le/shared";

/**
 * What a provider refusal actually means: try this person again later, or never.
 *
 * Every provider error used to mean the same thing — `failProspect`, status
 * `failed`, `next_action_at` null, the person gone from the campaign for good.
 * That is right for "this member cannot be invited" and catastrophically wrong
 * for what LinkedIn actually says most of the time, which is:
 *
 *     422 cannot_resend_yet — You have reached a temporary provider limit.
 *     Please try again later.
 *
 * Seven real prospects were burned on that sentence in twenty-five minutes on
 * a single morning, each one recorded as a permanent failure on an error whose
 * own words are "please try again later". The rep reads seven failures and
 * concludes the list was bad. The list was fine; the account was throttled.
 *
 * So the classification is deliberately conservative in one direction: a
 * refusal we do not recognise is treated as **permanent**. Retrying an unknown
 * error against LinkedIn for ever is how an account gets restricted, and a
 * restricted account is the one failure this product cannot come back from.
 * Adding a slug here is a small, reviewable change; guessing is not.
 */

/** Try again later, and how long to leave the account alone meanwhile. */
export interface RetryLater {
  kind: "retry_later";
  /** How long invitations should stop. */
  cooldownMs: number;
  /**
   * Who the refusal is actually about.
   *
   * `account` is LinkedIn slowing this account down, and everything queued on
   * it has to wait. `prospect` is LinkedIn saying something about one person —
   * "an invitation has already been sent recently to this recipient" — and
   * pausing the whole account on it is a misreading that stops twenty-five
   * other invitations over one.
   *
   * That is not hypothetical: one `already_invited_recently` put a live
   * account into a twenty-four hour account-wide hold, and nobody else on the
   * list could be written to.
   */
  scope: "account" | "prospect";
  /** Plain words for the screen, not the raw provider string. */
  summary: string;
}

/** This person, or this action, is not going to work. Stop asking. */
export interface Permanent {
  kind: "permanent";
}

export type ProviderErrorKind = RetryLater | Permanent;

const HOUR = 60 * 60_000;

/**
 * How long to stop inviting after each kind of throttle.
 *
 * Long on purpose. A rejected invitation is not free: it is a request LinkedIn
 * logs against an account it has already decided to slow down, and the reflex
 * to "retry in five minutes" is what turns a temporary limit into a permanent
 * restriction. Hours, not minutes.
 */
const COOLDOWNS = {
  /** The account-wide invitation throttle. The common one, and the worst to rush. */
  providerLimit: 6 * HOUR,
  /** This specific person was invited recently; the account itself is fine. */
  recentlyInvited: 24 * HOUR,
  /** An explicit rate limit or a 429. */
  rateLimited: 2 * HOUR,
} as const;

/** Never wait longer than this, however many times running LinkedIn refuses. */
const MAX_COOLDOWN_MS = 72 * HOUR;

/**
 * The wait after the nth consecutive account-wide refusal.
 *
 * Doubling, because a flat cooldown is right once and wrong for ever after.
 * An account LinkedIn keeps refusing was probed again every six hours with no
 * end — a constant knock on a door that has been shut, which is how a
 * temporary limit becomes a permanent restriction. Six hours, twelve,
 * twenty-four, forty-eight, then capped at three days.
 *
 * Capped rather than unbounded, and it never stops probing altogether: a
 * throttle that has lifted has to be discovered somehow, and repair must never
 * wait for somebody to find a button. The knocking gets quieter; it does not
 * stop.
 *
 * `streak` is the number of refusals *before* this one, so the first refusal
 * of a run passes 0 and gets the base cooldown unchanged. That keeps the
 * common case — one throttle, one wait — exactly as it was.
 */
export function backOff(baseMs: number, streak: number): number {
  const safe = Number.isFinite(streak) && streak > 0 ? Math.floor(streak) : 0;
  // Bounded before the shift, because 1 << 31 is negative and a negative
  // cooldown is a hold that has already expired — the opposite of the rule.
  const doublings = Math.min(safe, 8);
  return Math.min(baseMs * 2 ** doublings, MAX_COOLDOWN_MS);
}

/**
 * Matched on the provider's own error slugs first, its prose second.
 *
 * The slug (`errors/cannot_resend_yet`) is the stable half and the sentence is
 * the half that gets reworded, so the slug is checked first and the prose is
 * the fallback for a slug Unipile has not documented. Both are lowercased
 * because neither is a contract.
 */
const RETRYABLE: ReadonlyArray<{
  match: RegExp;
  cooldownMs: number;
  scope: "account" | "prospect";
  summary: string;
}> = [
  {
    // "You have reached a temporary provider limit. Please try again later."
    match: /errors\/cannot_resend_yet|temporary provider limit/,
    cooldownMs: COOLDOWNS.providerLimit,
    scope: "account",
    summary: "LinkedIn is temporarily refusing invitations from this account",
  },
  {
    // "An invitation has already been sent recently to this recipient."
    //
    // About the recipient, not the account. Everyone else on the list can
    // still be written to, and holding them over this is how one awkward row
    // silences a campaign.
    match: /errors\/already_invited_recently|already been sent recently/,
    cooldownMs: COOLDOWNS.recentlyInvited,
    scope: "prospect",
    summary: "LinkedIn says this person was invited recently",
  },
  {
    match: /errors\/rate_limit|too many requests|\b429\b/,
    cooldownMs: COOLDOWNS.rateLimited,
    scope: "account",
    summary: "LinkedIn rate-limited this account",
  },
  {
    // Unipile's transport gave out rather than LinkedIn refusing. Nothing was
    // decided about this person, so deciding "failed" on their behalf is the
    // one reading that is certainly wrong.
    match: /\b(502|503|504)\b|gateway timeout|service unavailable|socket hang up|etimedout|econnreset/,
    cooldownMs: 15 * 60_000,
    scope: "account",
    summary: "The provider did not answer",
  },
];

/**
 * Reads a provider error and says whether the prospect gets another go.
 *
 * `undefined` and an empty string are permanent: a failure that said nothing
 * about itself is not evidence that retrying is safe.
 */
export function classifyProviderError(error: string | null | undefined): ProviderErrorKind {
  if (!error) return { kind: "permanent" };
  const text = error.toLowerCase();
  for (const rule of RETRYABLE) {
    if (rule.match.test(text)) {
      return {
        kind: "retry_later",
        cooldownMs: rule.cooldownMs,
        scope: rule.scope,
        summary: rule.summary,
      };
    }
  }
  return { kind: "permanent" };
}

/**
 * What the rep is told while an account is held back.
 *
 * "7 failed" reads as seven bad prospects and a list that did not work. It was
 * neither: the people are real, the campaign is fine, and LinkedIn is asking
 * for time. The sentence has to say that, because the rep's next move depends
 * on which it is.
 */
export function describeCooldown(summary: string, until: Date, waiting: number): string {
  const people = waiting === 1 ? "1 person is" : `${waiting} people are`;
  return `${summary}. ${people} waiting and will be invited automatically after ${until.toISOString()}. Nothing is lost.`;
}

/**
 * Could this refusal be LinkedIn's monthly limit on invitation notes?
 *
 * A free account that has used its notes for the month is refused with the
 * same words as a real invitation throttle ("temporary provider limit"), so the
 * text alone cannot tell them apart. The send path does: it asks once more
 * without the note. Accepted, it was the note; refused again, it is the
 * account. Explicit wording about notes or personalised invitations is matched
 * too, in case the provider ever says so plainly.
 */
/**
 * The account itself is disconnected at the provider: nothing about this
 * person, and nothing a retry of this person fixes.
 *
 * Read as a refusal of the person, twenty-four invitations on one account were
 * marked failed in a row, for good, in the three hours before the nightly
 * health check noticed the account was gone. Those people had never been
 * contacted; they were waiting for an account, not refused by LinkedIn.
 */
export function accountDisconnected(error: string | null | undefined): boolean {
  if (!error) return false;
  return /errors\/disconnected_account|disconnected account|appears to be disconnected/i.test(error);
}

/**
 * LinkedIn will never take an invitation to this person from this account,
 * and says why: they only accept invitations from people who know their email
 * address, or they cannot be reached at all. That is a fact about the person,
 * not a fault, so they are left out of the campaign with a reason in words
 * rather than marked failed, which reads as something broken and was raised
 * to the operator as a warning. Null when the refusal is anything else.
 */
export function recipientUnavailable(error: string | null | undefined): string | null {
  if (!error) return null;
  const text = error.toLowerCase();
  if (/requires the user'?s email|email address (is )?required/.test(text)) {
    return "LinkedIn only lets people who know this person's email address invite them, so they were left out";
  }
  if (/recipient cannot be reached|errors\/recipient_cannot_be_reached/.test(text)) {
    return "LinkedIn says this person cannot be reached, so they were left out";
  }
  return null;
}

/**
 * LinkedIn will not take any reply in this conversation, from anybody.
 *
 * Sponsored messages, InMail adverts and LinkedIn's own promotional threads
 * arrive in the inbox like any other message and cannot be answered: the
 * provider refuses with `422 errors/invalid_message`, `422
 * unprocessable_entity` or `403 resource_access_restricted`. Read as an
 * ordinary failure, each refusal put the thread back in the inbox as "reply
 * to write", so the rep wrote again: 23 of 32 replies reps typed in three
 * weeks failed this way, and one New York Life thread was tried fifteen
 * times (audit 14 Dec 2026). Matched only on the reply path, where every
 * request is a message into a chat that already exists.
 *
 * A 403 here is about the thread and never the account: it used to be read
 * as LinkedIn restricting the whole account (`toActionError`).
 */
export function threadRefusesReplies(error: string | null | undefined): boolean {
  if (!error) return false;
  return /errors\/invalid_message|\binvalid_message\b|resource_access_restricted|unprocessable_entity|read[- _]only (chat|conversation|thread)/i.test(
    error,
  );
}

/** Why a conversation cannot be answered on LinkedIn, in the words the inbox shows (rule 54). */
export const UNREPLYABLE_THREAD =
  "LinkedIn does not allow replies in this conversation. It is a sponsored message, an InMail advert or a LinkedIn notice, so nothing typed here can be delivered. Mark it handled to take it off your list.";

/**
 * What the inbox says when a reply could not be delivered, never the raw
 * provider text, which names our supplier and a route (rule 54). The raw
 * text still goes to the `reply.failed` event for whoever investigates.
 */
export function describeReplyRefusal(error: string | null | undefined): string {
  if (threadRefusesReplies(error)) return UNREPLYABLE_THREAD;
  switch (refusalKind(error)) {
    case "sign_in":
      return "The reply could not be sent: LinkedIn needs you to sign in again. Reconnect your LinkedIn account on your profile, then send it again.";
    case "restricted":
      return "The reply could not be sent: LinkedIn has restricted this account. Open LinkedIn to see what it asks for.";
    case "provider_down":
      return "The reply could not be sent: LinkedIn could not be reached. Send it again in a few minutes.";
    default:
      return "The reply could not be sent: LinkedIn refused it. Answer this person on LinkedIn itself, or mark it handled.";
  }
}

export function mightBeNoteQuota(error: string | null | undefined): boolean {
  if (!error) return false;
  return /errors\/cannot_resend_yet|temporary provider limit|personali[sz]ed (invitation|message|note)|invitation note|custom (message|note)/.test(
    error.toLowerCase(),
  );
}

/** What kind of refusal this was, for the words a person reads. */
export type RefusalKind =
  | "note_quota"
  | "invitation_limit"
  | "recipient"
  | "rate_limit"
  | "provider_down"
  | "note_too_long"
  | "plan_missing"
  | "restricted"
  | "sign_in"
  | "search_limit"
  | "unknown";

/**
 * Ordered most specific first. Matched on lowercased text, because neither the
 * slugs nor the prose are a contract. Read-only: what is retried and for how
 * long is still `classifyProviderError`, and this never changes it.
 */
const KINDS: ReadonlyArray<{ kind: RefusalKind; match: RegExp }> = [
  { kind: "note_quota", match: /personali[sz]ed (invitation|message|note)|invitation note|custom (message|note)|note limit/ },
  { kind: "note_too_long", match: /errors\/too_many_characters|too many characters/ },
  { kind: "recipient", match: /errors\/already_invited_recently|already been sent recently/ },
  { kind: "invitation_limit", match: /errors\/cannot_resend_yet|temporary provider limit|weekly (invitation )?limit|too many invitations|invitation limit/ },
  { kind: "search_limit", match: /commercial use limit|search limit|monthly search|errors\/limit_exceeded/ },
  { kind: "plan_missing", match: /feature_not_subscribed|not subscribed|requires? (a )?(premium|sales navigator)/ },
  { kind: "sign_in", match: /errors\/(disconnected_account|invalid_credentials|expired_credentials)|disconnected|reconnect|credentials|unauthori[sz]ed|\b401\b|account not found/ },
  { kind: "restricted", match: /restricted|errors\/account_restricted|\b403\b|forbidden/ },
  { kind: "rate_limit", match: /errors\/rate_limit|too many requests|\b429\b/ },
  { kind: "provider_down", match: /\b(502|503|504)\b|gateway timeout|service unavailable|socket hang up|etimedout|econnreset/ },
];

export function refusalKind(error: string | null | undefined): RefusalKind {
  if (!error) return "unknown";
  const text = error.toLowerCase();
  for (const rule of KINDS) if (rule.match.test(text)) return rule.kind;
  return "unknown";
}

/**
 * A refusal in a customer's words, with what happens next.
 *
 * The raw text names our supplier and an HTTP route (rule 54) and answers the
 * wrong question: a person reading it wants to know whether they did
 * something wrong, whether it fixes itself, and when. `until` is the hold's
 * end when there is one; without it the sentence does not invent a time.
 */
export function describeRefusal(
  error: string | null | undefined,
  options: { until?: Date | null; timezone?: string } = {},
): { kind: RefusalKind; title: string; detail: string } {
  const kind = refusalKind(error);
  const when = options.until && options.until.getTime() > Date.now() ? ` ${BRAND.name} tries again after ${formatWhen(options.until, options.timezone)}.` : "";
  switch (kind) {
    case "note_quota":
      return {
        kind,
        title: "This month's invitation notes are used",
        detail: "A free LinkedIn account can add a note to only a few invitations a month. Invitations keep going out without a note until next month.",
      };
    case "note_too_long":
      return { kind, title: "The note was too long", detail: "LinkedIn refuses a note over 200 characters. Shorten it on the campaign and this person is tried again." };
    case "recipient":
      return {
        kind,
        title: "LinkedIn says this person was invited recently",
        detail: `This is about this person only; everybody else on the list carries on.${when}`,
      };
    case "invitation_limit":
      return {
        kind,
        title: "LinkedIn is holding back invitations from this account",
        detail: `Nothing is lost: everyone waiting is invited automatically once LinkedIn accepts invitations again. On a free account this can also mean the month's notes are used, and ${BRAND.name} then sends without a note.${when}`,
      };
    case "rate_limit":
      return { kind, title: "LinkedIn asked this account to slow down", detail: `Sending pauses and resumes on its own.${when}` };
    case "provider_down":
      return { kind, title: "LinkedIn could not be reached", detail: `Nothing was sent and nothing is lost. It is tried again shortly.${when}` };
    case "search_limit":
      return {
        kind,
        title: "LinkedIn's monthly search limit was reached",
        detail: "A free LinkedIn account can run only so many searches a month. Finding more people resumes next month, or straight away with Premium or Sales Navigator.",
      };
    case "plan_missing":
      return {
        kind,
        title: "This needs a LinkedIn plan the account does not have",
        detail: "Check the LinkedIn plan on your profile. If Sales Navigator is turned on there, the account has to have it.",
      };
    case "sign_in":
      return { kind, title: "LinkedIn needs you to sign in again", detail: "Reconnect your LinkedIn account on your profile. Nothing is sent until you do." };
    case "restricted":
      return {
        kind,
        title: "LinkedIn has restricted this account",
        detail: "Sending is paused. Open LinkedIn to see what it asks for, then reconnect on your profile.",
      };
    default:
      return { kind, title: "LinkedIn refused this", detail: "This person is not retried automatically. If it keeps happening, tell us from Support." };
  }
}

function formatWhen(date: Date, timezone?: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
      timeZone: timezone || "UTC",
      timeZoneName: "short",
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

/**
 * A row's reason as a person should read it.
 *
 * Our own reasons (the exclusion list, do not contact, already contacted,
 * removed during review) are already sentences and pass through. LinkedIn's
 * refusals arrive as our supplier's raw text with a route and a status code
 * (rule 54), so they are translated.
 */
export function plainReason(reason: string, options: { until?: Date | null; timezone?: string } = {}): string {
  const fromProvider = refusalKind(reason) !== "unknown" || /errors\/|\b[45]\d\d\b|unipile/i.test(reason);
  if (!fromProvider) return reason;
  const said = describeRefusal(reason, options);
  return `${said.title}. ${said.detail}`;
}
