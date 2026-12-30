import test from 'node:test';
import assert from 'node:assert/strict';
import * as kit from '../skills/inkmation/assets/lib/inkkit.js';
import { HANDS } from '../skills/inkmation/assets/lib/inkhands.js';
import { glyph } from '../skills/inkmation/assets/lib/inkfont.js';
import { motionCheck } from '../skills/inkmation/scripts/motion.mjs';
import { createStage } from '../skills/inkmation/assets/lib/inkstage.js';

const recorder = () => ({ out: [], fill(shapes, tone, o = {}) { this.out.push({ shapes, tone, line: o.line }); }, cut(pts) { this.out.push({ cut: pts }); } });
const run = (fn, frame = 0, opts) => { const s = recorder(), p = new kit.Pen(s, opts); p.begin(frame); fn(p); return s.out; };
const scene = (p) => { p.box(20, 20, 60, 40, { wash: 'ochre', hatch: true }); p.write('Ahoj!', 20, 90); p.person(150, 150, { walk: 0.3, face: 1 }); };
const length = (out) => out.reduce((a, i) => a + (i.line?.length ?? 0), 0);

test('the same frame is the same drawing, and the next tracing is not', () => {
  assert.deepEqual(run(scene, 0), run(scene, 0));
  assert.deepEqual(run(scene, 0), run(scene, 1), 'a tracing is held for two frames');
  assert.notDeepEqual(run(scene, 0), run(scene, 2));
});

test('the boil only moves a line a little', () => {
  const mid = (f) => run((p) => p.line([20, 50], [120, 50]), f)[0].line.pts[40];
  const [a, b] = [mid(0), mid(2)];
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.2);
});

test('a stroke that appears in one part leaves the other parts alone', () => {
  const pic = (extra) => run((p) => { p.part('a', () => { p.line([0, 0], [50, 0]); if (extra) p.line([0, 9], [50, 9]); }); p.part('b', () => p.line([0, 60], [90, 60])); });
  assert.deepEqual(pic(false).at(-1), pic(true).at(-1));
});

test('two parts with one name are not clones', () => {
  const [a, b] = run((p) => { for (let i = 0; i < 2; i++) p.part('x', () => p.line([0, 0], [80, 0])); });
  assert.notDeepEqual(a.line.pts, b.line.pts);
});

test('drawOn starts empty, only ever adds ink, and ends on the plain drawing', () => {
  const at = (u) => run((p) => p.drawOn(u, scene));
  assert.equal(at(0).length, 0);
  let last = 0;
  for (let u = 0.1; u < 1; u += 0.1) { const now = length(at(u)); assert.ok(now >= last, `ink went away at ${u}`); last = now; }
  assert.deepEqual(at(1), run(scene));
  assert.ok(Math.abs(length(at(0.99999)) - length(run(scene))) < 1);
});

test('the pen keeps its width when a drawing is scaled', () => {
  const w = (scale) => run((p) => p.at(50, 50, { scale }, () => p.line([0, 0], [100 / scale, 0], { w: 2 })))[0].line.w;
  assert.equal(w(0.25), w(3));
});

test('a planted foot stays where it is while the body walks over it', () => {
  // The lowest point of the drawing is the planted sole. Follow it through the first half of a step.
  const h = 60, sole = (phase) => { const x = 100 + phase * kit.stride(h); const pts = run((p) => p.person(x, 150, { h, face: 1, walk: phase }), 0, { wobble: 0, boil: 0 }).filter((i) => i.line?.w === 2).map((i) => i.line.pts[0]); return pts[0][0]; };
  const xs = [0.05, 0.15, 0.25, 0.35, 0.45].map(sole);
  assert.ok(Math.max(...xs) - Math.min(...xs) < 0.6, xs.join(' '));
});

