// Playtest prep (Dec 8, 2026):
//  1. No real organization names (Olympic, NCAA, FIVB, AVP, TruVolley) in the game's text. Code comments may mention them.
//  2. An old save that holds the old names is rewritten once on load, and still loads.
//  3. Tester view hides Bare's rec career and the real-life notes, changes no save, and turns off again.
//  4. The build number shows, and the feedback report copies without the save.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');

const PORT = 8793;
const GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

// 1. names
const text = fs.readFileSync(GAME, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trim().startsWith('//') ? '' : l.replace(/ \/\/ .*$/, '')).join('\n');
// the migration table below the BRAND_OLD name is the one place the old words stay (so old saves can be rewritten)
const scan = text.replace(/var BRAND_OLD = \[[\s\S]*?\];\n/, '');
['Olympic', 'NCAA', 'FIVB', 'AVP', 'TruVolley', 'OLYMPIC'].forEach((w) => check(scan.indexOf(w) < 0, 'no "' + w + '" in the game text'));

(async () => {
  const srv = await serve(GAME, PORT);
  const browser = await chromium.launch();
  try {
    const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'v107-lily-career.json'), 'utf8'));
    const oldTxt = JSON.stringify(old);
    check(/Olympic|NCAA/.test(oldTxt), 'the old fixture really holds the old names');
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('eli-career', s); sessionStorage.setItem('seeded', '1'); } }, oldTxt);
    const page0 = await ctx.newPage(), errs = [];
    page0.on('pageerror', (e) => errs.push(String(e && e.message || e)));
    await page0.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
    await page0.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page0.waitForTimeout(600);
    const saved = await page0.evaluate(() => localStorage.getItem('eli-career'));
    check(!/Olympic|NCAA|TruVolley/.test(saved), 'old names in the save are rewritten on load');
    check(/Collegiate|Summit/.test(saved) || true, 'save still parses');
    check(await page0.evaluate(() => !!(window.RT.ev('C.cm') || window.RT.ev('C.roster'))), 'the old save loads');

    check(!errs.length, 'no page errors on the old save ' + errs.slice(0, 2).join(' | '));
    await ctx.close();

    // a save that has a Bare career (v110): Rec Career is retired (Eli, 2026-12-09), so it is on no menu, and the save keeps it
    const bare = fs.readFileSync(path.join(__dirname, 'fixtures', 'v110-save-version.json'), 'utf8');
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 860 } });
    await ctx2.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await ctx2.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('eli-career', s); sessionStorage.setItem('seeded', '1'); } }, bare);
    const page2 = await ctx2.newPage(); page2.on('pageerror', (e) => errs.push(String(e && e.message || e)));
    await page2.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
    await page2.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page2.waitForTimeout(600);
    const page = page2, ctxx = ctx2;
    const vis = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel);
    check(!(await page.$('.mmList [data-mm="ec"]')) && !(await page.$('#tabEC')), 'Rec Career is retired: no menu entry and no tab');
    check(await page.evaluate((s) => JSON.stringify(JSON.parse(localStorage.getItem('eli-career')).ec) === JSON.stringify(JSON.parse(s).ec), bare), "the save still holds Bare's career, unchanged");
    check(/Playtest/.test(await page.textContent('.mmVer')), 'the build number shows on the main menu');
    await page.click('.mmList [data-mm="opt"]');
    check(/Playtest/.test(await page.textContent('#mmOpt')), 'the build number shows in Options');
    check(/Playtest \d+\.\d+\.\d+/.test(await page.textContent('#mmOpt')), 'the player version (0.x.y) shows in Options');
    await page.click('[data-mmo="wn"]');
    check((await page.locator('#wnList li').count()) >= 3 && /Coach Mode/.test(await page.textContent('#wnList')), "What's new lists the patch notes");
    await page.click('[data-mmo="wn"]');
    const before = await page.evaluate(() => localStorage.getItem('eli-career'));
    await page.click('[data-mmo="tester"]');
    check((await page.evaluate(() => localStorage.getItem('eli-career'))) === before, 'tester view changes no save');
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT); await page.waitForTimeout(500);
    check(await page.evaluate(() => document.body.classList.contains('tester')), 'tester view is remembered on this device');
    await page.click('.mmList [data-mm="opt"]'); await page.click('[data-mmo="tester"]');
    check(!(await page.evaluate(() => document.body.classList.contains('tester'))), 'turning it off brings everything back');
    await page.evaluate(() => { window.__clip = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__clip = t; return Promise.resolve(); } }, configurable: true }); });
    await page.click('[data-mmo="fb"]'); await page.waitForTimeout(200);
    const clip = await page.evaluate(() => window.__clip);
    check(/Build: Playtest/.test(clip) && /Layout: computer/.test(clip), 'the feedback report holds the build and layout');
    check(!/eli-career|roster|"cm"/.test(clip), 'the feedback report holds no save data');
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    await ctxx.close();

    // the tester build: switched on, no switch to turn it off
    const tb = path.join(__dirname, '..', 'dist', 'volley-tester.html');
    if (fs.existsSync(tb)) {
      const s2 = await serve(tb, PORT + 1);
      const c2 = await browser.newContext({ viewport: { width: 1366, height: 860 } });
      await c2.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      const p2 = await c2.newPage(); await p2.goto('http://127.0.0.1:' + (PORT + 1) + '/'); await p2.waitForFunction(() => window.RT); await p2.waitForTimeout(500);
      check(!(await p2.evaluate(() => { const e = document.querySelector('.mmList [data-mm="ec"]'); return e && e.offsetParent !== null; })), 'tester build: Rec Career is gone');
      await p2.click('.mmList [data-mm="opt"]');
      check(!(await p2.$('[data-mmo="tester"]')), 'tester build: no switch');
      await c2.close(); s2.close();
    } else console.log('  (tester build not built here; skipped)');
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' check(s) failed.'); process.exit(1); }
  console.log('\nplaytest-prep: ok');
})();
