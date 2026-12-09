export const navItems = [
  { label: 'Dashboard', href: '/', icon: 'LayoutDashboard' },
  { label: 'Income', href: '/income', icon: 'TrendingUp' },
  { label: 'Expenses', href: '/expenses', icon: 'Wallet' },
  { label: 'Cash Flow', href: '/cash-flow', icon: 'ArrowLeftRight' },
  { label: 'Clients', href: '/stores', icon: 'House' },
  { label: 'Shareholders', href: '/shareholders', icon: 'Users' },
  { label: 'Profit Share', href: '/profit-share', icon: 'Gift' },
  { label: 'Transfers', href: '/transfers', icon: 'ArrowLeftRight' },
  { label: 'APK View', href: '/apk', icon: 'Smartphone' },
  { label: 'Reports', href: '/reports', icon: 'ChartNoAxesCombined' },
];

export const transactions = [
  { date: 'Dec 02, 2026', title: 'Platform subscription · Annual plan', category: 'Subscription', amount: '₱12,000.00', status: 'Paid', type: 'income' },
  { date: 'Dec 01, 2026', title: 'Platform subscription · Monthly plan', category: 'Subscription', amount: '₱1,499.00', status: 'Paid', type: 'income' },
  { date: 'Nov 29, 2026', title: 'Cloud hosting and infrastructure', category: 'Operations', amount: '₱2,450.00', status: 'Paid', type: 'expense' },
  { date: 'Nov 27, 2026', title: 'Platform subscription · Monthly plan', category: 'Subscription', amount: '₱799.00', status: 'Paid', type: 'income' },
  { date: 'Nov 25, 2026', title: 'Software and tools', category: 'Software', amount: '₱1,250.00', status: 'Paid', type: 'expense' },
];

export const settingsItems = [
  { label: 'General', href: '/settings', icon: 'SlidersHorizontal', description: 'Workspace details and regional defaults' },
  { label: 'Profile', href: '/settings/profile', icon: 'UserRound', description: 'Your personal account information' },
  { label: 'Billing', href: '/settings/billing', icon: 'CreditCard', description: 'Plan and billing preferences' },
  { label: 'Preferences', href: '/settings/preferences', icon: 'Palette', description: 'Appearance and display preferences' },
  { label: 'Security', href: '/settings/security', icon: 'ShieldCheck', description: 'Password and account protection' },
];
