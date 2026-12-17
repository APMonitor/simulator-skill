// measure.mjs: regenerates every number the app's texts quote.
//   node apps/tank-heater/checks/measure.mjs          print
//   node apps/tank-heater/checks/measure.mjs --write  also write benchmark.json
// Each entry names its scenario and the instant or window it was read at.
// Run it again after any change to the model, controller or scenarios, then
// correct the texts. A number in prose that this script cannot reproduce is a defect.
import { writeFileSync } from 'node:fs';
import { Engine } from '../../../framework/core/engine.js';
import { spec } from '../src/index.js';
import { challengeResult } from '../src/challenge.js';

const r = (x, n = 2) => +x.toFixed(n);

/** Run a scenario as shipped (optionally with learner settings made before Run). */
function play(id, { set = {}, span, suggested = false } = {}) {
  const e = new Engine(spec);
  e.selectScenario(id);
  for (const [k, v] of Object.entries(set)) e.setControl(k, v);
  if (suggested) e.applySuggested();
  const trace = [];
  const n = Math.round(span / 1);
  for (let k = 0; k < n; k++) {
    const alive = e.runFor(1);
    trace.push({ t: e.t, T: e.out.T, Tm: e.out.Tmeas, v: e.ctl.vCmdPct, sp: e.controls.T_sp });
    if (!alive) break;
  }
  return { e, trace };
}
const at = (trace, t) => trace.find((p) => p.t >= t - 1e-9);
const between = (trace, a, b) => trace.filter((p) => p.t >= a && p.t <= b);
const travel = (tr) => tr.reduce((s, p, i) => (i ? s + Math.abs(p.v - tr[i - 1].v) : 0), 0);
const lastOutside = (tr, band) => { let t = null; for (const p of tr) if (Math.abs(p.sp - p.T) > band) t = p.t; return t; };

const out = {};

{ // 1 · step test
  const { trace } = play('step', { span: 3000 });
  const T0 = at(trace, 60).T, Tf = trace.at(-1).T;
  const t63 = trace.find((p) => p.t > 60 && p.Tm - T0 >= 0.632 * (Tf - T0)).t - 60;
  const t28 = trace.find((p) => p.t > 60 && p.Tm - T0 >= 0.283 * (Tf - T0)).t - 60;
  out.step = { T_before: r(T0), T_final_at_3000s: r(Tf), rise: r(Tf - T0), gain_C_per_pct: r((Tf - T0) / 10, 3),
    t28_s: t28, t63_s: t63, tau_s: r(1.5 * (t63 - t28), 0), deadtime_s: r(t63 - 1.5 * (t63 - t28), 0) };
}
{ // 2 · half flow in manual
  const { e, trace } = play('half-flow', { span: 4000 });
  out.halfFlow = { tripped: !!e.flags.trip, trip_time_s: r(e.t, 0), minutes_after_change: r((e.t - 60) / 60, 1),
    T_at_600s: r(at(trace, 600).T), hold_temp_if_no_trip: r(e.out.holdTemp, 1), delay_s: r(e.out.delay, 0) };
}
{ // 3 · P only
  const { trace } = play('p-only', { span: 1500 });
  out.pOnly = { T_at_1500s: r(trace.at(-1).T), offset: r(65 - trace.at(-1).T), valve_at_1500s: r(trace.at(-1).v, 1) };
}
{ // 4 · PI
  const { trace } = play('pi', { span: 1800 });
  const a = between(trace, 60, 900), b = between(trace, 900, 1800);
  out.pi = { T_at_890s: r(at(trace, 890).T), within_1p5_after_step_s: lastOutside(a, 1.5) - 60,
    cold_feed_dip: r(Math.max(...b.map((p) => p.sp - p.T))), dip_time_s: b.reduce((m, p) => (p.sp - p.T > m.sp - m.T ? p : m)).t - 900,
    T_at_1800s: r(trace.at(-1).T), valve_at_890s: r(at(trace, 890).v, 1), valve_at_1800s: r(trace.at(-1).v, 1) };
}
{ // 5 · noise and the filter: travel over the first 300 s, before the disturbance
  const row = (tauF) => { const { trace } = play('noise', { set: { tauF }, span: 900 }); const b = between(trace, 300, 900);
    return { tauF, travel_0_300s: r(travel(between(trace, 0, 300)), 0), peak_dev_after_flow_step: r(Math.max(...b.map((p) => Math.abs(p.sp - p.T)))) }; };
  out.noise = [row(0), row(10), row(40)];
}
{ // 6 · low flow
  const row = (Kc) => { const { trace } = play('low-flow', { set: { Kc }, span: 3000 }); const tail = between(trace, 2400, 3000);
    return { Kc, swing_2400_3000s: r(Math.max(...tail.map((p) => p.T)) - Math.min(...tail.map((p) => p.T))),
      valve_swing: r(Math.max(...tail.map((p) => p.v)) - Math.min(...tail.map((p) => p.v)), 1) }; };
  const { e } = play('low-flow', { span: 200 });
  out.lowFlow = { delay_at_2kgs_s: r(e.out.delay, 0), rows: [row(12), row(6), row(4)] };
  const d = play('low-flow', { span: 50 }).e;
  out.lowFlow.delay_at_design_s = r(d.out.delay, 0);
}
{ // 7 · out of reach
  const { trace } = play('out-of-reach', { span: 1800 });
  const hot = between(trace, 60, 900), back = between(trace, 901, 1800);   // 901: the row at 900 still carries the old setpoint
  out.outOfReach = { T_at_900s: r(at(trace, 900).T), valve_at_900s: r(at(trace, 900).v, 1),
    first_at_100pct_s: hot.find((p) => p.v >= 99.999)?.t ?? null,
    back_within_1p5_s: lastOutside(back, 1.5) - 900, undershoot: r(Math.max(...back.map((p) => p.sp - p.T))),
    valve_leaves_100_after_s: r(back.find((p) => p.v < 99.999).t - 900, 0) };
}
{ // 8 · feedforward
  const row = (ff) => { const { trace } = play('feedforward', { set: { ff }, span: 1200 });
    const a = between(trace, 60, 600), b = between(trace, 600, 1200);
    return { ff, peak_dev_flow_up: r(Math.max(...a.map((p) => Math.abs(p.sp - p.T)))), peak_dev_flow_back: r(Math.max(...b.map((p) => Math.abs(p.sp - p.T)))) }; };
  out.feedforward = [row('off'), row('on')];
}
{ // 9 · challenge
  const row = (label, opt) => { const { e } = play('challenge', { span: spec.check.challengeSpan, ...opt }); const c = challengeResult(e);
    return { label, pass: c.pass, in_band_pct: r(100 * c.inBand, 1), worst: r(c.worst), travel: r(c.travel, 0) }; };
  out.challenge = [row('shipped', {}), row('suggested', { suggested: true }),
    row('best feedback only (Kc 12 · tauI 200)', { set: { Kc: 12, tauI: 200 } }), row('feedforward with shipped tuning', { set: { ff: 'on' } })];
}

console.log(JSON.stringify(out, null, 1));
if (process.argv.includes('--write')) writeFileSync(new URL('./benchmark.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
