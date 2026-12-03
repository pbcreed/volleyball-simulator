// add highlights to a flat frame: the main-tone pixels nearest the lit edge (empty or outline straight up or to the right) become 'h' until they are `target` of the body
function lit(g, target = 0.13) { const o = g.map(r => r.slice()); let fill = 0, h = 0; const A = [];
  const dist = (x, y) => { let d = 99; for (const [a, b] of [[0, -1], [1, 0]]) for (let k = 1; k < 48; k++) { const c = g[y + b * k] && g[y + b * k][x + a * k]; if (c === undefined || c === '.' || c === '#') { d = Math.min(d, k); break; } } return d; };
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const c = g[y][x]; if (c !== '.' && c !== '#') fill++; if (c === 'h') h++; if (c === 'a') A.push([dist(x, y), y, x]); }
  const need = Math.round(fill * target) - h; A.sort((p, q) => p[0] - q[0] || p[1] - q[1]); A.slice(0, Math.max(0, need)).forEach(([, y, x]) => { o[y][x] = 'h'; }); return o; }
module.exports = lit;
