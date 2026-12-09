'use client';
import { PageHeading, StatCard, Panel, MiniBar } from '@/components/ui';
import { TrendChart } from '@/components/charts';
import { ErrorNote, StatusChip, useRows, useRpc } from '@/components/crud';
import { usePeriod } from '@/components/period';
import { fmtDate, num, peso } from '@/components/format';

type Summary = { paid_income: number; pending_income: number; paid_expenses: number; pending_expenses: number; net_cash_flow: number; profit_share_pool: number; closing_balance: number; total_income: number; total_expenses: number };
type Month = { month: string; paid_income: number; paid_expenses: number; net_cash_flow: number };
type Cat = { category: string; total: number };
type Tx = { id: string; title: string; category: string; amount: number; status: string; income_date?: string; expense_date?: string };

function Categories({ rows, tone }: { rows: Cat[]; tone: string }) {
  const max = Math.max(1, ...rows.map(r => num(r.total)));
  return rows.length === 0 ? <div className="empty-state">Nothing recorded for this period.</div>
    : <div className="expense-bars">{rows.slice(0, 6).map(r => <div key={r.category}><MiniBar label={r.category} value={peso(r.total)} percent={Math.round((num(r.total) / max) * 100)} tone={tone} /></div>)}</div>;
}

export default function DashboardPage() {
  const { period, picker } = usePeriod('all');
  const range = { p_from: period.from, p_to: period.to };
  const sum = useRpc<Summary[]>('dashboard_summary', range);
  const incCat = useRpc<Cat[]>('income_by_category', range);
  const expCat = useRpc<Cat[]>('expense_by_category', range);
  const months = useRows<Month>('monthly_cashflow', { order: 'month', asc: false, limit: 12 });
  const recentInc = useRows<Tx>('income', { order: 'income_date', limit: 5 });
  const recentExp = useRows<Tx>('expenses', { order: 'expense_date', limit: 5 });
  const s = sum.data?.[0];

  const trend = [...months.rows].reverse().map(m => ({ month: m.month, income: num(m.paid_income), expenses: num(m.paid_expenses), net: num(m.net_cash_flow) }));
  const recent = [
    ...recentInc.rows.map(r => ({ ...r, kind: 'income' as const, date: r.income_date ?? '' })),
    ...recentExp.rows.map(r => ({ ...r, kind: 'expense' as const, date: r.expense_date ?? '' })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  return <>
    <div className="heading-row"><PageHeading eyebrow="OVERVIEW" title="Dashboard" description="Your platform income, expenses and profit share at a glance." /><div className="action-row">{picker}</div></div>
    <ErrorNote message={sum.error ?? months.error} />
    <div className="stats-grid six">
      <StatCard label="Paid Income" value={peso(s?.paid_income)} note="Cash received" icon="ArrowDownLeft" tone="green" />
      <StatCard label="Pending Income" value={peso(s?.pending_income)} note="Awaiting collection" icon="CalendarDays" tone="amber" />
      <StatCard label="Paid Expenses" value={peso(s?.paid_expenses)} note="Cash spent" icon="ArrowUpRight" tone="rose" />
      <StatCard label="Net Cash Flow" value={peso(s?.net_cash_flow)} note="Received minus spent" icon="Activity" tone="blue" />
      <StatCard label="Profit Share Pool" value={peso(s?.profit_share_pool)} note="Share of net profit" icon="Gift" tone="violet" />
      <StatCard label="Closing Balance" value={peso(s?.closing_balance)} note="Opening + net" icon="Landmark" tone="mint" />
    </div>
    <Panel title="Cash flow movement" subtitle="Paid income and paid expenses, last 12 months"><TrendChart rows={trend} /></Panel>
    <div className="dashboard-grid">
      <Panel title="Income by category" subtitle="Selected period"><Categories rows={incCat.data ?? []} tone="green" /></Panel>
      <Panel title="Expenses by category" subtitle="Selected period"><Categories rows={expCat.data ?? []} tone="amber" /></Panel>
    </div>
    <div style={{ height: 14 }} />
    <Panel title="Recent activity" subtitle="Latest income and expenses">
      {recent.length === 0 ? <div className="empty-state">No records yet. Add income or expenses to get started.</div>
        : <div className="table-scroll"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>{recent.map(r => <tr key={r.kind + r.id}><td className="date-cell">{fmtDate(r.date)}</td><td className="description-cell">{r.title}</td>
            <td><span className={`tag ${r.kind}`}>{r.category}</span></td>
            <td className={`amount-cell ${r.kind === 'expense' ? 'negative' : ''}`}>{r.kind === 'expense' ? '− ' : ''}{peso(r.amount)}</td>
            <td><StatusChip status={r.status} /></td></tr>)}</tbody></table></div>}
    </Panel>
  </>;
}
