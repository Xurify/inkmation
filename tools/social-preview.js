// "Ink drawings that draw themselves: somebody holds a balloon that the pen has not finished yet, and a cat looks on."
// The card people see when a link to the repo is shared. GitHub takes it by hand: Settings, General, Social preview.
//   node skills/inkmation/scripts/render.mjs tools/social-preview.js --still 0 --out out/social-preview
//   ffmpeg -y -i out/social-preview.png -q:v 2 gallery/social-preview.jpg     GitHub takes 1 MB at most and the PNG is over
export const meta = { seconds: 1, size: [1280, 640], view: [320, 160], paper: 'cream', still: 0, alt: 'Ink drawings that draw themselves. A person waves, holding a balloon that a pen is still drawing, with a cat beside them' };

const HEADLINE = ['Ink', 'drawings', 'that draw', 'themselves.'], SWATCHES = ['ochre', 'rose', 'sage', 'sky', 'plum', 'grey'];
const BALLOON = [264, 47], RX = 19, RY = 23, DONE = 0.76;

export function draw(p, t, { kit }) {
  p.part('headline', () => HEADLINE.forEach((line, i) => p.write(line, 14, 32 + i * 28, { size: 23.5, w: 3.1, tone: i === 3 ? 'mark' : 'ink' })));
  p.part('caption', () => p.write('inkmation, open source', 15, 133.5, { size: 8.5, w: 1.1, tone: 'graphite' }));
  p.part('swatches', () => SWATCHES.forEach((hue, i) => p.part(hue, () => p.wash(kit.oval(21 + i * 18, 147, 7, 4.4), hue, { strength: 1.9, loose: 0.7 }))));

  p.part('ground', () => p.ground(142, 178, 308));
  const [bx, by] = BALLOON, foot = [bx, by + RY + 3];
  const her = p.person(214, 142, { h: 104, wash: 'rose', hair: 'bun', outfit: 'dress', left: [-0.32, -0.88], right: [0.33, -0.56] });
  p.animal(277, 142, { kind: 'cat', h: 37, face: -1, sit: 1, tail: 0.8, tilt: 0.25, wash: 'ochre', stripes: true });
  p.part('string', () => p.curve([foot, [bx - 5, by + RY + 10], her.right, [her.right[0] - 1, her.right[1] + 9]], { w: 1 }));
  // The outline starts at the knot, goes round clockwise and stops where the pen is.
  p.part('balloon', () => {
    const at = (u) => { const a = Math.PI * (0.5 + 2 * u); return [bx + RX * Math.cos(a), by + RY * Math.sin(a)]; };
    p.wash(kit.oval(bx, by, RX, RY), 'sky', { strength: 1.7 });
    p.shape([[bx, by + RY], [bx + 3, foot[1] + 1], [bx - 3, foot[1] + 1]], { smooth: false, wash: 'sky', w: 1.2 });
    p.curve(Array.from({ length: 13 }, (_, i) => at(DONE * i / 12)), { w: 1.8, taper: 0.2 });
    p.dipPen(...at(DONE), { rot: 0.6, scale: 0.68 });
  });
}
