/* historian.js: fixed-rate logging and CSV export.
 *
 * Logging runs on the simulation clock, apart from the physics step and from
 * rendering, so the exported file has an even time base at any playback speed.
 * The trends draw from the same columns the CSV carries, which is what makes
 * the "CSV matches the plot" check meaningful.
 *
 * Constant parameters are repeated on every row instead of a header block, so
 * the file opens in a spreadsheet, pandas or MATLAB with no special handling.
 * A string cell may not contain a comma: write a middle dot instead.
 */
export class Historian {
  constructor({ columns, stringColumns = [], maxRows = 60000 }) {
    this.columns = columns.slice();
    this.index = new Map(this.columns.map((c, i) => [c, i]));
    this.stringCols = new Set(stringColumns);
    this.maxRows = maxRows;
    this.width = this.columns.length;
    this.data = new Float64Array(maxRows * this.width);
    this.text = new Array(maxRows);
    this.events = [];
    this.clear();
  }

  clear() { this.n = 0; this.head = 0; this.events.length = 0; return this; }
  get length() { return this.n; }

  append(row) {
    const o = this.head * this.width;
    for (let i = 0; i < this.width; i++) {
      const v = row[this.columns[i]];
      this.data[o + i] = typeof v === 'number' ? v : v === true ? 1 : v === false ? 0 : NaN;
    }
    if (this.stringCols.size) {
      const cell = {};
      for (const c of this.stringCols) cell[c] = String(row[c] ?? '');
      this.text[this.head] = cell;
    }
    this.head = (this.head + 1) % this.maxRows;
    if (this.n < this.maxRows) this.n++;
    return this;
  }

  /** Mark a labeled moment: a scenario event, a mode change, a trip. */
  mark(t, kind, label) {
    this.events.push({ t, kind, label });
    if (this.events.length > 500) this.events.shift();
    return this;
  }

  _row(j) { return (this.head - this.n + j + 2 * this.maxRows) % this.maxRows; }

  /** One numeric column, oldest first. */
  column(name) {
    const c = this.index.get(name);
    if (c === undefined) return new Float64Array(0);
    const out = new Float64Array(this.n);
    for (let j = 0; j < this.n; j++) out[j] = this.data[this._row(j) * this.width + c];
    return out;
  }

  latest(name) {
    const c = this.index.get(name);
    if (c === undefined || this.n === 0) return NaN;
    return this.data[this._row(this.n - 1) * this.width + c];
  }

  /** The last `span` time units of one column as {x, y}. */
  window(timeCol, valueCol, span) {
    const t = this.column(timeCol), v = this.column(valueCol);
    if (!t.length) return { x: [], y: [] };
    const t0 = t[t.length - 1] - span;
    let lo = 0, hi = t.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (t[m] >= t0) hi = m; else lo = m + 1; }
    return { x: Array.from(t.subarray(lo)), y: Array.from(v.subarray(lo)) };
  }

  toCSV() {
    const lines = [this.columns.join(',')];
    for (let j = 0; j < this.n; j++) {
      const r = this._row(j), o = r * this.width, cells = new Array(this.width);
      for (let i = 0; i < this.width; i++) {
        const name = this.columns[i];
        if (this.stringCols.has(name)) {
          const s = this.text[r]?.[name] ?? '';
          cells[i] = s.includes(',') ? `"${s.replace(/"/g, '""')}"` : s;
        } else {
          const x = this.data[o + i];
          cells[i] = Number.isFinite(x) ? String(+x.toPrecision(12)) : '';
        }
      }
      lines.push(cells.join(','));
    }
    return lines.join('\n') + '\n';
  }
}
