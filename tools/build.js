// Joins the parts in src/ into game/index.html, the one file the game ships as.
//   npm run build              write game/index.html from src/
//   npm run build -- --check   only check that game/index.html matches src/ (used by `npm test`)
// The parts are joined exactly as they are: nothing is added, removed or reordered.
// One part, src/10a-patch-notes.js, is generated from docs/patch-notes.md (tools/patch-notes.js) before joining.
'use strict';
const fs = require('node:fs');
const { GAME, parts, joined } = require('./source');
const patchNotes = require('./patch-notes');

// The player version and patch notes come from docs/patch-notes.md: refresh (or, with --check, verify) their part first.
if (process.argv.includes('--check')) {
  if (fs.readFileSync(patchNotes.OUT, 'utf8') !== patchNotes.generate()) { console.error('src/10a-patch-notes.js does not match docs/patch-notes.md.\n  Run: npm run build'); process.exit(1); }
} else fs.writeFileSync(patchNotes.OUT, patchNotes.generate());
const out = joined();

// --tester: a copy for invited testers at dist/volley-tester.html. Personal features are gone and there is no switch; game/index.html is not touched.
if (process.argv.includes('--tester')) {
  const flag = 'var TESTER_BUILD = false;';
  if (out.split(flag).length !== 2) { console.error('Expected exactly one "' + flag + '" in the source.'); process.exit(1); }
  const dir = require('node:path').join(require('node:path').dirname(GAME), '..', 'dist');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(require('node:path').join(dir, 'volley-tester.html'), out.replace(flag, 'var TESTER_BUILD = true;'));
  console.log('Wrote dist/volley-tester.html (tester build).');
  process.exit(0);
}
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
