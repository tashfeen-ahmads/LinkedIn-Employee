import { entitlementMessage } from "@le/billing";
import { accountDisconnected, checkAction, dailyInviteCap, isAccountGone, localDate, recipientUnavailable, type AccountRecord } from "@le/linkedin";
import {
  assignVariants,
  exclusionReason,
  importDays,
  IMPORT_HOLD_UNTIL,
  IMPORT_MAX_WAITING,
  IMPORT_WAITING_REASON,
  isPublicProfileUrl,
  LINK_PROBLEMS,
  LINKEDIN_LIMITS,
  matchExclusion,
  normalizeLinkedInUrl,
  parseHeadline,
  profileSlug,
  readImport,
  readProfileLink,
  type ExclusionRule,
  type ImportMapping,
  type ImportOutcome,
  type ImportRow,
  type ImportSummary,
} from "@le/shared";
import { ACCOUNT_USAGE_COLUMNS, applyHealth, markAccountGone, recordAction, resetCountersIfNeeded, toUsage } from "../accounts.js";
import { workspaceEntitlement } from "../billing.js";
import { recordEvent, type WorkerContext } from "../context.js";
import { outreachPause } from "../platform.js";
import { researchReadsLeft } from "../research.js";
import { rewriteCampaignNotes } from "./rewrite-notes.js";
import { withdrawnLately } from "./targeting.js";

/**
 * A customer's own people, onto a campaign (rule 82).
 *
 * Two halves. `importLeads` reads the file and either answers with what would
 * happen or does it; both run every check again, so nothing rests on what a
 * preview showed. It asks LinkedIn nothing: each person is written with a hold
 * no sending path can pass. `openImportedProfiles` then opens the profiles a
 * few a day out of what the account's viewing allowance has left, checks who
 * the person really is, writes their note and lifts the hold.
 */

/** Rows asked about at once: the addresses travel in the request's own address. */
const LOOKUP_CHUNK = 40;
export const LOOKUP_FAILED_EVENT = "prospect.import_lookup_failed";
/** A profile that would not open is left this long before it is tried again. */
const LOOKUP_RETRY_MS = 6 * 60 * 60_000;
const LOOKUP_MAX_FAILURES = 5;

export interface ImportLeadsInput {
  workspaceId: string;
  userId: string;
  campaignId: string;
  text: string;
  mapping: ImportMapping;
  hasHeader: boolean;
  /** False answers with the preview and writes nothing. */
  confirm: boolean;
  /** The customer was told people joining a launched campaign, running or paused, are invited with no further review. */
  acceptsNoReview: boolean;
}

export type ImportLeadsResult = { ok: true; summary: ImportSummary } | { ok: false; error: string };

function chunks<T>(items: readonly T[], size = LOOKUP_CHUNK): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const NAME = (row: Pick<ImportRow, "firstName" | "lastName">) => [row.firstName, row.lastName].filter(Boolean).join(" ");

/** Read here rather than through `loadExclusions`, which answers a failed read with an empty list. */
async function exclusionsOrThrow(ctx: WorkerContext, workspaceId: string): Promise<ExclusionRule[]> {
  const { data, error } = await ctx.db.from("exclusions").select("kind, value, raw_value, reason").eq("workspace_id", workspaceId);
  if (error) throw new Error(`could not read the exclusion list: ${error.message}`);
  return (data ?? []).map((row) => ({ kind: row.kind, value: row.value, rawValue: row.raw_value, reason: row.reason }));
}

/** The rule that bars this person, whichever way their address or theirs was typed. */
function excludedBy(rules: readonly ExclusionRule[], person: { variants: readonly string[]; slug: string; companies: Array<string | null | undefined> }): ExclusionRule | null {
  for (const company of person.companies) {
    const hit = matchExclusion(rules, { company });
    if (hit) return hit;
  }
  return rules.find((rule) => rule.kind === "person" && (person.variants.includes(rule.value) || profileSlug(rule.value) === person.slug)) ?? null;
}

