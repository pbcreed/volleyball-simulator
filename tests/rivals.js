// Lily's rival rules on their own (src/30f-rivals.js), in plain Node: no browser, no page.
//  1. The part loads and runs with only the world (src/17) and the helpers it names in RV_NEEDS.
//  2. One home (docs/rivals.md, Stage 0): an older save's rivals lose their copied names and looks once. Reading a rival
//     gives exactly what the old save held, a look she was shown with stays hers, and a second repair changes nothing.
//  3. A rival with no world players keeps everything where it was.
//  4. Reading a rival never changes the save.
//  5. A new rival is a real team a little above Lily, never her partner or a current rival; the career saves no name or look.
//  6. A new stage: two rivals, repeatable; the old stage's marks go; the most-played old rival can carry over with her record.
//  7. The lift and the record: edge, 2 more in semifinals and finals; a result counts once.
//  8. No other part of the game reads who a rival is straight from c.rivals (it would miss the world player).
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
  ${src('30-lily-career.js').match(/function cmOvr\(s\) \{[^\n]*\}/)[0]}
  ${src('30-lily-career.js').match(/function cmAbsW\(c\) \{[^\n]*\}/)[0]}
  ${src('30b-lily-world.js').match(/function cmTeamOf\(W, ids\) \{[^\n]*\}/)[0]}
  function cmLvl(c) { return c.stage === 'pro' ? 'p' : c.stage === 'college' ? 'c' : 'y' + wdDiv(c.age); }
  function cmWdLook(p) { return p.lk || { hair: 'seed ' + p.ls }; }
  var NEWS = []; function cmNews(t) { NEWS.push(t); }
  var BASE_LOOK = {}, LOOKS = { hair: ['long'], hc: ['a', 'b', 'c', 'd', 'e', 'f'], sk: [1], shorts: ['navy'], head: ['visor'], headc: ['white'] };
