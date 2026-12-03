const K = require('./kit'); const { gcell } = require('./g4');
const { cell, blank, paste, clear, seal, prune, ground, copy, shift } = K;
// ---- cell 5 BLOCK: idle body (face visible) + ChatGPT's straight arm from its cell 5, used twice, parallel, a little forward
function raisedArm() { const g = gcell(2), arm = blank(); for (let y = 0; y <= 15; y++) for (let x = 27; x < 40; x++) if (g[y][x] !== '.' && (y <= 12 ? x >= 28 : x <= 31)) arm[y][x] = g[y][x];
  for (let y = 0; y <= 4; y++) for (let x = 28; x < 40; x++) arm[y][x] = '.';
  ['.####.', '#hham#', '#aaam#', '#aam#.'].forEach((r, j) => r.split('').forEach((c, i) => { if (c !== '.') arm[j + 1][29 + i] = c; })); return arm; }
function shear(p, k, base) { const o = blank(); for (let y = 0; y < 48; y++) { const dx = Math.round(Math.max(0, base - y) * k); for (let x = 0; x < 48; x++) if (p[y][x] !== '.' && x + dx < 48 && x + dx >= 0) o[y][x + dx] = p[y][x]; } return o; }
function block() {
  let A = shift(raisedArm(), 0, 6); [14, 14, 14, 14].forEach(r => { A.splice(r, 0, A[r].slice()); A.shift(); });   // 3 px longer, hand at row 3
  const g = cell(1); clear(g, (x, y) => y >= 23 && y <= 28 && (x <= 22 || x >= 30)); const body = seal(g);
  const out = blank();
  paste(out, shear(A, 0.15, 20), -5, 0);   // back arm, behind the head
  paste(out, body);
  paste(out, shear(A, 0.25, 20), -1, 1);   // front arm, pressed forward over the net
  return ground(prune(seal(out)));
}
// ---- cell 6 JUMP: ChatGPT's cell 2 (airborne, arm up, other arm forward-low) with the side-view face head and an open hand
function jump(o) { o = o || {};
  const g = gcell(2), idle = cell(1), out = blank();
  const body = copy(g); clear(body, (x, y) => y <= 15 || (y <= 16 && x >= 26)); clear(body, (x, y) => y >= 19 && y <= 25 && x >= 31);   // body without head, raised arm, forward nub
  paste(out, body);
  K.limb(out, [[29, 21], [31.5, 23.5], [33.5, 24]], 1.6, 'front', 1.9);            // back arm forward and low
  const head = blank(); paste(head, idle, (o.hx || -3), (o.hy || 1), (x, y) => y >= 6 && y <= 19 && x >= 18 && x <= 33);
  paste(out, head);
  paste(out, shear(raisedArm(), 0.2, 15), o.ax || 1, o.ay || 2);                           // raised arm in front of the face edge
  return ground(prune(seal(out)));
}
// ---- cell 6 JUMP (A), chosen option 1: the approved set finish (turned to camera, both arms straight up) with pointed toes
function vjump() {
  const g = cell(7); clear(g, (x, y) => y >= 34);
  const feet = { 34: [17, '#mhhh#....#aad#'], 35: [18, '#hh#......#ad#'], 36: [18, '.#m#.......#a#'], 37: [18, '.###.......###'] };
  for (const y in feet) { const [x0, row] = feet[y]; row.split('').forEach((c, i) => { if (c !== '.') g[+y][x0 + i] = c; }); }
  return ground(prune(g));
}
const sheet = [1, 2, 3, 4, 0, 0, 7, 8].map(n => n ? gcell(n) : null); sheet[4] = block(); sheet[5] = vjump(); sheet[7] = require('./tone')(gcell(8));
module.exports = sheet; module.exports.batches = { '4-v2': sheet };
module.exports.raisedArm = raisedArm; module.exports.shear = shear; module.exports.vjump = vjump;
