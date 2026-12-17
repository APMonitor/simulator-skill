/* index.js: assembles the spec. This file is the whole contract between the
 * app and the framework: states, timing, controls, disturbances, loops,
 * trends, CSV, scene, content, scenarios and tests. */
import { params, states, init, derivatives, steadyTemp, valveForSteady, pipeDelay, MODEL_VERSION } from './model.js';
import { createController, control, manualFollow, isSaturated } from './controller.js';
import { stepInstruments } from './sensors.js';
import { scenarios } from './scenarios.js';
import { learn, model, guides, instructions } from './content.js';
import { scene } from './scene.js';
import { tests } from './tests.js';
import { CH, challengeResult } from './challenge.js';

function postStep(engine, dt) {
  if (dt <= 0) return;
  stepInstruments(engine, dt);
  // Hard events live here, never in derivatives: latch, flag, mark.
  if (!engine.ctl.tripped && engine.y[engine.S.T] > engine.params.Ttrip) {
    engine.ctl.tripped = true;
    engine.flags.trip = true;
    engine.historian.mark(engine.t, 'trip', 'HIGH TEMPERATURE TRIP');
    engine.note('High-temperature trip: the steam valve is held closed.');
  }
}

function outputs(engine) {
  const { y, S, params: p, disturbances: d, ctl } = engine;
  const T = y[S.T], v = y[S.v];
  return {
    T, v,
    Tmeas: ctl.meas ? ctl.meas.T : T,
    Twell: ctl.inst ? ctl.inst.well : T,
    duty: p.Qmax * v,
    delay: pipeDelay(p, d),
    holdTemp: steadyTemp(v, p, d),                // where this valve position would settle
    vNeeded: 100 * valveForSteady(engine.controls.T_sp, p, d),
    stored: p.M * p.cp * T,
  };
}

function sample(engine) {
  const { out, controls: c, disturbances: d, params: p, ctl } = engine;
  return {
    time_s: engine.t,
    mode: engine.mode,
    scenario: engine.scenarioId,
    temp_sp_C: c.T_sp,
    temp_meas_C: out.Tmeas,
    temp_filtered_C: ctl.pvFilt ?? out.Tmeas,
    truth_temp_C: out.T,
    valve_cmd_pct: ctl.vCmdPct,
    valve_pos_pct: out.v * 100,
    valve_saturated: ctl.pid.saturated ? 1 : 0,
    ff_pct: ctl.ffPct,
    duty_kW: out.duty,
    disturbance_feed_flow_kg_s: d.feedFlow,
    disturbance_feed_temp_C: d.feedTemp,
    controller_Kc: c.Kc,
    controller_tauI_s: c.tauI,
    controller_tauD_s: c.tauD,
    controller_tauF_s: c.tauF,
    controller_ff: c.ff === 'on' ? 1 : 0,
    tripped: ctl.tripped ? 1 : 0,
    param_M_kg: p.M,
    param_Qmax_kW: p.Qmax,
    param_m_pipe_kg: p.mPipe,
    model_version: MODEL_VERSION,
  };
}

export const spec = {
  id: 'tank-heater',
  title: 'Steam-Heated Tank',
  tagline: 'The same tuning that is calm at full flow hunts at low flow',
  modelVersion: MODEL_VERSION,
  seed: 20240,
  defaultMode: 'auto',

  states, params, init, derivatives, postStep, outputs,
  createController, control, manualFollow, isSaturated,

  timing: {
    dt: 0.5, ctrlDt: 1, logDt: 1,           // seconds; ctrlDt and logDt are whole multiples of dt
    timeUnit: 's', unitsPerSecond: 1,
    speeds: [1, 5, 20, 60, 200], defaultSpeed: 20,
    trendWindow: 600,
  },

  controls: {
    T_sp:     { kind: 'setpoint', label: 'Temperature setpoint', unit: '°C', min: 30, max: 90, step: 0.5, digits: 1, value: 60 },
    v_manual: { kind: 'manual', label: 'Steam valve', unit: '%', scale: 100, min: 0, max: 100, step: 0.5, digits: 1, value: 0.571 },
    Kc:       { kind: 'tuning', label: 'Controller gain', unit: '%/°C', min: 0, max: 30, step: 0.1, digits: 1, value: 6 },
    tauI:     { kind: 'tuning', label: 'Integral time (0 = off)', unit: 's', min: 0, max: 2000, step: 5, digits: 0, value: 300 },
    tauD:     { kind: 'tuning', label: 'Derivative time', unit: 's', min: 0, max: 60, step: 1, digits: 0, value: 0 },
    tauF:     { kind: 'tuning', label: 'Measurement filter', unit: 's', min: 0, max: 60, step: 1, digits: 0, value: 10, advanced: true },
    ff:       { kind: 'option', label: 'Feed-flow feedforward', type: 'segmented', advanced: true,
                options: [{ value: 'off', label: 'Off' }, { value: 'on', label: 'On' }], value: 'off' },
  },

  disturbances: {
    feedFlow: { kind: 'slider', label: 'Feed flow', unit: 'kg/s', min: 1.5, max: 8, step: 0.1, digits: 1, value: 5 },
    feedTemp: { kind: 'slider', label: 'Feed temperature', unit: '°C', min: 0, max: 40, step: 1, digits: 0, value: 20 },
  },

  loops: [{
    id: 'temp', label: 'Tank temperature', band: 1.5,
    sp: { column: 'temp_sp_C' },
    pv: { column: 'temp_meas_C', unit: '°C', digits: 2 },
    aux: [{ column: 'truth_temp_C', label: 'true' }],
    mv: { column: 'valve_cmd_pct', unit: '%', min: 0, max: 100, satColumn: 'valve_saturated',
          aux: [{ column: 'valve_pos_pct', label: 'position' }] },
  }],

  csv: {
    timeColumn: 'time_s',
    stringColumns: ['mode', 'scenario', 'model_version'],
    maxRows: 20000,
    columns: ['time_s', 'mode', 'scenario', 'temp_sp_C', 'temp_meas_C', 'temp_filtered_C', 'truth_temp_C', 'valve_cmd_pct',
      'valve_pos_pct', 'valve_saturated', 'ff_pct', 'duty_kW', 'disturbance_feed_flow_kg_s',
      'disturbance_feed_temp_C', 'controller_Kc', 'controller_tauI_s', 'controller_tauD_s', 'controller_tauF_s', 'controller_ff', 'tripped',
      'param_M_kg', 'param_Qmax_kW', 'param_m_pipe_kg', 'model_version'],
  },
  sample,

  scene, learn, model, guides, instructions,
  scenarios,
  tests,

  stopWhen: (engine) => !!engine.flags.trip,
  extraMetrics(engine) {
    if (!engine.scenario.challenge) return [];
    const r = challengeResult(engine);
    return [{ label: 'Challenge', value: r.text, state: r.complete ? (r.pass ? 'good' : 'alarm') : '' }];
  },

  // Windows the generic suite uses, in the app's time unit.
  // equilibriumScenario is held up to its first scripted event; bumplessAt is
  // kept off every scripted event time, or a scripted move reads as a bump.
  check: { equilibriumScenario: 'pi', equilibriumColumn: 'truth_temp_C', bumplessAt: 30, challengeSpan: CH.end },
};
