// Key rally motion (Dec 8): key rallies play smoothly, frame by frame. Simulator doubles matches take key rallies with
// varied picks (techniques, aims, spots), on a fixed 60 fps clock, computer and phone, and every drawn figure is followed:
//  1. Nobody jumps or runs impossibly fast in a step, the last step or the replay: under 0.6 m in a frame and 8.5 m/s of rally time (steps and the replay play faster than real time on purpose, KR_PACE)
//     (the model's runs top out near 5 m/s). Covers the walk into the serve formation, the start of each step after a
//     Commit, teammates parting, and the end of the replay. The replay's opening cut is the one exception, and it fades in.
//  2. While a decision is up, the moment holds: nobody moves, lands or changes pose.
//  3. The camera never snaps back from a zoom (under 0.08 of scale in a frame; punch-ins on contacts may be quick).
//  4. Teammates are never drawn on top of each other (0.6 m apart at least, once a clip is under way: a pair that starts
//     a walk on one spot, as after a huddle, parts as they walk), and the drawn spots stay within 1 m of
//     the recording, which every touch matches exactly.
//  5. A set or a serve pose doesn't slide across the sand: at most 8 frames in a row of a standing pose moving over 3 m/s.
// Run: node tests/key-rally-motion.js   (about 90 s)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { instrument } = require('./lib-career');

