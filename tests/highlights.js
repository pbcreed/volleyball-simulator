// Highlights (P5) and Coach's Corner, in Clover's career.
//  1. Same results: a seeded career played from age 12 to the pro tour ends in exactly the same career with highlight
//     recording on and off. With --base FILE it is also compared with another version of the game (e.g. main's).
//  2. Recording: that career has highlights in every category it can, and every saved highlight follows the rules:
//     contact categories are Clover's own contact; moment categories are points her team won with a notable play by her.
//     Each era keeps at most 5 per category, best first. Reports the storage size after the full career.
//  3. Clover only: a point won after her partner's great dig (Clover did nothing notable) is not saved; her own dig is.
//  4. Era top 5: a better highlight pushes out the 5th, a worse one is refused, and clips nobody uses are dropped.
//  5. Replay: a highlight plays in the match playback, framed in the look of the stage it came from, then returns.
//  6. Coach's Corner: save the last match from Career, fill all 3 slots, the next save asks which to replace,
//     replace, remove. In a watched match, "Save to Coach's Corner" on the result screen.
//  7. Saves: Options > Save file export and import keep the highlights; an old save opens with empty reels;
//     the v109 highlights fixture loads and replays.
//  8. Contrast: every text in the Highlights and Coach's Corner panels, each look and each era tab, computer and phone.
// Run: node tests/highlights.js [--base path/to/other/index.html] [--age 40]
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require('playwright');
const { serve, DRIVE } = require('./lib-career');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const GAME = path.join(__dirname, '..', 'game', 'index.html');
const BASE = arg('base', null);
const AGE = +arg('age', 40);
const FIXH = path.join(__dirname, 'fixtures', 'highlights');
const FIX = path.join(__dirname, 'fixtures');
const SEED = 20261204;
// rival ids come from the clock (Date.now), not the dice: number them in order so two runs can be compared
// the same data, whatever order the keys were written in
const CANON = "function canon(v) { if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'; if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}'; return JSON.stringify(v); } ";
const FP = "(function () { var s = JSON.stringify(C.cm); (C.cm.rivals || []).forEach(function (r, i) { s = s.split(r.id).join('rival' + i); }); return s; })()";
const fails = [];
const check = (ok, msg) => { if (!ok) { fails.push(msg); console.log('  FAIL ' + msg); } };

async function page(browser, port, opts) {
  opts = opts || {};
  const ctx = await browser.newContext(opts.phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await p.goto('http://127.0.0.1:' + port + '/', { waitUntil: 'load' });
  if (opts.storage) { await p.evaluate((st) => { localStorage.clear(); Object.keys(st).forEach((k) => localStorage.setItem(k, st[k])); }, opts.storage); await p.reload({ waitUntil: 'load' }); }
  await p.waitForTimeout(600);
  return { ctx, p, errs };
}
const ev = (p, code) => p.evaluate((c) => RT.ev(c), code);
async function openCareer(p, sub) {
  await p.evaluate(() => document.querySelector('.mmList [data-mm="cm"]').click()); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 30 && !document.getElementById('cmOverlay').hidden; i++) document.querySelector('#cmOverlay [data-act="splashok"]').click(); const s = document.getElementById('askSkip'); if (s && s.offsetParent) s.click(); });
  await ev(p, "cmSplashQ.length = 0; $('cmOverlay').hidden = true; $('cmOverlay').innerHTML = ''; 1");   // birthday and title splashes are not part of this test
  if (sub) { await p.evaluate((v) => { const b = document.querySelector('[data-act="tab"][data-v="' + v + '"]'); if (b) b.click(); }, sub); await p.waitForTimeout(200); }
}
// a seeded career from age 12, pressing the career's own buttons. off = recording switched off for the comparison.
async function career(browser, port, age, off) {
  const { ctx, p, errs } = await page(browser, port);
  await p.evaluate((s) => { RT.seed(s); document.querySelector('.mmList [data-mm="cm"]').click(); }, SEED);
  await p.waitForTimeout(300);
  if (off) await ev(p, 'hlAfterMatch = function () {}; hlNewMatch = function () {}; 1');
  await p.evaluate(() => document.querySelector('[data-act="new"]').click());
  const run = await p.evaluate((a) => RT.ev('(' + a[0] + ')(' + a[1] + ', 40000)'), [DRIVE, age]);
  const cm = await ev(p, FP);
  return { ctx, p, errs, run, cm };
}

