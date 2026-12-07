// The game's source lives in src/ as numbered parts; game/index.html is those parts joined, unchanged.
// Shared by tools/build.js, tools/split.js, tools/code-map.js and the checks.
//   parts()          the part files in order (src/*.html|css|js, sorted by name)
//   joined()         the parts joined into one string: what game/index.html must be
//   where(line)      a line number in game/index.html -> { file: 'src/15-....js', line: 12 }
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const GAME = path.join(ROOT, 'game', 'index.html');

function parts() {
  return fs.readdirSync(SRC).filter((f) => /^\d\d[a-z]?-[a-z0-9-]+\.(html|css|js)$/.test(f)).sort()
    .map((f) => ({ name: f, file: path.join(SRC, f), rel: 'src/' + f }));
}
function read(p) { return fs.readFileSync(p.file, 'utf8'); }
function joined() { return parts().map(read).join(''); }

function where(line) {
  const ps = parts();
  let first = 1;
  for (let i = 0; i < ps.length; i++) {
    const n = read(ps[i]).split('\n').length - 1;   // every part but the last ends with a newline
    if (line < first + n || i === ps.length - 1) return { file: ps[i].rel, line: line - first + 1 };
    first += n;
  }
  return { file: 'game/index.html', line };
}

module.exports = { ROOT, SRC, GAME, parts, read, joined, where };
