'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { navItems, settingsItems } from './data';
import { Icon } from './icons';

/** trailingSlash:true makes pathnames look like /income/ - compare without the trailing slash */
const cleanPath = (p: string | null) => { const s = p || '/'; return s.length > 1 ? s.replace(/\/$/, '') : s; };

export function Sidebar() {
  const path = cleanPath(usePathname());
  const [open, setOpen] = useState(false);
  return <>
    <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation"><Icon name={open ? 'X' : 'Menu'} size={21}/></button>
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <Link href="/" className="brand"><span className="brand-mark"><Icon name="House" size={25}/></span><span><b>Renting<span>Apps</span></b><small>Manage · Rent · Grow</small></span></Link>
      <div className="side-label">WORKSPACE</div>
      <nav className="main-nav">
        {navItems.map(item => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`nav-link ${path === item.href ? 'active' : ''}`}><Icon name={item.icon} size={19}/><span>{item.label}</span>{item.label === 'Profit Share' && <em>NEW</em>}</Link>)}
      </nav>
      <div className="side-divider"/>
      <Link href="/settings" onClick={() => setOpen(false)} className={`nav-link ${path.startsWith('/settings') ? 'active' : ''}`}><Icon name="Settings" size={19}/><span>Settings</span></Link>
      <div className="sidebar-bottom">
        <div className="owner-card"><div className="owner-crown">✦</div><div><b>Platform Owner</b><p>Your personal finance workspace</p></div></div>
        <div className="user-profile"><div className="avatar">JD</div><div className="user-copy"><b>Juan Dela Cruz</b><small>Super Admin</small></div><Icon name="ChevronDown" size={16}/></div>
        <button className="logout"><Icon name="LogOut" size={17}/> Sign out</button>
      </div>
    </aside>
    {open && <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Close navigation"/>}
  </>;
}

export function Topbar() {
  return <header className="topbar"><div className="crumb"><span className="crumb-dot"/>Owner workspace <Icon name="ChevronRight" size={14}/> <b>RentingApps</b></div><div className="top-actions"><button className="icon-button" aria-label="Search"><Icon name="Search"/></button><button className="icon-button notification" aria-label="Notifications"><Icon name="Bell"/><i/></button><div className="top-user"><div className="avatar small">JD</div><span><b>Juan Dela Cruz</b><small>Super Admin</small></span><Icon name="ChevronDown" size={15}/></div></div></header>;
}

export function SettingsSidebar() {
  const path = cleanPath(usePathname());
  return <aside className="settings-sidebar"><div className="settings-side-title">SETTINGS</div><nav>{settingsItems.map(item => <Link key={item.href} href={item.href} className={`settings-nav-link ${path === item.href ? 'selected' : ''}`}><Icon name={item.icon} size={18}/><span><b>{item.label}</b><small>{item.description}</small></span><Icon name="ChevronRight" size={15}/></Link>)}</nav><div className="help-card"><div className="help-icon"><Icon name="LifeBuoy" size={18}/></div><b>Need a hand?</b><p>Visit the help center for guidance and answers.</p><a href="#help">Visit help center <Icon name="ArrowRight" size={13}/></a></div></aside>;
}

export function PageShell({ children }: { children: React.ReactNode }) {
  return <div className="app-shell"><Sidebar/><main className="main-area"><Topbar/><div className="page-content">{children}</div><footer className="footer"><span>© 2026 RentingApps</span><span>Personal finance workspace <i/> All rights reserved</span></footer></main></div>;
}