async function sameResults(browser) {
  console.log('1. Same results with recording on and off (seed ' + SEED + ', age 12 to ' + AGE + ')');
  const on = await career(browser, 3981, AGE, false), off = await career(browser, 3981, AGE, true);
  check(on.run.log.length === 0, 'career got stuck: ' + on.run.log.join('; '));
  check(on.run.stage === 'pro', 'the seeded career never reached the pro tour (stage ' + on.run.stage + ')');
  check(on.cm === off.cm, 'the career differs with highlight recording on and off');
  console.log('   ' + on.run.rec.w + '-' + on.run.rec.l + ' career record, age ' + on.run.age + ', identical career save with recording on and off: ' + (on.cm === off.cm));
  if (BASE) {
    const srv2 = await serve(path.resolve(BASE), 3980);
    const base = await career(browser, 3980, AGE, false);
    check(base.cm === on.cm, 'the career differs from ' + BASE);
    console.log('   compared with ' + BASE + ': identical career save: ' + (base.cm === on.cm) + ' (' + base.run.rec.w + '-' + base.run.rec.l + ')');
    await base.ctx.close(); srv2.close();
  }
  await off.ctx.close();
  return on;
}

async function recording(on) {
  console.log('2. Recording');
  const p = on.p;
  const R = await ev(p, `(function () {
    var out = { per: {}, bad: [], size: {}, total: 0 };
    HL_ERAS.forEach(function (e) {
      var E = HL.eras[e]; out.per[e] = {};
      HL_CATS.forEach(function (k) {
        var L = E.cats[k[0]]; out.per[e][k[0]] = L.length;
        if (L.length > HL_N) out.bad.push(e + ' ' + k[0] + ': ' + L.length + ' entries');
        L.forEach(function (x, i) {
          if (i && (L[i - 1].sc < x.sc)) out.bad.push(e + ' ' + k[0] + ' not best first');
          var cl = E.clips[x.id]; if (!cl) { out.bad.push(e + ' ' + k[0] + ': missing clip'); return; }
          if (cl.era !== e) out.bad.push(x.id + ' is in era ' + e + ' but was played in ' + cl.era);
          var r = cl.r, pl = hlPlays(r.e, 0), has = function (kind) { return pl.some(function (q) { return q.k === kind; }); };
          var ok = k[0] === 'dig' ? has('dig') : k[0] === 'ace' ? has('ace') : k[0] === 'stuff' ? has('stuff') : k[0] === 'swing' ? has('kill') : (r.w === 0 && pl.length > 0);
          if (k[0] === 'mpsave' && !(r.sp === 1 && r.mp)) ok = false;
          if (!ok) out.bad.push(e + ' ' + k[0] + ' ' + x.id + ' breaks the rule: ' + x.why);
          if (!cl.ps || cl.ps[0][0].name !== 'Clover') out.bad.push(x.id + ': Clover is not the first player');
          if (!LOOK_N[cl.lk]) out.bad.push(x.id + ': no stage look');
        });
      });
    });
    HL_PARTS.forEach(function (k) { var v = localStorage.getItem('eli-hl-' + k); out.size[k] = v ? v.length : 0; out.total += out.size[k]; });
    out.career = localStorage.getItem('eli-career').length;
    out.inCareer = /"eras"|"clips"/.test(localStorage.getItem('eli-career'));
    out.last = HL.last ? HL.last.rl.length : 0;
    return out;
  })()`);
  R.bad.slice(0, 8).forEach((b) => check(false, b));
  check(!R.inCareer, 'highlights were written inside eli-career');
  check(R.last > 0, 'the last match is not on hand after the career');
  const cats = ['rally', 'dig', 'ace', 'stuff', 'mpsave', 'comeback', 'potm'];
  cats.forEach((k) => check(['youth', 'college', 'pro'].some((e) => R.per[e][k] > 0), 'no ' + k + ' highlight anywhere in a full career'));
  ['youth', 'college', 'pro'].forEach((e) => check(cats.filter((k) => R.per[e][k] > 0).length >= 5, e + ' has highlights in only ' + cats.filter((k) => R.per[e][k] > 0).length + ' categories'));
  check(['youth', 'college', 'pro'].every((e) => R.per[e].swing === 0), 'hardest swing recorded before attacks carry a power number');
  console.log('   per era: ' + JSON.stringify(R.per));
  const kb = (n) => (n / 1024).toFixed(1) + ' KB';
  console.log('   storage after the full career: youth ' + kb(R.size.youth) + ', college ' + kb(R.size.college) + ', pro ' + kb(R.size.pro) + ', last match ' + kb(R.size.last) + ' (' + R.last + ' rallies); career save ' + kb(R.career));
  // Coach's Corner at its fullest: three matches the size of the last one
  console.log('   all highlights ' + kb(R.size.youth + R.size.college + R.size.pro) + '; with 3 Coach\'s Corner matches and the last match about ' + kb(R.size.youth + R.size.college + R.size.pro + 4 * R.size.last));
  check(Math.max(R.size.youth, R.size.college, R.size.pro, R.size.last) < 240 * 1024, 'a storage part is over 240 KB (claude.ai db documents hold 256 KB)');
  return R;
}

