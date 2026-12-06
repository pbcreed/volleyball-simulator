// Batch 7: celebrations and reactions. Master bodies; arms redrawn where the pose needs it.
const K = require('./kit'); const { cell, blank, copy, clear, seal, prune, ground, paste, limb, shift } = K; const F4 = require('./fix4.js');
const armless = n => { const g = cell(n); clear(g, (x, y) => y >= 23 && y <= 28 && (x <= 22 || x >= 30)); return seal(g); };
// 2 CELEBRATE 1: crouched (master 3), both fists pumping at chest height
function cel1() { const g = cell(3); clear(g, (x, y) => x >= 27 && y >= 22 && y <= 30 && !(y >= 29 && x <= 28)); const b = seal(g), o = blank();
  limb(o, [[25, 23], [28, 27], [30, 22]], 1.6, 'back', 2.1); paste(o, b); limb(o, [[27, 23], [31, 27], [33, 22]], 1.6, 'front', 2.2); return ground(prune(seal(o))); }
// 3 CELEBRATE 2: the approved turned jump (both arms up), hands closed into fists
function cel2() { const g = F4.vjump(); let top = 0; while (!g[top].some(c => c !== '.')) top++;
  for (let y = top; y <= top + 3; y++) for (let x = 0; x < 48; x++) if (g[y][x] === '.' && g[y][x - 1] && g[y][x + 1] && g[y][x - 1] !== '.' && g[y][x + 1] !== '.') g[y][x] = 'a';   // fill the open hand gaps
  return ground(prune(g)); }
// 4 FISTS UP: standing, both arms bent up, fists beside the face
function fists() { const b = armless(1), o = blank(); limb(o, [[23, 22], [27, 20], [27, 12]], 1.6, 'back', 2.2); paste(o, b); limb(o, [[28, 22], [34, 21], [35, 13]], 1.6, 'front', 2.2); return ground(prune(seal(o))); }
// 5 HIGH FIVE: idle, front arm raised forward and up (ChatGPT's raised arm), back arm hanging
function five() { const g = cell(1); clear(g, (x, y) => y >= 23 && y <= 28 && x >= 30); const b = seal(g), o = blank(); paste(o, b);
  let A = shift(F4.raisedArm(), 0, 6); [14, 14].forEach(r => { A.splice(r, 0, A[r].slice()); A.shift(); }); paste(o, F4.shear(A, 0.45, 21), -1, 2); return ground(prune(seal(o))); }
// 6 HANDS ON KNEES: the pass body (master 4) bent over, arms straight down to the knees
function knees() { const g = cell(3); clear(g, (x, y) => x >= 26 && y >= 22 && y <= 30 && !(y >= 29 && x <= 27)); const b = seal(g), o = blank();
  limb(o, [[24, 23], [26, 27], [27, 30.5]], 1.6, 'back', 1.9); paste(o, b);
  // head down 1 px: move the head rows into place over the neck
  limb(o, [[26, 23], [28.5, 27], [30, 30.5]], 1.6, 'front', 1.9); return ground(prune(seal(o))); }
// 7-8 BRUSHING SAND: idle, the front hand brushing down the front of the thigh
// 7-8 BRUSHING SAND: the crouched ready body (master 3, knees bent), bent further forward from the hips; the front hand brushes down the front of the thigh
function brush(d) { const g = cell(3); clear(g, (x, y) => x >= 26 && y >= 22 && y <= 30 && !(y >= 29 && x <= 27)); const sg = seal(g), b = blank(), k = 0.4, hip = 29, neck = 20;
  for (let y = 0; y < 48; y++) { const dx = y <= neck ? Math.round((hip - neck) * k) : Math.round(Math.max(0, hip - y) * k), dy = y <= neck ? 2 : y < hip ? 1 : 0;
    for (let x = 0; x < 48; x++) if (sg[y][x] !== '.' && y + dy < 48 && x + dx < 48) { if (y >= hip || b[y + dy][x + dx] === '.' || y <= neck) b[y + dy][x + dx] = sg[y][x]; } }
  const o = blank(); limb(o, [[28, 24], [29, 28], [28, 31]], 1.6, 'back', 1.8); paste(o, seal(b));
  limb(o, [[30, 24], [32.5, 27.5 + d / 2], [31.5, 31 + d]], 1.6, 'front', 1.9); return ground(prune(seal(o))); }
const B7 = [cell(1), cel1(), cel2(), fists(), five(), knees(), brush(0), brush(2.5)];
module.exports = B7;
