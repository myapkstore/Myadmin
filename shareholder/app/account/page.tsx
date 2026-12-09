'use client';
import { PageHeading, Panel } from '@/components/ui';
import { Icon } from '@/components/icons';
import { useAuth } from '@/components/auth';
import { ErrorNote, useRpc } from '@/components/crud';
import { num } from '@/components/format';

type Me = { name: string; my_percent: number; workspace_name: string };

export default function AccountPage() {
  const { email, signOut } = useAuth();
  const me = useRpc<Me[]>('shareholder_me');
  const m = me.data?.[0];
  return <>
    <div className="heading-row"><PageHeading eyebrow="SHAREHOLDER / ACCOUNT" title="Account" description="Your shareholder access." /></div>
    <ErrorNote message={me.error} />
    <Panel title="Access" subtitle="What this app lets you do">
      <div className="setting-line"><div><b>Name</b><small>As recorded by the owner</small></div><strong>{m?.name ?? '—'}</strong></div>
      <div className="setting-line"><div><b>Login</b><small>Your sign-in email</small></div><strong>{email}</strong></div>
      <div className="setting-line"><div><b>My allocation</b><small>Share of the profit pool</small></div><strong>{m ? `${num(m.my_percent).toFixed(2)}%` : '—'}</strong></div>
      <div className="setting-line"><div><b>Can view</b><small>Totals only</small></div><strong>Cash flow, my share</strong></div>
      <div className="setting-line"><div><b>Cannot see</b><small>Kept private by design</small></div><strong>Stores, contacts, notes</strong></div>
      <div className="info-banner"><Icon name="ShieldCheck" size={17} /><p>Access is checked on the server for every request. This app cannot add, change or delete anything.</p></div>
      <div className="panel-actions"><span className="muted-note">Signed in as {email}</span><button className="button secondary" onClick={signOut}>Sign out</button></div>
    </Panel>
  </>;
}
