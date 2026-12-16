import {
  IDLE_RELEASE_DAYS,
  IDLE_RELEASE_DETAIL,
  IDLE_WARNING_DAYS,
  SIGNED_OUT_RELEASE_DAYS,
  SIGNED_OUT_RELEASE_DETAIL,
  idleReleaseDueAt,
  idleWarningDue,
  isIdleForRelease,
  isValidTimezone,
  type IdleActivity,
} from "@le/shared";
import { idleReleaseWarningEmail } from "@le/email";
import type { WorkerContext } from "../context.js";
import { recordEvent } from "../context.js";
import { applyHealth } from "../accounts.js";
import { sendOnce } from "../email.js";

/** The event that records a warning, and is the clock the release waits on (rule 79). */
export const IDLE_WARNED_EVENT = "linkedin.account.idle_warned";

export interface IdleReleaseRun {
  /** Accounts that were connected and checked. */
  checked: number;
  /** Accounts released at the provider and marked here. */
  released: number;
  /** Accounts the provider refused to release, with its reason. */
  refused: Array<{ accountId: string; error: string }>;
  /** Reps told their account is about to be released (rule 79). Absent on the signed-out sweep. */
  warned?: number;
}

/**
 * Release LinkedIn accounts nobody is using (rule 63).
 *
 * Every connected account is billed by the provider every month, sending or
 * not. An account with no running campaign whose rep has not sent, received,
 * built a campaign, connected or signed in for IDLE_RELEASE_DAYS is
 * disconnected at the provider and marked `disconnected` here with
 * IDLE_RELEASE_DETAIL, which is what the screens read to tell the rep to
 * reconnect. Reconnecting is the ordinary Connect button.
 *
 * Every lookup must answer before anything is released. A query that failed
 * is not "no activity", and releasing on it would cut a rep's live
 * conversations off for nothing — the same disease as a check reporting `ok`
 * because it could not look (rule 17). So any error throws, the nightly step
 * records it, and nobody is released that night.
 */
