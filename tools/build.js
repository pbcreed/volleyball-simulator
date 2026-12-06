// Joins the parts in src/ into game/index.html, the one file the game ships as.
//   npm run build              write game/index.html from src/
//   npm run build -- --check   only check that game/index.html matches src/ (used by `npm test`)
// The parts are joined exactly as they are: nothing is added, removed or reordered.
'use strict';
const fs = require('node:fs');
const { GAME, parts, joined } = require('./source');

const out = joined();
const now = fs.existsSync(GAME) ? fs.readFileSync(GAME, 'utf8') : null;

if (process.argv.includes('--check')) {
  if (now === out) { console.log('game/index.html matches src/ (' + parts().length + ' parts).'); process.exit(0); }
  console.error('game/index.html does not match src/.\n' +
    '  You edited src/?            Run: npm run build\n' +
    '  You edited game/index.html? Run: npm run split   (copies your edit back into src/)');
  process.exit(1);
}
if (now === out) { console.log('game/index.html is already up to date.'); process.exit(0); }
fs.writeFileSync(GAME, out);
console.log('Wrote game/index.html from ' + parts().length + ' parts in src/.');
