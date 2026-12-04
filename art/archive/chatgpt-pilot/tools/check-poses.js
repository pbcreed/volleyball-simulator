// Checks a sheet of pose mannequins. No dependencies (Node's zlib only), so any assistant can run it.
//   node art/chatgpt-pilot/tools/check-poses.js <sheet.png> [--master art/chatgpt-pilot/poses-on-4png-master.png]
// The sheet is a grid of 48x48 cells (any whole-number upscale is detected). For each cell it reports:
// colours outside the mannequin palette, see-through holes, loose pixels, the lowest row (must be 37),
// distance from the cell edges (must be >= 1), and size compared with the master idle.
'use strict';
const fs = require('fs'), zlib = require('zlib');
function paeth(a, b, c) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
function readPng(file) {
  const b = fs.readFileSync(file); if (b.readUInt32BE(0) !== 0x89504e47) throw new Error(file + ' is not a PNG');
  let p = 8, W, H, depth, type, plte = null, trns = null; const idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p), t = b.toString('ascii', p + 4, p + 8), d = b.slice(p + 8, p + 8 + len); p += 12 + len;
    if (t === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); depth = d[8]; type = d[9]; if (d[12]) throw new Error('interlaced PNGs are not supported'); }
    else if (t === 'PLTE') plte = d; else if (t === 'tRNS') trns = d; else if (t === 'IDAT') idat.push(d); else if (t === 'IEND') break; }
  if (depth !== 8) throw new Error('only 8-bit PNGs are supported (got ' + depth + ')');
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], raw = zlib.inflateSync(Buffer.concat(idat)), stride = W * ch, out = Buffer.alloc(W * H * 4); let prev = Buffer.alloc(stride);
  for (let y = 0; y < H; y++) { const f = raw[y * (stride + 1)], line = Buffer.from(raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) { const a = i >= ch ? line[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      line[i] = (line[i] + (f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : f === 4 ? paeth(a, up, c) : 0)) & 255; }
    for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, s = x * ch; let r, g, bl, al = 255;
      if (type === 6) { r = line[s]; g = line[s + 1]; bl = line[s + 2]; al = line[s + 3]; } else if (type === 2) { r = line[s]; g = line[s + 1]; bl = line[s + 2]; }
      else if (type === 3) { const k = line[s]; r = plte[k * 3]; g = plte[k * 3 + 1]; bl = plte[k * 3 + 2]; al = trns && k < trns.length ? trns[k] : 255; }
      else if (type === 0) { r = g = bl = line[s]; } else { r = g = bl = line[s]; al = line[s + 1]; }
      out[o] = r; out[o + 1] = g; out[o + 2] = bl; out[o + 3] = al; }
    prev = line; }
  return { W, H, d: out };
}
const PAL = ['#1b2340', '#535363', '#74747f', '#a4a4b0', '#d4d4dc'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
function cells(img) {
  let s = 0; for (let y = 0; y < img.H; y++) { let run = 1; for (let x = 1; x <= img.W; x++) { const a = (y * img.W + x) * 4, b = a - 4; const same = x < img.W && img.d[a] === img.d[b] && img.d[a + 1] === img.d[b + 1] && img.d[a + 2] === img.d[b + 2] && img.d[a + 3] === img.d[b + 3]; if (same) run++; else { if (x < img.W && x - run > 0) s = gcd(s, run); run = 1; } } }
  if (!s || img.W % (48 * s) || img.H % (48 * s)) s = 1;
  const cols = img.W / (48 * s), rows = img.H / (48 * s), list = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const g = []; for (let y = 0; y < 48; y++) { g.push([]); for (let x = 0; x < 48; x++) { const X = (c * 48 + x) * s + (s >> 1), Y = (r * 48 + y) * s + (s >> 1), i = (Y * img.W + X) * 4; g[y].push(img.d[i + 3] >= 128 ? [img.d[i], img.d[i + 1], img.d[i + 2]] : null); } } list.push(g); }
  return { s, cols, rows, list }; }
function stats(g) { let n = 0, off = 0, holes = 0, loose = 0, x0 = 99, y0 = 99, x1 = -1, y1 = -1; const at = (x, y) => y >= 0 && y < 48 && x >= 0 && x < 48 && g[y][x];
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const v = g[y][x], nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => at(x + a, y + b)).length;
    if (!v) { if (nb >= 3) holes++; continue; } n++; if (nb === 0) loose++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    if (Math.min(...PAL.map(p => Math.abs(p[0] - v[0]) + Math.abs(p[1] - v[1]) + Math.abs(p[2] - v[2]))) > 12) off++; }
  return { n, off, holes, loose, box: [x0, y0, x1, y1] }; }
const args = process.argv.slice(2); if (!args[0]) { console.log('usage: node check-poses.js <sheet.png> [--master <master.png>]'); process.exit(1); }
const mi = args.indexOf('--master'), masterFile = mi >= 0 ? args[mi + 1] : __dirname + '/../poses-on-4png-master.png';
const sheet = cells(readPng(args[0])), master = cells(readPng(masterFile)).list[0], ref = stats(master).n;
console.log('Sheet: ' + sheet.cols + 'x' + sheet.rows + ' cells' + (sheet.s > 1 ? ', drawn at ' + sheet.s + 'x (read at 1x)' : '') + '. Master idle: ' + ref + ' px.');
let bad = 0;
sheet.list.forEach((g, i) => { const s = stats(g); if (!s.n) { console.log('cell ' + (i + 1) + ': empty'); return; }
  const prob = []; if (s.off) prob.push(s.off + ' px off-palette'); if (s.holes > 8) prob.push(s.holes + ' holes'); if (s.loose) prob.push(s.loose + ' loose px');
  if (s.box[3] !== 37) prob.push('lowest row ' + s.box[3] + ' (must be 37)'); if (s.box[0] < 1 || s.box[1] < 1 || s.box[2] > 46) prob.push('touches the cell edge');
  const r = s.n / ref; if (r < 0.7 || r > 1.4) prob.push('size ' + Math.round(r * 100) + '% of the master idle');
  if (prob.length) bad++; console.log('cell ' + (i + 1) + ': ' + (prob.length ? 'FIX: ' + prob.join('; ') : 'ok') + '  (box ' + s.box.join(',') + ', ' + s.n + ' px)'); });
console.log(bad ? bad + ' cell(s) need fixing.' : 'All cells pass the mechanical checks. Pose and style still need a visual review.');
process.exit(bad ? 2 : 0);
