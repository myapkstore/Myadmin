'use client';
import { useState } from 'react';
import { PageHeading, StatCard } from '@/components/ui';
import { CrudTable, tableDelete, tableSave, useRows, type Field, type Row } from '@/components/crud';
import { ReceiptModal, KIND_LABEL, METHOD_LABEL, receiptCode, type ReceiptData } from '@/components/receipt';
import { Icon } from '@/components/icons';
import { useAuth } from '@/components/auth';
import { ADMIN_BRAND } from '@/components/brand';
import { fmtDate, peso, sumBy, todayISO } from '@/components/format';

type Transfer = { id: string; receipt_no: number; beneficiary_id: string; direction: 'to_shareholder' | 'from_shareholder'; kind: string; amount: number; transfer_date: string; method: string; reference: string | null; payout_id: string | null; notes: string | null };
type Ben = { id: string; name: string; percent: number };
type Payout = { id: string; beneficiary_id: string; period_start: string; period_end: string; amount: number; status: string };

const TO_KINDS = ['profit_share', 'advance', 'other'];
const FROM_KINDS = ['capital', 'repayment', 'other'];

export default function TransfersPage() {
  const { displayName } = useAuth();
  const issuer = displayName.includes('@') ? ADMIN_BRAND.name : displayName;
  const tr = useRows<Transfer>('fund_transfers', { order: 'transfer_date' });
  const bens = useRows<Ben>('beneficiaries', { order: 'name', asc: true });
  const pays = useRows<Payout>('profit_share_payouts', { order: 'period_end' });
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const nameOf = new Map(bens.rows.map(b => [b.id, b.name]));
  const planned = pays.rows.filter(p => p.status === 'planned');
  const rows = tr.rows;
  const sent = sumBy(rows, r => r.amount, r => r.direction === 'to_shareholder');
  const received = sumBy(rows, r => r.amount, r => r.direction === 'from_shareholder');

  const fields: Field[] = [
    { key: 'transfer_date', label: 'Date', type: 'date', required: true, defaultValue: todayISO() },
    { key: 'amount', label: 'Amount (₱)', type: 'number', required: true },
    { key: 'direction', label: 'Direction', type: 'select', required: true, wide: true, defaultValue: 'to_shareholder', options: [
      { value: 'to_shareholder', label: 'Admin → Shareholder (money you send)' }, { value: 'from_shareholder', label: 'Shareholder → Admin (money you receive)' }] },
    { key: 'beneficiary_id', label: 'Shareholder', type: 'select', required: true, wide: true, options: [{ value: '', label: 'Select…' }, ...bens.rows.map(b => ({ value: b.id, label: b.name }))] },
    { key: 'kind', label: 'Type', type: 'select', defaultValue: 'profit_share', hint: 'To shareholder: profit share, advance, other. From shareholder: capital, repayment, other.',
      options: Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label })) },
    { key: 'method', label: 'Method', type: 'select', defaultValue: 'cash', options: Object.entries(METHOD_LABEL).map(([value, label]) => ({ value, label })) },
    { key: 'reference', label: 'Reference no. (optional)' },
    { key: 'payout_id', label: 'Link to planned payout (optional)', type: 'select', hint: 'Linking marks that payout as Released automatically.',
      options: [{ value: '', label: '— Not linked —' }, ...planned.map(p => ({ value: p.id, label: `${nameOf.get(p.beneficiary_id) ?? '?'} · ${fmtDate(p.period_end)} · ${peso(p.amount)}` }))] },
    { key: 'notes', label: 'Remarks (printed on the receipt)', type: 'textarea' },
  ];

  const save = async (v: Row, row: Transfer | null) => {
    const allowed = v.direction === 'to_shareholder' ? TO_KINDS : FROM_KINDS;
    if (!allowed.includes(String(v.kind))) return v.direction === 'to_shareholder'
      ? 'For money sent to a shareholder, choose Profit share payout, Advance or Other.'
      : 'For money received from a shareholder, choose Capital contribution, Repayment or Other.';
    if (v.payout_id && v.direction !== 'to_shareholder') return 'Only money sent to a shareholder can be linked to a payout.';
    return tableSave('fund_transfers')(v, row);
  };

  const toReceipt = (r: Transfer): ReceiptData => ({
    receiptNo: r.receipt_no, date: r.transfer_date, direction: r.direction, kind: r.kind, amount: r.amount, method: r.method,
    reference: r.reference, notes: r.notes, issuer, shareholder: nameOf.get(r.beneficiary_id) ?? 'Shareholder',
  });

  return <>
    <div className="heading-row"><PageHeading eyebrow="OWNER FINANCE / TRANSFERS" title="Fund Transfers" description="Money that moves between you and your shareholders, in either direction, with a numbered receipt you can print." /></div>
    <div className="stats-grid three">
      <StatCard label="Sent to Shareholders" value={peso(sent)} note="Payouts and advances" icon="ArrowUpRight" tone="rose" />
      <StatCard label="Received from Shareholders" value={peso(received)} note="Capital and repayments" icon="ArrowDownLeft" tone="green" />
      <StatCard label="Net Received" value={peso(received - sent)} note="Received minus sent" icon="Activity" tone="blue" />
    </div>
    <CrudTable<Transfer> title="Transfers" subtitle="Record a transfer, then print its receipt" noun="transfers" addLabel="New transfer"
      rows={rows} loading={tr.loading} error={tr.error ?? bens.error} reload={tr.reload} fields={fields}
      onSave={save} onDelete={tableDelete('fund_transfers')}
      deleteWarning="The receipt number will not be reused. Only delete a transfer that was recorded by mistake."
      rowActions={r => <button className="icon-btn" aria-label="Receipt" onClick={() => setReceipt(toReceipt(r))}><Icon name="ReceiptText" size={14} /></button>}
      columns={[
        { label: 'Receipt', render: r => <b>{receiptCode(r.receipt_no)}</b> },
        { label: 'Date', render: r => <span className="date-cell">{fmtDate(r.transfer_date)}</span> },
        { label: 'Shareholder', render: r => <span className="description-cell">{nameOf.get(r.beneficiary_id) ?? '—'}</span> },
        { label: 'Direction', render: r => <span className={`tag ${r.direction === 'to_shareholder' ? 'expense' : 'income'}`}>{r.direction === 'to_shareholder' ? 'Admin → Shareholder' : 'Shareholder → Admin'}</span> },
        { label: 'Type', render: r => KIND_LABEL[r.kind] ?? r.kind },
        { label: 'Amount', render: r => <span className={`amount-cell ${r.direction === 'to_shareholder' ? 'negative' : ''}`}>{r.direction === 'to_shareholder' ? '− ' : '+ '}{peso(r.amount)}</span> },
      ]} />
    {receipt && <ReceiptModal data={receipt} onClose={() => setReceipt(null)} />}
  </>;
}
