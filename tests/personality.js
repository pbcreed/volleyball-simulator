// Personalities (src/18a-personality.js), in plain Node: no browser, no page. docs/coach-mode.md section 14, Stage 2.
//  1. The part loads with the engine parts and the world, and names the helpers it needs.
//  2. Eight types in ring order; every leaning names a real trait.
//  3. Who a player is comes from the world's seed and her id alone: the same every time, different in another world,
//     nothing written on the player, no game dice drawn.
//  4. Across a world every type turns up, traits stay between 1 and 20 around the middle, and a type's leaning shows.
//  5. The match-up chart: the same either way round, neighbors on the ring click, exactly the eight listed pairs clash,
//     everything else is neutral.
//  6. A click starts chemistry higher and grows it faster than neutral, a clash lower and slower.
// Run: node tests/personality.js   (under 1 s)
'use strict';
const vm = require('node:vm');

const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };
const { parts, read } = require('../tools/source');
const core = parts().filter((p) => /^1[0-8][a-z]?-.*\.js$/.test(p.name));
const HELPERS = `
  var draws = 0, __gen = srng(12345); rnd = function () { draws++; return __gen(); };
`;
const NAMES = ['PS_NEEDS', 'PS_TYPES', 'PS_CLASH', 'PS_TR', 'PS_TRL', 'PS_FIT', 'psOf', 'psFit', 'psList', 'psType', 'psIdx', 'wdNew', 'wdSeason'];
let A;
try {
  const code = core.map(read).join('').replace(/^\(function \(\) \{/, '');
  const stub = (name) => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : stub(name + '.' + String(k))), apply: () => stub(name + '()'), construct: () => stub(name) });
  const G = { window: {}, performance: { now: () => 0 }, tipHide: function () {} };
  ['document', 'localStorage', 'sessionStorage', 'navigator', 'location', 'history', 'screen', 'fetch', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'getComputedStyle', 'addEventListener', 'Image', 'Audio', 'AudioContext'].forEach((k) => { G[k] = stub(k); });
  const names = Object.keys(G);
  const f = vm.runInThisContext('(function (' + names.join(', ') + ') {' + code + HELPERS + '\nreturn {' + NAMES.map((n) => n + ': ' + n).join(', ') + ', draws: function () { return draws; }};\n})', { filename: 'src/10-18a (personalities)' });
  A = f.apply(null, names.map((k) => G[k]));
  check(core.some((p) => p.name === '18a-personality.js'), 'src/18a-personality.js loads in plain Node with the engine parts and the world (' + core.length + ' parts)');
} catch (e) { check(false, 'loads in plain Node: ' + e.message); }

