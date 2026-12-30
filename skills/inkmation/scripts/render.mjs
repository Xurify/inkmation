#!/usr/bin/env node
// Render an ink scene with no browser: stills, sheets, SVG, MP4, WebP and GIF.
//
//   node render.mjs scene.js --still 1.5            one frame (or `end`), as PNG
//   node render.mjs scene.js --still 1.5 --crop x,y,w,h   only that box, in page units, drawn 4x (--zoom 8 for more)
//   node render.mjs scene.js --still 1.5 --over photo.jpg  with a picture laid faintly on top, to compare
//   node render.mjs scene.js --sheet 6              that many poses across the clip, on one image
//   node render.mjs a.js b.js c.js --blind          every scene on one sheet, numbered and unnamed, for a reviewer
//   node render.mjs scene.js --mp4 --webp --gif     the clip (needs ffmpeg)
//   node render.mjs scene.js --svg 3 [--drawn 2]    one frame as SVG; --drawn makes it draw itself in that many seconds
//   node render.mjs scene.js --loopcheck            does the last frame lead into the first?
//   node render.mjs scene.js --motioncheck          does anything jump, or pop in or out?
//   node render.mjs scene.js --still 1.5 --watch    draw it again on every save
//
//   --out path/name   --size hd|fullhd|4k|square|post|reel|1280x720   --width 640 (webp, gif)
//   --paper night     --clear (no paper: PNG, WebP and SVG)           --seconds 6   --fps 12

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createStage } from '../assets/lib/inkstage.js';
import { motionCheck, say } from './motion.mjs';

const SIZES = { small: [640, 360], hd: [1280, 720], fullhd: [1920, 1080], '4k': [3840, 2160], square: [1080, 1080], post: [1080, 1350], reel: [1080, 1920] };
const str = { type: 'string' }, bool = { type: 'boolean' };
const fail = (m) => { console.error(m); process.exit(1); };
let args;
try {
  args = parseArgs({ allowPositionals: true, options: { still: str, crop: str, zoom: str, over: str, sheet: str, blind: bool, mp4: bool, webp: bool, gif: bool, svg: str, drawn: str, loopcheck: bool, motioncheck: bool, watch: bool, out: str, size: str, width: str, paper: str, clear: bool, seconds: str, fps: str, help: bool } });
} catch (e) { fail(e.message); }
const { values: o, positionals: files } = args;
if (o.help || !files.length) {
  const src = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1);
  console.log(src.slice(0, src.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(o.help ? 0 : 1);
}
const canvasLib = await import('@napi-rs/canvas').catch(() => fail(`The canvas package is missing. Run once: npm install --prefix "${path.resolve(fileURLToPath(import.meta.url), '../..')}"`));
const make = (w, h) => canvasLib.createCanvas(w, h);

const number = (name, text) => { const n = Number(text); if (!Number.isFinite(n)) fail(`--${name} needs a number, not "${text}".`); return n; };
const overrides = {};
if (o.paper) overrides.paper = o.paper;
for (const k of ['seconds', 'fps']) if (o[k]) overrides[k] = number(k, o[k]);
const sizeOf = (meta) => {
  if (!o.size) return meta?.size ?? [1280, 720];
  const s = SIZES[o.size] ?? o.size.split('x').map(Number);
  if (s.length !== 2 || !s.every((n) => n > 0)) fail(`Unknown --size ${o.size}. Use ${Object.keys(SIZES).join(', ')} or 1280x720.`);
  return s;
};
const load = (file, fresh) => { if (!fs.existsSync(file)) fail(`No such scene: ${file}`); return import(pathToFileURL(path.resolve(file)).href + (fresh ? `?v=${Date.now()}` : '')); };
const open = (mod, size = sizeOf(mod.meta)) => { const canvas = make(...size); return { canvas, stage: createStage(mod, { canvas, make, clear: o.clear, overrides }) }; };
const base = o.out ?? path.join('out', path.basename(files[0], path.extname(files[0])));
const save = (name, data) => { fs.mkdirSync(path.dirname(name), { recursive: true }); fs.writeFileSync(name, data); console.log(`${name}  ${Math.round(data.length / 1024)} KB`); };

// ---- several scenes, or several poses, on one image
function sheet(cells, numbered) {
  const cols = Math.min(cells.length, cells.length > 4 ? 3 : 2), [w, h] = [cells[0].width, cells[0].height], gap = 16, cap = numbered ? 40 : 0;
  const out = make(cols * (w + gap) + gap, Math.ceil(cells.length / cols) * (h + gap + cap) + gap), x = out.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, out.width, out.height);
  cells.forEach((c, i) => {
    const px = gap + (i % cols) * (w + gap), py = gap + Math.floor(i / cols) * (h + gap + cap); x.drawImage(c, px, py);
    if (numbered) { x.fillStyle = '#222'; x.font = 'bold 26px sans-serif'; x.fillText(String(i + 1), px + 4, py + h + 30); }
  });
  return out.toBuffer('image/png');
}

