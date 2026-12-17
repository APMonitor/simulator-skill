/* engine.js: the simulation driver every app shares.
 *
 * Three clocks, all on simulation time:
 *   physics   spec.timing.dt
 *   control   spec.timing.ctrlDt   (a whole multiple of dt; default dt)
 *   logging   spec.timing.logDt    (a whole multiple of dt)
 * Rendering is separate. Nothing here reads the wall clock, so a run is the
 * same at any playback speed, frame rate or machine, and the same headless.
 *
 * Order inside one step: scenario events due now, the controller when a whole
 * control period has passed, the integrator, postStep (hard events), outputs,
 * logging, monitors.
 *
 * Reset and reload are different things:
 *   restart()            the Reset button. t = 0, and every setting the
 *                        learner changed is put back over the scenario's
 *                        before the plant and controller are initialized.
 *   selectScenario(id)   reload. The scenario's own settings.
 * A learner's change made before the first time-advancing step re-primes the
 * run, so "set X, then Run" and "set X, Reset, Run" are the same run.
 */
import { rk4, euler, makeWorkspace, makeRng } from './numeric.js';
import { Historian } from './historian.js';
import { LoopMetrics } from './metrics.js';

const emptyOverrides = () => ({ controls: new Map(), params: new Map(), disturbances: new Map(), mode: null });

export class Engine {
  constructor(spec) {
    this.spec = spec;
    this.S = {};
    spec.states.forEach((name, i) => { this.S[name] = i; });
    this.y = new Float64Array(spec.states.length);
    this.work = makeWorkspace(spec.states.length);
    this.integrator = spec.integrator === 'euler' ? euler : rk4;
    this.rng = makeRng(spec.seed ?? 12345);
    this.historian = new Historian({
      columns: spec.csv.columns,
      stringColumns: spec.csv.stringColumns || [],
      maxRows: spec.csv.maxRows ?? 60000,
    });
    this.metrics = (spec.loops || []).map((l) => new LoopMetrics({
      label: l.label, unit: l.pv.unit, band: l.band, uMin: l.mv.min, uMax: l.mv.max,
    }));
    this.listeners = new Set();
    this.monitors = new Set();   // read-only observers called after every step that advances time
    this.origin = 'learner';     // who is changing things: learner | scenario | suggested | system
    this.overrides = emptyOverrides();
    this.scenarioId = spec.scenarios[0].id;
    this.running = false;
    this.speed = spec.timing.defaultSpeed ?? 1;
    this.attempt = 0;
    this._reset();
  }

  get scenario() { return this.spec.scenarios.find((s) => s.id === this.scenarioId) || this.spec.scenarios[0]; }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(type, detail) { for (const fn of this.listeners) fn(type, detail, this); }

  withOrigin(origin, fn) {
    const prev = this.origin; this.origin = origin;
    try { return fn(); } finally { this.origin = prev; }
  }

  // ---- start-up ---------------------------------------------------------

  /** Reload: the scenario's own settings. */
  selectScenario(id) {
    if (!this.spec.scenarios.some((s) => s.id === id)) throw new Error(`unknown scenario "${id}"`);
    this.scenarioId = id;
    this.overrides = emptyOverrides();
    this.pause();
    this.withOrigin('system', () => this._reset());
    this.emit('scenario', id);
    return this;
  }

  /** Reset: start again from t = 0, keeping what the learner set. */
  restart() {
    this.pause();
    this.withOrigin('system', () => this._reset());
    this.emit('reset');
    return this;
  }