export async function releaseIdleAccounts(ctx: WorkerContext, now: Date = new Date()): Promise<IdleReleaseRun> {
  const { db } = ctx;
  const { data: rows, error } = await db
    .from("linkedin_accounts")
    .select("id, workspace_id, user_id, status, provider_account_id, connected_at, last_action_at")
    .neq("status", "connecting");
  if (error) throw new Error(`could not read accounts: ${error.message}`);

  const held = (rows ?? []).filter((row) => Boolean(row.provider_account_id));
  if (held.length === 0) return { checked: 0, released: 0, refused: [] };
  const ids = held.map((row) => row.id);
  const cutoff = new Date(now.getTime() - IDLE_RELEASE_DAYS * 86_400_000).toISOString();

  const workspaceIds = [...new Set(held.map((row) => row.workspace_id))];
  const [campaigns, conversations, seen, launched, warnings] = await Promise.all([
    db
      .from("campaigns")
      .select("id, linkedin_account_id, status, created_at, updated_at, launched_at")
      .in("linkedin_account_id", ids),
    // Only recent messages matter, and only whether there was one. Only a
    // campaign's conversations count: Nora answering strangers who wrote to
    // the rep first (rule 71) is not the rep using the product, and counted
    // it kept every account that receives messages held for ever (Palma,
    // 18 Nov 2026: no sign-in since 3 Nov, kept alive by its own replies).
    db
      .from("conversations")
      .select("linkedin_account_id, last_message_at")
      .in("linkedin_account_id", ids)
      .not("campaign_id", "is", null)
      .gte("last_message_at", cutoff),
    db.rpc("account_last_seen", { p_user_ids: [...new Set(held.map((row) => row.user_id))] }),
    // Whether each workspace ever launched, on any account: a workspace still
    // setting up is kept for SETUP_GRACE_DAYS from connecting (rule 79).
    db.from("campaigns").select("workspace_id").in("workspace_id", workspaceIds).not("launched_at", "is", null),
    // The warnings already given. The release waits on them.
    db
      .from("events")
      .select("subject_id, created_at")
      .eq("name", IDLE_WARNED_EVENT)
      .in("subject_id", ids),
  ]);
  if (campaigns.error) throw new Error(`could not read campaigns: ${campaigns.error.message}`);
  if (launched.error) throw new Error(`could not read launched campaigns: ${launched.error.message}`);
  if (warnings.error) throw new Error(`could not read idle warnings: ${warnings.error.message}`);
  if (conversations.error) throw new Error(`could not read conversations: ${conversations.error.message}`);
  if (seen.error) throw new Error(`could not read when reps last signed in: ${seen.error.message}`);

  const lastSeen = new Map(
    ((seen.data ?? []) as Array<{ user_id: string; last_seen_at: string | null }>).map((r) => [r.user_id, r.last_seen_at]),
  );

  const everLaunched = new Set((launched.data ?? []).map((c) => c.workspace_id));
  const lastWarned = new Map<string, string>();
  for (const w of warnings.data ?? []) {
    if (!w.subject_id) continue;
    const before = lastWarned.get(w.subject_id);
    if (!before || before < w.created_at) lastWarned.set(w.subject_id, w.created_at);
  }

  const activityOf = (row: (typeof held)[number]): IdleActivity => {
    const own = (campaigns.data ?? []).filter((c) => c.linkedin_account_id === row.id);
    const touches = own
      .flatMap((c) => [c.created_at, c.updated_at, c.launched_at])
      .filter((at): at is string => Boolean(at))
      .sort();
    const messages = (conversations.data ?? [])
      .filter((c) => c.linkedin_account_id === row.id)
      .map((c) => c.last_message_at)
      .filter((at): at is string => Boolean(at))
      .sort();
    return {
      runningCampaigns: own.filter((c) => c.status === "running").length,
      connectedAt: row.connected_at,
      lastActionAt: row.last_action_at,
      lastCampaignTouch: touches.at(-1) ?? null,
      lastMessageAt: messages.at(-1) ?? null,
      // A rep the function did not answer for has no sign-in to read, and
      // their account is kept rather than guessed about.
      lastSeenAt: lastSeen.has(row.user_id) ? lastSeen.get(row.user_id) : undefined,
      everLaunched: everLaunched.has(row.workspace_id),
      warnedAt: lastWarned.get(row.id) ?? null,
    };
  };

  /*
   * Told first (rule 79). Nothing is released until a warning about this
   * quiet stretch is IDLE_WARNING_DAYS old, so a warning given tonight never
   * releases tonight, and an account that went quiet before warnings existed
   * gets its three days too.
   */
  let warned = 0;
  for (const row of held) {
    const activity = activityOf(row);
    if (!idleWarningDue(activity, now)) continue;
    if (await warnIdle(ctx, row, activity, (campaigns.data ?? []).filter((c) => c.linkedin_account_id === row.id), now)) {
      warned += 1;
    }
  }

  const idle = held.filter((row) => isIdleForRelease(activityOf(row), now));

  let released = 0;
  const refused: IdleReleaseRun["refused"] = [];
  for (const row of idle) {
    // Asked again immediately before: a campaign launched since the read above
    // is the rep using the account, and releasing it would stop that launch.
    const { count, error: runningError } = await db
      .from("campaigns")
      .select("id", { count: "exact", head: true })
      .eq("linkedin_account_id", row.id)
      .eq("status", "running");
    if (runningError || (count ?? 0) > 0) continue;

    const providerAccountId = row.provider_account_id as string;
    const result = await ctx.linkedin.deleteAccount(providerAccountId);
    if (!result.ok) {
      refused.push({ accountId: row.id, error: result.error ?? "refused" });
      continue;
    }

    // Conditional on still holding the id that was released, so a reconnect
    // that landed in between is never overwritten.
    const { error: updateError } = await db
      .from("linkedin_accounts")
      .update({ status: "disconnected", status_detail: IDLE_RELEASE_DETAIL, provider_account_id: null })
      .eq("id", row.id)
      .eq("provider_account_id", providerAccountId);
    if (updateError) {
      refused.push({ accountId: row.id, error: `released at the provider, row not marked: ${updateError.message}` });
      continue;
    }
    released += 1;
    await recordEvent(db, {
      workspaceId: row.workspace_id,
      name: "linkedin.account.released_idle",
      subjectType: "linkedin_account",
      subjectId: row.id,
      payload: { days: IDLE_RELEASE_DAYS, providerAccountId },
    });
  }

  if (refused.length > 0) {
    // After every account has had its turn, so one refusal never keeps the
    // others connected — and raised, so the night records it.
    throw new Error(
      `released ${released}, ${refused.length} refused: ${refused.map((r) => `${r.accountId} (${r.error})`).join("; ")}`,
    );
  }
  return { checked: held.length, released, refused, warned };
}

/**
 * Tells the rep their account is about to be released, and records that they
 * were told: the record is what the release waits on.
 *
 * Transactional, through `sendOnce` (rule 55), once per account per quiet
 * stretch (the step carries the release day). Recorded whether or not the
 * email could go, except when the provider refused it: a deployment with no
 * email configured would otherwise keep every idle account, billed, for ever.
 * A refused send is not recorded, so the next night asks again.
 */
