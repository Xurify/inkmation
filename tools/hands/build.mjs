// node tools/hands/build.mjs: pose the hand model, trace it, and write the strokes the kit draws hands from.
// The model is the `generic-hand` of @webxr-input-profiles/assets, MIT, Copyright (c) 2019 Amazon: see model/LICENSE.md.
import fs from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { ap } from './lab.mjs';
import { pad } from './solve.mjs';
import { HOLDS } from './poses.mjs';
import { trace } from './trace.mjs';
const make = (name, step) => {
  const s = typeof step === 'function' ? step() : step;
  const { at, J, ...t } = trace(s, s), more = {};
  if (name === 'pinch') Object.assign(more, { finger: at(pad(J, 8)), thumb: at(pad(J, 3)) });
  if (name === 'key') more.thumb = at(pad(J, 3));
  if (name === 'flat') more.palm = at(ap(J[10], [0.004, -0.02, -0.086]));
  // The middle of what is held, a line along it on the page, and how wide it is there.
  if (s.thing) { const { at: c, dir: d, r, box } = s.thing; more.held = [-0.05, 0.05].map((u) => at(c.map((v, i) => v + d[i] * u))); more.width = +((box ? box[1] : r) * 330).toFixed(2); }
  // The two arm lines always come first, so a hold that opens draws the same strokes in the same order at every step.
  const lines = [...t.wrist.map((i) => t.lines[i]), ...t.lines.filter((_, i) => !t.wrist.includes(i))];
  return { ...t, lines, wrist: [0, 1], ...more };
};
if (!isMainThread) { parentPort.postMessage(workerData.map(([name, i]) => [name, i, make(name, HOLDS[name][i])])); process.exit(); }
const jobs = Object.entries(HOLDS).flatMap(([name, steps]) => steps.map((_, i) => [name, i])), out = {}, HANDS_AT_ONCE = 6;
const done = (await Promise.all(Array.from({ length: HANDS_AT_ONCE }, (_, w) => new Promise((yes, no) => new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % HANDS_AT_ONCE === w) }).on('message', yes).on('error', no))))).flat();
for (const [name, i] of jobs) (out[name] ??= [])[i] = done.find((d) => d[0] === name && d[1] === i)[2];
const flat = JSON.stringify(out).replace(/(\d)\.(\d)0(?=[,\]])/g, '$1.$2').replace(/"(\w+)":/g, '$1:');
fs.writeFileSync(new URL('../../skills/inkmation/assets/lib/inkhands.js', import.meta.url), `// inkhands.js: hands as pen strokes. Made by tools/hands/build.mjs: do not edit by hand.
//
// Each hold is a real hand, posed by its joints and traced where a pen would go. The wrist is at the origin, the
// fingers point right, and a pinch is 22 units away, an open hand 31 long. \`fill\` is the flesh, \`lines\` the strokes, \`wrist\` the two
// strokes the arm runs into, \`front\` the pieces that lie over whatever is held. More than one entry is a hold that opens.
//
// Traced from the generic-hand model of @webxr-input-profiles/assets. MIT License, Copyright (c) 2019 Amazon.
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

export const HANDS = ${flat};
`);
for (const [k, s] of Object.entries(out)) console.log(k, s.length, s.map((t) => `${t.lines.length}+${t.front.map((f) => f.lines.length)}`).join(' '), JSON.stringify({ width: s.map((q) => q.width), held: s[0].held, palm: s[0].palm, finger: s.map((q) => q.finger), thumb: s.map((q) => q.thumb), wrist: s[0].wrist.map((i) => s[0].lines[i][0]) }));
