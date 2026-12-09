'use client';
import { PageHeading, StatCard } from '@/components/ui';
import { CrudTable, StatusChip, tableDelete, tableSave, useRows, type Field } from '@/components/crud';
import { fmtDate, peso, sumBy, todayISO } from '@/components/format';

type Income = { id: string; income_date: string; title: string; category: string; amount: number; status: string; store_id: string | null; reference: string | null; notes: string | null };
type Store = { id: string; name: string };

export default function IncomePage() {
  const income = useRows<Income>('income', { order: 'income_date' });
  const stores = useRows<Store>('stores', { order: 'name', asc: true });
  const storeName = new Map(stores.rows.map(s => [s.id, s.name]));
  const fields: Field[] = [
    { key: 'income_date', label: 'Date', type: 'date', required: true, defaultValue: todayISO() },
    { key: 'amount', label: 'Amount (₱)', type: 'number', required: true },
    { key: 'title', label: 'Description', required: true, wide: true, defaultValue: 'Platform subscription' },
    { key: 'category', label: 'Category', required: true, suggestions: ['Subscription', 'Setup fee', 'Customization', 'Other'], defaultValue: 'Subscription' },
    { key: 'status', label: 'Status', type: 'select', defaultValue: 'paid', options: [{ value: 'paid', label: 'Paid' }, { value: 'pending', label: 'Pending' }] },
    { key: 'store_id', label: 'Store (optional)', type: 'select', options: [{ value: '', label: '— None —' }, ...stores.rows.map(s => ({ value: s.id, label: s.name }))] },
    { key: 'reference', label: 'Reference (optional)' },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ];
  const rows = income.rows;
  const paid = (r: Income) => r.status === 'paid';
  return <>
    <div className="heading-row"><PageHeading eyebrow="FINANCE / INCOME" title="Income" description="Track platform subscription revenue and other income received." /></div>
    <div className="stats-grid three">
      <StatCard label="Total Platform Income" value={peso(sumBy(rows, r => r.amount))} note="All recorded income" icon="Wallet" tone="blue" />
      <StatCard label="Paid Platform Income" value={peso(sumBy(rows, r => r.amount, paid))} note="Successfully collected" icon="Check" tone="green" />
      <StatCard label="Pending Income" value={peso(sumBy(rows, r => r.amount, r => !paid(r)))} note="Awaiting collection" icon="CalendarDays" tone="amber" />
    </div>
    <CrudTable<Income> title="Income records" subtitle="Add, edit or delete income entries" noun="income records" addLabel="Add income"
      rows={rows} loading={income.loading} error={income.error} reload={income.reload} fields={fields}
      onSave={tableSave('income')} onDelete={tableDelete('income')}
      columns={[
        { label: 'Date', render: r => <span className="date-cell">{fmtDate(r.income_date)}</span> },
        { label: 'Description', render: r => <span className="description-cell">{r.title}{r.store_id && storeName.get(r.store_id) && <span className="sub-line">{storeName.get(r.store_id)}</span>}</span> },
        { label: 'Category', render: r => <span className="tag income">{r.category}</span> },
        { label: 'Amount', render: r => <span className="amount-cell">{peso(r.amount)}</span> },
        { label: 'Status', render: r => <StatusChip status={r.status} /> },
      ]} />
  </>;
}
