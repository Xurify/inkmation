---
name: inkmation
description: Make pen-and-ink drawings that come alive. A pen draws them stroke by stroke, the line "boils" as if each frame were traced again by hand, watercolour washes sit a little off the line, and the whole thing lives on a sheet of paper. Renders with no browser to PNG, MP4, WebP, GIF and SVG, or plays live on a web page. Use when the user asks for an ink or pen drawing, a hand-drawn or sketchbook look, a line-boil or whiteboard-style animation, a drawing that draws itself, a picture that explains one idea, stick figures, handwriting that writes itself, or a drawn version of a photo.
---

# Inkmation

Four things together make a drawing look drawn. Lose one and it turns back into a vector icon.

1. **A line with a hand in it.** It swells and thins, misses the corner a little, and tapers off where the pen lifts.
2. **Paint that does its own thing.** Washes sit slightly off the outline, pool at their edge and let the paper through.
3. **Clean time.** A few clear poses with holds between them, and a calm boil running underneath.
4. **Blank paper.** A drawing is mostly what you left out.

The kit does 1 to 3. Your job is what to draw, what it means, and what to leave out.

## Stay in the style

This is a quick, light pen sketch, not a cartoon or a children's-book illustration. Drawings made on different days have to look like one set. Unless the user asks for another look:

- **People are `p.person`, and dogs, cats and foxes are `p.animal`,** or drawn to match them: a small round head about a quarter of the height, dot eyes, a short smile, thin line arms, the whole figure standing. If you need a hat or an apron, add it to that figure. No big heads, noses in profile, eyelashes, shaped hands or busts cut off at the waist.
- **Animals get the same care and no more:** a clear silhouette, a dot or a short curve for the eye, no human expression.
- **The line is thin.** 1.8 at most, for the subject only. No heavy black contour round everything.
- **A close-up is the same sketch, only nearer.** Slim wrists, a cuff as one line, no solid coloured sleeves, hands left the colour of the paper or barely tinted. Thick arms filled with paint look like a cartoon.
- **Colour is pale and there is little of it.** Washes on light paper stay at or under 2. No bright fills, painted shines or cast shadows. Night scenes need stronger washes for the subject, but the rest stays quiet.
- **Too polished is a fault too.** Put your drawing beside `from-work.js` and `title.js`. If it looks like it came from another book, simplify it.

## What is here

| Path | What it is |
| --- | --- |
| `assets/lib/inkkit.js` | The `Pen`, shapes, timing helpers, papers and inks |
| `assets/lib/inkfont.js` | Single-line letters: A to Z, a to z, digits, punctuation, accents (Slovak, Czech, Estonian, German, French, Spanish and more) |
| `assets/lib/inkhands.js` | The strokes `p.hand` draws from, traced from a real hand model by `tools/hands` in the repo. Do not edit |
| `assets/lib/inksurface.js`, `inkstage.js` | Canvas and SVG output, and the stage the page and the renderer share |
| `assets/stage/` | `stage.js` (`mountInk` for a web page) and `index.html` (a viewer) |
| `assets/scenes/` | `starter.js` (copy this), `from-work.js` (explains one idea), `title.js` (handwriting and a person), `pour.js` (two hands close up), `cat-window.js` and `lighthouse.js` (full loops) |
| `scripts/render.mjs` | The renderer. `--help` lists everything |
| `references/pen.md` | Every pen call and its options. Read it before your first scene |
| `references/motion.md` | Timing, loops, walking, and effects drawn by hand |

## 1. Say what it is

One sentence, in quotes, at the top of the scene file. Then settle:

- **Is it a picture or an explanation?** An explanation says one thing. Write that thing in five words. If you need two sentences, it is two pictures.
- **Output:** a still, a loop, a clip that ends (`loop: false`), an SVG or a live page.
- **Paper:** `cream`, `white`, `blue`, `rose`, `sage`, `kraft` or `night` (light ink on dark).

**From a photo or a drawing:** look at it first. Write down the pose, which way it faces, two or three colours, the markings, and the one or two things around it that matter. Draw those and leave the rest. `--over photo.jpg` lays the picture faintly over your render so you can see where you are off. A person becomes a simple, kind figure with their hair and clothes, never a likeness of the face.

## 2. Write the scene

```js
export const meta = { seconds: 4, paper: 'cream', still: 2, alt: 'A small house with a lit window' };

export function draw(p, t, { kit }) {
  p.ground(140);
  p.part('house', () => {
    p.box(120, 90, 70, 50, { wash: 'ochre' });
    p.shape([[112, 91], [155, 58], [198, 91]], { smooth: false, wash: 'rose' });
    p.box(145, 105, 18, 16, { wash: 'ochre', washing: { strength: 2 } });
  });
}
```

`draw` puts the whole picture down again for every pose. The page is 320 x 180 units, y down. Five rules keep it steady:

- **Same `t`, same drawing.** No `Math.random`, no clock, no state kept between calls. `kit.rng(seed)` is there for scatter.
- **Name your parts.** A stroke's wobble comes from its part and its place in it. Anything that appears, disappears or changes count goes in its own `p.part`, or every later line in that part jumps.
- **Back to front.** Shapes cut blank paper before they draw, so near things hide far things. `paper: false` lets things show through.
- **Order is also drawing order** inside `p.drawOn(u, fn)`: scenery, people, the point, the words.
- **Set `meta.still`** to the moment that tells the story. Reduced motion and `--blind` use it.

