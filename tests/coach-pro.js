// Coach Mode: the pro pair coach (docs/coach-mode.md, "The pro job as built"; rules src/36j, screens src/36k).
//  1. A coach below the tour has none of it: no retainer, no prize share, nobody sits a tour event out, nothing of it in
//     his save.
//  2. Offers: a pro pair asks at National reputation (65) and level 14, whatever his job; the pair that asks has no
//     coach, is not near its end and stands where his reputation fits; one offer at a time.
//  3. Taking it: the pairs he had stay behind and his squad is released; one pair of two pro players with full sheets,
//     no fees, no squad, no pairing, a weekly retainer set by the pair's place on the tour, a goal that is a tour finish.
//  4. Pay: the retainer each week and a tenth of what the pair's finishes pay them; the record book keeps pro finishes
//     apart from junior ones.
//  5. The tour: the pair plays the real tour by its own entry list; its matches there are engine matches and courts of
//     the match day center; stopped for or not it is the same season; the world's results see every finish.
//  6. Sit out: a tour event cannot be entered (the entry list decides), but it can be sat out, and then the pair plays
//     no match that week and keeps its energy.
//  7. Tiredness: a pro's rating is what she plays at the tour's usual tiredness; a junior's rule is unchanged.
//  8. The season's goal: met, missed, and the pair hires another coach after two misses in a row (a private coach again,
//     nobody left half-coached); a pair one of whom stops playing ends the job too.
//  9. A better pair asks only when his reputation has outgrown his pair and the pair that asks is well above them.
// 10. Repeatable: the same seed gives the same weeks.
// 11. Making a coach who starts on the tour, Home, Recruit, Calendar, Office and a tour match day on computer and phone
//     from one seed; a reload; a coach's save from before it.
// Run: node tests/coach-pro.js   (about 40 s). WRITE_FIXTURE=1 writes tests/fixtures/v138-coach-pro.json.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8820, GAME = path.join(__dirname, '..', 'game', 'index.html');
const OLD = fs.readFileSync(path.join(__dirname, 'fixtures', 'v137-coach-college.json'), 'utf8');
const FIX = path.join(__dirname, 'fixtures', 'v138-coach-pro.json');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const ev = (page, code) => page.evaluate((a) => window.RT.ev(a), code);
const evJ = async (page, code) => JSON.parse(await ev(page, 'JSON.stringify(' + code + ')'));

