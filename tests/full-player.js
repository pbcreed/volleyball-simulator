// Full players (src/18-full-player.js), in plain Node: no browser, no page. docs/coach-mode.md, Stage 1.
//  1. The part loads with the world (src/17), the growth rule (cmGain, src/30) and the helpers it names in FP_NEEDS.
//  2. fpMake: a world player gets a skill sheet at her rating, shaped by her playing type, ceilings at or above her skills
//     that follow her potential, XP at zero and a body for her age. The same dice make the same player. A full player is left alone.
//  3. fpDrop: she is the same world player as before fpMake (rating, potential, type, name, results).
//  4. fpGain: the same training gives a 13-year-old more than a 27-year-old (Lily's age rule), slows near her ceiling,
//     keeps her world rating equal to her sheet, draws no dice and never touches Lily's career.
//  4b. fpTrainWeek: one week by Lily's weekly rules (training into skill and body, energy, injuries; rest while hurt; no training in an event week).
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

// the engine parts, the world and the full-player part as the game joins them, plus the growth rule's own helpers from src/30
const { parts, read } = require('../tools/source');
const core = parts().filter((p) => /^1[0-8][a-z]?-.*\.js$/.test(p.name));
const HELPERS = `
  function cmDiff() { return 1; } function cmCoachX() { return 1; }
  var CM = null; function setCM(c) { CM = c; }
  var draws = 0, __gen = srng(12345); rnd = function () { draws++; return __gen(); };
  function reseed(s) { __gen = srng(s); }
  ${line(/function cmOvr\(s\) \{[^\n]*\}/)}
  ${line(/function cmNeed\(v\) \{[^\n]*\}/)}
  ${line(/function cmAgeMult\(a\) \{[^\n]*\}/)}
  ${line(/var CM_PARCH = [^\n]*/)}
  ${line(/function cmGenSheet\(base, arch\) \{[^\n]*\}/)}
  ${fn('cmGain')}
`;
const NAMES = ['fpIs', 'fpMake', 'fpDrop', 'fpSync', 'fpGain', 'fpTrainWeek', 'fpTalent', 'fpBodyCap', 'FP_NEEDS', 'wdNew', 'wdSeason', 'reseed', 'setCM', 'cmGain', 'cmOvr', 'cmNeed', 'cmAgeMult', 'SK', 'WD_ARCH', 'trPreset', 'growF'];
let A;
try {
  let code = core.map(read).join('').replace(/^\(function \(\) \{/, '');
  const stub = (name) => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : stub(name + '.' + String(k))), apply: () => stub(name + '()'), construct: () => stub(name) });
  const G = { window: {}, performance: { now: () => 0 }, tipHide: function () {} };
  ['document', 'localStorage', 'sessionStorage', 'navigator', 'location', 'history', 'screen', 'fetch', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'getComputedStyle', 'addEventListener', 'Image', 'Audio', 'AudioContext', 'HTMLElement', 'HTMLSelectElement', 'HTMLInputElement', 'Event', 'CustomEvent', 'console'].forEach((k) => { G[k] = stub(k); });
  const names = Object.keys(G);
  const f = vm.runInThisContext('(function (' + names.join(', ') + ') {' + code + HELPERS + '\nreturn {' + NAMES.map((n) => n + ': ' + n).join(', ') + ', draws: function () { return draws; }};\n})', { filename: 'src/10-18 (full players)' });
  A = f.apply(null, names.map((k) => G[k])); check(true, 'src/18-full-player.js loads in plain Node with the engine parts, the world and the growth rule (' + core.length + ' parts)');
} catch (e) { check(false, 'loads in plain Node: ' + e.message); }

