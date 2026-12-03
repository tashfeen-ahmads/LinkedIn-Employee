import type { Db } from "@le/db";
import type { AccountHealth, ConnectedAccount, LinkedInProvider } from "@le/linkedin";
// The limiter's view of an account moved into @le/linkedin, beside the limiter
// itself, once a screen needed the same answer the pacing loop gets. Re-exported
// so every existing caller keeps its import.
export { ACCOUNT_USAGE_COLUMNS, parseWorkingHours, toUsage, type AccountRecord } from "@le/linkedin";
import { ACCOUNT_USAGE_COLUMNS as USAGE_COLUMNS, rollCounters, type AccountRecord } from "@le/linkedin";
import { accountPausedEmail } from "@le/email";
import type { EmailProvider } from "@le/email";
import { recordEvent } from "./context.js";
import { recordBeat } from "./heartbeat.js";
import { trySend } from "./email.js";

/** Where the provider's unmatched account list is left for an operator. */
export const OBSERVED_ACCOUNTS_BEAT = "accounts:observed";

/**
 * What the provider actually holds, written down when none of it can be bound.
 *
 * An account connected in the provider's own dashboard carries no reference to
 * the rep who owns it — its `name` is the LinkedIn profile's display name — so
 * nothing can bind it, and rule 8 is right to refuse to guess. But the refusal
 * then had nowhere to land: the ids were passed to `console.error`, on a host
 * the person fixing it cannot reach, and only the *shape* of each reference
 * came back to the browser. So the one fact needed to repair the row by hand —
 * which id the provider is actually offering — existed, was looked at, and was
 * thrown away on every run. That is rule 8's own complaint one turn further
 * on: repair must not depend on somebody finding a button, and it must not
 * depend on somebody reading a log either.
 *
 * It goes to a heartbeat rather than to `events`, and that is deliberate.
 * `worker_heartbeats` carries no `workspace_id` and no customer screen renders
 * it, which is what keeps rule 17 intact: a list of every account the provider
 * holds must never be reported to one workspace, because the other entries are
 * somebody else's. An operator reads it; a customer never sees it.
 */
export async function recordObservedAccounts(
  db: Db,
  input: { wanted: string; accounts: ConnectedAccount[] },
): Promise<void> {
  await recordBeat(db, OBSERVED_ACCOUNTS_BEAT, {
    at: new Date().toISOString(),
    wanted: input.wanted,
    found: input.accounts.length,
    accounts: input.accounts.map((a) => ({
      providerAccountId: a.providerAccountId,
      reference: a.reference,
      displayName: a.displayName ?? null,
      memberId: a.memberId ?? null,
      status: a.status,
    })),
  });
}

/**
 * Increment the counters that the rate limiter reads. Done after a successful
 * action so a provider failure does not consume a rep's daily allowance.
 *
 * One statement in the database rather than a read and a write here. Two
 * actions in flight both read the same number and both write it back plus one,
 * so a send goes uncounted and the account passes its cap — the one thing these
 * counters exist to prevent. Doing it in SQL also removes the standing rule
 * that the worker may never run as more than one instance.
 */
export async function recordAction(
  db: Db,
  accountId: string,
  kind: "invite" | "message" | "profile_view" | "post_reaction" | "post_comment",
): Promise<void> {
  const { error } = await db.rpc("record_linkedin_action", { p_account_id: accountId, p_kind: kind });
  // Loudly: an uncounted action is an account creeping past its daily cap, and
  // the next check would happily allow another.
  if (error) throw new Error(`could not record ${kind} against account ${accountId}: ${error.message}`);
}

/**
 * Any non-ok health signal pauses the account immediately. Reps are told; the
 * scheduler stops handing this account work until a human resolves it.
 */
