// Save and resume a watched career match (Key Rallies K8, first step; Eli's picks 6A and 7B, Dec 8 2026).
//  1. Closing a watched match of Lily's mid-way and opening her career again gives the same match as never closing:
//     the same rallies from where it was left, the same result, and the same career afterwards. This covers the
//     player's own changes to the match (a timeout, a fired ability and a game plan change while the game plan exists),
//     the main menu at start-up (nothing resumes behind it), both layouts, and a pro career from an old save.
//  2. Closing after the last rally shows the result again, and Continue counts the match once.
//  3. If the replay doesn't reach the saved checkpoint (the game changed since), the score is kept and Lily finishes
//     the match herself; the match counts once and the news says so.
//  4. A match save that's unreadable, from another version or from another moment of the career is dropped quietly.
//  5. The test save (tests/fixtures/match-save/v1-mid-match.json) still opens: resumed exactly, or finished by Lily.
//  6. Old career saves don't get a match save, and nothing changes for them.
// Run: node tests/match-resume.js
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');

const PORT = 8796, URL = 'http://127.0.0.1:' + PORT + '/';
const FIX = path.join(__dirname, 'fixtures', 'match-save', 'v1-mid-match.json');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };
const LAYOUTS = [
  { name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } },
  { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
];

// Inside the page: a new career with seeded dice, played week by week (first choice everywhere) up to its first match, then Watch.
// With FROM_SAVE set first, the career is an old save instead (a pro with a full set of abilities in the player world).
const TO_MATCH = `(function () {
  RT.seed(11); localStorage.setItem('volley-guide', '1');
  mmClose(); setTab('cm'); if (!window.FROM_SAVE) cmStart('setter');
  var vis = function (b) { return b && b.offsetParent !== null && !b.disabled; };
  var order = ['#askSkip', '[data-act="watch"]', '#cmStory [data-act="choice"]', '#cmStory [data-act="storyok"]', '#cmStory [data-act="recapok"]', '[data-act="choice"]', '[data-act="storyok"]', '[data-act="recapok"]', '[data-act="partner"]', '[data-act="specpick"]', '[data-act="speclater"]', '[data-act="enter"]', '[data-act="cont"]', '[data-act="week"]', '[data-act="toevent"]'];
  var first = function (sel) { var L = document.querySelectorAll(sel); for (var i = 0; i < L.length; i++) if (vis(L[i])) return L[i]; return null; };
  for (var s = 0; s < 300; s++) { var b = null; for (var i = 0; i < order.length && !b; i++) b = first(order[i]); if (!b) return 'stuck'; if (b.dataset.act === 'watch' && window.FROM_SAVE) Object.keys(C.cm.ab).forEach(function (k) { C.cm.ab[k] = Math.min(C.cm.ab[k], 0.55); });   // abilities still being learned, so the match learns into them
    b.click(); if (b.dataset.act === 'watch') return 'watching'; }
  return 'no match';
})()`;
// The player's changes, at fixed rallies: a new game plan after rally 6 (while the game plan exists), a timeout after 11 (or the next rally
// she has one) and a
// fired ability after 14. A game plan change also saves the career, so the later two check that what the match learns and
// announces after that save is neither lost nor counted twice.
// Playback is paused and jumps between rallies the way a resume does, so the test doesn't wait for rallies to play.
const ACT = `(function () {
  setPause(true);
  mresSkipTo(6); mresCheckpoint();
  if (typeof gpApplied === 'function') { current.plan.serve = 'tough'; current.plan.to = 'never'; gpApplied(); }
  current.plan.to = 'never';   // no automatic timeouts, so hers is still there to call
  mresSkipTo(11); mresCheckpoint(); for (var k = 12; !toLeft() && k < 14; k++) { mresSkipTo(k); mresCheckpoint(); } $('toBtn').click();
  mresSkipTo(14); mresCheckpoint(); liveFire();
  mresSkipTo(16); mresCheckpoint();
  return { k: play.ri, acts: MRES.acts.map(function (a) { return a.t + '@' + a.k; }).join(' ') };
})()`;
const STRIP = `function (M) { return JSON.stringify({ r: M.rallies.map(function (r) { return [r.set, r.score, r.win, r.text, r.box, r.mor]; }), s: M.sets, res: M.res }); }`;
const MATCH = `(${STRIP})(play.M)`;
// the career after the match, minus the save time
// the career after the match (rival ids are made from the clock when a career starts, so they're replaced by their place in the list)
const CAREER = `(function () { var t = JSON.stringify(C.cm); (C.cm.rivals || []).forEach(function (r, i) { t = t.split(JSON.stringify(r.id)).join('"rival' + i + '"'); }); return t; })()`;

