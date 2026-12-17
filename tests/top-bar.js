// Lily's top bar on a computer, Frostpunk style (Eli, Dec 16: picks 1C 2C 3A 4C, name/OVR/age, 6B, 7B), and the scouting report.
//  1. The bar holds Lily's name, OVR and age (no portrait), and three readouts: energy, health, money. Each is an icon and a
//     number, named in its tooltip and for screen readers. No rank or record in the bar.
//  2. The small bar under each shows this week's change: red to the left when it went down since the week began, green to the
//     right when it went up, empty when it didn't move or the save has no week-start record. Reading it never changes the save.
//  3. A strip of the season's 52 weeks: played, this week, still to come; it opens the calendar.
//  4. The phone keeps its own strip.
//  5. The match day's Scouting report needs a coach: never for a junior, always in college, as a pro only with a team coach.
// Run: node tests/top-bar.js   (about 8 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8822, GAME = path.join(__dirname, '..', 'game', 'index.html');
const FX = (f) => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

async function page0(browser, ctxo, save) {
  const ctx = await browser.newContext(ctxo);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.evaluate((s) => { localStorage.setItem('eli-career', s); localStorage.setItem('volley-guide', '1'); localStorage.setItem('eli-cm-tab', 'home'); }, save);
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 });
  await page.evaluate(() => window.RT.ev("mmClose(); setTab('cm'); renderCM()"));
  for (let i = 0; i < 3; i++) await page.evaluate(() => { const x = document.getElementById('askSkip'); if (x && x.offsetParent) x.click(); });
  return { ctx, page, errs, ev: (x) => page.evaluate((s) => window.RT.ev(s), x) };
}

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  const desk = { viewport: { width: 1366, height: 860 } }, phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  try {
    // 1-3 on a computer
    let P = await page0(browser, desk, FX('v107-lily-career.json'));
    const bar = await P.page.evaluate(() => { const b = document.querySelector('#cmHud .bbar'); return { t: b.innerText.replace(/\s+/g, ' '), st: [].map.call(b.querySelectorAll('.hst'), (x) => ({ t: x.innerText.replace(/\s+/g, ' '), tip: x.getAttribute('data-tip') || '', ic: !!x.querySelector('svg') })), por: !!b.querySelector('canvas'), cells: b.querySelectorAll('.bseason i').length, now: [].findIndex.call(b.querySelectorAll('.bseason i'), (i) => i.classList.contains('n')) + 1 }; });
    const wk = await P.ev('CM.week'), age = await P.ev('CM.age'), ovr = await P.ev('Math.round(cmOvr(CM.s))');
    check(new RegExp('Lily ' + ovr + ' Age ' + age, 'i').test(bar.t) && !bar.por, 'computer: name, OVR and age, no portrait');
    check(bar.st.length === 3 && /^Energy \d+/.test(bar.st[0].t) && /^Health /.test(bar.st[1].t) && /\$/.test(bar.st[2].t) && bar.st.every((s) => s.ic && s.tip), 'computer: energy, health and money, each an icon, a number and a tooltip (' + bar.st.map((s) => s.t).join(' | ') + ')');
    check(!/Rank|Record|#\d/.test(bar.t), 'computer: no rank or record in the bar');
    check(bar.cells === 52 && bar.now === wk, 'computer: the season strip has 52 weeks, this week marked (' + bar.now + ' of ' + bar.cells + ')');
    const save0 = await P.page.evaluate(() => localStorage.getItem('eli-career'));
    check(!(await P.page.$('.htr i')), 'computer: a save without a week-start record shows no change');
    await P.ev("CM.wk0 = { w: cmAbsW(CM), e: Math.round(CM.energy) + 20, m: cmShopCfg(CM).bal - 400, inj: 0 }; renderCM()");
    const tr = await P.page.evaluate(() => [].map.call(document.querySelectorAll('#cmHud .hst'), (x) => (x.querySelector('.htr .dn') ? 'down' : x.querySelector('.htr .up') ? 'up' : 'flat')));
    check(tr[2] === 'up' && tr[0] === 'flat' && tr[1] === 'flat', 'computer: money still shows its change since the week began; energy and health show no change bar (' + tr.join() + ')');
    const lv = await P.page.evaluate(() => [].map.call(document.querySelectorAll('#cmHud .hst .hlv i'), (i) => parseInt(i.style.width, 10)));
    const en = await P.ev('Math.round(CM.energy)');
    check(lv.length === 2 && lv[0] === en && lv[1] === 100, 'computer: energy fills to its level out of 100 and a fit Lily has a full health bar (' + lv.join() + ')');
    await P.ev('CM.inj = 2; renderCM()');
    check(await P.page.evaluate(() => parseInt(document.querySelectorAll('#cmHud .hst .hlv i')[1].style.width, 10)) === 60, 'computer: an injury shortens the health bar');
    await P.ev('CM.inj = 0; renderCM()');
    await P.ev("CM.wk0.w -= 1; renderCM()");
    check(!(await P.page.$('.htr i')), 'computer: last week\'s record is not this week\'s change');
    await P.ev("delete CM.wk0; renderCM()");
    check(await P.page.evaluate(() => localStorage.getItem('eli-career')) === save0, 'computer: drawing the bar never changes the save');
    await P.page.click('#cmHud .bseason'); await P.page.waitForTimeout(150);
    check(await P.ev('cmTab') === 'cal', 'computer: the strip opens the calendar');
    await P.ev("cmTab = 'home'; cmWeek(false); renderCM()");
    check(await P.ev('!!(CM.wk0 && CM.wk0.w === cmAbsW(CM) && CM.wk0.e === Math.round(CM.energy))'), 'computer: a new week records where energy, health and money stood');
    check(!P.errs.length, 'computer: no page errors ' + P.errs.slice(0, 2).join(' | '));
    await P.ctx.close();

    // 4: the phone keeps its strip
    P = await page0(browser, phone, FX('v107-lily-career.json'));
    check(!!(await P.page.$('#cmHud .pstrip')) && !(await P.page.$('#cmHud .bseason')), 'phone: keeps its own strip');
    check(!P.errs.length, 'phone: no page errors ' + P.errs.slice(0, 2).join(' | '));
    await P.ctx.close();

    // 5: the Scouting report needs a coach
    P = await page0(browser, desk, FX('v111-lily-mid-tournament-rivals.json'));
    const scout = () => P.page.evaluate(() => !!document.querySelector('#cmRoot [data-act="hub"][data-v="scout"]'));
    check(await P.ev("CM.stage === 'youth' && !!(CM.ev && !CM.ev.done)") && !(await scout()), 'a junior on match day has no Scouting report');
    check(!!(await P.page.$('#cmRoot .scoutmini')), 'the match day still names the opponent');
    check(!(await P.page.$('#cmRoot [data-act="hub"][data-v="plan"]')), 'no Game plan on match day');
    await P.ev("CM.stage = 'college'; CM.school = CM.school || { n: 'Pacific Tech' }; renderCM()");
    check(await scout(), 'college: the head coach scouts');
    await P.ev("CM.stage = 'pro'; renderCM()");
    check(!(await scout()), 'a pro without a team coach: no Scouting report');
    await P.ev("ptCoachSet(CM, true); renderCM()");
    check(await scout(), 'a pro with a team coach: the report is back');
    await P.page.click('#cmRoot [data-v="scout"]'); await P.page.waitForTimeout(150);
    check(/SCOUTING REPORT/.test(await P.page.textContent('#cmRoot')), 'it opens');
    await P.ev("ptCoachSet(CM, false); renderCM()");
    check(!/SCOUTING REPORT/.test(await P.page.textContent('#cmRoot')), 'letting the coach go closes an open report');
    check(!P.errs.length, 'scouting: no page errors ' + P.errs.slice(0, 2).join(' | '));
    await P.ctx.close();
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\ntop-bar: ok');
})();
