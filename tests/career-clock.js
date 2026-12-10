// The career clock: it runs by itself with pause and three speeds, waits for anything that needs the player,
// plays exactly the career Continue plays (speed changes nothing), obeys the player's list of stops, and keeps
// only the day of the week in the save. Days (step 3): events wait on Saturday, entering early skips to it,
// Home marks today, and a reload opens on the same day. The week plan (step 4): Train > Week sets hard, easy and
// rest days, every hour is still trained, and the plan is saved. Daily rules (step 5): energy moves by the day as the plan
// shapes it, injuries can come mid-week, and event weeks have no daily training. Computer and phone.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8797, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const ev = (page, code) => page.evaluate((x) => window.RT.ev(x), code);
// a new seeded career with the opening messages answered, on Lily's Home
const START = "RT.seed(SEED); if (!$('menu').hidden) { mmClose(); } setTab('cm'); C.cm = null; CM = null; cmStart('setter'); var c0 = C.cm; c0.pending = null; c0.storyAfter = null; c0.recap = null; renderCM(); RT.seed(SEED + 1); 1";
const start = async (page, seed) => { await ev(page, START.replace(/SEED/g, seed)); const sk = await page.$('#askSkip'); if (sk && await sk.isVisible()) await sk.click(); };
const snap = (page) => ev(page, "JSON.stringify(C.cm, function (k, v) { return k === 'id' || k === 'nid' || k === 'seenId' ? undefined : v; })");
const week = (page) => ev(page, 'C.cm.year * 52 + C.cm.week');
const label = (page) => page.evaluate(() => { const L = Array.prototype.filter.call(document.querySelectorAll('[data-clkl]'), (x) => x.offsetParent !== null)[0]; return L ? L.textContent : null; });
// answers whatever needs the player, always the first option, until time can move again
const answer = (page) => page.evaluate(() => {
  const order = ['#cmStory [data-act="choice"]', '#cmStory [data-act="storyok"]', '#cmStory [data-act="recapok"]', '[data-act="choice"]', '[data-act="storyok"]', '[data-act="recapok"]', '[data-act="partner"]', '[data-act="recruit"]', '[data-act="specpick"]', '[data-act="speclater"]', '[data-act="enter"]', '[data-act="simall"]', '[data-act="sim"]', '[data-act="next"]'];
  for (let n = 0; n < 40; n++) {
    let b = null; for (let i = 0; i < order.length && !b; i++) b = Array.prototype.filter.call(document.querySelectorAll(order[i]), (x) => x.offsetParent !== null && !x.disabled)[0];
    if (!b) return n; b.click();
  }
  return -1;
});
const STOPS = 5;
const waitFor = async (page, code, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(page, code)) return true; await page.waitForTimeout(40); } return false; };