async function cloverOnly(p) {
  console.log('3. Clover only');
  const R = await ev(p, `(function () {
    var pl = function (n) { return { name: n, look: BASE_LOOK, g: 'f', serve: 50, pass: 50, set: 50, hit: 50, block: 50, def: 50, mental: 50, st: { k: 0, dig: 0, ace: 0, blk: 0 } }; };
    var rally = function (digBy) { return { set: 0, score: [6, 4], win: 0, sp: -1, mp: false, text: '', state: { flip: false }, ev: [
      { a: 'serve', s: 1, i: 0, ts: 0, ti: 0, type: 'basic', zone: 'deep' }, { a: 'pass', s: 0, i: 0, q: 2 }, { a: 'set', s: 0, i: 1, sq: 'good' }, { a: 'attack', s: 0, i: 0, shot: 'hard', dir: 'line', bi: 0 },
      { a: 'dig', s: 1, i: 1, q: 2 }, { a: 'set', s: 1, i: 0, sq: 'good' }, { a: 'attack', s: 1, i: 1, shot: 'hard', dir: 'cross', bi: 0 },
      { a: 'dig', s: 0, i: digBy, q: 1, dive: true, hard: true, great: true, who: 'x' }, { a: 'set', s: 0, i: 0, sq: 'good' }, { a: 'attack', s: 0, i: 1, shot: 'hard', dir: 'cross', bi: 0 }, { a: 'kill', s: 1, ti: 0 } ] }; };
    var M = function (digBy) { return { res: 'W', rallies: [rally(digBy)], sets: [[21, 15]], us: [pl('Clover'), pl('Mara')], them: [pl('A B'), pl('C D')], env: { wind: 1, str: 1, sun: false, beach: true } }; };
    return { partner: hlScan(M(1), 0), clover: hlScan(M(0), 0), notable: GLOSS.hlnotable.d };
  })()`);
  check(R.partner.length === 0, 'a point won after the partner\'s great dig was saved: ' + JSON.stringify(R.partner));
  check(R.clover.some((c) => c.cat === 'dig'), 'Clover\'s own great dig was not saved');
  check(R.clover.some((c) => c.cat === 'potm'), 'Clover\'s great dig in a won point did not count as play of the match');
  console.log('   partner-only great dig: ' + R.partner.length + ' candidates; Clover\'s great dig: ' + R.clover.map((c) => c.cat).join(', '));
}

