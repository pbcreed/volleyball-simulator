// Fixed career dice (Eli, Dec 9, pick 7B): what happens between matches depends only on the career so far. The same career
// with the same presses plays the same weeks whatever the page's own dice are doing, a reload re-rolls nothing, a press
// that draws no dice changes nothing, and two careers do not share dice.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8798, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const ev = (page, code) => page.evaluate((x) => window.RT.ev(x), code);
const START = "RT.seed(SEED); if (!$('menu').hidden) { mmClose(); } setTab('cm'); C.cm = null; CM = null; cmStart('setter'); var c0 = C.cm; c0.pending = null; c0.storyAfter = null; c0.recap = null; save(); renderCM(); 1";
const snap = (page) => ev(page, "JSON.stringify(C.cm, function (k, v) { return k === 'id' || k === 'nid' || k === 'seenId' ? undefined : v; })");
// presses the career's own buttons, first option every time, for `n` presses (events are entered and played by Lily)
const PRESS = (n) => `(function () {
  var order = ['#cmStory [data-act="choice"]', '#cmStory [data-act="storyok"]', '#cmStory [data-act="recapok"]', '[data-act="choice"]', '[data-act="storyok"]', '[data-act="recapok"]', '[data-act="partner"]', '[data-act="recruit"]', '[data-act="specpick"]', '[data-act="speclater"]', '[data-act="enter"]', '[data-act="simall"]', '[data-act="sim"]', '[data-act="next"]', '[data-act="cont"]'];
  for (var k = 0; k < ${n}; k++) {
    var sk = document.getElementById('askSkip'); if (sk && sk.offsetParent !== null) { sk.click(); continue; }
    var b = null; for (var i = 0; i < order.length && !b; i++) b = Array.prototype.filter.call(document.querySelectorAll(order[i]), function (x) { return x.offsetParent !== null && !x.disabled; })[0];
    if (!b) return 'stuck'; b.click();
  }
  return C.cm.year * 52 + C.cm.week;
})()`;

async function run(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { try { localStorage.setItem('volley-guide', '1'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [], L = lay.name + ': ';
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  const load = async () => { await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300); };
  const home = () => ev(page, "if (!$('menu').hidden) { mmClose(); } setTab('cm'); renderCM(); 1");
  await load();
  const N = 60;

  // A: the control career
  await ev(page, START.replace(/SEED/g, 21)); await ev(page, 'RT.seed(1); 1');
  const w0 = await ev(page, 'C.cm.year * 52 + C.cm.week'), born = await snap(page);
  const wA = await ev(page, PRESS(N)), A = await snap(page);
  check(typeof wA === 'number' && wA > w0 + 20, L + 'the control career plays on (' + (wA - w0) + ' weeks, record ' + JSON.parse(A).rec.w + '-' + JSON.parse(A).rec.l + ')');

  // B: the same career, the page's own dice somewhere else entirely (each career starts on a freshly opened page)
  await load(); await ev(page, START.replace(/SEED/g, 21)); check(await snap(page) === born, L + 'the same start gives the same new career');
  await ev(page, 'RT.seed(987654); for (var i = 0; i < 37; i++) rnd(); 1');
  await ev(page, PRESS(N));
  check(await snap(page) === A, L + 'the same presses give the same career, whatever the page\'s own dice are doing');

  // C: the same career with reloads and tab presses along the way
  await load(); await ev(page, START.replace(/SEED/g, 21)); await ev(page, 'RT.seed(5); 1');
  for (let i = 0; i < 4; i++) {
    await ev(page, PRESS(N / 4));
    await ev(page, "['train', 'cal', 'team', 'career', 'home'].forEach(function (t) { var b = document.querySelector('#cmNav [data-v=\"' + t + '\"]'); if (b) b.click(); }); 1");
    if (i < 3) { await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300); await home(); await ev(page, 'RT.seed(' + (100 + i) + '); 1'); }
  }
  const Csnap = await snap(page);
  if (Csnap !== A) { const a = JSON.parse(A), b = JSON.parse(Csnap); console.log('    differs in: ' + Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).join(', ')); }
  check(Csnap === A, L + 'reloads and looking at every tab along the way change nothing');

  // D: a different career has different dice
  await load(); await ev(page, START.replace(/SEED/g, 22)); await ev(page, 'RT.seed(1); 1'); await ev(page, PRESS(N));
  const D = JSON.parse(await snap(page)), a0 = JSON.parse(A);
  check(JSON.stringify(D.s) !== JSON.stringify(a0.s) || JSON.stringify(D.rec) !== JSON.stringify(a0.rec), L + 'another career does not share them');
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
  console.log('\ncareer-dice: ok');
})();
