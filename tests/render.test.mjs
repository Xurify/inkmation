import test, { after, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const skill = fileURLToPath(new URL('../skills/inkmation/', import.meta.url)), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ink-'));
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const run = (...args) => new Promise((res) => execFile(process.execPath, [path.join(skill, 'scripts/render.mjs'), ...args], { cwd: dir }, (e, out, err) => res({ code: e ? e.code : 0, text: out + err })));
const write = (name, src) => { const f = path.join(dir, name); fs.writeFileSync(f, src); return f; };
const png = (f) => { const b = fs.readFileSync(path.join(dir, f)); assert.equal(b.toString('latin1', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const scene = (n) => path.join(skill, 'assets/scenes', `${n}.js`);

describe('command line', { concurrency: 4 }, () => {
  for (const n of ['starter', 'from-work', 'title', 'cat-window', 'lighthouse']) test(`${n} draws, on a tall page too`, async () => {
    const r = await run(scene(n), '--still', '1', '--size', '270x480', '--out', n); assert.equal(r.code, 0, r.text); assert.deepEqual(png(`${n}.png`), [270, 480]);
  });
  for (const n of ['cat-window', 'lighthouse']) test(`${n} loops`, async () => { const r = await run(scene(n), '--loopcheck'); assert.equal(r.code, 0, r.text); });
  test('loopcheck catches a jump', async () => {
    const f = write('jump.mjs', 'export const meta={seconds:2};export function draw(p,t){p.blot([[20+t*60,50],[60+t*60,50],[60+t*60,120],[20+t*60,120]])}');
    const r = await run(f, '--loopcheck'); assert.equal(r.code, 2); assert.match(r.text, /JUMPS/);
  });
  test('crop is drawn larger, not blown up', async () => { const r = await run(scene('starter'), '--still', '4', '--crop', '100,60,40,20', '--out', 'crop'); assert.equal(r.code, 0, r.text); assert.deepEqual(png('crop.png'), [640, 320]); });
  test('blind sheets carry no names', async () => { const r = await run(scene('starter'), scene('title'), '--blind', '--out', 'b'); assert.equal(r.code, 0, r.text); png('b.png'); });
  test('mistakes stop it and are named', async () => {
    for (const [args, says] of [[['nope.js', '--still', '1'], /No such scene/], [[scene('starter'), '--sill', '1'], /sill/], [[scene('starter'), '--still', 'x'], /needs a number/], [[scene('starter'), '--still', '1', '--size', 'huge'], /Unknown --size/], [[scene('starter')], /Say what to make/]]) { const r = await run(...args); assert.notEqual(r.code, 0); assert.match(r.text, says); }
  });
});
