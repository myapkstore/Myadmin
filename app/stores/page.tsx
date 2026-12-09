'use client';
import { PageHeading, StatCard } from '@/components/ui';
import { CrudTable, StatusChip, tableDelete, tableSave, useRows, type Field } from '@/components/crud';
import { peso, sumBy } from '@/components/format';

type Store = { id: string; name: string; contact_name: string | null; contact_email: string | null; contact_phone: string | null; billing_mode: string; monthly_fee: number; billing_day: number | null; status: string; app_name: string | null; notes: string | null };

const fields: Field[] = [
  { key: 'name', label: 'Store name', required: true, wide: true },
  { key: 'contact_name', label: 'Contact person' },
  { key: 'contact_phone', label: 'Phone' },
  { key: 'contact_email', label: 'Email', type: 'email', wide: true },
  { key: 'billing_mode', label: 'Billing', type: 'select', defaultValue: 'monthly', options: [{ value: 'monthly', label: 'Monthly' }, { value: 'paid_up', label: 'Paid up (one-time)' }] },
  { key: 'monthly_fee', label: 'Monthly fee (₱)', type: 'number', defaultValue: 0 },
  { key: 'billing_day', label: 'Billing day (1–28)', type: 'number', step: '1' },
  { key: 'status', label: 'Status', type: 'select', defaultValue: 'active', options: ['active', 'grace', 'restricted', 'suspended', 'terminated'].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) })) },
  { key: 'app_name', label: 'App name', wide: true },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

export default function StoresPage() {
  const st = useRows<Store>('stores', { order: 'name', asc: true });
  const rows = st.rows;
  const active = rows.filter(r => r.status === 'active');
  return <>
    <div className="heading-row"><PageHeading eyebrow="PLATFORM / STORES" title="Stores" description="The stores that use your platform and what they pay you. Keep only billing details here, never their orders or customers." /></div>
    <div className="stats-grid three">
      <StatCard label="Stores" value={String(rows.length)} note="All stores" icon="House" tone="blue" />
      <StatCard label="Active Stores" value={String(active.length)} note="Currently live" icon="Check" tone="green" />
      <StatCard label="Monthly Recurring" value={peso(sumBy(active, r => r.monthly_fee, r => r.billing_mode === 'monthly'))} note="Active monthly plans" icon="TrendingUp" tone="violet" />
    </div>
    <CrudTable<Store> title="Store list" subtitle="Add, edit or remove stores" noun="stores" addLabel="Add store"
      rows={rows} loading={st.loading} error={st.error} reload={st.reload} fields={fields}
      onSave={tableSave('stores')} onDelete={tableDelete('stores')}
      deleteWarning="Income already linked to this store is kept; it just loses the store link."
      columns={[
        { label: 'Store', render: r => <span className="description-cell">{r.name}{r.app_name && <span className="sub-line">{r.app_name}</span>}</span> },
        { label: 'Contact', render: r => <span>{r.contact_name || '—'}{(r.contact_phone || r.contact_email) && <span className="sub-line">{r.contact_phone || r.contact_email}</span>}</span> },
        { label: 'Billing', render: r => <span>{r.billing_mode === 'monthly' ? `${peso(r.monthly_fee)} / month` : 'Paid up'}{r.billing_day && <span className="sub-line">Day {r.billing_day}</span>}</span> },
        { label: 'Status', render: r => <StatusChip status={r.status} /> },
      ]} />
  </>;
}
