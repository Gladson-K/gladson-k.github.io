import { describe, expect, it } from 'vitest';
import { getProjects } from './projects';

describe('projects', () => {
  it('includes the portfolio projects', () => {
    const projects = getProjects();
    expect(projects.length).toBeGreaterThanOrEqual(20);
    const slugs = new Set(projects.map(p => p.slug));
    expect(slugs.has('vibrasense')).toBe(true);
    expect(slugs.has('stratum')).toBe(true);
    expect(slugs.has('rantchit')).toBe(true);
    expect(slugs.has('edge-fit')).toBe(true);
    expect(slugs.has('driftgate')).toBe(true);
    expect(slugs.has('testasafe')).toBe(true);
    expect(slugs.has('termi-anime')).toBe(true);
    expect(slugs.has('palimpzest')).toBe(true);
  });

  it('has required display fields', () => {
    for (const p of getProjects()) {
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.tagline.length).toBeGreaterThan(0);
      expect(p.scope.length).toBeGreaterThan(0);
      expect(p.useCases.length).toBeGreaterThan(0);
      expect(p.gif).toContain('.gif');
      expect(p.htmlUrl).toMatch(/^https:\/\/github.com\//);
      expect(p.latestCommit?.url).toMatch(/^https:\/\/github.com\//);
    }
  });
});
