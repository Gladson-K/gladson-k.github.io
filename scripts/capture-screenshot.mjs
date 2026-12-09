import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const PORT = Number(process.env.SCREENSHOT_PORT || 4173);
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = process.env.SCREENSHOT_DIR || 'docs/screenshots';

await mkdir(OUT, { recursive: true });

const viteBin = process.platform === 'win32'
  ? 'node_modules/.bin/vite.cmd'
  : 'node_modules/.bin/vite';

const server = spawn(
  viteBin,
  ['preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
  { stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' },
);
const logs = [];
server.stdout.on('data', (d) => logs.push(String(d)));
server.stderr.on('data', (d) => logs.push(String(d)));

async function waitForServer(timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(1500) });
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`vite preview did not start:\n${logs.join('')}`);
}

let browser;
try {
  await waitForServer();
  console.log('launching chromium');
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(20_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });

  console.log('loading site');
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.hero');
  await page.waitForTimeout(1200);

  console.log('capturing dark observatory');
  await page.screenshot({ path: `${OUT}/observatory-dark.png`, fullPage: true });

  console.log('capturing light observatory');
  await page.click('button[aria-label="Toggle theme"]');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/observatory-light.png`, fullPage: true });

  console.log('capturing consoles section');
  await page.locator('#consoles').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/consoles.png` });

  console.log('capturing project modal');
  await page.locator('#projects .card').first().click();
  await page.waitForSelector('.modal');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/project-modal.png` });

  console.log(`screenshots written to ${OUT}`);
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
