// Stage looks for Clover's career (beach club, varsity, broadcast).
//  1. Contrast: opens Train > Hours in each look, on a computer and a phone, and measures every piece of visible
//     text in the career chrome against the background it actually sits on. Normal text needs 4.5:1, large text 3:1.
//     The varsity look is checked once per school, because its colors come from the school.
//  2. Season end: a save in the year Clover graduates (from before looks existed) must keep the varsity look until
//     the season ends, then switch to the broadcast look, and remember which look each finished season used.
//  3. Half-hour blocks: + and -, a tap on a block, and the arrow keys change the hours by half an hour.
// Run: node tests/stage-looks.js [--report]   (--report prints every measured pair below 7:1)
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const GAME = 'file://' + path.resolve(__dirname, '..', 'game', 'index.html');
const FIX = path.join(__dirname, 'fixtures');
const REPORT = process.argv.includes('--report');
const SCHOOLS = ['Pacific Tech', 'Sunset State', 'Gulf Coast University', 'Red River College', 'Prairie A&M', 'Lakeshore University'];
const fails = [];
const fail = (m) => { fails.push(m); console.log('  FAIL ' + m); };

async function open(browser, opts) {
  const phone = opts.phone;
  const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 1000 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto(GAME, { waitUntil: 'load' });
  await page.evaluate((o) => {
    localStorage.setItem('eli-career', o.save); localStorage.setItem('eli-look', o.look);
    localStorage.setItem('eli-cm-tab', 'train'); localStorage.setItem('eli-cm-sub', 'hours');
  }, { save: opts.save, look: opts.look });
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(800);
  await page.locator('.mmList [data-mm="cm"]').click(); await page.waitForTimeout(500);
  // the one-time body-measurements sheet: keep the estimates
  for (let i = 0; i < 3; i++) { const hit = await page.evaluate(() => { const b = document.getElementById('askSkip'); if (b && b.offsetParent) { b.click(); return true; } return false; }); if (!hit) break; await page.waitForTimeout(250); }
  return { ctx, page, errs };
}

// every visible text in .lkS: [text, ratio, needed, fg, bg]
function measure() {
  const parse = (s) => {
    let m = s.match(/rgba?\(([^)]+)\)/);
    if (m) { const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    m = s.match(/color\(srgb ([^)]+)\)/);
    if (m) { const p = m[1].split(/[ /]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; }
    return [0, 0, 0, 0];
  };
  const over = (top, under) => { const a = top[3]; return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = (el) => {
    const stack = [];
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) { stack.push(c); if (c[3] >= 1) break; } }
    let base = [255, 255, 255, 1]; for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base); return base;
  };
  const out = [];
  document.querySelectorAll('#cmRoot > .lkS *').forEach((el) => {
    const own = Array.prototype.some.call(el.childNodes, (n) => n.nodeType === 3 && n.textContent.trim());
    if (!own || !el.getClientRects().length || el.closest('[aria-hidden="true"], [hidden], canvas, .tick')) return;
    const st = getComputedStyle(el); if (st.visibility === 'hidden') return;
    for (let e = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 1) return;   // dimmed on purpose (disabled)
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
    const size = parseFloat(st.fontSize), bold = +st.fontWeight >= 700, large = size >= 24 || (bold && size >= 18.66);
    const bg = bgOf(el), fg = over(parse(st.color), bg);
    out.push([el.textContent.trim().slice(0, 40), +ratio(fg, bg).toFixed(2), large ? 3 : 4.5, st.color, 'rgb(' + bg.slice(0, 3).map(Math.round).join(',') + ')']);
  });
  return out;
}

async function contrast(browser) {
  const base = JSON.parse(fs.readFileSync(path.join(FIX, 'v107-clover-career.json'), 'utf8'));
  const runs = [];
  for (const phone of [false, true]) {
    runs.push({ look: 'youth', phone }, { look: 'pro', phone });
    for (const sc of SCHOOLS) runs.push({ look: 'college', phone, school: sc });
  }
  const worst = {};
  for (const r of runs) {
    const save = JSON.parse(JSON.stringify(base)); if (r.school) save.cm.school.n = r.school;
    const { ctx, page, errs } = await open(browser, { phone: r.phone, look: r.look, save: JSON.stringify(save) });
    const label = r.look + (r.school ? ' (' + r.school + ')' : '') + ' / ' + (r.phone ? 'phone' : 'computer');
    const lk = await page.evaluate(() => document.getElementById('cmRoot').getAttribute('data-look'));
    if (lk !== r.look) fail(label + ': career root shows look ' + lk);
    const res = await page.evaluate(measure);
    if (res.length < 40) fail(label + ': only ' + res.length + ' texts measured');
    const bad = res.filter((x) => x[1] < x[2]);
    bad.slice(0, 5).forEach((x) => fail(label + ': "' + x[0] + '" ' + x[1] + ':1 (needs ' + x[2] + ') ' + x[3] + ' on ' + x[4]));
    const min = res.reduce((a, x) => (x[1] / x[2] < a[1] / a[2] ? x : a), res[0]);
    const key = r.look + (r.phone ? ' phone' : ' computer'); if (!worst[key] || min[1] / min[2] < worst[key][1] / worst[key][2]) worst[key] = min.concat(r.school || '');
    if (REPORT) res.filter((x) => x[1] < 7).forEach((x) => console.log('   ' + label + '  ' + x[1] + ':1  "' + x[0] + '"'));
    if (errs.length) fail(label + ': page errors: ' + errs.slice(0, 3).join(' | '));
    console.log(label + ': ' + res.length + ' texts, lowest ' + min[1] + ':1 ("' + min[0] + '")' + (bad.length ? ', ' + bad.length + ' below the bar' : ''));
    await ctx.close();
  }
  return worst;
}