export async function applyHealth(
  db: Db,
  account: { id: string; workspace_id: string; status: string },
  health: AccountHealth,
  notify?: { email: EmailProvider | null; appUrl: string },
): Promise<boolean> {
  if (health === "ok") {
    // Any paused state, not only `warning`. A LinkedIn restriction is usually
    // temporary and this poll is the only thing that watches for it lifting —
    // restoring nothing but warnings left a recovered account paused for good,
    // with no path back except disconnecting and starting again.
    if (account.status !== "active" && account.status !== "connecting") {
      await db
        .from("linkedin_accounts")
        .update({ status: "active", status_detail: null, paused_at: null })
        .eq("id", account.id);
      await recordEvent(db, {
        workspaceId: account.workspace_id,
        name: "linkedin.account.recovered",
        subjectType: "linkedin_account",
        subjectId: account.id,
        payload: { from: account.status },
      });
    }
    return true;
  }
  if (health === "unknown") return true;

  const status = health === "warning" ? "warning" : health === "restricted" ? "restricted" : "reauth_required";
  await db
    .from("linkedin_accounts")
    .update({ status, status_detail: `provider reported ${health}`, paused_at: new Date().toISOString() })
    .eq("id", account.id);
  await recordEvent(db, {
    workspaceId: account.workspace_id,
    name: health === "reauth_required" ? "linkedin.account.reauth_required" : "linkedin.account.paused",
    subjectType: "linkedin_account",
    subjectId: account.id,
    payload: { health },
  });

  // Tell the rep now. Otherwise they find out days later by noticing that
  // nothing happened.
  if (notify && health !== "warning") {
    const { data: owner } = await db
      .from("linkedin_accounts")
      .select("user_id")
      .eq("id", account.id)
      .maybeSingle();
    if (owner) {
      const { data: profile } = await db
        .from("profiles")
        .select("email")
        .eq("id", owner.user_id)
        .maybeSingle();
      if (profile?.email) {
        await trySend(
          notify.email,
          accountPausedEmail({
            to: profile.email,
            appUrl: notify.appUrl,
            status,
            detail: `The provider reported the account as ${health}.`,
          }),
        );
      }
    }
  }
  // A warning still lets the current action finish; anything worse stops it.
  return health === "warning";
}

/**
 * The provider does not have this account, so stop saying it is connected.
 *
 * Health is polled nightly, which is the right cadence for "LinkedIn has
 * restricted this account" and far too slow for this: a job that has just been
 * told the account does not exist knows it now, and every job until the small
 * hours would otherwise fail exactly the same way while the Team page shows a
 * healthy connection. Telling the rep to reconnect on a screen that says
 * `active` is a contradiction they cannot act on.
 */
export async function markAccountGone(
  db: Db,
  account: { id: string; workspace_id: string },
): Promise<void> {
  await db
    .from("linkedin_accounts")
    .update({
      status: "reauth_required",
      status_detail:
        "LinkedIn's provider no longer has this account. Reconnect it to start sending again.",
      paused_at: new Date().toISOString(),
    })
    .eq("id", account.id);
  await recordEvent(db, {
    workspaceId: account.workspace_id,
    name: "linkedin.account.reauth_required",
    subjectType: "linkedin_account",
    subjectId: account.id,
    payload: { health: "reauth_required", reason: "provider no longer has the account" },
  });
}

/**
 * Makes the row agree with what the provider actually has.
 *
 * `bindAccounts` deliberately only touches a row that is waiting to be
 * connected, so a replayed or forged delivery cannot re-point a working
 * account at something else. That left no way back from the opposite problem:
 * a row that says `active`, holding an id the provider no longer has. Every
 * job then fails against it — "LinkedIn's provider refused the search", over
 * and over — while the Team page shows a healthy account, usage bars and no
 * button that does anything. That is exactly what happened here, and the only
 * fix was editing the database by hand.
 *
 * Safe to do on the pull path and not on the push path, which is the whole
 * distinction: this runs on a list we fetched from the provider ourselves,
 * over an authenticated call the rep started, rather than on something we were
 * sent. The binding rule is untouched — `mine` has already been filtered to
 * accounts carrying this rep's own user id as their reference, and nothing
 * here looks at any other row.
 */
