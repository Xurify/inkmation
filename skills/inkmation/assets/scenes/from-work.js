// "Idem z práce: somebody walks out of the office." One idea in five words: coming out of work.
// The picture is drawn first, and only then does anything move. The arrow is the preposition.
export const meta = { seconds: 7.5, loop: false, paper: 'white', still: 6.4, alt: 'A person with a briefcase walks away from an office door, along an arrow that starts inside it' };

const H = 52, GROUND = 142;

export function draw(p, t, { kit }) {
  const { span, ease, stride } = kit;

  p.drawOn(ease.inOut(span(t, 0, 2)), () => {
    p.ground(GROUND, 26, 298);
    p.part('office', () => {
      p.box(50, 34, 76, GROUND - 34, { tone: 'graphite', w: 1.6, wash: 'sky', washing: { strength: 0.8 } });
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) p.box(58 + col * 22, 43 + row * 20, 15, 11, { tone: 'graphite', w: 1.1, over: 0.4 });
      p.box(78, 106, 20, GROUND - 106, { tone: 'graphite', w: 1.6 });
      p.dot(94, 125, 0.9, 'graphite');
    });
  });

  // The walk. One step cycle covers stride(H), so the feet hold the ground.
  const from = 96, to = 238, go = span(t, 2.6, 5.4), x = from + (to - from) * go, walking = go > 0 && go < 1;
  p.drawOn(span(t, 2.2, 2.7), () => p.patch(88, 124, 17, 24, { strength: 0.9 }));
  if (t >= 2.6) {
    p.drawOn(ease.out(span(t, 4.5, 5.2)), () => p.arrow([[89, 126], [130, 112], [172, 106], [206, 112]]));
    const phase = walking ? (x - from) / stride(H) : null, swing = walking ? 0.05 * Math.sin(phase * Math.PI * 2) : 0, hand = [0.2 + swing, -0.34];
    p.person(x, GROUND, { h: H, face: 1, walk: phase, right: hand, wash: 'ochre', blink: t > 5.9 && t < 6.05 });
    p.part('case', () => p.at(x + hand[0] * H, GROUND + hand[1] * H, { rot: swing * 1.5 }, () => {
      p.curve([[-3, 3], [-2.6, 0], [2.6, 0], [3, 3]], { w: 1.2 });
      p.box(-8, 3, 16, 11, { w: 1.4, wash: '#8a5a34', washing: { strength: 1.8, loose: 0.3 } });
    }));
  }
  // The phrase, not the lone letter: "z" on its own reads as a typo.
  const w = p.textWidth('z ', 17), whole = w + p.textWidth('práce', 17), x0 = 150 - whole / 2;
  p.drawOn(span(t, 5.4, 6.2), () => { p.write('z', x0, 169, { size: 17, tone: 'mark' }); p.write('práce', x0 + w, 169, { size: 17 }); });
}
