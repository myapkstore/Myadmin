'use client';
import { useState } from 'react';
import { PageHeading, StatCard, Panel } from '@/components/ui';
import { CrudTable, ErrorNote, StatusChip, tableDelete, tableSave, useRows, useRpc, type Field } from '@/components/crud';
import { usePeriod } from '@/components/period';
import { db } from '@/lib/supabase';
import { Icon } from '@/components/icons';
import { fmtDate, num, peso, sumBy, todayISO } from '@/components/format';

type Ben = { id: string; name: string; percent: number; active: boolean };
type Payout = { id: string; beneficiary_id: string; period_start: string; period_end: string; amount: number; status: string; released_on: string | null; notes: string | null };
type Summary = { paid_income: number; paid_expenses: number; pending_expenses: number; net_cash_flow: number; profit_share_pool: number };

export default function ProfitSharePage() {
  const { period, picker } = usePeriod('month');
  const sum = useRpc<Summary[]>('dashboard_summary', { p_from: period.from, p_to: period.to });
  const ben = useRows<Ben>('beneficiaries', { order: 'name', asc: true });
  const settings = useRows<{ profit_share_percent: number }>('owner_settings');
  const pct = num(settings.rows[0]?.profit_share_percent);
  const pay = useRows<Payout>('profit_share_payouts', { order: 'period_end' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const s = sum.data?.[0];
  const pool = num(s?.profit_share_pool);
  const net = num(s?.net_cash_flow);
  const active = ben.rows.filter(b => b.active && num(b.percent) > 0);
  const nameOf = new Map(ben.rows.map(b => [b.id, b.name]));
  const released = sumBy(pay.rows, p => p.amount, p => p.status === 'released');
  const planned = sumBy(pay.rows, p => p.amount, p => p.status === 'planned');

  async function planPayouts() {
    if (!period.from || !period.to) { setMsg({ ok: false, text: 'Pick a specific period (not All time) to plan payouts.' }); return; }
    setBusy(true); setMsg(null);
    const have = new Set(pay.rows.filter(p => p.period_start === period.from && p.period_end === period.to).map(p => p.beneficiary_id));
    const todo = active.filter(b => !have.has(b.id)).map(b => ({
      beneficiary_id: b.id, period_start: period.from, period_end: period.to, amount: Math.round(pool * num(b.percent)) / 100, status: 'planned',
    }));
    if (todo.length === 0) { setMsg({ ok: false, text: 'Payouts for this period already exist for every active shareholder.' }); setBusy(false); return; }
    const { error } = await db().from('profit_share_payouts').insert(todo);
    if (error) setMsg({ ok: false, text: error.message });
    else { setMsg({ ok: true, text: `Planned ${todo.length} payout(s) for ${period.label.toLowerCase()}.` }); await pay.reload(); }
    setBusy(false);
  }

  const fields: Field[] = [
    { key: 'beneficiary_id', label: 'Shareholder', type: 'select', required: true, wide: true, options: [{ value: '', label: 'Select…' }, ...ben.rows.map(b => ({ value: b.id, label: `${b.name} (${num(b.percent)}%)` }))] },
    { key: 'period_start', label: 'Period start', type: 'date', required: true, defaultValue: period.from ?? todayISO() },
    { key: 'period_end', label: 'Period end', type: 'date', required: true, defaultValue: period.to ?? todayISO() },
    { key: 'amount', label: 'Amount (₱)', type: 'number', required: true },
    { key: 'status', label: 'Status', type: 'select', defaultValue: 'planned', options: [{ value: 'planned', label: 'Planned' }, { value: 'released', label: 'Released' }] },
    { key: 'released_on', label: 'Released on', type: 'date', hint: 'Required when status is Released.' },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ];

  return <>
    <div className="heading-row"><PageHeading eyebrow="OWNER FINANCE / PROFIT SHARE" title="Profit Share" description="See each shareholder's cut of the pool and track what has been paid out." /><div className="action-row">{picker}</div></div>
    <div className="stats-grid four">
      <StatCard label="Share Pool" value={peso(pool)} note={period.label} icon="Gift" tone="violet" />
      <StatCard label="Active Shareholders" value={String(active.length)} note="With a share %" icon="Users" tone="blue" />
      <StatCard label="Planned Payouts" value={peso(planned)} note="Not yet released" icon="CalendarDays" tone="amber" />
      <StatCard label="Released Payouts" value={peso(released)} note="Already paid out" icon="Check" tone="green" />
    </div>
    <Panel title="How the split is computed" subtitle={period.label}>
      <div className="flow-list">
        <div><span><i className="flow-dot income-dot" />Paid income</span><b>{peso(s?.paid_income)}</b></div>
        <div><span><i className="flow-dot expense-dot" />Paid expenses and deductions</span><b className="negative">− {peso(s?.paid_expenses)}</b></div>
        <div className="flow-total"><span>Clean net profit</span><b>{peso(net)}</b></div>
        <div><span>× share of net to distribute ({pct}%)</span><b>{peso(pool)}</b></div>
        <div><span>Kept by you (not distributed)</span><b>{peso(Math.max(net, 0) - pool)}</b></div>
      </div>
      <p className="small-disclaimer">Taxes, reserve and your own pay count as deductions when you record them under Expenses. Unpaid expenses ({peso(s?.pending_expenses)}) are not deducted until they are marked Paid. Change the percentage in Settings.</p>
    </Panel>
    <Panel title="Share per shareholder" subtitle={`Based on the pool for ${period.label.toLowerCase()}`}
      action={<button className="button secondary" onClick={planPayouts} disabled={busy}>{busy ? 'Planning…' : 'Plan payouts for this period'}</button>}>
      <ErrorNote message={sum.error ?? ben.error} />
      {msg && (msg.ok ? <div className="ok-note">{msg.text}</div> : <div className="form-error">{msg.text}</div>)}
      {active.length === 0 ? <div className="empty-state">No active shareholders yet. Add them on the Shareholders page.</div>
        : <div className="table-scroll"><table><thead><tr><th>Shareholder</th><th>Share %</th><th>Amount from pool</th></tr></thead>
          <tbody>{active.map(b => <tr key={b.id}><td className="description-cell">{b.name}</td><td>{num(b.percent).toFixed(2)}%</td><td className="amount-cell">{peso(Math.round(pool * num(b.percent)) / 100)}</td></tr>)}</tbody></table></div>}
    </Panel>
    <CrudTable<Payout> title="Payouts" subtitle="Record planned and released payouts" noun="payouts" addLabel="Add payout"
      rows={pay.rows} loading={pay.loading} error={pay.error} reload={pay.reload} fields={fields}
      onSave={tableSave('profit_share_payouts')} onDelete={tableDelete('profit_share_payouts')}
      columns={[
        { label: 'Shareholder', render: r => <span className="description-cell">{nameOf.get(r.beneficiary_id) ?? '—'}</span> },
        { label: 'Period', render: r => <span className="date-cell">{fmtDate(r.period_start)} – {fmtDate(r.period_end)}</span> },
        { label: 'Amount', render: r => <span className="amount-cell">{peso(r.amount)}</span> },
        { label: 'Status', render: r => <span><StatusChip status={r.status} />{r.released_on && <span className="sub-line">{fmtDate(r.released_on)}</span>}</span> },
      ]} />
    <div className="info-banner"><Icon name="Info" size={17} /><p><b>How the pool works.</b> The pool is the profit-share percentage (Settings) of paid net cash flow. Each shareholder gets their percent of that pool. “Plan payouts” creates one planned entry per active shareholder for the selected period; mark it Released when you pay it.</p></div>
  </>;
}
