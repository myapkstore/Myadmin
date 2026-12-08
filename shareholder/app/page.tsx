import { PageHeading, PeriodSelect, StatCard, Panel, Chart, MiniBar } from '@/components/ui';
import { Icon } from '@/components/icons';

// SAMPLE figures. Live numbers will come from the shareholder_* functions in Supabase (supabase/shareholders.sql).
const peso = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const months = [
  { label: 'Dec 2026', income: 13499, expenses: 0 },
  { label: 'Nov 2026', income: 23001, expenses: 4250 },
];
const paidIncome = months.reduce((s, m) => s + m.income, 0);
const paidExpenses = months.reduce((s, m) => s + m.expenses, 0);
const net = paidIncome - paidExpenses;

export default function CashFlowPage() {
  return <>
    <div className="heading-row"><PageHeading eyebrow="SHAREHOLDER / CASH FLOW" title="Cash Flow" description="What has actually come in and gone out of the platform."/><PeriodSelect/></div>
    <div className="stats-grid four">
      <StatCard label="Paid Platform Income" value={peso(paidIncome)} note="Cash received" icon="ArrowDownLeft" tone="green"/>
      <StatCard label="Paid Expenses" value={peso(paidExpenses)} note="Cash spent" icon="ArrowUpRight" tone="rose"/>
      <StatCard label="Net Cash Flow" value={peso(net)} note="Received minus spent" icon="Activity" tone="blue"/>
      <StatCard label="Profit Share Pool" value={peso(Math.round(net * 25) / 100)} note="25% of net · sample" icon="Gift" tone="violet"/>
    </div>
    <Panel title="Cash flow movement" subtitle="Illustrative trend"><Chart/></Panel>
    <div className="dashboard-grid">
      <Panel title="Cash flow summary" subtitle="Selected period">
        <div className="flow-list">
          <div><span><i className="flow-dot income-dot"/>Paid income</span><b>{peso(paidIncome)}</b></div>
          <div><span><i className="flow-dot expense-dot"/>Paid expenses</span><b className="negative">− {peso(paidExpenses)}</b></div>
          <div className="flow-total"><span>Net cash flow</span><b>{peso(net)}</b></div>
        </div>
      </Panel>
      <Panel title="Where the cash goes" subtitle="Share of income kept after expenses">
        <MiniBar label="Kept (net)" value={peso(net)} percent={Math.round((net / paidIncome) * 100)} tone="green"/>
        <MiniBar label="Spent (expenses)" value={peso(paidExpenses)} percent={Math.round((paidExpenses / paidIncome) * 100)} tone="amber"/>
      </Panel>
    </div>
    <Panel title="Monthly cash flow" subtitle="Totals only. Store names and individual transactions are not shown.">
      <div className="table-scroll"><table><thead><tr><th>Month</th><th>Paid income</th><th>Paid expenses</th><th>Net</th></tr></thead>
        <tbody>{months.map(m => <tr key={m.label}><td className="description-cell">{m.label}</td><td className="amount-cell">{peso(m.income)}</td><td className="amount-cell negative">{peso(m.expenses)}</td><td className="amount-cell">{peso(m.income - m.expenses)}</td></tr>)}</tbody></table></div>
    </Panel>
    <div className="info-banner"><Icon name="Info" size={17}/><p><b>Sample figures.</b> Live numbers appear after sign-in is connected to Supabase. Cash basis: only paid income and paid expenses are counted.</p></div>
  </>;
}
