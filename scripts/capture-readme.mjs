import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;
import sharp from 'sharp';

const root = process.cwd();
const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node scripts/capture-readme.mjs <slug>');
  process.exit(2);
}
const projectsDir = path.join(root, 'src/content/projects');
const githubPath = path.join(root, 'src/data/github.json');
const github = JSON.parse(await fs.readFile(githubPath, 'utf8'));
const curated = JSON.parse(await fs.readFile(path.join(projectsDir, `${slug}.json`), 'utf8'));
const repo = github.repos.find(r => r.fullName.toLowerCase() === curated.repo.toLowerCase())
  || github.repos.find(r => r.name.toLowerCase() === slug.toLowerCase());
const url = repo?.htmlUrl || `https://github.com/${curated.repo}`;

const framesDir = `/tmp/frames-readme-${slug}`;
await fs.rm(framesDir, { recursive: true, force: true });
await fs.mkdir(framesDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1360, height: 768 }, colorScheme: 'dark' });
const page = await context.newPage();
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
await page.waitForTimeout(1800);
for (let i = 0; i < 18; i++) {
  await page.screenshot({ path: path.join(framesDir, `f${String(i).padStart(4,'0')}.png`) });
  await page.mouse.wheel(0, 220);
  await page.waitForTimeout(350);
}
await browser.close();

const files = (await fs.readdir(framesDir)).filter(f => f.endsWith('.png')).sort();
const gif = GIFEncoder();
for (const f of files) {
  const buf = await fs.readFile(path.join(framesDir, f));
  const { data, info } = await sharp(buf).resize(960, 540, { fit: 'cover' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
  const palette = quantize(rgba, 128, { format: 'rgb444' });
  const index = applyPalette(rgba, palette, 'rgb444');
  gif.writeFrame(index, info.width, info.height, { palette, delay: 140, repeat: 0 });
}
gif.finish();
const out = path.join(root, 'public/gifs', `${slug}.gif`);
await fs.writeFile(out, Buffer.from(gif.bytes()));
console.log(`Captured README ${files.length} frames -> ${out}`);