/**
 * Why each address already in the workspace may not be added, by address.
 *
 * Anybody the workspace has a row for is refused, not only those contacted: a
 * row is what keeps one person on one campaign (rules 24 and 27). A read that
 * fails throws, because "nobody known" is how somebody is written to twice.
 */
async function alreadyKnown(ctx: WorkerContext, workspaceId: string, campaignId: string, addresses: readonly string[]): Promise<Map<string, string>> {
  const { db } = ctx;
  const reasons = new Map<string, string>();
  for (const part of chunks(addresses)) {
    const { data: people, error } = await db
      .from("prospects")
      .select("id, linkedin_url, do_not_contact, last_contacted_at")
      .eq("workspace_id", workspaceId)
      .in("linkedin_url", part);
    if (error) throw new Error(`could not check who is already known: ${error.message}`);
    if (!people?.length) continue;
    const { data: places, error: placesError } = await db
      .from("campaign_prospects")
      .select("prospect_id, campaign_id, status")
      .eq("workspace_id", workspaceId)
      .in("prospect_id", people.map((p) => p.id));
    if (placesError) throw new Error(`could not check who is on a campaign: ${placesError.message}`);
    for (const person of people) {
      const on = (places ?? []).filter((row) => row.prospect_id === person.id);
      reasons.set(
        person.linkedin_url,
        on.some((row) => row.status === "opted_out")
          ? "Asked not to be contacted"
          : person.do_not_contact
            ? "Marked do not contact"
            : person.last_contacted_at
              ? "Already contacted"
              : on.some((row) => row.campaign_id === campaignId)
                ? "Already on this campaign"
                : on.length
                  ? "Already on another campaign"
                  : "Already in your prospects",
      );
    }
  }
  return reasons;
}

