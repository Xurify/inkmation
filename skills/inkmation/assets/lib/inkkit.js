// inkkit.js: a pen, some washes and a sheet of paper. No dependencies, no DOM.
//
// A scene draws itself again from nothing for every pose. `p` is the Pen: every call takes page units (the view is
// 320 x 180 by default, origin top left, y down). The pen adds what a hand adds: a line that swells and thins, a
// slight miss at the corners, and "the boil", where each new drawing is traced a hair differently from the last.
//
// Nothing here uses Math.random: the same frame is always the same drawing.

import { glyph } from './inkfont.js';

// ---------------------------------------------------------------- numbers

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
/** Where t sits between a and b, as 0..1. The workhorse for timing: ease.inOut(span(t, 1, 1.5)). */
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const ease = {
  in: (u) => u * u,
  out: (u) => 1 - (1 - u) * (1 - u),
  inOut: (u) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)),
  back: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
};
/** A sine that closes: `turns` whole cycles over `seconds`. */
export const sway = (t, seconds, turns = 1, phase = 0) => Math.sin(TAU * (turns * t / seconds + phase));

export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lattice = (seed, i) => {
  let h = Math.imul(i ^ seed, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 2147483648 - 1;
};
/** Smooth noise along a line, -1..1. */
export function noise(seed, x) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(lattice(seed, i), lattice(seed, i + 1), u);
}

// ---------------------------------------------------------------- shapes: each returns a list of [x, y]

export const oval = (cx, cy, rx, ry = rx, { from = 0, to = 1, n = 16 } = {}) => {
  const k = Math.max(3, Math.round(n * Math.abs(to - from)));
  return Array.from({ length: k + 1 }, (_, i) => {
    const a = TAU * lerp(from, to, i / k);
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  }).slice(0, Math.abs(to - from) === 1 ? k : k + 1);
};
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** A lumpy closed outline, for a tree crown, a bush or a cloud. */
export const cloud = (cx, cy, rx, ry, bumps = 8, depth = 0.16) =>
  Array.from({ length: bumps * 5 }, (_, i) => {
    // Round bumps with a sharp dip between them. Bumps of one size read as a flower, so they differ.
    const b = i / 5, k = Math.floor(b), u = b - k, a = ((k + u + 0.22 * lattice(41, k) * Math.sin(Math.PI * u)) / bumps) * TAU, r = 1 - depth + depth * (1 + 0.35 * lattice(17, k)) * Math.sin(Math.PI * u) ** 0.6;
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
  });

/** Points every `step` along a list: a curve through the points, or straight runs between them. */
export function trace(points, { closed = false, smooth = true, step = 1.2 } = {}) {
  const src = closed ? [...points, points[0]] : points;
  if (src.length < 2) return src.map((q) => [...q]);
  const n = points.length;
  const at = (i) => (closed ? points[((i % n) + n) % n] : points[clamp(i, 0, n - 1)]);
  const out = [[...src[0]]];
  for (let i = 0; i < src.length - 1; i++) {
    const a = src[i], b = src[i + 1];
    const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    // Tangents that allow for uneven spacing (centripetal), so two close points do not put a kink in a long curve.
    const p0 = at(i - 1), p3 = at(i + 2), gap = (q, r) => Math.sqrt(Math.hypot(r[0] - q[0], r[1] - q[1])), d1 = gap(p0, a), d2 = gap(a, b) || 1, d3 = gap(b, p3);
    const slope = (q, r, z, e, f) => (e && f ? ((r - q) / e - (z - q) / (e + f) + (z - r) / f) * d2 : 0);
    const go = [0, 1].map((c) => [d1 ? slope(p0[c], a[c], b[c], d1, d2) : b[c] - a[c], d3 ? slope(a[c], b[c], p3[c], d2, d3) : b[c] - a[c]]);
    for (let j = 1; j <= k; j++) {
      const u = j / k;
      if (!smooth || src.length < 3) { out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); continue; }
      const u2 = u * u, u3 = u2 * u;
      out.push([0, 1].map((c) => a[c] * (2 * u3 - 3 * u2 + 1) + go[c][0] * (u3 - 2 * u2 + u) + b[c] * (3 * u2 - 2 * u3) + go[c][1] * (u3 - u2)));
    }
  }
  return out;
}
const measure = (pts) => {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return at;
};

