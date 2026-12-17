// Dialogue on its own (src/30h-dialogue.js; Eli, Dec 17, item 7), in plain Node: no browser, no page.
//  1. The pure half loads with only the helpers in DL_NEEDS.
//  2. A place never shows the same line twice in a row, and n turns in a row show all n lines.
//  3. Every line in every list fills in completely when its names are known, and none is too long for a card.
//  4. Lines that need someone (a partner, a coach, a friend on tour, a rival) never show without them, and school
//     people never talk after youth.
//  5. Every stage and age gets a line in a training week, before a match, after an event and before an event.
//  6. The same facts always give the same line (a card holds still while it is redrawn), and reading changes nothing.
//  7. No dice: the part never calls the career's dice or Math.random, so no match, career or baseline can move.
//  8. On screen, computer and phone: Home's week card shows a line, the match-day, result and event cards get theirs
//     from a real career, nothing goes in the inbox, the save is unchanged, and there are no page errors.
// Run: node tests/dialogue.js   (about 6 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };
const src = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const part = src('30h-dialogue.js');

const ctx = {};
vm.createContext(ctx);
vm.runInContext(src('10-core-abilities-tooltips.js').match(/function hashN\(t\) \{[^\n]*\}/)[0] + '\n' + part +
  '\nthis.X = { DL_NEEDS, DL_WHO, DL_PRE_PT, DL_PRE, DL_AFT_PT, DL_AFT, DL_EVENT, DL_SKILL, DL_TRAIN, DL_INJ, DL_TIRED, DL_HOME, DL_TALK, dlPick, dlFill, dlOk, dlLine, dlPre, dlAfter, dlEvent, dlWeek };', ctx);
const X = ctx.X;

console.log('1. Loads on its own');
check(X.DL_NEEDS.join() === 'hashN', 'needs only hashN');

console.log('2. No line twice in a row; every line comes round');
let rep = 0, cover = true;
for (let n = 1; n <= 12; n++) {
  const L = Array.from({ length: n }, (_, i) => 'l' + i);
  for (const key of ['a', 'pre', '99:wk', 'x:aftw']) {
    let prev = null;
    for (let k = 0; k < 200; k++) { const v = X.dlPick(L, key, k); if (n > 1 && v === prev) rep++; prev = v; }
    for (const k0 of [0, 7, 1450]) { const seen = new Set(); for (let k = k0; k < k0 + n; k++) seen.add(X.dlPick(L, key, k)); if (seen.size !== n) cover = false; }
  }
}
check(rep === 0, 'no repeat on consecutive turns (lists of 2 to 12)');
check(cover, 'any n turns in a row show all n lines');

console.log('3. Every line fills in and fits');
const FULL = { seed: 7, w: 100, age: 15, st: 'youth', p: 'Maya', pk: 'gl', coach: true, far: false, inj: 0, en: 80, top: 'pass', nx: 'Harbor Open', inW: 2, fr: 'Rosa', frm: 'Tess', ra: 'Kim', rb: 'Ines', rcr: true, com: false, rec: 10, evn: 3 };
const all = [];
const add = (L) => L.forEach((e) => all.push(e));
Object.keys(X.DL_PRE).forEach((k) => add(X.DL_PRE[k])); Object.keys(X.DL_AFT).forEach((k) => add(X.DL_AFT[k]));
Object.keys(X.DL_SKILL).forEach((k) => add(X.DL_SKILL[k])); Object.keys(X.DL_HOME).forEach((k) => add(X.DL_HOME[k]));
[X.DL_EVENT, X.DL_TRAIN, X.DL_INJ, X.DL_TIRED, X.DL_TALK].forEach(add);
Object.keys(X.DL_PRE_PT).forEach((k) => X.DL_PRE_PT[k].forEach((t) => all.push(['P', t])));
Object.keys(X.DL_AFT_PT).forEach((k) => { all.push(['P', X.DL_AFT_PT[k].w]); all.push(['P', X.DL_AFT_PT[k].l]); });
const bad = all.filter((e) => !X.DL_WHO[e[0]] || /\{\w+\}/.test(X.dlFill(e.slice(1).join(' '), FULL)));
check(bad.length === 0, all.length + ' lines, every speaker known and every name filled' + (bad.length ? ': ' + JSON.stringify(bad[0]) : ''));
const long = all.filter((e) => e[e.length - 1].length > 100);
check(long.length === 0, 'every line is 100 characters or less' + (long.length ? ': ' + long[0][long[0].length - 1] : ''));
check(new Set(all.map((e) => e[e.length - 1])).size === all.length, 'no line is written twice');
check(Object.keys(X.DL_PRE_PT).length === 8 && Object.keys(X.DL_AFT_PT).length === 8, 'all eight personality types have their own voice');