export async function reconcileAccount(
  db: Db,
  workspaceId: string,
  userId: string,
  mine: ConnectedAccount[],
  all: ConnectedAccount[] = mine,
): Promise<{ changed?: boolean; lost?: boolean; unlabelled?: boolean }> {
  const { data: row } = await db
    .from("linkedin_accounts")
    .select("id, provider_account_id, status, pending_provider_account_id")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!row) return {};

  if (mine.length === 0) {
    // Nothing to reconcile against unless we are claiming to hold something.
    if (!row.provider_account_id) return {};

    // Whether the account *exists* and whether the provider *labels it as this
    // rep's* are two different questions, and answering the first with the
    // second tore down a working connection.
    //
    // The label records who started the hosted flow; an account connected in
    // the provider's own dashboard carries none, and one attached by an
    // administrator carries none either. The id records whether the account is
    // there at all. Reading an unlabelled account as a missing one marked a
    // live connection dead — repeatedly, because every page load asked again —
    // and no manual fix could survive it.
    //
    // Binding is untouched: choosing a *new* id to attach still requires the
    // rep's own reference. This only governs tearing an existing one down, and
    // that needs evidence the account is gone, which a mismatched label is not.
    const held = all.find((a) => a.providerAccountId === row.provider_account_id);
    if (held) {
      // The account is there and healthy, so a row still waiting on a sign-in
      // is told so. Left alone, a rep whose account worked at the provider read
      // "connecting" on every screen here — the report this product kept
      // getting from every new customer.
      if (held.status === "ok" && ["connecting", "reauth_required", "disconnected"].includes(String(row.status))) {
        await db
          .from("linkedin_accounts")
          .update({ status: "active", status_detail: null, paused_at: null })
          .eq("id", row.id);
      }
      return { unlabelled: true };
    }

    await db
      .from("linkedin_accounts")
      .update({
        status: "reauth_required",
        status_detail:
          "LinkedIn's provider no longer has this account. Reconnect it to start sending again.",
      })
      .eq("id", row.id);
    return { lost: true };
  }

  // Prefer the one already held: several accounts for one rep is a mess to be
  // reported rather than silently resolved by picking differently each time.
  const account = mine.find((a) => a.providerAccountId === row.provider_account_id) ?? mine[0];
  if (!account) return {};
  const changed = account.providerAccountId !== row.provider_account_id;
  if (!changed && row.status === "active") return { changed: false };

  await db
    .from("linkedin_accounts")
    .update({
      provider_account_id: account.providerAccountId,
      display_name: account.displayName ?? null,
      // Unknown is not broken: an account the rep has just signed in to is
      // claimed as working unless the provider says otherwise.
      status: account.status === "ok" || account.status === "unknown" ? "active" : "reauth_required",
      status_detail: null,
      // Stamped only when the account itself changed. The warm-up ramp reads
      // `first_action_at`, not this, so a refresh cannot hand an account a
      // fresh allowance — but a connection date that moves every time someone
      // presses a button is a lie on the screen either way.
      ...(changed ? { connected_at: new Date().toISOString(), paused_at: null } : {}),
      // The id this rep's own sign-in returned has now been claimed.
      ...(row.pending_provider_account_id === account.providerAccountId ? { pending_provider_account_id: null } : {}),
    })
    .eq("id", row.id);
  return { changed };
}

/**
 * The accounts that are this rep's, out of a list the worker fetched itself.
 *
 * Two kinds of evidence, and nothing else. An account labelled with the rep's
 * own user id — which the provider's list never carries on its own, only a
 * delivery does. And the account id that came back on this rep's own signed
 * return from LinkedIn's sign-in but could not be claimed at the time
 * (`pending_provider_account_id`): usually the provider's list had not caught
 * up yet, and without remembering it the id was logged and lost while the row
 * sat `connecting` for ever. A display name is never evidence (rule 8).
 *
 * The remembered id is used only once the provider lists it, never while
 * another row holds it, and never to re-point an account that is working: a
 * second sign-in beside a healthy account is a spare, and is let go.
 *
 * `waiting` is true while an id is remembered and the provider does not list
 * it yet, so the screen can say that instead of "sign in again".
 */
