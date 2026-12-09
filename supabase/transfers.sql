-- =====================================================================
-- FUND TRANSFERS (admin <-> shareholder) with numbered receipts.
-- Run ONCE in the SQL Editor, AFTER setup.sql, shareholders.sql, crud.sql, username.sql and multi_owner.sql.
-- Safe to run again.
--
-- A transfer is money that actually moved between you (admin) and a shareholder:
--   to_shareholder   : profit share payout, advance / loan
--   from_shareholder : capital contribution, repayment
-- Transfers do NOT change income, expenses, net cash flow or the profit share pool.
-- Each transfer gets the next receipt number of YOUR workspace (TR-000001, TR-000002, ...).
-- =====================================================================

create table if not exists public.fund_transfers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  receipt_no integer not null,
  beneficiary_id uuid not null references public.beneficiaries(id) on delete restrict,
  direction text not null check (direction in ('to_shareholder', 'from_shareholder')),
  kind text not null default 'profit_share' check (kind in ('profit_share', 'advance', 'capital', 'repayment', 'other')),
  amount numeric(12,2) not null check (amount > 0),
  transfer_date date not null default current_date,
  method text not null default 'cash' check (method in ('cash', 'gcash', 'bank', 'check', 'other')),
  reference text,
  payout_id uuid references public.profit_share_payouts(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, receipt_no),
  check ((direction = 'to_shareholder' and kind in ('profit_share', 'advance', 'other'))
      or (direction = 'from_shareholder' and kind in ('capital', 'repayment', 'other')))
);
create index if not exists fund_transfers_owner_idx on public.fund_transfers (owner_id, transfer_date desc);
create index if not exists fund_transfers_beneficiary_idx on public.fund_transfers (beneficiary_id);

-- next receipt number per owner
create or replace function public.fund_transfers_number() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.receipt_no is null then
    perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 0));
    select coalesce(max(receipt_no), 0) + 1 into new.receipt_no from public.fund_transfers where owner_id = new.owner_id;
  end if;
  return new;
end $$;
drop trigger if exists fund_transfers_number on public.fund_transfers;
create trigger fund_transfers_number before insert on public.fund_transfers
  for each row execute function public.fund_transfers_number();

-- the receipt number never changes
create or replace function public.fund_transfers_keep_number() returns trigger
language plpgsql set search_path = '' as $$
begin new.receipt_no := old.receipt_no; return new; end $$;
drop trigger if exists fund_transfers_keep_number on public.fund_transfers;
create trigger fund_transfers_keep_number before update on public.fund_transfers
  for each row execute function public.fund_transfers_keep_number();

-- a transfer linked to a planned payout marks that payout as Released
create or replace function public.fund_transfers_release_payout() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.payout_id is not null and new.direction = 'to_shareholder' then
    update public.profit_share_payouts set status = 'released', released_on = new.transfer_date
     where id = new.payout_id and owner_id = new.owner_id and status <> 'released';
  end if;
  return new;
end $$;
drop trigger if exists fund_transfers_release on public.fund_transfers;
create trigger fund_transfers_release after insert or update of payout_id on public.fund_transfers
  for each row execute function public.fund_transfers_release_payout();

drop trigger if exists fund_transfers_updated_at on public.fund_transfers;
create trigger fund_transfers_updated_at before update on public.fund_transfers
  for each row execute function public.set_updated_at();

-- security: only the owner of the row
alter table public.fund_transfers enable row level security;
drop policy if exists owner_all on public.fund_transfers;
create policy owner_all on public.fund_transfers for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.fund_transfers from anon;
grant select, insert, update, delete on public.fund_transfers to authenticated;

-- what a shareholder may see: only their own transfers (read-only)
create or replace function public.shareholder_my_transfers()
returns table (receipt_no integer, transfer_date date, direction text, kind text, amount numeric,
               method text, reference text, notes text, workspace_name text, shareholder_name text)
language sql stable security definer set search_path = '' as $$
  select t.receipt_no, t.transfer_date, t.direction, t.kind, t.amount, t.method, t.reference, t.notes,
         coalesce((select nullif(o.workspace_name, '') from public.owner_settings o where o.owner_id = m.owner_id), 'Admin'),
         m.name
  from public.fund_transfers t
  join public.internal_my_shareholder() m on t.beneficiary_id = m.beneficiary_id and t.owner_id = m.owner_id
  order by t.transfer_date desc, t.receipt_no desc;
$$;
revoke execute on function public.shareholder_my_transfers() from public, anon;
grant execute on function public.shareholder_my_transfers() to authenticated;

-- deleting a shareholder is blocked once they have payouts or transfers (set them inactive instead)
create or replace function public.delete_shareholder(p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare v_ben uuid;
begin
  select beneficiary_id into v_ben from public.shareholders where id = p_id;
  delete from public.shareholders where id = p_id;
  if v_ben is not null then delete from public.beneficiaries where id = v_ben; end if;
exception when foreign_key_violation then
  raise exception 'This shareholder already has payouts or transfers. Set them to inactive instead of deleting.';
end $$;
revoke execute on function public.delete_shareholder(uuid) from public, anon;
grant execute on function public.delete_shareholder(uuid) to authenticated;
