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

**Every key is a stop.** Movement slows into it and starts again from rest, so give a key only to a pose that rests. Something that passes through a middle, a seesaw, a swing, a waving arm, is fastest there: key its two ends and nothing between, or use `kit.sway`. What is left out of a key stays as it was, and the same pose twice is a hold. Hands swing round their shoulder by themselves. The third item in a key is its ease: `'inOut'` (the default), `'out'` for something thrown or arriving, `'in'` for something falling, `'back'` to go a little past and settle.

1. **One thing at a time.** Give each action its own moment, with a hold of 0.3 s or more between them. If two things must move together, one leads and the other follows.
2. **Warn, act, settle.** Crouch before a jump, draw back before a kick, breathe in before a sigh: 0.2 to 0.3 s. After it, 0.2 s of settling.
3. **The body leads, the rest trails.** Head and hips go first. Hair, a scarf, a tail or a bag use the same keys read a little late: `kit.keys(t - 0.08, list)`.
4. **Weight shows in the time.** Heavy things start slowly and stop slowly. Falling speeds up: `'in'`. Nothing alive moves at one speed, except a steady walk.
5. **What touches the ground stays put.** Feet, chair legs and paws do not slide: use `kit.stroll` below.
6. **Solid things stay solid.** A palm, a head, an eye or a box moves and turns, but its shape does not stretch. What bends, bends at a joint.
7. **What is held stays held.** Draw it at the point `p.person` or `p.animal` returned, never at a point you worked out twice.
8. **Never fade or swap a drawing.** A thing arrives by moving, growing or being drawn.
9. **Then leave it alone.** Hold the last pose for a second. No swaying to fill the time.

- **The boil** runs by itself: three tracings in turn, each held for a sixth of a second. `meta.line: { boil: 0.5 }` calms it, `0` stops it, `hold: 1` makes it nervous. A held pose with only the boil already looks alive, so most things should not move.
- **Drawing on.** `p.drawOn(u, fn, { pen: true })` draws `fn` up to `u`, in the order written. Ease it: `ease.inOut(span(t, 0, 2))`. Two seconds is right for most drawings. Finish drawing before anything moves. One `drawOn` inside another gives up its own timing: the outer one decides.
- **Timing.** `kit.span(t, a, b)` is 0 to 1 between two times. Shape it with `ease.in`, `out`, `inOut` or `back` (goes past, then settles).
- **A hop on the spot:** `kit.hop(t, seconds, height)` returns `{ y, s }`: how high, and the squash for `p.squash`. Squash only what is soft: a body, a rubber ball, a drop. An apple, a box or a stone keeps its outline, and its weight shows in how sharply it turns round, one low bounce, and the ticks at the contact.
- **Walking somewhere:** `const go = kit.stroll(t, { from, to, start, h })`, then `p.person(go.x, ground, { h, face, walk: go })`. Every foot lands once, stays, and the last step brings the feet together. `go.end` is when it is over: start the next key there. When the number matters, say `steps`: it counts every time a foot comes down, the last one that closes the walk included. Give the same `h` to both. For `p.animal` add `legs: 4`. Leave `seconds` out and the pace is natural. Somebody in a hurry gets `run: true`: longer steps, a lean and a bounce.
- **Walking on the spot,** with the scenery going past, for a loop: `walk: turns * t / seconds` with a whole number of `turns`, about one a second. The ground moves `turns * kit.stride(h)` in that time (`kit.pace(h)` for an animal). Two walkers in one loop need speeds that match: give the shorter one more turns.
- **A jump:** `const j = kit.leap(t, { from: [x, y], to: [x, y], start })` is a whole jump, onto a wall or on the level: crouch, spring, arc, land, settle. Animals take `jump: j`: they spring off their back legs and land on the front ones. People take `sit: j.crouch * 0.5`. Draw them at `j.x, j.y`. `j.end` is when it has settled. A ball that is thrown or kicked is a leap with `ready: 0, land: 0`: start it at the moment the hand or the foot is on it, `from` that very point.
- **A step up** onto a kerb, a stair or a box: `const up = kit.climb(t, { from, to, start, h })` with the points where they stand before and after, then `p.person(up.x, ground, { h, face, ...up.pose })`. `up.end` is when they stand there.
- **Scenery going past:** `kit.tiles(travel, gap, { kinds })` lists where each repeat is. Name each part by its `i` and pass `{ twins: true }` as the third argument of `p.part`, or the lines change when one leaves the page. Over one loop `travel` must be a whole number of `gap * kinds`. Things further away go slower.

