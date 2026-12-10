'use client';
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Brand } from './brand';

export type AuthInfo = { userId: string; email: string; displayName: string; profileName: string; workspaceName: string; signOut: () => void };
const AuthContext = createContext<AuthInfo>({ userId: '', email: '', displayName: '', profileName: '', workspaceName: '', signOut: () => {} });
export const useAuth = () => useContext(AuthContext);

type Role = 'owner' | 'shareholder';
type Check = { error: string | null; name: string; username?: string };

/** The server decides who is who (Row Level Security). This only picks the right message for the screen. */
async function verifyRole(role: Role): Promise<Check> {
  if (!supabase) return { error: 'Supabase is not configured.', name: '' };
  if (role === 'owner') {
    const ensured = await supabase.rpc('ensure_owner_workspace');   // every owner gets a private workspace
    if (ensured.error && ensured.error.code !== 'PGRST202') return { error: ensured.error.message, name: '' };
    if (!ensured.error && ensured.data === false) return { error: 'This login belongs to a shareholder. Please use the ShareLedger app.', name: '' };
    const { data, error } = await supabase.from('owner_settings').select('owner_id, workspace_name, username').maybeSingle();
    if (error) return { error: error.message, name: '' };
    return data
      ? { error: null, name: String(data.workspace_name ?? ''), username: String(data.username ?? '') }
      : { error: 'This account has no workspace yet. Run supabase/multi_owner.sql, then sign in again.', name: '' };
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

function LoginForm({ brand, allowSignup }: { brand: Brand; allowSignup: boolean }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) { setError('Supabase is not configured in this build (missing NEXT_PUBLIC_SUPABASE_URL / ANON_KEY).'); return; }
    setBusy(true); setError(null); setNotice(null);
    let login = email.trim();
    if (mode === 'up') {
      if (!login.includes('@')) { setError('Enter your email address to create an account.'); setBusy(false); return; }
      const { data, error: upErr } = await supabase.auth.signUp({ email: login, password });
      if (upErr) setError(/not allowed|signup_disabled/i.test(`${upErr.message} ${upErr.code ?? ''}`) ? 'Sign-up is turned off. Ask the owner to create your account.' : upErr.message);
      else if (!data.session) { setNotice('Account created. Check your email to confirm it, then sign in.'); setMode('in'); }
      setBusy(false);
      return;
    }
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
      <p className="login-note">{brand.tagline}. {mode === 'up' ? 'Create your own private workspace.' : 'Sign in to continue.'}</p>
      <label>{mode === 'up' ? 'Email' : 'Email or username'}<input type="text" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} minLength={mode === 'up' ? 8 : undefined} required /></label>
      {error && <div className="form-error">{error}</div>}
      {notice && <div className="ok-note">{notice}</div>}
      <button className="button primary wide-btn" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'up' ? 'Create account' : 'Sign in'}</button>
      {allowSignup && <button type="button" className="link-btn" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(null); setNotice(null); }}>{mode === 'in' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button>}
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
  if (!session) return <LoginForm brand={brand} allowSignup={role === 'owner'} />;
  if (!check) return <Splash brand={brand} text="Checking access…" />;
  if (check.error) return <Blocked brand={brand} message={check.error} onSignOut={signOut} />;

  const email = session.user.email ?? '';
  const profileName = String(session.user.user_metadata?.full_name ?? '').trim();
  return <AuthContext.Provider value={{ userId: session.user.id, email, displayName: role === 'owner' ? (profileName || check.username || 'User') : (check.name || profileName || 'Shareholder'), profileName, workspaceName: check.name, signOut }}>
    {children}
  </AuthContext.Provider>;
}
