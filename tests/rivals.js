// Lily's rival rules on their own (src/30f-rivals.js), in plain Node: no browser, no page.
//  1. The part loads and runs with only the world (src/17) and the helpers it names in RV_NEEDS.
//  2. One home (docs/rivals.md, Stage 0): an older save's rivals lose their copied names and looks once. Reading a rival
//     gives exactly what the old save held, a look she was shown with stays hers, and a second repair changes nothing.
//  3. A rival with no world players keeps everything where it was.
//  4. Reading a rival never changes the save.
//  5. Stage 3: the lifelong rival is the player born in Lily's year with the ceiling nearest hers, named once, without dice.
//  6. Stage 3: the world keeps the lifelong rival playing while Lily plays (she moves up with her year and does not retire).
//  7. The record counts once; a rival who is a person plays without a lift (a pair from a career with no world keeps hers).
//  8. No other part of the game reads who a rival is straight from c.rivals (it would miss the world player).
// 13. Stage 3: a rival is earned only from Lily's record against a player, by one rule; her partner, a former partner after a
//     hard split and a rival's own partner are never picked; two earned rivals at most; a cooled rivalry can come back.
// 14. Stage 3: a rival's partner is whoever she plays with now; a new partner is a line in the inbox; an earned rivalry cools.
// 15. Stage 3: an older save's rival pairs become earned rivalries once, with their records; pairs no longer freeze.
// 16. Stage 4, heat: rises with a meeting (more when close, late or a knockout), cools by the week, the lifelong floor,
//     never read into the save; what a match is worth scales with it and stays under a title; the pressure is capped.
// 17. Stage 4, rivals adapt: read from her stat line, one point each for what was exposed and what worked, paid for by
//     another skill (always zero-sum), capped, applied to her only; a pair without a person never adapts.
// Run: node tests/rivals.js   (under 1 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };
const src = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// the helpers the part may use (RV_NEEDS), as the game defines them where they are one-liners; dice are seeded here
const HELPERS = `
  var SK = ['serve', 'pass', 'set', 'hit', 'block', 'def', 'mental'];
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  ${src('10-core-abilities-tooltips.js').match(/function hashN\(t\) \{[^\n]*\}/)[0]}
  ${src('10-core-abilities-tooltips.js').match(/function srng\(seed\) \{[^\n]*\}/)[0]}
  var __a = 12345; function rnd() { __a |= 0; __a = __a + 0x6D2B79F5 | 0; var t = Math.imul(__a ^ __a >>> 15, 1 | __a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function reseed(s) { __a = s; }
  function oneOf(a) { return a[Math.floor(rnd() * a.length)]; }
  ${src('18b-shared-helpers.js').match(/function cmOvr\(s\) \{[^\n]*\}/)[0]}
  ${src('30-lily-career.js').match(/function cmAbsW\(c\) \{[^\n]*\}/)[0]}
  ${src('30b-lily-world.js').match(/function cmTeamOf\(W, ids\) \{[^\n]*\}/)[0]}
  function cmLvl(c) { return c.stage === 'pro' ? 'p' : c.stage === 'college' ? 'c' : 'y' + wdDiv(c.age); }
  var CM_BDAY = 10;
  ${src('30a-partner.js').match(/function ptEx\(c, wid\) \{[^\n]*\}/)[0]}
  function cmWdLook(p) { return p.lk || { hair: 'seed ' + p.ls }; }
  var NEWS = []; function cmNews(t) { NEWS.push(t); }
  function frId(c) { return c && c.fr && !c.fr.off ? c.fr.id : 0; }   // her friend on tour (src/30g)
  var BASE_LOOK = {}, LOOKS = { hair: ['long'], hc: ['a', 'b', 'c', 'd', 'e', 'f'], sk: [1], shorts: ['navy'], head: ['visor'], headc: ['white'] };
`;
function load() {
  const ctx = vm.createContext({});
  const names = ['RV_NEEDS', 'RV_SET', 'rvBig', 'rvLift', 'rvNow', 'rvById', 'rvView', 'rvViews', 'cmRivalOf', 'rvResult', 'rvHomeFix', 'cmRivals', 'SK', 'rvMate', 'rvNames', 'RV_LIFE', 'RV_EARN', 'rvBy', 'rvLife', 'rvOf', 'rvLifeSet', 'rvRetire', 'rvEarnScore', 'rvEarned', 'rvEarnMaybe', 'rvWeek', 'rvPeopleFix', 'rvSkip', 'RV_HEAT', 'rvHeat', 'rvHeatAdd', 'rvStakes', 'rvBigOf', 'RV_AD', 'rvAdaptRead', 'rvAdapt', 'rvAdaptApply', 'rvStatOf', 'rvAdaptTxt', 'wdSeason', 'wdLvl', 'wdWeek', 'dice',
    'wdNew', 'wdAdd', 'wdById', 'wdTeams', 'wdLilyPair', 'reseed', 'NEWS', 'cmOvr', 'cmWdLook',
    'rvClose', 'rvRun', 'rvMeets', 'vsAdd', 'vsOf', 'rvPs', 'rvPre', 'rvPost', 'rvExEnd', 'rvExHard', 'rvExMeet', 'rvExPre', 'rvExPost', 'RV_SAY', 'RV_EX', 'PS_TYPES'];
  vm.runInContext('(function () {' + HELPERS + src('17-world.js') + '\n' + src('18a-personality.js') + '\n' + src('30f-rivals.js') + '\nvar __n = 0, __r0 = rnd; rnd = function () { __n++; return __r0(); }; function dice() { return __n; }\nthis.api = {' + names.map((n) => n + ': ' + n).join(', ') + '};\n}).call(this);', ctx, { filename: 'rivals' });
  return ctx.api;
}
let A;
try { A = load(); check(true, 'src/30f-rivals.js loads in plain Node with the world and its named helpers'); } catch (e) { check(false, 'loads in plain Node: ' + e.message); process.exit(1); }
check(JSON.stringify(A.RV_NEEDS) === JSON.stringify(['rnd', 'oneOf', 'cmOvr', 'cmLvl', 'cmAbsW', 'cmWdLook', 'cmNews', 'CM_LAST', 'CM_BDAY', 'SK', 'LOOKS', 'BASE_LOOK', 'wdById', 'wdLvl', 'psOf', 'ptEx', 'clamp', 'frId']), 'RV_NEEDS names exactly the helpers this check provides');

