// Copies game/index.html back into the parts in src/, for when someone edited the joined file directly
// (another assistant, a live-page sync, a merge). The inverse of tools/build.js.
//   npm run split
// Each part starts at its current first line: the cut points are found by searching game/index.html,
// in order, for each part's first line. Your edits land in whichever part their lines fall in.
// If a part's first line was changed or removed in game/index.html, it stops and says which one.
'use strict';
const fs = require('node:fs');
const { GAME, parts, read } = require('./source');

const text = fs.readFileSync(GAME, 'utf8');
const lines = text.split('\n');
const list = parts();
const starts = [];
let from = 0;
for (const p of list) {
  const first = read(p).split('\n')[0];
  const at = starts.length === 0 ? 0 : lines.indexOf(first, from);
  if (at < 0) {
    console.error('Could not find where ' + p.rel + ' starts. Its first line is:\n  ' + first.slice(0, 120) +
      '\nThat line was changed or removed in game/index.html. Put it back (or edit src/ directly), then run npm run split again.');
    process.exit(1);
  }
  starts.push(at); from = at + 1;
}
const chunks = list.map((p, i) => {
  const end = i + 1 < list.length ? starts[i + 1] : lines.length;
  return lines.slice(starts[i], end).join('\n') + (i + 1 < list.length ? '\n' : '');
});
if (chunks.join('') !== text) { console.error('Split check failed: the parts would not join back into game/index.html. Nothing written.'); process.exit(1); }
let changed = 0;
list.forEach((p, i) => { if (read(p) !== chunks[i]) { fs.writeFileSync(p.file, chunks[i]); changed++; console.log('  updated ' + p.rel); } });
console.log(changed ? 'Copied game/index.html into ' + changed + ' part(s) in src/.' : 'src/ already matches game/index.html.');
