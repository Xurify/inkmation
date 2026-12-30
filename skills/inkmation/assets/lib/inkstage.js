// inkstage.js: one scene on one surface. The browser page and the renderer both come through here, so they agree.
//
// A scene module exports `meta` and `draw(p, t, info)`. draw puts the whole picture down again for time t (seconds,
// always a whole frame). info is { frame, seconds, bounds, meta, kit }. It must give the same drawing for the same t.

import * as kit from './inkkit.js';
import { CanvasSurface, SvgSurface } from './inksurface.js';

export const DEFAULTS = { size: [1280, 720], view: [320, 180], fps: 24, seconds: 4, loop: true, paper: 'cream', inks: {}, line: {} };

export function createStage(mod, { canvas, make, svg, clear = false, overrides = {} } = {}) {
  if (typeof mod.draw !== 'function') throw new Error('A scene must export draw(p, t, info).');
  const meta = { ...DEFAULTS, ...mod.meta, ...overrides }, base = kit.PAPERS[meta.paper];
  if (!base) throw new Error(`No paper called "${meta.paper}". Use one of ${Object.keys(kit.PAPERS).join(', ')}.`);
  const palette = { ...base, ...meta.inks }, opts = { palette, view: meta.view, clear };
  const surface = svg ? new SvgSurface({ ...opts, ...svg }) : new CanvasSurface(canvas, { ...opts, make, grain: meta.grain ?? 1 });
  const pen = new kit.Pen(surface, { view: meta.view, dark: !!base.dark, hold: Math.max(1, Math.round(meta.fps / 6)), ...meta.line, ...(svg ? { step: 2.4 } : {}) });
  const frames = Math.max(1, Math.round(meta.seconds * meta.fps));
  const wrap = (f) => (meta.loop ? ((f % frames) + frames) % frames : kit.clamp(f, 0, frames - 1));
  let shown = 0, real = 0, drawn = -1;
  const shoot = (f) => {
    shown = wrap(f); surface.start(); pen.begin(meta.loop ? shown : f); drawn = pen.trip;
    mod.draw(pen, shown / meta.fps, { frame: shown, seconds: meta.seconds, bounds: surface.bounds, meta, kit });
  };
  return {
    meta, surface, pen, frames,
    get frame() { return shown; },
    shoot, at: (seconds) => shoot(Math.round(seconds * meta.fps)),
    /** Move on by dt real seconds. Draws, and returns true, only when a new pose is due. */
    step(dt) {
      real += dt; const f = Math.floor(real * meta.fps + 1e-6);
      // A clip that has reached its end holds its last pose, and the line goes on boiling.
      if (wrap(f) === shown && (meta.loop || Math.floor(f / pen.hold) % pen.cycle === drawn)) return false;
      shoot(f); return true;
    },
    restart() { real = 0; shoot(0); },
    resize() { surface.resize?.(); shoot(shown); },
  };
}
