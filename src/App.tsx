import { useEffect, useMemo, useState } from 'react';
import { projects, githubMeta, domains as allDomains, languages as allLanguages, formatDateLabel } from './lib/projects';
import consolesData from './data/consoles.json';
import type { Project } from './lib/types';

type View = 'overview' | 'grid' | 'timeline' | 'table';
type Sort = 'featured' | 'updated' | 'name';
type Console = { repo: string; name: string; port: number; stack: string; command?: string };

const consoles = consolesData as Console[];
const CONTACT_EMAIL = 'gladson1414@gmail.com';
const REVIEW_SUBJECT = 'Product review request';
const REVIEW_BODY = `Hi Gladson,

I'd like a focused product review.

Product:
Target audience:
Current stage:
Biggest technical or product risk:
Decision I need help with:
Demo / source link:

Thanks,
[Name]`;
const REVIEW_MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(REVIEW_SUBJECT)}&body=${encodeURIComponent(REVIEW_BODY)}`;

const DOMAIN_COLORS: Record<string, string> = {
  'Embedded & Edge': 'var(--domain-embedded)',
  'Engineering Systems': 'var(--domain-systems)',
  'Research & Simulation': 'var(--domain-research)',
  'Products & Interaction': 'var(--domain-products)',
  'Health & Bioscience': 'var(--domain-health)',
  'Software & ML': 'var(--domain-software)',
};
const VIEW_LABELS: Record<View, string> = { overview: 'Map', grid: 'Cards', timeline: 'Updates', table: 'Index' };
const colorFor = (d: string) => DOMAIN_COLORS[d] || 'var(--domain-embedded)';
const commitDate = (p: Project) => p.latestCommit?.committedAt || p.pushedAt || p.updatedAt;
const commitMessage = (p: Project) => p.latestCommit?.message || 'Awaiting the next public update';
const commitMeta = (p: Project) => p.latestCommit ? `${p.latestCommit.shortSha} · ${formatDateLabel(p.latestCommit.committedAt)}` : p.updatedLabel;

function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('theme') as 'dark' | 'light') || 'dark');
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme); }, [theme]);
  return { theme, toggle: () => setTheme(t => t === 'dark' ? 'light' : 'dark') };
}

function useVisitCounter() {
  const [visits] = useState(() => {
    try {
      const totalKey = 'gk-profile-visits';
      const sessionKey = 'gk-profile-session';
      let total = Number(localStorage.getItem(totalKey) || '0') || 0;
      if (!sessionStorage.getItem(sessionKey)) {
        total += 1;
        localStorage.setItem(totalKey, String(total));
        sessionStorage.setItem(sessionKey, '1');
      }
      return Math.max(total, 1);
    } catch {
      return 1;
    }
  });
  return visits;
}

function badgeForDemo(p: Project) {
  if (p.demo.type === 'none') return { text: 'Preview', cls: 'badge' };
  if (p.demo.type === 'docs') return { text: 'Docs / sim', cls: 'badge amber' };
  return { text: 'Demo ready', cls: 'badge teal' };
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
  const visits = useVisitCounter();
  const [view, setView] = useState<View>('overview');
  const [q, setQ] = useState('');
  const [domain, setDomain] = useState('all');
  const [lang, setLang] = useState('all');
  const [demo, setDemo] = useState('all');
  const [sort, setSort] = useState<Sort>('featured');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [active, setActive] = useState<Project | null>(null);
  const [copied, setCopied] = useState('');
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const apply = () => {
      const m = window.location.hash.match(/^#\/(?:project|repo)\/([a-z0-9-]+)/);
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
      if (e.key === 'Escape') {
        setActive(null);
        if (window.location.hash.startsWith('#/project/') || window.location.hash.startsWith('#/repo/')) window.location.hash = '#/';
      }
      if ((e.key === '/' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) && !active) {
        const el = document.getElementById('q') as HTMLInputElement | null;
        if (el && document.activeElement !== el) {
          e.preventDefault();
          el.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const filtered = useMemo(() => {
    let list = projects.filter(p => {
      if (featuredOnly && !p.featured) return false;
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
      if (sort === 'updated') return +new Date(commitDate(b)) - +new Date(commitDate(a));
      const af = a.featured ? 1 : 0, bf = b.featured ? 1 : 0;
      if (af !== bf) return bf - af;
      return +new Date(commitDate(b)) - +new Date(commitDate(a));
    });
    return list;
  }, [q, domain, lang, demo, sort, featuredOnly]);

  const demoReadyCount = useMemo(() => projects.filter(p => p.demo.type !== 'none').length, []);
  const latestShip = useMemo(() => [...projects].sort((a,b) => +new Date(commitDate(b)) - +new Date(commitDate(a)))[0], []);
  const resetFilters = () => { setQ(''); setDomain('all'); setLang('all'); setDemo('all'); setSort('featured'); setFeaturedOnly(false); };
  const open = (p: Project) => { setActive(p); window.location.hash = `#/project/${p.slug}`; };
  const close = () => { setActive(null); if (window.location.hash.startsWith('#/project/') || window.location.hash.startsWith('#/repo/')) window.location.hash = '#/'; };
  const copy = async (text: string, key: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(''), 1400); } catch { setCopied(''); }
  };

  return (
    <>
      <a className="skip-link" href="#work">Skip to selected work</a>
      <header className="topbar">
        <div className="shell topbar-inner">
          <a className="brand" href="#/" onClick={(e) => { e.preventDefault(); close(); window.scrollTo({top:0,behavior:'smooth'}); }}>
            <span className="brand-mark">GLADSON K.</span>
            <span className="brand-sub">product portfolio</span>
          </a>
          <nav className="nav" aria-label="Primary">
            <a href="#overview" className={view==='overview'?'active':''} onClick={() => setView('overview')}>Overview</a>
            <a href="#work" className={view==='grid'?'active':''} onClick={() => setView('grid')}>Work</a>
            <a href="#updates" className={view==='timeline'?'active':''} onClick={() => setView('timeline')}>Updates</a>
            <a href="#index" className={view==='table'?'active':''} onClick={() => setView('table')}>Index</a>
            <a href="#demos" onClick={(e) => { e.preventDefault(); document.getElementById('demos')?.scrollIntoView({behavior:'smooth'}); }}>Demos</a>
            <a href="#review" onClick={(e) => { e.preventDefault(); document.getElementById('review')?.scrollIntoView({behavior:'smooth'}); }}>Review</a>
            <a href="https://github.com/Gladson-K" target="_blank" rel="noreferrer">GitHub ↗</a>
          </nav>
          <div className="top-actions">
            <button className="ghost-btn" onClick={toggle} aria-label="Toggle theme" title="Toggle theme">{theme === 'dark' ? '☀ Light' : '☾ Dark'}</button>
            <span className="pill" title="Stored only in this browser; no third-party analytics.">Profile visits <strong>{visits}</strong></span>
          </div>
        </div>
      </header>

      <main id="main" className="shell">
        <section className="hero">
          <div>
            <div className="eyebrow">Product engineering portfolio</div>
            <h1>Build. Measure. <span className="accent">Ship.</span></h1>
            <p className="hero-lead">
              I turn complex engineering ideas into useful products — from embedded systems and signal research to
              edge-AI tooling. This page is built for teams that value working demos, clear evidence, and a practical
              next step.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#overview" onClick={() => { setView('overview'); document.getElementById('overview')?.scrollIntoView({behavior:'smooth'}); }}>Explore selected work</a>
              <a className="btn btn-amber" href="#review" onClick={(e) => { e.preventDefault(); document.getElementById('review')?.scrollIntoView({behavior:'smooth'}); }}>Request a review</a>
              <a className="btn" href="https://github.com/Gladson-K" target="_blank" rel="noreferrer">GitHub profile ↗</a>
            </div>
          </div>
          <div className="hero-stats" aria-label="Portfolio highlights">
            <div className="stat"><div className="stat-value">{demoReadyCount}<span>ready</span></div><div className="stat-label">Projects with a runnable demo, local app, or live preview path.</div></div>
            <div className="stat"><div className="stat-value">Edge</div><div className="stat-label">Quantization, deployment analysis, and hardware-aware tooling.</div></div>
            <div className="stat stat-clickable" role="button" tabIndex={0} onClick={() => latestShip && open(latestShip)} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && latestShip) { e.preventDefault(); open(latestShip); } }}>
              <div className="stat-value">Latest</div>
              <div className="stat-label">{latestShip ? <><strong>{latestShip.title}</strong> · {commitMeta(latestShip)}</> : 'Latest public change across the portfolio.'}</div>
            </div>
            <div className="stat"><div className="stat-value">{visits}<span>visits</span></div><div className="stat-label">Profile visits counted locally in this browser.</div></div>
          </div>
        </section>

        <section className="audience-band" aria-label="Who this portfolio is for">
          <div className="audience-intro">
            <div className="eyebrow">Built for</div>
            <h2>Teams that need working evidence, not just slides.</h2>
          </div>
          <div className="audience-grid">
            <article className="audience-card"><h3>Engineering teams</h3><p>Embedded systems, firmware, product architecture, and edge deployment reviews.</p></article>
            <article className="audience-card"><h3>Research teams</h3><p>Signal-processing prototypes, model studies, and reproducible experiment tooling.</p></article>
            <article className="audience-card"><h3>Product &amp; ML teams</h3><p>Quantization analysis, model readiness, technical due diligence, and release planning.</p></article>
            <article className="audience-card"><h3>Hiring managers</h3><p>Fast project context, source links, demos, and the latest public change for each project.</p></article>
          </div>
        </section>

        <section className="controls" aria-label="Filters">
          <div className="controls-row">
            <div className="field">
              <label htmlFor="q">Search projects</label>
              <input id="q" className="input" placeholder="Search by name, stack, use case, focus... (/)" value={q} onChange={e => setQ(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="domain">Focus</label>
              <select id="domain" className="input" value={domain} onChange={e => setDomain(e.target.value)}>
                <option value="all">All focus areas</option>
                {allDomains.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="lang">Stack</label>
              <select id="lang" className="input" value={lang} onChange={e => setLang(e.target.value)}>
                <option value="all">All stacks</option>
                {allLanguages.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="demo">Demo</label>
              <select id="demo" className="input" value={demo} onChange={e => setDemo(e.target.value)}>
                <option value="all">All demos</option>
                <option value="runnable">Runnable locally</option>
                <option value="preview">Preview / docs</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="sort">Sort</label>
              <select id="sort" className="input" value={sort} onChange={e => setSort(e.target.value as Sort)}>
                <option value="featured">Featured</option>
                <option value="updated">Recently updated</option>
                <option value="name">Name</option>
              </select>
            </div>
            <div className="field">
              <label>View</label>
              <div className="view-toggle" role="tablist" aria-label="View mode">
                {(['overview','grid','timeline','table'] as View[]).map(v => (
                  <button key={v} role="tab" aria-selected={view===v} className={view===v?'active':''} onClick={() => setView(v)}>{VIEW_LABELS[v]}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="meta-line">
            <div className="meta-actions">
              <button className={`small-btn ${featuredOnly ? 'active' : ''}`} onClick={() => setFeaturedOnly(v => !v)} aria-pressed={featuredOnly}>{featuredOnly ? 'Featured only' : 'All projects'}</button>
              {(q || domain !== 'all' || lang !== 'all' || demo !== 'all' || featuredOnly || sort !== 'featured') && <button className="small-btn" onClick={resetFilters}>Clear filters</button>}
              <span className="meta-hint">Press <span className="mono">/</span> to search · <span className="mono">Esc</span> to close</span>
            </div>
            <span className="muted">Profile refreshed {formatDateLabel(githubMeta.generatedAt)}</span>
          </div>
          {(q || domain !== 'all' || lang !== 'all' || demo !== 'all' || featuredOnly) && (
            <div className="active-filters" aria-label="Active filters">
              {featuredOnly && <button className="filter-chip" onClick={() => setFeaturedOnly(false)}>Featured <span aria-hidden="true">×</span></button>}
              {q && <button className="filter-chip" onClick={() => setQ('')}>Search: {q} <span aria-hidden="true">×</span></button>}
              {domain !== 'all' && <button className="filter-chip" onClick={() => setDomain('all')}>{domain} <span aria-hidden="true">×</span></button>}
              {lang !== 'all' && <button className="filter-chip" onClick={() => setLang('all')}>{lang} <span aria-hidden="true">×</span></button>}
              {demo !== 'all' && <button className="filter-chip" onClick={() => setDemo('all')}>{demo === 'runnable' ? 'Runnable demos' : 'Preview / docs'} <span aria-hidden="true">×</span></button>}
            </div>
          )}
        </section>

        {view === 'overview' && (
          <section id="overview" className="observatory" aria-label="Project map">
            <div className="map-panel">
              <div className="map-head">
                <div>
                  <p className="panel-title"><strong>Project map</strong> / click a node to inspect</p>
                </div>
                <div className="map-legend">
                  {allDomains.map(d => <span key={d} className="legend-item"><span className="dot" style={{color:colorFor(d), background:colorFor(d)}}></span>{d}</span>)}
                </div>
              </div>
              <ProjectMap projects={filtered.length ? filtered : projects} active={active} onSelect={open} />
            </div>
            <div className="focus-panel">
              {active ? <Focus project={active} onOpen={() => open(active)} /> : <Focus project={(filtered[0] || projects[0])} onOpen={() => open(filtered[0] || projects[0])} />}
            </div>
          </section>
        )}

        <section id="work" aria-label="Selected work">
          <div className="section-head">
            <div>
              <h2>Selected work</h2>
              <p>Showing <strong>{filtered.length}</strong> of {projects.length} projects. Open a card for scope, use cases, demo, and the latest change.</p>
            </div>
            <div className="section-actions">
              <span className="muted small">{demoReadyCount} runnable demo paths</span>
            </div>
          </div>

          {filtered.length === 0 ? <div className="empty"><strong>No projects match.</strong> <button className="inline-link" onClick={resetFilters}>Clear filters</button></div> : null}

          {view === 'grid' && (
            <div className="grid">
              {filtered.map(p => <ProjectCard key={p.slug} project={p} active={active?.slug === p.slug} onOpen={open} />)}
            </div>
          )}

          {view === 'table' && (
            <div className="table-wrap" id="index">
              <table>
                <thead><tr><th>Project</th><th>Focus</th><th>Stack</th><th>Demo</th><th>Latest change</th><th>Source</th></tr></thead>
                <tbody>
                  {filtered.map(p => (
                    <tr key={p.slug} onClick={() => open(p)} style={{cursor:'pointer'}}>
                      <td><span className="name">{p.title}</span><span className="sub">{p.tagline}</span></td>
                      <td><span className="badge" style={{borderColor:`color-mix(in srgb, ${colorFor(p.domain)} 35%, transparent)`, color: colorFor(p.domain)}}>{p.domain}</span></td>
                      <td><span className="sub">{p.language}{p.license ? ` · ${p.license}` : ' · No license'}</span></td>
                      <td><span className="sub">{p.demo.label}</span></td>
                      <td><span className="sub">{commitMessage(p)}</span><span className="sub mono">{commitMeta(p)}</span></td>
                      <td><a className="table-link" href={p.htmlUrl} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()}>Source ↗</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {view === 'timeline' && (
            <div className="timeline" id="updates">
              {[...filtered].sort((a,b)=>+new Date(commitDate(b))-+new Date(commitDate(a))).map(p => (
                <article className="timeline-item" key={p.slug}>
                  <div className="time">{formatDateLabel(commitDate(p))}</div>
                  <div>
                    <h3 className="timeline-title"><a href={p.htmlUrl} target="_blank" rel="noreferrer">{p.title}</a></h3>
                    <p className="timeline-desc"><strong>Latest:</strong> {commitMessage(p)}</p>
                    <p className="timeline-desc timeline-sub">{p.tagline}</p>
                    <div className="tag-row" style={{marginTop:10}}>
                      <span className="tag">{p.domain}</span><span className="tag">{p.language}</span><span className="tag">{p.demo.label}</span>
                      <button className="small-btn" onClick={() => open(p)}>View project</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {view === 'overview' && (
            <div className="grid">
              {filtered.map(p => <ProjectCard key={p.slug} project={p} active={active?.slug === p.slug} onOpen={open} />)}
            </div>
          )}
        </section>

        <section id="demos" className="consoles-band" aria-label="Local demos">
          <div className="section-head" style={{marginTop:0}}>
            <div>
              <div className="eyebrow">Local demos</div>
              <h2>Run a demo on your machine</h2>
              <p>Each demo runs locally with a read-only project mount. Nothing is executed remotely, and the demos are intended for synthetic or public data only.</p>
            </div>
          </div>
          <div className="console-grid">
            {consoles.map((c) => {
              const command = c.command || `cd ${c.repo} && docker compose -f gui/docker-compose.yml up --build -d`;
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
                  <p className="console-note">Read-only mount · path-traversal protected · smoke tests included.</p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="review" className="review-band" aria-label="Request a product review">
          <div className="review-copy">
            <div className="eyebrow">Product review</div>
            <h2>Want a second pair of eyes?</h2>
            <p>
              I review products for clarity, technical risk, edge readiness, and release evidence. Send a short brief
              with the product, audience, stage, and the decision you need to make.
            </p>
            <div className="hero-actions" style={{marginTop:18}}>
              <a className="btn btn-primary" href={REVIEW_MAILTO}>Email a review request</a>
              <button className="btn" onClick={() => copy(REVIEW_BODY, 'review-email')}>{copied === 'review-email' ? 'Copied' : 'Copy email draft'}</button>
            </div>
          </div>
          <div className="email-card">
            <div className="email-card-head"><span>Suggested email</span><span className="mono">{CONTACT_EMAIL}</span></div>
            <pre className="email-body">{REVIEW_BODY}</pre>
          </div>
        </section>

        <section id="contribute" className="contribute-band" aria-label="Work together">
          <div>
            <div className="eyebrow">Work together</div>
            <h2>Pick a project. Build something real.</h2>
            <p>
              Each project includes a clear scope, use cases, demo path, latest public change, and source links.
              For safety-sensitive work, use synthetic data and follow the project notices.
            </p>
            <div className="hero-actions" style={{marginTop:18}}>
              <a className="btn btn-primary" href="https://github.com/Gladson-K" target="_blank" rel="noreferrer">GitHub profile ↗</a>
              <a className="btn" href="https://github.com/Gladson-K/gladson-k.github.io" target="_blank" rel="noreferrer">Portfolio source ↗</a>
            </div>
          </div>
          <div className="steps">
            <div className="step"><span className="step-n">01</span><div className="step-text"><strong>Choose a project.</strong> Use search, focus filters, or the project map to find work that matches your stack.</div></div>
            <div className="step"><span className="step-n">02</span><div className="step-text"><strong>Run the demo.</strong> Copy the local command from the project details. Use only synthetic or public data.</div></div>
            <div className="step"><span className="step-n">03</span><div className="step-text"><strong>Review the latest change.</strong> Check the newest commit before suggesting or making an update.</div></div>
            <div className="step"><span className="step-n">04</span><div className="step-text"><strong>Open a pull request.</strong> Include what changed, how you tested it, and any safety or privacy impact.</div></div>
          </div>
        </section>

        <footer className="footer">
          <div>
            <div>© {new Date().getFullYear()} Gladson K. · Product portfolio built with React and Vite.</div>
            <div style={{marginTop:6}}>Project metadata comes from the public GitHub API and curated summaries. Profile visits stay in your browser. Safety-sensitive demos use synthetic data only.</div>
          </div>
          <div className="footer-links">
            <a href="https://github.com/Gladson-K" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://github.com/Gladson-K/gladson-k.github.io" target="_blank" rel="noreferrer">Source</a>
            <a href="#review" onClick={(e)=>{e.preventDefault(); document.getElementById('review')?.scrollIntoView({behavior:'smooth'});}}>Review</a>
            <a href="#/" onClick={(e)=>{e.preventDefault(); window.scrollTo({top:0,behavior:'smooth'});}}>Top</a>
          </div>
        </footer>
      </main>

      {active && <ProjectModal project={active} onClose={close} onCopy={copy} copied={copied} />}
      {showTop && <button className="back-top" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑ Top</button>}
    </>
  );
}

function ProjectMap({ projects: list, active, onSelect }: { projects: Project[]; active: Project | null; onSelect: (p: Project) => void }) {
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
    const r = Math.max(8, Math.min(16, 9 + (p.featured ? 4 : 0)));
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
      <svg className="map-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Project relationship map">
        <defs>
          <radialGradient id="coreGlow"><stop offset="0%" stopColor="var(--amber)" stopOpacity="0.9"/><stop offset="100%" stopColor="var(--amber)" stopOpacity="0"/></radialGradient>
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
        <circle cx={cx} cy={cy} r="7" fill="var(--amber)" filter="url(#glow)" />
        <circle cx={cx} cy={cy} r="18" fill="none" stroke="var(--amber)" strokeOpacity="0.35" />
        <text x={cx} y={cy+34} textAnchor="middle" className="map-center-label">GLADSON K.</text>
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
      <div className="commit-card">
        <span className="commit-dot" aria-hidden="true" />
        <div>
          <div className="commit-label">Latest change</div>
          <div className="commit-message">{commitMessage(p)}</div>
          <div className="commit-meta">{commitMeta(p)}</div>
        </div>
      </div>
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
        <a className="btn" href={p.htmlUrl} target="_blank" rel="noreferrer">Source ↗</a>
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
          <span className="commit-line" title={commitMessage(p)}><span className="commit-label">Latest</span> {commitMessage(p)}</span>
          <span className="commit-date">{p.latestCommit?.shortSha || p.updatedLabel}</span>
        </div>
      </div>
    </article>
  );
}

function ProjectModal({ project: p, onClose, onCopy, copied }: { project: Project; onClose: () => void; onCopy: (t: string, k: string) => void; copied: string }) {
  const demo = badgeForDemo(p);
  const safety = safetyBadge(p);
  const repoName = p.fullName.split('/')[1] || p.name;
  const pagesUrl = `https://${p.owner.toLowerCase()}.github.io/${repoName}/`;
  const packageUrl = `https://github.com/${p.fullName}/pkgs/container/${repoName.toLowerCase()}`;
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={p.title} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-head">
          <div>
            <div className="badges" style={{marginBottom:10}}>
              <span className="badge teal">{p.domain}</span>
              <span className={demo.cls}>{demo.text}</span>
              {p.license ? <span className="badge">{p.license}</span> : <span className="badge rose">No license file</span>}
              {p.fork && <span className="badge">Derived work</span>}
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
                <a className="btn btn-primary" href={p.htmlUrl} target="_blank" rel="noreferrer">Source ↗</a>
                <a className="btn" href={p.homepage || pagesUrl} target="_blank" rel="noreferrer">Project site ↗</a>
                <a className="btn" href={packageUrl} target="_blank" rel="noreferrer">Packages ↗</a>
                <a className="btn" href={`${p.htmlUrl}/issues`} target="_blank" rel="noreferrer">Discuss ↗</a>
                <a className="btn btn-amber" href={`${p.htmlUrl}/pulls`} target="_blank" rel="noreferrer">Contributions ↗</a>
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
                <div className="k">Source</div><div className="v"><a href={p.htmlUrl} target="_blank" rel="noreferrer">{p.fullName || p.repo}</a></div>
                <div className="k">Focus</div><div className="v">{p.domain}</div>
                <div className="k">Stack</div><div className="v">{p.stack.join(' · ')}</div>
                <div className="k">Language</div><div className="v">{p.language || '—'}</div>
                <div className="k">License</div><div className="v">{p.license || 'No license file detected'}</div>
                <div className="k">Latest change</div><div className="v">{p.latestCommit ? <a href={p.latestCommit.url} target="_blank" rel="noreferrer">{p.latestCommit.message}</a> : 'No commit data'}{p.latestCommit ? <div className="kv-sub">{p.latestCommit.shortSha} · {formatDateLabel(p.latestCommit.committedAt)} · {p.latestCommit.author}</div> : null}</div>
                <div className="k">Safety</div><div className="v">{p.safetyTier}{p.safetyTier !== 'standard' ? ' — use synthetic/demo data only and follow project notices.' : ''}</div>
              </div>
            </div>
            <div className="detail-block">
              <h3>Contribute safely</h3>
              <p>
                Read the project notes before running demos. Use only synthetic or public demo data. Do not commit secrets, private keys, personal data,
                or health data. For safety or health-related projects, treat outputs as advisory and non-clinical.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
