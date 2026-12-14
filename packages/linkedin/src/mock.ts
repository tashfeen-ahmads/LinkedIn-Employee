import type {
  AccountPlan,
  AccountHealth,
  ActionResult,
  PublishPostInput,
  PendingInvitation,
  HostedAuthLink,
  ChatHistoryMessage,
  ChatInfo,
  InboundMessage,
  LinkedInProvider,
  ProspectPage,
  ConnectedAccount,
  ProviderProfile,
  ProviderProfileDetails,
  ProviderCompany,
  OwnProfile,
  ProviderRelation,
  SearchQuery,
  SearchTier,
  PostReaction,
  ProviderPost,
} from "./provider.js";

/**
 * In-memory provider for local development and tests. Records every action so
 * assertions can check what would have been sent to LinkedIn.
 */
export class MockLinkedInProvider implements LinkedInProvider {
  readonly name = "mock";
  readonly sentInvitations: Array<{ accountId: string; providerId: string; note?: string }> = [];
  readonly sentMessages: Array<{ accountId: string; text: string; chatId?: string; providerId?: string }> = [];
  health: AccountHealth = "ok";
  inbox: InboundMessage[] = [];
  candidates: ProspectPage = { items: [], cursor: null, droppedFilters: [] };
  /**
   * Set by a test to make the search fail the way a real provider does — a
   * refused subscription, a rejected key. The job has to report that rather
   * than let the queue retry it out of sight.
   */
  searchError: Error | null = null;
  /** Every search performed, so a test can prove one did not happen. */
  readonly searches: Array<{
    accountId: string;
    query: SearchQuery;
    tier: SearchTier;
    /** What position the caller asked to resume from, so a test can prove it did. */
    cursor: string | null;
  }> = [];
  /**
   * Answers keyed by the cursor asked for, so a test can walk a search the way
   * "find more" does. The first page is the one under no cursor; anything not
   * listed here falls back to `candidates`.
   */
  readonly pages = new Map<string, ProspectPage>();
  /** Connections the account has, i.e. who accepted an invitation. */
  relations: ProviderRelation[] = [];

  /** What parseAccountWebhook returns; set by a test to simulate a delivery. */
  connectedAccounts: ConnectedAccount[] = [];

  parseAccountWebhook(): ConnectedAccount[] {
    return this.connectedAccounts;
  }

  /** The same list the webhook would have carried, asked for rather than told. */
  async listAccounts(): Promise<ConnectedAccount[]> {
    return this.connectedAccounts;
  }

  /**
   * What the last link was asked for, so a test can check the return trip.
   *
   * The success URL is where connecting either completes or dies, and it was
   * the thing that killed it: a page that needed a session the browser no
   * longer had. A mock that throws the input away cannot notice that changing.
   */
  lastHostedAuth: { userId: string; successUrl: string; failureUrl: string; notifyUrl?: string } | null = null;

  async createHostedAuthLink(input: {
    userId: string;
    successUrl: string;
    failureUrl: string;
    notifyUrl?: string;
  }): Promise<HostedAuthLink> {
    this.lastHostedAuth = input;
    return { url: "https://example.test/hosted-auth", expiresAt: new Date(Date.now() + 3_600_000).toISOString() };
  }

  /** Set by a test to make the health call fail the way a dropped account does. */
  healthError: Error | null = null;

  /** What `getAccountPlan` answers; null is "could not tell". */
  plan: AccountPlan | null = null;

  async getAccountPlan(): Promise<AccountPlan | null> {
    return this.plan;
  }

  async getAccountHealth(): Promise<AccountHealth> {
    if (this.healthError) throw this.healthError;
    return this.health;
  }

  async listRelations(input: { since?: string }): Promise<ProviderRelation[]> {
    if (!input.since) return this.relations;
    return this.relations.filter((r) => !r.connectedAt || r.connectedAt >= input.since!);
  }

