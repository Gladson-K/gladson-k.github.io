import githubDataRaw from '../data/github.json';
import type { CuratedProject, GitHubData, Project } from './types';

const modules = import.meta.glob('../content/projects/*.json', { eager: true, import: 'default' }) as Record<string, CuratedProject>;
const githubData = githubDataRaw as GitHubData;

function slugify(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function formatDate(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' });
}

function contributionScore(p: { license: string | null; openIssues: number; generated?: boolean; demo: { type: string } }) {
  let score = 35;
  if (p.license) score += 25;
  if (p.openIssues > 0) score += 10;
  if (p.demo.type !== 'none') score += 15;
  if (!p.generated) score += 15;
  return Math.min(100, score);
}

function fromCurated(curated: CuratedProject): Project {
  const github = githubData.repos.find(r => r.fullName.toLowerCase() === curated.repo.toLowerCase())
    || githubData.repos.find(r => slugify(r.name) === curated.slug)
    || null;
  const language = github?.language || curated.stack[0] || 'Mixed';
  const license = github?.license ?? null;
  const base = {
    ...curated,
    github,
    name: github?.name ?? curated.repo.split('/')[1] ?? curated.slug,
    fullName: github?.fullName ?? curated.repo,
    stars: github?.stars ?? 0,
    forks: github?.forks ?? 0,
    openIssues: github?.openIssues ?? 0,
    language,
    topics: github?.topics ?? [],
    license,
    pushedAt: github?.pushedAt ?? '',
    updatedAt: github?.updatedAt ?? '',
    archived: github?.archived ?? false,
    fork: github?.fork ?? false,
    homepage: github?.homepage ?? null,
    defaultBranch: github?.defaultBranch ?? 'main',
    htmlUrl: github?.htmlUrl ?? `https://github.com/${curated.repo}`,
    owner: github?.owner ?? curated.repo.split('/')[0],
    latestCommit: github?.latestCommit ?? null,
    gif: `./gifs/${curated.slug}.gif`,
    poster: `./posters/${curated.slug}.svg`,
    updatedLabel: formatDate(github?.pushedAt || github?.updatedAt),
  };
  return {
    ...base,
    contributionScore: contributionScore(base),
    searchText: [curated.title, curated.tagline, curated.domain, curated.repo, language, ...(curated.stack || []), ...(curated.scope || []), ...(curated.useCases || []), ...(base.topics || [])].join(' ').toLowerCase(),
  };
}

function autoCuratedFromGithub(repo: GitHubData['repos'][number]): CuratedProject {
  const slug = slugify(repo.name);
  return {
    slug,
    repo: repo.fullName,
    title: repo.name.replace(/[-_]/g, ' '),
    tagline: repo.description || 'Open-source project.',
    domain: 'Software & ML',
    scope: [repo.description || `Project ${repo.fullName}.`, 'Auto-generated project draft. Add a concise product summary and use cases.'],
    useCases: [`Explore ${repo.name}.`, `Contribute via issues and pull requests.`],
    stack: [repo.language || 'Mixed'],
    demo: { type: 'none', label: 'Generated preview', command: `git clone ${repo.htmlUrl}.git`, note: 'Auto-generated draft; demo metadata not curated yet.' },
    contribute: { goodFirst: `${repo.htmlUrl}/issues`, guide: `${repo.htmlUrl}/blob/${repo.defaultBranch}/CONTRIBUTING.md` },
    safetyTier: 'review-required',
    featured: false,
    generated: true,
  };
}

export function getProjects(): Project[] {
  const curated = Object.values(modules);
  const curatedByRepo = new Map(curated.map(c => [c.repo.toLowerCase(), c]));
  const projects: Project[] = curated.map(fromCurated);

  // Auto-include any newly starred repos that do not yet have curated content.
  for (const repo of githubData.repos) {
    if (curatedByRepo.has(repo.fullName.toLowerCase())) continue;
    projects.push(fromCurated(autoCuratedFromGithub(repo)));
  }

  return projects.sort((a, b) => {
    const af = a.featured ? 1 : 0;
    const bf = b.featured ? 1 : 0;
    if (af !== bf) return bf - af;
    return new Date(b.pushedAt || b.updatedAt || 0).getTime() - new Date(a.pushedAt || a.updatedAt || 0).getTime();
  });
}

export const projects = getProjects();
export const githubMeta = { generatedAt: githubData.generatedAt, user: githubData.user, count: githubData.count };
export const domains = Array.from(new Set(projects.map(p => p.domain))).sort();
export const languages = Array.from(new Set(projects.map(p => p.language).filter(Boolean))).sort();
export function getProjectBySlug(slug: string) { return projects.find(p => p.slug === slug) || null; }
export function formatDateLabel(iso?: string) { return formatDate(iso); }
