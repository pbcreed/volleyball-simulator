// Richer school offers (docs/career-extras.md, stage 3): each college offer carries a scholarship share, the coach's style
// and a teammate from the school; a campus visit comes before she commits.
//  1. Offers at 17 have all three, repeatable from the career (no dice), shares by tier and ranking, the teammate a real
//     player at that school who will still be there.
//  2. The visit changes nothing in the career; Commit from the visit commits there.
//  3. Freshman year: the teammate heads the ask list and says yes, the scholarship pays into her NIL budget, the coach's
//     two skills train faster.
//  4. An old save with a commitment from before keeps it and plays as before. Computer and phone, no page errors.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8797, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const jsClick = (page, sel) => page.evaluate((q) => document.querySelector(q).click(), sel);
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
// a seeded career pressed through (first choice everywhere) until `stop` is true
const LOOP = (stop) => `(function () {
  var vis = function (b) { return b && b.offsetParent !== null && !b.disabled; };
  var order = ['#askSkip', '#cmStory [data-act="choice"]', '#cmStory [data-act="storyok"]', '#cmStory [data-act="recapok"]', '#cmOverlay [data-act]', '[data-act="choice"]', '[data-act="storyok"]', '[data-act="recapok"]', '[data-act="partner"]', '[data-act="recruit"]', '[data-act="specpick"]', '[data-act="speclater"]', '[data-act="enter"]', '[data-act="simall"]', '[data-act="sim"]', '[data-act="cont"]'];
  var first = function (sel) { var L = document.querySelectorAll(sel); for (var i = 0; i < L.length; i++) if (vis(L[i])) return L[i]; return null; };
  for (var s = 0; s < 30000; s++) { if (${stop}) return 'ok'; var b = null; for (var i = 0; i < order.length && !b; i++) b = first(order[i]); if (!b) return 'stuck at ' + C.cm.age + ' wk ' + C.cm.week; b.click(); }
  return 'too long'; })()`;
