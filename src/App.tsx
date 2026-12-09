import { useEffect, useMemo, useState } from 'react';
import { projects, githubMeta, domains as allDomains, languages as allLanguages } from './lib/projects';
import consolesData from './data/consoles.json';
import type { Project } from './lib/types';

type View = 'observatory' | 'grid' | 'timeline' | 'table';
type Sort = 'featured' | 'updated' | 'stars' | 'name';
type Console = { repo: string; name: string; port: number; stack: string };
const consoles = consolesData as Console[];
const DOMAIN_COLORS: Record<string, string> = {
  'Embedded & Edge': '#7dd3c7',
  'Engineering Systems': '#9bc7ff',
  'Research & Simulation': '#d0a8ff',
  'Products & Interaction': '#f0b46c',
  'Health & Bioscience': '#f08f8f',
  'Software & ML': '#a8e0a0',
};
const colorFor = (d: string) => DOMAIN_COLORS[d] || '#7dd3c7';

function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('theme') as 'dark' | 'light') || 'dark');
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme); }, [theme]);
  return { theme, toggle: () => setTheme(t => t === 'dark' ? 'light' : 'dark') };
}

function badgeForDemo(p: Project) {
  if (p.demo.type === 'none') return { text: 'Preview', cls: 'badge' };
  if (p.demo.type === 'docs') return { text: 'Docs/Sim', cls: 'badge amber' };
  return { text: 'Runnable', cls: 'badge teal' };
}
function safetyBadge(p: Project) {
  if (p.safetyTier === 'health-research') return { text: 'Health research', cls: 'badge rose' };
  if (p.safetyTier === 'safety-advisory') return { text: 'Safety advisory', cls: 'badge amber' };
  if (p.safetyTier === 'privacy-sensitive') return { text: 'Privacy sensitive', cls: 'badge amber' };
  if (p.safetyTier === 'review-required') return { text: 'Review required', cls: 'badge' };
  return null;
}

