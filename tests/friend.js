// Lily's friend on tour on its own (src/30g-friend.js, docs/rivals.md 8B), in plain Node: no browser, no page.
//  1. The part loads with only the world (src/17), the personalities (src/18a), the rival rules (src/30f) and the helpers in FR_NEEDS.
//  2. A friendship starts from the record, never by lot: two meetings with a player at Lily's level whose personality does
//     not clash with hers (a click first). Never her partner, a rival, a former partner after a hard split, or someone at
//     another level. One friend at a time. No dice.
//  3. Weeks together: every third week, while both play at the same level and Lily is fit.
//  4. What a week together is worth: one skill Lily would have trained alone counts as trained together (the partner
//     rule's own number); her other skills, and a week apart, are untouched.
//  5. A scouting note a week together, about the rival Lily knows least; never past the cap, never about the friend.
//  6. Across the net she is an opponent: only the record is kept.
//  7. It ends when she stops playing, becomes Lily's partner, or after two years at different levels.
//  8. Reading never changes the save, and no other part reads the friendship straight from the save.
// Run: node tests/friend.js   (about 2 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };
const src = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const line = (f, re) => src(f).match(re)[0];

const HELPERS = `
  var SK = ['serve', 'pass', 'set', 'hit', 'block', 'def', 'mental'];
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  ${line('10-core-abilities-tooltips.js', /function hashN\(t\) \{[^\n]*\}/)}
  ${line('10-core-abilities-tooltips.js', /function srng\(seed\) \{[^\n]*\}/)}
  var __a = 12345, __n = 0; function rnd() { __n++; __a |= 0; __a = __a + 0x6D2B79F5 | 0; var t = Math.imul(__a ^ __a >>> 15, 1 | __a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function dice() { return __n; }
  function reseed(s) { __a = s; }
  function oneOf(a) { return a[Math.floor(rnd() * a.length)]; }
  ${line('18b-shared-helpers.js', /function cmOvr\(s\) \{[^\n]*\}/)}
  ${line('30-lily-career.js', /function cmAbsW\(c\) \{[^\n]*\}/)}
  function cmLvl(c) { return c.stage === 'pro' ? 'p' : c.stage === 'college' ? 'c' : 'y' + wdDiv(c.age); }
  var CM_BDAY = 10;
  ${line('30a-partner.js', /function ptEx\(c, wid\) \{[^\n]*\}/)}
  ${line('30a-partner.js', /function ptLilyPs\(c\) \{[^\n]*\}/)}
  ${line('30a-partner.js', /function ptFitK\(c, k\) \{[^\n]*\}/)}
  ${line('30a-partner.js', /var PT_SH = \{[^\n]*\};/)}
  function ptShareSk(c) { return c._K || {}; }   // the skills she trains with her partner this week (src/30a), set by the check
  ${line('30b-lily-world.js', /var CM_NOTES = \{[^\n]*\};/)}
  ${line('30b-lily-world.js', /function cmNotesTrim\(c\) \{[\s\S]*?\n  \}/)}
  function cmWdLook(p) { return p.lk || {}; }
  var NEWS = []; function cmNews(t) { NEWS.push(t); }
  var BASE_LOOK = {}, LOOKS = { hair: ['long'], hc: ['a'], sk: [1], shorts: ['navy'], head: ['visor'], headc: ['white'] };
`;
function load() {
  const ctx = vm.createContext({});
  const names = ['FR_NEEDS', 'FR', 'frNow', 'frId', 'frP', 'frIn', 'frTogether', 'frCan', 'frMaybe', 'frMeet', 'frOn', 'frSkill', 'frShareX', 'frScout', 'frShare', 'frWeek', 'frView', 'frNext',
    'wdNew', 'wdAdd', 'wdById', 'wdTeams', 'wdLilyPair', 'wdLvl', 'psOf', 'psFit', 'PS_TYPES', 'PT_SH', 'CM_NOTES', 'vsAdd', 'vsOf', 'rvMate', 'cmAbsW', 'NEWS', 'reseed', 'dice'];
  vm.runInContext('(function () {' + HELPERS + src('17-world.js') + '\n' + src('18a-personality.js') + '\n' + src('30f-rivals.js') + '\n' + src('30g-friend.js') + '\nthis.api = {' + names.map((n) => n + ': ' + n).join(', ') + '};\n}).call(this);', ctx, { filename: 'friend' });
  return ctx.api;
}
let A;
try { A = load(); check(true, 'src/30g-friend.js loads in plain Node with the world, the personalities, the rival rules and its named helpers'); } catch (e) { check(false, 'loads in plain Node: ' + e.message); process.exit(1); }
check(JSON.stringify(A.FR_NEEDS) === JSON.stringify(['cmLvl', 'cmAbsW', 'cmNews', 'wdById', 'wdLvl', 'psOf', 'ptFitK', 'ptEx', 'ptShareSk', 'PT_SH', 'vsOf', 'rvOf', 'rvNow', 'rvMate', 'CM_NOTES', 'cmNotesTrim']), 'FR_NEEDS names exactly the helpers this check provides');

