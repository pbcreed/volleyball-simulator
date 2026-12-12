// Playable drills (docs/career-extras.md, stage 5): src/30f.
//  1. A career that never plays a drill is the same career, with or without the card; the card never holds the week.
//  2. A drill draws no career dice: opening, tapping, stopping and finishing it leave the career's dice where they were.
//  3. Five perfect reps raise only the drilled skill's training, by at most x1.5 for the rest of the week; all misses change
//     nothing; the gains of the next week are back to normal.
//  4. Once a week, the clock waits while a drill is on screen, no drill in an injury week, kept after a reload.
//  5. Computer (Space taps) and phone (TAP! button), no page errors.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve, DRIVE } = require('./lib-career');
const PORT = 8801, GAME = path.join(__dirname, '..', 'game', 'index.html');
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
const jsClick = (page, sel) => page.evaluate((q) => document.querySelector(q).click(), sel);
const ev = (page, x) => page.evaluate((a) => window.RT.ev(a), x);
// a seeded career, driven to `age`, then pressed on until a Monday of a training week that offers a drill
const toDrill = (page, seed, age) => ev(page, `(function () { RT.seed(${seed}); mmClose(); setTab('cm'); cmStart('allround'); (${DRIVE})(${age}, 20000);
  var vis = function (b) { return b && b.offsetParent !== null && !b.disabled; };
  var order = ['#askSkip', '#cmStory [data-act="choice"]', '#cmStory [data-act="storyok"]', '#cmStory [data-act="recapok"]', '[data-act="choice"]', '[data-act="storyok"]', '[data-act="recapok"]', '[data-act="partner"]', '[data-act="recruit"]', '[data-act="specpick"]', '[data-act="speclater"]', '[data-act="enter"]', '[data-act="simall"]', '[data-act="sim"]', '[data-act="next"]', '[data-act="week"]'];
  var first = function (sel) { var L = document.querySelectorAll(sel); for (var i = 0; i < L.length; i++) if (vis(L[i])) return L[i]; return null; };
  for (var s = 0; s < 300; s++) { renderCM(); var dlg = first('#askSkip') || first('#cmStory [data-act]'); if (dlg) { dlg.click(); continue; }
    if (cmDrillCan(C.cm) && cmDay(C.cm) === 0 && !C.cm.wd && !C.cm.pending && first('[data-act="drill"]')) return 'week ' + C.cm.week;
    var b = null; for (var i = 0; i < order.length && !b; i++) b = first(order[i]); if (!b) return 'stuck'; b.click(); }
  return 'not found'; })()`);
