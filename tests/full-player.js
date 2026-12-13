// Full players (src/18-full-player.js), in plain Node: no browser, no page. docs/coach-mode.md, Stage 1.
//  1. The part loads with the world (src/17), the growth rule (cmGain, src/30) and the helpers it names in FP_NEEDS.
//  2. fpMake: a world player gets a skill sheet at her rating, shaped by her playing type, ceilings at or above her skills
//     that follow her potential, XP at zero and a body for her age. The same dice make the same player. A full player is left alone.
//  3. fpDrop: she is the same world player as before fpMake (rating, potential, type, name, results).
//  4. fpGain: the same training gives a 13-year-old more than a 27-year-old (Lily's age rule), slows near her ceiling,
//     keeps her world rating equal to her sheet, draws no dice and never touches Lily's career.
//  5. Lily's own growth is unchanged by the new arguments: cmGain without a player grows Lily exactly as the rule's formula says.
// Run: node tests/full-player.js   (under 1 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };
const src = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const career = src('30-lily-career.js');
const fn = (name) => { const m = career.match(new RegExp('  function ' + name + '\\([^\\n]*\\{\\n[\\s\\S]*?\\n  \\}\\n')); if (!m) throw new Error('not found: ' + name); return m[0]; };
const line = (re) => { const m = career.match(re); if (!m) throw new Error('not found: ' + re); return m[0]; };

const HELPERS = `
  var SK = ['serve', 'pass', 'set', 'hit', 'block', 'def', 'mental'], SKL = { serve: 'Serve', pass: 'Pass', set: 'Set', hit: 'Hit', block: 'Block', def: 'Defense', mental: 'Mental' };
  var TVK = 0.125, draws = 0, bodyCalls = [];
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var __a = 12345; function rnd() { draws++; __a |= 0; __a = __a + 0x6D2B79F5 | 0; var t = Math.imul(__a ^ __a >>> 15, 1 | __a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function reseed(s) { __a = s; }
  function genBody(g, tv, age) { bodyCalls.push([g, tv, age]); return { build: 'athletic', h: 150 }; }
  function cmDiff() { return 1; } function cmCoachX() { return 1; }
  var CM = null; function setCM(c) { CM = c; }
  ${line(/function cmOvr\(s\) \{[^\n]*\}/)}
  ${line(/function cmNeed\(v\) \{[^\n]*\}/)}
  ${line(/function cmAgeMult\(a\) \{[^\n]*\}/)}
  ${line(/var CM_PARCH = [^\n]*/)}
  ${line(/function cmGenSheet\(base, arch\) \{[^\n]*\}/)}
  ${fn('cmGain')}
`;
const NAMES = ['fpIs', 'fpMake', 'fpDrop', 'fpSync', 'fpGain', 'FP_NEEDS', 'wdNew', 'wdSeason', 'reseed', 'setCM', 'cmGain', 'cmOvr', 'cmNeed', 'cmAgeMult', 'SK', 'WD_ARCH'];
let A, ctx;
try {
  ctx = vm.createContext({});
  vm.runInContext('(function () {' + HELPERS + src('17-world.js') + '\n' + src('18-full-player.js') + '\nthis.api = {' + NAMES.map((n) => n + ': ' + n).join(', ') + ', draws: function () { return draws; }, bodyCalls: bodyCalls};\n}).call(this);', ctx, { filename: 'full-player' });
  A = ctx.api; check(true, 'src/18-full-player.js loads in plain Node with the world, the growth rule and its named helpers');
} catch (e) { check(false, 'loads in plain Node: ' + e.message); }

