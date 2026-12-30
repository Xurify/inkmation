# The pen

Page units: 320 x 180 by default (`meta.view` changes it; `meta.size` is the pixels), origin top left, y down. A point is `[x, y]`. Colours are ink names or `#rrggbb`.

**Inks:** `ink`, `graphite` and `soft` (pencil, lighter each time), `mark` (the accent), `red`. **Washes:** `ochre`, `rose`, `sage`, `sky`, `plum`, `grey`. Change any for one scene with `meta.inks: { mark: '#7a3ea0' }`.

## Lines

| Call | What it does |
| --- | --- |
| `p.line(a, b, o)` | One straight pull. `over: 1` runs past both ends |
| `p.curve(points, o)` | A curve through the points, in one pull. `smooth: false` for straight runs |
| `p.dot(x, y, r, tone)` | A dot |
| `p.blot(points, { tone, paper })` | A solid shape of ink that hides what is under it: hair, a nose |
| `p.arrow(points, o)` | A curve with a head, in `mark` |
| `p.ground(y, x0, x1)` | One soft ground line |

Line options: `from` and `to` (0 to 1, for `p.curve`: only that stretch of it, so a pour can start, run and dry up), `tone`, `w` (width, 1.5), `taper` (0 blunt to 1), `alpha`, `wobble` (1; use 0.3 to 0.6 for small careful things).

## Shapes

| Call | What it does |
| --- | --- |
| `p.shape(points, o)` | A closed thing: cuts paper, washes, hatches, then outlines |
| `p.box(x, y, w, h, o)` | Four strokes that cross at the corners |
| `p.loop(cx, cy, rx, ry, o)` | A ring in one pull, its ends not quite meeting |
| `p.cut(points)` | Blank paper over what is there |
| `p.wash(points, hue, { strength, shift, loose, smooth })` | Watercolour alone. `strength` 0.5 pale, 1 normal, 2.5 strong |
| `p.patch(cx, cy, rx, ry, { hue, strength })` | The highlighter |
| `p.hatch(points, { angle, gap, w, tone, smooth })` | Shading. Call it again with another angle to cross-hatch |

Shape options add `smooth: false` (keep corners), `wash`, `washing` (options for that wash), `hatch: true` or options, `paper: false` (see through) and `line: false`.

`kit.trace(points)` gives closely spaced points along a curve. Point lists: `kit.oval(cx, cy, rx, ry, { from, to })` (from 0 at the right, clockwise; for the front of a bowl or rim use 0 to 0.5), `kit.rect(x, y, w, h)`, `kit.cloud(cx, cy, rx, ry, bumps)` for tree crowns, bushes and clouds.

## Placing

`p.at(x, y, { rot, scale, sx, sy, flip }, fn)` moves what `fn` draws. The pen keeps its width at any scale, so a small copy still looks drawn by the same pen. `p.squash(x, y, s, fn)` squashes about a point; inside it you go on using the coordinates you had. The two nest: an inner `at` starts from the outer one's origin, not from the page's. `p.part(name, fn)` names a part. `p.where([x, y])`, called inside, gives that point on the page: a spout that tea runs from, a handle that fingers hold.

## Words

`p.write(text, x, y, { size, align, tone, w })`. `y` is the baseline and `size` the height of a capital. `p.textWidth(text, size)` measures. To light part of a phrase, write it in two calls: see `from-work.js`. A letter the font lacks stops the render and names itself.

## People

`p.person(x, ground, o)` draws somebody whose feet are at (x, ground). Everything scales from `h` (58).

