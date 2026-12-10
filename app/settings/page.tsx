'use client';
import { useEffect, useState } from 'react';
import { Panel } from '@/components/ui';
import { ErrorNote } from '@/components/crud';
import { useAuth } from '@/components/auth';
import { db } from '@/lib/supabase';

type Vals = { username: string; workspace_name: string; billing_contact: string; currency: string; timezone: string; date_format: string; opening_balance: string; profit_share_percent: string };
const empty: Vals = { username: '', workspace_name: '', billing_contact: '', currency: 'PHP', timezone: 'Asia/Manila', date_format: 'DD MMM YYYY', opening_balance: '0', profit_share_percent: '25' };

export default function SettingsPage() {
  const { userId, profileName } = useAuth();
  const [profile, setProfile] = useState<string | null>(null);
  const profileValue = profile ?? profileName;
  const [v, setV] = useState<Vals>(empty);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    db().from('owner_settings').select('*').maybeSingle().then(({ data, error: e }) => {
      if (e) setError(e.message);
      else if (data) setV({
        username: data.username ?? '', workspace_name: data.workspace_name ?? '', billing_contact: data.billing_contact ?? '', currency: data.currency ?? 'PHP', timezone: data.timezone ?? 'Asia/Manila',
        date_format: data.date_format ?? 'DD MMM YYYY', opening_balance: String(data.opening_balance ?? 0), profit_share_percent: String(data.profit_share_percent ?? 25),
      });
      setLoading(false);
    });
  }, []);

  const set = (k: keyof Vals) => (e: { target: { value: string } }) => { setSaved(false); setV(p => ({ ...p, [k]: e.target.value })); };

  async function save() {
    setBusy(true); setError(null); setSaved(false);
    if (profile !== null && profile.trim() !== profileName) {
      const { error: pe } = await db().auth.updateUser({ data: { full_name: profile.trim() } });
      if (pe) { setError(pe.message); setBusy(false); return; }
    }
    const { error: e } = await db().from('owner_settings').upsert({
      owner_id: userId, username: v.username.trim() || null, workspace_name: v.workspace_name.trim() || null, billing_contact: v.billing_contact.trim() || null, currency: v.currency.trim() || 'PHP',
      timezone: v.timezone.trim() || 'Asia/Manila', date_format: v.date_format.trim() || 'DD MMM YYYY',
      opening_balance: Number(v.opening_balance || 0), profit_share_percent: Number(v.profit_share_percent || 0),
    }, { onConflict: 'owner_id' });
    if (e) setError(e.message); else setSaved(true);
    setBusy(false);
  }

  return <>
    <Panel title="Workspace details" subtitle="Saved to your Supabase database">
      <ErrorNote message={error} />
      {loading ? <div className="empty-state">Loading…</div> : <div className="crud-form">
        <label className="wide">Profile name<input value={profileValue} onChange={e => { setSaved(false); setProfile(e.target.value); }} /><small>The name shown in the menu. Leave it empty to show your username, or “User”.</small></label>
        <label className="wide">Username (optional)<input value={v.username} onChange={set('username')} autoCapitalize="none" /><small>Sign in with this instead of your email. Needs supabase/username.sql.</small></label>
        <label>Workspace name<input value={v.workspace_name} onChange={set('workspace_name')} /></label>
        <label>Billing contact<input value={v.billing_contact} onChange={set('billing_contact')} /></label>
        <label>Currency<input value={v.currency} onChange={set('currency')} /></label>
        <label>Timezone<input value={v.timezone} onChange={set('timezone')} /></label>
        <label>Opening balance (₱)<input type="number" step="0.01" value={v.opening_balance} onChange={set('opening_balance')} /></label>
        <label>Share of net profit to distribute (%)<input type="number" step="0.01" min="0" max="100" value={v.profit_share_percent} onChange={set('profit_share_percent')} /><small>100 = split the whole clean net among shareholders. Less than 100 = you keep the rest.</small></label>
      </div>}
      <div className="panel-actions"><span className="muted-note">{saved ? 'Saved.' : 'Changes apply to the dashboard and shareholder totals.'}</span><button className="button primary" onClick={save} disabled={busy || loading}>{busy ? 'Saving…' : 'Save changes'}</button></div>
    </Panel>
  </>;
}