async function topFive(p) {
  console.log('4. Era top 5');
  const R = await ev(p, `(function () {
    var keep = JSON.stringify(HL.eras.youth), E = HL.eras.youth; E.cats.ace = []; var proto = E.clips[Object.keys(E.clips)[0]];
    var add = function (id, sc) { var cl = JSON.parse(JSON.stringify(proto)); cl.id = id; return hlIns('youth', 'ace', { id: id, sc: sc, ob: 0, why: id }, cl); };
    [12, 10, 14, 11, 13].forEach(function (s, i) { add('t' + i, s); });
    var five = E.cats.ace.map(function (x) { return x.sc; });
    var worse = add('t5', 9), better = add('t6', 15), after = E.cats.ace.map(function (x) { return x.sc; });
    hlPrune('youth'); var dropped = !E.clips.t1, kept = !!E.clips.t6;
    HL.eras.youth = JSON.parse(keep);
    return { five: five, worse: worse, better: better, after: after, dropped: dropped, kept: kept };
  })()`);
  assert.deepEqual(R.five, [14, 13, 12, 11, 10], 'top 5 not kept best first');
  check(R.worse === false, 'a worse highlight got into a full top 5');
  check(R.better === true, 'a better highlight was refused');
  assert.deepEqual(R.after, [15, 14, 13, 12, 11], 'replacement went wrong: ' + R.after);
  check(R.dropped && R.kept, 'the pushed-out clip was not dropped, or the new one was lost');
  console.log('   ' + JSON.stringify(R.five) + ' then +9 refused, +15 in: ' + JSON.stringify(R.after));
}

async function replay(p, errs) {
  console.log('5. Replay');
  await openCareer(p, 'career');
  for (const era of ['youth', 'college', 'pro']) {
    await ev(p, "HLUI.tab = '" + era + "'; cmSplashQ.length = 0; $('cmOverlay').hidden = true; renderCM(); 1");
    const btn = p.locator('#hlPanel [data-hl="play"]').first();
    if (!(await btn.count())) { check(false, 'no Replay button on the ' + era + ' tab'); continue; }
    await btn.click(); await p.waitForTimeout(1500);
    const s = await p.evaluate(() => ({ arena: !document.getElementById('arena').hidden, look: document.getElementById('hlTop') && document.getElementById('hlTop').getAttribute('data-look'), busy: RT.ev('cmBusy'), rep: RT.ev('!!(play && play.replay && play.replay.hl)'), screen: getComputedStyle(document.getElementById('cmScreen')).display }));
    const want = await ev(p, "HL.eras['" + era + "'].clips[HL.eras['" + era + "'].cats.rally[0] ? HL.eras['" + era + "'].cats.rally[0].id : Object.keys(HL.eras['" + era + "'].clips)[0]].lk");
    check(s.arena && s.rep && s.busy, era + ': the replay did not start in the match playback');
    check(s.look === want, era + ': replay framed in look ' + s.look + ', expected ' + want);
    await p.locator('#skip').click(); await p.waitForTimeout(300);
    check(await p.locator('#arena [data-hl="again"]').count() === 1, era + ': no Watch again after the replay');
    await p.locator('#arena [data-hl="close"]').click(); await p.waitForTimeout(300);
    const e2 = await p.evaluate(() => ({ arena: document.getElementById('arena').hidden, busy: RT.ev('cmBusy'), top: !!document.getElementById('hlTop'), focus: document.activeElement && document.activeElement.getAttribute('data-hl') }));
    check(e2.arena && !e2.busy && !e2.top, era + ': closing the replay did not give the Career page back');
    check(e2.focus === 'play', era + ': focus did not return to the Replay button');
    console.log('   ' + era + ': replayed in the ' + s.look + ' look, back to Career');
  }
  check(errs.length === 0, 'page errors during replay: ' + errs.slice(0, 3).join(' | '));
}

