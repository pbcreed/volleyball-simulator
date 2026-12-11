// Career extras (docs/career-extras.md, stage 2): casual coed 4s and skills contests, src/30d.
//  1. They never share a week with her calendar's events, at every stage, and every contest comes once a season.
//  2. A career that never plays them is the same career: the Home card draws no dice and never holds the week.
//  3. Coed 4s: three games on the right net, skill gains like a doubles game of the same length, more Mental, energy back,
//     no ranking points, not in her doubles record, the world untouched; a game watched afterwards changes nothing.
//  4. Contests: eight entrants, her rating decides (no input from the player), a little XP, a small prize for a win.
//  5. Played once a week, kept after a reload, computer and phone, no page errors.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve, DRIVE } = require('./lib-career');
const PORT = 8798, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

async function open(browser, ctxOpt) {
  const ctx = await browser.newContext(ctxOpt);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  await page.evaluate(() => localStorage.setItem('volley-guide', '1'));
  return { ctx, page, errs };
}
const jsClick = (page, sel) => page.evaluate((q) => document.querySelector(q).click(), sel);   // like a tap, past any toast on top
const ev = (page, x) => page.evaluate((a) => window.RT.ev(a), x);
// a seeded career, pressed week by week (first choice everywhere) until this week offers `kind` ('coed' or a contest key)
const toExtra = (page, seed, kind) => ev(page, `(function () { RT.seed(${seed}); mmClose(); setTab('cm'); cmStart('allround');
  var vis = function (b) { return b && b.offsetParent !== null && !b.disabled; };
  var order = ['#askSkip', '#cmStory [data-act="choice"]', '#cmStory [data-act="storyok"]', '#cmStory [data-act="recapok"]', '[data-act="choice"]', '[data-act="storyok"]', '[data-act="recapok"]', '[data-act="partner"]', '[data-act="specpick"]', '[data-act="speclater"]', '[data-act="enter"]', '[data-act="simall"]', '[data-act="sim"]', '[data-act="next"]', '[data-act="week"]'];
  var first = function (sel) { var L = document.querySelectorAll(sel); for (var i = 0; i < L.length; i++) if (vis(L[i])) return L[i]; return null; };
  for (var s = 0; s < 400; s++) { var dlg = first('#askSkip') || first('#cmStory [data-act]'); if (dlg) { dlg.click(); continue; }
    if (xcNow(C.cm) === '${kind}' && !xcDone(C.cm)) return 'week ' + C.cm.week; var b = null; for (var i = 0; i < order.length && !b; i++) b = first(order[i]); if (!b) return 'stuck'; b.click(); }
  return 'not found'; })()`);

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const { ctx, page, errs } = await open(browser, { viewport: { width: 1366, height: 860 } });
    // 1. the calendar, at every stage
    const cal = await ev(page, `(function () { RT.seed(3); mmClose(); setTab('cm'); cmStart('allround'); var c = CM, out = {};
      [['youth', 13], ['college', 19], ['pro', 24]].forEach(function (S) { c.stage = S[0]; c.age = S[1]; c.pending = null; if (S[0] === 'college') c.school = CM_SCHOOLS[0];
        var o = { clash: 0, coed: 0, ct: {} }; for (var w = 1; w <= 52; w++) { c.week = w; var cw = xcCalW(c), k = xcKindAt(c, w, cw); if (!k) continue; if (cw[w]) o.clash++; if (k === 'coed') o.coed++; else o.ct[k] = (o.ct[k] || 0) + 1; }
        out[S[0]] = o; });
      return out; })()`);
    for (const st of ['youth', 'college', 'pro']) {
      const o = cal[st];
      check(o.clash === 0, st + ': no extra shares a week with an event');
      check(['serve', 'hit', 'block', 'def'].every((k) => o.ct[k] === 1), st + ': each of the four contests once a season ' + JSON.stringify(o.ct));
      check(o.coed >= 3, st + ': coed 4s weekends through the year (' + o.coed + ')');
    }
    check(await ev(page, "(function () { var c = CM; c.stage = 'youth'; c.age = 12; var a = xcNet(c); c.age = 14; var b = xcNet(c); c.age = 16; var d = xcNet(c); c.age = 17; var e = xcNet(c); c.stage = 'pro'; c.age = 25; return [a, b, d, e, xcNet(c)].join(); })()") === '200,212,224,243,243', 'coed nets: 2.00 / 2.12 / 2.24 m by age group, the men\'s 2.43 m from 17 and for adults');

    // 2. never played: the same career whether or not the card is drawn
    const drive = (stub) => ev(page, `(function () { RT.seed(9); mmClose(); setTab('cm'); ${stub ? 'var keep = xcHtml; xcHtml = function () { return \'\'; };' : ''} cmStart('allround');
      var seen = 0, held = 0, orig = xcHtml; ${stub ? '' : 'xcHtml = function (c) { var h = orig(c); if (/xplay/.test(h)) { seen++; if (cmWeekHeld(c)) held++; } return h; };'}
      var d = (${DRIVE})(14, 20000); xcHtml = ${stub ? 'keep' : 'orig'};
      return { s: JSON.stringify(C.cm.s), rec: C.cm.rec, e: C.cm.energy, wk: C.cm.week, rk: cmRank(), seen: seen, held: held, xw: C.cm.xw || null, stuck: d.log }; })()`);
    const A = await drive(false), B = await drive(true);
    check(A.seen > 0, 'the card showed while the career played (' + A.seen + ' times)');
    check(A.s === B.s && JSON.stringify(A.rec) === JSON.stringify(B.rec) && A.e === B.e && A.rk === B.rk && !A.stuck.length, 'a career that never plays them is the same career with or without the card (record ' + A.rec.w + '-' + A.rec.l + ')');
    check(A.held === 0 && A.xw === null, 'the card never holds the week and nothing is saved until Play');

    // 3. coed 4s
    check(/^week/.test(await toExtra(page, 21, 'coed')), 'a coed 4s week comes up');
    const before = JSON.parse(await ev(page, 'JSON.stringify({ e: C.cm.energy, pts: C.cm.pts, rec: C.cm.rec, world: JSON.stringify(C.cm.world).length, mental: C.cm.xp.mental + C.cm.s.mental * 1000, news: C.cm.news.length })'));
    await ev(page, "C.cm.energy = 50, renderCM(), 1");
    await jsClick(page, '[data-act="xplay"]'); await page.waitForTimeout(200);
    const after = JSON.parse(await ev(page, 'JSON.stringify({ e: C.cm.energy, pts: C.cm.pts, rec: C.cm.rec, world: JSON.stringify(C.cm.world).length, xr: C.cm.xr, xc: C.cm.xc, xw: C.cm.xw === cmAbsW(C.cm), news: C.cm.news[0].t })'));
    check(after.xw && after.xr && after.xr.k === 'coed' && after.xr.g.length === 3, 'Play plays three coed games: ' + (after.xr ? after.xr.g.map((g) => g.res + ' ' + g.s).join(' · ') : ''));
    check(after.e === 62, 'energy +12 for the day (50 to ' + after.e + ')');
    check(after.pts === before.pts && JSON.stringify(after.rec) === JSON.stringify(before.rec) && after.world === before.world, 'no ranking points, doubles record and world unchanged');
    check(/Casual coed 4s/.test(after.news), 'an inbox line: ' + after.news.slice(0, 90));
    check(await page.locator('[data-act="xplay"]').count() === 0 && await page.locator('.xcard.done').count() === 1, 'the result card replaces Play: once a week');
    // same skill gains as doubles, more Mental: the same games' XP, measured on equal teams
    const xp = await ev(page, `(function () { var c = C.cm, r0 = rnd, out = { d: 0, q: 0, dm: 0, qm: 0 }, n = 30, lv = cmOvr(c.s); rnd = srng(77);
      try { [2, 4].forEach(function (f) { for (var i = 0; i < n; i++) { var mk = function (g) { return makeOpp(lv * TVK, 1, 'A B', { g: g, age: c.age })[0]; };
        var us = [cmAsPlayer(c, true)].concat(f === 2 ? [mk('f')] : [mk('f'), mk('m'), mk('m')]), them = f === 2 ? [mk('f'), mk('f')] : [mk('f'), mk('f'), mk('m'), mk('m')];
        var M = seededSim(us, them, f, autoPlan({ net: f === 4 ? xcNet(c) : netOf('f', c.age), age: c.age }, us, them), 'one21', 500 + i), L = XPF.cm.lin(M.us[0].st), B = XPF.cm.bonus(M, M.us[0].st);
        SK.forEach(function (k) { var v = k === 'mental' ? 0 : (L[k] || 0) * (f === 4 ? XC.coedXp : 1) + (B[k] || 0); if (f === 2) out.d += v; else out.q += v; });
        if (f === 2) out.dm += B.mental; else out.qm += B.mental * XC.coedMental; } }); } finally { rnd = r0; }
      return out; })()`);
    const ratio = xp.q / xp.d;
    check(ratio > 0.8 && ratio < 1.25, 'a coed game teaches about what a doubles game of the same length does (skills XP ' + Math.round(xp.q / 30) + ' vs ' + Math.round(xp.d / 30) + ' a game)');
    check(xp.qm > xp.dm * 1.5, 'more Mental from coed (' + Math.round(xp.qm / 30) + ' vs ' + Math.round(xp.dm / 30) + ' a game)');
    // watching a game afterwards: a replay with no timeouts, and the career doesn't change
    const snap = await ev(page, 'JSON.stringify(C.cm)');
    await jsClick(page, '[data-act="xwatch"][data-i="0"]'); await page.waitForTimeout(800);
    check(await ev(page, 'current && current.fmt === 4 && current.view && toLeft() === 0 && fireLeft() === 0 && !$("arena").hidden'), 'Watch plays the coed game in the arena, with no timeouts or abilities');
    await page.click('#skip'); await page.waitForSelector('#cmDone', { state: 'visible', timeout: 20000 }); await page.click('#cmDone'); await page.waitForTimeout(300);
    check(await ev(page, 'JSON.stringify(C.cm)') === snap && !(await ev(page, 'cmBusy')), 'watching changes nothing in the career');
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
    check(await page.locator('.xcard.done').count() === 1 && await page.locator('[data-act="xplay"]').count() === 0 && await page.locator('[data-act="xwatch"]').count() === 0, 'after a reload: the result stays, no second Play (the games are not kept for watching)');

    // 4. contests
    check(/^week/.test(await toExtra(page, 21, 'serve')), 'the serving contest week comes up');
    await jsClick(page, '[data-act="xplay"]'); await page.waitForTimeout(200);
    const ct = JSON.parse(await ev(page, 'JSON.stringify(C.cm.xr)'));
    check(ct && ct.k === 'serve' && ct.f.length === 8 && ct.f.filter((p) => p[4]).length === 1 && ct.pl >= 1 && ct.pl <= 8, 'eight entrants, Lily placed ' + (ct && ct.pl));
    check(await page.locator('.xrow').count() === 8, 'the standings show every entrant with her tries');
    const pl = await ev(page, `(function () { var c = C.cm, sv = c.s.serve, r0 = rnd, keep = JSON.stringify(c), res = {};
      try { [['lo', 1], ['hi', 99]].forEach(function (T) { var tot = 0; for (var i = 0; i < 40; i++) { rnd = srng(900 + i); c.s.serve = T[1]; xcContest(c, 'serve'); tot += c.xr.pl; } res[T[0]] = tot / 40; }); }
      finally { rnd = r0; C.cm = CM = JSON.parse(keep); } return res; })()`);
    check(pl.hi < 2 && pl.lo > 6, 'her rating decides: average place ' + pl.hi.toFixed(1) + ' with serving 99, ' + pl.lo.toFixed(1) + ' with 1');
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    await ctx.close();

    // 5. phone
    const P = await open(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    check(/^week/.test(await toExtra(P.page, 21, 'coed')), 'phone: a coed 4s week comes up');
    const bx = await P.page.locator('[data-act="xplay"]').boundingBox();
    check(!!bx && bx.x >= 0 && bx.x + bx.width <= 390, 'phone: Play fits the screen');
    await jsClick(P.page, '[data-act="xplay"]'); await P.page.waitForTimeout(200);
    const cb = await P.page.locator('.xcard.done').boundingBox();
    check(!!cb && cb.x + cb.width <= 390, 'phone: the result card fits the screen');
    check(!P.errs.length, 'phone: no page errors ' + P.errs.slice(0, 2).join(' | '));
    await P.ctx.close();
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\ncareer-extras: ok');
})();
