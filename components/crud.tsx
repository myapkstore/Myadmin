'use client';
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { db, supabase } from '@/lib/supabase';
import { Icon } from './icons';
import { Panel } from './ui';
import { cap } from './format';

/* ------------------------------------------------------------------ data hooks */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

export function useRows<T = Row>(table: string, o: { select?: string; order?: string; asc?: boolean; limit?: number } = {}) {
  const { select = '*', order, asc = false, limit } = o;
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!supabase) { setError('Supabase is not configured.'); setLoading(false); return; }
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = supabase.from(table).select(select);
    if (order) q = q.order(order, { ascending: asc });
    if (limit) q = q.limit(limit);
    const res = (await q) as { data: T[] | null; error: { message: string } | null };
    if (res.error) setError(res.error.message); else { setError(null); setRows(res.data ?? []); }
    setLoading(false);
  }, [table, select, order, asc, limit]);

  useEffect(() => { void reload(); }, [reload]);
  return { rows, loading, error, reload };
}

export function useRpc<T = Row[]>(fn: string, args: Record<string, unknown> = {}) {
  const key = JSON.stringify(args);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) { setError('Supabase is not configured.'); setLoading(false); return; }
    let on = true;
    setLoading(true);
    supabase.rpc(fn, JSON.parse(key)).then(({ data: d, error: e }) => {
      if (!on) return;
      if (e) { setError(e.message); setData(null); } else { setError(null); setData(d as T); }
      setLoading(false);
    });
    return () => { on = false; };
  }, [fn, key]);

  return { data, loading, error };
}

/* default save / delete for a plain table; owner_id is filled in by the database (default auth.uid()) */
export const tableSave = (table: string) => async (values: Row, row: { id: string } | null): Promise<string | null> => {
  const q = row ? db().from(table).update(values).eq('id', row.id) : db().from(table).insert(values);
  const { error } = await q;
  return error ? error.message : null;
};
export const tableDelete = (table: string) => async (row: { id: string }): Promise<string | null> => {
  const money = ['income', 'expenses', 'fund_transfers', 'profit_share_payouts'].includes(table);
  const { error } = money
    ? await db().rpc('void_record', { p_table: table, p_id: row.id })
    : await db().from(table).delete().eq('id', row.id);
  return error ? error.message : null;
};

/* ------------------------------------------------------------------ small UI bits */

export function StatusChip({ status }: { status: string }) {
  const good = ['paid', 'active', 'released'];
  const warn = ['pending', 'planned', 'grace'];
  const tone = good.includes(status) ? '' : warn.includes(status) ? 'pending' : 'neutral';
  return <span className={`status ${tone}`}><i />{cap(status.replace('_', ' '))}</span>;
}

export function ErrorNote({ message }: { message: string | null }) {
  return message ? <div className="form-error">{message}</div> : null;
}

/* ------------------------------------------------------------------ form modal */

export type Field = {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'email' | 'select' | 'textarea' | 'checkbox';
  required?: boolean;
  options?: { value: string; label: string }[];
  suggestions?: string[];
  step?: string;
  hint?: string;
  wide?: boolean;
  defaultValue?: string | number | boolean;
};

type Vals = Record<string, string | boolean>;

function initialVals(fields: Field[], initial: Row | null): Vals {
  const v: Vals = {};
  for (const f of fields) {
    const src = initial ? initial[f.key] : f.defaultValue;
    v[f.key] = f.type === 'checkbox' ? Boolean(src ?? false) : src === null || src === undefined ? '' : String(src);
  }
  return v;
}