  _reset() {
    const { spec } = this;
    const sc = this.scenario;
    this.attempt++;

    this.params = {};
    for (const [k, d] of Object.entries(spec.params)) this.params[k] = d.value;
    Object.assign(this.params, sc.params || {});
    this.controls = {};
    for (const [k, d] of Object.entries(spec.controls)) this.controls[k] = d.value;
    Object.assign(this.controls, sc.controls || {});
    this.disturbances = {};
    for (const [k, d] of Object.entries(spec.disturbances || {})) if (d.kind !== 'event') this.disturbances[k] = d.value;
    Object.assign(this.disturbances, sc.disturbances || {});
    this.mode = sc.mode || spec.defaultMode || 'manual';

    // The learner's own settings go back over the scenario's before anything
    // is initialized from them, so a start-up setting takes effect.
    for (const [k, v] of this.overrides.controls) this.controls[k] = v;
    for (const [k, v] of this.overrides.params) this.params[k] = v;
    for (const [k, v] of this.overrides.disturbances) this.disturbances[k] = v;
    if (this.overrides.mode) this.mode = this.overrides.mode;

    this.t = 0;
    this.rng.reseed(sc.seed ?? spec.seed ?? 12345);
    this.flags = {};
    this.notes = [];
    this._events = (sc.events || []).map((e) => ({ ...e, fired: false }));
    // Every start reads the outputs a first load reads: none. Otherwise a
    // start-up hook sees what the previous run published, and a scenario
    // loaded from the selector differs from the same scenario loaded first.
    this.out = {};
    this.ctl = {};
    this.y.set(spec.init(this.params, { S: this.S, controls: this.controls, disturbances: this.disturbances, scenario: sc, engine: this }));
    if (sc.initial) for (const [k, v] of Object.entries(sc.initial)) this.y[this.S[k]] = v;
    this.ctl = spec.createController(this);
    this.historian.clear();
    this.metrics.forEach((m) => m.reset());
    this._ctrlAccum = 0; this._logAccum = 0; this._frameAccum = 0;
    this._started = false;
    this._step(0);   // prime: one control execution and the outputs, no time advance
    this._log(0);
  }

  _learnerChange(kind, key, value) {
    if (this.origin !== 'learner' && this.origin !== 'suggested') return;
    if (kind === 'mode') this.overrides.mode = value; else this.overrides[kind].set(key, value);
    // Before the first step, a change is a starting condition, not a step.
    if (!this._started && !this._hold) this.withOrigin('system', () => this._reset());
  }

  // ---- changes ----------------------------------------------------------

  setControl(key, value) {
    if (!(key in this.spec.controls)) throw new Error(`unknown control "${key}"`);
    const before = this.controls[key];
    this.controls[key] = value;
    this._learnerChange('controls', key, value);
    this.spec.onControlChange?.(this, key, value, before);
    this.emit('control', { key, value, before, origin: this.origin });
  }

  setParam(key, value) {
    if (!(key in this.spec.params)) throw new Error(`unknown parameter "${key}"`);
    this.params[key] = value;
    this._learnerChange('params', key, value);
    this.emit('param', { key, value, origin: this.origin });
  }

  setDisturbance(key, value) {
    if (!(key in (this.spec.disturbances || {}))) throw new Error(`unknown disturbance "${key}"`);
    this.disturbances[key] = value;
    this._learnerChange('disturbances', key, value);
    this.historian.mark(this.t, 'disturbance', `${key} = ${value}`);
    this.emit('disturbance', { key, value, origin: this.origin });
  }

  setMode(mode) {
    const before = this.mode;
    if (mode === before) return;
    this.mode = mode;
    this.spec.onModeChange?.(this, mode, before);
    this._learnerChange('mode', null, mode);
    this.historian.mark(this.t, 'mode', mode);
    this.emit('mode', { mode, before, origin: this.origin });
  }

  /** Fire a one-shot event disturbance (a button). */
  fireEvent(key) {
    const def = this.spec.disturbances?.[key];
    if (!def || def.kind !== 'event') throw new Error(`unknown event "${key}"`);
    this.withOrigin('system', () => def.apply(this));
    this.historian.mark(this.t, 'event', def.label || key);
    this.emit('event', { key });
  }

  /** Apply the scenario's suggested settings, as the Reveal button does. */
  applySuggested() {
    const s = this.scenario.suggested;
    if (!s) return false;
    this._hold = true;
    try { this.withOrigin('suggested', () => { for (const [k, v] of Object.entries(s)) this.setControl(k, v); }); }
    finally { this._hold = false; }
    if (!this._started) this.withOrigin('system', () => this._reset());
    this.emit('suggested', s);
    return true;
  }

  note(text) { this.notes.push({ t: this.t, text }); }

  // ---- running ----------------------------------------------------------

  run() { this.running = true; this.emit('run'); }
  pause() { if (this.running) { this.running = false; this.emit('pause'); } }