if (o.blind) {
  // A scene says which moment tells its story with meta.still. No names, on the sheet or in the file.
  const cells = [];
  for (const f of files) { const { canvas, stage } = open(await load(f), [560, 315]); stage.at(stage.meta.still ?? stage.meta.seconds * 0.6); cells.push(canvas); }
  save(`${o.out ?? path.join('out', 'blind')}.png`, sheet(cells, true));
  process.exit(0);
}
if (files.length > 1) fail('More than one scene only works with --blind.');

async function still(fresh) {
  const mod = await load(files[0], fresh), began = performance.now();
  const crop = o.crop?.split(',').map(Number);
  if (crop && (crop.length !== 4 || crop.some(Number.isNaN))) fail('--crop needs x,y,w,h in page units.');
  const [w, h] = sizeOf(mod.meta), z = crop ? number('zoom', o.zoom ?? 4) : 1;
  const { canvas, stage } = open(mod, [w * z, h * z]);
  if (o.still === 'end') stage.shoot(stage.frames - 1); else stage.at(number('still', o.still));
  let out = canvas;
  if (o.over) { const img = await canvasLib.loadImage(o.over), x = canvas.getContext('2d'), k = Math.min(canvas.width / img.width, canvas.height / img.height); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 0.4; x.drawImage(img, (canvas.width - img.width * k) / 2, (canvas.height - img.height * k) / 2, img.width * k, img.height * k); }
  if (crop) { const { k, ox, oy } = stage.surface, [cx, cy, cw, ch] = crop; out = make(Math.round(cw * k), Math.round(ch * k)); out.getContext('2d').drawImage(canvas, -(cx * k + ox), -(cy * k + oy)); }
  save(`${base}.png`, out.toBuffer('image/png')); console.log(`drawn in ${Math.round(performance.now() - began)} ms`);
}
if (o.still) {
  await still();
  if (o.watch) {
    let timer; console.log('watching');
    fs.watch(path.dirname(path.resolve(files[0])), () => { clearTimeout(timer); timer = setTimeout(() => still(true).catch((e) => console.error(e.message)), 60); });
    await new Promise(() => {});
  }
}

