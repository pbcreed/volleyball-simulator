// The coach seat (docs/coach-mode.md, Stage 2): src/36a-coach.js (rules) and src/36b-coach-screen.js (the Coach tab).
//  1. A career without a coach seat: the Coach tab opens and changes nothing in the save.
//  2. Starting a seat and asking players through the screen makes a pair: two players of one age group born the same
//     year, both full players (sheet, ceilings, body), marked as the coach's, paired with each other in the world.
//  3. Kept after a reload, on computer and phone, and both layouts get the same answers and the same pair (the seat's own dice).
//  4. The seat touches nothing of Lily's: her career outside c.coach and the world's players is byte-for-byte the same,
//     and neither her career dice nor the world's dice moved.
//  5. Rules: better players are harder to win over, reputation helps, one answer a season, the last one left always says
//     yes, Lily's own age group and everyone tied to her story are left out.
//  6. A pair ends cleanly: both are plain world players again and the seat keeps a line of history; the week's hook ends
//     a pair the world has parted and does nothing in a career without a seat.
//  7. A season with a pair: Lily's career plays on for a year with no errors and the pair is still together, one age group.
// Run: node tests/coach.js   (about 15 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve, DRIVE } = require('./lib-career');
const PORT = 8807, GAME = path.join(__dirname, '..', 'game', 'index.html');
const SAVE = fs.readFileSync(path.join(__dirname, 'fixtures', 'v124-lily-drill.json'), 'utf8');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const ev = (page, code) => page.evaluate((a) => window.RT.ev(a), code);