async function corner(p) {
  console.log('6. Coach\'s Corner');
  await openCareer(p, 'career');
  const lastId = await ev(p, 'HL.last && HL.last.id');
  check(!!lastId, 'no last match on hand');
  await p.locator('#ccPanel [data-hl="save"]').click(); await p.waitForTimeout(150);
  check(await ev(p, 'HL.corner[0] && HL.corner[0].id') === lastId, 'Save to Coach\'s Corner did not fill slot 1');
  check((await p.locator('#ccPanel').innerText()).indexOf('In slot 1') >= 0, 'the last match does not show it is saved');
  // fill slots 2 and 3 with copies, then save a "new" last match: it must ask which slot to replace
  await ev(p, "var a = JSON.parse(JSON.stringify(HL.last)); a.id = 'x2'; hlCornerSave(a); a.id = 'x3'; hlCornerSave(a); HL.last.id = 'x4'; renderCM(); 1");
  await p.locator('#ccPanel [data-hl="save"]').click(); await p.waitForTimeout(150);
  check(await p.locator('#ccPanel [data-hl="replace"]').count() === 3, 'a full Coach\'s Corner did not ask which match to replace');
  await p.locator('#ccPanel [data-hl="replace"][data-s="1"]').click(); await p.waitForTimeout(150);
  const ids = await ev(p, 'HL.corner.map(function (m) { return m && m.id; })');
  assert.deepEqual(ids, [lastId, 'x4', 'x3'], 'replace went to the wrong slot: ' + ids);
  // remove needs two taps
  await p.locator('#ccPanel [data-hl="drop"][data-s="2"]').click(); await p.waitForTimeout(100);
  check(await ev(p, '!!HL.corner[2]'), 'Remove did not ask for a second tap');
  await p.locator('#ccPanel [data-hl="drop"][data-s="2"]').click(); await p.waitForTimeout(100);
  check(await ev(p, 'HL.corner[2] === null'), 'Remove did not empty slot 3');
  check(await ev(p, "localStorage.getItem('eli-hl-c2') === null && !!localStorage.getItem('eli-hl-c0')"), 'Coach\'s Corner slots are not stored under their own keys');
  // watch a saved match from the start
  await p.locator('#ccPanel [data-hl="watch"][data-s="0"]').click(); await p.waitForTimeout(800);
  check(await ev(p, "play.M.rallies.length === HL.corner[0].rl.length && document.getElementById('hlTop').textContent.indexOf('COACH') >= 0"), 'watching a saved match did not load the whole match');
  await p.locator('#arena [data-hl="close"]').click(); await p.waitForTimeout(200);
  console.log('   saved, filled 3, asked, replaced slot 2, removed slot 3, watched slot 1');
}

