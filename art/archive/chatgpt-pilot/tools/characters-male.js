// One dressed character per female base, all made by editing 4.png (rules S10): the base's row/column edits,
// a hairstyle edit (ponytail / bun / short) and colour swaps from the template ramps.
const fs = require('fs'); const S = require('./s22.json');
const hx = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
const OL = '#1b2340', HAIR = ['#ac6949', '#814a36', '#57332d', '#38232b'];
function start() { const G = []; for (let y = 0; y < 48; y++) { G.push([]); for (let x = 0; x < 48; x++) { const i = (y * 48 + x) * 4; G[y].push(S.d[i + 3] < 128 ? null : hx(S.d[i], S.d[i + 1], S.d[i + 2])); } } return G; }
// mark which pixels are hair (so recolouring can tell hair highlight #ac6949 from skin shadow)
function hairMask(G) { return G.map((r, y) => r.map((v, x) => !!v && y < 15 && (HAIR.includes(v) || (v === '#d8463b' && y < 13)))); }
function removePonytail(G, M) { for (let y = 0; y < 22; y++) for (let x = 0; x <= (y <= 8 ? 24 : 20); x++) { const v = G[y][x]; if (v && (HAIR.includes(v) || v === '#d8463b' || v === OL)) { G[y][x] = null; M[y][x] = false; } }
  for (let y = 0; y < 14; y++) for (let x = 0; x < 48; x++) if (G[y][x] === '#d8463b') G[y][x] = '#57332d';
  const C = G.map(r => r.slice()); for (let y = 0; y < 22; y++) for (let x = 0; x <= 26; x++) if (!G[y][x]) for (const [a, b] of [[1, 0], [0, 1], [0, -1]]) { const v = (G[y + b] || [])[x + a]; if (v && v !== OL) { C[y][x] = OL; break; } }
  C.forEach((r, y) => r.forEach((v, x) => G[y][x] = v));
  for (let x = 20; x <= 25; x++) if (G[9][x] && !G[8][x]) G[8][x] = OL; }
function addBun(G, M) { let top = 99; for (let y = 0; y < 20 && top === 99; y++) for (let x = 23; x <= 29; x++) if (G[y][x]) { top = y; break; }
  const BUN = ['.ooooo.', 'oHhhhdo', 'ohhhhdo', 'ohhhddo', '.ogggo.'], P = { o: OL, H: '#ac6949', h: '#814a36', d: '#57332d', g: 'TIE' }, y0 = Math.max(1, top - 3);
  BUN.forEach((r, j) => r.split('').forEach((ch, i) => { if (ch === '.') return; const x = 23 + i, y = y0 + j; if (ch === 'o' && G[y][x] && G[y][x] !== OL) return; G[y][x] = P[ch]; M[y][x] = ch !== 'o'; })); }
// body edits, applied to the picture and the hair mask together
const rowsOp = (fn) => (G, M) => { fn(G); fn(M); };
const delRows = ys => rowsOp(A => ys.slice().sort((a, b) => b - a).forEach(y => { A.splice(y, 1); A.unshift(Array(48).fill(A === undefined ? null : (typeof A[0][0] === 'boolean' ? false : null))); }));
const dupRows = ys => rowsOp(A => ys.slice().sort((a, b) => b - a).forEach(y => { A.splice(y, 0, A[y].slice()); A.shift(); }));
const colOp = (n, y0 = 20) => (G, M) => { for (let y = y0; y <= 37; y++) { const xx = y >= 29 ? 26 : 27;
  if (n > 0) { let ins = G[y][xx]; if (ins === OL) ins = G[y][xx - 1] && G[y][xx - 1] !== OL ? G[y][xx - 1] : G[y][xx + 1] && G[y][xx + 1] !== OL ? G[y][xx + 1] : null; for (let k = 0; k < n; k++) { G[y].splice(xx, 0, ins); M[y].splice(xx, 0, false); } G[y].length = 48; M[y].length = 48; }
  else { G[y].splice(xx, -n); M[y].splice(xx, -n); while (G[y].length < 48) { G[y].push(null); M[y].push(false); } } } };
