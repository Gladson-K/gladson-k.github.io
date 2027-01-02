import profile from '../data/profile.json';
import coding from '../data/coding.json';
import { formatDateLabel } from '../lib/projects';

type Certification = { name: string; issuer: string; issued?: string; url?: string; linkLabel?: string };
const certifications = profile.certifications as Certification[];
const { leetcode, codeforces } = coding as {
  leetcode: { solved: number; easy: number; medium: number; hard: number; activeDays: number; languages: string[]; topics: { name: string; solved: number }[]; updatedAt: string };
  codeforces: { rating: number | null; rank: string | null; solved: number; contests: number };
};
const linkFor = (label: string) => profile.links.find(l => l.label === label)?.url;

function codeforcesSummary() {
  if (codeforces.rating) return `Rated ${codeforces.rating}${codeforces.rank ? ` (${codeforces.rank})` : ''} after ${codeforces.contests} ${codeforces.contests === 1 ? 'contest' : 'contests'}.`;
  if (codeforces.solved) return `${codeforces.solved} ${codeforces.solved === 1 ? 'problem' : 'problems'} solved, not yet rated.`;
  return 'New account, no rated contests yet.';
}

function Entries({ items }: { items: { title: string; period: string; detail: string }[] }) {
  return (
    <ul className="entries">
      {items.map(item => (
        <li key={item.title}>
          <div className="entry-head"><strong>{item.title}</strong><span>{item.period}</span></div>
          <p>{item.detail}</p>
        </li>
      ))}
    </ul>
  );
}

export function TrackRecord() {
  const levels = [
    { name: 'Easy', solved: leetcode.easy },
    { name: 'Medium', solved: leetcode.medium },
    { name: 'Hard', solved: leetcode.hard },
  ];
  const most = Math.max(1, ...levels.map(l => l.solved));

  return (
    <section id="record" className="record" aria-label="Certifications and background">
      <div className="section-head">
        <div>
          <h2>Certifications and background</h2>
          <p>Taken from my <a href={profile.source} target="_blank" rel="noreferrer">LinkedIn profile</a>, last checked {formatDateLabel(profile.checkedAt)}.</p>
        </div>
      </div>
      <div className="record-grid">
        <div className="record-panel record-certs">
          <h3>Certifications</h3>
          <ul className="certs">
            {certifications.map(c => (
              <li key={c.name}>
                <span className="cert-date">{c.issued || ''}</span>
                <div><strong>{c.name}</strong><span>{c.issuer}</span></div>
                {c.url && <a href={c.url} target="_blank" rel="noreferrer" aria-label={`${c.linkLabel}: ${c.name}`}>{c.linkLabel} ↗</a>}
              </li>
            ))}
          </ul>
        </div>
        <div className="record-panel">
          <h3>Coding practice</h3>
          <div className="solved"><strong>{leetcode.solved}</strong><span>LeetCode problems solved in {leetcode.languages.join(', ')} over {leetcode.activeDays} active days</span></div>
          <dl className="levels">
            {levels.map(l => (
              <div key={l.name} title={`${l.name}: ${l.solved} solved`}>
                <dt>{l.name}</dt>
                <dd><span className="level-track"><span style={{ width: `${(l.solved / most) * 100}%` }} /></span><b>{l.solved}</b></dd>
              </div>
            ))}
          </dl>
          <p className="topics">Most practiced: {leetcode.topics.slice(0, 4).map(t => `${t.name} (${t.solved})`).join(', ')}.</p>
          <p className="topics">Codeforces: {codeforcesSummary()}</p>
          <div className="record-links">
            <a className="btn" href={linkFor('LeetCode')} target="_blank" rel="noreferrer">LeetCode ↗</a>
            <a className="btn" href={linkFor('Codeforces')} target="_blank" rel="noreferrer">Codeforces ↗</a>
          </div>
          <p className="stamp">Stats updated {formatDateLabel(leetcode.updatedAt)}</p>
        </div>
        <div className="record-panel"><h3>Work beyond the public repos</h3><Entries items={profile.otherWork} /></div>
        <div className="record-panel record-wide"><h3>Work, education and service</h3><Entries items={profile.background} /></div>
      </div>
    </section>
  );
}