export async function accountsForRep(
  db: Db,
  row: {
    id: string;
    user_id: string;
    status: string;
    provider_account_id: string | null;
    pending_provider_account_id?: string | null;
  },
  accounts: ConnectedAccount[],
): Promise<{ mine: ConnectedAccount[]; waiting: boolean }> {
  const labelled = accounts.filter((a) => a.reference === row.user_id);
  const pending = row.pending_provider_account_id;
  if (!pending) return { mine: labelled, waiting: false };

  const clear = () =>
    db
      .from("linkedin_accounts")
      .update({ pending_provider_account_id: null })
      .eq("id", row.id)
      .eq("pending_provider_account_id", pending);

  // Already held by this row: nothing left to claim.
  if (row.provider_account_id === pending) {
    await clear();
    return { mine: labelled, waiting: false };
  }

  const listed = accounts.find((a) => a.providerAccountId === pending);
  if (!listed) return { mine: labelled, waiting: true };
  if (labelled.some((a) => a.providerAccountId === pending)) return { mine: labelled, waiting: false };

  // Somebody else's now, or a read that could not say: never taken on doubt.
  const { data: holders, error } = await db
    .from("linkedin_accounts")
    .select("id")
    .eq("provider_account_id", pending)
    .neq("id", row.id)
    .limit(1);
  if (error) return { mine: labelled, waiting: false };
  if (holders?.length) {
    await clear();
    return { mine: labelled, waiting: false };
  }

  const mine = [...labelled, listed];
  if (row.status === "active" && !canRepointWorkingAccount(row, mine, accounts)) {
    // The account this row holds is still there: the new sign-in is a spare.
    await clear();
    return { mine: labelled, waiting: false };
  }
  return { mine, waiting: false };
}

/**
 * Asks the provider about every account that is not working, and repairs the
 * ones it can.
 *
 * `reconcileAccount` was only ever reached by a rep pressing a button, which
 * made the common failure permanent for anyone who did not find it. A rep
 * reconnects, the provider issues a *new* account with a new id, and our row
 * still holds the old one — so their provider dashboard shows a healthy
 * connection while this product shows "reauth required" and every job fails.
 * The two screens disagree and the one that is right is the one we are not
 * looking at.
 *
 * The nightly health poll made this worse rather than better: it asks about
 * the id we hold, gets a 404 because that account is gone, and marks the row
 * dead. It never asks the only question that would have fixed it — does the
 * provider have an account for this rep at all?
 *
 * One list for the whole deployment, then each row reconciled against it. The
 * binding rule is untouched: `reconcileAccount` is handed only the accounts
 * carrying that rep's own user id as their reference.
 *
 * `active` is in the list, and it is the case that matters most. The row does
 * not go unhealthy when the provider replaces an account — nothing tells us —
 * so it keeps saying `active` while holding an id that is gone, and the health
 * poll asks about that id and fails rather than asking whether a live account
 * is sitting beside it. An unhealthy row at least puts a button on the Team
 * page; this one puts a green tick there and fails every send behind it, which
 * is the state this deployment sat in and the reason a new provider account
 * could be connected without anything here ever noticing.
 *
 * Re-pointing a working row needs evidence, and two conditions are the
 * evidence. The id we hold is absent from the provider's *whole* list, not
 * just this rep's labelled accounts — an account connected in the provider's
 * own dashboard carries no label, and reading unlabelled as missing is what
 * once tore down a live connection. And this rep has exactly one account:
 * which of several is the replacement is not a question a background job can
 * answer, and guessing sends a campaign from the wrong profile of the right
 * person. Neither condition applies to an already-unhealthy row, which is
 * repaired exactly as before.
 */
