// face edits: happy closed eyes (an upturned arc) and shut eyes (a short flat line)
const skin = (g, x, y) => { g[y][x] = 'h'; };
function happySide(g, x, y0) {   // side-view eye: a 3 px column at (x, y0..y0+2) becomes an arc; the far eye is closed too
  for (let k = 0; k < 3; k++) skin(g, x, y0 + k); [[x - 1, y0 + 2], [x, y0 + 1], [x + 1, y0 + 1], [x + 2, y0 + 2]].forEach(([a, b]) => { g[b][a] = '#'; });
  return g; }
module.exports = { happySide, skin };
