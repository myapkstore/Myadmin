import type { Metadata } from 'next';
import './globals.css';
import { PageShell } from '@/components/shell';
export const metadata: Metadata = { title: 'RentingApps · Owner Dashboard', description: 'Personal platform income and cash flow dashboard.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><PageShell>{children}</PageShell></body></html>;
}
