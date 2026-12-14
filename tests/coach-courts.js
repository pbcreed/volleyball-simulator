// Coach Mode, overhaul Stage 4: several pairs and the match day center (docs/coach-mode.md, "Stage 4 as built").
//  1. The coach's week is shared: one pair gets all of him, several split him evenly, a pair in focus gets the
//     larger share; Scouting is never shared; three pairs at most.
//  2. Every match that can be played now is a court, at most one a pair. Looking changes nothing. A result on one
//     court never changes the match on another, and the order the courts finish in does not change the day.
//  3. Two of the coach's own pairs meeting is one match, counted for both.
//  4. What the coach changed in a watched match is kept with the day, so the court reopened is the same match.
//  5. The screen: a court a match on Home, Play the courts moves them in step, a reload keeps where each court was,
//     Watch opens one from its rally while the others play on rally for rally, All courts steps back, another
//     court can be watched instead, and however the day was shown it ends as the day Skip gives.
//  6. Squad, Train and Office with three pairs: the pair picker and "Your time".
//  7. Older saves: one pair is coached exactly as before, and a match day begun before Stage 4 is finished.
// Computer and phone, from one seed.
// Run: node tests/coach-courts.js   (about 40 s). WRITE_FIXTURE=1 writes tests/fixtures/v134-coach-courts.json.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8816, GAME = path.join(__dirname, '..', 'game', 'index.html');
const OLD = fs.readFileSync(path.join(__dirname, 'fixtures', 'v133-coach-recruiting.json'), 'utf8');
const OLDDAY = fs.readFileSync(path.join(__dirname, 'fixtures', 'v130-coach-match-day.json'), 'utf8');
const FIX = path.join(__dirname, 'fixtures', 'v134-coach-courts.json');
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
const press = async (page, sel) => { await page.evaluate((s) => document.querySelector(s).click(), sel); await page.waitForTimeout(150); };
// game-side helpers: a seeded coach with three pairs (two in 14U, one in 16U), and the days on to the first day with two courts
const MK = "var mk = function (c, div, n) { var G = coPool(c, div), a = G[n], b = G.filter(function (p) { return p.by === a.by && p !== a && coFree(p); })[n + 1]; return coPair(c, a.i, b.i); };";
const SEAT = "(function () { " + MK + " cokSet(false); var c = coNew('Coach T', 21, { bg: 'teacher', at: { tec: 7, phy: 6, tac: 8, mot: 14, sco: 7 }, ls: 4242 }); mk(c, '14U', 10); mk(c, '14U', 20); mk(c, '16U', 12); coFocusSet(c, coPrKey(c.coach.pairs[1])); c.coach.stop = 1; coSel = ''; return c; })()";
const TODAY = "(function (c) { var n = 0; while (n++ < 900 && coRound(c).length < 2) { if (coWaits(c)) coSkipAll(c); coStepDay(c); } return coRound(c).length; })";
const HASH = "var hash = function (M) { return hashN(JSON.stringify(M.rallies.map(function (r) { return [r.set, r.score, r.win, r.to, r.text]; }))); };";
const DAY = "(function () { var c = C.co, md = c.coach.md || {}, R = coRound(c); return { keys: R.map(function (w) { return w.S.key; }), live: R.map(function (w) { return coCourtK(c, w.S.key); }), n: R.map(function (w) { return LIVE.M[w.S.key] ? LIVE.M[w.S.key].rallies.length : -1; }), on: LIVE.on, busy: !!coBusy, foc: LIVE.foc, last: LIVE.last, ri: play ? play.ri : -1, at: play ? play.coAt || 0 : -1, done: !!md.done, ans: Object.keys(md.ans || {}).length, arena: !$('arena').hidden, wk: c.week, pairs: JSON.stringify(c.coach.pairs), world: hashN(JSON.stringify(c.world)), recs: c.coach.pairs.map(function (pr) { return (pr.w || 0) + '-' + (pr.l || 0); }).join(' ') }; })()";

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    // 1 to 4. the rules, on a seeded coach's career
    const R0 = await open(browser, { viewport: { width: 1366, height: 860 } }, '');
    await ev(R0.page, "mmClose(); setTab('co'); 1");
    const R = await evJ(R0.page, `(function () {
      var R = {}; ${MK} ${HASH}
      var cp = function (x) { return JSON.parse(JSON.stringify(x)); }, on = function (cc, f) { var c0 = C.co; C.co = cc; try { return f(cc); } finally { C.co = c0; } };
      var mkCoach = function () { cokSet(false); return coNew('Coach T', 21, { bg: 'teacher', at: { tec: 7, phy: 6, tac: 8, mot: 14, sco: 7 }, ls: 4242 }); };
      // 1. the coach's week
      var c = mkCoach(), p1 = mk(c, '14U', 10), base = coAt(c);
      R.one = coShare(c, p1) === 1 && JSON.stringify(coAt(c, p1)) === JSON.stringify(base);
      var p2 = mk(c, '14U', 20), a2 = coAt(c, p1);
      R.two = [coShare(c, p1), coShare(c, p2)]; R.mot2 = a2.mot; R.sco2 = a2.sco; R.tec2 = a2.tec; R.phy2 = a2.phy;
      var G = coPool(c, '18U'), x = G[5], y = G.filter(function (p) { return p.by === x.by && p !== x && coFree(p); })[2];
      c.coach.yes = [x.i, y.i]; R.can3 = coCanPair(c, x.i, y.i); c.coach.yes = [];
      var p3 = mk(c, '16U', 12);
      R.three = c.coach.pairs.map(function (pr) { return coShare(c, pr); });
      R.set = coFocusSet(c, coPrKey(p2)); R.foc = c.coach.pairs.map(function (pr) { return coShare(c, pr); }); R.motF = [coAt(c, p1).mot, coAt(c, p2).mot];
      R.trainF = coTrainMul(c, coPlayers(c, p2)[0], p2.st[0], p2) > coTrainMul(c, coPlayers(c, p2)[0], p2.st[0], p1);
      coFocusSet(c, 'no:pair'); R.unknown = !c.coach.focus && coShare(c, p1) === 1 / 3;
      c.coach.yes = [x.i, y.i]; R.cap = R.can3 && CO_PAIRS === 3 && !coCanPair(c, x.i, y.i) && coPairUp(c, x.i, y.i) === null; c.coach.yes = [];
      coFocusSet(c, coPrKey(p2));
      // 2. the round
      c.coach.stop = 1; R.courts = ${TODAY}(c);
      var j0 = JSON.stringify(c); coPM = { c: null, k: '', v: null }; var Rd = coRound(c), again = coRound(c);
      R.pure = JSON.stringify(c) === j0 && again === Rd;
      var prs = []; Rd.forEach(function (w) { prs.push(coPrKey(w.pr)); if (w.pr2) prs.push(coPrKey(w.pr2)); });
      R.onePer = prs.length === prs.filter(function (k, i) { return prs.indexOf(k) === i; }).length; R.keys = Rd.map(function (w) { return w.S.key; });
      R.held = coDayHeld(c) && coFocusSet(c, '') === false && !!coFocus(c);
      c.coach.yes = [x.i, y.i]; c.coach.pairs.pop(); R.heldPair = coRound(c).length > 0 && !coCanPair(c, x.i, y.i); c.coach.pairs.push(p3); c.coach.yes = [];
      var h1 = hash(coMatchSim(Rd[1].S)), wr = c.world.r;
      var c1 = cp(c); on(c1, function (cc) { coAnswer(cc, null, coRound(cc)[0]); var w = coRound(cc).filter(function (z) { return z.S.key === R.keys[1]; })[0];
        R.other = !!w && hash(coMatchSim(w.S)) === h1 && (coMd(cc).done || cc.world.r === wr); });
      var day = function (pick) { var cc = cp(c); return on(cc, function () { var n = 0, Q; while ((Q = coRound(cc)).length && n++ < 40) coAnswer(cc, null, Q[pick(Q)]); return { pairs: JSON.stringify(cc.coach.pairs), world: hashN(JSON.stringify(cc.world)), done: !!(coMd(cc) && coMd(cc).done), n: n }; }); };
      var A = day(function () { return 0; }), B = day(function (Q) { return Q.length - 1; });
      R.order = A.done && B.done && A.pairs === B.pairs && A.world === B.world; R.matches = A.n;
      var c2 = cp(c); on(c2, function (cc) { coSkipAll(cc); R.skipAll = JSON.stringify(cc.coach.pairs) === A.pairs && hashN(JSON.stringify(cc.world)) === A.world;
        var cnt = function () { return JSON.stringify(cc.coach.pairs.map(function (pr) { return coPlayers(cc, pr).map(function (p) { return p.res.length; }); })); }, res = cnt(), r = coStepWeek(cc);
        R.moves = r !== 'need' && cc.week !== c.week; R.once = cnt() === res; });
      // 3. two of his own pairs meet
      var c3 = cp(c); on(c3, function (cc) {
        var q1 = cc.coach.pairs[0], q2 = cc.coach.pairs[1], team = function (pr) { var ps = coPlayers(cc, pr); return { id: ps[0].i + '-' + ps[1].i, p: ps, o: (ps[0].o + ps[1].o) / 2 }; };
        var e = wdEvents(cc.year, cc.week)[0], n0 = [(q1.ms || []).length, (q2.ms || []).length, cc.news.length], rec = [q1.w || 0, q1.l || 0, q2.w || 0, q2.l || 0];
        var won = coPlayFn(cc)(team(q1), team(q2), e, 'semi'), m1 = q1.ms[q1.ms.length - 1], m2 = q2.ms[q2.ms.length - 1], flip = m1.sets.split(', ').map(function (s) { return s.split('-').reverse().join('-'); }).join(', ');
        R.derby = (m1.res === 'W') === won && m1.res !== m2.res && m2.sets === flip && q1.ms.length + q2.ms.length === Math.min(CO_MS, n0[0] + 1) + Math.min(CO_MS, n0[1] + 1) && (q1.w || 0) + (q1.l || 0) === rec[0] + rec[1] + 1 && (q2.w || 0) + (q2.l || 0) === rec[2] + rec[3] + 1 && (q1.w || 0) - rec[0] + (q2.w || 0) - rec[2] === 1 && cc.news.length >= n0[2];
        var s1 = coPlayers(cc, q1), s2 = coPlayers(cc, q2); R.derbyNames = m1.opp === cmSurname(s2[0]) + ' / ' + cmSurname(s2[1]) && m2.opp === cmSurname(s1[0]) + ' / ' + cmSurname(s1[1]); R.derbyTxt = m1.res + ' ' + m1.sets + ' / ' + m2.res + ' ' + m2.sets; });
      // 4. what the coach changed in a court's match is kept with the day
      var c4 = cp(c); on(c4, function (cc) {
        var w = coRound(cc)[0], S = w.S, M0 = coCourtSim(cc, S), P = cp(S.plan), k = Math.min(8, M0.rallies.length - 2); P.serve = P.serve === 'tough' ? 'safe' : 'tough';
        var want = coMatchSim(S); matchResim(want, k, 'timeout', cp(P), 2, S.len);
        coCourtAct(cc, S.key, k, 'timeout', P); coCourtSet(cc, S.key, k + 3);
        var c5 = cp(cc); on(c5, function (dd) { var w5 = coRound(dd)[0], M5 = coCourtSim(dd, w5.S);
          R.acts = w5.S.key === S.key && hash(M5) === hash(want) && hash({ rallies: M5.rallies.slice(0, k) }) === hash({ rallies: M0.rallies.slice(0, k) }) && coCourtK(dd, S.key) === k + 3 && coCourtPlan(dd, w5.S).serve === P.serve && w5.S.plan.serve !== P.serve;
          coAnswer(dd, M5, w5); var md = coMd(dd); R.actsGone = !(md.live && md.live[S.key] != null) && !(md.acts && md.acts[S.key]); });
      });
      C.co = null; return R;
    })()`);
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    check(R.one, 'one pair gets all of the coach: his sheet as it is');
    check(near(R.two[0], 0.5) && near(R.two[1], 0.5) && near(R.mot2, 10) && R.sco2 === 7 && near(R.tec2, 6.5) && R.phy2 === 6, 'two pairs split him evenly: Motivation 14 reaches each as ' + R.mot2 + ', an ordinary 6 stays 6, and Scouting is not shared');
    check(R.three.every((x) => near(x, 1 / 3)) && R.set === true && near(R.foc[1], 0.6) && near(R.foc[0], 0.2) && near(R.foc[2], 0.2) && R.motF[1] > R.motF[0] && R.trainF, 'three pairs get a third each; a pair in focus gets 60% and the others 20% each, and trains better for it');
    check(R.unknown && R.cap, 'a focus on a pair he no longer has is an even split, and a fourth pair cannot be made');
    check(R.courts >= 2 && R.pure && R.onePer, 'every match that can be played now is a court, at most one a pair, and looking changes nothing (' + R.courts + ' courts)');
    check(R.held && R.heldPair, 'while a match waits the shares stay as they are and no new pair is made');
    check(R.other, 'a result on one court leaves the match on the other court and the world\'s dice alone');
    check(R.order && R.skipAll && R.matches >= 2, 'the day is the same day whichever court finishes first (' + R.matches + ' matches), and it is the day Skip gives');
    check(R.once && R.moves, 'when their day is done the calendar moves on and the week\'s end plays nothing again');
    check(R.derby && R.derbyNames, 'two of his own pairs meeting is one match, a win for one and the same sets as a loss for the other (' + R.derbyTxt + ')');
    check(R.acts && R.actsGone, 'what the coach changed in a court\'s match is kept with the day: reopened it is the same match from the same rally, and it is cleared with the result');
    check(!R0.errs.length, 'no page errors in the rules ' + R0.errs.slice(0, 2).join(' | '));
    await R0.ctx.close();

    // 5 and 6. the screens
    const seen = {};
    for (const lay of [{ name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const L = lay.name + ': ', T = await open(browser, lay.ctx, ''), page = T.page;
      await ev(page, "mmClose(); setTab('co'); RT.seed(3); 1");
      const n = await ev(page, "(function () { var c = " + SEAT + "; var n = " + TODAY + "(c); COK.sp = 3; coTab = 'home'; save(true); renderCO(); return n; })()");
      await page.waitForTimeout(150);
      const d0 = await evJ(page, DAY);
      // the day Skip gives, on a copy
      const twin = await evJ(page, "(function () { var c0 = C.co, cc = JSON.parse(JSON.stringify(c0)); C.co = cc; try { coSkipAll(cc); return { pairs: JSON.stringify(cc.coach.pairs), world: hashN(JSON.stringify(cc.world)) }; } finally { C.co = c0; } })()");
      check(n >= 2 && await page.locator('#coCenter .coct').count() === n && await page.locator('#coCenter .coct [data-co=watch]').count() === n && await page.locator('#coCenter .coct [data-co=skip]').count() === n && await page.locator('#coCenter [data-co=live]').count() === 1 && await page.locator('#coCenter [data-co=skipall]').count() === 1, L + 'Home shows a court for each match that can be played, with Watch and Skip on each, Play the courts and Skip the day (' + n + ' courts)');
      check(await page.locator('[data-co=selpair]').count() === 3 && await page.locator('#coScreen [data-co=stop]').count() === 1 && await fits(page), L + 'the pair picker shows three pairs, the match day switch is on Home, and it fits');
      await goTab(page, 'train');
      check(await page.locator('[data-co=focus]').count() === 4 && await page.locator('[data-co=focus][disabled]').count() === 4, L + 'Your time cannot be changed while a match waits');
      await goTab(page, 'home');

      // Play the courts: every court one rally at a time, together
      await page.locator('#coCenter [data-co=live]').click();
      await page.waitForFunction(() => window.RT.ev("(function () { var m = C.co.coach.md; return m && m.live && Object.keys(m.live).length >= 2 && Object.keys(m.live).every(function (k) { return m.live[k] >= 5; }) ? 1 : 0; })()") === 1, null, { timeout: 12000, polling: 100 });
      const liveOn = await page.locator('#coCenter .coct.live').count();
      await page.locator('#coCenter [data-co=live]').click(); await page.waitForTimeout(150);
      const d1 = await evJ(page, DAY);
      check(liveOn === n && !d1.on && d1.live.every((k) => k === d1.live[0]) && d1.live[0] >= 5 && d1.pairs === d0.pairs && d1.world === d0.world, L + 'Play the courts moves every court one rally at a time, together (' + d1.live.join(', ') + ' rallies), and pausing holds them');
      const scores = await page.locator('#coCenter .cocts b').allTextContents();
      if (lay.name === 'computer' && process.env.WRITE_FIXTURE) fs.writeFileSync(FIX, await page.evaluate(() => localStorage.getItem('eli-career')));

      // a reload keeps where each court was
      await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      await ev(page, "if (!$('menu').hidden) mmClose(); setTab('co'); cokSet(false); COK.sp = 3; coTab = 'home'; renderCO(); 1"); await page.waitForTimeout(150);
      const d2 = await evJ(page, DAY);
      check(JSON.stringify(d2.keys) === JSON.stringify(d1.keys) && JSON.stringify(d2.live) === JSON.stringify(d1.live) && JSON.stringify(await page.locator('#coCenter .cocts b').allTextContents()) === JSON.stringify(scores), L + 'a reload opens on the same courts at the same rallies and scores (' + scores.join(' | ') + ')');

      // Watch one: from its rally, with the others playing on rally for rally
      await page.locator('#coCenter .coct [data-co=watch]').first().click();
      await page.waitForFunction(() => { const a = document.getElementById('arena'); return a && !a.hidden; }, null, { timeout: 8000 });
      const w0 = await evJ(page, DAY);
      check(w0.busy && w0.foc === d2.keys[0] && w0.at === d2.live[0] && w0.ri >= d2.live[0] && await page.locator('#coCourts [data-co=courts]').count() === 1 && await page.locator('#coCourts [data-co=court]').count() === n - 1, L + 'Watch opens that court in the full view from the rally it had reached (' + w0.at + '), with a way back and a line for each other court');
      await ev(page, 'speed = 40; 1');
      await page.waitForFunction((k) => window.RT.ev('(function () { if (coTK) coTalkEnd(false); return play && (play.done || play.ri >= ' + k + ') ? 1 : 0; })()') === 1, d2.live[0] + 8, { timeout: 15000, polling: 100 });
      await ev(page, 'paused = true; 1'); await page.waitForTimeout(120);
      const w1 = await evJ(page, DAY), moved = w1.last - d2.live[0];
      const others = w1.keys.map((k, i) => ({ k, i })).filter((o) => o.k !== w1.foc && d2.keys.indexOf(o.k) >= 0);
      check(moved >= 8 && others.length >= 1 && others.every((o) => w1.live[o.i] === Math.min(w1.n[o.i], d2.live[d2.keys.indexOf(o.k)] + moved)), L + 'while one court is watched the others play on, one rally for each of its rallies (' + moved + ' more)');
      await ev(page, 'paused = false; 1');
      await press(page, '#coCourts [data-co=courts]');
      const w2 = await evJ(page, DAY), fi = w2.keys.indexOf(d2.keys[0]);
      check(!w2.busy && !w2.arena && w2.ri === -1 && fi >= 0 && w2.live[fi] >= w1.last && w2.pairs === d0.pairs && await page.locator('#coCenter .coct').count() === w2.keys.length, L + 'All courts steps back: the match stays where it was (rally ' + (fi >= 0 ? w2.live[fi] : '?') + ') and nothing is counted yet');

      // watch it again, then over to another court
      await ev(page, 'speed = 1; 1');
      await page.locator('#coCenter .coct [data-co=watch]').first().click();
      await page.waitForFunction(() => { const a = document.getElementById('arena'); return a && !a.hidden; }, null, { timeout: 8000 });
      const w3 = await evJ(page, DAY);
      check(w3.busy && w3.foc === w2.keys[0] && w3.at === w2.live[0], L + 'watched again it opens where it was left (rally ' + w3.at + ')');
      const otherKey = await page.locator('#coCourts [data-co=court]').first().getAttribute('data-k');
      await ev(page, 'paused = true; 1'); await page.waitForTimeout(100);
      const w3b = await evJ(page, DAY), oi = w3b.keys.indexOf(otherKey);
      await ev(page, 'paused = false; 1');
      await press(page, '#coCourts [data-co=court]');
      const w4 = await evJ(page, DAY);
      check(w4.busy && w4.arena && w4.foc === otherKey && w4.at >= w3b.live[oi] && w4.at <= w3b.live[oi] + 2 && await page.locator('#coCourts [data-co=court]').count() === w4.keys.length - 1, L + 'another court can be watched instead, from its own rally (' + w4.at + ')');
      await press(page, '#coCourts [data-co=courts]');
      const w5 = await evJ(page, DAY);
      check(!w5.busy && !w5.arena && w5.pairs === d0.pairs && w5.world === d0.world, L + 'stepping back again, no result is in and the world has not moved');

      // however the day was shown, it is the day Skip gives
      await page.locator('#coCenter [data-co=skipall]').click(); await page.waitForTimeout(250);
      const d3 = await evJ(page, DAY);
      check(d3.done && !d3.keys.length && d3.pairs === twin.pairs && d3.world === twin.world && await page.locator('.coday').count() === 0, L + 'played together, reloaded, watched, left and skipped, it is the same day Skip alone gives (' + d3.recs + ')');
      seen[lay.name] = d3.pairs + d3.world;

      // 6. three pairs on Squad, Train and Office
      await goTab(page, 'squad');
      const names = await evJ(page, "C.co.coach.pairs.map(function (pr) { return coPairName(C.co, pr); })");
      await page.locator('[data-co=selpair]').nth(2).click(); await page.waitForTimeout(120);
      const sq = await evJ(page, "{ sel: coSel, key: coPrKey(C.co.coach.pairs[2]), txt: $('coScreen').textContent }");
      check(sq.sel === sq.key && names[2].split(' + ').every((x) => sq.txt.indexOf(x) >= 0) && await fits(page), L + 'Squad shows the pair picked (' + names[2] + ') and fits');
      await goTab(page, 'train');
      check(await page.locator('[data-co=focus]').count() === 4 && await page.locator('[data-co=focus][disabled]').count() === 0 && await page.locator('[data-co=focus][aria-pressed=true]').count() === 1, L + 'Train shows Your time: Even and a focus for each pair, open again after the day');
      await page.locator('[data-co=focus]').nth(1).click(); await page.waitForTimeout(120);
      const tm = await evJ(page, "{ f: C.co.coach.focus, key: coPrKey(C.co.coach.pairs[0]), sh: C.co.coach.pairs.map(function (pr) { return Math.round(coShare(C.co, pr) * 100); }), txt: $('coScreen').textContent }");
      check(tm.f === tm.key && tm.sh.join(',') === '60,20,20' && /60%/.test(tm.txt) && /20%/.test(tm.txt) && await fits(page), L + 'a press on Focus gives that pair 60% and the others 20% each');
      await page.locator('[data-co=focus]').first().click(); await page.waitForTimeout(120);
      check(await ev(page, "C.co.coach.focus ? 1 : 0") === 0 && /33%/.test(await page.locator('#coScreen').textContent()), L + 'Even shares the week again');
      await goTab(page, 'office');
      const off = await page.locator('#coScreen').textContent();
      check(names.every((x) => x.split(' + ').every((f) => off.indexOf(f) >= 0)) && await fits(page), L + 'Office lists every pair and fits');
      await goTab(page, 'cal'); check(await fits(page), L + 'Calendar fits');
      const more = await ev(page, "(function () { var c = C.co, r = ''; for (var i = 0; i < 8; i++) { r = coStepWeek(c); if (r === 'need') coSkipAll(c); } save(true); renderCO(); return c.week; })()");
      check(more !== d3.wk && !T.errs.length, L + 'the calendar moves on with three pairs, and no page errors ' + T.errs.slice(0, 2).join(' | '));
      await T.ctx.close();
    }
    check(seen.computer === seen.phone, 'computer and phone play the same day from one seed');

    // 7. older saves
    const O = await open(browser, { viewport: { width: 1366, height: 860 } }, OLD);
    await ev(O.page, "if (!$('menu').hidden) mmClose(); setTab('co'); 1");
    const o1 = await evJ(O.page, "(function () { var c = C.co, pr = c.coach.pairs[0]; return { n: c.coach.pairs.length, sh: coShare(c, pr), same: JSON.stringify(coAt(c, pr)) === JSON.stringify(coAt(c)), focus: c.coach.focus || '', pick: document.querySelectorAll('[data-co=selpair]').length }; })()");
    check(o1.n === 1 && o1.sh === 1 && o1.same && !o1.focus && o1.pick === 0, 'a coach\'s save from before it: his one pair has all of him, and no pair picker shows');
    await goTab(O.page, 'train');
    check(await O.page.locator('[data-co=focus]').count() === 0 && !O.errs.length, 'with one pair there is no Your time panel, and no page errors ' + O.errs.slice(0, 2).join(' | '));
    await O.ctx.close();
    const D = await open(browser, { viewport: { width: 1366, height: 860 } }, OLDDAY);
    await ev(D.page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'home'; renderCO(); 1"); await D.page.waitForTimeout(150);
    const od = await evJ(D.page, "(function () { var c = C.co, md = c.coach.md, pr = c.coach.pairs[0], ps = coPlayers(c, pr), w = coWaits(c); return { arr: Array.isArray(md.o), o: coMdO(c, md), ids: [pr.a, pr.b], ans: Object.keys(md.ans).length, w: w ? w.S.key : '', n: w ? w.n : -1, res: ps.map(function (p) { return p.res.length; }), courts: document.querySelectorAll('#coCenter .coct').length }; })()");
    check(od.arr && od.o[od.ids[0]] > 0 && od.o[od.ids[1]] > 0 && od.ans === 1, 'a match day begun before it: the ratings it began with are read by player');
    // (its bracket was drawn by an older build, so it may have no next match now: either way the day must close and the calendar move on)
    if (od.courts) { await D.page.locator('#coCenter [data-co=skipall]').click(); await D.page.waitForTimeout(200); }
    const od2 = await evJ(D.page, "(function () { var c = C.co, wk = c.week, r = coStepWeek(c), ps = coPlayers(c, c.coach.pairs[0]); save(true); renderCO(); return { r: r, moved: c.week !== wk, md: !!c.coach.md, res: ps ? ps.map(function (p) { return p.res.length; }) : null, w: !!coWaits(c) }; })()");
    check(od2.r !== 'need' && od2.moved && !od2.md && (!od2.res || (od2.res[0] - od.res[0] <= 1 && od2.res[0] - od.res[0] === od2.res[1] - od.res[1])) && !D.errs.length, 'and it closes: the week ends, the event is counted once at most, no page errors ' + D.errs.slice(0, 2).join(' | '));
    await D.ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-courts: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