  /** Called by the render loop with elapsed wall seconds. */
  advance(wallSeconds) {
    if (!this.running) return;
    const dt = this.spec.timing.dt;
    this._frameAccum += Math.min(wallSeconds, 0.25) * this.speed * (this.spec.timing.unitsPerSecond ?? 1);
    let steps = Math.floor(this._frameAccum / dt);
    const budget = this.spec.timing.maxStepsPerFrame ?? 20000;
    if (steps > budget) { steps = budget; this._frameAccum = 0; } else this._frameAccum -= steps * dt;
    for (let k = 0; k < steps; k++) { this._step(dt); if (this._stopIfDone()) break; }
  }

  /** Headless: advance `span` time units. Returns false if the run stopped itself. */
  runFor(span) {
    const dt = this.spec.timing.dt;
    const n = Math.round(span / dt);
    for (let k = 0; k < n; k++) { this._step(dt); if (this.spec.stopWhen?.(this)) return false; }
    return true;
  }

  _stopIfDone() {
    if (!this.spec.stopWhen?.(this)) return false;
    if (this._logAccum > 0) { this._log(this._logAccum); this._logAccum = 0; }
    this.pause();
    return true;
  }

  _step(dt) {
    const origin = this.origin;
    this.origin = 'system';
    try { this._advance(dt); } finally { this.origin = origin; }
    if (dt > 0) for (const fn of this.monitors) fn(this, dt);
  }

  _advance(dt) {
    const { spec } = this;
    if (dt > 0) {
      this._started = true;
      // The clock is a running sum and can read a hair under a time it has
      // reached, so an event due within a thousandth of a step is due now.
      for (const e of this._events) {
        if (!e.fired && this.t >= e.t - 1e-3 * dt) { e.fired = true; this._applyEvent(e); }
      }
    }

    // Controller. The priming call (dt === 0) passes a whole control period
    // so integral and derivative terms see a sane step; engine.priming marks
    // it for anything that must be computed once per start.
    const ctrlDt = spec.timing.ctrlDt || spec.timing.dt;
    if (dt === 0 || this._ctrlAccum >= ctrlDt - 1e-3 * dt) {
      const used = dt === 0 ? ctrlDt : this._ctrlAccum;
      this._ctrlAccum = 0;
      this.priming = dt === 0;
      spec.control(this, used);
      this.priming = false;
      // In AUTO the manual stations follow the controller, so AUTO to MANUAL
      // is bumpless. Not on the priming call: after a reset the stations hold
      // the scenario's (or the learner's) values.
      if (dt > 0 && spec.manualFollow && this.mode === 'auto') {
        for (const [k, v] of Object.entries(spec.manualFollow(this) || {})) this.controls[k] = v;
      }
    }

    if (dt > 0) {
      const ctx = { p: this.params, d: this.disturbances, ctl: this.ctl, S: this.S, engine: this };
      this.integrator(spec.derivatives, this.t, this.y, dt, ctx, this.work);
      this.t += dt;
      this._ctrlAccum += dt;
    }

    spec.postStep?.(this, dt);
    this.out = spec.outputs(this, dt) || {};

    if (dt > 0) {
      this._logAccum += dt;
      const logDt = spec.timing.logDt || spec.timing.dt;
      if (this._logAccum >= logDt - 1e-3 * dt) { this._log(this._logAccum); this._logAccum = 0; }
    }
  }

  _applyEvent(e) {
    this.withOrigin('scenario', () => {
      if (e.disturbance) this.setDisturbance(e.disturbance, e.value);
      if (e.control) this.setControl(e.control, e.value);
      if (e.param) this.setParam(e.param, e.value);
      if (e.fire) this.fireEvent(e.fire);
      if (e.mode) this.setMode(e.mode);
      if (e.action) e.action(this);
      this.historian.mark(this.t, 'scenario', e.label || 'scenario event');
      if (e.label) this.note(e.label);
    });
  }

  _log(dt) {
    const row = this.spec.sample(this);
    this.historian.append(row);
    (this.spec.loops || []).forEach((l, i) => {
      if (dt <= 0) return;
      const sat = l.mv.satColumn ? !!row[l.mv.satColumn] : undefined;
      this.metrics[i].update(this.t, row[l.sp.column], row[l.pv.column], row[l.mv.column], dt, sat);
    });
  }

  toCSV() { return this.historian.toCSV(); }
}