function toPayload(vals: Vals, fields: Field[]): Row {
  const out: Row = {};
  for (const f of fields) {
    const v = vals[f.key];
    if (f.type === 'checkbox') out[f.key] = Boolean(v);
    else if (v === '' || v === undefined) out[f.key] = null;
    else if (f.type === 'number') out[f.key] = Number(v);
    else out[f.key] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

export function FormModal({ title, subtitle, fields, initial, onSubmit, onClose }: {
  title: string; subtitle?: string; fields: Field[]; initial: Row | null;
  onSubmit: (payload: Row) => Promise<string | null>; onClose: () => void;
}) {
  const [vals, setVals] = useState<Vals>(() => initialVals(fields, initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, v: string | boolean) => setVals(prev => ({ ...prev, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const missing = fields.filter(f => f.required && f.type !== 'checkbox' && String(vals[f.key] ?? '').trim() === '');
    if (missing.length) { setError(`Please fill in: ${missing.map(f => f.label).join(', ')}.`); return; }
    setBusy(true); setError(null);
    const err = await onSubmit(toPayload(vals, fields));
    setBusy(false);
    if (err) setError(err); else onClose();
  }

  return <div className="modal-scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <form className="modal" onSubmit={submit}>
      <h3>{title}</h3>
      {subtitle && <p className="sub">{subtitle}</p>}
      <div className="crud-form">
        {fields.map(f => f.type === 'checkbox'
          ? <label key={f.key} className="wide check"><input type="checkbox" checked={Boolean(vals[f.key])} onChange={e => set(f.key, e.target.checked)} /><span>{f.label}</span></label>
          : <label key={f.key} className={f.type === 'textarea' || f.wide ? 'wide' : ''}>
              <span>{f.label}{f.required ? ' *' : ''}</span>
              {f.type === 'select'
                ? <select value={String(vals[f.key])} onChange={e => set(f.key, e.target.value)}>
                    {(f.options ?? []).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                : f.type === 'textarea'
                  ? <textarea value={String(vals[f.key])} onChange={e => set(f.key, e.target.value)} />
                  : <input type={f.type ?? 'text'} step={f.type === 'number' ? f.step ?? '0.01' : undefined} inputMode={f.type === 'number' ? 'decimal' : undefined}
                      list={f.suggestions ? `dl-${f.key}` : undefined} value={String(vals[f.key])} onChange={e => set(f.key, e.target.value)} />}
              {f.suggestions && <datalist id={`dl-${f.key}`}>{f.suggestions.map(s => <option key={s} value={s} />)}</datalist>}
              {f.hint && <small>{f.hint}</small>}
            </label>)}
        <ErrorNote message={error} />
      </div>
      <div className="modal-actions">
        <button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
  </div>;
}

function ConfirmModal({ title, message, busy, error, onConfirm, onClose }: {
  title: string; message: string; busy: boolean; error: string | null; onConfirm: () => void; onClose: () => void;
}) {
  return <div className="modal-scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="modal small">
      <h3>{title}</h3>
      <p className="sub">{message}</p>
      <ErrorNote message={error} />
      <div className="modal-actions">
        <button className="button secondary" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="button danger" onClick={onConfirm} disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</button>
      </div>
    </div>
  </div>;
}

/* ------------------------------------------------------------------ the CRUD table */

export type Column<T> = { label: string; render: (row: T) => ReactNode };

export function CrudTable<T extends { id: string }>({
  title, subtitle, noun, addLabel, rows, loading, error, reload, columns, fields, onSave, onDelete, toForm, deleteWarning, headerExtra, rowActions,
}: {
  title: string; subtitle?: string; noun: string; addLabel: string;
  rows: T[]; loading: boolean; error: string | null; reload: () => void | Promise<void>;
  columns: Column<T>[]; fields: Field[];
  onSave: (values: Row, row: T | null) => Promise<string | null>;
  onDelete: (row: T) => Promise<string | null>;
  toForm?: (row: T) => Row;
  deleteWarning?: string;
  headerExtra?: ReactNode;
  rowActions?: (row: T) => ReactNode;
}) {
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState<string | null>(null);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return needle ? rows.filter(r => JSON.stringify(r).toLowerCase().includes(needle)) : rows;
  }, [rows, q]);

  async function save(values: Row): Promise<string | null> {
    try {
      const err = await onSave(values, editing === 'new' || editing === null ? null : editing);
      if (!err) await reload();
      return err;
    } catch (e) { return e instanceof Error ? e.message : String(e); }
  }

  async function remove() {
    if (!deleting) return;
    setDelBusy(true); setDelError(null);
    try {
      const err = await onDelete(deleting);
      if (err) setDelError(err); else { setDeleting(null); await reload(); }
    } catch (e) { setDelError(e instanceof Error ? e.message : String(e)); }
    setDelBusy(false);
  }

  const initial: Row | null = editing && editing !== 'new' ? (toForm ? toForm(editing) : (editing as unknown as Row)) : null;

  return <Panel title={title} subtitle={subtitle} action={<div className="action-row">{headerExtra}<button className="button primary" onClick={() => setEditing('new')}><Icon name="Plus" size={14} /> {addLabel}</button></div>}>
    <div className="filter-row"><input className="search-input" placeholder={`Search ${noun}`} value={q} onChange={e => setQ(e.target.value)} /></div>
    <ErrorNote message={error} />
    {loading ? <div className="empty-state">Loading…</div>
      : shown.length === 0 ? <div className="empty-state">{rows.length === 0 ? `No ${noun} yet. Tap “${addLabel}” to add the first one.` : 'Nothing matches your search.'}</div>
      : <div className="table-scroll"><table>
          <thead><tr>{columns.map(c => <th key={c.label}>{c.label}</th>)}<th /></tr></thead>
          <tbody>{shown.map(r => <tr key={r.id}>
            {columns.map(c => <td key={c.label}>{c.render(r)}</td>)}
            <td><div className="row-actions">
              {rowActions?.(r)}
              <button className="icon-btn" aria-label="Edit" onClick={() => setEditing(r)}><Icon name="Pencil" size={14} /></button>
              <button className="icon-btn danger" aria-label="Delete" onClick={() => { setDelError(null); setDeleting(r); }}><Icon name="Trash2" size={14} /></button>
            </div></td>
          </tr>)}</tbody>
        </table></div>}
    <div className="table-footer"><span>Showing {shown.length} of {rows.length} {noun}</span></div>
    {editing && <FormModal title={editing === 'new' ? addLabel : `Edit ${noun.replace(/s$/, '')}`} fields={fields} initial={initial} onSubmit={save} onClose={() => setEditing(null)} />}
    {deleting && <ConfirmModal title="Delete this record?" message={deleteWarning ?? 'This cannot be undone.'} busy={delBusy} error={delError} onConfirm={remove} onClose={() => setDeleting(null)} />}
  </Panel>;
}
