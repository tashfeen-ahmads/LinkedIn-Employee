import type { ProspectCandidate } from "@le/shared";

export type AccountHealth = "ok" | "warning" | "restricted" | "reauth_required" | "unknown";

export interface HostedAuthLink {
  url: string;
  expiresAt: string;
}

/**
 * An account the provider has finished connecting.
 *
 * `reference` is the value we handed the hosted flow to identify the rep, so a
 * notification can be matched back to the row that started it. Without it a
 * connected account belongs to nobody.
 */
export interface ConnectedAccount {
  providerAccountId: string;
  reference: string;
  displayName?: string;
  /**
   * The LinkedIn member this provider account signs in as, from the
   * provider's own connection details. Two provider accounts with the same
   * member id are the same LinkedIn login connected twice: an identity, unlike
   * a display name, which two people can share.
   */
  memberId?: string;
  status: AccountHealth;
}

export interface ProviderProfile {
  providerId: string;
  linkedinUrl: string;
  firstName: string;
  lastName: string;
  headline?: string;
  title?: string;
  company?: string;
  location?: string;
  about?: string;
  /** True when the profile shows a role started within the last 90 days. */
  startedRoleRecently?: boolean;
}

/** One role on a profile, as much as research needs. */
export interface ProviderExperience {
  title: string | null;
  company: string | null;
  /** LinkedIn's id for the company, when the profile carries one. */
  companyId: string | null;
  start: string | null;
  end: string | null;
  description: string | null;
}

/**
 * A profile read for research (rule 74): the about text and the experience
 * that the search row never carries. Fetched through the rep's seat, so it
 * registers a view and is counted as one (rules 2 and 4).
 */
export interface ProviderProfileDetails extends ProviderProfile {
  experience: ProviderExperience[];
}

/** The connected rep's own profile (`users/me`), read so the writers know who is sending. */
export interface OwnProfile {
  providerId: string;
  linkedinUrl: string;
  firstName: string;
  lastName: string;
  headline: string | null;
  about: string | null;
  location: string | null;
  experience: ProviderExperience[];
}

/** A company page, read for research (rule 74). */
export interface ProviderCompany {
  id: string | null;
  name: string;
  description: string | null;
  industry: string | null;
  size: string | null;
  website: string | null;
  specialties: string[];
}

export interface SearchQuery {
  titles?: string[];
  seniorities?: string[];
  industries?: string[];
  companyHeadcount?: string[];
  geographies?: string[];
  keywords?: string[];
  excludeTitles?: string[];
}

export interface ProspectPage {
  items: ProspectCandidate[];
  /** Opaque cursor for the next page, or null when the result set is exhausted. */
  cursor: string | null;
  /**
   * Filters the search tier could not apply, named as the customer profile
   * named them.
   *
   * Classic LinkedIn search takes a fraction of the filters Sales Navigator
   * does. Dropping the rest silently would return a list that looks like the
   * profile asked for and is not — the reviewer sees plausible names, approves
   * them, and the campaign is aimed slightly wrong for a month. Reported
   * instead, so the screen and the campaign record can say so.
   */
  droppedFilters: string[];
  /**
   * What became of each term the search had to translate, one sentence each.
   *
   * LinkedIn searches places and industries by id, never by name, so every
   * word a customer profile uses is looked up in LinkedIn's own taxonomy
   * first. Two things can happen there and both need saying. A term it does
   * not recognise is left out of the search entirely. And a term it recognises
   * as something else — its industry taxonomy was renamed in 2022, so
   * "Marketing & Advertising" resolves to "Advertising Services" — quietly
   * narrows the list the reviewer thinks they approved.
   *
   * Separate from `droppedFilters`, which is about what the tier cannot
   * express rather than what the words turned into. Optional because the mock
   * and the tests build pages by hand.
   */
  filterNotes?: string[];
  /**
   * Set when the search was not run, in words for the person reading why.
   * Every place the strategy named failed to match LinkedIn's own, and a
   * search with none of them is a search of the whole world under a strategy
   * that asked for one city (New York Life, 30 Nov 2026). The cursor is the
   * one the search was given, so nothing reads this as the end of the list.
   */
  refused?: string;
}

/** What the provider reports the account pays for. */
export interface AccountPlan {
  /** Any paid plan: no monthly limit on invitation notes. */
  premium: boolean;
  salesNavigator: boolean;
}

/** Which LinkedIn search surface an account is entitled to. */
export type SearchTier = "sales_navigator" | "classic";