## 3. Look at it

Never judge a drawing from its code.

```bash
npm install --prefix <skill folder>                              # once: one package, no browser. Node 22+
node <skill>/scripts/render.mjs scene.js --still 2 --out out/a   # about half a second
node <skill>/scripts/render.mjs scene.js --sheet 6               # six poses on one image
node <skill>/scripts/render.mjs scene.js --still 2 --crop 100,60,50,30
node <skill>/scripts/render.mjs scene.js --motioncheck           # jumps, dead stops, things that pop in
node <skill>/scripts/render.mjs scene.js --loopcheck             # for a loop
```

Expect two or three rounds. Fix the biggest thing first: silhouette, then pose, then face, then colour.

## 4. Have it read by somebody who has not seen it

You know what you meant, so you cannot check whether it says so. For anything that has to explain or be recognised:

1. `render.mjs a.js b.js --blind` puts the scenes on one sheet, numbered, with no names.
2. Give a fresh subagent only that PNG. Ask, for each number: what is drawn, what it is trying to say, clarity 1 to 5, what could be read as something else, and the smallest fix. Say "describe only what is drawn". With no subagents, ask the user.
3. Compare the answers with your sentence. A thing it names wrongly is a real fault. A matter of taste is not.
4. For a flaw you already suspect, ask one yes-or-no question about how that part looks. An open question often misses it.
5. Two rounds at most. Something still at 3 or below may simply not be drawable: change the idea, or tell the user.

## 5. Deliver

- **Still:** `--still t --size fullhd` or `4k`. The line, the grain and the washes scale with it.
- **Clip:** `--mp4`, or `--webp --width 640` for a README or post. `reel`, `post` and `square` fit the whole page and show more paper round it. Use `info.bounds` to draw out to the edges.
- **SVG for an app:** `--svg t --drawn 3` is one drawing that draws itself in 3 seconds. Every ink is a CSS variable (`--ink-ink`, `--ink-graphite`, `--ink-soft`, `--ink-mark`, `--ink-paper` and the washes), so inline SVG follows the page's light and dark themes. It has no paper grain and does not boil. Two on one page need different file names, which become their ids.
- **Live page:** copy `assets/lib/` and `assets/stage/stage.js`, keeping them side by side, then `await mountInk({ scene, canvas })`. Give the canvas a size in CSS. Serve over http.

Tell the user what you made, where it is and how to render it again.

## Does it mean one thing

These come from real misreadings in blind reviews of teaching pictures. For an explanation, all of them apply.

- **Silhouette test.** Cover the words. Could it be two things? Add the detail only it has: a cup has a handle, a book has a spine, a title label and page edges, an office has rows of windows, a clinic a cross.
- **Things face whoever is using them.** A phone, a letter or an open book is turned to its reader, not to us. For books use `p.book`, which gets this right: closed when handed over, `open: true` with a `reader` when read.
- **One gesture, one meaning.** Pointing means "look at that". A stride means going. Joined hands mean "with". A bubble means they say it.
- **Arrows are movement or handing over.** Never time. Time is a word or a calendar.
- **Label the phrase, not the letter.** `z práce`, not `z`. A label never repeats the caption.
- **A line of sight is dashed and starts at an eye in a head.**
- **One highlighter patch,** behind the one thing the picture is about.
- **Nothing that means nothing.** No stray dots, no motion lines on one person only.

## Check before you deliver

- [ ] Somebody who sees only the picture says what your sentence says.
- [ ] It looks like the same hand drew it as `from-work.js` and `title.js`.
- [ ] There is blank paper. If every area has a wash, take half of them away.
- [ ] Three line weights at most: about 1.8 for the subject, 1.2 for detail, 0.8 for hatching. `soft` for what is far.
- [ ] Two or three hues, plus `mark` for the thing that matters.
- [ ] Look at every contact first, close up with `--crop`: feet on the ground, hands on what they hold, a body on its seat, a paw on the wall. A gap or an overlap there spoils the drawing sooner than anything else.
- [ ] In a close-up, you could do it with your own two hands, sitting there: the arms come from one body, and the thumb and fingers press on the thing from both sides.
- [ ] You can tell whose arm is whose. Elbows and hands stay clear of faces, and of the edge of a coat, or the contact cannot be read.
- [ ] Every leg that does something is seen doing it: no knee behind a skirt or a box, no hand on top of a knee.
- [ ] Straight, stiff things stay straight: a long board or a pole gets `wobble: 0.3`.
- [ ] A number in the request is the number in the drawing: count the steps, the drops, the knocks.
- [ ] Outlines that should hide things do. No line runs through a face or a body. A horizon, a shelf or a window edge behind somebody is `soft`, and does not touch their head. A lead or a string goes clear of the animal's back and tail.
- [ ] Nothing important within 12 units of the edge, and the subject fills most of the page: people 80 to 100 high, not 50.
- [ ] Words are spelled right, accents too, with clear space round them.
- [ ] Faces read at the delivered size, and look where the person is going.
- [ ] Movement has poses that hold. If everything sways, make most of it stop.
- [ ] `--sheet 12`: you can tell the story from the poses alone, feet that are down do not slide, and nothing that is held leaves the hand.
- [ ] `--motioncheck` finds nothing you did not mean. A loop passes `--loopcheck`. A clip that ends holds its last pose for a second or more.
