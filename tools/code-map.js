// Prints a map of game/index.html: every section comment and every function, with line numbers,
// so an assistant can jump to the right place instead of reading the whole file (it's ~270k tokens).
//   npm run map                 the whole map (~900 lines)
//   npm run map -- train        only sections and functions whose name contains "train" (any case)
//   npm run map -- --sections   section headings only
// Generated fresh each time from the current file, so it's never out of date. Nothing is committed.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const sectionsOnly = args.includes('--sections');
const filter = (args.find((a) => !a.startsWith('--')) || '').toLowerCase();
const lines = fs.readFileSync(path.join(__dirname, '..', 'game', 'index.html'), 'utf8').split('\n');

const SECTION = /^\s*\/\*\s*[=\-]{3,}\s*(.+?)\s*[=\-]{3,}/;   // /* ===== name ===== */ or /* ---- name ----
const FUNC = /^\s*function\s+([A-Za-z0-9_$]+)\s*\(/;
let section = '(top)', shown = 0, printedSection = null;

lines.forEach((text, i) => {
  const s = text.match(SECTION);
  if (s) {
    section = s[1].replace(/\s*\*\/\s*$/, '').slice(0, 100);
    if (sectionsOnly && (!filter || section.toLowerCase().includes(filter))) { console.log(String(i + 1).padStart(6) + '  ' + section); shown++; }
    return;
  }
  if (sectionsOnly) return;
  const f = text.match(FUNC);
  if (!f) return;
  if (filter && !f[1].toLowerCase().includes(filter) && !section.toLowerCase().includes(filter)) return;
  if (printedSection !== section) { console.log('\n== ' + section); printedSection = section; }
  console.log(String(i + 1).padStart(6) + '  ' + f[1]);
  shown++;
});
if (!shown) console.log('Nothing matched "' + filter + '".');