export async function importLeads(ctx: WorkerContext, input: ImportLeadsInput, now: Date = new Date()): Promise<ImportLeadsResult> {
  const { db } = ctx;
  const read = readImport(input);
  if (!read.ok) return read;

  const { data: campaign, error: campaignError } = await db
    .from("campaigns")
    .select("id, name, status, linkedin_account_id, customer_profile_id, owner_user_id")
    .eq("id", input.campaignId)
    .eq("workspace_id", input.workspaceId)
    .maybeSingle();
  if (campaignError) throw new Error(`could not read the campaign: ${campaignError.message}`);
  if (!campaign) return { ok: false, error: "That campaign is not in this workspace." };
  if (!["draft", "running", "paused"].includes(campaign.status)) {
    return { ok: false, error: "This campaign is finished, so nobody can be added to it." };
  }

  // Nothing is spent for a workspace that cannot send (rule 67), and a plan
  // that could not be read is not permission.
  const plan = await workspaceEntitlement(db, input.workspaceId, now);
  if (!plan?.canSend) {
    return { ok: false, error: (plan && entitlementMessage(plan)) || "We could not confirm your plan just now, so nobody was added. Try again in a minute." };
  }

  const { data: account, error: accountError } = await db
    .from("linkedin_accounts")
    .select("id, status, first_action_at")
    .eq("id", campaign.linkedin_account_id)
    .eq("workspace_id", input.workspaceId)
    .maybeSingle();
  if (accountError) throw new Error(`could not read the LinkedIn account: ${accountError.message}`);
  if (account?.status !== "active") {
    return { ok: false, error: "Reconnect your LinkedIn account on your profile first. Profiles cannot be opened until it is connected." };
  }

  const rules = await exclusionsOrThrow(ctx, input.workspaceId);
  const addresses = [...new Set(read.rows.flatMap((row) => (row.link.ok ? row.link.variants : [])))];
  const known = await alreadyKnown(ctx, input.workspaceId, campaign.id, addresses);

  const firstSeen = new Map<string, number>();
  const outcomes = new Map<ImportRow, ImportOutcome>();
  const fresh: ImportRow[] = [];
  for (const row of read.rows) {
    const { link } = row;
    let reason: string | null;
    if (!link.ok) reason = LINK_PROBLEMS[link.problem];
    else if (firstSeen.has(link.url)) reason = `The same person as row ${firstSeen.get(link.url)}`;
    else {
      firstSeen.set(link.url, row.line);
      const rule = excludedBy(rules, { variants: link.variants, slug: link.slug, companies: [row.company] });
      reason = link.variants.map((v) => known.get(v)).find(Boolean) ?? (rule ? `On your exclusion list (${exclusionReason(rule)})` : null);
    }
    outcomes.set(row, { line: row.line, name: NAME(row), link: link.ok ? `linkedin.com/in/${link.slug}` : row.given, added: !reason, reason });
    if (!reason) fresh.push(row);
  }

  const waitingHere = await countWaiting(ctx, input.workspaceId);
  if (fresh.length && waitingHere + fresh.length > IMPORT_MAX_WAITING) {
    return {
      ok: false,
      error: `${waitingHere} people you added are still waiting for their profile to be opened. Up to ${IMPORT_MAX_WAITING} can wait at once, so ${Math.max(0, IMPORT_MAX_WAITING - waitingHere)} more can be added now.`,
    };
  }

  if (input.confirm && fresh.length) {
    // Read off the campaign now, so one launched since the preview is refused too.
    if (campaign.status !== "draft" && !input.acceptsNoReview) {
      return { ok: false, error: "This campaign has already been launched, so these people would be invited without another review. Check the list again and confirm that first." };
    }
    const created = await addHeld(ctx, { workspaceId: input.workspaceId, userId: input.userId, campaign, rows: fresh });
    for (const row of fresh) {
      if (row.link.ok && !created.has(row.link.url)) {
        // Somebody else's search or upload wrote them between the check and the save.
        Object.assign(outcomes.get(row)!, { added: false, reason: "Already in your prospects" });
      }
    }
  }

  const rows = [...outcomes.values()];
  const adding = rows.filter((row) => row.added).length;
  if (input.confirm) {
    // Counts only: operators read events and never a customer's people (rule 15).
    await recordEvent(db, {
      workspaceId: input.workspaceId,
      name: "campaign.people_imported",
      actorUserId: input.userId,
      subjectType: "campaign",
      subjectId: campaign.id,
      payload: { rows: rows.length, added: adding, leftOut: rows.length - adding },
    });
  }
  const perDay = Math.max(1, LINKEDIN_LIMITS.profileViewsPerDay - dailyInviteCap(account.first_action_at ? new Date(account.first_action_at) : null, now));
  const waiting = await countWaiting(ctx, input.workspaceId, campaign.linkedin_account_id);
  return {
    ok: true,
    summary: {
      campaignName: campaign.name,
      campaignStatus: campaign.status,
      rows,
      adding,
      leftOut: rows.length - adding,
      waiting,
      perDay,
      days: importDays(waiting + (input.confirm ? 0 : adding), perDay),
      personalNotes: Boolean(campaign.customer_profile_id),
    },
  };
}

/** People whose profile is still to be opened, in the workspace or on one account. */
async function countWaiting(ctx: WorkerContext, workspaceId: string, accountId?: string): Promise<number> {
  let query = ctx.db
    .from("campaign_prospects")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("status", "queued")
    .eq("next_action_at", IMPORT_HOLD_UNTIL);
  if (accountId) {
    const { data, error } = await ctx.db.from("campaigns").select("id").eq("workspace_id", workspaceId).eq("linkedin_account_id", accountId).in("status", ["draft", "running", "paused"]);
    if (error) throw new Error(`could not read the account's campaigns: ${error.message}`);
    query = query.in("campaign_id", (data ?? []).map((c) => c.id));
  }
  const { count, error } = await query;
  if (error) throw new Error(`could not count who is waiting: ${error.message}`);
  return count ?? 0;
}