async function resultScreen(browser, port) {
  console.log('6b. Result screen');
  const { ctx, p, errs } = await page(browser, port);
  await p.evaluate((s) => { RT.seed(s); document.querySelector('.mmList [data-mm="cm"]').click(); }, SEED + 1);
  await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('[data-act="new"]').click());
  // press Continue until an event can be entered, enter it, and watch the first match
  const got = await p.evaluate(() => RT.ev(`(function () {
    var vis = function (b) { return b && b.offsetParent !== null && !b.disabled; }, q = function (s) { var L = document.querySelectorAll(s); for (var i = 0; i < L.length; i++) if (vis(L[i])) return L[i]; return null; };
    for (var n = 0; n < 400; n++) {
      var sk = document.getElementById('askSkip'); if (vis(sk)) { sk.click(); continue; }
      var w = q('[data-act="watch"]'); if (w) { w.click(); return true; }
      var b = q('#cmStory [data-act="choice"]') || q('#cmStory [data-act="storyok"]') || q('#cmStory [data-act="recapok"]') || q('[data-act="partner"]') || q('[data-act="enter"]') || q('[data-act="cont"]');
      if (!b) return false; b.click();
    }
    return false;
  })()`));
  check(got, 'could not start a watched match');
  if (got) {
    await p.waitForTimeout(500);
    await ev(p, "cmSplashQ.length = 0; $('cmOverlay').hidden = true; 1");
    await p.evaluate(() => { const m = document.querySelector('[data-mo="go"]'); if (m && m.offsetParent) m.click(); document.getElementById('skip').click(); });
    await p.waitForTimeout(600);
    const btn = p.locator('#result [data-hl="rsave"]');
    check(await btn.count() === 1, 'no Save to Coach\'s Corner on the result screen');
    if (await btn.count()) {
      await btn.click(); await p.waitForTimeout(150);
      check((await p.locator('#hlSaveBox').innerText()).indexOf('slot 1') >= 0, 'the result screen did not confirm the save');
      const id = await ev(p, 'HL.corner[0] && HL.corner[0].id');
      await p.locator('#cmDone').click(); await p.waitForTimeout(400);
      check(await ev(p, 'HL.last && HL.last.id') === id, 'the match saved from the result screen is not the same as the last match');
      await openCareer(p, 'career');
      check((await p.locator('#ccPanel').innerText()).indexOf('In slot 1') >= 0, 'Career does not show the result-screen save');
      console.log('   saved from the result screen into slot 1, shown on Career');
    }
  }
  check(errs.length === 0, 'page errors in the watched match: ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

async function saves(browser, port, on) {
  console.log('7. Saves');
  // export -> wipe -> import keeps the highlights
  const p = on.p;
  await p.evaluate(() => { document.getElementById('menuBtn').click(); });
  await p.locator('.mmList [data-mm="opt"]').click();
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }), p.locator('[data-mmo="export"]').click()]);
  const file = await dl.path(), pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  const before = await ev(p, CANON + 'canon(HL)');
  check(pack.highlights && pack.highlights.eras && Object.keys(pack.highlights.eras.pro.clips).length > 0, 'the export has no highlights');
  await p.evaluate(() => { const keep = localStorage.getItem('eli-look'); localStorage.clear(); localStorage.setItem('eli-career', JSON.stringify({ roster: [], matches: [] })); });
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(600);
  check(await ev(p, 'Object.keys(HL.eras.pro.clips).length') === 0, 'highlights survived the wipe');
  await p.locator('.mmList [data-mm="opt"]').click();
  const [ch] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-mmo="import"]').click()]);
  await ch.setFiles(file);
  await p.locator('[data-mmo="impgo"]').waitFor({ timeout: 5000 });
  const offer = await p.locator('#mmOpt').innerText();
  check(/highlights/.test(offer), 'the import offer does not mention the highlights');
  await p.locator('[data-mmo="impgo"]').click(); await p.waitForTimeout(300);
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(600);
  const after = await ev(p, CANON + 'canon(HL)');
  check(before === after, 'highlights changed after export and import');
  console.log('   export and import round trip: ' + (before === after ? 'identical' : 'DIFFERENT') + ' (' + (before.length / 1024).toFixed(0) + ' KB)');
  // an old save (no highlight keys) opens with empty reels
  const old = fs.readFileSync(path.join(FIX, 'v107-clover-career.json'), 'utf8');
  const o = await page(browser, port, { storage: { 'eli-career': old, 'eli-cm-tab': 'career' } });
  await openCareer(o.p, 'career');
  const ot = await o.p.evaluate(() => ({ panel: !!document.getElementById('hlPanel'), none: document.querySelectorAll('#hlPanel .hlNone').length, rows: document.querySelectorAll('#hlPanel .hlRow').length, cc: !!document.getElementById('ccPanel') }));
  check(ot.panel && ot.cc && ot.rows === 0 && ot.none >= 7, 'an old save does not open with empty reels: ' + JSON.stringify(ot));
  check(o.errs.length === 0, 'page errors with an old save: ' + o.errs.slice(0, 3).join(' | '));
  console.log('   old save (v107): ' + ot.none + ' empty categories, no rows');
  await o.ctx.close();
  // the highlights fixture (new storage shape) loads, shows its reels and replays
  for (const f of fs.readdirSync(FIXH).filter((x) => x.endsWith('.json'))) {
    const st = JSON.parse(fs.readFileSync(path.join(FIXH, f), 'utf8'));
    const fx = await page(browser, port, { storage: st });
    await openCareer(fx.p, 'career');
    const n = await fx.p.locator('#hlPanel .hlRow').count();
    check(n > 0, f + ': no highlights shown');
    const same = await ev(fx.p, CANON + "HL_PARTS.every(function (k) { var v = localStorage.getItem('eli-hl-' + k); return !v || canon(hlPart(k)) === canon(JSON.parse(v)); })");
    check(same, f + ': loading the fixture changed its highlights');
    if (n) { await fx.p.locator('#hlPanel [data-hl="play"]').first().click(); await fx.p.waitForTimeout(700); check(await ev(fx.p, '!!(play && play.replay && play.replay.hl)'), f + ': replay did not start'); }
    check(fx.errs.length === 0, f + ': page errors: ' + fx.errs.slice(0, 3).join(' | '));
    console.log('   ' + f + ': ' + n + ' rows, replays');
    await fx.ctx.close();
  }
  return file;
}

