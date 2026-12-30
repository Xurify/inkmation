// inkkit.js: a pen, some washes and a sheet of paper. No dependencies, no DOM.
//
// A scene draws itself again from nothing for every pose. `p` is the Pen: every call takes page units (the view is
// 320 x 180 by default, origin top left, y down). The pen adds what a hand adds: a line that swells and thins, a
// slight miss at the corners, and "the boil", where each new drawing is traced a hair differently from the last.
//
// Nothing here uses Math.random: the same frame is always the same drawing.

import { glyph } from './inkfont.js';
import { HANDS } from './inkhands.js';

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
  // Down and up again without a jolt, up slowing and down speeding, and the shape is itself again at every change.
  if (u < 0.25) return { y: 0, s: 1 - 0.15 * Math.sin(Math.PI * u / 0.25) ** 2 };
  if (u < 0.7) { const v = (u - 0.25) / 0.45; return { y: height * 4 * v * (1 - v), s: 1 + 0.07 * Math.sin(TAU * v) ** 2 }; }
  if (u < 0.95) return { y: 0, s: 1 - 0.15 * Math.sin(Math.PI * (u - 0.7) / 0.25) ** 2 };
  return { y: 0, s: 1 };
}

/**
 * Walk from one place to another and stop, with real footsteps: each foot lands once and stays there until it lifts,
 * and the last step brings the feet together. Give the answer to person or animal as `walk`, and use its x.
 *   const go = kit.stroll(t, { from: 40, to: 150, start: 0.3, h: 58 });   p.person(go.x, 150, { h: 58, face: 1, walk: go });
 * `seconds` sets how long it takes; without it the pace is a natural one. `go.end` is when it is over. `legs: 4` for an animal, `run: true` to run.
 * `steps` is how many times a foot comes down, the one that closes the walk included.
 */
export function stroll(t, { from, to, start = 0, h = 58, seconds, steps, legs = 2, run = false }) {
  const D = to - from, far = Math.abs(D), dir = D < 0 ? -1 : 1, step = (legs === 4 ? 0.45 : run ? 0.5 : 0.3) * h, n = Math.max(1, steps ? steps - 1 : Math.round(far / step)), s = far / n;
  const long = seconds ?? (n + 1) * (legs === 4 ? 0.24 : run ? 0.2 : 0.32), end = start + long, T = span(t, start, end) * (n + 1);
  // The body gathers speed over the first step and loses it over the last.
  const q = T < 1 ? T * T / 2 : T > n ? n - (n + 1 - T) ** 2 / 2 : T - 0.5, going = t > start && t < end;
  const feet = [0, 1].map((i) => {
    let k = i, u = 0;                             // the step this foot is on, or taking
    for (let j = i ? 1 : 2; j <= n + 1; j += 2) { if (T >= j - 0.95) { k = j; u = clamp((T - j + 0.95) / 0.9); } }
    const place = (m) => clamp(m, 0, n) * s * dir + (m <= 0 || m >= n ? (i ? 0.075 : -0.075) * h : 0), was = T < (i ? 0.05 : 1.05) ? place(0) : place(k - 2), next = T < (i ? 0.05 : 1.05) ? place(0) : place(k), g = u * u * (3 - 2 * u);
    return [(lerp(was, next, g) - q * s * dir) / h, -(run ? 0.12 : 0.075) * Math.sin(Math.PI * u) ** 1.2 * (u < 1 ? 1 : 0)];
  });
  return { x: from + dir * q * s, run, going, end, feet, bounce: 0.5 + 0.5 * Math.cos(TAU * T), far: clamp(Math.min(q, n - q) * 1.4), phase: q * s / (legs === 4 ? 0.9 * h : 0.52 * h) };
}
/**
 * A jump from one point to another, higher, lower or level: crouch, spring, arc, land, settle.
 *   const j = kit.leap(t, { from: [60, 150], to: [150, 90], start: 1 });
 *   p.animal(j.x, j.y, { kind: 'cat', jump: j });      p.person(j.x, j.y, { sit: j.crouch * 0.5 })
 * For something thrown or kicked, `ready: 0, land: 0`: only the arc.
 * `up`: how far the arc rises over the higher end. `j.end`: when it has settled. `j.air`: is it off the ground?
 */
export function leap(t, { from, to, start = 0, up = 14, ready = 0.45, fly, land = 0.4 }) {
  const top = Math.min(from[1], to[1]) - up, rise = Math.sqrt(from[1] - top), fall = Math.sqrt(to[1] - top), air = fly ?? clamp((rise + fall) * 0.038, 0.35, 0.8), a = start + ready, b = a + air;
  // One pull of gravity all the way: up slowing, down speeding.
  const u = span(t, a, b), s = u * (rise + fall) - rise, y = t <= a ? from[1] : t >= b ? to[1] : top + s * s, dir = to[0] < from[0] ? -1 : 1;
  if (!ready && !land) return { x: lerp(from[0], to[0], u), y, crouch: 0, leap: 0, tilt: 0, push: 0, hind: 0, air: t > a && t < b, dir, end: b };
  const push = t < a ? ease.in(span(t, a - 0.14, a)) : 1 - ease.inOut(span(u, 0, 0.45)), hind = t < b ? ease.inOut(span(u, 0.6, 1)) : 1 - ease.inOut(span(t, b, b + 0.2));
  const down = t < a ? ease.inOut(span(t, start, a - 0.12)) * (1 - ease.in(span(t, a - 0.12, a))) : t < b ? 0.4 * ease.inOut(span(u, 0.7, 1)) : 0.4 + 0.3 * Math.sin(Math.PI * span(t, b, b + land)) - 0.4 * ease.inOut(span(t, b, b + land));
  const tilt = t <= a ? 0.35 * span(t, a - 0.12, a) : t >= b ? -0.25 * (1 - span(t, b, b + land * 0.6)) : lerp(0.35, -0.25, u);
  return { x: lerp(from[0], to[0], u), y, crouch: down, leap: t > a && t < b ? Math.sin(Math.PI * u) : 0, tilt, push, hind, air: t > a && t < b, dir, end: b + land };
}
/**
 * One step up, onto a kerb, a stair or a box: the front foot goes up, the weight moves over it, that leg lifts the body and
 * the other foot follows. Up to 0.3 of `h` high and about 0.35 to 0.45 of `h` along.
 *   const up = kit.climb(t, { from: [100, 150], to: [130, 130], start: 1, h: 80 });   p.person(up.x, 150, { h: 80, face: 1, ...up.pose });
 * The points are where they stand before and after. Afterwards `up.end`; for stairs, start the next one there.
 */
