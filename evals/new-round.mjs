#!/usr/bin/env node
// Make the folders for one round: node evals/new-round.mjs <folder> <tune|held> [scenes per run, 3] [briefs.json]
// Each run gets its own copy of the skill as it is now and a TASK.md. Give one fresh agent one folder and nothing else.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), [dir, set, per = 3, file = path.join(here, 'briefs.json')] = process.argv.slice(2);
const briefs = JSON.parse(fs.readFileSync(file, 'utf8'))[set];
if (!dir || !briefs) { console.error('node evals/new-round.mjs <folder> <tune|held> [3]'); process.exit(1); }
for (let i = 0; i * per < briefs.length; i++) {
  const run = path.resolve(dir, `${set}-${i + 1}`), mine = briefs.slice(i * per, (i + 1) * per);
  if (fs.existsSync(run)) { console.error(`${run} is already there. Use a new folder for each round.`); process.exit(1); }
  fs.cpSync(path.join(here, '../skills/inkmation'), path.join(run, 'skill'), { recursive: true, filter: (f) => path.basename(f) !== 'out' });
  const at = run.replaceAll('\\', '/');
  fs.writeFileSync(path.join(run, 'TASK.md'), `Make ${mine.length} short ink animations with the inkmation skill in ${at}/skill. Read SKILL.md there and both files in references/ first. The npm packages are already installed.

${mine.map((b, n) => `${n + 1}. ${b.id}.js: "${b.text}" ${b.loop ? 'A loop' : 'loop: false'}, ${b.seconds} seconds, paper ${b.paper}, 1280 x 720, no words.`).join('\n')}

Write them to ${at}/. The movement matters as much as the drawing: it has to look natural. Follow the skill, look at your own frames as images, and fix what is wrong. Skip the outside reviewer and start no subagents. Change nothing inside skill/ and open nothing outside ${at}. Set meta.still to the moment that tells the story.

Then write ${at}/NOTES.md, at most 200 words: what in the skill was wrong, missing or slowed you down, which code you had to write yourself that the kit should have had, and what you are least happy with in each scene. Reply with only "done".
`);
  console.log(run);
}
