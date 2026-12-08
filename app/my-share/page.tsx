import { PageHeading, StatCard, Panel } from '@/components/ui';
import { Icon } from '@/components/icons';

// SAMPLE figures (pool = 25% of net cash flow, shareholder holds 50% of the pool).
const peso = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pool = 8062.5;
const myPercent = 50;

export default function MySharePage() {
  return <>
    <div className="heading-row"><PageHeading eyebrow="SHAREHOLDER / MY SHARE" title="My Share" description="Your allocation of the profit share pool."/></div>
    <div className="stats-grid three">
      <StatCard label="My Allocation" value={`${myPercent}%`} note="Of the share pool" icon="Users" tone="blue"/>
      <StatCard label="Current Share Pool" value={peso(pool)} note="Sample" icon="Gift" tone="violet"/>
      <StatCard label="My Share This Period" value={peso(pool * myPercent / 100)} note="Not yet released" icon="Wallet" tone="green"/>
    </div>
    <Panel title="Payout history" subtitle="Released and planned payouts">
      <div className="note-card"><span className="note-symbol"><Icon name="Check" size={16}/></span><div><b>No payouts recorded yet</b><p>When the owner releases a payout, it appears here with its period, amount and date.</p></div></div>
    </Panel>
    <div className="info-banner"><Icon name="Info" size={17}/><p><b>Sample figures.</b> Your real allocation and payouts appear after sign-in is connected. Only you can see your own share.</p></div>
  </>;
}
