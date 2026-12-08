-- =====================================================================
-- RentingApps Owner Dashboard - Supabase setup
-- Run ONCE: Supabase > SQL Editor > New query > paste everything > Run.
-- Safe to run again (uses "if not exists" / "or replace").
--
-- Model: one owner. Every row has owner_id = auth.uid(). Row Level Security
-- lets a signed-in user see only their own rows; the public (anon) role gets nothing.
-- This database holds ONLY your platform finances. It never stores a store's
-- orders, menus, prices or customers (those stay in each store's own project).
-- =====================================================================

-- 0. helper: keep updated_at fresh -------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- 1. tables --------------------------------------------------------------
create table if not exists public.owner_settings (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  workspace_name text not null default 'RentingApps',
  billing_contact text,
  currency text not null default 'PHP',
  timezone text not null default 'Asia/Manila',
  date_format text not null default 'DD MMM YYYY',
  opening_balance numeric(12,2) not null default 0,
  profit_share_percent numeric(5,2) not null default 25 check (profit_share_percent between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  contact_name text,
  contact_email text,
  contact_phone text,
  billing_mode text not null default 'monthly' check (billing_mode in ('monthly', 'paid_up')),
  monthly_fee numeric(12,2) not null default 0 check (monthly_fee >= 0),
  billing_day smallint check (billing_day between 1 and 28),
  status text not null default 'active' check (status in ('active', 'grace', 'restricted', 'suspended', 'terminated')),
  app_name text,
  app_id text,
  apk_prefix text,
  supabase_project_ref text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.income (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  store_id uuid references public.stores(id) on delete set null,
  income_date date not null default current_date,
  title text not null check (length(trim(title)) > 0),
  category text not null default 'Subscription',
  amount numeric(12,2) not null check (amount >= 0),
  status text not null default 'paid' check (status in ('paid', 'pending')),
  reference text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  expense_date date not null default current_date,
  title text not null check (length(trim(title)) > 0),
  category text not null default 'Other costs',
  amount numeric(12,2) not null check (amount >= 0),
  status text not null default 'paid' check (status in ('paid', 'pending')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.beneficiaries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  relationship text,
  percent numeric(5,2) not null check (percent between 0 and 100),
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profit_share_payouts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  beneficiary_id uuid not null references public.beneficiaries(id) on delete restrict,
  period_start date not null,
  period_end date not null,
  amount numeric(12,2) not null check (amount >= 0),
  status text not null default 'planned' check (status in ('planned', 'released')),
  released_on date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (period_end >= period_start),
  check (status <> 'released' or released_on is not null)
);

create table if not exists public.apk_releases (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  app_name text not null default 'RentingApps Mobile',
  version text not null,
  build integer not null,
  released_on date not null default current_date,
  size_mb numeric(6,1),
  status text not null default 'latest' check (status in ('latest', 'previous', 'archived')),
  file_url text,            -- link to the GitHub Release asset
  sha256 text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, app_name, version)
);

create index if not exists stores_owner_idx on public.stores (owner_id);
create index if not exists income_owner_date_idx on public.income (owner_id, income_date desc);
create index if not exists income_store_idx on public.income (store_id);
create index if not exists expenses_owner_date_idx on public.expenses (owner_id, expense_date desc);
create index if not exists beneficiaries_owner_idx on public.beneficiaries (owner_id);
create index if not exists payouts_owner_idx on public.profit_share_payouts (owner_id, period_end desc);
create index if not exists payouts_beneficiary_idx on public.profit_share_payouts (beneficiary_id);
create index if not exists apk_owner_idx on public.apk_releases (owner_id, released_on desc);
create unique index if not exists apk_one_latest on public.apk_releases (owner_id, app_name) where status = 'latest';

-- 2. business rules (triggers) -------------------------------------------
-- Beneficiary shares can never add up to more than 100%.
create or replace function public.check_beneficiary_total() returns trigger
language plpgsql set search_path = '' as $$
declare others numeric;
begin
  if new.active then
    select coalesce(sum(percent), 0) into others from public.beneficiaries
      where owner_id = new.owner_id and active and id <> new.id;
    if others + new.percent > 100 then
      raise exception 'Beneficiary shares would total % percent (the maximum is 100).', others + new.percent;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists beneficiaries_total on public.beneficiaries;
create trigger beneficiaries_total before insert or update on public.beneficiaries
  for each row execute function public.check_beneficiary_total();

-- Publishing a new "latest" APK automatically turns the old latest into "previous".
create or replace function public.apk_demote_old_latest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'latest' then
    update public.apk_releases set status = 'previous'
      where owner_id = new.owner_id and app_name = new.app_name and status = 'latest' and id <> new.id;
  end if;
  return new;
end $$;

drop trigger if exists apk_latest on public.apk_releases;
create trigger apk_latest before insert or update on public.apk_releases
  for each row execute function public.apk_demote_old_latest();

-- updated_at on every table
do $$
declare t text;
begin
  foreach t in array array['owner_settings','stores','income','expenses','beneficiaries','profit_share_payouts','apk_releases'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_updated_at', t);
  end loop;
end $$;

-- 3. security: Row Level Security + grants ------------------------------
do $$
declare t text;
begin
  foreach t in array array['owner_settings','stores','income','expenses','beneficiaries','profit_share_payouts','apk_releases'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists owner_all on public.%I', t);
    execute format('create policy owner_all on public.%I for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t);
  end loop;
end $$;

revoke all on public.owner_settings, public.stores, public.income, public.expenses,
  public.beneficiaries, public.profit_share_payouts, public.apk_releases from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.owner_settings, public.stores, public.income,
  public.expenses, public.beneficiaries, public.profit_share_payouts, public.apk_releases to authenticated;

-- 4. dashboard numbers ----------------------------------------------------
-- Month-by-month cash flow (for the charts). Runs with the caller's rights, so RLS applies.
create or replace view public.monthly_cashflow with (security_invoker = true) as
with i as (
  select owner_id, date_trunc('month', income_date)::date as month,
         sum(amount) filter (where status = 'paid') as paid_income,
         sum(amount) filter (where status = 'pending') as pending_income
  from public.income group by owner_id, date_trunc('month', income_date)
), e as (
  select owner_id, date_trunc('month', expense_date)::date as month,
         sum(amount) filter (where status = 'paid') as paid_expenses,
         sum(amount) filter (where status = 'pending') as pending_expenses
  from public.expenses group by owner_id, date_trunc('month', expense_date)
)
select coalesce(i.owner_id, e.owner_id) as owner_id,
       coalesce(i.month, e.month) as month,
       coalesce(i.paid_income, 0) as paid_income,
       coalesce(i.pending_income, 0) as pending_income,
       coalesce(e.paid_expenses, 0) as paid_expenses,
       coalesce(e.pending_expenses, 0) as pending_expenses,
       coalesce(i.paid_income, 0) - coalesce(e.paid_expenses, 0) as net_cash_flow
from i full join e on i.owner_id = e.owner_id and i.month = e.month;

grant select on public.monthly_cashflow to authenticated;
revoke all on public.monthly_cashflow from anon;

-- All the stat cards in one call: select * from dashboard_summary('2026-12-01', '2026-12-31');
-- Leave both dates empty for "all time".
create or replace function public.dashboard_summary(p_from date default null, p_to date default null)
returns table (
  subscription_total numeric, total_income numeric, paid_income numeric, pending_income numeric,
  total_expenses numeric, paid_expenses numeric, pending_expenses numeric,
  net_cash_flow numeric, profit_share_pool numeric, opening_balance numeric, closing_balance numeric
)
language sql stable set search_path = '' as $$
  with i as (
    select coalesce(sum(amount), 0) as total,
           coalesce(sum(amount) filter (where status = 'paid'), 0) as paid,
           coalesce(sum(amount) filter (where status = 'pending'), 0) as pending,
           coalesce(sum(amount) filter (where status = 'paid' and lower(category) = 'subscription'), 0) as subs
    from public.income
    where (p_from is null or income_date >= p_from) and (p_to is null or income_date <= p_to)
  ), e as (
    select coalesce(sum(amount), 0) as total,
           coalesce(sum(amount) filter (where status = 'paid'), 0) as paid,
           coalesce(sum(amount) filter (where status = 'pending'), 0) as pending
    from public.expenses
    where (p_from is null or expense_date >= p_from) and (p_to is null or expense_date <= p_to)
  ), s as (
    select coalesce(max(opening_balance), 0) as ob, coalesce(max(profit_share_percent), 25) as pct
    from public.owner_settings
  )
  select i.subs, i.total, i.paid, i.pending,
         e.total, e.paid, e.pending,
         i.paid - e.paid,
         round(greatest(i.paid - e.paid, 0) * s.pct / 100, 2),
         s.ob,
         s.ob + i.paid - e.paid
  from i, e, s;
$$;

create or replace function public.income_by_category(p_from date default null, p_to date default null)
returns table (category text, total numeric)
language sql stable set search_path = '' as $$
  select category, sum(amount) from public.income
  where (p_from is null or income_date >= p_from) and (p_to is null or income_date <= p_to)
  group by category order by 2 desc;
$$;

create or replace function public.expense_by_category(p_from date default null, p_to date default null)
returns table (category text, total numeric)
language sql stable set search_path = '' as $$
  select category, sum(amount) from public.expenses
  where (p_from is null or expense_date >= p_from) and (p_to is null or expense_date <= p_to)
  group by category order by 2 desc;
$$;

revoke execute on function public.dashboard_summary(date, date) from public, anon;
revoke execute on function public.income_by_category(date, date) from public, anon;
revoke execute on function public.expense_by_category(date, date) from public, anon;
grant execute on function public.dashboard_summary(date, date) to authenticated;
grant execute on function public.income_by_category(date, date) to authenticated;
grant execute on function public.expense_by_category(date, date) to authenticated;

-- 5. settings row is created automatically for each new user --------------
create or replace function public.handle_new_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- only the FIRST user becomes the owner (shareholders added later get no owner workspace)
  if not exists (select 1 from public.owner_settings) then
    insert into public.owner_settings (owner_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_owner() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_owner on auth.users;
create trigger on_auth_user_created_owner after insert on auth.users
  for each row execute function public.handle_new_owner();

-- users that already exist
insert into public.owner_settings (owner_id)
select id from auth.users where not exists (select 1 from public.owner_settings) order by created_at limit 1
on conflict do nothing;
