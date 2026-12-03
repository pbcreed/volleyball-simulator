const K = require('./kit'); const S = require('../b4.json');
const PAL = { '#1b2340': '#', '#535363': 'd', '#74747f': 'm', '#a4a4b0': 'a', '#d4d4dc': 'h' };
function gcell(n) { const c = n - 1, g = []; for (let y = 0; y < 48; y++) { g.push([]); for (let x = 0; x < 48; x++) { const i = ((Math.floor(c / 4) * 48 + y) * S.W + (c % 4) * 48 + x) * 4; g[y].push(S.d[i + 3] < 128 ? '.' : PAL['#' + [0, 1, 2].map(k => S.d[i + k].toString(16).padStart(2, '0')).join('')] || '?'); } } return g; }
module.exports = { gcell };
if (require.main === module) for (const n of process.argv.slice(2).map(Number)) { console.log('cell', n); gcell(n).forEach((r, y) => { const s = r.join(''); if (/[^.]/.test(s)) console.log(String(y).padStart(2), s.slice(6, 46)); }); }