const clone = (o) => JSON.parse(JSON.stringify(o));
const sheet = (v) => ({ serve: v, pass: v, set: v, hit: v, block: v, def: v, mental: v });
function career(seed) {
  A.reseed(seed);
  const W = A.wdNew(seed, 2044), p = A.wdAdd(W, 2044 - 26, 60, 'p', null);
  A.wdLilyPair(W, p.i);
  return { age: 26, year: 2044, week: 12, stage: 'pro', s: sheet(60), world: W, partner: { wid: p.i }, rivals: [], tr: { pass: 4, set: 3, hit: 5, def: 2, block: 0, serve: 3 } };
}
const teams = (c) => A.wdTeams(c.world, 'p', 2044).filter((t) => t.p[0].i !== c.partner.wid && t.p[1].i !== c.partner.wid && t.p[0].m === t.p[1].i);
const tid = (t) => t.p[0].i + '-' + t.p[1].i;
const meet = (c, t, n) => { for (let i = 0; i < n; i++) A.vsAdd(c, tid(t), i % 2 === 0, '21-15, 21-16', 'Pool A'); };
const kOf = (c, id) => A.psOf(c.world, A.wdById(c.world, id)).k;

// 2. how it starts
{
  const c = career(3), T = teams(c), d0 = A.dice();
  check(A.frMaybe(c, tid(T[0])) === null && !c.fr, 'no friendship with a team she has never played');
  meet(c, T[0], 1); check(A.frMaybe(c, tid(T[0])) === null, 'one meeting is not enough');
  meet(c, T[0], 1); const r = A.frMaybe(c, tid(T[0]));
  check(r && r === c.fr && [T[0].p[0].i, T[0].p[1].i].includes(r.id) && r.y0 === 2044 && r.tw === 0 && r.sc === 0 && r.w === 0 && r.l === 0, 'after ' + A.FR.meet + ' meetings one of them becomes her friend (Lily has no personality yet: nobody clashes)');
  check(A.dice() === d0, 'it draws no dice');
  check(A.wdById(c.world, r.id).k === 1 && A.frId(c) === r.id && A.frIn(c, tid(T[0])) && !A.frIn(c, tid(T[1])), 'she is kept in the world, and her team is known as hers');
  meet(c, T[1], 3); check(A.frMaybe(c, tid(T[1])) === null && c.fr === r, 'one friend at a time');
  // personality: a clash never, a click first
  const pick = (pty, t) => { const d = career(3); d.pty = pty; meet(d, t, 2); const f = A.frMaybe(d, tid(t)); return f ? f.id : 0; };
  const ks = A.PS_TYPES.map((x) => x.k), a = T[0].p[0].i, b = T[0].p[1].i, ka = kOf(c, a), kb = kOf(c, b);
  let okFit = true, sawClick = false, sawNone = false;
  T.slice(0, 6).forEach((t) => ks.forEach((pty) => {
    const id = pick(pty, t), fa = A.psFit(pty, kOf(c, t.p[0].i)), fb = A.psFit(pty, kOf(c, t.p[1].i)), best = Math.max(fa, fb);
    if (best < 0) { sawNone = true; if (id) okFit = false; return; }
    if (!id || A.psFit(pty, kOf(c, id)) !== best) okFit = false;
    if (best === 1 && Math.min(fa, fb) < 1) sawClick = true;
  }));
  check(okFit && sawClick && sawNone, 'with a personality: never a player who clashes with Lily, and the one who clicks before a neutral one (' + ka + ', ' + kb + ')');
  // who can never be one
  { const d = career(3), t = teams(d)[0]; meet(d, t, 3); d.rivals.push({ id: 're' + t.p[0].i, pa: t.p[0].i, k: 'earn', w: 0, l: 0 }); d.rivals.push({ id: 're' + t.p[1].i, pa: t.p[1].i, k: 'earn', w: 0, l: 0 });
    check(A.frMaybe(d, tid(t)) === null, 'a rival is never her friend');
    d.rivals.forEach((x) => { x.off = 2044; }); check(A.frMaybe(d, tid(t)) !== null, 'a rivalry that has cooled does not stand in the way'); }
  { const d = career(3), t = teams(d)[0]; meet(d, t, 3); d.exes = t.p.map((p) => ({ wid: p.i, end: 'hard' })); check(A.frMaybe(d, tid(t)) === null, 'nor a former partner after a hard split'); }
  { const d = career(3), t = teams(d)[0]; meet(d, t, 3); t.p.forEach((p) => { A.wdById(d.world, p.i).st = 'x'; }); check(A.frMaybe(d, tid(t)) === null, 'nor a player who has stopped playing'); }
  { const d = career(3), t = teams(d)[0]; meet(d, t, 3); d.stage = 'college'; d.age = 20; check(A.frMaybe(d, tid(t)) === null, 'nor a player at another level'); }
  { const d = career(3); meet(d, { p: [{ i: d.partner.wid }, teams(d)[0].p[0]] }, 3); const f = A.frMaybe(d, d.partner.wid + '-' + teams(d)[0].p[0].i); check(f && f.id !== d.partner.wid, 'her own partner is never picked'); }
}
// 3. weeks together
{
  const c = career(4), T = teams(c); meet(c, T[0], 2); const r = A.frMaybe(c, tid(T[0]));
  const on = []; for (let w = 1; w <= 12; w++) { c.week = w; on.push(A.frOn(c)); }
  check(on.filter(Boolean).length === 4 && on.every((v, i) => v === ((A.cmAbsW(Object.assign({}, c, { week: i + 1 })) + r.id) % A.FR.every === 0)), 'they train together every third week (4 of 12)');
  c.week = on.indexOf(true) + 1;
  check(A.frNext(c) === 0 && (c.week++, A.frNext(c)) === 2 && (c.week++, A.frNext(c)) === 1, 'the weeks until the next one count down');
  c.week = on.indexOf(true) + 1; c.inj = 2; check(A.frOn(c) === false, 'not while Lily is hurt'); c.inj = 0;
  c.stage = 'college'; c.age = 20; check(A.frOn(c) === false && A.frNext(c) === -1 && A.frTogether(c) === false, 'not while they play at different levels');
}
// 4. what a week together is worth
{
  const c = career(5), T = teams(c); meet(c, T[0], 2); const r = A.frMaybe(c, tid(T[0]));
  for (c.week = 1; !A.frOn(c); c.week++);
  const S = A.PT_SH;
  c._K = { hit: true, pass: true };   // with her partner: Hit and Pass; alone: Set (3 h), Defense (2 h); Block has no hours
  const P = { pass: S.on, set: S.solo, hit: S.on, def: S.solo, block: S.solo }, P0 = JSON.stringify(P), X = A.frShareX(c, P);
  check(A.frSkill(c) === 'set' && X.set === S.on && X.def === S.solo && X.block === S.solo && X.pass === S.on && X.hit === S.on && JSON.stringify(P) === P0, 'the skill with the most hours that she would have trained alone counts as trained together (' + S.solo + ' becomes ' + S.on + '); nothing else moves');
  c._K = { hit: true, pass: true, set: true, def: true }; check(A.frSkill(c) === null && A.frShareX(c, P) === P, 'when every skill she trains is already with her partner, the friend adds nothing: no stacking');
  c._K = {}; check(A.frSkill(c) === 'hit' && A.frShareX(c, {}).hit === S.on && Object.keys(A.frShareX(c, {})).length === 1, 'with no partner sessions, the skill with the most hours');
  c.tr = { serve: 6 }; check(A.frSkill(c) === null, 'serving and the body are trained alone, friend or not');
  c.tr = { pass: 4, set: 3, hit: 5 }; c.week++; check(A.frOn(c) === false && A.frSkill(c) === null && A.frShareX(c, P) === P, 'a week apart changes nothing');
  void r;
}
// 5. scouting notes
{
  const c = career(6), T = teams(c); meet(c, T[0], 2); const r = A.frMaybe(c, tid(T[0]));
  for (c.week = 1; !A.frOn(c); c.week++);
  check(JSON.stringify(A.frShare(c)) === JSON.stringify({ k: 'hit', note: null }) && r.tw === 1 && r.sc === 0, 'a week together is counted; with no rivals there is no note to pass on');
  const riv = T[3].p[0], mate = A.wdById(c.world, riv.m);
  c.rivals.push({ id: 're' + riv.i, pa: riv.i, k: 'earn', w: 1, l: 1 });
  c.notes = {}; c.notes[riv.i] = [3, 2, 4, 2044];
  const o1 = A.frShare(c);
  check(o1.note && o1.note.id === mate.i && c.notes[mate.i][3] === 2044 && c.notes[mate.i][0] + c.notes[mate.i][1] + c.notes[mate.i][2] === 1 && r.sc === 1 && r.tw === 2, 'she passes on one note about the rival player Lily knows least (here the rival\'s partner)');
  for (let i = 0; i < 40; i++) A.frShare(c);
  const cap = A.CM_NOTES.cap, all = [riv.i, mate.i].map((id) => c.notes[id].slice(0, 3));
  check(all.every((n) => n.every((v) => v <= cap)) && all.every((n) => n.every((v) => v === cap)) && A.frShare(c).note === null, 'notes stop at the cap (' + cap + '), then there is nothing left to pass on');
  check(!c.notes[r.id], 'and never about the friend herself');
  c.year = 2046; for (c.week = 1; !A.frOn(c); c.week++); c.notes[riv.i] = [5, 5, 5, 2044]; c.notes[mate.i] = [5, 5, 5, 2046]; const o2 = A.frShare(c);
  check(o2.note && o2.note.id === riv.i && c.notes[riv.i][3] === 2046, 'old notes fade as everywhere else, so there is something to pass on again');
}
// 6. across the net
{
  const c = career(7), T = teams(c); meet(c, T[0], 2); const r = A.frMaybe(c, tid(T[0]));
  check(A.frMeet(c, tid(T[0]), true) && A.frMeet(c, tid(T[0]), false) && A.frMeet(c, tid(T[0]), false) && r.w === 1 && r.l === 2, 'a match against her team is kept in the record');
  check(A.frMeet(c, tid(T[1]), true) === false && r.w === 1, 'and only hers');
  const V = A.frView(c);
  check(V && V.n === A.wdById(c.world, r.id).n && V.mate === A.wdById(c.world, A.wdById(c.world, r.id).m).n && V.fit === 0 && V.together === true, 'the screens read her through one view: her name, her partner, the match-up');
}
// 7. how it ends
{
  const mk = () => { const c = career(8), T = teams(c); meet(c, T[0], 2); A.frMaybe(c, tid(T[0])); return c; };
  let c = mk(), n0 = A.NEWS.length; A.frWeek(c); check(!c.fr.off && A.NEWS.length === n0 && c.fr.ap === 2044, 'a week like any other changes nothing');
  A.wdById(c.world, c.fr.id).st = 'x'; A.frWeek(c);
  check(c.fr.off === 2044 && c.fr.why === 'x' && A.NEWS.length === n0 + 1 && A.frNow(c) === null && A.frId(c) === 0, 'she stops playing: the friendship ends with a line in the inbox');
  A.frWeek(c); check(A.NEWS.length === n0 + 1, 'told once');
  c = mk(); n0 = A.NEWS.length; c.partner.wid = c.fr.id; A.frWeek(c); check(c.fr.off === 2044 && c.fr.why === 'pt' && A.NEWS.length === n0, 'she becomes Lily\'s partner: the friendship gives way without a word');
  c = mk(); n0 = A.NEWS.length; c.stage = 'college'; c.age = 20;
  c.year = 2045; A.frWeek(c); check(!c.fr.off && A.frOn(c) === false, 'at different levels they stay friends for a while, with no weeks together');
  c.year = 2046; A.frWeek(c); check(c.fr.off === 2046 && c.fr.why === 'ap' && A.NEWS.length === n0 + 1, 'after ' + A.FR.apart + ' years apart they drift apart');
  const T = teams(c); c.stage = 'pro'; c.age = 28; meet(c, T[2], 2); const r2 = A.frMaybe(c, tid(T[2]));
  check(r2 && r2.id !== 0 && c.frx === 1 && !r2.off, 'and a new friendship can start from the record');
}
// 8. reading changes nothing; one home
{
  const c = career(9), T = teams(c); meet(c, T[0], 2); A.frMaybe(c, tid(T[0])); for (c.week = 1; !A.frOn(c); c.week++);
  const snap = JSON.stringify(c);
  A.frView(c); A.frNext(c); A.frOn(c); A.frSkill(c); A.frShareX(c, { pass: 1 }); A.frIn(c, tid(T[0])); A.frTogether(c); A.frCan(c, T[1].p[0].i); A.frNow(c);
  check(JSON.stringify(c) === snap, 'reading the friendship never changes the save');
  const bad = [];
  fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js') && f !== '30g-friend.js').forEach((f) => {
    src(f).split('\n').forEach((ln, i) => { if (/\b(c|CM|C\.cm)\.fr\b(?!x)/.test(ln)) bad.push(f + ':' + (i + 1)); });
  });
  check(bad.length === 0, 'no other part reads the friendship straight from the save' + (bad.length ? ': ' + bad.join(', ') : ''));
}

console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\nAll friend checks passed.');
process.exit(fails.length ? 1 : 0);
