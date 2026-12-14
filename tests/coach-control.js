// Coach Mode, overhaul Stage 6: the coach's control (docs/coach-mode.md, "Stage 6 as built"; rules src/36f, screens src/36g).
//  1. Nothing set: no entries, no focus and no match plan give the week and the match they always gave.
//  2. Entries: Enter puts the pair in a Local or Regional event for certain (one of the field's places, the trip is paid),
//     Sit out keeps them home to train, Nationals cannot be entered, and an entry closes on the event's Saturday.
//  3. A focus: two of her skill hours move onto one skill, her load is the plan's, her partner's week is untouched.
//  4. A Workhorse likes a full week and a Free spirit a light one; nobody else minds.
//  5. The standing match plan is what the pair's match starts on; locked while a match waits.
//  6. The scouting report grows with the coach's Scouting.
//  7. Talks land by type (every type has one that lands and one that falls flat), one every four weeks.
//  8. Promises: kept and broken, a light week and a regional start; a broken one costs morale and reputation.
//  9. None of it rolls dice, and it repeats exactly.
// 10. Train, Calendar, a player's page, Recruit's order and a waiting court on computer and phone from one seed; a reload;
//     a coach's save from before it.
// Run: node tests/coach-control.js   (about 30 s). WRITE_FIXTURE=1 writes tests/fixtures/v136-coach-control.json.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8818, GAME = path.join(__dirname, '..', 'game', 'index.html');
const OLD = fs.readFileSync(path.join(__dirname, 'fixtures', 'v135-coach-career.json'), 'utf8');
const FIX = path.join(__dirname, 'fixtures', 'v136-coach-control.json');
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
const goTab = async (page, v) => { await page.locator('#coNav .nb[data-v=' + v + ']').click(); await page.waitForTimeout(120); };
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const stored = (page) => page.evaluate(() => { const o = JSON.parse(localStorage.getItem('eli-career')).co || null; if (o) delete o.seenId; return JSON.stringify(o); });
const MK = "var mk = function (c, div, n) { var G = coPool(c, div), a = G[n], b = G.filter(function (p) { return p.by === a.by && p !== a && coFree(p); })[n + 1]; return coPair(c, a.i, b.i); };";
const NEWC = "(function () { cokSet(false); return coNew('Coach T', 21, { bg: 'teacher', at: { tec: 7, phy: 6, tac: 8, mot: 14, sco: 7 }, ls: 4242 }); })()";
// game-side helpers: a deep copy, run with a career as the open one, the pair's next event of a tier, walk to its Monday
const LIB = MK + `
  var cp = function (x) { return JSON.parse(JSON.stringify(x)); }, on = function (cc, f) { var c0 = C.co; C.co = cc; try { return f(cc); } finally { C.co = c0; } };
  var flat = function (cc) { var o = cp(cc); delete o.seenId; return JSON.stringify(o); };
  var nextEv = function (cc, tier) { return coSeason(cc, coLvl(cc, cc.coach.pairs[0])).filter(function (e) { return e.tier === tier && coEntOpen(cc, e); })[0] || null; };
  var goTo = function (cc, w) { var n = 0; while (cc.week < w && n++ < 60) coStepWeek(cc); };
  var played = function (cc, e) { var pr = cc.coach.pairs[0], ps = coPlayers(cc, pr), wk = wdWk(cc.year, e.w); return ps.map(function (p) { return (p.res || []).some(function (x) { var r = wdDec(x); return r.wk === wk && r.tier === e.tier; }) ? 1 : 0; }).join(''); };
  var fieldN = function (cc, e) { var wk = wdWk(cc.year, e.w), lvl = coLvl(cc, cc.coach.pairs[0]), n = 0; cc.world.P.forEach(function (p) { if (wdLvl(p, cc.world.y) === lvl && (p.res || []).some(function (x) { return wdDec(x).wk === wk; })) n++; }); return n; };
`;

