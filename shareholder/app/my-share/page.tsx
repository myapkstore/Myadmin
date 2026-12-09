'use client';
import { PageHeading, StatCard, Panel } from '@/components/ui';
import { ErrorNote, StatusChip, useRpc } from '@/components/crud';
import { usePeriod } from '@/components/period';
import { fmtDate, num, peso, sumBy } from '@/components/format';

type Summary = { profit_share_pool: number; my_percent: number; my_share: number };
type Payout = { period_start: string; period_end: string; amount: number; status: string; released_on: string | null };

export default function MySharePage() {
  const { period, picker } = usePeriod('month');
  const sum = useRpc<Summary[]>('shareholder_summary', { p_from: period.from, p_to: period.to });
  const pay = useRpc<Payout[]>('shareholder_my_payouts');
  const s = sum.data?.[0];
  const rows = pay.data ?? [];
  return <>
    <div className="heading-row"><PageHeading eyebrow="SHAREHOLDER / MY SHARE" title="My Share" description="Your allocation of the profit share pool." /><div className="action-row">{picker}</div></div>
    <ErrorNote message={sum.error ?? pay.error} />
    <div className="stats-grid four">
      <StatCard label="My Allocation" value={`${num(s?.my_percent).toFixed(2)}%`} note="Of the share pool" icon="Users" tone="blue" />
      <StatCard label="Share Pool" value={peso(s?.profit_share_pool)} note={period.label} icon="Gift" tone="violet" />
      <StatCard label="My Share" value={peso(s?.my_share)} note={period.label} icon="Wallet" tone="green" />
      <StatCard label="Received So Far" value={peso(sumBy(rows, r => r.amount, r => r.status === 'released'))} note="Released payouts" icon="Check" tone="mint" />
    </div>
    <Panel title="Payout history" subtitle="Released and planned payouts">
      {rows.length === 0 ? <div className="empty-state">No payouts recorded yet. When the owner records one, it appears here.</div>
        : <div className="table-scroll"><table><thead><tr><th>Period</th><th>Amount</th><th>Status</th><th>Released on</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}><td className="description-cell">{fmtDate(r.period_start)} – {fmtDate(r.period_end)}</td><td className="amount-cell">{peso(r.amount)}</td><td><StatusChip status={r.status} /></td><td className="date-cell">{fmtDate(r.released_on)}</td></tr>)}</tbody></table></div>}
    </Panel>
  </>;
}
