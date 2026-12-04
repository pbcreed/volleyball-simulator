// tone down highlights to a target share of the body: keep the 'h' pixels closest to the lit edge
// (nearest empty or outline pixel straight up or to the right), turn the rest into the main tone 'a'
function tone(g, target = 0.15) { const o = g.map(r => r.slice()); let fill = 0; const H = [];
  const dist = (x, y) => { let d = 99; for (const [a, b] of [[0, -1], [1, 0]]) for (let k = 1; k < 48; k++) { const X = x + a * k, Y = y + b * k; const c = g[Y] && g[Y][X]; if (c === undefined || c === '.' || c === '#') { d = Math.min(d, k); break; } } return d; };
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const c = g[y][x]; if (c !== '.' && c !== '#') fill++; if (c === 'h') H.push([dist(x, y), y, x]); }
  const n = Math.round(fill * target); if (H.length <= n) return o;
  H.sort((p, q) => p[0] - q[0] || p[1] - q[1]); H.slice(n).forEach(([, y, x]) => { o[y][x] = 'a'; }); return o; }
module.exports = tone;
