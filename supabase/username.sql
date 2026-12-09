-- =====================================================================
-- USERNAME LOGIN (optional add-on). Run ONCE in the SQL Editor, AFTER crud.sql. Safe to run again.
-- People can sign in with their email OR a username. The password is still the Supabase one.
-- Note: login_email() lets the sign-in screen turn a username into its email, so anyone who
-- guesses a username can learn that account's email. Fine for a small personal group; use
-- hard-to-guess usernames if that matters to you.
-- =====================================================================

alter table public.owner_settings add column if not exists username text;
alter table public.shareholders  add column if not exists username text;

alter table public.owner_settings drop constraint if exists owner_username_format;
alter table public.owner_settings add constraint owner_username_format check (username is null or username ~ '^[A-Za-z0-9._-]{3,30}$');
alter table public.shareholders drop constraint if exists shareholder_username_format;
alter table public.shareholders add constraint shareholder_username_format check (username is null or username ~ '^[A-Za-z0-9._-]{3,30}$');

create unique index if not exists owner_username_uq on public.owner_settings (lower(username)) where username is not null;
create unique index if not exists shareholder_username_uq on public.shareholders (lower(username)) where username is not null;

-- username -> email (callable before sign-in)
create or replace function public.login_email(p_identifier text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select s.email from public.shareholders s
       where s.active and s.email is not null and lower(s.username) = lower(trim(p_identifier)) limit 1),
    (select u.email::text from public.owner_settings o join auth.users u on u.id = o.owner_id
       where lower(o.username) = lower(trim(p_identifier)) limit 1)
  );
$$;
revoke execute on function public.login_email(text) from public;
grant execute on function public.login_email(text) to anon, authenticated;

-- save_shareholder now also stores the username
drop function if exists public.save_shareholder(uuid, text, text, numeric, boolean, text);
create or replace function public.save_shareholder(
  p_id uuid, p_name text, p_email text, p_percent numeric, p_active boolean default true,
  p_notes text default null, p_username text default null
) returns uuid
language plpgsql set search_path = '' as $$
declare v_ben uuid; v_sh uuid; v_user text := nullif(trim(coalesce(p_username, '')), '');
begin
  if p_name is null or length(trim(p_name)) = 0 then raise exception 'Name is required.'; end if;

  if p_id is null then
    insert into public.beneficiaries (name, relationship, percent, active, notes)
      values (trim(p_name), 'Shareholder', p_percent, coalesce(p_active, true), p_notes)
      returning id into v_ben;
    insert into public.shareholders (name, email, username, beneficiary_id, active)
      values (trim(p_name), nullif(trim(p_email), ''), v_user, v_ben, coalesce(p_active, true))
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
      set name = trim(p_name), email = nullif(trim(p_email), ''), username = v_user,
          active = coalesce(p_active, true), beneficiary_id = v_ben
      where id = p_id;
    v_sh := p_id;
  end if;
  return v_sh;
end $$;
revoke execute on function public.save_shareholder(uuid, text, text, numeric, boolean, text, text) from public, anon;
grant execute on function public.save_shareholder(uuid, text, text, numeric, boolean, text, text) to authenticated;