console.log('4. Nobody speaks who is not there');
const lone = Object.assign({}, FULL, { p: '', pk: null, fr: '', frm: '', ra: '', rb: '' });
let leak = 0, n4 = 0;
for (let w = 0; w < 300; w++) for (const st of ['youth', 'college', 'pro']) {
  const F = Object.assign({}, lone, { w, st, rec: w, evn: w, far: st !== 'youth', coach: st !== 'pro', age: st === 'youth' ? 12 + (w % 6) : 22, fin: ['w', 'c', 'o'][w % 3], last: ['', 'W', 'L'][w % 3], big: w % 5 === 0 });
  const Q = [X.dlWeek(F), X.dlPre(F), X.dlEvent(F)].concat(X.dlAfter(F)).filter(Boolean);
  Q.forEach((q) => { n4++; if (q.s === 'P' || q.s === 'C' && st === 'pro' || /\{/.test(q.who + q.t) || (q.s === 'T' || q.s === 'F') && st !== 'youth') leak++; });
}
check(n4 > 2000 && leak === 0, n4 + ' lines with no partner, friend or rival (and no coach on tour): none from someone missing');
const withP = X.dlAfter(Object.assign({}, FULL, { fin: 'w' }));
check(withP.length === 2 && withP[0].who === 'Maya' && withP[0].t === X.DL_AFT_PT.gl.w, 'after a title her partner speaks in her own voice, then one more voice');
check(X.dlAfter(Object.assign({}, FULL, { fin: 'o', pk: 'fb' }))[0].t === X.DL_AFT_PT.fb.l, 'a Firebrand partner sounds like one after a loss');
const ph = X.dlLine([['M', 'Hi.']], Object.assign({}, FULL, { far: true }), 'k', 0);
check(ph.who === 'Mom, on the phone', 'after youth, Mom and Dad call');

console.log('5. Every stage and age gets lines');
let miss = 0;
for (const st of ['youth', 'college', 'pro']) for (let age = 12; age <= 30; age++) for (let w = 0; w < 30; w++) {
  const F = Object.assign({}, FULL, { st, age, w, far: st !== 'youth', rcr: st === 'youth' && age >= 15, fin: 'c', last: 'W' });
  if (!X.dlWeek(F) || !X.dlPre(F) || !X.dlEvent(F) || X.dlAfter(F).length < 2) miss++;
}
check(miss === 0, 'a line for every card, stage and age');
let kinds = new Set();
for (let w = 0; w < 9; w++) kinds.add(X.dlWeek(Object.assign({}, FULL, { w })).s);
check(kinds.has('X') && (kinds.has('M') || kinds.has('D') || kinds.has('T') || kinds.has('F') || kinds.has('R')) && (kinds.has('C') || kinds.has('P')), 'training weeks take turns: training, home and school, and the players around her');
check(['C', 'P', 'M', 'D'].includes(X.dlWeek(Object.assign({}, FULL, { inj: 3, w: 5 })).s) && X.DL_INJ.some((e) => e[1] === X.dlWeek(Object.assign({}, FULL, { inj: 3, w: 5 })).t), 'an injury comes first in a recovery week');

console.log('6. Same facts, same line; reading changes nothing');
const F6 = Object.assign({}, FULL, { fin: 'c', last: 'L' }), snap = JSON.stringify(F6);
const a1 = JSON.stringify([X.dlWeek(F6), X.dlPre(F6), X.dlAfter(F6), X.dlEvent(F6)]), a2 = JSON.stringify([X.dlWeek(F6), X.dlPre(F6), X.dlAfter(F6), X.dlEvent(F6)]);
check(a1 === a2, 'the same facts give the same lines');
check(JSON.stringify(F6) === snap, 'the facts are unchanged');
const diffSeed = new Set(); for (let s = 1; s < 30; s++) diffSeed.add(X.dlWeek(Object.assign({}, FULL, { seed: s })).t);
check(diffSeed.size > 3, 'different careers hear different lines in the same week');

console.log('7. No dice');
check(!/\brnd\(|Math\.random|oneOf\(|cmDice/.test(part), 'the part never draws dice');

const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8891, GAME = path.join(root, 'game', 'index.html');
const SAVE = fs.readFileSync(path.join(__dirname, 'fixtures', 'v146-lily-personality-steps.json'), 'utf8');
async function screen(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [], L = lay.name + ': ';
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.evaluate((s) => { localStorage.setItem('eli-career', s); localStorage.setItem('volley-guide', '1'); localStorage.setItem('eli-cm-tab', 'home'); }, SAVE);
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 });
  const ev = (x) => page.evaluate((s) => window.RT.ev(s), x);
  await ev("mmClose(); setTab('cm'); cmTab = 'home'; renderCM()");
  for (let i = 0; i < 3; i++) await page.evaluate(() => { const x = document.getElementById('askSkip'); if (x && x.offsetParent) x.click(); });
  await ev("cmTab = 'home'; C.cm.pending = null; C.cm.ev = null; renderCM()");
  const snap = await ev('JSON.stringify(C.cm)'), news = await ev('C.cm.news.length');
  const q = page.locator('#cmScreen .dlq');
  check(await q.count() === 1 && /"/.test(await q.first().textContent()), L + 'the week card on Home shows one line: ' + (await q.count() ? (await q.first().textContent()).trim() : 'none'));
  const t1 = await q.first().textContent(); await ev('renderCM()');
  check(await page.locator('#cmScreen .dlq').first().textContent() === t1, L + 'redrawing Home keeps the same line');
  const R = JSON.parse(await ev(`(function () { var c = C.cm, out = {}, E0 = c.ev;
    c.ev = { name: 'Test Open', kind: 'pool', tier: 'local', rounds: ['Pool 1', 'Pool 2', 'Semifinal', 'Final'], ri: 2, log: [{ res: 'W', rd: 'Pool 1', sets: '21-15' }, { res: 'L', rd: 'Pool 2', sets: '18-21' }], done: false };
    out.pre = dlHtml(dlPre(dlFacts(c)));
    c.ev.done = true; c.ev.finish = 'Champion'; out.aft = dlAfter(dlFacts(c)).map(dlHtml).join('');
    c.ev.finish = 'Out in pool'; out.out = dlAfter(dlFacts(c)).map(dlHtml).join('');
    c.ev = E0; out.evt = dlHtml(dlEvent(dlFacts(c))); out.p = dlFacts(c).p;
    return JSON.stringify(out); })()`));
  check(/class="dlq"/.test(R.pre), L + 'the match-day card before a semifinal gets a line: ' + R.pre.replace(/<[^>]+>/g, ''));
  check((R.aft.match(/class="dlq"/g) || []).length === (R.p ? 2 : 1) && R.aft !== R.out, L + 'the result card: ' + (R.p ? 'her partner and one more voice' : 'one voice') + ', different after a title and an early exit');
  check(/class="dlq"/.test(R.evt), L + 'the event card gets a line');
  check(await ev('JSON.stringify(C.cm)') === snap && await ev('C.cm.news.length') === news, L + 'nothing changes in the save and nothing goes in the inbox');
  check(errs.length === 0, L + 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await ctx.close();
}
(async () => {
  console.log('8. On screen');
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    await screen(browser, { name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } });
    await screen(browser, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' check(s) failed.'); process.exit(1); }
  console.log('\nAll dialogue checks passed.');
})();
