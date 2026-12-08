import { PageHeading, Panel, Button, StatCard } from '@/components/ui';
import { Icon } from '@/components/icons';

const releases = [
  { version: 'v1.4.0', date: 'Dec 02, 2026', build: 'Build 104', size: '18.6 MB', status: 'Latest', notes: 'Improved app stability and refreshed user experience.' },
  { version: 'v1.3.2', date: 'Nov 18, 2026', build: 'Build 98', size: '18.2 MB', status: 'Previous', notes: 'Minor fixes and performance improvements.' },
  { version: 'v1.3.0', date: 'Oct 30, 2026', build: 'Build 91', size: '17.9 MB', status: 'Archived', notes: 'Added new rental management features.' },
];

export default function ApkPage() {
  return <>
    <div className="heading-row">
      <PageHeading eyebrow="APP DISTRIBUTION" title="APK View" description="Preview your Android app release details and keep track of published versions." />
      <div className="action-row"><Button kind="secondary"><Icon name="ExternalLink" size={15}/> Open download page</Button><Button><Icon name="Upload" size={15}/> Upload new APK</Button></div>
    </div>

    <div className="apk-hero">
      <div className="apk-app-icon"><Icon name="Smartphone" size={34}/></div>
      <div className="apk-hero-copy"><div className="apk-kicker"><span className="status-dot"/> ANDROID APPLICATION <span className="apk-latest">LATEST RELEASE</span></div><h2>RentingApps Mobile</h2><p>Android application package · Release overview</p><div className="apk-meta"><span><Icon name="Tag" size={14}/> Version 1.4.0</span><span><Icon name="Package" size={14}/> Build 104</span><span><Icon name="CalendarDays" size={14}/> Dec 02, 2026</span></div></div>
      <div className="apk-hero-action"><Button><Icon name="Download" size={15}/> Download APK</Button><small>Static preview · no file connected</small></div>
    </div>

    <div className="stats-grid four apk-stats">
      <StatCard label="Latest Version" value="1.4.0" note="Current published release" icon="Smartphone" tone="blue" />
      <StatCard label="Build Number" value="104" note="Android build" icon="Package" tone="violet" />
      <StatCard label="APK File Size" value="18.6 MB" note="Latest package size" icon="FileChartColumn" tone="green" />
      <StatCard label="Release Status" value="Published" note="Ready for distribution" icon="ShieldCheck" tone="amber" />
    </div>

    <div className="dashboard-grid apk-grid">
      <Panel title="Release history" subtitle="Versions prepared for distribution" action={<Button kind="quiet">View all <Icon name="ArrowRight" size={14}/></Button>}>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Version</th><th>Release date</th><th>Build</th><th>File size</th><th>Status</th><th></th></tr></thead><tbody>{releases.map((release, i) => <tr key={release.version}><td><b>{release.version}</b><small className="table-sub">{release.notes}</small></td><td>{release.date}</td><td>{release.build}</td><td>{release.size}</td><td><span className={`status ${i === 0 ? 'paid' : 'neutral'}`}>{release.status}</span></td><td><button className="table-more" aria-label={`More options for ${release.version}`}><Icon name="MoreHorizontal" size={17}/></button></td></tr>)}</tbody></table></div>
      </Panel>
      <Panel title="Download page preview" subtitle="What users will see when they open your app page">
        <div className="apk-preview">
          <div className="apk-preview-brand"><span className="apk-mini-icon"><Icon name="House" size={20}/></span><div><b>RentingApps</b><small>Manage · Rent · Grow</small></div></div>
          <div className="apk-preview-main"><div className="apk-preview-phone"><Icon name="Smartphone" size={31}/></div><h3>RentingApps for Android</h3><p>Get the latest version of the RentingApps mobile application.</p><div className="apk-preview-facts"><span>Version <b>1.4.0</b></span><span>Size <b>18.6 MB</b></span></div><button className="apk-preview-download"><Icon name="Download" size={15}/> Download APK</button><small className="apk-preview-caption">Android package · Latest release</small></div>
        </div>
      </Panel>
    </div>

    <div className="dashboard-grid apk-grid apk-bottom">
      <Panel title="Latest release notes" subtitle="What's included in version 1.4.0">
        <div className="apk-note"><span className="apk-note-icon"><Icon name="Check" size={16}/></span><div><b>Stability improvements</b><p>General app refinements and improved reliability.</p></div></div>
        <div className="apk-note"><span className="apk-note-icon"><Icon name="Zap" size={16}/></span><div><b>Performance updates</b><p>Optimized loading and smoother navigation.</p></div></div>
        <div className="apk-note"><span className="apk-note-icon"><Icon name="ShieldCheck" size={16}/></span><div><b>Maintenance and fixes</b><p>Minor corrections and compatibility improvements.</p></div></div>
      </Panel>
      <Panel title="Distribution information" subtitle="Release configuration overview">
        <div className="apk-info-row"><span>Application</span><b>RentingApps Mobile</b></div><div className="apk-info-row"><span>Platform</span><b>Android</b></div><div className="apk-info-row"><span>Package identifier</span><b>com.rentingapps.mobile</b></div><div className="apk-info-row"><span>Distribution channel</span><b>Direct APK</b></div><div className="apk-info-row"><span>Update method</span><b>Manual / in-app update</b></div>
      </Panel>
    </div>
    <div className="info-banner apk-disclaimer"><Icon name="Info" size={17}/><p><b>Frontend preview only.</b> APK upload, download links, release publishing, QR generation, and update delivery are not connected yet. The version details shown here are sample UI content and can be replaced when the APK workflow is implemented.</p></div>
  </>;
}