/** The elbow (or knee) between two points, for limbs of length a and b. `side` picks which way it bends. */
export function joint(from, to, a, b, side = 1) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 1e-3, a + b - 1e-3);
  const base = Math.atan2(dy, dx), bend = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  return [from[0] + Math.cos(base + side * bend) * a, from[1] + Math.sin(base + side * bend) * a];
}

/** A hop: height (up is positive) and squash for time t, with a crouch before it and a settle after. */
export function hop(t, seconds = 1, height = 20) {
  const u = ((t % seconds) + seconds) % seconds / seconds;
  if (u < 0.2) return { y: 0, s: 1 - 0.2 * Math.sin(Math.PI * u / 0.2) };
  if (u < 0.65) { const v = (u - 0.2) / 0.45; return { y: height * Math.sin(Math.PI * v), s: 1 + 0.12 * Math.abs(Math.cos(Math.PI * v)) }; }
  if (u < 0.85) return { y: 0, s: 1 - 0.22 * Math.sin(Math.PI * (u - 0.65) / 0.2) };
  return { y: 0, s: 1 };
}

// ---------------------------------------------------------------- colour

const DAY = { ink: '#1b1d22', graphite: '#4a4d54', soft: '#85878c', mark: '#0d6764', red: '#b23a2e', ochre: '#dba850', rose: '#d48472', sage: '#86a873', sky: '#769fc4', plum: '#93789f', grey: '#a3a29c' };
const DARK = { ink: '#eeeade', graphite: '#bdbcb5', soft: '#82868c', mark: '#6fcfc8', red: '#ee8a78', ochre: '#e9bd63', rose: '#d98f80', sage: '#84a878', sky: '#6f9bc6', plum: '#9d86ac', grey: '#7f858c' };
export const PAPERS = {
  cream: { paper: '#f6f0e2', ...DAY }, white: { paper: '#fbfaf6', ...DAY }, blue: { paper: '#e7edf0', ...DAY },
  rose: { paper: '#f5e9e3', ...DAY }, sage: { paper: '#e9eee4', ...DAY }, kraft: { paper: '#d3b78f', ...DAY },
  night: { paper: '#1c222d', dark: true, ...DARK },
};

// ---------------------------------------------------------------- the pen

const I = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];

export class Pen {
  /** `surface` puts filled shapes on something: see inksurface.js. */
  constructor(surface, { view = [320, 180], wobble = 1, boil = 1, hold = 2, cycle = 3, weight = 1, step = 1.2, dark = false } = {}) {
    Object.assign(this, { surface, view, wobble, boil, hold, cycle, weight, step, dark });
    this.begin(0);
  }

  begin(frame) {
    this.frame = frame;                         // counts on past the end of a clip that has stopped, so it still boils
    this.trip = this.cycle > 0 ? Math.floor(frame / this.hold) % this.cycle : 0;
    this.scope = ''; this.count = 0; this.used = new Map(); this.m = I; this.reveal = null; this.tip = null;
  }

  // Every stroke keeps its own character from frame to frame, so it needs a name that does not move. The name is the
  // part it is in and its place in that part. Put anything that comes and goes in a part of its own.
  #seed() { return hash(`${this.scope}:${this.count++}`); }

  /** Draw a named part. A stroke added or hidden inside it does not disturb the lines of any other part. */
  part(name, fn) {
    const { scope, count } = this, key = `${scope}/${name}`, n = this.used.get(key) ?? 0;
    this.used.set(key, n + 1);
    this.scope = n ? `${key}#${n}` : key; this.count = 0;
    try { return fn(this); } finally { this.scope = scope; this.count = count; }
  }

