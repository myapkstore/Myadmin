'use client';
import { useEffect, useState } from 'react';
import { Icon } from './icons';

const KEY = 'djm.nav.collapsed';

/** Hamburger state: on phones it opens/closes the drawer, on wide screens it hides/shows the sidebar (remembered). */
export function useNav() {
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { try { setCollapsed(localStorage.getItem(KEY) === '1'); } catch { /* storage may be unavailable */ } }, []);
  const toggle = () => {
    if (window.matchMedia('(max-width: 900px)').matches) { setOpen(o => !o); return; }
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(KEY, next ? '1' : '0'); } catch { /* ignore */ }
  };
  return { collapsed, open, toggle, close: () => setOpen(false) };
}

export function Hamburger({ onClick }: { onClick: () => void }) {
  return <button className="hamburger" onClick={onClick} aria-label="Show or hide the menu"><Icon name="Menu" size={21} /></button>;
}