/**
 * Writes the people and their places on the campaign, held.
 *
 * Created, never overwritten, exactly as a search's people are: the write
 * returns only the rows it made, so of two uploads at once the second gets
 * nothing back for a person the first already has. A person whose place could
 * not be written is removed again (rule 27).
 */
async function addHeld(
  ctx: WorkerContext,
  input: {
    workspaceId: string;
    userId: string;
    campaign: { id: string; customer_profile_id: string | null; owner_user_id: string | null };
    rows: ImportRow[];
  },
): Promise<Set<string>> {
  const { db } = ctx;
  const { campaign } = input;
  const { data: created, error } = await db
    .from("prospects")
    .upsert(
      input.rows.flatMap((row) =>
        row.link.ok
          ? [
              {
                workspace_id: input.workspaceId,
                customer_profile_id: campaign.customer_profile_id,
                linkedin_url: row.link.url,
                provider_id: null,
                first_name: row.firstName,
                last_name: row.lastName,
                title: row.title,
                company: row.company,
                fit_reasons: ["From a list you added"] as never,
                owner_user_id: campaign.owner_user_id ?? input.userId,
              },
            ]
          : [],
      ),
      { onConflict: "workspace_id,linkedin_url", ignoreDuplicates: true },
    )
    .select("id, linkedin_url");
  if (error) throw new Error(`could not save the people: ${error.message}`);
  if (!created?.length) return new Set();

  try {
    const { data: variants, error: variantsError } = await db
      .from("campaign_variants")
      .select("id")
      .eq("campaign_id", campaign.id)
      .eq("enabled", true)
      .order("created_at", { ascending: true });
    if (variantsError) throw new Error(variantsError.message);
    const { data: assigned, error: assignedError } = await db.from("campaign_prospects").select("variant_id").eq("campaign_id", campaign.id);
    if (assignedError) throw new Error(assignedError.message);
    const soFar = new Map<string, number>();
    for (const row of assigned ?? []) if (row.variant_id) soFar.set(row.variant_id, (soFar.get(row.variant_id) ?? 0) + 1);
    const angles = assignVariants(variants ?? [], created.length, soFar);
    const { error: placeError } = await db.from("campaign_prospects").insert(
      created.map((person, index) => ({
        workspace_id: input.workspaceId,
        campaign_id: campaign.id,
        prospect_id: person.id,
        variant_id: angles[index]?.id ?? null,
        status: "queued" as const,
        status_reason: IMPORT_WAITING_REASON,
        // The hold. Without it these are people nobody has checked, first in
        // line on a running campaign.
        next_action_at: IMPORT_HOLD_UNTIL,
      })),
    );
    if (placeError) throw new Error(placeError.message);
  } catch (err) {
    for (const part of chunks(created.map((p) => p.id), 100)) {
      await db.from("prospects").delete().eq("workspace_id", input.workspaceId).in("id", part);
    }
    throw new Error(`could not put the people on the campaign: ${(err as Error).message}`);
  }
  return new Set(created.map((p) => p.linkedin_url));
}

let opening = false;

/**
 * Opens the next waiting profile on each account, when its allowance has one
 * to spare. At most one an account a run, so a list trickles through the day
 * behind the same two-minute gap and working hours every other action keeps.
 * One run at a time in this process: two would look the same person up twice.
 */
export async function openImportedProfiles(ctx: WorkerContext, now: Date = new Date()): Promise<number> {
  if (opening) return 0;
  opening = true;
  try {
    return await openNext(ctx, now);
  } finally {
    opening = false;
  }
}