- `outfit`: `coat`, `dress`, `stick`. `hair`: `short`, `bun`, `long`, `none`, with `hairTone: 'grey'` for old people. `wash`: the clothes. A child is the same figure with a smaller `h` (0.6 of the adult's).
- **Make them big.** One or two people are 80 to 100 high on the page of 180. At 55 their faces are lost.
- `face`: 1 right, -1 left, 0 at you. A `kit.keys` from 1 to -1 turns them round. `mouth`: `smile`, `flat`, `sad`, `open`, `none`. `blink: true`.
- `left`, `right`: the hand on that side of the page, whichever way they face. Where it is, from the feet, in heights: `[0.4, -0.8]` is up and out. Elbows bend themselves, and a hand too far away stops at the arm's reach, 0.36 from the shoulder. Leave a hand out, or near `kit.REST`, and it hangs, swings with the walk, or rests on the knee.
- `sit`: 0 standing to 1 sitting. The feet stay where they are and the hips go back 0.21 of `h`. `p.chair(x, ground, { h, face })` with the same `x`, `h` and `face` is under them. For your own bench or bed, put its top 0.2 of `h` up, or say `seat`. `hips: [x, y]` sits them on a point instead: a lap, a saddle, the edge of a bed. `astride: () => { ... }` draws what is between their legs, a bicycle or a horse. A child on a lap is `p.person(0, 0, { h: 0.55 * h, hips: him.lap, sit: 1, ... })`.
- `lean`: the body forward (+) or back (-). `nod`: the head down (+) or up (-). Small numbers: 0.1 is a mood, 0.3 is bending over something.
- `feet: [[x, y], [x, y]]`: put the feet somewhere yourself, for a kick, a pedal or a step. `lift`: how far the body is off the ground.
- `walk`: a `kit.stroll(...)` to go somewhere, or a phase to walk on the spot: see motion.md.
- `name`: give each person their own.

**Hands and feet on something:** `leftAt`, `rightAt: [x, y]` and `feetAt: [[x, y], [x, y]]` are points on the page: a handlebar, a pedal, a door handle, the edge of a book, somebody else's hand. An arm reaches 0.36 of `h` from the shoulder and a leg 0.39 from the hip. Further than that it stretches out and falls short, so move the person nearer. A third number, `[x, y, u]`, says how far the hand has got from where it was, 0 to 1, and it swings there round the shoulder: move `u`, not the point. `load: [left, right]`, 0 to 1, is for something heavy: the arm hangs straight, the body leans away and dips at each step. `over: 'right'` draws that arm in front of the face, for a salute or a hand on the brow. It is one line, so it covers nothing: a sneeze into an elbow or a face in the hands needs a sleeve, drawn by you as a `p.limb` with `wash` over the finished figure. Set it for the whole scene or while the hand is clear of the head. `carry` is for a crate or a basket in both hands: see motion.md.

**Which arm is in front:** facing right, `right` is the far arm and the body covers it; facing left, `left` is. A far hand sent more than 0.2 of `h` back across the body comes in front of it, so reach forward with the far hand and hold things at the back with the near one.

**It tells you where things ended up:** `const him = p.person(...)` gives `him.left`, `right`, `head`, `neck`, `hip`, `lap`, `knees` and `feet` in page units, and `tilt`, the angle of the head, for a hat or a ribbon. Hang a bag, a cup, a lead or an umbrella on those points and it stays in the hand through every pose. **In their arms:** `holds: (him) => { ... }` draws a child, a cat or a parcel over the body and under the near arm, so the arm goes round it. Two people holding hands stand about 0.65 heights apart or less, and both hands get the same page point.

## Animals

`p.animal(x, ground, { kind, h })` is a dog, a cat or a fox side on. `h` is the height of its back. Use it before you draw one yourself: four legs that walk are hard.

- `walk`: as for a person, with `legs: 4` in the stroll. `sit`, `crouch`, `lie`, `leap`: 0 to 1, and you can move between them with `kit.keys`. `jump`: a whole `kit.leap`. `tilt`: nose up (+). `nod`: head down (+), as in sniffing. `tail`: -1 low to 1 high. `sleep: true`. `stripes: true` for a tabby. `collar: 'mark'`.
- It returns `head`, `nose`, `collar`, `back`, `tail` and `feet`. `collar` is at the back of the neck. A lead is a curve from `her.right` to `dog.collar` with a point in the middle that hangs lower.
- Next to somebody of height 60: a dog 24 to 30, a cat 16, a fox 20.

## Limbs and hands

- `p.limb(points, widths, { wash })`: an arm, a sleeve, a tail or a neck, through the points, with a width for each. Its start has no line across it, so it grows out of the body it is drawn on. `p.hatch` lines stay with the page, so on something that turns draw the shading as a few lines of its own. `kit.ribbon(points, widths)` gives its two edges, `{ a, b }`; a bend tighter than the width pinches, so use more points or a thinner width there. `kit.joint(from, to, a, b, side)` finds an elbow or a knee: `side` 1 bends it clockwise from the straight line, -1 the other way.
- `p.eye(x, y, r, { close, iris, lid, look })`: a round eye for an owl, a frog, a fish or a face seen close up. `close` 0 to 1 brings a lid down over it. Give `lid` the wash of the face round the eye, or none on a pale face. Never squash an eye to close it.
- `p.hand(x, y, { hold, size, rot, flip, open, arm, cuff, width, around, wash })`: a hand seen close up, its wrist at (x, y), pointing right until you turn or `flip` it. The strokes are traced from a real hand posed by its joints. **Always use it for a close-up, and never draw your own fingers over it: hands made up from ovals and lines come out as mittens.** Only for close-ups: somebody drawn whole has arms that end in a line.
  - `size` is the scale: an open hand is 1.4 of it, a fist 0.75, the wrist 0.45 thick. Give both hands in a picture the same `size`, and `flip` one of them, or somebody has two left hands.
  - **Place it by what it holds:** `by: 'held'` makes (x, y) the middle of the held thing, the tips of a pinch, or the palm of `'flat'`. Then the thing decides where the hand is, and it stays in the hand however that turns.
  - **Pick the hold by the shape of the thing.** `'grip'`: a fist round a handle, a pole or a rope, `width` 0.06 to 0.22 of `size`. `'clasp'`: fingers round a glass, a jar or a bottle, 0.29 to 0.5. `'pack'`: something flat, a phone, cards, a padlock, 0.4 to 0.52. Give the `width` you mean to draw and the fingers close to fit it; too thick or thin for the hand and it stops with an error, so change the thing or the `size`. Draw the thing along `at.held`, `[a, b]` with a at the thumb, and `at.width` thick. `'pinch'`: thumb and first finger, `open` 0 to 1, for a thread, a needle, a card or a cork. `'key'`: a key or a ticket flat between the thumb and the side of a loose fist, sticking out ahead of it. `'down'` lies flat, seen from above; `open` spreads the fingers. `'flat'` is palm up with something lying on it: nothing stands in it. `'point'`.
  - **A handle has a gap behind it, and the fingers go through it.** Leave at least 0.45 of `size` between the middle of the handle and the body of the jug, the cup or the bag, on the side the knuckles are.
  - **A pinch comes from where the arm is.** It points down and out as it stands: turned about -1.25 it comes up from below and holds a needle, a flower or a match upright; `flip` it with `rot` about 0.4 and it reaches in from the right. As `open` changes, strokes join up differently and `--motioncheck` may say the hand jumps: look at the frames before you believe it.
  - `around: (at) => { ... }` draws the thing being held, so it lies between the back of the hand and the fingers. It uses the coordinates outside the hand. Use it for everything that is held. `at.held` and `at.width` are the line along a held thing and its thickness, `at.finger` and `at.thumb` the tips of a pinch, `at.thumb` alone the thumb on a key, and `at.palm` the hollow of a flat hand, on the page: draw the key or the coin there. `p.hand` gives the same points back.
  - `arm: [[x, y]]` draws the forearm to that page point, off the page, straight, with the bend at the wrist, in one line with the hand. `cuff: 0.4` is one curved line across it, that far along. Never add a sleeve or a second outline of your own.
  - Try the pose with your own hands before you draw it. Both arms of one person come from where that person is: up from the bottom corners when we look over their shoulder, never in from opposite sides of the page. A forearm is one straight bone: carry it on from the wrist the way the hand points, bent there by 30 degrees at most. If it has to come from lower down, turn the hand and what it holds, not the arm.

## Books

`p.book(x, y, { size, open, reader, wash, rot })` is centred on (x, y) and `size` tall. Use it for every book: drawn by hand they come out with the pages turned to us, and nobody in the picture can read them.

- **Handed over or carried:** leave it closed. The cover faces us.
- **Being read:** `open: true`, and say where the reader is. `reader: 1` is somebody to the right of the book, looking left. `-1` is somebody to its left. `0` is somebody behind it, looking out at us.
- **Turning a page:** `turn` from 0 to 1, for `reader` 1 or -1.
- **Holding it:** draw the body, then the book, then the near hand on top. Hands go on the sides of a closed book (0.35 of `size` from the centre). For `reader: 1` or `-1` the hand goes on the edge nearest the reader, 0.4 of `size` towards them and 0.25 down. For `0`, one hand on each side, 0.65 out.
- Keep the reader's nose clear of the pages, and their eyes on them.

## Lessons

- Draw the thing that makes it that thing. A lump with a curve for the haunch is a cat lying down. Without the curve it is a loaf.
- Four to eight points make a good curve. Twenty make a nervous one.
- Bumps of one size read as a flower or a star. `kit.cloud` varies them. Even so, a crown needs a visible trunk, or it reads as a cloud.
- A light on a dark wall needs its paper cut first, or the wall muddies it.
- On `night` paper every shape is dark inside until you wash it. A white thing needs `wash: 'ink'`.
- On light paper ink multiplies, so a pale colour vanishes on a dark one. For a shine on hair or an apple, `p.cut` the shape out.
- On `night`, `ink` is the light colour. Dark eyes and noses need a dark hex, such as `#141820`. Strong colour needs a wash of 2.3 to 3.
- A book, a hand or a basket is held where the fingers are. Draw the thing, then the fingers over its edge.
- Leaves, tails and limbs need width. Under about 5 units the two outlines join into one thick line.
