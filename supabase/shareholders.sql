-- =====================================================================
-- SHAREHOLDERS: read-only access to cash flow totals + their own share
-- Run ONCE in SQL Editor, AFTER setup.sql. Safe to run again.
--
-- What a shareholder can reach: only the 4 shareholder_* functions below.
-- They return TOTALS (paid income, paid expenses, net, pool, own share).
-- They have NO access to the tables themselves: no store names, contacts,
-- notes, individual transactions, other beneficiaries or settings.
-- =====================================================================

-- 0. Only the FIRST user becomes the owner. Later users (shareholders) get no owner workspace.
create or replace function public.handle_new_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.owner_settings) then
    insert into public.owner_settings (owner_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_owner() from public, anon, authenticated;

-- 1. who is a shareholder -------------------------------------------------
create table if not exists public.shareholders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,   -- the shareholder's login
  name text not null check (length(trim(name)) > 0),
  email text,
  beneficiary_id uuid references public.beneficiaries(id) on delete set null,  -- links to their share %
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id <> owner_id)
);
create index if not exists shareholders_owner_idx on public.shareholders (owner_id);
create index if not exists shareholders_beneficiary_idx on public.shareholders (beneficiary_id);

drop trigger if exists shareholders_updated_at on public.shareholders;
create trigger shareholders_updated_at before update on public.shareholders
  for each row execute function public.set_updated_at();

alter table public.shareholders enable row level security;
drop policy if exists owner_all on public.shareholders;
create policy owner_all on public.shareholders for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.shareholders from anon;
grant select, insert, update, delete on public.shareholders to authenticated;

-- 2. internal helper (not callable from the app) ------------------------------
create or replace function public.internal_my_shareholder()
returns table (owner_id uuid, beneficiary_id uuid, name text, percent numeric)
language sql stable security definer set search_path = '' as $$
  select s.owner_id, s.beneficiary_id, s.name, coalesce(b.percent, 0)
  from public.shareholders s
  left join public.beneficiaries b on b.id = s.beneficiary_id
  where s.user_id = (select auth.uid()) and s.active
  limit 1;
$$;
revoke execute on function public.internal_my_shareholder() from public, anon, authenticated;

-- 3. what the shareholder app may call ---------------------------------------
create or replace function public.shareholder_me()
returns table (name text, my_percent numeric, workspace_name text)
language sql stable security definer set search_path = '' as $$
  select m.name, m.percent,
         coalesce((select o.workspace_name from public.owner_settings o where o.owner_id = m.owner_id), 'RentingApps')
  from public.internal_my_shareholder() m;
$$;

-- select * from shareholder_summary('2026-12-01', '2026-12-31');   (empty dates = all time)
create or replace function public.shareholder_summary(p_from date default null, p_to date default null)
returns table (paid_income numeric, paid_expenses numeric, net_cash_flow numeric,
               profit_share_pool numeric, my_percent numeric, my_share numeric)
language sql stable security definer set search_path = '' as $$
  with me as (select * from public.internal_my_shareholder()),
  i as (
    select coalesce(sum(x.amount), 0) as v
    from public.income x join me on x.owner_id = me.owner_id
    where x.status = 'paid' and (p_from is null or x.income_date >= p_from) and (p_to is null or x.income_date <= p_to)
  ), e as (
    select coalesce(sum(x.amount), 0) as v
    from public.expenses x join me on x.owner_id = me.owner_id
    where x.status = 'paid' and (p_from is null or x.expense_date >= p_from) and (p_to is null or x.expense_date <= p_to)
  ), cfg as (
    select coalesce(max(o.profit_share_percent), 25) as pct
    from public.owner_settings o join me on o.owner_id = me.owner_id
  ), calc as (
    select i.v as inc, e.v as spent, round(greatest(i.v - e.v, 0) * cfg.pct / 100, 2) as pool
    from i, e, cfg
  )
  select calc.inc, calc.spent, calc.inc - calc.spent, calc.pool, me.percent, round(calc.pool * me.percent / 100, 2)
  from calc, me;
$$;

create or replace function public.shareholder_monthly_cashflow(p_months integer default 12)
returns table (month date, paid_income numeric, paid_expenses numeric, net_cash_flow numeric)
language sql stable security definer set search_path = '' as $$
  with me as (select * from public.internal_my_shareholder()),
  since as (select (date_trunc('month', current_date) - make_interval(months => greatest(coalesce(p_months, 12), 1) - 1))::date as d),
  inc as (
    select date_trunc('month', x.income_date)::date as m, sum(x.amount) as v
    from public.income x join me on x.owner_id = me.owner_id, since
    where x.status = 'paid' and x.income_date >= since.d
    group by 1
  ), ex as (
    select date_trunc('month', x.expense_date)::date as m, sum(x.amount) as v
    from public.expenses x join me on x.owner_id = me.owner_id, since
    where x.status = 'paid' and x.expense_date >= since.d
    group by 1
  ), months as (
    select m from inc union select m from ex
  )
  select months.m, coalesce(inc.v, 0), coalesce(ex.v, 0), coalesce(inc.v, 0) - coalesce(ex.v, 0)
  from months left join inc on inc.m = months.m left join ex on ex.m = months.m
  order by months.m;
$$;

create or replace function public.shareholder_my_payouts()
returns table (period_start date, period_end date, amount numeric, status text, released_on date)
language sql stable security definer set search_path = '' as $$
  select p.period_start, p.period_end, p.amount, p.status, p.released_on
  from public.profit_share_payouts p
  join public.internal_my_shareholder() me on p.beneficiary_id = me.beneficiary_id and p.owner_id = me.owner_id
  order by p.period_end desc;
$$;

revoke execute on function public.shareholder_me() from public, anon;
revoke execute on function public.shareholder_summary(date, date) from public, anon;
revoke execute on function public.shareholder_monthly_cashflow(integer) from public, anon;
revoke execute on function public.shareholder_my_payouts() from public, anon;
grant execute on function public.shareholder_me() to authenticated;
grant execute on function public.shareholder_summary(date, date) to authenticated;
grant execute on function public.shareholder_monthly_cashflow(integer) to authenticated;
grant execute on function public.shareholder_my_payouts() to authenticated;

-- 4. HOW TO ADD A SHAREHOLDER -----------------------------------------------
-- a) Authentication > Users > Add user  (their email + a password, tick "Auto Confirm User").
-- b) Run this in the SQL Editor (change the email, the name and the beneficiary name):
--
-- insert into public.shareholders (owner_id, user_id, name, email, beneficiary_id)
-- select o.owner_id, u.id, 'Juan Dela Cruz', u.email,
--        (select id from public.beneficiaries where name = 'Beneficiary 01' limit 1)
-- from auth.users u, (select owner_id from public.owner_settings limit 1) o
-- where u.email = 'shareholder@example.com';
--
-- To switch someone off:  update public.shareholders set active = false where email = 'shareholder@example.com';
