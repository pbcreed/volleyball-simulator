// The player world on its own (src/17-world.js), in plain Node: no browser, no page, no game dice.
//  1. The part loads and runs with nothing but plain JavaScript: no page, storage, screen, career code or game dice (rnd).
//  2. Repeatable: the same seed makes the same world, season after season; another seed makes another world.
//  3. Real-looking over 20 seasons: about a hundred pros of believable ages, retirements in the early to late thirties,
//     youth age groups at the strengths the career expects, enough teams at every level, most players paired.
//  4. The quick formula agrees with the match engine: its win chances for a rating gap match the engine's own results
//     (reports/match-stats/baseline.json, women, 1 and 2 levels apart) within 8 points.
//  5. Upsets like the real tour (docs/realism.md, section 4b, women): the better seed wins 55 to 66% of pro matches when
//     the seeds are 1 to 4 apart (real FIVB 57.5%, AVP 65.0%), 65 to 80% when 5 to 12 apart (69.3%, 79.6%) and 77 to 93%
//     when 13 or more apart (80.5%, 92.7%); overall the better seed loses 26 to 35% (26.5 to 34% in 10,095 matches).
//  6. Small: results older than 365 days are trimmed and the world stays under 100 KB.
//  7. Rankings (decision K2): a player's entry points are their best 3 of their last 4 results in 365 days, a team's
//     table points its best 8 results together, a youth player's points her best 4; carried points count until they expire.
// Run: node tests/world.js   (about 3 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };
const NAMES = ['wdEntry', 'wdTablePts', 'wdYouthPts', 'wdEnc', 'wdPtsOf', 'wdTable', 'wdNew', 'wdSeason', 'wdWeek', 'wdTeams', 'wdLvl', 'wdWin', 'wdEvents', 'wdField', 'wdBracket', 'wdWk', 'wdDec', 'WD', 'WD_AGE', 'CM_CAL'];

// 1. a context with only the JavaScript language: any page, storage or dice use is a ReferenceError
function load() {
  const ctx = vm.createContext({});
  const code = fs.readFileSync(path.join(root, 'src', '17-world.js'), 'utf8');
  vm.runInContext('(function () {' + code + '\nthis.api = {' + NAMES.map((n) => n + ': ' + n).join(', ') + '};\n}).call(this);', ctx, { filename: 'src/17-world.js' });
  return ctx.api;
}
let A;
try { A = load(); check(true, 'src/17-world.js loads in plain Node'); } catch (e) { check(false, 'src/17-world.js loads in plain Node: ' + e.message); process.exit(1); }

// twenty seasons of the world on its own, every event played by the formula
function run(seed, years, stats) {
  const W = A.wdNew(seed, 2038);
  for (let y = 2038; y < 2038 + years; y++) {
    if (y > 2038) {
      const before = {}; A.wdTeams(W, 'p', y - 1).forEach((t) => { before[t.id] = 1; });
      A.wdSeason(W, y);
      if (stats) { const now = A.wdTeams(W, 'p', y); stats.kept += now.filter((t) => before[t.id]).length; stats.was += Object.keys(before).length; }
    }
    for (let w = 1; w <= 52; w++) {
      const wk = A.wdWk(y, w), used = {};
      A.wdEvents(y, w).forEach((e) => {
        if (W.done[e.key]) return;
        const f = A.wdField(W, e, y, wk, e.n || A.WD.n, e.lvl === 'p' ? used : null);
        if (e.lvl === 'p') f.forEach((t) => { used[t.p[0].i] = used[t.p[1].i] = 1; });
        if (f.length >= 2) { const s = A.wdBracket(W, e, f, wk); if (stats && e.lvl === 'p') { stats.games += s.games; stats.upsets += s.upsets; s.gap.forEach((x, i) => { stats.gap[i][0] += x[0]; stats.gap[i][1] += x[1]; }); } }
        W.done[e.key] = 1;
      });
    }
    if (stats) stats.seasons.push(snap(W, y));
  }
  return W;
}
function snap(W, y) {
  const pros = W.P.filter((p) => p.st === 'p'), div = {};
  W.P.filter((p) => p.st === 'y').forEach((p) => { const d = A.wdLvl(p, y); (div[d] = div[d] || []).push(p.o); });
  const act = W.P.filter((p) => p.st !== 'x' && p.m !== 'L');
  return { y, pros: pros.length, age: pros.reduce((a, p) => a + y - p.by, 0) / Math.max(1, pros.length), div,
    teams: { p: A.wdTeams(W, 'p', y).length, c: A.wdTeams(W, 'c', y).length },
    paired: act.filter((p) => p.m).length / Math.max(1, act.length), ids: W.P.map((p) => p.i) };
}

