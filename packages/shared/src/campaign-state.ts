/**
 * What a running campaign is actually doing, said the same way on every screen.
 *
 * `status = 'running'` is what the owner pressed, not what the loop does. The
 * 14 Dec 2026 audit found three kinds of "running" campaign that sent nobody
 * and said so to nobody:
 *
 * - a workspace whose trial had ended (the loop skips it for the plan, every
 *   tick, and the card read "Running" for a week);
 * - a list with nobody left: LinkedIn's answer was exhausted, the campaign had
 *   no strategy to search from, or a refill had found no one for days (New
 *   York Life sat six weeks like that);
 * - a list with people on it that never got a turn, because several campaigns
 *   share one account's allowance and the best performers go first (one
 *   account carried thirteen running campaigns).
 *
 * Pure, so the campaign cards, the campaign page and Needs you read one
 * answer (rule 50), and so it is tested without a database.
 */

/** Days with nobody left before a running campaign is called finished. */
export const FINISHED_AFTER_DAYS = 3;

/** Days without an invitation, with people queued, before the shared allowance is named. */
export const STARVED_AFTER_DAYS = 3;

const DAY_MS = 86_400_000;

export type CampaignRunState =
  /** Not running at all: draft, paused or archived. The stored status says it. */
  | "not_running"
  /** Running and able to send. */
  | "sending"
  /** Running, but the workspace's plan does not send (a trial that ended, a plan that ended). */
  | "waiting_for_plan"
  /** Running with nobody left to invite and no way to find more on its own. */
  | "finished"
  /** Running with people queued who are not getting a turn: other campaigns use the account's allowance. */
  | "sharing_allowance";

export interface CampaignRunFacts {
  status: string;
  /** May the workspace send (`entitlement.canSend`)? Null when it could not be read: nothing is said. */
  canSend: boolean | null;
  /** People still to invite (after do-not-contact, exclusions and already-contacted). */
  queued: number;
  /** LinkedIn's answer to the campaign's search has run out (`search_exhausted`). */
  searchExhausted: boolean;
  /** The campaign has a strategy to search from (`customer_profile_id`). Without one it can never refill. */
  hasStrategy: boolean;
  /** The newest invitation this campaign sent, if any. */
  lastInvitedAt: string | null;
  /** When the campaign first went live. */
  launchedAt: string | null;
  /** Other running campaigns sending from the same LinkedIn account. */
  otherRunningOnAccount: number;
  now?: Date;
}

/** The later of the campaign's last invitation and its launch: when it last did, or could have done, something. */
function lastMoved(facts: CampaignRunFacts): number | null {
  const stamps = [facts.lastInvitedAt, facts.launchedAt]
    .map((s) => (s ? Date.parse(s) : NaN))
    .filter((n) => Number.isFinite(n));
  return stamps.length ? Math.max(...stamps) : null;
}

export function campaignRunState(facts: CampaignRunFacts): CampaignRunState {
  if (facts.status !== "running") return "not_running";
  // The plan first: while it stops sending, every other explanation is about
  // a campaign that would not send anyway.
  if (facts.canSend === false) return "waiting_for_plan";
  const now = (facts.now ?? new Date()).getTime();
  const moved = lastMoved(facts);
  const quietFor = (days: number) => moved === null || now - moved >= days * DAY_MS;

  if (facts.queued <= 0) {
    // Nothing can refill it: the search is over, or there is no search.
    if (facts.searchExhausted || !facts.hasStrategy) return "finished";
    // Refill tops a list up within the day (rule 20). Days with nobody
    // queued means the search keeps finding nobody new.
    if (quietFor(FINISHED_AFTER_DAYS)) return "finished";
    return "sending";
  }
  if (facts.otherRunningOnAccount > 0 && quietFor(STARVED_AFTER_DAYS)) return "sharing_allowance";
  return "sending";
}

/** The status pill: never "Running" over a campaign that is not sending. */
export function campaignRunLabel(state: CampaignRunState, storedLabel: string): string {
  switch (state) {
    case "waiting_for_plan":
      return "Waiting for a plan";
    case "finished":
      return "Finished: nobody left";
    case "sharing_allowance":
      return "Waiting its turn";
    default:
      return storedLabel;
  }
}

/** One sentence for the card and the campaign page, or null when there is nothing to explain. */
export function campaignRunSentence(state: CampaignRunState, facts: Pick<CampaignRunFacts, "otherRunningOnAccount" | "searchExhausted" | "hasStrategy">): string | null {
  switch (state) {
    case "waiting_for_plan":
      return "Nothing goes out until a plan is chosen. Everybody queued stays queued.";
    case "finished":
      return !facts.hasStrategy
        ? "Nobody left to invite, and this campaign has no strategy to find more from. Pause it, or build a new one from a strategy."
        : facts.searchExhausted
          ? "Nobody left to invite: LinkedIn has no more people for this search. Pause it, or start a new campaign with a wider strategy."
          : `Nobody left to invite for ${FINISHED_AFTER_DAYS} days. Press Find more, or pause it.`;
    case "sharing_allowance": {
      const n = facts.otherRunningOnAccount;
      return `People are queued, but this account's daily allowance is going to your ${n} other running ${n === 1 ? "campaign" : "campaigns"} on it first, best acceptance first. Pause some to give this one a turn.`;
    }
    default:
      return null;
  }
}
