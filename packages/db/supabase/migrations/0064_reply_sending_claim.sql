-- A reply is claimed before it is sent (audit 10 Dec 2026).
--
-- `sendApprovedReply` read an approved draft and sent it, with nothing between
-- the read and the provider call, so two jobs for one draft (a retry racing the
-- nightly sweep, or a second press) could both send it. The worker now moves
-- the draft `approved -> sending` in one conditional update and only the job
-- that wins sends. `sending_at` is when it was claimed: a draft still
-- `sending` half an hour later belongs to a worker that stopped mid-send, and
-- is handed to the rep to check rather than sent again.

alter table reply_drafts
  add column if not exists sending_at timestamptz;
