'use client';
import { PageHeading, StatCard, Panel, MiniBar } from '@/components/ui';
import { TrendChart } from '@/components/charts';
import { ErrorNote, useRpc } from '@/components/crud';
import { usePeriod } from '@/components/period';
import { monthLabel, num, peso } from '@/components/format';

type Summary = { paid_income: number; paid_expenses: number; net_cash_flow: number; profit_share_pool: number };
type Month = { month: string; paid_income: number; paid_expenses: number; net_cash_flow: number };

export default function CashFlowPage() {
  const { period, picker } = usePeriod('all');
  const sum = useRpc<Summary[]>('shareholder_summary', { p_from: period.from, p_to: period.to });
  const months = useRpc<Month[]>('shareholder_monthly_cashflow', { p_months: 12 });
  const s = sum.data?.[0];
  const income = num(s?.paid_income), spent = num(s?.paid_expenses), net = num(s?.net_cash_flow);
  const rows = months.data ?? [];
  const trend = rows.map(m => ({ month: m.month, income: num(m.paid_income), expenses: num(m.paid_expenses), net: num(m.net_cash_flow) }));
  return <>
    <div className="heading-row"><PageHeading eyebrow="SHAREHOLDER / CASH FLOW" title="Cash Flow" description="What has actually come in and gone out of the platform." /><div className="action-row">{picker}</div></div>
    <ErrorNote message={sum.error ?? months.error} />
    <div className="stats-grid four">
      <StatCard label="Paid Platform Income" value={peso(income)} note="Cash received" icon="ArrowDownLeft" tone="green" />
      <StatCard label="Paid Expenses" value={peso(spent)} note="Cash spent" icon="ArrowUpRight" tone="rose" />
      <StatCard label="Net Cash Flow" value={peso(net)} note="Received minus spent" icon="Activity" tone="blue" />
      <StatCard label="Profit Share Pool" value={peso(s?.profit_share_pool)} note="Share of net profit" icon="Gift" tone="violet" />
    </div>
    <Panel title="Cash flow movement" subtitle="Last 12 months"><TrendChart rows={trend} /></Panel>
    <div className="dashboard-grid">
      <Panel title="Cash flow summary" subtitle={period.label}>
        <div className="flow-list">
          <div><span><i className="flow-dot income-dot" />Paid income</span><b>{peso(income)}</b></div>
          <div><span><i className="flow-dot expense-dot" />Paid expenses</span><b className="negative">− {peso(spent)}</b></div>
          <div className="flow-total"><span>Net cash flow</span><b>{peso(net)}</b></div>
        </div>
      </Panel>
      <Panel title="Where the cash goes" subtitle="Share of income kept after expenses">
        <MiniBar label="Kept (net)" value={peso(net)} percent={income > 0 ? Math.max(0, Math.round((net / income) * 100)) : 0} tone="green" />
        <MiniBar label="Spent (expenses)" value={peso(spent)} percent={income > 0 ? Math.min(100, Math.round((spent / income) * 100)) : 0} tone="amber" />
      </Panel>
    </div>
    <div style={{ height: 14 }} />
    <Panel title="Monthly cash flow" subtitle="Totals only. Store names and individual transactions are not shown.">
      {rows.length === 0 ? <div className="empty-state">No cash flow recorded yet.</div>
        : <div className="table-scroll"><table><thead><tr><th>Month</th><th>Paid income</th><th>Paid expenses</th><th>Net</th></tr></thead>
          <tbody>{[...rows].reverse().map(m => <tr key={m.month}><td className="description-cell">{monthLabel(m.month)}</td><td className="amount-cell">{peso(m.paid_income)}</td><td className="amount-cell negative">{peso(m.paid_expenses)}</td><td className="amount-cell">{peso(m.net_cash_flow)}</td></tr>)}</tbody></table></div>}
    </Panel>
  </>;
}