async function open(browser, ctxOpt, save) {
  const ctx = await browser.newContext(ctxOpt);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.evaluate((s) => { localStorage.setItem('volley-guide', '1'); if (s) localStorage.setItem('eli-career', s); localStorage.setItem('eli-cm-tab', 'home'); }, save || '');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  return { ctx, page, errs };
}
const toCareer = async (page) => {
  await page.click('.mmList [data-mm="cm"]'); await page.waitForTimeout(400);
  for (let i = 0; i < 4; i++) { await page.evaluate(() => { const x = document.querySelector('#cmStory [data-act=recapok],#cmStory [data-act=storyok],#cmStory [data-act=choice]'); if (x && x.offsetParent) x.click(); }); await page.waitForTimeout(120); }
};
const stored = (page) => page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('eli-career')).cm));
// Lily's side of a career save: everything but the coach seat and the world's player list
const lilySide = (cmJson) => { const c = JSON.parse(cmJson); delete c.coach; const w = c.world; if (w) { delete w.P; } return JSON.stringify(c); };

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const pairs = {};
    for (const lay of [{ name: 'computer', o: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', o: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const { ctx, page, errs } = await open(browser, lay.o, SAVE), L = lay.name + ': ';
      await toCareer(page);
      await ev(page, 'save(true)'); const s0 = await stored(page);
      const tab = page.locator('#cmNav [data-act=tab][data-v=coach]');
      check(await tab.count() === 1, L + 'the Coach tab is in the career\'s tab bar');
      await tab.click(); await page.waitForTimeout(250);
      check(await page.locator('#coName').count() === 1 && await page.locator('[data-co=start]').count() === 1, L + 'without a seat it offers a name and Start coaching');
      await ev(page, 'save(true)');
      check(await stored(page) === s0, L + 'opening the Coach tab changes nothing in the save');
      await page.fill('#coName', '  Coach   T  '); await page.click('[data-co=start]'); await page.waitForTimeout(250);
      check(await ev(page, 'C.cm.coach.n') === 'Coach T' && await ev(page, 'C.cm.coach.pairs.length') === 0, L + 'Start coaching makes the seat with a tidy name and no pair');
      const lilyDiv = await ev(page, 'cmDiv(C.cm.week >= CM_BDAY ? C.cm.age : C.cm.age + 1)');
      const chips = await page.locator('[data-co=div]').allTextContents();
      check(chips.length === 3 && chips.indexOf(lilyDiv) < 0, L + 'three age groups to look in, not Lily\'s own (' + lilyDiv + '): ' + chips.join(' '));
      // ask from the bottom of the list (the likeliest yes) until a pair forms
      let asks = 0, answers = [];
      while (asks < 60 && !(await page.locator('.copair').count())) {
        const btn = page.locator('[data-co=ask]:not([disabled])'); const n = await btn.count(); if (!n) break;
        await btn.nth(n - 1).click(); await page.waitForTimeout(60); asks++;
        answers.push(await ev(page, 'C.cm.coach.last ? C.cm.coach.last.id + ":" + C.cm.coach.last.yes : ""'));
      }
      check(await page.locator('.copair .coP').count() === 2, L + 'asking makes a pair after ' + asks + ' asks');
      const pr = JSON.parse(await ev(page, 'JSON.stringify((function () { var c = C.cm, ps = coPlayers(c, c.coach.pairs[0]); return ps.map(function (p) { return { i: p.i, by: p.by, m: p.m, s: p.s, cp: p.cp, xp: p.xp, bd: !!p.bd, co: p.co, k: p.k, st: p.st, o: p.o, ovr: cmOvr(p.s) }; }); })())'));
      check(pr[0].by === pr[1].by && pr[0].st === 'y' && pr[1].st === 'y', L + 'both are juniors born the same year');
      check(pr.every((p) => p.s && p.cp && p.xp && p.bd && p.co === 1 && p.k === 1), L + 'both are full players (sheet, ceilings, body) marked as the coach\'s');
      check(pr[0].m === pr[1].i && pr[1].m === pr[0].i, L + 'they are each other\'s partner in the world');
      check(pr.every((p) => Math.abs(p.ovr - p.o) <= 0.75), L + 'each sheet averages her world rating');
      const s1 = await stored(page);
      check(lilySide(s1) === lilySide(s0), L + 'Lily\'s career outside the seat and the world\'s players is unchanged (her dice and the world\'s dice did not move)');
      const P0 = JSON.parse(s0).world.P, P1 = JSON.parse(s1).world.P, mine = { [pr[0].i]: 1, [pr[1].i]: 1 };
      const strip = (p) => { const q = Object.assign({}, p); delete q.m; return JSON.stringify(q); };
      check(P0.length === P1.length && P1.every((p, i) => mine[p.i] || strip(p) === strip(P0[i])), L + 'no other world player changed, apart from who partners whom');
      await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      await toCareer(page); await page.locator('#cmNav [data-act=tab][data-v=coach]').click(); await page.waitForTimeout(250);
      await ev(page, 'save(true)');
      check(await stored(page) === s1 && await page.locator('.copair .coP').count() === 2, L + 'the seat and the pair are the same after a reload');
      pairs[lay.name] = JSON.stringify({ answers, pr, co: JSON.parse(s1).coach });
      // the training week panel
      const pair0 = async () => JSON.parse(await stored(page)).coach.pairs[0];
      check(await page.locator('[data-co=pre]').count() === 5 && await page.locator('[data-co=hr]').count() === 24 && (await pair0()).pk === 'bal', L + 'the Training week panel has five presets and a - and + for each of the 12 kinds of hours, on Balanced');
      await page.locator('[data-co=pre][data-v=athl]').click(); await page.waitForTimeout(150);
      const pA = await pair0(); check(pA.pk === 'athl' && pA.tr.str > 1, L + 'a preset button sets the pair\'s plan');
      await page.locator('[data-co=hr][data-k=serve][data-d="0.5"]').click(); await page.waitForTimeout(150);
      const pH = await pair0(); check(pH.pk === '' && pH.tr.serve === pA.tr.serve + 0.5, L + 'a + adds half an hour and the plan is then hand-set');
      await page.locator('[data-co=pre][data-v=bal]').click(); await page.waitForTimeout(150);
      check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), L + 'the Coach tab fits the screen');
      if (lay.name === 'computer' && process.env.WRITE_FIXTURE) { await ev(page, 'coWeek(C.cm); save(true)'); }
      if (lay.name === 'computer' && process.env.WRITE_FIXTURE) fs.writeFileSync(path.join(__dirname, 'fixtures', 'v126-lily-coach-week.json'), await page.evaluate(() => localStorage.getItem('eli-career')));
      check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
    check(pairs.computer === pairs.phone, 'computer and phone get the same answers and the same pair from the same save');

    // rules, on copies of the fixture's career
    const { ctx, page, errs } = await open(browser, { viewport: { width: 1366, height: 860 } }, SAVE);
    await toCareer(page);
    const R = JSON.parse(await ev(page, `JSON.stringify((function () {
      var out = {}, mk = function () { var c = JSON.parse(JSON.stringify(C.cm)); delete c.coach; return c; };
      var c = mk(), W = c.world; out.noSeat = JSON.stringify(c); coWeek(c); out.noSeatSame = JSON.stringify(c) === out.noSeat; delete out.noSeat;
      coStart(c, 'T'); out.again = coStart(c, 'U') === null;
      var G = coGroup(c, '16U'); out.n = G.length;
      out.oTop = coAskOdds(c, G[0]); out.oLast = coAskOdds(c, G[G.length - 1]); c.coach.rep = 50; out.oTopRep = coAskOdds(c, G[0]); c.coach.rep = 0;
      var lilyDiv = cmDiv(c.week >= CM_BDAY ? c.age : c.age + 1);
      out.divs = coDivs(lilyDiv).indexOf(lilyDiv) < 0 && coDivs(lilyDiv).length === 3;
      out.tied = W.P.filter(function (p) { return p.m === 'L' || p.rv || p.k; }).every(function (p) { return !coFree(p); });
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
      coEnd(c, pr, 'split'); var back = [a, b].map(function (p) { var q = JSON.parse(JSON.stringify(p)); delete q.k; delete q.m; return q; }), was = JSON.parse(snap).map(function (q) { delete q.k; delete q.m; return q; });
      out.endThin = JSON.stringify(back) === JSON.stringify(was); out.hist = c.coach.hist.length === 1 && c.coach.hist[0].why === 'split' && c.coach.pairs.length === 0;
      return out; })())`));
    check(R.noSeatSame, 'the week\'s hook does nothing in a career without a seat');
    check(R.again, 'a career has one coach seat');
    check(R.n > 20 && R.oTop < 0.3 && R.oLast > 0.8, 'the best of ' + R.n + ' in an age group is hard to win over (' + R.oTop.toFixed(2) + '), the lowest easy (' + R.oLast.toFixed(2) + ')');
    check(R.oTopRep > R.oTop, 'reputation raises the odds (' + R.oTopRep.toFixed(2) + ')');
    check(R.divs && R.tied, 'Lily\'s age group, her partner, her rivals and everyone kept for her story are left out');
    check(R.askedTwice, 'one answer per player per season');
    check(R.lastYes, 'the last one left to ask always says yes');
    check(R.pairDice, 'making the pair uses one roll of the seat\'s own dice and none of the career\'s or the world\'s');
    check(R.oneAtATime, 'the first rung is one pair: nobody else can be asked while it lasts');
    check(R.weekKeeps && R.weekEnds, 'the week\'s hook touches only the pair and the seat (not Lily, the rest of the world or the career\'s dice) and ends a pair the world has parted');
    check(R.trained, 'a week trains the pair: a plan (Balanced to start), energy moves, a line for last week, one roll of the seat\'s dice');
    check(R.repeat && R.grew > 0, 'thirty weeks of training repeat exactly and the players improve (+' + R.grew + ' skill points for one of them)');
    check(R.rest, 'a Rest week refills energy');
    check(R.hours && R.viewPure, 'hours move by the half hour (budget ' + R.budget + ' a week) and looking at the plan never changes the save');
    check(R.endThin && R.hist, 'a pair that ends: both are the same plain world players as before, and the seat keeps a line of history');

    // a season with a pair
    const yr = JSON.parse(await ev(page, `JSON.stringify((function () { RT.seed(21); mmClose(); setTab('cm'); cmStart('allround');
      var c = C.cm; coStart(c, 'T'); var G = coGroup(c, '16U'), a = G[G.length - 1], b = G.filter(function (p) { return p.by === a.by && p !== a; }).pop(); c.coach.yes = [a.i, b.i]; coPair(c);
      var d = (${DRIVE})(14, 20000), ps = c.coach.pairs.length ? coPlayers(c, c.coach.pairs[0]) : null;
      return { age: c.age, stuck: d.log, pair: !!ps, full: !!ps && !!ps[0].s && !!ps[1].s, lv: ps ? [wdLvl(ps[0], c.world.y), wdLvl(ps[1], c.world.y)] : [], hist: c.coach.hist.length }; })())`));
    check(yr.age >= 14 && !yr.stuck.length, 'Lily\'s career plays on to 14 with a coach seat');
    check(yr.pair && yr.full && yr.lv[0] === yr.lv[1], 'the pair is still together two seasons on, in one age group (' + yr.lv[0] + ')');
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach: ok');
  process.exit(fails.length ? 1 : 0);
})();
