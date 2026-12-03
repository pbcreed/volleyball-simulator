// Builds the quiz page from captured clips: out/site/index.html + out/site/clips/*.mp4
// Clip files get neutral names (c01.mp4 ...) so a file name never gives the answer away.
// Usage: node tools/readability/build.js [--out tools/readability/out]
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const i = process.argv.indexOf('--out');
const OUT = path.resolve(i > 0 ? process.argv[i + 1] : path.join(__dirname, 'out'));
const man = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'));
const site = path.join(OUT, 'site');
fs.rmSync(site, { recursive: true, force: true });
fs.mkdirSync(path.join(site, 'clips'), { recursive: true });

const order = man.clips.map((c) => ({ c, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.c);
const clips = order.map((c, k) => {
  const file = 'c' + String(k + 1).padStart(2, '0') + '.mp4';
  fs.copyFileSync(path.join(OUT, 'clips', c.id + '.mp4'), path.join(site, 'clips', file));
  // the replay's own status line is a capture artefact, not something a player sees mid-rally
  const captions = (c.captions || []).filter((k) => !/^Replay/.test(k.txt));
  return { id: c.id, file, round: c.round, cat: c.cat, kind: c.kind, seed: c.seed, rally: c.rally, captions };
});

const tpl = fs.readFileSync(path.join(__dirname, 'quiz.html'), 'utf8');
const data = JSON.stringify({ made: man.made.slice(0, 10), clips });
const html = tpl.replace(/\/\*MANIFEST\*\/[\s\S]*?\/\*END\*\//, () => '/*MANIFEST*/' + data + '/*END*/');
if (html === tpl) throw new Error('Manifest placeholder not found in quiz.html');
fs.writeFileSync(path.join(site, 'index.html'), html);
console.log('built', clips.length, 'clips into', site);
