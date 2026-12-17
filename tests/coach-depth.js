// Coach Mode: Eli's Dec 17 playtest picks (docs/coach-mode.md section 18; rules src/36d, src/36f, src/36l, screens src/36m).
//  1C. More ways to earn reputation: a title is worth more, a player he coached who reaches college or the pro tour lifts his
//      name once, a dual won is worth more, the weekly fade is slower.
//  2B. Things to buy: a training camp for a pair, video and better courts by the week, a scouting trip, a home visit.
//  3B. The week's training is one message a week in the inbox, and only the last few weeks are kept.
//  4C. The season plan: every pair's entries for the season on one grid on Calendar.
//  5C. The season's goal is agreed with the family: safer or harder, until the pair's first event of the season.
// Run: node tests/coach-depth.js   (about 25 s). WRITE_FIXTURE=1 writes tests/fixtures/v147-coach-depth.json.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8829, GAME = path.join(__dirname, '..', 'game', 'index.html');
const FIX = path.join(__dirname, 'fixtures', 'v147-coach-depth.json');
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
const NEWC = "(function () { cokSet(false); return coNew('Coach T', 31, { bg: 'teacher', at: { tec: 7, phy: 6, tac: 8, mot: 12, sco: 7 }, ls: 4242 }); })()";

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const R0 = await open(browser, { viewport: { width: 1366, height: 860 } }, '');
    await ev(R0.page, "mmClose(); setTab('co'); 1");
    const R = await evJ(R0.page, `(function () {
      var R = {}; ${MK}
      var cp = function (x) { return JSON.parse(JSON.stringify(x)); }, on = function (cc, f) { var c0 = C.co; C.co = cc; try { return f(cc); } finally { C.co = c0; } };
      var near = function (a, b) { return Math.abs(a - b) < 1e-6; }, news = function (cc, re) { return cc.news.some(function (n) { return re.test(n.t); }); };
      var c = ${NEWC}, K = CO_CAR, B = CO_BUY; mk(c, '14U', 10); mk(c, '14U', 20);
      // 1C. a title, players sent on
      on(cp(c), function (cc) {
        var q = cc.coach.pairs[0]; cc.coach.rep = 10; coCarFinish(cc, q, 'local', 'champ');
        R.title = near(coRep(cc), 10 + wdPtsOf('local', 'champ') * K.repFin + K.repTitle);
        cc.coach.rep = 10; coCarFinish(cc, q, 'local', 'final'); R.final = near(coRep(cc), 10 + wdPtsOf('local', 'final') * K.repFin);
      });
      on(cp(c), function (cc) {
        var q = cc.coach.pairs[0], ps = coPlayers(cc, q); coCarWeek(cc); var sl = q.sl;
        coEnd(cc, q, 'split'); var e = cc.coach.leg.filter(function (x) { return x.i === ps[0].i; })[0], p = wdById(cc.world, ps[0].i); e.y0 = e.y1 - K.repUpYrs;   // (had her two seasons: full credit)
        cc.coach.rep = 20; coLegUp(cc); var still = coRep(cc) === 20;
        p.st = 'c'; coLegUp(cc); var col = near(coRep(cc), 20 + K.repUp.c) && e.s === 'c' && news(cc, /now plays college beach volleyball/);
        coLegUp(cc); var once = near(coRep(cc), 20 + K.repUp.c);
        p.st = 'p'; coLegUp(cc); var pro = near(coRep(cc), 20 + K.repUp.c + K.repUp.p) && news(cc, /has made the pro tour/);
        var pro0 = cc.world.P.filter(function (x) { return x.st === 'p'; })[0], old = { i: pro0.i, n: 'X', y0: 2038, y1: 2039, o0: 10, o1: 12, bf: 0, t: 0 }; cc.coach.leg.push(old); var r0 = coRep(cc); coLegUp(cc);
        var e2 = cc.coach.leg.filter(function (x) { return x.i === ps[1].i; })[0], p2 = wdById(cc.world, ps[1].i), r1 = coRep(cc); p2.st = 'c'; coLegUp(cc); var none = coRep(cc) === r1 && e2.s === 'c';   // (a pair of under a season: no credit)
        R.sent = none && sl === 'y' && e.s === 'p' && still && col && once && pro && old.s === 'p' && coRep(cc) === r0;
      });
      R.dual = CO_COL.repDual === 0.6 && CO_COL.repDualA === 0.3 && K.repFade === 0.12;
      // 5C. the goal agreed with the family
      on(cp(c), function (cc) {
        var q = cc.coach.pairs[0], g = q.goal, O = coGoalOpts(cc, q, g.b);
        var a = g.k === 's' && g.s === O.s && O.s <= g.b && O.h > g.b && coGoalCan(cc, q);
        var b = coGoalPick(cc, q, 'h') && q.goal.s === O.h && q.goal.k === 'h' && q.goal.ok === 1 && coGoalPick(cc, q, 'x') === false;
        coCarFinish(cc, q, 'local', 'early'); var lk = q.goal.lk === 1 && !coGoalCan(cc, q) && coGoalPick(cc, q, 's') === false && q.goal.k === 'h';
        q.sb = q.goal.s; cc.coach.rep = 20; cc.year++; wdSeason(cc.world, cc.year); coCarYear(cc);
        R.goal = a && b && lk && near(coRep(cc), 20 + K.goalRep.h + K.repMiss) && q.goal.y === cc.year && q.goal.k === 's' && !q.goal.lk;
        R.goalRep = coGoalRep({ y: 1, s: 45 }) === K.repGoal && coGoalRep({ y: 1, s: 45, b: 70, k: 's' }) === K.goalRep.s;
      });
      // 2B. spending
      on(cp(c), function (cc) {
        var q = cc.coach.pairs[0], q2 = cc.coach.pairs[1]; cc.coach.cash = 5000; var cost = coBuyP(cc, 'camp');
        var why0 = coCampWhy(cc, q), ok = coCamp(cc, q), wk = wdWk(cc.year, cc.week);
        R.camp = why0 === '' && ok && q.camp === wk && coCash(cc) === 5000 - cost && coLed(cc).buy === cost && /Booked/.test(coCampWhy(cc, q)) && coCamp(cc, q) === false;
        var mo0 = coMo(q.st[0]); var a = cp(cc); delete a.coach.pairs[0].camp;
        var xp = function (x) { var p = coPlayers(x, x.coach.pairs[0])[0]; return SK.reduce(function (s, k) { return s + (p.xp[k] || 0); }, 0) + SK.reduce(function (s, k) { return s + p.s[k] * 1000; }, 0); };
        var x0 = [xp(cc), xp(a)]; coTrain(cc, q, cc.year, cc.week); on(a, function () { coTrain(a, a.coach.pairs[0], a.year, a.week); });
        R.campGrow = xp(cc) - x0[0] > xp(a) - x0[1] && !q.camp && q.campL === wk && coMo(q.st[0]) > coMo(a.coach.pairs[0].st[0]) && /every 6 weeks/.test(coCampWhy(cc, q));
        var c2 = cp(cc); c2.coach.cash = 5000; coSubSet(c2, 'v', true); coSubSet(c2, 'ct', true);
        var o = coBuyO(c2, c2.coach.pairs[1], 1, { lift: 0, risk: 1, tire: 1 });
        var cash = coCash(c2); coSubWeek(c2);
        R.subs = near(o.lift, B.video.lift) && near(o.risk, B.court.risk) && near(o.tire, B.court.tire) && coCash(c2) === cash - coBuyP(c2, 'video') - coBuyP(c2, 'court') && coSubSet(c2, 'v', true) === false;
        c2.coach.cash = 10; coSubWeek(c2); R.subsStop = !c2.coach.buy && news(c2, /stopped both/);
        var ap = coApLeft(cc); R.trip = coTrip(cc) && coApLeft(cc) === ap + B.trip.ap && coTrip(cc) === false;
        var G = coPool(cc, '16U'), p = G[3], I0 = coInterest(cc, p).v; R.visit = coVisit(cc, p.i) && coInterest(cc, p).v === Math.min(100, I0 + B.visit.v) && coVisit(cc, p.i) === false && coInterest(cc, p).parts.some(function (x) { return /visited/.test(x[0]); });
        R.price = coBuyP(cc, 'camp') === B.camp.cost && (function () { cc.coach.job = 'colH'; var v = coBuyP(cc, 'camp') === B.camp.cost * B.sc.colH; cc.coach.job = 'pair'; return v; })();
      });
      // 3B and 4C
      on(cp(c), function (cc) {
        var q = cc.coach.pairs[0], n = coPlanAll(cc, q, 1), L = coPlanEvs(cc, q);
        R.planAll = n > 0 && L.every(function (e) { return !coEntOpen(cc, e) || (coPlanEnt(e) ? coEntOf(q, e.key) === 1 : !coEntOf(q, e.key)); }) && L.some(function (e) { return e.tier === 'nationals'; });
        var nat = L.filter(function (e) { return e.tier === 'nationals'; })[0], loc = L.filter(function (e) { return e.tier === 'local'; })[0];
        R.cycle = coPlanNext(loc, 0) === 1 && coPlanNext(loc, 1) === -1 && coPlanNext(loc, -1) === 0 && coPlanNext(nat, 0) === -1;
        R.planClear = coPlanAll(cc, q, 0) === n && !q.ent;
        for (var i = 0; i < 6; i++) coStepWeek(cc);
        var D = cc.news.filter(function (x) { return x.tw; });
        R.digest = D.length >= 1 && D.length <= CO_DIGEST && D.every(function (x) { return x.t.indexOf('Training this week:\\n') === 0; }) && D.map(function (x) { return x.tw; }).join() === D.map(function (x) { return x.tw; }).sort().reverse().join() && !cc.news.some(function (x) { return /^Training: /.test(x.t); });
      });
      // no dice
      on(cp(c), function (cc) { var r = [cc.coach.r, cc.world.r]; cc.coach.cash = 9000; coCamp(cc, cc.coach.pairs[0]); coSubSet(cc, 'v', true); coTrip(cc); coGoalPick(cc, cc.coach.pairs[0], 'h'); coPlanAll(cc, cc.coach.pairs[1], 1); coLegUp(cc); R.noDice = cc.coach.r === r[0] && cc.world.r === r[1]; });
      C.co = null; return R;
    })()`);
    check(R.title && R.final, '1C: a title adds a flat bonus on top of what the finish is worth; a final does not');
    check(R.sent, '1C: a player he coached who reaches college, then the pro tour, lifts his reputation once for each, with news (nothing for a player he had under a season); a player from an older save starts where she is');
    check(R.dual, '1C: a dual won is worth 0.6 (an assistant\'s 0.3) and reputation fades 0.12 a week');
    check(R.goal && R.goalRep, '5C: the family\'s own goal is the safer one; Harder raises it a step; it locks at the first event; a harder goal met is worth more; a goal from an older save keeps its old worth');
    check(R.camp && R.campGrow, '2B: a camp is paid for and booked for this week, once; that week she grows more and enjoys it, and the next camp waits 6 weeks');
    check(R.subs && R.subsStop, '2B: video and courts change the week\'s training and are paid by the week; they stop when he cannot pay');
    check(R.trip && R.visit && R.price, '2B: a scouting trip adds scouting time this week; a home visit adds interest once a season; prices rise with the job');
    check(R.planAll && R.cycle && R.planClear, '4C: All in enters every open Local and Regional event and never Nationals; a cell goes Draw, Enter, Sit out; Clear leaves it to the draw');
    check(R.digest, '3B: the week\'s training is one message a week, newest first, and only the last 3 weeks are kept');
    check(R.noDice, 'none of it rolls dice');
    check(!R0.errs.length, 'no page errors in the rules ' + R0.errs.slice(0, 2).join(' | '));
    await R0.ctx.close();

    // the screens
    const seen = {};
    for (const lay of [{ name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const L = lay.name + ': ', T = await open(browser, lay.ctx, ''), page = T.page;
      await ev(page, "mmClose(); setTab('co'); RT.seed(3); 1");
      await ev(page, "(function () { " + MK + " var c = " + NEWC + "; mk(c, '14U', 10); mk(c, '16U', 12); c.coach.cash = 6000; for (var i = 0; i < 3; i++) coStepWeek(c); coTab = 'cal'; save(true); renderCO(); return 1; })()");
      await page.waitForTimeout(150);
      const n = await evJ(page, "{ pairs: C.co.coach.pairs.length, cells: C.co.coach.pairs.reduce(function (s, q) { return s + coPlanEvs(C.co, q).filter(function (e) { return coEntOpen(C.co, e); }).length; }, 0) }");
      check(await page.locator('#coPlan').count() === 1 && await page.locator('#coPlan [data-co=plan]').count() === n.cells && n.pairs === 2 && await fits(page), L + 'Calendar has the season plan: ' + n.cells + ' open events of ' + n.pairs + ' pairs on one grid, and the page fits');
      const k0 = await page.locator('#coPlan [data-co=plan]').first().getAttribute('data-k');
      await page.locator('#coPlan [data-co=plan]').first().click(); await page.waitForTimeout(120);
      check(await ev(page, "C.co.coach.pairs[0].ent && C.co.coach.pairs[0].ent['" + k0 + "']") === 1 && /Enter/.test(await page.locator('#coPlan [data-co=plan][data-k="' + k0 + '"]').first().textContent()), L + 'a press on a cell enters that pair in that event');
      await page.locator('#coPlan [data-co=planall][data-v="1"]').nth(1).click(); await page.waitForTimeout(120);
      check(await ev(page, "Object.keys(C.co.coach.pairs[1].ent || {}).length") >= 2, L + 'All in enters the second pair in its open events');
      if (lay.name === 'computer') check(await page.locator('#coNav .wli', { hasText: 'Agree the goals' }).count() === 1, L + 'the watch list asks to agree the goals');
      await goTab(page, 'office');
      check(await page.locator('#coBuy [data-co=sub]').count() === 2 && await page.locator('#coBuy [data-co=camp]').count() === 2 && await page.locator('#coBuy [data-co=trip]').count() === 1 && await page.locator('[data-co=goalpick]').count() === 4 && await fits(page), L + 'Office has Spend (video, courts, a camp a pair, a scouting trip) and the two goals for each pair');
      await page.locator('#coBuy [data-co=sub][data-k=v]').click(); await page.waitForTimeout(100);
      await page.locator('#coBuy [data-co=camp]').first().click(); await page.waitForTimeout(100);
      await page.locator('[data-co=goalpick][data-v=h]').first().click(); await page.waitForTimeout(100);
      const s = await evJ(page, "{ v: coBuyOn(C.co, 'v'), camp: C.co.coach.pairs[0].camp === wdWk(C.co.year, C.co.week), k: C.co.coach.pairs[0].goal.k, buy: coLed(C.co).buy }");
      check(s.v && s.camp && s.k === 'h' && s.buy > 0 && /Video analysis: On/.test(await page.locator('#coBuy').textContent()) && /Spending/.test(await page.locator('#coScreen').textContent()), L + 'video switched on, a camp booked and the harder goal agreed by their buttons; the books show the spending');
      await goTab(page, 'home');
      check(await page.locator('#coScreen [data-co=goalpick]').count() === 2 && await page.locator('#coScreen [data-co=goalpick][data-v=h][aria-pressed=true]').count() === 1, L + 'Home shows the agreed goal with its two choices');
      await ev(page, "(function () { var G = coPool(C.co, '16U'); coView = G[2].i; coTab = 'recruit'; renderCO(); return 1; })()"); await page.waitForTimeout(100);
      await page.locator('[data-co=visit]').click(); await page.waitForTimeout(100);
      check(await page.locator('[data-co=visit]').isDisabled() && /visited her family/.test(await page.locator('#coScreen').textContent()), L + 'a prospect\'s page has the home visit; after it her interest shows the visit');
      await ev(page, "coView = 0; coTab = 'home'; renderCO(); 1");
      await ev(page, "(function () { var c = C.co; coStepWeek(c); coStepWeek(c); save(true); renderCO(); return 1; })()"); await page.waitForTimeout(100);
      if (lay.name === 'computer' && process.env.WRITE_FIXTURE) fs.writeFileSync(FIX, await page.evaluate(() => localStorage.getItem('eli-career')));
      const before = await stored(page);
      await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      await ev(page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'cal'; renderCO(); 1"); await page.waitForTimeout(120);
      const after = await stored(page);
      check(after === before && await page.locator('#coPlan').count() === 1, L + 'a reload keeps the plan, the spending and the goal');
      check(!T.errs.length, L + 'no page errors ' + T.errs.slice(0, 2).join(' | '));
      seen[lay.name] = before;
      await T.ctx.close();
    }
    check(seen.computer === seen.phone, 'computer and phone give the same career from one seed');
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-depth: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