/** The two conditions above, on their own so they can be read and tested. */
export function canRepointWorkingAccount(
  row: { provider_account_id: string | null },
  mine: ConnectedAccount[],
  all: ConnectedAccount[],
): boolean {
  // A row that never held an id is a half-finished connection, not a working
  // account, and `reconcileAccount` completes those already.
  if (!row.provider_account_id) return true;
  if (all.some((a) => a.providerAccountId === row.provider_account_id)) return false;
  return mine.length === 1;
}

/**
 * What a recovery run found, including the case where it found nothing because
 * it could not look.
 *
 * `unreachable` exists because `repaired: 0` was two different nights. A sweep
 * that listed the provider's accounts and had nothing to fix is the good one.
 * A sweep whose list call was refused outright is the deployment's credentials
 * being rejected — and it reported the identical zero, which the nightly
 * record then wrote down as a clean step. This deployment sat in the second
 * state with `recover-accounts: 0` on the record: the provider answered
 * `401 Missing credentials` to every call, and the only reason anybody found
 * out is that the health poll beside it happened to surface the same 401 in
 * its own row. Without that neighbour the night was green.
 *
 * That is rule 17's disease in the maintenance log — a step that passes because
 * it did not run — and it is worth a field rather than a log line, because a
 * log on the deployment's host is not somewhere the person who needs it can go.
 */
export interface RecoveryRun {
  checked: number;
  repaired: number;
  /** Why the provider could not be asked, or null if it answered. */
  unreachable: string | null;
}

export async function recoverAccounts(
  db: Db,
  provider: LinkedInProvider,
): Promise<RecoveryRun> {
  const { data: rows } = await db
    .from("linkedin_accounts")
    .select("id, workspace_id, user_id, status, provider_account_id, pending_provider_account_id")
    .in("status", ["active", "connecting", "reauth_required", "restricted", "warning", "disconnected"]);

  if (!rows?.length) return { checked: 0, repaired: 0, unreachable: null };

  let accounts: ConnectedAccount[];
  try {
    accounts = await provider.listAccounts();
  } catch (err) {
    // Asked and could not be answered is not the same as "the provider has
    // nothing", and treating it as the latter would mark every account in the
    // deployment dead over one bad minute. So no row is touched — but the
    // refusal is returned rather than swallowed, or the caller records a
    // night that never happened.
    console.error("could not list provider accounts for recovery", err);
    return {
      checked: rows.length,
      repaired: 0,
      unreachable: err instanceof Error ? err.message : String(err),
    };
  }

  // The provider has accounts and not one of them is labelled with anybody
  // here: the state this deployment has been stuck in, and the one where the
  // ids are the whole of what somebody needs.
  if (accounts.length > 0 && !rows.some((row) => accounts.some((a) => a.reference === row.user_id))) {
    await recordObservedAccounts(db, { wanted: rows.map((r) => r.user_id).join(","), accounts });
  }

  let repaired = 0;
  for (const row of rows) {
    // Labelled with this rep, or the id this rep's own sign-in returned and
    // could not claim at the time — the one tie the provider's list allows.
    const { mine } = await accountsForRep(db, row, accounts);
    // Nothing for this rep: leave the row exactly as it is. The reason it is
    // already unhealthy is the reason it should stay that way, and overwriting
    // a specific status_detail with a generic one loses the only explanation
    // anybody has.
    if (mine.length === 0) continue;

    if (row.status === "active" && !canRepointWorkingAccount(row, mine, accounts)) {
      // Several candidates and the held id gone is the one case with no right
      // answer. Silence would leave a green tick over a broken account, so it
      // is recorded for the console rather than guessed at.
      if (mine.length > 1) {
        await recordEvent(db, {
          workspaceId: row.workspace_id,
          name: "linkedin.account.recovery_ambiguous",
          subjectType: "linkedin_account",
          subjectId: row.id,
          payload: {
            held: row.provider_account_id,
            candidates: mine.length,
            reason: "the provider no longer has the stored account and this rep has several others",
          },
        });
      }
      continue;
    }

    const result = await reconcileAccount(db, row.workspace_id, row.user_id, mine, accounts);
    if (result.changed) {
      repaired++;
      await recordEvent(db, {
        workspaceId: row.workspace_id,
        name: "linkedin.account.recovered",
        subjectType: "linkedin_account",
        subjectId: row.id,
        payload: { from: row.status, reason: "the provider had a different account for this rep" },
      });
    }
  }
  return { checked: rows.length, repaired, unreachable: null };
}