const clone = (o) => JSON.parse(JSON.stringify(o));
const sheet = (v) => ({ serve: v, pass: v, set: v, hit: v, block: v, def: v, mental: v });
// a pro career with a world and a partner
function career(seed, stage) {
  A.reseed(seed);
  const W = A.wdNew(seed, 2044), p = A.wdAdd(W, 2044 - 26, 60, 'p', null);
  A.wdLilyPair(W, p.i);
  return { age: 26, year: 2044, week: 12, stage: stage || 'pro', s: sheet(60), world: W, partner: { wid: p.i }, rivals: [] };
}
// the same career with rivals in the shape saves held before Stage 0 (copies of the names and looks)
function oldCareer(seed) {
  const c = career(seed), T = A.wdTeams(c.world, 'p', 2044).filter((t) => t.p[0].i !== c.partner.wid && t.p[1].i !== c.partner.wid && t.p[0].m === t.p[1].i);
  [T[3], T[9]].forEach((t, i) => { t.p.forEach((p) => { p.k = 1; p.rv = 1; }); c.rivals.push({ id: 'r' + i, pa: t.p[0].i, pb: t.p[1].i, edge: 3 + i, w: 0, l: 0, stage: 'pro' }); });
  c.rivals.forEach((r, i) => {
    const p = A.wdById(c.world, r.pa), q = A.wdById(c.world, r.pb);
    r.a = p.n; r.b = q.n; r.la = clone(A.cmWdLook(p)); r.lb = i ? { hair: 'bun', top: 'tee' } : clone(A.cmWdLook(q)); r.w = 3 + i; r.l = 1;
  });
  return c;
}

