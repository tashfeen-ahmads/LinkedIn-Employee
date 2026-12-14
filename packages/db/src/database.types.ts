/**
 * Hand-maintained subset of the generated Supabase types.
 *
 * Kept by hand rather than generated: `supabase gen types` emits the `public`
 * schema, and ours is not `public` — see DB_SCHEMA in client.ts. Add a column
 * to a migration and add it here in the same commit, or the query that reads it
 * infers as `never` and the error lands three files away.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type MembershipRole = "owner" | "admin" | "manager" | "rep";
export type LinkedinAccountStatus =
  | "connecting"
  | "active"
  | "paused"
  | "warning"
  | "restricted"
  | "reauth_required"
  | "disconnected";
export type CampaignStatus = "draft" | "running" | "paused" | "completed" | "archived";
export type CampaignProspectStatusDb =
  | "queued"
  | "invited"
  | "accepted"
  | "messaged_1"
  | "messaged_2"
  | "messaged_3"
  | "replied"
  | "positive"
  | "negative"
  | "meeting_booked"
  | "closed"
  | "opted_out"
  | "failed";
export type MessageDirection = "outbound" | "inbound";
export type MessageSource = "human" | "agent";
export type ReplyModeDb = "approval" | "autopilot";
export type IntegrationKind =
  | "hubspot"
  | "salesforce"
  | "google_calendar"
  | "microsoft_calendar"
  | "slack"
  | "webhook";

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type SubscriptionStatus = "active" | "trialing" | "past_due" | "canceled" | "unpaid";

/** Mirrors the exclusion_kind enum; the matching rules live in @le/shared. */
export type ExclusionKindDb = "company" | "person";

export type WorkspaceRow = {
  /**
   * Answers from onboarding that had nowhere to live yet (migration 0038).
   *
   * The sending window and the Sales Navigator tick belong to the LinkedIn
   * account, which does not exist at signup. This is the holding area, not a
   * source of truth: once the account row is made it takes these and
   * `linkedin_accounts.working_hours` is the answer from then on.
   */
  onboarding: { workingHours: { start: number; end: number; days: number[] } | null; hasSalesNavigator: boolean; autonomy: string } | null;
  id: string;
  name: string;
  slug: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan: string;
  trial_ends_at: string | null;
  subscription_status: SubscriptionStatus | null;
  seats: number;
  current_period_end: string | null;
  /** Monthly or yearly, once a plan is paid for (migration 0052). */
  billing_interval: "month" | "year" | null;
  cancel_at_period_end: boolean;
  /** Like and comment on prospects' posts (migration 0053). */
  engage_posts: boolean;
  engage_comments: boolean;
  publish_posts: boolean;
  /** When the newest Stripe event applied here was created, so a late older one never wins. */
  last_billing_event_at: string | null;
  data_retention_days: number;
  /** The company's own colours as hex codes (migration 0060), for post graphics. */
  brand_primary: string | null;
  brand_accent: string | null;
  console_hidden: boolean;
  auto_send_after_hours: number | null;
  /** Withdraw invitations over three weeks old sent outside Nora (migration 0063). */
  withdraw_old_invites: boolean;
  created_at: string;
};

export type EngagementActionRow = {
  id: string;
  workspace_id: string;
  linkedin_account_id: string;
  prospect_id: string | null;
  campaign_id: string | null;
  post_id: string;
  post_url: string | null;
  post_excerpt: string | null;
  post_at: string | null;
  kind: "reaction" | "comment";
  reaction_type: string | null;
  body: string | null;
  grounding: string | null;
  prompt_version: string | null;
  status: "queued" | "sending" | "sent" | "skipped" | "failed";
  reason: string | null;
  scheduled_for: string | null;
  sent_at: string | null;
  created_at: string;
};

export type InvitationRow = {
  id: string;
  workspace_id: string;
  email: string;
  role: MembershipRole;
  token: string;
  invited_by: string | null;
  expires_at: string;
  accepted_at: string | null;
  accepted_by: string | null;
  revoked_at: string | null;
  created_at: string;
};

export type ExclusionRow = {
  id: string;
  workspace_id: string;
  kind: ExclusionKindDb;
  value: string;
  raw_value: string;
  reason: string | null;
  created_by: string | null;
  created_at: string;
};

export type BillingEventRow = {
  id: string;
  workspace_id: string | null;
  type: string;
  stripe_created_at: string | null;
  payload: Json;
  processed_at: string;
};

