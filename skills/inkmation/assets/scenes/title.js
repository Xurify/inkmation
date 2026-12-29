// "The word inkmation writes itself, then somebody walks in along its line, hops and waves."
export const meta = { seconds: 7, loop: false, paper: 'cream', still: 6, alt: 'The word inkmation in pen, with a small person waving beside it' };

export function draw(p, t, { kit }) {
  const { span, ease, hop, sway } = kit, size = 45, x0 = 18, line = 104, H = 54;
  p.drawOn(ease.inOut(span(t, 0.1, 2.4)), () => { p.write('ink', x0, line, { size, w: 4.4 }); p.write('mation', x0 + p.textWidth('ink', size), line, { size, w: 4.4, tone: 'mark' }); }, { pen: true });
  p.drawOn(ease.out(span(t, 2.4, 2.9)), () => p.curve([[20, 124], [90, 121], [180, 124], [304, 121]], { tone: 'soft', w: 1.6 }));
  // Comes in along the line, hops, and waves. One thing at a time, each from the pose before.
  const go = kit.stroll(t, { from: 345, to: 282, start: 2.7, seconds: 1.5, h: H }), hopping = t >= 4.3 && t < 5 ? hop(t - 4.3, 0.7, 11) : { y: 0, s: 1 };
  const wave = kit.keys(t, [[4.8, {}], [5.2, { left: [-0.34, -0.9] }, 'out']]);
  const hand = wave.left && t > 4.8 ? [wave.left[0] + 0.05 * sway(t - 5.2, 0.5) * span(t, 5.2, 5.4), wave.left[1]] : undefined;
  p.at(0, -hopping.y, {}, () => p.squash(go.x, 122, hopping.s, () => p.person(go.x, 122, { h: H, face: go.going || t < go.end ? -1 : 0, walk: go, wash: 'rose', hair: 'bun', outfit: 'dress', left: hand, mouth: t > 5 ? 'open' : 'smile' })));
}
