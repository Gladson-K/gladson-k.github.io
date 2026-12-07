import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;
import sharp from 'sharp';

const root = process.cwd();
const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node scripts/capture-demo.mjs <slug>\nExample: node scripts/capture-demo.mjs productmesh');
  process.exit(2);
}
const configPath = path.join(root, 'scripts/demo-captures.json');
const cfg = JSON.parse(await fs.readFile(configPath, 'utf8'));
const item = cfg[slug];
if (!item) { console.error(`No capture config for ${slug}`); process.exit(2); }

const framesDir = `/tmp/frames-${slug}`;
await fs.rm(framesDir, { recursive: true, force: true });
await fs.mkdir(framesDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: item.viewport || { width: 1280, height: 720 } });
const page = await context.newPage();
await page.goto(item.url, { waitUntil: 'networkidle', timeout: 30000 });
await page.waitForTimeout(item.initialWait || 1500);
for (const action of item.actions || []) {
  if (action.type === 'wait') await page.waitForTimeout(action.ms || 1000);
  if (action.type === 'click') await page.locator(action.selector).first().click({ timeout: 5000 }).catch(()=>{});
  if (action.type === 'scroll') await page.mouse.wheel(0, action.dy || 500);
  if (action.type === 'type') await page.locator(action.selector).first().fill(action.text || '').catch(()=>{});
}
const frameCount = item.frames || 18;
for (let i=0;i<frameCount;i++) {
  await page.screenshot({ path: path.join(framesDir, `f${String(i).padStart(4,'0')}.png`) });
  if (item.scrollDuringCapture) await page.mouse.wheel(0, item.scrollDuringCapture);
  await page.waitForTimeout(item.frameDelay || 250);
}
await browser.close();

const files = (await fs.readdir(framesDir)).filter(f=>f.endsWith('.png')).sort();
const gif = GIFEncoder();
for (const f of files) {
  const buf = await fs.readFile(path.join(framesDir, f));
  const { data, info } = await sharp(buf).resize(960, 540, { fit: 'cover' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength);
  const palette = quantize(rgba, 128, { format: 'rgb444' });
  const index = applyPalette(rgba, palette, 'rgb444');
  gif.writeFrame(index, info.width, info.height, { palette, delay: item.gifDelay || 120, repeat: 0 });
}
gif.finish();
const out = path.join(root, 'public/gifs', `${slug}.gif`);
await fs.writeFile(out, Buffer.from(gif.bytes()));
console.log(`Captured ${files.length} frames -> ${out}`);