export type ProfileRow = {
  /**
   * The rep's own scheduling link, when they use one.
   *
   * A booking made there is invisible to this product — no webhook, nothing to
   * poll — so a campaign relying on it cannot report meetings automatically,
   * and every screen that shows the funnel says so.
   */
  booking_url: string | null;
  id: string;
  email: string;
  full_name: string | null;
  /**
   * The handle somebody chose at signup (migration 0037).
   *
   * `citext` with a unique index, so "Sam" and "sam" are one account rather
   * than two. Nullable because every account that predates the column has
   * none, and inventing a handle nobody chose is worse than an empty field
   * they can fill.
   */
  username: string | null;
  /** Business address, collected at signup and editable on the profile. */
  address: string | null;
  avatar_url: string | null;
  bio: string | null;
  timezone: string;
  /**
   * Set by the one-click unsubscribe link (migration 0040). While set, no
   * lifecycle or announcement email reaches this person; transactional email —
   * a welcome, an invitation, a paused account — is unaffected.
   */
  marketing_opt_out_at: string | null;
  /** Onboarding steps this person confirmed, by workspace id (migration 0049, rule 65). */
  setup_confirmed: unknown;
  created_at: string;
};

export type MembershipRow = {
  id: string;
  workspace_id: string;
  user_id: string;
  role: MembershipRole;
  created_at: string;
};

export type LinkedinAccountRow = {
  id: string;
  workspace_id: string;
  user_id: string;
  provider: string;
  provider_account_id: string | null;
  /**
   * An account id that arrived on this rep's own signed return from LinkedIn's
   * sign-in but could not be claimed then — usually because the provider's
   * account list had not caught up (migration 0055). The refresh and nightly
   * recovery retry the claim with it. Never matched by display name.
   */
  pending_provider_account_id: string | null;
  linkedin_member_id: string | null;
  display_name: string | null;
  profile_url: string | null;
  /** The rep's own LinkedIn profile, read from `users/me` (migration 0066). */
  own_profile: Json | null;
  own_profile_read_at: string | null;
  has_sales_navigator: boolean;
  status: LinkedinAccountStatus;
  status_detail: string | null;
  connected_at: string | null;
  paused_at: string | null;
  invites_today: number;
  invites_this_week: number;
  messages_today: number;
  counters_reset_on: string | null;
  last_action_at: string | null;
  /** Day zero of the warm-up ramp. Null until the account has sent anything. */
  first_action_at: string | null;
  working_hours: Json;
  /**
   * While this is in the future the account sends no invitations at all.
   *
   * Set when the provider refuses with a retryable throttle — LinkedIn's
   * "temporary provider limit, please try again later" — and cleared only by
   * time passing. It is not the rate limiter, which is the pace we chose; this
   * is the platform refusing outright, and it belongs to the account because
   * that is what LinkedIn is forming an opinion about.
   */
  /** Profile views spent today; its own allowance, reset with the daily ones. */
  profile_views_today: number;
  reactions_today: number;
  comments_today: number;
  invites_paused_until: string | null;
  invites_paused_reason: string | null;
  /**
   * How many account-wide refusals in a row, since the last accepted invitation.
   *
   * It doubles the cooldown. A flat wait is right the first time and wrong
   * every time after it: an account LinkedIn keeps refusing was probed again
   * on exactly the same schedule for ever, which is a constant knock on a door
   * that has been shut. Reset by a send that works and by nothing else — the
   * only evidence LinkedIn is accepting invitations again is LinkedIn
   * accepting one.
   */
  invite_throttle_streak: number;
  /**
   * Invitations by the rep's own date, the last eight days (migration 0042).
   * The weekly ceiling is the sum of the last seven: LinkedIn's week is a
   * rolling window, not the calendar's.
   */
  invites_by_day: Json;
  /** How many invitations LinkedIn holds unanswered, sampled hourly (migration 0063). */
  pending_invites: number | null;
  pending_invites_at: string | null;
  /** A paid plan (Premium or Sales Navigator): no monthly note limit. Migration 0045. */
  has_premium: boolean;
  /** What the provider reported, kept apart from what the rep said. */
  plan_detected: "basic" | "premium" | "sales_navigator" | null;
  plan_checked_at: string | null;
  /** The rep's local month (YYYY-MM) in which LinkedIn refused a note. */
  notes_exhausted_month: string | null;
  created_at: string;
};

