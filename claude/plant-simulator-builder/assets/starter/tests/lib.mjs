// lib.mjs: helpers shared by the headless tools.
import { createHash } from 'node:crypto';
import { Engine } from '../framework/core/engine.js';

export async function loadSpec(id) {
  return (await import(new URL(`../apps/${id}/src/index.js`, import.meta.url))).spec;
}

/** Default run length of a scenario, in the app's time unit. */
export function spanOf(spec, sc) {
  const T = spec.timing;
  if (sc.challenge) return spec.check?.challengeSpan ?? 3 * T.trendWindow;
  return Math.max(2 * T.trendWindow, ...(sc.events || []).map((e) => e.t + T.trendWindow));
}

export function run(e, span) {
  const dt = e.spec.timing.dt, n = Math.round(span / dt);
  for (let k = 0; k < n; k++) { e._step(dt); if (e.spec.stopWhen?.(e)) break; }
  return e;
}

/** md5 of a run's CSV. Wall-clock columns (named *_us or *wall*) are dropped:
 *  a timing benchmark differs between two fresh engines and is not a defect. */
export function hash(e) {
  const lines = e.toCSV().trim().split('\n');
  const head = lines[0].split(',');
  const drop = new Set(head.map((h, i) => (/_us$|wall/.test(h) ? i : -1)).filter((i) => i >= 0));
  const text = lines.map((l) => l.split(',').filter((_, i) => !drop.has(i)).join(',')).join('\n');
  return { md5: createHash('md5').update(text).digest('hex'), rows: lines.length - 1 };
}

export { Engine };
