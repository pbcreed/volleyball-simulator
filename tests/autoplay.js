// Autoplay check: a robot player starts a brand-new Clover career and plays it through the real
// buttons (Continue, partner draft, decisions, matches, offers, specialization picks) on a computer
// and a phone layout. Fails on any page error, or if the career stops moving forward.
// Any AI assistant (ChatGPT/Codex, Claude, ...) can run this to check that the game still plays.
//
// Run:   npm run autoplay                       (default: 2 seasons per layout)
//        node tests/autoplay.js --years 6       (play longer)
//        node tests/autoplay.js --shots         (also save screenshots to tests/out/)
// Env:   CHROMIUM_PATH=/path/to/chrome          (use an already-installed Chromium)
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const YEARS = Number(arg('years', 2));
const SHOTS = !!arg('shots', false);
const OUT = path.join(__dirname, 'out');
const GAME = 'file://' + path.resolve(__dirname, '..', 'game', 'index.html');
const LAYOUTS = [
  { name: 'computer', viewport: { width: 1366, height: 860 } },
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];
// What the robot clicks, most urgent first. Pop-ups, then decisions, then matches, then Continue.
// Decisions take the first option (first partner, first offer, first answer, first spec).
const PRIORITY = [
  '#tipSheet:not([hidden]) [data-ts="close"]', // a tooltip sheet left open on the phone
  '#askSkip',
  '#cmOverlay:not([hidden]) [data-act="splashok"]',
  '[data-act="storyok"]', '[data-act="recapok"]',
  '[data-act="partner"]', '[data-act="recruit"]', '[data-act="choice"]', '[data-act="specpick"]',
  '[data-act="retire"]',
  '[data-act="simall"]', '[data-act="sim"]', '[data-act="next"]', '[data-act="enter"]',
  '[data-act="cont"]',
  '[data-act="skip"]', // only when it can't enter (for example, injured)
];
const fails = [];
const fail = (m) => { fails.push(m); console.log('  FAIL ' + m); };

function state() {
  let c = null; try { c = JSON.parse(localStorage.getItem('eli-career')).cm; } catch (e) {}
  if (!c) return null;
  const s = c.s || {}, k = Object.keys(s), ovr = k.length ? k.reduce((a, x) => a + s[x], 0) / k.length : 0;
  return { year: c.year, week: c.week, age: c.age, stage: c.stage, rec: c.rec ? c.rec.w + '-' + c.rec.l : '', ovr: Math.round(ovr * 10) / 10,
    energy: Math.round(c.energy), inj: c.inj || 0, pending: c.pending ? c.pending.type : '', match: c.ev && !c.ev.done ? c.ev.name : '', retired: !!c.retired };
}

async function clickNext(page, touch) {
  for (const sel of PRIORITY) {
    const loc = page.locator(sel);
    const n = await loc.count();
    for (let i = 0; i < n; i++) {
      const el = loc.nth(i);
      if (await el.isVisible() && await el.isEnabled()) {
        try { if (touch) await el.tap({ timeout: 2000 }); else await el.click({ timeout: 2000 }); return sel; } catch (e) { /* covered by something; try the next one */ }
      }
    }
  }
  return null;
}

async function play(browser, lay) {
  console.log(lay.name);
  const ctx = await browser.newContext({ viewport: lay.viewport, isMobile: !!lay.isMobile, hasTouch: !!lay.hasTouch });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); // fonts are optional
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto(GAME, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  await clickNext(page, !!lay.hasTouch); // body-numbers sheet, if it shows
  if (!(await page.locator('#menu').isVisible())) fail(lay.name + ': main menu did not open');
  const press = (sel) => lay.hasTouch ? page.locator(sel).first().tap() : page.locator(sel).first().click();
  await press('.mmList [data-mm="cm"]');
  await page.waitForTimeout(500);
  await press('[data-act="new"]'); // default "choose her past" answers
  await page.waitForTimeout(800);
  let st = await page.evaluate(state);
  if (!st) { fail(lay.name + ': new career did not start'); await ctx.close(); return; }
  const startYear = st.year, counts = {};
  let last = '', same = 0, steps = 0, matchesSeen = 0;
  console.log('  start  ' + JSON.stringify(st));
  while (st.year < startYear + YEARS && !st.retired && steps < 4000) {
    const sel = await clickNext(page, !!lay.hasTouch); // phones get real taps (no mouse hover)
    steps++;
    if (!sel) {
      const btns = await page.evaluate(() => Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent).map((b) => (b.getAttribute('data-act') || b.id || '') + ':' + b.innerText.replace(/\s+/g, ' ').slice(0, 24)).join(' | '));
      fail(lay.name + ': nothing to click at ' + JSON.stringify(st) + '\n    visible buttons: ' + btns);
      if (SHOTS) await page.screenshot({ path: path.join(OUT, lay.name + '-stuck.png') });
      break;
    }
    counts[sel] = (counts[sel] || 0) + 1;
    await page.waitForTimeout(sel.includes('cont') ? 300 : 150);
    const prev = st; st = await page.evaluate(state);
    if (prev.match && !st.match) matchesSeen++;
    if (st.year !== prev.year) {
      console.log('  season ' + JSON.stringify(st));
      if (SHOTS) await page.screenshot({ path: path.join(OUT, lay.name + '-' + st.year + '.png') });
    }
    const key = JSON.stringify(st);
    same = key === last ? same + 1 : 0; last = key;
    if (same >= 40) { fail(lay.name + ': stuck at ' + key + ' (last click ' + sel + ')'); break; }
    if (errs.length) break;
  }
  console.log('  end    ' + JSON.stringify(st));
  console.log('  ' + steps + ' clicks, ' + matchesSeen + ' match days played. Clicks: ' + Object.keys(counts).map((k) => k.replace(/.*data-act="?([a-z]+).*/, '$1').replace('#askSkip', 'sheet') + ' ' + counts[k]).join(', '));
  if (SHOTS) await page.screenshot({ path: path.join(OUT, lay.name + '-end.png') });
  if (errs.length) fail(lay.name + ': page errors: ' + errs.slice(0, 3).join(' | '));
  if (st.year < startYear + Math.min(YEARS, 1) && !st.retired) fail(lay.name + ': career did not reach a new season');
  if (st.ovr === 0) fail(lay.name + ': no skills in the save');
  await ctx.close();
}

async function run() {
  if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const lay of LAYOUTS) await play(browser, lay);
  await browser.close();
  console.log(fails.length ? '\n' + fails.length + ' problem(s) found' : '\nThe robot played ' + YEARS + ' season(s) on both layouts with no errors');
  process.exit(fails.length ? 1 : 0);
}
run().catch((e) => { console.error(e); process.exit(1); });
