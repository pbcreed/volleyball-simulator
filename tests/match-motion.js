// Watched match motion (Dec 9): a watched match plays smoothly, picture by picture. Simulator doubles matches are watched
// at 1x on a fixed 60 fps clock, computer and phone, and every drawn figure and the ball are followed:
//  1. Nobody jumps: under 0.6 m in a picture.
//  2. Runs are real: a run or shuffle on the sand never tops 8.5 m/s (Eli, Dec 9: capped near 6.7, 7.4 on a chase; dives are lunges).
//  3. No pose flashes: run, shuffle, ready and idle never show for 3 pictures or fewer between two of the others.
//  4. No sliding contacts: a pass or set pose moves over 3 m/s for at most 8 pictures in a row.
//  5. The ball never skips: under 1 m in a picture while a rally is on.
// Run: node tests/match-motion.js   (about 25 s)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { instrument } = require('./lib-career');

const game = 'http://127.0.0.1:3996/index.html';
const html = instrument(fs.readFileSync(path.join(__dirname, '..', 'game', 'index.html'), 'utf8'), `
  var __cur = null, __figs = null;
  var __dp = drawPerson; drawPerson = function (pl, J, o) { __cur = pl; var r = __dp.apply(this, arguments); __cur = null; return r; };
  var __pl = player; player = function (ci, g, X, Y, look, J, SOx, pose, f) {
    if (__figs && __cur && g === cx) __figs.push([__cur.side + ':' + arena.sides[__cur.side].indexOf(__cur), pose, __cur.x, __cur.d, __cur.jh || 0]);
    return __pl.apply(this, arguments);
  };
  window.MM = {
    seed: function (s) { rnd = function () { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; },
    run: function (rallies) {
      var keepNow = performance.now, keepRaf = window.requestAnimationFrame, fake = keepNow.call(performance), id = loopId, F = [], ri0 = play.ri, guard = 0;
      performance.now = function () { return fake; }; window.requestAnimationFrame = function () { return 0; }; speed = 1;
      try {
        while (guard++ < 60 * 200 && play && !play.done && play.ri - ri0 < rallies) {
          var rally = !(play.wait > 0) && !!play.segs; fake += 1000 / 60; __figs = []; tick(fake, id);
          F.push([rally, __figs, arena.ball ? [arena.ball.x, arena.ball.d, arena.ball.z] : null]);
        }
      } finally { performance.now = keepNow; window.requestAnimationFrame = keepRaf; __figs = null; lastTs = 0; requestAnimationFrame(function (ts) { tick(ts, id); }); }
      return F;
    }
  };
`);

const PX = 276 / 16, DD = 0.88 / 8, SOFT = /^(run|shuffle|ready|idle)$/;
function check(F, label) {
  const bad = { jump: [], fast: [], flash: [], slide: [], ball: [] }, st = {};
  for (let i = 1; i < F.length; i++) {
    const [, A, ba] = F[i - 1], [rally, B, bb] = F[i], prev = {}; A.forEach((g) => { prev[g[0]] = g; });
    if (rally && F[i - 1][0] && ba && bb) { const m = Math.hypot((bb[0] - ba[0]) / PX, (bb[1] - ba[1]) / DD, (bb[2] - ba[2]) / 13); if (m > 1) bad.ball.push(`picture ${i}: ${m.toFixed(2)} m`); }
    B.forEach((g) => {
      const p = prev[g[0]]; if (!p) return;
      const m = Math.hypot((g[2] - p[2]) / PX, (g[3] - p[3]) / DD), v = m * 60, s = st[g[0]] = st[g[0]] || { pose: g[1], n: 1, before: null, sl: 0 };
      if (m > 0.6) bad.jump.push(`picture ${i} ${g[0]}: ${m.toFixed(2)} m`);
      else if (/^(run|shuffle)$/.test(g[1]) && g[4] < 1 && v > 8.5) bad.fast.push(`picture ${i} ${g[0]}: ${v.toFixed(1)} m/s`);
      s.sl = /^(pass|set)$/.test(g[1]) && v > 3 && g[4] < 1 ? s.sl + 1 : 0;
      if (s.sl === 9) bad.slide.push(`picture ${i} ${g[0]}: ${g[1]} sliding`);
      if (g[1] !== s.pose) {
        if (s.n <= 3 && s.before && SOFT.test(s.pose) && SOFT.test(s.before) && SOFT.test(g[1])) bad.flash.push(`picture ${i} ${g[0]}: ${s.before} > ${s.pose} (${s.n}) > ${g[1]}`);
        s.before = s.pose; s.pose = g[1]; s.n = 1;
      } else s.n++;
    });
  }
  const show = (L) => L.length + (L.length ? ' (' + L.slice(0, 3).join('; ') + ')' : '');
  assert(F.length > 600, `${label}: the match was watched (${F.length} pictures)`);
  assert.equal(bad.jump.length, 0, `${label}: nobody jumps over 0.6 m in a picture: ${show(bad.jump)}`);
  assert.equal(bad.fast.length, 0, `${label}: nobody runs faster than 8.5 m/s: ${show(bad.fast)}`);
  assert.equal(bad.flash.length, 0, `${label}: no pose flashes: ${show(bad.flash)}`);
  assert.equal(bad.slide.length, 0, `${label}: no pass or set slides across the sand: ${show(bad.slide)}`);
  assert.equal(bad.ball.length, 0, `${label}: the ball never skips: ${show(bad.ball)}`);
  console.log(`  ok   ${label}: ${F.length} pictures followed: no jumps, real run speeds, no pose flashes, no sliding contacts, no ball skips`);
}

(async () => {
  const browser = await chromium.launch();
  const cases = [['computer', 58, { viewport: { width: 1280, height: 800 } }], ['computer', 36, { viewport: { width: 1280, height: 800 } }], ['phone', 125, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]];
  try {
    for (const [label, seed, opts] of cases) {
      const context = await browser.newContext(opts);
      await context.route(game, (route) => route.fulfill({ contentType: 'text/html', body: html }));
      await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
      const page = await context.newPage(), errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(game);
      await page.locator('.mmList [data-mm="sim"]').click();
      await page.evaluate((s) => window.MM.seed(s), seed);
      await page.locator('[data-u="rand"]').click();
      await page.locator('#play').click();
      await page.waitForTimeout(300);
      check(await page.evaluate(() => window.MM.run(8)), `${label} (match ${seed})`);
      assert.deepEqual(errors, [], 'no page errors');
      await context.close();
    }
  } catch (e) { console.log('  FAIL ' + e.message); process.exitCode = 1; }
  await browser.close();
})();