async function openNext(ctx: WorkerContext, now: Date): Promise<number> {
  const { db } = ctx;
  const { data: any, error } = await db.from("campaign_prospects").select("id").eq("status", "queued").eq("next_action_at", IMPORT_HOLD_UNTIL).limit(1);
  if (error) throw new Error(`could not read who is waiting: ${error.message}`);
  if (!any?.length || (await outreachPause(db))) return 0;

  const { data: accounts, error: accountsError } = await db.from("linkedin_accounts").select(ACCOUNT_USAGE_COLUMNS).eq("status", "active");
  if (accountsError) throw new Error(`could not read the accounts: ${accountsError.message}`);
  const plans = new Map<string, boolean>();
  let opened = 0;
  for (const row of (accounts ?? []) as unknown as Array<AccountRecord & AccountRow>) {
    try {
      if (!plans.has(row.workspace_id)) {
        plans.set(row.workspace_id, Boolean((await workspaceEntitlement(db, row.workspace_id, now))?.canSend));
      }
      if (plans.get(row.workspace_id) && (await openOne(ctx, row, now))) opened++;
    } catch (err) {
      // One account's trouble never costs another its turn.
      console.error("could not open an added person's profile", { accountId: row.id, reason: (err as Error)?.message ?? "unknown" });
    }
  }
  return opened;
}

interface AccountRow {
  id: string;
  workspace_id: string;
  user_id: string;
  status: string;
  provider_account_id: string | null;
  invites_paused_until: string | null;
}

async function openOne(ctx: WorkerContext, account: AccountRecord & AccountRow, now: Date): Promise<boolean> {
  const { db } = ctx;
  if (!account.provider_account_id) return false;
  // LinkedIn is slowing this account down: nothing extra is done on it.
  if (account.invites_paused_until && Date.parse(account.invites_paused_until) > now.getTime()) return false;

  const next = await nextWaiting(ctx, account, now);
  if (!next) return false;
  const { place, person } = next;

  // Already opened by a run that stopped before the end: no second view.
  if (person.provider_id) {
    await release(ctx, account, place);
    return true;
  }

  const link = readProfileLink(person.linkedin_url);
  if (!link.ok) {
    await leaveOut(ctx, place.id, LINK_PROBLEMS[link.problem]);
    return false;
  }
  // Whoever was barred while they waited costs no view.
  const rules = await exclusionsOrThrow(ctx, account.workspace_id);
  const barred = whyBarred(person, excludedBy(rules, { ...link, companies: [person.company] }));
  if (barred) {
    await leaveOut(ctx, place.id, barred);
    return false;
  }

  /*
   * The one allowance (rules 2 and 4). A view for this comes out of what is
   * left once the day's invitations have theirs, the same share research
   * spends, through the same limiter and into the same counter.
   */
  const { data: owner } = await db.from("profiles").select("timezone").eq("id", account.user_id).maybeSingle();
  const timezone = owner?.timezone ?? "UTC";
  const usage = toUsage(await resetCountersIfNeeded(db, account, localDate(now, timezone)), timezone);
  if (!checkAction("profile_view", usage, now).allowed || researchReadsLeft(usage, now) < 1) return false;

  let profile: Awaited<ReturnType<WorkerContext["linkedin"]["getProfile"]>>;
  try {
    // Encoded because the name came from a file and becomes part of an address.
    profile = await ctx.linkedin.getProfile({ accountId: account.provider_account_id, providerId: encodeURIComponent(link.slug) });
  } catch (err) {
    const said = (err as Error)?.message ?? "unknown";
    if (isAccountGone(err)) {
      await markAccountGone(db, account);
      return false;
    }
    if (accountDisconnected(said)) {
      await applyHealth(db, account, "reauth_required");
      return false;
    }
    // Asked and answered, so it counts: a file of dead links must not be a
    // hundred requests a day that nothing recorded.
    await recordAction(db, account.id, "profile_view");
    const status = (err as { status?: number }).status;
    // Not every 422: the provider also answers that for a fault with the
    // account, and a person must not be dropped for good over one.
    if (status === 404 || recipientUnavailable(said)) {
      await leaveOut(ctx, place.id, "LinkedIn has no profile at this link");
    } else await lookupFailed(ctx, account.workspace_id, place.id, next.failures);
    return false;
  }
  await recordAction(db, account.id, "profile_view");

  // Nobody whose profile cannot be opened and checked (rule 13).
  const providerId = profile.providerId;
  if (!providerId || !isPublicProfileUrl(profile.linkedinUrl, providerId)) {
    await leaveOut(ctx, place.id, "LinkedIn hides this profile, so it cannot be checked before inviting");
    return false;
  }

  // Now that LinkedIn has said who this is: the same person under another
  // address, on a list by their real company, or withdrawn from lately.
  const url = normalizeLinkedInUrl(profile.linkedinUrl);
  const resolved = readProfileLink(profile.linkedinUrl);
  const variants = [...new Set([url, ...link.variants, ...(resolved.ok ? resolved.variants : [])])];
  if (await knownAsSomebodyElse(ctx, account.workspace_id, person.id, variants, providerId)) {
    await leaveOut(ctx, place.id, "Already in your prospects under another link");
    return false;
  }
  if ((await withdrawnLately(ctx, account.workspace_id)).includes(providerId)) {
    await leaveOut(ctx, place.id, "An invitation to them was withdrawn recently, and LinkedIn does not take a new one for about three weeks");
    return false;
  }
  const said = parseHeadline(profile.headline);
  const company = profile.company ?? said.company ?? person.company;
  const excluded = excludedBy(await exclusionsOrThrow(ctx, account.workspace_id), {
    variants,
    slug: resolved.ok ? resolved.slug : link.slug,
    companies: [company, person.company],
  });
  if (excluded) {
    await leaveOut(ctx, place.id, exclusionReason(excluded));
    return false;
  }

  // LinkedIn's own words win; the file only fills what LinkedIn leaves blank.
  const { error: saveError } = await db
    .from("prospects")
    .update({
      provider_id: providerId,
      linkedin_url: url,
      first_name: profile.firstName || person.first_name,
      last_name: profile.lastName || person.last_name,
      headline: profile.headline ?? null,
      title: profile.title ?? said.title ?? person.title,
      company,
      location: profile.location ?? null,
      about: profile.about ?? null,
    })
    .eq("id", person.id)
    .eq("workspace_id", account.workspace_id);
  if (saveError) {
    // The one unique key is the address: a search saved this person a moment ago.
    if ((saveError as { code?: string }).code === "23505") {
      await leaveOut(ctx, place.id, "Already in your prospects under another link");
      return false;
    }
    throw new Error(`could not save the profile: ${saveError.message}`);
  }
  await release(ctx, account, place);
  return true;
}

