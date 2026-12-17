/* draw.js: canvas primitives and theme colors for scenes.
 * Scenes take every color from C, which reads CSS custom properties, so a
 * drawing follows the light and dark themes with no per-app work. Headless
 * (no document) the getters return fixed fallbacks so scene files import in
 * Node for the test suite. Nothing here touches the DOM at import time. */
const FALLBACK = {
  '--ink': '#1b1f24', '--dim': '#6b7280', '--line': '#4b5563', '--track': '#d9dee5',
  '--sp': '#2563eb', '--pv': '#b45309', '--mv': '#0f766e', '--stream': '#1f4e79',
  '--cool': '#dbeafe', '--warm': '#fecaca', '--good': '#15803d', '--warn': '#b45309', '--alarm': '#b91c1c',
};
let cache = null, cacheKey = '';
function cssVar(name) {
  if (typeof document === 'undefined') return FALLBACK[name];
  const key = document.documentElement.dataset.theme || '';
  if (!cache || key !== cacheKey) { cache = {}; cacheKey = key; }
  if (!(name in cache)) cache[name] = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || FALLBACK[name];
  return cache[name];
}
function hexToRgb(c) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c.trim());
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [128, 128, 128];
}
export const C = {
  get ink() { return cssVar('--ink'); }, get dim() { return cssVar('--dim'); },
  get line() { return cssVar('--line'); }, get track() { return cssVar('--track'); },
  get sp() { return cssVar('--sp'); }, get pv() { return cssVar('--pv'); }, get mv() { return cssVar('--mv'); },
  get stream() { return cssVar('--stream'); }, get cool() { return cssVar('--cool'); }, get warm() { return cssVar('--warm'); },
  get good() { return cssVar('--good'); }, get warn() { return cssVar('--warn'); }, get alarm() { return cssVar('--alarm'); },
  /** Blend two theme colors, f in 0..1. */
  mix(a, b, f) {
    const x = hexToRgb(a), y = hexToRgb(b);
    return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`;
  },
};
export function invalidateTheme() { cache = null; }

export function text(g, str, x, y, { size = 12, color, align = 'left', weight = 400 } = {}) {
  g.font = `${weight} ${size}px system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'alphabetic';
  g.fillStyle = color || C.ink;
  g.fillText(str, x, y);
}

export function roundRect(g, x, y, w, h, r, { stroke, fill, width = 1.5 } = {}) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
}

export function arrow(g, x0, y0, x1, y1, { color, width = 2, head = 7 } = {}) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  g.strokeStyle = color || C.line; g.fillStyle = color || C.line; g.lineWidth = width;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - head * Math.cos(a), y1 - head * Math.sin(a)); g.stroke();
  g.beginPath(); g.moveTo(x1, y1);
  g.lineTo(x1 - head * 1.6 * Math.cos(a - 0.4), y1 - head * 1.6 * Math.sin(a - 0.4));
  g.lineTo(x1 - head * 1.6 * Math.cos(a + 0.4), y1 - head * 1.6 * Math.sin(a + 0.4));
  g.closePath(); g.fill();
}

export function barMeter(g, x, y, w, h, frac, { color, back } = {}) {
  const f = Math.max(0, Math.min(1, frac));
  g.fillStyle = back || C.track; g.fillRect(x, y, w, h);
  g.fillStyle = color || C.mv; g.fillRect(x, y, w * f, h);
}
