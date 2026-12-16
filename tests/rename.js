// Renaming players (Eli, Dec 16): Lily's partner and her rivals can be renamed on Team.
//  1. The ✎ after a name opens a box; Enter or Save keeps the new name, Escape or Cancel keeps the old one, an empty name is ignored.
//  2. The new name is her one home (the world player), so the partner card, the court-side line and the rivals list show it,
//     and it survives a reload. Former partners' history keeps the names it had.
//  3. A renamed player plays exactly as before: her defense splits come from the name she was made with (n0), so the same
//     seeded match gives the same result before and after.
// Computer and phone. Run: node tests/rename.js   (about 6 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8821, GAME = path.join(__dirname, '..', 'game', 'index.html');
const SAVE = fs.readFileSync(path.join(__dirname, 'fixtures', 'v107-lily-career.json'), 'utf8');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

// inside the page: the partner as a match player, her defense splits and one seeded match against a fixed team
const MATCH = `(function () {
  var c = C.cm, us = [cmAsPlayer(c, true), cmAsPlayer(ptView(c), false)];
  RT.seed(5); var them = makeOpp(5.5, 2, 'Ann Ash / Bo Birch', { g: 'f' });
  var M = seededSim(us, them, 2, autoPlan({ net: netOf('f', c.age) }), 'best3', 1234);
  return JSON.stringify({ ds: ['rd', 'dg', 'ef'].map(function (k) { return dsubOf(us[1], k); }), res: M.res, sets: M.sets, n: us[1].name });
})()`;

async function run(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [], L = lay.name + ': ';
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.evaluate((s) => { localStorage.setItem('eli-career', s); localStorage.setItem('volley-guide', '1'); localStorage.setItem('eli-cm-tab', 'team'); }, SAVE);
  const open = async () => {
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 });
    await page.evaluate(() => window.RT.ev("mmClose(); setTab('cm'); cmTab = 'team'; renderCM()"));
    for (let i = 0; i < 3; i++) await page.evaluate(() => { const x = document.getElementById('askSkip'); if (x && x.offsetParent) x.click(); });
    await page.evaluate(() => window.RT.ev("cmTab = 'team'; renderCM()"));
  };
  await open();
  const ev = (x) => page.evaluate((s) => window.RT.ev(s), x);
  const before = JSON.parse(await ev(MATCH)), old = await ev('ptView(C.cm).name'), exes = await ev('JSON.stringify(C.cm.exes || [])');
  const rn = (sel) => page.locator(sel + ' [data-act="rn"]').first();
  const tap = (l) => lay.phone ? l.tap() : l.click();

  await tap(rn('.pinfo')); await page.fill('#cmRn', 'Jo March'); await page.press('#cmRn', 'Escape');
  check(await ev('ptView(C.cm).name') === old && !(await page.$('#cmRn')), L + 'Escape keeps the old name');
  await tap(rn('.pinfo')); await page.fill('#cmRn', '   '); await tap(page.locator('[data-act="rnok"]'));
  check(await ev('ptView(C.cm).name') === old, L + 'an empty name is ignored');
  await tap(rn('.pinfo')); await page.fill('#cmRn', 'Jo March'); await page.press('#cmRn', 'Enter');
  check(await ev('ptView(C.cm).name') === 'Jo March', L + 'Enter renames her partner');
  check(/Jo March/.test(await page.textContent('.pinfo .dname')) && /Jo right|Jo left/.test(await page.textContent('#cmRoot')), L + 'the card and the court-side line show the new name');
  const sv = JSON.parse(await page.evaluate(() => localStorage.getItem('eli-career'))).cm, wp = sv.world.P.find((p) => p.i === sv.partner.wid);
  check(wp && wp.n === 'Jo March' && wp.n0 === old && !('name' in sv.partner), L + 'saved once, on her world player, with the name she was made with');
  check(await ev('JSON.stringify(C.cm.exes || [])') === exes, L + 'former partners keep their names');
  const after = JSON.parse(await ev(MATCH));
  check(after.n === 'Jo' && JSON.stringify(after.ds) === JSON.stringify(before.ds) && after.res === before.res && JSON.stringify(after.sets) === JSON.stringify(before.sets), L + 'she plays exactly as before (' + before.res + ' ' + JSON.stringify(before.sets) + ')');

  const hasRiv = await page.$('.rival [data-act="rn"]');
  if (hasRiv) {
    const rid = await page.getAttribute('.rival [data-act="rn"]', 'data-k');
    await tap(page.locator('.rival [data-act="rn"]').first()); await page.fill('#cmRn', 'Bea Quill'); await tap(page.locator('[data-act="rnok"]'));
    const rv = await ev('JSON.stringify({ w: wdById(C.cm.world, ' + (+rid) + ').n, r: C.cm.rivals.filter(function (r) { return r.pa === ' + (+rid) + ' || r.pb === ' + (+rid) + '; }).map(function (r) { var v = rvView(C.cm, r); return r.pa === ' + (+rid) + ' ? v.a : v.b; }) })');
    const R = JSON.parse(rv);
    check(R.w === 'Bea Quill' && R.r.length && R.r.every((x) => /Quill/.test(x)) && /Quill/.test(await page.textContent('.rival')), L + 'a rival is renamed, in the world and in the rivals list');
  } else check(false, L + 'the save has a rival to rename');

  await open();
  check(/Jo March/.test(await page.textContent('.pinfo .dname')), L + 'the new name is kept after a reload');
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
  console.log('\nrename: ok');
})();
