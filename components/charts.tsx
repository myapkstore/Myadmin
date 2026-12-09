import { monthLabel, pesoShort } from './format';

export type TrendRow = { month: string; income: number; expenses: number; net: number };

/** Live version of the cash-flow chart. Lines: income (blue), expenses (green), net (violet). */
export function TrendChart({ rows }: { rows: TrendRow[] }) {
  if (rows.length === 0) return <div className="empty-state">No cash flow recorded yet.</div>;
  const W = 760, H = 230, pad = 15;
  const hi = Math.max(1, ...rows.flatMap(r => [r.income, r.expenses, r.net]));
  const lo = Math.min(0, ...rows.flatMap(r => [r.income, r.expenses, r.net]));
  const range = hi - lo || 1;
  const x = (i: number) => (rows.length < 2 ? W / 2 : (i * W) / (rows.length - 1));
  const y = (v: number) => pad + (H - 2 * pad) * (1 - (v - lo) / range);
  const path = (pick: (r: TrendRow) => number) => rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(pick(r)).toFixed(1)}`).join(' ');
  const ticks = [0, 1, 2, 3, 4, 5].map(i => hi - (range * i) / 5);
  const step = Math.max(1, Math.ceil(rows.length / 6));
  const labels = rows.filter((_, i) => i % step === 0);
  const series: [string, string, (r: TrendRow) => number][] = [
    ['#347cf6', 'income', r => r.income], ['#19b879', 'expenses', r => r.expenses], ['#9864ed', 'net', r => r.net],
  ];
  return <div className="chart-wrap">
    <div className="chart-legend"><span><i className="legend-blue" />Income</span><span><i className="legend-green" />Expenses</span><span><i className="legend-violet" />Net cash flow</span></div>
    <div className="chart-area">
      <div className="y-labels">{ticks.map((t, i) => <span key={i}>{pesoShort(t)}</span>)}</div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Monthly cash flow chart">
        {[0, 1, 2, 3, 4, 5].map(i => <line key={i} x1="0" x2={W} y1={pad + ((H - 2 * pad) * i) / 5} y2={pad + ((H - 2 * pad) * i) / 5} stroke="#e9edf5" strokeDasharray="4 5" />)}
        {series.map(([color, key, pick]) => <g key={key}>
          {rows.length > 1 && <path d={path(pick)} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
          {rows.map((r, i) => <circle key={i} cx={x(i)} cy={y(pick(r))} r={3.5} fill={color} />)}
        </g>)}
      </svg>
    </div>
    <div className="x-labels">{labels.map(r => <span key={r.month}>{monthLabel(r.month)}</span>)}</div>
  </div>;
}
