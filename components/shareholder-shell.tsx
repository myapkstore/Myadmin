'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Icon } from './icons';

const items = [
  { label: 'Cash Flow', href: '/', icon: 'ArrowLeftRight' },
  { label: 'My Share', href: '/my-share', icon: 'Gift' },
  { label: 'Account', href: '/account', icon: 'UserRound' },
];

export function ShareholderShell({ children }: { children: React.ReactNode }) {
  const raw = usePathname() || '/';
  const path = raw.length > 1 ? raw.replace(/\/$/, '') : raw;   // trailingSlash: /my-share/ -> /my-share
  const [open, setOpen] = useState(false);
  return <div className="app-shell">
    <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation"><Icon name={open ? 'X' : 'Menu'} size={21}/></button>
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <Link href="/" className="brand"><span className="brand-mark"><Icon name="House" size={25}/></span><span><b>Renting<span>Apps</span></b><small>Shareholder view</small></span></Link>
      <div className="side-label">MY ACCESS</div>
      <nav className="main-nav">
        {items.map(item => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`nav-link ${path === item.href ? 'active' : ''}`}><Icon name={item.icon} size={19}/><span>{item.label}</span></Link>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="owner-card"><div className="owner-crown"><Icon name="ShieldCheck" size={18}/></div><div><b>Read-only access</b><p>You can view cash flow and your share. Nothing here can be changed.</p></div></div>
      </div>
    </aside>
    {open && <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar"><div className="crumb"><span className="crumb-dot"/>Shareholder <Icon name="ChevronRight" size={14}/> <b>RentingApps</b></div></header>
      <div className="page-content">{children}</div>
      <footer className="footer"><span>© 2026 RentingApps</span><span>Read-only shareholder view</span></footer>
    </main>
  </div>;
}
