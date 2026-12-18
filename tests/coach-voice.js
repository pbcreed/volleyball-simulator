// Coach mode, the coach's voice (docs/coach-mode.md, Stage 4): in a watched match of the pair the coach talks only in the
// real windows: a time-out (called with the Timeout button, or the one the pair calls itself) and the break between sets.
//  1. Timeout opens the talk and holds the match; Cancel changes nothing.
//  2. A called time-out with a new instruction: the rallies already played stay, the time-out is in the next rally, the
//     plan carries the instruction, the match's recipe (what Skip plays) is untouched, and the same call on a fresh copy
//     of the match gives the same match.
//  3. Between sets the talk opens by itself; "No change" leaves the match exactly as it was; an instruction replays the
//     rest from the next set's first serve, repeatably.
//  4. The pair's record gets the match that was played, and the talk is closed.
//  5. Timeout pressed while a talk is open changes nothing (a second talk left the match paused when it closed).
// Run: node tests/coach-voice.js   (about 25 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8811, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const ev = (page, code) => page.evaluate((a) => window.RT.ev(a), code);
// a seeded coach's career and a button-free way to pass weeks (stops when the pair's match waits)
const START = "(function () { if (!$('menu').hidden) mmClose(); setTab('co'); coNew('Coach T', SEED); return 1; })()";
const PRESS = (n) => "(function () { var c = C.co, r = ''; for (var i = 0; i < " + n + "; i++) { r = coStepWeek(c); if (r === 'need') break; } save(true); renderCO(); return r; })()";
const PAIR = "(function () { var c = C.co; var d = coDivs(null)[1], G = coGroup(c, d), a = G[Math.floor(G.length / 2)], b = G.filter(function (p) { return p.by === a.by && p !== a; })[3]; coPair(c, a.i, b.i); c.coach.stop = 1; save(true); renderCO(); return 1; })()";
// the watched match, in one line: what was played so far and what the rest holds
const MST = "JSON.stringify((function () { var M = play.M, h = function (a) { return hashN(JSON.stringify(a.map(function (r) { return [r.set, r.score, r.win, r.to, r.text]; }))); }; return { ri: play.ri, n: M.rallies.length, all: h(M.rallies), res: M.res, sets: JSON.stringify(M.sets), paused: paused, open: !!coTK, kind: coTK ? coTK.kind : '', k: coTK ? coTK.k : -1, toReq: !!play.toReq, done: !!play.done, plan: [current.plan.serve, current.plan.off, current.plan.opt].join('/'), recipe: (function () { var w = coWaits(C.co); return w ? [w.S.plan.serve, w.S.plan.off, w.S.plan.opt].join('/') : ''; })(), set: play.ri ? M.rallies[play.ri - 1].set : 0, feed: /Coach: /.test(document.getElementById('arena').textContent) }; })())";
const HEAD = (k) => "(function () { var M = play.M; return hashN(JSON.stringify(M.rallies.slice(0, " + k + ").map(function (r) { return [r.set, r.score, r.win, r.text]; }))); })()";

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    for (const lay of [{ name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const L = lay.name + ': ', ctx = await browser.newContext(lay.ctx), errs = [];
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await ctx.addInitScript(() => { try { localStorage.setItem('volley-guide', '1'); } catch (e) {} });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
      await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      await ev(page, START.replace(/SEED/g, 21)); await ev(page, 'RT.seed(1); 1'); await ev(page, PAIR);
      const mst = async () => JSON.parse(await ev(page, MST));
      const waits = async () => JSON.parse(await ev(page, "JSON.stringify((function () { var w = coWaits(C.co); return w ? { len: w.S.len, key: w.S.key } : null; })())"));
      // to a match day whose next match is best of three (the pool matches are one set), skipping the ones before
      let w = null;
      for (let i = 0; i < 400 && !(w && w.len === 'best3'); i++) { w = await waits(); if (w && w.len !== 'best3') { await ev(page, 'coAnswer(C.co, null); 1'); w = null; } else if (!w && await ev(page, PRESS(2)) === 'stuck') break; }
      check(!!w && w.len === 'best3', L + 'the pair reaches a best-of-three match');
      if (!w) { await ctx.close(); continue; }
      const dk0 = await ev(page, "JSON.stringify(C.co.dk)");
      const skip = JSON.parse(await ev(page, "JSON.stringify((function () { var M = coMatchSim(coWaits(C.co).S); return { res: M.res, sets: JSON.stringify(M.sets), all: hashN(JSON.stringify(M.rallies.map(function (r) { return [r.set, r.score, r.win, r.to, r.text]; }))) }; })())"));
      await ev(page, "renderCO(); 1"); await page.waitForTimeout(100);
      await page.locator('.coday [data-co=watch]').click();
      await page.waitForFunction(() => { const a = document.getElementById('arena'); return a && !a.hidden; }, null, { timeout: 8000 });
      await ev(page, 'speed = 40; 1');
      // plays on until `fn(state)` holds; the pair's own time-outs on the way get "No change"
      const until = async (fn, ms) => { const t0 = Date.now(); for (;;) { const s = await mst(); if (fn(s)) return s; if (s.done || Date.now() - t0 > (ms || 20000)) return null; if (s.open && s.kind === 'to') await page.locator('#coTalk [data-ct=no]').click(); await page.waitForTimeout(40); } };

      // 1. the Timeout button opens the talk; Cancel changes nothing
      const a0 = await until((s) => s.ri >= 3 && !s.open && s.set === 0);
      check(!!a0 && a0.all === skip.all, L + 'left alone, the watched match is the match Skip gives');
      await page.locator('#toBtn').click(); await page.waitForTimeout(80);
      const a1 = await mst();
      check(a1.open && a1.kind === 'call' && a1.paused && await page.locator('#coTalk .sheet').isVisible(), L + 'Timeout opens the coach\'s talk and holds the match');
      check(await page.locator('#coTalk [data-ct^="serve:"]').count() === 3 && await page.locator('#coTalk [data-ct^="off:"]').count() === 3 && await page.locator('#coTalk [data-ct^="opt:"]').count() === 3, L + 'the talk offers serve, attack and on-two instructions');
      check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), L + 'the talk fits the screen');
      await page.locator('#coTalk [data-ct=no]').click(); await page.waitForTimeout(60);
      const a2 = await mst();
      check(!a2.open && !a2.paused && !a2.toReq && a2.all === skip.all && a2.plan === a1.plan, L + 'Cancel calls no time-out and changes nothing');

      // 2. a called time-out with a new serve instruction
      await ev(page, 'setPause(true); 1');
      const b0 = await mst(), serve0 = b0.plan.split('/')[0], pickS = serve0 === 'tough' ? 'safe' : 'tough';
      await page.locator('#toBtn').click(); await page.waitForTimeout(60);
      await page.locator('#coTalk [data-ct="serve:' + pickS + '"]').click();
      check(await page.locator('#coTalk [data-ct="serve:' + pickS + '"]').getAttribute('aria-pressed') === 'true', L + 'a tapped instruction is marked');
      await page.locator('#coTalk [data-ct=go]').click(); await page.waitForTimeout(60);
      await ev(page, 'setPause(false); 1');
      const b1 = await until((s) => s.ri > b0.ri && !s.toReq && !s.open);
      const kTo = JSON.parse(await ev(page, "JSON.stringify((function () { var M = play.M, k = -1; M.rallies.forEach(function (r, i) { if (k < 0 && i >= " + b0.ri + " && r.to === 0) k = i; }); return { k: k, head: hashN(JSON.stringify(M.rallies.slice(0, k).map(function (r) { return [r.set, r.score, r.win, r.to, r.text]; }))) }; })())"));
      const skipHead = await ev(page, "(function () { var M = coMatchSim(coWaits(C.co).S); return hashN(JSON.stringify(M.rallies.slice(0, " + kTo.k + ").map(function (r) { return [r.set, r.score, r.win, r.to, r.text]; }))); })()");
      check(!!b1 && kTo.k >= b0.ri && kTo.k <= b0.ri + 1 && kTo.head === skipHead, L + 'the time-out is called at the next serve and the rallies before it stay as played');
      check(!!b1 && b1.plan.split('/')[0] === pickS && b1.recipe.split('/')[0] === serve0 && b1.feed, L + 'the pair carries the instruction (serve ' + pickS + '), the match\'s recipe is untouched, and the feed says what the coach said');
      const again = await ev(page, "(function () { var S = coWaits(C.co).S, M = coMatchSim(S), P = {}; Object.keys(S.plan).forEach(function (k) { P[k] = S.plan[k]; }); P.serve = '" + pickS + "'; matchResim(M, " + kTo.k + ", 'timeout', P, 2, S.len); return hashN(JSON.stringify(M.rallies.map(function (r) { return [r.set, r.score, r.win, r.to, r.text]; }))); })()");
      check(!!b1 && again === b1.all, L + 'the same call on a fresh copy of the match gives the same match');

      // 3. between sets
      const c0 = await until((s) => s.open && s.kind === 'set', 30000);
      check(!!c0 && c0.paused && c0.set === 0 && /BETWEEN SETS/.test(await page.locator('#coTalk .sheeth').textContent()), L + 'the talk opens by itself between sets and holds the match');
      if (c0) {
        // Timeout pressed while this talk is open does not open a second one (it used to, and the match stayed paused after: Dec 17 playtest)
        await page.evaluate(() => document.getElementById('toBtn').click()); await page.waitForTimeout(60);
        check(await ev(page, "coTK ? coTK.kind + (coTK.was ? ':was paused' : '') : 'none'") === 'set', L + 'Timeout pressed during the talk leaves the talk as it is');
        await page.locator('#coTalk [data-ct=no]').click(); await page.waitForTimeout(60);
        const c1 = await mst();
        check(!c1.open && c1.all === c0.all && c1.plan === c0.plan, L + '"No change" leaves the match exactly as it was');
        // the same window again, by hand, this time with an instruction
        await ev(page, "setPause(true); play.coAt = -1; 1");
        const c2 = await mst();
        if (c2.ri === c0.k && !c2.open) {
          await ev(page, "coTalk('set'); 1");
          const off0 = c2.plan.split('/')[1], pickO = off0 === 'power' ? 'place' : 'power', head0 = await ev(page, HEAD(c0.k));
          await page.locator('#coTalk [data-ct="off:' + pickO + '"]').click();
          await page.locator('#coTalk [data-ct=go]').click(); await page.waitForTimeout(60);
          const c3 = await mst(), head1 = await ev(page, HEAD(c0.k));
          const first = JSON.parse(await ev(page, "JSON.stringify((function () { var r = play.M.rallies[" + c0.k + "]; return r ? { set: r.set, sum: r.score[0] + r.score[1] } : null; })())"));
          check(head0 === head1 && c3.plan.split('/')[1] === pickO && first && first.set === 1 && first.sum === 1, L + 'an instruction between sets keeps set 1 as played and replays from the first serve of set 2 (attack ' + pickO + ')');
          const again2 = await ev(page, "(function () { var S = coWaits(C.co).S, M = coMatchSim(S), P = {}; Object.keys(S.plan).forEach(function (k) { P[k] = S.plan[k]; }); P.serve = '" + pickS + "'; matchResim(M, " + kTo.k + ", 'timeout', P, 2, S.len); P.off = '" + pickO + "'; matchResim(M, " + c0.k + ", 'talk', P, 2, S.len); return hashN(JSON.stringify(M.rallies.map(function (r) { return [r.set, r.score, r.win, r.to, r.text]; }))); })()");
          check(again2 === c3.all, L + 'the same two talks on a fresh copy give the same match');
          await ev(page, 'setPause(false); 1');
        } else check(false, L + 'the set break could be reopened for the instruction check (ri ' + c2.ri + ', k ' + c0.k + ')');
      }

      // 4. the match that was played is the one in the pair's record; no dice moved
      const fin = await mst();
      await page.evaluate(async () => { const t0 = Date.now(); while (Date.now() - t0 < 25000) { const d = document.getElementById('cmDone'); if (d && d.offsetParent !== null) { d.click(); return; } const no = document.querySelector('#coTalk [data-ct=no]'); if (no) no.click(); const sk = document.getElementById('skip'); if (sk && sk.offsetParent !== null) sk.click(); await new Promise((r) => setTimeout(r, 120)); } });
      await page.waitForTimeout(300);
      const end = JSON.parse(await ev(page, "JSON.stringify((function () { var c = C.co, pr = c.coach.pairs[0], m = pr.ms.slice(-1)[0]; return { last: m, busy: coBusy, tab: $('mainWrap').dataset.tab === 'co' ? 'coach' : '', dk: JSON.stringify(c.dk), talk: !!coTK, hid: !document.getElementById('coTalk') || document.getElementById('coTalk').hidden }; })())"));
      const played = JSON.parse(fin.sets).map((s) => s[0] + '-' + s[1]).join(', ');
      check(!end.busy && end.tab === 'coach' && end.last && String(end.last.sets) === played, L + 'the pair\'s record holds the match that was played (' + (end.last ? end.last.res + ' ' + end.last.sets : 'none') + ')');
      check(end.dk === dk0 && end.hid && !end.talk, L + 'the talk is closed');
      check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-voice: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
