import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const github = JSON.parse(await fs.readFile(path.join(root, 'src/data/github.json'), 'utf8'));
const curatedDir = path.join(root, 'src/content/projects');
const files = (await fs.readdir(curatedDir)).filter(f => f.endsWith('.json'));
const curated = [];
for (const f of files) curated.push(JSON.parse(await fs.readFile(path.join(curatedDir, f), 'utf8')));
const slugs = new Set(curated.map(c => c.slug));
for (const r of github.repos) slugs.add(r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));

const missing = [];
for (const slug of slugs) {
  for (const ext of ['gif']) {
    const p = path.join(root, 'public/gifs', `${slug}.${ext}`);
    try { await fs.access(p); } catch { missing.push(`public/gifs/${slug}.${ext}`); }
  }
  const poster = path.join(root, 'public/posters', `${slug}.svg`);
  try { await fs.access(poster); } catch { missing.push(`public/posters/${slug}.svg`); }
}
if (missing.length) {
  console.error('Missing generated assets:');
  missing.forEach(m => console.error(' - ' + m));
  process.exit(1);
}
console.log(`Validated GIF/poster assets for ${slugs.size} projects.`);
