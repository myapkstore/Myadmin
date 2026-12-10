'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navItems, settingsItems } from './data';
import { Icon } from './icons';
import { useAuth } from './auth';
import { ADMIN_BRAND } from './brand';
import { Hamburger, useNav } from './nav-toggle';

const initials = (s: string) => (s.match(/[A-Za-z0-9]/g) || ['?']).slice(0, 2).join('').toUpperCase();

/** trailingSlash:true makes pathnames look like /income/ - compare without the trailing slash */
const cleanPath = (p: string | null) => { const s = p || '/'; return s.length > 1 ? s.replace(/\/$/, '') : s; };

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const path = cleanPath(usePathname());
  const { displayName, email, signOut } = useAuth();
  return <>
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <Link href="/" className="brand"><img className="brand-logo" src={ADMIN_BRAND.logo} alt=""/><span><b>DJM<span> Services</span></b><small>{ADMIN_BRAND.tagline}</small></span></Link>
      <div className="side-label">WORKSPACE</div>
      <nav className="main-nav">
        {navItems.map(item => <Link key={item.href} href={item.href} onClick={onClose} className={`nav-link ${path === item.href ? 'active' : ''}`}><Icon name={item.icon} size={20}/><span>{item.label}</span>{item.label === 'Shareholders' && <em>NEW</em>}</Link>)}
      </nav>
      <div className="side-divider"/>
      <Link href="/settings" onClick={onClose} className={`nav-link ${path.startsWith('/settings') ? 'active' : ''}`}><Icon name="Settings" size={20}/><span>Settings</span></Link>
      <div className="sidebar-bottom">
        <div className="user-profile"><div className="avatar">{initials(email || displayName)}</div><div className="user-copy"><b>{displayName}</b><small>{email}</small></div></div>
        <button className="logout" onClick={signOut}><Icon name="LogOut" size={18}/> Sign out</button>
      </div>
    </aside>
    {open && <button className="mobile-scrim" onClick={onClose} aria-label="Close navigation"/>}
  </>;
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { displayName, email } = useAuth();
  return <header className="topbar">
    <div className="topbar-left"><Hamburger onClick={onMenu}/><div className="crumb"><span className="crumb-dot"/>Workspace <Icon name="ChevronRight" size={14}/> <b>{ADMIN_BRAND.name}</b></div></div>
    <div className="top-actions"><div className="top-user"><div className="avatar small">{initials(email || displayName)}</div><span><b>{displayName}</b><small>{email}</small></span></div></div>
  </header>;
}

export function SettingsSidebar() {
  const path = cleanPath(usePathname());
  return <aside className="settings-sidebar"><div className="settings-side-title">SETTINGS</div><nav>{settingsItems.map(item => <Link key={item.href} href={item.href} className={`settings-nav-link ${path === item.href ? 'selected' : ''}`}><Icon name={item.icon} size={18}/><span><b>{item.label}</b><small>{item.description}</small></span><Icon name="ChevronRight" size={15}/></Link>)}</nav><div className="help-card"><div className="help-icon"><Icon name="LifeBuoy" size={18}/></div><b>Need a hand?</b><p>Visit the help center for guidance and answers.</p><a href="#help">Visit help center <Icon name="ArrowRight" size={13}/></a></div></aside>;
}

export function PageShell({ children }: { children: React.ReactNode }) {
  const nav = useNav();
  return <div className={`app-shell ${nav.collapsed ? 'nav-collapsed' : ''}`}><Sidebar open={nav.open} onClose={nav.close}/><main className="main-area"><Topbar onMenu={nav.toggle}/><div className="page-content">{children}</div><footer className="footer"><span>© 2026 DJM Services · build {process.env.NEXT_PUBLIC_BUILD_NUMBER ?? 'web'}</span><span>Personal finance workspace <i/> All rights reserved</span></footer></main></div>;
}
