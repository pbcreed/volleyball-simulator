// Quick preview: dresses the master atlas as one character by code (no ChatGPT), so a look can be seen on all 57 poses.
//   node art/chatgpt-pilot/tools/dress.js [out.png]   -> art/chatgpt-pilot/characters/clover-preview-atlas.png
// Hair: 4.png's hair (ponytail and scrunchie) copied onto the master head, carried to every frame
//   by finding the head there (shape match on the idle head; turned frames match the set or set-finish head).
// Body: the torso is the thick part below the neck (arms and legs are thinner): its first rows are the top, the next the shorts;
//   everything else is skin. Every pixel keeps its shade (dark, mid, light, highlight) in its new colour ramp. Barefoot, as on sand.
// It is a preview only: arms in front of the torso can come out in the top's colour, and turned heads get a simple hair cap.
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const src = fs.readFileSync(__dirname + '/check-poses.js', 'utf8');
const readPng = new Function('fs', 'zlib', src.slice(src.indexOf('function paeth'), src.indexOf('const PAL')) + 'return readPng;')(fs, zlib);
const DIR = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(DIR, 'characters', 'clover-preview-atlas.png');
const J = JSON.parse(fs.readFileSync(path.join(DIR, 'master-atlas.json'), 'utf8')), A = readPng(path.join(DIR, 'master-atlas.png'));
const OL = '#1b2340', LV = { '#535363': 0, '#74747f': 1, '#a4a4b0': 2, '#d4d4dc': 3 };
// Clover's look is 4.png (chatgpt-sprite-4.png, approved by Eli 2026-12-04): its big ponytail and red scrunchie are copied pixel for pixel
// onto every side-view head; tank top, shorts and skin use its colours. Barefoot (4.png's knee sleeves and shoes are left off on sand).
const LOOK = { skin: ['#ac6949', '#e59a69', '#ffc18d', '#ffc18d'], top: ['#8e3039', '#d8463b', '#d8463b', '#f46a55'], shorts: ['#303957', '#303957', '#303957', '#46516e'],
  hair: ['#38232b', '#57332d', '#814a36', '#ac6949'], tie: '#d8463b', topRows: 7, shortsRows: 3 };
// 4.png's hair: its hair, scrunchie and their outline pixels above the neck (4.png and the master idle share one position)
const S4 = readPng(path.join(DIR, 'chatgpt-sprite-4.png')), HAIRC = ['#ac6949', '#814a36', '#57332d', '#38232b', '#d8463b'];
const s4 = (x, y) => { if (x < 0 || y < 0 || x > 47 || y > 47) return null; const i = (y * S4.W + x) * 4; return S4.d[i + 3] < 128 ? null : '#' + [0, 1, 2].map(k => S4.d[i + k].toString(16).padStart(2, '0')).join(''); };
const HAIR4 = []; for (let y = 4; y <= 19; y++) for (let x = 0; x < 48; x++) { const c = s4(x, y); if (!c) continue;
  if (HAIRC.includes(c)) HAIR4.push([x, y, c]); else if (c === OL && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => HAIRC.includes(s4(x + a, y + b)))) HAIR4.push([x, y, c]); }

const hx = i => '#' + [0, 1, 2].map(k => A.d[i + k].toString(16).padStart(2, '0')).join('');
function cell(f) { const g = []; for (let y = 0; y < 48; y++) { g.push([]); for (let x = 0; x < 48; x++) { const i = ((f.y + y) * A.W + f.x + x) * 4; g[y].push(A.d[i + 3] < 128 ? null : hx(i)); } } return g; }
function tmpl(g, y0, y1, x0, x1) { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y][x]) t.push([x, y, g[y][x]]); return t; }
function match(g, T, R) { let best = [-1e9, 0, 0]; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { let s = 0;
  for (const [x, y, c] of T) { const v = (g[y + dy] || [])[x + dx]; s += v === c ? 1.5 : v ? 0.3 : -1.2; } if (s > best[0]) best = [s, dx, dy]; } return { dx: best[1], dy: best[2], s: best[0] }; }

function matchShape(g, T, R) { let best = [-1e9, 0, 0]; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { let s = 0;
  for (const [x, y] of T) s += (g[y + dy] || [])[x + dx] ? 1 : -1.4; if (s > best[0]) best = [s, dx, dy]; } return { dx: best[1], dy: best[2], s: best[0] }; }
const idle = cell(J.frames['idle-1']), HEAD = tmpl(idle, 6, 19, 17, 34);
// heads the shape match misplaces (a fist or arm right beside the head), checked by eye
const HEAD_AT = { landing: { dx: 1, dy: 5 }, 'fists-up': { dx: 0, dy: 0 } };
const TURNED = { set: 'set', 'set-finish': 'set-finish', jump: 'set-finish', 'celebrate-2': 'set-finish' };
const TT = { set: tmpl(cell(J.frames.set), 3, 16, 19, 34), 'set-finish': tmpl(cell(J.frames['set-finish']), 6, 16, 22, 32) };
// hair on the idle head (side view, facing right: the back of the head is on the left)
const sideHair = (x, y) => y <= 9 || (y <= 10 && x <= 29) || (y <= 13 && x <= 25) || (y <= 16 && x <= 23);