(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    // 1 to 9. the rules
    const R0 = await open(browser, { viewport: { width: 1366, height: 860 } }, '');
    await ev(R0.page, "mmClose(); setTab('co'); 1");
    const R = await evJ(R0.page, `(function () {
      var R = {}; ${LIB}
      var near = function (a, b) { return Math.abs(a - b) < 1e-6; }, news = function (cc, re) { return cc.news.some(function (n) { return re.test(n.t); }); };
      var c = ${NEWC}, K = CO_CTL; mk(c, '14U', 6);
      var pr = c.coach.pairs[0]; coPlanFix(c, pr);
      // 1. nothing set
      R.none = coEntFn(c) === null && coFoPlan(pr, 0) === pr.tr && coFoPlan(pr, 1) === pr.tr && JSON.stringify(coGpApply(pr, { serve: 'x', off: 'y' })) === '{"serve":"x","off":"y"}' && pr.ent === undefined && pr.fo === undefined && pr.gp === undefined;
      var loc = nextEv(c, 'local'), reg = nextEv(c, 'regional'), nat = coSeason(c, coLvl(c, pr)).filter(function (e) { return e.tier === 'nationals'; })[0];
      R.evs = !!loc && !!reg && !!nat;
      var a0 = cp(c), a1 = cp(c);
      on(a1, function (cc) { var p = cc.coach.pairs[0]; coEntSet(cc, p, loc, 1); coFoSet(cc, p, 0, 'serve'); coGpSet(cc, p, 'serve', 'tough'); coEntSet(cc, p, loc, 0); coFoSet(cc, p, 0, ''); coGpSet(cc, p, 'serve', ''); });
      R.cleared = flat(a0) === flat(a1);
      on(a0, function (cc) { goTo(cc, loc.w + 2); }); on(a1, function (cc) { goTo(cc, loc.w + 2); });
      R.same = flat(a0) === flat(a1);
      // 2. entries
      var e1 = cp(c), e2 = cp(c), e3 = cp(c), e4 = cp(c);
      on(e1, function (cc) {
        goTo(cc, loc.w); var p = cc.coach.pairs[0], trv0 = coLed(cc).trv || 0;
        R.entSet = coEntSet(cc, p, loc, 1) === true && coEntOf(p, loc.key) === 1 && typeof coEntFn(cc) === 'function';
        R.entNat = coEntSet(cc, p, nat, 1) === false && coEntSet(cc, p, nat, -1) === true && coEntSet(cc, p, nat, 0) === true && coEntSet(cc, p, loc, 2) === false;
        coStepWeek(cc);
        R.entered = played(cc, loc) === '11' && p.lw.ev === 1 && (coLed(cc).trv || 0) - trv0 === CO_CAR.trv.local;
        R.entGone = p.ent === undefined && coEntSet(cc, p, coSeason(cc, coLvl(cc, p)).filter(function (e) { return e.key === loc.key; })[0], 1) === false;
        R.fieldE = fieldN(cc, loc);
      });
      on(e2, function (cc) { goTo(cc, loc.w); var p = cc.coach.pairs[0]; coEntSet(cc, p, loc, -1); coStepWeek(cc); R.satOut = played(cc, loc) === '00' && p.lw.ev === 0 && p.ent === undefined; R.fieldS = fieldN(cc, loc); });
      on(e3, function (cc) { goTo(cc, loc.w); coStepWeek(cc); R.fieldD = fieldN(cc, loc); });
      R.field = R.fieldE === R.fieldS && R.fieldS === R.fieldD && R.fieldD >= 8;
      on(e4, function (cc) {
        goTo(cc, loc.w); var p = cc.coach.pairs[0]; while (cmDay(cc) < CM_EVDAY) coStepDay(cc);
        R.closed = coEntOpen(cc, loc) === false && coEntSet(cc, p, loc, 1) === false && p.ent === undefined;
      });
      var e5 = cp(c), e6 = cp(c);
      [e5, e6].forEach(function (x) { on(x, function (cc) { goTo(cc, loc.w); coEntSet(cc, cc.coach.pairs[0], loc, 1); coStepWeek(cc); coStepWeek(cc); }); });
      R.repeat = flat(e5) === flat(e6);
      // with Stop on, an entered pair's match waits on the Saturday, and everything is locked while it does
      var s1 = cp(c);
      on(s1, function (cc) {
        goTo(cc, loc.w); var p = cc.coach.pairs[0]; cc.coach.stop = 1; coEntSet(cc, p, loc, 1); coGpSet(cc, p, 'serve', 'tough'); coGpSet(cc, p, 'opt', 'never');
        var r = '', n = 0; while (r !== 'need' && n++ < 8) r = coStepDay(cc);
        var w = coWaits(cc);
        R.waits = r === 'need' && !!w && cmDay(cc) === CM_EVDAY;
        R.plan = !!w && w.S.plan.serve === 'tough' && w.S.plan.opt === 'never';
        R.held = coGpSet(cc, p, 'serve', 'safe') === false && coEntSet(cc, p, reg, 1) === false && coGpOf(p, 'serve') === 'tough';
        // 6. the scouting report
        var S = w.S, at = cc.coach.at, rp = function (v) { at.sco = v; return coReport(cc, S); };
        var r0 = rp(K.rep[0] - 1), r1 = rp(K.rep[0]), r2 = rp(K.rep[1]), r3 = rp(K.rep[2]);
        R.report = r0.lv === 0 && !r0.ps.length && r1.lv === 1 && r1.ps.length === 2 && !!r1.ps[0].best && !r1.ps[0].worst && !r1.ps[0].v && !r1.serve &&
          r2.lv === 2 && !!r2.ps[1].worst && r2.ps[1].worst !== r2.ps[1].best && !r2.ps[0].v && r3.lv === 3 && r3.ps[0].v.length === 2 && r3.ps[0].v[0] >= r3.ps[0].v[1] &&
          S.them[0][r3.ps[0].best] === r3.ps[0].v[0] && (S.them[0].pass === S.them[1].pass ? r3.serve === '' : r3.serve === S.them[S.them[0].pass < S.them[1].pass ? 0 : 1].name);
        var S2 = cp(S); S2.pr2 = 'x'; R.derby = coReport(cc, S2).ps.length === 0;
        at.sco = 7;
        // the plan is the match: the same plan twice is one match, and the pair's own plan is another plan
        var M1 = coMatchSim(S), M2 = coMatchSim(S);
        R.simSame = JSON.stringify(M1.sets) === JSON.stringify(M2.sets) && M1.rallies.length === M2.rallies.length;
        coSkipAll(cc); coStepWeek(cc);
        R.dayDone = played(cc, loc) === '11';
      });
      var s2 = cp(c);
      on(s2, function (cc) {
        goTo(cc, loc.w); var p = cc.coach.pairs[0]; cc.coach.stop = 1; coEntSet(cc, p, loc, 1);
        var r = '', n = 0; while (r !== 'need' && n++ < 8) r = coStepDay(cc);
        var w = coWaits(cc); R.planOwn = !!w && (w.S.plan.serve !== 'tough' || w.S.plan.opt !== 'never') && p.gp === undefined;
      });
      R.gpBad = coGpSet(c, pr, 'serve', 'nope') === false && coGpSet(c, pr, 'nope', 'tough') === false && pr.gp === undefined;
      // 3. a focus
      var t = pr.tr, f1 = cp(c);
      on(f1, function (cc) {
        var p = cc.coach.pairs[0]; R.foBad = coFoSet(cc, p, 0, 'str') === false && coFoSet(cc, p, 2, 'hit') === false && p.fo === undefined;
        R.foSet = coFoSet(cc, p, 0, 'hit') === true && coFoOf(p, 0) === 'hit' && coFoOf(p, 1) === '';
        var o = coFoPlan(p, 0), sk = function (x) { return TRS.reduce(function (a, k) { return a + (x[k] || 0); }, 0); };
        R.foPlan = near(o.hit, (p.tr.hit || 0) + K.foH) && near(trLoad(o), trLoad(p.tr)) && near(sk(o), sk(p.tr)) && TRB.every(function (k) { return o[k] === (p.tr[k] || 0); }) && TRS.every(function (k) { return k === 'hit' || o[k] <= (p.tr[k] || 0) + 1e-9; }) && coFoPlan(p, 1) === p.tr;
        coPreset(cc, p, 'rest'); R.foRest = coFoPlan(p, 0) === p.tr;
        coFoSet(cc, p, 0, ''); R.foClear = p.fo === undefined;
      });
      var f2 = cp(c), f3 = cp(c);
      on(f2, function (cc) { coFoSet(cc, cc.coach.pairs[0], 0, 'serve'); });
      [f2, f3].forEach(function (x) { on(x, function (cc) { var p = cc.coach.pairs[0]; for (var i = 0; i < 8; i++) { p.st.forEach(function (s) { s.e = 90; s.inj = 0; }); coTrain(cc, p, cc.year, 20 + i); } }); });
      var xa = coPlayers(f2, f2.coach.pairs[0]), xb = coPlayers(f3, f3.coach.pairs[0]);
      var lex = function (k) { return xa[0].s[k] !== xb[0].s[k] ? xa[0].s[k] - xb[0].s[k] : xa[0].xp[k] - xb[0].xp[k]; };
      R.foGain = lex('serve') > 0 && lex('hit') < 0 && JSON.stringify(xa[1].xp) === JSON.stringify(xb[1].xp) && JSON.stringify(xa[1].s) === JSON.stringify(xb[1].s);
      R.foX = [xa[0].s.serve + ' and ' + Math.round(xa[0].xp.serve), xb[0].s.serve + ' and ' + Math.round(xb[0].xp.serve)];
      // 4. the week's load by type
      var W = c.world, B = 10, full = trPreset('bal', B), lite = trPreset('rest', B), mid = cp(full); TRK.forEach(function (k) { mid[k] = (mid[k] || 0) * 0.75; });
      var of = function (k) { return W.P.filter(function (p) { return psOf(W, p).k === k; })[0]; };
      R.loadIs = trLoad(full) >= K.heavy * B && trLoad(lite) <= K.light * B && trLoad(mid) > K.light * B && trLoad(mid) < K.heavy * B;
      R.load = coLoadMo(c, of('wh'), full, B) === K.loadMo && coLoadMo(c, of('wh'), lite, B) === -K.loadMo && coLoadMo(c, of('wh'), mid, B) === 0 &&
        coLoadMo(c, of('fs'), full, B) === -K.loadMo && coLoadMo(c, of('fs'), lite, B) === K.loadMo && ['fb', 'ic', 'ge', 'pf', 'cp', 'gl'].every(function (k) { return coLoadMo(c, of(k), full, B) === 0 && coLoadMo(c, of(k), lite, B) === 0; });
      // 7. talks
      R.chart = PS_TYPES.every(function (T) { var v = CO_CHAT.map(function (x) { return coChatFx(T.k, x[0]); }).sort().join(); return v === '-1,0,1'; }) &&
        CO_CHAT.every(function (x) { return PS_TYPES.filter(function (T) { return coChatFx(T.k, x[0]) === 1; }).length >= 2 && PS_TYPES.filter(function (T) { return coChatFx(T.k, x[0]) === -1; }).length >= 2; });
      var t1 = cp(c);
      on(t1, function (cc) {
        var p = cc.coach.pairs[0], ps = coPlayers(cc, p), ok = true, kinds = CO_CHAT.map(function (x) { return x[0]; });
        kinds.forEach(function (kind, n) {
          var i = n % 2, st = p.st[i]; st.mo = 50; delete st.tk;
          var fx = coChatFx(coPs(cc, ps[i]).k, kind), r = coChat(cc, p, i, kind);
          ok = ok && !!r && r.fx === fx && r.d === K.chat[1 - fx] && near(st.mo, 50 + r.d) && st.tl === kind + ':' + fx && st.tk === wdWk(cc.year, cc.week);
        });
        R.chat = ok && coChat(cc, p, 0, 'praise') === null && coChatIn(cc, p.st[0]) === K.chatEvery && coChat(cc, p, 0, 'nope') === null;
        for (var i = 0; i < K.chatEvery - 1; i++) coStepWeek(cc);
        var early = coChat(cc, p, 0, 'praise') === null && coChatIn(cc, p.st[0]) === 1; coStepWeek(cc);
        R.chatAgain = early && coChatIn(cc, p.st[0]) === 0 && !!coChat(cc, p, 0, 'praise');
      });
      // 8. promises
      var p1 = cp(c), p2 = cp(c);
      on(p1, function (cc) {
        var p = cc.coach.pairs[0], st = p.st[0]; st.mo = 50;
        R.pmMake = coPmCan(cc, p, 0, 'rest') === true && coPromise(cc, p, 0, 'rest') === true && near(st.mo, 50 + K.pmRest[0]) && st.pm.k === 'rest' && st.pm.by === wdWk(cc.year, cc.week) + K.pmRestBy - 1 && coPmCan(cc, p, 0, 'ev') === false && coPromise(cc, p, 0, 'ev') === false && coPromise(cc, p, 0, 'nope') === false;
        coPreset(cc, p, 'rest'); coStepWeek(cc);
        R.pmKept = st.pm === undefined && st.pk === 1 && !st.pb && news(cc, /You kept your promise/);
        R.pmWait = coPmCan(cc, p, 0, 'rest') === false && coPmIn(cc, st) === K.pmEvery - 1 && coPmCan(cc, p, 1, 'rest') === true;
      });
      on(p2, function (cc) {
        var p = cc.coach.pairs[0], st = p.st[1]; cc.coach.rep = 10; coPromise(cc, p, 1, 'rest');
        for (var i = 0; i < K.pmRestBy - 1; i++) coStepWeek(cc);
        var open = !!st.pm; st.mo = 60; var tw = cp(cc); on(tw, function (t2) { delete t2.coach.pairs[0].st[1].pm; coStepWeek(t2); }); coStepWeek(cc);
        R.pmBroken = open && st.pm === undefined && st.pb === 1 && !st.pk && near(coRep(cc), coRep(tw) + K.pmRep) && near(st.mo, tw.coach.pairs[0].st[1].mo + K.pmRest[2]) && news(cc, /You broke your promise/) && !!cc.news.filter(function (n) { return /You broke your promise/.test(n.t); })[0].big;
      });
      var p3 = cp(c), p4 = cp(c);
      on(p3, function (cc) {
        var p = cc.coach.pairs[0], st = p.st[0]; st.mo = 50;
        R.pmEv = coPmEv(cc, p).key === reg.key && coPromise(cc, p, 0, 'ev') === true && st.pm.ev === reg.key && st.pm.w === wdWk(cc.year, reg.w) && near(st.mo, 50 + K.pmEv[0]);
        goTo(cc, reg.w); R.pmOpen = !!st.pm; coEntSet(cc, p, coSeason(cc, coLvl(cc, p)).filter(function (e) { return e.key === reg.key; })[0], 1); coStepWeek(cc);
        R.pmEvKept = st.pm === undefined && st.pk === 1 && played(cc, reg) === '11';
      });
      on(p4, function (cc) {
        var p = cc.coach.pairs[0], st = p.st[0]; cc.coach.rep = 10; coPromise(cc, p, 0, 'ev');
        goTo(cc, reg.w); coEntSet(cc, p, coSeason(cc, coLvl(cc, p)).filter(function (e) { return e.key === reg.key; })[0], -1); coStepWeek(cc);
        R.pmEvBroken = st.pm === undefined && st.pb === 1 && played(cc, reg) === '00' && news(cc, /You broke your promise/);
        goTo(cc, 52); var left = coPmEv(cc, p); p.st[1].pm = undefined; delete p.st[1].pm; delete p.st[1].pw;
        R.pmNone = left === null && coPmCan(cc, p, 1, 'ev') === false && coPmCan(cc, p, 1, 'rest') === true;
      });
      // 9. no dice
      var d1 = cp(c);
      on(d1, function (cc) {
        var p = cc.coach.pairs[0], r0 = rnd, n = 0, w0 = cc.world.r, s0 = JSON.stringify(cc.rs || 0);
        rnd = function () { n++; return r0(); };
        try { coEntSet(cc, p, loc, 1); coEntFn(cc)({ key: loc.key }); coFoSet(cc, p, 0, 'set'); coFoPlan(p, 0); coGpSet(cc, p, 'off', 'place'); coChat(cc, p, 0, 'listen'); coPromise(cc, p, 1, 'rest'); coCtlWeek(cc, p, wdWk(cc.year, cc.week), false); coCtlKey(cc); coLoadMo(cc, coPlayers(cc, p)[0], p.tr, 10); } finally { rnd = r0; }
        R.noDice = n === 0 && cc.world.r === w0 && JSON.stringify(cc.rs || 0) === s0;
      });
      return R;
    })()`);
    check(R.none && R.evs, 'with nothing set there are no entries, each player\'s week is the pair\'s plan itself and a match plan is left as it is');
    check(R.cleared && R.same, 'choices made and then taken back leave the save as it was, and the weeks after are the same weeks');
    check(R.entSet && R.entered, 'Enter puts the pair in the Local event for certain: both play it, the week has no training and the trip is paid');
    check(R.satOut, 'Sit out keeps them home: neither plays it and they train that week');
    check(R.field, 'entered, sitting out or left to the draw, the event has the same number of players in it (' + R.fieldD + ')');
    check(R.entNat, 'Nationals cannot be entered (it can be sat out), and only enter, draw and sit out are entries');
    check(R.closed && R.entGone, 'an entry closes on the event\'s Saturday, and is cleared once the event is played');
    check(R.repeat, 'the same entry gives the same weeks twice');
    check(R.waits && R.plan && R.planOwn, 'with Stop on, the entered pair\'s match waits on Saturday and starts on the coach\'s match plan; with none set it is the pair\'s own plan');
    check(R.held && R.gpBad, 'the match plan and entries are locked while a match waits, and only the talk\'s settings can be planned');
    check(R.simSame && R.dayDone, 'the planned match is the same match every time it is played, and the day ends with the event played');
    check(R.report && R.derby, 'the scouting report: nothing under Scouting 6, each player\'s best skill from 6, her weakest and who to serve from 10, the numbers from 14; none when both pairs are his');
    check(R.foBad && R.foSet && R.foPlan && R.foRest && R.foClear, 'a focus moves two skill hours onto her skill: same load, same skill hours in all, body work untouched; a week with no skill hours is left alone');
    check(R.foGain, 'over eight weeks she gains more in her focus skill (Serve ' + (R.foX || []).join(' experience against ') + ') and less in another, and her partner\'s weeks are exactly the same');
    check(R.loadIs && R.load, 'a Workhorse gains morale on a full week and loses it on a light one, a Free spirit the other way round, and the other six types do not mind');
    check(R.chart, 'every type has one talk that lands, one that is fine and one that falls flat, and every talk suits and misses at least two types');
    check(R.chat && R.chatAgain, 'a talk moves her morale by her type\'s reaction and nothing else, once every four weeks');
    check(R.pmMake && R.pmKept && R.pmWait, 'a promised light week: morale up when made, kept by a light week, and no new promise to her for eight weeks');
    check(R.pmBroken, 'a promise not kept in time is broken: morale down, reputation down, and the inbox says so');
    check(R.pmEv && R.pmOpen && R.pmEvKept, 'a promised regional start is kept when she plays that event');
    check(R.pmEvBroken && R.pmNone, 'and broken when the pair sits it out; with no Regional left there is none to promise');
    check(R.noDice, 'none of it rolls dice');
    check(!R0.errs.length, 'no page errors in the rules ' + R0.errs.slice(0, 2).join(' | '));
    await R0.ctx.close();

    // 10. the screens
    const seen = {};
    for (const lay of [{ name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } }, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }]) {
      const L = lay.name + ': ', T = await open(browser, lay.ctx, ''), page = T.page;
      await ev(page, "mmClose(); setTab('co'); RT.seed(3); 1");
      await ev(page, "(function () { " + MK + " var c = " + NEWC + "; mk(c, '14U', 6); coStepWeek(c); coTab = 'train'; save(true); renderCO(); return 1; })()");
      await page.waitForTimeout(150);
      const txt = async () => page.locator('#coScreen').textContent();
      const j0 = await ev(page, "(function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })()");
      for (const v of ['home', 'squad', 'train', 'recruit', 'cal', 'office', 'train']) await goTab(page, v);
      check(await ev(page, "(function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })()") === j0, L + 'opening every tab changes nothing in the save');
      // Train: a focus and the match plan
      let t = await txt();
      check(/INDIVIDUAL FOCUS/i.test(t) && /MATCH PLAN/i.test(t) && await page.locator('#coFocus .cofo').count() === 2 && await page.locator('#coFocus [data-co=fo]').count() === 16 && await page.locator('#coFocus [data-co=fo][aria-pressed=true]').count() === 2 && await page.locator('#coGp [data-co=gp]').count() === 12 && await page.locator('#coGp [data-co=gp][aria-pressed=true]').count() === 3 && await fits(page), L + 'Train shows a focus row for each player (None and seven skills) and the match plan (Their call and three choices a setting), and fits');
      await page.locator('#coFocus [data-co=fo][data-i="1"][data-v=pass]').click(); await page.waitForTimeout(120);
      await page.locator('#coGp [data-co=gp][data-k=off][data-v=place]').click(); await page.waitForTimeout(120);
      const tr = await evJ(page, "{ fo: C.co.coach.pairs[0].fo, gp: C.co.coach.pairs[0].gp }");
      check(tr.fo && tr.fo[0] === '' && tr.fo[1] === 'pass' && tr.gp && tr.gp.off === 'place' && Object.keys(tr.gp).length === 1 && await page.locator('#coFocus [data-co=fo][data-i="1"][data-v=pass][aria-pressed=true]').count() === 1 && await page.locator('#coGp [data-co=gp][data-k=off][data-v=place][aria-pressed=true]').count() === 1, L + 'a press sets the second player\'s focus to Pass and the attack to Placement');
      // Calendar: entries
      await goTab(page, 'cal');
      const cal = await evJ(page, "(function () { var c = C.co, L = coSeason(c, coLvl(c, c.coach.pairs[0])), open = L.filter(function (e) { return coEntOpen(c, e); }); return { open: open.length, nat: open.filter(function (e) { return e.tier === 'nationals'; }).length, first: open.filter(function (e) { return e.tier !== 'nationals'; })[0] }; })()");
      check(cal.open >= 3 && await page.locator('#coScreen .coent').count() === cal.open && await page.locator('#coScreen .coent [data-v="1"]:disabled').count() === cal.nat && cal.nat >= 1 && await page.locator('#coScreen .coent [data-v="0"][aria-pressed=true]').count() === cal.open && await fits(page), L + 'Calendar gives every event still open Enter, Draw and Sit out (' + cal.open + ' events), Enter is off for Nationals, and it fits');
      await page.locator('#coScreen .coent [data-k="' + cal.first.key + '"][data-v="1"]').click(); await page.waitForTimeout(120);
      check(await ev(page, "coEntOf(C.co.coach.pairs[0], '" + cal.first.key + "')") === 1 && await page.locator('#coScreen .coent [data-k="' + cal.first.key + '"][data-v="1"][aria-pressed=true]').count() === 1, L + 'a press on Enter enters the pair in the next event');
      // a player's page: talks and promises
      await goTab(page, 'squad');
      await page.locator('#coScreen [data-co=view]').first().click(); await page.waitForTimeout(150);
      t = await txt();
      check(/TALK TO /i.test(t) && await page.locator('#coTalkP [data-co=chat]').count() === 3 && await page.locator('#coTalkP [data-co=pm]').count() === 2 && /Promises/.test(t) && await fits(page), L + 'her page has three talks and two promises, and fits');
      const tip = await page.locator('#coTalkP [data-co=chat][data-v=praise]').getAttribute('data-tip');
      check(/Lands with .*Firebrands/.test(tip) && /Falls flat with .*Perfectionists/.test(tip), L + 'each talk\'s tip names the types it lands with and the types it falls flat with');
      const mo0 = await ev(page, "C.co.coach.pairs[0].st[0].mo == null ? CO_MO.base : C.co.coach.pairs[0].st[0].mo");
      await page.locator('#coTalkP [data-co=chat][data-v=listen]').click(); await page.waitForTimeout(150);
      const ch = await evJ(page, "{ mo: C.co.coach.pairs[0].st[0].mo, tl: C.co.coach.pairs[0].st[0].tl, fx: coChatFx(coPs(C.co, coPlayers(C.co, C.co.coach.pairs[0])[0]).k, 'listen') }");
      t = await txt();
      check(ch.tl === 'listen:' + ch.fx && Math.abs(ch.mo - Math.min(100, mo0 + [4, 1, -3][1 - ch.fx])) < 0.11 && await page.locator('#coTalkP [data-co=chat]:disabled').count() === 3 && /Next talk in 4 weeks/.test(t) && /Last talk: listen/.test(t), L + 'a talk moves her morale by her type, says how it went, and the next is in four weeks');
      await page.locator('#coTalkP [data-co=pm][data-v=rest]').click(); await page.waitForTimeout(150);
      t = await txt();
      check(await ev(page, "C.co.coach.pairs[0].st[0].pm.k") === 'rest' && await page.locator('#coTalkP .copm').count() === 1 && await page.locator('#coTalkP [data-co=pm]').count() === 0 && /A light week/.test(t), L + 'a promise shows as open on her page until it is kept or broken');
      // Recruit: the order
      await goTab(page, 'recruit');
      const o0 = await page.locator('#coScreen .corec').evaluateAll((L) => L.map((e) => e.getAttribute('data-id')).join());
      await page.locator('[data-co=recsort][data-v=near]').click(); await page.waitForTimeout(150);
      const o1 = await page.locator('#coScreen .corec').evaluateAll((L) => L.map((e) => e.getAttribute('data-id')).join());
      const gaps = await page.locator('#coScreen .corec').evaluateAll((L) => L.map((e) => { const m = /interest (\d+), needs (\d+)/.exec(e.getAttribute('aria-label')); return /signed/.test(e.className) ? 1e6 : m[2] - m[1]; }));
      check(o0 !== o1 && o0.split(',').sort().join() === o1.split(',').sort().join() && gaps.every((g, i) => !i || gaps[i - 1] <= g) && await page.locator('[data-co=recsort][data-v=near][aria-pressed=true]').count() === 1, L + 'Recruit can be ordered by who is closest to signing: the same players, the smallest gap first');
      await page.locator('[data-co=recsort][data-v=""]').click(); await page.waitForTimeout(100);
      check(await page.locator('#coScreen .corec').evaluateAll((L) => L.map((e) => e.getAttribute('data-id')).join()) === o0, L + 'and back to best first');
      // a waiting court has the scouting report
      await ev(page, "(function () { var c = C.co, n = 0, r = ''; c.coach.stop = 1; while (r !== 'need' && n++ < 200) r = coStepDay(c); coTab = 'home'; save(true); renderCO(); return r; })()"); await page.waitForTimeout(200);
      const rp = await evJ(page, "{ waits: !!coWaits(C.co), plan: coWaits(C.co) ? coWaits(C.co).S.plan.off : '', n: document.querySelectorAll('#coCenter .coctr').length, tip: (document.querySelector('#coCenter .coctr') || { getAttribute: function () { return ''; } }).getAttribute('data-tip') }");
      check(rp.waits && rp.plan === 'place' && rp.n === 1 && /best at/.test(rp.tip) && !/weakest at/.test(rp.tip) && await fits(page), L + 'the entered pair\'s match waits on its court with a scouting report (best skills at Scouting 7), on the planned attack');
      await goTab(page, 'train');
      check(await page.locator('#coGp [data-co=gp]:disabled').count() === 12, L + 'the match plan is locked on Train while the match waits');
      if (lay.name === 'computer' && process.env.WRITE_FIXTURE) fs.writeFileSync(FIX, await page.evaluate(() => localStorage.getItem('eli-career')));
      const before = await stored(page);
      await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
      await ev(page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'train'; renderCO(); 1"); await page.waitForTimeout(120);
      const after = await evJ(page, "{ fo: C.co.coach.pairs[0].fo, gp: C.co.coach.pairs[0].gp, pm: (C.co.coach.pairs[0].st[0].pk || 0) + (C.co.coach.pairs[0].st[0].pb || 0) + (C.co.coach.pairs[0].st[0].pm ? 1 : 0), waits: !!coWaits(C.co), j: (function () { var c = JSON.parse(JSON.stringify(C.co)); delete c.seenId; return JSON.stringify(c); })() }");
      check(after.j === before && after.fo[1] === 'pass' && after.gp.off === 'place' && after.pm === 1 && after.waits && await page.locator('#coFocus [data-co=fo][data-i="1"][data-v=pass][aria-pressed=true]').count() === 1, L + 'a reload keeps the focus, the match plan, the promise (open, kept or broken) and the waiting match');
      await ev(page, "(function () { var c = C.co; coSkipAll(c); coStepWeek(c); save(true); renderCO(); return 1; })()"); await page.waitForTimeout(120);
      check(!T.errs.length, L + 'no page errors ' + T.errs.slice(0, 2).join(' | '));
      seen[lay.name] = await stored(page);
      await T.ctx.close();
    }
    check(seen.computer === seen.phone, 'computer and phone give the same career from one seed');

    // a coach's save from before it
    const O = await open(browser, { viewport: { width: 1366, height: 860 } }, OLD);
    await ev(O.page, "if (!$('menu').hidden) mmClose(); setTab('co'); coTab = 'train'; renderCO(); 1"); await O.page.waitForTimeout(150);
    const o1 = await evJ(O.page, "{ pairs: C.co.coach.pairs.length, none: C.co.coach.pairs.every(function (q) { return q.fo === undefined && q.gp === undefined && q.ent === undefined; }), ent: coEntFn(C.co) === null, fo: document.querySelectorAll('#coFocus [data-co=fo][data-v=\"\"][aria-pressed=true]').length, gp: document.querySelectorAll('#coGp [data-co=gp][data-v=\"\"][aria-pressed=true]').length }");
    check(o1.pairs >= 2 && o1.none && o1.ent && o1.fo === 2 && o1.gp === 3, 'a coach\'s save from before it opens with no focus, no match plan and no entries');
    const o2 = await evJ(O.page, "(function () { var c = C.co; coSkipAll(c); var r = coStepWeek(c); if (r === 'need') { coSkipAll(c); coStepWeek(c); } coTab = 'squad'; coView = c.coach.pairs[0].a; save(true); renderCO(); return { wk: c.week, talk: document.querySelectorAll('#coTalkP [data-co=chat]').length }; })()");
    check(o2.talk === 3 && !O.errs.length, 'and a week later its players can be talked to, no page errors ' + O.errs.slice(0, 2).join(' | '));
    await O.ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\ncoach-control: ok');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
