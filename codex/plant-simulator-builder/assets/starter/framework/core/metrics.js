/* metrics.js: the scorecard for one loop.
 *
 * IAE keeps growing after a transient ends, so an IAE is meaningful only with
 * its observation window. Report the window, or compare two runs over the
 * same one. Peak deviation, travel and settling time do not have this problem.
 */
export class LoopMetrics {
  constructor({ label = '', unit = '', band = 0, uMin, uMax } = {}) {
    Object.assign(this, { label, unit, band, uMin, uMax });
    this.reset();
  }

  reset() {
    this.iae = 0; this.ise = 0; this.peak = 0; this.travel = 0;
    this.time = 0; this.satTime = 0; this.outTime = 0;
    this.lastU = null; this.lastOutOfBand = null; this.t0 = null;
    return this;
  }

  /** One logged sample. `saturated` overrides the limit test when the app
   *  logs its own flag (a limit that moves during the run). */
  update(t, sp, pv, u, dt, saturated) {
    if (this.t0 === null) this.t0 = t;
    if (![sp, pv, u].every(Number.isFinite)) return;
    const e = sp - pv, a = Math.abs(e);
    this.iae += a * dt; this.ise += e * e * dt;
    if (a > this.peak) this.peak = a;
    if (this.lastU !== null) this.travel += Math.abs(u - this.lastU);
    this.lastU = u;
    const sat = saturated ?? ((this.uMin !== undefined && u <= this.uMin + 1e-9)
      || (this.uMax !== undefined && u >= this.uMax - 1e-9));
    if (sat) this.satTime += dt;
    if (this.band > 0 && a > this.band) { this.outTime += dt; this.lastOutOfBand = t; }
    this.time += dt;
  }

  report() {
    return {
      label: this.label, unit: this.unit,
      iae: this.iae, ise: this.ise, peak: this.peak, travel: this.travel,
      window: this.time,
      saturatedFraction: this.time > 0 ? this.satTime / this.time : 0,
      outOfBandFraction: this.time > 0 ? this.outTime / this.time : 0,
      // time of the last sample outside the band, measured from the first sample
      settledAfter: this.lastOutOfBand === null ? 0 : this.lastOutOfBand - this.t0,
    };
  }
}