/**
 * Resets the daily counters on a new day, and the weekly ones when the last
 * reset fell in an earlier week.
 *
 * Comparing week numbers rather than checking for Monday matters: an account
 * idle over a weekend would never see a Monday reset and would stay capped for
 * a full extra week.
 *
 * `today` is the rep's own date (`localDate`), never the server's. It used to
 * be the UTC date, which put a Californian rep's midnight at five in the
 * afternoon: the counters emptied an hour before the end of their working day
 * and the next day's whole allowance went out between five and six.
 *
 * Only ever forwards. A row stamped with a date later than the rep's own today
 * — written under the old UTC rule, or before the rep moved their timezone
 * west — is left counting into that later day rather than reset a second
 * time. Resetting backwards would hand out a fresh allowance in the middle of
 * a day that has already spent one; carrying the count on until the rep's
 * date catches up only ever sends less.
 *
 * And conditional on the stamp it read. The SQL function increments these
 * counters in one statement (rule 2), but this reset is a read and a write:
 * two callers that both read yesterday's stamp would otherwise both zero the
 * row, and an invitation counted between the two writes would vanish. The
 * second write matches nothing and the row is read back instead.
 */
export async function resetCountersIfNeeded(db: Db, account: AccountRecord, today: string): Promise<AccountRecord> {

  /*
   * The same rollover every screen applies on read (`rollCounters`), written
   * back. The week is not zeroed on a Monday any more: LinkedIn's weekly limit
   * is a rolling seven days (docs/06-research.md section 2), so the total is
   * recomputed from the per-day record as each day rolls over. Profile views
   * reset with the daily counters — left out, the warm-up allowance is spent
   * once and never refilled.
   */
  const rolled = rollCounters(account, today);
  // Nothing to roll: today already, or a stamp later than today (only ever
  // forwards — see `rollCounters`), and nothing is written.
  if (rolled === account) return account;
  const update = {
    invites_today: rolled.invites_today,
    messages_today: rolled.messages_today,
    profile_views_today: rolled.profile_views_today ?? 0,
    reactions_today: rolled.reactions_today ?? 0,
    comments_today: rolled.comments_today ?? 0,
    counters_reset_on: today,
    invites_this_week: rolled.invites_this_week,
  };
  const write = db.from("linkedin_accounts").update(update).eq("id", account.id);
  const { data: written } = await (account.counters_reset_on
    ? write.eq("counters_reset_on", account.counters_reset_on)
    : write.is("counters_reset_on", null)
  ).select("id");
  if (written?.length) return { ...account, ...update };

  // Somebody else reset it first. Their row is the truth, including anything
  // counted since; a second reset would erase exactly that.
  const { data: current } = await db
    .from("linkedin_accounts")
    .select(USAGE_COLUMNS)
    .eq("id", account.id)
    .maybeSingle();
  return (current as AccountRecord | null) ?? { ...account, ...update };
}

/** The Monday of the week a YYYY-MM-DD date falls in, as YYYY-MM-DD. */
export function isoWeekStart(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  // getUTCDay: 0 = Sunday, so Sunday belongs to the week that began six days ago.
  const daysSinceMonday = (parsed.getUTCDay() + 6) % 7;
  parsed.setUTCDate(parsed.getUTCDate() - daysSinceMonday);
  return parsed.toISOString().slice(0, 10);
}

