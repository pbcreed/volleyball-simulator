// Coach Mode (docs/coach-mode.md): its own game mode. src/36a-coach.js (rules), src/36b-coach-screen.js (panels),
// src/36c-coach-mode.js (the mode: its own career C.co, world and calendar).
//  1. Coach Mode is on the main menu. With no coach it offers a name and Start coaching, and opening it changes no save.
//  2. Starting makes a coach's career with its own world and no Lily; asking players through the screen makes a pair:
//     two juniors born the same year, both full players, paired with each other in the world.
//  3. Kept after a reload; computer and phone get the same answers and the same pair from the same seed.
//  4. Lily's career is a different mode: a save with a Lily career is byte-for-byte the same after a coach is started,
//     a pair is made and weeks are played. Lily's career screens have no Coach tab.
//  5. Rules: better players are harder to win over, reputation helps, one answer a season, the last one left says yes.
//  6. A pair ends cleanly; the week trains the pair and repeats exactly; the pair's matches are the engine's.
//  7. The calendar: days and weeks pass by button, two seasons repeat exactly from the same seed, the pair stays together.
//  8. A coach seat saved inside a Lily career by an older build is ended on load: the pair are plain world players again.
//  9. The screen is Lily's frame (overhaul Stage 1): top bar, six tabs, an inbox with the coach's news, the youth look.
// 10. The clock: paused on open, it takes the same days the Next day button takes (the same career, byte for byte),
//     waits while the menu is open, stops when the game is hidden; Continue runs to the next stop.
// 11. A coach's save from before the inbox loads and gets an empty inbox.
// Run: node tests/coach.js   (about 35 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8807, GAME = path.join(__dirname, '..', 'game', 'index.html');
const LILY = fs.readFileSync(path.join(__dirname, 'fixtures', 'v124-lily-drill.json'), 'utf8');
const OLDSEAT = fs.readFileSync(path.join(__dirname, 'fixtures', 'v127-lily-coach-matches.json'), 'utf8');
const NONEWS = fs.readFileSync(path.join(__dirname, 'fixtures', 'v130-coach-match-day.json'), 'utf8');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const ev = (page, code) => page.evaluate((a) => window.RT.ev(a), code);

