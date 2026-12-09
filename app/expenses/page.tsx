'use client';
import { PageHeading, StatCard } from '@/components/ui';
import { CrudTable, StatusChip, tableDelete, tableSave, useRows, type Field } from '@/components/crud';
import { fmtDate, peso, sumBy, todayISO } from '@/components/format';

type Expense = { id: string; expense_date: string; title: string; category: string; amount: number; status: string; notes: string | null };

const DEFAULT_CATEGORIES = ['Operations', 'Software', 'Services', 'Marketing', 'Supplies', 'Salary', 'Rent', 'Utilities', 'Taxes', 'Reserve fund', "Owner's pay", 'Other costs'];

const fieldsFor = (cats: string[]): Field[] => [
  { key: 'expense_date', label: 'Date', type: 'date', required: true, defaultValue: todayISO() },
  { key: 'amount', label: 'Amount (₱)', type: 'number', required: true },
  { key: 'title', label: 'Description', required: true, wide: true },
  { key: 'category', label: 'Category', required: true, wide: true, suggestions: cats, defaultValue: 'Other costs', hint: 'Pick one or type a new category.' },
  { key: 'status', label: 'Status', type: 'select', defaultValue: 'paid', options: [{ value: 'paid', label: 'Paid' }, { value: 'pending', label: 'Pending' }] },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

export default function ExpensesPage() {
  const ex = useRows<Expense>('expenses', { order: 'expense_date' });
  const rows = ex.rows;
  const fields = fieldsFor([...new Set([...DEFAULT_CATEGORIES, ...rows.map(r => r.category)])]);
  const paid = (r: Expense) => r.status === 'paid';
  return <>
    <div className="heading-row"><PageHeading eyebrow="FINANCE / EXPENSES" title="Expenses" description="Keep an organized record of everything you spend." /></div>
    <div className="stats-grid three">
      <StatCard label="Total Expenses" value={peso(sumBy(rows, r => r.amount))} note="All recorded expenses" icon="ReceiptText" tone="rose" />
      <StatCard label="Paid Expenses" value={peso(sumBy(rows, r => r.amount, paid))} note="Cash already spent" icon="Check" tone="green" />
      <StatCard label="Pending Expenses" value={peso(sumBy(rows, r => r.amount, r => !paid(r)))} note="Awaiting payment" icon="CalendarDays" tone="amber" />
    </div>
    <CrudTable<Expense> title="Expense records" subtitle="Add, edit or delete expenses" noun="expenses" addLabel="Add expense"
      rows={rows} loading={ex.loading} error={ex.error} reload={ex.reload} fields={fields}
      onSave={tableSave('expenses')} onDelete={tableDelete('expenses')}
      columns={[
        { label: 'Date', render: r => <span className="date-cell">{fmtDate(r.expense_date)}</span> },
        { label: 'Description', render: r => <span className="description-cell">{r.title}</span> },
        { label: 'Category', render: r => <span className="tag expense">{r.category}</span> },
        { label: 'Amount', render: r => <span className="amount-cell negative">{peso(r.amount)}</span> },
        { label: 'Status', render: r => <StatusChip status={r.status} /> },
      ]} />
  </>;
}
