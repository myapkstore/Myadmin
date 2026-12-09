'use client';
import { PageHeading, StatCard, Panel, MiniBar } from '@/components/ui';
import { TrendChart } from '@/components/charts';
import { ErrorNote, useRows, useRpc } from '@/components/crud';
import { usePeriod } from '@/components/period';
import { num, peso } from '@/components/format';

type Summary = { total_income: number; total_expenses: number; net_cash_flow: number };
type Month = { month: string; paid_income: number; paid_expenses: number; net_cash_flow: number };
type Cat = { category: string; total: number };

function Cats({ rows, tone }: { rows: Cat[]; tone: string }) {
  const max = Math.max(1, ...rows.map(r => num(r.total)));
  return rows.length === 0 ? <div className="empty-state">Nothing recorded for this period.</div>
    : <div className="expense-bars">{rows.map(r => <div key={r.category}><MiniBar label={r.category} value={peso(r.total)} percent={Math.round((num(r.total) / max) * 100)} tone={tone} /></div>)}</div>;
}

export default function ReportsPage() {
  const { period, picker } = usePeriod('year');
  const range = { p_from: period.from, p_to: period.to };
  const sum = useRpc<Summary[]>('dashboard_summary', range);
  const inc = useRpc<Cat[]>('income_by_category', range);
  const exp = useRpc<Cat[]>('expense_by_category', range);
  const months = useRows<Month>('monthly_cashflow', { order: 'month', asc: false, limit: 12 });
  const s = sum.data?.[0];
  const trend = [...months.rows].reverse().map(m => ({ month: m.month, income: num(m.paid_income), expenses: num(m.paid_expenses), net: num(m.net_cash_flow) }));
  return <>
    <div className="heading-row"><PageHeading eyebrow="ANALYTICS" title="Reports" description="Review platform performance across the selected period." /><div className="action-row">{picker}</div></div>
    <ErrorNote message={sum.error ?? months.error} />
    <div className="stats-grid three">
      <StatCard label="Total Platform Income" value={peso(s?.total_income)} note={period.label} icon="Wallet" tone="blue" />
      <StatCard label="Total Expenses" value={peso(s?.total_expenses)} note={period.label} icon="ReceiptText" tone="rose" />
      <StatCard label="Net Cash Flow" value={peso(s?.net_cash_flow)} note="Cash basis (paid only)" icon="TrendingUp" tone="green" />
    </div>
    <Panel title="Financial performance" subtitle="Monthly overview, last 12 months"><TrendChart rows={trend} /></Panel>
    <div className="dashboard-grid">
      <Panel title="Income by category" subtitle={period.label}><Cats rows={inc.data ?? []} tone="green" /></Panel>
      <Panel title="Expenses by category" subtitle={period.label}><Cats rows={exp.data ?? []} tone="amber" /></Panel>
    </div>
  </>;
}
