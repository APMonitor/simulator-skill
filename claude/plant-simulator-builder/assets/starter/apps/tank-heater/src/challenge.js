/* challenge.js: the one verdict the scorecard, the tests and the scenario's
 * completion rule all use. Judge true values over a stated window. */
export const CH = {
  start: 60,        // s, scoring starts
  end: 1500,        // s, scoring ends
  band: 1.5,        // °C around the setpoint
  minInBand: 0.95,  // fraction of scored time inside the band
  maxTravel: 250,   // % of valve travel over the scored window
};

export function challengeResult(engine) {
  const h = engine.historian;
  const t = h.column('time_s'), pv = h.column('truth_temp_C'), sp = h.column('temp_sp_C'), mv = h.column('valve_cmd_pct');
  let inBand = 0, n = 0, travel = 0, worst = 0;
  for (let i = 1; i < t.length; i++) {
    if (t[i] < CH.start || t[i] > CH.end) continue;
    n++;
    const e = Math.abs(sp[i] - pv[i]);
    if (e <= CH.band) inBand++;
    if (e > worst) worst = e;
    travel += Math.abs(mv[i] - mv[i - 1]);
  }
  const frac = n ? inBand / n : 0;
  const tripped = !!engine.flags.trip;
  const complete = engine.t >= CH.end - 1e-6;
  const pass = complete && !tripped && frac >= CH.minInBand && travel <= CH.maxTravel;
  return { pass, complete, tripped, inBand: frac, travel, worst,
    text: `in band ${(100 * frac).toFixed(1)} % · worst ${worst.toFixed(2)} °C · travel ${travel.toFixed(0)} %${tripped ? ' · TRIPPED' : ''}` };
}
