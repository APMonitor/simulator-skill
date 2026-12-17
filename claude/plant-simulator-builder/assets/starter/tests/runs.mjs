// runs.mjs <app-id> [suggested] [--save file | --compare file]
// One md5 per scenario of the logged CSV: the bit-identity tool.
//
// Use it around any change that is supposed to leave behavior alone (a text
// edit, a scene edit, moving a module into the shared core, a refactor):
//   node tests/runs.mjs my-app --save /tmp/before.json
//   ... make the change ...
//   node tests/runs.mjs my-app --compare /tmp/before.json
// Run it with `suggested` as well, so the challenge on its suggested settings
// is covered. Always check that every line reports more than one row: a hash
// of a single row proves nothing.
import { readFileSync, writeFileSync } from 'node:fs';
import { Engine, loadSpec, spanOf, run, hash } from './lib.mjs';

const args = process.argv.slice(2);
const id = args[0];
if (!id) { console.error('usage: node tests/runs.mjs <app-id> [suggested] [--save f | --compare f]'); process.exit(2); }
const suggested = args.includes('suggested');
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const spec = await loadSpec(id);
const out = {};
for (const sc of spec.scenarios) {
  const e = new Engine(spec); e.selectScenario(sc.id);
  if (suggested && sc.suggested) e.applySuggested();
  const h = hash(run(e, spanOf(spec, sc)));
  out[sc.id] = `${h.md5} rows=${h.rows}`;
  if (h.rows < 2) { console.error(`${sc.id}: only ${h.rows} row(s) hashed`); process.exitCode = 1; }
}
const save = flag('--save'), cmp = flag('--compare');
if (save) writeFileSync(save, JSON.stringify(out, null, 1));
if (cmp) {
  const before = JSON.parse(readFileSync(cmp, 'utf8'));
  const moved = Object.keys(out).filter((k) => out[k] !== before[k]);
  console.log(moved.length ? `MOVED: ${moved.join(', ')}` : `identical: all ${Object.keys(out).length} scenarios`);
  process.exit(moved.length ? 1 : 0);
}
console.log(JSON.stringify(out, null, 1));