/**
 * What each tier can filter on, in a buyer's words, for the screens that
 * explain the choice. The search body is built in `unipile.ts`; this is its
 * description, and `search-tier.test.ts` holds the two together, because a
 * website promising a filter the search cannot apply is the same lie as a
 * campaign that silently drops one.
 *
 * `dropped` is the word `droppedFilters` reports when classic cannot apply it.
 */
export const SEARCH_FILTERS = [
  { label: "Job title", classic: true },
  { label: "Location", classic: true },
  { label: "Industry", classic: true },
  { label: "Seniority", classic: false, dropped: "seniority" },
  { label: "Company size", classic: false, dropped: "company size" },
  { label: "Leave out job titles", classic: false, dropped: "excluded titles" },
] as const;

/** One of a person's recent posts, as much as the engagement path needs. */
export interface ProviderPost {
  /** The id a reaction or comment is addressed to (LinkedIn's social id, never the URL's). */
  socialId: string;
  url: string | null;
  text: string;
  /** When it was posted, ISO, or null when the provider did not say. */
  postedAt: string | null;
  /** A repost carries somebody else's words; it is not theirs to be engaged with. */
  isRepost: boolean;
  canReact: boolean;
  canComment: boolean;
}

export type PostReaction = "like" | "celebrate" | "support" | "love" | "insightful" | "funny";

/** One connection the account has, as the provider reports it. */
export interface ProviderRelation {
  providerId: string;
  /** The public name in their profile address, when the provider gives one. */
  publicIdentifier?: string | null;
  /** ISO datetime the connection was made, when the provider says. */
  connectedAt: string | null;
}

export interface InboundMessage {
  providerMessageId: string;
  providerChatId: string;
  providerAccountId: string;
  /** The prospect's provider id, i.e. the sender. */
  fromProviderId: string;
  text: string;
  receivedAt: string;
}

/** One message of a chat as the provider holds it, ours or theirs. */
export interface ChatHistoryMessage {
  providerMessageId: string;
  /** Sent by the connected account itself (the rep, by hand or through us). */
  fromMe: boolean;
  text: string;
  sentAt: string;
}

export interface ActionResult {
  ok: boolean;
  providerId?: string;
  /**
   * The conversation a message landed in, when the provider says.
   *
   * Separate from `providerId`, which is the message. Starting a chat used to
   * return `message_id ?? chat_id` as one value, so the conversation row never
   * learned its chat id: every later message started a new chat by attendee,
   * and an inbound reply could not be matched to the thread it answered.
   */
  chatId?: string;
  error?: string;
  /** Set when the provider reports the account is rate limited or flagged. */
  health?: AccountHealth;
}

/**
 * Everything the product needs from LinkedIn. Implementations differ in how they
 * reach LinkedIn (a hosted API today, our own browser workers later); the agents
 * and the worker only ever see this interface.
 */
/** One invitation this account has sent and nobody has answered. */
export interface PendingInvitation {
  /** What `withdrawInvitation` needs. Null when the provider did not give one. */
  invitationId: string | null;
  /** Who it went to, when the provider says. */
  providerId: string | null;
  name: string | null;
  /** ISO, when the provider says. Null is common and not an error. */
  sentAt: string | null;
}

