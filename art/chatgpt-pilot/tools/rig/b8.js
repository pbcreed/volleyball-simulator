// Batch 8: reactions and the dive on the sand. Idle body (master 1) with arms redrawn; dejected bends the idle body far over; the dive reuses the earlier edit of master 8.
const K = require('./kit'); const { cell, blank, clear, seal, prune, ground, paste, limb } = K; const F = require('./frames.js');
const armless = () => { const g = cell(1); clear(g, (x, y) => y >= 23 && y <= 28 && (x <= 22 || x >= 30)); return seal(g); };
function arms(back, front, endB, endF) { const o = blank(); if (back) limb(o, back, 1.6, 'back', endB || 1.8); paste(o, armless()); if (front) limb(o, front, 1.6, 'front', endF || 1.8); return ground(prune(seal(o))); }
// 2 HANDS ON HIPS: elbows out, hands on the hips
const hips = arms([[24, 22], [32, 25], [28.5, 28]], [[27, 22], [21, 25], [25, 28]]);
// 3 HOLDING A SIGN: both hands up in front of the chest (the game draws the sign)
const hold = arms([[24, 22], [28, 26], [32, 22]], [[28, 22], [31, 26], [35, 22]], 1.9, 1.9);
// 4 POINTING: front arm straight out, one finger; back arm hanging
function point() { const g = arms([[22, 22], [20.5, 25.5], [20.5, 28.5]], [[28, 22], [33, 22], [37.5, 22]], 1.8, 1.7); let lo = 0; return g; }
// 5-6 DEJECTED: bent far over from the hips, legs nearly straight, arms hanging; cell 6 drops the head 1 px more
function downHead(g) {   // eyes looking down: the eye moves 2 px lower and shorter; the top of the head tips 1 px forward
  [13, 14, 15].forEach(y => { g[y][28] = 'h'; }); g[13][31] = 'h'; g[15][31] = 'h'; g[13][32] = 'd'; g[13][33] = '#'; g[14][32] = '#';
  g[16][28] = '#'; g[17][28] = '#'; g[16][31] = 'd';
  for (let y = 6; y <= 9; y++) { for (let x = 47; x > 0; x--) g[y][x] = g[y][x - 1]; g[y][0] = '.'; }
  return g; }
function dejected(extra) { const g = downHead(cell(1)), b = blank(), k = 0.55, hip = 29, neck = 20;   // idle with its own hanging arms, bent forward from the hips
  for (let y = 0; y < 48; y++) { const dx = y <= neck ? Math.round((hip - neck) * k) : Math.round(Math.max(0, hip - y) * k), dy = y <= neck ? 3 + extra : y < hip ? Math.round((hip - y) * 0.3) : 0;
    for (let x = 0; x < 48; x++) if (g[y][x] !== '.' && y + dy < 48 && x + dx < 48) { if (y >= hip || y <= neck || b[y + dy][x + dx] === '.') b[y + dy][x + dx] = g[y][x]; } }
  return ground(prune(seal(b))); }
const B8 = [cell(1), hips, hold, point(), dejected(0), dejected(1), F.batches[8][6], blank()];
module.exports = B8;
