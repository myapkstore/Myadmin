-- Run AFTER transfers.sql. Safe to run again. Try it on a COPY of your database first.
begin;

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  owner_id uuid not null, actor uuid, table_name text not null, action text not null,
  reason text, old_row jsonb, new_row jsonb);
alter table public.audit_log enable row level security;
drop policy if exists owner_read on public.audit_log;
create policy owner_read on public.audit_log for select to authenticated using (owner_id = (select auth.uid()));
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o jsonb; n jsonb;
begin
  if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new); end if;
  insert into public.audit_log (owner_id, actor, table_name, action, reason, old_row, new_row)
  values ((coalesce(n, o)->>'owner_id')::uuid, auth.uid(), tg_table_name, tg_op,
          nullif(current_setting('app.reason', true), ''), o, n);
  return null;
end $$;

-- completed money records cannot be rewritten: void and re-enter
create or replace function public.lock_money() returns trigger
language plpgsql set search_path = '' as $$
declare o jsonb := to_jsonb(old); n jsonb := to_jsonb(new); k text;
begin
  if tg_table_name <> 'fund_transfers' and o->>'status' not in ('paid','released') then return new; end if;
  if nullif(current_setting('app.reason', true), '') is not null then return new; end if;
  foreach k in array array['owner_id','amount','income_date','expense_date','transfer_date','direction',
                           'beneficiary_id','status','period_start','period_end','released_on'] loop
    if (o->k) is distinct from (n->k) then
      raise exception 'This record is final. Delete (void) it and enter a corrected one.';
    end if;
  end loop;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['income','expenses','fund_transfers','profit_share_payouts','beneficiaries','owner_settings','shareholders'] loop
    execute format('drop trigger if exists audit_row on public.%I', t);
    execute format('create trigger audit_row after insert or update or delete on public.%I for each row execute function public.audit_row()', t);
  end loop;
  foreach t in array array['income','expenses','fund_transfers','profit_share_payouts'] loop
    execute format('drop trigger if exists lock_money on public.%I', t);
    execute format('create trigger lock_money before update on public.%I for each row execute function public.lock_money()', t);
    execute format('revoke delete on public.%I from authenticated', t);
  end loop;
end $$;

-- void = remove from totals, keep the full record and reason in audit_log
create or replace function public.void_record(p_table text, p_id uuid, p_reason text default 'Voided in app')
returns void language plpgsql security definer set search_path = '' as $$
declare v_payout uuid; n int;
begin
  if p_table not in ('income','expenses','fund_transfers','profit_share_payouts') then raise exception 'Not allowed.'; end if;
  perform set_config('app.reason', coalesce(nullif(trim(p_reason), ''), 'Voided'), true);
  if p_table = 'fund_transfers' then
    select payout_id into v_payout from public.fund_transfers where id = p_id and owner_id = auth.uid();
  end if;
  execute format('delete from public.%I where id = $1 and owner_id = $2', p_table) using p_id, auth.uid();
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Record not found.'; end if;
  if v_payout is not null then
    update public.profit_share_payouts set status = 'planned', released_on = null
     where id = v_payout and owner_id = auth.uid()
       and not exists (select 1 from public.fund_transfers where payout_id = v_payout);
  end if;
  perform set_config('app.reason', '', true);
end $$;
revoke execute on function public.void_record(text, uuid, text) from public, anon;
grant execute on function public.void_record(text, uuid, text) to authenticated;

-- receipt numbers are never reused after a void
create table if not exists public.receipt_counters (owner_id uuid primary key, last_no int not null);
alter table public.receipt_counters enable row level security;
revoke all on public.receipt_counters from anon, authenticated;
insert into public.receipt_counters select owner_id, max(receipt_no) from public.fund_transfers group by owner_id
  on conflict do nothing;
create or replace function public.fund_transfers_number() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.receipt_counters as c values (new.owner_id, 1)
    on conflict (owner_id) do update set last_no = c.last_no + 1
    returning last_no into new.receipt_no;
  return new;
end $$;

-- balance = opening + everything before the period + the period, including transfers
create or replace function public.dashboard_summary(p_from date default null, p_to date default null)
returns table (subscription_total numeric, total_income numeric, paid_income numeric, pending_income numeric,
  total_expenses numeric, paid_expenses numeric, pending_expenses numeric,
  net_cash_flow numeric, profit_share_pool numeric, opening_balance numeric, closing_balance numeric)
language sql stable set search_path = '' as $$
  with m as (
    select income_date as d, amount as v from public.income where status = 'paid'
    union all select expense_date, -amount from public.expenses where status = 'paid'
    union all select transfer_date, case when direction = 'from_shareholder' then amount else -amount end from public.fund_transfers
  ), b as (
    select coalesce(sum(v) filter (where d < p_from), 0) as before,
           coalesce(sum(v) filter (where (p_from is null or d >= p_from) and (p_to is null or d <= p_to)), 0) as during from m
  ), i as (
    select coalesce(sum(amount),0) t, coalesce(sum(amount) filter (where status='paid'),0) p,
           coalesce(sum(amount) filter (where status='pending'),0) n,
           coalesce(sum(amount) filter (where status='paid' and lower(category)='subscription'),0) s
    from public.income where (p_from is null or income_date >= p_from) and (p_to is null or income_date <= p_to)
  ), e as (
    select coalesce(sum(amount),0) t, coalesce(sum(amount) filter (where status='paid'),0) p,
           coalesce(sum(amount) filter (where status='pending'),0) n
    from public.expenses where (p_from is null or expense_date >= p_from) and (p_to is null or expense_date <= p_to)
  ), s as (
    select coalesce(max(o.opening_balance),0) ob, coalesce(max(o.profit_share_percent),25) pct from public.owner_settings o
  )
  select i.s, i.t, i.p, i.n, e.t, e.p, e.n, i.p - e.p,
         round(greatest(i.p - e.p, 0) * s.pct / 100, 2),
         s.ob + b.before, s.ob + b.before + b.during
  from i, e, s, b;
$$;

-- stop signed-out visitors turning usernames into emails
do $$ begin
  if to_regprocedure('public.login_email(text)') is not null then
    revoke execute on function public.login_email(text) from public, anon, authenticated;
  end if;
end $$;
commit;
