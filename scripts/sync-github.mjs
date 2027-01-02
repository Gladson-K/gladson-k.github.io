import fs from 'node:fs/promises';
import path from 'node:path';

const USER = process.env.GITHUB_USER || 'Gladson-K';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const ROOT = process.cwd();
const DATA_PATH = path.join(ROOT, 'src/data/github.json');
const CURATED_DIR = path.join(ROOT, 'src/content/projects');

const headers = {
  'Accept': 'application/vnd.github+json',
  'User-Agent': 'gladson-k-portfolio',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function fetchJSON(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status} ${res.statusText} for ${url}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function fetchAllStarred() {
  let page = 1;
  const items = [];
  while (true) {
    const batch = await fetchJSON(`https://api.github.com/users/${USER}/starred?per_page=100&page=${page}`);
    if (!Array.isArray(batch) || batch.length === 0) break;
    items.push(...batch);
    if (batch.length < 100) break;
    page += 1;
  }
  return items;
}

// Curated projects appear on the site even when they are not starred, so they need metadata too.
async function fetchUnstarredCurated(starred) {
  const known = new Set(starred.map(r => r.full_name.toLowerCase()));
  const files = (await fs.readdir(CURATED_DIR)).filter(f => f.endsWith('.json'));
  const extra = [];
  for (const file of files) {
    const { repo } = JSON.parse(await fs.readFile(path.join(CURATED_DIR, file), 'utf8'));
    if (known.has(repo.toLowerCase())) continue;
    try {
      const data = await fetchJSON(`https://api.github.com/repos/${repo}`);
      if (!data.private) extra.push(data);
    } catch (err) {
      console.warn(`Skipping curated repo ${repo}: ${err.message}`);
    }
  }
  return extra;
}

async function fetchLatestCommit(repo) {
  if (!repo.defaultBranch) return null;
  try {
    const commits = await fetchJSON(`https://api.github.com/repos/${repo.fullName}/commits?per_page=1&sha=${encodeURIComponent(repo.defaultBranch)}`);
    const commit = Array.isArray(commits) ? commits[0] : null;
    if (!commit) return null;
    return {
      sha: commit.sha,
      shortSha: commit.sha.slice(0, 7),
      message: (commit.commit?.message || '').split('\n')[0].slice(0, 180),
      committedAt: commit.commit?.committer?.date || commit.commit?.author?.date || '',
      author: commit.commit?.author?.name || commit.author?.login || '',
      url: commit.html_url || `${repo.htmlUrl}/commit/${commit.sha}`,
    };
  } catch (err) {
    console.warn(`Latest commit unavailable for ${repo.fullName}: ${err.message}`);
    return null;
  }
}

async function mapLimit(items, limit, fn) {
  const results = [];
  for (let i = 0; i < items.length; i += limit) {
    const batch = items.slice(i, i + limit);
    results.push(...await Promise.all(batch.map(fn)));
  }
  return results;
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function domainFor(repo) {
  const text = `${repo.name} ${repo.description || ''} ${(repo.topics || []).join(' ')} ${repo.language || ''}`.toLowerCase();
  if (/heart|lung|health|medical|bio|metabol|casmi/.test(text)) return 'Health & Bioscience';
  if (/vibr|battery|iot|embedded|robot|spec|stm32|sensor|edge|neat/.test(text)) return 'Embedded & Edge';
  if (/rantchit|chat|privacy|e2ee|portfolio|game|detective/.test(text)) return 'Products & Interaction';
  if (/beam|rhs|mimo|wireless|signal|quantum|frontier|nas|deep learning/.test(text)) return 'Research & Simulation';
  if (/productmesh|decision|stratum|design|audit|sbom/.test(text)) return 'Engineering Systems';
  return 'Software & ML';
}

function fallbackCurated(repo) {
  const slug = slugify(repo.name);
  const domain = domainFor(repo);
  const safety = /heart|lung|medical|health|battery|vibr|robot|spec/.test(`${repo.name} ${repo.description}`.toLowerCase()) ? 'review-required' : 'standard';
  return {
    slug,
    repo: repo.fullName,
    title: repo.name.replace(/[-_]/g, ' '),
    tagline: (repo.description || 'Open-source project.').slice(0, 140),
    domain,
    scope: [
      (repo.description || `Explore ${repo.name} source, issues, and evolution.`),
      'Auto-generated project draft. Add a concise product summary and use cases.',
    ],
    useCases: [
      `Understand the purpose and architecture of ${repo.name}.`,
      `Reuse or contribute to ${repo.name} through issues and pull requests.`,
    ],
    stack: [repo.language || 'Mixed / documented in repo'].filter(Boolean),
    demo: {
      type: 'none',
      label: 'Generated preview',
      command: `git clone ${repo.htmlUrl}.git`,
      note: 'No verified runnable demo metadata yet. A generated scope GIF is shown.',
    },
    contribute: {
      goodFirst: `https://github.com/${repo.fullName}/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22`,
      guide: `https://github.com/${repo.fullName}/blob/${repo.defaultBranch}/AGENTS.md`,
    },
    safetyTier: safety,
    featured: false,
    generated: true,
  };
}

async function ensureCurated(starred) {
  await fs.mkdir(CURATED_DIR, { recursive: true });
  const existing = new Set((await fs.readdir(CURATED_DIR)).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')));
  const created = [];
  for (const repo of starred) {
    const slug = slugify(repo.name);
    if (existing.has(slug)) continue;
    const curated = fallbackCurated(repo);
    await fs.writeFile(path.join(CURATED_DIR, `${slug}.json`), JSON.stringify(curated, null, 2) + '\n');
    created.push(slug);
  }
  // Remove curated files for repos no longer starred? keep them but mark; we keep to avoid data loss.
  return created;
}

async function main() {
  let starred;
  try {
    starred = await fetchAllStarred();
    const extra = await fetchUnstarredCurated(starred);
    console.log(`Fetched ${starred.length} starred and ${extra.length} curated public repos for ${USER}`);
    starred.push(...extra);
  } catch (err) {
    // Saved data is already normalized, so leave it untouched.
    const existing = JSON.parse(await fs.readFile(DATA_PATH, 'utf8').catch(() => '{}'));
    if (!existing.repos?.length) throw err;
    console.warn(`GitHub fetch failed (${err.message}). Keeping existing src/data/github.json.`);
    return;
  }

  const baseRepos = starred.map(r => ({
    id: r.id,
    name: r.name,
    fullName: r.full_name,
    htmlUrl: r.html_url,
    description: r.description || '',
    language: r.language || null,
    topics: r.topics || [],
    stars: r.stargazers_count ?? 0,
    forks: r.forks_count ?? 0,
    openIssues: r.open_issues_count ?? 0,
    license: r.license?.spdx_id || null,
    archived: !!r.archived,
    fork: !!r.fork,
    homepage: r.homepage || null,
    defaultBranch: r.default_branch || 'main',
    pushedAt: r.pushed_at,
    updatedAt: r.updated_at,
    createdAt: r.created_at,
    owner: r.owner?.login || USER,
  })).sort((a,b) => new Date(b.pushedAt) - new Date(a.pushedAt));

  const normalized = await mapLimit(baseRepos, 4, async repo => ({
    ...repo,
    latestCommit: await fetchLatestCommit(repo),
  }));

  const payload = {
    generatedAt: new Date().toISOString(),
    user: USER,
    count: normalized.length,
    repos: normalized,
  };
  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
  await fs.writeFile(DATA_PATH, JSON.stringify(payload, null, 2) + '\n');
  const created = await ensureCurated(normalized);
  if (created.length) console.log(`Auto-created curated stubs for new public projects: ${created.join(', ')}`);
  else console.log('No new curated stubs needed.');
}

main().catch(err => { console.error(err); process.exit(1); });
