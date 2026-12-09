'use client';
import { PageHeading, StatCard } from '@/components/ui';
import { CrudTable, StatusChip, useRows, type Field, type Row } from '@/components/crud';
import { db } from '@/lib/supabase';
import { Icon } from '@/components/icons';
import { num, sumBy } from '@/components/format';

type Shareholder = { id: string; name: string; email: string | null; username: string | null; active: boolean; beneficiary_id: string | null; beneficiaries: { percent: number; notes: string | null } | null };

const fields: Field[] = [
  { key: 'name', label: 'Name', required: true, wide: true },
  { key: 'email', label: 'Login email', type: 'email', required: true, wide: true, hint: 'Must be the same email you create under Supabase → Authentication → Users. That is how they sign in to ShareLedger.' },
  { key: 'username', label: 'Username (optional)', wide: true, hint: 'They can sign in with this instead of the email. Letters, numbers, dot, dash or underscore, 3–30 characters.' },
  { key: 'percent', label: 'Share of the pool (%)', type: 'number', required: true, hint: 'All active shareholders together cannot exceed 100%.' },
  { key: 'active', label: 'Active (can see their share)', type: 'checkbox', defaultValue: true },
  { key: 'notes', label: 'Notes (private)', type: 'textarea' },
];

export default function ShareholdersPage() {
  const sh = useRows<Shareholder>('shareholders', { select: '*, beneficiaries(percent, notes)', order: 'name', asc: true });
  const rows = sh.rows;
  const pct = (r: Shareholder) => num(r.beneficiaries?.percent);
  const allocated = sumBy(rows, pct, r => r.active);

  const save = async (v: Row, row: Shareholder | null) => {
    const { error } = await db().rpc('save_shareholder', { p_id: row?.id ?? null, p_name: v.name, p_email: v.email, p_percent: v.percent, p_active: v.active, p_notes: v.notes, p_username: v.username });
    return error ? error.message : null;
  };
  const remove = async (row: Shareholder) => {
    const { error } = await db().rpc('delete_shareholder', { p_id: row.id });
    return error ? error.message : null;
  };

  return <>
    <div className="heading-row"><PageHeading eyebrow="OWNER FINANCE / SHAREHOLDERS" title="Shareholders" description="Who shares in your profit and how much. Shareholders see only totals and their own share in the ShareLedger app." /></div>
    <div className="stats-grid three">
      <StatCard label="Active Shareholders" value={String(rows.filter(r => r.active).length)} note="With ShareLedger access" icon="Users" tone="blue" />
      <StatCard label="Allocated" value={`${allocated.toFixed(2)}%`} note="Of the profit share pool" icon="Gift" tone="violet" />
      <StatCard label="Unallocated" value={`${Math.max(0, 100 - allocated).toFixed(2)}%`} note="Still available" icon="Wallet" tone="green" />
    </div>
    <CrudTable<Shareholder> title="Shareholder list" subtitle="Add, edit or remove shareholders" noun="shareholders" addLabel="Add shareholder"
      rows={rows} loading={sh.loading} error={sh.error} reload={sh.reload} fields={fields}
      onSave={save} onDelete={remove}
      deleteWarning="This removes the shareholder and their share percentage. If they already have payouts, set them to inactive instead."
      toForm={r => ({ name: r.name, email: r.email, username: r.username, percent: r.beneficiaries?.percent, active: r.active, notes: r.beneficiaries?.notes })}
      columns={[
        { label: 'Shareholder', render: r => <span className="description-cell">{r.name}<span className="sub-line">{r.username ? `@${r.username} · ` : ''}{r.email || 'no email'}</span></span> },
        { label: 'Share', render: r => <b>{pct(r).toFixed(2)}%</b> },
        { label: 'Status', render: r => <StatusChip status={r.active ? 'active' : 'inactive'} /> },
      ]} />
    <div className="info-banner"><Icon name="Info" size={17} /><p><b>To let someone sign in:</b> create their login in Supabase (Authentication → Users → Add user, same email, tick Auto Confirm), then add them here with that email. They install ShareLedger and sign in. Nothing else is needed.</p></div>
  </>;
}
