// Engine on its own: the match engine plays real seeded matches in plain Node, with no browser and no page.
//  1. Only the engine and the core it builds on are loaded: the src/ parts numbered 10 to 16 (abilities, body, state,
//     simulation, spatial model, volleyball IQ, attack and defense). No screen, playback or career part.
//  2. While the matches play, nothing outside those parts is touched: no page, no storage, no timers, no screen code.
//     A future change that makes the engine call the page (or a function that lives in a screen part) fails here.
//  3. The results are exactly the browser's: two cells of the match-stats grid, compared count for count with
//     reports/match-stats/baseline.json (the same seeds give the same matches).
// Parts 10 to 12 also set up page things when they load (tooltip listeners, the wardrobe button), so loading them gets
// a stand-in page; only what happens after loading counts. tipHide, which part 10 hands to a listener, lives in src/34.
// Run: node tests/engine.js   (about 10 s, no browser)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parts, read } = require('../tools/source');
const { grid } = require('../tools/match-stats/cells');
const { pageCode } = require('../tools/match-stats/page');

const root = path.join(__dirname, '..');
const CELLS = ['f 24 typ opp+0 rand mixed', 'm 30 typ opp+0 rand mixed'];
const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };

// 1. the engine parts, joined in order, inside one function like the game's own script
const engine = parts().filter((p) => /^1[0-6][a-z]?-.*\.js$/.test(p.name));
let code = engine.map(read).join('');
if (!/^\(function \(\) \{/.test(code)) throw new Error(engine[0].rel + ' no longer opens the game script');
code = code.replace(/^\(function \(\) \{/, '');
const body = pageCode.toString();
code += '\n' + body.slice(body.indexOf('{') + 1, body.lastIndexOf('}'));

// stand-ins for everything a browser would provide; each one notes when it is used
let loaded = false;
const touched = new Set();
const stub = (name) => new Proxy(function () {}, {
  get: (t, k) => { if (k === Symbol.toPrimitive) return () => 0; if (loaded) touched.add(name + '.' + String(k)); return stub(name + '.' + String(k)); },
  apply: () => { if (loaded) touched.add(name + '()'); return stub(name + '()'); },
  construct: () => { if (loaded) touched.add('new ' + name); return stub(name); }
});
const out = {};
const win = new Proxy(out, { get: (t, k) => { if (k !== 'matchStats' && loaded) touched.add('window.' + String(k)); return t[k]; } });
const clock = { now: () => Number(process.hrtime.bigint() / 1000n) / 1000 };   // match-stats times each cell; not the engine
const G = { window: win, performance: clock, tipHide: function () {} };
['document', 'localStorage', 'sessionStorage', 'navigator', 'location', 'history', 'screen', 'fetch', 'setTimeout', 'clearTimeout',
  'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'getComputedStyle', 'addEventListener',
  'Image', 'Audio', 'AudioContext', 'HTMLElement', 'HTMLSelectElement', 'HTMLInputElement', 'Event', 'CustomEvent', 'console'
].forEach((k) => { G[k] = stub(k); });
const names = Object.keys(G);

let fn;
try {
  fn = vm.runInThisContext('(function (' + names.join(', ') + ') {' + code + '\n})', { filename: 'src/10-16 (engine)' });
  fn.apply(null, names.map((k) => G[k]));
  check(engine.length >= 7 && typeof out.matchStats === 'object', engine.length + ' parts (' + engine[0].name + ' to ' + engine[engine.length - 1].name + ') load on their own');
} catch (e) {
  const m = /^(\w+) is not defined/.exec(e.message);
  check(false, 'the engine parts load on their own: ' + e.message + (m ? ' (it lives outside src/10-16: npm run map -- ' + m[1] + ')' : ''));
}

if (out.matchStats) {
  loaded = true;
  const base = JSON.parse(fs.readFileSync(path.join(root, 'reports', 'match-stats', 'baseline.json'), 'utf8'));
  for (const id of CELLS) {
    const cell = grid().find((c) => c.id === id), want = base.cells.find((x) => x.cell.id === id);
    if (!cell || !want) { check(false, 'cell "' + id + '" is in the grid and the baseline'); continue; }
    const t0 = Date.now();
    let raw = null, err = '';
    try { raw = out.matchStats.run(cell, base.matchesPerCell * (cell.mult || 1), { spatial: true, classic: false, iqOff: '' }); }
    catch (e) { const m = /^(\w+) is not defined/.exec(e.message); err = e.message + (m ? ' (the engine called something outside src/10-16: npm run map -- ' + m[1] + ')' : ''); }
    if (!raw) { check(false, id + ': matches play: ' + err); continue; }
    const got = Object.assign({}, raw, { ms: undefined, sp: undefined });
    const same = JSON.stringify(got) === JSON.stringify(want.raw);
    let detail = '';
    if (!same) {
      const diff = Object.keys(want.raw).filter((k) => JSON.stringify(got[k]) !== JSON.stringify(want.raw[k]));
      detail = ': differs in ' + diff.slice(0, 6).join(', ') + ' (if the change is meant to move the numbers, rewrite the baseline: npm run stats -- --write)';
    }
    check(same, id + ': ' + raw.matches + ' matches, ' + raw.rallies + ' rallies, identical to the baseline (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)' + detail);
  }
  check(touched.size === 0, 'nothing outside the engine was used during the matches' + (touched.size ? ': ' + Array.from(touched).slice(0, 8).join(', ') : ''));
}

if (fails.length) { console.log('\n' + fails.length + ' FAILED'); process.exit(1); }
console.log('\nengine: all checks passed');
