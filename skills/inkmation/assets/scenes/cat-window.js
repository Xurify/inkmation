// "A ginger cat asleep on a windowsill while rain runs down the glass, as a 6 second loop."
export const meta = { seconds: 6, paper: 'cream', still: 1.5, alt: 'A ginger cat asleep on a windowsill while it rains outside' };

const GLASS = [[84, 14], [236, 14], [236, 132], [84, 132]];

function cat(p, t, { sway, clamp, oval, span }) {
  const breath = 1 + 0.028 * sway(t, 6, 2), twitch = 5 * Math.max(...[2.5, 2.85].map((a) => Math.sin(Math.PI * span(t, a, a + 0.35)) ** 2));
  // The tail hangs over the edge of the sill, and only its tip moves.
  p.part('tail', () => {
    const tip = 5 * sway(t, 6, 1);
    const c = [[113, 138], [101, 142], [97, 151], [99, 161], [96 + tip * 0.5, 169], [90 + tip, 171]];
    const thick = [6, 5.5, 5, 4.6, 3.6, 1.6], a = [], b = [];
    c.forEach(([x, y], i) => { const [q, r] = [c[Math.max(0, i - 1)], c[Math.min(5, i + 1)]], d = Math.hypot(r[0] - q[0], r[1] - q[1]); const nx = -(r[1] - q[1]) / d, ny = (r[0] - q[0]) / d; a.push([x + nx * thick[i], y + ny * thick[i]]); b.push([x - nx * thick[i], y - ny * thick[i]]); });
    p.shape([...a, ...b.reverse()], { wash: '#d9813a', washing: { strength: 1.5, loose: 0.5 }, w: 1.8 });
    for (const [x, y] of [[98, 152], [98.5, 160]]) p.line([x - 4, y], [x + 4, y - 1], { tone: '#8a4a1c', w: 1.8 });
  });
  p.squash(150, 142, breath, () => p.part('body', () => {
    p.shape([[106, 141], [103, 126], [111, 111], [128, 101], [149, 98], [169, 103], [184, 114], [191, 128], [190, 141], [150, 143]], { wash: '#d9813a', washing: { strength: 1.5 }, w: 2 });
    // The haunch is what makes a lump into an animal lying down.
    p.curve([[136, 140], [126, 134], [124, 122], [133, 113], [146, 114]], { w: 1.5 });
    for (const [x, y, d] of [[121, 106, 9], [131, 101.5, 11], [142, 99.5, 12], [154, 100, 11], [165, 103, 9]]) p.curve([[x, y], [x + 2.5, y + d * 0.5], [x + 1.5, y + d]], { tone: '#8a4a1c', w: 2 });
  }));
  p.part('head', () => p.at(0, 1.2 * (1 - breath) * 10, {}, () => {
    p.shape([[173, 125], [174, 114], [172, 101], [183, 108], [195, 108], [207 + twitch, 101 + twitch * 0.3], [207, 114], [209, 125], [204, 136], [191, 140], [178, 136]], { wash: '#d9813a', washing: { strength: 1.5, loose: 0.6 }, w: 1.9 });
    p.curve([[176, 107], [178, 112], [182, 111]], { tone: 'rose', w: 1.4 }); p.curve([[204 + twitch * 0.6, 107], [201, 112], [198, 111]], { tone: 'rose', w: 1.4 });
    for (const x of [187, 191, 195]) p.line([x, 109], [x + 0.2, 114], { tone: '#8a4a1c', w: 1.7 });
    p.curve([[179, 122], [182, 124.5], [186, 123]], { w: 1.5 }); p.curve([[196, 123], [200, 124.5], [203, 122]], { w: 1.5 });
    p.blot([[189, 127], [193, 127], [191, 129.4]], { tone: '#b5524a', wobble: 0.3 });
    p.curve([[186.5, 131.5], [189, 132.5], [191, 130], [193, 132.5], [195.5, 131.5]], { w: 1.1 });
    for (const [s, a, b] of [[-1, 127, 125], [-1, 130, 131], [1, 127, 125], [1, 130, 131]]) p.line([191 + s * 12, a], [191 + s * 26, b], { tone: 'graphite', w: 0.7 });
  }));
  p.part('paws', () => { for (const x of [170, 184]) { p.shape(oval(x, 141, 8, 4.4), { wash: '#e9b27a', washing: { loose: 0.3, shift: [0.4, 0.4] }, w: 1.6 }); p.line([x + 2, 139.5], [x + 2.4, 143], { w: 0.8 }); p.line([x + 5, 139.5], [x + 5.2, 142.4], { w: 0.8 }); } });
}

