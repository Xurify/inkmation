#!/usr/bin/env node
// Pairs for an examiner who must not know which skill drew what: node evals/blind.mjs <out> <folder A> [folder B]
// Each scene in both folders becomes <out>/<scene>/1.png and 2.png: 24 poses in order, sides shuffled. The key is kept beside <out>, not in it.
// With one folder, each scene is just <out>/<scene>/1.png.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [out, ...dirs] = process.argv.slice(2).map((d) => path.resolve(d)), render = path.join(path.dirname(fileURLToPath(import.meta.url)), '../skills/inkmation/scripts/render.mjs');
const scenes = (dir) => Object.fromEntries(fs.readdirSync(dir).filter((r) => fs.existsSync(path.join(dir, r, 'TASK.md'))).flatMap((r) => fs.readdirSync(path.join(dir, r)).filter((f) => /^[\w-]+\.js$/.test(f)).map((f) => [f.slice(0, -3), path.join(dir, r, f)])));
const [a, b = a] = dirs.map(scenes), alone = a === b, key = {};
for (const id of Object.keys(a).filter((s) => b[s])) {
  const flip = !alone && crypto.randomInt(2) === 1; key[id] = flip ? { 1: 'B', 2: 'A' } : { 1: 'A', 2: 'B' };
  for (const n of alone ? [1] : [1, 2]) {
    const file = (key[id][n] === 'A' ? a : b)[id], own = path.join(path.dirname(file), 'skill/scripts/render.mjs');
    const r = spawnSync(process.execPath, [fs.existsSync(own) ? own : render, file, '--sheet', '24', '--out', path.join(out, id, String(n))], { encoding: 'utf8', timeout: 60000 });
    if (r.status) console.error(id, n, r.stderr); else fs.renameSync(path.join(out, id, `${n}-sheet.png`), path.join(out, id, `${n}.png`));
  }
}
fs.writeFileSync(`${out}-key.json`, JSON.stringify(key, null, 1)); console.log(Object.keys(key).join(' '));
