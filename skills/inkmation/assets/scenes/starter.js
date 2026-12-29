// "A cup of coffee draws itself on a table, then steams." Copy this to begin.
export const meta = { seconds: 5, loop: false, paper: 'cream', still: 4, alt: 'A steaming cup of coffee on a table' };

export function draw(p, t, { kit }) {
  const { span, ease, sway, oval } = kit;

  // The pen puts everything down in the order it is written here, over the first 2.4 seconds.
  p.drawOn(ease.inOut(span(t, 0.1, 2.5)), () => {
    p.line([52, 142], [268, 141], { w: 1.7 });
    p.shape(oval(152, 139, 58, 7), { wash: 'sky' });
    p.part('handle', () => {
      p.curve([[194, 88], [216, 84], [224, 100], [212, 118], [189, 119]], { w: 1.8 });
      p.curve([[195, 95], [210, 92], [215, 101], [207, 111], [192, 112]], { w: 1.3 });
    });
    p.shape([[108, 72], [111, 100], [122, 126], [138, 136], [166, 136], [182, 126], [193, 100], [196, 72], [152, 78]], { wash: 'sage', washing: { strength: 1.3 }, w: 1.9 });
    p.shape(oval(152, 72, 44, 9), { w: 1.8 });
    p.shape(oval(152, 74, 37, 5.6), { wash: '#6b4226', washing: { strength: 2.6, loose: 0.3, shift: [0, 0] }, w: 1, tone: 'graphite' });
    p.hatch([[170, 84], [192, 82], [188, 104], [178, 124], [166, 131]], { gap: 3.4 });
  }, { pen: true });

  // Three wisps, one after another. They keep swaying to the end.
  for (let i = 0; i < 3; i++) p.part(`steam${i}`, () => {
    const x = 136 + i * 16;
    p.drawOn(span(t, 2.5 + i * 0.25, 3.1 + i * 0.25), () => p.curve([0, 1, 2, 3, 4].map((k) => [x + (k % 2 ? 4 : -4) + 1.5 * sway(t, 1, 1, k / 5), 60 - k * 8]), { tone: 'graphite', w: 1.3 }));
  });
}