export interface LinkedInProvider {
  readonly name: string;
  /** Start the hosted login flow. The rep's password never reaches our servers. */
  createHostedAuthLink(input: {
    userId: string;
    successUrl: string;
    failureUrl: string;
    /** Where the provider posts once the rep finishes signing in. */
    notifyUrl?: string;
  }): Promise<HostedAuthLink>;
  /**
   * Verify and parse a provider notification that an account finished
   * connecting. Until one arrives the account has no provider id and every job
   * skips it, so this is the step that makes a connected account real.
   */
  parseAccountWebhook(input: { body: string; signature?: string; authHeader?: string }): ConnectedAccount[];
  /**
   * Every account the provider currently holds, so a connection can be
   * confirmed by asking rather than only by being told. The hosted flow's
   * notification is a single delivery, and an account that misses it is
   * otherwise stuck connecting forever.
   */
  listAccounts(): Promise<ConnectedAccount[]>;
  /**
   * What the provider actually returned, field by field, as shapes.
   *
   * Optional and diagnostic-only. `listAccounts` maps a raw payload into our
   * shape, and when the mapping is wrong every screen downstream reports the
   * wrong thing confidently — three rounds of that were spent arguing with an
   * error message this product wrote itself. This returns the keys the
   * provider sent and the shape of each value, so "the field is missing" and
   * "we read the wrong field" stop looking identical. Shapes, never values.
   */
  describeAccountFields?(): Promise<Array<Record<string, string>>>;
  /**
   * Point the provider's webhooks at this deployment, carrying the shared
   * secret as a header. Optional: a provider that pushes nothing has nothing
   * to register. Creates first and only then removes the older ones pointing
   * at the same address, so a failure leaves what was there.
   */
  ensureWebhooks?(input: {
    secret: string;
    endpoints: Array<{ source: "messaging" | "account_status"; url: string; name: string }>;
  }): Promise<{ created: number; removed: number }>;
  getAccountHealth(accountId: string): Promise<AccountHealth>;
  /** Paid plans the account has, or null when the provider could not say. */
  getAccountPlan?(accountId: string): Promise<AccountPlan | null>;
  searchProspects(input: {
    accountId: string;
    query: SearchQuery;
    cursor?: string;
    limit?: number;
    /**
     * Defaults to classic. Sales Navigator is a paid seat on top of LinkedIn
     * itself, so assuming it is the safe-by-default mistake: a search sent to
     * a tier the account does not have returns nothing, and "no prospects
     * found" reads like a bad customer profile rather than a missing
     * subscription.
     */
    tier?: SearchTier;
    /** Growing an existing campaign: never widen past its industries (audit 10 Dec 2026). */
    keepIndustry?: boolean;
  }): Promise<ProspectPage>;
  getProfile(input: { accountId: string; providerId: string }): Promise<ProviderProfile>;
  /**
   * The profile with its about text and experience, for research before the
   * first touch (rule 74). A read like `getProfile`, and a visible view: the
   * caller counts it against the account's profile-view allowance.
   */
  getProfileDetails(input: { accountId: string; providerId: string }): Promise<ProviderProfileDetails>;
  /** The connected account's own profile. Viewing yourself notifies nobody. */
  getOwnProfile(input: { accountId: string }): Promise<OwnProfile>;
  /** A company page by LinkedIn id or vanity name. Counted by the caller as a research read. */
  getCompany(input: { accountId: string; identifier: string }): Promise<ProviderCompany>;
  /**
   * Look at somebody's profile, the way a person would.
   *
   * The whole point is the notification: LinkedIn tells the member who viewed
   * them, so a connection request arriving a few hours later reaches a name
   * they have already seen once. Published benchmarks put that at roughly a
   * third more acceptances than the same request sent cold.
   *
   * Separate from `getProfile` even though both read a profile, because they
   * are different acts with different costs. `getProfile` is research — we
   * call it to find out whether somebody is worth contacting, and it is spent
   * off the seat the rep pays for. This is outreach: it is visible to the
   * person, it counts against a daily allowance of its own, and it is the
   * first thing this product ever does that the prospect can see.
   *
   * Returns an `ActionResult` rather than the profile for that reason: the
   * caller is not asking who this person is, it is asking whether the view
   * landed.
   */
  viewProfile(input: { accountId: string; providerId: string }): Promise<ActionResult>;
  sendInvitation(input: { accountId: string; providerId: string; note?: string }): Promise<ActionResult>;
  /**
   * What LinkedIn actually has outstanding for this account.
   *
   * Not what *we* sent. That distinction is the whole reason this exists: our
   * own records only know the invitations this product issued, and an account
   * arrives with a history — invitations the rep sent by hand, invitations
   * another tool sent, invitations from two years ago that were never accepted
   * and never withdrawn. LinkedIn counts all of them, and past its ceiling it
   * refuses new ones.
   *
   * Which looks, from inside this product, exactly like a mysterious
   * throttle. An account that has sent seven invitations through us and cannot
   * send an eighth is not being rate-limited by anything we did; it is holding
   * a backlog we never asked about. The endpoint to ask has been in this file
   * since the first week and nothing ever called it.
   *
   * `raw` carries the provider's own field names back untouched, for the same
   * reason `describeAccountFields` does: a mapping that is wrong reports a
   * confident zero, and a confident zero here is the difference between
   * "your account is fine" and "your account cannot send".
   */
  listPendingInvitations(input: {
    accountId: string;
    limit?: number;
  }): Promise<{ invitations: PendingInvitation[]; raw: unknown; truncated: boolean }>;
  withdrawInvitation(input: { accountId: string; invitationId: string }): Promise<ActionResult>;
  /**
   * Disconnect an account at the provider, which stops it being billed.
   *
   * Only the idle release calls this (rule 63). An account the provider no
   * longer has is already released, so that answers ok rather than failing.
   */
  deleteAccount(accountId: string): Promise<ActionResult>;
  sendMessage(input: { accountId: string; chatId?: string; providerId?: string; text: string }): Promise<ActionResult>;
  /**
   * Publish a post to the account holder's own profile.
   *
   * Separate from sendMessage because the audience is: a message reaches
   * one named person, a post reaches everyone who follows the rep and
   * stays on their profile. Nothing calls this without an approval row
   * behind it — see mayPublish in @le/shared.
   */
  publishPost(input: PublishPostInput): Promise<ActionResult>;
  /** A person's most recent posts, newest first. Every call is a read off the rep's seat. */
  listPosts(input: { accountId: string; userId: string; limit?: number }): Promise<ProviderPost[]>;
  /** React to a post. Only ever called from the send path (rule 1). */
  reactToPost(input: { accountId: string; postId: string; reaction: PostReaction }): Promise<ActionResult>;
  /** Comment on a post. Only ever called from the send path (rule 1). */
  commentOnPost(input: { accountId: string; postId: string; text: string }): Promise<ActionResult>;
  listNewMessages(input: { accountId: string; since: string }): Promise<InboundMessage[]>;
  /**
   * A chat's messages, newest first, at most `limit`. Read before answering
   * somebody this product never wrote to, because the answer to "is this a
   * new person approaching us, or a thread the rep has had for years" is in
   * the chat and nowhere else.
   */
  getChatHistory(input: { accountId: string; chatId: string; limit?: number }): Promise<ChatHistoryMessage[]>;
  /**
   * How many people besides the account itself are in a chat. More than one
   * is a group: an introduction thread or a team chat, never a person
   * approaching the rep on their own.
   */
  countChatOthers(input: { accountId: string; chatId: string }): Promise<number>;
  /**
   * Whether anybody may reply in a chat (`ChatInfo`). Optional: a provider
   * that cannot say leaves the reply path to learn it from a refusal.
   */
  getChatInfo?(input: { accountId: string; chatId: string }): Promise<ChatInfo>;
  /**
   * The account's connections, newest first. This is how an accepted
   * invitation is noticed: LinkedIn sends no acceptance event, and an
   * invitation leaving the pending list could equally mean it was declined.
   */
  listRelations(input: { accountId: string; since?: string; limit?: number }): Promise<ProviderRelation[]>;
  /** Verify a provider webhook signature. Returns the parsed messages it carries. */
  parseWebhook(input: { body: string; signature?: string; authHeader?: string }): InboundMessage[];
}