// 2. one home
{
  const c = oldCareer(1), before = clone(c.rivals);
  A.rvHomeFix(c);
  check(c.rivals.length === 2 && c.rivals.every((r) => r.a === undefined && r.b === undefined && r.la === undefined && r.lb === undefined), 'an older save\'s rivals lose their copied names and looks (the career keeps ' + Object.keys(c.rivals[0]).sort().join(', ') + ')');
  const same = c.rivals.every((r, i) => { const v = A.rvView(c, r), o = before[i]; return v.a === o.a && v.b === o.b && JSON.stringify(v.la) === JSON.stringify(o.la) && JSON.stringify(v.lb) === JSON.stringify(o.lb) && v.w === o.w && v.l === o.l && v.edge === o.edge && v.id === o.id; });
  check(same, 'reading them gives exactly what the old save held (names, looks, record, edge)');
  check(JSON.stringify(A.wdById(c.world, c.rivals[1].pb).lk) === JSON.stringify({ hair: 'bun', top: 'tee' }), 'a look she was shown with becomes her world player\'s kept look');
  const snap = JSON.stringify(c); A.rvHomeFix(c);
  check(JSON.stringify(c) === snap, 'a second repair changes nothing');
}
// 3. no world players
{
  const c = { age: 30, year: 2040, week: 3, stage: 'pro', s: sheet(60), rivals: [{ id: 'r1', a: 'Okafor', b: 'Larsen', la: { hair: 'bun' }, lb: { hair: 'long' }, edge: 3, w: 2, l: 5, stage: 'pro' }] };
  const snap = JSON.stringify(c); A.rvHomeFix(c);
  const v = A.rvView(c, c.rivals[0]);
  check(JSON.stringify(c) === snap && v.a === 'Okafor' && v.b === 'Larsen' && v.la.hair === 'bun' && v.w === 2 && v.l === 5, 'a rival with no world players keeps her saved names and looks');
}
// 4. reading never writes
{
  const c = oldCareer(2); A.rvHomeFix(c);
  const snap = JSON.stringify(c);
  A.rvViews(c); A.rvView(c, c.rivals[0]); A.rvById(c, c.rivals[0].id); A.rvNow(c); A.cmRivalOf(c, { p: [A.wdById(c.world, c.rivals[0].pb), A.wdById(c.world, c.rivals[0].pa)] });
  check(JSON.stringify(c) === snap, 'reading a rival never changes the save');
  check(A.cmRivalOf(c, { p: [A.wdById(c.world, c.rivals[0].pb), A.wdById(c.world, c.rivals[0].pa)] }) === c.rivals[0] && A.rvView(c, null) === null && A.rvById(c, null) === null, 'a world team is matched to its rivalry in either order');
}
// a young Lily in her first season, with the world she starts in
function young(seed) {
  A.reseed(seed);
  const W = A.wdNew(seed, 2038), cap = {}; A.SK.forEach((k, i) => { cap[k] = 74 + i; });
  return { age: 12, year: 2038, week: 10, stage: 'youth', s: sheet(13), cap, world: W, rivals: [] };
}
// 5. the lifelong rival
{
  let ok = true, why = '';
  for (let seed = 1; seed <= 10 && ok; seed++) {
    const c = young(seed), d0 = A.dice(); A.NEWS.length = 0;
    const r = A.rvLifeSet(c), p = r && A.wdById(c.world, r.pa), tgt = 77 - A.RV_LIFE.under;
    if (!r || !p) { ok = false; why = 'none, seed ' + seed; break; }
    const year = c.world.P.filter((q) => q.by === 2026 && q.st !== 'x'), best = Math.min.apply(null, year.map((q) => Math.abs(q.pt - tgt)));
    if (p.by !== 2026 || A.rvBy(c) !== 2026) { ok = false; why = 'born ' + p.by; }
    else if (Math.abs(Math.abs(p.pt - tgt) - best) > 1e-9) { ok = false; why = 'not the nearest ceiling'; }
    else if (Object.keys(r).sort().join() !== 'id,k,l,pa,pm,w,y0' || r.k !== 'life' || r.w || r.l) { ok = false; why = 'saved ' + Object.keys(r).sort().join(); }
    else if (!(p.k === 1 && p.lf === 1) || A.dice() !== d0 || A.NEWS.length !== 1 || A.NEWS[0].indexOf(p.n) !== 0) { ok = false; why = 'not kept, or dice, or no line'; }
    else if (A.rvLifeSet(c) !== null || c.rivals.length !== 1 || A.rvLife(c) !== r || A.rvNow(c)[0] !== r) { ok = false; why = 'named twice'; }
    const c2 = young(seed); if (ok && A.rvLifeSet(c2).pa !== r.pa) { ok = false; why = 'not repeatable'; }
  }
  check(ok, 'the lifelong rival is the player born in Lily\'s year with the ceiling nearest hers: named once, kept in the world, no dice, repeatable' + (ok ? '' : ' (' + why + ')'));
  const c = career(3); c.partner.wid = c.partner.wid; const r = A.rvLifeSet(c), p = A.wdById(c.world, r.pa);
  check(p && Math.abs(p.by - A.rvBy(c)) <= A.RV_LIFE.span && p.i !== c.partner.wid && p.st === 'p', 'a career already under way gets one near her age, at her level, never her partner (born ' + p.by + ', Lily ' + A.rvBy(c) + ')');
  const none = career(4); none.world.P.forEach((q) => { if (Math.abs(q.by - A.rvBy(none)) <= A.RV_LIFE.span) q.st = 'x'; });
  check(A.rvLifeSet(none) === null && none.lf0 === 1 && A.rvLifeSet(none) === null && none.rivals.length === 0, 'with nobody near her age the career notes it once and has no lifelong rival');
  const sk = A.rvSkip(c, {}); check(sk[r.pa] === 1 && Object.keys(sk).length === 1, 'a rival is never offered to Lily as a partner');
}
// 6. the world keeps her playing
{
  let ok = true, why = '';
  for (let seed = 1; seed <= 6 && ok; seed++) {
    const c = young(seed), r = A.rvLifeSet(c), p = A.wdById(c.world, r.pa), lv = [];
    for (let y = 2039; y <= 2066 && ok; y++) { A.wdSeason(c.world, y); const st = A.wdById(c.world, r.pa).st; if (st === 'x') { ok = false; why = 'out at ' + (y - p.by) + ', seed ' + seed; } if (lv[lv.length - 1] !== st) lv.push(st); }
    if (ok && lv.join('') !== 'ycp' && lv.join('') !== 'yp') { ok = false; why = 'levels ' + lv.join(''); }
    if (ok) { A.rvRetire(c); if (p.lf) { ok = false; why = 'still held after Lily retired'; } }
  }
  check(ok, 'the world keeps the lifelong rival playing until Lily retires: youth, college or straight to the tour, then pro to 40' + (ok ? '' : ' (' + why + ')'));
  const W = A.wdNew(9, 2040), n0 = W.P.length; let st = W.r; const W2 = A.wdNew(9, 2040);
  check(JSON.stringify(W) === JSON.stringify(W2) && !W.P.some((q) => q.lf || q.rv), 'a world with no lifelong rival is unchanged (' + n0 + ' players, none held)');
}
// 7. the record, and no lift for a person
{
  const r = { edge: 3, w: 0, l: 0 };
  check(A.rvLift(r, 'Pool 1') === 3 && A.rvLift(r, 'Semifinal') === 5 && A.rvLift({ k: 'life', pa: 5 }, 'Final') === 0 && A.rvLift({ k: 'earn', pa: 5, edge: 4 }, 'Pool 1') === 0, 'a rival who is a person plays as herself: no lift (a pair from a career with no world keeps hers)');
  A.rvResult({}, r, true, { res: 'W' }); A.rvResult({}, r, false, { res: 'L' }); A.rvResult({}, r, false, { res: 'L', sets: '18-21' });
  check(r.w === 1 && r.l === 2 && r.last.sets === '18-21', 'a result counts once in the head-to-head and becomes the last meeting');
  check(A.RV_SET.meet === 0.22 && A.RV_SET.meetBig === 0.45, 'the numbers are the ones in docs/rivals.md (met in 22% of rounds, 45% in semifinals, finals and duals)');
}
// 13. earned rivals
{
  const V = (w, l, cl, lt, ko) => ({ w, l, cl, lt, ko, y: 2044 });
  check(!A.rvEarned(V(4, 0, 0, 0, 0)) && !A.rvEarned(V(0, 5, 0, 0, 0)) && !A.rvEarned(V(1, 1, 2, 2, 1)) && A.rvEarned(V(1, 2, 2, 1, 0)) && A.rvEarned(V(3, 2, 1, 0, 0)) && A.rvEarned(V(0, 4, 1, 2, 2)) && !A.rvEarned(null),
    'the rule: ' + A.RV_EARN.n + ' or more meetings and a score of ' + A.RV_EARN.min + ' (meetings, close ones, late rounds, knockouts, how even it is); one-sided pool matches never make a rivalry');
  const c = career(6), T = A.wdTeams(c.world, 'p', 2044).filter((t) => t.p[0].i !== c.partner.wid && t.p[1].i !== c.partner.wid && t.p[0].m === t.p[1].i);
  const tid = (t) => t.p[0].i + '-' + t.p[1].i, play = (t, n) => { for (let i = 0; i < n; i++) A.vsAdd(c, tid(t), i % 2 === 0, '21-19, 19-21, 15-13', 'Semifinal'); };
  const d0 = A.dice(); A.NEWS.length = 0;
  play(T[0], 2); check(A.rvEarnMaybe(c, tid(T[0])) === null && c.rivals.length === 0, 'two meetings are not a rivalry yet');
  play(T[0], 2); const snap = JSON.stringify(c.vs), r1 = A.rvEarnMaybe(c, tid(T[0]));
  check(r1 && r1.k === 'earn' && [T[0].p[0].i, T[0].p[1].i].includes(r1.pa) && r1.w === 2 && r1.l === 2 && Object.keys(r1).sort().join() === 'h,ha,id,k,l,pa,pm,w,y0' && A.wdById(c.world, r1.pa).k === 1 && JSON.stringify(c.vs) === snap && A.NEWS.length === 1 && A.dice() === d0,
    'four close semifinals, two each: a rivalry with one of them, starting from the record, no dice (' + (A.NEWS[0] || '') + ')');
  check(A.rvEarnMaybe(c, tid(T[0])) === null && c.rivals.length === 1 && A.rvMate(c, r1) === (r1.pa === T[0].p[0].i ? T[0].p[1].i : T[0].p[0].i) && A.cmRivalOf(c, T[0]) === r1, 'her partner is covered by it while they play together, and their team is a rival match');
  const mate = c.partner.wid, low = A.wdById(c.world, T[1].p[1].i); A.vsAdd(c, mate + '-' + low.i, true, '21-19', 'Final'); c.vs[mate] = [2, 2, 4, 4, 2, 2044]; c.vs[low.i] = [0, 1, 0, 0, 0, 2044];
  check(A.rvEarnMaybe(c, mate + '-' + low.i) === null, 'her own partner is never picked');
  c.exes = [{ wid: T[2].p[0].i, end: 'hard' }]; c.vs[T[2].p[0].i] = [2, 2, 4, 4, 2, 2044]; c.vs[T[2].p[1].i] = [0, 1, 0, 0, 0, 2044];
  check(A.rvEarnMaybe(c, tid(T[2])) === null, 'a former partner after a hard split is already a rival and is not picked again');
  { const d = clone(c), T5 = T[5]; for (let i = 0; i < 4; i++) A.vsAdd(d, tid(T5), i % 2 === 0, '21-19, 19-21, 15-13', 'Semifinal');
    d.fr = { id: T5.p[0].i, y0: d.year, tw: 0, sc: 0, w: 0, l: 0 }; const rf = A.rvEarnMaybe(d, tid(T5));
    check(rf && rf.pa === T5.p[1].i, 'her friend on tour is never earned as a rival: the rivalry goes to her partner');
    const e = clone(d); e.rivals = e.rivals.filter((r) => r.pa !== T5.p[1].i); e.fr.off = e.year; const rg = A.rvEarnMaybe(e, tid(T5));
    check(rg && [T5.p[0].i, T5.p[1].i].includes(rg.pa), 'once the friendship has ended she can be'); }
  play(T[3], 4); const r2 = A.rvEarnMaybe(c, tid(T[3])); play(T[4], 4);
  check(r2 && A.rvEarnMaybe(c, tid(T[4])) === null && A.rvNow(c).length === 2, 'two earned rivals at most');
  c.vs[T[5].p[0].i] = [1, 2, 3, 3, 2, 2044]; c.vs[T[5].p[1].i] = [1, 2, 1, 0, 0, 2044]; r2.off = 2044;
  const r3 = A.rvEarnMaybe(c, tid(T[5])); check(r3 && r3.pa === T[5].p[0].i, 'of two partners the one with the stronger record is the rival');
  r3.off = 2045; r2.off = undefined; delete r2.off; r1.off = 2044; A.NEWS.length = 0;
  const back = A.rvEarnMaybe(c, tid(T[5])); check(back === r3 && !r3.off && /back on/.test(A.NEWS[0]), 'a cooled rivalry comes back with its record when it is earned again');
}
// 14. her partner now, a new partner, cooling
{
  const c = career(8), T = A.wdTeams(c.world, 'p', 2044).filter((t) => t.p[0].i !== c.partner.wid && t.p[1].i !== c.partner.wid && t.p[0].m === t.p[1].i);
  const a = T[0].p[0], b = T[0].p[1], x = T[1].p[0], y = T[1].p[1];
  c.rivals.push({ id: 're' + a.i, pa: a.i, k: 'earn', w: 2, l: 2, y0: 2044, pm: b.i });
  const r = c.rivals[0], d0 = A.dice(); A.NEWS.length = 0;
  A.rvWeek(c); check(A.NEWS.length === 0 && A.rvView(c, r).b === b.n && A.rvView(c, r).pb === b.i, 'her partner is whoever she plays with in the world');
  a.m = x.i; x.m = a.i; b.m = y.i; y.m = b.i;
  const v = A.rvView(c, r); A.rvWeek(c);
  check(v.b === x.n && A.rvMate(c, r) === x.i && A.NEWS.length === 1 && A.NEWS[0].indexOf(a.n + ' (rival) has a new partner: ' + x.n) === 0 && A.NEWS[0].indexOf(b.n) > 0 && r.pm === x.i, 'the rivalry follows her to a new partner, with a line in the inbox (' + A.NEWS[0] + ')');
  A.rvWeek(c); check(A.NEWS.length === 1, 'said once');
  check(A.cmRivalOf(c, { p: [x, a] }) === r && A.cmRivalOf(c, { p: [b, y] }) === null, 'her new team is the rival match; her old partner\'s team is not');
  a.m = 0; x.m = 0; A.rvWeek(c); check(A.NEWS.length === 1 && A.rvView(c, r).b === '' && A.rvNames(A.rvView(c, r)) === a.n, 'between partners she is a rival on her own');
  c.year = 2044 + A.RV_EARN.cool; A.rvWeek(c); check(!r.off, 'not cooled after ' + A.RV_EARN.cool + ' years');
  c.year++; A.rvWeek(c); check(r.off === c.year && A.rvNow(c).length === 0 && /cooled/.test(A.NEWS[A.NEWS.length - 1]) && r.w === 2, 'an earned rivalry cools after more than ' + A.RV_EARN.cool + ' years without a meeting; its record is kept');
  const c2 = career(8); const p2 = A.wdTeams(c2.world, 'p', 2044)[2].p[0]; c2.rivals.push({ id: 're' + p2.i, pa: p2.i, k: 'earn', w: 1, l: 3, y0: 2044, pm: 0 }, { id: 'rl9', pa: A.wdTeams(c2.world, 'p', 2044)[4].p[0].i, k: 'life', w: 0, l: 0, y0: 2030, pm: 0 });
  p2.st = 'x'; A.wdById(c2.world, c2.rivals[1].pa).m = 0; c2.year = 2060; A.rvWeek(c2);
  check(c2.rivals[0].off === 2060 && !c2.rivals[1].off && A.rvNow(c2).length === 1 && A.rvNow(c2)[0].k === 'life', 'an earned rival who stops playing ends it; the lifelong rivalry never cools');
  check(A.dice() === d0, 'none of it draws dice');
}
// 15. an older save's pairs
{
  const c = oldCareer(3); A.rvHomeFix(c);
  c.rivals[0].w = 5; c.rivals[0].l = 3; c.rivals[0].last = { y: 2043, ev: 'Open', rd: 'Final', res: 'L', sets: '19-21' }; c.rivals[1].stage = 'college';
  const pa = c.rivals.map((r) => r.pa), pb = c.rivals.map((r) => r.pb); A.NEWS.length = 0;
  check(A.rvPeopleFix(c) === true, 'an older save\'s rival pairs are repaired once');
  const e0 = c.rivals[0], e1 = c.rivals[1], lf = A.rvLife(c);
  check(e0.k === 'earn' && e0.pa === pa[0] && e0.pm === pb[0] && e0.w === 5 && e0.l === 3 && !e0.off && e0.pb === undefined && e0.stage === undefined && e0.edge === undefined && A.rvView(c, e0).pb === pb[0], 'a current pair carries over as an earned rivalry with its record; her partner is read from the world');
  check(e1.k === 'earn' && e1.off && A.rvNow(c).indexOf(e1) < 0, 'a pair from an earlier stage is kept as a cooled rivalry');
  check(lf && lf.k === 'life' && lf.pa !== pa[0] && A.rvNow(c)[0] === lf && A.NEWS.length === 1 && !c.world.P.some((p) => p.rv), 'the lifelong rival is named, and pairs are no longer frozen');
  const snap = JSON.stringify(c); check(A.rvPeopleFix(c) === false && JSON.stringify(c) === snap, 'a second repair changes nothing');
  const c3 = oldCareer(3); A.rvHomeFix(c3);
  const q0 = c3.rivals[0].pb, x1 = c3.rivals[1].pa; A.wdById(c3.world, c3.rivals[0].pa).st = 'x'; A.wdById(c3.world, x1).st = 'x'; A.wdById(c3.world, c3.rivals[1].pb).st = 'x';
  A.rvPeopleFix(c3);
  check(c3.rivals[0].pa === q0 && !c3.rivals[0].off && A.rvNow(c3).indexOf(c3.rivals[0]) >= 0, 'a pair whose first player has stopped playing goes on with her partner');
  check(c3.rivals[1].pa === x1 && c3.rivals[1].off && A.rvNow(c3).indexOf(c3.rivals[1]) < 0, 'a pair with nobody still playing is kept as a cooled rivalry');
  const nw = { age: 30, year: 2040, week: 3, stage: 'pro', s: sheet(60), rivals: [{ id: 'r1', a: 'Okafor', b: 'Larsen', edge: 3, w: 2, l: 5, stage: 'pro' }] }, s2 = JSON.stringify(nw);
  check(A.rvPeopleFix(nw) === false && JSON.stringify(nw) === s2 && A.rvNow(nw).length === 1 && A.rvView(nw, nw.rivals[0]).b === 'Larsen', 'a career with no player world keeps its pairs as they were');
}
// 8. nobody else reads who a rival is from c.rivals
{
  const bad = [];
  fs.readdirSync(path.join(root, 'src')).filter((f) => /\.js$/.test(f) && f !== '30f-rivals.js').forEach((f) => {
    src(f).split('\n').forEach((line, i) => {
      if (!/\.rivals\b/.test(line)) return;
      if (f === '30b-lily-world.js' && /join\(r\.a, r\.la/.test(src(f).split('\n')[i + 2] || '')) return;   // cmWorldInit: an older save's rivals join the world, once
      if (/\.rivals \|\| \[\]\)\.forEach\(function \(r\) \{\s*$/.test(line) || /r\.pa|r\.pb|!c\.rivals/.test(line)) return;   // ids only, or the repair
      bad.push(f + ':' + (i + 1));
    });
  });
  const bare = fs.readdirSync(path.join(root, 'src')).filter((f) => /\.js$/.test(f)).filter((f) => /cmRivals\(\)/.test(src(f)));
  check(bare.length === 0, 'every new stage names the career it makes rivals for' + (bare.length ? ': ' + bare.join(', ') : ''));
  check(bad.length === 0, 'no other part reads rivals straight from the save' + (bad.length ? ': ' + bad.join(', ') : ''));
}

// ---- Stage 1: rivals with a memory (story only)
//  9. Meetings and the run: newest first, at most 12, an older save starts from its last meeting.
// 10. Her record against every player: counted per player, close and late rounds and knockouts, kept small.
// 11. Lines come from the history, in the speaker's voice; reading one never changes the save; a line never repeats in a row.
// 12. Former partners: wished well is warm, a failed talk or being dropped while invested is hard, and only a hard one is a rival.
{
  const r = { id: 'r1', edge: 3, w: 2, l: 1, last: { y: 2043, ev: 'Open', rd: 'Pool 1', res: 'L', sets: '18-21' } };
  check(A.rvRun(r) === -1 && A.rvMeets(r).length === 1, 'an older save\'s rival starts from her last meeting (run ' + A.rvRun(r) + ')');
  A.rvResult(null, r, false, { y: 2044, ev: 'A', rd: 'Final', res: 'L', sets: '19-21' }); A.rvResult(null, r, false, { y: 2044, ev: 'B', rd: 'Pool 2', res: 'L', sets: '10-21' });
  check(r.st === -3 && r.ms.length === 3 && r.ms[0].ev === 'B' && r.ms[2].ev === 'Open' && r.l === 3 && r.last === r.ms[0], 'losses in a row count as a run, newest meeting first, each meeting kept once');
  A.rvResult(null, r, true, { y: 2044, ev: 'C', rd: 'Semifinal', res: 'W', sets: '21-10' });
  check(r.st === 1, 'a win ends the run and starts hers');
  for (let i = 0; i < 20; i++) A.rvResult(null, r, true, { y: 2045, ev: 'E' + i, rd: 'Pool 1', res: 'W', sets: '21-15' });
  check(r.ms.length === 12 && r.st === 21, 'the page keeps the 12 newest meetings');
  check(A.rvClose('21-19') && A.rvClose('21-10, 15-21, 15-9') && !A.rvClose('21-15') && !A.rvClose('21-12, 21-17'), 'a close match went to three sets or was decided by two points');
}
{
  const c = { year: 2044 };
  A.vsAdd(c, '5-9', true, '21-19', 'Pool 1'); A.vsAdd(c, '5-9', false, '15-21', 'Semifinal'); A.vsAdd(c, '5-12', false, '10-21', 'Quarterfinal'); A.vsAdd(c, null, true, '21-3', 'Final'); A.vsAdd(c, 'x', true, '21-3', 'Final');
  const v5 = A.vsOf(c, 5), v9 = A.vsOf(c, 9), v12 = A.vsOf(c, 12);
  check(v5.w === 1 && v5.l === 2 && v5.cl === 1 && v5.lt === 1 && v5.ko === 2 && v9.w === 1 && v9.l === 1 && v12.l === 1 && Object.keys(c.vs).length === 3 && A.vsOf(c, 77) === null, 'her record is kept for each player across the net (wins, losses, close, late rounds, knocked out)');
  const big = { year: 2050 }; for (let i = 1; i <= 450; i++) { big.year = 2040 + Math.floor(i / 50); A.vsAdd(big, i + '-' + (i + 1000), true, '21-15', 'Pool 1'); }
  check(Object.keys(big.vs).length <= 400 && big.vs['450'] && !big.vs['1'], 'the record stays small: the oldest players go first (' + Object.keys(big.vs).length + ' kept)');
}
{
  const c = career(3); A.cmRivals(c);
  const r = c.rivals[0], v = () => A.rvView(c, r);
  const snap = JSON.stringify(c), p0 = A.rvPre(c, v());
  check(JSON.stringify(c) === snap && /First time across the net/.test(p0.t) && p0.who === A.wdById(c.world, r.pa).n.split(' ')[0], 'before a first meeting she says so, and reading the line changes nothing ("' + p0.t + '")');
  const voice = A.RV_SAY[A.rvPs(c, r.pa).k];
  check(voice && p0.t.endsWith(voice.pre) && Object.keys(A.RV_SAY).length === A.PS_TYPES.length && A.PS_TYPES.every((T) => A.RV_SAY[T.k] && A.RV_SAY[T.k].pre && A.RV_SAY[T.k].w && A.RV_SAY[T.k].l), 'the line ends in her own voice, and every personality type has one');
  let said = [], rep = false, pre = [];
  for (let i = 0; i < 14; i++) {
    const win = i % 5 === 0, mt = { y: 2044 + Math.floor(i / 4), ev: 'Ev' + i, rd: i % 3 ? 'Pool 1' : 'Final', res: win ? 'W' : 'L', sets: i % 2 ? '21-19' : '21-12' };
    c.year = mt.y; pre.push(A.rvPre(c, v()).t);
    const was = A.rvRun(r); A.rvResult(c, r, win, mt);
    const L = A.rvPost(c, v(), win, was); if (said.length && said[said.length - 1] === L.t) rep = true; said.push(L.t);
  }
  check(!rep && new Set(said).size >= 6, 'over 14 meetings no line is said twice in a row (' + new Set(said).size + ' different lines)');
  check(new Set(pre).size >= 5 && pre.some((t) => /in a row for us/.test(t)) && pre.some((t) => /time this season/.test(t)), 'her line before a match follows the history (' + new Set(pre).size + ' different openings)');
}
{
  const mk = (chem, n, end) => ({ partner: { wid: 9, chem, h: { w: n, l: 0 }, end }, exes: [] });
  check(A.rvExEnd(mk(80, 30, 'warm')) === 'warm' && A.rvExEnd(mk(10, 0, 'hard')) === 'hard', 'a partner who leaves: wished well is warm, a failed talk is hard');
  check(A.rvExEnd(mk(A.RV_EX.chem, A.RV_EX.min)) === 'hard' && A.rvExEnd(mk(A.RV_EX.chem - 1, 50)) === null && A.rvExEnd(mk(90, A.RV_EX.min - 1)) === null && A.rvExEnd({ partner: { sub: 1, chem: 90, h: { w: 50, l: 0 } } }) === null, 'a partner Lily replaces takes it hard only when she was invested (chemistry ' + A.RV_EX.chem + '+ after ' + A.RV_EX.min + '+ matches)');
  const c = career(4); c.exes = [{ wid: c.rivals.length + 1, n: 'Ava Carter', end: 'warm' }, { wid: A.wdById(c.world, c.partner.wid).i, n: 'Mia Stone', end: 'hard', y0: 2040, y1: 2042, w: 20, l: 10 }, { wid: 0, n: 'Old', end: 'hard' }];
  const H = A.rvExHard(c);
  check(H.length === 1 && H[0].n === 'Mia Stone', 'only a hard split makes a former partner a rival');
  const snap = JSON.stringify(c), q0 = A.rvExPre(c, H[0]);
  check(JSON.stringify(c) === snap && /Strange to be on this side/.test(q0.t), 'her first line across the net, read without changing the save');
  A.rvExMeet(H[0], false, { y: 2044 }); const a1 = A.rvExPost(c, H[0], false); A.rvExMeet(H[0], false, { y: 2044 }); const a2 = A.rvExPost(c, H[0], false);
  check(H[0].vl === 2 && !H[0].vw && a1.t !== a2.t && /I know every shot/.test(A.rvExPre(c, H[0]).t), 'her record against Lily since the split, and she does not repeat herself');
}

// ---- Stage 4: heat and rivals who adapt
// 16. heat
{
  const c = career(5); c.rivals = []; A.rvLifeSet(c);
  const lf = A.rvLife(c), e = { id: 're9', pa: 9, k: 'earn', w: 2, l: 2, y0: c.year, pm: 0, h: A.RV_HEAT.start, ha: c.year * 52 + c.week };
  c.rivals.push(e);
  const snap = JSON.stringify(c);
  check(A.rvHeat(c, lf) === A.RV_HEAT.life && A.rvHeat(c, e) === A.RV_HEAT.start && A.rvHeat(c, { id: 'r1', pa: 1, pb: 2 }) === 0 && JSON.stringify(c) === snap, 'heat: the lifelong rival starts at her floor, an earned rival at the start value, a pair has none; reading changes nothing');
  const h1 = A.rvHeatAdd(c, e, { sets: '21-10, 21-12', rd: 'Pool 1' }, false);
  const h2 = A.rvHeatAdd(c, e, { sets: '21-19, 19-21, 15-13', rd: 'Final' }, true);
  check(h1 === A.RV_HEAT.start + A.RV_HEAT.meet && h2 === h1 + A.RV_HEAT.meet + A.RV_HEAT.close + A.RV_HEAT.late + A.RV_HEAT.ko, 'a meeting raises it; a close final that put her out raises it most (' + h1 + ', ' + h2 + ')');
  c.week += 20; const cool = A.rvHeat(c, e);
  check(cool === Math.round(h2 - 20 * A.RV_HEAT.cool), 'it cools by the week (' + h2 + ' to ' + cool + ' in 20 weeks)');
  c.year += 6; check(A.rvHeat(c, e) === 0 && A.rvHeat(c, lf) === A.RV_HEAT.life, 'years apart: an earned rivalry goes cold, the lifelong one keeps its floor');
  for (let i = 0; i < 20; i++) A.rvHeatAdd(c, e, { sets: '21-19, 19-21, 15-13', rd: 'Final' }, true);
  const S = A.rvStakes(c, e), champ = +src('30e-reputation-feed.js').match(/fin: \{ champ: (\d+)/)[1];
  check(e.h === 100 && S.h === 100 && S.w.rep === A.RV_HEAT.rep && S.l.rep === A.RV_HEAT.repL && S.w.tru === A.RV_HEAT.tru && S.l.tru === A.RV_HEAT.truL, 'heat tops out at 100, where the stakes are the numbers in RV_HEAT');
  check(S.w.rep < champ && S.l.rep < champ && S.l.rep <= S.w.rep, 'one rival result moves reputation by less than the smallest title does (' + S.w.rep + ' against ' + champ + ')');
  check(A.rvBigOf(c, e, 0) === A.RV_HEAT.big && A.rvBigOf(c, e, 0.85) === 1 && A.rvBigOf(c, null, 0.35) === 0.35 && A.rvBigOf(c, { id: 'r1', pa: 1, pb: 2 }, 0.35) === 0.35, 'pressure: heat adds to the match\'s own big-match value, capped at the engine\'s 1; no rivalry, no change');
  const z = A.rvStakes(c, { id: 'r1', pa: 1, pb: 2 }); check(z.w.rep === 0 && z.l.rep === 0 && z.w.tru === 0, 'a match with no heat is worth nothing extra');
}
// 17. rivals adapt
{
  const st = { k: 6, ae: 5, att: 20, ace: 3, se: 1, sva: 12, blk: 0, dig: 4, ast: 6, sre: 1, rec: 12 };
  const R = A.rvAdaptRead(st);
  check(R.fix === 'hit' && R.lean === 'serve', 'read from her stat line: 5 errors in 20 swings is what Lily exposed, 3 aces is what worked (' + R.fix + ', ' + R.lean + ')');
  check(A.rvAdaptRead({ k: 8, ae: 1, att: 20, sre: 0, rec: 10, se: 1, sva: 12 }).fix === null && A.rvAdaptRead(null).fix === null, 'a clean match exposes nothing');
  const r = { id: 're9', pa: 9, k: 'earn', w: 0, l: 0 }, sum = (ad) => Object.keys(ad).reduce((a, k) => a + ad[k], 0);
  const d = A.rvAdapt(r, st);
  check(d.fix === 'hit' && d.lean === 'serve' && r.ad.hit === 1 && r.ad.serve === 1 && sum(r.ad) === 0 && Object.keys(r.ad).length === 4 && /worked on her hitting and leaned on her serve/.test(A.rvAdaptTxt(r)), 'one point each, paid for by two other skills: her shifts add up to zero (' + JSON.stringify(r.ad) + ')');
  for (let i = 0; i < 12; i++) A.rvAdapt(r, st);
  check(sum(r.ad) === 0 && A.RV_AD.sk.every((k) => Math.abs(r.ad[k] || 0) <= A.RV_AD.cap) && r.ad.hit === A.RV_AD.cap, 'after many meetings: still zero-sum, no skill moved more than ' + A.RV_AD.cap + ' (' + JSON.stringify(r.ad) + ')');
  const them = [{ serve: 50, pass: 50, set: 50, hit: 50, block: 50, def: 50, mental: 50 }, { serve: 50, pass: 50, set: 50, hit: 50, block: 50, def: 50, mental: 50 }], t0 = JSON.stringify(them[0]);
  A.rvAdaptApply(r, them, '4-9');
  const tot = (p) => A.RV_AD.sk.reduce((a, k) => a + p[k], 0);
  check(JSON.stringify(them[0]) === t0 && them[1].hit === 50 + r.ad.hit && tot(them[1]) === 300 && them[1].mental === 50, 'against Lily her sheet shifts and its total stays the same; her partner is untouched');
  const pair = { id: 'r1', pa: 9, pb: 4 }; check(A.rvAdapt(pair, st) === null && !pair.ad && A.rvAdaptApply(pair, them, '4-9') === them && A.rvAdaptTxt(pair) === '', 'a pair without a person never adapts');
  check(A.rvStatOf(r, { them: [{ st: { k: 1 } }, { st: { k: 2 } }] }, '4-9').k === 2 && A.rvStatOf(r, { them: [] }, '1-2') === null, 'her own stat line is found by her place in the team');
}

if (fails.length) { console.log('\nFAILED (' + fails.length + ')'); process.exit(1); }
console.log('\nAll rival checks passed.');
