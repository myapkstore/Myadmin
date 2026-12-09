'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { navItems, settingsItems } from './data';
import { Icon } from './icons';
import { useAuth } from './auth';
import { ADMIN_BRAND } from './brand';

const initials = (s: string) => (s.match(/[A-Za-z0-9]/g) || ['?']).slice(0, 2).join('').toUpperCase();

/** trailingSlash:true makes pathnames look like /income/ - compare without the trailing slash */
const cleanPath = (p: string | null) => { const s = p || '/'; return s.length > 1 ? s.replace(/\/$/, '') : s; };

export function Sidebar() {
  const path = cleanPath(usePathname());
  const { displayName, email, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  return <>
    <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation"><Icon name={open ? 'X' : 'Menu'} size={21}/></button>
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <Link href="/" className="brand"><img className="brand-logo" src={ADMIN_BRAND.logo} alt=""/><span><b>DJM<span> Services</span></b><small>{ADMIN_BRAND.tagline}</small></span></Link>
      <div className="side-label">WORKSPACE</div>
      <nav className="main-nav">
        {navItems.map(item => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`nav-link ${path === item.href ? 'active' : ''}`}><Icon name={item.icon} size={19}/><span>{item.label}</span>{item.label === 'Shareholders' && <em>NEW</em>}</Link>)}
      </nav>
      <div className="side-divider"/>
      <Link href="/settings" onClick={() => setOpen(false)} className={`nav-link ${path.startsWith('/settings') ? 'active' : ''}`}><Icon name="Settings" size={19}/><span>Settings</span></Link>
      <div className="sidebar-bottom">
        <div className="owner-card"><div className="owner-crown">✦</div><div><b>Platform Owner</b><p>Your personal finance workspace</p></div></div>
        <div className="user-profile"><div className="avatar">{initials(displayName)}</div><div className="user-copy"><b>{displayName}</b><small>{email}</small></div></div>
        <button className="logout" onClick={signOut}><Icon name="LogOut" size={17}/> Sign out</button>
      </div>
    </aside>
    {open && <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Close navigation"/>}
  </>;
}

export function Topbar() {
  const { displayName, email } = useAuth();
  return <header className="topbar"><div className="crumb"><span className="crumb-dot"/>Owner workspace <Icon name="ChevronRight" size={14}/> <b>{ADMIN_BRAND.name}</b></div><div className="top-actions"><div className="top-user"><div className="avatar small">{initials(displayName)}</div><span><b>{displayName}</b><small>{email}</small></span></div></div></header>;
}

export function SettingsSidebar() {
  const path = cleanPath(usePathname());
  return <aside className="settings-sidebar"><div className="settings-side-title">SETTINGS</div><nav>{settingsItems.map(item => <Link key={item.href} href={item.href} className={`settings-nav-link ${path === item.href ? 'selected' : ''}`}><Icon name={item.icon} size={18}/><span><b>{item.label}</b><small>{item.description}</small></span><Icon name="ChevronRight" size={15}/></Link>)}</nav><div className="help-card"><div className="help-icon"><Icon name="LifeBuoy" size={18}/></div><b>Need a hand?</b><p>Visit the help center for guidance and answers.</p><a href="#help">Visit help center <Icon name="ArrowRight" size={13}/></a></div></aside>;
}

export function PageShell({ children }: { children: React.ReactNode }) {
  return <div className="app-shell"><Sidebar/><main className="main-area"><Topbar/><div className="page-content">{children}</div><footer className="footer"><span>© 2026 DJM Services</span><span>Personal finance workspace <i/> All rights reserved</span></footer></main></div>;
}
