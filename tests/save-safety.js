// Save safety (audit fix R2):
//  1. When this device refuses a write (storage full or blocked), a warning shows until a later write works.
//  2. On claude.ai, the newer of the device copy and the account copy wins on load (by `savedAt`),
//     and a newer device copy is sent up to the account. Without `savedAt` on either side, the account wins as before.
// The claude.ai database is replaced by a small fake (window.claude.use('db')).
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const path = require('node:path');

const PORT = 8791;
const GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const career = (name, savedAt) => { const o = { roster: [{ id: 'r1', name: name, serve: 50, pass: 50, set: 50, hit: 50, block: 50, def: 50, mental: 50 }], matches: [] }; if (savedAt) o.savedAt = savedAt; return o; };

async function ready(page) {
  await page.waitForFunction(() => document.readyState === 'complete' && window.RT, null, { timeout: 15000 });
  await page.waitForTimeout(600);
}

// Fake claude.ai database: career/main holds `remote`; every set() is recorded in window.__written.
function fakeDb(remote) {
  window.__written = [];
  const snap = (d) => ({ exists: !!d, data: () => JSON.parse(JSON.stringify(d)), metadata: { hasPendingWrites: false } });
  const db = { doc: (p) => ({
    onSnapshot: (cb) => { setTimeout(() => cb(snap(p === 'career/main' ? remote : null)), 50); return () => {}; },
    set: (d) => { window.__written.push({ p: p, d: JSON.parse(JSON.stringify(d)) }); return Promise.resolve(); },
  }) };
  window.claude = { use: (n) => Promise.resolve(n === 'db' ? db : null) };
}
// Fake claude.ai file saver (window.claude.use('downloads')): 'ok' records the file, 'declined' is the player saying no, 'none' is a page without it.
function fakeDl(mode) {
  window.__files = [];
  const dl = { save: (f) => mode === 'ok' ? (window.__files.push(f), Promise.resolve({ status: 'saved' })) : Promise.reject({ code: 'declined', message: 'no' }) };
  window.claude = { use: (n) => Promise.resolve(n === 'downloads' && mode !== 'none' ? dl : null) };
}

// On claude.ai a plain download is ignored, so Export hands the file to claude.ai's own saver, and offers a copy when that fails.
async function exportCase(browser, mode) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(fakeDl, mode);
  const page = await ctx.newPage(), errs = []; let plain = 0;
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  page.on('download', () => { plain++; });
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await ready(page);
  await page.waitForTimeout(200);
  await page.evaluate(() => window.RT.ev('ioExport()'));
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => ({ io: window.RT.ev('({ msg: IO.msg, copy: IO.copy })'), f: window.__files.map((f) => ({ n: f.filename, ok: (function () { try { var o = JSON.parse(f.data); return o.app === 'eli-volley-career' && !!o.career; } catch (e) { return false; } })() })) }));
  const L = 'claude.ai export (' + mode + '): ';
  check(plain === 0, L + 'no plain download is tried');
  if (mode === 'ok') check(r.f.length === 1 && /^volley-career-\d{4}-\d\d-\d\d\.json$/.test(r.f[0].n) && r.f[0].ok && /exported/.test(r.io.msg) && !r.io.copy, L + 'the whole save goes to claude.ai\'s saver as a .json file (' + JSON.stringify(r) + ')');
  else check(r.f.length === 0 && r.io.copy && (mode === 'declined' ? /cancelled/ : /could not download/).test(r.io.msg), L + 'says so and offers Copy save instead (' + JSON.stringify(r.io) + ')');
  check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}

async function syncCase(browser, label, local, remote, want, wantUpload) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(fakeDb, remote);
  await ctx.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('eli-career', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(local));
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await ready(page);
  await page.waitForTimeout(800);   // the save's 0.4 s account write
  const name = await page.evaluate(() => window.RT.ev('C.roster[0].name'));
  check(name === want, label + ': kept ' + want + ' (got ' + name + ')');
  const up = await page.evaluate(() => window.__written.filter((w) => w.p === 'career/main').map((w) => w.d));
  if (wantUpload) check(up.length > 0 && up[up.length - 1].roster[0].name === want && up[up.length - 1].savedAt > local.savedAt, label + ': the newer device copy was sent to the account');
  else check(up.every((d) => d.roster[0].name === want), label + ': anything written to the account is the account copy (repaired on load), never the older device copy');
  check(!errs.length, label + ': no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}

async function quotaCase(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await ready(page);
  const shown = () => page.evaluate(() => { const el = document.getElementById('saveWarn'); return !!el && !el.hidden && el.getBoundingClientRect().height > 0; });
  check(!(await shown()), lay.name + ': no warning while saving works');
  await page.evaluate(() => {
    window.__setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === 'eli-career') { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; } return window.__setItem.call(this, k, v); };
    window.RT.ev('save()');
  });
  check(await shown(), lay.name + ': warning shows when the device refuses the save');
  const fit = await page.evaluate(() => { const r = document.getElementById('saveWarn').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0; });
  check(fit, lay.name + ': warning fits on screen');
  const tip = await page.evaluate(() => (document.querySelector('#saveWarn [data-tip]') || {}).dataset);
  check(!!tip && /Save file/.test(tip.tip || ''), lay.name + ': its tooltip says how to keep a copy');
  await page.evaluate(() => { Storage.prototype.setItem = window.__setItem; window.RT.ev('save()'); });
  check(!(await shown()), lay.name + ': warning goes away once a save works again');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('eli-career')).savedAt);
  check(saved > 0, lay.name + ': the save records when it was made (savedAt)');
  check(!errs.length, lay.name + ': no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}

(async () => {
  const srv = await serve(GAME, PORT);
  const browser = await chromium.launch();
  try {
    console.log('Device refuses the save');
    await quotaCase(browser, { name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } });
    await quotaCase(browser, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
    console.log('Device copy against account copy (claude.ai)');
    await syncCase(browser, 'device newer', career('Local', 2000), career('Remote', 1000), 'Local', true);
    await syncCase(browser, 'account newer', career('Local', 1000), career('Remote', 2000), 'Remote', false);
    await syncCase(browser, 'neither has savedAt (old saves)', career('Local'), career('Remote'), 'Remote', false);
    await syncCase(browser, 'only the device has savedAt', career('Local', 2000), career('Remote'), 'Local', true);
    console.log('Save file export on claude.ai');
    await exportCase(browser, 'ok');
    await exportCase(browser, 'declined');
    await exportCase(browser, 'none');
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' problem(s)' : '\nSave safety checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
