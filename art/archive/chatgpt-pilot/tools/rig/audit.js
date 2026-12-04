// shading balance (C6), holes count (C3), raised-arm length (C1) per cell
const K = require('./kit'); const S = require(require('path').resolve(process.argv[2])); const N = S.length;
function stats(g) { const c = { '#': 0, d: 0, m: 0, a: 0, h: 0 }; let holes = 0;
  // holes: transparent pixels not reachable from the cell edge
  const seen = Array.from({ length: 48 }, () => Array(48).fill(false)), q = [];
  for (let i = 0; i < 48; i++) for (const [x, y] of [[i, 0], [i, 47], [0, i], [47, i]]) if (g[y][x] === '.' && !seen[y][x]) { seen[y][x] = true; q.push([x, y]); }
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < 48 && Y < 48 && !seen[Y][X] && g[Y][X] === '.') { seen[Y][X] = true; q.push([X, Y]); } } }
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const ch = g[y][x]; if (ch === '.') { if (!seen[y][x]) holes++; } else c[ch]++; }
  const fill = c.d + c.m + c.a + c.h; return { fill, a: Math.round(100 * c.a / fill), h: Math.round(100 * c.h / fill), m: Math.round(100 * (c.m + c.d) / fill), holes }; }
S.forEach((g, i) => console.log('cell', i + 1, JSON.stringify(stats(g))));