const seq = (...fs) => (G, M) => fs.forEach(f => f(G, M));
const BODY = {
  'Adult M short': seq(dupRows([24]), colOp(1, 18)), 'Adult M average': seq(dupRows([33, 24]), colOp(1, 18)), 'Adult M tall': seq(dupRows([33, 30, 24]), colOp(1, 18)),
  'Adult M lean': dupRows([33, 24]), 'Adult M sturdy': seq(dupRows([33, 24]), colOp(2, 18)),
  'Teen M short': delRows([33, 30]), 'Teen M average': delRows([33]), 'Teen M tall': colOp(1, 18) };
// longer shorts (men's cut): the top two thigh rows become shorts
function longShorts(G) { for (const y of [29, 30]) for (let x = 19; x <= 33; x++) { const v = G[y][x]; if (v === '#ffc18d' || v === '#f7f3e8') G[y][x] = '#46516e'; else if (v === '#e59a69' || v === '#ac6949' || v === '#a6adc3') G[y][x] = '#303957'; } }
const SKIN = { light: ['#ffd9b5', '#f0b58c', '#c98a63'], medium: ['#ffc18d', '#e59a69', '#ac6949'], tan: ['#d99a6c', '#b4744d', '#7e4c33'], deep: ['#b97a4f', '#94583a', '#6b3c27'] };
const TEAM = { red: ['#f46a55', '#d8463b', '#8e3039'], blue: ['#5fa3f2', '#3a74d0', '#24448a'], teal: ['#4fd1c0', '#22a093', '#14655f'], gold: ['#ffd76a', '#e5ac33', '#9a6a1c'], purple: ['#c49af5', '#8a5cd0', '#55348a'] };
const SHORTS = { navy: ['#46516e', '#303957'], black: ['#3a3a44', '#24242c'], white: ['#f7f3e8', '#c9c6d6'] };
const HAIRC = { brown: HAIR, blonde: ['#fbe3a0', '#e2b65e', '#b0803a', '#7a522a'], black: ['#66627a', '#3e3a4e', '#211f2c', '#16141e'], red: ['#e87a4a', '#c0502c', '#8a3220', '#5a2016'] };
const CHARS = [
  ['Adult M short', 'short', 'tan', 'red', 'navy', 'black', '#22a093'],
  ['Adult M average', 'short', 'light', 'blue', 'black', 'blonde', '#22a093'],
  ['Adult M tall', 'short', 'deep', 'gold', 'navy', 'black', '#22a093'],
  ['Adult M lean', 'bun', 'medium', 'teal', 'black', 'brown', '#3e3a4e'],
  ['Adult M sturdy', 'short', 'medium', 'purple', 'black', 'red', '#22a093'],
  ['Teen M short', 'short', 'light', 'teal', 'navy', 'brown', '#22a093'],
  ['Teen M average', 'short', 'deep', 'red', 'black', 'black', '#22a093'],
  ['Teen M tall', 'ponytail', 'tan', 'blue', 'white', 'black', '#16141e'],
];
const out = [];
CHARS.forEach(([base, hair, sk, tm, sh, hc, tie]) => {
  const G = start(), M = hairMask(G);
  if (hair !== 'ponytail') removePonytail(G, M);
  longShorts(G);
  BODY[base](G, M);
  if (hair === 'bun') addBun(G, M);
  const map = {}; [[SKIN.medium, SKIN[sk]], [TEAM.red, TEAM[tm]], [SHORTS.navy, SHORTS[sh]]].forEach(([f, t]) => f.forEach((c, i) => map[c] = t[i]));
  const hmap = {}; HAIR.forEach((c, i) => hmap[c] = HAIRC[hc][i]); hmap['#d8463b'] = tie; hmap.TIE = tie;
  const R = G.map((r, y) => r.map((v, x) => !v ? null : v === 'TIE' ? tie : M[y][x] ? (hmap[v] || v) : (map[v] || v)));
  out.push({ base, hair, sk, tm, sh, hc, rows: R });
});
fs.writeFileSync(process.argv[2] || 'chars.json', JSON.stringify(out));
