// Stage looks for Lily's career (beach club, varsity, broadcast).
//  1. Contrast: opens Train > Hours in each look, on a computer and a phone, and measures every piece of visible
//     text in the career chrome against the background it actually sits on. Normal text needs 4.5:1, large text 3:1.
//     The varsity look is checked once per school, because its colors come from the school.
//  2. Turning pro: a save in the year Lily graduates (from before looks existed, already a pro) must show the broadcast
//     look as soon as it loads (Eli, Dec 7: the look switches when she turns pro), keep it through season end, and
//     record the look each finished season ended in.
//  3. Half-hour blocks: + and -, a tap on a block, and the arrow keys change the hours by half an hour.
//  4. Train polish: hours read as pairs, quiet empty cells, the caption names a drill done on the sand, body losses
//     are amber with a cause, the health cell has a value, and Lily's inbox shows five plus "See all".
//     The top bar (Menu, music, theme, Visuals) is measured for contrast with the rest of the chrome.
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
  document.querySelectorAll('#cmRoot > .lkS *, main[data-tab="cm"] > .tabs *').forEach((el) => {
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
  const base = JSON.parse(fs.readFileSync(path.join(FIX, 'v107-lily-career.json'), 'utf8'));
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

// answer whatever comes up first (season recap, a splash, a story choice, or the specialization pick: decide later), then Continue
async function nextWeek(page) {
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
}

// a senior in varsity colors switches to the broadcast look the week she graduates and turns pro
async function turnPro(browser) {
  const S = JSON.parse(fs.readFileSync(path.join(FIX, 'v107-lily-career.json'), 'utf8'));
  S.cm.collegeYr = 3; S.cm.week = 20; S.cm.lk = 'college'; S.cm.pending = null; S.cm.ev = null;
  const { ctx, page, errs } = await open(browser, { phone: false, look: 'auto', save: JSON.stringify(S) });
  const look = () => page.evaluate(() => document.getElementById('cmRoot').getAttribute('data-look'));
  const cm = () => page.evaluate(() => JSON.parse(localStorage.getItem('eli-career')).cm);
  if (await look() !== 'college') fail('senior year: shows ' + await look() + ', expected varsity');
  let c = await cm();
  for (let i = 0; i < 8 && c.stage !== 'pro'; i++) { await nextWeek(page); c = await cm(); }
  console.log('turned pro: year ' + c.year + ', week ' + c.week + ', stage ' + c.stage + ', look ' + await look() + ', saved lk ' + c.lk);
  if (c.stage !== 'pro') fail('turn pro: never graduated (week ' + c.week + ')');
  if (await look() !== 'pro' || c.lk !== 'pro') fail('turn pro: look ' + await look() + ', saved lk ' + c.lk + ', expected broadcast at once');
  if (errs.length) fail('turn pro: page errors: ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

async function seasonEnd(browser) {
  const save = fs.readFileSync(path.join(FIX, 'v107-lily-graduation-year.json'), 'utf8');
  const { ctx, page, errs } = await open(browser, { phone: false, look: 'auto', save });
  const look = () => page.evaluate(() => document.getElementById('cmRoot').getAttribute('data-look'));
  const cm = () => page.evaluate(() => JSON.parse(localStorage.getItem('eli-career')).cm);
  if (await look() !== 'pro') fail('graduation year: shows ' + await look() + ', expected the broadcast look once she is a pro');
  console.log('graduation year, week 46: ' + await look());
  let c = await cm();
  if (c.lk !== 'pro') fail('graduation year: the repaired save keeps look ' + c.lk);
  for (let i = 0; i < 30 && c.year === 2047; i++) {
    await nextWeek(page);
    c = await cm();
    if (c.year === 2047 && await look() !== 'pro') fail('graduation year, week ' + c.week + ': look went back to ' + await look());
  }
  const prev = (c.seasons || []).filter((s) => s.y === 2047)[0];
  console.log('after season end: year ' + c.year + ', look ' + await look() + ', saved lk ' + c.lk + ', 2047 season lk ' + (prev && prev.lk));
  if (c.year !== 2048) fail('season end: never reached 2048 (year ' + c.year + ')');
  if (await look() !== 'pro') fail('season end: shows ' + await look() + ', expected broadcast');
  if (c.lk !== 'pro') fail('season end: saved look is ' + c.lk);
  if (!prev || prev.lk !== 'pro') fail('season end: the 2047 season does not record the look it ended in');
  if (errs.length) fail('season end: page errors: ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

async function blocks(browser) {
  const save = fs.readFileSync(path.join(FIX, 'v107-lily-career.json'), 'utf8');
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

async function polish(browser) {
  const save = fs.readFileSync(path.join(FIX, 'v107-lily-career.json'), 'utf8');
  for (const phone of [false, true]) for (const look of ['youth', 'college', 'pro']) {
    const label = 'train polish / ' + look + ' / ' + (phone ? 'phone' : 'computer');
    const { ctx, page, errs } = await open(browser, { phone, look, save });
    // hours as pairs: cells on a line are the same width, the gap inside an hour is small, between hours it is wider
    const g = await page.evaluate(() => {
      // layout boxes (offset*), not getBoundingClientRect: the broadcast look skews its cells
      const row = document.getElementById('hb-cm-serve'), cs = Array.prototype.slice.call(row.querySelectorAll('i')), r = cs.map((c) => ({ left: c.offsetLeft, right: c.offsetLeft + c.offsetWidth, top: c.offsetTop, width: c.offsetWidth })), same = cs[0].offsetParent === row.offsetParent, box = { right: (same ? row.offsetLeft + row.clientLeft : 0) + row.clientWidth - (same ? 0 : parseFloat(getComputedStyle(row).paddingLeft)) };
      const line = r.filter((x) => Math.abs(x.top - r[0].top) < 2), w = line.map((x) => x.width);
      const off = cs.filter((c) => !c.classList.contains('on'))[0];
      return { n: cs.length, perLine: line.length, inPair: r[1].left - r[0].right, between: r[2].left - r[1].right, wMin: Math.min.apply(null, w), wMax: Math.max.apply(null, w), over: Math.max.apply(null, r.map((x) => x.right)) - box.right, offBorder: off ? getComputedStyle(off).borderTopWidth : '0px' };
    });
    if (g.between - g.inPair < 3) fail(label + ': hour gap ' + g.between.toFixed(1) + ' px vs ' + g.inPair.toFixed(1) + ' px inside an hour');
    if (g.wMax - g.wMin > 1) fail(label + ': cells differ in width (' + g.wMin.toFixed(1) + '-' + g.wMax.toFixed(1) + ' px)');
    if (g.over > 1) fail(label + ': cells spill ' + g.over.toFixed(1) + ' px past the row');
    if (g.perLine % 2) fail(label + ': a line holds ' + g.perLine + ' cells, splitting an hour');
    if (g.offBorder !== '0px') fail(label + ': empty cells still have a ' + g.offBorder + ' border');
    // a body loss: amber, a real minus sign and a tooltip with the cause
    const loss = await page.evaluate(() => { const l = document.querySelector('.trg .loss'); if (!l) return null; const good = getComputedStyle(document.querySelector('.trg')).color; return { t: l.textContent, c: getComputedStyle(l).color, good: good, tip: l.getAttribute('data-tip') || '' }; });
    if (!loss) fail(label + ': no body loss shown (the fixture has one)');
    else { if (loss.t.charAt(0) !== '−' || loss.c === loss.good || !/hold|ceiling|settles|supports/.test(loss.tip)) fail(label + ': loss ' + JSON.stringify(loss)); }
    // caption: pile hours into strength; the caption must still name a drill on the sand and mention the weight room
    await page.locator('#hb-cm-str').focus(); await page.keyboard.press('End'); await page.waitForTimeout(150);
    const cap = await page.evaluate(() => ({ d: document.querySelector('#stripNow-cm .nowD').textContent, also: document.getElementById('stripMost-cm').textContent }));
    if (/weight room/.test(cap.d) || !/weight room/.test(cap.also)) fail(label + ': caption "' + cap.d + '" / "' + cap.also + '"');
    // health: a value, not just a label
    const hp = await page.evaluate((ph) => { const el = ph ? document.querySelector('.pstrip .psr') : Array.prototype.filter.call(document.querySelectorAll('#cmHud .hst'), (b) => /Health/.test(b.textContent))[0]; return el ? el.textContent.trim() : ''; }, phone);
    if (!/Healthy|Fit|wk/.test(hp) || (!phone && !/Health\s+\S/.test(hp))) fail(label + ': health cell reads "' + hp + '"');
    // inbox: newest five (plus unread) and See all
    if (phone) { await page.evaluate(() => { const b = Array.prototype.filter.call(document.querySelectorAll('.nb'), (x) => /Inbox/.test(x.textContent) && x.offsetParent)[0]; if (b) b.click(); }); await page.waitForTimeout(300); }
    else { await page.click('#cmHud [data-ibx]'); await page.waitForTimeout(300); }   // computer: the Inbox is a drawer behind the bar's Inbox button
    const ib = () => page.evaluate(() => ({ n: Array.prototype.filter.call(document.querySelectorAll('.ibIt'), (x) => x.offsetParent).length, more: (Array.prototype.filter.call(document.querySelectorAll('[data-ibmore]'), (x) => x.offsetParent)[0] || {}).textContent || '' }));
    const a = await ib();
    if (a.n > 5 || !/See all \(30\)/.test(a.more)) fail(label + ': inbox shows ' + a.n + ' items, button "' + a.more + '"');
    await page.evaluate(() => Array.prototype.filter.call(document.querySelectorAll('[data-ibmore]'), (x) => x.offsetParent)[0].click()); await page.waitForTimeout(200);
    const b = await ib(), foc = await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-ibmore'));
    if (b.n !== 30 || !/Show fewer/.test(b.more) || !foc) fail(label + ': expanded inbox shows ' + b.n + ', button "' + b.more + '", focus kept ' + foc);
    if (!phone) {   // the drawer: a click elsewhere or Escape shuts it, focus goes back to the button, and it leaves no gap
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      const sh = await page.evaluate(() => ({ open: document.getElementById('cmRoot').classList.contains('ibopen'), btn: !!(document.activeElement && document.activeElement.matches('#cmHud [data-ibx]')), ib: document.getElementById('cmInbox').offsetParent !== null }));
      if (sh.open || !sh.btn || sh.ib) fail(label + ': Escape left the Inbox drawer ' + JSON.stringify(sh));
      await page.click('#cmHud [data-ibx]'); await page.waitForTimeout(200); await page.click('#cmNav [data-v="cal"]'); await page.waitForTimeout(300);
      const sh2 = await page.evaluate(() => ({ open: document.getElementById('cmRoot').classList.contains('ibopen'), tab: (document.querySelector('#cmNav .nb.on') || {}).dataset }));
      if (sh2.open || !sh2.tab || sh2.tab.v !== 'cal') fail(label + ': a nav click with the drawer open ' + JSON.stringify(sh2));
    }
    if (errs.length) fail(label + ': page errors: ' + errs.slice(0, 3).join(' | '));
    console.log(label + ': ' + g.n + ' cells, ' + g.perLine + ' a line, gaps ' + g.inPair.toFixed(1) + '/' + g.between.toFixed(1) + ' px; caption "' + cap.d + '", ' + cap.also + '; loss ' + (loss && loss.t) + '; ' + hp.replace(/\s+/g, ' ') + '; inbox ' + a.n + ' -> ' + b.n);
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  const worst = await contrast(browser);
  await turnPro(browser);
  await seasonEnd(browser);
  await blocks(browser);
  await polish(browser);
  await browser.close();
  console.log('\nLowest contrast per look:'); Object.keys(worst).forEach((k) => console.log('  ' + k + ': ' + worst[k][1] + ':1 (needs ' + worst[k][2] + ') "' + worst[k][0] + '"' + (worst[k][5] ? ' at ' + worst[k][5] : '')));
  console.log(fails.length ? '\n' + fails.length + ' problem(s) found' : '\nstage-looks: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
