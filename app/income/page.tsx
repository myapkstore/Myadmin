'use client';
import { PageHeading, StatCard, Panel, MiniBar } from '@/components/ui';
import { CrudTable, StatusChip, tableDelete, tableSave, useRows, type Field } from '@/components/crud';
import { fmtDate, num, peso, sumBy, todayISO } from '@/components/format';

type Income = { id: string; income_date: string; title: string; category: string; amount: number; status: string; store_id: string | null; reference: string | null; notes: string | null };
type Client = { id: string; name: string };

const DEFAULT_SOURCES = ['General', 'Sales', 'Services', 'Subscription', 'Commission', 'Rental', 'Interest', 'Investment', 'Other'];

export default function IncomePage() {
  const income = useRows<Income>('income', { order: 'income_date' });
  const clients = useRows<Client>('stores', { order: 'name', asc: true });
  const clientName = new Map(clients.rows.map(c => [c.id, c.name]));
  const rows = income.rows;

  // every source you have used before shows up again as a suggestion; type a new name to create a new source
  const sources = [...new Set([...DEFAULT_SOURCES, ...rows.map(r => r.category)])];
  const bySource = new Map<string, number>();
  rows.forEach(r => bySource.set(r.category, (bySource.get(r.category) ?? 0) + num(r.amount)));
  const ranked = [...bySource.entries()].sort((a, b) => b[1] - a[1]);
  const top = Math.max(1, ...ranked.map(([, v]) => v));

  const fields: Field[] = [
    { key: 'income_date', label: 'Date', type: 'date', required: true, defaultValue: todayISO() },
    { key: 'amount', label: 'Amount (₱)', type: 'number', required: true },
    { key: 'title', label: 'Description', required: true, wide: true },
    { key: 'category', label: 'Income source', required: true, wide: true, suggestions: sources, defaultValue: 'General', hint: 'Pick one or type a new source, for example “Online sales” or “Rental”. New sources appear in the list next time.' },
    { key: 'status', label: 'Status', type: 'select', defaultValue: 'paid', options: [{ value: 'paid', label: 'Paid' }, { value: 'pending', label: 'Pending' }] },
    { key: 'store_id', label: 'Client (optional)', type: 'select', options: [{ value: '', label: '— None —' }, ...clients.rows.map(c => ({ value: c.id, label: c.name }))] },
    { key: 'reference', label: 'Reference (optional)' },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ];
  const paid = (r: Income) => r.status === 'paid';

  return <>
    <div className="heading-row"><PageHeading eyebrow="FINANCE / INCOME" title="Income" description="Record money coming in from any source: sales, services, subscriptions, rent, interest and more." /></div>
    <div className="stats-grid three">
      <StatCard label="Total Income" value={peso(sumBy(rows, r => r.amount))} note="All recorded income" icon="Wallet" tone="blue" />
      <StatCard label="Paid Income" value={peso(sumBy(rows, r => r.amount, paid))} note="Successfully collected" icon="Check" tone="green" />
      <StatCard label="Pending Income" value={peso(sumBy(rows, r => r.amount, r => !paid(r)))} note="Awaiting collection" icon="CalendarDays" tone="amber" />
    </div>
    <Panel title="Income sources" subtitle="Where your money comes from. Add a new source by typing it when you add income.">
      {ranked.length === 0 ? <div className="empty-state">No income yet. Add your first income below and choose or type its source.</div>
        : <div className="expense-bars">{ranked.map(([name, total]) => <div key={name}><MiniBar label={name} value={peso(total)} percent={Math.round((total / top) * 100)} tone="green" /></div>)}</div>}
    </Panel>
    <div style={{ height: 14 }} />
    <CrudTable<Income> title="Income records" subtitle="Add, edit or delete income entries" noun="income records" addLabel="Add income"
      rows={rows} loading={income.loading} error={income.error} reload={income.reload} fields={fields}
      onSave={tableSave('income')} onDelete={tableDelete('income')}
      columns={[
        { label: 'Date', render: r => <span className="date-cell">{fmtDate(r.income_date)}</span> },
        { label: 'Description', render: r => <span className="description-cell">{r.title}{r.store_id && clientName.get(r.store_id) && <span className="sub-line">{clientName.get(r.store_id)}</span>}</span> },
        { label: 'Source', render: r => <span className="tag income">{r.category}</span> },
        { label: 'Amount', render: r => <span className="amount-cell">{peso(r.amount)}</span> },
        { label: 'Status', render: r => <StatusChip status={r.status} /> },
      ]} />
  </>;
}
