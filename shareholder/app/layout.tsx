import type { Metadata } from 'next';
import './globals.css';
import { ShareholderShell } from '@/components/shareholder-shell';

export const metadata: Metadata = { title: 'RentingApps · Shareholder', description: 'Read-only cash flow and profit share for shareholders.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><ShareholderShell>{children}</ShareholderShell></body></html>;
}
