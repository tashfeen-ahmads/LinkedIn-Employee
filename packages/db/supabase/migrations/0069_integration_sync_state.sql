-- Integrations a person can see (rule 76, audit 14 Dec 2026, P1-1).
--
-- The worker has carried OAuth for Google, Microsoft, HubSpot and Salesforce
-- since the first month and no screen ever started it, so this table held no
-- row on any deployment. The Integrations section now does, and two things
-- it has to say were not stored anywhere.

-- When the CRM last accepted a write, and the last one it refused, in words.
-- Every CRM failure was swallowed into a log (a CRM outage must never fail the
-- send that triggered it), so "connected" was the only thing a screen could
-- ever say about a CRM that had been refusing everything for a week.
alter table integrations add column if not exists last_synced_at timestamptz;
alter table integrations add column if not exists last_error text;
alter table integrations add column if not exists last_error_at timestamptz;

-- One connection per workspace, kind and person, with "no person" counted once.
-- The original unique constraint treats two nulls as different, so a CRM
-- (user_id null, workspace-wide) was never a conflict: every reconnect
-- inserted another row and the resolver took whichever came back first.
-- Duplicates are collapsed to the newest before the index is built; there
-- were none in production when this was written.
delete from integrations a
  using integrations b
  where a.workspace_id = b.workspace_id
    and a.kind = b.kind
    and a.user_id is not distinct from b.user_id
    and (a.created_at, a.id) < (b.created_at, b.id);

alter table integrations drop constraint if exists integrations_workspace_id_kind_user_id_key;
create unique index if not exists integrations_one_per_owner
  on integrations (workspace_id, kind, user_id) nulls not distinct;

-- A rep has one calendar: resolveCalendar reads it with maybeSingle, and two
-- rows answer with an error that offers nobody any time at all.
-- (Enforced on the connect path, saveIntegration; not as an index, because the
-- two kinds are two values of one column.)
