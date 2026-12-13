// Coach mode, match days (docs/coach-mode.md, Stage 4): with "Stop for their matches" on, the clock waits on Saturday at
// each of the pair's matches.
//  1. Off (the default): nothing waits, and the pair's matches are played at the week's end as before.
//  2. On: the career stops at the pair's match before Lily's own event, on the Coach tab, with Watch, Skip and Skip the day.
//  3. Watch and Skip give the same match: same score, same record, same next opponent.
//  4. A reload in the middle of a match day opens on the same match with the earlier results kept.
//  5. When their day is done the event is in the world once: both players get one result, and Lily's own event comes next.
//  6. The same career and presses give the same season; Lily's career dice never move for a match; switching the stop off
//     in the middle finishes the day.
// Run: node tests/coach-match-day.js   (about 25 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8809, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const ev = (page, code) => page.evaluate((a) => window.RT.ev(a), code);
// the career-dice check's seeded start and button presser (one home for both)
const dice = fs.readFileSync(path.join(__dirname, 'career-dice.js'), 'utf8');
const { START, PRESS } = new Function(dice.slice(dice.indexOf('const START'), dice.indexOf('async function run')) + '; return { START: START, PRESS: PRESS };')();
const PAIR = "(function () { var c = C.cm; coStart(c, 'Coach T'); var d = coDivs(cmDiv(c.age))[0], G = coGroup(c, d), a = G[Math.floor(G.length / 2)], b = G.filter(function (p) { return p.by === a.by && p !== a; })[3]; c.coach.yes = [a.i, b.i]; coPair(c); if (STOP) c.coach.stop = 1; save(true); renderCM(); return 1; })()";
const STATE = "JSON.stringify((function () { var c = C.cm, w = coWaits(c), pr = c.coach.pairs[0], ps = coPlayers(c, pr); return { wk: c.week, need: cmNeedsYou(c), tab: cmTab, w: w ? { ev: w.ev, fin: w.fin, opp: w.S.oN, n: w.n, key: w.S.key } : null, rec: (pr.w || 0) + '-' + (pr.l || 0), last: (pr.ms || []).slice(-1)[0] || null, ans: c.coach.md ? Object.keys(c.coach.md.ans).length : 0, done: !!(c.coach.md && c.coach.md.done), res: ps[0].res.length, res2: ps[1].res.length, dk: JSON.stringify(c.dk), wr: c.world.r, coach: JSON.stringify(c.coach) }; })())";