function measure() {
  const parse = (s) => { let m = s.match(/rgba?\(([^)]+)\)/); if (m) { const q = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [q[0], q[1], q[2], q.length > 3 ? q[3] : 1]; } m = s.match(/color\(srgb ([^)]+)\)/); if (m) { const q = m[1].split(/[ /]+/).filter(Boolean).map(Number); return [q[0] * 255, q[1] * 255, q[2] * 255, q.length > 3 ? q[3] : 1]; } return [0, 0, 0, 0]; };
  const over = (t, u) => { const a = t[3]; return [t[0] * a + u[0] * (1 - a), t[1] * a + u[1] * (1 - a), t[2] * a + u[2] * (1 - a), 1]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = (el) => { const st = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) { st.push(c); if (c[3] >= 1) break; } } let b = [255, 255, 255, 1]; for (let i = st.length - 1; i >= 0; i--) b = over(st[i], b); return b; };
  const out = [];
  document.querySelectorAll('#hlPanel *, #ccPanel *').forEach((el) => {
    const own = Array.prototype.some.call(el.childNodes, (n) => n.nodeType === 3 && n.textContent.trim());
    if (!own || !el.getClientRects().length || el.closest('[aria-hidden="true"], [hidden]')) return;
    const st = getComputedStyle(el); for (let e = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 1) return;
    const size = parseFloat(st.fontSize), bold = +st.fontWeight >= 700, large = size >= 24 || (bold && size >= 18.66);
    const bg = bgOf(el), fg = over(parse(st.color), bg);
    out.push([el.textContent.trim().slice(0, 40), +ratio(fg, bg).toFixed(2), large ? 3 : 4.5]);
  });
  return out;
}
async function contrast(browser, port, storage) {
  console.log('8. Contrast');
  for (const phone of [false, true]) {
    const { ctx, p, errs } = await page(browser, port, { phone, storage });
    await openCareer(p, 'career');
    let worst = null, n = 0;
    for (const lk of ['youth', 'college', 'pro']) for (const tab of ['youth', 'college', 'pro', 'best']) {
      await ev(p, "cmLookPref = '" + lk + "'; HLUI.tab = '" + tab + "'; HLUI.open = {}; renderCM(); 1");
      const res = await p.evaluate(measure); n += res.length;
      res.filter((x) => x[1] < x[2]).slice(0, 3).forEach((x) => check(false, (phone ? 'phone' : 'computer') + ' / ' + lk + ' look / ' + tab + ' tab: "' + x[0] + '" ' + x[1] + ':1 (needs ' + x[2] + ')'));
      res.forEach((x) => { if (!worst || x[1] / x[2] < worst[1] / worst[2]) worst = x.concat(lk + '/' + tab); });
    }
    if (phone) {
      const w = await p.evaluate(() => document.documentElement.scrollWidth);
      check(w <= 390, 'phone: the page is ' + w + ' px wide with highlights');
      const small = await p.evaluate(() => Array.prototype.filter.call(document.querySelectorAll('#hlPanel button, #ccPanel button'), (b) => b.offsetParent && b.getBoundingClientRect().height < 43.5).length);
      check(small === 0, 'phone: ' + small + ' highlight buttons are under 44 px tall');
    }
    check(errs.length === 0, 'page errors: ' + errs.slice(0, 3).join(' | '));
    console.log('   ' + (phone ? 'phone' : 'computer') + ': ' + n + ' texts in 12 look/tab pairs, lowest ' + worst[1] + ':1 ("' + worst[0] + '", ' + worst[3] + ')');
    await ctx.close();
  }
}

async function run() {
  const srv = await serve(GAME, 3981);
  const browser = await chromium.launch();
  try {
    const on = await sameResults(browser);
    await recording(on);
    await cloverOnly(on.p);
    await topFive(on.p);
    await replay(on.p, on.errs);
    const storage = await on.p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
    await corner(on.p);
    await saves(browser, 3981, on);
    await resultScreen(browser, 3981);
    await contrast(browser, 3981, storage);
    await on.ctx.close();
  } finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' problem(s) found' : '\nHighlights record, replay, save and load cleanly');
  process.exit(fails.length ? 1 : 0);
}
run().catch((e) => { console.error(e); process.exit(1); });
