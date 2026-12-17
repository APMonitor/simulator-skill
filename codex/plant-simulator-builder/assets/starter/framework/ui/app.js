/* app.js: the shell every app shares. An app supplies a spec, the shell
 * supplies everything a learner touches: transport, scenario selector and
 * briefing, mode switch, control panel, scene host, trends, scorecard, Learn
 * card, Model dialog, CSV export and completion credit.
 *
 * Rules the shell enforces so no app has to:
 *   - Reset keeps the learner's settings, reload restores the scenario's.
 *   - Displayed numbers refresh on a 1 s scan, so they can be read.
 *   - An alarm or status stays up at least 2.5 s and never moves the drawing.
 *   - Beginner mode hides only controls marked `advanced`.
 *   - Colors come from theme tokens (see app.css) in light and dark.
 */
import { Engine } from '../core/engine.js';
import { invalidateTheme, C } from './draw.js';

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v; else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) n.append(kid);
  return n;
};
/** replaceChildren that accepts arrays and skips null, as el() does. */
const fill = (node, ...kids) => node.replaceChildren(...kids.flat(Infinity).filter((k) => k != null));
const fmt = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : 'n/a');
const NUMBER_PERIOD_MS = 1000, STATUS_HOLD_MS = 2500;

export function createApp(spec, root = document.body) {
  const engine = new Engine(spec);
  const ui = { level: localStorage.getItem('sim-level') || 'beginner', widgets: new Map(), revealed: new Set() };
  const done = new Set(JSON.parse(localStorage.getItem(`sim-progress:${spec.id}`) || '[]'));
  document.title = spec.title;

  // ---- header -------------------------------------------------------------
  const scenarioSel = el('select', { 'aria-label': 'Scenario', onchange: (e) => { engine.selectScenario(e.target.value); rebuild(); } });
  const fillScenarios = () => { scenarioSel.replaceChildren(...spec.scenarios.map((s) =>
    el('option', { value: s.id, selected: s.id === engine.scenarioId }, `${done.has(s.id) ? '✓ ' : ''}${s.name}`))); };
  const runBtn = el('button', { class: 'btn primary', onclick: () => (engine.running ? engine.pause() : engine.run()) }, 'Run');
  const modeBtn = el('button', { class: 'btn', title: 'Controller mode', onclick: () => engine.setMode(engine.mode === 'auto' ? 'manual' : 'auto') });
  const speedSel = el('select', { 'aria-label': 'Speed', onchange: (e) => { engine.speed = Number(e.target.value); } },
    spec.timing.speeds.map((s) => el('option', { value: s, selected: s === engine.speed }, `${s}×`)));
  const levelBtn = el('button', { class: 'btn', onclick: () => { ui.level = ui.level === 'beginner' ? 'advanced' : 'beginner'; localStorage.setItem('sim-level', ui.level); rebuild(); } });
  const clock = el('span', { class: 'clock' });
  const header = el('header', { class: 'bar' },
    el('h1', {}, spec.title),
    el('span', { class: 'group' }, scenarioSel,
      el('button', { class: 'btn', title: 'About this case', onclick: () => briefing.toggleAttribute('open') }, 'ⓘ'),
      el('button', { class: 'btn', title: 'Reload the scenario as shipped', onclick: () => { engine.selectScenario(engine.scenarioId); rebuild(); } }, '↻')),
    el('span', { class: 'group' }, runBtn,
      el('button', { class: 'btn', title: 'Reset: start again, keeping your settings', onclick: () => { engine.restart(); rebuild(); } }, 'Reset'),
      speedSel, clock),
    el('span', { class: 'group' }, modeBtn, levelBtn,
      el('button', { class: 'btn', onclick: () => modelDlg.showModal() }, 'Model'),
      el('button', { class: 'btn', onclick: exportCSV }, 'CSV'),
      el('button', { class: 'btn', title: 'Light or dark', onclick: toggleTheme }, '◐')));

  // ---- scene, trends ------------------------------------------------------
  const sceneCanvas = el('canvas', { class: 'scene', role: 'img', 'aria-label': `${spec.title} process drawing` });
  const badges = el('div', { class: 'badges' });
  const statusLine = el('div', { class: 'status', role: 'status' });
  const trendCanvas = el('canvas', { class: 'trends', role: 'img', 'aria-label': 'Trends' });
  const scoreBox = el('div', { class: 'score' });

  // ---- panel --------------------------------------------------------------
  const briefing = el('details', { class: 'card briefing', open: true });
  const panel = el('div', { class: 'controls' });
  const learnBox = el('div', { class: 'card learn' });
  const modelDlg = el('dialog', { class: 'model' });

  root.append(header, el('main', {},
    el('section', { class: 'left' }, el('div', { class: 'card' }, sceneCanvas, badges, statusLine), el('div', { class: 'card' }, trendCanvas), scoreBox),
    el('aside', { class: 'right' }, briefing, panel, learnBox)), modelDlg);

  function toggleTheme() {
    const r = document.documentElement;
    r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark';
    invalidateTheme();
  }

  function exportCSV() {
    const blob = new Blob([engine.toCSV()], { type: 'text/csv' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `${spec.id}-${engine.scenarioId}.csv` });
    a.click(); URL.revokeObjectURL(a.href);
  }

  // ---- control widgets ----------------------------------------------------
  function slider(kind, key, def) {
    const sc = def.scale ?? 1, digits = def.digits ?? 2;
    const store = kind === 'param' ? engine.params : kind === 'disturbance' ? engine.disturbances : engine.controls;
    const set = (v) => (kind === 'param' ? engine.setParam(key, v) : kind === 'disturbance' ? engine.setDisturbance(key, v) : engine.setControl(key, v));
    const range = el('input', { type: 'range', min: def.min, max: def.max, step: def.step, 'aria-label': def.label });
    const box = el('input', { type: 'number', min: def.min, max: def.max, step: def.step, 'aria-label': `${def.label} value` });
    const apply = (raw) => { const v = Math.min(def.max, Math.max(def.min, Number(raw))); if (Number.isFinite(v)) set(v / sc); sync(); };
    range.addEventListener('input', () => apply(range.value));
    box.addEventListener('change', () => apply(box.value));
    const sync = () => {
      const v = store[key] * sc;
      if (document.activeElement !== box) box.value = v.toFixed(digits);
      range.value = v;
      const off = def.kind === 'manual' && engine.mode === 'auto';   // the station follows the controller in AUTO
      range.disabled = box.disabled = off;
    };
    ui.widgets.set(`${kind}:${key}`, sync);
    return el('label', { class: 'field' }, el('span', {}, def.label, def.unit ? el('em', {}, ` ${def.unit}`) : null), range, box);
  }

  function segmented(key, def) {
    const row = el('div', { class: 'segmented', role: 'group', 'aria-label': def.label });
    const sync = () => row.replaceChildren(...def.options.map((o) =>
      el('button', { class: `btn${engine.controls[key] === o.value ? ' on' : ''}`, onclick: () => { engine.setControl(key, o.value); sync(); } }, o.label)));
    ui.widgets.set(`control:${key}`, sync);
    return el('div', { class: 'field' }, el('span', {}, def.label), row);
  }

  const show = (def) => ui.level === 'advanced' || !def.advanced;
  const GROUPS = [['setpoint', 'Setpoint'], ['manual', 'Manual output'], ['tuning', 'Tuning'], ['option', 'Options']];

  function rebuild() {
    ui.widgets.clear();
    fillScenarios();
    const sc = engine.scenario;
    levelBtn.textContent = ui.level === 'beginner' ? 'Beginner' : 'Advanced';

    const info = sc.info;
    fill(briefing, el('summary', {}, 'About this case'),
      el('div', { html: `${info.what}<h4>Why it matters</h4>${info.why}<h4>What to do</h4><ol>${info.how.map((h) => `<li>${h}</li>`).join('')}</ol><h4>For the practicing engineer</h4>${info.pro}` }),
      el('p', { class: 'require' }, el('strong', {}, done.has(sc.id) ? '✓ Completed. ' : 'To complete: '), sc.completion.require));

    const groups = GROUPS.map(([kind, title]) => {
      const items = Object.entries(spec.controls).filter(([, d]) => d.kind === kind && show(d));
      if (!items.length) return null;
      return el('div', { class: 'card' }, el('h3', {}, title, kind === 'manual' ? el('span', { class: 'sat', id: 'sat' }, 'SATURATED') : null),
        items.map(([k, d]) => (d.type === 'segmented' ? segmented(k, d) : slider('control', k, d))));
    });
    const dist = Object.entries(spec.disturbances || {}).filter(([, d]) => show(d));
    const distCard = dist.length ? el('div', { class: 'card disturbance' }, el('h3', {}, 'Disturbances'),
      dist.map(([k, d]) => (d.kind === 'event'
        ? el('button', { class: 'btn', onclick: () => engine.fireEvent(k) }, d.label) : slider('disturbance', k, d)))) : null;
    const pars = Object.entries(spec.params).filter(([, d]) => !d.hidden && d.min !== undefined);
    const parCard = ui.level === 'advanced' && pars.length ? el('details', { class: 'card' }, el('summary', {}, 'Model parameters'),
      pars.map(([k, d]) => slider('param', k, d))) : null;
    panel.replaceChildren(...[...groups, distCard, parCard].filter(Boolean));

    // Learn card: progressive reveal, never open by default.
    const L = { ...spec.learn, ...sc.learn };
    const steps = [['predict', 'Predict'], ['tryIt', 'Try it'], ['hint1', 'Hint'], ['hint2', 'Second hint'], ['explain', 'Explain'], ['whyItMatters', 'Why it matters'], ['assumptions', 'Assumptions']];
    fill(learnBox, el('h3', {}, 'Learn'),
      sc.challengeTarget ? el('p', { class: 'target', html: `<strong>Target.</strong> ${sc.challengeTarget}` }) : null,
      steps.filter(([k]) => L[k]).map(([k, title]) => el('details', {}, el('summary', {}, title), el('div', { html: L[k] }))),
      sc.suggested ? el('button', { class: 'btn', onclick: () => { engine.applySuggested(); syncAll(); } }, 'Reveal suggested settings') : null);

    const m = spec.model;
    fill(modelDlg, el('h2', {}, 'Model'),
      el('p', { class: 'dim' }, spec.modelVersion || ''),
      m.equations.map((q) => el('div', { class: 'eq' }, el('h4', {}, q.title), el('pre', {}, q.tex), el('p', {}, q.note))),
      el('h4', {}, 'Live values'), el('table', { id: 'live' }),
      el('h4', {}, 'What this model leaves out'), el('ul', {}, m.assumptions.map((a) => el('li', {}, a))),
      el('form', { method: 'dialog' }, el('button', { class: 'btn' }, 'Close')));
    syncAll(); frame.numbersDue = 0;
  }

  function syncAll() { for (const sync of ui.widgets.values()) sync(); }

  // ---- drawing ------------------------------------------------------------
  function fit(canvas) {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, w, h };
  }

  function drawTrends() {
    const { g, w, h } = fit(trendCanvas);
    g.clearRect(0, 0, w, h);
    const hist = engine.historian, tc = spec.csv.timeColumn, win = spec.timing.trendWindow;
    const strips = spec.loops.flatMap((l) => [
      { title: `${l.label} (${l.pv.unit})`, series: [[l.sp.column, C.sp, 'SP'], [l.pv.column, C.pv, 'PV'], ...(l.aux || []).map((a) => [a.column, C.dim, a.label])] },
      { title: `Output (${l.mv.unit})`, lo: l.mv.min, hi: l.mv.max, series: [[l.mv.column, C.mv, 'OUT'], ...(l.mv.aux || []).map((a) => [a.column, C.dim, a.label])] },
    ]);
    const sh = h / strips.length, padL = 44, padR = 8;
    const tEnd = Math.max(engine.t, win), t0 = tEnd - win, X = (t) => padL + ((t - t0) / win) * (w - padL - padR);
    strips.forEach((s, i) => {
      const top = i * sh + 16, bot = (i + 1) * sh - 6;
      const data = s.series.map(([col]) => hist.window(tc, col, win));
      let lo = s.lo ?? Infinity, hi = s.hi ?? -Infinity;
      if (s.lo === undefined) for (const d of data) for (const v of d.y) if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
      if (!(hi > lo)) { lo = (lo || 0) - 1; hi = lo + 2; }
      const pad = s.lo === undefined ? (hi - lo) * 0.1 + 1e-6 : 0; lo -= pad; hi += pad;
      const Y = (v) => bot - ((v - lo) / (hi - lo)) * (bot - top);
      g.strokeStyle = C.track; g.lineWidth = 1; g.strokeRect(padL, top, w - padL - padR, bot - top);
      g.fillStyle = C.dim; g.font = '11px system-ui, sans-serif'; g.textAlign = 'left';
      g.fillText(s.title, padL + 4, top - 4);
      g.textAlign = 'right'; g.fillText(fmt(hi, 1), padL - 4, top + 9); g.fillText(fmt(lo, 1), padL - 4, bot);
      for (const ev of hist.events) if (ev.t >= t0) { g.strokeStyle = C.dim; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(X(ev.t), top); g.lineTo(X(ev.t), bot); g.stroke(); g.setLineDash([]); }
      data.forEach((d, k) => {
        g.strokeStyle = s.series[k][1]; g.lineWidth = k === 0 || s.series[k][2] === 'PV' ? 1.6 : 1; g.beginPath();
        // at most one min/max pair per pixel column
        const cols = new Map();
        d.x.forEach((t, j) => { const px = Math.round(X(t)), v = d.y[j]; if (!Number.isFinite(v)) return; const c = cols.get(px); if (!c) cols.set(px, [v, v]); else { c[0] = Math.min(c[0], v); c[1] = Math.max(c[1], v); } });
        let first = true;
        for (const [px, [a, b]] of cols) { if (first) { g.moveTo(px, Y(a)); first = false; } else g.lineTo(px, Y(a)); if (b !== a) g.lineTo(px, Y(b)); }
        g.stroke();
      });
    });
    g.fillStyle = C.dim; g.textAlign = 'right'; g.fillText(`time (${spec.timing.timeUnit})  ${fmt(t0, 0)} to ${fmt(tEnd, 0)}`, w - padR, h - 1);
  }

  const frame = { last: 0, numbersDue: 0, status: null, statusUntil: 0 };
  function render(now) {
    const dt = frame.last ? (now - frame.last) / 1000 : 0; frame.last = now;
    engine.advance(dt);
    const { g, w, h } = fit(sceneCanvas);
    spec.scene.draw(g, w, h, engine);
    drawTrends();
    if (now >= frame.numbersDue) { frame.numbersDue = now + NUMBER_PERIOD_MS; readouts(now); }
    requestAnimationFrame(render);
  }

  function readouts(now) {
    clock.textContent = `t = ${fmt(engine.t, 0)} ${spec.timing.timeUnit}`;
    runBtn.textContent = engine.running ? 'Pause' : 'Run';
    modeBtn.textContent = engine.mode === 'auto' ? 'Auto' : 'Manual';
    modeBtn.classList.toggle('on', engine.mode === 'auto');
    badges.replaceChildren(...spec.scene.badges(engine).map((b) => el('span', { class: `badge ${b.state || ''}` }, el('em', {}, b.label), ' ', b.value)));
    const st = spec.scene.status(engine);
    if (st) { frame.status = st; frame.statusUntil = now + STATUS_HOLD_MS; } else if (now > frame.statusUntil) frame.status = null;
    statusLine.textContent = frame.status ? frame.status.text : '';
    statusLine.className = `status ${frame.status ? frame.status.state || 'alarm' : ''}`;
    const sat = document.getElementById('sat'); if (sat) sat.classList.toggle('show', !!spec.isSaturated(engine));
    const tiles = engine.metrics.flatMap((m) => { const r = m.report(); return [
      ['IAE', `${fmt(r.iae, 1)} ${r.unit}·${spec.timing.timeUnit} over ${fmt(r.window, 0)} ${spec.timing.timeUnit}`], ['Peak error', `${fmt(r.peak, 2)} ${r.unit}`],
      ['Output travel', `${fmt(r.travel, 0)} %`], ['Saturated', `${fmt(100 * r.saturatedFraction, 0)} %`]]; });
    const extra = (spec.extraMetrics?.(engine) || []).map((x) => [x.label, x.value, x.state]);
    scoreBox.replaceChildren(...[...extra, ...tiles].map(([k, v, s]) => el('div', { class: `tile ${s || ''}` }, el('em', {}, k), el('b', {}, v))));
    const live = document.getElementById('live');
    if (live && modelDlg.open) { const vals = spec.model.liveValues(engine);
      live.replaceChildren(...spec.model.variables.map((v) => el('tr', {}, el('td', {}, v.name), el('td', {}, fmt(vals[v.key], 3)), el('td', {}, v.unit)))); }
    syncAll();
  }

  // Completion is judged on the simulation clock from the engine, never the DOM.
  engine.monitors.add((e) => {
    const sc = e.scenario;
    if (done.has(sc.id) || !sc.completion.done(e)) return;
    done.add(sc.id);
    localStorage.setItem(`sim-progress:${spec.id}`, JSON.stringify([...done]));
    e.note(`Completed: ${sc.completion.outcome}`);
    fillScenarios(); briefing.querySelector('.require strong').textContent = '✓ Completed. ';
  });
  engine.on(() => { frame.numbersDue = 0; });   // any change refreshes the readouts at once

  document.addEventListener('keydown', (e) => {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === ' ') { e.preventDefault(); engine.running ? engine.pause() : engine.run(); }
    if (e.key === 'r' || e.key === 'R') { engine.restart(); rebuild(); }
  });

  rebuild();
  requestAnimationFrame(render);
  window.simApp = { engine, spec };   // for the browser tests and for measurement scripts
  return engine;
}
