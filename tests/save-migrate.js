// Save repairs (audit R4): every repair an older save needs runs once in migrate(), when the save is loaded.
//  1. Each fixture loads with C.sv = 2 and its careers repaired (yr0, abilities, rivals, look, training hours, body).
//  2. Drawing the career screens never writes the save: opening Lily's and Bare's careers leaves it byte-for-byte unchanged.
//  3. Loading the repaired save again changes nothing (repairs are idempotent and saved at once).
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 8792;
const GAME = path.join(__dirname, '..', 'game', 'index.html');
const FIX = path.join(__dirname, 'fixtures');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

async function ready(page) {
  await page.waitForFunction(() => document.readyState === 'complete' && window.RT, null, { timeout: 15000 });
  await page.waitForTimeout(500);
}

async function one(browser, fx) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const save = fs.readFileSync(path.join(FIX, fx), 'utf8');
  await ctx.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('eli-career', s); sessionStorage.setItem('seeded', '1'); } }, save);
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await ready(page);
  const st = await page.evaluate(() => {
    const S = JSON.parse(localStorage.getItem('eli-career')), c = S.cm, e = S.ec;
    return {
      sv: S.sv,
      cm: c ? { yr0: !!c.yr0, ab: !!c.ab, prog: !!c.prog, pfix: c.pfix === 1, rivals: c.retired || Array.isArray(c.rivals), lk: ['youth', 'college', 'pro'].indexOf(c.lk) >= 0, tr: c.retired || !!c.tr, bd: c.retired || !!(c.bd && c.bd.h) } : null,
      ec: e ? { ab: !!e.ab, tr: !!e.tr, bd: !!(e.bd && e.bd.h) } : null,
    };
  });
  check(st.sv === 2, fx + ': saved with save version 2 after loading');
  if (st.cm) check(Object.keys(st.cm).every((k) => st.cm[k]), fx + ": Lily's career repaired on load " + JSON.stringify(st.cm));
  if (st.ec) check(Object.keys(st.ec).every((k) => st.ec[k]), fx + ": Bare's career repaired on load " + JSON.stringify(st.ec));
  // drawing screens must not write the save
  const before = await page.evaluate(() => localStorage.getItem('eli-career'));
  await page.evaluate(() => {
    window.__writes = 0; const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === 'eli-career') window.__writes++; return set.call(this, k, v); };
    for (let i = 0; i < 3; i++) { if (window.RT.ev('C.cm')) window.RT.ev('renderCM()'); if (window.RT.ev('C.ec')) window.RT.ev('renderEC()'); }
  });
  const w = await page.evaluate(() => window.__writes), after = await page.evaluate(() => localStorage.getItem('eli-career'));
  check(w === 0 && before === after, fx + ': drawing the career screens wrote nothing (' + w + ' writes)');
  // a second load of the repaired save changes nothing
  await page.reload({ waitUntil: 'load' }); await ready(page);
  const again = await page.evaluate(() => localStorage.getItem('eli-career'));
  const strip = (t) => { const o = JSON.parse(t); delete o.savedAt; return JSON.stringify(o); };
  check(strip(again) === strip(after), fx + ': loading the repaired save again changes nothing');
  check(!errs.length, fx + ': no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}

(async () => {
  const srv = await serve(GAME, PORT);
  const browser = await chromium.launch();
  try { for (const fx of fs.readdirSync(FIX).filter((f) => f.endsWith('.json')).sort()) await one(browser, fx); }
  finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' problem(s)' : '\nSave repair checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
