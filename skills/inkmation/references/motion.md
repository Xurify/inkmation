# Motion

Movement is drawn 24 times a second, so it runs clean, while the line is only traced again 6 times a second, so it stays calm. `t` is always a whole frame. For a choppy cut-out look set `meta.fps: 12`.

## Clean movement

Work from poses, not from formulas. Write down the three to six poses that tell the story, as a list of keys, and let `kit.keys` do the rest:

```js
const him = kit.keys(t, [
  [0, { x: 40 }],
  [1.6, { x: 200 }],                        // reached at 1.6 s
  [1.9, { lean: -0.04 }],                   // the small move the other way that says something is coming
  [2.5, { sit: 1, lean: 0 }],
  [2.8, { nod: -0.1 }], [3.4, { nod: 0.25 }],
]);
```

What is left out of a key stays as it was, and the same pose twice is a hold. Hands swing round their shoulder by themselves. The third item in a key is its ease: `'inOut'` (the default), `'out'` for something thrown or arriving, `'in'` for something falling, `'back'` to go a little past and settle.

1. **One thing at a time.** Give each action its own moment, with a hold of 0.3 s or more between them. If two things must move together, one leads and the other follows.
2. **Warn, act, settle.** Crouch before a jump, draw back before a kick, breathe in before a sigh: 0.2 to 0.3 s. After it, 0.2 s of settling.
3. **The body leads, the rest trails.** Head and hips go first. Hair, a scarf, a tail or a bag use the same keys read a little late: `kit.keys(t - 0.08, list)`.
4. **Weight shows in the time.** Heavy things start slowly and stop slowly. Falling speeds up: `'in'`. Nothing alive moves at one speed, except a steady walk.
5. **What touches the ground stays put.** Feet, chair legs and paws do not slide. Move `x` only while `walk` runs, and take the phase from the distance: `walk = (x - start) / kit.stride(h)`.
6. **What is held stays held.** Draw it at the point `p.person` or `p.animal` returned, never at a point you worked out twice.
7. **Never fade or swap a drawing.** A thing arrives by moving, growing or being drawn.
8. **Then leave it alone.** Hold the last pose for a second. No swaying to fill the time.

- **The boil** runs by itself: three tracings in turn, each held for a sixth of a second. `meta.line: { boil: 0.5 }` calms it, `0` stops it, `hold: 1` makes it nervous. A held pose with only the boil already looks alive, so most things should not move.
- **Drawing on.** `p.drawOn(u, fn, { pen: true })` draws `fn` up to `u`, in the order written. Ease it: `ease.inOut(span(t, 0, 2))`. Two seconds is right for most drawings. Finish drawing before anything moves. One `drawOn` inside another gives up its own timing: the outer one decides.
- **Timing.** `kit.span(t, a, b)` is 0 to 1 between two times. Shape it with `ease.in`, `out`, `inOut` or `back` (goes past, then settles).
- `kit.hop(t, seconds, height)` returns `{ y, s }` for a whole hop.
- **Walking.** `walk = distance / kit.stride(h)`. See `from-work.js`.

## Loops

The drawing at `t = seconds` must match the one at 0.

- `kit.sway(t, seconds, turns)` closes when `turns` is a whole number.
- Things that travel must cover a whole number of their own spacings in one loop.
- `seconds` should be a multiple of 0.5, or the boil shows one tracing for an uneven time.
- `--loopcheck` compares the wrap with an ordinary step.

A story that draws itself is not a loop. Set `loop: false`: on a page it stops at its last pose and goes on boiling.

## Effects, by hand

- **Rain:** short slanted strokes in new places on every tracing, from `kit.rng`. Do not track single drops.
- **Drops on glass:** few and slow. Each sits, then runs, and leaves a line.
- **Falling snow:** each flake falls a whole number of page heights in one loop: `y = (start + n * t / seconds) % 1`, with `n` 1 for far flakes and 2 for near ones. Wrap it above and below the edge, so it never pops.
- **Steam:** two or three wisps, drawn on one after another.
- **Water:** three wave lines, darker and higher as they come nearer, all moving by one crest per loop.
- **Light:** a pale wash and two or three thin lines inside it.
- **Blink:** `blink: true` for 0.15 s.
