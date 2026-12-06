// Draft base bodies made from the master idle with row and column edits (feet stay on row 37).
const fs = require('fs'); const M = require(__dirname + '/master-idle.json');
const base = () => M.rows.map(r => r.split(''));
const H = 48, W = 48;
function delRows(g, ys) { ys.slice().sort((a, b) => b - a).forEach(y => { g.splice(y, 1); g.unshift(Array(W).fill('.')); }); return g; }
function dupRows(g, ys) { ys.slice().sort((a, b) => b - a).forEach(y => { g.splice(y, 0, g[y].slice()); g.shift(); }); return g; }
// ys are given in master coordinates; apply leg edits first (lower rows) so torso indexes stay valid when going bottom-up
function widen(g, y0, y1, x, n) { for (let y = y0; y <= y1; y++) { const r = g[y], xx = y >= y1 - 8 ? x - 1 : x; let ins = r[xx]; if (ins === 'o') ins = (r[xx - 1] !== '.' && r[xx - 1] !== 'o') ? r[xx - 1] : (r[xx + 1] !== '.' && r[xx + 1] !== 'o') ? r[xx + 1] : '.'; for (let k = 0; k < n; k++) r.splice(xx, 0, ins); r.length = W; } return g; }
function narrow(g, y0, y1, x, n) { for (let y = y0; y <= y1; y++) { g[y].splice(x, n); while (g[y].length < W) g[y].push('.'); } return g; }
function outline(g) { const c = g.map(r => r.slice()); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (g[y][x] !== '.') continue; const E = (a, b) => { const v = (g[y + b] || [])[x + a]; return !v || v === '.'; }; if ((!E(1, 0) && !E(-1, 0)) || (!E(0, 1) && !E(0, -1))) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = (g[y + b] || [])[x + a]; if (v && v !== '.' && v !== 'o') { c[y][x] = 'o'; break; } } } return c; }
// master landmarks: head rows 6-19, torso 20-28, thigh 29-31, shin 32-36, sole 37; centre column 27
const V = {
  'Adult F short': g => delRows(g, [33, 30]),
  'Adult F average': g => g,
  'Adult F tall': g => dupRows(g, [33, 30]),
  'Adult F lean': g => narrow(g, 20, 37, 27, 1),
  'Adult F sturdy': g => widen(g, 20, 37, 27, 1),
  'Adult M short': g => widen(dupRows(g, [24]), 18, 37, 27, 1),
  'Adult M average': g => widen(dupRows(g, [33, 24]), 18, 37, 27, 1),
  'Adult M tall': g => widen(dupRows(g, [33, 30, 24]), 18, 37, 27, 1),
  'Adult M lean': g => dupRows(g, [33, 24]),
  'Adult M sturdy': g => widen(dupRows(g, [33, 24]), 18, 37, 27, 2),
  'Teen F short': g => delRows(g, [33, 30, 26]),
  'Teen F average': g => delRows(g, [33, 30]),
  'Teen F tall': g => delRows(g, [33]),
  'Teen M short': g => delRows(g, [33, 30]),
  'Teen M average': g => delRows(g, [33]),
  'Teen M tall': g => widen(g, 18, 37, 27, 1),
  'Kid short': g => delRows(g, [34, 32, 30, 26, 22, 21]),
  'Kid average': g => delRows(g, [34, 32, 30, 26, 22]),
  'Kid tall': g => delRows(g, [34, 30, 26, 22]),
};
const out = {}; for (const k in V) { const g = outline(V[k](base())); let top = 99; g.forEach((r, y) => { if (top === 99 && r.some(c => c !== '.')) top = y; }); out[k] = { rows: g.map(r => r.join('')), h: 37 - top + 1 }; }
fs.writeFileSync(process.argv[2] || 'bases.json', JSON.stringify(out)); for (const k in out) console.log(k.padEnd(16), 'height', out[k].h, 'px');
