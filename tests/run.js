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
const ALL = ['block-timing', 'save-reload', 'highlights', 'stage-looks', 'match-dice', 'spatial', 'key-rally', 'key-rally-predict', 'key-rally-ui', 'key-rally-motion', 'match-motion', 'ai-iq', 'engine', 'world', 'partners', 'rivals', 'friend', 'dialogue', 'rival-story', 'partner-story', 'full-player', 'personality', 'save-safety', 'no-duplicates', 'save-migrate', 'build-current', 'art-palette', 'playtest-prep', 'first-guide', 'rename', 'top-bar', 'game-settings', 'match-resume', 'career-key-rally', 'wardrobe', 'career-clock', 'career-dice', 'career-live-box', 'challenge', 'career-extras', 'school-offers', 'reputation', 'coach', 'coach-match-day', 'coach-voice', 'coach-individuals', 'coach-recruiting', 'coach-courts', 'coach-career', 'coach-control', 'coach-college', 'coach-pro', 'coach-depth'];
// --shard I/N runs piece I of N (1-based). Pieces are balanced by run time with a fixed rule, so every check
// lands in exactly one piece. Used by GitHub's save check. Weights are seconds measured on GitHub (main, Dec 16);
// a new check without one counts as 2 s, so give it its measured time once it has run there.
const WEIGHT = { 'highlights': 361, 'block-timing': 202, 'save-reload': 127, 'match-resume': 91, 'stage-looks': 78, 'save-migrate': 74, 'key-rally-ui': 73, 'key-rally': 71, 'challenge': 66, 'ai-iq': 60, 'coach': 48, 'key-rally-motion': 32, 'coach-voice': 27, 'coach-courts': 26, 'school-offers': 24, 'career-clock': 23, 'coach-college': 23, 'career-live-box': 22, 'key-rally-predict': 22, 'coach-control': 20, 'engine': 20, 'career-key-rally': 20, 'career-dice': 19, 'coach-pro': 18, 'coach-recruiting': 16, 'coach-individuals': 15, 'coach-match-day': 15, 'match-motion': 14, 'career-extras': 13, 'coach-career': 13, 'coach-depth': 15, 'save-safety': 13, 'partner-story': 13, 'rival-story': 12, 'first-guide': 11, 'reputation': 8, 'wardrobe': 7, 'playtest-prep': 5, 'top-bar': 4, 'world': 4, 'spatial': 3, 'rename': 3, 'partners': 2, 'rivals': 2, 'friend': 2, 'match-dice': 2, 'build-current': 1, 'full-player': 1, 'personality': 1, 'art-palette': 1, 'no-duplicates': 1 };
const sh = process.argv.indexOf('--shard');
const shard = sh < 0 ? null : process.argv[sh + 1].split('/').map(Number);
if (shard && !(shard[0] >= 1 && shard[0] <= shard[1])) { console.error('Use --shard I/N, for example --shard 1/3'); process.exit(2); }
const pick = process.argv.slice(2).filter((a, i, arr) => !a.startsWith('-') && arr[i - 1] !== '--shard');
const unknown = pick.filter((n) => !ALL.includes(n));
if (unknown.length) { console.error('Unknown check(s): ' + unknown.join(', ') + '\nKnown: ' + ALL.join(', ')); process.exit(2); }
let list = pick.length ? ALL.filter((n) => pick.includes(n)) : ALL;
if (shard) {
  // heaviest first, each into the currently lightest piece
  const load = Array.from({ length: shard[1] }, () => 0), mine = [];
  list.slice().sort((a, b) => (WEIGHT[b] || 2) - (WEIGHT[a] || 2)).forEach((n) => {
    const k = load.indexOf(Math.min.apply(null, load)); load[k] += WEIGHT[n] || 2;
    if (k === shard[0] - 1) mine.push(n);
  });
  list = list.filter((n) => mine.includes(n));
}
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
