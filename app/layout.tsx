import type { Metadata } from 'next';
import './globals.css';
import { PageShell } from '@/components/shell';
import { AuthGate } from '@/components/auth';
import { ADMIN_BRAND } from '@/components/brand';

export const metadata: Metadata = { title: 'DJM Services · Admin', description: 'Owner dashboard: income, expenses, stores, shareholders and profit share.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AuthGate brand={ADMIN_BRAND} role="owner"><PageShell>{children}</PageShell></AuthGate></body></html>;
}
