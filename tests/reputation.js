// Reputation and the feed (docs/career-extras.md, stage 4; src/30e).
//  1. Repeatable: the same seeded career gives the same reputation week by week; it never draws dice of its own.
//  2. Finishes raise it (big events more), it fades weekly but not below what her ranking earns, a new level cuts it.
//  3. It pays sponsors (pro) and NIL (college) every week, gives one wildcard a season (youth, college and a tour qualifier
//     place that leaves the rest of the entry list as it was) and raises partner odds.
//  4. The feed: a fans' post after each event that never repeats the last one; rival and partner posts with their own senders.
//  5. A new career starts at 5; an older save gets a start once. The Career screen shows it, computer and phone, no errors.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve, DRIVE } = require('./lib-career');
const PORT = 8796, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const ev = (page, x) => page.evaluate((a) => window.RT.ev(a), x);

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
const run = (page, seed, age) => ev(page, `(function () { RT.seed(${seed}); mmClose(); setTab('cm'); cmStart('allround'); var log = [], orig = cmRepWeek;
  cmRepWeek = function (c) { var r = orig(c); log.push(c.rep); return r; };
  try { var d = (${DRIVE})(${age}, 20000); } finally { cmRepWeek = orig; }
  return { log: log.join(','), rep: C.cm.rep, stuck: d.log }; })()`);

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const { ctx, page, errs } = await open(browser, { viewport: { width: 1366, height: 860 } });
    // 1. repeatable
    const A = await run(page, 7, 15), B = await ev(page, `(function () { RT.seed(999); return 1; })()`) && await run(page, 7, 15);
    check(A.log === B.log && A.log.length > 100 && !A.stuck.length, 'the same career gives the same reputation every week (now ' + A.rep + ')');
    check(await ev(page, `(function () { var c = C.cm, r0 = rnd, n = 0; rnd = function () { n++; return r0(); }; try { var k = JSON.parse(JSON.stringify(c)); cmRepFin(k, { tier: 'local' }, 'champ'); cmRepWin(k, 99); cmRepWeek(k); cmRepAsk(k, { p: 0.5, why: [] }); cmWcCan(k); } finally { rnd = r0; } return n === 0; })()`), 'reputation draws no dice');
    // 2. how it moves
    const mv = JSON.parse(await ev(page, `(function () { var c = JSON.parse(JSON.stringify(C.cm)), o = {}; c.rep = 20;
      var a = JSON.parse(JSON.stringify(c)); cmRepFin(a, { tier: 'local' }, 'champ'); var b = JSON.parse(JSON.stringify(c)); cmRepFin(b, { tier: 'nationals' }, 'champ'); var e = JSON.parse(JSON.stringify(c)); cmRepFin(e, { tier: 'local' }, 'early');
      o.local = a.rep; o.nat = b.rep; o.early = e.rep;
      var f = JSON.parse(JSON.stringify(c)); f.rep = 60; f.stage = 'youth'; cmRepWeek(f); o.fade = f.rep;
      var g = JSON.parse(JSON.stringify(c)); g.rep = 1; g.stage = 'pro'; var CM0 = CM; CM = g; var fr = cmRankFrac(); cmRepWeek(g); CM = CM0; o.floor = g.rep; o.want = Math.round(70 * (1 - fr) * 10) / 10;
      var h = JSON.parse(JSON.stringify(c)); h.rep = 50; cmRepStage(h); o.stage = h.rep; return JSON.stringify(o); })()`));
    check(mv.nat > mv.local && mv.local > mv.early && mv.early > 20, 'a national title counts more than a local one, an early exit a little (' + [mv.nat, mv.local, mv.early].join(', ') + ' from 20)');
    check(mv.fade < 60 && mv.fade > 58, 'it fades a little each week (60 to ' + mv.fade + ')');
    check(mv.floor === mv.want, 'never below what her ranking earns (' + mv.floor + ')');
    check(mv.stage === 35, 'a new level cuts it to 70%');
    // 3. what it drives
    const money = JSON.parse(await ev(page, `(function () { var c = JSON.parse(JSON.stringify(C.cm)), CM0 = CM, o = {}; CM = c; try { c.rep = 75; c.stage = 'pro'; c.money = 0; cmRepWeek(c); o.pro = c.money; c.stage = 'college'; c.nil = 0; c.rep = 75; c.repLv = 9; cmRepWeek(c); o.nil = c.nil; c.stage = 'youth'; c.rep = 75; var m0 = c.money, n0 = c.nil; cmRepWeek(c); o.youth = c.money - m0 + c.nil - n0; } finally { CM = CM0; } return JSON.stringify(o); })()`));
    check(money.pro === 1125 && money.nil === 150 && money.youth === 0, 'reputation 75 pays $1,125 a week as a pro, $150 NIL in college, nothing in youth');
    const ask = JSON.parse(await ev(page, `(function () { var c = { rep: 90 }, d = { rep: 10 }; return JSON.stringify([cmRepAsk(c, { p: 0.5, why: [] }).p, cmRepAsk(d, { p: 0.5, why: [] }).p, cmRepAsk(c, { p: 1, why: [] }).p]); })()`));
    check(ask[0] === 0.7 && ask[1] === 0.38 && ask[2] === 1, 'players say yes more often to a better-known Lily (' + ask.join(', ') + ')');
    // youth wildcard: Junior Nationals without the ranking
    const wc = JSON.parse(await ev(page, `(function () { var c = C.cm, keep = JSON.stringify(c), o = {}; CM = c;
      var rk0 = cmRank; cmRank = function () { return 999; };
      try { c.week = 33; c.day = 0; c.ev = null; c.pending = null; c.inj = 0; c.evDone = {}; var N = cmEvents().filter(function (e) { return e.w === 33; })[0], q0 = cmQual(N);
        c.rep = 30; var a = cmEventNow(); c.rep = 60; var b = cmEventNow(); c.wc = { y: c.year, n: 1 }; var d = cmEventNow(); c.wc = null;
        o = { q0: q0, low: a.q, hi: b.q && b.wc === 1, used: d.q };
        document.querySelector('[data-act="tab"][data-v="home"]') && setTab('cm'); renderCM(); var btn = document.querySelector('[data-act="enter"]'); if (btn) { btn.click(); o.entered = !!(C.cm.ev && C.cm.ev.wc) && C.cm.wc && C.cm.wc.y === C.cm.year; }
      } finally { cmRank = rk0; C.cm = CM = JSON.parse(keep); renderCM(); } return JSON.stringify(o); })()`));
    check(!wc.q0 && !wc.low && wc.hi && !wc.used && wc.entered, 'a wildcard into Junior Nationals she missed by ranking: from 50, once a season, used on entering ' + JSON.stringify(wc));
    // tour wildcard: the last qualifier place, the rest of the list unchanged
    // (today's world rarely fills a Challenge or Elite16 list, so a smaller list stands in for a full one here)
    const tour = JSON.parse(await ev(page, `(function () { var W = C.cm.world, y = C.cm.year, wk = wdWk(y, 20), T = WD_TOUR.challenge, keep = { main: T.main, q: T.q, qa: T.qa }; Object.assign(T, { main: 8, q: 4, qa: 2 }); try {
      var en0 = wdTourEntry(W, 'challenge', y, wk, null), all = en0.dir.concat(en0.q);
      var lo = { ep: -1, o: 1 }, a = wdTourEntry(W, 'challenge', y, wk, lo), b = wdTourEntry(W, 'challenge', y, wk, Object.assign({ wc: 1 }, lo));
      var bl = b.dir.concat(b.q), al = all.slice(0, T.main + T.q);
      return JSON.stringify({ out: a.lily, st: b.lily, last: bl[bl.length - 1], same: JSON.stringify(bl.slice(0, -1)) === JSON.stringify(al.slice(0, -1)) }); } finally { Object.assign(T, keep); } })()`));
    check(tour.out === 'out' && tour.st === 'qual' && tour.last === 'L' && tour.same, 'on the tour a wildcard is the last qualifier place; every other team keeps its place ' + JSON.stringify(tour).slice(0, 120));
    // 4. the feed
    const feed = JSON.parse(await ev(page, `(function () { var c = JSON.parse(JSON.stringify(C.cm)), CM0 = CM; CM = c; var E = { name: 'Test Open', w: 20, tier: 'local', kind: 'tourney' };
      try { cmFeed(c, E, 'early'); var a = c.news[0].t; cmFeed(c, E, 'early'); var b = c.news[0].t; c.partner && cmFeed(c, E, 'champ');
        var who = [cmWho(a)[0], c.partner ? cmWho(c.news[0].t)[0] : ptFirst(c)]; if (!rvNow(c).length) cmRivals(c); var V = rvViews(c)[0]; cmFeedRival(c, V, true, 0); who.push(cmWho(c.news[0].t)[0]); } finally { CM = CM0; }
      return JSON.stringify({ a: a, b: b, who: who, pn: c.partner ? ptFirst(c) : who[1], rn: rvFirst(V.a) }); })()`));
    check(/^Fans: /.test(feed.a) && feed.a !== feed.b, 'a fans\' post after an event, never the same twice in a row ("' + feed.a.slice(6, 40) + '", "' + feed.b.slice(6, 40) + '")');
    check(feed.who[0] === 'Fans' && feed.who[1] === feed.pn && feed.rn && feed.who[2] === feed.rn + ' (rival)', 'posts come from Fans, her partner and the rival by name (' + feed.who.join(', ') + ')');
    // 5. start and old saves
    check(await ev(page, `(function () { RT.seed(3); cmStart('allround'); return C.cm.rep; })()`) === 5, 'a new career starts at 5');
    check(await ev(page, `(function () { var c = JSON.parse(JSON.stringify(C.cm)); delete c.rep; var C0 = C.cm; C.cm = c; try { migrate(); var r = c.rep; migrate(); return typeof r === 'number' && c.rep === r; } finally { C.cm = CM = C0; } })()`), 'an older save gets a start once');
    await ev(page, "cmTab = 'career', renderCM(), 1"); await page.waitForTimeout(200);
    check(await page.locator('.pinfo .tt', { hasText: 'Reputation' }).count() === 1, 'the Career screen shows her reputation with a tooltip');
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    await ctx.close();
    const P = await open(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ev(P.page, "RT.seed(3), mmClose(), setTab('cm'), cmStart('allround'), cmTab = 'career', renderCM(), 1"); await P.page.waitForTimeout(200);
    const bx = await P.page.locator('.pinfo .tt', { hasText: 'Reputation' }).boundingBox();
    check(!!bx && bx.x + bx.width <= 390, 'phone: reputation fits the Career screen');
    check(!P.errs.length, 'phone: no page errors ' + P.errs.slice(0, 2).join(' | '));
    await P.ctx.close();
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\nreputation: ok');
})();
