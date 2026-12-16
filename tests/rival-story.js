// Rivals with a memory on screen (docs/rivals.md, Stage 1), on computer and phone. The rules are checked in tests/rivals.js.
//  1. Team shows the partner's and each rival's personality type, and opening it never changes the save.
//  2. A rival's "History and scouting" opens under her row: her saved meetings, the scouting notes, the pair's last 12 months.
//  3. A new meeting is kept after a reload and shows first.
//  4. The match-day box: before a rival (head-to-head and her line), before a former partner after a hard split,
//     before a final, and nothing before an ordinary match. Showing it changes nothing.
//  5. A former partner after a hard split has a row under Rivals; a warm goodbye has none.
//  6. A rival's line and a former partner's line get their own name in the inbox.
// Run: node tests/rival-story.js   (about 6 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve, DRIVE } = require('./lib-career');
const PORT = 8826, GAME = path.join(__dirname, '..', 'game', 'index.html');
const SAVE = fs.readFileSync(path.join(__dirname, 'fixtures', 'v141-lily-rivals-one-home.json'), 'utf8');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

async function run(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [], L = lay.name + ': ';
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.evaluate((s) => { localStorage.setItem('eli-career', s); localStorage.setItem('volley-guide', '1'); localStorage.setItem('eli-cm-tab', 'team'); }, SAVE);
  const ev = (x) => page.evaluate((s) => window.RT.ev(s), x);
  const open = async () => {
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 });
    await ev("mmClose(); setTab('cm'); cmTab = 'team'; renderCM()");
    for (let i = 0; i < 3; i++) await page.evaluate(() => { const x = document.getElementById('askSkip'); if (x && x.offsetParent) x.click(); });
    await ev("cmTab = 'team'; renderCM()");
  };
  await open();
  const tap = (l) => lay.phone ? l.tap() : l.click();

  // 1. types on Team, and no writes
  const snap = await ev('JSON.stringify(C.cm)');
  const n = JSON.parse(await ev("JSON.stringify({ rv: rvNow(C.cm).length, met: rvNow(C.cm).filter(function (r) { return r.last; }).length, ppl: rvViews(C.cm).reduce(function (a, v) { return a + 1 + (v.pb ? 1 : 0); }, 0), life: rvNow(C.cm)[0].k })"));
  check(await page.locator('.pinfo .cops').count() === 1, L + 'the partner card shows her personality type');
  check(n.rv >= 2 && await page.locator('.rival .cops').count() === n.ppl, L + 'each of the ' + n.rv + ' rivals shows her type and her partner\'s');
  check(n.life === 'life' && await page.locator('.rival').first().locator('.rchip').count() === 1 && /LIFELONG/.test(await page.locator('.rival').first().textContent()) && /EARNED/.test(await page.locator('.rival').nth(1).textContent()), L + 'the lifelong rival comes first, and each rival says what kind of rivalry it is');
  const heat = JSON.parse(await ev('JSON.stringify(rvNow(C.cm).map(function (r) { return rvHeat(C.cm, r); }))'));
  const hb = await page.locator('.rival .rvheat').allTextContents();
  check(hb.length === n.rv && hb.every((t, i) => t === 'Heat' + heat[i]) && /a win is worth reputation/.test(await page.locator('.rival .rvheat').first().getAttribute('data-tip')), L + 'each rival shows her heat (' + heat.join(', ') + '), with what the next meeting is worth in the tooltip');
  // 2. the history fold
  const folds = page.locator('.rival .rvpage');
  check(await folds.count() === n.rv, L + 'every rival has History and scouting under her row');
  for (let i = 0; i < n.rv; i++) await tap(folds.nth(i).locator('summary'));
  const rows = await page.locator('.rival .rvpage tbody tr').count(), txt = await page.locator('section.panel:has(.rival)').textContent();
  check(rows === n.met && /Scouted/.test(txt) && /(Their|Her) last 12 months/.test(txt) && (n.met === n.rv || /No meetings yet/.test(txt)), L + 'it lists her saved meetings (' + rows + '), the scouting notes and the pair\'s last 12 months');
  const box = await folds.first().locator('.box').boundingBox(), vw = lay.ctx.viewport.width;
  check(box && box.x >= 0 && box.x + box.width <= vw + 1, L + 'the history fits the screen');
  check(await ev('JSON.stringify(C.cm)') === snap, L + 'opening Team and the history changes nothing in the save');

  // 3. a new meeting is kept after a reload
  const first0 = JSON.parse(await ev('JSON.stringify(rvMeets(rvNow(C.cm)[0]).length)'));
  await ev("(function () { var c = C.cm, r = rvNow(c)[0], mt = { y: c.year, ev: 'Test Open', rd: 'Final', res: 'L', sets: '19-21, 21-18, 13-15' }; rvResult(c, r, false, mt); cmFeedRival(c, rvView(c, r), false, 0); save(); })()");
  await open();
  await tap(page.locator('.rival .rvpage summary').first());
  const first = await page.locator('.rival .rvpage tbody tr').first().textContent();
  const rows2 = await page.locator('.rival .rvpage').first().locator('tbody tr').count(), met0 = JSON.parse(await ev('JSON.stringify(rvMeets(rvNow(C.cm)[0]).length)'));
  check(/Test Open/.test(first) && /Lost/.test(first) && /13-15/.test(first) && rows2 === met0 && met0 === first0 + 1, L + 'a new meeting is kept after a reload, shows first and is listed once (' + rows2 + ' meetings)');
  const top = JSON.parse(await ev('JSON.stringify({ t: C.cm.news[0].t, who: cmWho(C.cm.news[0].t)[0] })'));
  check(/\(rival\): "/.test(top.t) && /\(rival\)$/.test(top.who), L + 'her line after the match is in the inbox under her name (' + top.t + ')');

  // 4. the match-day box
  const intro = JSON.parse(await ev(`(function () { var c = C.cm, r = rvNow(c)[0], s0 = JSON.stringify(c);
    var a = cmIntroHtml(c, {}, { riv: r.id, oppN: 'x', tid: r.pa + '-' + rvMate(c, r) }, 'Pool 1'), b = cmIntroHtml(c, {}, { riv: null, oppN: 'Ann Ash / Bo Birch', tid: '999991-999992' }, 'Final'), n = cmIntroHtml(c, {}, { riv: null, oppN: 'Ann Ash / Bo Birch', tid: '999991-999992' }, 'Pool 2');
    return JSON.stringify({ a: a, b: b, n: n, same: JSON.stringify(c) === s0, who: rvFirst(rvView(c, r).a) }); })()`));
  check(/RIVALS/.test(intro.a) && /Head-to-head/.test(intro.a) && /Test Open/.test(intro.a) && intro.a.indexOf(intro.who + ': "') > 0, L + 'before a rival: the head-to-head, last time and her line');
  // 4b. heat and a rival who adapts (Stage 4): on the match-day box and her page; a result moves reputation and Trust by the stakes shown
  const h4 = JSON.parse(await ev(`(function () { var c = C.cm, r = rvNow(c)[0]; r.h = 80; r.ha = cmAbsW(c);
    rvAdapt(r, { k: 6, ae: 5, att: 20, ace: 3, se: 1, sva: 12, blk: 0, dig: 4, ast: 6, sre: 1, rec: 12 });
    var S = rvStakes(c, r), s0 = JSON.stringify(c), box = cmIntroHtml(c, {}, { riv: r.id, oppN: 'x', tid: r.pa + '-' + rvMate(c, r) }, 'Pool 1'), same = JSON.stringify(c) === s0;
    cmTab = 'team'; renderCM(); save();
    return JSON.stringify({ S: S, box: box, same: same, big: rvBigOf(c, r, 0.35) }); })()`));
  check(/Heat <b>80<\/b>/.test(h4.box) && /worked on her hitting and leaned on her serve/.test(h4.box) && h4.same && h4.S.w.rep === 2.4 && h4.S.l.rep === 1.2 && h4.S.w.tru === 2 && h4.S.l.tru === 1 && h4.big === 0.75, L + 'before a rival at heat 80: the heat, what she changed since last time, and the stakes (' + JSON.stringify(h4.S) + ')');
  await tap(page.locator('.rival .rvpage summary').first());
  check(/worked on her hitting and leaned on her serve/.test(await page.locator('.rival .rvpage').first().textContent()), L + 'her page says what she has worked on since the last meeting');

  check(/FINAL/.test(intro.b) && /First time against this team/.test(intro.b) && intro.n === '' && intro.same, L + 'before a final: Lily\'s record against that team; nothing before an ordinary match; showing it changes nothing');

  // 5. former partners
  const ex = JSON.parse(await ev(`(function () { var c = C.cm, W = c.world, used = {}; rvViews(c).forEach(function (v) { used[v.pa] = used[v.pb] = 1; });
    var P = W.P.filter(function (p) { return p.st === 'p' && !used[p.i] && p.i !== c.partner.wid; });
    c.exes = [{ wid: P[0].i, n: P[0].n, y0: 2045, y1: 2047, w: 30, l: 20, t: 1, best: 'Champion', gm: 0, gn: 0, end: 'hard' }, { wid: P[1].i, n: P[1].n, y0: 2044, y1: 2044, w: 5, l: 9, t: 0, best: null, gm: 0, gn: 0, end: 'warm' }];
    renderCM();
    var io = cmIntroHtml(c, {}, { riv: null, oppN: 'x', tid: P[0].i + '-' + P[2].i }, 'Pool 1'), iw = cmIntroHtml(c, {}, { riv: null, oppN: 'x', tid: P[1].i + '-' + P[2].i }, 'Pool 1');
    rvExMeet(c.exes[0], true, { y: c.year }); var L = rvExPost(c, c.exes[0], true); cmNews(L.who + ' (former partner): "' + L.t + '"');
    return JSON.stringify({ hard: P[0].n, warm: P[1].n, io: io, iw: iw, who: cmWho(c.news[0].t)[0] }); })()`));
  const rtxt = await page.locator('section.panel:has(.rival)').textContent();
  check(rtxt.indexOf(ex.hard) >= 0 && /Former partner/.test(rtxt) && rtxt.indexOf(ex.warm) < 0, L + 'a former partner after a hard split has a row under Rivals; a warm goodbye has none');
  check(/FORMER PARTNER/.test(ex.io) && /Since the split/.test(ex.io) && ex.iw === '' && /\(former partner\)$/.test(ex.who), L + 'she gets the match-day box and her own name in the inbox; a warm goodbye gets neither');
  // 6. Stage 4 in a played career (computer only): each rival match moves reputation by the stakes its heat set, heat
  //    rises with the meeting, and she adapts. A fresh seeded career played to 16 through the real buttons.
  if (!lay.phone) {
    const P = JSON.parse(await ev(`(function () { RT.seed(9); localStorage.setItem('volley-guide', '1'); mmClose(); setTab('cm'); cmStart('allround');
      var L = [], o1 = rvStakes, o2 = rvHeatAdd, pend = null;
      rvStakes = function (c, r) { var S = o1(c, r); pend = { S: S, rep0: cmRep(c), h0: rvHeat(c, r) }; return S; };
      rvHeatAdd = function (c, r, last, ko) { var out = o2(c, r, last, ko); if (pend) { pend.rep1 = cmRep(c); pend.win = last.res === 'W'; pend.h1 = out; L.push(pend); pend = null; } return out; };
      try { (${DRIVE})(16, 60000); } finally { rvStakes = o1; rvHeatAdd = o2; }
      var c = C.cm;
      return JSON.stringify({ L: L, ad: c.rivals.filter(function (r) { return r.ad; }).map(function (r) { var t = 0; Object.keys(r.ad).forEach(function (k) { t += r.ad[k]; }); return t; }), news: c.news.filter(function (n) { return /Heat \\d+: reputation/.test(n.t); }).length, meet: RV_HEAT.meet }); })()`));
    const r1 = (v) => Math.round(v * 10) / 10;
    const okRep = P.L.every((x) => x.win ? Math.abs(x.rep1 - r1(Math.min(100, x.rep0 + x.S.w.rep * (1 - x.rep0 / 120)))) < 0.11 : Math.abs(x.rep1 - r1(Math.max(0, x.rep0 - x.S.l.rep))) < 0.11);
    check(P.L.length >= 5 && okRep, L + 'a played career: ' + P.L.length + ' rival matches, each moved reputation by exactly the stakes its heat set');
    check(P.L.every((x) => x.h1 >= Math.min(100, x.h0 + P.meet)) && P.L.some((x) => x.h0 >= 40), L + 'every meeting raised the heat (highest before a match: ' + Math.max.apply(null, P.L.map((x) => x.h0)) + ')');
    check(P.ad.length >= 1 && P.ad.every((t) => t === 0) && P.news >= 1, L + 'rivals adapted (' + P.ad.length + '), each with shifts that add up to zero; the inbox says what the heat was worth');
  }
  check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}
(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    await run(browser, { name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } });
    await run(browser, { name: 'phone', phone: true, ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\nrival-story: ok');
})();
