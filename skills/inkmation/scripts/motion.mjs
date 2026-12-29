// Follow every pen line from frame to frame, with the wobble off, and find movement an eye would catch.
//   jump   a line that suddenly changes speed: it teleports, or starts or stops dead
//   pop    a good deal of ink that is there in one frame and was not in the one before (or the other way round)
// Lines that jump all the time are effects (rain, sparks) and are left out.
import { createStage } from '../assets/lib/inkstage.js';

export function motionCheck(mod, overrides = {}) {
  let now = new Map();
  const stage = createStage(mod, { svg: {}, overrides: { ...overrides, line: { ...mod.meta?.line, wobble: 0, boil: 0 } } }), { pen, meta } = stage, fill = stage.surface.fill.bind(stage.surface);
  // Named by the innermost part and the place in it, as the wobble is. A drawing still being drawn on does not count.
  stage.surface.fill = (shapes, tone, o = {}) => {
    if (o.line && !o.wash && !pen.scope.includes('the pen')) { const pts = o.line.pts, n = pts.length, c = [0, 1].map((k) => (pts[0][k] + pts[n >> 1][k] + pts[n - 1][k]) / 3); now.set(`${pen.scope}|${pen.count}`, { c, long: o.line.length, drawing: !!pen.reveal }); }
    return fill(shapes, tone, o);
  };
  const [W, H] = meta.view, on = ({ c }) => c[0] > -4 && c[0] < W + 4 && c[1] > -4 && c[1] < H + 4, k = 24 / meta.fps, frames = [];
  for (let f = 0; f < stage.frames; f++) { now = new Map(); stage.shoot(f); frames.push(now); }
  const count = frames.length, at = (f) => (meta.loop ? frames[(f + count) % count] : frames[f]), jumps = [], pops = [], often = new Map();
  // The same line under another name (scenery that wraps round) has not jumped.
  const twin = (frame, c, long, near) => { for (const s of frame?.values() ?? []) if (Math.abs(s.long - long) < 2 + long * 0.1 && Math.hypot(s.c[0] - c[0], s.c[1] - c[1]) < near) return true; return false; };
  for (let f = meta.loop ? 0 : 1; f < count; f++) {
    const [b, c, d] = [at(f - 1), at(f), at(f + 1)], fresh = [0, 0];
    for (const [key, s] of c) {
      const p = b?.get(key), q = d?.get(key);
      if (!p) { if (on(s) && !s.drawing && !twin(b, s.c, s.long, 8 * k)) fresh[0] += s.long; continue; }
      if (!q || !(on(s) || on(p) || on(q)) || p.drawing || q.drawing) continue;
      const change = Math.hypot(q.c[0] - 2 * s.c[0] + p.c[0], q.c[1] - 2 * s.c[1] + p.c[1]) / k;
      if (change > 4.5 && !(twin(d, [2 * s.c[0] - p.c[0], 2 * s.c[1] - p.c[1]], s.long, 3) || twin(b, [2 * s.c[0] - q.c[0], 2 * s.c[1] - q.c[1]], s.long, 3))) { jumps.push({ f, key, change }); often.set(key, (often.get(key) ?? 0) + 1); }
    }
    for (const [key, p] of b ?? []) if (!c.has(key) && on(p) && !p.drawing && !twin(c, p.c, p.long, 8 * k)) fresh[1] += p.long;
    fresh.forEach((long, gone) => { if (long > 45) pops.push({ f, long, gone: !!gone }); });
  }
  const seconds = (f) => +(f / meta.fps).toFixed(2), real = jumps.filter((j) => often.get(j.key) <= Math.max(6, count / 12)), found = [];
  for (const j of real) {
    const part = j.key.split('|')[0].replace(/^\//, '') || 'the scene', same = found.find((e) => e.kind === 'jump' && Math.abs(e.f - j.f) <= 2 && e.what[0].split('/')[0] === part.split('/')[0]);
    if (same) { same.size = Math.max(same.size, j.change); if (!same.what.includes(part)) same.what.push(part); } else found.push({ kind: 'jump', f: j.f, t: seconds(j.f), size: j.change, what: [part] });
  }
  // The same amount coming and going again and again is an effect, not an accident.
  for (const e of pops) if (pops.filter((o) => Math.abs(o.long - e.long) < 3).length <= 4) found.push({ kind: 'pop', f: e.f, t: seconds(e.f), size: e.long, gone: e.gone, what: [] });
  return found.sort((a, b) => a.f - b.f);
}
export const say = (e) => (e.kind === 'pop' ? `${e.t} s: ${Math.round(e.size)} units of line ${e.gone ? 'vanish' : 'appear'} at once` : `${e.t} s: ${e.what.slice(0, 3).join(', ')} ${e.size > 12 ? 'jumps' : 'changes speed sharply'} (${e.size.toFixed(1)} units)`);