- **Sitting down** has to be seen: the hips go back and down onto something you drew first, over 0.5 s or more, and the body leans forward on the way. The feet do not move.
- **Lying down:** draw somebody standing, turned on their side: `p.at(x, y, { rot: -Math.PI / 2 }, () => p.person(0, 0, { ... }))`, head to the left. A blanket over them saves most of the drawing.
- **Lifting something heavy:** bend, take hold, and wait 0.3 s: nothing moves while the arm takes the strain. Then the hips rise first and the thing leaves the ground late. Send the hand to the handle with `rightAt: [x, y, u]`, then bring `load: [0, u]` up with `kit.keys` as they stand, and always draw the thing at `him.right`. The mouth stays `flat` while they carry it.
- **Carrying something big in both hands:** `carry: { size: [w, h], down, draw: (x, y, w, h) => p.box(x - w / 2, y - h, w, h) }` with a `size` up to about 0.3 of the person each way. Move only `down`: 0 at the chest, 1 on the ground, over a second or more, and the person squats with it, hands fixed. To let go, wait 0.3 s, then bring `grip` and `bend` from 1 to 0 and leave `down` at 1. Picking up is the same backwards.
- **Two hands that meet** (a high five, a clap, a handshake): give both people the same point, `rightAt: [x, y, u]` and `leftAt: [x, y, u]`, and move only `u`, up and down again. Put the point at least 0.3 of `h` from both shoulders and above or below the faces, never beside them. Stand them 0.65 to 0.7 of `h` apart, or their arms cross on the way. The feet stay down.
- **A mark that says "now"** (a clap, a pop, a splash) starts on the very frame of the contact or the release, not after it, and is gone in 0.3 s.
- **Reading to a child on a lap:** both of the reader's hands stay on the book (`leftAt`, `rightAt`), and what moves is the nod, the mouth and the page. The hand that turns a page is on the edge of that page all the way over.

## Loops

The drawing at `t = seconds` must match the one at 0.

- `kit.sway(t, seconds, turns)` closes when `turns` is a whole number.
- Things that travel must cover a whole number of their own spacings in one loop.
- `seconds` should be a multiple of 0.5, or the boil shows one tracing for an uneven time.
- `--loopcheck` compares the wrap with an ordinary step.

**For every clip, run `--motioncheck`.** It follows each line from frame to frame and names the moment and the part when something jumps, stops dead, or pops in or out.

A story that draws itself is not a loop. Set `loop: false`: on a page it stops at its last pose and goes on boiling.

## Effects, by hand

- **Rain:** `p.rain(t, seconds, { dry: [x0, x1, y] })` falls and loops by itself, and stays out from under an umbrella.
- **Drops on glass:** few and slow. Each sits, then runs, and leaves a line.
- **Falling snow:** each flake falls a whole number of page heights in one loop: `y = (start + n * t / seconds) % 1`, with `n` 1 for far flakes and 2 for near ones. Wrap it above and below the edge, so it never pops.
- **Pouring:** one curve from the spout to the surface, `p.where(...)` for the spout. It starts by growing `to` from 0 to 1 and ends by growing `from`, so the last of it falls. Draw what is in the cup before the front of the cup.
- **Steam and breath:** the same: grow `to`, then `from`. Never leave bits hanging.
- **Steam:** two or three wisps, drawn on one after another.
- **Water:** three wave lines, darker and higher as they come nearer, all moving by one crest per loop.
- **Light:** a pale wash and two or three thin lines inside it.
- **Blink:** `blink: true` for 0.15 s. With `p.eye`, 0.1 s down and 0.2 s up. A slow, sleepy one goes down in 0.7 s, stays shut 0.4 s and opens faster than it closed, in about 0.4 s; the head sinks a little with the lids and comes up with them.
