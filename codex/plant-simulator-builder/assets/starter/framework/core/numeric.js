/* numeric.js: integrators and signal-conditioning primitives.
 * All integrators operate on Float64Array state vectors so that the physics
 * loop allocates nothing per step. */

/** Classical 4th-order Runge-Kutta. `f(t, y, dy, ctx)` writes into `dy`. */
export function rk4(f, t, y, dt, ctx, w) {
  const n = y.length;
  const { k1, k2, k3, k4, tmp } = w;
  // Stage 1 gets the scratch copy too. Handing the engine's live state array
  // to the first stage and a copy to the other three makes a derivative
  // function that writes into its input behave differently on stage 1 than on
  // stages 2-4, which is a silent few-tenths-of-a-percent error in any app
  // with an algebraic (zero-lag) actuator branch.
  for (let i = 0; i < n; i++) tmp[i] = y[i];
  f(t, tmp, k1, ctx);
  for (let i = 0; i < n; i++) tmp[i] = y[i] + 0.5 * dt * k1[i];
  f(t + 0.5 * dt, tmp, k2, ctx);
  for (let i = 0; i < n; i++) tmp[i] = y[i] + 0.5 * dt * k2[i];
  f(t + 0.5 * dt, tmp, k3, ctx);
  for (let i = 0; i < n; i++) tmp[i] = y[i] + dt * k3[i];
  f(t + dt, tmp, k4, ctx);
  const s = dt / 6;
  for (let i = 0; i < n; i++) y[i] += s * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return y;
}

/** Explicit Euler, used where a discontinuous right-hand side makes the
 *  extra RK4 stages meaningless (e.g. a queue clamped at zero). */
export function euler(f, t, y, dt, ctx, w) {
  const { k1, tmp } = w;
  for (let i = 0; i < y.length; i++) tmp[i] = y[i];
  f(t, tmp, k1, ctx);
  for (let i = 0; i < y.length; i++) y[i] += dt * k1[i];
  return y;
}

export function makeWorkspace(n) {
  return {
    k1: new Float64Array(n), k2: new Float64Array(n),
    k3: new Float64Array(n), k4: new Float64Array(n),
    tmp: new Float64Array(n),
  };
}

export const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
export const sat = clamp;

/** Limit |dx/dt| to `rate` over a step of `dt`. */
export function slew(target, current, rate, dt) {
  const max = rate * dt;
  const d = target - current;
  return d > max ? current + max : d < -max ? current - max : target;
}

/** One step of a first-order lag: tau*dx/dt = u - x. Exact for a ZOH input,
 *  so it stays stable no matter how large dt/tau becomes. */
export function lag(x, u, tau, dt) {
  if (!(tau > 0)) return u;
  const a = Math.exp(-dt / tau);
  return u * (1 - a) + x * a;
}

/** Deterministic PRNG (mulberry32) so seeded scenarios replay exactly. */
export function makeRng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let spare = null;
  return {
    uniform: next,
    /** Box-Muller normal deviate, unit variance. */
    normal() {
      if (spare !== null) { const s = spare; spare = null; return s; }
      let u = 0, v = 0, s = 0;
      do { u = next() * 2 - 1; v = next() * 2 - 1; s = u * u + v * v; } while (s === 0 || s >= 1);
      const m = Math.sqrt((-2 * Math.log(s)) / s);
      spare = v * m;
      return u * m;
    },
    reseed(s) { a = s >>> 0; spare = null; },
  };
}

/** First-order low-pass filter state holder (derivative filtering, noise
 *  coloring, display smoothing). */
export class Filter {
  constructor(tau, x0 = 0) { this.tau = tau; this.x = x0; }
  reset(x0 = 0) { this.x = x0; return this; }
  update(u, dt) { this.x = lag(this.x, u, this.tau, dt); return this.x; }
}

/** Band-limited, zero-mean noise with the requested standard deviation.
 *  Used for instrument noise, turbulence and slow drift. */
export class ColoredNoise {
  constructor(rng, tau = 1, sigma = 1) {
    this.rng = rng; this.tau = tau; this.sigma = sigma; this.x = 0;
  }
  reset() { this.x = 0; return this; }
  update(dt) {
    if (!(this.tau > 0)) { this.x = this.sigma * this.rng.normal(); return this.x; }
    const a = Math.exp(-dt / this.tau);
    // Scale the innovation so the stationary std. dev. equals sigma.
    this.x = a * this.x + Math.sqrt(1 - a * a) * this.sigma * this.rng.normal();
    return this.x;
  }
}

/** Ring buffer of past samples with linear interpolation: transport delay,
 *  analyzer dead time, communication delay. */
export class DelayLine {
  constructor(capacity, width) {
    this.cap = capacity; this.w = width;
    this.t = new Float64Array(capacity);
    this.v = new Float64Array(capacity * width);
    this.n = 0; this.head = 0;
  }
  reset() { this.n = 0; this.head = 0; return this; }
  push(t, values) {
    this.t[this.head] = t;
    const o = this.head * this.w;
    for (let i = 0; i < this.w; i++) this.v[o + i] = values[i];
    this.head = (this.head + 1) % this.cap;
    if (this.n < this.cap) this.n++;
  }
  /** Sample the history at absolute time `tq`, writing into `out`.
   *  Clamps to the oldest/newest available sample. */
  sample(tq, out) {
    if (this.n === 0) { out.fill(0); return out; }
    const idx = (j) => (this.head - this.n + j + this.cap * 2) % this.cap;
    const oldest = this.t[idx(0)];
    const newest = this.t[idx(this.n - 1)];
    if (tq <= oldest) { const o = idx(0) * this.w; for (let i = 0; i < this.w; i++) out[i] = this.v[o + i]; return out; }
    if (tq >= newest) { const o = idx(this.n - 1) * this.w; for (let i = 0; i < this.w; i++) out[i] = this.v[o + i]; return out; }
    let lo = 0, hi = this.n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (this.t[idx(mid)] <= tq) lo = mid; else hi = mid; }
    const ta = this.t[idx(lo)], tb = this.t[idx(hi)];
    const f = tb > ta ? (tq - ta) / (tb - ta) : 0;
    const oa = idx(lo) * this.w, ob = idx(hi) * this.w;
    for (let i = 0; i < this.w; i++) out[i] = this.v[oa + i] + f * (this.v[ob + i] - this.v[oa + i]);
    return out;
  }
}
