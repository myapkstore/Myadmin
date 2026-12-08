-- OPTIONAL sample data so the dashboard shows numbers right away.
-- Run AFTER setup.sql and AFTER you created your owner user (Authentication > Users).
-- To remove it later, run the 5 delete lines at the bottom.
do $$
declare o uuid := (select id from auth.users order by created_at limit 1);
begin
  if o is null then raise exception 'Create your owner user first (Authentication > Users > Add user).'; end if;

  insert into public.stores (owner_id, name, billing_mode, monthly_fee, status, notes) values
    (o, 'Sample Store A', 'monthly', 1499, 'active', 'sample'),
    (o, 'Sample Store B', 'monthly', 799, 'active', 'sample');

  insert into public.income (owner_id, income_date, title, category, amount, status, notes) values
    (o, '2026-12-02', 'Platform subscription - Annual plan', 'Subscription', 12000, 'paid', 'sample'),
    (o, '2026-12-01', 'Platform subscription - Monthly plan', 'Subscription', 1499, 'paid', 'sample'),
    (o, '2026-11-27', 'Platform subscription - Monthly plan', 'Subscription', 799, 'paid', 'sample'),
    (o, '2026-11-20', 'Setup fee - new store', 'Setup fee', 22202, 'paid', 'sample'),
    (o, '2026-12-05', 'Platform subscription - Monthly plan', 'Subscription', 3400, 'pending', 'sample');

  insert into public.expenses (owner_id, expense_date, title, category, amount, status, notes) values
    (o, '2026-11-29', 'Cloud hosting and infrastructure', 'Cloud hosting', 2450, 'paid', 'sample'),
    (o, '2026-11-25', 'Software and tools', 'Software & tools', 1250, 'paid', 'sample'),
    (o, '2026-11-22', 'Domain registration', 'Domain & services', 550, 'paid', 'sample'),
    (o, '2026-12-08', 'Domain renewal', 'Domain & services', 250, 'pending', 'sample'),
    (o, '2026-12-09', 'Other costs', 'Other costs', 500, 'pending', 'sample');

  insert into public.beneficiaries (owner_id, name, relationship, percent, notes) values
    (o, 'Beneficiary 01', 'Family', 50, 'sample'),
    (o, 'Beneficiary 02', 'Family', 50, 'sample');

  insert into public.apk_releases (owner_id, version, build, released_on, size_mb, status, notes) values
    (o, '1.3.0', 91, '2026-10-30', 17.9, 'archived', 'sample'),
    (o, '1.3.2', 98, '2026-11-18', 18.2, 'previous', 'sample'),
    (o, '1.4.0', 104, '2026-12-02', 18.6, 'latest', 'sample');
end $$;

-- cleanup (run these to remove ONLY the sample rows):
-- delete from public.profit_share_payouts where notes = 'sample';
-- delete from public.income where notes = 'sample';
-- delete from public.expenses where notes = 'sample';
-- delete from public.beneficiaries where notes = 'sample';
-- delete from public.apk_releases where notes = 'sample';
-- delete from public.stores where notes = 'sample';