async function open(browser, ctxOpt, save) {
  const ctx = await browser.newContext(ctxOpt);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.evaluate((s) => { localStorage.setItem('volley-guide', '1'); localStorage.removeItem('eli-career-tab'); if (s) localStorage.setItem('eli-career', s); }, save || '');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  return { ctx, page, errs };
}
const reload = async (page) => { await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300); };
const stored = (page, k) => page.evaluate((key) => JSON.stringify(JSON.parse(localStorage.getItem('eli-career'))[key] || null), k);
const SEAT = "(function () { var c = coNew('Coach T', 21); save(true); renderCO(); return c.coach.n; })()";
// a seeded coach with a pair, made by the rules (the same pair every time), on Home with the clock paused
const PAIRED = "(function () { cokSet(false); var c = coNew('Coach T', 33), n = 0; while (!c.coach.pairs.length && n++ < 300) { var f = c.coach.yes.length ? wdById(c.world, c.coach.yes[0]) : null, L = coPool(c, f ? wdDiv(c.world.y - f.by) : '14U').filter(function (p) { return !coAsked(c, p); }); if (!L.length) break; coAsk(c, L[L.length - 1].i); } coTab = 'home'; save(true); renderCO(); return c.coach.pairs.length; })()";
const CAREER = "(function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })()";
const goTab = async (page, v) => { await page.locator('#coNav .nb[data-v=' + v + ']').click(); await page.waitForTimeout(120); };

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const pairs = {};
    for (const lay of [{ name: 'computer', o: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', o: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const { ctx, page, errs } = await open(browser, lay.o, LILY), L = lay.name + ': ';
      await ev(page, 'save(true)'); const lily0 = await stored(page, 'cm');
      check(await page.locator('.mmList [data-mm="co"]').count() === 1, L + 'Coach Mode is on the main menu');
      await page.click('.mmList [data-mm="co"]'); await page.waitForTimeout(500);
      check(await ev(page, "$('mainWrap').dataset.tab") === 'co' && await page.locator('#coRoot #coName').isVisible() && await page.locator('#coRoot [data-co=new]').count() === 1 && !(await page.locator('#cmRoot').isVisible()), L + 'it opens its own screen (not Lily\'s) with a name and Start coaching');
      await ev(page, 'save(true)');
      check(await stored(page, 'cm') === lily0 && await stored(page, 'co') === 'null', L + 'opening Coach Mode starts nothing and leaves Lily\'s career as it was');
      await page.fill('#coName', '  Coach   T  '); await page.click('[data-co=new]'); await page.waitForTimeout(300);
      check(await ev(page, 'C.co.coach.n') === 'Coach T' && await ev(page, 'C.co.coach.pairs.length') === 0 && await ev(page, 'C.co.world !== C.cm.world && C.co.world.P.length > 100 ? 1 : 0') === 1, L + 'Start coaching makes a coach\'s career with a tidy name, its own world and no pair');
      check(await ev(page, "C.co.world.P.filter(function (p) { return p.m === 'L'; }).length") === 0, L + 'Lily is not in the coach\'s world');
      // from here on a fixed seed, so both layouts must agree
      await ev(page, SEAT);
      const chips = await page.locator('[data-co=div]').allTextContents();
      check(chips.length === 4, L + 'four age groups to look in: ' + chips.join(' '));
      let asks = 0, answers = [];
      check(await ev(page, 'coTab') === 'recruit', L + 'a new coach lands on Recruit');
      while (asks < 60 && !(await ev(page, 'C.co.coach.pairs.length'))) {
        const btn = page.locator('[data-co=ask]:not([disabled])'); const n = await btn.count(); if (!n) break;
        await btn.nth(n - 1).click(); await page.waitForTimeout(60); asks++;
        answers.push(await ev(page, 'C.co.coach.last ? C.co.coach.last.id + ":" + C.co.coach.last.yes : ""'));
      }
      check(await ev(page, 'coTab') === 'home' && await page.locator('#coScreen #coHero').isVisible(), L + 'asking makes a pair after ' + asks + ' asks, and Home shows them on the beach');
      await goTab(page, 'squad');
      check(await page.locator('.copair .coP').count() === 2, L + 'Squad shows the two players');
      const pr = JSON.parse(await ev(page, 'JSON.stringify((function () { var c = C.co, ps = coPlayers(c, c.coach.pairs[0]); return ps.map(function (p) { return { i: p.i, by: p.by, m: p.m, s: p.s, cp: p.cp, xp: p.xp, bd: !!p.bd, co: p.co, k: p.k, st: p.st, o: p.o, ovr: cmOvr(p.s) }; }); })())'));
      check(pr[0].by === pr[1].by && pr[0].st === 'y' && pr[1].st === 'y', L + 'both are juniors born the same year');
      check(pr.every((p) => p.s && p.cp && p.xp && p.bd && p.co === 1 && p.k === 1), L + 'both are full players (sheet, ceilings, body) marked as the coach\'s');
      check(pr[0].m === pr[1].i && pr[1].m === pr[0].i, L + 'they are each other\'s partner in the world');
      check(pr.every((p) => Math.abs(p.ovr - p.o) <= 0.75), L + 'each sheet averages her world rating');
      const s1 = await stored(page, 'co');
      await reload(page);
      check(await ev(page, "$('mainWrap').dataset.tab") === 'co', L + 'a reload opens on Coach Mode again');
      await ev(page, "if (!$('menu').hidden) mmClose(); setTab('co'); save(true); 1");
      await goTab(page, 'squad');
      check(await stored(page, 'co') === s1 && await page.locator('.copair .coP').count() === 2, L + 'the coach and the pair are the same after a reload');
      // the frame: Lily's shell with the coach's own parts
      const ph = lay.name === 'phone';
      const sh = JSON.parse(await page.evaluate(() => { const R = document.getElementById('coRoot'), q = (x) => R.querySelectorAll(x).length, vis = (id) => { const e = document.getElementById(id); return !!e && e.offsetParent !== null; };
        return JSON.stringify({ bsh: R.classList.contains('bsh'), look: R.getAttribute('data-look'), root: document.documentElement.getAttribute('data-cmlook'), bar: q('#coHud .bbar'), strip: q('#coHud .pstrip'), clk: q('#coHud [data-coclk]'), cont: q('#coHud [data-co=cont]'), tabs: q('#coNav .nb'), wl: q('#coNav .wli'), ib: q('#coInbox .ibIt'), ibVis: vis('coInbox'), lily: vis('cmRoot') }); }));
      check(sh.bsh && sh.look === 'youth' && sh.root === 'youth' && sh.clk === 1 && sh.cont === 1 && sh.tabs === 6 && !sh.lily && (ph ? sh.strip === 1 : sh.bar === 1 && sh.wl > 0 && sh.ib > 1 && sh.ibVis), L + 'the screen is Lily\'s frame in the youth look: top bar with clock and Continue, six tabs' + (ph ? '' : ', a watch list and an inbox'));
      const news = JSON.parse(await ev(page, 'JSON.stringify(C.co.news.map(function (n) { return n.t; }))'));
      check(/are your pair/.test(news[0]) && news.filter((t) => / said yes/.test(t)).length === 2 && /^Welcome, Coach Coach T\./.test(news[news.length - 1]) && await ev(page, 'C.co.news.every(function (n, i, L) { return n.id > 0 && (!i || L[i - 1].id > n.id); }) ? 1 : 0') === 1, L + 'the inbox holds the coach\'s news, newest first: the welcome, each yes, the pair');
      for (const t of ['home', 'train', 'recruit', 'cal', 'office', 'squad']) {
        await goTab(page, t);
        if (!(await page.locator('#coNav .nb[data-v=' + t + '][aria-current=page]').count()) || !(await page.locator('#coScreen .panel, #coScreen .herobox').count())) check(false, L + 'the ' + t + ' tab opens');
      }
      await goTab(page, 'home');
      check(ph ? await page.locator('#coScreen .coib .ibIt').count() > 1 : await page.locator('#coScreen .coib').count() === 0, L + (ph ? 'on the phone the inbox is on Home' : 'on the computer the inbox has its own column'));
      await goTab(page, 'train');
      pairs[lay.name] = JSON.stringify({ answers, pr, co: JSON.parse(s1).coach });
      // the training week panel
      const pair0 = async () => JSON.parse(await stored(page, 'co')).coach.pairs[0];
      check(await page.locator('[data-co=pre]').count() === 5 && await page.locator('[data-co=hr]').count() === 24 && (await pair0()).pk === 'bal', L + 'the Training week panel has five presets and a - and + for each of the 12 kinds of hours, on Balanced');
      await page.locator('[data-co=pre][data-v=athl]').click(); await page.waitForTimeout(150);
      const pA = await pair0(); check(pA.pk === 'athl' && pA.tr.str > 1, L + 'a preset button sets the pair\'s plan');
      await page.locator('[data-co=hr][data-k=serve][data-d="0.5"]').click(); await page.waitForTimeout(150);
      const pH = await pair0(); check(pH.pk === '' && pH.tr.serve === pA.tr.serve + 0.5, L + 'a + adds half an hour and the plan is then hand-set');
      await page.locator('[data-co=pre][data-v=bal]').click(); await page.waitForTimeout(150);
      // the calendar
      await goTab(page, 'cal');
      check(await page.locator('#coScreen .coev').count() >= 4 && await page.locator('#coScreen .coev.next').count() === 1 && await page.locator('#coScreen [data-co=stop][role=switch]').count() === 1, L + 'Calendar lists the season\'s events with the next one marked, and the Stop for their matches switch');
      const d0 = JSON.parse(await ev(page, 'JSON.stringify([C.co.year, C.co.week, C.co.day])'));
      await page.locator('[data-co=day]').click(); await page.waitForTimeout(80);
      const d1 = JSON.parse(await ev(page, 'JSON.stringify([C.co.year, C.co.week, C.co.day])'));
      await page.locator('[data-co=week]').click(); await page.waitForTimeout(150);
      const d2 = JSON.parse(await ev(page, 'JSON.stringify([C.co.year, C.co.week, C.co.day, !!C.co.coach.pairs[0].lw])'));
      check(d1[2] === d0[2] + 1 && d1[1] === d0[1] && d2[1] === d0[1] + 1 && d2[2] === 0 && d2[3], L + 'Next day moves one day, Next week goes to Monday and the pair\'s training week is counted');
      for (let i = 0; i < 6; i++) { await page.locator('[data-co=week]').click(); await page.waitForTimeout(40); }
      check(await ev(page, 'C.co.news.some(function (n) { return /^Training: /.test(n.t); }) ? 1 : 0') === 1, L + 'the weeks\' training arrives in the inbox');
      for (const t of ['home', 'squad', 'train', 'recruit', 'cal', 'office']) { await goTab(page, t); if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))) check(false, L + t + ' fits the screen'); }
      check(true, L + 'every tab of Coach Mode fits the screen');
      // the clock: the same days as the button, and it never runs on its own when it should not
      check(await ev(page, PAIRED) === 1 && await ev(page, 'COK.on ? 1 : 0') === 0 && await page.locator('#coHud .clkgo[aria-pressed=false]').count() === 1, L + 'the clock opens paused');
      const k0 = JSON.parse(await ev(page, 'JSON.stringify([C.co.week, C.co.day])'));
      await page.locator('#coHud [data-co=clksp][data-v="3"]').click(); await page.locator('#coHud [data-co=clkgo]').click();
      await page.waitForFunction((w) => window.RT.ev('C.co.week') >= w + 2, k0[0], { timeout: 20000 });
      await page.locator('#coHud [data-co=clkgo]').click(); await page.waitForTimeout(150);
      const k1 = JSON.parse(await ev(page, 'JSON.stringify([C.co.week, C.co.day, COK.on])')), days = (k1[0] - k0[0]) * 7 + k1[1] - k0[1], byClock = await ev(page, CAREER);
      await page.waitForTimeout(400);
      check(!k1[2] && days >= 14 && await ev(page, CAREER) === byClock && JSON.parse(await stored(page, 'co')).week === k1[0], L + 'the clock runs the days by itself (' + days + ' days), stops when paused, and pausing saves');
      await ev(page, PAIRED); await goTab(page, 'cal');
      for (let i = 0; i < days; i++) { await page.locator('#coScreen [data-co=day]').click(); }
      await page.waitForTimeout(100);
      check(await ev(page, CAREER) === byClock, L + 'the same days by the Next day button give the same career, byte for byte');
      await page.locator('#coHud [data-co=clkgo]').click(); await page.click('#menuBtn'); await page.waitForTimeout(250);
      const m0 = await ev(page, 'C.co.week * 7 + C.co.day'); await page.waitForTimeout(500);
      check(await ev(page, 'COK.on ? 1 : 0') === 1 && await ev(page, 'C.co.week * 7 + C.co.day') === m0, L + 'no day passes while the menu is open');
      await page.click('.mmList [data-mm="co"]'); await page.waitForTimeout(300);
      check(await ev(page, 'C.co.week * 7 + C.co.day') > m0, L + 'and the clock carries on when Coach Mode is back');
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
      const hid = await ev(page, 'COK.on ? 1 : 0'); await page.evaluate(() => { delete document.hidden; });
      check(hid === 0, L + 'the clock stops when the game is hidden');
      // Continue: to the pair's next event (the stop is off, so the week it is played)
      await ev(page, PAIRED); const nx = JSON.parse(await ev(page, 'JSON.stringify(coNextEv(C.co))'));
      await page.locator('#coHud [data-co=cont]').click(); await page.waitForTimeout(200);
      const cn = JSON.parse(await ev(page, 'JSON.stringify({ w: C.co.week, d: C.co.day, lw: C.co.coach.pairs[0].lw })'));
      check(!!nx && cn.d === 0 && cn.w <= nx.w + 1 && cn.w > 1 && (cn.w === nx.w + 1 ? cn.lw.ev === 1 : !!(cn.lw.hurt[0] || cn.lw.hurt[1])), L + 'Continue runs week by week to the pair\'s next event (' + (nx ? nx.name + ', week ' + nx.w : 'none') + ') or an injury before it');
      await ev(page, SEAT);
      await ev(page, 'save(true)');
      check(await stored(page, 'cm') === lily0, L + 'Lily\'s career is byte-for-byte the same after a coach, a pair and weeks of coaching');
      await page.click('#menuBtn'); await page.waitForTimeout(200); await page.click('.mmList [data-mm="cm"]'); await page.waitForTimeout(500);
      for (let i = 0; i < 4; i++) { await page.evaluate(() => { const x = document.querySelector('#cmStory [data-act=recapok],#cmStory [data-act=storyok],#cmStory [data-act=choice]'); if (x && x.offsetParent) x.click(); }); await page.waitForTimeout(120); }
      check(await page.locator('#cmNav [data-act=tab]').count() > 3 && await page.locator('#cmNav [data-act=tab][data-v=coach]').count() === 0 && !(await page.locator('#coRoot').isVisible()), L + 'Lily\'s career has no Coach tab');
      // start over
      await page.click('#menuBtn'); await page.waitForTimeout(200); await page.click('.mmList [data-mm="co"]'); await page.waitForTimeout(500);
      await ev(page, PAIRED); await goTab(page, 'office');
      await page.locator('[data-co=erase]').click(); await page.waitForTimeout(80);
      const kept = await ev(page, 'C.co ? 1 : 0');
      await page.locator('[data-co=erase]').click(); await page.waitForTimeout(120);
      check(kept === 1 && await ev(page, 'C.co ? 1 : 0') === 0 && await page.locator('#coName').count() === 1, L + 'Start over asks twice, then the mode offers a new coach');
      check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
    check(pairs.computer === pairs.phone, 'computer and phone get the same answers and the same pair from the same seed');

    // rules, on copies of a seeded coach's career with no Lily career in the save
    const { ctx, page, errs } = await open(browser, { viewport: { width: 1366, height: 860 } }, '');
    await ev(page, "mmClose(); setTab('co'); 1"); await ev(page, SEAT);
    check(await ev(page, 'C.cm ? 1 : 0') === 0, 'Coach Mode runs in a save with no Lily career');
    const R = JSON.parse(await ev(page, `JSON.stringify((function () {
      var out = {}, mk = function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.coach; return c; };
      var c = mk(), W = c.world; out.noSeat = JSON.stringify(c); coWeek(c); out.noSeatSame = JSON.stringify(c) === out.noSeat; delete out.noSeat;
      coStart(c, 'T'); out.again = coStart(c, 'U') === null;
      var G = coGroup(c, '16U'); out.n = G.length;
      out.oTop = coAskOdds(c, G[0]); out.oLast = coAskOdds(c, G[G.length - 1]); c.coach.rep = 50; out.oTopRep = coAskOdds(c, G[0]); c.coach.rep = 0;
      // one answer a season
      var p0 = G[0], y = null; c.coach.ask[p0.i] = W.y; out.askedTwice = coAsk(c, p0.i) === null; delete c.coach.ask[p0.i];
      // the last one left always says yes
      G.forEach(function (p) { c.coach.ask[p.i] = W.y; }); delete c.coach.ask[G[0].i]; out.lastYes = coAskOdds(c, G[0]) === 1; c.coach.ask = {};
      // a pair, then its end
      var a = G[G.length - 1], b = G.filter(function (p) { return p.by === a.by && p !== a; }).pop();
      var snap = JSON.stringify([a, b]); c.coach.yes = [a.i, b.i]; var r0 = c.coach.r, wr = W.r, dk = JSON.stringify(c.dk); var pr = coPair(c);
      out.pairDice = c.coach.r === r0 + 1 && W.r === wr && JSON.stringify(c.dk) === dk;
      out.oneAtATime = coAsk(c, G[1].i) === null;
      var c2 = JSON.parse(JSON.stringify(c)), W2 = c2.world; wdById(W2, a.i).st = 'x'; coWeek(c2); out.weekEnds = c2.coach.pairs.length === 0 && c2.coach.hist.length === 1 && !wdById(W2, b.i).s && !wdById(W2, b.i).co;
      var c3 = JSON.parse(JSON.stringify(c)), W3 = c3.world, strip = function (cc) { var q = JSON.parse(JSON.stringify(cc)); delete q.coach; q.world.P = q.world.P.filter(function (p) { return p.i !== a.i && p.i !== b.i; }); return JSON.stringify(q); };
      var o0 = [wdById(W3, a.i).o, wdById(W3, b.i).o], bef = strip(c3), cd = JSON.stringify(c3.dk), r0 = c3.coach.r; coWeek(c3); var p3 = c3.coach.pairs[0];
      out.weekKeeps = c3.coach.pairs.length === 1 && strip(c3) === bef && JSON.stringify(c3.dk) === cd;
      out.trained = !!(p3.lw && p3.st && p3.st.length === 2 && p3.tr && p3.pk === 'bal') && c3.coach.r === r0 + 1 && p3.st[0].e !== 90;
      var cA = JSON.parse(JSON.stringify(c)), cB = JSON.parse(JSON.stringify(c)), k; for (k = 0; k < 30; k++) { coWeek(cA); coWeek(cB); }
      out.repeat = JSON.stringify(cA.coach) === JSON.stringify(cB.coach) && JSON.stringify(wdById(cA.world, a.i)) === JSON.stringify(wdById(cB.world, a.i));
      var s30 = wdById(cA.world, a.i).s, s00 = a.s, up = 0; Object.keys(s30).forEach(function (x) { up += s30[x] - s00[x]; }); out.grew = up;
      var cR = JSON.parse(JSON.stringify(c)); coPreset(cR, cR.coach.pairs[0], 'rest'); var eR; cR.coach.pairs[0].st = [{ e: 40, inj: 0, injN: 0 }, { e: 40, inj: 0, injN: 0 }]; coWeek(cR); eR = cR.coach.pairs[0].st[0].e; out.rest = eR > 40 && cR.coach.pairs[0].pk === 'rest';
      var cH = JSON.parse(JSON.stringify(c)), prH = cH.coach.pairs[0], B = coPairBudget(cH, prH); coHours(cH, prH, 'serve', 0.5); out.hours = prH.pk === '' && prH.tr.serve === trPreset('bal', B).serve + 0.5; coHours(cH, prH, 'nope', 1); out.budget = B;
      var vw = JSON.stringify(c); coPlanView(c, pr); out.viewPure = JSON.stringify(c) === vw;
      // the pair's matches
      out.noFn = coPlayFn(mk()) === null;
      var mkM = function () { var cc = JSON.parse(JSON.stringify(c)), WW = cc.world, me = cmTeamOf(WW, [a.i, b.i]), T = wdTeams(WW, wdLvl(wdById(WW, a.i), WW.y), WW.y).filter(function (t) { return t.id !== me.id && t.p[0].i !== a.i && t.p[1].i !== a.i && t.p[0].i !== b.i && t.p[1].i !== b.i; })[0];
        var wr0 = WW.r, dk0 = JSON.stringify(cc.dk), r1 = cc.coach.r, e0 = cc.coach.pairs[0].st[0].e, won = coMatch(cc, cc.coach.pairs[0], me, T, { key: 't-1', name: 'Test Open', tier: 'local' }, 'qf');
        return { cc: cc, won: won, clean: WW.r === wr0 && JSON.stringify(cc.dk) === dk0 && cc.coach.r === r1, e0: e0 }; };
      RT.seed(3); var m1 = mkM(); RT.seed(99); rnd(); var m2 = mkM(), pm = m1.cc.coach.pairs[0], m0 = pm.ms[0];
      out.mRepeat = JSON.stringify(m1.cc.coach) === JSON.stringify(m2.cc.coach) && JSON.stringify(wdById(m1.cc.world, a.i)) === JSON.stringify(wdById(m2.cc.world, a.i));
      out.mClean = m1.clean; out.mRec = pm.ms.length === 1 && (pm.w || 0) + (pm.l || 0) === 1 && (m0.res === 'W') === m1.won && /^[0-9]+-[0-9]+, [0-9]+-[0-9]+/.test(m0.sets) && pm.st[0].e === Math.max(0, m1.e0 - 7); out.mSets = m0.res + ' ' + m0.sets;
      var xs = function (cc) { var q = wdById(cc.world, a.i), n = 0; Object.keys(q.xp).forEach(function (k) { n += q.xp[k]; }); Object.keys(q.s).forEach(function (k) { n += q.s[k] * 1000; }); return n; }; out.mXp = xs(m1.cc) > xs(c);
      // through the world's own events for the rest of the season: the same world dice with or without the coach's matches
      var Gm = coGroup(mk(), wdDiv(W.y - a.by)), med = Gm[Math.floor(Gm.length / 2)].o, cP = JSON.parse(JSON.stringify(c)), cQ, wN; [a.i, b.i].forEach(function (id) { wdById(cP.world, id).o = med; }); cQ = JSON.parse(JSON.stringify(cP)); [cP, cQ].forEach(function (cc, qi) { for (wN = cc.week; wN <= 52; wN++) wdWeek(cc.world, cc.year, wN, null, null, qi ? null : coPlayFn(cc)); wdSeason(cc.world, cc.year + 1); cc.year++; for (wN = 1; wN <= 52; wN++) wdWeek(cc.world, cc.year, wN, null, null, qi ? null : coPlayFn(cc)); });
      out.wMs = (cP.coach.pairs[0].ms || []).length; out.wDice = cP.world.r === cQ.world.r; out.wOthers = !(cQ.coach.pairs[0].ms || []).length;
      out.capFix = (function () { var cc = JSON.parse(JSON.stringify(c)), q = wdById(cc.world, a.i); delete q.bd.cap; coWeek(cc); return !!wdById(cc.world, a.i).bd.cap; })();
      coEnd(c, pr, 'split'); var back = [a, b].map(function (p) { var q = JSON.parse(JSON.stringify(p)); delete q.k; delete q.m; return q; }), was = JSON.parse(snap).map(function (q) { delete q.k; delete q.m; return q; });
      out.endThin = JSON.stringify(back) === JSON.stringify(was); out.hist = c.coach.hist.length === 1 && c.coach.hist[0].why === 'split' && c.coach.pairs.length === 0;
      return out; })())`));
    check(R.noSeatSame, 'the week\'s hook does nothing without a seat');
    check(R.again, 'a coach\'s career has one seat');
    check(R.n > 20 && R.oTop < 0.3 && R.oLast > 0.8, 'the best of ' + R.n + ' in an age group is hard to win over (' + R.oTop.toFixed(2) + '), the lowest easy (' + R.oLast.toFixed(2) + ')');
    check(R.oTopRep > R.oTop, 'reputation raises the odds (' + R.oTopRep.toFixed(2) + ')');
    check(R.askedTwice, 'one answer per player per season');
    check(R.lastYes, 'the last one left to ask always says yes');
    check(R.pairDice, 'making the pair uses one roll of the seat\'s own dice and none of the career\'s or the world\'s');
    check(R.oneAtATime, 'the first rung is one pair: nobody else can be asked while it lasts');
    check(R.weekKeeps && R.weekEnds, 'the week\'s hook touches only the pair and the seat (not the rest of the world) and ends a pair the world has parted');
    check(R.trained, 'a week trains the pair: a plan (Balanced to start), energy moves, a line for last week, one roll of the seat\'s dice');
    check(R.repeat && R.grew > 0, 'thirty weeks of training repeat exactly and the players improve (+' + R.grew + ' skill points for one of them)');
    check(R.rest, 'a Rest week refills energy');
    check(R.hours && R.viewPure, 'hours move by the half hour (budget ' + R.budget + ' a week) and looking at the plan never changes the save');
    check(R.noFn && R.mClean && R.mRec && R.mXp, 'a match of the pair\'s is played by the engine (' + R.mSets + '): it goes on their record, costs energy, teaches them, and moves no dice of the world or the seat');
    check(R.mRepeat, 'the same match plays the same way whatever the page\'s own dice are doing');
    check(R.wMs > 0 && R.wDice && R.wOthers, 'in their age group\'s events the pair\'s matches are theirs (' + R.wMs + ' kept from this season and the next) and the world\'s dice are the same with or without them');
    check(R.capFix, 'a pair made before the matches gets its athletic ceilings at its next week');
    check(R.endThin && R.hist, 'a pair that ends: both are the same plain world players as before, and the seat keeps a line of history');

    // the calendar: two seasons, twice, from one seed
    const yr = JSON.parse(await ev(page, `JSON.stringify((function () {
      var run = function () { var c = coNew('T', 21), G = coGroup(c, '14U'), a = G[Math.floor(G.length / 2)], b = G.filter(function (p) { return p.by === a.by && p !== a; })[2]; c.coach.yes = [a.i, b.i]; coPair(c);
        var y0 = c.year, n = 0, r; while (c.year < y0 + 2 && n++ < 120) r = coStepWeek(c); return c; };
      RT.seed(5); var c1 = run(), j1 = JSON.stringify(c1); RT.seed(77); rnd(); var c2 = run(), same = JSON.stringify(c2) === j1;
      var c = c2, pr = c.coach.pairs[0] || {}, ps = c.coach.pairs.length ? coPlayers(c, pr) : null; save(true);
      return { same: same, y: c.year - CM_Y0, wk: c.week, wy: c.world.y - c.year, ms: (pr.ms || []).length, rec: (pr.w || 0) + '-' + (pr.l || 0), lw: !!pr.lw, pair: !!ps, full: !!ps && !!ps[0].s && !!ps[1].s, lv: ps ? [wdLvl(ps[0], c.world.y), wdLvl(ps[1], c.world.y)] : [], cm: !!C.cm, kb: Math.round(JSON.stringify(c).length / 1024) }; })())`));
    check(yr.y === 2 && yr.wk === 1 && yr.wy === 0, 'two seasons pass week by week and the world\'s year follows the calendar');
    check(yr.same, 'the same seed and choices give the same two seasons, whatever the page\'s own dice do');
    check(yr.ms > 0 && yr.lw, 'over those seasons the pair trains every week and plays its own matches (' + yr.rec + ')');
    check(yr.pair && yr.full && yr.lv[0] === yr.lv[1], 'the pair is still together two seasons on, in one age group (' + yr.lv[0] + ')');
    check(!yr.cm && yr.kb < 900, 'no Lily career was made, and the coach\'s career stays small (' + yr.kb + ' KB)');
    if (process.env.WRITE_FIXTURE) fs.writeFileSync(path.join(__dirname, 'fixtures', 'v131-coach-inbox.json'), await page.evaluate(() => localStorage.getItem('eli-career')));
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    await ctx.close();

    // a coach seat saved inside a Lily career by the Dec 13 builds
    const O = await open(browser, { viewport: { width: 1366, height: 860 } }, OLDSEAT);
    const old = JSON.parse(await ev(O.page, "JSON.stringify((function () { var c = C.cm, W = c.world, home = ptHome(c); return { seat: !!c.coach, co: !!C.co, marked: W.P.filter(function (p) { return p.co; }).length, full: W.P.filter(function (p) { return p.s && p !== home; }).length, age: c.age }; })())"));
    check(!old.seat && !old.co && old.marked === 0 && old.full === 0 && old.age >= 12, 'an older save with a coach seat inside Lily\'s career loads: the seat is ended, the pair are plain world players again, Lily\'s career is kept');
    check(!O.errs.length, 'no page errors ' + O.errs.slice(0, 2).join(' | '));
    await O.ctx.close();

    // a coach's save from before the inbox (the Dec 14 morning build)
    const N = await open(browser, { viewport: { width: 1366, height: 860 } }, NONEWS);
    await ev(N.page, "if (!$('menu').hidden) mmClose(); setTab('co'); 1"); await N.page.waitForTimeout(300);
    const nn = JSON.parse(await ev(N.page, "JSON.stringify({ co: !!(C.co && coHas(C.co)), pair: C.co.coach.pairs.length, news: C.co.news ? C.co.news.length : -1 })"));
    check(nn.co && nn.pair === 1 && nn.news === -1 && await N.page.locator('#coHud .bbar').count() === 1 && /Nothing yet/.test(await N.page.locator('#coInbox').innerText()), 'an older coach save loads into the new screen with an empty inbox, and nothing is added to it by looking');
    await ev(N.page, "coStepWeek(C.co); coStepWeek(C.co); save(true); renderCO(); 1");
    check(await ev(N.page, 'C.co.news && C.co.news.length > 0 ? 1 : 0') === 1 || await ev(N.page, 'C.co.coach.pairs[0].lw && !C.co.coach.pairs[0].lw.ups[0].length && !C.co.coach.pairs[0].lw.ups[1].length ? 1 : 0') === 1, 'its inbox starts filling as the weeks go on');
    check(!N.errs.length, 'no page errors ' + N.errs.slice(0, 2).join(' | '));
    await N.ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach: ok');
  process.exit(fails.length ? 1 : 0);
})();
