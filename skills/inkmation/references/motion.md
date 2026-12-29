# Motion

`t` is always a whole frame: 12 a second by default. Do not smooth between frames.

- **The boil** runs by itself: three tracings in turn, each held for two frames. `meta.line: { boil: 0.5 }` calms it, `0` stops it, `hold: 1` makes it nervous. A held pose with only the boil already looks alive, so most things should not move.
- **Drawing on.** `p.drawOn(u, fn, { pen: true })` draws `fn` up to `u`, in the order written. Ease it: `ease.inOut(span(t, 0, 2))`. Two seconds is right for most drawings. Finish drawing before anything moves. One `drawOn` inside another gives up its own timing: the outer one decides.
- **Timing.** `kit.span(t, a, b)` is 0 to 1 between two times. Shape it with `ease.in`, `out`, `inOut` or `back` (goes past, then settles).
- **Poses.** Wind up, go, settle, then hold for 3 to 6 frames. `kit.hop(t, seconds, height)` returns `{ y, s }` for a whole hop.
- **Walking.** `walk = distance / kit.stride(h)`. See `from-work.js`.

## Loops

The drawing at `t = seconds` must match the one at 0.

- `kit.sway(t, seconds, turns)` closes when `turns` is a whole number.
- Things that travel must cover a whole number of their own spacings in one loop.
- `seconds x fps` should divide by 6, or the boil shows one tracing for an uneven time.
- `--loopcheck` compares the wrap with an ordinary step.

A story that draws itself is not a loop. Set `loop: false`: on a page it stops at its last pose and goes on boiling.

## Effects, by hand

- **Rain:** short slanted strokes in new places on every tracing, from `kit.rng`. Do not track single drops.
- **Drops on glass:** few and slow. Each sits, then runs, and leaves a line.
- **Falling snow:** each flake falls a whole number of page heights in one loop: `y = (start + n * t / seconds) % 1`, with `n` 1 for far flakes and 2 for near ones. Wrap it above and below the edge, so it never pops.
- **Steam:** two or three wisps, drawn on one after another.
- **Water:** three wave lines, darker and higher as they come nearer, all moving by one crest per loop.
- **Light:** a pale wash and two or three thin lines inside it.
- **Blink:** `blink: true` for two frames.