export function climb(t, { from, to, start = 0, h = 58, seconds = 1.9 }) {
  const dir = to[0] < from[0] ? -1 : 1, T = span(t, start, start + seconds), part = (a, b) => ease.inOut(span(T, a, b)), high = from[1] - to[1];
  const foot = (off, a, b) => { const u = span(T, a, b), on = ease.inOut(span(u, 0.2, 1)); return [lerp(from[0], to[0], on) + off * h, lerp(from[1], to[1], ease.out(span(u, 0, 0.75))) - 0.09 * h * Math.sin(Math.PI * u) ** 1.3]; };
  const lead = foot(0.075 * dir, 0.12, 0.44), trail = foot(-0.075 * dir, 0.56, 0.92), over = part(0.5, 0.86), ready = part(0, 0.14) * (1 - part(0.14, 0.4));
  // Standing on the back leg the hips can only get a little ahead of it. Then the front leg takes everything.
  const hips = [from[0] + dir * h * (0.09 * part(0.14, 0.46) - 0.02 * ready) * (1 - over) + (to[0] - from[0]) * over, from[1] - 0.355 * h + 0.012 * h * ready + 0.02 * h * part(0.38, 0.5) * (1 - over) - high * over];
  const lean = 0.3 * part(0.3, 0.52) * (1 - part(0.62, 0.94)) + 0.04 * ready, out = part(0.05, 0.3) * (1 - part(0.7, 1)), arms = { back: [-0.15 - 0.09 * out, -0.31 - 0.05 * out], front: [0.15 + 0.2 * out, -0.31 - 0.17 * out] };
  const mirror = ([a, b]) => [-a, b];
  return { x: hips[0], end: start + seconds, going: T > 0 && T < 1, pose: { hips, lean, feetAt: dir > 0 ? [trail, lead] : [lead, trail], left: dir > 0 ? arms.back : mirror(arms.front), right: dir > 0 ? arms.front : mirror(arms.back) } };
}
/**
 * Scenery that goes past: where each repeat is when it has all moved `travel` to the left. `i` says which of the
 * `kinds` to draw, so trees need not be twins. A loop closes when it travels a whole number of gap x kinds.
 *   for (const { x, i } of kit.tiles(speed * t, 80, { kinds: 3 })) p.part(`tree${i}`, () => ...at x..., { twins: true });
 */
export function tiles(travel, gap, { kinds = 1, from = -160, to = 480 } = {}) {
  const list = [];
  for (let k = Math.ceil((from + travel) / gap); k * gap - travel <= to; k++) list.push({ x: k * gap - travel, i: ((k % kinds) + kinds) % kinds });
  return list;
}

// Where the shoulders are on a standing figure, and what a pose is when nothing is asked of it.
const SHOULDER = { left: [-0.085, -0.63], right: [0.085, -0.63] };
export const REST = { sit: 0, lean: 0, nod: 0, left: [-0.16, -0.305], right: [0.16, -0.305], feet: [[-0.075, 0], [0.075, 0]] };
// How far a pose has left rest behind, 0..1. Near rest an arm hangs or swings by itself, so a gesture grows out of the walk.
const away = (q, rest, room) => (q ? ease.inOut(clamp(Math.hypot(q[0] - rest[0], q[1] - rest[1]) / room)) : 0);
const mix = (name, a, b, u) => {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, u);
  if (!Array.isArray(a) || !Array.isArray(b)) return u < 1 ? a : b;
  const s = SHOULDER[name];
  if (!s) return a.map((v, i) => mix('', v, b[i], u));
  // A hand swings round its shoulder. In a straight line it looks pushed along a rail.
  const [p, q] = [a, b].map(([x, y]) => [Math.atan2(y - s[1], x - s[0]), Math.hypot(x - s[0], y - s[1])]);
  let turn = q[0] - p[0]; turn -= TAU * Math.round(turn / TAU);
  const angle = p[0] + turn * u, far = lerp(p[1], q[1], u);
  return [s[0] + Math.cos(angle) * far, s[1] + Math.sin(angle) * far];
};
/**
 * Move between poses. Each key is [time, what changes, ease]: the pose is reached AT that time, and anything left
 * out stays as it was. Give the same pose twice to hold it. Works on numbers, points and lists of points.
 *   const pose = kit.keys(t, [[0, { x: 60 }], [1, { x: 150 }], [1.2, { lean: -0.06 }], [1.6, { sit: 1, lean: 0 }, 'back']]);
 */
export function keys(t, list) {
  let pose = {};
  // Something that first turns up in a later key starts from rest, not from nowhere.
  for (const [, change] of list) for (const k of Object.keys(change)) if (!(k in pose)) pose[k] = REST[k] ?? change[k];
  let from = list[0][0];
  for (const [time, change, how = 'inOut'] of list) {
    const e = typeof how === 'function' ? how : ease[how], u = time <= from ? (t >= time ? 1 : 0) : span(t, from, time);
    if (u > 0) { const next = { ...pose }; for (const k of Object.keys(change)) next[k] = u === 1 ? change[k] : mix(k, pose[k], change[k], e(u)); pose = next; }
    if (u < 1) break;
    from = time;
  }
  return pose;
}

// ---------------------------------------------------------------- colour

const DAY = { ink: '#1b1d22', graphite: '#4a4d54', soft: '#85878c', mark: '#0d6764', red: '#b23a2e', ochre: '#dba850', rose: '#d48472', sage: '#86a873', sky: '#769fc4', plum: '#93789f', grey: '#a3a29c' };
const DARK = { ink: '#eeeade', graphite: '#bdbcb5', soft: '#82868c', mark: '#6fcfc8', red: '#ee8a78', ochre: '#e9bd63', rose: '#d98f80', sage: '#84a878', sky: '#6f9bc6', plum: '#9d86ac', grey: '#7f858c' };
export const PAPERS = {
  cream: { paper: '#f6f0e2', ...DAY }, white: { paper: '#fbfaf6', ...DAY }, blue: { paper: '#e7edf0', ...DAY },
  rose: { paper: '#f5e9e3', ...DAY }, sage: { paper: '#e9eee4', ...DAY }, kraft: { paper: '#d3b78f', ...DAY },
  night: { paper: '#1c222d', dark: true, ...DARK },
};

