// Coach Mode, overhaul Stage 5: the coach's own career (docs/coach-mode.md, "Stage 5 as built"; rules src/36d, screens src/36e).
//  1. Levels: experience from weeks, matches, finishes and players who improve; a level is an attribute point to spend.
//  2. Reputation: finishes from a quarterfinal up raise it, it fades by the week down to his level, three steps.
//  3. Money: a weekly fee a pair by reputation, his trip to each event, an assistant who adds coaching and leaves unpaid.
//  4. Season goals from where the pair stands; met and missed move reputation; two misses in a row and the pair leaves.
//  5. The club job: offered at Regional reputation and level 5; more pairs, a bigger squad, a salary, a staff assistant.
//  6. Legacy: the record book, a line a season, every player he coached and where she is now.
//  7. A signed player whose interest falls well under her bar leaves the squad.
//  8. No dice anywhere, the same seed gives the same career, and a coach who does nothing gets modest results.
//  9. Office, the top bar and Home on computer and phone from one seed; a reload; a coach's save from before it.
// Run: node tests/coach-career.js   (about 30 s). WRITE_FIXTURE=1 writes tests/fixtures/v135-coach-career.json.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8817, GAME = path.join(__dirname, '..', 'game', 'index.html');
const OLD = fs.readFileSync(path.join(__dirname, 'fixtures', 'v134-coach-courts.json'), 'utf8');
const FIX = path.join(__dirname, 'fixtures', 'v135-coach-career.json');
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
const NEWC = "(function () { cokSet(false); return coNew('Coach T', 21, { bg: 'teacher', at: { tec: 7, phy: 6, tac: 8, mot: 14, sco: 7 }, ls: 4242 }); })()";

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    // 1 to 8. the rules
    const R0 = await open(browser, { viewport: { width: 1366, height: 860 } }, '');
    await ev(R0.page, "mmClose(); setTab('co'); 1");
    const R = await evJ(R0.page, `(function () {
      var R = {}; ${MK}
      var cp = function (x) { return JSON.parse(JSON.stringify(x)); }, on = function (cc, f) { var c0 = C.co; C.co = cc; try { return f(cc); } finally { C.co = c0; } };
      var near = function (a, b) { return Math.abs(a - b) < 1e-6; }, news = function (cc, re) { return cc.news.some(function (n) { return re.test(n.t); }); };
      var c = ${NEWC}, K = CO_CAR;
      // 1. levels
      R.start = coLv(c) === 1 && coXp(c) === 0 && coRep(c) === 0 && coCash(c) === K.cash0 && coJob(c) === 'pair' && c.coach.xp === undefined && c.coach.cash === undefined;
      R.need = coLvNeed(1) === K.lv0 + K.lvStep && coLvOf(coLvNeed(1) - 1).lv === 1 && coLvOf(coLvNeed(1)).lv === 2 && coLvOf(coLvNeed(1) + coLvNeed(2)).lv === 3 && coLvOf(1e9).lv === K.lvMax && coLvOf(1e9).need === 0;
      var c1 = cp(c); on(c1, function (cc) {
        coXpAdd(cc, coLvNeed(1) - 1); var a = !cc.coach.pts && coLv(cc) === 1; coXpAdd(cc, 1); var b = cc.coach.pts === 1 && coLv(cc) === 2 && news(cc, /coach level 2/);
        coXpAdd(cc, coLvNeed(2) + coLvNeed(3)); R.level = a && b && cc.coach.pts === 3 && coLv(cc) === 4;
        var t0 = cc.coach.at.tec; R.spend = coSpend(cc, 'tec') === true && cc.coach.at.tec === t0 + 1 && cc.coach.pts === 2 && coSpend(cc, 'nope') === false;
        cc.coach.at.mot = CO_ATMAX; R.cap = coSpend(cc, 'mot') === false && cc.coach.pts === 2; coSpend(cc, 'phy'); coSpend(cc, 'phy'); R.none = cc.coach.pts === undefined && coSpend(cc, 'phy') === false;
      });
      var pr = mk(c, '14U', 10), pr2 = mk(c, '14U', 20);
      var c2 = cp(c); on(c2, function (cc) { var x = coXp(cc), B = coBook(cc); coCarMatch(cc, true); var w = coXp(cc) - x; coCarMatch(cc, false); R.match = near(w, K.xpMatch + K.xpWin) && near(coXp(cc) - x - w, K.xpMatch) && B.w === 1 && B.l === 1; });
      // 2. reputation
      var c3 = cp(c); on(c3, function (cc) {
        var q = cc.coach.pairs[0], x = coXp(cc), cash = coCash(cc);
        coCarFinish(cc, q, 'local', 'early'); var lowRep = coRep(cc), lowXp = coXp(cc) - x;
        coCarFinish(cc, q, 'regional', 'semi'); var pts = wdPtsOf('regional', 'semi');
        R.finish = lowRep === 0 && near(lowXp, wdPtsOf('local', 'early') * K.xpFin) && near(coRep(cc), Math.round(pts * K.repFin * 100) / 100) && q.sb === pts && q.bf === pts && coBook(cc).bf === pts && near(cash - coCash(cc), K.trv.local + K.trv.regional) && coLed(cc).trv === K.trv.local + K.trv.regional;
        coCarFinish(cc, q, 'nationals', 'champ'); R.title = q.t === 1 && coBook(cc).t[2] === 1 && q.sb === wdPtsOf('nationals', 'champ');
        cc.coach.rep = K.repSteps[0] - 0.5; coRepAdd(cc, 1); var s1 = coRepStep(cc) === 1 && news(cc, /Regional reputation/); cc.coach.rep = K.repSteps[1] - 0.5; coRepAdd(cc, 1); R.steps = s1 && coRepStep(cc) === 2 && news(cc, /National reputation/) && coFee(cc) === K.fee[2];
        coRepAdd(cc, 999); R.clamp = coRep(cc) === 100; coRepAdd(cc, -999); R.clamp = R.clamp && coRep(cc) === 0;
      });
      // 3. money, the week, the assistant
      var c4 = cp(c); on(c4, function (cc) {
        var cash = coCash(cc), x = coXp(cc), r = [cc.coach.r, cc.world.r, JSON.stringify(cc.dk)]; cc.coach.rep = 10;
        coCarWeek(cc);
        R.week = near(coCash(cc) - cash, 2 * K.fee[0]) && coLed(cc).fee === 2 * K.fee[0] && coXp(cc) - x >= 2 * K.xpWeek && near(coRep(cc), 10 - K.repFade) && cc.coach.pairs.every(function (q) { return q.goal && q.goal.y === cc.year && q.o0 && q.hi; });
        R.noDice = cc.coach.r === r[0] && cc.world.r === r[1] && JSON.stringify(cc.dk) === r[2];
        cc.coach.rep = 0.05; coCarWeek(cc); R.floor = coRep(cc) === 0.05;   // never under his level, and never pushed up to it
        cc.coach.cash = K.helpBack - 1; R.poor = !coHelpCan(cc) && coHelpSet(cc, true) === false; cc.coach.cash = K.helpBack;
        var sh0 = cc.coach.pairs.map(function (q) { return coShare(cc, q); });
        R.hire = coHelpSet(cc, true) === true && cc.coach.asst === 1 && coStaff(cc) === 1.5 && sh0.join() === '0.5,0.5' && cc.coach.pairs.every(function (q) { return near(coShare(cc, q), 0.75); });
        coFocusSet(cc, coPrKey(cc.coach.pairs[0])); R.hireFocus = near(coShare(cc, cc.coach.pairs[0]), 0.9) && near(coShare(cc, cc.coach.pairs[1]), 0.6); coFocusSet(cc, '');
        var cash2 = coCash(cc); coCarWeek(cc); R.wage = near(coCash(cc) - cash2, 2 * K.fee[0] - K.help) && coLed(cc).help === K.help && cc.coach.asst === 1;
        cc.coach.cash = -5000; coCarWeek(cc); R.unpaid = !cc.coach.asst && news(cc, /could not pay your assistant/) && coStaff(cc) === 1;
        cc.coach.cash = 5000; coHelpSet(cc, true); R.letGo = coHelpSet(cc, false) === true && !cc.coach.asst && coHelpSet(cc, false) === false;
        var one = cp(cc); one.coach.pairs.length = 1; one.coach.asst = 1; R.oneAll = coShare(one, one.coach.pairs[0]) === 1;
      });
      // 4. season goals
      var c5 = cp(c); on(c5, function (cc) {
        var q = cc.coach.pairs[0], q2 = cc.coach.pairs[1], f = coStand(cc, q); coGoalSet(cc, q); var want = CO_GOALBY.filter(function (x) { return f <= x[0]; })[0][1];
        R.goal = f >= 0 && f <= 1 && q.goal.b === want && q.goal.k === 's' && q.goal.s === coGoalOpts(cc, q, want).s && q.goal.s <= want && q.goal.y === cc.year && CO_GOALS.some(function (g) { return g[0] === want; }) && CO_GOALS.some(function (g) { return g[0] === q.goal.s; }) && !coGoalMet(q);   // (the families' own pick is the safer goal, a step under where the pair stands: Eli's pick 5C)
        R.goalBy = CO_GOALBY.every(function (x, i) { return CO_GOALS.some(function (g) { return g[0] === x[1]; }) && (!i || (x[0] > CO_GOALBY[i - 1][0] && x[1] <= CO_GOALBY[i - 1][1])); });
        q.sb = q.goal.s; q2.sb = q2.goal.s - 1; var rep0 = (cc.coach.rep = 20), y = cc.year; cc.year++; wdSeason(cc.world, cc.year); var r = [cc.coach.r, cc.world.r];
        coCarYear(cc); var B = coBook(cc);
        R.year = B.met === 1 && B.miss === 1 && near(coRep(cc), rep0 + K.goalRep.s + K.repMiss) && !q.miss && q2.miss === 1 && q.goal.y === cc.year && q2.goal.y === cc.year && q.sb === 0 && B.ss.length === 1 && B.ss[0].y === y && news(cc, /met the season's goal/) && news(cc, /Another miss/) && cc.coach.r === r[0] && cc.world.r === r[1];
        var n0 = cc.coach.pairs.length, ids = [q2.a, q2.b]; q2.sb = 0; q.sb = 999; cc.year++; wdSeason(cc.world, cc.year); coCarYear(cc);
        R.leave = cc.coach.pairs.length === n0 - 1 && cc.coach.pairs.indexOf(q) >= 0 && cc.coach.hist[0].why === 'left' && news(cc, /found another coach/) && cc.coach.leg.length === 2 && cc.coach.leg.every(function (e) { return ids.indexOf(e.i) >= 0 && e.o0 > 0 && e.o1 > 0 && e.y1 === cc.world.y; }) && ids.every(function (id) { var p = wdById(cc.world, id); return p && !p.co && !p.s; });
        var N = coLegNow(cc, cc.coach.leg[0]); R.legNow = typeof N.txt === 'string' && N.txt.length > 0 && coLegNow(cc, { i: -5 }).o === null;
      });
      // 5. the club job
      var c6 = cp(c); on(c6, function (cc) {
        cc.coach.rep = K.club.rep + 5; coCarWeek(cc); var noLv = !cc.coach.offer; cc.coach.xp = 5000; cc.coach.rep = K.club.rep - 2; coCarWeek(cc); var noRep = !cc.coach.offer;
        cc.coach.rep = K.club.rep + 5; coCarWeek(cc); var off = cc.coach.offer === 'club' && news(cc, /wants you as its director/);
        var d = cp(cc); on(d, function (dd) { var ok = coJobTake(dd, false) === true && dd.coach.offer === 'no:' + dd.year && coJob(dd) === 'pair'; coCarWeek(dd); ok = ok && dd.coach.offer === 'no:' + dd.year; dd.year++; wdSeason(dd.world, dd.year); coCarYear(dd); dd.coach.rep = K.club.rep + 5; coCarWeek(dd); R.decline = ok && dd.coach.offer === 'club'; });
        var cash = coCash(cc);
        R.club = noLv && noRep && off && coPairsMax(cc) === CO_PAIRS && coJobTake(cc, true) === true && coJob(cc) === 'club' && !cc.coach.offer && cc.coach.since === cc.year && coPairsMax(cc) === K.club.pairs && coSquadMax(cc) === K.club.sq && coStaff(cc) === 1.5 && coJobTake(cc, true) === false && coJobL(cc) === 'Club director';
        coCarWeek(cc); R.salary = coLed(cc).pay === K.club.pay && near(coCash(cc) - cash, K.club.pay + 2 * coFee(cc));
        var G = coPool(cc, '18U'), x = G[5], y = G.filter(function (p) { return p.by === x.by && p !== x && coFree(p); })[2]; mk(cc, '16U', 12);
        cc.coach.yes = [x.i, y.i]; R.fourth = cc.coach.pairs.length === 3 && coCanPair(cc, x.i, y.i) === true;
      });
      // 7. second thoughts
      var c7 = cp(c); on(c7, function (cc) {
        var G = coPool(cc, '16U'), p = G[0], I = coInterest(cc, p); cc.coach.rep = Math.ceil((I.bar - I.v) / CO_REC.rep) + 30;
        var ok = coSign(cc, p.i); cc.coach.rep = Math.max(0, (I.bar - K.slack + 2 - I.v) / CO_REC.rep + K.repFade); coCarWeek(cc); var stays = cc.coach.yes.indexOf(p.i) >= 0;
        cc.coach.rep = Math.max(0, (I.bar - K.slack - 6 - I.v) / CO_REC.rep); var under = coInterest(cc, p).v < I.bar - K.slack; coCarWeek(cc);
        R.second = ok && stays && (!under || (cc.coach.yes.indexOf(p.i) < 0 && news(cc, /second thoughts/))); R.secondSeen = under;
      });
      // 8. the same seed, the same career; a coach who does nothing
      var run = function () { var cc = ${NEWC}; mk(cc, '14U', 15); var n = 0; while (n++ < 104) coStepWeek(cc); return cc; };
      var A = run(), B2 = run(); delete A.seenId; delete B2.seenId;
      R.same = JSON.stringify(A.coach) === JSON.stringify(B2.coach) && A.world.r === B2.world.r;
      var bk = A.coach.book, sum = A.coach.pairs.concat([]).reduce(function (s, q) { return s + (q.w || 0) + (q.l || 0); }, 0);
      R.idle = { lv: coLv(A), rep: coRep(A), cash: coCash(A), ss: bk.ss.length, goals: bk.met + bk.miss, wl: bk.w + bk.l, pairs: A.coach.pairs.length, hist: A.coach.hist.length, sum: sum };
      C.co = null; return R;
    })()`);
    check(R.start && R.need, 'a new coach is level 1 with no reputation and the starting cash, and nothing is saved for it; levels cost more each time, to 25');
    check(R.level && R.spend && R.cap && R.none, 'a level gives an attribute point; a point raises one attribute by one, never past 20, and none are left to spend twice');
    check(R.match, 'a match is experience, a win more, and both go in the record book');
    check(R.finish && R.title, 'a finish gives experience; from a quarterfinal up it raises reputation by what it is worth; the trip is paid, and the season\'s best, the best ever and titles are kept');
    check(R.steps && R.clamp, 'reputation runs 0 to 100 in three steps (Local, Regional, National), with news at each step and a higher fee');
    check(R.week && R.floor, 'a week: each pair pays its fee and gives experience, reputation fades a little and never under his level, and every pair has a goal');
    check(R.noDice, 'the week\'s career rules roll no dice (the coach\'s, the world\'s and the career\'s counters stand still)');
    check(R.poor && R.hire && R.hireFocus && R.oneAll, 'an assistant needs cash in hand and adds half a coach: two pairs get 75% each (90% and 60% with a focus), and one pair still has all of him');
    check(R.wage && R.unpaid && R.letGo, 'the assistant is paid by the week, leaves when he cannot be paid, and can be let go');
    check(R.goal && R.goalBy, 'a pair\'s goal comes from where it stands in its age group, harder for a better pair, and is a named finish');
    check(R.year, 'the season turns: a goal met raises reputation, a goal missed costs it, both get a new goal, and the record book gets its line, with no dice');
    check(R.leave && R.legNow, 'a second miss in a row and the pair leaves: both go back to the world and onto the list of players he coached');
    check(R.club && R.decline, 'the club asks at Regional reputation and level 5, never sooner; turned down it asks again next season; taken, he may have five pairs and a squad of six with an assistant on the staff');
    check(R.salary && R.fourth, 'a club director is paid a salary on top of the fees and can make a fourth pair');
    check(R.second && R.secondSeen, 'a signed player a little under her bar stays; well under it she has second thoughts and leaves');
    const I = R.idle;
    check(R.same, 'the same seed gives the same two seasons, book and all');
    check(I.lv >= 2 && I.lv <= 6 && I.rep < 30 && I.cash > 2000 && I.cash < 40000 && I.ss === 2 && I.goals >= 1 && I.wl > 10, 'a coach who does nothing for two seasons with one pair: level ' + I.lv + ', reputation ' + Math.round(I.rep) + ' (Local), $' + Math.round(I.cash) + ', ' + I.wl + ' matches');
    check(!R0.errs.length, 'no page errors in the rules ' + R0.errs.slice(0, 2).join(' | '));
    await R0.ctx.close();

    // 9. the screens
    const seen = {};
    for (const lay of [{ name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const L = lay.name + ': ', T = await open(browser, lay.ctx, ''), page = T.page;
      await ev(page, "mmClose(); setTab('co'); RT.seed(3); 1");
      await ev(page, "(function () { " + MK + " var c = " + NEWC + "; mk(c, '14U', 10); mk(c, '16U', 12); for (var i = 0; i < 60; i++) coStepWeek(c); coTab = 'office'; save(true); renderCO(); return 1; })()");
      await page.waitForTimeout(150);
      const s0 = await evJ(page, "{ lv: coLv(C.co), pts: C.co.coach.pts || 0, rep: coRep(C.co), cash: coCash(C.co), goals: C.co.coach.pairs.filter(function (q) { return q.goal; }).length, pairs: C.co.coach.pairs.length, ss: C.co.coach.book.ss.length }");
      const txt = async () => page.locator('#coScreen').textContent();
      let t = await txt();
      check(s0.pairs === 2 && /MONEY/i.test(t) && /SEASON GOALS/i.test(t) && /JOBS/i.test(t) && /RECORD BOOK/i.test(t) && /YOUR PLAYERS/i.test(t) && /Level \d+/.test(t) && /Reputation/.test(t) && /Private coach/.test(t) && await fits(page), L + 'Office shows the job, level, reputation, the money, the goals, the jobs, the record book and the players, and fits');
      check(await page.locator('#coScreen .corow', { hasText: 'Reach ' }).count() === s0.goals && s0.goals === 2 && s0.ss === 1, L + 'each pair\'s goal for the season is listed, and the book has last season\'s line');
      if (lay.name === 'computer') check(await page.locator('#coHud .bchip', { hasText: 'Lv' }).count() === 1 && await page.locator('#coHud .bchip', { hasText: 'Rep' }).count() === 1 && await page.locator('#coHud .bchip', { hasText: 'Cash' }).count() === 1, L + 'the top bar shows level, reputation and cash');
      else check(/Level \d+/.test(await page.locator('#coHud .pstrip').evaluate((e) => e.outerHTML)) && /Cash: \$/.test(await page.locator('#coHud .pstrip').evaluate((e) => e.outerHTML)), L + 'the top strip\'s tip has level, reputation and cash');
      const j0 = await ev(page, "(function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })()");
      for (const v of ['home', 'squad', 'train', 'recruit', 'cal', 'office']) await goTab(page, v);
      check(await ev(page, "(function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })()") === j0, L + 'opening every tab changes nothing in the save');
      // a point to spend
      check(s0.lv >= 2 && s0.pts >= 1 && await page.locator('[data-co=spend]').count() === 5, L + 'with points to spend (level ' + s0.lv + ', ' + s0.pts + ' points) every attribute has a + button');
      const at0 = await evJ(page, 'C.co.coach.at');
      await page.locator('[data-co=spend][data-k=tac]').click(); await page.waitForTimeout(120);
      const sp = await evJ(page, "{ at: C.co.coach.at, pts: C.co.coach.pts || 0 }");
      check(sp.at.tac === at0.tac + 1 && sp.pts === s0.pts - 1, L + 'a press on + raises Tactical by one and uses a point');
      await ev(page, "(function () { var c = C.co; while (c.coach.pts) coSpend(c, 'phy'); renderCO(); return 1; })()"); await page.waitForTimeout(100);
      check(await page.locator('[data-co=spend]').count() === 0, L + 'with no points left the + buttons are gone');
      // the assistant
      const sh0 = await evJ(page, "C.co.coach.pairs.map(function (q) { return coShare(C.co, q); })");
      await ev(page, "C.co.coach.cash = 300; renderCO(); 1"); await page.waitForTimeout(80);
      const offBtn = await page.locator('[data-co=asst]').isDisabled();
      await ev(page, "C.co.coach.cash = 9000; renderCO(); 1"); await page.waitForTimeout(80);
      await page.locator('[data-co=asst]').click(); await page.waitForTimeout(120);
      const sh1 = await evJ(page, "{ sh: C.co.coach.pairs.map(function (q) { return coShare(C.co, q); }), asst: C.co.coach.asst || 0 }");
      check(offBtn && sh1.asst === 1 && sh0.join() === '0.5,0.5' && sh1.sh.join() === '0.75,0.75' && /Assistant coach: Hired/.test(await txt()), L + 'the assistant cannot be hired without cash in hand; hired, each pair\'s share goes from 50% to 75%');
      // the club's offer
      await ev(page, "(function () { var c = C.co; c.coach.xp = Math.max(coXp(c), 1200); c.coach.rep = CO_CAR.club.rep + 6; coStepWeek(c); coTab = 'office'; save(true); renderCO(); return 1; })()"); await page.waitForTimeout(120);
      check(await page.locator('[data-co=job][data-v=yes]').count() === 1 && await page.locator('[data-co=job][data-v=no]').count() === 1 && /Offered to you/.test(await txt()) && await ev(page, "C.co.news.some(function (n) { return /wants you as its director/.test(n.t); }) ? 1 : 0") === 1, L + 'the club\'s offer arrives in the inbox and on Office with Take the job and Not now');
      await page.locator('[data-co=job][data-v=yes]').click(); await page.waitForTimeout(150);
      t = await txt();
      const hud = await page.locator('#coHud').evaluate((e) => e.outerHTML);
      check(await ev(page, "coJob(C.co)") === 'club' && /Club director/.test(t) && /Your job since/.test(t) && /Club salary/.test(t) && /Club director/.test(hud) && await page.locator('[data-co=job]').count() === 0 && await fits(page), L + 'taking it makes him the Club director on Office and in the top bar');
      await goTab(page, 'home');
      check(await page.locator('#coScreen .corow', { hasText: 'Season goal' }).count() === 1 && await fits(page), L + 'Home shows the pair\'s goal for the season');
      await ev(page, "(function () { var c = C.co; for (var i = 0; i < 4; i++) coStepWeek(c); coTab = 'office'; save(true); renderCO(); return 1; })()"); await page.waitForTimeout(120);
      if (lay.name === 'computer' && process.env.WRITE_FIXTURE) fs.writeFileSync(FIX, await page.evaluate(() => localStorage.getItem('eli-career')));
      const before = await stored(page);
      await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      await ev(page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'office'; renderCO(); 1"); await page.waitForTimeout(120);
      const after = await evJ(page, "{ job: coJob(C.co), asst: C.co.coach.asst || 0, lv: coLv(C.co), led: C.co.coach.led, j: (function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })() }");
      check(after.j === before && after.job === 'club' && after.asst === 1 && after.led.pay > 0 && after.led.help > 0 && /Club director/.test(await txt()), L + 'a reload keeps the job, the assistant, the books and the career');
      check(!T.errs.length, L + 'no page errors ' + T.errs.slice(0, 2).join(' | '));
      seen[lay.name] = before;
      await T.ctx.close();
    }
    check(seen.computer === seen.phone, 'computer and phone give the same career from one seed');

    // a coach's save from before it
    const O = await open(browser, { viewport: { width: 1366, height: 860 } }, OLD);
    await ev(O.page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'office'; renderCO(); 1"); await O.page.waitForTimeout(150);
    const o1 = await evJ(O.page, "{ lv: coLv(C.co), rep: coRep(C.co), cash: coCash(C.co), job: coJobL(C.co), goals: C.co.coach.pairs.filter(function (q) { return q.goal; }).length, pairs: C.co.coach.pairs.length, xp: C.co.coach.xp === undefined, txt: $('coScreen').textContent }");
    check(o1.lv === 1 && o1.rep === 0 && o1.cash === 2000 && o1.job === 'Private coach' && o1.xp && o1.goals === 0 && /Set at the end of the week/.test(o1.txt) && /MONEY/i.test(o1.txt), 'a coach\'s save from before it opens as a level 1 private coach with the starting cash, and its pairs get goals at the week\'s end');
    const o2 = await evJ(O.page, "(function () { var c = C.co; coSkipAll(c); var r = coStepWeek(c); if (r === 'need') { coSkipAll(c); coStepWeek(c); } save(true); renderCO(); return { goals: c.coach.pairs.filter(function (q) { return q.goal && q.o0 && q.hi; }).length, pairs: c.coach.pairs.length, cash: coCash(c), xp: coXp(c), led: c.coach.led }; })()");
    check(o2.goals === o2.pairs && o2.pairs === 3 && o2.cash > 2000 && o2.xp > 0 && o2.led.fee === 3 * 120 && !O.errs.length, 'and after a week its three pairs have goals, the fees are in and experience has begun, no page errors ' + O.errs.slice(0, 2).join(' | '));
    await O.ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-career: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