if (A) {
  check(JSON.stringify(A.FP_NEEDS) === JSON.stringify(['SK', 'clamp', 'WD_ARCH', 'cmOvr', 'cmGenSheet', 'genBody', 'cmGain', 'TVK']), 'FP_NEEDS names exactly the helpers this check provides');
  const W = A.wdNew(4242, 2038); for (let yy = 2039; yy <= 2041; yy++) A.wdSeason(W, yy);
  const youth = W.P.filter((p) => p.st === 'y' && W.y - p.by >= 13 && W.y - p.by <= 17);
  const pros = W.P.filter((p) => p.st === 'p');
  check(youth.length > 20 && pros.length > 20, 'the test world has youth and pro players to work with');

  // 2. fpMake
  let okOvr = true, okCap = true, okType = 0, nType = 0, okXp = true;
  const sample = youth.slice(0, 30).concat(pros.slice(0, 30));
  const before = sample.map((p) => JSON.stringify(p));
  A.reseed(77);
  sample.forEach((p) => {
    const o0 = p.o; A.fpMake(W, p);
    if (Math.abs(A.cmOvr(p.s) - o0) > 0.75) okOvr = false;
    A.SK.forEach((k) => { if (p.cp[k] < p.s[k] || p.cp[k] > 97) okCap = false; if (p.xp[k] !== 0) okXp = false; });
    const arch = A.WD_ARCH[p.a], top = { defender: ['def', 'pass'], blocker: ['block', 'hit'], setter: ['set', 'serve'] }[arch];
    if (top) { nType++; const rest = A.SK.filter((k) => top.indexOf(k) < 0); if ((p.s[top[0]] + p.s[top[1]]) / 2 > rest.reduce((a, k) => a + p.s[k], 0) / rest.length) okType++; }
  });
  check(okOvr, 'a new full player\'s sheet averages her world rating (within 0.75)');
  check(okCap && okXp, 'her ceilings are at or above her skills and at most 97; her XP starts at zero');
  check(nType > 10 && okType / nType > 0.9, 'her playing type shapes her sheet (' + okType + ' of ' + nType + ' typed players are best at their type\'s skills)');
  const room = (L) => L.reduce((a, p) => a + A.cmOvr(p.cp) - A.cmOvr(p.s), 0) / L.length;
  check(room(youth.slice(0, 30)) > room(pros.slice(0, 30)) + 5, 'young players have more room under their ceilings than pros (' + room(youth.slice(0, 30)).toFixed(1) + ' against ' + room(pros.slice(0, 30)).toFixed(1) + ' points)');
  const calls = A.bodyCalls; const cy = calls[0], cp = calls[30];
  check(cy[0] === 'f' && cy[2] === W.y - youth[0].by && cp[2] === null, 'her body is made for her age (a youth player\'s age, an adult body from 19)');
  const snap = JSON.stringify(sample[0]); A.fpMake(W, sample[0]);
  check(JSON.stringify(sample[0]) === snap, 'making a full player full again changes nothing');
  const s1 = JSON.stringify(sample.map((p) => p.s));
  sample.forEach((p) => A.fpDrop(p));

  // 3. fpDrop
  check(sample.every((p, i) => JSON.stringify(p) === before[i]), 'fpDrop gives back the same world player: rating, potential, type, name and results untouched');
  A.reseed(77); sample.forEach((p) => A.fpMake(W, p));
  check(JSON.stringify(sample.map((p) => p.s)) === s1, 'the same dice make the same players');

  // 4. fpGain
  const lily = { age: 20, stage: 'pro', s: { serve: 50, pass: 50, set: 50, hit: 50, block: 50, def: 50, mental: 50 }, xp: { serve: 0, pass: 0, set: 0, hit: 0, block: 0, def: 0, mental: 0 }, cap: { serve: 80, pass: 80, set: 80, hit: 80, block: 80, def: 80, mental: 80 } };
  A.setCM(lily); const lily0 = JSON.stringify(lily);
  const mk = (age) => ({ o: 40, s: { serve: 40, pass: 40, set: 40, hit: 40, block: 40, def: 40, mental: 40 }, xp: {}, cp: { serve: 80, pass: 80, set: 80, hit: 80, block: 80, def: 80, mental: 80 } });
  const x = { serve: 60, pass: 60, set: 0, hit: 60, block: 0, def: 0, mental: 0 };
  const kid = mk(), vet = mk(), d0 = A.draws();
  for (let i = 0; i < 10; i++) { A.fpGain(kid, x, 1, 13); A.fpGain(vet, x, 1, 27); }
  check(kid.s.serve > vet.s.serve && kid.s.set === 40 && vet.s.set === 40, 'the same training gives a 13-year-old more than a 27-year-old (serve ' + kid.s.serve + ' against ' + vet.s.serve + '), and only in the skills trained');
  check(kid.o === Math.round(A.cmOvr(kid.s) * 10) / 10 && kid.o > 40, 'her world rating follows her sheet');
  check(A.draws() === d0, 'growth draws no dice');
  check(JSON.stringify(lily) === lily0, 'another player\'s growth never touches Lily\'s career');
  const near = mk(); near.cp.serve = 41; const far = mk();
  A.fpGain(near, { serve: 30 }, 1, 20); A.fpGain(far, { serve: 30 }, 1, 20);
  check(near.xp.serve < far.xp.serve, 'growth slows near her ceiling');
  const old = { o: 40, s: Object.assign({}, far.s) }; A.fpGain(old, { serve: 30 }, 1, 20);
  check(old.xp && old.xp.serve > 0 && !old.cp, 'a full player made before ceilings existed still grows (the partner rule\'s 86 ceiling)');
  check(A.fpGain({ o: 40 }, x, 1, 20).length === 0, 'a thin player is left alone');

  // 5. Lily's own rule
  const L = JSON.parse(lily0); A.setCM(L); A.cmGain({ serve: 100 }, 1.1);
  const want = 100 * 1.1 * A.cmAgeMult(20) * Math.min(1, Math.max(0.08, (80 - 50) / 18));
  let s = 50, xp = want; while (xp >= A.cmNeed(s) && s < 99) { xp -= A.cmNeed(s); s++; }
  check(L.s.serve === s && Math.abs(L.xp.serve - xp) < 1e-9, 'Lily\'s own growth follows the same formula as before (serve ' + L.s.serve + ')');
}
console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\nfull-player: all passed');
process.exit(fails.length ? 1 : 0);
