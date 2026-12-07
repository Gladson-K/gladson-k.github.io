import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const github = JSON.parse(await fs.readFile(path.join(root, 'src/data/github.json'), 'utf8'));
const curatedDir = path.join(root, 'src/content/projects');
const files = (await fs.readdir(curatedDir)).filter(f => f.endsWith('.json'));
const curated = [];
for (const f of files) curated.push({ file: f, data: JSON.parse(await fs.readFile(path.join(curatedDir, f), 'utf8')) });

const errors = [];
const seenSlugs = new Set();
const seenRepos = new Set();

for (const { file, data } of curated) {
  for (const key of ['slug','repo','title','tagline','domain','scope','useCases','stack','demo','contribute','safetyTier']) {
    if (!(key in data)) errors.push(`${file}: missing ${key}`);
  }
  if (seenSlugs.has(data.slug)) errors.push(`${file}: duplicate slug ${data.slug}`);
  if (seenRepos.has((data.repo||'').toLowerCase())) errors.push(`${file}: duplicate repo ${data.repo}`);
  seenSlugs.add(data.slug);
  seenRepos.add((data.repo||'').toLowerCase());
  if (!Array.isArray(data.scope) || data.scope.length < 1) errors.push(`${file}: scope must be non-empty array`);
  if (!Array.isArray(data.useCases) || data.useCases.length < 1) errors.push(`${file}: useCases must be non-empty array`);
  if (!data.demo?.command) errors.push(`${file}: demo.command required`);
  if (data.demo?.url && !/^https?:\/\//.test(data.demo.url)) errors.push(`${file}: demo.url must be an http(s) URL`);
}

const curatedRepos = new Set(curated.map(c => c.data.repo.toLowerCase()));
for (const repo of github.repos) {
  if (!curatedRepos.has(repo.fullName.toLowerCase())) {
    errors.push(`Missing curated content for starred repo ${repo.fullName} (${repo.name}). Run sync or add src/content/projects/<slug>.json`);
  }
}

if (errors.length) {
  console.error('Data validation failed:');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log(`Validated ${curated.length} curated projects against ${github.repos.length} starred repos.`);
