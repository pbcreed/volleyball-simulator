// Save-compatibility check. Loads game/index.html with each saved career in tests/fixtures,
// opens every mode, reloads, and fails on any page error or lost save. Also checks that
// a save exported from the Options menu imports back unchanged.
// Run: node tests/save-reload.js   (needs `npm install` once)
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const GAME = 'file://' + path.resolve(__dirname, '..', 'game', 'index.html');
const FIX = path.join(__dirname, 'fixtures');
const LAYOUTS = [
  { name: 'computer', viewport: { width: 1366, height: 860 } },
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];
const MODES = ['cm', 'sim'];   // Bare's rec career ('ec') was retired on 2026-12-09
const fails = [];
const fail = (msg) => { fails.push(msg); console.log('  FAIL ' + msg); };
// The one-time "confirm your body numbers" sheet opens when an older career is first opened; answer it with the estimates.
async function clearSheets(page) {
  for (let i = 0; i < 3; i++) {
    const skip = page.locator('#askSkip');
    if (await skip.count() && await skip.first().isVisible()) { await skip.first().click(); await page.waitForTimeout(250); } else break;
  }
}
// The game is ready once the page has loaded and the main menu is up. Waiting for that,
// plus a short settle for any follow-up render, replaces the old fixed 3 s pauses.
// (The body-measurements sheet can't open over the main menu: askMaybe() returns while it shows.)
async function ready(page) {
  try { await page.waitForFunction(() => document.readyState === 'complete' && !document.getElementById('menu').hidden, null, { timeout: 15000 }); } catch (e) {}
  await page.waitForTimeout(400);
}
async function openMenu(page) {
  await clearSheets(page);
  await page.evaluate(() => { if (document.getElementById('menu').hidden) document.getElementById('menuBtn').click(); });
}

async function run() {
  const browser = await chromium.launch();
  const fixtures = [null].concat(fs.readdirSync(FIX).filter((f) => f.endsWith('.json')).sort());
  const jobs = [];
  for (const lay of LAYOUTS) for (const fx of fixtures) jobs.push([lay, fx]);
  // Each combination has its own browser context (its own storage), so a few run side by side.
  const width = Math.max(1, +(process.env.SAVE_JOBS || 4));
  let next = 0;
  await Promise.all(Array.from({ length: width }, async () => { while (next < jobs.length) { const [lay, fx] = jobs[next++]; await one(browser, lay, fx); } }));
  await browser.close();
  console.log(fails.length ? '\n' + fails.length + ' problem(s) found' : '\nAll saves load, reload and round-trip cleanly');
  process.exit(fails.length ? 1 : 0);
}

async function one(browser, lay, fx) {
      const label = lay.name + ' / ' + (fx || 'new player');
      console.log(label);
      const ctx = await browser.newContext({ viewport: lay.viewport, isMobile: !!lay.isMobile, hasTouch: !!lay.hasTouch, acceptDownloads: true });
      // web fonts are optional (the game falls back to system fonts); don't let a slow font host hold up the check
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
      await page.goto(GAME, { waitUntil: 'load' });
      if (fx) {
        // seed the old save once, then reload (an init script could re-seed it on a later reload and hide a lost save)
        const save = fs.readFileSync(path.join(FIX, fx), 'utf8');
        await page.evaluate((s) => localStorage.setItem('eli-career', s), save);
        await page.reload({ waitUntil: 'load' });
      }
      await ready(page);
      if (!(await page.locator('#menu').isVisible())) fail(label + ': main menu did not open');
      // the body-measurements sheet belongs to a career, never to launching the game
      if (await page.locator('#askSkip').count() && await page.locator('#askSkip').first().isVisible()) fail(label + ': body measurements sheet opened on launch');
      await clearSheets(page);
      for (const m of MODES) {
        await openMenu(page);
        const btn = page.locator('.mmList [data-mm="' + m + '"]');
        if (!(await btn.count()) || !(await btn.first().isVisible())) continue;
        await btn.first().click();
        await page.waitForTimeout(700);
      }
      const before = await page.evaluate(() => localStorage.getItem('eli-career'));
      await page.reload({ waitUntil: 'load' });
      await ready(page);
      if (await page.locator('#askSkip').count() && await page.locator('#askSkip').first().isVisible()) fail(label + ': body measurements sheet opened again after it was answered');
      const after = await page.evaluate(() => localStorage.getItem('eli-career'));
      if (fx) {
        const orig = JSON.parse(fs.readFileSync(path.join(FIX, fx), 'utf8'));
        let got = null; try { got = JSON.parse(after); } catch (e) {}
        if (!got) fail(label + ': save missing after reload');
        else {
          if (orig.cm && !got.cm) fail(label + ": Lily's career lost on reload");
          if (orig.ec && JSON.stringify(got.ec) !== JSON.stringify(orig.ec)) fail(label + ": Bare's retired career changed on reload (it must be kept as saved)");
          if ((orig.matches || []).length && (got.matches || []).length < orig.matches.length) fail(label + ': match history shrank on reload');
          if (before !== after && before && after && JSON.parse(before).cm && !JSON.parse(after).cm) fail(label + ': career dropped between loads');
        }
      }
      if (errs.length) fail(label + ': page errors: ' + errs.slice(0, 3).join(' | '));
      // export -> import round trip (computer layout, real career only)
      if (lay.name === 'computer' && fx === 'v107-lily-career.json') await roundTrip(page, label);
      await ctx.close();
}

async function roundTrip(page, label) {
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await openMenu(page);
  await page.locator('.mmList [data-mm="opt"]').click();
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.locator('[data-mmo="export"]').click()]);
  const file = await dl.path();
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (pack.app !== 'eli-volley-career' || !pack.career || !pack.career.cm) return fail(label + ': exported save is incomplete');
  const original = await page.evaluate(() => localStorage.getItem('eli-career'));
  // wipe, then import the exported file
  await page.evaluate(() => { localStorage.setItem('eli-career', JSON.stringify({ roster: [], matches: [] })); });
  await page.reload({ waitUntil: 'load' }); await ready(page); await clearSheets(page);
  await openMenu(page);
  await page.locator('.mmList [data-mm="opt"]').click();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-mmo="import"]').click()]);
  await chooser.setFiles(file);
  await page.locator('[data-mmo="impgo"]').click({ timeout: 5000 });
  await page.waitForTimeout(600);
  await page.reload({ waitUntil: 'load' }); await ready(page); await clearSheets(page);
  const restored = await page.evaluate(() => localStorage.getItem('eli-career'));
  const a = JSON.parse(original), b = JSON.parse(restored);
  if (JSON.stringify(a.cm) !== JSON.stringify(b.cm)) fail(label + ": Lily's career changed after export and import");
  if ((a.matches || []).length !== (b.matches || []).length) fail(label + ': match history changed after export and import');
  // a non-save file must be refused without touching anything
  await openMenu(page);
  await page.locator('.mmList [data-mm="opt"]').click();
  const bad = path.join(path.dirname(file), 'not-a-save.json'); fs.writeFileSync(bad, '{"hello":1}');
  const [ch2] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-mmo="import"]').click()]);
  await ch2.setFiles(bad); await page.waitForTimeout(400);
  if (await page.locator('[data-mmo="impgo"]').count()) fail(label + ': a non-save file was offered for import');
  if (errs.length) fail(label + ': page errors during export/import: ' + errs.slice(0, 3).join(' | '));
  console.log('  export/import round trip checked');
}

run().catch((e) => { console.error(e); process.exit(1); });
