-- A conversation LinkedIn will not take a reply in (audit 14 Dec 2026, P0-2).
--
-- Sponsored messages, InMail adverts and LinkedIn notices refuse every reply.
-- Each refusal put the thread back in the inbox as "reply to write", and 23 of
-- 32 replies reps typed in three weeks failed this way; one thread was tried
-- fifteen times. Stamped by the reply path on such a refusal, or by the
-- inbound job when the chat itself says so; the inbox then explains it and
-- offers "mark handled" instead of a reply box, and nothing re-holds it.
alter table conversations add column if not exists unreplyable_at timestamptz;
-- Plain words for the inbox (rule 54); never the provider's text.
alter table conversations add column if not exists unreplyable_reason text;

-- The threads that already refused a reply, from the record every refusal
-- wrote (`reply.failed`, its payload the provider's own words).
update conversations c
set unreplyable_at = f.first_refused,
    unreplyable_reason = 'LinkedIn does not allow replies in this conversation. It is a sponsored message, an InMail advert or a LinkedIn notice, so nothing typed here can be delivered. Mark it handled to take it off your list.'
from (
  select subject_id, min(created_at) as first_refused
  from events
  where name = 'reply.failed'
    and subject_type = 'conversation'
    and payload ->> 'provider' ~* '(invalid_message|resource_access_restricted|unprocessable_entity)'
  group by subject_id
) f
where c.id = f.subject_id
  and c.unreplyable_at is null;

-- Their hold now says why, instead of the provider's sentence.
update conversations
set needs_human_reason = unreplyable_reason
where unreplyable_at is not null
  and needs_human = true
  and needs_human_kind = 'reply';

-- Drafts still waiting on those threads can never be delivered.
update reply_drafts d
set status = 'superseded', resolved_at = now()
from conversations c
where d.conversation_id = c.id
  and c.unreplyable_at is not null
  and d.status = 'pending';

-- Machine-written drafts answering a message the classifier read as spam,
-- written before the reply playbook stopped answering spam (rule 71). Nobody
-- will send them, and they sat in the backlog counts for a month.
update reply_drafts d
set status = 'superseded', resolved_at = now()
from messages m
where d.in_reply_to = m.id
  and d.status = 'pending'
  and d.prompt_version <> 'manual'
  and m.classification ->> 'intent' = 'spam';
