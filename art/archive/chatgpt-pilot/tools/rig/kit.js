// Pixel kit: grids are 48x48 arrays of chars: '.' empty, '#' outline, d m a h shades.
const R = require(process.env.MASTER_JSON || './master.json'), W = R.W;
const PAL = { '#1b2340': '#', '#535363': 'd', '#74747f': 'm', '#a4a4b0': 'a', '#d4d4dc': 'h' };
const HEX = { '#': '#1b2340', d: '#535363', m: '#74747f', a: '#a4a4b0', h: '#d4d4dc' };
function cell(n) { const c = n - 1, g = []; for (let y = 0; y < 48; y++) { g.push([]); for (let x = 0; x < 48; x++) { const i = ((Math.floor(c / 4) * 48 + y) * W + (c % 4) * 48 + x) * 4; g[y].push(R.d[i + 3] < 128 ? '.' : PAL['#' + [0, 1, 2].map(k => R.d[i + k].toString(16).padStart(2, '0')).join('')] || '.'); } } return g; }
const blank = () => Array.from({ length: 48 }, () => Array(48).fill('.'));
const copy = g => g.map(r => r.slice());
const inb = (x, y) => x >= 0 && y >= 0 && x < 48 && y < 48;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function clear(g, f) { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (f(x, y)) g[y][x] = '.'; return g; }
function seal(g) { const o = copy(g); for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { if (g[y][x] === '.' || g[y][x] === '#') continue; if (N4.some(([a, b]) => !inb(x + a, y + b) || g[y + b][x + a] === '.')) o[y][x] = '#'; } return o; }
function prune(g) { // remove outline pixels that border no fill, and isolated pixels
  for (let k = 0; k < 2; k++) { const o = copy(g); for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const c = g[y][x]; if (c === '.') continue;
    const nb = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].map(([a, b]) => inb(x + a, y + b) ? g[y + b][x + a] : '.');
    if (c === '#' && !nb.some(v => v !== '.' && v !== '#')) o[y][x] = '.'; if (nb.every(v => v === '.')) o[y][x] = '.'; } g = o; } return g; }
function paste(dst, src, dx = 0, dy = 0, f) { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const c = src[y][x]; if (c === '.' || (f && !f(x, y))) continue; const X = x + dx, Y = y + dy; if (inb(X, Y)) dst[Y][X] = c; } return dst; }
function shift(g, dx, dy) { return paste(blank(), g, dx, dy); }
function dseg(px, py, ax, ay, bx, by) { const vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy; let t = L ? ((px - ax) * vx + (py - ay) * vy) / L : 0; t = Math.max(0, Math.min(1, t)); const cx = ax + t * vx, cy = ay + t * vy; return [Math.hypot(px - cx, py - cy), (px - cx), (py - cy)]; }
// limb: polyline pts [[x,y]...], radius r (or array per point), mode 'front'|'back', ends: extra blob radius at last point
function limb(g, pts, r, mode = 'front', end = 0) {
  const L = blank(); let any = false;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { let best = [1e9, 0, 0], rr = 0;
    for (let i = 0; i < pts.length - 1; i++) { const d = dseg(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); const r0 = Array.isArray(r) ? r[i] + (r[i + 1] - r[i]) * 0.5 : r; if (d[0] - r0 < best[0] - rr) { best = d; rr = r0; } }
    if (end) { const e = pts[pts.length - 1], d = Math.hypot(x - e[0], y - e[1]); if (d <= end && d - end < best[0] - rr) { best = [d, x - e[0], y - e[1]]; rr = end; } }
    if (best[0] <= rr) { const edge = best[0] > rr - 0.85; const up = best[2] < -0.2 || (best[2] <= 0.2 && best[1] < 0);
      L[y][x] = mode === 'back' ? (edge && !up ? 'd' : 'm') : (edge ? (up ? 'a' : 'm') : 'a'); any = true; } }
  // light streak along the top of front limbs
  if (mode === 'front') for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (L[y][x] === 'a' && y > 0 && L[y - 1][x] === 'a' && (y < 2 || L[y - 2][x] === '.' || L[y - 2][x] === 'm') && Math.random() < 0) L[y][x] = 'h';
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { if (L[y][x] !== '.') continue; if (N4.some(([a, b]) => inb(x + a, y + b) && L[y + b][x + a] !== '.')) {
      if (mode === 'back') { if (g[y][x] === '.') g[y][x] = '#'; } else g[y][x] = '#'; } }
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (L[y][x] !== '.' && (mode === 'front' || g[y][x] === '.' || g[y][x] === '#')) g[y][x] = L[y][x];
  return g; }
function ground(g) { let lo = -1; for (let y = 0; y < 48; y++) if (g[y].some(c => c !== '.')) lo = y; return lo < 0 ? g : shift(g, 0, 37 - lo); }
// idle core: head + neck + shoulders + torso + hips, limbs removed
function core() { const g = cell(1); clear(g, (x, y) => y >= 23 && (x <= 23 || x >= 29)); clear(g, (x, y) => y >= 30); clear(g, (x, y) => y >= 29 && (x < 23 || x > 28)); return seal(g); }
module.exports = { cell, blank, copy, clear, seal, prune, paste, shift, limb, ground, core, HEX };
// ---- rig v2
function core2(dy = 0) { const g = cell(1); clear(g, (x, y) => y >= 23); // head, neck, shoulders
  limb(g, [[25, 21], [25.5, 27]], 3.4, 'front'); // torso
  limb(g, [[25, 28], [26, 28]], 3, 'front'); // hips
  return shift(g, 0, dy); }
const rel = (p0, arr) => { let x = p0[0], y = p0[1]; const out = [[x, y]]; arr.forEach(([a, b]) => { x += a; y += b; out.push([x, y]); }); return out; };
// o: {dy, bl, fl, ba, fa} limb joint offsets; legs from hips, arms from shoulders; foot:[dx] toe offset
function lean(c, k) { if (!k) return c; const o = blank(); for (let y = 0; y < 48; y++) { const dx = Math.round(Math.max(0, 29 - y) * k); for (let x = 0; x < 48; x++) if (c[y][x] !== '.' && x + dx < 48) o[y][x + dx] = c[y][x]; } return o; }
function rig(o) { const g = blank(), D = o.dy || 0, k = o.lean || 0, C = lean(o.core ? shift(o.core, 0, D) : core2(D), k), ls = Math.round(7 * k);
  const S = { b: [22 + ls, 22 + D], f: [28 + ls, 22 + D] }, H = { b: [23.5, 29 + D], f: [27, 29 + D] };
  const leg = (p, a, mode) => { const pts = rel(p, a); limb(g, pts, [2.1, 1.9, 1.8], mode); const e = pts[pts.length - 1]; const t = (o.toe && o.toe[mode]) || 2; limb(g, [e, [e[0] + t, e[1] + 0.5]], 1.6, mode); };
  if (o.bl) leg(H.b, o.bl, 'back');
  if (o.ba) limb(g, rel(S.b, o.ba), 1.6, 'back', o.fist || 1.9);
  if (o.behind) o.behind(g);
  paste(g, C);
  if (o.fl) leg(H.f, o.fl, 'front');
  if (o.fa) limb(g, rel(S.f, o.fa), 1.6, 'front', o.fist || 1.9);
  if (o.after) o.after(g);
  return ground(prune(g)); }
module.exports.rig = rig; module.exports.core2 = core2; module.exports.rel = rel;
module.exports.lean = lean;
