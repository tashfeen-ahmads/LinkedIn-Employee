-- Indexes for foreign keys and hot query paths (audit 14 Dec 2026).
--
-- Supabase's performance advisor listed 55 foreign keys in schema `le` with no
-- index leading on them. A foreign key with no index makes every delete or
-- key update on the parent scan the child table, and every join or filter on
-- that column a sequential scan. The hot tables (messages, conversations,
-- campaign_prospects, events, prospects, reply_drafts, engagement_actions,
-- campaigns) are indexed here; the rest are tables of a few dozen rows written
-- by people (platform admins, announcements, tickets, exclusions' authors) and
-- are left deliberately, because an index nobody reads is a cost on every write.
--
-- The second half indexes the queries the worker runs every hour or every
-- quarter hour without one: events by subject and name (withdraw, refill,
-- note fills, pending searches, inbound), events by name and time (Issues,
-- the console), invitations sent per campaign by time (the pacing loop's
-- "sent today", Needs you), the inbound sender and chat lookups, and the
-- per-workspace message count behind platform_workspace_stats().
--
-- Plain CREATE INDEX IF NOT EXISTS, not CONCURRENTLY: `supabase db push` and
-- scripts/schema-install.mjs both run each migration inside a transaction,
-- where CONCURRENTLY is refused. Each build holds a SHARE lock on its table
-- (reads go on, writes wait) for as long as the build takes. At today's sizes
-- (the largest table, events, is about 25,000 rows) that is well under a
-- second per index. Apply outside the rep's sending hours all the same.

-- ── Foreign keys on hot tables ──────────────────────────────────────────────

-- campaign_prospects: the embed from prospects, erasing a prospect, rule 24's
-- "already on another campaign".
create index if not exists campaign_prospects_prospect_idx on campaign_prospects (prospect_id);

-- conversations: by prospect (every inbound match), by campaign (cards, needs
-- you), and by account and chat (findByChat on every inbound message; it also
-- covers the account foreign key).
create index if not exists conversations_prospect_idx on conversations (prospect_id);
create index if not exists conversations_campaign_idx on conversations (campaign_id) where campaign_id is not null;
create index if not exists conversations_account_chat_idx on conversations (linkedin_account_id, provider_chat_id);
create index if not exists conversations_held_slot_rep_idx on conversations (held_slot_rep_user_id) where held_slot_rep_user_id is not null;

-- messages: who approved it (rule 72), and the per-workspace outbound count
-- in platform_workspace_stats(), which had no index without a provider id.
create index if not exists messages_approved_by_idx on messages (approved_by) where approved_by is not null;
create index if not exists messages_workspace_direction_idx on messages (workspace_id, direction);

-- reply_drafts
create index if not exists reply_drafts_in_reply_to_idx on reply_drafts (in_reply_to) where in_reply_to is not null;
create index if not exists reply_drafts_resolved_by_idx on reply_drafts (resolved_by) where resolved_by is not null;

-- events
create index if not exists events_actor_idx on events (actor_user_id) where actor_user_id is not null;

-- prospects: by strategy (rule 26's set null on a deleted strategy), by owner,
-- and by LinkedIn id within a workspace (findSender, every inbound message).
create index if not exists prospects_customer_profile_idx on prospects (customer_profile_id) where customer_profile_id is not null;
create index if not exists prospects_owner_idx on prospects (owner_user_id) where owner_user_id is not null;
create index if not exists prospects_workspace_provider_idx on prospects (workspace_id, provider_id) where provider_id is not null;

-- engagement_actions
create index if not exists engagement_actions_prospect_idx on engagement_actions (prospect_id) where prospect_id is not null;
create index if not exists engagement_actions_campaign_idx on engagement_actions (campaign_id) where campaign_id is not null;

-- campaigns: siblings on one account (every campaign page and card), by
-- strategy, by owner, by call to action.
create index if not exists campaigns_account_idx on campaigns (linkedin_account_id);
create index if not exists campaigns_customer_profile_idx on campaigns (customer_profile_id) where customer_profile_id is not null;
create index if not exists campaigns_owner_idx on campaigns (owner_user_id);
create index if not exists campaigns_cta_idx on campaigns (cta_id) where cta_id is not null;

-- The rest of the campaign tree.
create index if not exists campaign_steps_workspace_idx on campaign_steps (workspace_id);
create index if not exists campaign_variants_workspace_idx on campaign_variants (workspace_id);
create index if not exists campaign_variants_pitch_idx on campaign_variants (pitch_id) where pitch_id is not null;
create index if not exists campaign_variants_hook_idx on campaign_variants (hook_id) where hook_id is not null;
create index if not exists customer_profiles_business_idx on customer_profiles (business_profile_id);
create index if not exists customer_profiles_cta_idx on customer_profiles (cta_id) where cta_id is not null;

-- Read by user on every request: memberships through current_workspace_ids()
-- in every RLS policy, accounts and posts by their owner.
create index if not exists memberships_user_idx on memberships (user_id);
create index if not exists linkedin_accounts_user_idx on linkedin_accounts (user_id);
create index if not exists linkedin_posts_user_idx on linkedin_posts (user_id);
create index if not exists linkedin_posts_business_idx on linkedin_posts (business_profile_id) where business_profile_id is not null;

-- Meetings and booking.
create index if not exists meetings_prospect_idx on meetings (prospect_id) where prospect_id is not null;
create index if not exists meetings_conversation_idx on meetings (conversation_id) where conversation_id is not null;
create index if not exists booking_links_conversation_idx on booking_links (conversation_id) where conversation_id is not null;
create index if not exists booking_links_prospect_idx on booking_links (prospect_id) where prospect_id is not null;
create index if not exists booking_links_meeting_idx on booking_links (meeting_id) where meeting_id is not null;
create index if not exists booking_links_rep_idx on booking_links (rep_user_id);

-- ── Hot query paths ────────────────────────────────────────────────────────

-- events by subject: withdraw (hourly, per account), refill, fillMissingNotes,
-- pending searches, and the inbound "already recorded for this chat" check.
create index if not exists events_subject_name_created_idx on events (subject_id, name, created_at desc) where subject_id is not null;
-- events by name across workspaces: Issues, the console's counts and funnel.
create index if not exists events_name_created_idx on events (name, created_at desc);

-- Invitations per campaign by time: the pacing loop's "sent today" every five
-- minutes, Needs you's quiet-campaign check, a month's notes.
create index if not exists campaign_prospects_campaign_invited_idx on campaign_prospects (campaign_id, invited_at) where invited_at is not null;

-- Issues: failing model calls in the last day, and email claims never sent.
create index if not exists llm_calls_errors_idx on llm_calls (created_at desc) where error is not null;
create index if not exists email_sends_claimed_idx on email_sends (created_at) where status = 'claimed';