function whyBarred(person: { do_not_contact: boolean | null; last_contacted_at: string | null }, rule: ExclusionRule | null): string | null {
  if (person.do_not_contact) return "Marked do not contact";
  if (person.last_contacted_at) return "Already contacted";
  return rule ? exclusionReason(rule) : null;
}

/** The oldest waiting person on this account's campaigns that is not resting after a failed look. */
async function nextWaiting(ctx: WorkerContext, account: AccountRow, now: Date) {
  const { db } = ctx;
  // Not on a paused campaign: its owner stopped what is done in their name.
  const { data: campaigns, error } = await db
    .from("campaigns")
    .select("id")
    .eq("workspace_id", account.workspace_id)
    .eq("linkedin_account_id", account.id)
    .in("status", ["draft", "running"]);
  if (error) throw new Error(error.message);
  if (!campaigns?.length) return null;
  const { data: places, error: placesError } = await db
    .from("campaign_prospects")
    .select("id, campaign_id, prospect_id")
    .eq("workspace_id", account.workspace_id)
    .in("campaign_id", campaigns.map((c) => c.id))
    .eq("status", "queued")
    .eq("next_action_at", IMPORT_HOLD_UNTIL)
    .order("created_at")
    .limit(LOOKUP_CHUNK);
  if (placesError) throw new Error(placesError.message);
  if (!places?.length) return null;
  const { data: failures, error: failuresError } = await db
    .from("events")
    .select("subject_id, created_at")
    .eq("workspace_id", account.workspace_id)
    .eq("name", LOOKUP_FAILED_EVENT)
    .in("subject_id", places.map((p) => p.id));
  if (failuresError) throw new Error(failuresError.message);
  const restingSince = now.getTime() - LOOKUP_RETRY_MS;
  const place = places.find((p) => !(failures ?? []).some((f) => f.subject_id === p.id && Date.parse(f.created_at) > restingSince));
  if (!place) return null;
  const { data: person, error: personError } = await db
    .from("prospects")
    .select("id, linkedin_url, provider_id, first_name, last_name, title, company, do_not_contact, last_contacted_at")
    .eq("id", place.prospect_id)
    .eq("workspace_id", account.workspace_id)
    .maybeSingle();
  if (personError) throw new Error(personError.message);
  if (!person) return null;
  return { place, person, failures: (failures ?? []).filter((f) => f.subject_id === place.id).length };
}