// one week from a saved copy of the career: the XP each skill took, with an optional drill first
const week = (page, snap, log) => ev(page, `(function () { C.cm = CM = JSON.parse(${JSON.stringify(snap)}); var c = CM, k = Object.keys(cmDrillLeft(c)).sort(function (a, b) { return cmDrillLeft(c)[b] - cmDrillLeft(c)[a]; })[0];
  ${log ? 'cmDrillEnd(c, k, ' + JSON.stringify(log) + ');' : ''} cmWeek(true); return { k: k, xp: c.lastWk.xp, dr: c.dr || null }; })()`);

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const { ctx, page, errs } = await open(browser, { viewport: { width: 1366, height: 860 } });
    // 1. never played: the same career whether or not the card is drawn
    const drive = (stub) => ev(page, `(function () { RT.seed(11); mmClose(); setTab('cm'); var orig = cmDrillHtml, seen = 0, held = 0;
      cmDrillHtml = ${stub ? 'function () { return \'\'; }' : 'function (c) { var h = orig(c); if (/data-act="drill"/.test(h)) { seen++; if (cmWeekHeld(c)) held++; } return h; }'};
      cmStart('allround'); var d = (${DRIVE})(14, 20000); cmDrillHtml = orig;
      return { s: JSON.stringify(C.cm.s), rec: C.cm.rec, e: C.cm.energy, wk: C.cm.week, rk: cmRank(), seen: seen, held: held, dr: C.cm.dr || null, stuck: d.log }; })()`);
    const A = await drive(false), B = await drive(true);
    check(A.seen > 0, 'the drill card showed while the career played (' + A.seen + ' times)');
    check(A.s === B.s && JSON.stringify(A.rec) === JSON.stringify(B.rec) && A.e === B.e && A.rk === B.rk && !A.stuck.length, 'a career that never plays a drill is the same career with or without the card (record ' + A.rec.w + '-' + A.rec.l + ')');
    check(A.held === 0 && A.dr === null, 'the card never holds the clock and nothing is saved until a drill ends');

    // 2. no career dice
    check(/^week/.test(await toDrill(page, 5, 13)), 'a training week with a drill comes up');
    const dk0 = await ev(page, 'JSON.stringify(C.cm.dk || null)');
    check(await page.locator('[data-act="drill"]').count() > 0, 'the Home card offers a drill for each skill she trains this week (' + await page.locator('[data-act="drill"]').count() + ')');
    await jsClick(page, '[data-act="drill"]'); await page.waitForTimeout(100);
    check(await page.locator('#drillMk').count() === 1 && await ev(page, 'clkHeld(C.cm)') === 'A drill', 'the drill bar opens and the clock waits for it');
    await jsClick(page, '[data-act="dskip"]'); await page.waitForTimeout(100);
    check(await page.locator('#drillMk').count() === 0 && await ev(page, '!C.cm.dr') && await page.locator('[data-act="drill"]').count() > 0, 'Stop closes it with no result, and it can be played again');
    await jsClick(page, '[data-act="drill"]'); await page.waitForTimeout(100);
    for (let i = 0; i < 5; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(60); }
    const res = JSON.parse(await ev(page, 'JSON.stringify({ dr: C.cm.dr, dk: C.cm.dk || null, news: C.cm.news[0].t, mk: !!$("drillMk") })'));
    check(res.dr && res.dr.l.length === 5 && !res.mk, 'computer: Space taps; five reps end the drill (' + (res.dr ? res.dr.l.join(', ') : '') + ', x' + (res.dr && res.dr.m) + ')');
    check(JSON.stringify(res.dk) === dk0, 'the drill drew none of the career\'s dice');
    check(/^Drill \(/.test(res.news), 'an inbox line: ' + res.news.slice(0, 90));
    check(await page.locator('[data-act="drill"]').count() === 0 && await page.locator('.xcard.done').count() >= 1 && !(await ev(page, 'cmDrillCan(C.cm)')), 'once a week: the result card replaces the drill');
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
    check(JSON.stringify(JSON.parse(await ev(page, 'JSON.stringify(C.cm.dr)'))) === JSON.stringify(res.dr) && await page.locator('[data-act="drill"]').count() === 0, 'after a reload: the result stays, no second drill');

    // 3. the bonus and its cap
    check(/^week/.test(await toDrill(page, 7, 15)), 'a fresh training week at 15');
    const snap = await ev(page, 'JSON.stringify(C.cm)');
    const N = await week(page, snap, null), P = await week(page, snap, ['Perfect', 'Perfect', 'Perfect', 'Perfect', 'Perfect']), M = await week(page, snap, ['Miss', 'Miss', 'Miss', 'Miss', 'Miss']);
    const k = P.k, r = P.xp[k] / N.xp[k];
    check(P.dr.m === 1.5, 'five perfect reps: x1.5 (' + P.dr.m + ')');
    check(r > 1.4 && r <= 1.5001, k + ' training x' + r.toFixed(3) + ' for the week (cap 1.5)');
    check(Object.keys(N.xp).every((s) => s === k || Math.abs((P.xp[s] || 0) - N.xp[s]) < 1e-9), 'every other skill trains exactly the same');
    check(JSON.stringify(M.xp) === JSON.stringify(N.xp) && M.dr.m === 1, 'all misses: the week is exactly a week without a drill');
    const next = await ev(page, `(function () { var a = JSON.parse(${JSON.stringify(snap)}); C.cm = CM = a; cmDrillEnd(CM, '${k}', ['Perfect','Perfect','Perfect','Perfect','Perfect']); cmWeek(true); var dr = CM.dr; delete CM.dr; var s1 = JSON.stringify(CM); cmWeek(true); var x1 = CM.lastWk.xp;
      C.cm = CM = JSON.parse(s1); CM.dr = dr; cmWeek(true); return { a: x1, b: CM.lastWk.xp, can: true }; })()`);
    check(JSON.stringify(next.a) === JSON.stringify(next.b), 'the next week trains as if no drill had been played');
    check(await ev(page, `(function () { C.cm = CM = JSON.parse(${JSON.stringify(snap)}); CM.inj = 2; var a = cmDrillCan(CM); CM.inj = 0; return !a; })()`), 'no drill while she is injured');

    // fixture shape: an older save without c.dr loads with no drill played
    check(await ev(page, `(function () { var c = JSON.parse(${JSON.stringify(snap)}); delete c.dr; return !cmDrillDone(c); })()`), 'a save without a drill has none this week');
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    await ctx.close();

    // 5. phone: the TAP! button
    const Q = await open(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    check(/^week/.test(await toDrill(Q.page, 5, 13)), 'phone: a training week with a drill comes up');
    const bx = await Q.page.locator('[data-act="drill"]').first().boundingBox();
    check(!!bx && bx.x >= 0 && bx.x + bx.width <= 390, 'phone: the drill buttons fit the screen');
    await jsClick(Q.page, '[data-act="drill"]'); await Q.page.waitForTimeout(100);
    const tb = await Q.page.locator('[data-act="dtap"]').boundingBox(), bar = await Q.page.locator('.dbar').boundingBox();
    check(!!tb && !!bar && bar.x + bar.width <= 390 && tb.x + tb.width <= 390, 'phone: the bar and TAP! fit the screen');
    for (let i = 0; i < 5 && await Q.page.locator('#cmOverlay [data-act="splashok"]').count(); i++) { await jsClick(Q.page, '#cmOverlay [data-act="splashok"]'); await Q.page.waitForTimeout(150); }   // a splash from the drive
    for (let i = 0; i < 5; i++) { await Q.page.locator('[data-act="dtap"]').tap({ timeout: 5000 }); await Q.page.waitForTimeout(60); }
    check(await ev(Q.page, '!!(C.cm.dr && C.cm.dr.l.length === 5)'), 'phone: five taps finish the drill');
    check(!Q.errs.length, 'phone: no page errors ' + Q.errs.slice(0, 2).join(' | '));
    await Q.ctx.close();
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\ndrills: ok');
})();
