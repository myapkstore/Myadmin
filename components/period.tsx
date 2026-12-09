'use client';
import { useMemo, useState } from 'react';
import { Icon } from './icons';

export type Period = { key: string; label: string; from: string | null; to: string | null };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function buildPeriods(): Period[] {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth();
  return [
    { key: 'all', label: 'All time', from: null, to: null },
    { key: 'month', label: 'This month', from: iso(new Date(y, m, 1)), to: iso(new Date(y, m + 1, 0)) },
    { key: 'last', label: 'Last month', from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) },
    { key: '3m', label: 'Last 3 months', from: iso(new Date(y, m - 2, 1)), to: iso(new Date(y, m + 1, 0)) },
    { key: 'year', label: 'This year', from: iso(new Date(y, 0, 1)), to: iso(new Date(y, 11, 31)) },
  ];
}

/** const { period, picker } = usePeriod();  -> period.from / period.to are 'YYYY-MM-DD' or null (= all time) */
export function usePeriod(initial = 'all') {
  const list = useMemo(buildPeriods, []);
  const [key, setKey] = useState(initial);
  const period = list.find(p => p.key === key) ?? list[0];
  const picker = (
    <label className="period-pick">
      <Icon name="CalendarDays" size={15} />
      <select value={key} onChange={e => setKey(e.target.value)} aria-label="Period">
        {list.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
      </select>
    </label>
  );
  return { period, picker };
}