  async searchProspects(input: {
    accountId: string;
    query: SearchQuery;
    tier?: SearchTier;
    cursor?: string;
  }): Promise<ProspectPage> {
    this.searches.push({
      accountId: input.accountId,
      query: input.query,
      tier: input.tier ?? "classic",
      cursor: input.cursor ?? null,
    });
    if (this.searchError) throw this.searchError;
    return this.pages.get(input.cursor ?? "") ?? this.candidates;
  }

  /** Set by a test to control what the profile endpoint resolves to. */
  profiles = new Map<string, ProviderProfile>();
  profileError: Error | null = null;

  /** Every profile this account has looked at, newest last, for assertions. */
  viewedProfiles: string[] = [];
  /** Set to make a view fail, the way the provider would. */
  viewRefusal: string | null = null;

  async viewProfile(input: { accountId: string; providerId: string }): Promise<ActionResult> {
    if (this.viewRefusal) return { ok: false, error: this.viewRefusal };
    this.viewedProfiles.push(input.providerId);
    return { ok: true };
  }

  async getProfile(input: { accountId: string; providerId: string }): Promise<ProviderProfile> {
    if (this.profileError) throw this.profileError;
    const known = this.profiles.get(input.providerId);
    if (known) return known;
    return {
      providerId: input.providerId,
      linkedinUrl: `https://www.linkedin.com/in/${input.providerId}`,
      firstName: "Test",
      lastName: "Person",
    };
  }

  /** Experience for `getProfileDetails`, by provider id, for a test to set. */
  experience: Record<string, ProviderProfileDetails["experience"]> = {};
  /** Every research read of a profile, so a test can count them against the allowance. */
  readonly detailReads: string[] = [];

  async getProfileDetails(input: { accountId: string; providerId: string }): Promise<ProviderProfileDetails> {
    this.detailReads.push(input.providerId);
    const base = await this.getProfile(input);
    return { ...base, experience: this.experience[input.providerId] ?? [] };
  }

  /** What `getOwnProfile` answers; set by a test. Null throws, as a provider that cannot say. */
  ownProfile: OwnProfile | null = {
    providerId: "me",
    linkedinUrl: "https://www.linkedin.com/in/test-rep",
    firstName: "Test",
    lastName: "Rep",
    headline: "Founder at Test Co",
    about: null,
    location: null,
    experience: [],
  };

  async getOwnProfile(): Promise<OwnProfile> {
    if (!this.ownProfile) throw new Error("own profile unavailable");
    return this.ownProfile;
  }

  /** Company pages by identifier, for a test to set. */
  companies: Record<string, ProviderCompany> = {};
  readonly companyReads: string[] = [];

  async getCompany(input: { accountId: string; identifier: string }): Promise<ProviderCompany> {
    this.companyReads.push(input.identifier);
    const found = this.companies[input.identifier];
    if (!found) throw new Error("404 company not found");
    return found;
  }

  /**
   * Set by a test to make the provider refuse a send the way LinkedIn does —
   * a 422 naming the member, not a network failure. That sentence is the most
   * useful thing this product can show somebody, so it has to be reachable.
   */
  invitationError: Error | null = null;

  /**
   * A refusal *returned* rather than thrown, which is what the real adapter
   * does with a 422 — it catches and answers `{ ok: false, error }`.
   *
   * Both paths are real and they are handled differently, so the double has to
   * offer both. Every refusal this deployment has actually been handed arrived
   * this way, and a test that could only throw exercised the branch LinkedIn
   * does not use.
   */
  invitationRefusal: string | null = null;
  /**
   * Refuse only invitations that carry a note, as LinkedIn does once a free
   * account has used its monthly notes: in the same words as a throttle.
   */
  noteRefusal: string | null = null;

  async sendInvitation(input: { accountId: string; providerId: string; note?: string }): Promise<ActionResult> {
    if (this.invitationError) throw this.invitationError;
    if (this.invitationRefusal) return { ok: false, error: this.invitationRefusal };
    if (this.noteRefusal && input.note) return { ok: false, error: this.noteRefusal };
    this.sentInvitations.push(input);
    return { ok: true, providerId: `inv_${this.sentInvitations.length}` };
  }