test('an elbow hangs below a hand held out, and points outward when the hand hangs', () => {
  const arm = (right) => run((p) => p.person(100, 150, { h: 100, outfit: 'dress', right }), 0, { wobble: 0, boil: 0 }).filter((i) => i.line).map((i) => i.line.pts).find((l) => Math.hypot(l.at(-1)[0] - 100 - right[0] * 100, l.at(-1)[1] - 150 - right[1] * 100) < 0.6 && Math.hypot(l[0][0] - 108.5, l[0][1] - 87) < 0.6);
  for (const hand of [[0.33, -0.6], [0.33, -0.52], [0.3, -0.75]]) { const l = arm(hand), mid = l[l.length >> 1]; assert.ok(mid[1] > (l[0][1] + l.at(-1)[1]) / 2 + 2, `${hand}: elbow at ${mid}`); }
  const l = arm([0.12, -0.46]), mid = l[l.length >> 1]; assert.ok(mid[0] > (l[0][0] + l.at(-1)[0]) / 2 + 2, 'hanging');
});

test('keys: reaches each pose on time, keeps what is left out, holds, and swings a hand round its shoulder', () => {
  const list = [[0, { x: 10, right: [0.085, -0.28] }], [1, { x: 50 }], [2, { x: 50 }], [3, { sit: 1, right: [0.435, -0.63] }, 'out']], at = (t) => kit.keys(t, list);
  assert.equal(at(-1).x, 10); assert.equal(at(1).x, 50); assert.equal(at(1.5).x, 50); assert.equal(at(1).sit, 0, 'starts from rest'); assert.equal(at(9).sit, 1); assert.equal(at(9).x, 50);
  const mid = at(2.3).right; assert.ok(Math.abs(Math.hypot(mid[0] - 0.085, mid[1] + 0.63) - 0.35) < 0.001, 'the arm keeps its length');
});

test('sitting down leaves the feet where they are and lands on the chair', () => {
  const at = (sit) => { let him; run((p) => { him = p.person(100, 150, { h: 100, face: 1, sit }); }); return him; };
  const [up, half, down] = [0, 0.5, 1].map(at);
  for (const him of [half, down]) for (const f of him.feet) assert.ok(Math.abs(f[1] - 150) < 0.01);
  assert.ok(Math.abs(half.feet[1][0] - down.feet[1][0]) < 2);
  assert.ok(down.hip[1] > 123 && down.hip[1] < 131, String(down.hip)); assert.ok(down.hip[0] < up.hip[0] - 10);
});

test('a hand out of reach stops at arm\'s length, and the answer says where', () => {
  let him; run((p) => { him = p.person(100, 150, { h: 100, right: [2, -0.63] }); }); assert.ok(Math.abs(him.right[0] - 144.5) < 1.5, String(him.right));
});

test('animals: a paw on the ground stays put while the body walks over it', () => {
  const paw = (phase) => { let dog; run((p) => { dog = p.animal(100 + phase * kit.pace(30), 150, { h: 30, walk: phase }); }); return dog.feet[0]; };
  const xs = [0.05, 0.2, 0.35, 0.5].map((u) => paw(u)[0]); assert.ok(Math.max(...xs) - Math.min(...xs) < 0.01, xs.join(' '));
  assert.throws(() => run((p) => p.animal(0, 0, { kind: 'cow' })), /no kind called "cow"/);
});

test('stroll: starts and ends standing, never slides a foot that is down, and stops where it was told', () => {
  for (const [from, to] of [[40, 210], [200, 185]]) {
    for (const run of [false, true]) { const o = { from, to, start: 0.5, h: 60, run }, at = (t) => kit.stroll(t, o), end = at(0).end, home = (t) => at(t).feet.map((f) => +(at(t).x + f[0] * 60).toFixed(3));
    assert.equal(at(0).x, from); assert.ok(Math.abs(at(end + 1).x - to) < 1e-9); assert.ok(at(end + 1).feet.every((f) => f[1] === 0)); assert.equal(at(end + 1).going, false);
    for (let t = 0; t < end + 0.2; t += 1 / 24) { const [a, b] = [at(t), at(t + 1 / 24)]; for (const i of [0, 1]) if (a.feet[i][1] === 0 && b.feet[i][1] === 0) assert.ok(Math.abs(home(t)[i] - home(t + 1 / 24)[i]) < 0.01, `foot ${i} slid at ${t}`); } }
  }
});

