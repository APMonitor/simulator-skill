// run.mjs: the headless verification suite.
//   node tests/run.mjs <app-id> [<app-id> ...]
// Exit code 1 on any failure. Every app passes this before anyone looks at it
// in a browser, and again after every change.
//
// Generic checks (every app):
//   contract      required spec fields, CSV columns vs the sample row, every
//                 loop and trend plots a logged column, no comma in a string cell
//   content       scenario count, briefing (what/why/how/pro), predict and
//                 explain, a challenge with a target and suggested settings,
//                 Model dialog minimums
//   behavior      steady scenario holds, MANUAL <-> AUTO bumpless, actuators
//                 inside bounds, no NaN, exact replay, timing multiples
//   completion    selecting a case earns nothing, the scripted learner earns it
// then the app's own spec.tests.
import { Engine } from '../framework/core/engine.js';

const ids = process.argv.slice(2);
if (!ids.length) { console.error('usage: node tests/run.mjs <app-id> ...'); process.exit(2); }

const MIN_SCENARIOS = Number(process.env.MIN_SCENARIOS ?? 8);   // teaching cases, the challenge is extra
let failed = 0, passed = 0;
const num = (v) => (typeof v === 'number' ? (Number.isFinite(v) ? +v.toPrecision(6) : String(v)) : v);
function check(name, ok, detail = '') {
  if (ok) passed++; else failed++;
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok || detail === '' ? '' : `  [${detail}]`}`);
}
const strip = (html) => String(html ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

for (const id of ids) {
  const { spec } = await import(new URL(`../apps/${id}/src/index.js`, import.meta.url));
  console.log(`\n${spec.title}  (${spec.id})`);
  const T = spec.timing, C = spec.check || {};

  // ---- contract -----------------------------------------------------------
  const required = ['id', 'title', 'states', 'params', 'init', 'derivatives', 'outputs', 'createController', 'control',
    'manualFollow', 'isSaturated', 'timing', 'controls', 'loops', 'csv', 'sample', 'scene', 'learn', 'model', 'scenarios', 'tests'];
  const missing = required.filter((k) => spec[k] === undefined);
  check('spec declares every required field', missing.length === 0, missing.join(', '));
  if (missing.length) continue;

  const mult = (a) => Math.abs(a / T.dt - Math.round(a / T.dt)) < 1e-9;
  check('control and log periods are whole multiples of the physics step', mult(T.ctrlDt || T.dt) && mult(T.logDt || T.dt));

  const eng = new Engine(spec);
  const row = spec.sample(eng);
  const cols = spec.csv.columns;
  const extra = Object.keys(row).filter((k) => !cols.includes(k)), absent = cols.filter((k) => !(k in row));
  check('CSV columns and the sample row agree', extra.length === 0 && absent.length === 0, [...extra.map((k) => `+${k}`), ...absent.map((k) => `-${k}`)].join(' '));
  check('the CSV starts with the time column', cols[0] === spec.csv.timeColumn);
  const loopCols = spec.loops.flatMap((l) => [l.sp.column, l.pv.column, l.mv.column, l.mv.satColumn, ...(l.aux || []).map((a) => a.column), ...(l.mv.aux || []).map((a) => a.column)]).filter(Boolean);
  const trendCols = (spec.trends || []).flatMap((s) => s.series.map((x) => x.column));
  const unlogged = [...loopCols, ...trendCols].filter((c) => !cols.includes(c));
  check('every loop and trend series plots a logged column', unlogged.length === 0, unlogged.join(', '));
  const kinds = Object.entries(spec.controls).filter(([, d]) => !['setpoint', 'manual', 'tuning', 'option'].includes(d.kind)).map(([k]) => k);
  check('every control has a kind (setpoint / manual / tuning / option)', kinds.length === 0, kinds.join(', '));
  const beginner = Object.values(spec.controls).filter((d) => !d.advanced).map((d) => d.kind);
  check('Beginner mode shows a setpoint, a manual station and tuning', ['setpoint', 'manual', 'tuning'].every((k) => beginner.includes(k)));

  // ---- content ------------------------------------------------------------
  const scs = spec.scenarios;
  const teaching = scs.filter((s) => !s.challenge), challenges = scs.filter((s) => s.challenge);
  check(`at least ${MIN_SCENARIOS} teaching scenarios, each with an id and a name`,
    teaching.length >= MIN_SCENARIOS && scs.every((s) => s.id && s.name) && new Set(scs.map((s) => s.id)).size === scs.length, `${teaching.length}`);
  check('a challenge exists with a target and suggested settings',
    challenges.length >= 1 && challenges.every((s) => s.challengeTarget && s.suggested));
  const noInfo = scs.filter((s) => !(s.info && s.info.what && s.info.why && Array.isArray(s.info.how) && s.info.how.length >= 2 && s.info.pro)).map((s) => s.id);
  check('every scenario has a briefing (what / why / how / pro)', noInfo.length === 0, noInfo.join(', '));
  const noLearn = scs.filter((s) => !(s.learn?.predict && s.learn?.explain)).map((s) => s.id);
  check('every scenario has its own predict and explain', noLearn.length === 0, noLearn.join(', '));
  const spoiled = scs.filter((s) => s.info && s.learn?.predict && strip(s.info.what) === strip(s.learn.predict)).map((s) => s.id);
  check('no briefing repeats its predict question', spoiled.length === 0, spoiled.join(', '));
  const m = spec.model;
  check('the Model dialog has at least 3 equations, 4 variables and 3 assumptions',
    m.equations?.length >= 3 && m.variables?.length >= 4 && m.assumptions?.length >= 3);
  const live = m.liveValues ? m.liveValues(eng) : {};
  const deadKeys = (m.variables || []).filter((v) => v.key && !(v.key in live)).map((v) => v.key);
  check('every Model variable has a live value', deadKeys.length === 0, deadKeys.join(', '));

  // ---- behavior -----------------------------------------------------------
  const finiteRow = (e) => Object.entries(spec.sample(e)).find(([k, v]) => typeof v === 'number' && !Number.isFinite(v));
  const span = (s) => s.challenge ? (C.challengeSpan ?? 3 * T.trendWindow) : Math.max(2 * T.trendWindow, ...(s.events || []).map((e) => e.t + T.trendWindow));

  { // steady scenario holds its equilibrium (run only up to its first event)
    const sid = C.equilibriumScenario ?? scs.find((s) => s.mode === 'auto')?.id ?? scs[0].id;
    const e = new Engine(spec); e.selectScenario(sid);
    const first = Math.min(...(e.scenario.events || []).map((x) => x.t), Infinity);
    const hold = Math.min(C.equilibriumSpan ?? T.trendWindow, first - 5 * T.dt);
    const l = spec.loops[0];
    const col = C.equilibriumColumn ?? l.pv.column;   // judge the true value where one is logged
    const start = spec.sample(e)[col];
    e.runFor(hold);
    const drift = Math.abs(spec.sample(e)[col] - start);
    check(`steady scenario "${sid}" holds its equilibrium for ${num(hold)} ${T.timeUnit}`, drift <= (l.band ?? 1) * 0.1, `drift ${num(drift)} from ${num(start)}`);
  }

  { // bumpless transfers, both directions
    // AUTO -> MANUAL: the output must not move at the switch. Then the operator
    // moves the manual station a tenth of its range, as operators do, and
    // MANUAL -> AUTO must continue from that value. Without the move, a loop
    // at steady state passes even when the controller does not track in MANUAL.
    const sid = C.equilibriumScenario ?? scs.find((s) => s.mode === 'auto')?.id ?? scs[0].id;
    const at = C.bumplessAt ?? T.trendWindow / 10;   // keep it off scripted event times
    const scan = T.ctrlDt || T.dt;
    const l = spec.loops[0], mv = l.mv.column;
    const a = new Engine(spec), b = new Engine(spec);
    for (const e of [a, b]) e.selectScenario(sid);
    a.runFor(at); b.runFor(at);
    const range = (l.mv.max ?? 1) - (l.mv.min ?? 0);
    // A twin that stays in AUTO gives the size of an ordinary scan-to-scan
    // move. It, and the whole excursion below, must end before the scenario's
    // first scripted event: a scripted setpoint step inside the window would
    // read as a bump, or (worse) inflate the tolerance until nothing fails.
    const firstEvent = Math.min(...(a.scenario.events || []).map((x) => x.t), Infinity);
    const need = at + 2 * scan + at / 2 + 2 * scan;
    check('the bumpless window ends before the first scripted event', need < firstEvent, `needs ${num(need)}, first event at ${num(firstEvent)}`);
    const nTwin = Math.max(1, Math.min(50, Math.floor((firstEvent - at) / scan) - 1));
    const twin = []; let last = spec.sample(b)[mv];
    for (let k = 0; k < nTwin; k++) { b.runFor(scan); const u = spec.sample(b)[mv]; twin.push(Math.abs(u - last)); last = u; }
    const tol = Math.max(0.005 * range, 3 * Math.max(...twin));

    const u0 = spec.sample(a)[mv];
    a.setMode('manual'); a.runFor(2 * scan);
    const jumpOut = Math.abs(spec.sample(a)[mv] - u0);
    check('AUTO to MANUAL transfers without an actuator jump', jumpOut <= tol, `jump ${num(jumpOut)}, tolerance ${num(tol)}`);

    const key = Object.keys(spec.manualFollow(a) || {})[0];
    const def = spec.controls[key], sc = def.scale ?? 1;
    const now = a.controls[key] * sc, step = 0.1 * (def.max - def.min);
    a.setControl(key, (now + step <= def.max ? now + step : now - step) / sc);
    a.runFor(at / 2);
    const u1 = spec.sample(a)[mv];
    a.setMode('auto'); a.runFor(2 * scan);
    const jumpIn = Math.abs(spec.sample(a)[mv] - u1);
    check('the operator\'s manual move reaches the actuator', Math.abs(u1 - u0) > 0.05 * range, `moved ${num(u1 - u0)}`);
    check('MANUAL to AUTO continues from the operator\'s output', jumpIn <= Math.max(tol, 0.02 * range), `jump ${num(jumpIn)}`);
  }

  { // every scenario: finite, inside actuator bounds, exact replay, comma-free strings
    let bad = null, out = null, replay = null, comma = null;
    for (const s of scs) {
      const run = () => { const e = new Engine(spec); e.selectScenario(s.id); const n = Math.round(span(s) / T.dt);
        for (let k = 0; k < n; k++) { e._step(T.dt); if (spec.stopWhen?.(e)) break;
          if (k % 20 === 0) { const f = finiteRow(e); if (f && !bad) bad = `${s.id}: ${f[0]} at t=${num(e.t)}`;
            for (const l of spec.loops) { const u = spec.sample(e)[l.mv.column];
              if (l.mv.min !== undefined && (u < l.mv.min - 1e-9 || u > l.mv.max + 1e-9) && !out) out = `${s.id}: ${l.mv.column} = ${num(u)} at t=${num(e.t)}`; } } }
        return e; };
      const a = run(), b = run();
      if (a.toCSV() !== b.toCSV() && !replay) replay = s.id;
      for (const c of spec.csv.stringColumns || []) if (String(spec.sample(a)[c]).includes(',') && !comma) comma = `${s.id}: ${c}`;
    }
    check('all scenarios run without NaN or infinity', bad === null, bad || '');
    check('no actuator leaves its configured bounds', out === null, out || '');
    check('the same scenario on a fresh engine reproduces the run exactly', replay === null, replay || '');
    check('no string column contains a comma', comma === null, comma || '');
  }

  { // CSV vs what the trends read
    const e = new Engine(spec); e.selectScenario(scs[0].id); e.runFor(Math.min(span(scs[0]), 5 * T.trendWindow));
    const lines = e.toCSV().trim().split('\n'); const head = lines[0].split(',');
    const l = spec.loops[0]; const i = head.indexOf(l.pv.column);
    const lastCsv = Number(lines.at(-1).split(',')[i]), lastTrend = e.historian.latest(l.pv.column);
    check('exported CSV values match what the trends plot', head.length === cols.length && Math.abs(lastCsv - lastTrend) <= 1e-9 * Math.max(1, Math.abs(lastTrend)), `${lastCsv} vs ${lastTrend}`);
  }

  // ---- completion ---------------------------------------------------------
  {
    const undeclared = scs.filter((s) => !(s.completion?.kind && s.completion?.outcome && s.completion?.require && typeof s.completion?.done === 'function')).map((s) => s.id);
    check('every scenario declares a completion rule (kind, outcome, require, done)', undeclared.length === 0, undeclared.join(', '));
    if (!undeclared.length) {
      const free = [], unearned = [], shipped = [];
      for (const s of scs) {
        const e = new Engine(spec); e.selectScenario(s.id);
        if (s.completion.done(e)) free.push(s.id);
        const w = new Engine(spec); w.selectScenario(s.id);
        (s.completion.walk ?? ((x) => x.runFor(span(s))))(w);
        if (!s.completion.done(w)) unearned.push(s.id);
        if (s.challenge && !s.completion.shippedPasses) { const d = new Engine(spec); d.selectScenario(s.id); d.runFor(span(s)); if (s.completion.done(d)) shipped.push(s.id); }
      }
      check('selecting a scenario earns nothing', free.length === 0, free.join(', '));
      check('a learner who does what the rule says earns it', unearned.length === 0, unearned.join(', '));
      check('no challenge is met by its shipped settings', shipped.length === 0, shipped.join(', '));
    }
  }

  // ---- the app's own tests ------------------------------------------------
  for (const t of spec.tests) {
    let res;
    try { res = t.run(new Engine(spec)); } catch (err) { res = { pass: false, value: String(err.message || err) }; }
    check(t.name, !!res.pass, res.pass ? '' : `value = ${num(res.value)}`);
  }
}

console.log(`\n${'─'.repeat(64)}\n${failed === 0 ? `all ${passed} checks passed` : `${failed} of ${passed + failed} checks FAILED`}`);
process.exit(failed ? 1 : 0);