`;
function load() {
  const ctx = vm.createContext({});
  const names = ['RV_NEEDS', 'RV_SET', 'rvBig', 'rvLift', 'rvNow', 'rvById', 'rvView', 'rvViews', 'cmRivalOf', 'rvResult', 'rvHomeFix', 'cmWorldRival', 'cmRivals',
    'wdNew', 'wdAdd', 'wdById', 'wdTeams', 'wdLilyPair', 'reseed', 'NEWS', 'cmOvr', 'cmWdLook',
    'rvClose', 'rvRun', 'rvMeets', 'vsAdd', 'vsOf', 'rvPs', 'rvPre', 'rvPost', 'rvExEnd', 'rvExHard', 'rvExMeet', 'rvExPre', 'rvExPost', 'RV_SAY', 'RV_EX', 'PS_TYPES'];
  vm.runInContext('(function () {' + HELPERS + src('17-world.js') + '\n' + src('18a-personality.js') + '\n' + src('30f-rivals.js') + '\nthis.api = {' + names.map((n) => n + ': ' + n).join(', ') + '};\n}).call(this);', ctx, { filename: 'rivals' });
  return ctx.api;
}
let A;
try { A = load(); check(true, 'src/30f-rivals.js loads in plain Node with the world and its named helpers'); } catch (e) { check(false, 'loads in plain Node: ' + e.message); process.exit(1); }
check(JSON.stringify(A.RV_NEEDS) === JSON.stringify(['rnd', 'oneOf', 'cmOvr', 'cmLvl', 'cmAbsW', 'cmWdLook', 'cmTeamOf', 'cmNews', 'CM_LAST', 'LOOKS', 'BASE_LOOK', 'wdById', 'wdTeams', 'wdR', 'wdLvl', 'psOf']), 'RV_NEEDS names exactly the helpers this check provides');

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
  const c = career(seed); A.cmRivals(c);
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
// 5. a new rival
{
  let ok = true, why = '';
  for (let seed = 1; seed <= 12 && ok; seed++) {
    const c = career(seed), r = A.cmWorldRival(c), mine = c.partner.wid;
    if (!r) { ok = false; why = 'none found, seed ' + seed; break; }
    const p = A.wdById(c.world, r.pa), q = A.wdById(c.world, r.pb);
    const keys = Object.keys(r).sort().join();
    if (keys !== 'edge,id,l,pa,pb,stage,w') { ok = false; why = 'saved ' + keys; }
    else if (!(p && q && p.m === q.i && p.st === 'p' && q.st === 'p')) { ok = false; why = 'not a pro pair'; }
    else if (r.pa === mine || r.pb === mine) { ok = false; why = 'her partner'; }
    else if (!(r.edge >= 2 && r.edge <= 5 && r.w === 0 && r.l === 0 && r.stage === 'pro')) { ok = false; why = 'edge ' + r.edge; }
    else if (!(p.k === 1 && q.k === 1 && p.rv === 1 && q.rv === 1)) { ok = false; why = 'not kept and marked'; }
    c.rivals.push(r);
    const r2 = A.cmWorldRival(c);
    if (ok && r2 && [r2.pa, r2.pb].some((i) => i === r.pa || i === r.pb)) { ok = false; why = 'a current rival picked again'; }
  }
  check(ok, 'a new rival is a real pair at her level, kept in the world, 2 to 5 above her, never her partner or a current rival, and the career saves only the rivalry' + (ok ? '' : ' (' + why + ')'));
}
// 6. a new stage
{
  const a = career(5), b = career(5);
  A.reseed(77); A.cmRivals(a); A.reseed(77); A.cmRivals(b);
  check(a.rivals.length === 2 && JSON.stringify(a.rivals) === JSON.stringify(b.rivals) && a.rivals[0].pa !== a.rivals[1].pa, 'a new stage gives two rivals, the same from the same dice');
  // the next stage: the old marks go, and the most-played old rival may carry over with her record
  let carried = 0, cleared = true, rec = true;
  for (let seed = 1; seed <= 30; seed++) {
    const c = career(seed, 'college'); c.world.P.forEach((p) => { if (p.st === 'p') p.rv = 1; });
    A.reseed(seed); A.cmRivals(c);
    const old = c.rivals.slice(); old[0].w = 4; old[0].l = 2; old.forEach((r) => { r.stage = 'college'; });
    [old[0].pa, old[0].pb].forEach((i) => { A.wdById(c.world, i).st = 'p'; });   // the pair has moved up too
    c.stage = 'pro'; A.NEWS.length = 0; A.cmRivals(c);
    const now = A.rvNow(c), ids = {}; now.forEach((r) => { ids[r.pa] = ids[r.pb] = 1; });
    if (c.world.P.some((p) => p.rv && !ids[p.i])) cleared = false;
    const m = now.filter((r) => /m$/.test(r.id))[0];
    if (m) { carried++; if (!(m.w === 4 && m.l === 2 && m.pa === old[0].pa && now.length === 2 && A.NEWS.length === 1 && A.NEWS[0].indexOf(A.rvView(c, m).a) > 0)) rec = false; }
    else if (now.length !== 2) rec = false;
  }
  check(cleared, 'only the current rivals stay marked in the world');
  check(carried > 5 && carried < 28 && rec, 'the most-played old rival carries over about 6 times in 10 with her record and a news line (' + carried + ' of 30), and there are still two rivals');
}
// 7. the lift and the record
{
  const r = { edge: 3, w: 0, l: 0 };
  check(A.rvLift(r, 'Pool 1') === 3 && A.rvLift(r, 'Quarterfinal') === 3 && A.rvLift(r, 'Semifinal') === 5 && A.rvLift(r, 'Final') === 5, 'a rival plays her edge above herself, 2 more in semifinals and finals');
  A.rvResult({}, r, true, { res: 'W' }); A.rvResult({}, r, false, { res: 'L' }); A.rvResult({}, r, false, { res: 'L', sets: '18-21' });
  check(r.w === 1 && r.l === 2 && r.last.sets === '18-21', 'a result counts once in the head-to-head and becomes the last meeting');
  check(A.RV_SET.meet === 0.22 && A.RV_SET.meetBig === 0.45 && A.RV_SET.carry === 0.6 && A.RV_SET.n === 2, 'the numbers are the ones in docs/rivals.md (22%, 45%, 6 in 10, two rivals)');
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

if (fails.length) { console.log('\nFAILED (' + fails.length + ')'); process.exit(1); }
console.log('\nAll rival checks passed.');