function dress(name) {
  const g = cell(J.frames[name]), mat = g.map(r => r.map(() => null));   // mat: 'hair' | 'head' | 'top' | 'shorts' | 'skin' per pixel
  let headBottom, neckX, hd;
  if (TURNED[name]) {   // front-facing head: hair across the top and down the sides
    const T = TT[TURNED[name]], m = match(g, T, 6); hd = m;
    const xs = T.map(p => p[0] + m.dx), ys = T.map(p => p[1] + m.dy), top = Math.min(...ys), L = Math.min(...xs), R = Math.max(...xs);
    for (const [x0, y0, c] of T) { const x = x0 + m.dx, y = y0 + m.dy; if (g[y] && g[y][x] === c && c !== OL) mat[y][x] = (y <= top + 3 || ((x <= L + 2 || x >= R - 2) && y <= top + 6)) ? 'hair' : 'head'; else if (g[y] && g[y][x] === c) mat[y][x] = 'head'; }
    headBottom = Math.max(...ys); neckX = Math.round((L + R) / 2);
  } else {
    const m = HEAD_AT[name] || matchShape(g, HEAD, 14); hd = m;   // by shape: the heads of the later frames are redrawn, so their shading differs
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const x0 = x - m.dx, y0 = y - m.dy, e = ((x0 - 25.5) / 8.2) ** 2 + ((y0 - 12.5) / 7.2) ** 2;
      if (e > 1 || !g[y][x]) continue; mat[y][x] = g[y][x] !== OL && sideHair(x0, y0) ? 'hair' : 'head'; }
    // 4.png's hair on top (its outline only where the frame has no face pixel, so the eye and face stay the frame's own)
    for (const [x0, y0, c] of HAIR4) { const x = x0 + m.dx, y = y0 + m.dy; if (!g[y] || x < 0 || x > 47) continue;
      if (c === OL && g[y][x] && g[y][x] !== OL && mat[y][x] === 'head') continue; g[y][x] = c; mat[y][x] = 'tail'; }
    headBottom = 19 + m.dy; neckX = 26 + m.dx;
  }
  // torso: pixels whose 5x5 neighbourhood is all body (limbs are thinner), grown back by 2 inside the body
  const body = (x, y) => !!(g[y] && g[y][x]) && !mat[y][x];
  const core = g.map((r, y) => r.map((v, x) => { if (!body(x, y)) return false; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (!(g[y + b] && g[y + b][x + a])) return false; return true; }));
  const thick = g.map((r, y) => r.map((v, x) => { if (!body(x, y) || v === OL) return false; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (core[y + b] && core[y + b][x + a]) return true; return false; }));
  // walk from the neck through the thick part: the first rows are the top, the next the shorts
  let seed = null, bd = 1e9; for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (thick[y][x]) { const d = Math.abs(x - neckX) + Math.abs(y - headBottom - 2) * 1.2; if (d < bd) { bd = d; seed = [x, y]; } }
  const dist = g.map(r => r.map(() => -1));
  if (seed) { const q = [seed]; dist[seed[1]][seed[0]] = 0; while (q.length) { const [x, y] = q.shift(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (thick[Y] && thick[Y][X] && dist[Y][X] < 0) { dist[Y][X] = dist[y][x] + 1; q.push([X, Y]); } } } }
  // the neck itself (between the head and the seed) stays skin
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { if (!body(x, y) || g[y][x] === OL) continue; const d = dist[y][x];
    mat[y][x] = d >= 1 && d <= LOOK.topRows ? 'top' : d > LOOK.topRows && d <= LOOK.topRows + LOOK.shortsRows ? 'shorts' : 'skin'; }
  // colour
  return g.map((r, y) => r.map((v, x) => { if (!v) return null; if (v === OL || mat[y][x] === 'tail') return v; const lv = LV[v]; if (lv == null) return v;
    const k = mat[y][x]; return (k === 'hair' ? LOOK.hair : k === 'top' ? LOOK.top : k === 'shorts' ? LOOK.shorts : LOOK.skin)[lv]; }));
}

const names = Object.keys(J.frames), W = A.W, H = A.H, out = Buffer.alloc(W * H * 4);
names.forEach(n => { const f = J.frames[n], g = dress(n); g.forEach((r, y) => r.forEach((c, x) => { if (!c) return; const o = ((f.y + y) * W + f.x + x) * 4; out[o] = parseInt(c.slice(1, 3), 16); out[o + 1] = parseInt(c.slice(3, 5), 16); out[o + 2] = parseInt(c.slice(5, 7), 16); out[o + 3] = 255; })); });
const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) out.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
function crc(buf) { let c = -1; for (const v of buf) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c; }
function chunk(t, d) { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'ascii'); d.copy(b, 8); b.writeUInt32BE(crc(Buffer.concat([Buffer.from(t, 'ascii'), d])) >>> 0, 8 + d.length); return b; }
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
fs.writeFileSync(OUT, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('Saved ' + path.relative(process.cwd(), OUT) + ' (' + names.length + ' frames, same layout as master-atlas.png)');
