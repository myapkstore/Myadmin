'use client';
import { useState } from 'react';
import { PageHeading, StatCard, Panel } from '@/components/ui';
import { ErrorNote, useRpc } from '@/components/crud';
import { ReceiptModal, KIND_LABEL, receiptCode, type ReceiptData } from '@/components/receipt';
import { Icon } from '@/components/icons';
import { fmtDate, peso, sumBy } from '@/components/format';

type T = { receipt_no: number; transfer_date: string; direction: 'to_shareholder' | 'from_shareholder'; kind: string; amount: number; method: string; reference: string | null; notes: string | null; workspace_name: string; shareholder_name: string };

export default function TransfersPage() {
  const tr = useRpc<T[]>('shareholder_my_transfers');
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const rows = tr.data ?? [];
  const received = sumBy(rows, r => r.amount, r => r.direction === 'to_shareholder');
  const sent = sumBy(rows, r => r.amount, r => r.direction === 'from_shareholder');
  const open = (r: T) => setReceipt({ receiptNo: r.receipt_no, date: r.transfer_date, direction: r.direction, kind: r.kind, amount: r.amount, method: r.method, reference: r.reference, notes: r.notes, issuer: r.workspace_name, shareholder: r.shareholder_name });
  return <>
    <div className="heading-row"><PageHeading eyebrow="SHAREHOLDER / TRANSFERS" title="Transfers" description="Money received from, or sent to, the owner. Open any entry to print its receipt." /></div>
    <ErrorNote message={tr.error} />
    <div className="stats-grid three">
      <StatCard label="Received" value={peso(received)} note="Paid out to you" icon="ArrowDownLeft" tone="green" />
      <StatCard label="Sent" value={peso(sent)} note="Sent by you to the owner" icon="ArrowUpRight" tone="rose" />
      <StatCard label="Net Received" value={peso(received - sent)} note="Received minus sent" icon="Wallet" tone="blue" />
    </div>
    <Panel title="Transfer history" subtitle="Newest first">
      {rows.length === 0 ? <div className="empty-state">No transfers yet. They appear here once the owner records one.</div>
        : <div className="table-scroll"><table><thead><tr><th>Receipt</th><th>Date</th><th>Direction</th><th>Type</th><th>Amount</th><th /></tr></thead>
          <tbody>{rows.map(r => <tr key={r.receipt_no}>
            <td><b>{receiptCode(r.receipt_no)}</b></td><td className="date-cell">{fmtDate(r.transfer_date)}</td>
            <td><span className={`tag ${r.direction === 'to_shareholder' ? 'income' : 'expense'}`}>{r.direction === 'to_shareholder' ? 'Received from owner' : 'Sent to owner'}</span></td>
            <td>{KIND_LABEL[r.kind] ?? r.kind}</td>
            <td className={`amount-cell ${r.direction === 'from_shareholder' ? 'negative' : ''}`}>{r.direction === 'to_shareholder' ? '+ ' : '− '}{peso(r.amount)}</td>
            <td><div className="row-actions"><button className="icon-btn" aria-label="Receipt" onClick={() => open(r)}><Icon name="ReceiptText" size={14} /></button></div></td>
          </tr>)}</tbody></table></div>}
    </Panel>
    {receipt && <ReceiptModal data={receipt} onClose={() => setReceipt(null)} />}
  </>;
}
