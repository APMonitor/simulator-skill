// loadpath.mjs <app-id>: a scenario's run must not depend on how it was loaded.
//   A  first, on a fresh engine
//   B  from the selector after another scenario ran
//   C  after Reset part-way through
//   D  with a learner setting made before Run  vs  the same setting carried through Reset
// The reproducibility check in run.mjs compares two fresh engines, so it cannot
// see these. Learners hit them every time they change scenario or press Reset.
// Usual causes: a start-up hook or zero-time postStep reading outputs left by
// the previous run, a per-engine field that survives a reset, instrument or
// estimator history that is not rebuilt.
import { Engine, loadSpec, spanOf, run, hash } from './lib.mjs';

const id = process.argv[2];
if (!id) { console.error('usage: node tests/loadpath.mjs <app-id>'); process.exit(2); }
const spec = await loadSpec(id);
const ids = spec.scenarios.map((s) => s.id);
let bad = 0;
for (const [i, sid] of ids.entries()) {
  const sc = spec.scenarios[i], T = spanOf(spec, sc);
  const a = run(new Engine(spec).selectScenario(sid), T);
  const b = new Engine(spec); b.selectScenario(ids[(i + 1) % ids.length]); run(b, T / 2); b.selectScenario(sid); run(b, T);
  const c = new Engine(spec); c.selectScenario(sid); run(c, T / 2); c.restart(); run(c, T);
  // D: one learner setting (the first tuning control, nudged) set before Run, and carried through Reset.
  const key = Object.keys(spec.controls).find((k) => spec.controls[k].kind === 'tuning');
  const nudge = (e) => e.setControl(key, e.controls[key] + (spec.controls[key].step ?? 1));
  const d1 = new Engine(spec); d1.selectScenario(sid); nudge(d1); run(d1, T);
  const d2 = new Engine(spec); d2.selectScenario(sid); run(d2, T / 2); nudge(d2); d2.restart(); run(d2, T);
  const [ha, hb, hc, h1, h2] = [a, b, c, d1, d2].map((e) => hash(e).md5.slice(0, 10));
  const ok = ha === hb && ha === hc && h1 === h2;
  if (!ok) bad++;
  console.log(`${ok ? '✓' : '✗'} ${sid.padEnd(18)} A ${ha}  B ${hb}  C ${hc}   D before-Run ${h1}  via-Reset ${h2}`);
}
console.log(bad ? `${bad} scenario(s) depend on the load path` : `all ${ids.length} scenarios load the same way on every path`);
process.exit(bad ? 1 : 0);
