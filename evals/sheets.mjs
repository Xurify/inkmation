#!/usr/bin/env node
// Turn finished runs into things to judge: node evals/sheets.mjs <folder> [briefs.json]
// For each scene: a sheet of 12 poses in order, named by number only, and a line of facts. key.json says which is which.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url)), dir = path.resolve(process.argv[2] ?? '.');
const { createCanvas } = createRequire(path.join(here, '../skills/inkmation/package.json'))('@napi-rs/canvas');
const { motionCheck, say } = await import(pathToFileURL(path.join(here, '../skills/inkmation/scripts/motion.mjs')).href);
const briefs = Object.values(JSON.parse(fs.readFileSync(process.argv[3] ?? path.join(here, 'briefs.json'), 'utf8'))).flat();
const runs = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'TASK.md'))).sort();
const out = path.join(dir, 'review'), key = {}, rows = [];
fs.mkdirSync(out, { recursive: true });
let n = 0;
for (const run of runs) for (const b of briefs) {
  const file = path.join(dir, run, `${b.id}.js`);
  if (!fs.existsSync(file)) { if (fs.readFileSync(path.join(dir, run, 'TASK.md'), 'utf8').includes(`${b.id}.js`)) rows.push({ id: b.id, facts: 'MISSING' }); continue; }
  n++; key[n] = `${run}/${b.id}`;
  try {
    // The run's own copy of the kit, so a round is always judged with the kit it was drawn with.
    const { createStage } = await import(pathToFileURL(path.join(dir, run, 'skill/assets/lib/inkstage.js')).href);
    const mod = await import(pathToFileURL(file).href), W = 480, H = 270, make = createCanvas;
    const canvas = createCanvas(W, H), stage = createStage(mod, { canvas, make }), ctx = canvas.getContext('2d');
    const empty = createCanvas(W, H), blank = createStage({ meta: mod.meta, draw() {} }, { canvas: empty, make }); blank.shoot(0);
    const px = (c) => c.getContext('2d').getImageData(0, 0, W, H).data, far = (a, z) => { let s = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - z[i]) + Math.abs(a[i + 1] - z[i + 1]) + Math.abs(a[i + 2] - z[i + 2]) > 60) s++; return (s * 400) / a.length; };
    const paper = px(empty), move = [], poses = [], cols = 4, count = 12; let last;
    // Compare each frame with the one a whole boil earlier: what is left is real movement.
    const past = [], cycle = stage.pen.hold * stage.pen.cycle;
    for (let f = 0; f < stage.frames; f++) {
      stage.shoot(f); const now = px(canvas); last = now; past.push(now); if (past.length > cycle + 1) past.shift();
      move.push(past.length > cycle ? far(past[0], now) : 0);
      const at = poses.length; if (at < count && f === Math.round((at * (stage.frames - 1)) / (count - 1))) { const c = createCanvas(W, H); c.getContext('2d').drawImage(canvas, 0, 0); poses.push(c); }
    }
    const sheet = createCanvas(cols * (W + 8), 3 * (H + 8)), x = sheet.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, sheet.width, sheet.height);
    poses.forEach((c, i) => x.drawImage(c, (i % cols) * (W + 8), Math.floor(i / cols) * (H + 8)));
    fs.writeFileSync(path.join(out, `${n}.png`), sheet.toBuffer('image/png'));
    const still = move.filter((m) => m < 0.4).length / move.length;
    rows.push({ id: b.id, facts: `${stage.frames / stage.meta.fps}s  blank paper ${Math.round(100 - far(paper, last))}%  still ${Math.round(still * 100)}% of the time  movement ${move.map((m) => Math.min(9, Math.round(m))).join('')}  lines ${fs.readFileSync(file, 'utf8').split('\n').length}${motionCheck(mod).slice(0, 5).map((e) => `\n            ${say(e)}`).join('')}` });
  } catch (e) { rows.push({ id: b.id, facts: `BROKEN: ${e.message}` }); }
}
fs.writeFileSync(path.join(out, 'key.json'), JSON.stringify(key, null, 1));
fs.writeFileSync(path.join(out, 'facts.txt'), rows.map((r) => `${r.id.padEnd(9)} ${r.facts}`).join('\n'));
fs.writeFileSync(path.join(out, 'questions.md'), Object.entries(key).map(([i, k]) => { const b = briefs.find((q) => k.endsWith(`/${q.id}`)); return `${i}. "${b.text}" ${b.ask.join(' ')}`; }).join('\n'));
console.log(rows.map((r) => `${r.id.padEnd(9)} ${r.facts}`).join('\n'));
