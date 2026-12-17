// Key Rallies in Lily's career (step K8; Eli's picks of Dec 8: 1D, 2C, 3A, 5B, 6A, 7B, 9A, 11B, 12C).
//  1. Take rally shows in her watched career match with its uses left; 3 key rallies use them up (one that never came
//     to her is free), then it switches off. Each key rally she played gives +1 XP split across her own picks' skills.
//  2. Closing the game and opening her career again gives the same match and the same career as never closing:
//     closed mid-way through a key rally (her committed picks stand and she is back at her next decision), and closed
//     after a key rally was decided but before its replay (it plays as its replay and can't be taken again).
//  3. Options > Key rallies: Off hides Take rally in her matches; the choice is kept on this device, never in the save.
//  4. The test save of a match closed mid-way through a key rally (tests/fixtures/match-save/v1-key-rally.json) opens.
//  5. Rallies: Manual (Eli, Dec 11, a playtest switch on the match screen): every rally from the next one on starts as a key
//     rally by itself, with no uses or data bar; key rally XP stays what 3 give; Auto brings Take rally back; never in the save.
// Run: node tests/career-key-rally.js   (--write-fixture remakes the test save)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve, TO_MATCH } = require('./lib-career');

const PORT = 8797, URL = 'http://127.0.0.1:' + PORT + '/';
const FIX = path.join(__dirname, 'fixtures', 'match-save', 'v1-key-rally.json');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const LAYOUTS = [
  { name: 'computer', ctx: { viewport: { width: 1366, height: 860 }, reducedMotion: 'reduce' } },
  { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' } },
];

// Inside the page. Playback is paused and jumps between rallies the way a resume does; a key rally's step clips are
// ended at once, and she always picks the last choice offered (never the AI's own pick unless it's the only one), so
// two runs make the same picks. KR.go(stop) plays the key rally in progress, stopping once `stop` picks are committed.
const HELP = `window.KR = {
  btn: function () { var b = $('krBtn'); return { shown: !b.hidden, off: b.disabled, txt: b.textContent }; },
  // from rally k on, the first rally a key rally can be taken at; then takes it
  take: function (k) { setPause(true); mresSkipTo(k); mresCheckpoint(); if (!krCan()) return false; $('krBtn').click(); play.krReq = false; krStart(); return true; },
  go: function (stop) {
    for (var g = 0; g < 400 && play.kr; g++) {
      if (play.tlr && play.tlr.step) { krClipEnd(play.tlr); continue; }
      var K = play.kr; if (!K.d) return 'stuck';
      if (stop != null && K.hist.length >= stop) return 'stopped';
      var o = K.d.options; if (o.length) K.sel.tech = o[o.length - 1].id; if (!krReady()) return 'not ready'; krCommit();
    }
    return play.kr ? 'stuck' : 'done';
  },
  // after a decided key rally: on past its replay to rally k
  past: function (k) { if (play.tlr) { play.tlr = null; } mresSkipTo(k); mresCheckpoint(); },
  used: function () { return krUsed(play.M); }
};`;
// three key rallies, each played to the end (closeAt: [key rally number, picks] to stop at, for the close-and-reopen runs)
const PLAY3 = (closeAt) => `(function () {
  var k = 12, out = [], free = 0;   // from rally 12 (re-pointed Dec 16: her first opponents changed when rivals became people): the 1st and 3rd key rallies then have two decisions
  while (KR.used() < 3 && k < play.M.rallies.length - 2) {
    if (!KR.take(k)) { k++; continue; }
    var n = KR.used(), r = KR.go(${closeAt ? 'KR.used() + 1 === ' + closeAt[0] + ' ? ' + closeAt[1] + ' : null' : 'null'});   // stop only in the key rally it closes in (the others play to the end)
    if (r === 'stopped' && KR.used() + 1 === ${closeAt ? closeAt[0] : -1}) return { closed: true, k: play.ri, out: out };
    if (r !== 'done') return { err: r, k: k };
    var r2 = play.M.rallies[k]; out.push({ k: k, n: r2.kr, krx: r2.krx || null });
    if (!(r2.kr > 0)) free++;
    k += 4; KR.past(k);
  }
  return { out: out, free: free, k: k };
})()`;
const STRIP = `function (M) { return JSON.stringify({ r: M.rallies.map(function (r) { return [r.set, r.score, r.win, r.text, r.box, r.mor, r.kr || 0, r.krx || null]; }), s: M.sets, res: M.res }); }`;
const MATCH = `(${STRIP})(play.M)`;
const CAREER = `(function () { var t = JSON.stringify(C.cm); (C.cm.rivals || []).forEach(function (r, i) { t = t.split(JSON.stringify(r.id)).join('"rival' + i + '"'); }); return t; })()`;

async function open(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto(URL); await page.waitForFunction(() => window.RT, null, { timeout: 15000 });
  const P = { ctx, page, errs, ev: (x) => page.evaluate((s) => window.RT.ev(s), x) };
  await P.ev(HELP);
  return P;
}
async function reopen(P) {
  await P.page.reload(); await P.page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await P.page.waitForTimeout(300);
  await P.ev(HELP);
  await P.page.click('.mmList [data-mm="cm"]'); await P.page.waitForTimeout(400);
}
async function finishMatch(P) {
  await P.ev(`RT.seed(77); if (play && !play.done) skipToEnd()`); await P.page.waitForTimeout(150);
  await P.ev(`$('cmDone').click()`); await P.page.waitForTimeout(250);
}

async function control(browser, lay) {
  const L = lay.name + ': ';
  const A = await open(browser, lay);
  check(await A.ev(TO_MATCH) === 'watching', L + 'a career reaches its first watched match');
  const b0 = await A.ev(`(setPause(true), mresSkipTo(2), mresCheckpoint(), Object.assign(KR.btn(), { bar: krBar() }))`);
  check(b0.shown && b0.txt === 'Take rally · 3', L + 'Take rally shows in her watched match with 3 uses (' + JSON.stringify(b0) + ')');
  // Eli, Dec 10 (13D): the data bar. Two rallies in she has seen too little of them; it opens once the bar is half full
  const bar = await A.ev(`(function () { var k = 2; while (krBar() < KR_BAR.need && k < play.M.rallies.length - 2) { k++; mresSkipTo(k); mresCheckpoint(); } krBtnUpd(); return Object.assign(KR.btn(), { k: k, bar: krBar(), meter: !!document.querySelector('#krBtn .krData i') }); })()`);
  check(b0.off && b0.bar < 0.5 && !bar.off && bar.bar >= 0.5 && bar.k > 2 && bar.meter, L + 'the data bar: after 2 rallies it is at ' + Math.round(b0.bar * 100) + '% and Take rally waits; it opens at rally ' + bar.k + ' (' + Math.round(bar.bar * 100) + '%)');
  // 2C: scouting notes. A match adds what she saw of the two opponents, a second match adds less, they fade by the year,
  // and they start the data bar part full
  const nt = await A.ev(`(function () {
    var c = { year: 3 }, M = play.M; cmNotesAdd(c, 'p1-p2', M); var n1 = cmNotesOf(c, 'p1-p2'); cmNotesAdd(c, 'p1-p2', M); var n2 = cmNotesOf(c, 'p1-p2');
    c.year = 5; var n3 = cmNotesOf(c, 'p1-p2'), sum = function (n) { return n ? n[0].s + n[0].c + n[0].z + n[1].s + n[1].c + n[1].z : 0; };
    for (var i = 0; i < 80; i++) cmNotesAdd(c, 'x' + i + '-y' + i, M);
    var keep = play.krBarC, kn = current.plan.krNotes, b0 = krBar(); current.plan.krNotes = n2; play.krBarC = null; var b1 = krBar(); current.plan.krNotes = kn; play.krBarC = keep;
    return { s1: sum(n1), s2: sum(n2), s3: sum(n3), cap: [n2[0], n2[1]].every(function (o) { return o.s <= 5 && o.c <= 5 && o.z <= 5; }), kept: Object.keys(c.notes).length, none: cmNotesOf(c, 'q1-q2') === null && cmNotesOf(c, null) === null, b0: b0, b1: b1 };
  })()`);
  check(nt.s1 > 3 && nt.s2 > nt.s1 && nt.s3 < nt.s2 && nt.cap && nt.kept === 60 && nt.none && nt.b1 > nt.b0 + 0.05, L + 'scouting notes: one match gives ' + nt.s1.toFixed(1) + ' note points on the two of them, a second ' + nt.s2.toFixed(1) + ', two years on ' + nt.s3.toFixed(1) + '; 60 players kept; with them the data bar reads ' + Math.round(nt.b1 * 100) + '% where it read ' + Math.round(nt.b0 * 100) + '%');
  // 2B: a world player's habits come from her own id: the same at any level and whatever the dice, different between players
  const hb = await A.ev(`(function () {
    var mk = function (id, tv, seed) { var r0 = rnd; rnd = srng(seed); try { var q = makeOpp(tv, 2, 'A / B', { g: 'f' })[0]; cmHabit(q, { i: id }); return q; } finally { rnd = r0; } };
    var key = function (q) { return [q.sr.weak.join(), q.sr.side, q.atk.style].join('|'); }, same = 0, styles = {}, favOk = 0, n = 200;
    for (var i = 0; i < n; i++) { var a = mk('w' + i, 8, 1 + i), b = mk('w' + i, 8.5, 999 + i); if (key(a) === key(b) && a.sr.pref === b.sr.pref && a.atk.fav === b.atk.fav) same++; styles[a.atk.style] = (styles[a.atk.style] || 0) + 1; if (a.atk.can.indexOf(a.atk.fav) >= 0 && a.sr.can.indexOf(a.sr.pref) >= 0) favOk++; }
    var q0 = makeOpp(8, 2, 'A / B', { g: 'f' })[0], j0 = JSON.stringify(q0); cmHabit(q0, null);
    return { same: same, n: n, styles: styles, favOk: favOk, none: JSON.stringify(q0) === j0 };
  })()`);
  check(hb.same === hb.n && hb.favOk === hb.n && hb.none && Object.keys(hb.styles).length === 3 && Object.keys(hb.styles).every((k) => hb.styles[k] > hb.n * 0.15), L + 'lasting habits (2B): ' + hb.same + ' of ' + hb.n + ' world players keep their serve and attack habits in another match, every favourite is something she can do, and styles differ between players (' + JSON.stringify(hb.styles) + ')');
  const run = await A.ev(PLAY3());
  check(!run.err && run.out.length >= 3, L + 'three key rallies played (' + JSON.stringify(run.out.map((o) => o.k + ':' + o.n)) + (run.free ? ', ' + run.free + ' never came to her and was free' : '') + ')');
  const b1 = await A.ev(`KR.btn()`);
  check(b1.shown && b1.off && b1.txt === 'Take rally · 0' && !(await A.ev(`krCan()`)), L + 'after 3, Take rally is used up for this match (' + b1.txt + ')');
  const played = run.out.filter((o) => o.n > 0);
  check(played.length === 3 && played.every((o) => o.krx && Math.abs(Object.values(o.krx).reduce((a, b) => a + b, 0) - 1) < 1e-6), L + 'each key rally she played gives +1 XP split across her picks\' skills (' + played.map((o) => JSON.stringify(o.krx)).join(' ') + ')');
  const bon = await A.ev(`(function () { var M = play.M, b = XPF.cm.bonus(M, M.us[0].st), x = 0, t = 0, rd = 0; M.rallies.forEach(function (r) { if (r.krx) Object.keys(r.krx).forEach(function (k) { x += r.krx[k]; }); if (r.krr) rd += r.krr; }); SK.forEach(function (k) { t += b[k] || 0; }); var M2 = { sets: M.sets, res: M.res, line: M.line, rallies: [] }, b2 = XPF.cm.bonus(M2, M.us[0].st), t2 = 0; SK.forEach(function (k) { t2 += b2[k] || 0; }); return { ok: Math.round((t - t2) * 1000) / 1000 === Math.round((x + rd * KR_READ_XP) * 1000) / 1000 && x === 3, rd: rd }; })()`);
  check(bon.ok, L + 'the 3 XP are in the match\'s XP bonus, plus ' + bon.rd + ' for her reads that came true (5C)');
  const match = await A.ev(MATCH);
  await finishMatch(A);
  const career = await A.ev(CAREER);
  check(!A.errs.length, L + 'no page errors ' + A.errs.slice(0, 2).join(' | '));
  await A.ctx.close();
  return { match, career, run };
}

async function closedMidRally(browser, lay, C0) {
  const L = lay.name + ': ';
  const B = await open(browser, lay);
  await B.ev(TO_MATCH);
  // close in the first key rally that has two decisions in the control run, so one is still to come (found, not fixed:
  // which rally that is moves whenever the engine or the opponents change)
  const two = C0.run.out.findIndex((o) => o.n >= 2);
  check(two >= 0 && C0.run.out.slice(0, two).every((o) => o.n > 0), L + 'one of her three key rallies has two decisions (' + JSON.stringify(C0.run.out.map((o) => o.k + ':' + o.n)) + ')');
  const st = await B.ev(PLAY3([two + 1, 1]));
  check(st.closed, L + 'closed in that key rally after her first pick');
  const OPP = `JSON.stringify([C.cm.ev.opp, (C.cm.rivals || []).map(function (r) { return r.idn === undefined ? '-' : r.idn; })])`, opp0 = await B.ev(OPP);
  await reopen(B);
  check(await B.ev(OPP) === opp0, L + 'opening her career again shows the same opponent, and gives no rival a team style');
  const back = await B.ev(`(function () { var K = play && play.kr; for (var g = 0; g < 50 && play.tlr && play.tlr.step; g++) krClipEnd(play.tlr); K = play && play.kr; return K ? { k: K.k, hist: K.hist.length, d: !!K.d, n: K.n } : null; })()`);
  check(!!back && back.k === st.k && back.hist === 1 && back.d && back.n === 2, L + 'opening her career puts her back in the key rally at her next decision, her first pick standing (' + JSON.stringify(back) + ')');
  // play on as in the control run
  const rest = await B.ev(`(function () { var r = KR.go(null); if (r !== 'done') return r; var k = ${'play.ri'} + 4; KR.past(k);
    while (KR.used() < 3 && k < play.M.rallies.length - 2) { if (!KR.take(k)) { k++; continue; } if (KR.go(null) !== 'done') return 'stuck'; k += 4; KR.past(k); } return 'ok'; })()`);
  check(rest === 'ok', L + 'the rest plays on (' + rest + ')');
  check(await B.ev(MATCH) === C0.match, L + 'the match is the same as never closing');
  await finishMatch(B);
  const cB = await B.ev(CAREER);
  if (cB !== C0.career) {   // name the first fields that differ, two levels down
    const a = JSON.parse(C0.career), b = JSON.parse(cB), out = [];
    Object.keys(a).forEach((k) => { if (JSON.stringify(a[k]) === JSON.stringify(b[k])) return; const x = a[k], y = b[k] || {}; if (x && typeof x === 'object') Object.keys(x).forEach((k2) => { if (JSON.stringify(x[k2]) !== JSON.stringify(y[k2])) out.push(k + '.' + k2 + ': ' + JSON.stringify(x[k2]).slice(0, 160) + ' vs ' + JSON.stringify(y[k2]).slice(0, 160)); }); else out.push(k); });
    console.log('    differs: ' + out.slice(0, 6).join('\n      '));
  }
  check(cB === C0.career, L + 'and so is the career after it (record, XP, abilities, news)');
  check(!B.errs.length, L + 'no page errors ' + B.errs.slice(0, 2).join(' | '));
  await B.ctx.close();
}

async function closedBeforeReplay(browser, lay, C0) {
  const L = lay.name + ': ';
  const B = await open(browser, lay);
  await B.ev(TO_MATCH);
  const k = C0.run.out[0].k;
  await B.ev(`(KR.take(${k}), KR.go(null))`);
  await reopen(B);
  const st = await B.ev(`({ ri: play.ri, last: play.krLast, can: krCan(), kr: play.M.rallies[${k}].kr, txt: KR.btn().txt })`);
  check(st.ri === k && st.last === k && !st.can && st.kr === C0.run.out[0].n, L + 'closed after a key rally was decided: it comes back decided, to play as its replay, and can\'t be taken again (' + JSON.stringify(st) + ')');
  const rest = await B.ev(`(function () { var k = ${k} + 4; KR.past(k); while (KR.used() < 3 && k < play.M.rallies.length - 2) { if (!KR.take(k)) { k++; continue; } if (KR.go(null) !== 'done') return 'stuck'; k += 4; KR.past(k); } return 'ok'; })()`);
  check(rest === 'ok' && await B.ev(MATCH) === C0.match, L + 'the match is the same as never closing');
  check(!B.errs.length, L + 'no page errors ' + B.errs.slice(0, 2).join(' | '));
  await B.ctx.close();
}

async function setting(browser) {
  const P = await open(browser, LAYOUTS[0]);
  await P.page.click('.mmList [data-mm="opt"]');
  const lbl = () => P.ev(`$('mmOpt').querySelector('[data-mmo="kr"]').textContent`);
  check(await lbl() === 'Take rally', 'Options > Key rallies starts on Take rally');
  await P.page.click('#mmOpt [data-mmo="kr"]');
  check(await lbl() === 'Take rally, every touch' && await P.ev(`localStorage.getItem('eli-kr')`) === 'all', 'one click: every touch (her receive spot and set too), kept on this device');
  await P.page.click('#mmOpt [data-mmo="kr"]');
  check(await lbl() === 'Off' && await P.ev(`localStorage.getItem('eli-kr')`) === 'off', 'the next click turns it Off, kept on this device');
  await P.page.click('#mmOpt [data-mmo="back"], #mmOpt [data-mmo="close"]');
  check(await P.ev(TO_MATCH) === 'watching', 'a career reaches its first watched match');
  const b = await P.ev(`(setPause(true), mresSkipTo(2), KR.btn())`);
  check(!b.shown && !(await P.ev(`krCan()`)), 'Off: no Take rally in her match');
  check(await P.ev(`JSON.stringify(C).indexOf('eli-kr') < 0 && !('kr' in C)`), 'the choice isn\'t in the save');
  await P.ev(`localStorage.removeItem('eli-kr'); krBtnUpd()`);
  check((await P.ev(`KR.btn()`)).shown, 'back on: Take rally shows again');
  check(!P.errs.length, 'setting: no page errors ' + P.errs.slice(0, 2).join(' | '));
  await P.ctx.close();
}

async function manual(browser, lay) {
  const L = lay.name + ' Manual: ';
  const P = await open(browser, lay);
  check(await P.ev(TO_MATCH) === 'watching', L + 'a career reaches its first watched match');
  const m0 = await P.ev(`(setPause(true), mresSkipTo(2), mresCheckpoint(), krBtnUpd(), { shown: !$('krMode').hidden, txt: $('krMode').textContent, take: KR.btn().shown })`);
  check(m0.shown && m0.txt === 'Rallies: Auto' && m0.take, L + 'the switch shows Rallies: Auto beside Take rally (' + JSON.stringify(m0) + ')');
  await P.ev(`$('krMode').click()`);
  const m1 = await P.ev(`({ txt: $('krMode').textContent, take: KR.btn().shown, ls: localStorage.getItem('eli-kr-mode') })`);
  check(m1.txt === 'Rallies: Manual' && !m1.take && m1.ls === 'manual', L + 'one press: Manual, Take rally hidden, kept on this device (' + JSON.stringify(m1) + ')');
  // the real playback step starts each rally as a key rally by itself, from rally 9 (seeded: rally 10 of this match is over
  // before it reaches her when the run starts at 7, since rivals became people on Dec 16; re-point the start when the
  // match changes, don't loosen the check)
  const run = await P.ev(`(function () { var out = [];
    for (var k = 9; k < 19; k++) { KR.past(k); play.keyContact = null; play.wait = 0; play.lastSet = play.M.rallies[k].set; step(0);
      if (play.krLast !== k && !(play.kr && play.kr.k === k)) return { err: 'not started at ' + k };   // one that never reaches her is over at once
      var r = KR.go(null); if (r !== 'done') return { err: r + ' at ' + k }; out.push(play.M.rallies[k].kr || 0); }
    var M = play.M, b = XPF.cm.bonus(M, M.us[0].st), t = 0, M2 = { sets: M.sets, res: M.res, line: M.line, rallies: [] }, b2 = XPF.cm.bonus(M2, M.us[0].st), t2 = 0, rd = 0, nk = 0;
    SK.forEach(function (s) { t += b[s] || 0; t2 += b2[s] || 0; });
    M.rallies.forEach(function (r) { if (r.kr > 0 && nk++ < KR_USES) rd += r.krr || 0; });
    return { out: out, xp: Math.round((t - t2) * 1000) / 1000, want: Math.min(KR_USES, out.filter(function (n) { return n > 0; }).length) + rd * KR_READ_XP }; })()`);
  check(!run.err && run.out.filter((n) => n > 0).length > 3, L + 'ten rallies in a row start as key rallies by themselves, more than ' + 3 + ' played (' + JSON.stringify(run) + ')');
  check(!run.err && Math.abs(run.xp - run.want) < 1e-6, L + 'key rally XP stays what 3 key rallies give (' + run.xp + ')');
  check(await P.ev(`JSON.stringify(C).indexOf('eli-kr-mode') < 0`), L + 'the switch isn\'t in the save');
  await P.ev(`$('krMode').click()`);
  const m2 = await P.ev(`({ txt: $('krMode').textContent, take: KR.btn().shown, can: krCanManual() })`);
  check(m2.txt === 'Rallies: Auto' && m2.take && !m2.can, L + 'pressed again: Auto, Take rally back (' + JSON.stringify(m2) + ')');
  check(!P.errs.length, L + 'no page errors ' + P.errs.slice(0, 2).join(' | '));
  await P.ctx.close();
}

async function testSave(browser) {
  const F = JSON.parse(fs.readFileSync(FIX, 'utf8'));
  for (const lay of LAYOUTS) {
    const P = await open(browser, lay);
    await P.ev(`localStorage.setItem('eli-career', ${JSON.stringify(JSON.stringify(F.career))}); localStorage.setItem('eli-career-match', ${JSON.stringify(JSON.stringify(F.match))}); localStorage.setItem('volley-guide', '1'); 1`);
    await reopen(P);
    const r = await P.ev(`({ kr: !!(play && play.kr), cm: !!(current && current.cm && play && !play.done), rec: C.cm.rec.w + C.cm.rec.l })`);
    const auto = !r.cm && r.rec === F.career.cm.rec.w + F.career.cm.rec.l + 1;
    check(r.kr || auto, lay.name + ': the key rally test save opens: ' + (r.kr ? 'back in her key rally' : auto ? 'the game has changed since, so Lily finished the match' : 'neither (' + JSON.stringify(r) + ')'));
    if (r.kr) {
      check(await P.ev(`KR.go(null)`) === 'done', lay.name + ': and the key rally plays on to its end');
      await finishMatch(P);
      check(await P.ev(`C.cm.rec.w + C.cm.rec.l`) === F.career.cm.rec.w + F.career.cm.rec.l + 1, lay.name + ': the match finishes and counts once');
    }
    check(!P.errs.length, lay.name + ': no page errors ' + P.errs.slice(0, 2).join(' | '));
    await P.ctx.close();
  }
}

async function writeFixture(browser) {
  const P = await open(browser, LAYOUTS[0]);
  await P.ev(TO_MATCH); await P.ev(PLAY3([3, 1]));
  const F = await P.ev(`({ career: JSON.parse(localStorage.getItem('eli-career')), match: JSON.parse(localStorage.getItem('eli-career-match')) })`);
  fs.mkdirSync(path.dirname(FIX), { recursive: true }); fs.writeFileSync(FIX, JSON.stringify(F) + '\n');
  console.log('Wrote ' + path.relative(process.cwd(), FIX) + ' (a key rally in progress: ' + !!F.match.kr + ')');
  await P.ctx.close();
}

(async () => {
  const srv = await serve(path.join(__dirname, '..', 'game', 'index.html'), PORT), browser = await chromium.launch();
  try {
    if (process.argv.includes('--write-fixture')) { await writeFixture(browser); return; }
    for (const lay of LAYOUTS) {
      const C0 = await control(browser, lay);
      await closedMidRally(browser, lay, C0);
      if (lay === LAYOUTS[0]) await closedBeforeReplay(browser, lay, C0);
    }
    for (const lay of LAYOUTS) await manual(browser, lay);
    await setting(browser);
    await testSave(browser);
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\ncareer-key-rally: ok');
})();