/** The outline of something long that tapers: an arm, a tail, a scarf, a spout. One width for each point. */
export function ribbon(points, widths) {
  const mid = trace(points, { step: 2 }), at = measure(mid), L = at.at(-1) || 1, stops = [0];
  for (let i = 1; i < points.length; i++) stops.push(stops[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const whole = stops.at(-1) || 1, a = [], b = [];
  mid.forEach(([x, y], i) => {
    const p = mid[Math.max(0, i - 1)], q = mid[Math.min(mid.length - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = at[i] / L * whole;
    let k = 0; while (k < stops.length - 2 && u > stops[k + 1]) k++;
    const w = lerp(widths[k], widths[k + 1] ?? widths[k], clamp((u - stops[k]) / (stops[k + 1] - stops[k] || 1))) / 2;
    a.push([x - (q[1] - p[1]) / d * w, y + (q[0] - p[0]) / d * w]); b.push([x + (q[1] - p[1]) / d * w, y - (q[0] - p[0]) / d * w]);
  });
  return { a, b };
}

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

  /** Draw a named part. A stroke added or hidden inside it does not disturb the lines of any other part.
   *  Two parts with one name come out a little different. `twins: true` makes them the same, for scenery that scrolls. */
  part(name, fn, { twins = false } = {}) {
    const { scope, count } = this, key = `${scope}/${name}`, n = twins ? 0 : this.used.get(key) ?? 0;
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
  /** Where a point inside an `at` is on the page, so something outside can hold on to it. */
  where(point) { return this.#page([point])[0]; }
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
  /** A curve through the points in one pull. `from` and `to` (0..1) draw only that stretch: a pour that starts and runs dry. */
  curve(points, o = {}) {
    const seed = this.#seed(), { from = 0, to = 1 } = o;
    let pts = this.#hand(trace(this.#page(points), { step: this.step, smooth: o.smooth !== false }), seed, o);
    if (from > 0 || to < 1) { const n = pts.length - 1; pts = pts.slice(Math.floor(clamp(from) * n), Math.ceil(clamp(to) * n) + 1); if (to <= from || pts.length < 2) return; }
    this.#nib(pts, seed, o);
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

  /**
   * Rain across the whole page. Every drop falls at its own steady speed, and a loop of `seconds` closes.
   *   dry: [x0, x1, y] keeps it out from under a roof or an umbrella that spans x0 to x1 at height y
   */
  rain(t, seconds, { count = 55, slant = 0.18, length = 9, dry, tone = 'graphite', w = 0.9, seed = 7 } = {}) {
    const [W, H] = this.view, tall = H + 40, r = rng(seed);
    this.part('rain', () => {
      for (let i = 0; i < count; i++) {
        const x0 = r() * (W + 60) - 10, y0 = r() * tall, near = 0.7 + 0.6 * r(), y = (y0 + Math.max(1, Math.round(1.5 * near * seconds)) * tall * t / seconds) % tall - 20, x = x0 - (y - H / 2) * slant, L = length * near;
        if (dry && x > dry[0] - L * slant && x < dry[1] && y > dry[2] - L) continue;
        this.part(`drop${i}`, () => this.line([x, y], [x - L * slant, y + L], { tone, w: w * near, wobble: 0.2 }));
      }
    });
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

  /**
   * Something long that tapers, through `points`, with a width for each. Its start is left open, so it grows out of
   * the body it is drawn on; its end is round. `open: false` closes both ends.
   */
  limb(points, widths, { open = true, wash, washing, ...o } = {}) {
    const { a, b } = ribbon(points, widths), end = points.at(-1), before = a.length > 1 ? a.at(-2) : a[0], A = a.at(-1), B = b.at(-1);
    const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], t = Math.atan2(A[1] - before[1], A[0] - before[0]), w = widths.at(-1) / 2, tip = [m[0] + Math.cos(t) * w, m[1] + Math.sin(t) * w];
    const pick = (l) => l.filter((_, i) => i % 3 === 0 || i === l.length - 1), side = [...pick(a), tip, ...pick(b).reverse()];
    if (!end) return;
    this.shape(side, { wash, washing: { loose: 0.25, shift: [0.4, 0.4], ...washing }, line: !open, ...o });
    if (open) this.curve(side, { taper: 0.2, ...o });
  }
  /**
   * A hand seen close up, its wrist at (x, y). `size` is from the wrist to what a pinch holds, and an open hand is 1.4 of it. Unturned it points right.
   *   hold: 'grip'   a fist round a handle, a pole, a rope     'clasp'  fingers round a glass, a jar, a bottle
   *         'pack'   round something flat: a phone, cards, a lock     'key'   a flat thing between thumb and bent finger
   *         'pinch'  thumb and first finger, `open` 0 to 1: a thread, a needle, a card, a cork
   *         'down'   lying flat, seen from above: pressing, stroking, holding paper still. `open` spreads the fingers
   *         'flat'   open, palm up, something lying on it          'point'
   *   by: 'wrist' (what x, y is), or 'held': x, y is then the middle of what is held, the tips of a pinch, the palm of 'flat'
   *   width: how thick the held thing is, for grip, clasp and pack. The fingers close to fit it
   *   around: (at) => { ... } draws the held thing, between the back of the hand and the fingers
   *   arm: [[x, y]] draws the forearm to that point, off the page. A forearm is one bone: it is straight, and only the wrist bends
   *   cuff: 0 to 1, how far up the arm
   * Gives back, and hands to `around`, on the page: `{ held: [a, b], width }`, a line along the thing (a at the thumb) and how
   * thick to draw it; `{ finger, thumb, held }`, the tips of a pinch; `{ palm }`, where a thing lies on a flat hand.
   * For somebody drawn whole, leave hands out: their arms end in a line.
   */
  hand(x, y, { size = 22, rot = 0, flip = false, hold = 'grip', by = 'wrist', open = 0, width, arm, cuff, around, wash, name = 'hand' } = {}) {
    const steps = HANDS[hold]; if (!steps) throw new Error(`p.hand: hold is one of ${Object.keys(HANDS).join(', ')}.`);
    const k = size / 22, fits = steps[0].width, off = (s) => Math.abs(s.width - width / k);
    if (fits && width && (width / k < fits * 0.5 || width / k > steps.at(-1).width * 1.15)) throw new Error(`p.hand: a ${hold} of size ${size} closes round ${(fits * k).toFixed(0)} to ${(steps.at(-1).width * k).toFixed(0)} units, not ${width.toFixed(0)}.`);
    const its = fits ? (width ? steps.reduce((m, s) => off(s) < off(m) ? s : m) : steps[steps.length >> 1]) : steps[Math.round(clamp(open) * (steps.length - 1))];
    const half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], heldAt = its.held ? half(...its.held) : its.finger ? half(its.finger, its.thumb) : its.palm ?? its.thumb;
    if (by === 'held') {
      if (!heldAt) throw new Error(`p.hand: a '${hold}' holds nothing to place it by.`);
      const hx = heldAt[0] * k * (flip ? -1 : 1), hy = heldAt[1] * k; x -= hx * Math.cos(rot) - hy * Math.sin(rot); y -= hx * Math.sin(rot) + hy * Math.cos(rot);
    }
    const outer = this.m, tips = {};
    const flesh = { line: false, wash, washing: { loose: 0.2, shift: [0.3, 0.3], strength: 0.8 } }, line = { w: 1.25 * clamp(size / 50, 0.72, 1), wobble: 0.35, taper: 0.1 };
    const lay = ({ fill, nails }) => { fill.forEach((f) => this.shape(f, flesh)); if (size >= 45) nails.forEach((n) => this.curve(n, { w: 0.75, wobble: 0.3 })); };
    // The forearm, from the wrist outwards, in the hand's own coordinates: its two edges run on into the hand without a join.
    const mine = ([px, py]) => { const dx = (px - x) / k, dy = (py - y) / k, a = dx * Math.cos(rot) + dy * Math.sin(rot); return [flip ? -a : a, dy * Math.cos(rot) - dx * Math.sin(rot)]; };
    const [up, low] = its.wrist.map((i) => its.lines[i][0]), thick = Math.hypot(up[0] - low[0], up[1] - low[1]), root = half(up, low);
    const end = arm && mine(arm.at(-1)), long = arm && Math.hypot(end[0] - root[0], end[1] - root[1]) || 1;
    // The bend is all in the first bit behind the wrist. It swells to the thick of the arm, then runs straight.
    const way = arm && [root, ...[0.35, 1.1, 2.4].map((d) => d * thick).filter((d) => d < long * 0.8).map((d, n) => { const u = [(end[0] - root[0]) / long, (end[1] - root[1]) / long], b = n ? 0 : 0.5; return [root[0] + d * (u[0] * (1 - b) - b), root[1] + d * u[1] * (1 - b)]; }), end];
    const sleeve = way && ribbon(way, way.map(([a, b]) => thick * (1 + 0.42 * clamp(Math.hypot(a - root[0], b - root[1]) / (thick * 4))) ));
    const bit = (e, u) => { const n = clamp(u) * (e.length - 1), i = Math.min(e.length - 2, Math.floor(n)); return [lerp(e[i][0], e[i + 1][0], n - i), lerp(e[i][1], e[i + 1][1], n - i)]; };
    // As many points however long the arm is, so it does not flicker as the hand moves.
    const near = Math.min(0.5, thick * 0.55 / long), far = (e) => Array.from({ length: 15 }, (_, i) => bit(e, 1 - (1 - near) * i / 14));
    const upper = sleeve && Math.hypot(sleeve.a[0][0] - up[0], sleeve.a[0][1] - up[1]) < Math.hypot(sleeve.b[0][0] - up[0], sleeve.b[0][1] - up[1]);
    const sides = sleeve && (upper ? [far(sleeve.a), far(sleeve.b)] : [far(sleeve.b), far(sleeve.a)]);
    this.part(name, () => this.at(x, y, { rot, scale: k, flip }, () => {
      if (way) { const [a, b] = sides.map((e, n) => trace([...e, ...its.lines[its.wrist[n]].slice(0, 3)], { step: 1 })); this.shape([...a, ...b.reverse()], { ...flesh, smooth: false }); }
      if (its.finger) tips.finger = this.where(its.finger);
      if (its.thumb) tips.thumb = this.where(its.thumb);
      if (its.palm) tips.palm = this.where(its.palm);
      if (its.held) { tips.held = its.held.map((q) => this.where(q)); tips.width = its.width * k; } else if (heldAt) tips.held = this.where(heldAt);
      lay(its);
      // With an arm on it, the pen rounds the corner of the wrist.
      const from = (n) => { const l = its.lines[its.wrist[n]]; return way ? [...sides[n], ...l.slice(Math.min(2, l.length - 2))] : l; };
      its.lines.forEach((l, i) => { const n = its.wrist.indexOf(i); if (n < 0 || !its.on[n]) this.curve(n >= 0 ? from(n) : l, n >= 0 ? { ...line, taper: 0.02 } : line); });
      if (around) { const m = this.m; this.m = outer; try { this.part('held', () => around(tips)); } finally { this.m = m; } }
      its.front.forEach((piece, i) => { lay(piece); piece.lines.forEach((l, j) => { const n = its.on.findIndex((o) => o && o[0] === i && o[1] === j); this.curve(n < 0 ? l : [...from(n).slice(0, -1), ...l.slice(1)], n < 0 ? line : { ...line, taper: 0.03 }); }); });
      // A cuff is one curved line round the arm, so far up it from the wrist.
      if (way && cuff) { const [p0, p1] = [bit(sleeve.a, cuff), bit(sleeve.b, cuff)], q = half(bit(sleeve.a, cuff - 0.04), bit(sleeve.b, cuff - 0.04)), c = half(p0, p1), l = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; this.curve([p0, [c[0] + (q[0] - c[0]) / l * 1.2, c[1] + (q[1] - c[1]) / l * 1.2], p1], { ...line, w: line.w * 0.88 }); }
    }));
    return tips;
  }
  /**
   * A round eye with a lid, for an owl, a frog, a fish or a face seen close up. The eyeball never changes shape:
   * the lid comes down over it. `close` 0 to 1. `lid` is the wash of the head round it, `look: [x, y]` -1 to 1 moves the pupil.
   */
  eye(x, y, r, { close = 0, iris, lid, look = [0, 0], w = 1.2, name = 'eye' } = {}) {
    this.part(name, () => {
      const c = clamp(close), wet = { shift: [0, 0], loose: 0.1 };
      this.shape(oval(x, y, r, r), { line: false, wash: iris, washing: wet });
      this.dot(x + look[0] * r * 0.35, y + look[1] * r * 0.35, r * 0.42);
      if (c > 0.01) this.part('lid', () => {
        // Shut, the edge of the lid lies along the bottom of the eye.
        const side = lerp(-0.98, 0.5, c), mid = lerp(-1, 1, c), a = Math.asin(side), edge = Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [x + u * Math.cos(a) * r, y + r * lerp(mid, side, u * u)]; });
        const over = Array.from({ length: 11 }, (_, i) => { const k = lerp(a, -Math.PI - a, (i + 1) / 12); return [x + Math.cos(k) * r, y + Math.sin(k) * r]; });
        this.shape([...edge, ...over], { line: false, smooth: false, wash: lid, washing: wet }); this.curve(edge, { w: w * 1.25, wobble: 0.4 });
      });
      // The rim over the lid fades as it shuts, and what is left is the curve of the lashes.
      const arc = (from, to) => Array.from({ length: 13 }, (_, i) => { const k = lerp(from, to, i / 12); return [x + Math.cos(k) * r, y + Math.sin(k) * r]; });
      this.curve(arc(Math.PI * 0.93, Math.PI * 2.07), { w: w * lerp(1, 0.6, c), alpha: 1 - 0.8 * c, wobble: 0.4, taper: 0.15 });
      this.curve(arc(-0.05 * Math.PI, 1.05 * Math.PI), { w: w * lerp(1, 1.2, c), wobble: 0.4, taper: 0.15 });
    });
  }

  // ---- things people hold

  /**
   * A book, centred on (x, y), `size` tall, turned the right way for whoever has it.
   *   open: false     closed, its cover to us: being carried or handed over
   *   open: true      being read. `reader` says where the reader is: 1 to the right of the book, -1 to the left,
   *   turn: 0 to 1    a page going over, for reader 1 or -1
   *                   0 behind it, looking out at us. We see the cover; the pages open towards the reader.
   */
  book(x, y, { size = 30, open = false, reader = 1, turn = 0, wash = 'red', rot = 0, name = 'book' } = {}) {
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
        if (turn > 0 && turn < 1) this.part('leaf', () => { const u = turn, up = Math.sin(Math.PI * u), a = [lerp(6, 10, u) + 7 * up, lerp(-12.8, -5.5, u) - 6 * up], b = [lerp(11, 15, u) + 7 * up, lerp(4, 14, u) - 5 * up]; this.shape([[-13, -8.5], a, b, [-8, 13]], page); });
        this.shape([[-14, -9], [10, -5.5], [15, 14], [-8, 13]], page);
        this.shape([[-15, -7], [10, -3], [15, 17], [-9, 15]], cover);
        this.line([-11.8, -6], [-6, 14.6], thin);
        this.shape([[-4, -1], [5, 0.4], [6.4, 5.4], [-2.6, 4.2]], { ...page, w: 0.9 * small });
      }
    }));
  }

  // ---- people

  /**
   * A four-legged animal side on, standing over (x, ground). `h` is the height of its back.
   *   kind: 'dog' | 'cat' | 'fox'   face: 1 right, -1 left   wash: its coat, `mark`: a paler or darker patch colour
   *   walk: phase of the step cycle (move it pace(h) per cycle)      sit: 0 to 1   crouch: 0 to 1, low and ready
   *   jump: a kit.leap: springs off its back legs and lands on its front ones
   *   lie: 0 to 1, down on its belly      stripes: true for a tabby
   *   leap: 0 to 1, stretched out as in a jump   tilt: the whole body, nose up (+), in radians
   *   nod: the head down (+) or up (-)   tail: -1 low to 1 high   sleep: eyes shut   collar: a colour
   * Returns { head, nose, collar, back, tail, feet } in page units: tie a lead to `collar`.
   */
  animal(x, ground, { h = 34, kind = 'dog', face = 1, wash = 'ochre', mark, walk = null, sit = 0, jump, crouch = jump?.crouch ?? 0, leap = jump?.leap ?? 0, tilt = jump?.tilt ?? 0, nod = 0, tail = 0.4, lie = 0, stripes = false, sleep = false, collar, tone = 'ink', name = kind } = {}) {
    const S = { dog: { neck: 0.34, head: 0.25, snout: 0.27, leg: 0.52, bush: 0.05, long: 0.62 }, cat: { neck: 0.12, head: 0.27, snout: 0.01, leg: 0.4, bush: 0.055, long: 0.62, high: 0.72, deep: 0.35 }, fox: { neck: 0.24, head: 0.24, snout: 0.27, leg: 0.42, bush: 0.13, long: 0.62 } }[kind];
    if (!S) throw new Error(`p.animal: no kind called "${kind}". Use dog, cat or fox.`);
    const d = face < 0 ? -1 : 1, down = clamp(sit), go = walk && typeof walk === 'object' ? walk : null, amount = go ? go.far : 1, low = clamp(Math.max(crouch, lie)), flat = clamp(lie), far = clamp(leap), thin = clamp(h / 42, 0.72, 1.1), line = { tone, w: 1.35 * thin }, out = {}, walks = go ? go.going : walk != null, L = S.long;
    if (go) walk = go.phase;
    const high = S.high ?? 0.83, thick = S.deep ?? 0.33;
    const breath = walks ? 0.012 * amount * Math.sin(TAU * walk * 2) : 0;
    // The two ends of the back. Sitting drops the hips under the chest; crouching drops both.
    const raw = { hip: [lerp(-L * 0.62, -L * 0.4, down) - 0.06 * far, lerp(lerp(-high, -0.36, down), lerp(-0.56, -0.4, flat), low * (1 - down)) + breath], chest: [lerp(L * 0.5, L * 0.3, down) + 0.08 * far, lerp(lerp(-high - 0.01, -high - 0.08, down), lerp(-0.44, -0.4, flat), low) - breath] };
    // Pushing off, the body goes up and forward over back feet that are still down. Landing, the back end comes last.
    const push = jump?.push ?? 0, hind = jump?.hind ?? 0;
    raw.hip[0] += 0.2 * push; raw.hip[1] -= 0.08 * push + 0.2 * hind; raw.chest[0] += 0.24 * push; raw.chest[1] -= 0.22 * push;
    const c = Math.cos(-tilt), s = Math.sin(-tilt), spin = ([px, py]) => { const qy = py + 0.7; return [px * c - qy * s, px * s + qy * c - 0.7]; };
    const hip = spin(raw.hip), chest = spin(raw.chest), len = S.leg * 0.56;
    const near = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    this.part(name, () => this.at(x, ground, { sx: h * d, sy: h }, () => {
      // Feet: a walk moves the four in turn, back then front on each side, and three are always down.
      const foot = (i) => {
        const front = i > 1, planted = front ? 0 : 0.2 * push, home = [(front ? raw.chest[0] : raw.hip[0]) + (i % 2 ? lerp(0.07, front ? 0.07 : -0.05, down) : -0.05) - planted, front ? -0.42 * push : -0.3 * hind];
        if (walks) { const u = (((walk + [0, 0.5, 0.25, 0.75][i]) % 1) + 1) % 1, reach = 0.27; const v = (u - 0.6) / 0.4, f = u < 0.6 ? [lerp(reach, -reach, u / 0.6), 0] : [-reach + 0.9 * v * v * (3 - 2 * v) - 0.36 * v, -0.13 * Math.sin(Math.PI * v) ** 1.2]; return [home[0] + f[0] * amount, f[1] * amount]; }
        if (!front && down) home[0] = lerp(home[0], raw.hip[0] + 0.3, down);
        if (front && flat) home[0] += 0.16 * flat;
        const stretch = spin([home[0] + (front ? 0.42 : -0.42), front ? -0.52 : -0.3]);
        return near(home, stretch, far);
      };
      out.feet = [];
      const leg = (i) => this.part(`leg${i}`, () => {
        const front = i > 1, start = front ? [chest[0] - 0.06, chest[1] + 0.2] : [hip[0] + 0.05, hip[1] + 0.16];
        const from = start, f = foot(i), dist = Math.hypot(f[0] - from[0], f[1] - from[1]), seg = Math.max(lerp(len, 0.17, low), dist / (walks && front ? 1.9 : 1.98));
        out.feet[i] = f;
        const knee = joint(from, f, seg, seg, front ? 1 : -1);
        // A leg has thickness whichever way it points: wide at the body, narrow at the paw, and a paw that points on.
        const a = Math.atan2(f[1] - knee[1], f[0] - knee[0]), flatFoot = clamp((Math.sin(a) - 0.2) / 0.5), toe = [f[0] + lerp(Math.cos(a) * 0.05, 0.07, flatFoot), f[1] - 0.045 + lerp(Math.sin(a) * 0.05, 0.005, flatFoot)];
        this.limb([from, knee, [f[0], f[1] - 0.07], toe], [0.21, 0.13, 0.1, 0.085], { ...line, w: 1.15 * thin, wash: i % 2 ? 'grey' : wash, washing: { strength: 1.2, loose: 0.3, shift: [0.4, 0.4] }, wobble: 0.4 });
      });
      const paint = { ...line, wash, washing: { strength: this.dark ? 2.4 : 1.3, loose: 0.5, shift: [0.6, 0.6] }, wobble: 0.5 };
      leg(1);
      leg(3);
      const cat = kind === 'cat', root = [hip[0] - 0.17, hip[1] + 0.06], up = lerp(0.35, -0.62, (tail + 1) / 2), mid = [root[0] - 0.24, root[1] + up * 0.45 + 0.04], end = [root[0] - (kind === 'cat' ? 0.3 : 0.42), root[1] + up];
      out.tail = end;
      this.part('tail', () => { if (cat) { const e = [root[0] - lerp(0.42, 0.2, clamp(tail)), root[1] + up * 1.05]; out.tail = e; this.limb([[root[0] + 0.08, root[1]], [root[0] - 0.2, root[1] + 0.08 + up * 0.1], [root[0] - 0.36, root[1] + up * 0.55], e], [0.12, 0.11, 0.1, 0.085], { ...paint, w: 1.2 * thin }); return; } const b = S.bush, m = [mid[0], mid[1]]; this.shape([[root[0] + 0.05, root[1] - 0.05], [m[0], m[1] - b], [end[0] - b * 0.4, end[1] - b * 0.6], [end[0] - b, end[1] + b * 0.5], [m[0], m[1] + b * 1.3], [root[0] + 0.05, root[1] + 0.06]], { ...paint, w: 1.2 * thin }); });
      leg(0);
      this.part('body', () => {
        const belly = near(hip, chest, 0.5), nx = chest[0] - hip[0], ny = chest[1] - hip[1], n = Math.hypot(nx, ny), u = [nx / n, ny / n], v = [-u[1], u[0]];
        const at = (q, a, b) => [q[0] + u[0] * a + v[0] * b, q[1] + u[1] * a + v[1] * b], deep = lerp(thick, 0.4, down);
        this.shape([at(hip, -0.2, 0.1), at(hip, -0.08, -0.09), at(belly, 0, -0.05), at(chest, 0.02, -0.1), at(chest, 0.17, 0.06), at(chest, 0.08, deep), at(belly, 0, deep * 0.86), at(hip, -0.05, deep), at(hip, -0.2, 0.24)], paint);
        if (stripes) for (const [k, e] of [[-0.05, 0.13], [0.13, 0.15], [0.31, 0.14], [0.49, 0.12]]) { const q = [hip[0] + nx * k, hip[1] + ny * k]; this.curve([at(q, 0, -0.03), at(q, 0.03, e * 0.6), at(q, 0.01, e)], { tone, w: 1 * thin, alpha: 0.75 }); }
        if (down > 0.4 || flat > 0.4) this.curve([[hip[0] - 0.02, hip[1] + 0.08], [hip[0] + 0.2, hip[1] + 0.12], [hip[0] + 0.22, hip[1] + 0.3]], { ...line, w: 1.2 });
      });
      leg(2);
      const a = lerp(-1.02, -0.45, low) + nod * 0.7 - tilt * 0.5, base = [chest[0] + 0.04, chest[1] + 0.06], skull = [base[0] + Math.cos(a) * (S.neck + 0.12), base[1] + Math.sin(a) * (S.neck + 0.12)];
      this.part('neck', () => {
        const nx = Math.sin(a), ny = -Math.cos(a), t = 0.115;
        this.shape([[base[0] + nx * 0.17, base[1] + ny * 0.17], [skull[0] + nx * t, skull[1] + ny * t], [skull[0] - nx * t, skull[1] - ny * t], [base[0] - nx * 0.15, base[1] - ny * 0.15]], { ...paint, line: false, washing: { ...paint.washing, shift: [0, 0], loose: 0.1 } });
        this.curve([[base[0] + nx * 0.17 - 0.04, base[1] + ny * 0.17], [skull[0] + nx * t, skull[1] + ny * t]], line); this.curve([[base[0] - nx * 0.15, base[1] - ny * 0.15], [skull[0] - nx * t, skull[1] - ny * t]], line);
        const m = near(base, skull, 0.55); out.collar = [m[0] + nx * 0.15, m[1] + ny * 0.15];
        if (collar) this.line(out.collar, [m[0] - nx * 0.13, m[1] - ny * 0.13], { tone: collar, w: 2.4 });
      });
      this.part('head', () => this.at(skull[0], skull[1], { rot: nod - tilt * 0.6 + 0.08 }, () => {
        const q = S.head, z = S.snout, ink = this.dark ? '#141820' : tone, ear = (dx, back) => (kind === 'dog'
          ? this.shape([[dx - 0.05, -q * 0.66], [dx - 0.15, -q * 0.1], [dx - 0.1, q * 0.42], [dx + 0.02, q * 0.1], [dx + 0.05, -q * 0.6]], { ...paint, wash: mark ?? wash, w: 1.1 * thin, washing: { ...paint.washing, strength: 2 } })
          : this.shape(cat ? [[dx - 0.09, -q * 0.55], [dx - 0.03 - back, -q * 1.18], [dx + 0.08, -q * 0.66]] : [[dx - 0.09, -q * 0.5], [dx - 0.02 - back, -q * 1.45], [dx + 0.1, -q * 0.62]], { ...paint, smooth: false, over: 0.2, w: 1.15 * thin }));
        if (kind !== 'dog') ear(0.09, -0.02);
        this.shape(cat ? [[-q * 0.78, 0.02], [-q * 0.55, -q * 0.58], [q * 0.08, -q * 0.78], [q * 0.66, -q * 0.42], [q * 0.82, q * 0.12], [q * 0.5, q * 0.6], [-q * 0.1, q * 0.72], [-q * 0.62, q * 0.5]] : [[-q * 0.8, -0.02], [-q * 0.45, -q * 0.68], [q * 0.3, -q * 0.62], [q * 0.72, -q * 0.16], [q * 0.72 + z, q * 0.12], [q * 0.7 + z, q * 0.46], [q * 0.3, q * 0.66], [-q * 0.5, q * 0.6]], paint);
        ear(kind === 'dog' ? -0.07 : -0.1, 0.03);
        const nose = [q * 0.72 + z - 0.01, q * 0.17]; this.blot(oval(...nose, kind === 'cat' ? 0.028 : 0.045, kind === 'cat' ? 0.022 : 0.036), { tone: ink, wobble: 0.3 });
        if (sleep) this.curve([[q * 0.12, -q * 0.1], [q * 0.26, 0], [q * 0.4, -q * 0.1]], { tone: ink, w: 1.1 }); else this.dot(q * 0.28, -q * 0.1, 0.034, ink);
        this.curve([[q * 0.66 + z, q * 0.36], [q * 0.5 + z * 0.4, q * 0.42], [q * 0.4, q * 0.3]], { tone: ink, w: 0.95 });
        if (kind === 'cat') for (const k of [-0.03, 0.05]) this.line([q * 0.6, q * 0.24 + k * 0.4], [q * 0.6 + 0.24, q * 0.2 + k * 2], { tone: ink, w: 0.6 });
        const rot = nod - tilt * 0.6 + 0.08; out.nose = [skull[0] + nose[0] * Math.cos(rot) - nose[1] * Math.sin(rot), skull[1] + nose[0] * Math.sin(rot) + nose[1] * Math.cos(rot)];
      }));
      out.head = skull; out.back = near(hip, chest, 0.5);
    }));
    const page = (q) => [x + q[0] * h * d, ground + q[1] * h];
    return Object.fromEntries(Object.entries(out).map(([k, q]) => [k, typeof q[0] === 'number' ? page(q) : q.map(page)]));
  }

  /** A plain chair somebody of height h can sit on. (x, ground) is where their feet are: see person's `sit`. */
  chair(x, ground, { h = 58, face = 1, wash = 'ochre', name = 'chair' } = {}) {
    const d = (face < 0 ? -1 : 1) * h, X = (k) => x + k * d, Y = (k) => ground - k * h, o = { w: 1.4 };
    this.part(name, () => {
      this.line([X(-0.37), Y(0)], [X(-0.38), Y(0.58)], o); this.line([X(-0.07), Y(0)], [X(-0.08), Y(0.17)], o);
      this.shape([[X(-0.39), Y(0.205)], [X(-0.05), Y(0.205)], [X(-0.05), Y(0.165)], [X(-0.39), Y(0.165)]], { ...o, smooth: false, over: 0.3, wash });
      this.line([X(-0.38), Y(0.52)], [X(-0.375), Y(0.22)], { w: 2.2 });
    });
  }

  /**
   * Somebody whose feet are at (x, ground). Everything is measured from their height.
   *   outfit: 'stick' | 'coat' | 'dress'      hair: 'short' | 'bun' | 'long' | 'none'; hairTone
   *   face: 1 looks right, -1 left, 0 at you  mouth: 'smile' | 'flat' | 'sad' | 'open' | 'none'
   *   left, right: where that hand is, measured from their feet in heights, e.g. [0.4, -0.8]
   *   walk: phase of the step cycle, 0..1 (move them stride(h) per cycle)
   *   sit: 0 standing to 1 sitting, feet staying put and hips going back      seat: its height, 0.2
   *   hips: [x, y] on the page to sit them on: a lap, a saddle, a bed. It replaces x and ground.
   *   lean: the body forward (+) or back (-), in radians        nod: the head down (+) or up (-)
   *   feet: [[x, y], [x, y]] to put them somewhere yourself     lift: the whole body off the ground
   *   leftAt, rightAt, feetAt: the same as points on the page: a handlebar, a pedal, somebody else's hand
   *            a third number, 0 to 1, is how far the hand has got there from where it was: it swings round the shoulder
   *   load: [left, right], 0 to 1: how heavy what that hand carries is. The arm hangs straight and the body leans away
   *   over: 'left' or 'right': that arm goes in front of the face. It is a line: it hides nothing
   *   carry: { size: [w, h], down, bend, grip, draw: (x, y, w, h) => { ... } }  something big in both hands, side on. `down`: 0 at the chest
   *            to 1 on the ground. The body bends to it by itself; the hands stay where they took hold. draw gets the middle of its base
   *   astride: () => { ... } draws what is between their legs: a bicycle, a horse
   *   holds: (him) => { ... } draws what is in their arms: over the body, under the near arm
   * Returns where things ended up, on the same page units you called it with: { left, right, head, neck, hip, lap, knees, feet }.
   * Hang what they carry on those points and it stays in the hand.
   */
  person(x, ground, { h = 58, outfit = 'coat', hair = 'short', hairTone, face = 0, walk = null, left, right, sit = 0, seat = 0.2, lean = 0, nod = 0, feet, hips, leftAt, rightAt, feetAt, load = [0, 0], carry, over, holds, astride, lift = 0, wash = 'ochre', tone = 'ink', blink = false, mouth = 'smile', name = 'person' } = {}) {
    if (hips) { x = hips[0] + face * 0.21 * sit * h; ground = hips[1] + lerp(0.355, seat + 0.025, sit) * h; }
    const local = (q) => [(q[0] - x) / h, (q[1] - ground) / h];
    if (feetAt) feet = feetAt.map(local);
    const low = clamp(carry?.down ?? 0), bent = clamp(carry?.bend ?? low), grip = clamp(carry?.grip ?? 1);
    if (carry) { face = face < 0 ? -1 : 1; sit = 0.9 * bent; seat = 0.08; lean += 0.75 * bent - 0.06 * (1 - bent) * grip; }
    const side = Math.min(1, Math.abs(face)), go = walk && typeof walk === 'object' ? walk : null, dir = face < 0 ? -1 : 1, stick = outfit === 'stick', walks = go ? go.going : walk != null, amount = go ? go.far : 1;
    if (go) { walk = go.phase; }
    const down = clamp(sit, -0.2, 1.1);
    // The body is highest when it passes over the foot that is down.
    const apart = go && walks ? Math.abs(go.feet[0][0] - go.feet[1][0]) : 0, bob = go ? (walks ? (go.run ? -0.045 * go.bounce * amount : 0.02 * clamp(apart / 0.3 - 0.3)) : 0) : walks ? -0.018 * (1 - Math.cos(TAU * walk * 2)) / 2 : 0;
    // Sitting down, the hips go back and the body tips forward over the feet, then comes upright on the seat.
    const hip = [-dir * 0.21 * down * side, lerp(-0.355, -seat - 0.025, down) + bob - lift + (go && walks ? 0.032 * clamp(carry ? grip : Math.max(...load)) * amount * go.bounce : 0)];
    const heavy = clamp(Math.max(...load));
    const tip = dir * (lean - 0.07 * heavy * side * (1 - clamp(down)) + (walks ? (go?.run ? 0.16 : 0.035) * amount : 0) + 0.42 * side * Math.sin(Math.PI * clamp(down)));
    const c = Math.cos(tip), s = Math.sin(tip), body = ([px, py]) => [hip[0] + px * c - py * s, hip[1] + px * s + py * c];
    const within = (from, to, most) => { const d = Math.hypot(to[0] - from[0], to[1] - from[1]); return d <= most ? to : [lerp(from[0], to[0], most / d), lerp(from[1], to[1], most / d)]; };
    const elbowAt = (from, to, bend) => { const e = joint(from, to, 0.18, 0.18, 1), m = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]; return [m[0] + (e[0] - m[0]) * bend, m[1] + (e[1] - m[1]) * bend]; };
    if (carry) {
      // The near hand has the edge nearest the body, the far one the top corner on the other side.
      const [w, tall] = carry.size, held = 1 - low, bx = x + dir * (h * lerp(0.17, 0.2, low) + w / 2), by = ground + h * held * (-0.36 + (walks ? hip[1] + 0.355 : 0)), near = [bx - dir * w * 0.4, by - Math.max(tall * 0.5, Math.min(tall, 0.12 * h)), grip], beyond = [bx + dir * w * 0.25, by - tall, grip];
      [leftAt, rightAt] = dir > 0 ? [near, beyond] : [beyond, near];
      holds = () => { carry.draw(bx, by, w, tall); if (grip > 0) this.part('fingers', () => this.line(beyond, [beyond[0] - dir * h * 0.012, beyond[1] + h * 0.05 * grip], { tone, w: 1.45 })); };
    }
    const out = {}, line = { tone, w: 1.45 }, top = -0.31, r = 0.145;
    const page = (q) => [x + q[0] * h, ground + q[1] * h], results = () => Object.fromEntries(Object.entries(out).map(([k, q]) => [k, typeof q === 'number' ? q : typeof q[0] === 'number' ? page(q) : q.map(page)])), outer = this.m;
    this.part(name, () => this.at(x, ground, { scale: h }, () => {
      const footAt = (i) => {
        const mine = feetAt ? 1 : feet ? away(feet[i], REST.feet[i], 0.08) : 0;
        if (feet && (mine === 1 || !walks)) return feet[i];
        if (go && walks) return feet ? [lerp(go.feet[i][0], feet[i][0], mine), lerp(go.feet[i][1], feet[i][1], mine)] : go.feet[i];
        const flat = (i ? 0.075 : -0.075) * (stick ? 1.7 : 1);
        if (!walks) return [flat, -lift];
        const u = (((walk + i * 0.5) % 1) + 1) % 1;
        // Over the ground the foot starts and lands at rest, so in the body's eyes it leaves at the speed of the ground.
        const v = u * 2 - 1;
        return u < 0.5 ? [dir * lerp(0.13, -0.13, u * 2), 0] : [dir * (-0.13 + 0.52 * v * v * (3 - 2 * v) - 0.26 * v), -0.075 * Math.sin(Math.PI * v) ** 1.2];
      };
      out.feet = []; out.knees = [];
      const bends = walks || feet || lift || (face && down > 0.02);
      const legs = [0, 1].map((i) => {
        const from = [hip[0] + (stick || bends ? (stick ? 0 : (i ? 1 : -1) * (go ? lerp(0.06, 0.03, amount) : 0.03)) : (i ? 0.06 : -0.06)), hip[1]], f = within(from, footAt(i), 0.392);
        const seg = clamp(Math.hypot(f[0] - from[0], f[1] - from[1]) / 1.985, 0.182, 0.2), knee = bends ? joint(from, f, seg, seg, -dir) : [(from[0] + f[0]) / 2, (from[1] + f[1]) / 2];
        out.feet[i] = f; out.knees[i] = knee; return { from, f, knee };
      });
      const leg = (i) => this.part(`leg${i}`, () => {
        const { from, f, knee } = legs[i];
        this.curve([from, knee, f], { ...line, taper: 0.3 });
        if (!stick) this.line(f, [f[0] + lerp(i ? 1 : -1, dir, side) * 0.075, f[1] + 0.004], { ...line, w: 2 });
      });
      const swing = go ? (walks ? (go.feet[0][0] - go.feet[1][0]) * 1.7 * amount : 0) : walks ? Math.cos(TAU * walk) * 0.5 * dir : 0;
      const arms = [leftAt ? local(leftAt) : left, rightAt ? local(rightAt) : right].map((hand, i) => {
        const out1 = i ? 1 : -1, from = body([out1 * (stick ? 0 : 0.085), top + 0.035]);
        // A free arm hangs from its shoulder and swings against the legs. A sitting one rests on the knee.
        const loose = [from[0] + out1 * (stick ? 0.17 : 0.075), from[1] + 0.325], swung = [from[0] + Math.sin(swing * out1) * 0.335, from[1] + Math.cos(swing) * 0.335], hang = walks ? [lerp(loose[0], swung[0], amount), lerp(loose[1], swung[1], amount)] : loose;
        const rest = face && down > 0 ? [lerp(hang[0], out.knees[i][0], clamp(down)), lerp(hang[1], out.knees[i][1] - 0.015, clamp(down))] : hang;
        const aim = i ? rightAt : leftAt, got = aim ? clamp(aim[2] ?? 1) : 0, own = aim ? got : away(hand, i ? REST.right : REST.left, 0.14), weight = clamp(load[i]);
        let to = within(from, hand && (!aim || got === 1) ? [lerp(rest[0], hand[0], own), lerp(rest[1], hand[1], own)] : rest, 0.36);
        // On its way to a point the hand goes round the shoulder, in front, a little folded on the way.
        if (aim && got < 1) { const ahead = side > 0.3 ? dir : out1, end = within(from, hand, 0.36), polar = (q) => [Math.atan2((q[0] - from[0]) * ahead, q[1] - from[1]), Math.hypot(q[0] - from[0], q[1] - from[1])], [a0, r0] = polar(rest), [a1, r1] = polar(end), a = lerp(a0, a1, got), far = lerp(r0, r1, got) * (1 - 0.26 * Math.sin(Math.PI * got)); to = [from[0] + ahead * Math.sin(a) * far, from[1] + Math.cos(a) * far]; }
        // A weight pulls the arm straight, a little ahead of the coat.
        if (weight) { const hung = [from[0] + (side > 0.3 ? dir * 0.05 : out1 * 0.1), from[1] + 0.35]; to = [lerp(to[0], hung[0], weight), lerp(to[1], hung[1], weight)]; }
        const dx = to[0] - from[0], dy = to[1] - from[1];
        // An elbow drops below a hand held out or up, and points away from the body (behind it, walking) when the hand hangs.
        // It turns over smoothly: halfway, the elbow points at us and the arm looks straight.
        const held = clamp((1.2 * Math.abs(dx) - dy) / 0.12 + 0.5), easy = lerp(-out1, dir, side), bend = lerp(easy, lerp(-out1, clamp(dx / 0.1, -1, 1), held), own);
        out[i ? 'right' : 'left'] = to;
        return { from, to, elbow: elbowAt(from, to, bend * (1 - 0.8 * weight)) };
      });
      const arm = (i) => this.part(`arm${i}`, () => { const { from, to, elbow } = arms[i]; this.curve(stick ? [from, to] : [from, elbow, to], { ...line, taper: 0.4 }); });
      // Turned sideways, the arm in front is the far one, so the body covers it. Only a hand that was sent back across on purpose comes in front.
      const far = face && !stick ? (dir > 0 ? 1 : 0) : -1, behind = far >= 0 && ((walks && !(far ? rightAt ?? right : leftAt ?? left)) || (arms[far].to[0] - arms[far].from[0]) * dir > -0.2);
      const callback = (what, fn) => { const m = this.m; this.m = outer; try { this.part(what, () => fn(results())); } finally { this.m = m; } }, back = dir > 0 ? 1 : 0;
      if (astride) { leg(back); callback('astride', astride); leg(1 - back); } else { leg(0); leg(1); }
      if (behind && over !== (far ? 'right' : 'left')) arm(far);
      if (stick) this.line(body([0, -0.355]), hip, line);
      else {
        const wide = outfit === 'dress' ? 0.2 : 0.135, hem = outfit === 'dress' ? 0.1 : 0.04, paint = { ...line, wash, washing: { shift: [1, 0.8], loose: 0.7 }, wobble: 0.6 };
        this.part('body', () => {
          // Sitting, a skirt lies along the thighs, so the part below the hips turns into a lap.
          // A knee that is lifted in front takes the hem with it.
          const lead = out.knees.reduce((a, b) => (b[0] * dir > a[0] * dir ? b : a)), raised = face && !walks && outfit === 'dress' ? clamp(((lead[0] - hip[0]) * dir - 0.08) / 0.12) * side * (1 - clamp(down * 2)) : 0;
          const lap = face ? clamp(down) : 0, w = lerp(wide, 0.125, lap), edge = lerp(hem, 0.03, lap);
          if (lap > 0.3 && outfit === 'dress') { const k = out.knees[1], e = clamp((lap - 0.3) / 0.7); this.shape([[hip[0] - dir * 0.1, hip[1] - 0.06], [lerp(hip[0], k[0], e), k[1] - 0.045], [lerp(hip[0], k[0] + dir * 0.03, e), k[1] + 0.055], [hip[0] - dir * 0.1, hip[1] + 0.03]], paint); }
          this.shape([[-0.07, top], [0.07, top], [0.125, top + 0.12], [w, edge], [0, edge + 0.015], [-w, edge], [-0.125, top + 0.12]].map(body).map((q, i) => { const pull = raised * (i === (dir > 0 ? 3 : 5) ? 1 : i === 4 ? 0.35 : 0); return pull ? [lerp(q[0], lead[0] + dir * 0.035, pull), lerp(q[1], lead[1] + 0.035, pull)] : q; }), paint);
          if (outfit === 'coat') this.line(body([face * 0.05, top + 0.05]), body([face * 0.06, 0.02]), { tone: 'graphite', w: 0.8 });
        });
      }
      const neck = body([0, top - 0.045]), turn = tip * 0.6 + dir * nod, lx = face * 0.05, night = this.dark && tone === 'ink', dark = hairTone ?? (night ? '#39404d' : tone), ink = night ? '#141820' : tone;
      out.neck = neck; out.lap = [(hip[0] + out.knees[1][0]) / 2, Math.min(hip[1], out.knees[1][1]) - 0.03]; out.head = [neck[0] + Math.sin(turn) * r, neck[1] - Math.cos(turn) * r]; out.hip = hip; out.tilt = turn;
      if (holds) callback('holds', holds);
      const front = over === 'right' ? 1 : over === 'left' ? 0 : -1;
      for (const i of [0, 1]) if (i !== front && (!behind || i !== far)) arm(i);
      this.part('head', () => this.at(neck[0], neck[1], { rot: turn }, () => {
        const cy = -r;
        const rim = (points) => { if (night) this.curve([...points, points[0], points[1]], { tone, w: 1.1, wobble: 0.4 }); };
        if (hair === 'bun') { const bun = oval(-face * 0.08, cy - r * 1.2, 0.058, 0.052); this.blot(bun, { tone: dark }); rim(bun); }
        // Long hair falls behind the head, on both sides seen from the front and down the back from the side.
        if (hair === 'long') for (const k of [-1, 1]) { if (face * k > 0.3) continue; const lock = [[k * r * 0.3, cy - r], [k * r * 1.02, cy - r * 0.45], [k * r * 1.2, cy + r * 0.5], [k * r * 1.32, cy + r * 1.35], [k * r * 0.95, cy + r * 1.55], [k * r * 0.62, cy + r * 1.05], [k * r * 0.5, cy]]; this.blot(lock, { tone: dark }); rim(lock); }
        this.loop(0, cy, r, r, { ...line, wobble: 0.5, ...(night ? { wash: 'ink', washing: { strength: 3.4, loose: 0.1, shift: [0, 0] } } : {}) });
        const cap = [[-r * 1.02, cy - 0.01], [-r * 0.86, cy - r * 0.72], [0, cy - r * 1.14], [r * 0.86, cy - r * 0.72], [r * 1.02, cy - 0.01], [r * 0.7 + lx, cy - r * 0.42], [lx, cy - r * 0.52], [-r * 0.7 + lx, cy - r * 0.42]];
        if (hair !== 'none') { this.blot(cap, { tone: dark, wobble: 0.4 }); if (night) this.curve(cap.slice(0, 5), { tone, w: 1.3, wobble: 0.4 }); }
        if (stick && face === 0 && mouth === 'none') return;
        for (const k of [-1, 1]) this.part('eye', () => {
          const ex = lx + k * 0.047, ey = cy + 0.012;
          if (blink) this.line([ex - 0.018, ey], [ex + 0.018, ey], { tone: ink, w: 0.9 }); else this.dot(ex, ey, 0.0165, ink);
        });
        this.part('mouth', () => { const curve = { smile: 0.022, flat: 0, sad: -0.022 }[mouth];
        if (curve !== undefined) this.curve([[lx - 0.04, cy + 0.07 - curve / 2], [lx, cy + 0.07 + curve / 2], [lx + 0.04, cy + 0.07 - curve / 2]], { tone: ink, w: 1 });
        if (mouth === 'open') this.blot(oval(lx, cy + 0.075, 0.026, 0.03), { tone: ink, wobble: 0.3 }); });
      }));
      if (front >= 0) arm(front);
    }));
    return results();
  }
}
/** How far an animal of size h goes in one walking cycle, with no sliding feet. */
export const pace = (h = 40) => 0.9 * h;
/** How far somebody of height h walks in one step cycle, with no sliding feet. */
export const stride = (h = 58) => 0.52 * h;