if (A) {
  check(JSON.stringify(A.PS_NEEDS) === JSON.stringify(['hashN', 'srng', 'clamp']), 'PS_NEEDS names the three helpers it uses');

  // 2. the types
  const T = A.PS_TYPES, keys = T.map((t) => t.k);
  check(T.map((t) => t.n).join(', ') === 'Firebrand, Ice, General, Workhorse, Perfectionist, Competitor, Free spirit, Glue', 'eight types in ring order: ' + T.map((t) => t.n).join(', '));
  check(new Set(keys).size === 8 && T.every((t) => t.d && /^#[0-9A-F]{6}$/i.test(t.c)), 'each has its own key, a description and a color');
  check(T.every((t) => Object.keys(t.b).every((k) => A.PS_TR.includes(k))) && A.PS_TR.every((k) => A.PS_TRL[k]), 'every leaning names one of the five traits, and each trait has a name');

  // 3. who a player is
  const W = A.wdNew(4242, 2038), W2 = A.wdNew(999, 2038); A.wdSeason(W, 2039);
  const before = JSON.stringify(W.P.slice(0, 60)), d0 = A.draws();
  const first = W.P.slice(0, 60).map((p) => JSON.stringify(A.psOf(W, p)));
  const again = W.P.slice(0, 60).map((p) => JSON.stringify(A.psOf(W, p)));
  check(first.join() === again.join(), 'the same player is the same person every time');
  check(JSON.stringify(W.P.slice(0, 60)) === before, 'reading her writes nothing on the player');
  check(A.draws() === d0, 'and draws none of the game\'s dice');
  check(JSON.stringify(A.psOf({ seed: W.seed }, { i: W.P[5].i })) === first[5], 'it reads only the world\'s seed and her id');
  const other = W2.P.slice(0, 60).map((p) => JSON.stringify(A.psOf(W2, p)));
  check(other.filter((x, i) => x !== first[i]).length > 40, 'another world has other people');
  const aged = JSON.parse(JSON.stringify(W)); for (let y = 2040; y <= 2044; y++) A.wdSeason(aged, y);
  const still = W.P.slice(0, 200).filter((p) => { const q = aged.P.filter((x) => x.i === p.i)[0]; return q && JSON.stringify(A.psOf(aged, q)) !== JSON.stringify(A.psOf(W, p)); });
  check(still.length === 0, 'she is the same person five seasons later');
  { const p5 = W.P[5], k0 = A.psOf(W, p5).k, k1 = A.PS_TYPES.map((T) => T.k).find((k) => k !== k0), carded = A.psOf(W, { i: p5.i, pk: k1 });
    check(carded.k === k1 && A.PS_TR.every((k) => carded.tr[k] >= 1 && carded.tr[k] <= 20) && A.psOf(W, { i: p5.i, pk: 'nope' }).k === k0, 'the one exception: a partner picked from a draft card keeps the type her card showed (p.pk); a type that does not exist is ignored'); }

  // 4. across a world
  const all = W.P.map((p) => A.psOf(W, p)), n = all.length, by = {};
  all.forEach((x) => { by[x.k] = (by[x.k] || 0) + 1; });
  const shares = keys.map((k) => (by[k] || 0) / n);
  check(shares.every((s) => s > 0.07 && s < 0.19), 'all eight types turn up among ' + n + ' players, each between 7% and 19% (' + shares.map((s) => Math.round(s * 100)).join(', ') + ')');
  check(all.every((x) => A.PS_TR.every((k) => x.tr[k] >= 1 && x.tr[k] <= 20 && x.tr[k] === Math.round(x.tr[k]))), 'every trait is a whole number from 1 to 20');
  const mean = (L, k) => L.reduce((s, x) => s + x.tr[k], 0) / L.length;
  const means = A.PS_TR.map((k) => mean(all, k));
  check(means.every((m) => m > 9.5 && m < 11.5), 'each trait averages about 10 or 11 across the world (' + means.map((m) => m.toFixed(1)).join(', ') + ')');
  const lean = (k, tr) => mean(all.filter((x) => x.k === k), tr) - mean(all, tr);
  check(lean('wh', 'work') > 3 && lean('ic', 'comp') > 3 && lean('gl', 'loyal') > 3 && lean('cp', 'drive') > 3 && lean('ge', 'voice') > 3 && lean('fs', 'work') < -3 && lean('fb', 'comp') < -3,
    'a type shows in her traits: Workhorses work, Ice is composed, Glue is loyal, Competitors are driven, Generals talk, Free spirits skip practice, Firebrands boil over');
  const spread = A.PS_TR.map((k) => new Set(all.map((x) => x.tr[k])).size);
  check(spread.every((s) => s >= 12), 'and players of one type still differ: every trait takes at least 12 different values');

  // 5. the chart
  let sym = true, click = 0, clash = 0, neutral = 0; const clashes = [];
  keys.forEach((a, i) => keys.forEach((b, j) => {
    const f = A.psFit(a, b); if (f !== A.psFit(b, a)) sym = false;
    if (j < i) return;
    if (f === 1) click++; else if (f === -1) { clash++; clashes.push(a + ':' + b); } else neutral++;
  }));
  check(sym, 'a match-up is the same either way round');
  check(keys.every((k, i) => A.psFit(k, keys[(i + 1) % 8]) === 1) && click === 8, 'neighbors on the ring click, and nothing else does (8 pairs)');
  check(clash === 8 && A.PS_CLASH.length === 8 && A.PS_CLASH.every((c) => { const p = c.split(':'); return A.psFit(p[0], p[1]) === -1; }), 'exactly the eight listed pairs clash: ' + clashes.join(' '));
  check(neutral === 36 - 16, 'the other ' + neutral + ' pairs are neutral');
  check(A.psFit('fb', 'fb') === -1 && A.psFit('ic', 'ic') === -1 && A.psFit('ge', 'ge') === -1 && A.psFit('gl', 'gl') === 0 && A.psFit('wh', 'wh') === 0, 'two Firebrands, two Ices or two Generals clash; two Workhorses or two Glues do not');
  check(A.psList('gl', -1).length === 0 && A.psList('fb', 1).join() === 'Ice,Glue' && A.psList('fb', -1).join() === 'Firebrand,Perfectionist', 'the lists a tooltip shows: Firebrand clicks with Ice and Glue and clashes with Firebrand and Perfectionist; Glue clashes with nobody');
  check(A.psFit('fb', 'zz') === 0 && A.psType('zz') === null, 'an unknown type is neutral, never an error');

  // 6. what a match-up does to chemistry
  const F = A.PS_FIT, parts3 = ['com', 'tru', 'rhy'];
  check(parts3.every((k) => F['1'].cp[k] > F['0'].cp[k] && F['0'].cp[k] >= F['-1'].cp[k]) && parts3.every((k) => F['1'].cp[k] <= 30), 'a click starts every part of chemistry higher than neutral, a clash no higher, and none starts above 30');
  check(F['1'].up > 1 && F['-1'].up < 1 && F['0'].up === 1 && F['0'].dn === 1 && F['1'].dn < 1 && F['-1'].dn > 1, 'a click grows faster and falls slower, a clash the other way, neutral is the plain partner rule');
}
console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\npersonality: all passed');
process.exit(fails.length ? 1 : 0);
