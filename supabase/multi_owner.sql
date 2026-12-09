-- =====================================================================
-- MULTIPLE OWNERS: every admin owner gets a private workspace.
-- Run ONCE in the SQL Editor, AFTER setup.sql, shareholders.sql, crud.sql and username.sql. Safe to run again.
--
-- How the separation works (already in place, unchanged here):
--   * every table has owner_id, and Row Level Security only allows owner_id = the signed-in user
--   * the dashboard views/functions run with the caller's rights, so they only add up THEIR rows
--   * shareholders can only call the shareholder_* functions, which are tied to ONE owner
-- What this file changes:
--   * the old rule "only the first user can become an owner" is removed
--   * ensure_owner_workspace(): the admin app calls it at sign-in. A new user gets an empty
--     workspace of their own, unless that login belongs to a shareholder (they use ShareLedger).
-- =====================================================================

drop trigger if exists on_auth_user_created_owner on auth.users;

create or replace function public.ensure_owner_workspace() returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then return false; end if;
  if exists (select 1 from public.owner_settings where owner_id = uid) then return true; end if;
  if exists (select 1 from public.internal_my_shareholder()) then return false; end if;
  insert into public.owner_settings (owner_id) values (uid) on conflict do nothing;
  return true;
end $$;

revoke execute on function public.ensure_owner_workspace() from public, anon;
grant execute on function public.ensure_owner_workspace() to authenticated;

-- new workspaces start with a neutral name (it is printed on receipts): change it in Settings
alter table public.owner_settings alter column workspace_name set default 'My Business';
update public.owner_settings set workspace_name = 'My Business' where workspace_name = 'RentingApps';

-- optional check: every table below should show rls_on = true
-- select tablename, rowsecurity as rls_on from pg_tables where schemaname = 'public' order by 1;