test('motionCheck names a jump and a thing that pops in, and lets clean movement pass', () => {
  const scene = (x, extra = () => {}) => ({ meta: { seconds: 3, loop: false }, draw: (p, t) => { p.part('box', () => p.line([x(t), 50], [x(t) + 30, 50])); extra(p, t); } });
  assert.deepEqual(motionCheck(scene((t) => 40 + 80 * kit.ease.inOut(kit.span(t, 0.5, 2)))), []);
  const jump = motionCheck(scene((t) => (t < 1 ? 40 : 90))); assert.equal(jump[0].kind, 'jump'); assert.deepEqual(jump[0].what, ['box']); assert.ok(Math.abs(jump[0].t - 1) < 0.1);
  const pop = motionCheck(scene(() => 40, (p, t) => { if (t >= 2) p.part('new', () => p.line([50, 90], [150, 90])); })); assert.equal(pop[0].kind, 'pop'); assert.equal(pop[0].t, 2);
  assert.deepEqual(motionCheck(scene(() => 40, (p, t) => p.drawOn(kit.span(t, 1, 2), () => p.line([50, 90], [150, 90])))), []);
});

test('leap: leaves and lands where it was told, crouches before and after, and clears the higher end', () => {
  for (const to of [[150, 90], [150, 150], [150, 170]]) {
    const at = (t) => kit.leap(t, { from: [60, 150], to, start: 1 }), ys = Array.from({ length: 200 }, (_, i) => at(i / 40));
    assert.deepEqual([at(0).x, at(0).y, at(0).crouch], [60, 150, 0]); const e = at(at(0).end + 0.1); assert.ok(Math.abs(e.x - 150) < 1e-9 && Math.abs(e.y - to[1]) < 1e-9 && Math.abs(e.crouch) < 1e-9);
    assert.ok(Math.min(...ys.map((j) => j.y)) < Math.min(150, to[1]) - 10); assert.ok(ys.some((j) => !j.air && j.x === 60 && j.crouch > 0.8));
  }
});

test('an arm changes its bend smoothly as the hand comes down', () => {
  let last; for (let u = 0; u <= 1; u += 0.02) { const out = run((p) => p.person(100, 150, { h: 100, outfit: 'dress', right: [0.085 + 0.33 * Math.cos(u * 1.6), -0.63 + 0.33 * Math.sin(u * 1.6)] }), 0, { wobble: 0, boil: 0 }).filter((i) => i.line).map((i) => i.line.pts).find((l) => Math.hypot(l[0][0] - 108.5, l[0][1] - 87) < 0.6); const m = out[out.length >> 1]; if (last) assert.ok(Math.hypot(m[0] - last[0], m[1] - last[1]) < 4, `at ${u}`); last = m; }
});

test('a blot hides the line under it', () => { const out = run((p) => p.blot(kit.oval(50, 50, 9, 9))); assert.ok(out[0].cut && out[1].tone === 'ink'); });

test('an open book turns its pages to the reader, and hides them from us', () => {
  const calm = { wobble: 0, boil: 0 };
  // The spine is the line just before the four sides of the label. It is on the far side from the reader.
  const spine = (reader) => run((p) => p.book(100, 100, { size: 34, open: true, reader }), 0, calm).filter((i) => i.line).at(-5).line.pts[0][0];
  assert.ok(spine(1) < 92 && spine(-1) > 108, `${spine(1)} ${spine(-1)}`);
  const red = (o) => run((p) => p.book(100, 100, o), 0, calm).reduce((n, i, k) => (i.tone === 'red' ? k : n), -1);
  for (const o of [{}, { open: true, reader: 1 }, { open: true, reader: 0 }]) assert.ok(red(o) > 3, 'a cover goes on after the pages');
  assert.throws(() => run((p) => p.book(0, 0, { open: true, reader: 'fox' })), /reader is/);
});

