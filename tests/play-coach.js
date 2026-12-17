// Plays a whole Coach Mode career through the real screen, the way a player would: it presses the
// coach's own buttons (Start coaching, Recruit, Squad, Continue, Skip the day, Office's job offers and
// points to spend) and reloads the page at each new season to check the save. Eli's health pick 4B
// (Dec 16): the nightly run plays one coach career next to Lily's two.
//
// Run:   npm run play:coach                        (12 seasons, computer layout, seed 1)
//        npm run play:coach -- --seasons 4         (quick check)
//        npm run play:coach -- --layout phone --strategy passive --json out/coach.json
//
// Options
//   --seed N         Seeds the coach's world (the same seed and strategy play the same career).
//   --layout L       computer (1366x860, default) or phone (390x844, touch).
//   --seasons N      Seasons to play (default 12).
//   --strategy S     climber (default): spends every point, takes every job offer.
//                    passive: never spends a point, turns every offer down.
//   --json FILE      Also writes a summary (each season, problems, result) as JSON.
//
// Exit code 0 = played through cleanly. 1 = page errors, a lost save, or the career got stuck.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const { recruitUI } = require('./coach-helpers');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : d; };
const SEED = +arg('seed', 1), LAYOUT = arg('layout', 'computer'), SEASONS = +arg('seasons', 12);
const STRATEGY = arg('strategy', 'climber'), JSON_OUT = arg('json', '');
if (['climber', 'passive'].indexOf(STRATEGY) < 0) { console.error('Unknown --strategy ' + STRATEGY + '. Use climber or passive.'); process.exit(2); }
const PORT = 8890 + Math.floor(Math.random() * 100), GAME = path.join(__dirname, '..', 'game', 'index.html');
const DIVS = ['14U', '16U', '18U', '12U'];

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  const ctx = await browser.newContext(LAYOUT === 'phone' ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 860 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [], problems = [], seasons = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  const ev = (code) => page.evaluate((a) => window.RT.ev(a), code);
  const tap = async (loc) => { if (LAYOUT === 'phone') await loc.tap({ timeout: 8000 }); else await loc.click({ timeout: 8000 }); await page.waitForTimeout(60); };
  const visible = async (sel) => { const L = page.locator(sel); const n = await L.count(); for (let i = 0; i < n; i++) if (await L.nth(i).isVisible() && await L.nth(i).isEnabled()) return L.nth(i); return null; };
  const ready = async () => { await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300); };
  const STATE = `JSON.stringify((function () { var c = C.co, co = c.coach, t = co.pairs.reduce(function (a, p) { return [a[0] + (p.w || 0), a[1] + (p.l || 0)]; }, [0, 0]);
    return { year: c.year, week: c.week, job: coJobL(c), lv: coLv(c), rep: Math.round(coRep(c)), cash: Math.round(coCash(c)), pairs: co.pairs.length, w: t[0], l: t[1] }; })())`;
  const state = async () => JSON.parse(await ev(STATE));
  const t0 = Date.now();
  let res = 'Played through cleanly';
  try {
    await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('volley-guide', '1'); });
    await page.reload({ waitUntil: 'load' }); await ready();
    await tap(page.locator('.mmList [data-mm="co"]')); await page.waitForTimeout(400);
    await page.fill('#coName', 'Coach Bot');
    await ev('rnd = srng(' + (SEED >>> 0) + '); 1');   // the coach's world seed comes from the page's dice: seed them, then press the real button
    await tap(page.locator('[data-co=new]')); await page.waitForTimeout(300);
    if (!(await ev('C.co && C.co.coach ? 1 : 0'))) throw new Error('Start coaching made no coach');
    console.log('Coach Mode, ' + LAYOUT + ', ' + STRATEGY + ', seed ' + SEED + ' (world seed ' + await ev('C.co.seed') + ')');
    let y0 = (await state()).year, lastW = '', still = 0, stepN = 0, spent = 0, seasonW = [0, 0];
    while (seasons.length < SEASONS && stepN++ < 4000) {
      if (errs.length) throw new Error('page error');
      // a coach with no pair and no school recruits one through Recruit and Squad
      if (await ev("C.co.coach.pairs.length === 0 && !coIsCol(C.co) && coJob(C.co) !== 'pro' ? 1 : 0")) {
        let got = false;
        for (const d of DIVS) { if (got) break; const steps = await recruitUI(page, d); got = !!(await ev('C.co.coach.pairs.length')); if (got) console.log('  recruited a ' + d + ' pair in ' + steps.length + ' steps'); }
        if (!got) problems.push('could not make a pair in ' + (await state()).year);
      }
      // points to spend, job offers, a waiting match day, then Continue
      if (STRATEGY === 'climber' && await ev('C.co.coach.pts > 0 ? 1 : 0')) {
        if (await ev('coTab') !== 'office') { await tap(page.locator('#coNav .nb[data-v=office]')); continue; }
        const L = page.locator('#coScreen [data-co=spend]:enabled'), n = await L.count();   // spread the points round the attributes
        if (n) { await tap(L.nth(spent++ % n)); continue; }
      }
      const job = await visible('#coScreen [data-co=job][data-v=' + (STRATEGY === 'climber' ? 'yes' : 'no') + ']');
      if (job) { await tap(job); console.log('  job offer ' + (STRATEGY === 'climber' ? 'taken' : 'declined') + ': now ' + (await state()).job); continue; }
      if (await ev('coWaits(C.co) ? 1 : 0')) {
        const sk = await visible('#coScreen [data-co=skipall]');
        if (sk) { await tap(sk); continue; }
        await ev("coTab = 'home'; renderCO(); 1"); const sk2 = await visible('#coScreen [data-co=skipall]');
        if (sk2) { await tap(sk2); continue; }
        throw new Error('a match day waits and there is no Skip the day button');
      }
      if (await ev("coTab !== 'office' && coOfferOf(C.co) && !coDayHeld(C.co) ? 1 : 0")) { await tap(page.locator('#coNav .nb[data-v=office]')); continue; }
      const cont = await visible('#coHud [data-co=cont]');
      if (!cont) throw new Error('no Continue button');
      await tap(cont);
      const s = await state(), key = s.year + ':' + s.week;
      still = key === lastW ? still + 1 : 0; lastW = key;
      if (still >= 6) throw new Error('stuck at ' + key + ' (Continue moves nothing)');
      if (s.year !== y0) {
        // a new season: reload and check the save came back the same
        const before = await ev('save(true); JSON.stringify(C.co)');
        await page.reload({ waitUntil: 'load' }); await ready();
        const mm = await visible('.mmList [data-mm="co"]');   // the game opens on the main menu
        if (mm) { await tap(mm); await page.waitForTimeout(300); }
        const after = await ev('JSON.stringify(C.co)');
        if (after !== before) problems.push('the save changed on reload in ' + s.year);
        const row = Object.assign({ season: y0 }, s, { sw: s.w >= seasonW[0] && s.l >= seasonW[1] ? s.w - seasonW[0] : s.w, sl: s.w >= seasonW[0] && s.l >= seasonW[1] ? s.l - seasonW[1] : s.l }); seasonW = [s.w, s.l];
        seasons.push(row);
        console.log(String(y0) + '  ' + row.job.padEnd(22) + ' lv ' + String(row.lv).padStart(2) + '  rep ' + String(row.rep).padStart(3) + '  cash ' + String(row.cash).padStart(7) + '  pairs ' + row.pairs + '  season ' + row.sw + '-' + row.sl + '  career ' + row.w + '-' + row.l);
        y0 = s.year;
      }
    }
    if (seasons.length < SEASONS) throw new Error('only ' + seasons.length + ' of ' + SEASONS + ' seasons in ' + stepN + ' steps');
  } catch (e) {
    res = 'Problem: ' + e.message; problems.push(e.message);
  }
  if (errs.length) problems.push('page errors: ' + errs.slice(0, 3).join(' | '));
  const mins = ((Date.now() - t0) / 60000).toFixed(1);
  console.log(problems.length ? 'Problems:\n  ' + problems.join('\n  ') : res + ' (' + seasons.length + ' seasons, ' + mins + ' min)');
  if (JSON_OUT) { fs.mkdirSync(path.dirname(path.resolve(JSON_OUT)), { recursive: true }); fs.writeFileSync(JSON_OUT, JSON.stringify({ layout: LAYOUT, strategy: STRATEGY, seed: SEED, seasons, problems, minutes: +mins }, null, 1)); }
  await browser.close(); srv.close();
  process.exit(problems.length ? 1 : 0);
})();
