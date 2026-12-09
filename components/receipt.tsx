'use client';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';
import { fmtDate, peso } from './format';

export type ReceiptData = {
  receiptNo: number; date: string; direction: 'to_shareholder' | 'from_shareholder'; kind: string; amount: number;
  method: string; reference: string | null; notes: string | null; issuer: string; shareholder: string;
};

export const KIND_LABEL: Record<string, string> = {
  profit_share: 'Profit share payout', advance: 'Advance to shareholder', capital: 'Capital contribution', repayment: 'Repayment from shareholder', other: 'Other',
};
export const METHOD_LABEL: Record<string, string> = { cash: 'Cash', gcash: 'GCash', bank: 'Bank transfer', check: 'Check', other: 'Other' };
export const receiptCode = (n: number) => `TR-${String(n).padStart(6, '0')}`;

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function below1000(n: number): string {
  const parts: string[] = [];
  if (n >= 100) { parts.push(`${ONES[Math.floor(n / 100)]} hundred`); n %= 100; }
  if (n >= 20) { parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')); }
  else if (n > 0) parts.push(ONES[n]);
  return parts.join(' ');
}

/** 12500.5 -> "Twelve thousand five hundred pesos and 50/100" */
export function pesosInWords(amount: number): string {
  const cents = Math.round(amount * 100);
  let pesos = Math.floor(cents / 100);
  const c = cents % 100;
  const parts: string[] = [];
  for (const [v, name] of [[1_000_000_000, 'billion'], [1_000_000, 'million'], [1000, 'thousand']] as const) {
    if (pesos >= v) { parts.push(`${below1000(Math.floor(pesos / v))} ${name}`); pesos %= v; }
  }
  if (pesos > 0) parts.push(below1000(pesos));
  const words = parts.length ? parts.join(' ') : 'zero';
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} pesos${c ? ` and ${String(c).padStart(2, '0')}/100` : ' only'}`;
}

function parties(d: ReceiptData) {
  return d.direction === 'to_shareholder' ? { from: d.issuer, to: d.shareholder } : { from: d.shareholder, to: d.issuer };
}

function receiptText(d: ReceiptData): string {
  const { from, to } = parties(d);
  return [
    d.issuer, `FUND TRANSFER RECEIPT ${receiptCode(d.receiptNo)}`, `Date: ${fmtDate(d.date)}`, `From: ${from}`, `To: ${to}`,
    `Amount: ${peso(d.amount)} (${pesosInWords(d.amount)})`, `Type: ${KIND_LABEL[d.kind] ?? d.kind}`, `Method: ${METHOD_LABEL[d.method] ?? d.method}`,
    d.reference ? `Reference: ${d.reference}` : '', d.notes ? `Remarks: ${d.notes}` : '',
  ].filter(Boolean).join('\n');
}

export function ReceiptModal({ data, onClose }: { data: ReceiptData; onClose: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  const { from, to } = parties(data);

  async function copy() {
    try { await navigator.clipboard.writeText(receiptText(data)); setCopied('Copied. Paste it into a message.'); }
    catch { setCopied('Copy is not available on this device.'); }
  }

  return createPortal(
    <div className="receipt-portal" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="receipt-wrap">
        <div className="receipt-tools">
          {copied && <span className="muted-note receipt-copied">{copied}</span>}
          <button className="button secondary" onClick={copy}><Icon name="Copy" size={14} /> Copy text</button>
          <button className="button primary" onClick={() => window.print()}><Icon name="Printer" size={14} /> Print / Save PDF</button>
          <button className="button secondary" onClick={onClose}>Close</button>
        </div>
        <div className="receipt-sheet">
          <div className="receipt-head">
            <div><div className="receipt-issuer">{data.issuer}</div><div className="receipt-title">FUND TRANSFER RECEIPT</div></div>
            <div className="receipt-no"><small>Receipt No.</small><b>{receiptCode(data.receiptNo)}</b><small>{fmtDate(data.date)}</small></div>
          </div>
          <div className="receipt-parties">
            <div><small>From</small><b>{from}</b></div>
            <div className="receipt-arrow">→</div>
            <div><small>To</small><b>{to}</b></div>
          </div>
          <div className="receipt-amount"><small>Amount</small><b>{peso(data.amount)}</b><span>{pesosInWords(data.amount)}</span></div>
          <div className="receipt-rows">
            <div><span>Type</span><b>{KIND_LABEL[data.kind] ?? data.kind}</b></div>
            <div><span>Method</span><b>{METHOD_LABEL[data.method] ?? data.method}</b></div>
            {data.reference && <div><span>Reference</span><b>{data.reference}</b></div>}
            {data.notes && <div><span>Remarks</span><b>{data.notes}</b></div>}
          </div>
          <div className="receipt-sign">
            <div><i />Released by (signature over printed name)</div>
            <div><i />Received by (signature over printed name)</div>
          </div>
          <p className="receipt-foot">This receipt records a transfer of funds between the parties named above.</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
