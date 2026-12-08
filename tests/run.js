// Runs the test suite: every check, or only the ones named.
//   npm test                         all checks, one at a time
//   npm test -- save-reload          one check (any of the names below)
//   TEST_JOBS=2 npm test             two at a time, only on a machine with plenty of memory:
//                                    highlights simulates a whole career and its browser
//                                    reaches about 2.7 GB (two at a time ran out of memory on 8 GB)
// Each check runs in its own process with its own browser, so they can't share state.
// Output is printed per check when it finishes, followed by a timing table.
'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');

// Longest first, so the slow ones start early.
const ALL = ['block-timing', 'save-reload', 'highlights', 'stage-looks', 'match-dice', 'spatial', 'key-rally', 'key-rally-predict', 'key-rally-ui', 'key-rally-motion', 'ai-iq', 'engine', 'world', 'save-safety', 'no-duplicates', 'save-migrate', 'build-current', 'art-palette', 'playtest-prep'];
const pick = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const unknown = pick.filter((n) => !ALL.includes(n));
if (unknown.length) { console.error('Unknown check(s): ' + unknown.join(', ') + '\nKnown: ' + ALL.join(', ')); process.exit(2); }
const list = pick.length ? ALL.filter((n) => pick.includes(n)) : ALL;
const jobs = Math.max(1, +(process.env.TEST_JOBS || 1));

function runOne(name) {
  return new Promise((done) => {
    const t0 = Date.now(), out = [];
    const p = spawn(process.execPath, [path.join(__dirname, name + '.js')], { stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', (d) => out.push(d)); p.stderr.on('data', (d) => out.push(d));
    p.on('close', (code) => {
      const s = (Date.now() - t0) / 1000;
      process.stdout.write('\n===== ' + name + ' (' + s.toFixed(1) + ' s, ' + (code === 0 ? 'passed' : 'FAILED') + ')\n' + Buffer.concat(out).toString());
      done({ name, code, s });
    });
  });
}

(async () => {
  const t0 = Date.now(), res = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, list.length) }, async () => {
    while (next < list.length) res.push(await runOne(list[next++]));
  }));
  console.log('\n===== Summary (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s total, ' + jobs + ' at a time)');
  list.forEach((n) => { const r = res.find((x) => x.name === n); console.log('  ' + (r.code === 0 ? 'pass' : 'FAIL') + '  ' + r.s.toFixed(1).padStart(6) + ' s  ' + n); });
  process.exit(res.some((r) => r.code !== 0) ? 1 : 0);
})();
