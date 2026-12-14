-- Research before writing (rule 73; audit 14 Dec 2026, research-profiling.md).
--
-- Nora wrote to people knowing their headline and almost nothing about the
-- business it was selling for. This migration holds the three things a real
-- SDR reads first: the seller's own website, the rep's own LinkedIn profile,
-- and each prospect's profile, posts, company page and company website.

-- What "Scrape my website" read and found. One row per run. The facts are a
-- draft until the owner confirms them on the review screen: confirming copies
-- them onto `business_profiles.spec.siteFacts` and stamps
-- `business_profiles.approved_at`, which nothing else sets. Pages are kept so
-- the screen can say what was read, what failed and why, and so a later run
-- can be compared with this one.
create table if not exists website_research (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  business_profile_id uuid references business_profiles(id) on delete set null,
  requested_by uuid references auth.users(id) on delete set null,
  url text not null,
  status text not null default 'queued' check (status in ('queued', 'reading', 'extracting', 'done', 'failed')),
  pages_read int not null default 0,
  -- [{ url, title, text, nav, hash }]
  pages jsonb not null default '[]'::jsonb,
  -- [{ url, reason }]
  pages_failed jsonb not null default '[]'::jsonb,
  blocked_by_robots jsonb not null default '[]'::jsonb,
  script_only boolean not null default false,
  -- SiteFacts (packages/shared/src/site-facts.ts), every fact with its source URL.
  facts jsonb,
  error text,
  prompt_version text,
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists website_research_by_workspace
  on website_research (workspace_id, created_at desc);

alter table website_research enable row level security;

-- Members read their own workspace's runs. Rows are written by the worker,
-- and confirmation goes through the business profile, so there is no write
-- policy here.
create policy website_research_read on website_research
  for select using (workspace_id in (select current_workspace_ids()));
-- Confirming stamps the run; owners and admins only, as every business edit.
create policy website_research_confirm on website_research
  for update using (is_workspace_admin(workspace_id)) with check (is_workspace_admin(workspace_id));

-- One research file per prospect, read once before the first touch and
-- cached (`researched_at`). Every LinkedIn read that filled it was counted
-- against the account's profile-view allowance in the same statement as
-- every other action (rule 2). `status` says how far it got: `partial` when
-- the allowance ran out between reads, `skipped` when there was no allowance
-- left at all, so a note written without research is never mistaken for one
-- written with it.
create table if not exists prospect_research (
  prospect_id uuid primary key references prospects(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  linkedin_account_id uuid references linkedin_accounts(id) on delete set null,
  status text not null check (status in ('done', 'partial', 'skipped', 'failed')),
  -- { headline, about, experience: [{ title, company, start, description }] }
  profile jsonb,
  -- [{ text, summary, hook, url, postedAt }] the person's own recent posts
  posts jsonb not null default '[]'::jsonb,
  -- { name, description, industry, size, website, specialties }
  company jsonb,
  -- { url, summary, pages: [url] }
  company_site jsonb,
  -- [{ text, source, quote }] specific things a message may lean on
  hooks jsonb not null default '[]'::jsonb,
  reads_spent int not null default 0,
  prompt_version text,
  researched_at timestamptz not null default now()
);

create index if not exists prospect_research_by_workspace
  on prospect_research (workspace_id, researched_at desc);

alter table prospect_research enable row level security;

create policy prospect_research_read on prospect_research
  for select using (workspace_id in (select current_workspace_ids()));

-- The rep's own LinkedIn profile, read once on connect and nightly while
-- missing (`users/me`): headline, about, experience and a few of their own
-- posts as voice samples. `profile_url` existed since migration 0001 and was
-- empty on every account.
alter table linkedin_accounts
  add column if not exists own_profile jsonb,
  add column if not exists own_profile_read_at timestamptz;

-- Follow-ups written for the person, like the first message (migration
-- 0051): `{ "2": "...", "3": "..." }`, each a rewrite of the step's own copy
-- that keeps every placeholder, from the prospect's research and the
-- seller's confirmed facts. A step with none here goes as the campaign wrote it.
alter table campaign_prospects
  add column if not exists follow_ups jsonb,
  add column if not exists follow_ups_prompt_version text;

-- Which research a sent touch leaned on, so a campaign can later say which
-- source pays off.
alter table campaign_prospects
  add column if not exists research_citations jsonb;
