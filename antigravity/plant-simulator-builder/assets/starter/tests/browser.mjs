// browser.mjs <app-id> [--shots dir]: the real-browser pass.
// Needs Playwright (npm i -D playwright, or PLAYWRIGHT=/path/to/playwright/index.mjs)
// and a Chromium (its own download, or CHROME=/usr/bin/google-chrome).
// Skips cleanly, exit 0, when Playwright is absent: the headless suite is the gate
// that must always run, this one is the gate before anything ships.
//
// Checks at each viewport: no console or page errors, the clock advances after
// Run, both canvases paint, nothing scrolls sideways, a desktop shell fits one
// screen, touch targets are at least 44 px where the pointer is coarse or the
// window narrow, Reset keeps a learner's setting and reload restores the
// scenario's, the Model dialog opens, the exported CSV has the declared header.
import { mkdirSync } from 'node:fs';
import { serve } from '../serve.mjs';

const id = process.argv[2];
if (!id) { console.error('usage: node tests/browser.mjs <app-id> [--shots dir]'); process.exit(2); }
const si = process.argv.indexOf('--shots');
const shots = si > 0 ? process.argv[si + 1] : null;
let chromium;
try { ({ chromium } = await import(process.env.PLAYWRIGHT || 'playwright')); }
catch { console.log('browser.mjs: Playwright not found, skipped (set PLAYWRIGHT=... or npm i -D playwright)'); process.exit(0); }

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'laptop-small', width: 1280, height: 720 },
  { name: 'tablet', width: 768, height: 1024, touch: true },
  { name: 'phone', width: 390, height: 844, touch: true },
  { name: 'phone-small', width: 320, height: 568, touch: true },
];
const port = 5900 + Math.floor(Math.random() * 90);
const server = await serve(port);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
let failed = 0, passed = 0;
const check = (name, ok, detail = '') => { ok ? passed++ : failed++; console.log(`  ${ok ? '✓' : '✗'} ${name}${ok || !detail ? '' : `  [${detail}]`}`); };
if (shots) mkdirSync(shots, { recursive: true });

for (const vp of VIEWPORTS) for (const theme of ['light', 'dark']) {
  if (theme === 'dark' && !['laptop', 'phone'].includes(vp.name)) continue;
  console.log(`\n${id} · ${vp.name} ${vp.width}×${vp.height} · ${theme}`);
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, colorScheme: theme });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/apps/${id}/`);
  await page.waitForFunction(() => window.simApp);
  await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);

  const spec = await page.evaluate(() => ({ cols: window.simApp.spec.csv.columns, first: window.simApp.spec.scenarios[0].id,
    tuning: Object.entries(window.simApp.spec.controls).find(([, d]) => d.kind === 'tuning')[0] }));
  await page.evaluate(() => { window.simApp.engine.speed = window.simApp.spec.timing.speeds.at(-1); });
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await page.waitForTimeout(1500);
  const t1 = await page.evaluate(() => window.simApp.engine.t);
  check('the clock advances after Run', t1 > 0, `t = ${t1}`);

  const painted = await page.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 3; i < d.length; i += 4 * 97) if (d[i] !== 0) n++; return n; }));
  check('the scene and the trends both paint', painted.length === 2 && painted.every((n) => n > 20), painted.join(', '));

  const geo = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight }));
  check('no horizontal scroll', geo.sw <= geo.cw + 1, `${geo.sw} > ${geo.cw}`);
  if (vp.width > 900) check('the desktop shell fits one screen', geo.sh <= geo.ch + 1, `${geo.sh} > ${geo.ch}`);
  if (vp.touch || vp.width <= 900) {
    const small = await page.evaluate(() => [...document.querySelectorAll('button, select, input[type=number], summary')]
      .filter((n) => n.offsetParent && !n.closest('dialog'))
      .map((n) => ({ r: n.getBoundingClientRect(), t: (n.textContent || n.getAttribute('aria-label') || n.tagName).trim().slice(0, 24) }))
      .filter((x) => x.r.height < 43.5).map((x) => `${x.t} ${Math.round(x.r.height)}px`));
    check('touch targets are at least 44 px tall', small.length === 0, small.slice(0, 4).join('; '));
  }
  if (shots) await page.screenshot({ path: `${shots}/${id}-${vp.name}-${theme}.png`, fullPage: vp.width <= 900 });

  // Reset keeps a learner's setting, reload restores the scenario's.
  const res = await page.evaluate((key) => {
    const e = window.simApp.engine; e.pause();
    const shipped = e.controls[key]; e.setControl(key, shipped + 1);
    return { shipped };
  }, spec.tuning);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  const afterReset = await page.evaluate((key) => ({ v: window.simApp.engine.controls[key], t: window.simApp.engine.t }), spec.tuning);
  check('Reset restarts at t = 0 and keeps the learner\'s setting', afterReset.t === 0 && Math.abs(afterReset.v - res.shipped - 1) < 1e-9, JSON.stringify(afterReset));
  await page.getByTitle('Reload the scenario as shipped').click();
  const afterReload = await page.evaluate((key) => window.simApp.engine.controls[key], spec.tuning);
  check('reload restores the scenario\'s setting', Math.abs(afterReload - res.shipped) < 1e-9, `${afterReload}`);

  await page.getByRole('button', { name: 'Model', exact: true }).click();
  check('the Model dialog opens with equations', await page.locator('dialog.model[open] .eq').count() >= 3);
  await page.keyboard.press('Escape');

  const csv = await page.evaluate(() => window.simApp.engine.toCSV().split('\n')[0]);
  check('the exported CSV has the declared header', csv === spec.cols.join(','));
  check('no console or page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${failed === 0 ? `all ${passed} browser checks passed` : `${failed} of ${passed + failed} browser checks FAILED`}`);
process.exit(failed ? 1 : 0);
