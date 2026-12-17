// Coach Mode's individuals (overhaul Stage 2, docs/coach-mode.md section 14): through the real page, on computer and phone.
//  1. Making a coach: a name, a background, points to place (never below the background, never past the cap, never more
//     than there are), a look; the name survives every press; Start coaching saves the sheet.
//  2. The sheet's rules: what a new coach may start with, the attribute and trait multipliers, a coach without a sheet is
//     a plain 6 in everything and reading it never changes the save; the sheet is set once.
//  3. Recruit shows each player's personality and her rating as this coach sees it: a range that always holds the true
//     rating and narrows with Scouting.
//  4. Squad shows the pair's chemistry; a player's page opens with her type on the ring, five traits, seven skills with
//     ceilings, her body and her results, fits the screen and goes back.
//  5. Chemistry: a new pair reads as its match-up's start without touching the save; the partner rule's steps move it,
//     faster for a click than a clash; a match day and a training week move it; it feeds the match by the partner formula.
//  6. Morale: a win lifts it, a loss costs a composed player less, it stays between 0 and 100 and moves Mental by at most 3.
//  7. The same seed gives the same people and the same weeks on computer and phone; Lily's career is untouched.
//  8. A coach's save from before Stage 2 loads: no sheet (Office offers to set one, once), the pair plays on.
// Run: node tests/coach-individuals.js   (about 25 s). WRITE_FIXTURE=1 writes tests/fixtures/v132-coach-individuals.json.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8813, GAME = path.join(__dirname, '..', 'game', 'index.html');
const LILY = fs.readFileSync(path.join(__dirname, 'fixtures', 'v124-lily-drill.json'), 'utf8');
const OLD = fs.readFileSync(path.join(__dirname, 'fixtures', 'v131-coach-inbox.json'), 'utf8');
const FIX = path.join(__dirname, 'fixtures', 'v132-coach-individuals.json');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const ev = (page, code) => page.evaluate((a) => window.RT.ev(a), code);
const evJ = async (page, code) => JSON.parse(await ev(page, 'JSON.stringify(' + code + ')'));