async function open(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto(URL); await page.waitForFunction(() => window.RT, null, { timeout: 15000 });
  return { ctx, page, errs, ev: (x) => page.evaluate((s) => window.RT.ev(s), x) };
}
// reload, and open Lily's career from the main menu as a player would
async function reopen(P) {
  await P.page.reload(); await P.page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await P.page.waitForTimeout(300);
  const behind = await P.ev(`!!(play && !play.done) || !!(current && current.cm)`);
  await P.page.click('.mmList [data-mm="cm"]'); await P.page.waitForTimeout(400);
  return behind;
}
async function finishMatch(P) {
  await P.ev(`RT.seed(77); if (play && !play.done) skipToEnd()`); await P.page.waitForTimeout(150);
  await P.ev(`$('cmDone').click()`); await P.page.waitForTimeout(250);
}

// a career loaded from an old save, ready to play on
async function fromSave(P, file) {
  const text = fs.readFileSync(path.join(__dirname, 'fixtures', file), 'utf8');
  await P.ev(`localStorage.setItem('eli-career', ${JSON.stringify(text)}); 1`);
  await P.page.reload(); await P.page.waitForFunction(() => window.RT, null, { timeout: 15000 });
  await P.ev(`window.FROM_SAVE = 1`);
}
async function sameMatch(browser, lay, file) {
  const L = lay.name + (file ? ' / ' + file : '') + ': ';
  // control: never closed
  const A = await open(browser, lay);
  if (file) await fromSave(A, file);
  check(await A.ev(TO_MATCH) === 'watching', L + 'a career reaches its next watched match');
  check(await A.ev(`(function () { var R = JSON.parse(localStorage.getItem('eli-career-match')); return R.v === 1 && R.seed === play.M.seed && R.o.us.length === 2; })()`), L + 'the match is saved apart from the career save, with a version and its seed');
  const actA = await A.ev(ACT);
  check(/timeout@1[1-3] fire@14/.test(actA.acts), L + 'the timeout and the fired ability are on the list (' + actA.acts + ')');
  const matchA = await A.ev(MATCH);
  await finishMatch(A); const careerA = await A.ev(CAREER);
  check(await A.ev(`localStorage.getItem('eli-career-match') === null`), L + 'Continue clears the match save');

  // closed at rally 16 and opened again
  const B = await open(browser, lay);
  if (file) await fromSave(B, file);
  await B.ev(TO_MATCH); await B.ev(ACT);
  const behind = await reopen(B);
  check(!behind, L + 'nothing resumes behind the main menu');
  const st = await B.ev(`({ ri: play && play.ri, cm: !!(current && current.cm), busy: cmBusy, score: $('score').textContent })`);
  check(st.cm && st.busy && st.ri === actA.k, L + 'opening her career resumes the match at rally ' + actA.k + ' (at ' + st.ri + ', score ' + st.score + ')');
  check(await B.ev(MATCH) === matchA, L + 'the resumed match is the same match as never closing');
  // a second close, mid-way through the next rally, with a timeout asked for during it
  await B.ev(`(function () { $('toBtn').disabled = false; play.segs = [1]; play.toReq = true; mresCheckpoint(); play.segs = null; })()`);
  await reopen(B);
  check(await B.ev(`!!play.toReq`), L + 'a timeout asked for during a rally is still asked for after reopening');
  await B.ev(`play.toReq = false; mresCheckpoint()`);
  await reopen(B);
  check(await B.ev(MATCH) === matchA, L + 'closing a second time still gives the same match');
  await finishMatch(B);
  const careerB = await B.ev(CAREER);
  if (careerB !== careerA) {   // name the first fields that differ, two levels down
    const a = JSON.parse(careerA), b = JSON.parse(careerB), out = [];
    Object.keys(a).forEach((k) => { if (JSON.stringify(a[k]) === JSON.stringify(b[k])) return; const x = a[k], y = b[k] || {}; if (x && typeof x === 'object') Object.keys(x).forEach((k2) => { if (JSON.stringify(x[k2]) !== JSON.stringify(y[k2])) out.push(k + '.' + k2 + ': ' + JSON.stringify(x[k2]).slice(0, 160) + ' vs ' + JSON.stringify(y[k2]).slice(0, 160)); }); else out.push(k); });
    console.log('    differs: ' + out.slice(0, 6).join('\n      '));
  }
  check(careerB === careerA, L + 'the career after the match is the same as never closing (record, XP, abilities, news)');
  check(!A.errs.length && !B.errs.length, L + 'no page errors ' + A.errs.concat(B.errs).slice(0, 2).join(' | '));

  await A.ctx.close(); await B.ctx.close();
  if (file) return;
  // 2. closed after the last rally: the result shows again and counts once
  const D = await open(browser, lay);
  await D.ev(TO_MATCH); await D.ev(`setPause(true); skipToEnd()`);
  await reopen(D);
  check(await D.ev(`!!(play && play.done && current && current.cm) && !$('result').hidden`), L + 'closed after the last rally: the result shows again');
  await D.ev(`$('cmDone').click()`); await D.page.waitForTimeout(250);
  check(await D.ev(`C.cm.rec.w + C.cm.rec.l`) === 1, L + 'and the match counts once');
  check(!D.errs.length, L + 'no page errors ' + D.errs.slice(0, 2).join(' | '));
  await D.ctx.close();
}

