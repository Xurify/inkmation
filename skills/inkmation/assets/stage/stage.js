// stage.js: plays an ink scene on a web page. No build step and no dependencies.
//
//   import { mountInk } from './stage/stage.js';
//   const ink = await mountInk({ scene: '/scenes/cat-window.js', canvas: document.querySelector('canvas') });
//
// The canvas keeps the size your CSS gives it. It draws only when a new pose is due (12 a second), stops while it is
// off screen, and shows one finished drawing to anybody who asks their system for less motion.
// Options: clear (no paper, so the page shows through), overrides (meta fields, such as { paper: 'night' }).
// Returns { play, pause, restart, dispose, stage }.

import { createStage } from '../lib/inkstage.js';

export async function mountInk({ scene, canvas, clear = false, overrides = {}, maxPixels = 2.2e6 }) {
  const mod = typeof scene === 'string' ? await import(new URL(scene, document.baseURI).href) : scene;
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const fit = () => {
    const { width, height } = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(maxPixels / Math.max(1, width * height)));
    const w = Math.max(1, Math.round(width * k)), h = Math.max(1, Math.round(height * k));
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w; canvas.height = h; return true;
  };
  fit();
  const stage = createStage(mod, { canvas, make, clear, overrides });
  if (stage.meta.alt && !canvas.hasAttribute('aria-label') && !canvas.hasAttribute('aria-hidden')) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', stage.meta.alt); }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, last = 0, wanted = true, seen = true;
  const rest = () => stage.at(stage.meta.still ?? stage.meta.seconds * 0.6);
  const tick = (now) => { raf = requestAnimationFrame(tick); stage.step(Math.min(Math.max(0, now - last) / 1000, 0.25)); last = now; };
  const sync = () => {
    const run = wanted && seen && !calm.matches;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const onCalm = () => { sync(); if (calm.matches) rest(); };
  if (calm.matches) rest(); else stage.shoot(0);
  const ro = new ResizeObserver(() => { if (fit()) stage.resize(); }); ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }); io.observe(canvas);
  calm.addEventListener('change', onCalm); sync();
  return {
    stage,
    play() { wanted = true; sync(); }, pause() { wanted = false; sync(); },
    restart() { if (calm.matches) rest(); else stage.restart(); },
    dispose() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect(); calm.removeEventListener('change', onCalm); },
  };
}
