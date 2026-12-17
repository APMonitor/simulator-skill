/* pid.js: the one PID every app shares.
 *
 * Velocity (incremental) form with the derivative on the measurement:
 *
 *     e_k  = action*(SP_k - PV_k)
 *     P_k  = Kc*e_k
 *     D_k  = -Kc*tauD*action*dPV/dt
 *     u_k  = uBias + SUM(P_k - P_{k-1} + D_k - D_{k-1}) + I_k
 *
 * Two accumulators are kept apart on purpose.
 *
 *   sumPD  running total of the proportional and derivative increments. It is
 *          never clamped. Because it telescopes it always equals P + D for
 *          the gains in force, so u = uBias + P + I + D holds at every scan.
 *   I      the integral contribution, the only term anti-windup may touch.
 *          It also carries the seed from reset(u0).
 *
 * The clamp is applied to the emitted output only. Clamping the running sum
 * discards the increment that would cross a limit while applying the opposite
 * one in full, which rectifies symmetric sensor noise into a one-way drift
 * off the limit, even in a P-only loop. Back-calculation runs only when there
 * is integral action to unwind.
 *
 * Increments are differences of the fully formed terms (P_k - P_{k-1}), not
 * Kc*(e_k - e_{k-1}), so a gain the learner sets takes effect at once.
 *
 * track() is the MANUAL path: the loop keeps running invisibly and I is set
 * so the output equals the operator's value. That makes MANUAL to AUTO
 * bumpless. Calling it every scan in MANUAL is not optional.
 */
import { clamp, slew, lag } from './numeric.js';

export class PID {
  constructor(opts = {}) { this.set(opts); this.reset(); }

  set(o = {}) {
    if (o.Kc !== undefined) this.Kc = o.Kc;
    if (o.tauI !== undefined) this.tauI = o.tauI;       // Infinity disables integral action
    if (o.tauD !== undefined) this.tauD = o.tauD;
    if (o.uMin !== undefined) this.uMin = o.uMin;
    if (o.uMax !== undefined) this.uMax = o.uMax;
    if (o.uBias !== undefined) this.uBias = o.uBias;
    if (o.action !== undefined) this.action = o.action; // +1, or -1 for a negative process gain
    if (o.dFilter !== undefined) this.dFilter = o.dFilter;   // derivative filter time
    if (o.slewRate !== undefined) this.slewRate = o.slewRate; // output units per time unit
    if ('Tt' in o) this.Tt = o.Tt;                      // anti-windup tracking time; undefined = default
    this.Kc ??= 1; this.tauI ??= Infinity; this.tauD ??= 0;
    this.uMin ??= 0; this.uMax ??= 100; this.uBias ??= 0;
    this.action ??= 1; this.dFilter ??= 0; this.slewRate ??= Infinity;
    return this;
  }

  reset(u0 = null) {
    this.sumPD = 0; this.pPrev = 0; this.dPrev = 0; this.I = 0;
    this.pvFiltered = null; this.dpv = 0;
    this.u = u0 ?? this.uBias; this.uRaw = this.u;
    this.saturated = false; this.slewLimited = false;
    if (u0 !== null) this.I = u0 - this.uBias;
    return this;
  }

  get Ki() { return Number.isFinite(this.tauI) && this.tauI > 0 ? this.Kc / this.tauI : 0; }
  get Kd() { return this.Kc * this.tauD; }
  get trackingTau() {
    if (this.Tt !== undefined && this.Tt !== null) return this.Tt;
    return Number.isFinite(this.tauI) && this.tauI > 0 ? this.tauI : 1;
  }

  _derivative(pv, dt) {
    if (this.pvFiltered === null) { this.pvFiltered = pv; this.dpv = 0; return; }
    const prev = this.pvFiltered;
    const next = this.dFilter > 0 ? lag(prev, pv, this.dFilter, dt) : pv;
    this.dpv = dt > 0 ? (next - prev) / dt : 0;
    this.pvFiltered = next;
  }

  _accumulate(sp, pv) {
    const err = this.action * (sp - pv);
    const P = this.Kc * err;
    const D = -this.Kd * this.action * this.dpv;
    this.sumPD += (P - this.pPrev) + (D - this.dPrev);
    this.pPrev = P; this.dPrev = D;
    return err;
  }

  /** AUTO scan. Returns the clamped, slew-limited output. */
  update(sp, pv, dt) {
    this._derivative(pv, dt);
    const err = this._accumulate(sp, pv);
    const demand = this.uBias + this.sumPD + this.I;
    const clamped = clamp(demand, this.uMin, this.uMax);
    const applied = slew(clamped, this.u, this.slewRate, dt);
    const Ki = this.Ki;
    if (Ki !== 0) this.I += (Ki * err + (applied - demand) / this.trackingTau) * dt;
    this.saturated = clamped !== demand;   // read from the demand, not the delivery
    this.slewLimited = Math.abs(applied - clamped) > 1e-12;
    this.uRaw = demand; this.u = applied;
    return applied;
  }

  /** MANUAL scan: follow the operator's output so AUTO starts without a bump. */
  track(sp, pv, uManual, dt) {
    this._derivative(pv, dt);
    this._accumulate(sp, pv);
    this.I = uManual - this.uBias - this.sumPD;
    this.u = uManual; this.uRaw = uManual;
    this.saturated = uManual <= this.uMin + 1e-12 || uManual >= this.uMax - 1e-12;
    this.slewLimited = false;
    return uManual;
  }
}
