const S = require('../s27.json');
const PAL = { '#1b2340': '#', '#535363': 'd', '#74747f': 'm', '#a4a4b0': 'a', '#d4d4dc': 'h' };
const g = n => { const c = n - 1, o = []; for (let y = 0; y < 48; y++) { o.push([]); for (let x = 0; x < 48; x++) { const i = ((Math.floor(c / 4) * 48 + y) * S.W + (c % 4) * 48 + x) * 4; o[y].push(S.d[i + 3] < 128 ? '.' : PAL['#' + [0, 1, 2].map(k => S.d[i + k].toString(16).padStart(2, '0')).join('')]); } } return o; };
const f = require('./b5.js');
module.exports = [f[3], g(4), f[6], g(7), f[7], g(8)];
