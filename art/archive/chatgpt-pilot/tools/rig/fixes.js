// leftovers: happy faces on the celebrations (batch 7 cells 2-5), shut eyes and a cleaner neck on the dive on the sand (batch 8 cell 7)
const { happySide } = require('./faces'); const K = require('./kit');
const b7 = require('./b7.js').map(g => g.map(r => r.slice())), b8 = require('./b8.js').map(g => g.map(r => r.slice()));
happySide(b7[1], 29, 17);            // celebrate 1 (master 3 head)
(g => { g[10][29] = 'a'; g[9][28] = '#'; g[9][29] = '#'; g[10][27] = '#'; g[10][30] = '#'; })(b7[2]);   // celebrate 2, turned face
happySide(b7[3], 28, 13);            // fists up
happySide(b7[4], 28, 13);            // high five
// dive on the sand: eyes shut (a flat line), the stray bump on the back smoothed, the neck seam tidied
(g => { for (let y = 24; y <= 26; y++) for (let x = 35; x <= 36; x++) g[y][x] = 'h'; g[25][34] = 'a'; g[25][35] = '#'; g[25][36] = '#'; g[24][37] = 'a';
  g[29][17] = '.'; g[30][17] = '#'; })(b8[6]);
module.exports = { b7, b8 };