  /** What the provider would say this account still has outstanding. */
  pendingInvitations: PendingInvitation[] = [];

  async listPendingInvitations(): Promise<{
    invitations: PendingInvitation[];
    raw: unknown;
    truncated: boolean;
  }> {
    return {
      invitations: this.pendingInvitations,
      raw: { items: this.pendingInvitations },
      truncated: false,
    };
  }

  async withdrawInvitation(): Promise<ActionResult> {
    return { ok: true };
  }

  /** Accounts released through `deleteAccount`, in order. */
  deletedAccounts: string[] = [];

  async deleteAccount(accountId: string): Promise<ActionResult> {
    this.deletedAccounts.push(accountId);
    return { ok: true };
  }

  async sendMessage(input: { accountId: string; chatId?: string; providerId?: string; text: string }): Promise<ActionResult> {
    this.sentMessages.push(input);
    return {
      ok: true,
      providerId: `msg_${this.sentMessages.length}`,
      chatId: input.chatId ?? (input.providerId ? `chat_${input.providerId}` : undefined),
    };
  }

  /** Posts this mock was asked to publish, so a test can read them back. */
  publishedPosts: PublishPostInput[] = [];

  async publishPost(input: PublishPostInput): Promise<ActionResult> {
    this.publishedPosts.push(input);
    return { ok: true, providerId: `post_${this.publishedPosts.length}` };
  }

  /** Each person's posts, by provider id, for a test to set. */
  posts: Record<string, ProviderPost[]> = {};
  reactions: Array<{ accountId: string; postId: string; reaction: PostReaction }> = [];
  comments: Array<{ accountId: string; postId: string; text: string }> = [];
  /** Set to make the next reaction or comment fail with this provider sentence. */
  engageError: string | null = null;
  /** What the provider says about the account alongside a refusal. */
  engageHealth: ActionResult["health"] | undefined = undefined;

  async listPosts(input: { accountId: string; userId: string; limit?: number }): Promise<ProviderPost[]> {
    return (this.posts[input.userId] ?? []).slice(0, input.limit ?? 5);
  }

  async reactToPost(input: { accountId: string; postId: string; reaction: PostReaction }): Promise<ActionResult> {
    if (this.engageError) return { ok: false, error: this.engageError, health: this.engageHealth };
    this.reactions.push(input);
    return { ok: true };
  }

  async commentOnPost(input: { accountId: string; postId: string; text: string }): Promise<ActionResult> {
    if (this.engageError) return { ok: false, error: this.engageError, health: this.engageHealth };
    this.comments.push(input);
    return { ok: true };
  }

  /** Chats the mock holds, by id; a chat it does not know has no history. */
  chatHistory = new Map<string, ChatHistoryMessage[]>();

  /** People besides the account in each chat; one when the mock is not told. */
  chatOthers = new Map<string, number>();

  async countChatOthers(input: { chatId: string }): Promise<number> {
    return this.chatOthers.get(input.chatId) ?? 1;
  }

  /** Chats a test marked as refusing replies; every other chat is replyable. */
  chatInfo = new Map<string, ChatInfo>();
  /** Set to make `getChatInfo` throw, as a provider that could not be asked. */
  chatInfoError: string | null = null;

  async getChatInfo(input: { chatId: string }): Promise<ChatInfo> {
    if (this.chatInfoError) throw new Error(this.chatInfoError);
    return this.chatInfo.get(input.chatId) ?? { replyable: true, reason: null };
  }

  async getChatHistory(input: { chatId: string }): Promise<ChatHistoryMessage[]> {
    return this.chatHistory.get(input.chatId) ?? [];
  }

  async listNewMessages(): Promise<InboundMessage[]> {
    const out = this.inbox;
    this.inbox = [];
    return out;
  }

  parseWebhook(input: { body: string }): InboundMessage[] {
    const parsed: unknown = JSON.parse(input.body);
    return Array.isArray(parsed) ? (parsed as InboundMessage[]) : [parsed as InboundMessage];
  }
}
