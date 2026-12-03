// node tools/pose-bases.js master.json out.json  (make master.json from poses-on-4png-master.png with tools/px.js)
// Fits each female base into all 24 master poses: finds the head in each frame (template match with the idle head),
// then applies the base's height change (rows) and build change (one column) to the body below the head only.
const fs = require('fs'); const R = require(process.argv[2] || './master.json'); const W = R.W;
const px = (c, x, y) => { if (x < 0 || y < 0 || x > 47 || y > 47) return null; const i = ((Math.floor(c / 4) * 48 + y) * W + (c % 4) * 48 + x) * 4; return R.d[i + 3] < 128 ? null : '#' + [0, 1, 2].map(k => R.d[i + k].toString(16).padStart(2, '0')).join(''); };
const frame = c => { const g = []; for (let y = 0; y < 48; y++) { g.push([]); for (let x = 0; x < 48; x++) g[y].push(px(c, x, y)); } return g; };
const idle = frame(0), HT = []; for (let y = 6; y <= 19; y++) for (let x = 0; x < 48; x++) if (idle[y][x]) HT.push([x, y]);
function findHead(g) { let best = [-1e9, 0, 0]; for (let dy = -10; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) { let s = 0; for (const [x, y] of HT) s += g[y + dy] && g[y + dy][x + dx] ? 1 : -1.2; if (s > best[0]) best = [s, dx, dy]; } return { dx: best[1], dy: best[2], bottom: 19 + best[2], cx: 26 + best[1] }; }
const OL = '#1b2340';
function editRows(g, hb, n, ht) { // n<0 delete, n>0 duplicate; rows spread over the body below the head
  let bottom = 37; const span = bottom - hb; if (span < 6 || !n) return g; const k = Math.abs(n), fr = k === 1 ? [0.6] : k === 2 ? [0.45, 0.78] : [0.3, 0.55, 0.8];
  const ys = fr.map(f => Math.round(hb + 1 + f * (span - 2))).sort((a, b) => b - a);
  ys.forEach(y => { if (n < 0) { g.splice(y, 1); g.unshift(Array(48).fill(null)); } else { g.splice(y, 0, g[y].slice()); const t = g.findIndex(r => r.some(v => v)); // top would clip: shorten the raised arms above the head instead
      if (t <= 1 && ht - t >= 3) g.splice(Math.floor((t + ht + 1) / 2), 1); else g.shift(); } }); return g; }
function editCol(g, hb, cx, n) { if (!n) return g; for (let y = hb + 1; y <= 37; y++) { const r = g[y]; const xx = cx;
  if (n > 0) { let ins = r[xx]; if (ins === OL) ins = r[xx - 1] && r[xx - 1] !== OL ? r[xx - 1] : r[xx + 1] && r[xx + 1] !== OL ? r[xx + 1] : null; for (let k = 0; k < n; k++) r.splice(xx, 0, ins); r.length = 48; }
  else { r.splice(xx, -n); while (r.length < 48) r.push(null); } } return g; }
const BASES = { 'Adult F short': [-2, 0], 'Adult F average': [0, 0], 'Adult F tall': [2, 0], 'Adult F lean': [0, -1], 'Adult F sturdy': [0, 1], 'Teen F short': [-3, 0], 'Teen F average': [-2, 0], 'Teen F tall': [-1, 0] };
const out = {}, heads = [];
for (let c = 0; c < 24; c++) heads.push(findHead(frame(c)));
for (const b in BASES) { const [h, w] = BASES[b]; out[b] = [];
  for (let c = 0; c < 24; c++) { const H = heads[c]; let g = frame(c).map(r => r.slice()); g = editCol(g, H.bottom, H.cx, w); g = editRows(g, H.bottom, h, 6 + H.dy); out[b].push(g); } }
fs.writeFileSync(process.argv[3] || 'posebases.json', JSON.stringify(out)); console.log(heads.map((h, i) => (i + 1) + ':' + h.dx + ',' + h.dy).join(' '));
