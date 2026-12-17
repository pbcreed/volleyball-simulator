// Turns docs/patch-notes.md (the one home of the player version and patch notes) into src/10a-patch-notes.js.
//   node tools/patch-notes.js           write the part
//   node tools/patch-notes.js --check   only check that it is current (tools/build.js --check calls this)
// Format of docs/patch-notes.md: newest first; each version is "## 0.12.0 · Dec 14 2026" followed by "- " lines.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const SRC = path.join(__dirname, '..', 'docs', 'patch-notes.md');
const OUT = path.join(__dirname, '..', 'src', '10a-patch-notes.js');

function generate() {
  const versions = [];
  fs.readFileSync(SRC, 'utf8').split('\n').forEach((line) => {
    const h = /^## (\d+\.\d+\.\d+) \u00b7 (.+?)\s*$/.exec(line);
    if (h) { versions.push({ v: h[1], d: h[2], l: [] }); return; }
    const b = /^- (.+?)\s*$/.exec(line);
    if (b && versions.length) versions[versions.length - 1].l.push(b[1]);
  });
  if (!versions.length) throw new Error('docs/patch-notes.md has no "## x.y.z \u00b7 Month D YYYY" heading.');
  versions.forEach((x) => { if (!x.l.length) throw new Error('Version ' + x.v + ' in docs/patch-notes.md has no "- " lines.'); });
  const esc = (s) => JSON.stringify(s).replace(/\u00b7/g, '\\u00b7').replace(/[\u2028\u2029]/g, '');
  const top = versions[0];
  return '  /* ---- GENERATED from docs/patch-notes.md by tools/patch-notes.js (run `npm run build`). Do not edit by hand. ---- */\n' +
    '  var GAME_VERSION = ' + esc(top.v) + ';   // the player-facing version: 0.MINOR.PATCH until release. Not the save version.\n' +
    '  var GAME_DATE = ' + esc(top.d) + ';\n' +
    '  var GAME_BUILD = \'Playtest \' + GAME_VERSION + \' \\u00b7 \' + GAME_DATE;   // shown on the main menu and in Options, and in the feedback report\n' +
    '  var PATCH_NOTES = ' + JSON.stringify(versions) + ';\n';
}

if (require.main === module) {
  const out = generate();
  const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : null;
  if (process.argv.includes('--check')) {
    if (now === out) process.exit(0);
    console.error('src/10a-patch-notes.js does not match docs/patch-notes.md. Run: npm run build'); process.exit(1);
  }
  if (now !== out) { fs.writeFileSync(OUT, out); console.log('Wrote src/10a-patch-notes.js (version ' + out.match(/GAME_VERSION = "([^"]+)"/)[1] + ').'); }
}
module.exports = { generate, OUT };
