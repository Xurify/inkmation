// inksurface.js: where the pen's shapes land. A canvas (in a browser or in Node) with paper, grain and pigment, or an
// SVG with the same shapes flat, for a page that wants vector.

import { clamp, rng } from './inkkit.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// ---------------------------------------------------------------- grain

const TILE = 512;                              // pixels a side
const UNITS = 104;                             // page units a side, so the grain is the same size at every resolution
let fields = null;
// Noise that wraps at the tile edge, `cells` lumps a side.
function lumps(seed, cells) {
  const r = rng(seed), g = Float32Array.from({ length: cells * cells }, () => r()), out = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const fx = x / TILE * cells, fy = y / TILE * cells, ix = Math.floor(fx), iy = Math.floor(fy);
    let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = g[iy * cells + ix], b = g[iy * cells + (ix + 1) % cells], c = g[((iy + 1) % cells) * cells + ix], d = g[((iy + 1) % cells) * cells + (ix + 1) % cells];
    out[y * TILE + x] = (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  return out;
}
// Push the samples about, or the square lattice under the noise shows when you zoom in.
function stir(field, seed) {
  const a = lumps(seed, 75), b = lumps(seed + 1, 75), out = new Float32Array(TILE * TILE), M = TILE - 1;
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) { const i = y * TILE + x; out[i] = field[((y + Math.round(b[i] * 14)) & M) * TILE + ((x + Math.round(a[i] * 14)) & M)]; }
  return out;
}
const grain = () => (fields ??= { tooth: stir(lumps(3, 170), 21), fine: stir(lumps(5, 256), 23), mid: stir(lumps(8, 40), 25), broad: lumps(13, 9) });
const step = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

// How much of each paint the paper takes, 0..1.
const TAKE = {
  ink: (f, i) => 0.93 + 0.07 * step(0.2, 0.5, f.tooth[i]),
  pencil: (f, i) => 0.62 + 0.38 * step(0.25, 0.6, f.tooth[i] * 0.35 + f.fine[i] * 0.65),
  wash: (f, i) => 0.5 + 0.34 * f.broad[i] + 0.26 * f.mid[i] + 0.3 * step(0.55, 0.85, f.tooth[i]) - 0.16 * f.fine[i],
};

// ---------------------------------------------------------------- canvas

