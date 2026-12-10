'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from './icons';
import { useAuth } from './auth';
import { SHARE_BRAND } from './brand';
import { Hamburger, useNav } from './nav-toggle';

const items = [
  { label: 'Cash Flow', href: '/', icon: 'ArrowLeftRight' },
  { label: 'My Share', href: '/my-share', icon: 'Gift' },
  { label: 'Transfers', href: '/transfers', icon: 'Wallet' },
  { label: 'Account', href: '/account', icon: 'UserRound' },
];

const initials = (s: string) => (s.match(/[A-Za-z0-9]/g) || ['?']).slice(0, 2).join('').toUpperCase();

export function ShareholderShell({ children }: { children: React.ReactNode }) {
  const raw = usePathname() || '/';
  const path = raw.length > 1 ? raw.replace(/\/$/, '') : raw;   // trailingSlash: /my-share/ -> /my-share
  const nav = useNav();
  const open = nav.open;
  const setOpen = (v: boolean) => { if (!v) nav.close(); };
  const { displayName, email, signOut } = useAuth();
  return <div className={`app-shell ${nav.collapsed ? 'nav-collapsed' : ''}`}>
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <Link href="/" className="brand"><img className="brand-logo" src={SHARE_BRAND.logo} alt=""/><span><b>Share<span>Ledger</span></b><small>{SHARE_BRAND.tagline}</small></span></Link>
      <div className="side-label">MY ACCESS</div>
      <nav className="main-nav">
        {items.map(item => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`nav-link ${path === item.href ? 'active' : ''}`}><Icon name={item.icon} size={19}/><span>{item.label}</span></Link>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="owner-card"><div className="owner-crown"><Icon name="ShieldCheck" size={18}/></div><div><b>Read-only access</b><p>You can view cash flow and your share. Nothing here can be changed.</p></div></div>
        <div className="user-profile"><div className="avatar">{initials(displayName)}</div><div className="user-copy"><b>{displayName}</b><small>{email}</small></div></div>
        <button className="logout" onClick={signOut}><Icon name="LogOut" size={17}/> Sign out</button>
      </div>
    </aside>
    {open && <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><Hamburger onClick={nav.toggle}/><div className="crumb"><span className="crumb-dot"/>Shareholder <Icon name="ChevronRight" size={14}/> <b>{SHARE_BRAND.name}</b></div></div></header>
      <div className="page-content">{children}</div>
      <footer className="footer"><span>© 2026 {SHARE_BRAND.name} · build {process.env.NEXT_PUBLIC_BUILD_NUMBER ?? 'web'}</span><span>Read-only shareholder view</span></footer>
    </main>
  </div>;
}
