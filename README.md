# inkmation

Pen drawings that draw themselves, then stay alive. A small ink kit and a skill that teaches your coding agent to use it.

![The word inkmation writes itself, and a small person walks in and waves](gallery/title.webp)

| | |
| --- | --- |
| ![A ginger cat asleep on a windowsill in the rain](gallery/cat-window.webp) | ![A lighthouse at night](gallery/lighthouse.webp) |
| *"A ginger cat asleep on a windowsill while rain runs down the glass."* | *"A lighthouse at night, its beam over rolling waves, a small boat riding them."* |
| ![Somebody walks out of an office](gallery/from-work.webp) | **Explain one idea.** *z práce* is Slovak for "from work". The office is drawn, somebody walks out, the arrow follows, the words arrive last. |

Everything is code. There are no image files and no image or video AI.

## Use it with an agent

Copy `skills/inkmation` into your project's `.claude/skills/`, run `npm install` in it, and ask:

> A pen drawing of a fox reading under a street lamp at night, as a 4 second loop.

You need Node 22, and ffmpeg for video.

## Use it yourself

```js
// tree.js
export const meta = { seconds: 3, paper: 'cream' };

export function draw(p, t, { kit }) {
  p.drawOn(kit.span(t, 0, 2), () => {
    p.ground(140);
    p.line([150, 140], [152, 100]); p.line([166, 140], [163, 100]);
    p.shape(kit.cloud(158, 76, 40, 32, 9), { wash: 'sage' });
  }, { pen: true });
}
```

```bash
npm run setup
node skills/inkmation/scripts/render.mjs tree.js --mp4
node skills/inkmation/scripts/render.mjs tree.js --svg 3 --drawn 2    # an SVG that draws itself
```

On a page: `mountInk({ scene: 'tree.js', canvas })` from `assets/stage/stage.js`. It pauses off screen and holds still for people who ask for less motion.

`npm test` runs the tests.

## Thanks

The idea of fixing the material and the timing in a kit, and making the agent look at its own frames, comes from [claymation](https://github.com/fournarin/claymation) by Narinthon Yangngam. The drawing rules come from the ink sketches in Lanna and slovak.wiki.