export class CanvasSurface {
  /** `make(w, h)` returns a new canvas. */
  constructor(canvas, { make, palette, view, clear = false, grain: grit = 1 }) {
    Object.assign(this, { canvas, make, palette, view, clear, grit, tiles: new Map() });
    this.ctx = canvas.getContext('2d');
    this.resize();
  }
  resize() {
    const { width: w, height: h } = this.canvas, [vw, vh] = this.view;
    this.k = Math.min(w / vw, h / vh); this.ox = (w - vw * this.k) / 2; this.oy = (h - vh * this.k) / 2;
    // The part of the page you can see, in page units. Bigger than the view when the screen is another shape.
    this.bounds = { x0: -this.ox / this.k, y0: -this.oy / this.k, x1: (w - this.ox) / this.k, y1: (h - this.oy) / this.k };
    this.paints = new Map(); this.sheet = null;
    if (!this.clear) this.#paper();
  }
  #tile(kind, hex) {
    const key = kind + hex;
    if (this.tiles.has(key)) return this.tiles.get(key);
    const c = this.make(TILE, TILE), x = c.getContext('2d'), img = x.createImageData(TILE, TILE), f = grain(), [r, g, b] = rgb(hex), take = TAKE[kind];
    for (let i = 0; i < TILE * TILE; i++) {
      img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = 255 * clamp(1 - this.grit * (1 - take(f, i)));
    }
    x.putImageData(img, 0, 0); this.tiles.set(key, c); return c;
  }
  #paint(tone, wash) {
    const key = tone + (wash ? '~' : '');
    if (this.paints.has(key)) return this.paints.get(key);
    const hex = this.palette[tone] ?? tone;
    if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`No ink called "${tone}". Use one of ${Object.keys(this.palette).filter((k) => k !== 'dark').join(', ')}, or a colour like #a04030.`);
    const kind = wash ? 'wash' : tone === 'graphite' || tone === 'soft' ? 'pencil' : 'ink';
    const p = this.ctx.createPattern(this.#tile(kind, hex), 'repeat'), s = UNITS / TILE * this.k;
    p.setTransform({ a: s, b: 0, c: 0, d: s, e: this.ox, f: this.oy });
    this.paints.set(key, p); return p;
  }
  #paper() {
    const { width: w, height: h } = this.canvas, f = grain(), dark = this.palette.dark;
    const c = this.make(w, h), x = c.getContext('2d');
    x.fillStyle = this.palette.paper; x.fillRect(0, 0, w, h);
    // Light and dark flecks at two sizes that do not line up, so the tile never shows.
    const t = this.make(TILE, TILE), tx = t.getContext('2d'), img = tx.createImageData(TILE, TILE);
    for (let i = 0; i < TILE * TILE; i++) {
      const v = (f.tooth[i] - 0.5) * 0.055 + (f.fine[i] - 0.5) * 0.07 + (f.mid[i] - 0.5) * 0.012, d = dark ? 0.6 : 1;
      const on = v > 0 ? 255 : dark ? 0 : 70; img.data[i * 4] = on; img.data[i * 4 + 1] = v > 0 ? 255 : on * 0.8; img.data[i * 4 + 2] = v > 0 ? 255 : on * 0.5; img.data[i * 4 + 3] = 255 * Math.abs(v) * d * this.grit;
    }
    tx.putImageData(img, 0, 0);
    for (const [z, r] of [[1, 0], [1.7, 0.5]]) {
      const p = x.createPattern(t, 'repeat'), s = UNITS / TILE * this.k * z; p.setTransform({ a: s * Math.cos(r), b: s * Math.sin(r), c: -s * Math.sin(r), d: s * Math.cos(r), e: 0, f: 0 });
      x.fillStyle = p; x.fillRect(0, 0, w, h);
    }
    const g = x.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.56);
    g.addColorStop(0, 'rgba(60,40,10,0)'); g.addColorStop(1, dark ? 'rgba(0,0,0,0.28)' : 'rgba(90,60,20,0.09)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    this.sheet = c; this.blank = this.ctx.createPattern(c, 'no-repeat');
  }
  start() {
    const { ctx } = this;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round';
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.sheet) ctx.drawImage(this.sheet, 0, 0);
  }
  #path(shapes) {
    const { ctx, k, ox, oy } = this;
    ctx.beginPath();
    for (const s of shapes) { for (let i = 0; i < s.length; i++) { const x = s[i][0] * k + ox, y = s[i][1] * k + oy; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); }
  }
  fill(shapes, tone, { alpha = 1, wash = false, edge = 0 } = {}) {
    const { ctx } = this;
    this.#path(shapes);
    ctx.globalCompositeOperation = this.palette.dark || this.clear ? 'source-over' : 'multiply';
    ctx.globalAlpha = alpha; ctx.fillStyle = this.#paint(tone, wash); ctx.fill();
    // Pigment gathers where a wash dries.
    if (edge) { ctx.globalAlpha = clamp(edge); ctx.lineWidth = 0.7 * this.k; ctx.strokeStyle = ctx.fillStyle; ctx.stroke(); }
  }
  cut(points) {
    const { ctx } = this;
    this.#path([points]); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = this.clear ? 'destination-out' : 'source-over';
    ctx.fillStyle = this.clear ? '#000' : this.blank; ctx.fill();
  }
}

// ---------------------------------------------------------------- svg

