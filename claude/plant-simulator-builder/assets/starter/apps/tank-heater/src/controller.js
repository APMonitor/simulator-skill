/* controller.js: one temperature loop on the steam valve.
 *
 * Feedback: the shared velocity-form PID on the filtered measured temperature.
 * Feedforward (optional): a static energy balance on the measured feed flow,
 * written into the PID's bias so the feedback trims around it. The
 * feedforward uses the controller's own nominal constants (NOMINAL), never
 * the plant's live parameters, so a learner's parameter change is a model
 * mismatch the feedback has to absorb.
 */
import { PID } from '../../../framework/core/pid.js';
import { clamp, lag } from '../../../framework/core/numeric.js';
import { makeInstruments, readPacket } from './sensors.js';

export const NOMINAL = { cp: 4.18, Qmax: 1500, feedTemp: 20 };

export function createController(engine) {
  const { controls: c, disturbances: d } = engine;
  const v0 = engine.y[engine.S.v] * 100;
  // Seed the bias before reset(v0), so the first scan with the feedforward
  // on does not add it a second time on top of the seeded output.
  const ffOn = c.ff === 'on';
  const ff0 = ffOn ? feedforward(c.T_sp, d.feedFlow) : 0;
  const ctl = {
    pid: new PID({ uMin: 0, uMax: 100, uBias: ff0 }).reset(v0),
    inst: null, meas: null, pvFilt: null,
    vCmd: v0 / 100, vCmdPct: v0, ffPct: ff0, ffOn,
    tripped: false,
  };
  engine.ctl = ctl;                 // the instruments read the fresh state
  ctl.inst = makeInstruments(engine);
  return ctl;
}

/** Feedforward valve position, %, from the measured feed flow. */
export function feedforward(sp, feedFlow) {
  return 100 * feedFlow * NOMINAL.cp * (sp - NOMINAL.feedTemp) / NOMINAL.Qmax;
}

export function control(engine, dt) {
  const { controls: c, ctl } = engine;
  const m = readPacket(engine);
  ctl.meas = m;

  // Measurement filter: trades valve wear from noise against added lag.
  ctl.pvFilt = ctl.pvFilt === null ? m.T : lag(ctl.pvFilt, m.T, c.tauF, dt);
  const pv = ctl.pvFilt;

  const ffOn = c.ff === 'on';
  const ff = ffOn ? feedforward(c.T_sp, m.feedFlow) : 0;
  // Switching the feedforward in or out is a structure change and must not
  // bump the valve: the integral absorbs the step in the bias on that scan.
  // A change in the feedforward's value while it is on passes straight through.
  if (ffOn !== ctl.ffOn) { ctl.pid.I -= ff - ctl.ffPct; ctl.ffOn = ffOn; }
  ctl.ffPct = ff;
  ctl.pid.set({ Kc: c.Kc, tauI: c.tauI > 0 ? c.tauI : Infinity, tauD: c.tauD, dFilter: c.tauD / 8, uBias: ff });

  if (engine.mode === 'auto') {
    ctl.vCmdPct = ctl.pid.update(c.T_sp, pv, dt);
  } else {
    ctl.vCmdPct = clamp(c.v_manual * 100, 0, 100);
    ctl.pid.track(c.T_sp, pv, ctl.vCmdPct, dt);   // keeps MANUAL to AUTO bumpless
  }
  ctl.vCmd = ctl.vCmdPct / 100;
}

/** In AUTO the manual station follows the requested output (before any cap). */
export function manualFollow(engine) {
  return { v_manual: engine.ctl.vCmdPct / 100 };
}

/** Out of room: read from the command and the actuator's own limits. */
export function isSaturated(engine) {
  return engine.mode === 'auto' && engine.ctl.pid.saturated;
}
