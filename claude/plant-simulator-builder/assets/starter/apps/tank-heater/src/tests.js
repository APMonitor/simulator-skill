/* tests.js: the app's own algebraic and behavioral checks (spec.tests).
 * The generic suite runs these beside its own. Each returns { pass, value }.
 * Minimum set for any app: an equilibrium test, a sign test per actuator, a
 * controller-direction test, a conservation test, a step-halving test, the
 * truth boundary, and both halves of the challenge. */
import { Engine } from '../../../framework/core/engine.js';
import { heatFlow, valveForSteady, steadyTemp, derivatives, params as P } from './model.js';
import { feedforward } from './controller.js';
import { PACKET_KEYS } from './sensors.js';
import { challengeResult, CH } from './challenge.js';

const defaults = () => Object.fromEntries(Object.entries(P).map(([k, d]) => [k, d.value]));
const D0 = { feedFlow: 5, feedTemp: 20 };

export const tests = [
  {
    name: 'equilibrium: the design valve position gives zero net heat flow at 60 °C',
    run() {
      const p = defaults(); const v = valveForSteady(60, p, D0);
      const q = heatFlow(60, v, p, D0);
      return { pass: Math.abs(q) < 1e-9 && Math.abs(steadyTemp(v, p, D0) - 60) < 1e-9, value: q };
    },
  },
  {
    name: 'sign: more steam valve heats the tank',
    run() {
      const p = defaults(); const v = valveForSteady(60, p, D0);
      const q = heatFlow(60, v + 0.05, p, D0);
      return { pass: q > 0, value: q };
    },
  },
  {
    name: 'sign: more feed flow and colder feed both cool the tank',
    run() {
      const p = defaults(); const v = valveForSteady(60, p, D0);
      const a = heatFlow(60, v, p, { feedFlow: 6, feedTemp: 20 }), b = heatFlow(60, v, p, { feedFlow: 5, feedTemp: 10 });
      return { pass: a < 0 && b < 0, value: Math.max(a, b) };
    },
  },
  {
    name: 'controller direction: a temperature below setpoint opens the valve',
    run(engine) {
      engine.selectScenario('pi');
      const before = engine.ctl.vCmdPct;
      engine.withOrigin('scenario', () => engine.setControl('T_sp', 62));
      engine.runFor(5);
      return { pass: engine.ctl.vCmdPct > before + 1, value: engine.ctl.vCmdPct - before };
    },
  },
  {
    name: 'derivatives is pure: two calls at the same state give the same result and leave the state alone',
    run(engine) {
      engine.selectScenario('pi'); engine.runFor(100);
      const y = Float64Array.from(engine.y), y0 = Float64Array.from(y);
      const a = new Float64Array(y.length), b = new Float64Array(y.length);
      const c = { S: engine.S, p: engine.params, d: engine.disturbances, ctl: engine.ctl, engine };
      const ctl0 = JSON.stringify({ v: engine.ctl.vCmd, t: engine.ctl.tripped });
      derivatives(engine.t, y, a, c); derivatives(engine.t, y, b, c);
      const same = a.every((x, i) => x === b[i]) && y.every((x, i) => x === y0[i])
        && ctl0 === JSON.stringify({ v: engine.ctl.vCmd, t: engine.ctl.tripped });
      return { pass: same, value: same ? 0 : 1 };
    },
  },
  {
    name: 'conservation: stored energy changes by what crossed the boundary over a disturbed run',
    run(engine) {
      engine.selectScenario('pi');
      const { S, params: p } = engine;
      const U0 = p.M * p.cp * engine.y[S.T];
      engine.runFor(1800);
      const residual = p.M * p.cp * engine.y[S.T] - U0 - engine.y[S.E];
      return { pass: Math.abs(residual) < 1e-6 * Math.abs(U0), value: residual };
    },
  },
  {
    name: 'refinement: halving the physics step moves the cold-feed dip by less than 0.02 °C',
    run(engine) {
      const dip = (spec) => {
        const e = new Engine(spec); e.selectScenario('pi'); e.setParam('noise', 0); e.runFor(900);
        let worst = 0;
        for (let k = 0; k < 900; k++) { e.runFor(1); worst = Math.max(worst, e.controls.T_sp - e.out.T); }
        return worst;
      };
      const s = engine.spec;
      const a = dip(s), b = dip({ ...s, timing: { ...s.timing, dt: s.timing.dt / 2 } });
      return { pass: Math.abs(a - b) < 0.02, value: a - b };
    },
  },
  {
    name: 'truth boundary: the measurement packet carries only its declared keys',
    run(engine) {
      engine.selectScenario('pi'); engine.runFor(10);
      const keys = Object.keys(engine.ctl.meas).sort().join(',');
      return { pass: keys === [...PACKET_KEYS].sort().join(','), value: keys };
    },
  },
  {
    name: 'truth boundary: a hidden parameter reaches the controller only through a measurement',
    run(engine) {
      // Two plants that differ in a parameter no instrument reads directly.
      // For the first few scans their measurements are still equal (the pipe
      // delay is 20 s and the noise is off), so the controller outputs must be
      // equal too. A controller that peeks at the plant's parameter differs at
      // once. Run several scans: a test that ends before the first scan after
      // priming proves nothing.
      const first = (Qmax) => {
        const e = new Engine(engine.spec); e.selectScenario('pi');
        e.setParam('noise', 0); e.setControl('ff', 'on');
        e.withOrigin('system', () => { e.params.Qmax = Qmax; });   // changed behind the controller's back
        e.runFor(5);
        return e.ctl.vCmdPct;
      };
      const a = first(1500), b = first(2000);
      const ffIsNominal = Math.abs(feedforward(60, 5) - 100 * 5 * 4.18 * 40 / 1500) < 1e-12;
      return { pass: Math.abs(a - b) < 1e-9 && ffIsNominal, value: a - b };
    },
  },
  {
    name: 'protection: the high-temperature trip latches and closes the steam valve',
    run(engine) {
      engine.selectScenario('half-flow');
      engine.runFor(4000);
      const tripped = !!engine.flags.trip && engine.ctl.tripped;
      return { pass: tripped && engine.t > 1000 && engine.t < 1500, value: engine.t };
    },
  },
  {
    name: 'infeasible case: 85 °C is out of reach with 5 °C feed at any valve position',
    run() {
      const p = defaults();
      const best = steadyTemp(1, p, { feedFlow: 5, feedTemp: 5 });
      return { pass: best < 85, value: best };
    },
  },
  {
    name: 'challenge: the shipped settings fail the complete verdict',
    run(engine) {
      engine.selectScenario('challenge'); engine.runFor(CH.end);
      const r = challengeResult(engine);
      return { pass: r.complete && !r.pass, value: r.text };
    },
  },
  {
    name: 'challenge: the suggested settings pass the complete verdict',
    run(engine) {
      engine.selectScenario('challenge'); engine.applySuggested(); engine.runFor(CH.end);
      const r = challengeResult(engine);
      return { pass: r.pass, value: r.text };
    },
  },
  {
    name: 'challenge: feedback alone and feedforward alone both fail (each half is necessary)',
    run(engine) {
      const play = (set) => { const e = new Engine(engine.spec); e.selectScenario('challenge');
        for (const [k, v] of Object.entries(set)) e.setControl(k, v); e.runFor(CH.end); return challengeResult(e); };
      const a = play({ Kc: 8, tauI: 250 }), b = play({ ff: 'on' });
      return { pass: !a.pass && !b.pass, value: `${a.text} | ${b.text}` };
    },
  },
];
