import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { formatDateLabel } from '../lib/projects';
import type { Project } from '../lib/types';

// One pulse per project, drawn in a 120x48 cell whose ends sit on the baseline so neighbours join up.
const WAVES: Record<string, string> = {
  'Embedded & Edge': 'M0 36H24V10H48V36H62V10H96V36H120',
  'Engineering Systems': 'M0 36H18L28 10H92L102 36H120',
  'Research & Simulation': 'M0 36H12C20 36 20 20 28 20S36 42 44 42S52 6 60 6S68 42 76 42S84 20 92 20S100 36 108 36H120',
  'Products & Interaction': 'M0 36H14L46 10V36L78 10V36L110 10V36H120',
  'Health & Bioscience': 'M0 36H30Q38 26 46 36H52L56 41L63 5L70 44L74 36H84Q94 22 104 36H120',
  'Software & ML': 'M0 36H20V28H38V19H56V10H78V19H90V28H102V36H120',
};
const FALLBACK = WAVES['Software & ML'];

const shippedAt = (p: Project) => p.latestCommit?.committedAt || p.pushedAt || p.updatedAt;
const time = (p: Project) => +new Date(shippedAt(p));

interface Props {
  projects: Project[];
  domain: string;
  onDomain: (domain: string) => void;
  onOpen: (p: Project) => void;
}

export function SignalBench({ projects, domain, onDomain, onOpen }: Props) {
  const [probe, setProbe] = useState<Project | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // On narrow screens the bench overflows, so start at the newest projects.
  useEffect(() => { if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth; }, []);

  const byAge = [...projects].sort((a, b) => time(a) - time(b));
  const newest = byAge[byAge.length - 1];
  const shown = probe || newest;

  const channels = new Map<string, Project[]>();
  for (const p of byAge) channels.set(p.domain, [...(channels.get(p.domain) || []), p]);
  const rows = [...channels].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  const widest = Math.max(1, ...rows.map(([, list]) => list.length));

  return (
    <section id="bench" className="bench" aria-label="Projects by focus area">
      <div className="bench-readout">
        <div className="bench-readout-main">
          <span className="bench-readout-title">{shown?.title}</span>
          <span className="bench-readout-text">{shown?.tagline}</span>
        </div>
        <span className="bench-readout-date">{probe && probe !== newest ? 'Updated' : 'Newest update'} {formatDateLabel(shown && shippedAt(shown))}</span>
      </div>
      <div ref={scroller} className="bench-scroll" tabIndex={0} role="group" aria-label="Project channels, oldest to newest">
        <div className="bench-screen" style={{ '--cells': widest } as CSSProperties} onMouseLeave={() => setProbe(null)}>
          {rows.map(([name, list]) => {
            const solo = domain === name;
            return (
              <div key={name} className={`channel ${domain !== 'all' && !solo ? 'muted-channel' : ''}`}>
                <button className="channel-label" aria-pressed={solo} onClick={() => onDomain(solo ? 'all' : name)}>
                  <span>{name}</span>
                  <small>{list.length} {list.length === 1 ? 'project' : 'projects'}</small>
                </button>
                <div className="trace">
                  <span className="trace-idle" aria-hidden="true" />
                  {list.map(p => (
                    <button
                      key={p.slug}
                      className="pulse"
                      aria-label={`Open ${p.title}, updated ${formatDateLabel(shippedAt(p))}`}
                      onMouseEnter={() => setProbe(p)}
                      onFocus={() => setProbe(p)}
                      onBlur={() => setProbe(null)}
                      onClick={() => onOpen(p)}
                    >
                      <svg viewBox="0 0 120 48" preserveAspectRatio="none" aria-hidden="true"><path d={WAVES[name] || FALLBACK} /></svg>
                      <span className="pulse-name">{p.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          <span className="sweep" aria-hidden="true" />
        </div>
      </div>
      <p className="bench-caption">Each pulse is a project, with the most recently updated on the right. Select a pulse to open it, or a channel name to filter the work below.</p>
    </section>
  );
}