async function seasonEnd(browser) {
  const save = fs.readFileSync(path.join(FIX, 'v107-clover-graduation-year.json'), 'utf8');
  const { ctx, page, errs } = await open(browser, { phone: false, look: 'auto', save });
  const look = () => page.evaluate(() => document.getElementById('cmRoot').getAttribute('data-look'));
  const cm = () => page.evaluate(() => JSON.parse(localStorage.getItem('eli-career')).cm);
  if (await look() !== 'college') fail('graduation year: shows ' + await look() + ', expected the varsity look until season end');
  console.log('graduation year, week 46: ' + await look());
  let c = await cm();
  for (let i = 0; i < 30 && c.year === 2047; i++) {
    // answer whatever comes up first (season recap, a splash, a story choice, or the specialization pick: decide later)
    for (let k = 0; k < 12; k++) {
      const hit = await page.evaluate(() => {
        const vis = (b) => b && b.offsetParent !== null && !b.disabled;
        const b = ['[data-act="recapok"]', '[data-act="splashok"]', '[data-act="speclater"]', '#cmStory .stOpts button', '#cmStory button'].map((q) => Array.prototype.filter.call(document.querySelectorAll(q), vis)[0]).filter(Boolean)[0];
        const st = document.querySelector('#cmStory .story'); if (!b && st) { st.click(); return 'story'; }
        if (b) { b.click(); return 'btn'; } return '';
      });
      if (!hit) break; await page.waitForTimeout(350);
    }
    await page.evaluate(() => { const b = document.querySelector('#cmHud .contb'); if (b) b.click(); }); await page.waitForTimeout(300);
    c = await cm();
    if (c.year === 2047 && await look() !== 'college') fail('graduation year, week ' + c.week + ': look switched before season end');
  }
  const prev = (c.seasons || []).filter((s) => s.y === 2047)[0];
  console.log('after season end: year ' + c.year + ', look ' + await look() + ', saved lk ' + c.lk + ', 2047 season lk ' + (prev && prev.lk));
  if (c.year !== 2048) fail('season end: never reached 2048 (year ' + c.year + ')');
  if (await look() !== 'pro') fail('season end: shows ' + await look() + ', expected broadcast');
  if (c.lk !== 'pro') fail('season end: saved look is ' + c.lk);
  if (!prev || prev.lk !== 'college') fail('season end: the 2047 season does not remember its varsity look');
  if (errs.length) fail('season end: page errors: ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

async function blocks(browser) {
  const save = fs.readFileSync(path.join(FIX, 'v107-clover-career.json'), 'utf8');
  for (const phone of [false, true]) {
    const label = 'half-hour blocks / ' + (phone ? 'phone' : 'computer');
    const { ctx, page, errs } = await open(browser, { phone, look: 'youth', save });
    const hrs = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem('eli-career')).cm.tr[k] || 0, k);
    const v0 = await hrs('block');
    await page.locator('.hb[data-hbk="block"] [data-hb="1"]').click(); await page.waitForTimeout(100);
    if (await hrs('block') !== v0 + 0.5) fail(label + ': + did not add half an hour');
    await page.locator('.hb[data-hbk="block"] [data-hb="-1"]').click(); await page.waitForTimeout(100);
    if (await hrs('block') !== v0) fail(label + ': - did not take half an hour away');
    await page.locator('#hb-cm-block i').nth(5).click(); await page.waitForTimeout(100);
    if (await hrs('block') !== 3) fail(label + ': tapping the 6th block should set 3 h, got ' + await hrs('block'));
    await page.locator('#hb-cm-block').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
    if (await hrs('block') !== 3.5) fail(label + ': arrow keys should leave 3.5 h, got ' + await hrs('block'));
    const txt = await page.locator('#trh-cm-block').textContent(); if (txt.trim() !== '3.5 h') fail(label + ': hours column shows ' + txt);
    const sz = await page.locator('.hb[data-hbk="block"] [data-hb="1"]').boundingBox();
    if (phone && (sz.width < 44 || sz.height < 44)) fail(label + ': + is ' + sz.width + 'x' + sz.height + ' px (needs 44)');
    const wide = await page.evaluate(() => document.documentElement.scrollWidth); if (phone && wide > 392) fail(label + ': page is ' + wide + ' px wide');
    if (errs.length) fail(label + ': page errors: ' + errs.slice(0, 3).join(' | '));
    console.log(label + ': ok');
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  const worst = await contrast(browser);
  await seasonEnd(browser);
  await blocks(browser);
  await browser.close();
  console.log('\nLowest contrast per look:'); Object.keys(worst).forEach((k) => console.log('  ' + k + ': ' + worst[k][1] + ':1 (needs ' + worst[k][2] + ') "' + worst[k][0] + '"' + (worst[k][5] ? ' at ' + worst[k][5] : '')));
  console.log(fails.length ? '\n' + fails.length + ' problem(s) found' : '\nstage-looks: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
