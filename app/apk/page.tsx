'use client';
import { useEffect, useState } from 'react';
import { PageHeading, StatCard } from '@/components/ui';
import { Panel } from '@/components/ui';
import { Icon } from '@/components/icons';
import { ErrorNote } from '@/components/crud';
import { APK_REPO } from '@/components/brand';
import { fmtDate } from '@/components/format';

type GhRelease = { tag_name: string; draft: boolean; published_at: string | null; created_at: string; html_url: string; assets: { name: string; size: number; browser_download_url: string }[] };
type Apk = { app: 'Admin' | 'Shareholder'; tag: string; build: number; version: string; file: string; sizeMb: number; date: string; url: string };

const CACHE = 'djm.apk.releases.v1';

/** Releases made by the build workflows: build-N = admin app, shareholder-build-N = ShareLedger. */
function toApks(list: GhRelease[]): Apk[] {
  const out: Apk[] = [];
  for (const r of list) {
    if (r.draft) continue;
    const apk = r.assets.find(a => a.name.toLowerCase().endsWith('.apk'));
    if (!apk) continue;
    const shareholder = r.tag_name.startsWith('shareholder-build-');
    if (!shareholder && !r.tag_name.startsWith('build-')) continue;
    out.push({
      app: shareholder ? 'Shareholder' : 'Admin', tag: r.tag_name, build: Number(r.tag_name.match(/(\d+)$/)?.[1] ?? 0),
      version: apk.name.match(/-v(\d+(?:\.\d+)*)\.apk$/i)?.[1] ?? '—', file: apk.name,
      sizeMb: Math.round(apk.size / 104857.6) / 10, date: (r.published_at ?? r.created_at).slice(0, 10), url: apk.browser_download_url,
    });
  }
  return out.sort((a, b) => b.build - a.build);
}

function AppBlock({ title, subtitle, items, emptyHint }: { title: string; subtitle: string; items: Apk[]; emptyHint: string }) {
  const latest = items[0];
  return <>
    <div className="apk-hero">
      <div className="apk-app-icon"><Icon name="Smartphone" size={34} /></div>
      <div className="apk-hero-copy">
        <div className="apk-kicker"><span className="status-dot" /> ANDROID APP {latest && <span className="apk-latest">LATEST BUILD {latest.build}</span>}</div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="apk-hero-action">
        {latest ? <a className="button primary" href={latest.url} target="_blank" rel="noreferrer"><Icon name="Download" size={15} /> Download v{latest.version}</a> : <small>{emptyHint}</small>}
      </div>
    </div>
    <div className="stats-grid four apk-stats">
      <StatCard label="Latest Version" value={latest ? latest.version : '—'} note="Current release" icon="Smartphone" tone="blue" footer="From the newest build" />
      <StatCard label="Build Number" value={latest ? String(latest.build) : '—'} note="Android build" icon="Package" tone="violet" footer="Higher means newer" />
      <StatCard label="File Size" value={latest ? `${latest.sizeMb} MB` : '—'} note="Latest package" icon="FileChartColumn" tone="green" footer="APK download size" />
      <StatCard label="Released" value={latest ? fmtDate(latest.date) : '—'} note="Release date" icon="CalendarDays" tone="amber" footer="Date it was built" />
    </div>
    <Panel title={`${title} builds`} subtitle="Newest first. Tap Download on your phone, then open the file to install.">
      {items.length === 0 ? <div className="empty-state">{emptyHint}</div>
        : <div className="table-scroll"><table><thead><tr><th>Version</th><th>Build</th><th>Released</th><th>Size</th><th>File</th></tr></thead>
          <tbody>{items.slice(0, 15).map((r, i) => <tr key={r.tag}>
            <td className="description-cell">v{r.version}{i === 0 && <span className="sub-line">Latest</span>}</td>
            <td>{r.build}</td><td className="date-cell">{fmtDate(r.date)}</td><td>{r.sizeMb} MB</td>
            <td><a className="text-link" href={r.url} target="_blank" rel="noreferrer"><Icon name="Download" size={14} /> Download</a></td>
          </tr>)}</tbody></table></div>}
    </Panel>
  </>;
}

export default function ApkFilesPage() {
  const [apks, setApks] = useState<Apk[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let on = true;
    (async () => {
      setLoading(true); setError(null);
      try {
        const raw = tick === 0 ? sessionStorage.getItem(CACHE) : null;
        if (raw) {
          const c = JSON.parse(raw) as { t: number; d: Apk[] };
          if (Date.now() - c.t < 10 * 60 * 1000) { if (on) { setApks(c.d); setLoading(false); } return; }
        }
      } catch { /* no cache */ }
      try {
        const res = await fetch(`https://api.github.com/repos/${APK_REPO}/releases?per_page=100`, { headers: { Accept: 'application/vnd.github+json' } });
        if (!res.ok) throw new Error(res.status === 403 ? 'GitHub is limiting requests for a moment. Try again in a few minutes.' : res.status === 404 ? 'The releases cannot be read. The GitHub repository must be public.' : `GitHub answered with error ${res.status}.`);
        const list = toApks((await res.json()) as GhRelease[]);
        if (on) { setApks(list); try { sessionStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), d: list })); } catch { /* ignore */ } }
      } catch (e) { if (on) setError(e instanceof Error ? e.message : String(e)); }
      if (on) setLoading(false);
    })();
    return () => { on = false; };
  }, [tick]);

  return <>
    <div className="heading-row"><PageHeading eyebrow="APP DISTRIBUTION" title="APK Files" description="Download the latest Android apps. This list updates by itself after every build." />
      <div className="action-row">
        <button className="button secondary" onClick={() => setTick(t => t + 1)} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>
        <a className="button secondary" href={`https://github.com/${APK_REPO}/releases`} target="_blank" rel="noreferrer">All releases</a>
      </div></div>
    <ErrorNote message={error} />
    <AppBlock title="Admin app" subtitle="DJM Services: the owner dashboard for income, expenses, shareholders and transfers." items={apks.filter(a => a.app === 'Admin')} emptyHint={loading ? 'Loading releases…' : 'No admin build found yet.'} />
    <div style={{ height: 22 }} />
    <AppBlock title="Shareholder app" subtitle="ShareLedger: read-only cash flow, share and receipts for your shareholders." items={apks.filter(a => a.app === 'Shareholder')} emptyHint={loading ? 'Loading releases…' : 'No ShareLedger build yet. Run “Build ShareLedger APK (Shareholder)” in GitHub Actions.'} />
  </>;
}
