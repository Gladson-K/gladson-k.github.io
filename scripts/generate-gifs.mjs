import fs from 'node:fs/promises';
import path from 'node:path';
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;
import sharp from 'sharp';

const root = process.cwd();
const projectsDir = path.join(root, 'src/content/projects');
const githubPath = path.join(root, 'src/data/github.json');
const outGifDir = path.join(root, 'public/gifs');
const outPosterDir = path.join(root, 'public/posters');

const W = 960;
const H = 540;
const PALETTE_SIZE = 96;

const DOMAIN_COLORS = {
  'Embedded & Edge': ['#0f2a2a', '#7dd3c7', '#b7efe7'],
  'Engineering Systems': ['#102133', '#9bc7ff', '#d6e8ff'],
  'Research & Simulation': ['#1a1630', '#d0a8ff', '#ecd9ff'],
  'Products & Interaction': ['#2a1d10', '#f0b46c', '#ffdcae'],
  'Health & Bioscience': ['#2a1518', '#f08f8f', '#ffd0d0'],
  'Software & ML': ['#162415', '#a8e0a0', '#ddf2d8'],
};

function slugify(name) { return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function esc(s='') { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function wrap(text, max=42, lines=3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const out = [];
  let line = '';
  for (const w of words) {
    const next = line ? line + ' ' + w : w;
    if (next.length > max && line) { out.push(line); line = w; if (out.length >= lines) break; }
    else line = next;
  }
  if (out.length < lines && line) out.push(line);
  if (out.length === lines) {
    const used = out.join(' ').split(/\s+/).length;
    if (used < words.length) out[out.length-1] = out[out.length-1].slice(0, max-1).trimEnd() + '…';
  }
  return out;
}

function paletteFor(domain) { return DOMAIN_COLORS[domain] || ['#122224', '#7dd3c7', '#d6f3ee']; }

function shortTitle(title, max = 30) {
  const clean = String(title || 'Project').trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + '…' : clean;
}
function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
}

function frameSvg(project, sceneIndex, _totalScenes) {
  const [bg, accent, soft] = paletteFor(project.domain);
  const title = esc(shortTitle(project.title));
  const domain = project.domain || 'Project';
  const lang = project.language || (project.stack || [])[0] || 'Project';
  const safety = project.safetyTier || 'standard';
  const demoLabel = project.demo?.label || 'Preview';
  const scenes = ['SCOPE', 'USE CASES', 'RUN DEMO', 'LATEST CHANGE'];
  const scene = scenes[sceneIndex] || scenes[0];
  const latest = project.latestCommit?.message ? `Latest: ${project.latestCommit.message}` : 'Latest: awaiting public update';
  const latestMeta = project.latestCommit?.shortSha ? `${project.latestCommit.shortSha} · ${formatDate(project.latestCommit.committedAt)}` : (project.license ? `License: ${project.license}` : 'Source on GitHub');

  const bullets = (sceneIndex === 0 ? (project.scope || []) : sceneIndex === 1 ? (project.useCases || []) : sceneIndex === 2 ? [project.demo?.label || 'Demo', `Command: ${project.demo?.command || 'See source README'}`, project.demo?.note || 'Use synthetic/public data only.'] : [latest, latestMeta, 'Open source, review the change, then run the local demo.']).slice(0, 3);
  const bulletCards = bullets.map((b, i) => {
    const lines = wrap(b, 58, 2);
    const y = 258 + i * 74;
    return `<g transform="translate(60 ${y})">
      <rect x="0" y="0" width="840" height="62" rx="12" fill="#0b1517" fill-opacity="0.72" stroke="${accent}" stroke-opacity="0.18"/>
      <circle cx="28" cy="31" r="13" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.45"/>
      <text x="28" y="35" text-anchor="middle" font-size="11" fill="${soft}" font-family="IBM Plex Mono, DejaVu Sans Mono, monospace">${String(i + 1).padStart(2, '0')}</text>
      <text x="56" y="25" font-size="21" fill="#eef5f4" font-family="IBM Plex Sans, DejaVu Sans, Arial, sans-serif">${esc(lines[0] || '')}</text>
      ${lines[1] ? `<text x="56" y="49" font-size="19" fill="#aebcbc" font-family="IBM Plex Sans, DejaVu Sans, Arial, sans-serif">${esc(lines[1])}</text>` : ''}
    </g>`;
  }).join('');

  const chips = [domain, lang, demoLabel, safety !== 'standard' ? safety : null].filter(Boolean).slice(0, 4);
  let chipX = 60;
  const chipSvg = chips.map((c) => {
    const label = c.toUpperCase().slice(0, 24);
    const w = Math.min(210, Math.max(96, label.length * 8 + 24));
    const markup = `<g transform="translate(${chipX} 204)"><rect x="0" y="0" width="${w}" height="32" rx="16" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-opacity="0.42"/>
      <text x="${w / 2}" y="20" text-anchor="middle" font-size="13" fill="${soft}" font-family="IBM Plex Mono, DejaVu Sans Mono, monospace" letter-spacing="0.8">${esc(label)}</text></g>`;
    chipX += w + 10;
    return markup;
  }).join('');

  const updateLabel = formatDate(project.latestCommit?.committedAt || project.pushedAt);
  const bars = scenes.map((_, i) => `<rect x="${704 + i * 46}" y="500" width="${i === sceneIndex ? 30 : 18}" height="4" rx="2" fill="${i === sceneIndex ? accent : '#7f9496'}" opacity="${i === sceneIndex ? 1 : 0.45}"/>`).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg}"/><stop offset="100%" stop-color="#0b1214"/></linearGradient>
    <linearGradient id="glow" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/><stop offset="100%" stop-color="${accent}" stop-opacity="0"/></linearGradient>
    <pattern id="grid" x="0" y="0" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" fill="none" stroke="#9bb7b8" stroke-opacity="0.07"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#grid)"/>
  <ellipse cx="760" cy="120" rx="260" ry="160" fill="${accent}" fill-opacity="0.10"/>
  <ellipse cx="180" cy="470" rx="260" ry="160" fill="${accent}" fill-opacity="0.06"/>
  <rect x="28" y="28" width="${W - 56}" height="${H - 56}" rx="22" fill="none" stroke="#9bb7b8" stroke-opacity="0.18"/>
  <rect x="28" y="28" width="${W - 56}" height="76" rx="22" fill="#0d1719" fill-opacity="0.58"/>
  <rect x="28" y="78" width="${W - 56}" height="26" fill="#0d1719" fill-opacity="0.58"/>
  <text x="60" y="73" font-size="18" fill="${soft}" font-family="IBM Plex Mono, DejaVu Sans Mono, monospace" letter-spacing="1.6">GLADSON K. / PRODUCT PORTFOLIO</text>
  <text x="900" y="73" text-anchor="end" font-size="13" fill="#93a6a8" font-family="IBM Plex Mono, DejaVu Sans Mono, monospace">${esc(scene)}</text>
  <rect x="60" y="124" width="360" height="4" rx="2" fill="url(#glow)"/>
  <text x="60" y="176" font-size="40" font-weight="700" fill="#f2f7f7" font-family="Space Grotesk, DejaVu Sans, Arial, sans-serif">${title}</text>
  ${chipSvg}
  ${bulletCards}
  <text x="60" y="514" font-size="11" fill="#8ea2a4" font-family="IBM Plex Mono, DejaVu Sans Mono, monospace">SCOPE · USE CASES · DEMO · NEXT STEP</text>
  ${updateLabel ? `<text x="900" y="514" text-anchor="end" font-size="11" fill="#8ea2a4" font-family="IBM Plex Mono, DejaVu Sans Mono, monospace">UPDATED ${esc(updateLabel)}</text>` : ''}
  ${bars}
</svg>`;
}

async function renderFrame(project, sceneIndex) {
  const svg = frameSvg(project, sceneIndex, 4);
  const { data, info } = await sharp(Buffer.from(svg)).resize(W, H).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
  const palette = quantize(rgba, PALETTE_SIZE, { format: 'rgb444', oneBitAlpha: true });
  const index = applyPalette(rgba, palette, 'rgb444', { dither: false });
  return { index, palette, width: info.width, height: info.height };
}

async function writeGif(project, outPath) {
  const gif = GIFEncoder();
  for (let scene = 0; scene < 4; scene++) {
    const frame = await renderFrame(project, scene);
    // hold each scene for ~1.8s as repeated frames for better compatibility
    const repeats = 7; // 7 * 220ms = 1540ms
    for (let r = 0; r < repeats; r++) {
      gif.writeFrame(frame.index, frame.width, frame.height, { palette: frame.palette, delay: 220, repeat: 0 });
    }
  }
  gif.finish();
  await fs.writeFile(outPath, Buffer.from(gif.bytes()));
}

async function writePoster(project, outPath) {
  const svg = frameSvg(project, 0, 4);
  await fs.writeFile(outPath, svg);
}

async function main() {
  await fs.mkdir(outGifDir, { recursive: true });
  await fs.mkdir(outPosterDir, { recursive: true });
  const github = JSON.parse(await fs.readFile(githubPath, 'utf8'));
  const curatedFiles = (await fs.readdir(projectsDir)).filter(f => f.endsWith('.json'));
  const curated = [];
  for (const f of curatedFiles) curated.push(JSON.parse(await fs.readFile(path.join(projectsDir, f), 'utf8')));
  const byRepo = new Map(curated.map(c => [c.repo.toLowerCase(), c]));

  const projects = github.repos.map(r => {
    const c = byRepo.get(r.fullName.toLowerCase());
    if (c) return { ...c, language: r.language, license: r.license, fullName: r.fullName, latestCommit: r.latestCommit };
    return {
      slug: slugify(r.name), repo: r.fullName, title: r.name.replace(/[-_]/g,' '),
      tagline: r.description || 'Open-source project', domain: 'Software & ML', language: r.language, license: r.license, latestCommit: r.latestCommit,
      scope: [r.description || r.fullName], useCases: [`Explore ${r.name}`], stack: [r.language || 'Mixed'],
      demo: { type: 'none', label: 'Generated preview', command: `git clone ${r.htmlUrl}.git`, note: 'Auto-generated project preview.' },
      safetyTier: 'review-required'
    };
  });

  // Optional slugs limit the run, e.g. `npm run gifs -- termi-anime`, so real captures are not overwritten.
  const only = new Set(process.argv.slice(2));
  let made = 0;
  for (const p of projects) {
    if (only.size && !only.has(p.slug)) continue;
    const gifPath = path.join(outGifDir, `${p.slug}.gif`);
    const posterPath = path.join(outPosterDir, `${p.slug}.svg`);
    await writeGif(p, gifPath);
    await writePoster(p, posterPath);
    made++;
    console.log(`generated ${p.slug}`);
  }
  console.log(`Generated ${made} GIFs and posters.`);
}
main().catch(e => { console.error(e); process.exit(1); });