const n1 = (x) => String(Math.round(x * 10) / 10);
const path = (pts, close = true) => {
  if (pts.length < 3) return `M${pts.map((q) => q.map(n1).join(' ')).join('L')}`;
  // Through the midpoints: half the points of the canvas outline, and still round when it is blown up.
  let d = close ? '' : `M${pts[0].map(n1).join(' ')}`; const n = pts.length;
  for (let i = close ? 0 : 1; i < (close ? n : n - 1); i++) { const a = pts[i], b = pts[(i + 1) % n], m = `${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2)}`; d += d ? `Q${a.map(n1).join(' ')} ${m}` : `M${m}`; }
  return close ? `${d}Z` : `${d}L${pts[n - 1].map(n1).join(' ')}`;
};
/**
 * The same drawing as SVG. Every colour is a CSS variable with the paper's colour as its fallback (--ink-graphite,
 * --ink-paper and so on), so a page can theme it. `seconds` makes the strokes draw themselves.
 */
export class SvgSurface {
  constructor({ palette, view, clear = false, seconds = 0, id = 'ink' }) { Object.assign(this, { palette, view, clear, seconds, id }); this.bounds = { x0: 0, y0: 0, x1: view[0], y1: view[1] }; }
  start() { this.items = []; }
  #paint(tone) { const hex = this.palette[tone]; if (!hex && !/^#[0-9a-f]{6}$/i.test(tone)) throw new Error(`No ink called "${tone}".`); return hex ? `var(--ink-${tone},${hex})` : tone; }
  fill(shapes, tone, { alpha = 1, wash = false, line } = {}) { this.items.push({ d: shapes.map((s) => path(s)).join(''), fill: this.#paint(tone), alpha: wash ? alpha * 0.85 : alpha, line, cost: line ? line.length + 7 : wash ? 6 : 3 }); }
  cut(points) { this.items.push({ d: path(points), fill: this.#paint('paper'), alpha: 1, cost: 0 }); }
  toString(title = '') {
    const [w, h] = this.view, { id, seconds } = this, total = this.items.reduce((a, i) => a + i.cost, 0) || 1; let at = 0, masks = '', body = '';
    this.items.forEach((it, i) => {
      const delay = at / total * seconds, len = Math.max(0.05, it.cost / total * seconds); at += it.cost;
      const css = seconds ? `;--d:${delay.toFixed(2)}s;--t:${len.toFixed(2)}s` : '', drawn = seconds && it.line;
      if (drawn) masks += `<mask id="${id}${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><path class="${id}-l" d="${path(it.line.pts, false)}" pathLength="1" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="${n1(it.line.w * 2.4)}" style="${css.slice(1)}"/></mask>`;
      body += `<path d="${it.d}" style="fill:${it.fill}${drawn ? '' : css}"${it.alpha < 1 ? ` fill-opacity="${it.alpha.toFixed(2)}"` : ''}${drawn ? ` mask="url(#${id}${i})"` : seconds ? ` class="${id}-f"` : ''}/>`;
    });
    // The start sits a little past 1, or the round cap leaves a dot before the pen gets there.
    const style = seconds ? `<style>.${id}-l{stroke-dasharray:1 2;stroke-dashoffset:1.06;animation:${id}-l var(--t) linear var(--d) forwards}.${id}-f{opacity:0;animation:${id}-f .3s ease-out var(--d) forwards}@keyframes ${id}-l{to{stroke-dashoffset:0}}@keyframes ${id}-f{to{opacity:1}}@media (prefers-reduced-motion:reduce){.${id}-l{stroke-dasharray:none;animation:none}.${id}-f{opacity:1;animation:none}}</style>` : '';
    const esc = title.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${title ? ` role="img" aria-label="${esc}"` : ' aria-hidden="true"'}>${style}${masks ? `<defs>${masks}</defs>` : ''}${this.clear ? '' : `<path d="M0 0H${w}V${h}H0Z" style="fill:${this.#paint('paper')}"/>`}${body}</svg>`;
  }
}
