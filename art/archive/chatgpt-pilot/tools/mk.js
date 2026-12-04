// Builds the pilot mannequin (48x48) from ChatGPT's 3.png silhouette, bald head drawn by rule.
const fs = require('fs'); const r = require(__dirname + '/h.json'); const W = 48, d = r.d;
const hex = i => '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
const G = { o: '#3a3a48', l: '#d4d4dc', m: '#a4a4b0', k: '#74747f', w: '#ffffff' };
const LUM = { '#ffc18d': 'l', '#f7f3e8': 'l', '#f46a55': 'l', '#e59a69': 'm', '#d8463b': 'm', '#a6adc3': 'm', '#46516e': 'm', '#ac6949': 'k', '#8e3039': 'k', '#303957': 'k' };
const g = []; for (let y = 0; y < W; y++) { g.push([]); for (let x = 0; x < W; x++) g[y].push('.'); }
// body: rows >= 20 from the original, recoloured to grays
for (let y = 20; y < W; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] < 128) continue; const h = hex(i); g[y][x] = h === '#1b2340' ? 'o' : (LUM[h] || 'k'); }
// bald head: ellipse + jaw
const cx = 27, cy = 13.2, rx = 6.6, ry = 6.4;
const inH = (x, y) => { if (y < 6 || y > 19) return false; const e = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2; if (y >= 17) return x >= 23 && x <= 31 - (y - 17) && e < 1.6; return e < 1; };
for (let y = 5; y < 21; y++) for (let x = 15; x < 36; x++) if (inH(x, y)) g[y][x] = x < 24 || y > 17 ? 'm' : 'l';
for (let y = 5; y < 21; y++) for (let x = 15; x < 36; x++) if (inH(x, y) && (y < 9 && x < 26)) g[y][x] = g[y][x];
// ear + eyes (copied position from the original face)
g[14][24] = 'k'; g[15][24] = 'k'; g[14][25] = 'm';
g[14][28] = 'w'; g[14][29] = 'o'; g[15][28] = 'w'; g[15][29] = 'o'; g[14][31] = 'w'; g[14][32] = 'o'; g[15][31] = 'w'; g[15][32] = 'o';
g[17][30] = 'k';
// outline the head
const H2 = g.map(r => r.slice());
for (let y = 4; y < 21; y++) for (let x = 14; x < 37; x++) if (g[y][x] === '.') { let n = false; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { if (inH(x + a, y + b)) n = true; }); if (n) H2[y][x] = 'o'; }
const rows = H2.map(r => r.join(''));
fs.writeFileSync('mannequin.json', JSON.stringify({ rows, pal: G }));
console.log(rows.slice(3, 40).join('\n'));
