-- =====================================================================
-- CRUD UPDATE for the DJM Services admin app + ShareLedger app
-- Run ONCE in the SQL Editor, AFTER setup.sql and shareholders.sql. Safe to run again.
--
-- 1. A shareholder can be added from the admin app by EMAIL only.
--    The login (Supabase > Authentication > Users) still has to exist; the app links it by email.
-- 2. save_shareholder / delete_shareholder: add, edit and delete a shareholder and their share %
--    in one safe step (they run with the owner's own rights, so Row Level Security still applies).
-- =====================================================================

-- 1. user_id no longer has to be known when the shareholder is added ------------------
alter table public.shareholders alter column user_id drop not null;
create unique index if not exists shareholders_owner_email_uq
  on public.shareholders (owner_id, lower(email)) where email is not null;

-- 2. match the signed-in user by user_id OR by email -----------------------------------
create or replace function public.internal_my_shareholder()
returns table (owner_id uuid, beneficiary_id uuid, name text, percent numeric)
language sql stable security definer set search_path = '' as $$
  select s.owner_id, s.beneficiary_id, s.name, coalesce(b.percent, 0)
  from public.shareholders s
  left join public.beneficiaries b on b.id = s.beneficiary_id
  where s.active and (
    s.user_id = (select auth.uid())
    or (s.user_id is null and s.email is not null
        and lower(s.email) = lower(coalesce((select auth.jwt() ->> 'email'), '')))
  )
  limit 1;
$$;
revoke execute on function public.internal_my_shareholder() from public, anon, authenticated;

-- 3. add / edit a shareholder + share percent --------------------------------------------
create or replace function public.save_shareholder(
  p_id uuid, p_name text, p_email text, p_percent numeric, p_active boolean default true, p_notes text default null
) returns uuid
language plpgsql set search_path = '' as $$
declare v_ben uuid; v_sh uuid;
begin
  if p_name is null or length(trim(p_name)) = 0 then raise exception 'Name is required.'; end if;

  if p_id is null then
    insert into public.beneficiaries (name, relationship, percent, active, notes)
      values (trim(p_name), 'Shareholder', p_percent, coalesce(p_active, true), p_notes)
      returning id into v_ben;
    insert into public.shareholders (name, email, beneficiary_id, active)
      values (trim(p_name), nullif(trim(p_email), ''), v_ben, coalesce(p_active, true))
      returning id into v_sh;
  else
    select beneficiary_id into v_ben from public.shareholders where id = p_id;
    if not found then raise exception 'Shareholder not found.'; end if;
    if v_ben is null then
      insert into public.beneficiaries (name, relationship, percent, active, notes)
        values (trim(p_name), 'Shareholder', p_percent, coalesce(p_active, true), p_notes)
        returning id into v_ben;
    else
      update public.beneficiaries
        set name = trim(p_name), percent = p_percent, active = coalesce(p_active, true), notes = p_notes
        where id = v_ben;
    end if;
    update public.shareholders
      set name = trim(p_name), email = nullif(trim(p_email), ''), active = coalesce(p_active, true), beneficiary_id = v_ben
      where id = p_id;
    v_sh := p_id;
  end if;
  return v_sh;
end $$;

-- 4. delete a shareholder (blocked if they already have payouts: deactivate instead) -----
create or replace function public.delete_shareholder(p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare v_ben uuid;
begin
  select beneficiary_id into v_ben from public.shareholders where id = p_id;
  delete from public.shareholders where id = p_id;
  if v_ben is not null then delete from public.beneficiaries where id = v_ben; end if;
exception when foreign_key_violation then
  raise exception 'This shareholder already has payouts. Set them to inactive instead of deleting.';
end $$;

revoke execute on function public.save_shareholder(uuid, text, text, numeric, boolean, text) from public, anon;
revoke execute on function public.delete_shareholder(uuid) from public, anon;
grant execute on function public.save_shareholder(uuid, text, text, numeric, boolean, text) to authenticated;
grant execute on function public.delete_shareholder(uuid) to authenticated;
