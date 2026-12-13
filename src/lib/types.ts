export type SafetyTier = 'standard' | 'safety-advisory' | 'health-research' | 'privacy-sensitive' | 'review-required';
export type DemoType = 'web' | 'compose' | 'local' | 'docs' | 'none';

export interface LatestCommit {
  sha: string;
  shortSha: string;
  message: string;
  committedAt: string;
  author: string;
  url: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  htmlUrl: string;
  description: string;
  language: string | null;
  topics: string[];
  stars: number;
  forks: number;
  openIssues: number;
  license: string | null;
  archived: boolean;
  fork: boolean;
  homepage: string | null;
  defaultBranch: string;
  pushedAt: string;
  updatedAt: string;
  createdAt: string;
  owner: string;
  latestCommit: LatestCommit | null;
}

export interface GitHubData {
  generatedAt: string;
  user: string;
  count: number;
  repos: GitHubRepo[];
}

export interface DemoInfo {
  type: DemoType;
  label: string;
  command: string;
  url?: string;
  note: string;
}

export interface CuratedProject {
  slug: string;
  repo: string;
  title: string;
  tagline: string;
  domain: string;
  scope: string[];
  useCases: string[];
  stack: string[];
  demo: DemoInfo;
  contribute: { goodFirst: string; guide: string };
  safetyTier: SafetyTier;
  featured?: boolean;
  generated?: boolean;
}

export interface Project extends CuratedProject {
  github: GitHubRepo | null;
  name: string;
  fullName: string;
  stars: number;
  forks: number;
  openIssues: number;
  language: string;
  topics: string[];
  license: string | null;
  pushedAt: string;
  updatedAt: string;
  archived: boolean;
  fork: boolean;
  homepage: string | null;
  defaultBranch: string;
  htmlUrl: string;
  owner: string;
  latestCommit: LatestCommit | null;
  gif: string;
  poster: string;
  searchText: string;
  contributionScore: number;
  updatedLabel: string;
}
