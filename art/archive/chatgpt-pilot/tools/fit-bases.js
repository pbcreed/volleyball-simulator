// Fits anything drawn on the master atlas (the gray body, or a clothing layer drawn on it) to the 8 female bases, on all 57 frames.
//   node art/chatgpt-pilot/tools/fit-bases.js [in.png] [outdir] [name]
//   no arguments: the bodies, master-atlas.png -> bodies/<base>.png
//   a layer:      fit-bases.js pieces/top/tank/master.png pieces/top/tank   -> pieces/top/tank/<base>.png
// Same edits as tools/pose-bases.js (approved method for the base drafts): find the head on the master frame, then add or remove
// whole rows (height) and one column (build) below the head only. Head pieces (hair, headwear) need no fitting: heads don't change.
// A layer and the body get the SAME edits, found on the master body, so the clothes stay on the body. Node only, no install.
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const src = fs.readFileSync(__dirname + '/check-poses.js', 'utf8');
const readPng = new Function('fs', 'zlib', src.slice(src.indexOf('function paeth'), src.indexOf('const PAL')) + 'return readPng;')(fs, zlib);
const DIR = path.join(__dirname, '..'), C = 48, OL = '#1b2340';
const IN = process.argv[2] || path.join(DIR, 'master-atlas.png'), OUT = process.argv[3] || path.join(DIR, 'bodies');
const BASES = { 'adult-f-short': [-2, 0], 'adult-f-average': [0, 0], 'adult-f-tall': [2, 0], 'adult-f-lean': [0, -1], 'adult-f-sturdy': [0, 1],
  'teen-f-short': [-3, 0], 'teen-f-average': [-2, 0], 'teen-f-tall': [-1, 0] };   // [rows, columns], as in pose-bases.js

const M = readPng(path.join(DIR, 'master-atlas.png')), L = readPng(IN), J = JSON.parse(fs.readFileSync(path.join(DIR, 'master-atlas.json'), 'utf8'));
if (L.W !== M.W || L.H !== M.H) throw new Error(IN + ' must be ' + M.W + 'x' + M.H + ' in the master-atlas layout');
const px = (I, f, x, y) => { if (x < 0 || y < 0 || x > 47 || y > 47) return null; const i = ((f.y + y) * I.W + f.x + x) * 4; return I.d[i + 3] < 128 ? null : [I.d[i], I.d[i + 1], I.d[i + 2], 255]; };
const grid = (I, f) => { const g = []; for (let y = 0; y < C; y++) { g.push([]); for (let x = 0; x < C; x++) g[y].push(px(I, f, x, y)); } return g; };
const hex = v => v && '#' + v.slice(0, 3).map(n => n.toString(16).padStart(2, '0')).join('');
const idle = grid(M, J.frames['idle-1']), HT = []; for (let y = 6; y <= 19; y++) for (let x = 0; x < C; x++) if (idle[y][x]) HT.push([x, y]);
function findHead(g) { let best = [-1e9, 0, 0]; for (let dy = -10; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) { let s = 0;
  for (const [x, y] of HT) s += g[y + dy] && g[y + dy][x + dx] ? 1 : -1.2; if (s > best[0]) best = [s, dx, dy]; } return { dy: best[2], bottom: 19 + best[2], cx: 26 + best[1] }; }
// the edits as a plan, worked out on the master body, then applied to any grid in the same way
function rowPlan(g, hb, n, ht) { const span = 37 - hb; if (span < 6 || !n) return []; const k = Math.abs(n), fr = k === 1 ? [0.6] : k === 2 ? [0.45, 0.78] : [0.3, 0.55, 0.8];
  const ys = fr.map(f => Math.round(hb + 1 + f * (span - 2))).sort((a, b) => b - a), plan = []; g = g.map(r => r.slice());
  ys.forEach(y => { if (n < 0) { plan.push(['del', y]); g.splice(y, 1); g.unshift(Array(C).fill(null)); }
    else { g.splice(y, 0, g[y].slice()); const t = g.findIndex(r => r.some(v => v));   // top would clip: shorten the raised arms instead
      if (t <= 1 && ht - t >= 3) { const z = Math.floor((t + ht + 1) / 2); plan.push(['dup', y, z]); g.splice(z, 1); } else { plan.push(['dup', y, -1]); g.shift(); } } });
  return plan; }
function applyRows(g, plan) { g = g.map(r => r.slice()); for (const [op, y, z] of plan) { if (op === 'del') { g.splice(y, 1); g.unshift(Array(C).fill(null)); }
  else { g.splice(y, 0, g[y].slice()); if (z >= 0) g.splice(z, 1); else g.shift(); } } return g; }
function applyCol(g, body, hb, cx, n) { if (!n) return g; g = g.map(r => r.slice()); for (let y = hb + 1; y <= 37; y++) { const r = g[y], b = body[y];
  if (n > 0) { let src = cx; if (hex(b[cx]) === OL) src = b[cx - 1] && hex(b[cx - 1]) !== OL ? cx - 1 : b[cx + 1] && hex(b[cx + 1]) !== OL ? cx + 1 : -1;
    const ins = src < 0 ? null : r[src]; for (let k = 0; k < n; k++) r.splice(cx, 0, ins); r.length = C; }
  else { r.splice(cx, -n); while (r.length < C) r.push(null); } } return g; }

function writePng(file, W, H, buf) {
  const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) buf.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
  const crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c; };
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'ascii'); d.copy(b, 8); b.writeUInt32BE(crc(Buffer.concat([Buffer.from(t, 'ascii'), d])) >>> 0, 8 + d.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

fs.mkdirSync(OUT, { recursive: true });
for (const b in BASES) { const [h, w] = BASES[b], out = Buffer.alloc(M.W * M.H * 4);
  for (const n in J.frames) { const f = J.frames[n], body = grid(M, f), H = findHead(body);
    // columns first on both, then the rows planned on the widened body
    const bodyW = applyCol(body, body, H.bottom, H.cx, w), g = applyRows(applyCol(grid(L, f), body, H.bottom, H.cx, w), rowPlan(bodyW, H.bottom, h, 6 + H.dy));
    g.forEach((r, y) => r.forEach((v, x) => { if (v) { const o = ((f.y + y) * M.W + f.x + x) * 4; out[o] = v[0]; out[o + 1] = v[1]; out[o + 2] = v[2]; out[o + 3] = 255; } })); }
  writePng(path.join(OUT, b + '.png'), M.W, M.H, out); }
console.log('Saved ' + Object.keys(BASES).length + ' fitted atlases to ' + path.relative(process.cwd(), OUT) + ' (' + Object.keys(J.frames).length + ' frames each)');
