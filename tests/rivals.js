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
    'wdNew', 'wdAdd', 'wdById', 'wdTeams', 'wdLilyPair', 'reseed', 'NEWS', 'cmOvr', 'cmWdLook'];
  vm.runInContext('(function () {' + HELPERS + src('17-world.js') + '\n' + src('30f-rivals.js') + '\nthis.api = {' + names.map((n) => n + ': ' + n).join(', ') + '};\n}).call(this);', ctx, { filename: 'rivals' });
  return ctx.api;
}
let A;
try { A = load(); check(true, 'src/30f-rivals.js loads in plain Node with the world and its named helpers'); } catch (e) { check(false, 'loads in plain Node: ' + e.message); process.exit(1); }
check(JSON.stringify(A.RV_NEEDS) === JSON.stringify(['rnd', 'oneOf', 'cmOvr', 'cmLvl', 'cmAbsW', 'cmWdLook', 'cmTeamOf', 'cmNews', 'CM_LAST', 'LOOKS', 'BASE_LOOK', 'wdById', 'wdTeams', 'wdR', 'wdLvl']), 'RV_NEEDS names exactly the helpers this check provides');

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

if (fails.length) { console.log('\nFAILED (' + fails.length + ')'); process.exit(1); }
console.log('\nAll rival checks passed.');