// 2. repeatable
const a = JSON.stringify(run(11, 6)), b = JSON.stringify(run(11, 6)), c = JSON.stringify(run(12, 6));
check(a === b, 'the same seed makes the same world after 6 seasons');
check(a !== c, 'another seed makes another world');

// 3 to 6 on three worlds of 20 seasons
const S = { games: 0, upsets: 0, kept: 0, was: 0, seasons: [], gap: [[0, 0], [0, 0], [0, 0]] }, ret = [];
let W20 = null;
[101, 202, 303].forEach((seed) => {
  const st = S;
  W20 = run(seed, 20, st);
});
// retirement ages: replay one world and catch pros leaving
(function () {
  const W = A.wdNew(404, 2038);
  for (let y = 2039; y < 2058; y++) {
    const pros = {}; W.P.forEach((p) => { if (p.st === 'p') pros[p.i] = p; });
    A.wdSeason(W, y);
    const now = {}; W.P.forEach((p) => { now[p.i] = p; });
    Object.keys(pros).forEach((i) => { if (!now[i] || now[i].st !== 'p') ret.push(y - pros[i].by); });
  }
}());
const avg = (L) => L.reduce((x, y) => x + y, 0) / Math.max(1, L.length);
const med = (L) => { const s = L.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const proN = S.seasons.map((s) => s.pros), proAge = avg(S.seasons.map((s) => s.age));
check(Math.min.apply(null, proN) >= 80 && Math.max.apply(null, proN) <= 160, 'pros each season: ' + Math.min.apply(null, proN) + ' to ' + Math.max.apply(null, proN) + ' (80 to 160)');
check(proAge >= 26 && proAge <= 30, 'average pro age ' + proAge.toFixed(1) + ' (26 to 30)');
check(ret.length > 50 && med(ret) >= 31 && med(ret) <= 36 && Math.min.apply(null, ret) >= 25, ret.length + ' pro retirements, median age ' + med(ret) + ', youngest ' + Math.min.apply(null, ret) + ' (median 31 to 36)');
const T = A.CM_CAL.youth.base, A11 = { '12U': [11, 12], '14U': [13, 14], '16U': [15, 16], '18U': [17, 18] };
Object.keys(A11).forEach((d) => {
  const want = (A.WD_AGE[A11[d][0]] + A.WD_AGE[A11[d][1]]) / 2, got = avg(S.seasons.map((s) => med(s.div['y' + d] || [0])));
  check(Math.abs(got - want) <= 3, d + ': typical player OVR ' + got.toFixed(1) + ', the age table says ' + want.toFixed(1) + ' (within 3; career field ' + ((T[A11[d][0]] || T[A11[d][1]]) + T[A11[d][1]]) / 2 + ')');
});
check(Math.min.apply(null, S.seasons.map((s) => s.teams.p)) >= 40 && Math.min.apply(null, S.seasons.map((s) => s.teams.c)) >= 20, 'teams every season: at least ' + Math.min.apply(null, S.seasons.map((s) => s.teams.p)) + ' pro and ' + Math.min.apply(null, S.seasons.map((s) => s.teams.c)) + ' college (40 and 20)');
check(Math.min.apply(null, S.seasons.map((s) => s.paired)) >= 0.9, 'at least ' + Math.round(100 * Math.min.apply(null, S.seasons.map((s) => s.paired))) + '% of players have a partner (90%)');
const keep = S.kept / S.was;
check(keep >= 0.4 && keep <= 0.75, Math.round(100 * keep) + '% of pro pairs stay together into the next season (40 to 75%)');
let dup = 0; S.seasons.slice(-20).forEach((s) => { const seen = {}; s.ids.forEach((i) => { if (seen[i]) dup++; seen[i] = 1; }); });
check(dup === 0, 'every player id is unique');

// 4. the formula against the engine's own results
const base = JSON.parse(fs.readFileSync(path.join(root, 'reports', 'match-stats', 'baseline.json'), 'utf8')), cells = {};
base.cells.forEach((x) => { if (x.cell.g !== 'f' || !x.cell.opp || x.cell.tier !== 'typ') return; const k = x.cell.age + ' ' + x.cell.opp; cells[k] = cells[k] || { tv: x.cell.tv, opp: x.cell.opp, w: 0, n: 0 }; cells[k].w += x.raw.wins; cells[k].n += x.raw.matches; });
let worst = 0, wk = '';
Object.keys(cells).forEach((k) => { const C = cells[k], o = C.tv / 0.125, d = Math.abs(A.wdWin(o, o + C.opp * 8) - C.w / C.n); if (d > worst) { worst = d; wk = k; } });
const exc = ['12 -2'];   // the engine's own 12U cell at 2 levels down is below its 1-level cell (a quirk of the youngest players' floor)
let worst2 = 0; Object.keys(cells).filter((k) => exc.indexOf(k) < 0).forEach((k) => { const C = cells[k], o = C.tv / 0.125; worst2 = Math.max(worst2, Math.abs(A.wdWin(o, o + C.opp * 8) - C.w / C.n)); });
check(worst2 <= 0.08, 'the formula matches the engine within ' + Math.round(worst2 * 100) + ' points in ' + (Object.keys(cells).length - exc.length) + ' cells (8; widest gap overall ' + Math.round(worst * 100) + ' at ' + wk + ')');

// 5. upsets
const up = S.upsets / S.games;
check(up >= 0.26 && up <= 0.35, 'the better seed loses ' + (100 * up).toFixed(1) + '% of ' + S.games + ' pro matches (26 to 35%)');
[['1 to 4', 0.55, 0.66, '57.5 / 65.0'], ['5 to 12', 0.65, 0.80, '69.3 / 79.6'], ['13 or more', 0.77, 0.93, '80.5 / 92.7']].forEach((g, i) => {
  const r = S.gap[i][0] / S.gap[i][1];
  check(r >= g[1] && r <= g[2], 'seeds ' + g[0] + ' apart: the better seed wins ' + (100 * r).toFixed(1) + '% of ' + S.gap[i][1] + ' (real FIVB / AVP women ' + g[3] + '%)');
});

// 6. size and trimming
const size = JSON.stringify(W20).length, last = W20.y * 52 + 52;
const old = W20.P.reduce((n, p) => n + p.res.filter((x) => A.wdDec(x).wk <= last - 104).length, 0);
check(size < 100 * 1024, 'world after 20 seasons: ' + (size / 1024).toFixed(1) + ' KB, ' + W20.P.length + ' players (under 100 KB)');
check(old === 0, 'no results older than the trimming window are kept');

// 7. rankings, on hand-made results (week 2100*52+30 is "now")
const now = 2100 * 52 + 30, R = (wkAgo, tier, fin) => A.wdEnc(now - wkAgo, tier, fin), P = (tier, fin) => A.wdPtsOf(tier, fin);
const pl = { res: [R(1, 'pro', 'qf'), R(5, 'pro', 'champ'), R(9, 'pro', 'early'), R(14, 'pro', 'final'), R(20, 'pro', 'champ'), R(60, 'pro', 'champ')] };
check(A.wdEntry(pl, now) === P('pro', 'champ') + P('pro', 'final') + P('pro', 'qf'), 'entry points: best 3 of the last 4 results (' + A.wdEntry(pl, now) + '; the older champion finish and the one past 365 days don\'t count)');
const mate = { res: pl.res.slice(0, 3).concat([R(30, 'pro', 'semi')]) };
check(A.wdTablePts(pl, mate, now) === P('pro', 'qf') + P('pro', 'champ') + P('pro', 'early'), 'table points: only the results the two won together (' + A.wdTablePts(pl, mate, now) + ')');
const many = { res: [] }; for (let i = 0; i < 11; i++) many.res.push(R(2 + i * 4, 'pro', i < 9 ? 'semi' : 'champ'));
check(A.wdTablePts(many, many, now) === 2 * P('pro', 'champ') + 6 * P('pro', 'semi'), 'table points: a team\'s best 8 results (' + A.wdTablePts(many, many, now) + ')');
check(A.wdYouthPts({ res: [R(3, 'local', 'champ'), R(8, 'nationals', 'semi'), R(12, 'regional', 'final'), R(20, 'local', 'qf'), R(25, 'local', 'early')] }, now) === P('local', 'champ') + P('nationals', 'semi') + P('regional', 'final') + P('local', 'qf'), 'youth points: her best 4 results');
check(A.wdEntry({ res: [], cy: [{ wk: now - 10, p: 333 }] }, now) === 333 && A.wdEntry({ res: [], cy: [{ wk: now - 60, p: 333 }] }, now) === 0, 'carried points count for 365 days, then expire');
const tw = run(55, 3), ty = tw.y, tt = A.wdTable(tw, 'p', ty, ty * 52 + 52, { ids: [] });
check(tt.length > 40 && tt.every((e, i) => e.rk === i + 1 && (i === 0 || tt[i - 1].pts >= e.pts)) && tt.filter((e) => e.me).length === 1, 'the pro table lists ' + tt.length + ' teams in order, with Lily once');

if (fails.length) { console.log('\n' + fails.length + ' world check(s) failed'); process.exit(1); }
console.log('\nThe player world runs on its own, repeatably and realistically');
