// Two hands close up: one tips a jug by its handle, one holds the glass. The hands are placed by what they hold.
import { ease, span, lerp } from '../lib/inkkit.js';
export const meta = { seconds: 5, loop: false, paper: 'white', still: 2.7 };
const turn = ([x, y], a, [cx, cy]) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)];
export function draw(p, t) {
  const size = 56, tip = ease.inOut(span(t, 0.5, 1.7)) - ease.inOut(span(t, 3.9, 4.8)) * 0.85, a = lerp(0.02, -0.72, tip);
  const grab = [lerp(226, 184, tip), lerp(78, 50, tip)], fill = span(t, 1.75, 4.05);
  p.line([6, 158], [314, 157], { tone: 'graphite', w: 1 });
  // The glass: the left hand round it, the arm from the bottom corner.
  p.hand(84, 118, { size, hold: 'clasp', by: 'held', width: 22, name: 'left', rot: -0.02, arm: [[-30, 150]], around: ({ width: w }) => {
    const L = 84 - w / 2, R = 84 + w / 2, top = 90, bot = 152, lev = lerp(149, 108, fill);
    p.shape([[L, top], [L + 1.5, bot], [L + w / 2, bot + 2.5], [R - 1.5, bot], [R, top]], { line: false, smooth: false });
    if (fill > 0) p.part('water', () => p.wash([[L + 1, lev], [L + 2, bot - 1], [L + w / 2, bot + 1], [R - 2, bot - 1], [R - 1, lev]], 'sky', { strength: 2.2, smooth: false, shift: [0, 0], loose: 0.15 }));
    p.line([L, top], [L + 1.5, bot], { w: 1.15 }); p.line([R, top], [R - 1.5, bot], { w: 1.15 });
    p.curve([[L + 1.5, bot], [L + w / 2, bot + 3], [R - 1.5, bot]], { w: 1.15 });
    p.loop(84, top, w / 2, 2.6, { paper: false, w: 0.9 });
    if (fill > 0) p.part('level', () => p.loop(84, lev, w / 2 - 1, 2.2, { paper: false, w: 0.7, tone: 'graphite' }));
  } });
  // The jug: its handle is what the right hand is closed round, and the body starts beyond the knuckles.
  const at = (q) => turn(q, a, grab), lip = at([-74, -37]);
  if (t > 1.6 && t < 4.15) { const from = span(t, 3.95, 4.12), to = ease.in(span(t, 1.62, 1.85)); p.part('pour', () => p.curve((() => { const end = lerp(149, 108, fill), n = 9; return Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [lerp(lip[0] + 1, 84, 1 - (1 - u) ** 2.1), lerp(lip[1], end, u ** 1.5)]; }); })(), { tone: 'sky', w: 3.4, from, to, taper: 0.1 })); }
  p.hand(...grab, { size, hold: 'grip', by: 'held', width: 6.6, name: 'right', flip: true, rot: a + 0.18, arm: [[352, lerp(150, 100, tip)]], around: () => {
    const body = [[-75, -38], [-66, -31], [-60, -20], [-64, -6], [-71, 10], [-72, 28], [-64, 42], [-46, 45], [-29, 42], [-22, 28], [-24, 10], [-32, -6], [-37, -20], [-36, -38]].map(at);
    const out = [[-42, -27], [-20, -31], [-6, -29], [1, -20], [2, 0], [0, 16], [-8, 27], [-30, 31]].map(at), inn = [[-42, -20], [-20, -25], [-9, -23], [-4.5, -16], [-4, 0], [-6, 13], [-12, 21], [-30, 23]].map(at);
    p.shape([...out, ...inn.reverse()], { wash: 'ochre', washing: { strength: 1.6 } });
    p.shape(body, { wash: 'ochre', washing: { strength: 1.6 } });
    p.curve([[-75, -38], [-56, -34], [-36, -38]].map(at), { w: 0.9 }); p.curve([[-69, 6], [-48, 10], [-26, 5]].map(at), { w: 0.8, tone: 'graphite' });
  } });
}