const game = 'http://127.0.0.1:3997/index.html';
const html = instrument(fs.readFileSync(path.join(__dirname, '..', 'game', 'index.html'), 'utf8'), `
  var __cur = null, __figs = null;
  var __dp = drawPerson; drawPerson = function (pl, J, o) { __cur = pl; var r = __dp.apply(this, arguments); __cur = null; return r; };
  var __pl = player; player = function (ci, g, X, Y, look, J, SOx, pose, f) {
    if (__figs && __cur && g === cx) { var m = g.getTransform(); if (m.d > 0) __figs.push([__cur.side, arena.sides[__cur.side].indexOf(__cur), pose, m.a, __cur.x, __cur.d, __cur.jh || 0]); }
    return __pl.apply(this, arguments);
  };
  // Eli, Dec 17 (4): no Take rally button; a key rally is taken by switching Rallies to Manual until it starts
  var krStart0 = krStart;
  krStart = function (pre) { if (window.__krOnce) { window.__krOnce = false; krManualSet(false); } return krStart0(pre); };
  window.KM = {
    rng: function (s) { return function () { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; },
    seed: function (s) { rnd = this.rng(s); },
    // plays nKey key rallies (the rallies between them at 8x) and returns every frame of them
    run: function (nKey, seed) {
      var R = this.rng(seed * 7 + 1), keepNow = performance.now, keepRaf = window.requestAnimationFrame, fake = keepNow.call(performance), id = loopId;
      performance.now = function () { return fake; }; window.requestAnimationFrame = function () { return 0; };
      var F = [], keys = 0, guard = 0, gap = 2, lastRi = play.ri, inKey = false, dev = 0, fades = 0, starts = 0, hands = 0, dives = 0, handOff = 0, lastT = null, lastTl = null;
      var frame = function (ph) {
        fake += 1000 / 60; __figs = []; var hadW = tlrWatching(); tick(fake, id);
        if (tlrWatching() && !hadW) { starts++; if (arena.fade && fake - arena.fade < 50) fades++; ph = 'cut'; }   // Eli, Dec 17 (*1): the replay is the watched playback (match-motion checks its frames)
        var T = play.tlr; if (T && !T.form && T.tl) { var S = tlrSpots(T.tl, Math.max(T.t, T.a0 - TLR.toss)); for (var s = 0; s < 2; s++) for (var i = 0; i < 2; i++) { var p = spPosAt(T.tl, s, i, Math.max(T.t, T.a0 - TLR.toss)); dev = Math.max(dev, Math.hypot(S[s][i].x - p.x, S[s][i].y - p.y)); } }
        // the playback pace (KR_PACE, Eli Dec 8): steps and the replay run faster than real time on purpose, so speeds are
        // checked in the rally's own time (what the players really run), as a match watched at 3x is
        var pace = T ? Math.max(speed, KR_PACE.step) : 1;
        // Eli, Dec 16 (*2): at each touch the drawn ball is on the toucher's hand (normal play's hand())
        if (T && !T.form && T.tl && arena.ball) { if (lastTl === T.tl && lastT != null) T.tl.acts.forEach(function (a) { if (a.a === 'block jump' || a.a === 'beat' || a.a === 'whistle' || !(a.t > lastT && a.t <= T.t)) return; var pl = arena.sides[a.s] && arena.sides[a.s][a.i]; if (!pl) return; var h = tlrHandOf(pl); hands++; if (pl.diveOn) dives++; handOff = Math.max(handOff, Math.hypot(arena.ball.x - h.x, (arena.ball.d - h.d) * 138, arena.ball.z - h.z)); }); lastTl = T.tl; lastT = T.t; } else lastTl = null;
        F.push([ph, __figs, !!(T && T.t - T.t0 < Math.min(T.lead, 0.4)), pace]);   // a clip's first moments: a pair that starts on one spot (a huddle) parts as they walk
      };
      try {
        while (keys < nKey && guard++ < 40000 && play && !play.done) {
          var ph = play.kr ? (play.tlr && play.tlr.step ? 'clip' : play.kr.d ? 'decide' : 'kr') : play.tlr ? 'replay' : 'normal';
          speed = ph === 'normal' && !inKey ? 8 : 1;
          if (play.ri !== lastRi) { lastRi = play.ri; if (!play.kr && !play.tlr) { if (inKey) { inKey = false; keys++; } gap--; } }
          if (!inKey && gap <= 0 && !window.__krOnce && !play.kr && !krHeld() && krTake() && play.ri < play.M.rallies.length - 1) { window.__krOnce = true; krManualSet(true); gap = 1 + Math.floor(R() * 2); }
          if (play.kr) inKey = true;
          if (ph === 'decide') {
            var K = play.kr, d = K.d, s = K.sel;
            if (!s.tech && d.options.length) s.tech = d.options[Math.floor(R() * d.options.length)].id;
            if (d.kind === 'serve') { var a = d.aims[Math.floor(R() * d.aims.length)]; s.ri = a.ri; s.zone = a.zone; s.weak = !!a.weak; }
            else if (d.aims && !Array.isArray(d.aims) && d.aims[s.tech] && R() < 0.8) { var A = d.aims[s.tech]; s.aim = krAimClamp(A, { u: A.u + (R() * 2 - 1) * A.r, v: A.v + (R() * 2 - 1) * A.r }); }
            if (d.area && R() < 0.75) { var b = krBase(d); s.spot = krClamp(d.area, { u: b.u + (R() * 2 - 1) * 3, v: b.v + (R() * 2 - 1) * 3 }); }
            for (var h = 0; h < 15; h++) frame('decide');
            krCommit(); continue;
          }
          frame((inKey || play.kr || play.tlr) && !tlrWatching() ? ph : 'normal');
        }
      } finally { performance.now = keepNow; window.requestAnimationFrame = keepRaf; __figs = null; lastTs = 0; requestAnimationFrame(function (ts) { tick(ts, id); }); }
      return { F: F, keys: keys, dev: dev, fades: fades, starts: starts, hands: hands, dives: dives, handOff: handOff };
    }
  };
`);