  /** Move, turn, scale or mirror what `fn` draws. The pen keeps its width, however small the drawing gets. */
  at(x, y, { rot = 0, scale = 1, sx = 1, sy = 1, flip = false } = {}, fn) {
    const m = this.m, c = Math.cos(rot), s = Math.sin(rot), a = scale * sx * (flip ? -1 : 1), d = scale * sy;
    this.m = mul(m, [c * a, s * a, -s * d, c * d, x, y]);
    try { return fn(this); } finally { this.m = m; }
  }
  /** Squash (s < 1) or stretch (s > 1) about a point, keeping the area. */
  squash(x, y, s, fn) { return this.at(x, y, { sx: 1 / s, sy: s }, () => this.at(-x, -y, {}, fn)); }

  #page(points) { const m = this.m; return points.map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]); }

  // What the hand does to a line that was meant to be exact.
  #hand(pts, seed, { wobble = 1, bow = 0 } = {}) {
    const at = measure(pts), L = at[at.length - 1] || 1;
    const a = this.wobble * wobble * 0.75 * clamp(L / 45, 0.12, 1), b = this.boil * 0.3 * clamp(L / 30, 0.35, 1);
    const re = hash(`${seed}~${this.trip}`), sx = lattice(re, 1) * b * 0.8, sy = lattice(re, 2) * b * 0.8;
    const [p, q] = [pts[0], pts[pts.length - 1]], nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L;
    const sag = lattice(seed, 7) * bow * Math.min(3, L * 0.02) * this.wobble;
    return pts.map(([x, y], i) => {
      const s = at[i], arc = sag * Math.sin(Math.PI * s / L);
      return [
        x + noise(seed, s / 21) * a + noise(re, s / 13) * b + sx + nx * arc,
        y + noise(seed ^ 0x5bd1, s / 21) * a + noise(re ^ 0x5bd1, s / 13) * b + sy + ny * arc,
      ];
    });
  }

  // One pass of the nib along finished points: a filled outline whose width follows the pressure.
  #nib(pts, seed, { tone = 'ink', w = 1.5, taper = 1, alpha = 1 } = {}) {
    const full = measure(pts), L = full[full.length - 1];
    let u = 1;
    if (this.reveal) {
      const r = this.reveal, cost = L + r.lift;
      if (r.measuring) { r.total += cost; return; }
      if (r.left <= 0) return;
      u = clamp(r.left / Math.max(L, 1e-6)); r.left -= cost;
      if (u < 1) { const end = u * L; pts = pts.filter((_, i) => full[i] <= end); }
      this.tip = pts[pts.length - 1];
    }
    const width = w * this.weight;
    if (pts.length < 2 || L < 0.3) {
      const [x, y] = pts[0]; this.surface.fill([oval(x, y, width * 0.62, width * 0.62, { n: 10 })], tone, { alpha });
      return;
    }
    const at = measure(pts), D = at[at.length - 1], left = [], right = [];
    const inn = Math.min(5, L * 0.25), out = Math.min(9, L * 0.4);
    let r0 = 0, r1 = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      let press = 1 + 0.2 * noise(seed ^ 0x77, at[i] / 17) + 0.08 * noise(seed ^ this.trip * 977, at[i] / 6);
      press *= lerp(1, lerp(0.62, 1, clamp(at[i] / inn)), taper);
      press *= lerp(1, lerp(0.34, 1, ease.out(clamp((L - at[i]) / out))), taper);
      const r = Math.max(0.16, width * press / 2);
      if (!i) r0 = r; r1 = r;
      left.push([pts[i][0] - dy / d * r, pts[i][1] + dx / d * r]);
      right.push([pts[i][0] + dy / d * r, pts[i][1] - dx / d * r]);
    }
    const e = pts[pts.length - 1];
    // The caps wind the same way as the outline, or they would punch holes in it where they overlap.
    this.surface.fill([[...right, ...left.reverse()], oval(...pts[0], r0, r0, { n: 8 }), oval(...e, r1, r1, { n: 8 })], tone, { alpha, line: { pts, w: width, length: D } });
  }

  // Area work (washes, cut paper) takes a turn in a drawOn as well. Returns how far along it is, 0..1.
  #turn(cost) {
    const r = this.reveal;
    if (!r) return 1;
    if (r.measuring) { r.total += cost; return 0; }
    if (r.left <= 0) return 0;
    const u = cost ? clamp(r.left / cost) : 1; r.left -= cost; return u;
  }

  // ---- lines

  /** One straight pull of the pen. `over` runs past both ends, as a hand does at a corner. */
  line(a, b, { over = 0, ...o } = {}) {
    const seed = this.#seed(), [p, q] = this.#page([a, b]), d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const e = over * (0.6 + 0.4 * lattice(seed, 3)), f = over * (0.6 + 0.4 * lattice(seed, 4));
    const ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d;
    this.#nib(this.#hand(trace([[p[0] - ux * e, p[1] - uy * e], [q[0] + ux * f, q[1] + uy * f]], { step: this.step }), seed, { bow: 1, ...o }), seed, o);
  }
  /** A curve through the points in one pull. */
  curve(points, o = {}) {
    const seed = this.#seed();
    this.#nib(this.#hand(trace(this.#page(points), { step: this.step, smooth: o.smooth !== false }), seed, o), seed, o);
  }
  dot(x, y, r = 1.2, tone = 'ink') { const s = this.#seed(); this.blot(oval(x, y, r * (1 + 0.1 * lattice(s, 1)), r * (1 + 0.1 * lattice(s, 2)), { n: 10 }), { tone, wobble: 0.3, paper: false }); }
  /** A solid shape of ink. It cuts paper first, so a line under it does not show through. */
  blot(points, { tone = 'ink', smooth = true, wobble = 1, alpha = 1, paper = alpha === 1 } = {}) {
    const seed = this.#seed(), u = this.#turn(6);
    if (!u) return;
    const pts = this.#hand(trace(this.#page(points), { closed: true, smooth, step: this.step }), seed, { wobble });
    if (paper && u === 1) this.surface.cut(pts);
    this.surface.fill([pts], tone, { alpha: alpha * u });
  }

  // ---- shapes

  /**
   * A closed thing: blank paper cut in first (so it hides what is behind it), then wash, then hatching, then the outline.
   *   { smooth: false } keeps the corners and draws each side as its own line
   *   { wash: 'ochre', hatch: true | {...}, paper: false (see through), line: false (no outline) }
   */
  shape(points, { smooth = true, paper = true, wash, washing, hatch, line = true, wobble = 1, over = 0.9, ...o } = {}) {
    const seed = this.#seed();
    const loop = this.#hand(trace(this.#page(points), { closed: true, smooth, step: this.step }), seed, { wobble });
    if (paper) this.#cut(loop, !!this.reveal);
    if (wash) this.wash(points, wash, { smooth, ...washing });
    if (hatch) this.hatch(points, { smooth, ...(hatch === true ? {} : hatch) });
    if (!line) return;
    if (smooth) this.#nib([...loop, ...loop.slice(1, 4)], seed, o);
    else points.forEach((q, i) => this.line(q, points[(i + 1) % points.length], { over, wobble, ...o }));
  }
  box(x, y, w, h, o = {}) { this.shape(rect(x, y, w, h), { smooth: false, ...o }); }
  loop(cx, cy, rx, ry = rx, o = {}) {
    if (typeof ry === 'object') { o = ry; ry = rx; }
    // Start somewhere different on each one, so the joins do not all sit on the same side.
    const a = lattice(hash(`${this.scope}:${this.count}`), 5);
    this.shape(oval(cx, cy, rx, ry, { from: a, to: a + 1 }), o);
  }
  /** Blank paper over whatever is there. */
  cut(points, { smooth = true } = {}) { this.#cut(trace(this.#page(points), { closed: true, smooth, step: this.step })); }
  #cut(pts, growing = false) {
    const r = this.reveal;
    if (r?.measuring || (r && r.left <= 0)) return;
    // While a shape is being drawn on, its paper follows the pen instead of blanking the whole patch at once.
    if (growing) { const L = measure(pts).at(-1); pts = pts.slice(0, Math.max(2, Math.ceil(pts.length * clamp(r.left / L)))); }
    if (pts.length > 2) this.surface.cut(pts);
  }

  // ---- tone

  /** A watercolour wash, set down a little off the drawing. `strength` 1 is a normal wash, 2 a strong one. */
  wash(points, hue, { strength = 1, shift = [1.2, 1.4], loose = 1, smooth = true } = {}) {
    const seed = this.#seed(), base = trace(this.#page(points), { closed: true, smooth, step: 2.4 }), at = measure(base), L = at.at(-1);
    const u = this.#turn(clamp(L * 0.2, 8, 40));
    if (!u) return;
    const slow = this.boil ? this.trip : 0, size = clamp(L / 120, 0.25, 1);
    for (let k = 0; k < 3; k++) {
      const s = hash(`${seed}w${k}`), re = hash(`${s}~${slow}`);
      // The offset fades to nothing at the seam, so the outline closes.
      const pts = base.map(([x, y], i) => {
        const e = Math.min(1, at[i] / 6, (L - at[i]) / 6), a = 2.1 * loose * size * e;
        return [x + shift[0] + noise(s, at[i] / 15) * a + noise(re, at[i] / 20) * 0.35 * e, y + shift[1] + noise(s ^ 99, at[i] / 15) * a + noise(re ^ 99, at[i] / 20) * 0.35 * e];
      });
      this.surface.fill([pts], hue, { wash: true, alpha: clamp(0.2 * strength * u), edge: k === 0 ? 0.3 * strength * u : 0 });
    }
  }
  /** The highlighter: the one thing the picture is about. */
  patch(cx, cy, rx, ry = rx, { hue = 'mark', strength = 0.7 } = {}) {
    const s = hash(`${this.scope}:${this.count}p`);
    this.wash(oval(cx, cy, 1, 1, { n: 9 }).map(([x, y], i) => { const k = 1 + 0.1 * lattice(s, i); return [cx + (x - cx) * rx * k, cy + (y - cy) * ry * k]; }), hue, { strength, shift: [0, 0] });
  }
  /** Shade a shape with parallel strokes. Call it twice at two angles to cross-hatch. */
  hatch(points, { angle = -0.9, gap = 3.6, w = 0.75, tone = 'graphite', smooth = true, inset = 0.8, alpha = 1 } = {}) {
    const seed = this.#seed(), poly = trace(this.#page(points), { closed: true, smooth, step: 2 });
    const c = Math.cos(angle), s = Math.sin(angle), turned = poly.map(([x, y]) => [x * c + y * s, -x * s + y * c]);
    const ys = turned.map((q) => q[1]), top = Math.min(...ys), bottom = Math.max(...ys);
    for (let y = top + gap * 0.6, n = 0; y < bottom; y += gap, n++) {
      const v = y + lattice(seed, n) * gap * 0.16, xs = [];
      for (let i = 0; i < turned.length - 1; i++) {
        const [a, b] = [turned[i], turned[i + 1]];
        if ((a[1] > v) !== (b[1] > v)) xs.push(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const len = xs[i + 1] - xs[i] - inset * 2;
        if (len < 1.2) continue;
        const h = hash(`${seed}h${n}.${i}`), a = xs[i] + inset + Math.abs(lattice(h, 1)) * Math.min(2, len * 0.12), b = xs[i + 1] - inset - Math.abs(lattice(h, 2)) * Math.min(4, len * 0.2);
        const line = trace([[a * c - v * s, a * s + v * c], [b * c - v * s, b * s + v * c]], { step: this.step });
        this.#nib(this.#hand(line, h, { wobble: 0.6 }), h, { tone, w, alpha });
      }
    }
  }

  // ---- signs and words

  /** Movement, or handing over. Never time. */
  arrow(points, { tone = 'mark', w = 2.1, head = 8, ...o } = {}) {
    this.curve(points, { tone, w, taper: 0.4, ...o });
    const pts = trace(points, { step: 1 }), [x, y] = pts.at(-1), q = pts[Math.max(0, pts.length - 7)], a = Math.atan2(y - q[1], x - q[0]);
    const wing = (d) => [x - Math.cos(a + d) * head, y - Math.sin(a + d) * head];
    this.curve([wing(0.5), [x, y], wing(-0.5)], { tone, w, smooth: false, taper: 0.4, ...o });
  }
  /** How wide some words will be. */
  textWidth(text, size = 16) { let w = 0; for (const ch of text.normalize('NFC')) w += glyph(ch).advance * size / 10; return w; }
  /** Words written with the pen, a letter at a time. `size` is the height of a capital; y is the line they sit on. */
  write(text, x, y, { size = 16, align = 'left', tone = 'ink', w = Math.max(1, size * 0.1), slant = 0.06, ...o } = {}) {
    let cx = x - (align === 'center' ? 0.5 : align === 'right' ? 1 : 0) * this.textWidth(text, size);
    const k = size / 10;
    this.part(`write:${text}`, () => {
      for (const ch of text.normalize('NFC')) {
        const g = glyph(ch), lift = lattice(hash(`${text}${cx.toFixed(1)}`), 1) * size * 0.025;
        for (const { points, smooth } of g.strokes) {
          const pts = points.map(([px, py]) => [cx + (px - py * slant) * k, y + py * k + lift]);
          if (pts.length === 1) this.dot(...pts[0], w * 0.75, tone);
          else this.curve(pts, { tone, w, smooth, taper: 0.45, wobble: 0.7, ...o });
        }
        cx += g.advance * k;
      }
    });
  }
  ground(y = 150, x0 = 24, x1 = 296, o = {}) {
    this.curve([[x0, y + 0.8], [lerp(x0, x1, 0.3), y - 0.7], [lerp(x0, x1, 0.66), y + 0.7], [x1, y - 0.4]], { tone: 'soft', w: 1.1, ...o });
  }

  // ---- drawing on

  /**
   * Draw `fn` with the pen, stroke by stroke, up to u (0..1), in the order the scene draws it. Long lines take
   * longer than short ones. `pen: true` shows the pen doing it.
   */
  drawOn(u, fn, { lift = 7, pen = false } = {}) {
    if (this.reveal) return fn(this);           // already inside one: the outer one keeps the time
    if (u >= 1) return fn(this);
    if (u <= 0) return;
    const { count } = this, used = new Map(this.used);
    this.reveal = { measuring: true, total: 0, lift };
    try {
      fn(this);
      this.count = count; this.used = used; this.tip = null;
      this.reveal = { left: u * this.reveal.total, lift };
      fn(this);
    } finally { this.reveal = null; }
    if (pen && this.tip) { const m = this.m; this.m = I; this.part('the pen', () => this.dipPen(...this.tip)); this.m = m; }
  }
  /** A dip pen with its point at x, y. */
  dipPen(x, y, { rot = 0.62, scale = 1 } = {}) {
    this.at(x, y, { rot, scale }, () => {
      this.shape([[-1.9, -18], [1.9, -18], [2.7, -62], [0, -70], [-2.7, -62]], { smooth: false, wash: 'ochre', washing: { strength: 2 }, w: 1.1, over: 0.2 });
      this.shape([[0, 0], [-2.4, -9], [-1.9, -18], [1.9, -18], [2.4, -9]], { smooth: false, wash: 'grey', w: 1.1, over: 0.2 });
      this.line([0, -1.5], [0, -8], { w: 0.7 });
    });
  }

  // ---- things people hold

  /**
   * A book, centred on (x, y), `size` tall, turned the right way for whoever has it.
   *   open: false     closed, its cover to us: being carried or handed over
   *   open: true      being read. `reader` says where the reader is: 1 to the right of the book, -1 to the left,
   *                   0 behind it, looking out at us. We see the cover; the pages open towards the reader.
   */
  book(x, y, { size = 30, open = false, reader = 1, wash = 'red', rot = 0, name = 'book' } = {}) {
    if (![-1, 0, 1].includes(reader)) throw new Error('p.book: reader is 1 (right of the book), -1 (left) or 0 (behind it).');
    const k = size / 34, small = clamp(size / 30, 0.7, 1.15);
    const o = { smooth: false, over: 0.25, wobble: 0.5 }, wet = { loose: 0.2, shift: [0, 0] };
    const cover = { ...o, w: 1.5 * small, wash, washing: { ...wet, strength: this.dark ? 2.6 : 1.9 } };
    // Paper is blank on a light sheet. On a dark one it has to be painted.
    const page = { ...o, w: 1.05 * small, ...(this.dark ? { wash: 'ink', washing: { ...wet, strength: 3 } } : {}) };
    const thin = { w: 0.9 * small, wobble: 0.5 };
    this.part(name, () => this.at(x, y, { rot, scale: k, flip: open && reader < 0 }, () => {
      if (!open) {
        this.shape([[-10, -15], [13.5, -15], [13.5, 17], [-10, 17]], page);
        this.shape([[-13, -17], [11, -17], [11, 15], [-13, 15]], cover);
        this.line([-9, -16.5], [-9, 14.5], thin);
        this.shape([[-4.5, -10], [6.5, -10], [6.5, -3], [-4.5, -3]], { ...page, w: 0.9 * small });
      } else if (reader === 0) {
        this.shape([[-22, -15], [0, -11], [22, -15], [22, 10], [0, 14], [-22, 10]], page);
        this.shape([[-24, -13], [0, -8.5], [0, 17], [-24, 12]], cover);
        this.shape([[0, -8.5], [24, -13], [24, 12], [0, 17]], cover);
        this.shape([[6, -4], [17, -6], [17, 0], [6, 2]], { ...page, w: 0.9 * small });
      } else {
        this.shape([[-15, -8], [7, -14.5], [12, 4], [-9, 14]], cover);
        this.shape([[-13, -7.5], [6, -12.8], [11, 4], [-8, 13]], page);
        this.shape([[-14, -9], [10, -5.5], [15, 14], [-8, 13]], page);
        this.shape([[-15, -7], [10, -3], [15, 17], [-9, 15]], cover);
        this.line([-11.8, -6], [-6, 14.6], thin);
        this.shape([[-4, -1], [5, 0.4], [6.4, 5.4], [-2.6, 4.2]], { ...page, w: 0.9 * small });
      }
    }));
  }

  // ---- people

  /**
   * Somebody standing on (x, ground). Everything is measured from their height.
   *   outfit: 'stick' | 'coat' | 'dress'      hair: 'short' | 'bun' | 'long' | 'none'
   *   face: 1 looks right, -1 left, 0 at you  walk: phase of the step cycle, 0..1 (move them stride(h) per cycle)
   *   left, right: where that hand is, measured from their feet in heights, e.g. [0.4, -0.8]
   */
  person(x, ground, { h = 58, outfit = 'coat', hair = 'short', face = 0, walk = null, left, right, wash = 'ochre', tone = 'ink', blink = false, mouth = 'smile', name = 'person' } = {}) {
    const dir = face < 0 ? -1 : 1, bob = walk == null ? 0 : -0.018 * (1 - Math.cos(TAU * walk * 2)) / 2;
    this.part(name, () => this.at(x, ground, { scale: h }, () => {
      const stick = outfit === 'stick', hip = [0, -0.3 + bob], hem = outfit === 'dress' ? -0.2 : -0.26, sh = -0.665 + bob;
      const line = { tone, w: 1.45 };
      const foot = (i) => {
        if (walk == null) return [(i ? 0.075 : -0.075) * (stick ? 1.7 : 1), 0];
        const u = (((walk + i * 0.5) % 1) + 1) % 1;
        return u < 0.5 ? [dir * lerp(0.13, -0.13, u * 2), 0] : [dir * lerp(-0.13, 0.13, ease.inOut(u * 2 - 1)), -0.075 * Math.sin(TAU * (u - 0.5))];
      };
      const leg = (i) => this.part(`leg${i}`, () => {
        const f = foot(i), top = [hip[0] + (stick || walk != null ? 0 : (i ? 0.06 : -0.06)), hip[1]];
        const knee = walk == null ? [(top[0] + f[0]) / 2, (top[1] + f[1]) / 2] : joint(top, f, 0.16, 0.16, -dir);
        this.curve([top, knee, f], { ...line, taper: 0.3 });
        if (!stick) this.line(f, [f[0] + (face || (i ? 1 : -1)) * 0.075, f[1] + 0.004], { ...line, w: 2 });
      });
      const swing = walk == null ? 0 : Math.cos(TAU * walk) * 0.13 * dir;
      const arm = (i, hand) => this.part(`arm${i}`, () => {
        const s = i ? 1 : -1, from = [s * (stick ? 0 : 0.085), sh + 0.035];
        const to = hand ?? [s * (stick ? 0.17 : walk == null ? 0.17 : 0.07) + swing * s, -0.36 + bob];
        const dx = to[0] - from[0], dy = to[1] - from[1], hangs = dy > 1.2 * Math.abs(dx);
        // An elbow drops below a hand held out or up, and points away from the body when the hand hangs.
        const elbow = joint(from, to, 0.175, 0.175, hand ? (dx > 0 ? 1 : -1) * (hangs ? -1 : 1) : -s);
        this.curve(stick ? [from, to] : [from, elbow, to], { ...line, taper: 0.4 });
      });
      leg(0); leg(1);
      if (stick) this.line([0, -0.71 + bob], hip, line);
      else {
        const f = outfit === 'dress' ? 0.2 : 0.135;
        this.part('body', () => {
          this.shape([[-0.07, sh], [0.07, sh], [0.125, sh + 0.12], [f, hem + bob], [0, hem + 0.015 + bob], [-f, hem + bob], [-0.125, sh + 0.12]], { ...line, wash, washing: { shift: [1, 0.8], loose: 0.7 }, wobble: 0.6 });
          if (outfit === 'coat') this.line([face * 0.05, sh + 0.05], [face * 0.06, hem - 0.02 + bob], { tone: 'graphite', w: 0.8 });
        });
      }
      arm(0, left); arm(1, right);
      const r = 0.145, cy = -1 + r + bob, lx = face * 0.05;
      this.part('head', () => {
        if (hair === 'bun') this.blot(oval(-face * 0.08, cy - r * 1.2, 0.058, 0.052), { tone });
        if (hair === 'long') this.blot([[-r * 0.9, cy - r * 0.7], [0, cy - r * 1.12], [r * 0.9, cy - r * 0.7], [r * 1.1, cy + r * 0.7], [r * 0.95, cy + r * 1.35], [-r * 0.95, cy + r * 1.35], [-r * 1.1, cy + r * 0.7]], { tone });
        this.loop(0, cy, r, r, { ...line, wobble: 0.5 });
        if (hair !== 'none') this.blot([[-r * 1.02, cy - 0.01], [-r * 0.86, cy - r * 0.72], [0, cy - r * 1.14], [r * 0.86, cy - r * 0.72], [r * 1.02, cy - 0.01], [r * 0.7 + lx, cy - r * 0.42], [lx, cy - r * 0.52], [-r * 0.7 + lx, cy - r * 0.42]], { tone, wobble: 0.4 });
        if (stick && face === 0 && mouth === 'none') return;
        for (const s of [-1, 1]) {
          const ex = lx + s * 0.047, ey = cy + 0.012;
          if (blink) this.line([ex - 0.018, ey], [ex + 0.018, ey], { tone, w: 0.9 }); else this.dot(ex, ey, 0.0165, tone);
        }
        if (mouth === 'smile') this.curve([[lx - 0.04, cy + 0.062], [lx, cy + 0.084], [lx + 0.04, cy + 0.062]], { tone, w: 1 });
        if (mouth === 'open') this.blot(oval(lx, cy + 0.075, 0.026, 0.03), { tone, wobble: 0.3 });
      });
    }));
  }
}
/** How far somebody of height h walks in one step cycle, with no sliding feet. */
export const stride = (h = 58) => 0.52 * h;
