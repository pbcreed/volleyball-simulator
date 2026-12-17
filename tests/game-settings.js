// Game settings (Eli, Dec 17): which career matches she watches, and set length.
//  1. With the defaults nothing moves: every match is watchable and lengths are the game's own.
//  2. A career can shorten sets (to 15 or 11); XP per match scales so a career ends in about the same place.
//  3. "Big matches only" and "None" decide whether the match-day card and the career clock watch.
//  4. The three-lines menu and Options open the panel; its buttons change the game default and the career's own value, saved in c.set.
// Run: node tests/game-settings.js   (about 10 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8823, GAME = path.join(__dirname, '..', 'game', 'index.html');
const FX = (f) => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
    await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
    await page.evaluate((s) => { localStorage.setItem('eli-career', s); localStorage.setItem('volley-guide', '1'); localStorage.setItem('eli-cm-tab', 'home'); }, FX('v111-lily-mid-tournament-rivals.json'));
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 });
    const ev = (x) => page.evaluate((s) => window.RT.ev(s), x);
    await ev("mmClose(); setTab('cm'); renderCM()");
    for (let i = 0; i < 3; i++) await page.evaluate(() => { const x = document.getElementById('askSkip'); if (x && x.offsetParent) x.click(); });

    check(await ev("!!(CM.ev && !CM.ev.done)"), 'the fixture is on a match day');
    check(await ev("evLen(CM.ev) === evLen0(CM.ev) && gsWatch(CM, CM.ev) === true && gsXp(CM.ev) === 1"), 'defaults: the game\'s own length, every match watched, XP unscaled');
    await ev("CM.set = { len: '15' }");
    check(await ev("evLen(CM.ev) === (evLen0(CM.ev) === 'best3' ? 'best3s15' : 'one15')"), 'to 15 shortens this career\'s sets');
    check(await ev("Math.abs(gsXp(CM.ev) - 21 / 15) < 1e-9"), 'XP per match grows to make up for fewer points');
    await ev("CM.set = { len: '11' }");
    check(await ev("LENS[evLen(CM.ev)].p === 11"), 'to 11 shortens it further');
    await ev("CM.set = {}; CM.set.len = 'bogus'");
    check(await ev("evLen(CM.ev) === evLen0(CM.ev)"), 'an unknown value falls back to the default');
    await ev("CM.set = { watch: 'none' }; renderCM()");
    check(await ev("gsWatch(CM, CM.ev) === false") && !(await page.$('[data-act="watch"].gobtn')), 'None: the card leads with Sim and Watch is secondary');
    await ev("CM.set = { watch: 'big' }; renderCM()");
    const big = await ev("gsWatch(CM, CM.ev)");
    await ev("CM.ev.rounds[CM.ev.ri] = 'Final'; renderCM()");
    check(await ev("gsWatch(CM, CM.ev) === true"), 'Big matches only: a final is watched' + (big ? '' : ' (an early round is not)'));
    await ev("delete CM.set; renderCM()");

    // the panel
    await page.click('#cmHud .bmenu'); await page.click('#cmHud [data-bmi="gs"]');
    check(await page.evaluate(() => { const p = document.getElementById('gsPanel'); return !!p && !p.hidden && /GAME SETTINGS/.test(p.innerText); }), 'the three-lines menu opens Game settings');
    await page.click('#gsPanel [data-gs="len:this"]');
    check(await ev("CM.set && CM.set.len === '21'") && await page.evaluate(() => /This career: 21|This career:\s*To 21/.test(document.getElementById('gsPanel').innerText)), 'This career: first press sets To 21');
    await page.click('#gsPanel [data-gs="len:this"]');
    check(await ev("CM.set.len === '15'"), 'next press: To 15');
    await page.click('#gsPanel [data-gs="len:this"]'); await page.click('#gsPanel [data-gs="len:this"]');
    check(await ev("!CM.set.len"), 'after To 11, back to the game default');
    await page.click('#gsPanel [data-gs="watch:new"]');
    check(await page.evaluate(() => JSON.parse(localStorage.getItem('eli-gs')).watch === 'big'), 'New careers: the game default is saved on this device');
    await page.keyboard.press('Escape');
    check(await page.evaluate(() => document.getElementById('gsPanel').hidden), 'Escape closes it');
    check(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\ngame-settings: ' + fails.length + ' FAILED'); process.exit(1); }
  console.log('\ngame-settings: ok');
})();