async function knownAsSomebodyElse(ctx: WorkerContext, workspaceId: string, prospectId: string, addresses: string[], providerId: string): Promise<boolean> {
  const others = () => ctx.db.from("prospects").select("id").eq("workspace_id", workspaceId).neq("id", prospectId);
  const [byAddress, byId] = await Promise.all([
    others().in("linkedin_url", addresses).limit(1),
    others().eq("provider_id", providerId).limit(1),
  ]);
  const failed = byAddress.error ?? byId.error;
  if (failed) throw new Error(`could not check who is already known: ${failed.message}`);
  return Boolean(byAddress.data?.length || byId.data?.length);
}

/**
 * Writes the person's note, then lets them be invited.
 *
 * In that order, so nobody on a running campaign goes out on the standard
 * line because the writer had not got to them. A writer that does not answer
 * never keeps them back for good: the hourly fill writes it, as for anybody.
 */
async function release(ctx: WorkerContext, account: AccountRow, place: { id: string; campaign_id: string }): Promise<void> {
  await rewriteCampaignNotes(ctx, {
    workspaceId: account.workspace_id,
    userId: account.user_id,
    campaignId: place.campaign_id,
    onlyMissing: true,
    campaignProspectId: place.id,
  }).catch((err) => console.error("could not write an added person's note", { campaignProspectId: place.id, reason: String(err) }));
  const { error } = await ctx.db
    .from("campaign_prospects")
    .update({ next_action_at: null, status_reason: null })
    .eq("id", place.id)
    // Only somebody still waiting: one removed meanwhile stays removed.
    .eq("status", "queued")
    .eq("next_action_at", IMPORT_HOLD_UNTIL);
  if (error) throw new Error(`could not release an added person: ${error.message}`);
}

/** Closed with its reason, never failed: Retry puts a failed row back in line with nobody checked. */
async function leaveOut(ctx: WorkerContext, campaignProspectId: string, reason: string): Promise<void> {
  const { error } = await ctx.db
    .from("campaign_prospects")
    .update({ status: "closed", status_reason: reason, closed_at: new Date().toISOString(), next_action_at: null })
    .eq("id", campaignProspectId)
    .eq("status", "queued");
  if (error) throw new Error(`could not leave an added person out: ${error.message}`);
}

async function lookupFailed(ctx: WorkerContext, workspaceId: string, campaignProspectId: string, before: number): Promise<void> {
  if (before + 1 >= LOOKUP_MAX_FAILURES) {
    await leaveOut(ctx, campaignProspectId, "LinkedIn did not open this profile after several tries");
    return;
  }
  await recordEvent(ctx.db, {
    workspaceId,
    name: LOOKUP_FAILED_EVENT,
    subjectType: "campaign_prospect",
    subjectId: campaignProspectId,
    payload: { attempt: before + 1 },
  });
}