if (A) {
  check(JSON.stringify(A.FP_NEEDS) === JSON.stringify(['SK', 'clamp', 'WD_ARCH', 'cmOvr', 'cmGenSheet', 'genBody', 'refBody', 'cmGain', 'TVK', 'growF', 'bodyGrowAt', 'bodyWeek', 'trCalc', 'trInjWeeks', 'rnd', 'wdAgeF']), 'FP_NEEDS names exactly the helpers this check provides');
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
  const yb = youth[0].bd, pb = pros[0].bd;
  check(yb && yb.adultH >= yb.h && yb.h > 130 && yb.h < 200 && pb && !pb.adultH, 'her body is made for her age: a junior has an adult height to grow toward (' + yb.h + ' of ' + yb.adultH + ' cm), a pro is full grown');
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

  // 4b. a training week by Lily's weekly rules
  A.reseed(5); const jr = A.fpMake(W, youth.filter((p) => W.y - p.by <= 14 && p.o < 35)[0]), age = W.y - jr.by, B = age >= 14 ? 12 : 8, t = A.trPreset('bal', B), st = { e: 80, inj: 0 }, o0 = jr.o, h0 = jr.bd.h, c0 = jr.bd.cond, vj0 = jr.bd.vj;
  let hurtWeeks = 0, upsN = 0; for (let w = 0; w < 52; w++) { const r = A.fpTrainWeek(jr, st, t, age, w / 52, B, false); upsN += r.ups.length; if (r.hurt) hurtWeeks += r.hurt; }
  check(jr.o > o0 + 2 && jr.o < o0 + 16 && upsN > 10, 'a year of balanced weeks raises a junior a believable amount (' + o0 + ' to ' + jr.o + ' OVR)');
  check(jr.bd.h >= h0 && st.e >= 0 && st.e <= 100, 'she keeps growing toward her adult height (' + h0 + ' to ' + jr.bd.h + ' cm) and her energy stays in range (' + Math.round(st.e) + ')');
  check(jr.bd.cap && jr.bd.cap.vj > vj0 && jr.bd.vj >= vj0 - 1, 'she has athletic ceilings of her own, so a year of training does not shrink her jump (' + vj0 + ' to ' + Math.round(jr.bd.vj) + ' cm, ceiling ' + jr.bd.cap.vj + ')');
  const capWas = JSON.stringify(jr.bd.cap); A.fpBodyCap(jr, age); check(JSON.stringify(jr.bd.cap) === capWas, 'her ceilings are set once');
  const tl = (o) => A.fpTalent({ pt: 60, o: o }, 15), on = 60 * 33.5 / 60;
  check(tl(on - 6) > tl(on) && tl(on) > tl(on + 6) && tl(on + 40) === 0.5 && tl(on - 40) === 4 && A.fpTalent({ o: 30 }, 15) === 1, 'talent: below her world curve she learns faster, above it slower, within limits; a player without a curve is unchanged');
  const hard = {}; Object.keys(t).forEach((k) => { hard[k] = k === 'rec' ? 0 : t[k] * 2.2; });
  const mkj = () => { const q = JSON.parse(JSON.stringify(jr)); return q; };
  let inj = [0, 0]; [t, hard].forEach((plan, i) => { A.reseed(9); for (let n = 0; n < 40; n++) { const q = mkj(), s2 = { e: 80, inj: 0 }; for (let w = 0; w < 12; w++) if (A.fpTrainWeek(q, s2, plan, age, 0, B, false).hurt) inj[i]++; } });
  check(inj[1] > inj[0] * 2, 'far too many hours hurt her far more often (' + inj[0] + ' injuries on budget, ' + inj[1] + ' at more than double the hours, 40 juniors for 12 weeks)');
  const q1 = mkj(), s3 = { e: 50, inj: 2 }, sk0 = JSON.stringify(q1.s); A.fpTrainWeek(q1, s3, t, age, 0, B, false);
  check(s3.inj === 1 && s3.e === 75 && JSON.stringify(q1.s) === sk0, 'an injured player rests: one week less to wait, energy back, no skill gains');
  const q2 = mkj(), s4 = { e: 50, inj: 0 }; A.fpTrainWeek(q2, s4, t, age, 0, B, true);
  check(s4.e === 62 && JSON.stringify(q2.s) === sk0, 'an event week has no training, as for Lily');

  // 5. Lily's own rule
  const L = JSON.parse(lily0); A.setCM(L); A.cmGain({ serve: 100 }, 1.1);
  const want = 100 * 1.1 * A.cmAgeMult(20) * Math.min(1, Math.max(0.08, (80 - 50) / 18));
  let s = 50, xp = want; while (xp >= A.cmNeed(s) && s < 99) { xp -= A.cmNeed(s); s++; }
  check(L.s.serve === s && Math.abs(L.xp.serve - xp) < 1e-9, 'Lily\'s own growth follows the same formula as before (serve ' + L.s.serve + ')');
}
console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\nfull-player: all passed');
process.exit(fails.length ? 1 : 0);
