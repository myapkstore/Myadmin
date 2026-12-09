'use client';
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Brand } from './brand';

export type AuthInfo = { userId: string; email: string; displayName: string; signOut: () => void };
const AuthContext = createContext<AuthInfo>({ userId: '', email: '', displayName: '', signOut: () => {} });
export const useAuth = () => useContext(AuthContext);

type Role = 'owner' | 'shareholder';
type Check = { error: string | null; name: string };

/** The server decides who is who (Row Level Security). This only picks the right message for the screen. */
async function verifyRole(role: Role): Promise<Check> {
  if (!supabase) return { error: 'Supabase is not configured.', name: '' };
  if (role === 'owner') {
    const { data, error } = await supabase.from('owner_settings').select('owner_id, workspace_name').maybeSingle();
    if (error) return { error: error.message, name: '' };
    return data
      ? { error: null, name: String(data.workspace_name ?? '') }
      : { error: 'This login is not the workspace owner. Shareholders should use the ShareLedger app.', name: '' };
  }
  const { data, error } = await supabase.rpc('shareholder_me');
  if (error) return { error: error.message, name: '' };
  const row = Array.isArray(data) ? data[0] : null;
  return row
    ? { error: null, name: String(row.name ?? '') }
    : { error: 'Your login is not linked to an active shareholder yet. Ask the owner to add your email on the Shareholders page.', name: '' };
}

function Logo({ brand }: { brand: Brand }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={brand.logo} alt={brand.name} />;
}

function Splash({ brand, text }: { brand: Brand; text: string }) {
  return <div className="login-wrap"><div className="login-card center"><Logo brand={brand} /><p className="login-note">{text}</p></div></div>;
}

function Blocked({ brand, message, onSignOut }: { brand: Brand; message: string; onSignOut: () => void }) {
  return <div className="login-wrap"><div className="login-card center"><Logo brand={brand} /><h1>Access not available</h1><p className="login-note">{message}</p><button className="button primary wide-btn" onClick={onSignOut}>Sign out</button></div></div>;
}

function LoginForm({ brand }: { brand: Brand }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) { setError('Supabase is not configured in this build (missing NEXT_PUBLIC_SUPABASE_URL / ANON_KEY).'); return; }
    setBusy(true); setError(null);
    let login = email.trim();
    if (!login.includes('@')) {                       // a username: look up its email first
      const { data, error: lookupErr } = await supabase.rpc('login_email', { p_identifier: login });
      if (lookupErr || !data) { setError(lookupErr ? 'Username sign-in is not set up yet (run supabase/username.sql).' : 'Username not found.'); setBusy(false); return; }
      login = String(data);
    }
    const { error: err } = await supabase.auth.signInWithPassword({ email: login, password });
    if (err) setError(err.message);
    setBusy(false);
  }

  return <div className="login-wrap">
    <form className="login-card" onSubmit={submit}>
      <Logo brand={brand} />
      <h1>{brand.name}</h1>
      <p className="login-note">{brand.tagline}. Sign in to continue.</p>
      <label>Email or username<input type="text" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
      {error && <div className="form-error">{error}</div>}
      <button className="button primary wide-btn" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </div>;
}

export function AuthGate({ brand, role, children }: { brand: Brand; role: Role; children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined); // undefined = still loading
  const [check, setCheck] = useState<Check | null>(null);

  useEffect(() => {
    if (!supabase) { setSession(null); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const uid = session?.user.id;
  useEffect(() => {
    setCheck(null);
    if (!uid) return;
    let on = true;
    verifyRole(role).then(r => { if (on) setCheck(r); });
    return () => { on = false; };
  }, [uid, role]);

  const signOut = () => { void supabase?.auth.signOut(); };

  if (session === undefined) return <Splash brand={brand} text="Loading…" />;
  if (!session) return <LoginForm brand={brand} />;
  if (!check) return <Splash brand={brand} text="Checking access…" />;
  if (check.error) return <Blocked brand={brand} message={check.error} onSignOut={signOut} />;

  const email = session.user.email ?? '';
  return <AuthContext.Provider value={{ userId: session.user.id, email, displayName: check.name || email, signOut }}>
    {children}
  </AuthContext.Provider>;
}
