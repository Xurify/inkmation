// "A lighthouse on a rock at night, its beam sweeping over rolling waves, a small boat riding them. Loops."
export const meta = { seconds: 6, paper: 'night', still: 0.5, alt: 'A lighthouse at night, its beam over the waves, with a small sailing boat' };

const wave = (y, amp, n, move, x0, x1) => Array.from({ length: Math.round((x1 - x0) / 7) + 1 }, (_, i) => { const x = x0 + i * 7, a = (x / 320) * n - move; return [x, y - amp * (1 - 2 * Math.abs(Math.sin(Math.PI * a)) ** 0.8)]; });

export function draw(p, t, { kit, seconds, bounds: b }) {
  const { TAU, sway, clamp } = kit, x0 = b.x0 - 14, x1 = b.x1 + 14, lamp = [232, 48], turn = TAU * (t + 1 / 48) / seconds; // never exactly edge on

  p.part('sky', () => {
    p.wash([[x0, b.y0 - 9], [x1, b.y0 - 9], [x1, 120], [x0, 120]], 'sky', { smooth: false, strength: 0.5 });
    p.at(24, -8, { scale: 0.62 }, () => p.shape([[52, 22], [42, 30], [40, 42], [47, 53], [60, 57], [52, 47], [49, 36]], { tone: 'ochre', wash: 'ochre', washing: { strength: 2 }, w: 1.4, paper: false }));
    [[92, 26], [128, 48], [152, 18], [188, 34], [278, 22], [300, 50], [22, 72], [108, 70], [268, 60]].forEach(([x, y], i) => p.part(`star${i}`, () => { const s = 1.7 + 1.1 * sway(t, seconds, 1 + i % 3, i / 9); p.line([x - s, y], [x + s, y], { w: 0.9 }); p.line([x, y - s], [x, y + s], { w: 0.9 }); }));
  });

  // The beam turns, so what we see is its width across the page: long at the sides, a flare when it faces us.
  p.part('beam', () => {
    for (const s of [1, -1]) {
      const c = Math.cos(turn) * s, near = clamp(1 - Math.abs(c)), dir = c < 0 ? -1 : 1, len = 280 * Math.abs(c) ** 0.7;
      if (len < 10) continue;
      const [x, y] = lamp, end = 15 + 20 * near;
      p.wash([[x, y - 3], [x + dir * len, y - end - 2], [x + dir * len, y + end], [x, y + 3]], 'ochre', { smooth: false, strength: 0.75 + 0.5 * near, shift: [0, 0] });
      const open = clamp(len / 110); // short and flat as it comes towards us, so it never pops
      for (const k of [-0.7, 0.05, 0.75]) p.line([x + dir * Math.min(14, len * 0.4), y + k * 3 * open], [x + dir * len * (0.72 + 0.1 * k), y + k * end * 0.72 * open], { tone: 'ochre', w: 0.8, alpha: 0.7 });
    }
  });

  const sea = (name, y, amp, n, dir, tone, w, strength) => p.part(name, () => {
    const top = wave(y, amp, n, dir * t / seconds, x0, x1);
    p.shape([...top, [x1, b.y1 + 12], [x0, b.y1 + 12]], { smooth: false, line: false, wash: 'sky', washing: { strength, loose: 0.3 } });
    p.curve(top, { tone, w });
  });
  sea('far', 122, 1.6, 12, 1, 'soft', 1.1, 0.5);
  p.part('rock', () => {
    const r = [[192, 142], [198, 128], [207, 122], [212, 115], [252, 114], [260, 121], [271, 126], [282, 142]];
    p.shape(r, { smooth: false, wash: 'grey', w: 1.7 }); p.hatch([[244, 116], [252, 115], [260, 122], [271, 127], [280, 142], [246, 142]], { smooth: false, gap: 3.4 });
    p.line([212, 121], [208, 134], { tone: 'graphite', w: 1 }); p.line([227, 122], [222, 137], { tone: 'graphite', w: 1 });
  });
  p.part('tower', () => {
    p.shape([[218, 115], [223, 60], [241, 60], [246, 115]], { smooth: false, w: 1.8, wash: 'ink', washing: { strength: 2.2, loose: 0.3, shift: [0, 0] } });
    for (const [y, h] of [[64, 11], [86, 13]]) { const at = (v) => (v - 60) / 55 * 5; p.shape([[223 - at(y), y], [241 + at(y), y], [241 + at(y + h), y + h], [223 - at(y + h), y + h]], { smooth: false, wash: 'red', washing: { strength: 2.4, loose: 0.3, shift: [0, 0] }, w: 1.2 }); }
    p.hatch([[235, 61], [241, 61], [246, 114], [238, 114]], { smooth: false, gap: 3, tone: '#4a4f5c' });
    p.shape([[228, 115], [228, 107], [232, 104], [236, 107], [236, 115]], { smooth: false, w: 1.3, wash: 'ochre', washing: { strength: 2 } });
    p.box(219, 56, 26, 4, { w: 1.5 });
    p.box(225, 41, 14, 15, { w: 1.5, wash: 'ochre', washing: { strength: 3.4, loose: 0.2, shift: [0, 0] } });
    p.shape([[222, 41], [232, 31], [242, 41]], { smooth: false, w: 1.6, wash: 'red', washing: { strength: 2.4, loose: 0.3, shift: [0, 0] } });
    p.line([232, 31], [232, 26], { w: 1.2 });
  });
  sea('middle', 139, 2.6, 8, 1, 'graphite', 1.4, 0.7);
  p.part('boat', () => p.at(96, 146 + 3 * sway(t, seconds, 2), { rot: 0.09 * sway(t, seconds, 2, 0.2) }, () => {
    p.line([0, -6], [1, -47], { w: 1.6 });
    p.shape([[3, -45], [23, -12], [3, -11]], { smooth: false, w: 1.5, wash: 'ink', washing: { strength: 2.4 } }); p.shape([[-2, -40], [-15, -12], [-2, -11]], { smooth: false, w: 1.5, wash: 'red', washing: { strength: 2 } });
    p.shape([[-25, -6], [27, -6], [18, 8], [-17, 8]], { smooth: false, w: 1.8, wash: '#a8683c', washing: { strength: 2.4 } }); p.line([-21, -1], [23, -1], { tone: 'graphite', w: 1 });
  }));
  sea('near', 156, 3.6, 6, 1, 'ink', 1.8, 1);
  p.part('foam', () => { for (let i = 0; i < 7; i++) { const x = 20 + i * 47 + 6 * sway(t, seconds, 1, i / 7); p.curve([[x, 168 + (i % 2) * 5], [x + 7, 166 + (i % 2) * 5], [x + 14, 168 + (i % 2) * 5]], { tone: 'soft', w: 1.1 }); } });
}
