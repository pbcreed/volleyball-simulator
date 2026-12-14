// Coach Mode's recruiting (overhaul Stage 3, docs/coach-mode.md section 14): signing by interest, no dice.
//  1. Interest is a sum of named lines and reading it changes nothing; a player signs only when it reaches her bar, and
//     the bar falls from the best in the age group to the lowest. The best are out of a new coach's reach.
//  2. What moves it: reputation, the attribute her type looks for (and no other), the pair's results once there are
//     enough, watching her, the pitch that speaks to her trait, a signed player she would click or clash with, loyalty.
//  3. Scouting time: three pieces a week, watching once and one pitch per player a season, refilled the next week;
//     notes last the season. None of it rolls dice or touches the world.
//  4. The squad: signing needs room (four wait at once) and leaves her a plain world player with her partner; release;
//     a signed player who stops being a free junior leaves by herself; the old asking rule's notes are dropped.
//  5. Pairing: two signed players born the same year; signing goes on while a pair plays, and a second pair can be made.
//  6. The screen, computer and phone: every row shows her interest against her bar, the player page lists the lines
//     that add up to it, traits and exact rating appear once she is watched, buttons switch off when they cannot be
//     used, Squad offers the pairs you could make, nothing overflows, a reload keeps it all.
//  7. The same seed gives the same steps and the same save on computer and phone.
//  8. A coach's save from before Stage 3 loads and plays on.
// Run: node tests/coach-recruiting.js   (about 20 s). WRITE_FIXTURE=1 writes tests/fixtures/v133-coach-recruiting.json.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const { NEXT, recruitUI } = require('./coach-helpers');
const PORT = 8815, GAME = path.join(__dirname, '..', 'game', 'index.html');
const OLD = fs.readFileSync(path.join(__dirname, 'fixtures', 'v132-coach-individuals.json'), 'utf8');
const FIX = path.join(__dirname, 'fixtures', 'v133-coach-recruiting.json');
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
  await page.evaluate((s) => { localStorage.setItem('volley-guide', '1'); localStorage.removeItem('eli-career-tab'); if (s) localStorage.setItem('eli-career', s); else localStorage.removeItem('eli-career'); }, save || '');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  return { ctx, page, errs };
}
// the saved coach's career, without the inbox's read mark (looking at the inbox moves it)
const stored = (page, k) => page.evaluate((key) => { const o = JSON.parse(localStorage.getItem('eli-career'))[key] || null; if (o) delete o.seenId; return JSON.stringify(o); }, k);
const goTab = async (page, v) => { await page.locator('#coNav .nb[data-v=' + v + ']').click(); await page.waitForTimeout(120); };
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const SEAT = "(function () { cokSet(false); var c = coNew('Coach T', 21); coTab = 'recruit'; coView = 0; coDivSel = '14U'; save(true); renderCO(); return c.coach.n; })()";

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    // 1 to 5. the rules, on a seeded coach's career
    const R0 = await open(browser, { viewport: { width: 1366, height: 860 } }, '');
    await ev(R0.page, "mmClose(); setTab('co'); 1");
    const R = await evJ(R0.page, `(function () {
      var R = {}, c = coNew('Coach T', 21), W = c.world, G = coPool(c, '14U'), top = G[0], low = G[G.length - 1];
      var sum = function (I) { return I.parts.reduce(function (s, x) { return s + x[1]; }, 0); }, has = function (I, re) { return I.parts.filter(function (x) { return re.test(x[0]); })[0] || null; };
      var cp = function (x) { return JSON.parse(JSON.stringify(x)); }, dice = function (cc) { return JSON.stringify([cc.coach.r, cc.world.r, cc.dk]); };
      var pit = function (cc, p, k) { var P = CO_PITCH.filter(function (x) { return x[0] === k; })[0]; return Math.round(clamp((coPs(cc, p).tr[P[2]] - 10) * CO_REC.pitch, CO_REC.pitchLo, CO_REC.pitchHi)); };
      var bestPitch = function (cc, p) { return CO_PITCH.map(function (x) { return [x[0], pit(cc, p, x[0])]; }).sort(function (a, b) { return b[1] - a[1]; })[0]; };
      // 1. reading
      var j0 = JSON.stringify(c), all = G.map(function (p) { return coInterest(c, p); });
      R.pure = JSON.stringify(c) === j0; R.n = G.length;
      R.sums = all.every(function (I) { return clamp(sum(I), 0, 100) === I.v && I.yes === (sum(I) >= I.bar) && I.parts[0][1] === CO_REC.base; });
      R.bars = [all[0].bar, all[all.length - 1].bar]; R.barsDown = all.every(function (I, i) { return !i || I.bar <= all[i - 1].bar; });
      R.again = JSON.stringify(coPool(coNew('Coach T', 21), '14U').map(function (p) { return coInterest(C.co, p); })) === JSON.stringify(all);
      c = C.co; W = c.world; G = coPool(c, '14U'); top = G[0]; low = G[G.length - 1];
      // how far a new coach's work reaches, by age group
      R.reach = coDivs(null).map(function (d) { var L = coPool(c, d), now = 0, work = 0; L.forEach(function (p) { var I = coInterest(c, p), need = I.bar - sum(I); if (need <= 0) now++; if (need <= CO_REC.scout + Math.max(0, bestPitch(c, p)[1])) work++; }); return [d, now, work, L.length]; });
      var cT = cp(c), pT = wdById(cT.world, top.i); coScout(cT, pT.i); coPitch(cT, pT.i, bestPitch(cT, pT)[0]); R.topNo = !coInterest(cT, pT).yes && coSign(cT, pT.i) === false;
      // 2. what moves it
      var v0 = sum(coInterest(c, low)); c.coach.rep = 50; R.rep = sum(coInterest(c, low)) - v0; c.coach.rep = 0;
      var want = CO_WANT[coPs(c, low).k], other = CO_AT.filter(function (k) { return k !== want; })[0], at = { tec: 6, phy: 6, tac: 6, mot: 6, sco: 6 };
      at[want] = 10; c.coach.at = cp(at); R.want = sum(coInterest(c, low)) - v0; at[want] = 6; at[other] = 10; c.coach.at = cp(at); R.other = sum(coInterest(c, low)) - v0; delete c.coach.at;
      R.wantAll = PS_TYPES.every(function (T) { return CO_AT.indexOf(CO_WANT[T.k]) >= 0; });
      c.coach.pairs = [{ w: 8, l: 2 }]; R.rec = sum(coInterest(c, low)) - v0; c.coach.pairs = [{ w: 1, l: 9 }]; R.recBad = sum(coInterest(c, low)) - v0; c.coach.pairs = [{ w: 3, l: 0 }]; R.recFew = sum(coInterest(c, low)) - v0; c.coach.pairs = [];
      // 3. scouting time
      var d0 = dice(c), lowJ = JSON.stringify(low), rate0 = coRateTxt(c, low);
      R.ap0 = coApLeft(c); R.scout = coScout(c, low.i); R.scoutUp = sum(coInterest(c, low)) - v0; R.scoutTwice = coScout(c, low.i) === false; R.ap1 = coApLeft(c);
      R.rate = [rate0, coRateTxt(c, low), Math.round(low.o)];
      var v1 = sum(coInterest(c, low)), bp = bestPitch(c, low), worst = CO_PITCH.map(function (x) { return pit(c, low, x[0]); }).sort(function (a, b) { return a - b; })[0];
      R.pitchBad = coPitch(c, low.i, 'nope') === false; R.pitch = coPitch(c, low.i, bp[0]); R.pitchUp = [sum(coInterest(c, low)) - v1, bp[1], worst]; R.pitchTwice = coPitch(c, low.i, CO_PITCH[0][0]) === false && coPitch(c, low.i, CO_PITCH[1][0]) === false; R.ap2 = coApLeft(c);
      R.scout3 = coScout(c, G[1].i); R.ap3 = coApLeft(c); R.noTime = coScout(c, G[2].i) === false && coPitch(c, G[2].i, 'win') === false;
      R.noDice = dice(c) === d0 && JSON.stringify(low) === lowJ;
      var cW = cp(c); coStepWeek(cW); R.refill = coApLeft(cW) === CO_REC.ap && !!coScOf(cW, wdById(cW.world, low.i)).s && coScout(cW, G[2].i) === true;
      var cY = cp(c); cY.coach.sc[low.i].y = cY.world.y - 1; R.oldNote = coScOf(cY, wdById(cY.world, low.i)) === null; cY.coach.ask = { 5: 1 }; cY.coach.last = { id: 5, yes: 0 }; coWeek(cY); R.noteGone = !cY.coach.sc[low.i] && !!cY.coach.sc[G[1].i] && !('ask' in cY.coach) && !('last' in cY.coach);
      // 4. the squad
      R.lowYes = coInterest(c, low).yes; var n0 = c.news.length; R.sign = coSign(c, low.i); R.signNews = c.news.length === n0 + 1 && / signed with you/.test(c.news[0].t);
      R.signThin = JSON.stringify(low) === lowJ && c.coach.yes.length === 1 && c.coach.yes[0] === low.i && coIsSigned(c, low) && dice(c) === d0; R.signTwice = coSign(c, low.i) === false;
      var cF = cp(c), G2 = coPool(cF, '14U'), rdy = G2.filter(function (p) { return !coIsSigned(cF, p) && coInterest(cF, p).yes; })[0];
      if (!rdy) { rdy = G2[G2.length - 2]; cF.coach.rep = 100; }
      cF.coach.yes = cF.coach.yes.concat([G2[3].i, G2[4].i, G2[5].i]); R.full = coSquadRoom(cF) === 0 && coInterest(cF, rdy).yes && coSign(cF, rdy.i) === false; cF.coach.yes.pop(); R.room = coSign(cF, rdy.i) === true;
      // a signed player she would click or clash with (born the same year only)
      var kL = coPs(c, low).k, lineOf = function (p) { return has(coInterest(c, p), /would (click|clash) with/); };
      var clickP = G.filter(function (p) { return p !== low && p.by === low.by && psFit(coPs(c, p).k, kL) === 1; })[0], clashP = G.filter(function (p) { return p !== low && p.by === low.by && psFit(coPs(c, p).k, kL) === -1; })[0];
      var plainP = G.filter(function (p) { return p !== low && p.by === low.by && psFit(coPs(c, p).k, kL) === 0; })[0], otherY = G.filter(function (p) { return p.by !== low.by; })[0];
      R.mate = [clickP ? (lineOf(clickP) || [0, 0])[1] : 'none', clashP ? (lineOf(clashP) || [0, 0])[1] : 'none', plainP ? lineOf(plainP) : null, otherY ? lineOf(otherY) : null];
      var loyalOk = true, loyalN = 0; G.forEach(function (p) { var x = has(coInterest(c, p), /Loyal to her partner|Ready for a change/), lo = coPs(c, p).tr.loyal, hasP = typeof p.m === 'number' && p.m; if (hasP && lo !== 10) { loyalN++; if (!x || x[1] !== -(lo - 10)) loyalOk = false; } else if (x) loyalOk = false; }); R.loyal = loyalOk && loyalN > 5;
      var cG = cp(c), q = wdById(cG.world, low.i); q.st = 'x'; coWeek(cG); R.gone = cG.coach.yes.length === 0 && /has moved on and left your squad/.test(cG.news[0].t);
      var cRl = cp(c); R.release = coRelease(cRl, low.i) === true && cRl.coach.yes.length === 0 && coRelease(cRl, low.i) === false;
      // 5. pairing
      var mate = G.filter(function (p) { return p !== low && p.by === low.by; }).pop(), far = G.filter(function (p) { return p.by !== low.by; }).pop();
      R.unsigned = coCanPair(c, low.i, mate.i) === false && coPairUp(c, low.i, mate.i) === null;
      c.coach.yes.push(far.i); R.years = coCanPair(c, low.i, far.i) === false; c.coach.yes.push(mate.i); R.self = coCanPair(c, low.i, low.i) === false;
      R.can = coCanPair(c, low.i, mate.i) === true; var pr = coPairUp(c, low.i, mate.i);
      R.paired = !!pr && c.coach.pairs.length === 1 && c.coach.yes.length === 1 && c.coach.yes[0] === far.i && low.m === mate.i && mate.m === low.i && !!low.s && !!mate.s;
      var third = G.filter(function (p) { return coFree(p) && p.by === far.by && p !== far; }).pop(); c.coach.rep = 100;
      R.signOn = coSign(c, third.i) === true && coCanPair(c, far.i, third.i) === true && c.coach.pairs.length === 1;
      return R;
    })()`);
    check(R.pure && R.sums && R.again, 'her interest is the sum of its lines, she signs only at her bar, reading it changes nothing and the same seed gives the same ' + R.n + ' answers');
    check(R.barsDown && R.bars[0] > R.bars[1] + 30, 'what a player needs falls from the best in her age group (' + R.bars[0] + ') to the lowest (' + R.bars[1] + ')');
    check(R.reach.every((x) => x[2] >= 6 && x[2] <= x[3] / 2 && x[1] <= x[2]) && R.topNo, 'a new coach can sign some of every age group with work, and the best are out of reach: ' + R.reach.map((x) => x[0] + ' ' + x[1] + ' now, ' + x[2] + ' with work, of ' + x[3]).join('; '));
    check(R.rep === 20 && R.want === 8 && R.other === 0 && R.wantAll, 'reputation raises it (+' + R.rep + ' at 50), and so does the attribute her type looks for (+' + R.want + ' at 10) but no other');
    check(R.rec === 12 && R.recBad < 0 && R.recFew === 0, 'the pair\'s results count once there are ten matches (8-2: +' + R.rec + ', 1-9: ' + R.recBad + ', 3-0: nothing yet)');
    check(R.ap0 === 3 && R.scout && R.scoutUp === 6 && R.scoutTwice && R.ap1 === 2, 'watching her takes one piece of scouting time, once a season, and she notices (+' + R.scoutUp + ')');
    check(/^\d+-\d+$/.test(R.rate[0]) && R.rate[1] === String(R.rate[2]), 'her rating is a range (' + R.rate[0] + ') until she is watched, then exact (' + R.rate[1] + ')');
    check(R.pitchBad && R.pitch && R.pitchUp[0] === R.pitchUp[1] && R.pitchUp[1] >= R.pitchUp[2] && R.pitchUp[2] >= -6 && R.pitchUp[1] <= 14 && R.pitchTwice && R.ap2 === 1, 'a pitch is worth what the trait it speaks to says (best ' + R.pitchUp[1] + ', worst ' + R.pitchUp[2] + '), one per player a season');
    check(R.scout3 && R.ap3 === 0 && R.noTime && R.refill, 'with no scouting time left nothing more can be done until next week, when it refills and the notes are still there');
    check(R.noDice, 'none of it rolls the seat\'s, the world\'s or the career\'s dice, or changes the player');
    check(R.oldNote && R.noteGone, 'a note from an older season no longer counts and is dropped, with the old asking rule\'s notes');
    check(R.lowYes && R.sign && R.signNews && R.signThin && R.signTwice, 'a player at her bar signs once: she waits in the squad, still the same world player, and the inbox says so');
    check(R.full && R.room, 'four signed players can wait at once: a fifth is refused until there is room');
    check(R.mate[0] === 8 && R.mate[1] === -8 && R.mate[2] === null && R.mate[3] === null, 'a signed player born the same year whose type clicks adds ' + R.mate[0] + ', one that clashes costs ' + R.mate[1] + ', and nobody else moves');
    check(R.loyal, 'a player with a partner weighs her loyalty: a loyal one is harder to take, a restless one easier');
    check(R.gone && R.release, 'a signed player who is no longer a free junior leaves the squad by herself, and a release frees her place');
    check(R.unsigned && R.years && R.self && R.can && R.paired, 'only two signed players born the same year can be paired; pairing takes them off the waiting list and makes them full players');
    check(R.signOn, 'while a pair plays, signing goes on and a second pair can be made (several pairs: coach-courts)');
    check(!R0.errs.length, 'no page errors ' + R0.errs.slice(0, 2).join(' | '));
    await R0.ctx.close();

    // 6, 7. the screen, on computer and phone
    const same = {};
    for (const lay of [{ name: 'computer', o: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', o: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const { ctx, page, errs } = await open(browser, lay.o, ''), L = lay.name + ': ';
      await ev(page, "RT.seed(11); if (!$('menu').hidden) mmClose(); setTab('co'); 1"); await ev(page, SEAT); await page.waitForTimeout(150);
      const list = await evJ(page, "(function () { var c = C.co, G = coPool(c, coDivSel), I = G.map(function (p) { return coInterest(c, p); }), rows = [].slice.call(document.querySelectorAll('#coScreen button.corec')); return { n: G.length, rows: rows.length, meters: document.querySelectorAll('#coScreen button.corec .coint').length, marks: document.querySelectorAll('#coScreen button.corec .coint u').length, ready: document.querySelectorAll('#coScreen button.corec.ready').length, yes: I.filter(function (x) { return x.yes; }).length, txt: rows.every(function (r, i) { var t = r.querySelector('.coiv').textContent; return I[i].yes ? t === 'Ready' : t === I[i].v + ' / ' + I[i].bar; }), squad: /0<\\/b> of 4/.test(document.querySelector('#coScreen').innerHTML), ap: document.querySelectorAll('#coScreen .coapd i.on').length }; })()");
      check(list.n > 20 && list.rows === list.n && list.meters === list.n && list.marks === list.n && list.txt && list.ready === list.yes, L + 'each of the ' + list.n + ' rows on Recruit shows her interest against what she needs (' + list.yes + ' ready now)');
      check(list.squad && list.ap === 3 && await fits(page), L + 'the list shows the squad\'s room and three pieces of scouting time, and fits the screen');
      // the first step the rules suggest, by hand
      const x0 = await evJ(page, NEXT + "(C.co, '14U')");
      check(!!x0 && (x0.act === 'scout' || x0.act === 'pitch' || x0.act === 'sign'), L + 'there is a first step toward a pair (' + (x0 && x0.act) + ')');
      const pid = x0.id;
      await page.locator('#coScreen [data-co=view][data-id="' + pid + '"]').click(); await page.waitForTimeout(120);
      const pg = () => evJ(page, "(function () { var c = C.co, p = wdById(c.world, coView), I = coInterest(c, p), S = document.querySelector('#coScreen'), nums = [].slice.call(S.querySelectorAll('.coipt b')).map(function (b) { return +b.textContent; }); return { lines: nums.length, parts: I.parts.length, sum: nums.reduce(function (s, v) { return s + v; }, 0), v: I.v, bar: I.bar, head: (S.querySelector('.cotr b') || {}).textContent, traits: S.querySelectorAll('.copsrow .cotr').length, unknown: /Traits unknown/.test(S.textContent), ovr: S.querySelector('.ovrbig').textContent, o: Math.round(p.o), ring: S.querySelectorAll('.coring').length, scoutOff: S.querySelector('[data-co=scout]').disabled, pitches: S.querySelectorAll('[data-co=pitch]').length, pitchOff: S.querySelectorAll('[data-co=pitch][disabled]').length, signOff: S.querySelector('[data-co=sign]').disabled, signTxt: S.querySelector('[data-co=sign]').textContent, yes: I.yes, ap: S.querySelectorAll('.coapd i.on').length, rel: S.querySelectorAll('[data-co=release]').length }; })()");
      const p0 = await pg();
      check(p0.lines === p0.parts && p0.sum === p0.v && p0.head === p0.v + ' / ' + p0.bar && p0.ring === 1, L + 'her page lists the ' + p0.lines + ' lines that add up to her interest (' + p0.head + '), with her type on the ring');
      check(p0.unknown && p0.traits === 0 && /^\d+-\d+OVR$/.test(p0.ovr.replace(/\s/g, '')) && p0.pitches === 3 && !p0.scoutOff && p0.signOff === !p0.yes && (p0.yes || /^Needs \d+ more$/.test(p0.signTxt)), L + 'before she is watched her traits are unknown and her rating a range (' + p0.ovr.replace(/\s/g, '') + '); the sign button says what is missing (' + p0.signTxt + ')');
      await page.locator('#coScreen [data-co=scout]').click(); await page.waitForTimeout(120);
      const p1 = await pg();
      check(p1.traits === 5 && !p1.unknown && p1.ovr.replace(/\s/g, '') === p1.o + 'OVR' && p1.scoutOff && p1.ap === 2 && p1.v === p0.v + 6 && p1.lines === p0.lines + 1, L + 'Watch her play shows her five traits and exact rating, adds its line and uses one piece of time');
      check(await fits(page), L + 'her page fits the screen');
      const s0 = await stored(page, 'co'); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      await ev(page, "if (!$('menu').hidden) mmClose(); setTab('co'); cokSet(false); coTab = 'recruit'; coDivSel = '14U'; coView = " + pid + "; renderCO(); save(true); 1");
      check(await stored(page, 'co') === s0 && (await pg()).traits === 5, L + 'a reload keeps the scouting notes and the time used');
      // on to a pair through the buttons
      const steps = await recruitUI(page, '14U');
      const end = await evJ(page, "{ pairs: C.co.coach.pairs.length, tab: coTab, yes: C.co.coach.yes.length, wk: C.co.week }");
      check(end.pairs === 1 && end.tab === 'home' && end.yes === 0 && steps[steps.length - 1] === 'pair', L + 'working on two players born the same year, signing both and pairing them on Squad takes ' + steps.length + ' more steps and lands on Home (week ' + end.wk + ')');
      // while the pair plays: sign two more and see them wait on Squad
      const more = await evJ(page, "(function () { var c = C.co, G = coPool(c, '16U'), a = G[G.length - 1], b = G.filter(function (p) { return p.by === a.by && p !== a; }).pop(); c.coach.rep = 100; var ok = coSign(c, a.i) && coSign(c, b.i); c.coach.rep = 0; coTab = 'squad'; coView = 0; save(true); renderCO(); var S = document.querySelector('#coScreen'); return { ok: ok, rel: S.querySelectorAll('[data-co=release]').length, duo: S.querySelectorAll('[data-co=pairup]').length, off: S.querySelectorAll('[data-co=pairup][disabled]').length, a: a.i }; })()");
      check(more.ok && more.rel === 2 && more.duo === 1 && more.off === 0 && await fits(page), L + 'Squad lists the signed players who wait, with the second pair they could make');
      await goTab(page, 'recruit'); await page.locator('[data-co=div][data-v="16U"]').click(); await page.waitForTimeout(100);
      check(await page.locator('#coScreen button.corec.signed').count() === 2 && await ev(page, "/2<\\/b> of 4/.test(document.querySelector('#coScreen').innerHTML) ? 1 : 0") === 1, L + 'Recruit marks them as signed and counts the squad');
      await page.locator('#coScreen [data-co=view][data-id="' + more.a + '"]').click(); await page.waitForTimeout(100);
      const p2 = await pg();
      check(p2.rel === 1 && p2.signOff && p2.signTxt === 'Signed' && p2.traits === 5, L + 'a signed player\'s page shows her traits and offers Release');
      await page.locator('#coScreen [data-co=view][data-id="0"]').click(); await page.waitForTimeout(100);
      check(await ev(page, 'coView') === 0 && await page.locator('#coScreen button.corec').count() > 10, L + 'and the back button returns to the list');
      await ev(page, 'for (var i = 0; i < 6; i++) coStepWeek(C.co); coTab = "home"; save(true); renderCO(); 1');
      same[lay.name] = JSON.stringify([steps, JSON.parse(await ev(page, "(function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })()"))]);
      if (process.env.WRITE_FIXTURE && lay.name === 'computer') fs.writeFileSync(FIX, await page.evaluate(() => localStorage.getItem('eli-career')));
      check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
    check(same.computer === same.phone, 'computer and phone take the same steps to the same squad, pair and weeks from one seed');

    // 8. a coach's save from before Stage 3
    const O = await open(browser, { viewport: { width: 1366, height: 860 } }, OLD);
    await ev(O.page, "if (!$('menu').hidden) mmClose(); setTab('co'); cokSet(false); coTab = 'recruit'; coView = 0; renderCO(); 1"); await O.page.waitForTimeout(150);
    const o0 = await evJ(O.page, "{ pairs: C.co.coach.pairs.length, old: 'ask' in C.co.coach, rows: document.querySelectorAll('#coScreen button.corec .coint').length, ap: coApLeft(C.co) }");
    check(o0.pairs === 1 && o0.old && o0.rows > 10 && o0.ap === 3, 'a coach\'s save from before Stage 3 opens on the new Recruit with its pair');
    await ev(O.page, 'for (var i = 0; i < 4; i++) coStepWeek(C.co); save(true); renderCO(); 1');
    const o1 = await evJ(O.page, "{ pairs: C.co.coach.pairs.length, old: 'ask' in C.co.coach || 'last' in C.co.coach, lw: !!C.co.coach.pairs[0].lw }");
    check(o1.pairs === 1 && !o1.old && o1.lw, 'it plays on, and the old asking notes are gone after a week');
    check(!O.errs.length, 'no page errors ' + O.errs.slice(0, 2).join(' | '));
    await O.ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-recruiting: ok');
  process.exit(fails.length ? 1 : 0);
})();