export function draw(p, t, { kit, frame }) {
  const { cloud, oval, hash, rng } = kit;

  p.part('outside', () => {
    p.wash(GLASS, 'sky', { smooth: false, strength: 1.1, loose: 0.4 });
    p.shape([[90, 98], [90, 66], [112, 46], [135, 66], [135, 98]], { smooth: false, tone: 'soft', w: 1.1, paper: false, wash: 'grey' });
    p.box(105, 74, 13, 13, { tone: 'soft', w: 1, wash: 'ochre', washing: { strength: 2.4, shift: [0, 0], loose: 0.3 } });
    for (const x of [197, 203]) p.line([x, 64], [x + (x < 200 ? -1 : 1), 101], { tone: 'graphite', w: 1.3 }); p.shape(cloud(200, 49, 23, 20, 9), { tone: 'graphite', w: 1.2, wash: '#5f8a4a', washing: { strength: 1.2 } }); for (const [x, y] of [[190, 44], [203, 38], [210, 50], [196, 55]]) p.curve([[x - 3, y], [x, y + 2.4], [x + 3, y]], { tone: 'graphite', w: 0.9 });
    p.curve([[85, 99], [120, 95], [170, 100], [235, 96]], { tone: 'soft', w: 1.2 });
    p.wash([[85, 99], [130, 96], [180, 99], [235, 96], [235, 131], [85, 131]], 'sage', { smooth: false, loose: 0.6 });
  });

  // Rain far off: short strokes in new places on every drawing, the way an animator scatters them.
  p.part('rain', () => {
    const r = rng(hash(`rain${Math.floor(frame / 2) % 12}`));
    for (let i = 0; i < 26; i++) { const x = 89 + r() * 140, y = 18 + r() * 96, l = 6 + r() * 7; p.line([x, y], [x - l * 0.16, y + l], { tone: 'graphite', w: 0.75, alpha: 0.65 }); }
  });
  // Drops on the glass: each one sits, then runs, and leaves its track. Every run divides the loop.
  p.part('drops', () => [[97, 0.1, 30], [124, 0.62, 22], [147, 0.35, 34], [174, 0.85, 24], [222, 0.2, 28], [229, 0.7, 48]].forEach(([x, off, top], i) => p.part(`drop${i}`, () => {
    const u = (t / 3 + off) % 1, run = kit.ease.in(kit.span(u, 0.35, 1)), y = top + run * 82, wob = (v) => x + 1.6 * Math.sin(v * 0.22 + i);
    if (u > 0.95) return;
    if (run > 0.03) p.curve([0, 0.33, 0.66, 1].map((k) => { const v = kit.lerp(Math.max(top, y - 34), y - 3, k); return [wob(v), v]; }), { tone: '#5f87a8', w: 0.8, alpha: 0.7 });
    p.shape([[wob(y), y - 4], [wob(y) + 2, y], [wob(y), y + 2.3], [wob(y) - 2, y]], { w: 0.9, tone: '#3f647f', wash: 'sky', washing: { shift: [0, 0], loose: 0.2 } });
  })));

  p.part('frame', () => {
    for (const [x, y, w, h] of [[157, 14, 6, 118], [84, 60, 152, 5]]) p.box(x, y, w, h, { w: 1.3 });
    p.shape([[76, 7], [244, 7], [244, 134], [236, 134], [236, 14], [84, 14], [84, 134], [76, 134]], { smooth: false, paper: false, w: 1.7, wash: 'ochre', washing: { strength: 0.7, loose: 0.4 } });
  });
  for (const s of [-1, 1]) p.part(`curtain${s}`, () => p.at(160, 0, { flip: s > 0 }, () => {
    const c = [[-128, 5], [-70, 5], [-73, 40], [-84, 78], [-98, 96], [-94, 138], [-126, 139], [-124, 96], [-129, 50]];
    p.shape(c, { smooth: false, line: false, wash: '#b0503f', washing: { strength: 1.4 } });
    p.curve([[-70, 6], [-73, 40], [-84, 78], [-98, 96]], { w: 1.7 }); p.curve([[-98, 97], [-93, 116], [-93, 139]], { w: 1.7 }); p.curve([[-128, 6], [-129, 50], [-124, 97], [-127, 139]], { w: 1.7 });
    p.curve([[-125, 96], [-111, 99], [-97, 95]], { w: 2.6, tone: 'ochre' });
    for (const [a, b] of [[-116, -115], [-101, -108], [-86, -103]]) p.curve([[a, 10], [a - 1, 50], [b, 92]], { tone: 'graphite', w: 0.9 });
    for (const x of [-117, -108, -101]) p.line([x + 2, 101], [x, 134], { tone: 'graphite', w: 0.9 });
  }));
  p.part('sill', () => {
    p.box(22, 138, 276, 11, { w: 1.8, wash: 'ochre', washing: { strength: 0.9 } });
  });
  p.part('plant', () => {
    for (const [dx, dy] of [[-14, -20], [14, -21], [-6, -31], [6, -34]]) p.shape([[232, 121], [231 + dx * 0.55 - 3.5, 121 + dy * 0.55], [232 + dx, 121 + dy], [233 + dx * 0.55 + 3.5, 121 + dy * 0.5]], { wash: '#5f8a4a', washing: { strength: 1.6, loose: 0.3, shift: [0.4, 0.4] }, w: 1.3 });
    p.shape([[219, 120], [245, 120], [241, 140], [223, 140]], { smooth: false, wash: '#c0633f', washing: { strength: 1.3 }, w: 1.7 });
    p.box(217, 116, 30, 6, { wash: '#c0633f', washing: { strength: 1.3 }, w: 1.6 });
  });
  cat(p, t, kit);
}
