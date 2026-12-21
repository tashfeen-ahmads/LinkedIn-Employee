-- 0071: database hygiene from the Supabase advisor (2026-12-21).
-- No data changes. Same access rules, faster evaluation.

set search_path = le, public;

-- 1. Duplicate index: memberships_user_id_idx (ad hoc, not in any migration)
--    and memberships_user_idx (0070) are identical btree(user_id). Keep 0070's.
drop index if exists le.memberships_user_id_idx;

-- 2. RLS init plan: auth.uid() was re-evaluated per row. Wrapping it in
--    (select auth.uid()) makes Postgres evaluate it once per query.
--    Logic is unchanged, word for word.

alter policy profiles_update_self on le.profiles
  using (id = (select auth.uid()));

alter policy profiles_select_self on le.profiles
  using (
    id = (select auth.uid())
    or id in (
      select memberships.user_id from le.memberships
      where memberships.workspace_id in (select le.current_workspace_ids())
    )
  );

alter policy invitations_invitee_select on le.invitations
  using (
    lower(email::text) = lower((select profiles.email from le.profiles where profiles.id = (select auth.uid()))::text)
  );

alter policy invitations_invitee_accept on le.invitations
  using (
    lower(email::text) = lower((select profiles.email from le.profiles where profiles.id = (select auth.uid()))::text)
    and accepted_at is null
    and revoked_at is null
    and expires_at > now()
  )
  with check (
    lower(email::text) = lower((select profiles.email from le.profiles where profiles.id = (select auth.uid()))::text)
  );

alter policy memberships_self_insert on le.memberships
  with check (
    user_id = (select auth.uid())
    and (
      not exists (
        select 1 from le.memberships existing
        where existing.workspace_id = memberships.workspace_id
      )
      or exists (
        select 1 from le.invitations i
        where i.workspace_id = memberships.workspace_id
          and i.accepted_at is null
          and i.revoked_at is null
          and i.expires_at > now()
          and lower(i.email::text) = lower((select profiles.email from le.profiles where profiles.id = (select auth.uid()))::text)
          and i.role = memberships.role
      )
    )
  );
