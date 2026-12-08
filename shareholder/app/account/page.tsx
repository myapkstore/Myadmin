import { PageHeading, Panel } from '@/components/ui';
import { Icon } from '@/components/icons';

export default function AccountPage() {
  return <>
    <div className="heading-row"><PageHeading eyebrow="SHAREHOLDER / ACCOUNT" title="Account" description="Your shareholder access."/></div>
    <Panel title="Access" subtitle="What this app lets you do">
      <div className="setting-line"><div><b>Role</b><small>Set by the platform owner</small></div><strong>Shareholder · read-only</strong></div>
      <div className="setting-line"><div><b>Can view</b><small>Totals only</small></div><strong>Cash flow, my share</strong></div>
      <div className="setting-line"><div><b>Cannot see</b><small>Kept private by design</small></div><strong>Stores, contacts, notes</strong></div>
      <div className="info-banner"><Icon name="ShieldCheck" size={17}/><p>Access is checked on the server for every request. This app cannot add, change or delete anything.</p></div>
    </Panel>
  </>;
}
