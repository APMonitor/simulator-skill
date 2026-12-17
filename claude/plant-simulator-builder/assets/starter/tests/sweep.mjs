// sweep.mjs <app-id> [seeds=30]: the challenge on shipped and suggested
// settings, over the default seed and N more, at the native physics step and
// at half of it. The shipped settings must fail everywhere and the suggested
// settings should pass everywhere. A suggested miss on a wider seed is not
// hidden by loosening the target: fix the suggestion, or record the seed as a
// documented robustness boundary.
import { Engine, loadSpec, spanOf, run } from './lib.mjs';

const id = process.argv[2], N = Number(process.argv[3] ?? 30);
if (!id) { console.error('usage: node tests/sweep.mjs <app-id> [seeds]'); process.exit(2); }
const base = await loadSpec(id);
let surprises = 0;
for (const sc of base.scenarios.filter((s) => s.challenge)) {
  for (const half of [false, true]) {
    const tally = { shipped: 0, suggested: 0 }, misses = [];
    const seeds = [null, ...Array.from({ length: N }, (_, i) => i)];
    for (const seed of seeds) {
      for (const which of ['shipped', 'suggested']) {
        const scenarios = base.scenarios.map((s) => (s.id === sc.id && seed !== null ? { ...s, seed } : s));
        const spec = { ...base, scenarios, timing: { ...base.timing, dt: half ? base.timing.dt / 2 : base.timing.dt } };
        const e = new Engine(spec); e.selectScenario(sc.id);
        if (which === 'suggested') e.applySuggested();
        run(e, spanOf(spec, sc));
        const pass = !!e.scenario.completion.done(e);
        if (pass) tally[which]++;
        if ((which === 'suggested') !== pass) misses.push(`${which} seed ${seed ?? 'default'}`);
      }
    }
    surprises += misses.length;
    console.log(`${sc.id} · ${half ? 'half step' : 'native step'} · shipped passes ${tally.shipped}/${seeds.length} · suggested passes ${tally.suggested}/${seeds.length}${misses.length ? ` · ${misses.join('; ')}` : ''}`);
  }
}
process.exit(surprises ? 1 : 0);