const toOffers = (page, seed) => ev(page, `RT.seed(${seed}), mmClose(), setTab('cm'), cmStart('allround'), ` + LOOP("C.cm.pending && C.cm.pending.type === 'recruit'"));

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const { ctx, page, errs } = await open(browser, { viewport: { width: 1366, height: 860 } });
    check(await toOffers(page, 4) === 'ok', 'a seeded career reaches its offer letters');
    const O = JSON.parse(await ev(page, 'JSON.stringify(C.cm.pending.opts.filter(function (o) { return !o.pro; }))'));
    check(O.length > 0 && O.every((o) => o.sch > 0 && o.sch <= 1 && CMC(o)), 'every college offer has a scholarship share and a coach (' + O.map((o) => o.tier + ' ' + Math.round(o.sch * 100) + '% ' + o.cs).join(', ') + ')');
    function CMC(o) { return ['def', 'serve', 'off', 'film'].includes(o.cs); }
    const tmOk = await ev(page, `(function () { var W = C.cm.world; return C.cm.pending.opts.filter(function (o) { return o.tm; }).every(function (o) { var p = W.P.filter(function (q) { return q.i === o.tm.wid; })[0]; return p && p.st === 'c' && p.sc === cmSchIdx(o.n) && W.y - p.by <= 19; }); })()`);
    check(O.some((o) => o.tm) && tmOk, 'teammates are real players at that school who will still be there next year');
    check(await ev(page, `(function () { var a = JSON.stringify(C.cm.pending.opts.map(function (o) { return o.pro ? o : cmOfferX(C.cm, CM_SCHOOLS.filter(function (s) { return s.n === o.n; })[0], cmRankFrac()); })); return a === JSON.stringify(C.cm.pending.opts); })()`), 'the extras are repeatable: drawn again, the same offers');
    check(await ev(page, `(function () { var c = C.cm, sh = function (t, fr) { return cmOfferX(c, CM_SCHOOLS.filter(function (s) { return s.tier === t; })[0], fr).sch; }; return sh('Solid', 0.5) > sh('Elite', 0.5) && sh('Elite', 0.05) > sh('Elite', 0.5); })()`), 'smaller programs and better-ranked recruits get bigger shares');
    check(await page.locator('[data-act="visit"]').count() === O.length && await page.locator('.letter .pc li').count() >= O.length * 2, 'each letter shows the extras and a Visit button');
    // the visit
    const snap = await ev(page, 'JSON.stringify(C.cm)');
    const i = O.findIndex((o) => o.tm) >= 0 ? O.findIndex((o) => o.tm) : 0;
    const idx = await ev(page, `C.cm.pending.opts.findIndex(function (o) { return o.n === ${JSON.stringify(O[i].n)}; })`);
    await jsClick(page, `[data-act="visit"][data-i="${idx}"]`); await page.waitForTimeout(150);
    check(await page.locator('.visit').count() === 1 && await page.locator('[data-act="vq"]').count() >= 2, 'the visit opens with the coach and questions');
    while (await page.locator('[data-act="vq"]').count()) { await jsClick(page, '[data-act="vq"]'); await page.waitForTimeout(80); }
    check(await page.locator('.visit .vline').count() >= 3, 'each question gets an answer (' + await page.locator('.visit .vline').count() + ' lines)');
    await jsClick(page, '[data-act="vback"]'); await page.waitForTimeout(100);
    check(await page.locator('.letter').count() > 0 && await ev(page, 'JSON.stringify(C.cm)') === snap, 'back to the letters, and the visit changed nothing');
    await jsClick(page, `[data-act="visit"][data-i="${idx}"]`); await page.waitForTimeout(100);
    await page.locator('.visit [data-act="recruit"]').evaluate((b) => b.click()); await page.waitForTimeout(150);
    check(await ev(page, 'C.cm.committed && C.cm.committed.n') === O[i].n, 'Commit from the visit commits to ' + O[i].n);
    // freshman year
    const nil0 = await ev(page, 'C.cm.nil || 0');
    check(await ev(page, LOOP("C.cm.stage === 'college' && C.cm.pending && C.cm.pending.type === 'partner'")) === 'ok', 'freshman year starts');
    const fr = JSON.parse(await ev(page, `JSON.stringify({ first: C.cm.pending.opts[0], nil: C.cm.nil, sch: C.cm.school.sch, cs: C.cm.school.cs, news: C.cm.news.slice(0, 8).map(function (n) { return n.t; }).join(' | ') })`));
    if (O[i].tm) check(fr.first.wid === O[i].tm.wid && fr.first.ask.p === 1 && fr.first.mate === 1 || /left .* before Lily arrived/.test(fr.news), 'the teammate heads her ask list and says yes (' + O[i].tm.n + ')');
    const want = Math.round(fr.sch * 1000) + (O[i].tier === 'Elite' ? 1500 : O[i].tier === 'Strong' ? 800 : 300);
    check(fr.nil - nil0 === want && /Scholarship \(\d+%\)/.test(fr.news), 'scholarship and signing deal paid into her NIL budget (+$' + (fr.nil - nil0) + ')');
    const cx = await ev(page, `(function () { var c = C.cm, k = CM_COACH[c.school.cs].sk[0], o = SK.filter(function (q) { return CM_COACH[c.school.cs].sk.indexOf(q) < 0; })[0]; return [cmCoachX(c, k), cmCoachX(c, o)].join(); })()`);
    check(cx === '1.1,1', "the coach's two skills train 10% faster there, the others as before");
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    // an old commitment (no extras) plays as before
    check(await ev(page, `(function () { var c = C.cm, s = c.school; c.school = { n: s.n, tier: s.tier, min: s.min, tb: s.tb, pb: s.pb, base: s.base }; var r = SK.every(function (k) { return cmCoachX(c, k) === 1; }); c.school = s; return r; })()`), 'a school saved before has no coach bonus');
    await ctx.close();

    // phone: the letters and the visit fit
    const P = await open(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    check(await toOffers(P.page, 4) === 'ok', 'phone: offer letters');
    await jsClick(P.page, '[data-act="visit"]'); await P.page.waitForTimeout(150);
    const vb = await P.page.locator('.visit').boundingBox();
    check(!!vb && vb.x >= 0 && vb.x + vb.width <= 390, 'phone: the visit fits the screen');
    check(!P.errs.length, 'phone: no page errors ' + P.errs.slice(0, 2).join(' | '));
    await P.ctx.close();
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\nschool-offers: ok');
})();
