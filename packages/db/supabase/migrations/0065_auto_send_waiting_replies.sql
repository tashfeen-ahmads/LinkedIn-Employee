-- Opt-in: a clean reply nobody approved goes out after a wait (audit 10 Dec 2026).
-- Two approval workspaces had approved nothing since 20 Nov while 7 buyers waited.
-- Null is off, which is every workspace until an owner turns it on.
alter table workspaces
  add column if not exists auto_send_after_hours smallint
  check (auto_send_after_hours is null or auto_send_after_hours between 1 and 48);

-- When a pending draft may go out on its own. Only set on a draft held for
-- approval and nothing else (every other check passed), to an interested
-- buyer or a question, on a plan that answers on its own.
alter table reply_drafts add column if not exists auto_send_at timestamptz;
create index if not exists reply_drafts_auto_send_due
  on reply_drafts (auto_send_at) where status = 'pending' and auto_send_at is not null;
