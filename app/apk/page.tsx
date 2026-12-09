'use client';
import { PageHeading, StatCard } from '@/components/ui';
import { CrudTable, tableDelete, tableSave, useRows, type Field, type Row } from '@/components/crud';
import { Icon } from '@/components/icons';
import { fmtDate, todayISO } from '@/components/format';

type Apk = { id: string; app_name: string; version: string; build: number; released_on: string; size_mb: number | null; status: 'latest' | 'previous' | 'archived'; file_url: string | null; notes: string | null };

const fields: Field[] = [
  { key: 'version', label: 'Version', required: true, defaultValue: '1.0.0' },
  { key: 'build', label: 'Build number', type: 'number', step: '1', required: true, defaultValue: 1 },
  { key: 'released_on', label: 'Release date', type: 'date', required: true, defaultValue: todayISO() },
  { key: 'size_mb', label: 'File size (MB)', type: 'number', step: '0.1' },
  { key: 'status', label: 'Status', type: 'select', defaultValue: 'latest', wide: true, hint: 'Setting a new one to Latest moves the older Latest to Previous automatically.',
    options: [{ value: 'latest', label: 'Latest' }, { value: 'previous', label: 'Previous' }, { value: 'archived', label: 'Archived' }] },
  { key: 'file_url', label: 'Download link', wide: true, hint: 'Paste the link to the .apk (for example the file in your GitHub Release).' },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

function AppSection({ appName, title, subtitle, rows, loading, error, reload }: {
  appName: 'Admin' | 'Shareholder'; title: string; subtitle: string; rows: Apk[]; loading: boolean; error: string | null; reload: () => void | Promise<void>;
}) {
  const mine = rows.filter(r => r.app_name === appName);
  const latest = mine.find(r => r.status === 'latest');
  const save = (v: Row, row: Apk | null) => tableSave('apk_releases')({ ...v, app_name: appName }, row);
  return <>
    <div className="apk-hero">
      <div className="apk-app-icon"><Icon name="Smartphone" size={34} /></div>
      <div className="apk-hero-copy">
        <div className="apk-kicker"><span className="status-dot" /> ANDROID APP {latest && <span className="apk-latest">LATEST RELEASE</span>}</div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="apk-hero-action">
        {latest?.file_url
          ? <a className="button primary" href={latest.file_url} target="_blank" rel="noreferrer"><Icon name="Download" size={15} /> Download v{latest.version}</a>
          : <small>{latest ? 'Add a download link to this release' : 'No release added yet'}</small>}
      </div>
    </div>
    <div className="stats-grid four apk-stats">
      <StatCard label="Latest Version" value={latest ? latest.version : '—'} note="Current release" icon="Smartphone" tone="blue" />
      <StatCard label="Build Number" value={latest ? String(latest.build) : '—'} note="Android build" icon="Package" tone="violet" />
      <StatCard label="File Size" value={latest?.size_mb ? `${latest.size_mb} MB` : '—'} note="Latest package" icon="FileChartColumn" tone="green" />
      <StatCard label="Released" value={latest ? fmtDate(latest.released_on) : '—'} note="Release date" icon="CalendarDays" tone="amber" />
    </div>
    <CrudTable<Apk> title={`${title} releases`} subtitle="Add each new version and its download link" noun="releases" addLabel="Add release"
      rows={mine} loading={loading} error={error} reload={reload} fields={fields}
      onSave={save} onDelete={tableDelete('apk_releases')}
      columns={[
        { label: 'Version', render: r => <span className="description-cell">v{r.version}<span className="sub-line">Build {r.build}</span></span> },
        { label: 'Released', render: r => <span className="date-cell">{fmtDate(r.released_on)}</span> },
        { label: 'Size', render: r => (r.size_mb ? `${r.size_mb} MB` : '—') },
        { label: 'Status', render: r => <span className={`status ${r.status === 'latest' ? '' : 'neutral'}`}><i />{r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span> },
        { label: 'File', render: r => (r.file_url ? <a className="text-link" href={r.file_url} target="_blank" rel="noreferrer"><Icon name="Download" size={14} /> Download</a> : '—') },
      ]} />
  </>;
}

export default function ApkFilesPage() {
  const apk = useRows<Apk>('apk_releases', { order: 'released_on' });
  const shared = { rows: apk.rows, loading: apk.loading, error: apk.error, reload: apk.reload };
  return <>
    <div className="heading-row"><PageHeading eyebrow="APP DISTRIBUTION" title="APK Files" description="Keep the version and download link of each Android app: the admin app and the shareholder app." /></div>
    <AppSection appName="Admin" title="Admin app" subtitle="DJM Services: the owner dashboard for income, expenses, shareholders and transfers." {...shared} />
    <div style={{ height: 22 }} />
    <AppSection appName="Shareholder" title="Shareholder app" subtitle="ShareLedger: read-only cash flow, share and receipts for your shareholders." {...shared} />
  </>;
}
