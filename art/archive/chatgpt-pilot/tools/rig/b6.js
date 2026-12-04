// Batch 6: shuffle x4 from ChatGPT's ready frames (master 2 and 3), legs spread or closed by shearing each leg; idle frames 2-4 from master 1
const K = require('./kit'); const { cell, blank, copy, prune, seal } = K;
function legs(n, s) { const g = cell(n), o = copy(g); const split = 25, top = 30;
  for (let y = top; y < 48; y++) for (let x = 0; x < 48; x++) o[y][x] = '.';
  // back leg first (left of the split), then the front leg on top
  for (const side of [-1, 1]) for (let y = top; y < 48; y++) { const dx = Math.round((y - top) / 7 * s) * side; for (let x = 0; x < 48; x++) { const c = g[y][x]; if (c === '.' || (side < 0 ? x > split : x <= split)) continue; const X = x + dx; if (X >= 0 && X < 48) o[y][X] = c; } }
  return prune(o); }
function breathe(n) { const g = cell(1);
  if (n === 4) { g[13][28] = 'h'; g[15][28] = 'h'; return g; }                    // blink
  const o = blank(); const cut = n === 2 ? 27 : 19;                                // 2: chest and head rise 1 px; 3: only the head stays up (exhaling)
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const c = g[y][x]; if (c === '.') continue; if (y <= cut) { if (y - 1 >= 0) o[y - 1][x] = c; } if (y >= cut) o[y][x] = c; }
  return o; }
const B6 = [cell(1), legs(2, 2), legs(2, -1.5), legs(3, 2), legs(3, -1.5), breathe(2), breathe(3), breathe(4)];
module.exports = B6;