async function run(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { try { localStorage.setItem('volley-guide', '1'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [], L = lay.name + ': ';
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  const tap = (sel) => page.evaluate((s) => { const b = Array.prototype.filter.call(document.querySelectorAll(s), (x) => x.offsetParent !== null)[0]; if (!b) throw new Error('not on screen: ' + s); b.click(); }, sel);

  // 1. Continue's career over a few stops, for comparison
  await start(page, 11); const w0 = await week(page), contSnaps = [];
  for (let i = 0; i < STOPS; i++) { await tap('[data-act="cont"]'); contSnaps.push(await snap(page)); await answer(page); }
  const contWeek = await week(page);
  check(contWeek > w0 + 3, L + 'Continue still skips ahead (' + (contWeek - w0) + ' weeks over ' + STOPS + ' stops)');

  // 2. the clock starts paused and nothing moves
  await start(page, 11);
  check(await label(page) === 'Paused', L + 'a career opens with the clock paused');
  await page.waitForTimeout(700);
  check(await week(page) === w0, L + 'no time passes while paused');

  // 3. running: days tick at the chosen speed, then the week plays
  await tap('[data-act="clksp"][data-v="3"]'); await tap('[data-act="clkgo"]');
  const seen = {}; const t0 = Date.now();
  while (Date.now() - t0 < 900 && await week(page) === w0) { seen[await label(page)] = 1; await page.waitForTimeout(25); }
  const tWeek = Date.now() - t0;
  check(Object.keys(seen).filter((d) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(d)).length >= 4, L + 'the day of the week ticks by (' + Object.keys(seen).join(' ') + ')');
  check(await week(page) === w0 + 1 && tWeek > 350 && tWeek < 900, L + 'speed 3 plays a week in about half a second (' + tWeek + ' ms)');
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('eli-career')).cm.week) === await ev(page, 'C.cm.week'), L + 'the week is saved as soon as it ends');

  // 4. it waits for what needs the player, and the career is the one Continue gives
  await ev(page, 'CLK_MS = [70, 25, 8]; 1');   // the rest of the check runs the clock ten times faster; the weeks are the same
  const held = 'CLK.on && !!CLK.held && (!!cmNeedsYou(C.cm) || !!(C.cm.ev && C.cm.ev.done))', clkSnaps = [];
  let waited = true, said = true, still = true;
  for (let i = 0; i < STOPS; i++) {
    waited = waited && await waitFor(page, held, 15000); said = said && await label(page) === 'Waiting';
    const wH = await week(page); await page.waitForTimeout(150); still = still && await week(page) === wH;
    clkSnaps.push(await snap(page)); await answer(page);
  }
  check(waited, L + 'the clock waits at each thing that needs the player');
  check(said, L + 'and says it is waiting');
  check(still, L + 'no week passes while it waits');
  check(await week(page) === contWeek, L + 'it reaches the same week as Continue');
  check(clkSnaps.every((x, i) => x === contSnaps[i]), L + 'the career played on the clock is exactly the career Continue plays, at every stop');
  const wHeld = await week(page);
  check(await waitFor(page, 'C.cm.year * 52 + C.cm.week > ' + wHeld + ' || ' + held, 3000), L + 'it carries on by itself once that is dealt with');
  await ev(page, 'var c1 = C.cm; c1.pending = null; c1.storyAfter = null; renderCM(); 1');

  // 5. pause, keys, hidden page
  await tap('[data-act="clkgo"]');
  check(await label(page) === 'Paused', L + 'the button pauses it');
  if (lay.name === 'computer') {
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('Space'); check(await ev(page, 'CLK.on'), L + 'Space runs it');
    await page.keyboard.press('1'); check(await ev(page, 'CLK.sp') === 1, L + 'keys 1 to 3 set the speed');
    await page.keyboard.press('Space'); check(!(await ev(page, 'CLK.on')), L + 'Space pauses it');
    await page.keyboard.press('3');
  }
  await tap('[data-act="clkgo"]');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  check(!(await ev(page, 'CLK.on')), L + 'a hidden page pauses the clock');
  await page.evaluate(() => { delete document.hidden; });

  // 6. the list of stops
  await tap('[data-act="clkopt"]');
  check(await page.evaluate(() => Array.prototype.some.call(document.querySelectorAll('.clkpop'), (p) => !p.hidden && p.offsetParent !== null)), L + 'Stops opens the list');
  const sw = () => page.evaluate(() => Array.prototype.filter.call(document.querySelectorAll('[data-act="clkstop"][data-k="energy"]'), (x) => x.offsetParent !== null)[0].getAttribute('aria-checked'));
  check(await sw() === 'true', L + 'low energy stops the clock unless switched off');
  await tap('[data-act="clkstop"][data-k="energy"]');
  check(await sw() === 'false' && await page.evaluate(() => JSON.parse(localStorage.getItem('eli-cm-clock')).stops.energy) === false, L + 'a switch flips and is kept on this device');
  check(!/clk|"stops"/i.test(await page.evaluate(() => localStorage.getItem('eli-career'))), L + 'the clock\'s speed and stops are not in the save');
  // the same week, with a stop on and off: an exhausted Lily
  await start(page, 11);
  const stopOf = (on) => ev(page, "(function () { var keep = JSON.stringify(C.cm); RT.seed(5); var c = C.cm; c.pending = null; var s0 = cmStop0(c); s0.e = true; c.energy = 3; var w = cmStepWeek(c, s0, " + on + "); var e = c.energy; C.cm = CM = JSON.parse(keep); return w + ':' + (e < 25); })()");
  check(await stopOf('null') === 'energy:true', L + 'Continue stops for low energy');
  check(await stopOf('{ inj: true, ab: true, energy: true }') === 'energy:true', L + 'so does the clock with that stop on');
  check(await stopOf('{ inj: true, ab: true, energy: false }') === ':true', L + 'and it plays on with that stop off');
  await tap('[data-act="clkstop"][data-k="energy"]');

  // 6b. days: an event waits on Saturday, Home marks today, entering early skips to Saturday, the week button finishes the week
  await start(page, 11);
  const toEvent = "(function () { var n = 0, c; while (n++ < 30) { cmContinue(); c = C.cm; if (cmEvWaits(c)) break; c.pending = null; c.storyAfter = null; c.recap = null; } renderCM(); return JSON.stringify([c.day, cmNeedsYou(c), !!cmEvWaits(c)]); })()";
  const atEv = JSON.parse(await ev(page, toEvent));
  check(atEv[0] === 5 && /^Event today/.test(atEv[1]) && atEv[2], L + 'Continue stops for an event on Saturday (day ' + atEv[0] + ', ' + atEv[1] + ')');
  const strip = () => page.evaluate(() => { const S = Array.prototype.filter.call(document.querySelectorAll('[data-dweek]'), (x) => x.offsetParent !== null)[0]; if (!S) return null; const now = S.querySelectorAll('.dcell.now'); return { n: S.querySelectorAll('.dcell').length, now: now.length === 1 ? now[0].querySelector('b').textContent : '', ev: (S.querySelector('.dcell.ev b') || {}).textContent || '', line: S.querySelector('.dnow b').textContent, wide: S.scrollWidth <= S.clientWidth + 1 }; });
  let st = await strip();
  check(st && st.n === 7 && st.now === 'Sat' && st.ev === 'Sat' && st.line === 'Saturday' && st.wide, L + 'Home shows the seven days with a marker on today and the event on Saturday ' + JSON.stringify(st));
  await ev(page, 'C.cm.day = 1; renderCM(); 1'); st = await strip();
  check(st.now === 'Tue' && await ev(page, "!cmNeedsYou(C.cm) && cmWeekHeld(C.cm)"), L + 'before Saturday the days can pass, but the week cannot be skipped past the event');
  const wEv = await week(page);
  await tap('[data-act="clksp"][data-v="3"]'); await tap('[data-act="clkgo"]');
  check(await waitFor(page, 'C.cm.day === 5 && CLK.on && !!CLK.held', 5000) && await week(page) === wEv, L + 'the clock runs Tuesday to Saturday and waits there for the event');
  st = await strip(); check(st.now === 'Sat', L + 'and the marker moved with it (' + st.now + ')');
  await tap('[data-act="clkgo"]');
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('eli-career')).cm.day) === 5, L + 'pausing saves the day');
  await ev(page, 'C.cm.day = 2; renderCM(); 1'); await tap('[data-act="enter"]');
  check(await ev(page, 'C.cm.day === 5 && !!C.cm.ev'), L + 'entering early skips to Saturday');
  await start(page, 11); await ev(page, 'C.cm.day = 3; renderCM(); 1'); const wT = await week(page); await tap('[data-act="week"]');
  await ev(page, "if (cmDrill) { cmDrill = null; cancelAnimationFrame(drillRAF); cmWeek(true); renderCM(); } 1");
  check(await week(page) === wT + 1 && await ev(page, 'C.cm.day') === 0, L + 'Train 1 week finishes the week and the next one opens on Monday');
  // 6c. the week plan (step 4)
  await start(page, 11); await ev(page, "cmTab = 'train'; cmSubV = 'week'; renderCM(); 1");
  const plan = () => ev(page, "(function () { var D = cmDayPlan(C.cm), h = 0, r = 0; D.forEach(function (d) { d.a.forEach(function (x) { if (x[0] === 'rec') r += x[1]; else h += x[1]; }); }); return JSON.stringify({ k: D.map(function (d) { return d.k; }).join(), h: Math.round(h * 100) / 100, r: Math.round(r * 100) / 100, want: trLoad(C.cm.tr), rec: C.cm.tr.rec || 0, rest: D.filter(function (d) { return d.k === 'rest' && d.a.some(function (x) { return x[0] !== 'rec'; }); }).length }); })()").then(JSON.parse);
  check(await page.evaluate(() => Array.prototype.filter.call(document.querySelectorAll('[data-act="wkd"]'), (x) => x.offsetParent !== null).length) === 7, L + 'Train > Week shows seven days');
  await tap('[data-act="wkp"][data-v="peaks"]'); let P = await plan();
  check(P.k === 'normal,hard,easy,hard,easy,normal,rest' && await ev(page, "C.cm.wk7.join()") === P.k, L + 'a preset sets the plan (' + P.k + ')');
  check(Math.abs(P.h - P.want) < 0.01 && Math.abs(P.r - P.rec) < 0.01 && P.rest === 0, L + 'every hour from Hours is still trained, none on a rest day (' + P.h + ' of ' + P.want + ' h)');
  const dayH = await ev(page, "JSON.stringify(cmDayPlan(C.cm).map(function (d) { return Math.round(d.h * 10) / 10; }))").then(JSON.parse);
  check(dayH[1] > dayH[0] && dayH[0] > dayH[2] && dayH[6] === 0, L + 'hard days get more hours than normal ones, easy days fewer (' + dayH.join(' ') + ')');
  await tap('[data-act="wkd"][data-i="1"]');
  check(await ev(page, "C.cm.wk7[1]") === 'normal' && await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-i')) === '1', L + 'clicking a day changes it and keeps the focus there');
  await ev(page, "C.cm.wk7 = ['easy', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest']; renderCM(); 1"); await tap('[data-act="wkd"][data-i="0"]');
  check(await ev(page, "C.cm.wk7.some(function (k) { return k !== 'rest'; })"), L + 'a plan always keeps a training day');
  P = await plan(); check(Math.abs(P.h - P.want) < 0.01, L + 'and the hours are all still there (' + P.h + ' h)');
  // 6d. daily rules (step 5): energy moves by the day, the plan shapes it, injuries can come mid-week
  const wkRun = (wk, setup) => ev(page, "(function () { var keep = JSON.stringify(C.cm), c = C.cm; c.pending = null; c.storyAfter = null; c.recap = null; c.inj = 0; c.ev = null; c.day = 0; c.energy = 60; c.wd = null; " + (setup || '') + " c.wk7 = " + JSON.stringify(wk) + "; CM = c; var s0 = cmStop0(c), E = [], why = '', n = 0; var s1 = JSON.stringify(c.s); while (n++ < 6 && !why) { why = cmStepDay(c, { inj: false, ab: true, e: false, top: c.news[0] }, { inj: true, ab: false, energy: false }); E.push(Math.round(c.energy * 10) / 10); } var out = { E: E, why: why, day: c.day, inj: c.inj, wd: c.wd ? c.wd.inj : null, s: JSON.stringify(c.s) === s1, wx: c.wd && c.wd.x ? Object.keys(c.wd.x).reduce(function (a, k) { return a + c.wd.x[k]; }, 0) : 0 }; " + (setup ? "trCalc = window.__trc || trCalc; " : '') + "C.cm = CM = JSON.parse(keep); return JSON.stringify(out); })()").then(JSON.parse);
  await start(page, 12); await ev(page, "var c3 = C.cm; c3.tr = trPreset('balanced', trBudgetCM(c3), cmRoleWeak(c3)); 1");
  const St = await wkRun(['normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'rest']), Hd = await wkRun(['normal', 'hard', 'easy', 'hard', 'easy', 'normal', 'rest']);
  check(St.E[0] !== 60 && St.E.every((e, i) => i === 0 || Math.abs((St.E[i] - St.E[i - 1]) - (St.E[1] - St.E[0])) < 0.2), L + 'energy moves day by day, evenly on a Steady week (' + St.E.join(' ') + ')');
  check(Hd.E[1] - Hd.E[0] < St.E[1] - St.E[0] - 0.3 && Hd.E[2] - Hd.E[1] > St.E[2] - St.E[1] + 0.3, L + 'a hard day costs more and an easy day less (' + Hd.E.join(' ') + ')');
  check(Math.abs(Hd.E[5] - St.E[5]) < 0.3 + 0.01, L + 'by Saturday the week has cost the same either way');
  check(St.wx > 0 && Hd.wx > 0, L + 'and the days have already given skill XP (' + Math.round(St.wx) + ' and ' + Math.round(Hd.wx) + ')');
  const Hurt = await wkRun(['hard', 'hard', 'hard', 'hard', 'hard', 'hard', 'rest'], "window.__trc = trCalc; trCalc = function () { var r = window.__trc.apply(this, arguments); r.risk = 9; return r; };");
  check(Hurt.why === 'inj' && Hurt.inj > 0 && Hurt.wd === Hurt.day - 1 && Hurt.day < 6, L + 'an injury can come mid-week and stops time that day (day ' + Hurt.day + ')');
  const Ev = await ev(page, "(function () { var keep = JSON.stringify(C.cm), n = 0, c; while (n++ < 30) { cmContinue(); c = C.cm; if (cmEvWaits(c)) break; c.pending = null; c.storyAfter = null; c.recap = null; } c.day = 0; c.wd = null; var e0 = c.energy; cmStepDay(c, cmStop0(c)); cmStepDay(c, cmStop0(c)); var out = c.energy === e0 && !c.wd; C.cm = CM = JSON.parse(keep); return out; })()");
  check(Ev, L + 'no daily training rules in a week with an event she can enter');
  // 6e. gains by the day (step 5, second half)
  const day1 = (e) => ev(page, "(function () { var keep = JSON.stringify(C.cm), c = C.cm; c.pending = null; c.storyAfter = null; c.recap = null; c.inj = 0; c.ev = null; c.day = 0; c.wd = null; c.energy = " + e + "; c.wk7 = null; CM = c; var D = cmDayPlan(c), b0 = JSON.stringify(c.bd), d = 0; while (d < 6 && !D[d].a.some(function (y) { return SK.indexOf(y[0]) >= 0; })) d++; cmDayRules(c, d); var out = { x: c.wd.x, mon: D[d].a.map(function (y) { return y[0]; }), body: JSON.stringify(c.bd) !== b0, d: d }; C.cm = CM = JSON.parse(keep); return JSON.stringify(out); })()").then(JSON.parse);
  const Fr = await day1(90), Ti = await day1(30), xs = (o) => Object.keys(o.x).reduce((a, k) => a + o.x[k], 0);
  check(Object.keys(Fr.x).length > 0 && Object.keys(Fr.x).every((k) => Fr.mon.indexOf(k) >= 0) && Fr.body, L + "a day's training gives that day's skills their XP that day (day " + Fr.d + ': ' + Object.keys(Fr.x).join(', ') + '), and moves her body');
  const rat = xs(Fr) / xs(Ti);
  check(rat > 2.2 && rat < 2.9, L + 'a day started fresh gives more than a tired one (x' + rat.toFixed(2) + ' at energy 90 vs 30)');
  const Same = await ev(page, "(function () { var keep = JSON.stringify(C.cm), pick = function (c) { return JSON.stringify([c.s, c.xp, c.bd, c.energy, c.inj, c.form, c.news.length]); }, prep = function () { var c = C.cm; c.pending = null; c.storyAfter = null; c.recap = null; c.inj = 0; c.ev = null; c.day = 0; c.wd = null; c.energy = 70; c.wk7 = ['hard', 'easy', 'normal', 'hard', 'easy', 'normal', 'rest']; c.form = null; CM = c; return c; }; var c = prep(), n = 0; while (n++ < 7 && cmAbsW(c) === cmAbsW(JSON.parse(keep))) cmStepDay(c, cmStop0(c)); var A = JSON.parse(pick(C.cm)); C.cm = CM = JSON.parse(keep); prep(); cmWeek(true); var B = JSON.parse(pick(C.cm)); C.cm = CM = JSON.parse(keep); var bad = A.map(function (v, i) { return JSON.stringify(v) === JSON.stringify(B[i]) ? '' : i + ': ' + JSON.stringify(v).slice(0, 150) + ' vs ' + JSON.stringify(B[i]).slice(0, 150); }).filter(Boolean); return bad.length ? bad.join(' | ') : 'same'; })()");
  check(Same === 'same', L + 'a week played day by day and the same week played at once (Train 1 week) end with the same skills, body, energy and practice' + (Same === 'same' ? '' : ': ' + Same.slice(0, 300)));
  const Old = await ev(page, "(function () { var keep = JSON.stringify(C.cm), c = C.cm; c.pending = null; c.storyAfter = null; c.recap = null; c.inj = 0; c.ev = null; c.day = 3; c.energy = 70; CM = c; c.wd = { w: cmAbsW(c), e0: 70, m: 7, hd: 4, inj: -1 }; var x0 = JSON.stringify(c.xp) + JSON.stringify(c.s), w0 = cmAbsW(c); cmWeek(true); var out = cmAbsW(C.cm) === w0 + 1 && JSON.stringify(C.cm.xp) + JSON.stringify(C.cm.s) !== x0 && !C.cm.wd; C.cm = CM = JSON.parse(keep); return out; })()");
  check(Old, L + 'a week saved half way before daily gains finishes the old way: its gains come when Sunday ends');
  // a reload in the middle of a week opens on the same day
  await ev(page, "var c2 = C.cm; c2.pending = null; c2.storyAfter = null; c2.recap = null; c2.day = 3; c2.wk7 = ['hard', 'hard', 'normal', 'easy', 'easy', 'normal', 'rest']; save(); 1");
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  await ev(page, "if (!$('menu').hidden) { mmClose(); } setTab('cm'); renderCM(); 1");
  check(await ev(page, 'C.cm.day') === 3 && (await strip()).now === 'Thu' && !(await ev(page, 'CLK.on')), L + 'a reload in the middle of a week opens on the same day, paused');
  check(await ev(page, "C.cm.wk7.join()") === 'hard,hard,normal,easy,easy,normal,rest', L + 'and with the same week plan');

  // 7. a reload: same week, paused, speed remembered
  const wEnd = await ev(page, 'renderCM(); save(); C.cm.year * 52 + C.cm.week');
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  await ev(page, "if (!$('menu').hidden) { mmClose(); } setTab('cm'); renderCM(); 1");
  check(await week(page) === wEnd && !(await ev(page, 'CLK.on')) && await ev(page, 'CLK.sp') === 3, L + 'after a reload: the same week, paused, the speed remembered');
  check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}
(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    await run(browser, { name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } });
    await run(browser, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\ncareer-clock: ok');
})();
