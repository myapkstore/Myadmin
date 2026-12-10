import Link from 'next/link';
import { Icon } from './icons';

export function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}
export function Button({ children, kind = 'primary' }: { children: React.ReactNode; kind?: 'primary' | 'secondary' | 'quiet' }) { return <button className={`button ${kind}`} type="button">{children}</button>; }
export function PeriodSelect() { return <button className="period-select"><Icon name="CalendarDays" size={16}/> This month <Icon name="ChevronDown" size={15}/></button>; }
export function StatCard({ label, value, note, icon, tone, trend, footer }: { label: string; value: string; note: string; icon: string; tone: string; trend?: string; footer?: string }) {
  return <article className={`stat-card ${tone}`}><div className="stat-top"><span className="stat-icon"><Icon name={icon} size={20}/></span><span className="stat-note">{note}</span></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-bottom">{trend ? <span className="trend"><Icon name="TrendingUp" size={13}/>{trend}</span> : <span className="muted-note">{footer ?? 'Updated for selected period'}</span>}</div></article>;
}
export function Panel({ title, subtitle, action, children, className = '' }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={`panel ${className}`}><div className="panel-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}
export function Chart({ compact = false }: { compact?: boolean }) {
  return <div className={`chart-wrap ${compact ? 'compact-chart' : ''}`}><div className="chart-legend"><span><i className="legend-blue"/>Income</span><span><i className="legend-green"/>Expenses</span><span><i className="legend-violet"/>Net cash flow</span></div><div className="chart-area"><div className="y-labels"><span>₱50k</span><span>₱40k</span><span>₱30k</span><span>₱20k</span><span>₱10k</span><span>₱0</span></div><svg viewBox="0 0 760 230" preserveAspectRatio="none" role="img" aria-label="Illustrative cash flow trend chart"><defs><linearGradient id="blueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4388ff" stopOpacity=".16"/><stop offset="1" stopColor="#4388ff" stopOpacity="0"/></linearGradient></defs>{[15,55,95,135,175,215].map(y=><line key={y} x1="0" y1={y} x2="760" y2={y} stroke="#e9edf5" strokeDasharray="4 5"/>)}<path d="M0 89 C80 72 100 57 190 60 S300 42 380 52 S510 61 570 47 S680 45 760 35 L760 215 L0 215Z" fill="url(#blueFill)"/><path d="M0 89 C80 72 100 57 190 60 S300 42 380 52 S510 61 570 47 S680 45 760 35" fill="none" stroke="#347cf6" strokeWidth="3.5" strokeLinecap="round"/><path d="M0 164 C90 150 120 141 190 143 S310 126 380 137 S500 147 570 132 S690 134 760 124" fill="none" stroke="#19b879" strokeWidth="3" strokeLinecap="round"/><path d="M0 125 C90 114 120 103 190 108 S310 88 380 100 S500 113 570 96 S690 101 760 88" fill="none" stroke="#9864ed" strokeWidth="3" strokeLinecap="round"/>{[0,190,380,570,760].map((x,i)=><g key={x}><circle cx={x} cy={[89,60,52,47,35][i]} r="4.5" fill="#347cf6"/><circle cx={x} cy={[164,143,137,132,124][i]} r="4" fill="#19b879"/></g>)}</svg></div><div className="x-labels"><span>Nov 03</span><span>Nov 10</span><span>Nov 17</span><span>Nov 24</span><span>Dec 02</span></div></div>;
}
export function TransactionsTable({ limit = 5 }: { limit?: number }) {
  const rows = [
    ['Dec 02, 2026', 'Platform subscription · Annual', 'Subscription', '₱12,000.00', 'Paid', 'income'],
    ['Dec 01, 2026', 'Platform subscription · Monthly', 'Subscription', '₱1,499.00', 'Paid', 'income'],
    ['Nov 29, 2026', 'Cloud hosting and infrastructure', 'Operations', '₱2,450.00', 'Paid', 'expense'],
    ['Nov 27, 2026', 'Platform subscription · Monthly', 'Subscription', '₱799.00', 'Paid', 'income'],
    ['Nov 25, 2026', 'Software and tools', 'Software', '₱1,250.00', 'Paid', 'expense'],
    ['Nov 22, 2026', 'Platform subscription · Annual', 'Subscription', '₱8,500.00', 'Pending', 'income'],
  ].slice(0, limit);
  return <div className="table-scroll"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th>Status</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}><td className="date-cell">{r[0]}</td><td className="description-cell">{r[1]}</td><td><span className={`tag ${r[5]}`}>{r[2]}</span></td><td className={`amount-cell ${r[5] === 'expense' ? 'negative' : ''}`}>{r[3]}</td><td><span className={`status ${r[4].toLowerCase()}`}><i/>{r[4]}</span></td></tr>)}</tbody></table></div>;
}
export function MiniBar({ label, value, percent, tone = 'blue' }: { label: string; value: string; percent: number; tone?: string }) { return <div className="mini-bar-row"><div><span>{label}</span><b>{value}</b></div><div className="progress-track"><i className={tone} style={{ width: `${percent}%` }}/></div></div>; }
export function EmptyActionLink({ href, label }: { href: string; label: string }) { return <Link className="text-link" href={href}>{label} <Icon name="ArrowRight" size={14}/></Link>; }