/** A post to publish, with the picture a person approved for it, if any. */
export interface PublishPostInput {
  accountId: string;
  text: string;
  image?: { data: Uint8Array; filename: string; contentType: string };
}

/**
 * What a chat itself says about being answered.
 *
 * Sponsored messages, InMail adverts and LinkedIn notices arrive as ordinary
 * chats and refuse every reply (`threadRefusesReplies`). `replyable: false`
 * carries the provider's reason for the event, never for a screen (rule 54).
 */
export interface ChatInfo {
  replyable: boolean;
  /** Which field said no: `read_only`, `reply_disabled` or `sponsored`. Null when replyable. */
  reason: "read_only" | "reply_disabled" | "sponsored" | null;
}

/** Reads a provider chat object into `ChatInfo`. Pure; unknown fields mean replyable. */
export function chatInfoFrom(raw: {
  read_only?: number | boolean | null;
  disabledFeatures?: unknown;
  disabled_features?: unknown;
  content_type?: string | null;
} | null | undefined): ChatInfo {
  const chat = raw ?? {};
  const readOnly = chat.read_only === true || (typeof chat.read_only === "number" && chat.read_only > 0);
  if (readOnly) return { replyable: false, reason: "read_only" };
  const disabled = [chat.disabledFeatures, chat.disabled_features].flatMap((list) => (Array.isArray(list) ? list : []));
  if (disabled.some((feature) => typeof feature === "string" && feature.toLowerCase() === "reply")) {
    return { replyable: false, reason: "reply_disabled" };
  }
  if (typeof chat.content_type === "string" && chat.content_type.toLowerCase() === "sponsored") {
    return { replyable: false, reason: "sponsored" };
  }
  return { replyable: true, reason: null };
}