async function open(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { try { localStorage.setItem('volley-guide', '1'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  const load = async () => { await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300); };
  await load();
  const start = async (stop) => { await ev(page, START.replace(/SEED/g, 21)); await ev(page, 'RT.seed(1); 1'); await ev(page, PAIR.replace('STOP', stop ? '1' : '0')); };
  const st = async () => JSON.parse(await ev(page, STATE));
  // presses the career's buttons until the pair's match waits (or `max` rounds pass)
  const toDay = async (max) => { for (let i = 0; i < (max || 80); i++) { const s = await st(); if (s.w) return s; if (await ev(page, PRESS(2)) === 'stuck') return null; } return null; };
  return { ctx, page, errs, load, start, st, toDay };
}

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    for (const lay of [{ name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const L = lay.name + ': ', T = await open(browser, lay), page = T.page;

      // 1. off: nothing waits
      await T.start(false);
      let waited = false; for (let i = 0; i < 12 && !waited; i++) { await ev(page, PRESS(6)); waited = !!(await T.st()).w; }
      const off = await T.st();
      check(!waited && !/Your pair/.test(off.need), L + 'with the stop off nothing waits for the pair');
      const offRec = off.rec;

      // 2. on: the career stops at the pair's match, on the Coach tab
      await T.load(); await T.start(true);
      const d0 = await T.toDay();
      check(!!d0 && /^Your pair plays: /.test(d0.need) && d0.tab === 'coach' && d0.w.n === 0, L + 'with the stop on the career waits at the pair\'s first match (' + (d0 ? d0.w.ev + ', ' + d0.w.opp : 'never') + ')');
      if (!d0) { await T.ctx.close(); continue; }
      await page.waitForTimeout(150);
      check(await page.locator('.coday [data-co=watch]').count() === 1 && await page.locator('.coday [data-co=skip]').count() === 1 && await page.locator('.coday [data-co=skipall]').count() === 1, L + 'the Coach tab shows Match day with Watch, Skip this match and Skip the day');
      check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), L + 'the Match day panel fits the screen');
      const held = await ev(page, PRESS(3)), d0b = await T.st();
      check(d0b.w && d0b.w.key === d0.w.key && d0b.wk === d0.wk, L + 'Continue does not pass a match day');

      // 3. watch and skip are the same match: first what Skip gives, on a copy
      const twin = JSON.parse(await ev(page, "JSON.stringify((function () { var c0 = C.cm, cc = JSON.parse(JSON.stringify(c0)); C.cm = CM = cc; try { coAnswer(cc, null); var w = coWaits(cc), pr = cc.coach.pairs[0]; return { last: pr.ms.slice(-1)[0], next: w ? w.S.key : null }; } finally { C.cm = CM = c0; } })())"));
      await page.locator('.coday [data-co=watch]').click();
      await page.waitForFunction(() => { const a = document.getElementById('arena'); return a && !a.hidden; }, null, { timeout: 8000 });
      check((await ev(page, 'cmBusy ? 1 : 0')) === 1 && (await ev(page, 'current && current.view ? 1 : 0')) === 1, L + 'Watch opens the match on the court, as a match to watch');
      await page.evaluate(async () => { const t0 = Date.now(); while (Date.now() - t0 < 25000) { const d = document.getElementById('cmDone'); if (d && d.offsetParent !== null) { d.click(); return; } const sk = document.getElementById('skip'); if (sk && sk.offsetParent !== null) sk.click(); await new Promise((r) => setTimeout(r, 200)); } });
      await page.waitForTimeout(300);
      const d1 = await T.st();
      check(JSON.stringify(d1.last) === JSON.stringify(twin.last) && (d1.w ? d1.w.key : null) === twin.next, L + 'the watched match is the match Skip gives (' + d1.last.res + ' ' + d1.last.sets + ')');
      check(d1.dk === d0.dk && d1.wr === d0.wr, L + 'a match moves neither Lily\'s career dice nor the world\'s');

      // 4. a reload in the middle of the day
      if (d1.w) {
        await T.load(); await ev(page, "if (!$('menu').hidden) { mmClose(); } setTab('cm'); renderCM(); 1");
        const d2 = await T.st();
        if (lay.name === 'computer' && process.env.WRITE_FIXTURE) { await ev(page, 'save(true)'); fs.writeFileSync(path.join(__dirname, 'fixtures', 'v128-lily-coach-match-day.json'), await page.evaluate(() => localStorage.getItem('eli-career'))); }
        check(d2.w && d2.w.key === d1.w.key && d2.rec === d1.rec && d2.ans === d1.ans, L + 'a reload in the middle of a match day opens on the same next match with the results kept');
      } else check(true, L + '(the pair went out after one match: no reload check this time)');

      // 5. the day ends: the event is in the world once, then Lily's own day
      const before = await T.st();
      await ev(page, "cmTab = 'coach'; renderCM(); 1"); await page.waitForTimeout(100);
      if (before.w) await page.locator('.coday [data-co=skipall]').click();
      await page.waitForTimeout(150);
      const d3 = await T.st();
      check(!d3.w && d3.done && d3.res === d0.res + 1 && d3.res2 === d0.res2 + 1 && d3.wk === d0.wk, L + 'when their day is done both players have one new result and the week has not moved (' + d3.rec + ')');
      check(!/Your pair/.test(d3.need) && await page.locator('.coday').count() === 0, L + 'the Match day panel is gone and the pair no longer holds the clock');
      const more = await ev(page, PRESS(12)), d4 = await T.st();
      check(more !== 'stuck' && d4.wk !== d0.wk && d4.res === d3.res, L + 'the career plays on and the week\'s end does not play their event again');

      // 6. repeatable, and switching the stop off in the middle finishes the day
      const d5 = await T.toDay();
      if (d5) {
        await ev(page, "coAnswer(C.cm, null); save(true); 1"); const mid = await T.st();
        await ev(page, "cmTab = 'coach'; renderCM(); 1"); await page.waitForTimeout(100);
        await page.locator('[data-co=stop]').click(); await page.waitForTimeout(150);
        const d6 = await T.st();
        check(!d6.w && (!mid.w || d6.done) && !JSON.parse(d6.coach).stop, L + 'switching the stop off in the middle finishes their day');
      }
      const A = (await T.st()).coach;
      await T.load(); await T.start(true); await T.toDay(); await ev(page, "coAnswer(C.cm, null); 1");
      const twinB = JSON.parse(await ev(page, "JSON.stringify(C.cm.coach.pairs[0].ms.slice(-1)[0])"));
      check(JSON.stringify(twinB) === JSON.stringify(twin.last), L + 'the same career gives the same first match again');
      check(typeof offRec === 'string' && A.length > 0 && !T.errs.length, L + 'no page errors ' + T.errs.slice(0, 2).join(' | '));
      await T.ctx.close();
    }
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-match-day: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
