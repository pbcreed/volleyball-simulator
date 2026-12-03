// Batch 5 draft v2: the run built from ChatGPT's approach steps (master 10 and 11); passing frames reuse their upper bodies with drawn legs
const K = require('./kit'); const { cell, blank, clear, seal, prune, ground, paste, limb, copy } = K;
const F = require('./frames.js');
function down(g) { const o = copy(g); o.splice(32, 1); o.unshift(Array(48).fill('.')); return o; }   // bob down 1 px: knees bend
function upper(n, cut) { const g = cell(n); clear(g, (x, y) => y > cut); return g; }
function pass(n, cut, hip, planted, swing) { const g = blank();
  const leg = (pts, mode) => { limb(g, pts, [2.1, 1.9, 1.8], mode); const e = pts[pts.length - 1]; limb(g, [e, [e[0] + 2, e[1] + 0.5]], 1.6, mode); };
  leg(swing.pts, swing.mode === 'front' ? 'back' : 'back');
  const u = upper(n, cut); limb(u, [[hip[0] - 1, cut - 1], [hip[0] + 2, cut - 1]], 3, 'front'); paste(g, seal(u));
  leg(planted.pts, planted.mode); if (swing.mode === 'front') leg(swing.pts, 'front');
  return ground(prune(g)); }
const m10 = cell(10), m11 = cell(11);
function leg(g, pts, mode) { limb(g, pts, [2.1, 1.9, 1.8], mode); const e = pts[pts.length - 1]; limb(g, [e, [e[0] + 2, e[1] + 0.5]], 1.6, mode); }
// passing A (from step A, master 10): the trailing dark leg is removed and swings through, knee forward; the front leg moves under the hips
function passA() { const g = copy(m10), plant = blank();
  for (let y = 30; y < 48; y++) for (let x = 20; x < 48; x++) if (g[y][x] !== '.') plant[y][x] = g[y][x];
  clear(g, (x, y) => y >= 29 && (y >= 30 || x <= 20));
  const o = blank(); leg(o, [[22, 30], [26, 32.5], [23.5, 35.5]], 'back'); paste(o, seal(g)); paste(o, plant, -3, 0); return ground(prune(seal(o))); }
// passing B (from step B, master 11): the dark front leg is planted under the hips, the light leg swings through in front, knee high
function passB() { const g = copy(m11), plant = blank();
  for (let y = 29; y < 48; y++) for (let x = 25; x < 48; x++) if (g[y][x] !== '.') plant[y][x] = g[y][x];
  clear(g, (x, y) => y >= 29);
  const o = blank(); paste(o, plant, -4, 0); paste(o, seal(g)); leg(o, [[23, 29], [28, 30.5], [25.5, 34.5]], 'front'); return ground(prune(seal(o))); }
function legsArt(n, cut, x0, rows) { const g = cell(n); clear(g, (x, y) => y > cut);
  for (const y in rows) rows[y].split('').forEach((c, i) => { if (c !== '.') g[+y][x0 + i] = c; else if (g[+y][x0 + i] !== undefined && +y > cut) g[+y][x0 + i] = '.'; });
  return ground(prune(g)); }
// passing A: light leg planted under the hips, dark leg swinging through behind it, knee forward, foot trailing
const p3 = legsArt(10, 27, 18, {
  28: '...#aaahh#m##..',
  29: '...#aaahh#mmm#.',
  30: '...#aaahh#mmmm#',
  31: '..##aaahh##mmd#',
  32: '.##d#aaah#.#dd#',
  33: '#mm##aaah#..##.',
  34: '#dm##aaah#.....',
  35: '.##.#aaahh#....',
  36: '....#daaaah#...',
  37: '....########...' });
// passing B: dark leg planted under the hips, pushing slightly back; light leg swinging through in front, thigh forward, shin hanging down
const p6 = legsArt(11, 28, 18, {
  29: '..#mm#aaaah#....',
  30: '..#mm#aaaaah#...',
  31: '.#mm##.#aaaah#..',
  32: '.#mm#..##aaaah#.',
  33: '#mmm#...#haaa#..',
  34: '#mm#....#aaa#...',
  35: '#dmm#...#aam#...',
  36: '#dmmm#...###....',
  37: '######..........' });
const B5 = [cell(1), m10, down(m10), p3, m11, down(m11), p6, F.batches[5][7]];
module.exports = B5; module.exports.batches = { '5-claude': B5 };