async function warnIdle(
  ctx: WorkerContext,
  row: { id: string; workspace_id: string; user_id: string },
  activity: IdleActivity,
  campaigns: Array<{ id: string; status: string }>,
  now: Date,
): Promise<boolean> {
  const { db } = ctx;
  const due = idleReleaseDueAt(activity);
  if (due === null) return false;
  // Never sooner than the warning allows, so the date said is the date kept.
  const releaseAt = new Date(Math.max(due, now.getTime() + IDLE_WARNING_DAYS * 86_400_000));

  const { data: profile } = await db.from("profiles").select("email, full_name, timezone").eq("id", row.user_id).maybeSingle();
  const drafts = campaigns.filter((c) => c.status === "draft").map((c) => c.id);
  const { count: readyPeople } = drafts.length
    ? await db.from("campaign_prospects").select("id", { count: "exact", head: true }).in("campaign_id", drafts).eq("status", "queued")
    : { count: 0 };
  const zone = profile?.timezone && isValidTimezone(profile.timezone) ? profile.timezone : "UTC";
  const releaseOn = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: zone }).format(
    releaseAt,
  );

  let outcome: string = "no_address";
  if (profile?.email) {
    outcome = await sendOnce(db, ctx.email, {
      userId: row.user_id,
      step: `idle-release-warning:${row.id}:${releaseAt.toISOString().slice(0, 10)}`,
      kind: "transactional",
      message: idleReleaseWarningEmail({
        to: profile.email,
        repName: profile.full_name,
        appUrl: ctx.env.APP_URL,
        releaseOn,
        neverLaunched: activity.everLaunched === false,
        readyPeople: readyPeople ?? 0,
      }),
    });
  }
  if (outcome === "failed") return false;
  // Dated by the run's own clock: the release reads this moment back.
  const { error } = await db.from("events").insert({
    workspace_id: row.workspace_id,
    name: IDLE_WARNED_EVENT,
    actor_user_id: null,
    subject_type: "linkedin_account",
    subject_id: row.id,
    payload: { releaseAt: releaseAt.toISOString(), emailed: outcome === "sent" || outcome === "already_sent", neverLaunched: activity.everLaunched === false } as never,
    created_at: now.toISOString(),
  });
  if (error) {
    console.error(`idle warning not recorded for ${row.id}: ${error.message}`);
    return false;
  }
  return outcome === "sent";
}

/**
 * Release accounts LinkedIn signed out and nobody signed back in to.
 *
 * A signed-out account sends nothing and is billed by the provider every
 * month all the same. Once it has waited SIGNED_OUT_RELEASE_DAYS it is deleted
 * at the provider and marked `disconnected` with SIGNED_OUT_RELEASE_DETAIL,
 * which the rep's own screens show with the Connect button. Their campaigns
 * and the people queued on them stay exactly where they are, and carry on when
 * the account is connected again.
 *
 * Never one part-way through being reconnected, and never on a read that
 * failed: a refusal leaves the row as it was and is raised once every account
 * has had its turn.
 */
export async function releaseSignedOutAccounts(ctx: WorkerContext, now: Date = new Date()): Promise<IdleReleaseRun> {
  const { db } = ctx;
  const cutoff = new Date(now.getTime() - SIGNED_OUT_RELEASE_DAYS * 86_400_000).toISOString();
  const { data: rows, error } = await db
    .from("linkedin_accounts")
    .select("id, workspace_id, provider_account_id, pending_provider_account_id, paused_at")
    .eq("status", "reauth_required")
    .lte("paused_at", cutoff);
  if (error) throw new Error(`could not read signed-out accounts: ${error.message}`);

  const due = (rows ?? []).filter((row) => row.provider_account_id && !row.pending_provider_account_id);
  let released = 0;
  const refused: IdleReleaseRun["refused"] = [];
  for (const row of due) {
    const providerAccountId = row.provider_account_id as string;
    // Asked before anything is deleted. The row says signed out because one
    // send was refused, and a healthy account wrongly marked that way was
    // deleted at the provider on the third night. Only the provider saying it
    // is signed out releases it; healthy restores it, and a lookup that could
    // not look, or an answer it cannot read, leaves it alone (rule 17).
    let health: string;
    try {
      health = await ctx.linkedin.getAccountHealth(providerAccountId);
    } catch (err) {
      refused.push({ accountId: row.id, error: `could not ask the provider: ${err instanceof Error ? err.message : String(err)}` });
      continue;
    }
    if (health === "ok") {
      await applyHealth(db, { id: row.id, workspace_id: row.workspace_id, status: "reauth_required" }, "ok");
      continue;
    }
    if (health !== "reauth_required") continue;
    const result = await ctx.linkedin.deleteAccount(providerAccountId);
    if (!result.ok) {
      refused.push({ accountId: row.id, error: result.error ?? "refused" });
      continue;
    }
    // Only while it still holds that id and is still signed out: a reconnect
    // that landed in between is never overwritten.
    const { error: updateError } = await db
      .from("linkedin_accounts")
      .update({ status: "disconnected", status_detail: SIGNED_OUT_RELEASE_DETAIL, provider_account_id: null })
      .eq("id", row.id)
      .eq("provider_account_id", providerAccountId)
      .eq("status", "reauth_required");
    if (updateError) {
      refused.push({ accountId: row.id, error: `released at the provider, row not marked: ${updateError.message}` });
      continue;
    }
    released += 1;
    await recordEvent(db, {
      workspaceId: row.workspace_id,
      name: "linkedin.account.released_signed_out",
      subjectType: "linkedin_account",
      subjectId: row.id,
      payload: { days: SIGNED_OUT_RELEASE_DAYS, providerAccountId },
    });
  }
  if (refused.length > 0) {
    throw new Error(
      `released ${released}, ${refused.length} refused: ${refused.map((r) => `${r.accountId} (${r.error})`).join("; ")}`,
    );
  }
  return { checked: (rows ?? []).length, released, refused };
}