test('a page of a book is painted on dark paper and left blank on light', () => {
  const inks = (dark) => run((p) => p.book(100, 100), 0, { dark }).filter((i) => i.tone === 'ink' && !i.line).length;
  assert.equal(inks(false), 0); assert.ok(inks(true) > 0);
});

test('no cap punches a hole: every shape in a stroke winds the same way', () => {
  const area = (s) => s.reduce((a, q, i) => { const r = s[(i + 1) % s.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0);
  for (const to of [[90, 10], [10, 90], [-70, 30], [15, -60]]) { const signs = run((p) => p.line([10, 10], to))[0].shapes.map((s) => Math.sign(area(s))); assert.equal(new Set(signs).size, 1); }
});

test('the letters cover the languages the skill promises, and say so when they do not', () => {
  for (const ch of 'áäčďéíĺľňóôŕšťúýžÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽěřůĚŘŮõöüÕÖÜàèéêñ') assert.ok(glyph(ch).strokes.length > 0, ch);
  assert.throws(() => glyph('ж'), /no letter for "ж"/);
  const plain = glyph('l').strokes.length; assert.equal(glyph('ľ').strokes.length, plain + 1);
  assert.equal(glyph('í').strokes.length, 2, 'the accent replaces the dot');
});

test('a clip that ends holds its last pose and goes on boiling; a loop starts again', () => {
  const play = (loop) => {
    const seen = [], mod = { meta: { seconds: 1, loop, fps: 12 }, draw: (p, t, { frame }) => { seen.push(frame); p.line([0, 0], [50, 0]); } };
    const stage = createStage(mod, { svg: {} }); stage.shoot(0); const drew = Array.from({ length: 36 }, () => stage.step(1 / 12));
    return { seen, after: drew.slice(14, 36).filter(Boolean).length };
  };
  const end = play(false); assert.equal(end.seen.at(-1), 11); assert.ok(end.after >= 10 && end.after <= 12, String(end.after));
  assert.ok(play(true).seen.slice(12).includes(0));
});

test('svg: themeable, titled safely, and still for reduced motion', () => {
  const stage = createStage({ meta: {}, draw: scene }, { svg: { seconds: 2, id: 'x' } }); stage.shoot(0);
  const svg = stage.surface.toString('A "house" <b>');
  assert.match(svg, /var\(--ink-ink,#1b1d22\)/); assert.match(svg, /prefers-reduced-motion/); assert.doesNotMatch(svg, /<b>|NaN|undefined/);
});

test('mistakes in a scene are named', () => {
  assert.throws(() => createStage({ meta: { paper: 'papyrus' }, draw() {} }, { svg: {} }), /No paper called "papyrus"/);
  assert.throws(() => createStage({ meta: {}, draw: (p) => p.line([0, 0], [9, 9], { tone: 'teal' }) }, { svg: {} }).shoot(0), /No ink called "teal"/);
});

test('hands and feet go to points on the page, wherever the person stands or sits', () => {
  for (const sit of [0, 1]) for (const face of [1, -1]) {
    const x = 100 + face * (sit ? 0 : 14), leftAt = [x, 112], rightAt = [x, 118], feetAt = [[100 + face * 8, 148], [100 + face * 9, 142]]; let him;
    run((p) => { him = p.person(100, 150, { h: 80, sit, face, leftAt, rightAt, feetAt }); }, 0, { wobble: 0, boil: 0 });
    const near = (a, b, what) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1, `${what} ${a} not ${b}, sit ${sit}, face ${face}`);
    near(him.left, leftAt, 'left'); near(him.right, rightAt, 'right'); feetAt.forEach((q, i) => near(him.feet[i], q, `foot ${i}`));
  }
});

test('what somebody sits astride goes between their legs', () => {
  const legs = (o) => run((p) => p.person(100, 150, { h: 80, sit: 1, face: 1, ...o }), 0, { wobble: 0, boil: 0 });
  const with_ = legs({ astride: () => {} }).length, out = run((p) => p.person(100, 150, { h: 80, sit: 1, face: 1, astride: () => p.line([90, 130], [130, 130], { tone: 'red' }) }), 0, { wobble: 0, boil: 0 });
  const at = out.findIndex((i) => i.tone === 'red'), low = (l) => l.line && l.line.pts.some((q) => q[1] > 146);
  assert.equal(out.length, with_ + 1); assert.ok(out.slice(0, at).some(low) && out.slice(at).some(low), 'a leg on each side');
});

test('the far arm of somebody walking or running stays behind the body', () => {
  for (let i = 0; i < 30; i++) {
    const a = kit.stroll(i / 24, { from: 40, to: 270, h: 85, run: true }); if (!a.going) continue;
    const order = [], s = recorder(), p = new kit.Pen(s), fill = s.fill.bind(s); s.fill = (...q) => { order.push(p.scope); return fill(...q); };
    p.begin(0); p.person(a.x, 158, { h: 85, face: 1, walk: a });
    const at = (n) => order.findIndex((k) => k.endsWith(n)); assert.ok(at('arm1') < at('body') && at('arm0') > at('body'), `frame ${i}`);
  }
});

test('a runner moves smoothly, and an animal springs off back feet that are still down', () => {
  const meta = { seconds: 2, loop: false }, body = motionCheck({ meta, draw(p, t) { const a = kit.stroll(t, { from: 40, to: 270, h: 85, run: true }); p.person(a.x, 158, { h: 85, face: 1, walk: a }); } }).flatMap((e) => e.what).filter((w) => /body|head/.test(w));
  assert.deepEqual(body, []);
  const o = { from: [60, 150], to: [160, 100], start: 0 }, off = 0.45; let cat;
  for (const t of [0, off - 0.06, off - 0.001]) {
    const j = kit.leap(t, o); run((p) => { cat = p.animal(j.x, j.y, { h: 40, kind: 'cat', jump: j }); });
    const back = [...cat.feet].sort((a, b) => a[0] - b[0]).slice(0, 2); for (const q of back) assert.ok(Math.abs(q[1] - 150) < 3, `back foot at ${q} at ${t}`);
  }
});

test('a hop never changes shape at once', () => {
  let last = kit.hop(0, 1, 10); for (let t = 0.005; t < 1; t += 0.005) { const now = kit.hop(t, 1, 10); assert.ok(Math.abs(now.s - last.s) < 0.012 && Math.abs(now.y - last.y) < 0.6, `at ${t}`); last = now; }
});

test('steps counts every time a foot comes down', () => {
  for (const steps of [2, 3, 5]) {
    let falls = 0, up = [false, false]; const o = { from: 60, to: 60 + 20 * (steps - 1), h: 80, steps };
    for (let t = 0; t < 6; t += 0.005) kit.stroll(t, o).feet.forEach((f, i) => { const now = f[1] < -0.002; if (up[i] && !now) falls++; up[i] = now; });
    assert.equal(falls, steps);
  }
});

test('a hand on its way to a point swings round the shoulder and never folds up', () => {
  for (const face of [1, -1]) for (const arm of ['left', 'right']) {
    let last; for (let u = 0; u <= 1.0001; u += 0.02) {
      let him; const at = [100 + face * 24, 78, u]; run((p) => { him = p.person(100, 150, { h: 80, face, [arm + 'At']: at }); }, 0, { wobble: 0, boil: 0 });
      const q = him[arm], s = [100 + (arm === 'left' ? -1 : 1) * 0.085 * 80, 150 - 0.63 * 80], d = Math.hypot(q[0] - s[0], q[1] - s[1]);
      assert.ok(d > 0.23 * 80, `${arm} is ${d} long at ${u}, face ${face}`); if (last) assert.ok(Math.hypot(q[0] - last[0], q[1] - last[1]) < 3.5); last = q;
      if (u > 0.999) assert.ok(Math.hypot(q[0] - at[0], q[1] - at[1]) < 1 || d > 28.7);
    }
  }
});

test('a heavy load straightens the arm and tips the body away', () => {
  const who = (load) => { let him; const arm = run((p) => { him = p.person(100, 150, { h: 80, face: 1, load }); }, 0, { wobble: 0, boil: 0 }).filter((i) => i.line).map((i) => i.line.pts); return { him, arm }; };
  const light = who([0, 0]), heavy = who([0, 1]); assert.ok(heavy.him.head[0] < light.him.head[0] - 1);
  const line = heavy.arm.find((l) => Math.hypot(l.at(-1)[0] - heavy.him.right[0], l.at(-1)[1] - heavy.him.right[1]) < 0.5), [a, z] = [line[0], line.at(-1)];
  for (const q of line) assert.ok(Math.abs((z[0] - a[0]) * (q[1] - a[1]) - (z[1] - a[1]) * (q[0] - a[0])) / Math.hypot(z[0] - a[0], z[1] - a[1]) < 2, 'the arm bows');
});

test('sitting down never moves a foot', () => {
  for (const face of [0, 1, -1]) { let first; for (let sit = 0; sit <= 1; sit += 0.1) { let him; run((p) => { him = p.person(100, 150, { h: 80, sit, face }); }); first ??= him.feet; him.feet.forEach((f, i) => assert.ok(Math.hypot(f[0] - first[i][0], f[1] - first[i][1]) < 0.5, `foot ${i} at sit ${sit}, face ${face}`)); } }
});

test('something carried stays in both hands from the chest to the ground, clear of the feet', () => {
  for (const face of [1, -1]) for (const size of [[16, 13], [24, 24]]) for (let down = 0; down <= 1.0001; down += 0.1) {
    let him, box; run((p) => { him = p.person(100, 150, { h: 80, face, carry: { size, down, draw: (x, y) => { box = [x, y]; } } }); }, 0, { wobble: 0, boil: 0 });
    const [near, far] = face > 0 ? [him.left, him.right] : [him.right, him.left], miss = (q, a, b) => Math.hypot(q[0] - box[0] - face * a, q[1] - box[1] + b);
    assert.ok(miss(near, -size[0] * 0.4, Math.max(size[1] * 0.5, 9.6)) < 1.2, `near hand off by ${miss(near, -size[0] * 0.4, Math.max(size[1] * 0.5, 9.6))} at ${down}, size ${size}`);
    assert.ok(miss(far, size[0] * 0.25, size[1]) < 1.2, `far hand off by ${miss(far, size[0] * 0.25, size[1])} at ${down}, size ${size}`);
    if (down > 0.999) { assert.equal(box[1], 150); assert.ok((box[0] - 100) * face - size[0] / 2 > 0.15 * 80, 'on the toes'); }
  }
});

test('an eye closes with a lid and a hand opens at its fingers: nothing solid is stretched', () => {
  const calm = { wobble: 0, boil: 0 }, eye = (close) => run((p) => p.eye(50, 50, 10, { close, iris: 'ochre', lid: 'grey' }), 0, calm);
  const ring = (c) => eye(c).filter((i) => i.line).at(-1).line.pts; assert.deepEqual(ring(0), ring(1)); assert.deepEqual(ring(0), ring(0.5));
  const lid = (c) => Math.max(...eye(c).filter((i) => i.line).at(-3).line.pts.map((q) => q[1])); assert.ok(lid(0.2) < lid(0.5) && lid(0.5) < lid(1) && lid(1) < 60.5);
  let tips; const gap = (open) => { run((p) => { tips = p.hand(50, 50, { hold: 'pinch', open }); }, 0, calm); return Math.hypot(tips.finger[0] - tips.thumb[0], tips.finger[1] - tips.thumb[1]); };
  const gaps = Array.from({ length: 21 }, (_, i) => gap(i / 20)); assert.ok(gaps[0] < 1 && gaps[20] > 6);
  gaps.forEach((g, i) => assert.ok(!i || (g >= gaps[i - 1] - 0.05 && g - gaps[i - 1] < 1.3), `the pinch jumps at ${i / 20}`));
});

test('somebody turning to face us does not flick a foot round', () => {
  const toes = (face) => run((p) => p.person(100, 150, { h: 80, face }), 0, { wobble: 0, boil: 0 }).filter((i) => i.line && i.line.pts.every((q) => q[1] > 149)).map((i) => i.line.pts.at(-1)[0]);
  let last = toes(1); for (let f = 0.95; f >= 0; f -= 0.05) { const now = toes(f); now.forEach((x, i) => assert.ok(Math.abs(x - last[i]) < 1.5)); last = now; }
});

test('a step up: there is always a foot down that carries, and both end on top', () => {
  for (const dir of [1, -1]) {
    const o = { from: [100, 150], to: [100 + dir * 32, 130], start: 0.3, h: 80 }; let last;
    for (let t = 0; t < 2.6; t += 1 / 24) {
      const up = kit.climb(t, o), feet = up.pose.feetAt, on = (f) => (Math.abs(f[1] - 150) < 0.01 && Math.abs(f[0] - 100) < 7) || (Math.abs(f[1] - 130) < 0.01 && Math.abs(f[0] - o.to[0]) < 7), down = feet.filter(on);
      assert.ok(down.length, `nobody holds them up at ${t}`);
      assert.ok(down.some((f) => Math.hypot(f[0] - up.pose.hips[0], f[1] - up.pose.hips[1]) <= 0.4 * 80), `the foot that is down is out of reach at ${t}`);
      if (last) assert.ok(Math.hypot(up.pose.hips[0] - last[0], up.pose.hips[1] - last[1]) < 4); last = up.pose.hips;
    }
    const end = kit.climb(9, o); assert.ok(Math.abs(end.x - o.to[0]) < 1e-9 && Math.abs(end.pose.hips[1] - (130 - 0.355 * 80)) < 1e-9);
  }
});

test('an arm can go in front of the face', () => {
  const order = (over, face) => { const seen = [], s = recorder(), p = new kit.Pen(s), fill = s.fill.bind(s); s.fill = (...q) => { seen.push(p.scope); return fill(...q); }; p.begin(0); p.person(100, 150, { h: 80, face, over, right: [0.1, -0.7] }); return seen; };
  for (const face of [1, 0, -1]) { const o = order('right', face); assert.ok(o.at(-1).endsWith('arm1')); assert.equal(o.filter((k) => k.endsWith('arm1')).length, order(undefined, face).filter((k) => k.endsWith('arm1')).length); assert.ok(!order(undefined, face).at(-1).endsWith('arm1')); }
});

test('what a hand holds lies between its back and its fingers, and stays where it was drawn', () => {
  for (const hold of ['grip', 'clasp', 'pinch', 'key', 'flat']) for (const flip of [false, true]) {
    const out = run((p) => p.hand(100, 60, { hold, flip, size: 40, rot: 0.3, around: () => p.line([10, 10], [30, 10], { tone: 'red' }) }), 0, { wobble: 0, boil: 0 }), at = out.findIndex((i) => i.tone === 'red');
    assert.ok(at > 0 && out.slice(0, at).some((i) => i.line) && out.slice(at + 1).some((i) => i.line), hold);
    assert.ok(Math.hypot(out[at].line.pts[0][0] - 10, out[at].line.pts[0][1] - 10) < 1.5);
  }
});

test('an arm runs into the hand in one stroke on both sides, whichever way it is turned', () => {
  const calm = { wobble: 0, boil: 0 };
  for (const hold of ['grip', 'clasp', 'pinch', 'key', 'down', 'flat', 'point']) for (const [flip, rot, end] of [[false, 0, [0, 60]], [true, 0, [200, 60]], [false, 0.5, [20, 10]]]) {
    const lines = run((p) => p.hand(100, 60, { hold, flip, rot, size: 44, arm: [end] }), 0, calm).filter((i) => i.line).map((i) => i.line.pts);
    const through = lines.filter((l) => Math.hypot(l[0][0] - end[0], l[0][1] - end[1]) < 16 && Math.hypot(l.at(-1)[0] - end[0], l.at(-1)[1] - end[1]) > 85);
    assert.equal(through.length, 2, `${hold} ${flip} ${rot}: ${through.length}`);
    for (const l of through) l.forEach((q, i) => { if (i > 1) { const a = l[i - 2], b = l[i - 1], u = [b[0] - a[0], b[1] - a[1]], v = [q[0] - b[0], q[1] - b[1]], n = Math.hypot(...u) * Math.hypot(...v); if (n > 0.5 && Math.hypot(q[0] - 100, q[1] - 60) < 12) assert.ok((u[0] * v[0] + u[1] * v[1]) / n > 0.5, `${hold}: a kink at the wrist`); } });
  }
});

test('a key hold says where the thumb presses, whichever way the hand is turned', () => {
  let at; run((p) => p.hand(100, 90, { hold: 'key', size: 44, flip: true, around: (tips) => { at = tips.thumb; } }), 0, { wobble: 0, boil: 0 });
  assert.ok(Math.abs(at[0] - (100 - 0.74 * 44)) < 1 && Math.abs(at[1] - (90 + 0.15 * 44)) < 1, `${at}`);
});
const still = { wobble: 0, boil: 0 };
test('a hand closes to the thickness of what it holds, with thumb and fingers in front of it', () => {
  for (const [hold, widths] of [['grip', [6, 9, 12, 18]], ['clasp', [26, 32, 38, 44]], ['pack', [35, 40, 46]]]) for (const width of widths) {
    let at; const out = run((p) => p.hand(100, 90, { hold, size: 88, width, around: (tips) => { at = tips; p.line([10, 10], [30, 10], { tone: 'red' }); } }), 0, still);
    assert.ok(Math.abs(at.width - width) <= Math.max(1.8, width * 0.12), `${hold} ${width}: drawn ${at.width}`);
    const mid = (at.held[0][0] + at.held[1][0]) / 2, over = out.slice(out.findIndex((i) => i.tone === 'red') + 1).filter((i) => i.line).flatMap((i) => i.line.pts);
    assert.ok(over.some((q) => q[0] > mid && q[1] > 90) , `${hold} ${width}: fingers come round the far side`);
    assert.ok(over.some((q) => q[1] < 80), `${hold} ${width}: the thumb is in front`);
  }
  assert.throws(() => run((p) => p.hand(0, 0, { hold: 'clasp', size: 50, width: 60 })), /closes round/);
});
test('a hand can be placed by what it holds, whichever way it is turned', () => {
  for (const hold of ['grip', 'clasp', 'pack', 'pinch', 'key', 'flat']) for (const flip of [false, true]) for (const rot of [0, 1.1]) {
    let at; run((p) => p.hand(140, 70, { hold, by: 'held', flip, rot, size: 50, around: (tips) => { at = tips; } }), 0, still);
    const q = at.palm ?? (Array.isArray(at.held[0]) ? [(at.held[0][0] + at.held[1][0]) / 2, (at.held[0][1] + at.held[1][1]) / 2] : at.held);
    assert.ok(Math.hypot(q[0] - 140, q[1] - 70) < 0.1, `${hold} ${flip} ${rot}: ${q}`);
  }
  assert.throws(() => run((p) => p.hand(0, 0, { hold: 'point', by: 'held' })), /holds nothing/);
});
test('a forearm is one straight bone, and the bend is at the wrist', () => {
  const lines = run((p) => p.hand(160, 60, { hold: 'grip', size: 50, arm: [[-20, 190]] }), 0, still).filter((i) => i.line).map((i) => i.line.pts).filter((l) => l[0][0] < 20);
  assert.equal(lines.length, 2);
  for (const l of lines) { const part = l.filter((q) => q[0] < 90), [a, b] = [part[0], part.at(-1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const q of part) assert.ok(Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / d < 1.2); }
});
test('names a hold it does not know', () => {
  assert.throws(() => run((p) => p.hand(0, 0, { hold: 'fist' })), /hold is one of/);
});