/**
 * Asks the provider which paid LinkedIn plan the account has, and writes it down.
 *
 * Kept beside what the rep told us rather than over it, so a screen can say
 * when the two disagree. The detected answer does decide one thing, the
 * monthly note limit (`has_premium`), because a free account told it has
 * Premium spends notes LinkedIn then refuses. Sales Navigator stays the rep's
 * switch: it changes the search, and a screen offers the switch when the
 * provider and the rep disagree. A lookup that could not look changes nothing.
 */
export async function refreshAccountPlan(
  db: Db,
  provider: LinkedInProvider,
  account: { id: string; provider_account_id: string | null },
): Promise<"basic" | "premium" | "sales_navigator" | null> {
  if (!account.provider_account_id || !provider.getAccountPlan) return null;
  const plan = await provider.getAccountPlan(account.provider_account_id).catch(() => null);
  if (!plan) return null;
  const detected = plan.salesNavigator ? "sales_navigator" : plan.premium ? "premium" : "basic";
  await db
    .from("linkedin_accounts")
    .update({ plan_detected: detected, plan_checked_at: new Date().toISOString(), has_premium: plan.premium })
    .eq("id", account.id);
  return detected;
}

/**
 * Asks the provider again about every account a restriction or a warning
 * paused, hourly. `applyHealth` restores one the moment it answers `ok`, but
 * only the nightly poll asked, and it asked about `active` and `warning`
 * accounts only: a `restricted` row was never looked at again. Monic's account
 * was restricted on 16 Nov, the provider reported it healthy again soon after,
 * and two running campaigns sent nothing for two days while the console listed
 * them as critical. A lookup that fails changes nothing (rule 17).
 */
export async function recheckPausedAccounts(
  db: Db,
  provider: LinkedInProvider,
  notify?: { email: EmailProvider | null; appUrl: string },
): Promise<{ checked: number; recovered: number }> {
  const { data: rows } = await db
    .from("linkedin_accounts")
    .select("id, workspace_id, status, provider_account_id")
    // `reauth_required` too. One refusal on the send path marks an account
    // signed out (`accountDisconnected`, rule 8), and the provider can say it
    // in the middle of a bad minute. Nothing asked again: the nightly poll
    // skips signed-out rows and recovery skips an account nobody labelled, so
    // Freelancer's account sat paused from 16:14 on 2 Dec until somebody
    // opened a page, while the provider's own dashboard showed it healthy.
    .in("status", ["restricted", "warning", "reauth_required"]);
  let recovered = 0;
  for (const row of rows ?? []) {
    if (!row.provider_account_id) continue;
    try {
      const health = await provider.getAccountHealth(row.provider_account_id as string);
      // Only a recovery is acted on here; a worse answer is the nightly poll's
      // and the send path's to apply, so an hourly check never sends a second
      // "your account was paused" email for the same pause.
      if (health !== "ok") continue;
      await applyHealth(db, row as { id: string; workspace_id: string; status: string }, health, notify);
      recovered += 1;
    } catch (err) {
      console.error("could not re-check a paused account", { accountId: row.id, reason: String(err) });
    }
  }
  return { checked: rows?.length ?? 0, recovered };
}

export async function pollHealth(
  db: Db,
  provider: LinkedInProvider,
  account: { id: string; workspace_id: string; status: string; provider_account_id: string | null },
  notify?: { email: EmailProvider | null; appUrl: string },
): Promise<void> {
  if (!account.provider_account_id) return;
  const health = await provider.getAccountHealth(account.provider_account_id);
  await applyHealth(db, account, health, notify);
  // Nightly, so a plan bought or cancelled since is noticed without anybody
  // pressing anything. Only for a working account: there is nothing to ask a
  // disconnected one.
  if (health === "ok") await refreshAccountPlan(db, provider, account);
}
