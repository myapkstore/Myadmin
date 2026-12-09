import type { Metadata } from 'next';
import './globals.css';
import { ShareholderShell } from '@/components/shareholder-shell';
import { AuthGate } from '@/components/auth';
import { SHARE_BRAND } from '@/components/brand';

export const metadata: Metadata = { title: 'ShareLedger', description: 'Read-only cash flow and profit share for shareholders.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AuthGate brand={SHARE_BRAND} role="shareholder"><ShareholderShell>{children}</ShareholderShell></AuthGate></body></html>;
}