export type LinkedInPostRow = {
  id: string;
  workspace_id: string;
  user_id: string;
  business_profile_id: string | null;
  body: string;
  facts_used: Json;
  status: string;
  approved_at: string | null;
  approved_by: string | null;
  scheduled_for: string | null;
  published_at: string | null;
  provider_post_id: string | null;
  error: string | null;
  /** Published with a designed graphic (migration 0060). */
  graphic_enabled: boolean;
  graphic_headline: string | null;
  graphic_style: "brand" | "light" | "dark";
  /** The picture as structure drawn from the post (migration 0061). */
  graphic_spec: Json | null;
  /** How-to, industry update, myth vs fact and so on. */
  format: string | null;
  created_at: string;
  updated_at: string;
};
/** The graphic exactly as it was approved, read by the publish sweep. */
export type LinkedInPostGraphicRow = {
  post_id: string;
  workspace_id: string;
  png_base64: string;
  created_at: string;
};
export type BusinessProfileRow = {
  id: string;
  workspace_id: string;
  website_url: string | null;
  linkedin_company_url: string | null;
  spec: Json;
  approved_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** One "Scrape my website" run (migration 0066). A draft until confirmed. */
export type WebsiteResearchRow = {
  id: string;
  workspace_id: string;
  business_profile_id: string | null;
  requested_by: string | null;
  url: string;
  status: "queued" | "reading" | "extracting" | "done" | "failed";
  pages_read: number;
  pages: Json;
  pages_failed: Json;
  blocked_by_robots: Json;
  script_only: boolean;
  facts: Json | null;
  error: string | null;
  prompt_version: string | null;
  confirmed_at: string | null;
  confirmed_by: string | null;
  created_at: string;
  finished_at: string | null;
};

/** One prospect's research file, read once before the first touch (migration 0066). */
export type ProspectResearchRow = {
  prospect_id: string;
  workspace_id: string;
  linkedin_account_id: string | null;
  status: "done" | "partial" | "skipped" | "failed";
  profile: Json | null;
  posts: Json;
  company: Json | null;
  company_site: Json | null;
  hooks: Json;
  reads_spent: number;
  prompt_version: string | null;
  researched_at: string;
};

export type CustomerProfileRow = {
  /**
   * What campaigns built from this strategy ask for.
   *
   * On the strategy rather than only on the campaign because the copy is
   * written toward the ask: a sequence built for a call and then switched to a
   * link is a sequence whose first two messages were arguing for something
   * else.
   */
  cta_kind: "meeting" | "link" | "reply";
  cta_label: string | null;
  cta_url: string | null;
  id: string;
  workspace_id: string;
  business_profile_id: string;
  name: string;
  spec: Json;
  priority: number;
  do_not_pursue: boolean;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
  /** The workspace CTA this strategy's campaigns inherit. */
  cta_id: string | null;
  /**
   * Where this strategy's own search had got to, for a search that built no
   * campaign (migration 0042). Opaque, and read only by the targeting job.
   */
  search_position: Json | null;
};

export type ProspectRow = {
  id: string;
  workspace_id: string;
  /**
   * The strategy whose search found this person, or null for anybody found
   * before the link existed or imported by hand.
   *
   * Single-valued by construction rather than by simplification: targeting
   * excludes everyone the workspace already knows, so the first strategy to
   * reach a person is the only one that ever can.
   */
  customer_profile_id: string | null;
  linkedin_url: string;
  provider_id: string | null;
  first_name: string | null;
  last_name: string | null;
  headline: string | null;
  title: string | null;
  company: string | null;
  company_size: string | null;
  industry: string | null;
  location: string | null;
  about: string | null;
  fit_score: number | null;
  fit_reasons: Json;
  intent_score: number | null;
  signals: Json;
  owner_user_id: string | null;
  last_contacted_at: string | null;
  /** When this workspace last liked or commented on their posts (migration 0053). */
  last_engaged_at: string | null;
  posts_checked_at: string | null;
  do_not_contact: boolean;
  do_not_contact_reason: string | null;
  crm_contact_id: string | null;
  created_at: string;
  updated_at: string;
};

export type CampaignRow = {
  id: string;
  workspace_id: string;
  customer_profile_id: string | null;
  linkedin_account_id: string;
  owner_user_id: string;
  name: string;
  status: CampaignStatus;
  connection_note: string;
  /** What this campaign is asking for. Decides the copy, the Reply Agent's goal, and the funnel's last stage. */
  cta_kind: "meeting" | "link" | "reply";
  cta_label: string | null;
  /** The destination for a link campaign. Stored plainly and never rewritten to count clicks. */
  cta_url: string | null;
  /**
   * The workspace CTA this campaign points at, when it uses one. Read through
   * at send time, so correcting a URL fixes every campaign using it without
   * rewriting copy a human already approved. Null falls back to the columns
   * above, which is what a campaign built before the library carries.
   */
  cta_id: string | null;
  daily_invite_cap: number;
  /**
   * Look at each prospect's profile before inviting them.
   *
   * Per campaign rather than per workspace, because it is a decision about a
   * list: a campaign built from people who already know the rep does not need
   * it, and it spends a real daily allowance.
   */
  warm_up: boolean;
  reply_mode: ReplyModeDb;
  rules: Json;
  stop_conditions: Json;
  /** Where the prospect search had got to, so it can be continued. Opaque. */
  search_cursor: string | null;
  /** The search has no more people to give — not merely none new this run. */
  search_exhausted: boolean;
  searched_at: string | null;
  launched_at: string | null;
  created_at: string;
  updated_at: string;
  /** The agent this belongs to. Null means workspace-wide, which is what every row was before agents existed. */
  agent_id: string | null;
};

export type CampaignStepRow = {
  id: string;
  workspace_id: string;
  campaign_id: string;
  /**
   * The angle this step belongs to, or null for the campaign-wide step used by
   * anybody who was assigned no angle.
   */
  variant_id: string | null;
  step_number: number;
  delay_days: number;
  message: string;
  /** Which prompt wrote it; null when a person wrote or edited it (migration 0059). */
  prompt_version: string | null;
};

/**
 * One angle a campaign is testing against the others.
 *
 * The angle is the variable, not the words: every prospect receives a note
 * written from their own details, so what a group of them shares is the pain
 * named and the reason for reaching out.
 */
export type CampaignVariantRow = {
  id: string;
  workspace_id: string;
  campaign_id: string;
  name: string;
  angle: string;
  pain_point: string | null;
  /** This angle's fallback note, used when the writer produced none. */
  connection_note: string;
  /** Retired angles stop being assigned; they are never deleted while they hold results. */
  enabled: boolean;
  /** This angle's own pitch, so the opener and the offer are one voice. */
  pitch_id: string | null;
  /** This angle's own opener, so the first line and the offer are one voice. */
  hook_id: string | null;
  created_at: string;
};

export type CampaignProspectRow = {
  id: string;
  workspace_id: string;
  campaign_id: string;
  prospect_id: string;
  /**
   * The angle this person was written for, fixed when the list was built and
   * never reassigned: reassignment would attribute an outcome to an angle that
   * did not produce it.
   */
  variant_id: string | null;
  status: CampaignProspectStatusDb;
  status_reason: string | null;
  invitation_id: string | null;
  invited_at: string | null;
  /** When this prospect's profile was viewed, or null if it was not. */
  warmed_at: string | null;
  accepted_at: string | null;
  last_step_sent: number;
  next_action_at: string | null;
  replied_at: string | null;
  closed_at: string | null;
  /**
   * The connection note written for this one person. Null falls back to the
   * campaign's template, which is what every campaign created before this
   * existed does.
   */
  invite_note: string | null;
  invite_note_prompt_version: string | null;
  /** The first message after acceptance, written for this person (migration 0051). Null uses step 1. */
  first_message: string | null;
  first_message_prompt_version: string | null;
  /** Follow-ups written for this person, keyed by step number (migration 0066). */
  follow_ups: Json | null;
  follow_ups_prompt_version: string | null;
  /** Which research the personal note leaned on (migration 0066). */
  research_citations: Json | null;
  /** Which of the prospect's own details the note leaned on. */
  invite_note_grounding: string[];
  /** The model said this prospect's details were too thin to be specific. */
  invite_note_thin: boolean;
  /** A human rewrote it; the agent must not overwrite it. */
  invite_note_edited: boolean;
  /**
   * A send in progress holds the row, so a second job or a second press of
   * Send one now cannot invite the same person again. A lease, not a flag.
   */
  invite_claimed_at: string | null;
  /** How many times LinkedIn refused to invite this person, about them. */
  invite_refusals: number;
  /** Whether the invitation carried a note. Null before migration 0045. */
  invite_note_sent: boolean | null;
  created_at: string;
  updated_at: string;
};

export type ConversationRow = {
  id: string;
  workspace_id: string;
  prospect_id: string;
  linkedin_account_id: string;
  campaign_id: string | null;
  provider_chat_id: string | null;
  last_message_at: string | null;
  needs_human: boolean;
  needs_human_reason: string | null;
  /** Why it is waiting: a reply to approve, or a meeting to book by hand. */
  /*
   * A third kind, because there are three acts.
   *
   * `copy` is a hold that is not about this conversation: a follow-up built from
   * {{pitch}} with no approved pitch behind it (rule 40). It used to be flagged
   * as a reply, so it appeared in the inbox as a conversation needing an answer
   * with no draft in it — and `clearHold(id, "reply")` matched it, so sending a
   * manual reply cleared a hold that was never about replying.
   */
  needs_human_kind: "reply" | "booking" | "copy" | null;
  /**
   * The accepted time a booking hold is waiting on (migration 0052). Set when
   * the time was free and offered and a person has to confirm it; "Mark
   * booked" writes the meeting from it. Null on every other hold.
   */
  held_slot_starts_at: string | null;
  held_slot_ends_at: string | null;
  held_slot_rep_user_id: string | null;
  /**
   * LinkedIn will not take a reply in this conversation (migration 0068): a
   * sponsored message, an InMail advert or a notice. Set on a refusal or from
   * the chat itself; the inbox explains it and offers "mark handled".
   */
  unreplyable_at: string | null;
  /** Plain words for the inbox (rule 54). */
  unreplyable_reason: string | null;
  created_at: string;
};

export type MessageRow = {
  id: string;
  workspace_id: string;
  conversation_id: string;
  direction: MessageDirection;
  source: MessageSource;
  body: string;
  provider_message_id: string | null;
  classification: Json | null;
  prompt_version: string | null;
  approved_by: string | null;
  sent_at: string | null;
  created_at: string;
};

export type ReplyDraftRow = {
  id: string;
  workspace_id: string;
  conversation_id: string;
  in_reply_to: string | null;
  body: string;
  proposes_meeting: boolean;
  proposed_slots: Json;
  unanswered_questions: Json;
  prompt_version: string;
  status: string;
  resolved_by: string | null;
  resolved_at: string | null;
  /** When a worker claimed it for sending (migration 0064). */
  sending_at: string | null;
  auto_send_at: string | null;
  created_at: string;
};

export type MeetingRow = {
  id: string;
  workspace_id: string;
  prospect_id: string;
  conversation_id: string | null;
  rep_user_id: string;
  starts_at: string;
  ends_at: string;
  calendar_event_id: string | null;
  meeting_url: string | null;
  brief: Json | null;
  crm_event_id: string | null;
  status: string;
  created_at: string;
  /** The name and address the prospect gave for the invitation, if they booked it. */
  attendee_name: string | null;
  attendee_email: string | null;
  /** "agent" when a reply accepted an offered time, "link" from the booking page. */
  booked_via: string;
  cancelled_at: string | null;
  cancel_reason: string | null;
};

/** One rep's booking rules. See migration 0012. */
export type AvailabilityRow = {
  id: string;
  workspace_id: string;
  user_id: string;
  timezone: string;
  working_hours: Json;
  meeting_minutes: number;
  min_notice_hours: number;
  buffer_minutes: number;
  max_per_day: number;
  location: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * Time the rep is not available. Without an external calendar to read, this is
 * the only thing between a prospect and a double booking.
 */
export type AvailabilityBlackoutRow = {
  id: string;
  workspace_id: string;
  user_id: string;
  starts_at: string;
  ends_at: string;
  reason: string | null;
  created_at: string;
};

/** One link, one prospect. The token is the whole authorisation. */
export type BookingLinkRow = {
  id: string;
  workspace_id: string;
  rep_user_id: string;
  prospect_id: string;
  conversation_id: string | null;
  token: string;
  expires_at: string;
  meeting_id: string | null;
  used_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

/**
 * A published .ics address, and how the last read of it went. See migration
 * 0013. `url_encrypted` is a bearer credential: the web app must never select
 * it, and nothing may log it.
 */
export type CalendarFeedRow = {
  id: string;
  workspace_id: string;
  user_id: string;
  url_encrypted: string;
  url_host: string;
  status: string;
  last_synced_at: string | null;
  last_error: string | null;
  event_count: number;
  created_at: string;
  updated_at: string;
};

/** Busy intervals the last successful read of a feed produced. */
export type CalendarFeedBusyRow = {
  id: string;
  workspace_id: string;
  user_id: string;
  feed_id: string;
  starts_at: string;
  ends_at: string;
};

export type IntegrationRow = {
  id: string;
  workspace_id: string;
  kind: IntegrationKind;
  user_id: string | null;
  external_account_id: string | null;
  credentials_encrypted: string | null;
  config: Json;
  status: string;
  created_at: string;
  /** Migration 0069: the last write the CRM accepted, and the last it refused, in words. */
  last_synced_at: string | null;
  last_error: string | null;
  last_error_at: string | null;
};

export type KnowledgeDocumentRow = {
  id: string;
  workspace_id: string;
  title: string;
  content: string;
  source: string | null;
  created_at: string;
  /** The agent this belongs to. Null means workspace-wide, which is what every row was before agents existed. */
  agent_id: string | null;
};

export type EventRow = {
  id: number;
  workspace_id: string;
  name: string;
  actor_user_id: string | null;
  subject_type: string | null;
  subject_id: string | null;
  payload: Json;
  created_at: string;
};

/**
 * The last run of a worker loop, so its silence can be told from its absence.
 *
 * Deployment-wide rather than tenanted, and holding no customer data: it exists
 * so a member can see whether the thing that sends their messages is alive.
 */
export type WorkerHeartbeatRow = {
  name: string;
  beat_at: string;
  detail: Json;
};

/**
 * Somebody saying "this is broken", with what the product believed at the time.
 *
 * Every failure this deployment hit needed the same three facts to diagnose:
 * which workspace, what they were doing, and what the product thought was true
 * at that moment. The first two are always in the message somewhere. The third
 * never was, and the person raising the ticket does not know which of those
 * facts matters and should not have to.
 */
/**
 * A destination a workspace keeps and a campaign picks.
 *
 * The goal used to be three loose columns on the campaign, which works for a
 * business with one ask. Nobody has one ask — a URL changed in one place
 * stayed wrong in four, and no screen could say which campaigns pointed where.
 */
export type CtaRow = {
  id: string;
  workspace_id: string;
  name: string;
  kind: "meeting" | "link" | "reply";
  label: string | null;
  url: string | null;
  /** Out of the picker, still readable by the campaigns that used it. */
  archived_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * The offer, written once and made to everybody.
 *
 * One row per workspace. A campaign varies the angle it opens with and the
 * person the note is addressed to; what is being sold is the same in all of
 * them, and a business making two offers to one market cannot read its own
 * reply rate afterwards.
 */
export type PitchRow = {
  id: string;
  workspace_id: string;
  /** What a rep calls it in a picker: "Referral leakage", not "pitch 3". */
  name: string;
  body: string;
  /** What a prospect assigned no angle hears. At most one per workspace. */
  is_default: boolean;
  /** Which bet this line places, written to the rep rather than the prospect. */
  angle: string | null;
  written_by: "agent" | "human";
  /** Each claim the pitch makes, quoted from the material it was given. */
  facts_used: string[] | null;
  /** Null until a person has read these exact words. Editing clears it. */
  approved_at: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
  /** The agent this belongs to. Null means workspace-wide, which is what every row was before agents existed. */
  agent_id: string | null;
};

/**
 * One approved opening line.
 *
 * The same row a pitch gets, for the same reason: a line that reaches real
 * people has to be approvable, retirable and attachable on its own, rather
 * than living inside a strategy's jsonb where none of those are possible.
 */
export type HookRow = {
  id: string;
  workspace_id: string;
  name: string;
  body: string;
  /** Which bet it places, written to the rep rather than the prospect. */
  angle: string | null;
  written_by: "agent" | "human";
  /** Null until a person has read these exact words. Editing clears it. */
  approved_at: string | null;
  approved_by: string | null;
  /** What an angle with no opener of its own leans on. One per workspace. */
  is_default: boolean;
  created_at: string;
  updated_at: string;
  /** The agent this belongs to. Null means workspace-wide, which is what every row was before agents existed. */
  agent_id: string | null;
};

export type AgentRow = {
  id: string;
  workspace_id: string;
  name: string;
  /** Validated against MODEL_PRICING: a model nobody can price cannot be run. */
  model: string | null;
  system_prompt: string | null;
  /** Who the message appears to come from, which is not always a full name. */
  from_name: string | null;
  /**
   * The brand this agent speaks for (migration 0047), overlaid on the
   * workspace's business profile by `businessFor`. Null or an empty
   * description means the workspace's own business.
   */
  brand_name: string | null;
  brand_description: string | null;
  /** AgentPlaybook. Shape enforced in code, never by a check constraint. */
  playbook: Json;
  /** CustomField[] — the merge fields this workspace fills from its own data. */
  custom_fields: Json;
  is_default: boolean;
  /** Retired rather than deleted: a campaign that ran on it must still say so. */
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AgentTestRunRow = {
  id: string;
  workspace_id: string;
  agent_id: string;
  /** The prospect it ran against — a real row, or one typed into the form. */
  subject: Json;
  invite_note: string | null;
  first_message: string | null;
  sample_question: string | null;
  sample_reply: string | null;
  fields_used: Json;
  /** The useful list: fields the copy asked for and the data could not fill. */
  fields_missing: Json;
  model: string | null;
  prompt_version: string | null;
  error: string | null;
  created_by: string | null;
  created_at: string;
};

export type SupportTicketRow = {
  id: string;
  workspace_id: string;
  raised_by: string | null;
  subject: string;
  body: string;
  status: string;
  context: Json;
  answered_at: string | null;
  answer: string | null;
  created_at: string;
  /** Migration 0041: what the support assistant made of it. */
  category: string | null;
  answered_by: "agent" | "operator" | null;
  drafted_at: string | null;
  reopened_at: string | null;
  followup: string | null;
};

/**
 * The support assistant's held draft (migration 0044). Its own table because
 * a member can read every column of their own ticket, and an unsent answer and
 * the reason it was held are the operator's, not the customer's. Readable only
 * by a platform admin; written only by the worker.
 */
export type SupportTicketDraftRow = {
  ticket_id: string;
  workspace_id: string;
  draft_answer: string | null;
  draft_confidence: number | null;
  draft_reason: string | null;
  updated_at: string;
};

/** The one row of platform-wide switches (migration 0041). Written only by the worker. */
export type PlatformSettingsRow = {
  id: boolean;
  outreach_paused_at: string | null;
  outreach_paused_reason: string | null;
  outreach_paused_by: string | null;
  support_autopilot: boolean;
  updated_at: string;
};

/** The operators of this deployment (migration 0010). Written only with the service role. */
export type PlatformAdminRow = {
  user_id: string;
  note: string | null;
  created_at: string;
  /** What this person may do in the console (migration 0054). */
  role: "owner" | "admin" | "support" | "viewer";
  added_by: string | null;
};

/** An admin invited before they had an account (migration 0054). */
export type PlatformAdminInviteRow = {
  email: string;
  role: "owner" | "admin" | "support" | "viewer";
  invited_by: string | null;
  created_at: string;
};

/**
 * One email this product sent to one of its own users (migration 0040).
 *
 * Unique on (user_id, step), and claimed *before* the send: that index is the
 * whole of the never-twice guarantee.
 */
export type EmailSendRow = {
  id: string;
  user_id: string;
  step: string;
  kind: "transactional" | "lifecycle" | "announcement" | "admin";
  recipient: string;
  status: "claimed" | "sent";
  provider_message_id: string | null;
  sent_at: string | null;
  created_at: string;
};

/** A product update an operator wrote in the console (migration 0040). */
export type AnnouncementRow = {
  id: string;
  subject: string;
  body: string;
  cta_label: string | null;
  cta_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  /** Set once, atomically, by the first "send to all"; the button-level guard. */
  send_requested_at: string | null;
  send_requested_by: string | null;
  sent_at: string | null;
  recipients: number | null;
};

export type LlmCallRow = {
  id: number;
  workspace_id: string | null;
  agent: string;
  model: string;
  prompt_version: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  cache_read_tokens: number | null;
  latency_ms: number | null;
  cost_usd: number | null;
  subject_type: string | null;
  subject_id: string | null;
  error: string | null;
  created_at: string;
};

export type Database = {
  // Keyed by the schema the tables actually live in (see DB_SCHEMA in
  // client.ts). Not `public`: this deployment shares its Supabase project with
  // an unrelated product that already owns that schema's `memberships`,
  // `conversations` and `messages`.
  le: {
    Tables: {
      workspaces: Table<WorkspaceRow>;
      billing_events: Table<BillingEventRow>;
      invitations: Table<InvitationRow>;
      exclusions: Table<ExclusionRow>;
      profiles: Table<ProfileRow>;
      memberships: Table<MembershipRow>;
      linkedin_accounts: Table<LinkedinAccountRow>;
      business_profiles: Table<BusinessProfileRow>;
      website_research: Table<WebsiteResearchRow>;
      prospect_research: Table<ProspectResearchRow>;
      customer_profiles: Table<CustomerProfileRow>;
      prospects: Table<ProspectRow>;
      campaigns: Table<CampaignRow>;
      campaign_steps: Table<CampaignStepRow>;
      campaign_prospects: Table<CampaignProspectRow>;
      campaign_variants: Table<CampaignVariantRow>;
      conversations: Table<ConversationRow>;
      messages: Table<MessageRow>;
      reply_drafts: Table<ReplyDraftRow>;
      meetings: Table<MeetingRow>;
      availability: Table<AvailabilityRow>;
      availability_blackouts: Table<AvailabilityBlackoutRow>;
      booking_links: Table<BookingLinkRow>;
      calendar_feeds: Table<CalendarFeedRow>;
      calendar_feed_busy: Table<CalendarFeedBusyRow>;
      integrations: Table<IntegrationRow>;
      knowledge_documents: Table<KnowledgeDocumentRow>;
      events: Table<EventRow>;
      llm_calls: Table<LlmCallRow>;
      ctas: Table<CtaRow>;
      pitches: Table<PitchRow>;
      hooks: Table<HookRow>;
      agents: Table<AgentRow>;
      linkedin_posts: Table<LinkedInPostRow>;
      linkedin_post_graphics: Table<LinkedInPostGraphicRow>;
      engagement_actions: Table<EngagementActionRow>;
      agent_test_runs: Table<AgentTestRunRow>;
      support_tickets: Table<SupportTicketRow>;
      support_ticket_drafts: Table<SupportTicketDraftRow>;
      worker_heartbeats: Table<WorkerHeartbeatRow>;
      platform_admins: Table<PlatformAdminRow>;
      platform_admin_invites: Table<PlatformAdminInviteRow>;
      email_sends: Table<EmailSendRow>;
      announcements: Table<AnnouncementRow>;
      platform_settings: Table<PlatformSettingsRow>;
    };
    // `{ [_ in never]: never }` and not `Record<string, never>`: an index
    // signature here intersects with Tables and collapses every row type to
    // `never`. This is the idiom the Supabase generator emits.
    Views: { [_ in never]: never };
    Functions: {
      record_linkedin_action: {
        Args: { p_account_id: string; p_kind: "invite" | "message" | "profile_view" | "post_reaction" | "post_comment" };
        Returns: { invites_today: number; invites_this_week: number; messages_today: number }[];
      };
      /**
       * Creates a workspace and the caller's owner membership together, and
       * returns the new id. Two writes rather than one because a workspace is
       * only visible to its members: inserted from the client, the row cannot
       * be read back — not even by whoever just created it.
       */
      create_workspace: {
        Args: { p_name: string; p_slug: string; p_full_name?: string | null };
        Returns: string;
      };
      /** Whether the caller is a platform administrator. */
      is_platform_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      platform_admin_role: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      /**
       * Per-workspace counts for the tables an operator may not read row by
       * row — prospects and conversations hold other people's personal data.
       * Returns nothing at all for a caller who is not an admin.
       */
      platform_workspace_stats: {
        Args: Record<string, never>;
        Returns: {
          workspace_id: string;
          prospects: number;
          conversations: number;
          pending_drafts: number;
          messages_sent: number;
        }[];
      };
      /**
       * Model spend per workspace, summed in the database rather than by
       * reading every row of `llm_calls` into the browser tier — that table
       * gains a row per agent call and was the first to cross PostgREST's
       * silent thousand-row cap. `priced_calls` against `calls` says how much
       * of the total is real: an unpriced model stores null, and null is
       * skipped rather than counted as free.
       */
      platform_workspace_spend: {
        Args: Record<string, never>;
        Returns: {
          workspace_id: string;
          spend_usd: number;
          calls: number;
          priced_calls: number;
        }[];
      };
      /**
       * Writes an operator's reply onto a ticket. A definer function rather
       * than an update policy because RLS cannot restrict columns, and the
       * customer's own `subject` and `body` must not change after the fact.
       */
      answer_support_ticket: {
        Args: { p_ticket_id: string; p_answer: string | null; p_status: string };
        Returns: undefined;
      };
      /** "Still stuck": a member reopens their own ticket with what is still wrong. */
      reopen_support_ticket: {
        Args: { p_ticket_id: string; p_followup: string };
        Returns: undefined;
      };
      /** When each named rep last signed in or refreshed a session. Service role only (migration 0048). */
      account_last_seen: {
        Args: { p_user_ids: string[] };
        Returns: { user_id: string; last_seen_at: string | null }[];
      };
      /** Every person on the platform, with their last sign-in. Admins only. */
      platform_users: {
        Args: Record<string, never>;
        Returns: {
          user_id: string;
          email: string;
          full_name: string | null;
          created_at: string;
          last_sign_in_at: string | null;
          marketing_opt_out_at: string | null;
          is_admin: boolean;
        }[];
      };
      /** Model spend by day, agent and model. Admins only. */
      platform_spend_breakdown: {
        Args: { p_days?: number };
        Returns: {
          day: string;
          agent: string;
          model: string;
          calls: number;
          failed: number;
          spend_usd: number;
          unpriced: number;
        }[];
      };
      /** People per campaign per status, counts only. Admins only. */
      platform_campaign_stats: {
        Args: Record<string, never>;
        Returns: { campaign_id: string; status: string; people: number }[];
      };
    };
    Enums: {
      membership_role: MembershipRole;
      linkedin_account_status: LinkedinAccountStatus;
      campaign_status: CampaignStatus;
      campaign_prospect_status: CampaignProspectStatusDb;
      message_direction: MessageDirection;
      message_source: MessageSource;
      reply_mode: ReplyModeDb;
      integration_kind: IntegrationKind;
      subscription_status: SubscriptionStatus;
      exclusion_kind: ExclusionKindDb;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
