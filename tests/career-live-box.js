// The live score box (career clock step 6): while the clock runs through a match day, Lily's match plays in a small box,
// rally by rally. It is the watched match itself: "Watch from here" opens it at the same rally and score, left alone or
// skipped it ends exactly as watching it to the end would, pausing the clock pauses it, and closing the game mid-box
// reopens the match where the box was. Computer and phone.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8798, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const waitFor = async (page, code, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate((x) => window.RT.ev(x), code)) return true; await page.waitForTimeout(40); } return false; };
// a seeded career, Continue to its first event, entered; the clock paused at speed 3
const TO_EVENT = "RT.seed(11); if (!$('menu').hidden) { mmClose(); } setTab('cm'); C.cm = null; CM = null; cmStart('setter'); var c = C.cm, n = 0; c.pending = null; c.storyAfter = null; c.recap = null; while (n++ < 30) { cmContinue(); c = C.cm; if (cmEvWaits(c)) break; c.pending = null; c.storyAfter = null; c.recap = null; } CLK.on = false; CLK.sp = 3; CLK_MS = [70, 25, 8]; BOX_MS = [150, 70, 25]; renderCM(); 1";
const snap = "JSON.stringify(C.cm, function (k, v) { return k === 'id' || k === 'nid' || k === 'seenId' ? undefined : v; })";

async function run(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { try { localStorage.setItem('volley-guide', '1'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [], L = lay.name + ': ';
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  const ev = (code) => page.evaluate((x) => window.RT.ev(x), code);
  const load = async () => { await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300); };
  const tap = (sel) => page.evaluate((s) => { const b = Array.prototype.filter.call(document.querySelectorAll(s), (x) => x.offsetParent !== null)[0]; if (!b) throw new Error('not on screen: ' + s); b.click(); }, sel);
  const toEvent = async () => { await ev(TO_EVENT); const sk = await page.$('#askSkip'); if (sk && await sk.isVisible()) await sk.click(); await tap('[data-act="enter"]'); };
  await load();

  // 1. the box plays the match while the clock runs
  await toEvent();
  check(!(await ev('!!BOX')), L + 'no box while the clock is paused');
  await tap('[data-act="clkgo"]');
  check(await waitFor(page, '!!BOX && BOX.k >= 5', 8000), L + 'with the clock running, the match plays in the box, rally by rally');
  check(await page.evaluate(() => { const b = document.getElementById('liveBox'); const r = b && b.getBoundingClientRect(); return !!b && !b.hidden && r.width > 0 && r.bottom <= innerHeight && /\d+\s*-\s*\d+/.test(b.textContent); }), L + 'the box is on screen with the score');
  check(await ev("clkLabel(C.cm)") === 'Match', L + 'the clock says a match is on');
  check(await ev("JSON.parse(localStorage.getItem('eli-career-match')).k === BOX.k"), L + 'the match is saved at the box\'s rally');
  await tap('[data-act="clkgo"]'); const kP = await ev('BOX.k'); await page.waitForTimeout(400);
  check(await ev('BOX.k') === kP && /PAUSED/.test(await page.evaluate(() => document.getElementById('liveBox').textContent)), L + 'pausing the clock pauses the box');
  await page.screenshot({ path: '/tmp/live-box-' + lay.name + '.png' });

  // 2. "Watch from here" opens the same match at the same rally
  const at = JSON.parse(await ev("JSON.stringify({ k: BOX.k, sc: BOX.M.rallies[BOX.k - 1].score, R: BOX.M.rallies.map(function (r) { return r.score.join('-') + ':' + r.set; }).join(',') })"));
  await page.evaluate(() => document.querySelector('#liveBox [data-act="boxwatch"]').click());
  await page.waitForTimeout(300);
  const W = JSON.parse(await ev("JSON.stringify({ busy: cmBusy, ri: play && play.ri, score: $('score').textContent, R: play && play.M.rallies.map(function (r) { return r.score.join('-') + ':' + r.set; }).join(','), box: !!BOX })"));
  check(W.busy && !W.box && W.ri === at.k && W.score === at.sc[0] + ' - ' + at.sc[1], L + 'Watch from here opens the match at the box\'s rally and score (' + W.score + ', rally ' + W.ri + ')');
  check(W.R === at.R, L + 'and it is the same match, rally for rally');
  check(await page.evaluate(() => document.getElementById('liveBox').hidden), L + 'the box hides while the match is watched');

  // 3. left alone, skipped, or watched to the end: the same match and the same career afterwards
  const outcome = async (how) => {
    await load(); await toEvent(); await tap('[data-act="clkgo"]');
    await waitFor(page, '!!BOX && BOX.k >= 3', 8000); await tap('[data-act="clkgo"]');
    if (how === 'skip') await page.evaluate(() => document.querySelector('#liveBox [data-act="boxend"]').click());
    else if (how === 'watch') { await page.evaluate(() => document.querySelector('#liveBox [data-act="boxwatch"]').click()); await page.waitForTimeout(200); await ev('skipToEnd(); 1'); await page.waitForTimeout(200); await page.evaluate(() => document.getElementById('cmDone').click()); }
    else { await ev('var _be = cmBoxEnd; cmBoxEnd = function () { CLK.on = false; _be(); cmBoxEnd = _be; }; 1'); await tap('[data-act="clkgo"]'); await waitFor(page, "C.cm.ev && C.cm.ev.log.length >= 1", 20000); }   // pause as it ends, before the next round starts
    await page.waitForTimeout(200);
    return ev("(function () { var c = C.cm; return JSON.stringify({ log: c.ev ? c.ev.log.length : -1, res: c.ev && c.ev.log[0], mres: localStorage.getItem('eli-career-match'), s: c.s, xp: c.xp, rec: c.rec, ab: c.ab, news: c.news.length }); })()").then(JSON.parse);
  };
  const A = await outcome('alone'), S = await outcome('skip'), Wt = await outcome('watch');
  check(A.log === 1 && A.mres === null, L + 'left alone, the match ends and its result counts once (' + JSON.stringify(A.res) + ')');
  check(JSON.stringify(S) === JSON.stringify(A), L + 'skipping gives exactly the same result and career'); if (JSON.stringify(S) !== JSON.stringify(A)) console.log(JSON.stringify(A).slice(0, 600) + '\n' + JSON.stringify(S).slice(0, 600) + '\n' + JSON.stringify(Wt).slice(0, 600));
  check(JSON.stringify(Wt) === JSON.stringify(A), L + 'watching it to the end from the box gives exactly the same result and career');

  // 4. closing the game mid-box reopens the match where the box was
  await load(); await toEvent(); await tap('[data-act="clkgo"]'); await waitFor(page, '!!BOX && BOX.k >= 6', 8000); await tap('[data-act="clkgo"]');
  const kR = await ev('BOX.k'), scR = await ev("BOX.M.rallies[BOX.k - 1].score.join(' - ')");
  await load(); await ev("if (!$('menu').hidden) { mmClose(); } setTab('cm'); renderCM(); 1"); await page.waitForTimeout(500);
  check(await ev('cmBusy && play && play.ri') === kR && await ev("$('score').textContent") === scR, L + 'after closing the game, the match reopens at the box\'s rally (' + scR + ')');
  check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}
(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    await run(browser, { name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } });
    await run(browser, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\ncareer-live-box: ok');
})();