const mod = await load(files[0]);
if (o.sheet) {
  const n = number('sheet', o.sheet), [w, h] = sizeOf(mod.meta), k = 560 / Math.max(w, h), cells = [];
  for (let i = 0; i < n; i++) { const { canvas, stage } = open(mod, [Math.round(w * k), Math.round(h * k)]); stage.shoot(Math.floor(i * stage.frames / n)); cells.push(canvas); }
  save(`${base}-sheet.png`, sheet(cells));
}
if (o.svg) {
  const stage = createStage(mod, { svg: { seconds: o.drawn ? number('drawn', o.drawn) : 0, id: path.basename(base).replace(/[^a-z0-9]/gi, '') || 'ink' }, clear: o.clear, overrides });
  stage.at(number('svg', o.svg)); save(`${base}.svg`, Buffer.from(stage.surface.toString(mod.meta?.alt)));
}
if (o.loopcheck) {
  const { canvas, stage } = open(mod, [480, 270]), grab = (f) => { stage.shoot(f); return canvas.getContext('2d').getImageData(0, 0, 480, 270).data; };
  const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]); return s / (a.length / 4); };
  const first = grab(0); let prev = first; const steps = [];
  for (let f = 1; f < stage.frames; f++) { const now = grab(f); steps.push(diff(prev, now)); prev = now; }
  const wrap = diff(prev, first), big = [...steps].sort((a, b) => a - b)[Math.floor(steps.length * 0.95)] ?? 0;
  console.log(`last to first ${wrap.toFixed(2)}, a big ordinary step ${big.toFixed(2)}: ${wrap <= big * 1.35 ? 'the loop closes' : 'THE LOOP JUMPS'}`);
  // A thing that pops in halfway does not break the loop, but it is worth a look.
  const most = Math.max(...steps), when = steps.indexOf(most) + 1;
  if (most > big * 1.5) console.log(`something changes suddenly at ${(when / stage.meta.fps).toFixed(2)} s: look at that frame`);
  if (wrap > big * 1.35) process.exitCode = 2;
}

if (o.motioncheck) {
  const found = motionCheck(mod, overrides);
  console.log(found.length ? `Look at these moments. A kick or a landing may be sharp on purpose; a limb that flips or a thing that pops in is a fault.\n${found.slice(0, 12).map(say).join('\n')}${found.length > 12 ? `\nand ${found.length - 12} more` : ''}` : 'nothing jumps or pops');
}

// ---- clips
const clips = ['mp4', 'webp', 'gif'].filter((k) => o[k]);
if (clips.length) {
  fs.mkdirSync(path.dirname(base), { recursive: true });
  const { canvas, stage } = open(mod), { width: W, height: H } = canvas, shots = [], began = performance.now();
  for (let f = 0; f < stage.frames; f++) { stage.shoot(f); shots.push(Buffer.from(canvas.getContext('2d').getImageData(0, 0, W, H).data)); }
  console.log(`${stage.frames} drawings in ${((performance.now() - began) / 1000).toFixed(1)} s`);
  const width = o.width ? number('width', o.width) : Math.min(W, 800), small = `scale=${width}:-2:flags=lanczos`;
  const how = {
    mp4: ['-vf', 'fps=24,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'],
    webp: ['-vf', small, '-c:v', 'libwebp_anim', '-quality', '80', '-loop', '0'],
    gif: ['-vf', `${small},split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`, '-loop', '0'],
  };
  for (const kind of clips) {
    if (o.clear && kind !== 'webp') { console.error(`--clear needs --webp: ${kind} has no soft transparency.`); process.exitCode = 1; continue; }
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(stage.meta.fps), '-i', '-', ...how[kind], `${base}.${kind}`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', (c) => (c ? rej(new Error(`ffmpeg stopped with ${c}`)) : res())); });
    ff.stdin.on('error', () => {});
    try { for (const s of shots) if (!ff.stdin.write(s)) await Promise.race([once(ff.stdin, 'drain'), done]); ff.stdin.end(); await done; } catch (e) { fail(e.code === 'ENOENT' ? 'ffmpeg is not on PATH: it is needed for video.' : e.message); }
    console.log(`${base}.${kind}  ${Math.round(fs.statSync(`${base}.${kind}`).size / 1024)} KB`);
  }
}
if (![o.still, o.sheet, o.svg, o.loopcheck, o.motioncheck, ...clips].some(Boolean)) fail('Say what to make: --still 1, --sheet 6, --mp4, --webp, --gif, --svg 1, --loopcheck or --motioncheck.');