const PX = 276 / 16, DD = 0.88 / 8;
function check(out, label) {
  const bad = { jump: [], fast: [], hold: [], cam: [], close: [], slide: [] }, F = out.F, KR = /^(clip|replay|decide)$/, slide = {};
  for (let i = 1; i < F.length; i++) {
    const [pa, A] = F[i - 1], [pb, B, , pace] = F[i], ms = (m) => m * 60 / (pace || 1);   // metres a second of rally time
    if (!KR.test(pb) && !KR.test(pa)) continue;
    const prev = {}; A.forEach((g) => { prev[g[0] + ':' + g[1]] = g; });
    if (A[0] && B[0] && A[0][3] - B[0][3] > 0.08) bad.cam.push(`frame ${i}: ${A[0][3].toFixed(2)} -> ${B[0][3].toFixed(2)}`);
    B.forEach((g) => {
      const k = g[0] + ':' + g[1], p = prev[k]; if (!p) return;
      const m = Math.hypot((g[4] - p[4]) / PX, (g[5] - p[5]) / DD);
      if (pb === 'decide' && pa === 'decide' && (m > 1e-9 || g[6] !== p[6] || g[2] !== p[2])) bad.hold.push(`frame ${i} ${k}: ${p[2]} -> ${g[2]}, moved ${m.toFixed(3)} m`);
      if (pb === 'cut' || pb === 'normal') return;
      if (m > 0.6) bad.jump.push(`frame ${i} ${pa}->${pb} ${k}: ${m.toFixed(2)} m`);
      else if (ms(m) > 8.5) bad.fast.push(`frame ${i} ${pb} ${k}: ${ms(m).toFixed(1)} m/s`);
      const sk = /^(ready|idle|set|serve|pass)$/.test(g[2]) && ms(m) > 3 && g[6] < 1;
      slide[k] = sk ? (slide[k] || 0) + 1 : 0;
      if (slide[k] === 9) bad.slide.push(`frame ${i} ${pb} ${k}: ${g[2]} sliding`);
    });
    if ((pb === 'clip' || pb === 'replay') && !F[i][2]) for (const s of [0, 1]) {
      const T = B.filter((g) => g[0] === s); if (T.length !== 2) continue;
      const m = Math.hypot((T[0][4] - T[1][4]) / PX, (T[0][5] - T[1][5]) / DD);
      if (m < 0.6) bad.close.push(`frame ${i} ${pb} side ${s}: ${m.toFixed(2)} m`);
    }
  }
  const show = (L) => L.length + (L.length ? ' (' + L.slice(0, 3).join('; ') + ')' : '');
  assert(out.keys >= 3, `${label}: key rallies were played (${out.keys})`);
  assert.equal(bad.jump.length, 0, `${label}: nobody jumps over 0.6 m in a frame: ${show(bad.jump)}`);
  assert.equal(bad.fast.length, 0, `${label}: nobody runs faster than 8.5 m/s: ${show(bad.fast)}`);
  assert.equal(bad.hold.length, 0, `${label}: the moment holds while a decision is up: ${show(bad.hold)}`);
  assert.equal(bad.cam.length, 0, `${label}: the camera never snaps out: ${show(bad.cam)}`);
  assert.equal(bad.close.length, 0, `${label}: teammates are never drawn on top of each other: ${show(bad.close)}`);
  assert.equal(bad.slide.length, 0, `${label}: no standing pose slides across the sand: ${show(bad.slide)}`);
  assert(out.dev <= 1, `${label}: drawn spots stay within 1 m of the recording (${out.dev.toFixed(2)} m)`);
  assert(out.hands > 0 && out.handOff <= 3, `${label}: the ball meets the hand at every touch (${out.hands} touches, ${out.dives} of them diving, farthest ${out.handOff.toFixed(1)} units)`);
  assert(out.starts > 0 && out.fades === out.starts, `${label}: every replay opens with a fade (${out.fades} of ${out.starts})`);
  const n = F.filter((f) => KR.test(f[0])).length;
  console.log(`  ok   ${label}: ${out.keys} key rallies, ${n} frames followed: no jumps or impossible speeds, held decisions, no camera snaps, teammates apart, no sliding poses, ${out.starts} replays fade in`);
}

(async () => {
  const browser = await chromium.launch();
  const cases = [['computer', 36, { viewport: { width: 1280, height: 800 } }], ['computer', 58, { viewport: { width: 1280, height: 800 } }], ['phone', 125, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]];
  try {
    for (const [label, seed, opts] of cases) {
      const context = await browser.newContext(opts);
      await context.route(game, (route) => route.fulfill({ contentType: 'text/html', body: html }));
      await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
      const page = await context.newPage(), errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(game);
      await page.locator('.mmList [data-mm="sim"]').click();
      await page.evaluate((s) => window.KM.seed(s), seed);
      await page.locator('[data-u="rand"]').click();
      await page.locator('#play').click();
      await page.locator('#krMode').waitFor({ state: 'visible' });
      const out = await page.evaluate((s) => window.KM.run(4, s), seed);
      check(out, `${label} (match ${seed})`);
      assert.deepEqual(errors, [], 'no page errors');
      await context.close();
    }
  } catch (e) { console.log('  FAIL ' + e.message); process.exitCode = 1; }
  await browser.close();
})();