async function open(browser, ctxOpt, save) {
  const ctx = await browser.newContext(ctxOpt);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.evaluate((s) => { localStorage.setItem('volley-guide', '1'); localStorage.removeItem('eli-career-tab'); if (s) localStorage.setItem('eli-career', s); }, save || '');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  return { ctx, page, errs };
}
const stored = (page, k) => page.evaluate((key) => JSON.stringify(JSON.parse(localStorage.getItem('eli-career'))[key] || null), k);
const goTab = async (page, v) => { await page.locator('#coNav .nb[data-v=' + v + ']').click(); await page.waitForTimeout(120); };
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
// ask by the rules until there is a pair: always the middle of who can still be asked (the same pair every time)
const { RECRUIT } = require('./coach-helpers');
const PAIR = "(function () { var c = C.co; " + RECRUIT.replace(/\s*\n\s*/g, ' ') + "(c, '14U'); coView = 0; save(true); renderCO(); return c.coach.pairs.length; })()";

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    const same = {};
    for (const lay of [{ name: 'computer', o: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', o: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const { ctx, page, errs } = await open(browser, lay.o, LILY), L = lay.name + ': ';
      await ev(page, 'save(true)'); const lily0 = await stored(page, 'cm');
      await ev(page, "RT.seed(11); if (!$('menu').hidden) mmClose(); setTab('co'); 1"); await page.waitForTimeout(250);

      // 1. making a coach
      const mk0 = await evJ(page, "{ bgs: document.querySelectorAll('#coScreen [data-co=mkbg]').length, rows: document.querySelectorAll('#coScreen .coat').length, left: +$('coLeft').textContent, look: document.querySelectorAll('#coScreen .comkL canvas').length, minus: document.querySelectorAll('#coScreen [data-co=mk][data-d=\"-1\"]:not([disabled])').length }");
      check(mk0.bgs === 5 && mk0.rows === 5 && mk0.left === 6 && mk0.look === 1 && mk0.minus === 0, L + 'a new coach chooses from five backgrounds, has five attributes, six points to place and a figure; nothing can go below the background');
      await page.fill('#coName', 'Coach T');
      await page.locator('#coScreen [data-co=mkbg][data-v=teacher]').click();
      const base = await evJ(page, 'coDraft.at');
      check(base.mot === 10 && base.tac === 8 && base.tec === 6 && base.phy === 6 && base.sco === 6, L + 'a background sets where the attributes start (Teacher: Motivation 10, Tactical 8, the rest 6)');
      for (let i = 0; i < 6; i++) { const b = page.locator('#coScreen [data-co=mk][data-k=mot][data-d="1"]'); if (await b.isDisabled()) break; await b.click(); }
      const capd = await evJ(page, '{ mot: coDraft.at.mot, left: coDraftLeft(coDraft) }');
      check(capd.mot === 14 && capd.left === 2 && await page.locator('#coScreen [data-co=mk][data-k=mot][data-d="1"]').isDisabled(), L + 'one attribute stops at the cap of 14 with points still left');
      await page.locator('#coScreen [data-co=mk][data-k=sco][data-d="1"]').click(); await page.locator('#coScreen [data-co=mk][data-k=sco][data-d="1"]').click();
      check(await ev(page, 'coDraftLeft(coDraft)') === 0 && await page.locator('#coScreen [data-co=mk][data-d="1"]:not([disabled])').count() === 0, L + 'with no points left every + is off');
      await page.locator('#coScreen [data-co=mk][data-k=sco][data-d="-1"]').click(); await page.locator('#coScreen [data-co=mk][data-k=tec][data-d="1"]').click();
      const ls0 = await ev(page, 'coDraft.ls'); await page.locator('#coScreen [data-co=mklook]').click();
      check(await ev(page, 'coDraft.ls') !== ls0 && await page.inputValue('#coName') === 'Coach T', L + 'New look changes the figure, and the name survives every press');
      check(await fits(page), L + 'the making screen fits');
      check(await stored(page, 'co') === 'null', L + 'nothing is saved until Start coaching');
      await ev(page, 'coDraft.ls = 4242; 1');   // the look is the one thing not seeded: pin it so both layouts save the same coach
      await page.locator('#coScreen [data-co=new]').click(); await page.waitForTimeout(200);
      const co = await evJ(page, '{ n: C.co.coach.n, bg: C.co.coach.bg, at: C.co.coach.at, ls: C.co.coach.ls, draft: !!coDraft, tab: coTab }');
      check(co.n === 'Coach T' && co.bg === 'teacher' && JSON.stringify(co.at) === JSON.stringify({ tec: 7, phy: 6, tac: 8, mot: 14, sco: 7 }) && co.ls === 4242 && !co.draft && co.tab === 'recruit', L + 'Start coaching saves the coach\'s sheet as it was set: ' + JSON.stringify(co.at));
      check(JSON.parse(await stored(page, 'co')).coach.at.mot === 14, L + 'and it is in the save');

      // 3. Recruit: personalities and ratings as this coach sees them
      const rec = await evJ(page, "(function () { var c = C.co, L = coPool(c, coDivSel), ok = true, w = -1; L.forEach(function (p) { var S = coSeen(c, p); w = S.w; if (!(S.lo <= Math.round(p.o) && Math.round(p.o) <= S.hi && S.hi - S.lo === 2 * S.w)) ok = false; }); var at = c.coach.at; c.coach.at = { tec: 6, phy: 6, tac: 6, mot: 6, sco: 20 }; var x = L.every(function (p) { var S = coSeen(c, p); return S.w === 0 && S.lo === Math.round(p.o) && S.hi === S.lo; }); c.coach.at = { tec: 6, phy: 6, tac: 6, mot: 6, sco: 1 }; var w1 = coSeen(c, L[0]).w; c.coach.at = at; return { n: L.length, ok: ok, w: w, exact: x, w1: w1, badges: document.querySelectorAll('#coScreen .corec .cops').length, rows: document.querySelectorAll('#coScreen .corec').length, rng: /\\d+-\\d+ OVR/.test(document.querySelector('#coScreen .corec .mini').textContent) }; })()");
      check(rec.n > 10 && rec.rows === rec.n && rec.badges === rec.n, L + 'every one of the ' + rec.n + ' players on Recruit shows her personality');
      check(rec.ok && rec.rng && rec.w === 4 && rec.exact && rec.w1 === 5, L + 'her rating is a range that always holds the true rating: within 8 points at Scouting 7, exact at 20, widest at 1');
      check(await ev(page, PAIR) === 1, L + 'recruiting makes a pair');
      const who = await evJ(page, "(function () { var c = C.co, pr = c.coach.pairs[0], ps = coPlayers(c, pr); return { a: coPs(c, ps[0]), b: coPs(c, ps[1]), fit: coFit(c, pr), cp: coCp(c, pr), saved: pr.cp || null, style: coStyleFit(c, pr), start: PS_FIT[coFit(c, pr)].cp }; })()");
      check(JSON.stringify(who.cp) === JSON.stringify(who.start) && who.saved === null, L + 'a new pair (' + who.a.n + ' + ' + who.b.n + ': ' + ['they clash', 'neutral', 'they click'][who.fit + 1] + ') reads as its match-up\'s starting chemistry, and reading it saves nothing');

      // 4. Squad, chemistry and a player's page
      await goTab(page, 'squad');
      const sq = await evJ(page, "{ badges: document.querySelectorAll('#coScreen .copair .cops').length, pages: document.querySelectorAll('#coScreen [data-co=view]').length, chem: document.querySelectorAll('#coScreen .cotr').length, mo: document.querySelectorAll('#coScreen .cobar.mo').length }");
      check(sq.badges === 2 && sq.pages === 2 && sq.chem === 3 && sq.mo === 2 && await fits(page), L + 'Squad shows both personalities, morale, the three parts of chemistry and a page button for each player');
      await page.locator('#coScreen [data-co=view]').first().click(); await page.waitForTimeout(150);
      const pg = await evJ(page, "{ view: coView, a: C.co.coach.pairs[0].a, ring: document.querySelectorAll('#coScreen svg.coring circle').length, lines: document.querySelectorAll('#coScreen svg.coring line').length, rows: document.querySelectorAll('#coScreen .cotr').length, marks: document.querySelectorAll('#coScreen .cobar u').length, body: document.querySelectorAll('#coScreen .bgrid .bt').length, panels: document.querySelectorAll('#coScreen .panel').length }");
      const want = await evJ(page, "(function () { var k = coPs(C.co, coPlayers(C.co, C.co.coach.pairs[0])[0]).k; return PS_TYPES.filter(function (T) { return T.k !== k && psFit(k, T.k) !== 0; }).length; })()");
      check(pg.view === pg.a && pg.ring === 8 && pg.lines === want && pg.rows === 12 && pg.marks === 7 && pg.body >= 8 && pg.panels === 6, L + 'her page opens: the ring of eight with a line to each type she clicks or clashes with (' + want + '), five traits, seven skills with ceiling marks, her body, her results, and the talk panel (Stage 6)');
      check(await fits(page), L + 'the page fits the screen');
      const u0 = await page.locator('#coScreen .bgrid .bt b').first().innerText(); await page.locator('#coScreen [data-units]').click(); await page.waitForTimeout(120);
      check(await page.locator('#coScreen .bgrid .bt b').first().innerText() !== u0 && await ev(page, 'coView') === pg.a, L + 'the units button switches her measurements and stays on her page');
      await page.locator('#coScreen [data-units]').click();
      await page.locator('#coScreen [data-co=view]').nth(1).click(); await page.waitForTimeout(120);
      check(await ev(page, 'coView === C.co.coach.pairs[0].b ? 1 : 0') === 1, L + 'the button beside Squad goes to her partner\'s page');
      await page.locator('#coScreen [data-co=view][data-id="0"]').click(); await page.waitForTimeout(120);
      check(await ev(page, 'coView') === 0 && await page.locator('#coScreen .copair .coP').count() === 2, L + 'and Squad goes back');
      await goTab(page, 'office');
      check(await page.locator('#coScreen .coat').count() === 5 && await page.locator('#coScreen [data-co=mk]').count() === 0 && await page.locator('#coScreen .comkL canvas').count() === 1 && await fits(page), L + 'Office shows the coach\'s figure and five attributes, and nothing to set again');

      // 5 and 6. chemistry and morale by the weeks, with the stop on for a match day
      await ev(page, "C.co.coach.stop = 1; var n = 0; while (!coWaits(C.co) && n++ < 400) coStepDay(C.co); save(true); coTab = 'home'; renderCO(); 1");
      const b4 = await evJ(page, "(function () { var c = C.co, pr = c.coach.pairs[0], w = coWaits(c); return { cp: coCp(c, pr), mo: [coMo(pr.st[0]), coMo(pr.st[1])], fx: coMatchFx(c, pr), step: ptStepV(coCp(c, pr).com), chem: w.S.plan.chem, wk: c.week, tr: coPlayers(c, pr).map(function (p) { return coPs(c, p).tr.comp; }) }; })()");
      check(b4.cp.com > who.cp.com && b4.cp.rhy > who.cp.rhy && b4.cp.tru > who.cp.tru, L + 'training weeks together build all three parts (' + JSON.stringify(who.cp) + ' to ' + JSON.stringify(b4.cp) + ' by week ' + b4.wk + ')');
      check(b4.chem === b4.fx.com && b4.fx.com === b4.step && b4.step === (b4.cp.com >= 90 ? 100 : b4.cp.com >= 60 ? 67 : b4.cp.com >= 30 ? 33 : 0), L + 'their Communication goes into the match plan by its step, by the partner formula (' + b4.cp.com + ' counts as ' + b4.step + ')');
      await page.locator('#coScreen [data-co=skip]').click(); await page.waitForTimeout(150);
      const af = await evJ(page, "(function () { var c = C.co, pr = c.coach.pairs[0], m = pr.ms[pr.ms.length - 1]; return { cp: coCp(c, pr), mo: [coMo(pr.st[0]), coMo(pr.st[1])], win: m.res === 'W' }; })()");
      check(af.cp.com > b4.cp.com && af.cp.rhy > b4.cp.rhy && af.cp.tru > b4.cp.tru, L + 'a match together builds them more (' + JSON.stringify(af.cp) + ')');
      check(af.win ? af.mo[0] > b4.mo[0] && af.mo[1] > b4.mo[1] : af.mo[0] < b4.mo[0] && af.mo[1] < b4.mo[1] && ((b4.tr[0] > b4.tr[1]) === (b4.mo[0] - af.mo[0] < b4.mo[1] - af.mo[1]) || b4.tr[0] === b4.tr[1]), L + (af.win ? 'the win lifts both players\' morale' : 'the loss costs both morale, the more composed one less') + ' (' + b4.mo.join(', ') + ' to ' + af.mo.join(', ') + ')');
      await ev(page, 'coSkipAll(C.co); delete C.co.coach.stop; for (var i = 0; i < 30; i++) coStepWeek(C.co); save(true); renderCO(); 1');
      same[lay.name] = await ev(page, "(function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })()");
      // the fixture is a coach-only save (no Lily career in it), as the game writes it
      if (process.env.WRITE_FIXTURE && lay.name === 'computer') fs.writeFileSync(FIX, await ev(page, "(function () { var keep = C.cm; C.cm = null; save(true); var s = localStorage.getItem('eli-career'); C.cm = keep; save(true); return s; })()"));
      check(await stored(page, 'cm') === lily0, L + 'Lily\'s career is byte-for-byte the same after all of it');
      check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
    check(same.computer === same.phone, 'computer and phone get the same coach, the same people and the same thirty weeks from one seed');

    // 2, 5, 6. the rules themselves
    const R0 = await open(browser, { viewport: { width: 1366, height: 860 } }, '');
    const R = await evJ(R0.page, `(function () {
      var R = {}, ok = function (bg, at) { return coMakeOk({ bg: bg, at: at }); }, b = coAtBase('player');
      R.base = JSON.stringify(b) === JSON.stringify({ tec: 10, phy: 6, tac: 6, mot: 8, sco: 6 });
      R.okPlain = ok('player', b); R.okSpent = ok('player', { tec: 14, phy: 8, tac: 6, mot: 8, sco: 6 });
      R.over = ok('player', { tec: 14, phy: 9, tac: 6, mot: 8, sco: 6 }); R.cap = ok('player', { tec: 15, phy: 6, tac: 6, mot: 8, sco: 6 });
      R.low = ok('player', { tec: 9, phy: 6, tac: 6, mot: 8, sco: 6 }); R.half = ok('player', { tec: 10.5, phy: 6, tac: 6, mot: 8, sco: 6 }); R.nobg = ok('nobody', b);
      R.mul = [coAtMul(1), coAtMul(6), coAtMul(20), coAtMul(13)]; R.tr = [coTrMul(1), coTrMul(20), coTrMul(10.5), coTrMul(20, 0.15)];
      var c = coNew('Plain', 77), s0 = JSON.stringify(c.coach);
      R.plain = JSON.stringify(coAt(c)) === JSON.stringify({ tec: 6, phy: 6, tac: 6, mot: 6, sco: 6 }) && !c.coach.at && JSON.stringify(c.coach) === s0;
      R.bad = coSetup(c, { bg: 'player', at: { tec: 20, phy: 6, tac: 6, mot: 8, sco: 6 }, ls: 3 }) === false && !c.coach.at;
      R.set = coSetup(c, { bg: 'player', at: { tec: 12, phy: 6, tac: 6, mot: 8, sco: 6 }, ls: 3 }) === true && c.coach.at.tec === 12 && c.coach.bg === 'player' && c.coach.ls === 3;
      R.once = coSetup(c, { bg: 'teacher', at: coAtBase('teacher'), ls: 9 }) === false && c.coach.bg === 'player';
      // chemistry steps: one click pair, one neutral, one clash, made of free 14U players
      var W = c.world, G = coGroup(c, '14U'), pick = function (v) { for (var i = 0; i < G.length; i++) for (var j = i + 1; j < G.length; j++) if (G[i].by === G[j].by && psFit(psOf(W, G[i]).k, psOf(W, G[j]).k) === v) return { a: G[i].i, b: G[j].i }; return null; };
      var P = { '1': pick(1), '0': pick(0), '-1': pick(-1) }; R.found = !!(P['1'] && P['0'] && P['-1']);
      if (R.found) {
        var d0 = W.r, r0 = c.coach.r, gain = {}, fall = {};
        ['1', '0', '-1'].forEach(function (v) { var pr = P[v], a = coCp(c, pr).rhy; coChem(c, pr, 'rhy', 2); gain[v] = Math.round((pr.cp.rhy - a) * 100) / 100; a = pr.cp.rhy; coChem(c, pr, 'rhy', -0.5); fall[v] = Math.round((a - pr.cp.rhy) * 100) / 100; });
        R.gain = gain; R.fall = fall; R.noDice = W.r === d0 && c.coach.r === r0;
        var pr = P['0']; pr.cp = { com: 99.5, tru: 0.2, rhy: 50 }; coChem(c, pr, 'com', 3); coChem(c, pr, 'tru', -2); R.bounds = pr.cp.com === 100 && pr.cp.tru === 0;
        pr.cp = { com: 50, tru: 50, rhy: 50 }; var fx = ptFxOf(pr.cp, 4, null); R.fx = JSON.stringify(fx.p[0]) === JSON.stringify({ mental: 5, set: 4, pass: 3, hit: 0 }) && fx.com === 33;   // 50 stands on the first step (30), which counts as 33 did (src/30a, PT_STEP)
      }
      // morale
      var st = {}; R.mo0 = coMo(st) === 60 && coMoMental(st) === 0 && st.mo === undefined;
      coMoAdd(st, 500); R.moTop = st.mo === 100 && coMoMental(st) === 3; coMoAdd(st, -500); R.moLow = st.mo === 0 && coMoMental(st) === -3;
      R.comp = [coCompMental({ comp: 1 }), coCompMental({ comp: 10 }), coCompMental({ comp: 20 })];
      C.co = null;
      return R;
    })()`);
    check(R.base && R.okPlain && R.okSpent && !R.over && !R.cap && !R.low && !R.half && !R.nobg, 'a starting sheet must be the background\'s base plus at most six whole points, none past 14 and none taken away');
    check(Math.abs(R.mul[0] - 0.95) < 1e-9 && R.mul[1] === 1 && Math.abs(R.mul[2] - 1.15) < 1e-9 && R.mul[3] > 1.07 && R.mul[3] < 1.08, 'an attribute is a multiplier: 1 gives 0.95, an ordinary 6 gives exactly 1, 20 gives 1.15');
    check(Math.abs(R.tr[0] - 0.94) < 1e-9 && Math.abs(R.tr[1] - 1.06) < 1e-9 && R.tr[2] === 1 && Math.abs(R.tr[3] - 1.15) < 1e-9, 'a trait is a multiplier around 1: 0.94 to 1.06 on her own gains, 0.85 to 1.15 on chemistry');
    check(R.plain, 'a coach without a sheet is a plain 6 in everything, and reading it never changes the save');
    check(R.bad && R.set && R.once, 'the sheet is set once: a bad one is refused, a good one is saved, a second one is refused');
    check(R.found && R.gain['1'] > R.gain['0'] && R.gain['0'] > R.gain['-1'] && R.gain['0'] === 2, 'the partner rule\'s step of 2 builds a click faster than a clash (' + JSON.stringify(R.gain) + '), and a neutral pair by the plain rule');
    check(R.found && R.fall['1'] < R.fall['0'] && R.fall['0'] < R.fall['-1'] && R.fall['0'] === 0.5, 'and a fall costs a clash more (' + JSON.stringify(R.fall) + ')');
    check(R.noDice && R.bounds && R.fx, 'chemistry moves no dice, stays between 0 and 100, and reaches the match by the partner formula (50 in each part, the first step, with a great fit: Mental +5, Set +4, Pass +3)');
    check(R.mo0 && R.moTop && R.moLow, 'morale starts at 60 without being saved, stays between 0 and 100 and moves Mental by 3 at most');
    check(JSON.stringify(R.comp) === JSON.stringify([-2, 0, 2]), 'Composure moves Mental in a match by 2 at most');
    check(!R0.errs.length, 'no page errors ' + R0.errs.slice(0, 2).join(' | '));
    await R0.ctx.close();

    // 8. a coach's save from before Stage 2
    const O = await open(browser, { viewport: { width: 1366, height: 860 } }, OLD), s0 = await stored(O.page, 'co');
    const noSeen = (j) => { const o = JSON.parse(j); delete o.seenId; return JSON.stringify(o); };   // reading the inbox marks it read: the one thing looking may save
    await ev(O.page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'squad'; renderCO(); 1"); await O.page.waitForTimeout(250);
    const old = await evJ(O.page, "(function () { var c = C.co, pr = c.coach.pairs[0]; return { at: !!c.coach.at, plain: JSON.stringify(coAt(c)), cp: pr ? !!pr.cp : null, read: pr ? coCp(c, pr) : null, start: pr ? PS_FIT[coFit(c, pr)].cp : null, chem: document.querySelectorAll('#coScreen .cotr').length }; })()");
    check(!old.at && old.plain === JSON.stringify({ tec: 6, phy: 6, tac: 6, mot: 6, sco: 6 }) && old.cp === false && JSON.stringify(old.read) === JSON.stringify(old.start) && old.chem === 3, 'an older coach save loads: the coach is a plain 6 in everything and the pair reads as its match-up\'s starting chemistry');
    await O.page.locator('#coScreen [data-co=view]').first().click(); await O.page.waitForTimeout(120);
    check(await O.page.locator('#coScreen svg.coring').count() === 1 && noSeen(await stored(O.page, 'co')) === noSeen(s0), 'its players have pages, and looking changes nothing in the save');
    await goTab(O.page, 'office');
    check(await O.page.locator('#coScreen [data-co=mkset]').count() === 1 && await O.page.locator('#coScreen #coName').count() === 0, 'Office offers to set up the coach, without asking the name again');
    await O.page.locator('#coScreen [data-co=mkbg][data-v=spotter]').click(); await O.page.locator('#coScreen [data-co=mkset]').click(); await O.page.waitForTimeout(150);
    const set = await evJ(O.page, '{ bg: C.co.coach.bg, sco: C.co.coach.at.sco, btn: document.querySelectorAll("#coScreen [data-co=mkset]").length, n: C.co.coach.n }');
    check(set.bg === 'spotter' && set.sco === 10 && set.btn === 0 && JSON.parse(await stored(O.page, 'co')).coach.at.sco === 10 && set.n === JSON.parse(s0).coach.n, 'Set my coach saves the sheet once and the offer is gone');
    await ev(O.page, 'for (var i = 0; i < 8; i++) coStepWeek(C.co); save(true); renderCO(); 1');
    check(await ev(O.page, 'C.co.coach.pairs[0] && C.co.coach.pairs[0].cp && typeof C.co.coach.pairs[0].st[0].mo === "number" ? 1 : 0') === 1, 'and as the weeks go on its pair gets chemistry and morale of its own');
    check(!O.errs.length, 'no page errors ' + O.errs.slice(0, 2).join(' | '));
    await O.ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-individuals: ok');
  process.exit(fails.length ? 1 : 0);
})();
