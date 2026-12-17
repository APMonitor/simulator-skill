/* model.js: a steam-heated, well-mixed tank with a measurement point
 * downstream of a transport delay.
 *
 * SYNTHETIC EDUCATIONAL MODEL. Every value below is a teaching value chosen
 * for this example. None comes from a plant, a drawing or a data sheet.
 *
 * Energy balance on the tank contents (constant mass M, perfect mixing):
 *
 *     M cp dT/dt = F cp (Tin - T) + Q - UA (T - Tamb)
 *     Q          = Qmax * v                  steam duty, v = valve position 0..1
 *     tauV dv/dt = vCmd - v                  actuator lag
 *     dE/dt      = F cp (Tin - T) + Q - UA (T - Tamb)   audit integral
 *
 * The state E integrates the boundary heat flows so a test can check that the
 * stored energy changed by exactly what crossed the boundary.
 *
 * Time unit: seconds. Temperatures in °C, flows in kg/s, duty in kW,
 * energy in kJ. Stored values are SI-consistent in that set.
 */
export const MODEL_VERSION = 'synthetic educational model v1';

export const params = {
  M:     { value: 2000, min: 1000, max: 4000, step: 100, unit: 'kg', label: 'Tank contents', sym: 'M', digits: 0, group: 'Tank' },
  cp:    { value: 4.18, unit: 'kJ/(kg K)', label: 'Heat capacity', sym: 'c_p', digits: 2, group: 'Tank', hidden: true },
  UA:    { value: 0.5, min: 0, max: 2, step: 0.1, unit: 'kW/K', label: 'Heat loss conductance', sym: 'UA', digits: 1, group: 'Tank' },
  Tamb:  { value: 20, unit: '°C', label: 'Ambient temperature', sym: 'T_amb', digits: 0, group: 'Tank', hidden: true },
  Qmax:  { value: 1500, min: 800, max: 2500, step: 50, unit: 'kW', label: 'Steam duty at full valve', sym: 'Q_max', digits: 0, group: 'Heating' },
  tauV:  { value: 5, min: 1, max: 20, step: 1, unit: 's', label: 'Valve time constant', sym: 'tau_v', digits: 0, group: 'Heating' },
  mPipe: { value: 100, min: 20, max: 300, step: 10, unit: 'kg', label: 'Pipe holdup to the sensor', sym: 'm_pipe', digits: 0, group: 'Measurement' },
  tauS:  { value: 8, min: 1, max: 30, step: 1, unit: 's', label: 'Thermowell time constant', sym: 'tau_s', digits: 0, group: 'Measurement' },
  noise: { value: 0.05, min: 0, max: 0.5, step: 0.01, unit: '°C', label: 'Sensor noise (1 sigma)', sym: 'sigma', digits: 2, group: 'Measurement' },
  Ttrip: { value: 90, unit: '°C', label: 'High-temperature trip', sym: 'T_trip', digits: 0, group: 'Protection', hidden: true },
};

export const states = ['T', 'v', 'E'];

/** Net heat flow into the tank contents, kW. */
export function heatFlow(T, v, p, d) {
  return d.feedFlow * p.cp * (d.feedTemp - T) + p.Qmax * v - p.UA * (T - p.Tamb);
}

/** Valve position that holds temperature T at the present feed, 0..1 (unclamped). */
export function valveForSteady(T, p, d) {
  return (d.feedFlow * p.cp * (T - d.feedTemp) + p.UA * (T - p.Tamb)) / p.Qmax;
}

/** Steady temperature for a fixed valve position. */
export function steadyTemp(v, p, d) {
  return (d.feedFlow * p.cp * d.feedTemp + p.Qmax * v + p.UA * p.Tamb) / (d.feedFlow * p.cp + p.UA);
}

/** Transport delay from the tank to the sensor at the present flow, s. */
export const pipeDelay = (p, d) => p.mPipe / Math.max(d.feedFlow, 1e-6);

/** Pure: RK4 calls this four times a step at intermediate states. */
export function derivatives(t, y, dy, c) {
  const { S, p, d, ctl } = c;
  const q = heatFlow(y[S.T], y[S.v], p, d);
  dy[S.T] = q / (p.M * p.cp);
  dy[S.v] = ((ctl.tripped ? 0 : ctl.vCmd) - y[S.v]) / p.tauV;
  dy[S.E] = q;
}

/** Start lined out at the setpoint when the valve can hold it, otherwise at
 *  the temperature the scenario's manual output holds. */
export function init(p, { S, controls, disturbances, scenario }) {
  const y = new Array(states.length).fill(0);
  const manual = (scenario.mode || 'auto') === 'manual';
  let v = manual ? controls.v_manual : valveForSteady(controls.T_sp, p, disturbances);
  v = Math.min(1, Math.max(0, v));
  y[S.v] = v;
  y[S.T] = steadyTemp(v, p, disturbances);
  y[S.E] = 0;
  return y;
}