export default function App() {
  const { theme, toggle } = useTheme();
  const [view, setView] = useState<View>('observatory');
  const [q, setQ] = useState('');
  const [domain, setDomain] = useState('all');
  const [lang, setLang] = useState('all');
  const [demo, setDemo] = useState('all');
  const [sort, setSort] = useState<Sort>('featured');
  const [active, setActive] = useState<Project | null>(null);
  const [copied, setCopied] = useState('');

  // Deep link: #/repo/<slug>
  useEffect(() => {
    const apply = () => {
      const m = window.location.hash.match(/^#\/repo\/([a-z0-9-]+)/);
      if (m) {
        const p = projects.find(x => x.slug === m[1]);
        if (p) setActive(p);
      }
    };
    apply();
    window.addEventListener('hashchange', apply);
    return () => window.removeEventListener('hashchange', apply);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setActive(null); if (window.location.hash.startsWith('#/repo/')) window.location.hash = '#/'; }
      if ((e.key === '/' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) && !active) {
        const el = document.getElementById('q') as HTMLInputElement | null;
        if (el && document.activeElement !== el) { e.preventDefault(); el.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  const filtered = useMemo(() => {
    let list = projects.filter(p => {
      if (domain !== 'all' && p.domain !== domain) return false;
      if (lang !== 'all' && p.language !== lang) return false;
      if (demo === 'runnable' && !(p.demo.type === 'compose' || p.demo.type === 'web' || p.demo.type === 'local')) return false;
      if (demo === 'preview' && p.demo.type !== 'none' && p.demo.type !== 'docs') return false;
      if (q.trim()) {
        const needle = q.toLowerCase();
        if (!p.searchText.includes(needle)) return false;
      }
      return true;
    });
    list = [...list].sort((a,b) => {
      if (sort === 'name') return a.title.localeCompare(b.title);
      if (sort === 'stars') return b.stars - a.stars || +new Date(b.pushedAt) - +new Date(a.pushedAt);
      if (sort === 'updated') return +new Date(b.pushedAt) - +new Date(a.pushedAt);
      // featured
      const af = a.featured ? 1 : 0, bf = b.featured ? 1 : 0;
      if (af !== bf) return bf - af;
      return +new Date(b.pushedAt) - +new Date(a.pushedAt);
    });
    return list;
  }, [q, domain, lang, demo, sort]);

  const stats = useMemo(() => {
    const runnable = projects.filter(p => ['compose','web','local'].includes(p.demo.type)).length;
    const withLicense = projects.filter(p => p.license).length;
    return { total: projects.length, runnable, withLicense, domains: allDomains.length };
  }, []);

  const open = (p: Project) => { setActive(p); window.location.hash = `#/repo/${p.slug}`; };
  const close = () => { setActive(null); if (window.location.hash.startsWith('#/repo/')) window.location.hash = '#/'; };
  const copy = async (text: string, key: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(''), 1400); } catch { setCopied(''); }
  };

  return (
    <>
      <a className="skip-link" href="#main">Skip to projects</a>
      <header className="topbar">
        <div className="shell topbar-inner">
          <a className="brand" href="#/" onClick={(e) => { e.preventDefault(); close(); window.scrollTo({top:0,behavior:'smooth'}); }}>
            <span className="brand-mark">GLADSON K.</span>
            <span className="brand-sub">engineering observatory</span>
          </a>
          <nav className="nav" aria-label="Primary">
            <a href="#observatory" className={view==='observatory'?'active':''} onClick={() => setView('observatory')}>Observatory</a>
            <a href="#projects" className={view==='grid'?'active':''} onClick={() => setView('grid')}>Projects</a>
            <a href="#timeline" className={view==='timeline'?'active':''} onClick={() => setView('timeline')}>Timeline</a>
            <a href="#index" className={view==='table'?'active':''} onClick={() => setView('table')}>Index</a>
            <a href="#consoles" onClick={(e) => { e.preventDefault(); document.getElementById('consoles')?.scrollIntoView({behavior:'smooth'}); }}>Consoles</a>
            <a href="https://github.com/Gladson-K" target="_blank" rel="noreferrer">GitHub ↗</a>
          </nav>
          <div className="top-actions">
            <button className="ghost-btn" onClick={toggle} aria-label="Toggle theme" title="Toggle theme">{theme === 'dark' ? '☀ Light' : '☾ Dark'}</button>
            <span className="pill"><strong>{stats.total}</strong> starred</span>
          </div>
        </div>
      </header>

      <main id="main" className="shell">
        <section className="hero">
          <div>
            <div className="eyebrow">Open-source engineering portfolio</div>
            <h1>Build. Measure. <span className="accent">Ship.</span></h1>
            <p className="hero-lead">
              A living map of <strong>{stats.total} starred GitHub repositories</strong> by Gladson K. — spanning embedded systems, research,
              product engineering, and experimental software. Every project includes scope, use cases, a demo preview, and a direct path to contribute.
              New starred repos are picked up automatically by sync.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#observatory" onClick={() => { setView('observatory'); document.getElementById('observatory')?.scrollIntoView({behavior:'smooth'}); }}>Explore observatory</a>
              <a className="btn btn-amber" href="#contribute" onClick={(e) => { e.preventDefault(); document.getElementById('contribute')?.scrollIntoView({behavior:'smooth'}); }}>Contribute</a>
              <a className="btn" href="https://github.com/Gladson-K?tab=repositories" target="_blank" rel="noreferrer">All repositories ↗</a>
            </div>
          </div>
          <div className="hero-stats" aria-label="Portfolio stats">
            <div className="stat"><div className="stat-value">{stats.total}<span>repos</span></div><div className="stat-label">Starred projects tracked in this observatory</div></div>
            <div className="stat"><div className="stat-value">{stats.runnable}<span>live</span></div><div className="stat-label">Projects with runnable local/web demo paths</div></div>
            <div className="stat"><div className="stat-value">{stats.domains}<span>domains</span></div><div className="stat-label">Embedded, systems, research, products, health, ML</div></div>
            <div className="stat"><div className="stat-value">{stats.withLicense}<span>licensed</span></div><div className="stat-label">Repos with a declared license; others show a warning</div></div>
          </div>
        </section>

        <section className="controls" aria-label="Filters">
          <div className="controls-row">
            <div className="field">
              <label htmlFor="q">Search projects</label>
              <input id="q" className="input" placeholder="Search by name, stack, use case, domain... (/)" value={q} onChange={e => setQ(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="domain">Domain</label>
              <select id="domain" className="input" value={domain} onChange={e => setDomain(e.target.value)}>
                <option value="all">All domains</option>
                {allDomains.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="lang">Language</label>
              <select id="lang" className="input" value={lang} onChange={e => setLang(e.target.value)}>
                <option value="all">All languages</option>
                {allLanguages.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="demo">Demo</label>
              <select id="demo" className="input" value={demo} onChange={e => setDemo(e.target.value)}>
                <option value="all">All demos</option>
                <option value="runnable">Runnable</option>
                <option value="preview">Preview/docs</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="sort">Sort</label>
              <select id="sort" className="input" value={sort} onChange={e => setSort(e.target.value as Sort)}>
                <option value="featured">Featured</option>
                <option value="updated">Recently updated</option>
                <option value="stars">Stars</option>
                <option value="name">Name</option>
              </select>
            </div>
            <div className="field">
              <label>View</label>
              <div className="view-toggle" role="tablist" aria-label="View mode">
                {(['observatory','grid','timeline','table'] as View[]).map(v => (
                  <button key={v} role="tab" aria-selected={view===v} className={view===v?'active':''} onClick={() => setView(v)}>{v}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="meta-line">
            <span className="count">Showing <strong>{filtered.length}</strong> of {projects.length} projects</span>
            <span>Synced from GitHub stars · {new Date(githubMeta.generatedAt).toLocaleString()} · new stars auto-added on sync</span>
          </div>
        </section>
        {view === 'observatory' && (
          <section id="observatory" className="observatory" aria-label="Observatory map">
            <div className="map-panel">
              <div className="map-head">
                <div>
                  <p className="panel-title"><strong>Constellation map</strong> / click a node to inspect</p>
                </div>
                <div className="map-legend">
                  {allDomains.map(d => <span key={d} className="legend-item"><span className="dot" style={{color:colorFor(d), background:colorFor(d)}}></span>{d}</span>)}
                </div>
              </div>
              <ObservatoryMap projects={filtered.length ? filtered : projects} active={active} onSelect={open} />
            </div>
            <div className="focus-panel">
              {active ? <Focus project={active} onOpen={() => open(active)} /> : <Focus project={(filtered[0] || projects[0])} onOpen={() => open(filtered[0] || projects[0])} />}
            </div>
          </section>
        )}

        <section id="projects" aria-label="Project catalog">
          <div className="section-head">
            <div>
              <h2>Project catalog</h2>
              <p>Every starred repository, with scope, use cases, demo preview, and contribution path.</p>
            </div>
          </div>

          {filtered.length === 0 ? <div className="empty"><strong>No projects match.</strong> Try clearing a filter or search term.</div> : null}

          {view === 'grid' && (
            <div className="grid">
              {filtered.map(p => <ProjectCard key={p.slug} project={p} active={active?.slug === p.slug} onOpen={open} />)}
            </div>
          )}

          {view === 'table' && (
            <div className="table-wrap" id="index">
              <table>
                <thead><tr><th>Project</th><th>Domain</th><th>Stack</th><th>Demo</th><th>Updated</th><th>Links</th></tr></thead>
                <tbody>
                  {filtered.map(p => (
                    <tr key={p.slug} onClick={() => open(p)} style={{cursor:'pointer'}}>
                      <td><span className="name">{p.title}</span><span className="sub">{p.tagline}</span></td>
                      <td><span className="badge" style={{borderColor: colorFor(p.domain)+'55', color: colorFor(p.domain)}}>{p.domain}</span></td>
                      <td><span className="sub">{p.language}{p.license ? ` · ${p.license}` : ' · No license'}</span></td>
                      <td><span className="sub">{p.demo.label}</span></td>
                      <td className="mono" style={{whiteSpace:'nowrap'}}>{p.updatedLabel}</td>
                      <td><a className="table-link" href={p.htmlUrl} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()}>GitHub ↗</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {view === 'timeline' && (
            <div className="timeline" id="timeline">
              {[...filtered].sort((a,b)=>+new Date(b.pushedAt)-+new Date(a.pushedAt)).map(p => (
                <article className="timeline-item" key={p.slug}>
                  <div className="time">{p.updatedLabel}</div>
                  <div>
                    <h3 className="timeline-title"><a href={p.htmlUrl} target="_blank" rel="noreferrer">{p.title}</a></h3>
                    <p className="timeline-desc">{p.tagline}</p>
                    <div className="tag-row" style={{marginTop:10}}>
                      <span className="tag">{p.domain}</span><span className="tag">{p.language}</span><span className="tag">{p.demo.label}</span>
                      <button className="small-btn" onClick={() => open(p)}>Open details</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {view === 'observatory' && (
            <div className="grid">
              {filtered.map(p => <ProjectCard key={p.slug} project={p} active={active?.slug === p.slug} onOpen={open} />)}
            </div>
          )}
        </section>

        <section id="consoles" className="consoles-band" aria-label="Local repository consoles">
          <div className="section-head" style={{marginTop:0}}>
            <div>
              <div className="eyebrow">Read-only developer consoles</div>
              <h2>Run a project console locally</h2>
              <p>Each repository ships a Dockerized FastAPI backend plus a static dashboard for browsing docs and files. Local only — nothing is deployed.</p>
            </div>
            <span className="pill"><strong>{consoles.length}</strong> consoles</span>
          </div>
          <div className="console-grid">
            {consoles.map((c) => {
              const command = `cd ${c.repo} && docker compose -f gui/docker-compose.yml up --build -d`;
              return (
                <article className="console-card" key={c.repo}>
                  <div className="console-head">
                    <div>
                      <h3 className="console-title">{c.name}</h3>
                      <div className="console-stack">{c.stack}</div>
                    </div>
                    <a className="console-port" href={`http://127.0.0.1:${c.port}`} target="_blank" rel="noreferrer">:{c.port}</a>
                  </div>
                  <div className="copy-row">
                    <div className="cmd">{command}</div>
                    <button className="small-btn" onClick={() => copy(command, `console-${c.repo}`)}>{copied === `console-${c.repo}` ? 'Copied' : 'Copy'}</button>
                  </div>
                  <p className="console-note">Read-only mount · path-traversal protected · smoke tests via <span className="mono">--profile test</span></p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="contribute" className="contribute-band" aria-label="Contribute">
          <div>
            <div className="eyebrow">Open for contribution</div>
            <h2>Pick a project. Build something real.</h2>
            <p>
              Every repository card includes scope, use cases, a demo command, and direct GitHub links. New starred repos are auto-added during sync,
              with a generated preview GIF until curated. For safety-sensitive projects, use synthetic data and follow the repository notices.
            </p>
            <div className="hero-actions" style={{marginTop:18}}>
              <a className="btn btn-primary" href="https://github.com/Gladson-K" target="_blank" rel="noreferrer">GitHub profile ↗</a>
              <a className="btn" href="https://github.com/Gladson-K/gladson-k.github.io" target="_blank" rel="noreferrer">Portfolio source ↗</a>
            </div>
          </div>
          <div className="steps">
            <div className="step"><span className="step-n">01</span><div className="step-text"><strong>Choose a repo.</strong> Use search, domain filters, or the constellation to find a project that matches your stack.</div></div>
            <div className="step"><span className="step-n">02</span><div className="step-text"><strong>Run the demo.</strong> Copy the Docker/local command from the project details. Use only synthetic/demo data.</div></div>
            <div className="step"><span className="step-n">03</span><div className="step-text"><strong>Fork and branch.</strong> Check issues and the repo README/CONTRIBUTING guide before making changes.</div></div>
            <div className="step"><span className="step-n">04</span><div className="step-text"><strong>Open a PR.</strong> Include what changed, how you tested it, and any safety/privacy impact.</div></div>
          </div>
        </section>

        <footer className="footer">
          <div>
            <div>© {new Date().getFullYear()} Gladson K. · Built as a static GitHub Pages observatory.</div>
            <div style={{marginTop:6}}>Data: GitHub starred repositories API + curated project metadata. Safety-sensitive demos use synthetic data only.</div>
          </div>
          <div className="footer-links">
            <a href="https://github.com/Gladson-K" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://github.com/Gladson-K/gladson-k.github.io" target="_blank" rel="noreferrer">Source</a>
            <a href="#/" onClick={(e)=>{e.preventDefault(); window.scrollTo({top:0,behavior:'smooth'});}}>Top</a>
          </div>
        </footer>
      </main>

      {active && <ProjectModal project={active} onClose={close} onCopy={copy} copied={copied} />}
    </>
  );
}

function ObservatoryMap({ projects: list, active, onSelect }: { projects: Project[]; active: Project | null; onSelect: (p: Project) => void }) {
  const W = 1200, H = 620, cx = 600, cy = 310;
  const byDomain = new Map<string, Project[]>();
  for (const p of list) { const arr = byDomain.get(p.domain) || []; arr.push(p); byDomain.set(p.domain, arr); }
  const domainEntries = Array.from(byDomain.entries());
  const domainAngles = new Map<string, number>();
  domainEntries.forEach(([d], i) => domainAngles.set(d, (i / Math.max(domainEntries.length, 1)) * Math.PI * 2 - Math.PI / 2));

  const nodes = list.map((p) => {
    const dAngle = domainAngles.get(p.domain) ?? 0;
    const group = byDomain.get(p.domain) || [p];
    const idx = group.indexOf(p);
    const spread = Math.min(0.7, group.length * 0.16);
    const offset = group.length === 1 ? 0 : (idx - (group.length - 1) / 2) * (spread / Math.max(group.length - 1, 1));
    const angle = dAngle + offset;
    const ring = 150 + (idx % 3) * 68;
    const r = Math.max(8, Math.min(16, 8 + p.stars * 2 + (p.featured ? 4 : 0)));
    return { p, x: cx + Math.cos(angle) * ring, y: cy + Math.sin(angle) * ring * 0.72, r, color: colorFor(p.domain) };
  });

  const links: Array<{x1:number;y1:number;x2:number;y2:number}> = [];
  for (let i=0;i<nodes.length;i++) {
    for (let j=i+1;j<nodes.length;j++) {
      const a=nodes[i], b=nodes[j];
      const sameDomain = a.p.domain === b.p.domain;
      const sameLang = a.p.language && a.p.language === b.p.language;
      if (sameDomain || sameLang) links.push({x1:a.x,y1:a.y,x2:b.x,y2:b.y});
    }
  }

  return (
    <div className="map-canvas">
      <svg className="map-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Project constellation map">
        <defs>
          <radialGradient id="coreGlow"><stop offset="0%" stopColor="#f0b46c" stopOpacity="0.9"/><stop offset="100%" stopColor="#f0b46c" stopOpacity="0"/></radialGradient>
          <filter id="glow"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <ellipse className="orbit" cx={cx} cy={cy} rx="180" ry="130" />
        <ellipse className="orbit" cx={cx} cy={cy} rx="300" ry="215" />
        <ellipse className="orbit" cx={cx} cy={cy} rx="430" ry="290" />
        {domainEntries.map(([d]) => {
          const a = domainAngles.get(d) ?? 0;
          const x = cx + Math.cos(a) * 470;
          const y = cy + Math.sin(a) * 320 * 0.72;
          return <text key={d} className="orbit-label" x={x} y={y} textAnchor="middle">{d.replace(' & ', ' / ')}</text>;
        })}
        {links.map((l, i) => <line key={i} className="link-line" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}
        <circle cx={cx} cy={cy} r="42" fill="url(#coreGlow)" opacity="0.35" />
        <circle cx={cx} cy={cy} r="7" fill="#f0b46c" filter="url(#glow)" />
        <circle cx={cx} cy={cy} r="18" fill="none" stroke="#f0b46c" strokeOpacity="0.35" />
        <text x={cx} y={cy+34} textAnchor="middle" fill="#9aa9ab" fontSize="10" fontFamily="IBM Plex Mono, monospace">GLADSON K.</text>
        {nodes.map(({p,x,y,r,color}) => {
          const isActive = active?.slug === p.slug;
          return (
            <g key={p.slug} className={`node ${isActive ? 'active' : ''}`} transform={`translate(${x},${y})`} onClick={() => onSelect(p)} onKeyDown={(e) => { if (e.key==='Enter' || e.key===' ') { e.preventDefault(); onSelect(p); } }} tabIndex={0} role="button" aria-label={`Open ${p.title}`}>
              {isActive && <circle className="pulse" r={r + 10} style={{color}} />}
              <circle className="core" r={r} fill={color} fillOpacity={isActive ? 0.28 : 0.16} stroke={color} />
              {p.featured && <circle className="ring" r={r + 4} />}
              <circle r={Math.max(2.5, r*0.28)} fill={color} />
              <text x={r + 8} y={4}>{p.title.length > 22 ? p.title.slice(0, 20) + '…' : p.title}</text>
            </g>
          );
        })}
      </svg>
      <div className="map-note">Tip: press <span className="mono">/</span> to search · click a node or card · <span className="mono">Esc</span> closes details</div>
    </div>
  );
}

function Focus({ project: p, onOpen }: { project: Project; onOpen: () => void }) {
  const demo = badgeForDemo(p);
  const safety = safetyBadge(p);
  return (
    <>
      <div className="focus-kicker">Selected project</div>
      <h2 className="focus-title">{p.title}</h2>
      <p className="focus-tagline">{p.tagline}</p>
      <div className="badges">
        <span className="badge teal">{p.domain}</span>
        <span className={demo.cls}>{demo.text}</span>
        <span className="badge">{p.language}</span>
        {p.license ? <span className="badge">{p.license}</span> : <span className="badge rose">No license</span>}
        {safety && <span className={safety.cls}>{safety.text}</span>}
      </div>
      <img className="focus-gif" src={p.gif} alt={`${p.title} demo preview`} loading="lazy" />
      <div className="focus-section">
        <h3>Scope</h3>
        <ul className="focus-list">{p.scope.slice(0,3).map((s,i)=><li key={i}>{s}</li>)}</ul>
      </div>
      <div className="focus-section">
        <h3>Run / demo</h3>
        <div className="cmd">{p.demo.command}</div>
      </div>
      <div className="focus-actions">
        <button className="btn btn-primary" onClick={onOpen}>Open full details</button>
        <a className="btn" href={p.htmlUrl} target="_blank" rel="noreferrer">GitHub ↗</a>
      </div>
    </>
  );
}

function ProjectCard({ project: p, active, onOpen }: { project: Project; active: boolean; onOpen: (p: Project) => void }) {
  const demo = badgeForDemo(p);
  const safety = safetyBadge(p);
  return (
    <article className={`card ${active ? 'active' : ''}`} onClick={() => onOpen(p)} onKeyDown={(e)=>{if(e.key==='Enter') onOpen(p);}} tabIndex={0} role="button" aria-label={`Open ${p.title} details`}>
      <div className="card-media">
        <img src={p.gif} alt={`${p.title} preview`} loading="lazy" />
        <span className={`badge media-badge ${demo.cls.includes('teal')?'teal':demo.cls.includes('amber')?'amber':''}`}>{demo.text}</span>
      </div>
      <div className="card-body">
        <div>
          <div className="card-domain" style={{color:colorFor(p.domain)}}>{p.domain}</div>
          <div className="card-top">
            <h3 className="card-title">{p.title}</h3>
          </div>
        </div>
        <p className="card-tagline">{p.tagline}</p>
        <div className="tag-row">
          <span className="tag">{p.language}</span>
          {p.stack.slice(0,3).filter(s => s !== p.language).map(s => <span key={s} className="tag">{s}</span>)}
          {safety && <span className={safety.cls}>{safety.text}</span>}
        </div>
        <div className="card-foot">
          <div className="metric-row">
            <span className="metric">★ {p.stars}</span>
            <span className="metric">⑂ {p.forks}</span>
            <span className="metric">{p.openIssues} issues</span>
          </div>
          <span>{p.updatedLabel}</span>
        </div>
      </div>
    </article>
  );
}

function ProjectModal({ project: p, onClose, onCopy, copied }: { project: Project; onClose: () => void; onCopy: (t: string, k: string) => void; copied: string }) {
  const demo = badgeForDemo(p);
  const safety = safetyBadge(p);
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={p.title} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-head">
          <div>
            <div className="badges" style={{marginBottom:10}}>
              <span className="badge teal">{p.domain}</span>
              <span className={demo.cls}>{demo.text}</span>
              {p.license ? <span className="badge">{p.license}</span> : <span className="badge rose">No license file</span>}
              {p.fork && <span className="badge">Fork</span>}
              {safety && <span className={safety.cls}>{safety.text}</span>}
            </div>
            <h2 className="modal-title">{p.title}</h2>
            <p className="modal-sub">{p.tagline}</p>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="modal-body">
          <div className="modal-media">
            <img src={p.gif} alt={`${p.title} demo preview`} />
            <div className="notice" style={{marginTop:14}}>
              <strong>Demo note:</strong> {p.demo.note}
            </div>
            <div className="detail-block">
              <h3>Run locally</h3>
              <div className="copy-row">
                <div className="cmd">{p.demo.command}</div>
                <button className="small-btn" onClick={() => onCopy(p.demo.command, 'cmd')}>{copied==='cmd' ? 'Copied' : 'Copy'}</button>
              </div>
            </div>
            <div className="detail-block">
              <h3>Contribution path</h3>
              <div className="cmd">{`git clone ${p.htmlUrl}.git\ncd ${p.name}\n# create a branch, make changes, run tests, then open a PR`}</div>
              <div className="modal-actions">
                <a className="btn btn-primary" href={p.htmlUrl} target="_blank" rel="noreferrer">Repository ↗</a>
                <a className="btn" href={`${p.htmlUrl}/issues`} target="_blank" rel="noreferrer">Issues ↗</a>
                <a className="btn" href={`${p.htmlUrl}/fork`} target="_blank" rel="noreferrer">Fork ↗</a>
                <a className="btn btn-amber" href={`${p.htmlUrl}/pulls`} target="_blank" rel="noreferrer">Pull requests ↗</a>
              </div>
            </div>
          </div>
          <div>
            <div className="detail-block">
              <h3>Scope</h3>
              <ul className="detail-list">{p.scope.map((s,i)=><li key={i}>{s}</li>)}</ul>
            </div>
            <div className="detail-block">
              <h3>Use cases</h3>
              <ul className="detail-list">{p.useCases.map((s,i)=><li key={i}>{s}</li>)}</ul>
            </div>
            <div className="detail-block">
              <h3>Project details</h3>
              <div className="kv">
                <div className="k">Repository</div><div className="v"><a href={p.htmlUrl} target="_blank" rel="noreferrer">{p.fullName || p.repo}</a></div>
                <div className="k">Domain</div><div className="v">{p.domain}</div>
                <div className="k">Stack</div><div className="v">{p.stack.join(' · ')}</div>
                <div className="k">Language</div><div className="v">{p.language || '—'}</div>
                <div className="k">License</div><div className="v">{p.license || 'No license file detected'}</div>
                <div className="k">Updated</div><div className="v">{p.updatedLabel}</div>
                <div className="k">Signals</div><div className="v">★ {p.stars} · ⑂ {p.forks} · {p.openIssues} open issues</div>
                <div className="k">Safety</div><div className="v">{p.safetyTier}{p.safetyTier !== 'standard' ? ' — use synthetic/demo data only and follow repo notices.' : ''}</div>
              </div>
            </div>
            <div className="detail-block">
              <h3>Contribute safely</h3>
              <p>
                Read the repository README before running demos. Use only synthetic or public demo data. Do not commit secrets, private keys, personal data,
                or health data. For safety/health-related projects, treat outputs as advisory and non-clinical.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
