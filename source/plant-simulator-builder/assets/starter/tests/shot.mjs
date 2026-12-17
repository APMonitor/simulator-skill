// shot.mjs <app-id> <scenario-id> <time> --out file.png
//          [--set key=value ...] [--suggested] [--size 1366x768] [--theme light|dark]
//
// Captures the app at a named case and instant, so a figure caption can be
// reproduced exactly. Record the full command in the paper's NOTES.md.
//   time is in the app's time unit. --set applies a learner setting before the
//   run (a control or a disturbance key). --suggested applies the scenario's
//   suggested settings.
// Needs Playwright: PLAYWRIGHT=<path to playwright index.mjs> CHROME=<browser>
import { serve } from '../serve.mjs';

const args = process.argv.slice(2);
const [id, scenario, time] = args;
const opt = (name, dflt) => { const i = args.indexOf(name); return i > 0 ? args[i + 1] : dflt; };
const out = opt('--out');
if (!id || !scenario || !Number.isFinite(Number(time)) || !out) {
  console.error('usage: node tests/shot.mjs <app-id> <scenario-id> <time> --out file.png [--set k=v ...] [--suggested] [--size WxH] [--theme light|dark]');
  process.exit(2);
}
const sets = args.flatMap((a, i) => (a === '--set' ? [args[i + 1].split('=')] : []));
const [width, height] = opt('--size', '1366x768').split('x').map(Number);
const theme = opt('--theme', 'light');

let chromium;
try { ({ chromium } = await import(process.env.PLAYWRIGHT || 'playwright')); }
catch { console.error('shot.mjs: Playwright not found (set PLAYWRIGHT=... or npm i -D playwright)'); process.exit(2); }

const port = 5800 + Math.floor(Math.random() * 90);
const server = await serve(port);
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const page = await (await browser.newContext({ viewport: { width, height }, colorScheme: theme })).newPage();
await page.goto(`http://127.0.0.1:${port}/apps/${id}/`);
await page.waitForFunction(() => window.simApp);
await page.selectOption('select[aria-label="Scenario"]', scenario);
const state = await page.evaluate(({ sets, suggested, time }) => {
  const e = window.simApp.engine;
  if (suggested) e.applySuggested();
  for (const [k, v] of sets) {
    const value = Number.isNaN(Number(v)) ? v : Number(v);
    if (k in e.controls) e.setControl(k, value); else if (k in e.disturbances) e.setDisturbance(k, value); else throw new Error(`unknown setting ${k}`);
  }
  e.runFor(time);
  return { t: e.t, scenario: e.scenarioId, mode: e.mode };
}, { sets, suggested: args.includes('--suggested'), time: Number(time) });
await page.waitForTimeout(1500);   // one number scan, so every readout shows the paused state
await page.screenshot({ path: out });
await browser.close(); server.close();
console.log(`captured ${out}: scenario ${state.scenario}, t = ${state.t}, mode ${state.mode}, ${width}x${height}, ${theme}`);