async function open(browser, ctxOpt, save) {
  const ctx = await browser.newContext(ctxOpt);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.evaluate((s) => { localStorage.setItem('volley-guide', '1'); localStorage.removeItem('eli-career-tab'); if (s) localStorage.setItem('eli-career', s); else localStorage.removeItem('eli-career'); }, save || '');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  return { ctx, page, errs };
}
const goTab = async (page, v) => { await page.locator('#coNav .nb[data-v=' + v + ']').click(); await page.waitForTimeout(120); };
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const stored = (page) => page.evaluate(() => { const o = JSON.parse(localStorage.getItem('eli-career')).co || null; if (o) delete o.seenId; return JSON.stringify(o); });
const MK = "var mk = function (c, div, n) { var G = coPool(c, div), a = G[n], b = G.filter(function (p) { return p.by === a.by && p !== a && coFree(p); })[n + 1]; return coPair(c, a.i, b.i); };";
// game-side helpers: a new coach (start: '' or 'pro'), a deep copy, a career without its screen state as text, walk to a
// week's Monday, play out the season, the players who have a full sheet but are not his, a pair's matches so far
const LIB = MK + `
  var mkc = function (start) { cokSet(false); return coNew('Coach T', 21, { bg: 'teacher', at: { tec: 7, phy: 6, tac: 8, mot: 14, sco: 7 }, ls: 4242, start: start || 'pair' }); };
  var cp = function (x) { return JSON.parse(JSON.stringify(x)); }, flat = function (cc) { var o = cp(cc); delete o.seenId; return JSON.stringify(o); };
  var news = function (cc, re) { return cc.news.some(function (n) { return re.test(n.t); }); };
  var goTo = function (cc, w) { var n = 0; while (cc.week < w && n++ < 60) coStepWeek(cc); };
  var season = function (cc) { var y = cc.year, n = 0; while (cc.year === y && n++ < 60) coStepWeek(cc); };
  var lvTo = function (cc, lv) { var xp = 0; for (var L = 1; L < lv; L++) xp += coLvNeed(L); cc.coach.xp = xp; };
  var stray = function (cc) { var mine = {}; cc.coach.pairs.forEach(function (pr) { mine[pr.a] = mine[pr.b] = 1; }); return cc.world.P.filter(function (p) { return (p.s || p.co) && !mine[p.i]; }).length; };
  var played = function (cc) { var pr = cc.coach.pairs[0]; return pr ? (pr.w || 0) + (pr.l || 0) : 0; };
  var resN = function (cc) { var ps = coPlayers(cc, cc.coach.pairs[0]); return ps[0].res.length + ps[1].res.length; };
`;

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    // 1 to 10. the rules
    const R0 = await open(browser, { viewport: { width: 1366, height: 860 } }, '');
    await ev(R0.page, "mmClose(); setTab('co'); 1");
    const R = await evJ(R0.page, `(function () {
      var R = {}; ${LIB}
      var K = CO_PRO, goalPts = K.goals.map(function (g) { return g[0]; });
      // 1. a coach below the tour
      var p = mkc(); mk(p, '14U', 6); goTo(p, 10);
      R.priv = coJob(p) === 'pair' && !coPaid(p) && p.coach.ret === undefined && coProSit(p) === null && coProRank(p, p.coach.pairs[0]) === 0 && coLed(p).cut === undefined && !/"(ret|cut|bp|tp)":/.test(flat(p)) && coProUp(p) === 0;
      // 2. offers
      var o = mkc(), ask = function (rep, lv, job) { var c = cp(o); c.coach.rep = rep; lvTo(c, lv); if (job) { c.coach.job = job; c.coach.sch = 4; c.coach.since = c.year - 3; } coOfferCheck(c); return c; };
      var jobOf = function (c) { var O = coOfferOf(c); return O ? O.job : ''; };
      R.off = [jobOf(ask(64, 14)), jobOf(ask(65, 13)), jobOf(ask(65, 14)), jobOf(ask(100, 20)), jobOf(ask(65, 14, 'club')), jobOf(ask(65, 14, 'colH'))];
      var c65 = ask(65, 14), c100 = ask(100, 20), O65 = coOfferOf(c65), O100 = coOfferOf(c100), q65 = wdById(c65.world, O65.sc), m65 = wdById(c65.world, q65.m);
      R.offPair = q65.st === 'p' && m65.st === 'p' && m65.m === q65.i && !q65.co && !m65.co && [q65, m65].every(function (x) { var age = c65.world.y - x.by; return age < K.old && age < x.rt - K.last && !coProLate(c65, x); });
      var lateP = cp(q65); lateP.by = c65.world.y - (q65.rt - K.last);
      R.late = coProLate(c65, lateP) && !coProLate(c65, q65);
      R.rk65 = coProRankOfId(c65, O65.sc); R.rk100 = coProRankOfId(c100, O100.sc); R.teams = coProTeams(c65).length;
      var keep = c65.coach.offer; coOfferCheck(c65);
      R.offOne = c65.coach.offer === keep;
      coJobTake(c65, false); coOfferCheck(c65);
      R.offNo = coOfferOf(c65) === null && /^no:/.test(c65.coach.offer);
      // 3. taking it
      var t = mkc(); var jp = mk(t, '14U', 6), ja = jp.a, jb = jp.b; t.coach.yes = [coPool(t, '14U').filter(coFree)[0].i]; t.coach.rep = 70; lvTo(t, 14); coOfferCheck(t);
      var O = coOfferOf(t), rk = coProRankOfId(t, O.sc), repB = coRep(t);
      R.took = coJobTake(t, true) !== false;
      var pr = t.coach.pairs[0], ps = pr ? coPlayers(t, pr) : null;
      R.take = coJob(t) === 'pro' && t.coach.pairs.length === 1 && !!ps && (pr.a === O.sc || pr.b === O.sc) && ps.every(function (x) { return x.st === 'p' && !!x.s && !!x.co; }) && ps[0].m === ps[1].i && !wdById(t.world, ja).s && !wdById(t.world, ja).co && !wdById(t.world, jb).s && stray(t) === 0 && t.coach.yes.length === 0 && news(t, /^You are the coach of .* ranked \\d+ on the tour: \\$[\\d,]+ a week and 10% of their prize money/);
      R.takeIs = t.coach.ret === coProRet(rk) && coSalary(t) === t.coach.ret && coPaid(t) && coPairsMax(t) === 1 && coSquadMax(t) === 0 && coLvl(t, pr) === 'p' && !!pr.goal && goalPts.indexOf(pr.goal.s) >= 0 && coRep(t) === repB && coRepFloor(t) === K.floor && coProRank(t, pr) === rk && !coCanPair(t, pr.a, pr.b) && coBudget(25, 'p') === 25;
      R.ret = [coProRet(1), coProRet(K.band[0]), coProRet(K.band[0] + 1), coProRet(K.band[1]), coProRet(K.band[1] + 1)];
      // starting on the tour
      var s = mkc('pro'), spr = s.coach.pairs[0];
      R.start = coJob(s) === 'pro' && coLv(s) === K.lv && s.coach.pts === K.lv - 1 && coRep(s) === 70 && s.coach.pairs.length === 1 && coLvl(s) === 'p' && s.coach.ret === coProRet(coProRank(s, spr));
      // 4. pay
      var w1 = cp(s), cash0 = coCash(w1); coStepWeek(w1);
      R.pay = coCash(w1) - cash0 === w1.coach.ret && coLed(w1).pay === w1.coach.ret && !coLed(w1).fee && !coLed(w1).trv;
      var z = cp(s), cz = coCash(z), zp = z.coach.pairs[0]; coCarFinish(z, zp, 'futures', 'champ', 'X');
      var B = coBook(z);
      R.cut = coProCut('futures', 'champ') > 0 && coProCut('futures', 'champ') === Math.round(coProPrize('futures', 'champ') * K.cut) && coProCut('elite', 'champ') > coProCut('futures', 'champ') && coProCut('local', 'champ') === 0 && coCash(z) - cz === coProCut('futures', 'champ') && coLed(z).cut === coProCut('futures', 'champ');
      R.book = B.tp === 1 && B.bp === wdPtsOf('futures', 'champ') && B.bf === 0 && B.t.join() === '0,0,0' && zp.sb === wdPtsOf('futures', 'champ') && coGoalL(wdPtsOf('futures', 'champ')) === 'a Futures title';
      // 5. the tour: stopped for (and skipped) or not, the same weeks; the world's results see it
      var a = cp(s), b = cp(s), n = 0, r = '', first = 0, courts = 0, tier = '';
      a.coach.stop = 1;
      while (!first && n++ < 400) {
        r = coStepDay(a);
        if (r === 'need') { var L = coRound(a); if (L.length && !courts) { courts = L.length; tier = (wdEvents(a.year, a.week).filter(function (e) { return e.tour; })[0] || {}).tier || ''; } coSkipAll(a); }
        if (played(a) && cmDay(a) === 0) first = a.week - 1;
      }
      R.first = first; R.courts = courts; R.tier = tier;
      var res0 = resN(b); goTo(b, a.week); delete a.coach.stop;
      R.same = flat(a) === flat(b) && played(b) > 0;
      R.world = resN(b) > res0 && !!WD_TOUR[tier] && coBook(b).w + coBook(b).l === played(b) && (coBook(b).bp || 0) > 0;
      R.inList = Object.keys(coProTiers(s, spr)).length >= 1 && coSeason(s, 'p').every(function (e) { return coProTiers(s, spr)[e.tier]; }) && coSeason(s, 'p').length < wdProEvents(s.year).length;
      // 6. sit out
      var evs = coSeason(s, 'p').filter(function (e) { return e.w === first; }), s2 = cp(s), s2p = s2.coach.pairs[0];
      R.noEnter = evs.length >= 1 && coEntSet(s2, s2p, evs[0], 1) === false && coEntOf(s2p, evs[0].key) === 0;
      R.sitSet = evs.every(function (e) { return coEntSet(s2, s2p, e, -1) === true; }) && coProSit(s2) === null;
      goTo(s2, first); var sit = coProSit(s2), rs0 = resN(s2); goTo(s2, first + 1);
      var eA = b.coach.pairs[0].st, eS = s2p.st, bb = cp(s); goTo(bb, first + 1);
      R.sit = !!sit && sit[s2p.a] === 1 && sit[s2p.b] === 1 && played(s2) === 0 && resN(s2) === rs0 && played(bb) > 0 && s2p.st[0].e > bb.coach.pairs[0].st[0].e && s2p.st[1].e > bb.coach.pairs[0].st[1].e;
      R.sitE = [Math.round(s2p.st[0].e), Math.round(bb.coach.pairs[0].st[0].e)];
      // 7. tiredness
      var pl = coPlayers(s, spr)[0], at = function (cc, x, e) { var st = cp(cc.coach.pairs[0].st[0]); st.e = e; return coAsPlayer(cc, x, st); };
      var e75 = at(s, pl, K.eMid), e100 = at(s, pl, 100), e30 = at(s, pl, 30);
      R.tired = e75.hit === clamp(Math.round(pl.s.hit), 1, 99) && e75.serve === clamp(Math.round(pl.s.serve), 1, 99) && e100.hit === clamp(Math.round(pl.s.hit * (1 + (100 - K.eMid) / 700)), 1, 99) && e100.hit > e75.hit && e30.hit === clamp(Math.round(pl.s.hit * (1 + (30 - K.eMid) / 700)), 1, 99) && e30.hit < e75.hit;
      var jq = coPlayers(p, p.coach.pairs[0])[0], j100 = at(p, jq, 100), j30 = at(p, jq, 30);
      R.tiredJ = j100.hit === clamp(Math.round(jq.s.hit), 1, 99) && j30.hit === clamp(Math.round(jq.s.hit * (0.86 + 30 / 700)), 1, 99);
      // 8. the season's goal
      // (the goal is the subject here, not the end of a career: neither player stops playing in these seasons, whatever the seeded world gave them)
      var stay = function (cc) { coPlayers(cc, cc.coach.pairs[0]).forEach(function (x) { x.rt = 99; }); return cc; };
      var why = function (cc) { return coJob(cc) + ' pairs ' + cc.coach.pairs.length + ' met ' + coBook(cc).met + ' miss ' + coBook(cc).miss + ' | ' + cc.news.slice(0, 3).map(function (n) { return n.t; }).join(' | '); };
      var g = stay(cp(b)), gp = g.coach.pairs[0], ga = gp.a, gb = gp.b; gp.sb = 999; season(g); R.metWhy = why(g);
      R.met = coBook(g).met === 1 && coBook(g).miss === 0 && news(g, /met the season's goal \\(.*\\)\\. They are pleased with their coach\\./) && (coJob(g) !== 'pro' || (g.coach.pairs.length === 1 && goalPts.indexOf(g.coach.pairs[0].goal.s) >= 0 && g.coach.pairs[0].goal.y === g.year));
      var m = stay(cp(b)), mp = m.coach.pairs[0]; mp.goal.s = 999; season(m); R.missWhy = why(m);
      R.miss = coBook(m).miss === 1 && (coJob(m) !== 'pro' || m.coach.pairs[0] !== undefined) && news(m, /missed the season's goal \\(.*\\)\\. Another miss and they will look for another coach\\./);
      R.missKept = coJob(m) === 'pro' && m.coach.pairs.length === 1 && m.coach.pairs[0].miss === 1;
      if (R.missKept) { m.coach.pairs[0].goal.s = 999; delete m.coach.offer; var m2 = cp(m); m2.coach.offer = 'no:pro'; season(m2);
        R.letGo = coJob(m2) === 'pair' && m2.coach.pairs.length === 0 && m2.coach.ret === undefined && stray(m2) === 0 && news(m2, /missed the season's goal for the second year running\\. They have hired another coach\\./) && news(m2, /^You have no pro pair now\\. You are a private coach again/) && coSquadMax(m2) === CO_REC.sq && coSalary(m2) === 0 && coPool(m2, '14U').length > 0;
        R.goWhy = why(m2); coStepWeek(m2); R.after = m2.week === 2 && coProSit(m2) === null; }
      var x = cp(s), xp = x.coach.pairs[0]; coPlayers(x, xp)[0].st = 'x'; coPrune(x);
      R.retired = coJob(x) === 'pair' && x.coach.pairs.length === 0 && stray(x) === 0 && news(x, /are a pair no more: one of them has stopped playing\\./) && x.coach.hist[0].why === 'retired';
      // 9. a better pair
      var u = cp(s), ur = coProRank(u, u.coach.pairs[0]);
      R.upNo = coProUp(u) === 0;
      u.coach.rep = 100; var uid = coProUp(u), ur2 = uid ? coProRankOfId(u, uid) : 0, by = K.upBy;
      K.upBy = 99; var uNo = coProUp(u); K.upBy = by;
      R.up = uid > 0 && ur2 <= ur - by && uNo === 0; R.upRk = [ur, ur2];
      delete u.coach.offer; coOfferCheck(u); var UO = coOfferOf(u), old = [u.coach.pairs[0].a, u.coach.pairs[0].b]; coJobTake(u, true);
      R.upTake = !!UO && UO.job === 'pro' && UO.sc === uid && coJob(u) === 'pro' && u.coach.pairs.length === 1 && old.indexOf(u.coach.pairs[0].a) < 0 && old.every(function (i) { var q = wdById(u.world, i); return !q.s && !q.co; }) && stray(u) === 0 && u.coach.ret === coProRet(ur2);
      // 10. repeatable
      var x1 = mkc('pro'), x2 = mkc('pro'); goTo(x1, 14); goTo(x2, 14);
      R.again = flat(x1) === flat(x2);
      R.size = b.world.P.length;
      return R;
    })()`);
    check(R.priv, 'a coach below the tour has no retainer and no prize share, nobody sits out, and nothing of the pro job in his save');
    check(R.off.slice(0, 2).indexOf('pro') < 0 && R.off.slice(2).join() === 'pro,pro,pro,pro', 'a pro pair asks at reputation 65 and level 14, not under either, whatever his job (' + R.off.join(', ') + ')');
    check(R.offPair && R.late, 'the pair that asks is two pro partners with no coach, neither near the end of her career (under 32 and more than two years from the age she stops at)');
    check(R.rk65 > R.rk100 && R.rk65 >= R.teams * 0.35 && R.rk65 <= R.teams * 0.65 && R.rk100 <= R.teams * 0.15, 'the pair stands where his reputation fits: mid-table at 65 (ranked ' + R.rk65 + ' of ' + R.teams + '), near the top at 100 (ranked ' + R.rk100 + ')');
    check(R.offOne && R.offNo, 'one offer at a time, and a job turned down is not offered again that season');
    check(R.took && R.take, 'taking it ends his junior pair (plain world players again), releases his squad and makes the pro pair two full players of his');
    check(R.takeIs, 'a pro coach has one pair, no squad, no pairing, the pro\'s 25 hours, a retainer from the pair\'s place on the tour and a goal that is a tour finish');
    check(R.ret.join() === [CO(0), CO(0), CO(1), CO(1), CO(2)].join(), 'the retainer is $1,600 a week for a top-16 pair, $1,000 to place 48 and $600 below (' + R.ret.join(', ') + ')');
    check(R.start, 'a new coach can start on the tour: level 14 with 13 points, reputation 70 and a pro pair');
    check(R.pay, 'a week pays the retainer, with no fees and no trips to pay');
    check(R.cut, 'a finish on the tour pays him a tenth of the pair\'s prize money, and a junior finish pays none');
    check(R.book, 'the record book keeps pro titles and the best tour finish apart from the junior ones');
    check(R.first > 0 && R.courts === 1 && R.same, 'the pair\'s first tour event (week ' + R.first + ', ' + R.tier + ') waits as a court of the match day center, and stopped for and skipped it is the same season as never stopping');
    check(R.world, 'the world\'s results hold the pair\'s finish, and the record book its matches');
    check(R.inList, 'the pair\'s season is the tour events its place on the entry list is in line for');
    check(R.noEnter, 'a tour event cannot be entered: the entry list decides');
    check(R.sitSet && R.sit, 'a tour event sat out: no match that week, nothing in the world\'s results, and both players end the week fresher (energy ' + (R.sitE || []).join(' against ') + ')');
    check(R.tired, 'a pro plays at her rating at energy 75, above it rested and under it tired');
    check(R.tiredJ, 'a junior\'s tiredness rule is unchanged: at her rating rested, under it tired');
    check(R.met, 'a goal met counts in the record book and the pair is pleased' + (R.met ? '' : ' [' + R.metWhy + ']'));
    check(R.miss && R.missKept, 'a goal missed counts, and the pair warns him' + (R.miss && R.missKept ? '' : ' [' + R.missWhy + ']'));
    check(R.letGo && R.after, 'a second miss in a row and the pair hires another coach: a private coach again with Recruit open, and no player left with a coach\'s sheet' + (R.letGo && R.after ? '' : ' [' + (R.goWhy || R.missWhy) + ']'));
    check(R.retired, 'a pair one of whom stops playing ends the job the same way');
    check(R.upNo && R.up, 'a better pair asks only when his reputation has outgrown his pair and the pair that asks is at least 8 places above them (' + (R.upRk || []).join(' to ') + ')');
    check(R.upTake, 'taking the better pair leaves the old one as plain world players, with a new retainer');
    check(R.size > 300 && R.size < 600, 'the world stays its size (' + R.size + ' players)');
    check(R.again, 'the same seed gives the same fourteen weeks');
    check(!R0.errs.length, 'no page errors in the rules ' + R0.errs.slice(0, 2).join(' | '));
    await R0.ctx.close();

    // 11. the screens
    const seen = {};
    for (const lay of [{ name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const L = lay.name + ': ', T = await open(browser, lay.ctx, ''), page = T.page;
      await ev(page, "RT.seed(3); if (!$('menu').hidden) mmClose(); cokSet(false); setTab('co'); 1"); await page.waitForTimeout(250);
      const txt = async () => page.locator('#coScreen').textContent();
      const flat = "(function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })()";
      // making a coach who starts on the tour
      check(await page.locator('#coStartAs [data-co=mkstart]').count() === 4 && await page.locator('#coStartAs [data-co=mkstart][data-v=pro]').count() === 1 && await fits(page), L + 'making a coach offers the tour as a fourth place to start');
      await page.fill('#coName', 'Coach T');
      await page.locator('#coStartAs [data-co=mkstart][data-v=pro]').click(); await page.waitForTimeout(120);
      await page.locator('#coScreen [data-co=mkbg][data-v=teacher]').click(); await page.waitForTimeout(120);
      await ev(page, 'coDraft.ls = 4242; 1');
      await page.locator('#coScreen [data-co=new]').click(); await page.waitForTimeout(250);
      const st = await evJ(page, "{ job: coJob(C.co), n: C.co.coach.pairs.length, tab: coTab, look: $('coRoot').getAttribute('data-look'), pts: C.co.coach.pts, rank: coProRank(C.co, C.co.coach.pairs[0]), teams: coProTeams(C.co).length, ret: C.co.coach.ret, goal: coGoalL(C.co.coach.pairs[0].goal.s) }");
      let t = await txt();
      check(st.job === 'pro' && st.tab === 'home' && st.look === 'pro' && st.pts === 13 && st.n === 1 && await page.locator('#coTour').count() === 1 && (await page.locator('#coTour').textContent()).indexOf('ranked ' + st.rank + ' of ' + st.teams) > 0 && t.indexOf('Reach ' + st.goal) > 0 && await fits(page), L + 'Start coaching opens Home in the pro look: the pair, its goal (' + st.goal + ') and its place on the tour (ranked ' + st.rank + ' of ' + st.teams + ')');
      check((await page.locator('#coRoot').textContent()).indexOf('Pro pair coach') >= 0 || lay.name === 'phone', L + 'the top bar names the job');
      const j0 = await ev(page, flat);
      for (const v of ['squad', 'train', 'recruit', 'cal', 'office', 'home']) { await goTab(page, v); if (!await fits(page)) check(false, L + v + ' fits'); }
      check(await ev(page, flat) === j0, L + 'opening every tab changes nothing in the save');
      // Recruit: no recruiting, the tour's entry list
      await goTab(page, 'recruit');
      t = await txt();
      const rl = await evJ(page, "{ rows: document.querySelectorAll('#coTourList [data-rk]').length, mine: [].filter.call(document.querySelectorAll('#coTourList [data-rk]'), function (r) { return /your pair/.test(r.textContent); }).map(function (r) { return +r.getAttribute('data-rk'); }), rec: document.querySelectorAll('#coScreen .corec').length }");
      check(/A better pair asks/.test(t) && rl.rec === 0 && rl.rows >= 8 && rl.mine.join() === String(st.rank) && await fits(page), L + 'Recruit has nobody to sign: it shows the tour\'s entry list with his pair at place ' + st.rank);
      // Calendar: tour events can be sat out, never entered
      await goTab(page, 'cal');
      const ce = await evJ(page, "(function () { var S = coSeason(C.co, 'p').filter(function (e) { return coEntOpen(C.co, e); }); return { n: S.length, key: S[S.length - 1].key, rows: document.querySelectorAll('#coScreen .coent').length, off: document.querySelectorAll('#coScreen .coent [data-co=ent][data-v=\"1\"][disabled]').length, play: document.querySelectorAll('#coScreen .coent [data-co=ent][data-v=\"0\"][aria-pressed=true]').length }; })()");
      check(ce.rows === ce.n && ce.off === ce.n && ce.play === ce.n && /Play/.test(await txt()) && await fits(page), L + 'Calendar lists the pair\'s ' + ce.n + ' tour events: Enter is off, Play is the standing choice');
      await page.locator('#coScreen .coent [data-co=ent][data-k="' + ce.key + '"][data-v="-1"]').click(); await page.waitForTimeout(150);
      check(await ev(page, "coEntOf(C.co.coach.pairs[0], '" + ce.key + "')") === -1 && await page.locator('#coScreen .coent [data-co=ent][data-k="' + ce.key + '"][data-v="-1"][aria-pressed=true]').count() === 1, L + 'Sit out is kept for the event it was pressed on');
      // Office
      await goTab(page, 'office');
      t = await txt();
      check(/Retainer/.test(t) && /Prize share/.test(t) && !/Fees/.test(t) && /Pro pair coach/.test(t) && /Your job since/.test(t) && t.indexOf('+$' + st.ret.toLocaleString('en-US')) > 0 && await fits(page), L + 'Office shows the retainer and the prize share, no fees, and the pro job at the top of the ladder');
      // a tour match day
      await ev(page, "(function () { var c = C.co, n = 0, r = ''; c.coach.stop = 1; while (r !== 'need' && n++ < 300) r = coStepDay(c); coTab = 'home'; save(true); renderCO(); return r; })()"); await page.waitForTimeout(200);
      const md = await evJ(page, "{ wk: C.co.week, courts: document.querySelectorAll('#coCenter .coctr').length, left: coRound(C.co).length, txt: $('coCenter').textContent, ev: (wdEvents(C.co.year, C.co.week).filter(function (e) { return e.tour; })[0] || {}).name || '', ent: coEntSet(C.co, C.co.coach.pairs[0], coSeason(C.co, 'p').filter(function (e) { return coEntOpen(C.co, e); })[0], -1) }");
      check(md.courts === 1 && md.left === 1 && !!md.ev && md.txt.indexOf(md.ev) >= 0 && md.ent === false && await fits(page), L + 'the pair\'s first tour match waits on the match day center (' + md.ev + ', week ' + md.wk + '), and no entry changes while it waits');
      if (lay.name === 'computer' && process.env.WRITE_FIXTURE) fs.writeFileSync(FIX, await page.evaluate(() => localStorage.getItem('eli-career')));
      const before = await stored(page);
      await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      await ev(page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'home'; renderCO(); 1"); await page.waitForTimeout(150);
      const af = await evJ(page, "{ job: coJob(C.co), left: coRound(C.co).length, look: $('coRoot').getAttribute('data-look'), courts: document.querySelectorAll('#coCenter .coctr').length, sit: coEntOf(C.co.coach.pairs[0], '" + ce.key + "'), ret: C.co.coach.ret }");
      check(await stored(page) === before && af.job === 'pro' && af.left === 1 && af.courts === 1 && af.look === 'pro' && af.sit === -1 && af.ret === st.ret, L + 'a reload keeps the job, the retainer, the sit-out and the match that waits');
      await page.locator('#coCenter [data-co=skipall]').click(); await page.waitForTimeout(250);
      const dn = await evJ(page, "{ m: (C.co.coach.pairs[0].w || 0) + (C.co.coach.pairs[0].l || 0), left: coRound(C.co).length, news: C.co.news[0].t }");
      check(dn.m >= 1 && dn.left === 0, L + 'Skip the day plays the pair\'s matches of the day (' + dn.m + '): ' + dn.news);
      await ev(page, "(function () { var c = C.co, r = coStepWeek(c); if (r === 'need') { coSkipAll(c); coStepWeek(c); } coTab = 'office'; save(true); renderCO(); return 1; })()"); await page.waitForTimeout(150);
      t = await txt();
      const led = await evJ(page, "{ pay: coLed(C.co).pay, cut: coLed(C.co).cut || 0, wk: C.co.week, bp: coBook(C.co).bp || 0 }");
      check(led.pay === st.ret * (led.wk - 1) && led.bp > 0 && t.indexOf(led.pay.toLocaleString('en-US')) > 0, L + 'after the event Office has the season\'s retainer (' + led.pay + ') and prize share (' + led.cut + ')');
      check(!T.errs.length, L + 'no page errors ' + T.errs.slice(0, 2).join(' | '));
      seen[lay.name] = await stored(page);
      await T.ctx.close();
    }
    check(seen.computer === seen.phone, 'computer and phone give the same career from one seed');

    // a coach's save from before it: the college head coach he was, with the pro job ahead of him on Office
    const O = await open(browser, { viewport: { width: 1366, height: 860 } }, OLD);
    await ev(O.page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'office'; renderCO(); 1"); await O.page.waitForTimeout(150);
    const o1 = await evJ(O.page, "{ job: coJob(C.co), pairs: C.co.coach.pairs.length, look: $('coRoot').getAttribute('data-look'), ret: C.co.coach.ret === undefined, tour: document.querySelectorAll('#coTour').length, txt: $('coScreen').textContent }");
    check(o1.job === 'colH' && o1.pairs >= 4 && o1.look === 'college' && o1.ret && o1.tour === 0 && /Pro pair coach/.test(o1.txt) && !/Retainer/.test(o1.txt), 'a coach\'s save from before it opens as the college head coach he was, with the pro job on Office\'s ladder');
    const o2 = await evJ(O.page, "(function () { var c = C.co; coSkipAll(c); var r = coStepWeek(c); if (r === 'need') { coSkipAll(c); coStepWeek(c); } c.coach.rep = 70; var xp = 0; for (var L = 1; L < 14; L++) xp += coLvNeed(L); c.coach.xp = Math.max(c.coach.xp || 0, xp); delete c.coach.offer; coOfferCheck(c); coTab = 'office'; save(true); renderCO(); return { offer: c.coach.offer, btn: document.querySelectorAll('#coScreen [data-co=job]').length, txt: $('coScreen').textContent, take: coProOfferTxt(c, coOfferOf(c)).take }; })()");
    check(/^pro:\d+$/.test(o2.offer) && o2.btn === 2 && /\(ranked \d+ on the tour\) want you as their coach/.test(o2.txt) && /^You become their coach: \$[\d,]+ a week and 10% of their prize money/.test(o2.take), 'with the name and the level for it, a pro pair\'s offer is on Office with Take the job and Not now, and the tip says what it pays');
    await O.page.locator('#coScreen [data-co=job][data-v=yes]').click(); await O.page.waitForTimeout(200);
    const o3 = await evJ(O.page, "{ job: coJob(C.co), n: C.co.coach.pairs.length, look: $('coRoot').getAttribute('data-look'), sch: C.co.coach.sch === undefined, col: C.co.world.P.filter(function (p) { return p.st === 'c' && (p.s || p.co); }).length }");
    check(o3.job === 'pro' && o3.n === 1 && o3.look === 'pro' && o3.sch && o3.col === 0 && !O.errs.length, 'Take the job makes him the pair\'s coach in the pro look, and the college team is plain world players again; no page errors ' + O.errs.slice(0, 2).join(' | '));
    await O.ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-pro: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
function CO(i) { return [1600, 1000, 600][i]; }