async function fallback(browser, lay) {
  const L = lay.name + ': ';
  const P = await open(browser, lay);
  await P.ev(TO_MATCH); await P.ev(ACT);
  const cp = await P.ev(`(function () { var R = JSON.parse(localStorage.getItem('eli-career-match')); R.cp.box[0][0].k += 3; localStorage.setItem('eli-career-match', JSON.stringify(R)); return { sc: R.cp.sc, set: R.cp.set }; })()`);
  await reopen(P);
  const r = await P.ev(`({ rec: C.cm.rec.w + C.cm.rec.l, busy: cmBusy, live: !!(play && !play.done), left: localStorage.getItem('eli-career-match'), news: C.cm.news.slice(0, 8).map(function (n) { return n.t; }) })`);
  check(r.rec === 1 && !r.busy && !r.live && r.left === null, L + 'a replay that misses the checkpoint: Lily finishes the match herself and it counts once');
  check(r.news.some((t) => /couldn't be replayed exactly/.test(t)), L + 'the news says so');
  const res = r.news.filter((t) => /^(Won|Lost) /.test(t))[0] || '', sets = (res.match(/^(?:Won|Lost) ([\d\-, ]+) ·/) || [])[1] || '';
  const s0 = sets.split(', ')[cp.set] || '', sc = s0.split('-').map(Number);
  check(sc.length === 2 && sc[0] >= cp.sc[0] && sc[1] >= cp.sc[1], L + 'the score is kept: set ' + (cp.set + 1) + ' was ' + cp.sc.join('-') + ' when left and ended ' + s0);
  check(!P.errs.length, L + 'no page errors ' + P.errs.slice(0, 2).join(' | '));
  await P.ctx.close();
}

async function dropped(browser) {
  const P = await open(browser, LAYOUTS[0]);
  await P.ev(TO_MATCH);
  const good = await P.ev(`localStorage.getItem('eli-career-match')`);
  const cases = [['unreadable', '{not json'], ['another version', JSON.stringify(Object.assign(JSON.parse(good), { v: 2 }))], ['missing its seed', JSON.stringify(Object.assign(JSON.parse(good), { seed: null }))], ['another moment of the career', JSON.stringify(Object.assign(JSON.parse(good), { at: 'elsewhere' }))]];
  for (const [what, text] of cases) {
    await P.ev(`localStorage.setItem('eli-career-match', ${JSON.stringify(text)})`);
    await reopen(P);
    const r = await P.ev(`({ live: !!(play && !play.done && current && current.cm), left: localStorage.getItem('eli-career-match'), rec: C.cm.rec.w + C.cm.rec.l })`);
    check(!r.live && r.left === null && r.rec === 0, 'a match save ' + what + ' is dropped and the career carries on');
  }
  check(!P.errs.length, 'no page errors ' + P.errs.slice(0, 2).join(' | '));
  await P.ctx.close();
}

async function testSave(browser) {
  const F = JSON.parse(fs.readFileSync(FIX, 'utf8'));
  for (const lay of LAYOUTS) {
    const P = await open(browser, lay);
    await P.ev(`localStorage.setItem('eli-career', ${JSON.stringify(JSON.stringify(F.career))}); localStorage.setItem('eli-career-match', ${JSON.stringify(JSON.stringify(F.match))}); localStorage.setItem('volley-guide', '1'); 1`);
    await reopen(P);
    const r = await P.ev(`({ ri: play && current && current.cm ? play.ri : -1, rec: C.cm.rec.w + C.cm.rec.l, news: C.cm.news[0] && C.cm.news[0].t })`);
    const exact = r.ri === F.match.k, auto = r.ri < 0 && r.rec === F.career.cm.rec.w + F.career.cm.rec.l + 1;
    check(exact || auto, lay.name + ': the v1 test save opens: ' + (exact ? 'resumed exactly at rally ' + r.ri : auto ? 'the game has changed since, so Lily finished it' : 'neither (' + JSON.stringify(r) + ')'));
    if (exact) { await finishMatch(P); check(await P.ev(`C.cm.rec.w + C.cm.rec.l`) === F.career.cm.rec.w + F.career.cm.rec.l + 1, lay.name + ': and it finishes and counts once'); }
    check(!P.errs.length, lay.name + ': no page errors ' + P.errs.slice(0, 2).join(' | '));
    await P.ctx.close();
  }
}

async function oldSaves(browser) {
  const dir = path.join(__dirname, 'fixtures'), list = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && /lily/.test(f));
  const P = await open(browser, LAYOUTS[0]);
  for (const f of list) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    await P.ev(`localStorage.clear(); localStorage.setItem('eli-career', ${JSON.stringify(text)}); 1`);
    await reopen(P);
    await P.ev(`(function () { var s = document.getElementById('askSkip'); if (s && s.offsetParent) s.click(); })()`);
    check(await P.ev(`localStorage.getItem('eli-career-match') === null && !(current && current.cm)`), f + ': opens with no match save and no match started');
  }
  check(!P.errs.length, 'old saves: no page errors ' + P.errs.slice(0, 2).join(' | '));
  await P.ctx.close();
}

// node tests/match-resume.js --write-fixture: (re)makes the v1 test save, a career left at rally 16 of its first match
async function writeFixture(browser) {
  const P = await open(browser, LAYOUTS[0]);
  await P.ev(TO_MATCH); await P.ev(ACT);
  const F = await P.ev(`({ career: JSON.parse(localStorage.getItem('eli-career')), match: JSON.parse(localStorage.getItem('eli-career-match')) })`);
  fs.mkdirSync(path.dirname(FIX), { recursive: true }); fs.writeFileSync(FIX, JSON.stringify(F) + '\n');
  console.log('Wrote ' + path.relative(process.cwd(), FIX));
  await P.ctx.close();
}

(async () => {
  const srv = await serve(path.join(__dirname, '..', 'game', 'index.html'), PORT), browser = await chromium.launch();
  try {
    if (process.argv.includes('--write-fixture')) { await writeFixture(browser); return; }
    for (const lay of LAYOUTS) await sameMatch(browser, lay);
    await sameMatch(browser, LAYOUTS[0], 'v112-lily-pro-world.json');
    for (const lay of LAYOUTS) await fallback(browser, lay);
    await dropped(browser);
    await testSave(browser);
    await oldSaves(browser);
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\nmatch-resume: ok');
})();
