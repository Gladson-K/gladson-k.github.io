import { describe, expect, it } from 'vitest';
import { getProjects } from './projects';

describe('projects', () => {
  it('includes all 16 starred repos', () => {
    const projects = getProjects();
    expect(projects.length).toBeGreaterThanOrEqual(16);
    const slugs = new Set(projects.map(p => p.slug));
    expect(slugs.has('vibrasense')).toBe(true);
    expect(slugs.has('stratum')).toBe(true);
    expect(slugs.has('rantchit')).toBe(true);
  });

  it('has required display fields', () => {
    for (const p of getProjects()) {
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.tagline.length).toBeGreaterThan(0);
      expect(p.scope.length).toBeGreaterThan(0);
      expect(p.useCases.length).toBeGreaterThan(0);
      expect(p.gif).toContain('.gif');
      expect(p.htmlUrl).toMatch(/^https:\/\/github.com\//);
    }
  });
});
