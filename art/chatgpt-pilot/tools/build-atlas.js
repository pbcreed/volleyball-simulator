// Builds the master atlas: every approved frame of the master body in one PNG, plus a JSON index of names and positions.
//   node art/chatgpt-pilot/tools/build-atlas.js   -> art/chatgpt-pilot/master-atlas.png, master-atlas.json and rally-sim.html
// Sources: poses-on-4png-master.png (24 cells) and the approved batch sheets (cells 2-8; cell 1 is the master idle).
// Master cell 17 is an exact copy of cell 1, so it is left out. No dependencies.
// RETIRED frames (Eli, 2026-12-04: too little detail fits in 48 px to read well) keep their slot, left empty, so the other frames
// and every clothing sheet drawn on the atlas rows stay where they are.
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const src = fs.readFileSync(__dirname + '/check-poses.js', 'utf8');
const readPng = new Function('fs', 'zlib', src.slice(src.indexOf('function paeth'), src.indexOf('const PAL')) + 'return readPng;')(fs, zlib);
const DIR = path.join(__dirname, '..'), C = 48, COLS = 8;

const SOURCES = [
  ['poses-on-4png-master.png', [
    'idle-1', 'ready-1', 'ready-2', 'pass', 'pass-finish', 'set', 'set-finish', 'lunge',
    'stand', 'approach-step-a', 'approach-step-b', 'approach-penultimate', 'approach-plant', 'jump-rise', 'arm-cock', 'wind-up',
    null, 'swing-whip', 'swing-contact', 'follow-through-1', 'follow-through-2', 'follow-through-3', 'follow-through-4', 'landing']],
  ['poses-batch4-v2.png', [null, 'poke', 'roll-shot', 'cut-shot', 'block', 'jump', 'serve', 'kneel']],
  ['poses-batch5-v2.png', [null, 'run-1', 'run-2', 'run-3', 'run-4', 'run-5', 'run-6', 'dive-flight']],
  ['poses-batch6-v1.png', [null, 'shuffle-1', 'shuffle-2', 'shuffle-3', 'shuffle-4', 'idle-2', 'idle-3', 'idle-4']],
  ['poses-batch7-v1.png', [null, 'celebrate-1', 'celebrate-2', 'fists-up', 'high-five', 'hands-on-knees', 'brush-sand-1', 'brush-sand-2']],
  ['poses-batch8-v1.png', [null, 'hands-on-hips', 'hold-sign', 'point', 'dejected-1', 'dejected-2', 'dive-sand', null]]];

const RETIRED = ['celebrate-1', 'celebrate-2', 'brush-sand-1', 'brush-sand-2', 'hold-sign', 'dejected-1', 'dejected-2'];
const frames = [];
for (const [file, names] of SOURCES) { const img = readPng(path.join(DIR, file)), per = img.W / C;
  names.forEach((n, i) => { if (n) frames.push({ name: n, src: file + ' cell ' + (i + 1), img, sx: (i % per) * C, sy: Math.floor(i / per) * C }); }); }

const W = COLS * C, H = Math.ceil(frames.length / COLS) * C, out = Buffer.alloc(W * H * 4), index = {};
frames.forEach((f, k) => { const ox = (k % COLS) * C, oy = Math.floor(k / COLS) * C; if (RETIRED.includes(f.name)) return;
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const i = ((f.sy + y) * f.img.W + f.sx + x) * 4, o = ((oy + y) * W + ox + x) * 4; f.img.d.copy(out, o, i, i + 4); }
  index[f.name] = { x: ox, y: oy, w: C, h: C, from: f.src }; });

const seq = (p, n) => Array.from({ length: n }, (_, i) => p + '-' + (i + 1));
const json = { image: 'master-atlas.png', cell: C, ground: 37, facing: 'right', count: Object.keys(index).length, retired: RETIRED, frames: index,
  animations: { idle: seq('idle', 4), ready: seq('ready', 2), run: seq('run', 6), shuffle: seq('shuffle', 4),
    approach: ['approach-step-a', 'approach-step-b', 'approach-penultimate', 'approach-plant'],
    attack: ['jump-rise', 'arm-cock', 'wind-up', 'swing-whip', 'swing-contact', 'follow-through-1', 'follow-through-2', 'follow-through-3', 'follow-through-4', 'landing'],
    dive: ['lunge', 'dive-flight', 'dive-sand'] } };

const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) out.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
function crc(buf) { let c = -1; for (const v of buf) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c; }
function chunk(t, d) { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'ascii'); d.copy(b, 8); b.writeUInt32BE(crc(Buffer.concat([Buffer.from(t, 'ascii'), d])) >>> 0, 8 + d.length); return b; }
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
fs.writeFileSync(path.join(DIR, 'master-atlas.png'), Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
fs.writeFileSync(path.join(DIR, 'master-atlas.json'), JSON.stringify(json, null, 1) + '\n');
// the rally simulation page, with the atlas inlined so it opens offline
const tpl = fs.readFileSync(path.join(__dirname, 'rally-sim.template.html'), 'utf8');
fs.writeFileSync(path.join(DIR, 'rally-sim.html'), tpl.replace('__INDEX__', JSON.stringify(json)).replace('__MATCHES__', fs.readFileSync(path.join(DIR, 'engine-matches.json'), 'utf8').trim()).replace('__ATLAS__', fs.readFileSync(path.join(DIR, 'master-atlas.png')).toString('base64')));
console.log('Saved rally-sim.html');
console.log('Saved master-atlas.png (' + W + 'x' + H + ', ' + json.count + ' frames, ' + RETIRED.length + ' retired slots left empty) and master-atlas.json');
