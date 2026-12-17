// Prints a map of the game's source (the parts in src/): every section comment and every function,
// with its file and line number, so an assistant can open the right part instead of reading them all.
//   npm run map                 the whole map (~900 lines)
//   npm run map -- train        only sections and functions whose name contains "train" (any case)
//   npm run map -- --sections   section headings only
//   npm run map -- --sizes      every part's size, marking the ones over the 80 KB split limit (AGENTS.md)
// Generated fresh each time from the current file, so it's never out of date. Nothing is committed.
'use strict';

const args = process.argv.slice(2);
const sectionsOnly = args.includes('--sections');
const filter = (args.find((a) => !a.startsWith('--')) || '').toLowerCase();
const { parts, read } = require('./source');

if (args.includes('--sizes')) {
  const LIMIT = 80 * 1024, EXEMPT = /19-mannequin-sheet/;
  parts().map((p) => ({ rel: p.rel, kb: Buffer.byteLength(read(p)) / 1024 }))
    .sort((a, b) => b.kb - a.kb)
    .forEach((p) => console.log(p.kb.toFixed(0).padStart(5) + ' KB  ' + p.rel +
      (p.kb * 1024 > LIMIT ? (EXEMPT.test(p.rel) ? '  (data, exempt)' : '  over the limit: split before adding a feature') : '')));
  process.exit(0);
}

const SECTION = /^\s*\/\*\s*[=\-]{3,}\s*(.+?)\s*[=\-]{3,}/;   // /* ===== name ===== */ or /* ---- name ----
const FUNC = /^\s*function\s+([A-Za-z0-9_$]+)\s*\(/;
let section = '(top)', shown = 0, printedSection = null, file = '', printedFile = null;
const fileHead = () => { if (printedFile !== file) { console.log('\n## ' + file); printedFile = file; printedSection = null; } };

parts().forEach((p) => { file = p.rel; read(p).split('\n').forEach((text, i) => {
  const s = text.match(SECTION);
  if (s) {
    section = s[1].replace(/\s*\*\/\s*$/, '').slice(0, 100);
    if (sectionsOnly && (!filter || section.toLowerCase().includes(filter))) { fileHead(); console.log(String(i + 1).padStart(6) + '  ' + section); shown++; }
    return;
  }
  if (sectionsOnly) return;
  const f = text.match(FUNC);
  if (!f) return;
  if (filter && !f[1].toLowerCase().includes(filter) && !section.toLowerCase().includes(filter)) return;
  fileHead();
  if (printedSection !== section) { console.log('== ' + section); printedSection = section; }
  console.log(String(i + 1).padStart(6) + '  ' + f[1]);
  shown++;
}); });
if (!shown) console.log('Nothing matched "' + filter + '".');
