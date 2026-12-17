/* sensors.js: the only path from the plant to a controller.
 *
 * Truth (engine.y) -> transport delay -> thermowell lag -> noise -> packet.
 * Controllers read engine.ctl.meas and nothing else. A test whitelists the
 * packet's keys and another proves a hidden parameter reaches the controller
 * only through a measurement.
 *
 * The instrument state is rebuilt by makeInstruments() at every start, so no
 * history survives a Reset or a scenario change.
 */
import { DelayLine, lag } from '../../../framework/core/numeric.js';
import { pipeDelay } from './model.js';

export function makeInstruments(engine) {
  const T0 = engine.y[engine.S.T];
  const line = new DelayLine(4096, 1);
  line.push(-1e6, [T0]);   // history before t = 0: lined out at the start value
  line.push(0, [T0]);
  return { line, well: T0, buf: new Float64Array(1) };
}

/** Advance the instrument chain one physics step (called from postStep). */
export function stepInstruments(engine, dt) {
  const inst = engine.ctl.inst;
  const { params: p, disturbances: d } = engine;
  inst.line.push(engine.t, [engine.y[engine.S.T]]);
  inst.line.sample(engine.t - pipeDelay(p, d), inst.buf);
  inst.well = lag(inst.well, inst.buf[0], p.tauS, dt);
}

/** One sampled packet, drawn at the controller's scan. */
export function readPacket(engine) {
  const { ctl, params: p, disturbances: d } = engine;
  return {
    t: engine.t,
    T: ctl.inst.well + p.noise * engine.rng.normal(),   // degC
    feedFlow: d.feedFlow,                               // kg/s, measured disturbance
    valve: engine.y[engine.S.v] * 100,                  // %, position feedback
  };
}

export const PACKET_KEYS = ['t', 'T', 'feedFlow', 'valve'];
