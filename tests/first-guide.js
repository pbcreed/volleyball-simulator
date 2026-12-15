// First-five-minutes guide: shows on a new career start, can be skipped (button or Escape) at any step,
// never shows again once skipped or finished, and is stored on the device, not in the save.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8794, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

async function run(browser, lay, how) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(500);
  const shown = () => page.evaluate(() => { const b = document.getElementById('guideBox'); return !!b && !b.hidden && b.getBoundingClientRect().height > 0; });
  const L = lay.name + '/' + how + ': ';
  check(!(await shown()), L + 'not shown before a career starts');
  await page.click('[data-mm="cm"]'); await page.waitForTimeout(300);
  await page.click('[data-act="new"]'); await page.waitForTimeout(300);   // the real start button, so the birthday splash opens too
  const splash = () => page.evaluate(() => { const o = document.getElementById('cmOverlay'); return !!o && !o.hidden; });
  check(await splash() && !(await shown()), L + 'waits while the birthday splash is up');
  await page.click('#cmOverlay button[data-act="splashok"]'); await page.waitForTimeout(300);
  check(await shown(), L + 'shows when a new career starts, once the splash is closed');
  if (how === 'next') {
    const n = await page.evaluate(() => window.RT.ev('GUIDE_STEPS.length'));
    check(!(await page.$('#guideBox [data-gd="back"]')), L + 'no Back on the first step');
    await page.click('[data-gd="next"]'); await page.click('[data-gd="back"]');
    check(new RegExp('1 of ' + n).test(await page.textContent('#guideBox')), L + 'Back returns to the step before');
    for (let i = 0; i < n - 1; i++) { await page.click('[data-gd="next"]'); }
    check(new RegExp(n + ' of ' + n).test(await page.textContent('#guideBox')), L + 'walks through all ' + n + ' steps');
    await page.click('[data-gd="next"]');
  } else if (how === 'skip') { await page.click('[data-gd="next"]'); await page.click('[data-gd="skip"]'); }
  else { await page.click('[data-gd="next"]'); await page.keyboard.press('Escape'); }
  check(!(await shown()), L + 'goes away');
  check(await page.evaluate(() => localStorage.getItem('volley-guide')) === '1', L + 'remembered on this device');
  check(!/volley-guide/.test(await page.evaluate(() => localStorage.getItem('eli-career'))), L + 'not stored in the save');
  await page.evaluate(() => window.RT.ev("C.cm = null; CM = null; cmStart('setter')")); await page.waitForTimeout(300);
  check(!(await shown()), L + 'a second career does not show it again');
  check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}
(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const comp = { name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } }, ph = { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
    await run(browser, comp, 'next'); await run(browser, comp, 'skip'); await run(browser, ph, 'escape'); await run(browser, ph, 'skip');
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\nfirst-guide: ok');
})();
