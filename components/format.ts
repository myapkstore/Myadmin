export const num = (v: unknown): number => { const n = Number(v ?? 0); return Number.isFinite(n) ? n : 0; };

export const peso = (v: unknown): string =>
  '₱' + num(v).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** short axis label: 12500 -> ₱12.5k */
export const pesoShort = (v: number): string => {
  const a = Math.abs(v);
  const s = a >= 1_000_000 ? (a / 1_000_000).toFixed(1) + 'M' : a >= 1000 ? (a / 1000).toFixed(a >= 10000 ? 0 : 1) + 'k' : String(Math.round(a));
  return (v < 0 ? '-₱' : '₱') + s;
};

/** 'YYYY-MM-DD' -> 'Dec 02, 2026' (no timezone shifting) */
export const fmtDate = (d: string | null | undefined): string => {
  if (!d) return '—';
  const [y, m, day] = d.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
};

/** 'YYYY-MM-DD' -> 'Dec 2026' */
export const monthLabel = (d: string): string => {
  const [y, m] = d.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

export const todayISO = (): string => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};

export const sumBy = <T,>(rows: T[], pick: (r: T) => unknown, when: (r: T) => boolean = () => true): number =>
  rows.reduce((s, r) => (when(r) ? s + num(pick(r)) : s), 0);

export const cap = (s: string): string => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
