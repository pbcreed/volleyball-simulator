// Challenge settings (docs/career-extras.md, stage 1): picked on the career start screen, kept in the save only when
// something isn't Real, fixed for the career, and each one moves only its own thing. A Real career is today's game.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve, DRIVE } = require('./lib-career');
const PORT = 8799, GAME = path.join(__dirname, '..', 'game', 'index.html');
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
// a seeded career with these settings, played (first choice everywhere) to `age`
const career = (page, seed, S, age) => page.evaluate((a) => window.RT.ev(a), `(function () { RT.seed(${seed}); mmClose(); setTab('cm');
  Object.assign(PAST, { inj: 'real', opp: 'real', gro: 'real' }, ${JSON.stringify(S)}); cmStart('allround');
  var d = (${DRIVE})(${age}, 20000); var r = { o: cmOvr(CM.s), w: C.cm.rec.w, l: C.cm.rec.l, inj: C.cm.injN || 0, diff: C.cm.diff || null, stuck: d.log };
  Object.assign(PAST, { inj: 'real', opp: 'real', gro: 'real' }); return r; })()`);

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    for (const lay of [{ name: 'computer', o: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', o: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const { ctx, page, errs } = await open(browser, lay.o), L = lay.name + ': ';
      await page.click('[data-mm="cm"]'); await page.waitForTimeout(300);
      for (const k of ['inj', 'opp', 'gro']) check(await page.locator(`[data-act="past"][data-k="${k}"]`).count() === 3, L + k + ' has three choices on the start screen');
      check(await page.locator('[data-act="past"][data-k="opp"][data-v="real"][aria-pressed="true"]').count() === 1, L + 'Real is picked by default');
      await page.click('[data-act="past"][data-k="opp"][data-v="hard"]'); await page.click('[data-act="past"][data-k="inj"][data-v="off"]');
      await page.click('[data-act="new"]'); await page.waitForTimeout(300);
      const d = await page.evaluate(() => window.RT.ev('JSON.stringify(C.cm.diff)'));
      check(d === JSON.stringify({ inj: 'off', opp: 'hard' }), L + 'the picks are saved with the career: ' + d);
      check(/Challenge for this career/.test(await page.evaluate(() => window.RT.ev('C.cm.news.map(function (n) { return n.t; }).join(" ")'))), L + 'a message names the challenge');
      await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      check(await page.evaluate(() => window.RT.ev('JSON.stringify(C.cm.diff)')) === d, L + 'kept after a reload');
      check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
    const { ctx, page, errs } = await open(browser, { viewport: { width: 1366, height: 860 } });
    const base = await career(page, 9, {}, 14);
    check(base.diff === null, 'a Real career keeps no settings in its save');
    check(await page.evaluate(() => window.RT.ev("cmDiff({}, 'inj') === 1 && cmDiff({}, 'opp') === 0 && cmDiff({}, 'gro') === 1")), 'an old save without settings plays as Real');
    const R = {}, sets = { injOff: { inj: 'off' }, injFew: { inj: 'few' }, easy: { opp: 'easy' }, hard: { opp: 'hard' }, slow: { gro: 'slow' }, fast: { gro: 'fast' } };
    for (const k of Object.keys(sets)) R[k] = await career(page, 9, sets[k], 14);
    const pct = (r) => r.w / Math.max(1, r.w + r.l);
    console.log('       Real to 14: OVR ' + base.o + ', wins ' + base.w + '-' + base.l + ', injuries ' + base.inj);
    check(base.inj > 0 && R.injOff.inj === 0, 'Injuries Off: no injuries (Real had ' + base.inj + ')');
    check(R.injFew.inj <= base.inj, 'Injuries Fewer: no more injuries than Real (' + R.injFew.inj + ')');
    // five seeded careers each: one career's 30-odd matches are too few to tell Real from Harder (Dec 11; three were too few on Dec 15)
    const sum = { real: { w: base.w, l: base.l }, easy: { w: R.easy.w, l: R.easy.l }, hard: { w: R.hard.w, l: R.hard.l } };
    for (const sd of [10, 11, 12, 13]) for (const k of ['real', 'easy', 'hard']) { const r = await career(page, sd, k === 'real' ? {} : { opp: k }, 14); sum[k].w += r.w; sum[k].l += r.l; }
    check(pct(sum.easy) > pct(sum.real) && pct(sum.hard) < pct(sum.real), 'Opponents: Easier wins more, Harder wins less (five careers each: Real ' + sum.real.w + '-' + sum.real.l + ', Easier ' + sum.easy.w + '-' + sum.easy.l + ', Harder ' + sum.hard.w + '-' + sum.hard.l + ')');
    check(R.fast.o > base.o && R.slow.o < base.o, 'Skill growth: Faster ends higher, Slower lower (OVR ' + R.fast.o + ', ' + R.slow.o + ')');
    check(Object.keys(R).every((k) => !R[k].stuck.length), 'every career played through');
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\nchallenge: ok');
})();
