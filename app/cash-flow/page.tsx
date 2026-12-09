'use client';
import { PageHeading, StatCard, Panel, MiniBar } from '@/components/ui';
import { TrendChart } from '@/components/charts';
import { ErrorNote, useRows, useRpc } from '@/components/crud';
import { usePeriod } from '@/components/period';
import { monthLabel, num, peso } from '@/components/format';

type Summary = { paid_income: number; pending_income: number; paid_expenses: number; net_cash_flow: number; opening_balance: number };
type Month = { month: string; paid_income: number; paid_expenses: number; net_cash_flow: number };

export default function CashFlowPage() {
  const { period, picker } = usePeriod('all');
  const sum = useRpc<Summary[]>('dashboard_summary', { p_from: period.from, p_to: period.to });
  const months = useRows<Month>('monthly_cashflow', { order: 'month', asc: false, limit: 24 });
  const s = sum.data?.[0];
  const paid = num(s?.paid_income), pending = num(s?.pending_income), total = Math.max(1, paid + pending);
  const trend = [...months.rows].reverse().slice(-12).map(m => ({ month: m.month, income: num(m.paid_income), expenses: num(m.paid_expenses), net: num(m.net_cash_flow) }));
  return <>
    <div className="heading-row"><PageHeading eyebrow="FINANCE / CASH FLOW" title="Cash Flow" description="Understand what has actually entered and left your accounts." /><div className="action-row">{picker}</div></div>
    <ErrorNote message={sum.error ?? months.error} />
    <div className="stats-grid four">
      <StatCard label="Paid Platform Income" value={peso(s?.paid_income)} note="Cash received" icon="ArrowDownLeft" tone="green" />
      <StatCard label="Paid Expenses" value={peso(s?.paid_expenses)} note="Cash spent" icon="ArrowUpRight" tone="rose" />
      <StatCard label="Net Cash Flow" value={peso(s?.net_cash_flow)} note="Received minus spent" icon="Activity" tone="blue" />
      <StatCard label="Opening Balance" value={peso(s?.opening_balance)} note="Set in Settings" icon="Landmark" tone="violet" />
    </div>
    <Panel title="Cash flow movement" subtitle="Last 12 months"><TrendChart rows={trend} /></Panel>
    <div className="dashboard-grid">
      <Panel title="Cash flow summary" subtitle={period.label}>
        <div className="flow-list">
          <div><span><i className="flow-dot income-dot" />Paid income</span><b>{peso(s?.paid_income)}</b></div>
          <div><span><i className="flow-dot expense-dot" />Paid expenses</span><b className="negative">− {peso(s?.paid_expenses)}</b></div>
          <div className="flow-total"><span>Net cash flow</span><b>{peso(s?.net_cash_flow)}</b></div>
        </div>
      </Panel>
      <Panel title="Income collection" subtitle="Paid versus pending income">
        <MiniBar label="Paid income" value={peso(paid)} percent={Math.round((paid / total) * 100)} tone="green" />
        <MiniBar label="Pending income" value={peso(pending)} percent={Math.round((pending / total) * 100)} tone="amber" />
      </Panel>
    </div>
    <div style={{ height: 14 }} />
    <Panel title="Monthly cash flow" subtitle="Paid income, paid expenses and net, month by month">
      {months.rows.length === 0 ? <div className="empty-state">No cash flow recorded yet.</div>
        : <div className="table-scroll"><table><thead><tr><th>Month</th><th>Paid income</th><th>Paid expenses</th><th>Net</th></tr></thead>
          <tbody>{months.rows.map(m => <tr key={m.month}><td className="description-cell">{monthLabel(m.month)}</td><td className="amount-cell">{peso(m.paid_income)}</td><td className="amount-cell negative">{peso(m.paid_expenses)}</td><td className="amount-cell">{peso(m.net_cash_flow)}</td></tr>)}</tbody></table></div>}
    </Panel>
  </>;
}
