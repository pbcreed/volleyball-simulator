// Coach Mode: the college jobs (docs/coach-mode.md, "The college jobs as built"; rules src/36h, screens src/36i).
//  1. A private coach has none of it: no school, no duals, no salary, and nothing of it in his save.
//  2. Offers: an assistant's job at reputation 45 and level 8, a head coach's after two seasons as an assistant at level 11
//     or straight in at reputation 65, from a school whose standing fits his reputation; one offer at a time.
//  3. An assistant: two of the school's pairs (not its first), a salary and no fees, the college's 20 hours, no recruiting,
//     no pairings, no goal to answer for.
//  4. A head coach: every pair of the school, two assistants on the staff, a salary by the school's standing, a goal in
//     dual wins from where the school stands.
//  5. Duals: weeks 8 to 16, one other school a week, an odd number of courts up to five in order of strength; his pairs'
//     courts are matches of the match day center, stopped for or not it is the same dual; the world's results and
//     rankings never see one; a dual cannot be entered or sat out.
//  6. Pairings: two players of two pairs trade places, each keeps her sheet and her state, and the new pairs last.
//  7. The recruiting class: eighteen-year-olds, the school's standing is a line of their interest, three at most; they
//     arrive when the season turns, in the place of the weakest newcomers, so the school stays the same size.
//  8. The season's goal: met, missed, and let go after two misses in a row (a private coach again, nobody left half-coached).
//  9. Repeatable: the same seed gives the same weeks.
// 10. Making a coach who starts in college, Home, Squad, Recruit, Calendar, Office and a dual's match day on computer and
//     phone from one seed; a reload; a coach's save from before it.
// Run: node tests/coach-college.js   (about 40 s). WRITE_FIXTURE=1 writes tests/fixtures/v137-coach-college.json.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8819, GAME = path.join(__dirname, '..', 'game', 'index.html');
const OLD = fs.readFileSync(path.join(__dirname, 'fixtures', 'v136-coach-control.json'), 'utf8');
const FIX = path.join(__dirname, 'fixtures', 'v137-coach-college.json');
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
// game-side helpers: a new coach (start: '', 'colA' or 'colH'), a deep copy, a career without its screen state as text,
// walk to a week's Monday, play out the season, the players who have a full sheet but are not his
const LIB = MK + `
  var mkc = function (start) { cokSet(false); return coNew('Coach T', 21, { bg: 'teacher', at: { tec: 7, phy: 6, tac: 8, mot: 14, sco: 7 }, ls: 4242, start: start || 'pair' }); };
  var cp = function (x) { return JSON.parse(JSON.stringify(x)); }, flat = function (cc) { var o = cp(cc); delete o.seenId; return JSON.stringify(o); };
  var near = function (a, b) { return Math.abs(a - b) < 0.011; }, news = function (cc, re) { return cc.news.some(function (n) { return re.test(n.t); }); };
  var goTo = function (cc, w) { var n = 0; while (cc.week < w && n++ < 60) coStepWeek(cc); };
  var season = function (cc) { var y = cc.year, n = 0; while (cc.year === y && n++ < 60) coStepWeek(cc); };
  var lvTo = function (cc, lv) { var xp = 0; for (var L = 1; L < lv; L++) xp += coLvNeed(L); cc.coach.xp = xp; };
  var stray = function (cc) { var mine = {}; cc.coach.pairs.forEach(function (pr) { mine[pr.a] = mine[pr.b] = 1; }); return cc.world.P.filter(function (p) { return (p.s || p.co) && !mine[p.i]; }).length; };
  var colRes = function (cc) { var n = 0; cc.world.P.forEach(function (p) { if (p.st === 'c') n += (p.res || []).length; }); return n; };
  var teamOk = function (cc) { return cc.coach.pairs.every(function (pr) { var ps = coPlayers(cc, pr); return ps && ps.every(function (p) { return p.st === 'c' && p.sc === cc.coach.sch && !!p.s; }) && ps[0].m === ps[1].i && ps[1].m === ps[0].i; }); };
`;

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    // 1 to 9. the rules
    const R0 = await open(browser, { viewport: { width: 1366, height: 860 } }, '');
    await ev(R0.page, "mmClose(); setTab('co'); 1");
    const R = await evJ(R0.page, `(function () {
      var R = {}; ${LIB}
      var K = CO_COL, DU = CM_CAL.college.duals;
      // 1. a private coach
      var p = mkc(); mk(p, '14U', 6); goTo(p, 10);
      R.priv = coJob(p) === 'pair' && !coIsCol(p) && coSalary(p) === 0 && coDual(p) === null && coDualList(p).length === 0 && ['sch', 'du', 'tg', 'tm', 'keep'].every(function (k) { return p.coach[k] === undefined; }) && p.coach.pairs.length === 1 && p.coach.pairs[0].p0 === undefined && !/"(sch|du|tg|tm|keep|p0|dw|dl|tc)":/.test(JSON.stringify(p.coach));
      // 2. offers
      var o = mkc(), off = function (rep, lv, job, since) { var c = cp(o); c.coach.rep = rep; lvTo(c, lv); if (job) { c.coach.job = job; c.coach.sch = 4; c.coach.since = since; } coOfferCheck(c); var O = coOfferOf(c); return O ? O.job + (O.sc == null ? '' : ':' + coTierI(O.sc)) : ''; };
      R.off = [off(44, 8), off(45, 7), off(45, 8), off(52, 8), off(60, 8), off(64, 11), off(65, 10), off(65, 11), off(70, 11)];
      R.offA = [off(45, 11, 'colA', o.year), off(45, 11, 'colA', o.year - 1), off(45, 11, 'colA', o.year - 2), off(45, 10, 'colA', o.year - 2), off(61, 11, 'colH', o.year), off(62, 11, 'colH', o.year)];
      var o2 = cp(o); o2.coach.rep = 45; lvTo(o2, 8); coOfferCheck(o2); var of1 = o2.coach.offer; o2.coach.rep = 70; lvTo(o2, 12); coOfferCheck(o2);
      R.offOne = !!of1 && o2.coach.offer === of1;
      coJobTake(o2, false); coOfferCheck(o2);
      R.offNo = o2.coach.offer === 'no:' + o2.year && coOfferOf(o2) === null && coJob(o2) === 'pair';
      var o3 = cp(o); mk(o3, '14U', 6); o3.coach.rep = 45; lvTo(o3, 8); coOfferCheck(o3); var sc3 = coOfferOf(o3).sc; coJobTake(o3, true);
      R.take = coJob(o3) === 'colA' && o3.coach.sch === sc3 && o3.coach.since === o3.year && o3.coach.offer === undefined && o3.coach.hist.length === 1 && o3.coach.hist[0].why === 'job' && o3.coach.pairs.length === 2 && teamOk(o3) && stray(o3) === 0 && news(o3, /^You are an assistant coach at /);
      // 3. an assistant
      var A = mkc('colA'), TA = coColTeams(A, A.coach.sch), ca = coCash(A);
      R.asst = coJob(A) === 'colA' && coTierI(A.coach.sch) === 2 && A.coach.pairs.length === 2 && TA.length >= 4 && coPairOf(A, TA[0]) === null && coPairOf(A, TA[1]) === A.coach.pairs[0] && coPairOf(A, TA[2]) === A.coach.pairs[1] && teamOk(A) && stray(A) === 0;
      R.asstIs = coLv(A) === K.asst.lv && A.coach.pts === K.asst.lv - 1 && coRep(A) === K.asst.rep && coSalary(A) === K.asst.pay && coSquadMax(A) === 0 && coPairsMax(A) === 2 && !coSwapCan(A) && A.coach.tg === undefined && coStaff(A) === 1 && !coHelpCan(A) && coPairBudget(A, A.coach.pairs[0]) === 20 && !coCanPair(A);
      coStepWeek(A);
      R.asstPay = near(coCash(A) - ca, K.asst.pay);
      var A2 = cp(A); A2.coach.rep = K.floor.colA + CO_CAR.repFade * 1.5; coStepWeek(A2); coStepWeek(A2);
      R.asstFloor = coRepFloor(A) === K.floor.colA && coRep(A2) === K.floor.colA;
      // 4. a head coach
      var H = mkc('colH'), TH = coColTeams(H, H.coach.sch), ch = coCash(H);
      R.head = coJob(H) === 'colH' && H.coach.pairs.length === Math.min(TH.length, K.max) && TH.every(function (t) { return !!coPairOf(H, t); }) && teamOk(H) && stray(H) === 0;
      R.headIs = coLv(H) === K.head.lv && H.coach.pts === K.head.lv - 1 && coRep(H) === K.floor.colH + 5 && coSalary(H) === K.head.pay[coTierI(H.coach.sch)] && coStaff(H) === 2 && coSquadMax(H) === K.commits && coPairsMax(H) === K.max && coSwapCan(H) && H.coach.tg && H.coach.tg.y === H.year && H.coach.tg.n === K.goal[coColRank(H)] && news(H, /^You are the head coach of /);
      R.n = H.coach.pairs.length; R.sch = CM_SCHOOLS[H.coach.sch].n;
      coStepWeek(H);
      R.headPay = near(coCash(H) - ch, coSalary(H));
      // 5. duals
      var L = coDualList(H), opp = {};
      for (var w = DU.from; w <= DU.to; w++) opp[coDualOpp(H, w)] = 1;
      R.list = L.length === DU.to - DU.from + 1 && L[0].w === DU.from && L.every(function (e) { return e.tier === 'dual' && !e.done && /^Dual v /.test(e.name); }) && opp[H.coach.sch] === undefined && Object.keys(opp).length === 5 && coDual(H) === null;
      goTo(H, DU.from);
      var D = coDual(H), nB = coColTeams(H, D.sc).length;
      R.courts = D.n % 2 === 1 && D.n <= K.courts && D.n <= Math.min(R.n, nB) && D.n + 2 > Math.min(R.n, nB, K.courts) && D.courts.length === D.n && D.courts.every(function (x, i) { return x.pr && x.fin === 'd' + (i + 1) && (!i || D.courts[i - 1].mine.o >= x.mine.o) && (!i || D.courts[i - 1].opp.o >= x.opp.o) && x.opp.p[0].sc === D.sc; });
      R.noEnter = coEntSet(H, H.coach.pairs[0], L[0], 1) === false && coEntSet(H, H.coach.pairs[0], L[0], -1) === false;
      var h1 = cp(H), h2 = cp(H), res0 = colRes(h1), rk0 = JSON.stringify(wdTable(h1.world, 'c', h1.world.y, wdWk(h1.year, h1.week)).map(function (t) { return t.ids; }));
      coStepWeek(h1);
      var r1 = coDuNow(h1).r[DU.from], B1 = coBook(h1);
      R.dual = !!r1 && r1[0] + r1[1] === D.n && r1[2] === D.sc && h1.week === DU.from + 1 && B1.dw + B1.dl === 1 && (B1.dw === 1) === (r1[0] > r1[1]) && coDuNow(h1).w === B1.dw && news(h1, /^Dual: .* (Won|Lost) \\(/) && B1.w + B1.l === D.n;
      R.score = r1 ? r1.slice(0, 2).join('-') : '';
      R.world = colRes(h1) === res0 && JSON.stringify(wdTable(h1.world, 'c', h1.world.y, wdWk(h1.year, DU.from)).map(function (t) { return t.ids; })) === rk0;
      h2.coach.stop = 1; var r = '', n = 0; while (r !== 'need' && n++ < 10) r = coStepDay(h2);
      var held = r === 'need' && !!coWaits(h2), nc = coRound(h2).length, canSw = coSwapCan(h2), sc0 = coDualScore(h2, coDual(h2)).join('-');
      coSkipAll(h2); var doneNow = coDual(h2) === null; coStepWeek(h2);
      var r2 = coDuNow(h2).r[DU.from];
      R.stop = held && nc === D.n && !canSw && sc0 === '0-0' && doneNow && JSON.stringify(r2) === JSON.stringify(r1) && coBook(h2).w === B1.w && coXp(h2) === coXp(h1) && near(coRep(h2), coRep(h1)) && near(coCash(h2), coCash(h1)) && h2.week === h1.week;
      var h3 = cp(H), rep3 = coRep(h3), xp3 = coXp(h3), win3 = coDualEnd(h3, coDual(h3), null);
      R.gain = near(coRep(h3) - rep3, win3 ? K.repDual : 0) && coXp(h3) - xp3 >= (win3 ? K.xpDual : 0) && coDual(h3) === null;
      goTo(A, DU.from);
      var DA = coDual(A), a1 = cp(A), a2 = cp(A); coStepWeek(a1); coStepWeek(a2);
      R.asstDual = DA.courts.filter(function (x) { return x.pr; }).length === 2 && DA.courts[0].pr === null && coDualHits(A, DA, null).length === 2 && !!coDuNow(a1).r[DU.from] && flat(a1) === flat(a2) && coBook(a1).w + coBook(a1).l === 2;
      // 6. pairings
      var s = cp(h1), P0 = s.coach.pairs[0], P1 = s.coach.pairs[1], ia = P0.a, ib = P1.a, oa = P0.b, ob = P1.b, sh = JSON.stringify([wdById(s.world, ia).s, wdById(s.world, ib).s]), st = JSON.stringify([P0.st[0], P1.st[0], P0.st[1], P1.st[1]]), tr = JSON.stringify(P0.tr);
      R.swapBad = coSwap(s, ia, oa) === false && coSwap(a1, a1.coach.pairs[0].a, a1.coach.pairs[1].a) === false;
      var okS = coSwap(s, ia, ib), N0 = s.coach.pairs[0], N1 = s.coach.pairs[1];
      R.swap = okS && s.coach.pairs.length === R.n && N0.a === oa && N0.b === ib && N1.a === ob && N1.b === ia && wdById(s.world, ib).m === oa && wdById(s.world, oa).m === ib && wdById(s.world, ia).m === ob && JSON.stringify([wdById(s.world, ia).s, wdById(s.world, ib).s]) === sh && JSON.stringify([N1.st[1], N0.st[1], N0.st[0], N1.st[0]]) === st && JSON.stringify(N0.tr) === tr && !N0.w && !N0.l && teamOk(s) && news(s, /^New pairings: /);
      goTo(s, s.week + 3);
      R.swapLasts = s.coach.pairs.length === R.n && s.coach.pairs.some(function (pr) { return pr.a === oa && pr.b === ib; }) && s.coach.pairs.some(function (pr) { return pr.a === ob && pr.b === ia; }) && teamOk(s) && stray(s) === 0;
      // 7. the recruiting class (and a goal that is met)
      var q = cp(h1), base = cp(h1), cls = coClass(q), sch = q.coach.sch;
      R.cls = cls.length > 3 && cls.length <= K.classN && cls.every(function (x, i) { return q.world.y - x.by === 18 && coFree(x) && (!i || cls[i - 1].o >= x.o); });
      var e = cp(h1); e.coach.sch = 0; var I0 = coInterest(q, cls[0]), I1 = coInterest(e, cls[0]);
      R.clsLine = I1.v - I0.v === K.school[0] - K.school[coTierI(sch)] && JSON.stringify(I1).indexOf('an Elite school') > 0;
      var ready = cls.filter(function (x) { return coInterest(q, x).yes; }), not = cls.filter(function (x) { return !coInterest(q, x).yes; })[0];
      R.signBad = !not || coSign(q, not.i) === false;
      var got = ready.slice(0, 3).map(function (x) { return coSign(q, x.i) ? x.i : 0; });
      R.sign = got.length === 3 && got.every(function (x) { return x; }) && q.coach.yes.length === 3 && (ready.length < 4 || coSign(q, ready[3].i) === false) && news(q, / has committed to /);
      q.coach.tg.n = Math.min(q.coach.tg.n, coDuNow(q).w); var met0 = coBook(q).met;
      base.coach.tg.n = 99;
      season(q); season(base);
      var came = got.filter(function (id) { var x = wdById(q.world, id); return x.st === 'c' && x.sc === sch; }), told = got.every(function (id) { var x = wdById(q.world, id), re = new RegExp('^' + x.n + ' (has arrived at|has turned pro instead|is not going on to play)'); return news(q, re); });
      var n19 = function (cc) { return cc.world.P.filter(function (x) { return x.st === 'c' && x.sc === sch && cc.world.y - x.by === 19; }).length; };
      R.arrive = came.length >= 1 && told && came.every(function (id) { return !!coPrOfId(q, id) && !!wdById(q.world, id).s; }) && q.coach.yes.length === 0 && n19(q) === n19(base) && came.some(function (id) { var x = wdById(base.world, id); return !(x.st === 'c' && x.sc === sch); });
      R.came = came.length;
      R.met = coBook(q).met === met0 + 1 && q.coach.tm === undefined && news(q, / met the school's goal of /) && coJob(q) === 'colH' && q.coach.tg.y === q.year;
      // 8. the turn of the season, a goal missed, and let go
      R.turn = base.coach.pairs.length === Math.min(coColTeams(base, sch).length, K.max) && teamOk(base) && stray(base) === 0 && base.coach.leg && base.coach.leg.length > 0 && base.coach.hist.some(function (x) { return x.why === 'grad'; }) && coDuNow(base).w === 0 && coDualList(base).every(function (x) { return !x.done; });
      R.miss = coBook(base).miss === 1 && base.coach.tm === 1 && news(base, /Another season under it/) && coJob(base) === 'colH' && base.coach.tg.y === base.year && base.coach.tg.n <= 8;
      R.size = base.world.P.length;
      base.coach.tg.n = 99; var repB = coRep(base); season(base);
      R.letGo = coJob(base) === 'pair' && base.coach.pairs.length === 0 && ['sch', 'du', 'tg', 'tm', 'keep'].every(function (k) { return base.coach[k] === undefined; }) && stray(base) === 0 && news(base, / has let you go after two seasons under its goal/) && coSquadMax(base) === CO_REC.sq && coPool(base, '14U').length > 0 && coSalary(base) === 0 && coDual(base) === null;
      coStepWeek(base);
      R.after = coJob(base) === 'pair' && base.week === 2;
      // 9. repeatable
      var x1 = mkc('colH'), x2 = mkc('colH'); goTo(x1, 10); goTo(x2, 10);
      R.again = flat(x1) === flat(x2) && !!coDuNow(x1).r[DU.from + 1];
      return R;
    })()`);
    check(R.priv, 'a private coach has no school, no duals and no salary, and nothing of the college jobs in his save');
    check(JSON.stringify(R.off) === JSON.stringify(['club', 'club', 'colA:2', 'colA:1', 'colA:0', 'colA:0', 'colA:0', 'colH:1', 'colH:0']), 'offers from below college: an assistant\'s job at reputation 45 and level 8, a head coach\'s at reputation 65 and level 11, from a Solid, Strong or Elite school by his reputation (' + R.off.join(', ') + ')');
    check(JSON.stringify(R.offA) === JSON.stringify(['', '', 'colH:2', '', '', 'colH:1']), 'an assistant is offered a head coach\'s job after two seasons at level 11, at his own school when it fits; a head coach hears from a better school when his reputation fits it (' + R.offA.join(', ') + ')');
    check(R.offOne && R.offNo, 'one offer at a time, and a job turned down is not offered again that season');
    check(R.take, 'taking a college job ends his junior pairs (they are plain world players again) and gives him the school\'s pairs');
    check(R.asst && R.asstIs, 'an assistant coaches the school\'s second and third pairs: level 8, reputation 45, 20 hours a week, no recruiting, no pairings, no goal');
    check(R.asstPay && R.asstFloor, 'an assistant is paid his salary each week, with no fees, and his reputation does not fade below the job\'s floor');
    check(R.head && R.headIs, 'a head coach has every pair of the school (' + R.n + ' at ' + R.sch + '), two assistants, a salary by the school\'s standing and a goal in dual wins from where the school stands');
    check(R.headPay, 'a head coach is paid his salary each week');
    check(R.list, 'nine duals, weeks 8 to 16, each of the other five schools in turn');
    check(R.courts, 'a dual is an odd number of courts, five at most, the two schools\' pairs in order of strength');
    check(R.noEnter, 'a dual cannot be entered or sat out');
    check(R.dual, 'a dual nobody stops for is played at the week\'s end: every court a match, the school with more courts wins (' + R.score + '), the season\'s record and the record book count it');
    check(R.world, 'the world\'s results and the college ranking never see a dual');
    check(R.stop, 'stopped for, the dual waits on the match day center with a court for each of his pairs, no pairings while it waits, and skipped it is the same dual');
    check(R.gain, 'a dual won raises a head coach\'s reputation and experience; a dual lost does not');
    check(R.asstDual, 'an assistant\'s dual: his two pairs play their courts, the head coach\'s courts go by the world\'s formula, and it repeats exactly');
    check(R.swapBad, 'partners of one pair cannot be swapped, and an assistant cannot swap at all');
    check(R.swap, 'a head coach swaps two players of two pairs: each keeps her sheet and her state, the pair keeps its week plan, the world knows the new partners');
    check(R.swapLasts, 'and the new pairs are still his three weeks later');
    check(R.cls && R.clsLine, 'the recruiting class is the best free eighteen-year-olds, and the school\'s standing is a line of their interest');
    check(R.signBad && R.sign, 'a recruit signs only when her interest is over her bar, three a season at most');
    check(R.arrive, 'when the season turns, the recruits who go to college arrive at his school (' + R.came + ' of 3) in the place of its weakest newcomers: the school is the same size, and they are in his pairs');
    check(R.met, 'a goal met counts in the record book and a new goal is set');
    check(R.turn, 'the season turns: seniors leave (they are in Your players), the team is every pair of the school again, nobody is left half-coached');
    check(R.miss, 'a goal missed counts, and the school warns him');
    check(R.letGo && R.after, 'a second miss in a row and the school lets him go: a private coach again with Recruit open, no pairs, and no player left with a coach\'s sheet');
    check(R.size > 300 && R.size < 600, 'the world stays its size (' + R.size + ' players)');
    check(R.again, 'the same seed gives the same ten weeks');
    check(!R0.errs.length, 'no page errors in the rules ' + R0.errs.slice(0, 2).join(' | '));
    await R0.ctx.close();

    // 10. the screens
    const seen = {};
    for (const lay of [{ name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const L = lay.name + ': ', T = await open(browser, lay.ctx, ''), page = T.page;
      await ev(page, "RT.seed(3); if (!$('menu').hidden) mmClose(); cokSet(false); setTab('co'); 1"); await page.waitForTimeout(250);
      const txt = async () => page.locator('#coScreen').textContent();
      const flat = "(function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })()";
      // making a coach who starts in college
      check(await page.locator('#coStartAs [data-co=mkstart]').count() === 4 && await page.locator('#coStartAs [data-co=mkstart][data-v=pair][aria-pressed=true]').count() === 1 && await fits(page), L + 'making a coach asks where to start: private coach (as before), college assistant, college head coach or pro pair coach (src/36j)');
      await page.fill('#coName', 'Coach T');
      await page.locator('#coStartAs [data-co=mkstart][data-v=colH]').click(); await page.waitForTimeout(120);
      await page.locator('#coScreen [data-co=mkbg][data-v=teacher]').click(); await page.waitForTimeout(120);
      check(await page.locator('#coStartAs [data-co=mkstart][data-v=colH][aria-pressed=true]').count() === 1 && await page.inputValue('#coName') === 'Coach T', L + 'the start is kept while the rest is set');
      await ev(page, 'coDraft.ls = 4242; 1');
      await page.locator('#coScreen [data-co=new]').click(); await page.waitForTimeout(250);
      const st = await evJ(page, "{ job: coJob(C.co), sch: CM_SCHOOLS[C.co.coach.sch].n, n: C.co.coach.pairs.length, tab: coTab, look: $('coRoot').getAttribute('data-look'), pts: C.co.coach.pts, goal: C.co.coach.tg.n }");
      let t = await txt();
      check(st.job === 'colH' && st.tab === 'home' && st.look === 'college' && st.pts === 10 && st.n >= 4 && await page.locator('#coScreen .copick .btn').count() === st.n && t.indexOf('goal ' + st.goal + ' win') > 0 && /Duals/.test(t) && await fits(page), L + 'Start coaching opens Home in the college look at ' + st.sch + ': a chip for each of the ' + st.n + ' pairs and the Duals row with the school\'s goal');
      check((await page.locator('#coRoot').textContent()).indexOf('College head coach, ' + st.sch) >= 0 || lay.name === 'phone', L + 'the top bar names the job and the school');
      const j0 = await ev(page, flat);
      for (const v of ['squad', 'train', 'recruit', 'cal', 'office', 'home']) { await goTab(page, v); if (!await fits(page)) check(false, L + v + ' fits'); }
      check(await ev(page, flat) === j0, L + 'opening every tab changes nothing in the save');
      // Squad: the lineup and a swap by two presses
      await goTab(page, 'squad');
      const lu = await evJ(page, "{ rows: document.querySelectorAll('#coLineup .colu').length, btn: document.querySelectorAll('#coLineup [data-co=swap]').length, a: C.co.coach.pairs[0].a, a2: C.co.coach.pairs[0].b, b: C.co.coach.pairs[1].b, b2: C.co.coach.pairs[1].a }");
      t = await page.locator('#coLineup').textContent();
      check(lu.rows === st.n && lu.btn === st.n * 2 && /Court 1/.test(t) && (st.n === 6 ? /Reserve/.test(t) && /Court 5/.test(t) : /Court 3/.test(t)), L + 'Squad opens on the Lineup: the school\'s pairs by court, each player a button');
      await page.locator('#coLineup [data-co=swap][data-id="' + lu.a + '"]').click(); await page.waitForTimeout(120);
      check(await page.locator('#coLineup [data-co=swap][aria-pressed=true]').count() === 1 && await ev(page, 'C.co.coach.pairs[0].a') === lu.a, L + 'a press picks a player and changes nothing yet');
      await page.locator('#coLineup [data-co=swap][data-id="' + lu.a2 + '"]').click(); await page.waitForTimeout(120);
      check(await ev(page, 'C.co.coach.pairs[0].a') === lu.a && await page.locator('#coLineup [data-co=swap][aria-pressed=true]').count() === 1 && await page.locator('#coLineup [data-co=swap][data-id="' + lu.a2 + '"][aria-pressed=true]').count() === 1, L + 'a press on her own partner picks the partner instead: nothing is traded inside a pair');
      await page.locator('#coLineup [data-co=swap][data-id="' + lu.b + '"]').click(); await page.waitForTimeout(150);
      const sw = await evJ(page, "{ p0: [C.co.coach.pairs[0].a, C.co.coach.pairs[0].b], p1: [C.co.coach.pairs[1].a, C.co.coach.pairs[1].b], sel: document.querySelectorAll('#coLineup [data-co=swap][aria-pressed=true]').length, news: C.co.news[0].t }");
      check(sw.p0.join() === [lu.a, lu.b].join() && sw.p1.join() === [lu.b2, lu.a2].join() && sw.sel === 0 && /^New pairings: /.test(sw.news), L + 'a press on a player of another pair trades the two: ' + sw.news);
      // Recruit: the class, a recruit's page, a commit
      await goTab(page, 'recruit');
      t = await txt();
      const rc = await evJ(page, "{ n: coClass(C.co).length, ready: coClass(C.co).filter(function (p) { return coInterest(C.co, p).yes; }).map(function (p) { return p.i; }) }");
      check(/RECRUITING CLASS/i.test(t) && /Committed: 0 of 3/.test(t) && await page.locator('#coScreen .corec').count() === rc.n && rc.ready.length >= 1 && await fits(page), L + 'Recruit is the recruiting class: ' + rc.n + ' eighteen-year-olds, none committed yet');
      await page.locator('#coScreen .corec[data-id="' + rc.ready[0] + '"]').click(); await page.waitForTimeout(150);
      await page.locator('#coScreen [data-co=sign]').click(); await page.waitForTimeout(150);
      await goTab(page, 'recruit');
      t = await txt();
      check(await ev(page, 'C.co.coach.yes.join()') === String(rc.ready[0]) && /Committed: 1 of 3/.test(t) && /has committed to /.test(await ev(page, 'C.co.news[0].t')), L + 'a recruit who is ready commits from her page, and arrives next season');
      // Calendar and Office
      await goTab(page, 'cal');
      t = await txt();
      check((t.match(/Dual v /g) || []).length >= 9 && await page.locator('#coScreen .coent').count() === await ev(page, "coSeason(C.co, 'c').filter(function (e) { return e.tier !== 'dual' && coEntOpen(C.co, e); }).length") && await fits(page), L + 'Calendar lists the nine duals with no Enter or Sit out, and the college events after them');
      await goTab(page, 'office');
      t = await txt();
      check(await page.locator('#coTeam').count() === 1 && /Salary/.test(t) && !/Fees/.test(t) && /College head coach/.test(t) && /College assistant/.test(t) && /Behind you/.test(t) && /Your job since/.test(t) && await fits(page), L + 'Office has the school\'s panel, a salary and no fees, and the job ladder with the college jobs');
      // a dual's match day
      await ev(page, "(function () { var c = C.co, n = 0, r = ''; c.coach.stop = 1; while (r !== 'need' && n++ < 200) r = coStepDay(c); coTab = 'home'; save(true); renderCO(); return r; })()"); await page.waitForTimeout(200);
      const md = await evJ(page, "{ wk: C.co.week, n: coDual(C.co).n, courts: document.querySelectorAll('#coCenter .coctr').length, bar: (document.querySelector('.codual') || { textContent: '' }).textContent, swap: coSwapCan(C.co) }");
      check(md.wk === 8 && md.courts === md.n && md.bar.indexOf(st.sch + ' 0 - 0 ') === 0 && md.bar.indexOf('first to ' + (md.n + 1) / 2 + ' of ' + md.n + ' courts') > 0 && !md.swap && await fits(page), L + 'the first dual waits in week 8: ' + md.n + ' courts on the match day center under the dual\'s score');
      await page.locator('#coCenter [data-co=skip]').first().click(); await page.waitForTimeout(200);
      const mid = await evJ(page, "{ s: coDualScore(C.co, coDual(C.co)), left: coRound(C.co).length, bar: (document.querySelector('.codual') || { textContent: '' }).textContent }");
      check(mid.s[0] + mid.s[1] === 1 && mid.left === md.n - 1 && mid.bar.indexOf(st.sch + ' ' + mid.s[0] + ' - ' + mid.s[1] + ' ') === 0, L + 'a court finished moves the dual\'s score (' + mid.s.join('-') + ') and the other courts still wait');
      if (lay.name === 'computer' && process.env.WRITE_FIXTURE) fs.writeFileSync(FIX, await page.evaluate(() => localStorage.getItem('eli-career')));
      const before = await stored(page);
      await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      await ev(page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'home'; renderCO(); 1"); await page.waitForTimeout(150);
      const af = await evJ(page, "{ job: coJob(C.co), s: coDualScore(C.co, coDual(C.co)), left: coRound(C.co).length, yes: C.co.coach.yes.length, look: $('coRoot').getAttribute('data-look'), courts: document.querySelectorAll('#coCenter .coctr').length }");
      check(await stored(page) === before && af.job === 'colH' && af.s.join() === mid.s.join() && af.left === mid.left && af.yes === 1 && af.look === 'college' && af.courts === mid.left, L + 'a reload keeps the job, the commit, the swap and the dual as it stands: the courts still to play wait under the same score');
      await page.locator('#coCenter [data-co=skipall]').click(); await page.waitForTimeout(250);
      const dn = await evJ(page, "{ r: coDuNow(C.co).r[8], dual: coDual(C.co), news: C.co.news.filter(function (n) { return /^Dual: /.test(n.t); }).length, B: [coBook(C.co).dw || 0, coBook(C.co).dl || 0] }");
      t = await txt();
      check(dn.r && dn.r[0] + dn.r[1] === md.n && dn.dual === null && dn.news === 1 && dn.B[0] + dn.B[1] === 1 && t.indexOf((dn.r[0] > dn.r[1] ? '1-0' : '0-1') + ' this season') > 0, L + 'Skip the day finishes the dual (' + (dn.r || []).slice(0, 2).join('-') + '): the inbox has its line and Home the season\'s record');
      await goTab(page, 'office');
      check(/College duals/.test(await txt()), L + 'and Office\'s record book counts it');
      await goTab(page, 'cal');
      t = await txt();
      check(t.indexOf((dn.r[0] > dn.r[1] ? 'Won ' : 'Lost ') + dn.r[0] + '-' + dn.r[1]) > 0, L + 'and Calendar shows its result');
      await ev(page, "(function () { var c = C.co; coStepWeek(c); coSkipAll(c); coStepWeek(c); save(true); renderCO(); return 1; })()"); await page.waitForTimeout(150);
      check(!T.errs.length, L + 'no page errors ' + T.errs.slice(0, 2).join(' | '));
      seen[lay.name] = await stored(page);
      await T.ctx.close();
    }
    check(seen.computer === seen.phone, 'computer and phone give the same career from one seed');

    // a coach's save from before it: a private coach as he was, with the college jobs ahead of him on Office
    const O = await open(browser, { viewport: { width: 1366, height: 860 } }, OLD);
    await ev(O.page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'office'; renderCO(); 1"); await O.page.waitForTimeout(150);
    const o1 = await evJ(O.page, "{ job: coJob(C.co), col: coIsCol(C.co), pairs: C.co.coach.pairs.length, look: $('coRoot').getAttribute('data-look'), dual: coDual(C.co), team: document.querySelectorAll('#coTeam').length, txt: $('coScreen').textContent }");
    check(o1.job === 'pair' && !o1.col && o1.pairs >= 1 && o1.look === 'youth' && o1.dual === null && o1.team === 0 && /College assistant/.test(o1.txt) && /College head coach/.test(o1.txt) && /Fees/.test(o1.txt), 'a coach\'s save from before it opens as the private coach he was, with the college jobs on Office\'s ladder');
    const o2 = await evJ(O.page, "(function () { var c = C.co; coSkipAll(c); var r = coStepWeek(c); if (r === 'need') { coSkipAll(c); coStepWeek(c); } c.coach.rep = 46; var xp = 0; for (var L = 1; L < 8; L++) xp += coLvNeed(L); c.coach.xp = Math.max(c.coach.xp || 0, xp); delete c.coach.offer; coOfferCheck(c); coTab = 'office'; save(true); renderCO(); return { offer: c.coach.offer, btn: document.querySelectorAll('#coScreen [data-co=job]').length }; })()");
    check(/^colA:\d$/.test(o2.offer) && o2.btn === 2, 'with the name and the level for it, a school\'s offer is on Office with Take the job and Not now');
    await O.page.locator('#coScreen [data-co=job][data-v=yes]').click(); await O.page.waitForTimeout(200);
    const o3 = await evJ(O.page, "{ job: coJob(C.co), n: C.co.coach.pairs.length, look: $('coRoot').getAttribute('data-look'), team: document.querySelectorAll('#coTeam').length }");
    check(o3.job === 'colA' && o3.n === 2 && o3.look === 'college' && o3.team === 1 && !O.errs.length, 'Take the job makes him an assistant with two pairs, in the college look; no page errors ' + O.errs.slice(0, 2).join(' | '));
    await O.ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-college: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
