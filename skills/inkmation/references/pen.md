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

Line options: `tone`, `w` (width, 1.5), `taper` (0 blunt to 1), `alpha`, `wobble` (1; use 0.3 to 0.6 for small careful things).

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

Point lists: `kit.oval(cx, cy, rx, ry, { from, to })`, `kit.rect(x, y, w, h)`, `kit.cloud(cx, cy, rx, ry, bumps)` for tree crowns, bushes and clouds.

## Placing

`p.at(x, y, { rot, scale, sx, sy, flip }, fn)` moves what `fn` draws. The pen keeps its width at any scale, so a small copy still looks drawn by the same pen. `p.squash(x, y, s, fn)` squashes about a point; inside it you go on using the coordinates you had. The two nest: an inner `at` starts from the outer one's origin, not from the page's. `p.part(name, fn)` names a part.

## Words

`p.write(text, x, y, { size, align, tone, w })`. `y` is the baseline and `size` the height of a capital. `p.textWidth(text, size)` measures. To light part of a phrase, write it in two calls: see `from-work.js`. A letter the font lacks stops the render and names itself.

## People

`p.person(x, ground, o)` stands somebody on a line. Everything scales from `h` (58).

- `outfit`: `coat`, `dress`, `stick`. `hair`: `short`, `bun`, `long`, `none`. `wash`: the clothes.
- `face`: 1 right, -1 left, 0 at you. `mouth`: `smile`, `open`, `none`. `blink: true`.
- `left`, `right`: the hand on that side of the page, whichever way they face. Where it is, from the feet, in heights. `[0.4, -0.8]` is up and out. Elbows bend themselves. Arms reach 0.35 from the shoulder: about 0.43 out from the feet on their own side, 0.26 across the body. Two people holding hands stand about 0.8 heights apart or less, and each gets the same page point.
- `walk`: the step phase. Move them `kit.stride(h)` per whole phase and the feet do not slide.
- `name`: give each person their own.

## Books

`p.book(x, y, { size, open, reader, wash, rot })` is centred on (x, y) and `size` tall. Use it for every book: drawn by hand they come out with the pages turned to us, and nobody in the picture can read them.

- **Handed over or carried:** leave it closed. The cover faces us.
- **Being read:** `open: true`, and say where the reader is. `reader: 1` is somebody to the right of the book, looking left. `-1` is somebody to its left. `0` is somebody behind it, looking out at us.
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
