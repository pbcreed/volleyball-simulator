// Fails if a function is declared twice in the same scope of game/index.html (reported as src/ part and line),
// or if a name the whole game shares (a top-level var or function inside the game's one wrapper) is declared twice.
// A second top-level `var X` silently replaces the first at load, as REAL did in K4b (it broke saves with real weeks).
// JavaScript silently keeps only the last declaration, so an earlier copy never runs: anyone who
// edits it sees no effect. (The Dec 6 audit found 16 such dead copies, including renderCM.)
// Fast and browser-free: it reads the file's indentation, which the game keeps consistent
// (two spaces per level, one statement per line for multi-line functions).
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'game', 'index.html'), 'utf8');
const start = html.indexOf('\n<script>');
const end = html.indexOf('\n</script>', start);
if (start < 0 || end < 0) { console.error('Could not find the game script.'); process.exit(1); }
const lines = html.slice(start, end).split('\n');
const lineOffset = html.slice(0, start).split('\n').length - 1;

const { where } = require('../tools/source');
const at = (n) => { const w = where(n); return w.file + ':' + w.line; };

const FUNC = /^(\s*)function\s+([A-Za-z0-9_$]+)\s*\(/;
const VARF = /^(\s*)var\s+([A-Za-z0-9_$]+)\s*=\s*function\b/;
const stack = [{ indent: -1, names: new Map() }];   // one entry per open multi-line function
const dups = [];
let declared = 0;
// The names a `var` line declares, skipping anything inside brackets or strings (one-line declarations; the game
// keeps its top-level vars on one line each, and a continued line only adds values, not new names at its start).
function topNames(decl) {
  const out = []; let depth = 0, cur = '', q = null;
  for (let k = 0; k < decl.length; k++) {
    const ch = decl[k];
    if (q) { if (ch === '\\') k++; else if (ch === q) q = null; continue; }
    if (ch === "'" || ch === '"') { q = ch; continue; }
    if (ch === '/' && decl[k + 1] === '/') break;
    if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) depth--;
    else if (depth === 0 && (ch === ',' || ch === ';')) { out.push(cur); cur = ''; if (ch === ';') break; continue; }
    if (depth === 0) cur += ch;
  }
  out.push(cur);
  return out.map((d) => d.split('=')[0].trim()).filter((n) => /^[A-Za-z_$][\w$]*$/.test(n));
}

lines.forEach((text, i) => {
  if (!text.trim()) return;
  const indent = text.length - text.trimStart().length;
  while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop();
  if (stack.length === 2 && indent === 2 && /^  var /.test(text)) {   // a shared top-level name
    const scope = stack[1].names, line = lineOffset + i + 1;
    topNames(text.slice(6)).forEach((n) => {
      if (scope.has(n)) dups.push(n + ': ' + at(scope.get(n)) + ' and ' + at(line));
      else scope.set(n, line);
      declared++;
    });
    if (/\bfunction\b[^{}]*\{\s*$/.test(text)) stack.push({ indent: indent, names: new Map() });
    return;
  }
  const m = text.match(FUNC) || text.match(VARF);
  if (m) {
    const scope = stack[stack.length - 1].names, line = lineOffset + i + 1;
    if (scope.has(m[2])) dups.push(m[2] + ': ' + at(scope.get(m[2])) + ' and ' + at(line));
    else scope.set(m[2], line);
    declared++;
  }
  if (/\bfunction\b[^{}]*\{\s*$/.test(text)) stack.push({ indent: indent, names: new Map() });
});

if (dups.length) {
  console.log('FAIL: ' + dups.length + ' name(s) declared twice in the same scope (only the last copy counts):');
  dups.forEach((d) => console.log('  ' + d));
  process.exit(1);
}
console.log('ok: ' + declared + ' functions and shared names, no duplicates');
