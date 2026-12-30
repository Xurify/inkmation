// Fit the hand model round a real thing: a handle, a glass, a pack of cards. The thing has a place and a thickness in the
// hand's own frame (metres: x across the palm, the thumb at -x, y towards the back of the hand, -z towards the fingers).
import { posed, main, partOf, ap } from './lab.mjs';
import { solve } from './solve.mjs';

const O = (m) => [m[12], m[13], m[14]], sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a);
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), R = Math.PI / 180;
const frame = ({ dir }) => [dir, [-dir[2], 0, dir[0]]];
/** How far a point is outside a thing. Negative is inside it. */
export function outside(p, thing) {
  const [d, side] = frame(thing), q = sub(p, thing.at), t = dot(q, d);
  if (!thing.box) return Math.hypot(q[0] - t * d[0], q[1], q[2] - t * d[2]) - thing.r;
  const a = Math.abs(dot(q, side)) - thing.box[1], b = Math.abs(q[1]) - thing.box[0];
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b));
}
/** The thing as triangles, from `from` to `to` along itself. */
export function solid(thing, from = -0.08, to = 0.08) {
  const [d, side] = frame(thing), { at, r, box } = thing, n = box ? 4 : 48, V = [], T = [];
  const rim = Array.from({ length: n }, (_, k) => box ? [[1, 1], [-1, 1], [-1, -1], [1, -1]][k].map((s, i) => s * box[1 - i]) : [Math.cos(k / n * 2 * Math.PI) * r, Math.sin(k / n * 2 * Math.PI) * r]);
  for (const s of [from, to]) { for (const [a, b] of rim) V.push([0, 1, 2].map((i) => at[i] + d[i] * s + side[i] * a + (i === 1 ? b : 0))); V.push(at.map((v, i) => v + d[i] * s)); }
  for (let k = 0; k < n; k++) { const m = (k + 1) % n; T.push(k, m, k + n + 1, m, m + n + 1, k + n + 1, n, k, m, 2 * n + 1, k + n + 1, m + n + 1); }
  return { V, T, part: 6 };
}
const skin = posed({}).V.filter((_, k) => partOf(main[k]) === 0);

// Half the thickness of each part of a finger from the knuckle out, and how much it matters that it touches.
const THICK = [0.0092, 0.0082, 0.0072], WEIGH = [0.35, 1, 1.3], AT = [0.15, 0.4, 0.65, 0.95];
const touch = (bones, thing, thick, weigh) => bones.reduce((s, pts, i) => { const gap = Math.min(...pts.map((p) => outside(p, thing))) - thick[i]; return s + (gap < 0 ? -gap * 7 : gap * weigh[i]); }, 0);
const TRIED = [];
for (let a = 0; a <= 88; a += 4) for (let b = 4; b <= 108; b += 4) for (let e = 0.35; e <= 0.8; e += 0.15) {
  const P = {}, c = Math.min(72, b * e); [-2, 0, 3, 6].forEach((s, f) => Object.assign(P, { [6 + f * 5]: [a, s], [7 + f * 5]: [b], [8 + f * 5]: [c] }));
  const { J } = posed(P, true);
  TRIED.push({ a, b, c, bones: [0, 1, 2, 3].map((f) => { const Q = [6, 7, 8, 9].map((i) => O(J[i + f * 5])); return [0, 1, 2].map((i) => AT.map((u) => mix(Q[i], Q[i + 1], u))); }) });
}
function fingers(thing) {
  const pose = {}, near = {}; let total = 0;
  for (const [f, by] of [[1], [0, 1], [2, 1], [3, 2]]) {
    let best = [1e9];
    for (const t of TRIED) { let c = by === undefined ? 0 : (Math.abs(t.a - near[by].a) + Math.abs(t.b - near[by].b)) * 6e-5; if (c >= best[0]) continue; c += touch(t.bones[f], thing, THICK, WEIGH); if (c < best[0]) best = [c, t]; }
    near[f] = best[1]; total += best[0];
    Object.assign(pose, { [6 + f * 5]: [best[1].a, [-2, 0, 3, 6][f]], [7 + f * 5]: [best[1].b], [8 + f * 5]: [best[1].c] });
  }
  return { pose, total };
}
/** `r` or `box`: the thing. `along`: tilts it may lie at across the palm, in degrees. It settles wherever the fingers close on it best. */
export function fit({ r, box, along = [0, 8, 16, 24], reach = [-0.066, -0.074, -0.082, -0.09, -0.098], thumb }) {
  let best = [1e9]; const half = box ? box[0] : r;
  for (const tilt of along) for (const z of reach) {
    const dir = [Math.cos(tilt * R), 0, Math.sin(tilt * R)], flat = { r, box, dir, at: [0, 0, z] };
    // Lay it on the palm: down until no skin is inside it.
    let y = -half; for (const v of skin) if (Math.abs(v[0]) < 0.036 && v[1] < 0) { const o = outside([v[0], flat.at[1], v[2]], flat); if (o < 0) y = Math.min(y, v[1] - (box ? half : Math.sqrt(Math.max(0, r * r - (r + o) ** 2)))); }
    for (const give of [0.004, 0, -0.005]) { const thing = { ...flat, at: [0, y + give, z] }, f = fingers(thing), c = f.total + (give > 0 ? give * 0.5 : -give); if (c < best[0]) best = [c, thing, f]; }
  }
  const [cost, thing, { pose }] = best, to = thumb(thing);
  const t = solve({ ...pose, 1: [12, 22, 25], 2: [14], 3: [12] }, { 1: [[-10, 48], [-25, 55], [-20, 45]], 2: [[0, 42], [-8, 8]], 3: [[-4, 45]] }, (J) => {
    const A = O(J[2]), B = O(J[3]), C = O(J[4]), bones = [[0.4, 0.7, 0.95].map((u) => mix(A, B, u)), [0.3, 0.6, 0.95].map((u) => mix(B, C, u))];
    let c = touch(bones, thing, [0.0105, 0.0092], [0.1, 1.2]) + len(sub(C, to)) * 0.5;
    for (let j = 6; j <= 13; j++) if (j !== 10 && j !== 9) for (const p of bones[1]) for (const u of [0.2, 0.6, 1]) { const g = len(sub(p, mix(O(J[j]), O(J[j + 1]), u))) - 0.0165; if (g < 0) c -= g * 1.5; }
    return c;
  }, 1500);
  return { pose: t.pose, thing, cost: +(cost * 1000).toFixed(1), thumb: +(t.cost * 1000).toFixed(1) };
}
