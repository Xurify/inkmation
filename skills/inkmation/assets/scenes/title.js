// "The word inkmation writes itself, then somebody walks in along its line, hops and waves."
export const meta = { seconds: 6, loop: false, paper: 'cream', still: 5, alt: 'The word inkmation in pen, with a small person waving beside it' };

export function draw(p, t, { kit }) {
  const { span, ease, stride, hop, sway } = kit, size = 45, x0 = 18, line = 104, H = 54;
  p.drawOn(ease.inOut(span(t, 0.1, 2.4)), () => { p.write('ink', x0, line, { size, w: 4.4 }); p.write('mation', x0 + p.textWidth('ink', size), line, { size, w: 4.4, tone: 'mark' }); }, { pen: true });
  p.drawOn(ease.out(span(t, 2.4, 2.9)), () => p.curve([[20, 124], [90, 121], [180, 124], [304, 121]], { tone: 'soft', w: 1.6 }));
  if (t < 2.8) return;
  const to = 282, from = 340, u = span(t, 2.8, 4), x = from + (to - from) * u, up = t >= 4 && t < 5 ? hop(t - 4, 1, 13) : { y: 0, s: 1 };
  p.at(0, -up.y, {}, () => p.squash(x, 122, up.s, () => p.person(x, 122, { h: H, face: u < 1 ? -1 : 0, walk: u < 1 ? (from - x) / stride(H) : null, wash: 'rose', hair: 'bun', outfit: 'dress', left: t > 4.2 ? [-0.34 + 0.05 * sway(t, 0.5), -0.92] : undefined, mouth: t > 4.2 ? 'open' : 'smile' })));
}
