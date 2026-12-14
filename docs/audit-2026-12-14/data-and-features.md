# Nora audit, 2026-12-14: data, features, database

Read-only. Live branch `claude/linkedin-sales-enablement-cpzkyu`, HEAD e23843a (worker-boot heartbeat confirms
e23843a, `trialEnforced:true`, `billingConfigured:true`). Prod Supabase `eurlrgolgntdngyaexqr`, schema `le`.
Out of scope (other agent): prospect research / personalisation, Stripe. Items already in
`docs/audit-2026-12-10.md` are only re-listed when they are still broken in prod today.

## Build, typecheck, tests

`pnpm build` OK (10/10 tasks), `pnpm typecheck` OK (18/18), `pnpm test` OK: 3,085 tests, 0 failures
(shared 531, billing 44, email 50, crm 22, calendar 70, agents 154, linkedin 236, db 52, web 719, worker 1,207).
Nothing below is caught by the suite: every finding is behavioural or data.

## Feature inventory: prod signal

| Feature (route / job) | Table / signal | Total | Last 7d | Verdict |
|---|---|---|---|---|
| Invitations (campaign-tick, send-one) | `events invite.sent` | 3,846 | 687 | Working; 7 accounts at the 100/week cap |
| Warm-up views | `prospect.warmed` | 1,822 | 402 | Working |
| Acceptance -> first message | `invite.accepted` / `message.sent` | 755 / 1,795 | 104 / 315 | Working |
| Inbound poll | heartbeat `inbound:poll` | fresh 14:51 | 8 accounts | Working |
| Inbound webhook | heartbeat `webhook:messages` | `received:0` | | Still blind (2026-12-10 #14) |
| Reply drafts / approval inbox (`/app/inbox`) | `reply_drafts` | 859 | 152 | **Rotting** (P0-3) |
| Manual reply from inbox | `reply_drafts prompt_version='manual'` | 32 (21d) | | **72% fail** (P0-2) |
| Auto-send after N hours (shipped 12-11) | `workspaces.auto_send_after_hours` | 0 of 18 on | | **Unused** (P0-3) |
| Meetings (`/app/meetings`) | `meetings` | **0** | 0 | Never written (P1-2) |
| Built-in booking page | `booking_links` | 6 | 0 | 0 used, 0 meetings |
| CRM sync / Google + Microsoft calendar | `integrations` | **0** | 0 | **No UI exists** (P1-1) |
| ICS calendar feed | `calendar_feeds` | 1 | synced today | Works, 1 user |
| Engagement (likes/comments) | `engagement_actions` | 1,829 | 355 | Working (22 comment fails, known) |
| Weekly posts (`/app/posts`) | `linkedin_posts` | 54 | 18 written | 2 of 18 workspaces ever published (P1-5) |
| Withdraw old invites | `linkedin.invitations_withdrawn` | 675 | 142 | Works, but 2 accounts still 500+ pending (P1-4) |
| Lifecycle / onboarding emails | `email_sends kind=lifecycle` | 58 | 0 | Last 11-20 (no signups since 11-13) |
| Held / new message emails | `email_sends` | 520 | 168 | Working |
| Trial emails | `trial.warned.2` | 1 | 0 | Only day-12 warning exists; no "trial ended" (P0-1) |
| Daily digest / weekly report | none (uses `trySend`, unrecorded) | ? | ? | Unverifiable (P2) |
| Agent test (`/app/agents/[id]/test`) | `agent_test_runs` | 3 | 0 | Last 10-14 |
| Knowledge, pitches, exclusions, CTA, hooks | tables | 18 / 20 / 45 / 35 / 34 | 0-1 | Low use, no errors |
| Team invites (`/app/team`) | `invitations` | 2 | 0 | Last 10-13 |
| Support tickets | `support_tickets` | 14 | 0 | All answered/closed |
| LLM calls | `llm_calls` | 9,520 | 1,882 | 0 errors in 7d; $4.93 / 30d, consistent with pricing.ts |
| Signups | `auth.users` -> `le.profiles` | 21 | 0 | **No new workspace since 11-13** (prospect pipeline issue, not code: profiles/memberships match users) |

Queue health (heartbeat `campaign-tick`, 14:49Z): active 0, waiting 0, **failed 0**, delayed 96, completed 149.
`maintenance` 03:00Z: ok, `failed: []`. No stale job heartbeats except event-driven ones (`accounts:pull` 12-09,
`webhooks:registered` 10-05, `invite-capacity` legacy row 10-27) which only beat on trigger.

---

## P0

### P0-1. "Expressions In" is the only trial workspace: trial ended 11-27, campaign launched 12-09 anyway and silently never sends

Evidence
- `le.workspaces`: 17 `plan='free'`, 1 `plan='trial'` = Expressions In, `created_at 2026-11-13 14:49:22`,
  `trial_ends_at 2026-11-27 14:49:22`. That is exactly 14 days: **the trial was not wrongly computed**. The workspace
  was created 11-13 (the last signup), not 12-09; 12-09 is when its 4 campaigns were created.
- `packages/billing/src/entitlement.ts:97`: `free` -> `canSend:true`, tier autopilot, forever. `trial` past
  `trial_ends_at` with `trialEnforced` -> `canSend:false, reason trial_expired`.
- `email_sends`: one `trial.warned.2` on 11-24 (day 12). There is no "your trial ended" email
  (`apps/worker/src/jobs/lifecycle.ts:507` `TRIAL_WARNING_DAYS = [2]` only).
- Campaign "Church leaders, meaningful spaces" (`a64f3b67`) `status=running`, `launched_at 2026-12-09`, 47 queued,
  0 invites ever, `linkedin_accounts.last_action_at` null. Every tick logs
  `"workspace cannot send: trial or subscription"` (`apps/worker/src/jobs/campaign-tick.ts:138`); heartbeat
  `withdraw:2c5701ba` = `workspace_cannot_send`.
- `apps/web/src/lib/launch.ts:69-110` (`launch`) and `launchBlockers` (`apps/web/src/lib/campaign.ts:42`) check
  note, steps, prospects, account status: **no entitlement check**, so an expired trial can press Launch and see
  "running".
- The workspace still spends LLM calls (88 in 7d) writing notes/copy for a campaign that cannot send.

Fix
1. Owner decision: move Expressions In to `free` (it is the only post-pricing signup and every other customer is free),
   or contact them to choose a plan.
2. Add `entitlement.canSend` to `launchBlockers` with the plan banner's wording and a "Choose a plan" button.
3. Show a campaign status "Paused: trial ended" instead of "Running" when the tick skips for entitlement.
4. Add a `trial.ended` transactional email on day 15 (same `sendOnce` pattern as lifecycle.ts:518-595).
5. Skip `repair-copy` / targeting LLM work for workspaces that cannot send.

### P0-2. Replies typed by the rep fail 72% of the time, and the failure loops

Evidence
```sql
select (prompt_version='manual') manual, status, count(*) from le.reply_drafts
where created_at > now()-interval '21 days' group by 1,2;
-- manual: failed 23, sent 9   |  agent: failed 2, sent 190
```
- All 27 `reply.failed` events are Unipile `422 errors/invalid_message`, `422 unprocessable_entity` or
  `403 resource_access_restricted`, and 8 of the 9 conversations behind them have exactly one inbound message,
  classified `spam`, 0 outbound, no campaign: sponsored / InMail / promotional threads that LinkedIn does not allow
  a reply in.
- One New York Life conversation (`1f91f314`, a single spam inbound on 11-29) holds **15 drafts, all failed**:
  1 AI draft then 14 rep-typed attempts between 11-30 and 12-13. Glovecars: 6 failed manual sends on 5 such chats
  on 12-10.
- Cause of the loop: `apps/worker/src/jobs/linkedin-action.ts:1174-1190` marks the draft `failed` and calls
  `flagForHuman(... "The reply could not be sent")`, which puts the same thread back in the inbox as "reply to write",
  so the rep writes again. Nothing marks the chat as not replyable. `packages/linkedin/src/unipile.ts` never reads the
  chat's read-only / InMail / sponsored fields.

Fix
- On 403/422 `invalid_message`/`resource_access_restricted`, mark the conversation `unreplyable` (new column or
  `needs_human_kind='cannot_reply'`), show the provider sentence, hide the composer, and do not re-flag it.
- Read the chat's type (read-only / sponsored / InMail) when adopting an inbound thread and never adopt those into
  the inbox (the classifier already says `spam`).
- Dismiss the 15 legacy pending AI drafts that answer `spam` messages (created 11-17 to 11-29, before the
  reply-playbook.ts:330 rule).

### P0-3. Approval inbox still rotting; the 12-11 auto-send fix is switched on nowhere

Evidence
```sql
select w.name, w.auto_send_after_hours, count(*) pending, count(*) filter (where d.created_at<now()-interval '7 days') older7d,
 (select max(resolved_at) from le.reply_drafts d2 where d2.workspace_id=w.id and d2.status='sent') last_sent
from le.workspaces w join le.reply_drafts d on d.workspace_id=w.id and d.status='pending' group by w.id;
```
| Workspace | Pending | >7d | Last draft sent | auto_send |
|---|---|---|---|---|
| Monic AI Systems | 45 | 29 | 11-20 | null |
| ShyMarketing | 45 | 30 | 12-14 | null |
| Practice Success | 21 | 16 | 11-20 | null |
| Nova First Technologies | 20 | 16 | 11-25 | null |
| Glovecars.com | 5 | 0 | 12-14 | null |
| Palma Podcast | 4 | 4 | 11-20 | null |

140 pending (was 130 on 12-10), 124 older than 3 days, 64 answer an interested/question/meeting message.
`auto_send_after_hours` is null on all 18 workspaces, `reply_drafts.auto_send_at` set on 0 rows. 19
`waiting-replies` reminder emails went out 12-10 to 12-13; no approvals followed for Monic / Practice Success.
199 conversations `needs_human`, 60 of them with no pending draft (rep must write from scratch).

Fix: owner decision. Either default auto-send on (e.g. 24h) for clean interested/question drafts on autopilot-tier
plans (all `free` workspaces are autopilot tier), or switch it on for the three silent workspaces with their consent;
expire drafts older than 14 days into "write a fresh reply".

---

## P1

### P1-1. CRM sync and Google/Microsoft calendar are sold but cannot be connected

- Worker registers OAuth for google, microsoft, hubspot, salesforce (`apps/worker/src/server.ts:1652`, list at
  `:2232-2310`, routes `/auth/<name>/link`).
- The web app calls only `/auth/linkedin/link` (`apps/web/src/app/app/profile/linkedin-connect.tsx:28`,
  `apps/web/src/app/onboarding/save/route.ts:151`). No page calls the other four.
- `le.integrations`: **0 rows ever**.
- Pricing promises "meetings go straight into your calendar and contacts sync to your CRM"
  (`apps/web/src/app/(marketing)/pricing/page.tsx:38`) and lists "CRM sync" as an Autopilot feature
  (`apps/web/src/lib/plans.ts:123`). CLAUDE.md rule 31 says Google Calendar is deliberately not buildable
  (verification).

Fix: build a Connect HubSpot / Salesforce card on `/app/profile` or `/app/team` calling the existing worker routes
(and verify the env keys are set on Render), or remove CRM/calendar claims from pricing, plans and llms.txt until it ships.

### P1-2. Meetings: still zero rows

`le.meetings` 0 rows; `booking_links` 6 created, 0 used; `meeting.booked` events 2 (the 12-10 external-booking fix
works: 2 prospects now `meeting_booked`). 8 reps use an external booking URL. 29 prospects `positive`, 23 untouched
for 14+ days. The Meetings page and analytics read `meetings`, so they still show 0.
Fix: write a `meetings` row (`booked_via='external'`, no time) from the `meeting.booked` event, plus a "Mark booked"
action on positive prospects.

### P1-3. 11 "running" campaigns that do nothing

```sql
select ... from le.campaigns c where c.status='running' and not exists (select 1 from le.campaign_prospects cp
 where cp.campaign_id=c.id and (cp.status='queued' or cp.invited_at > now()-interval '7 days'));  -- 11 rows
```
- New York Life: 4 campaigns `search_exhausted=true` since 10-27..10-31, 0 queued, still "running" for 6 weeks.
- Freelancer: 6 of its 13 running campaigns last refilled 12-03, 0 queued. Account has 74 queued across campaigns,
  which is >= 2 days of allowance, so `refill.ts:231` skips every campaign on the account; best acceptance first means
  these never get a turn. Tick decision: "9 viewed and waiting for an invitation" + "nobody warmed and waiting yet".
- Nova First `15c8d76e`: launched 11-29 with 1 prospect and **no `customer_profile_id`**, so refill can never search
  (`refill.ts:205`); dead on arrival.

Fix: status "Finished: nobody left to find" when `search_exhausted` and queue empty; campaign card reason
"Waiting: account allowance used by your other campaigns"; launch blocker when no customer profile.

### P1-4. Pending-invite backlog (2026-12-10 #8) still open

Heartbeat `invite-capacity`: ShyMarketing `a68f6b15` and Practice Success `33df33e7` both `pending:500, atLeast:true`.
Withdrawn last 7d: 34 and 29, against ~100 invites/week each, so the backlog keeps growing; 46 and 18 Nora invitations
older than 21 days still `invited`. Practice Success was refused by LinkedIn again on 12-11
(`invites_paused_reason`). Fix as in the prior audit: page past 500 or withdraw by stored `invitation_id` with a
per-run budget above the weekly send rate.

### P1-5. Posts feature effectively unused

Only Freelancer (last published 11-16) and New York Life (last 12-11) ever published (18 posts). 36 drafts awaiting
approval; 15 of them belong to 5 workspaces whose LinkedIn is disconnected, yet `weekly-posts` keeps writing 3 per
week for them. Fix: skip post writing for workspaces with no active account; email the owner when drafts are ready;
consider auto-publish opt-in like auto-send.

### P1-6. Glovecars paused campaign holds 7 accepted connections unanswered since 11-19..11-30

`campaign_prospects status='accepted'`, campaign `paused`, first message written, `next_action_at` rewritten every
tick (updated 12-14 14:07). They will get a "nice to connect" weeks late when resumed. Fix: on resume, rewrite or
drop first messages for acceptances older than ~7 days; show "7 people accepted and are waiting" on the paused card.

---

## P2

1. **Event-table noise:** `inbound.unmatched` 1,195 events in 7 days from only 7 chats (reason "the rep has written
   in it", `apps/worker/src/jobs/inbound.ts:93`, `:1117`); 9,321 total = 37% of `le.events`. Record once per chat.
2. **Rep-typed messages stored as `source='agent'`** (`linkedin-action.ts:1203`); enum `message_source` has `human`
   but outbound never uses it. Use `human` when `prompt_version='manual'`. (`approved_by` now written: 64 rows.)
3. **PostgREST `Warp server error: Thread killed by timeout manager`**: ~700 in the last 24h. Usually clients dropping
   idle/long requests; check worker/web for unbounded selects or keep-alive clients.
4. **`email_sends_once` unique violations**: 148 in 24h (edge 409 on `POST /rest/v1/email_sends`), i.e. a job tries
   to re-send the same email roughly every 10 minutes. Guard works; find the step that retries.
5. **Digest and weekly report are unrecorded** (`jobs/digest.ts` uses `trySend`, not `sendOnce`), so there is no
   prod proof they run. Record them in `email_sends`.
6. **Migration tracking drift:** `supabase_migrations.schema_migrations` stops at `le_0061_post_visuals` (10-28) while
   0062-0065 columns exist (`console_hidden`, `auto_send_after_hours`, ...). Applied out of band; reconcile.
7. **LLM work on dead workspaces:** `revise` / invite-note calls for 5 disconnected workspaces' draft campaigns
   (~111 calls/7d) via nightly repair-copy. Skip workspaces with no active account.
8. **Activation:** 3 accounts `connecting` since 10-09/10-13/10-21 with no provider id (owners never returned); 6
   disconnected. No new signups since 11-13. (Prior #9, unchanged.)
9. **Small data issues:** 12 orphan prospects (P.D. Milton, 10-03, no campaign, no conversation); 4 prospects in two
   campaigns (3 in BeenThere drafts, 1 Nova First running+paused); 8 inbound messages unclassified; 12 outbound in the
   last 4 days with null `prompt_version`; 5 campaigns with null `agent_id`.
10. **Supabase security advisors:** leaked-password protection off (enable). `le.current_workspace_ids` /
    `is_workspace_admin` executable by `anon` (safe: both key on `auth.uid()`, revoke anyway). All `platform_*`
    SECURITY DEFINER functions check `is_platform_admin`; `reopen_support_ticket` scopes by
    `current_workspace_ids()`; `pacing_in_flight` checks membership. The 24 "RLS no policy" tables are another
    product's `public` schema.
11. **Performance advisors (schema le):** 55 unindexed foreign keys, 125 "multiple permissive policies" (member_select
    + member_write both SELECT), 5 `auth_rls_initplan` on profiles/memberships/invitations (wrap `auth.uid()` in a
    subselect). Low impact at this size.

## Checked and found correct

- No follow-up sent after a reply (`message.sent` after `replied_at`: 0); no sequence message after an opt-out (the 3
  to `do_not_contact` people were sent before they opted out); 0 DNC prospects in active statuses.
- No orphan `campaign_prospects` / `messages` / conversations; no duplicate prospects by provider id or URL; no
  duplicate LinkedIn accounts; no running campaign on a non-active account; no campaign `running` without
  `launched_at`; no `accepted_at` stuck as `invited`; no messaged without acceptance.
- Account counters (`invites_this_week`, `invites_today`) agree with `invites_by_day`; 100/week cap holds (events 99-100).
- Queues: failed 0. LLM: 0 errors in 7d, cost consistent with `packages/shared/src/pricing.ts`.
- Expressions In trial length: correct (14 days from its 11-13 signup).
