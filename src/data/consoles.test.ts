import { describe, expect, it } from 'vitest';
import consoles from './consoles.json';

describe('local consoles', () => {
  it('lists a console for every scaffolded repository', () => {
    expect(consoles.length).toBeGreaterThanOrEqual(18);
  });

  it('has unique repos and valid ports', () => {
    const repos = new Set<string>();
    const ports = new Set<number>();
    for (const c of consoles) {
      expect(c.repo.length).toBeGreaterThan(0);
      expect(c.name.length).toBeGreaterThan(0);
      expect(c.port).toBeGreaterThan(1024);
      expect(c.port).toBeLessThan(65536);
      expect(repos.has(c.repo)).toBe(false);
      expect(ports.has(c.port)).toBe(false);
      repos.add(c.repo);
      ports.add(c.port);
    }
  });
});
