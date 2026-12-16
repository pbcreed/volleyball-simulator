// Save repairs (audit R4): every repair an older save needs runs once in migrate(), when the save is loaded.
//  1. Each fixture loads with C.sv = 2 and its careers repaired (yr0, abilities, rivals, look, training hours, body).
//  2. Drawing the career screens never writes the save: opening Lily's and Bare's careers leaves it byte-for-byte unchanged.
//  3. Loading the repaired save again changes nothing (repairs are idempotent and saved at once).
//  4. An older save mid-tournament with rivals (v111-lily-mid-tournament-rivals.json) gets its player world once: the rivals
//     and her partner become world players with the same names, looks and head-to-head, and the event in progress
//     finishes on its old rules.
//  5. Every older career starts the world ranking at least as high as its old rank (as a share of the table).
//  6. A save that already has a player world (v112-lily-pro-world.json, a seeded pro career at 24) keeps it as saved.
//  7. The whole save stays small: under SAVE_MAX_KB after repair. The biggest test save is 129 KB and a played pro career at 40 measured
//     113 KB on Dec 8 (the world is 75 to 100 KB of it, and tests/world.js holds the world under 100 KB). The save also syncs to the claude.ai account, so growth
//     should be noticed here, in one place, instead of by a failed sync. Raise the limit only on purpose, in the pull request.
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 8792;
const SAVE_MAX_KB = 250;   // about twice the biggest test save today (see 7. above)
const GAME = path.join(__dirname, '..', 'game', 'index.html');
const FIX = path.join(__dirname, 'fixtures');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

async function ready(page) {
  await page.waitForFunction(() => document.readyState === 'complete' && window.RT, null, { timeout: 15000 });
  await page.waitForTimeout(500);
}

async function one(browser, fx) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const save = fs.readFileSync(path.join(FIX, fx), 'utf8');
  await ctx.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('eli-career', s); sessionStorage.setItem('seeded', '1'); } }, save);
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await ready(page);
  const st = await page.evaluate(() => {
    const S = JSON.parse(localStorage.getItem('eli-career')), c = S.cm, e = S.ec;
    return {
      sv: S.sv,
      cm: c ? { yr0: !!c.yr0, ab: !!c.ab, prog: !!c.prog, pfix: c.pfix === 1, rivals: c.retired || Array.isArray(c.rivals), lk: ['youth', 'college', 'pro'].indexOf(c.lk) >= 0, tr: c.retired || !!c.tr, bd: c.retired || !!(c.bd && c.bd.h), world: c.retired || !!(c.world && c.world.P.length > 100) } : null,
      ec: e ? JSON.stringify(e) : null,
    };
  });
  check(st.sv === 2, fx + ': saved with save version 2 after loading');
  if (st.cm) check(Object.keys(st.cm).every((k) => st.cm[k]), fx + ": Lily's career repaired on load " + JSON.stringify(st.cm));
  // Bare's rec career is retired (Eli, 2026-12-09): a save that has one keeps it exactly as it was, for when Bare is rebuilt
  const ec0 = JSON.parse(save).ec;
  if (ec0) check(st.ec === JSON.stringify(ec0), fx + ": Bare's retired career is kept exactly as saved");
  // the whole save stays small (7.); on failure the biggest parts are named so the cause is easy to find
  const sz = await page.evaluate(() => { const t = localStorage.getItem('eli-career'), S = JSON.parse(t), parts = []; ['cm', 'ec'].forEach((k) => { if (S[k]) Object.keys(S[k]).forEach((f) => parts.push([k + '.' + f, JSON.stringify(S[k][f]).length])); }); parts.sort((a, b) => b[1] - a[1]); return { len: t.length, top: parts.slice(0, 3).map((x) => x[0] + ' ' + (x[1] / 1024).toFixed(1) + ' KB').join(', ') }; });
  check(sz.len < SAVE_MAX_KB * 1024, fx + ': the whole save is ' + (sz.len / 1024).toFixed(1) + ' KB (under ' + SAVE_MAX_KB + ' KB; biggest parts: ' + sz.top + ')');
  // drawing screens must not write the save
  const before = await page.evaluate(() => localStorage.getItem('eli-career'));
  await page.evaluate(() => {
    window.__writes = 0; const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === 'eli-career') window.__writes++; return set.call(this, k, v); };
    for (let i = 0; i < 3; i++) { if (window.RT.ev('C.cm')) window.RT.ev('renderCM()'); }
  });
  const w = await page.evaluate(() => window.__writes), after = await page.evaluate(() => localStorage.getItem('eli-career'));
  check(w === 0 && before === after, fx + ': drawing the career screens wrote nothing (' + w + ' writes)');
  // a second load of the repaired save changes nothing
  await page.reload({ waitUntil: 'load' }); await ready(page);
  const again = await page.evaluate(() => localStorage.getItem('eli-career'));
  const strip = (t) => { const o = JSON.parse(t); delete o.savedAt; return JSON.stringify(o); };
  check(strip(again) === strip(after), fx + ': loading the repaired save again changes nothing');
  const rk = await page.evaluate(() => window.RT.ev('(function () { var c = C.cm; if (!c || c.retired || !c.world) return null; var m = cmMe(c); return { rk: m.rk, n: m.n, f: cmRankF(c), max: c.stage === "pro" ? 80 : 250, lbl: cmRankLbl() }; })()'));
  const had = (JSON.parse(save).cm || {}).world;   // a save made after the world existed keeps its own world
  if (rk && !had) check(rk.rk / rk.n <= rk.f / rk.max + 2 / rk.n, fx + ': the world ranking starts her at ' + rk.lbl + ' of ' + rk.n + ' (old rank #' + rk.f + ' of ' + rk.max + ')');
  if (had) {
    const now = await page.evaluate(() => window.RT.ev('(function () { var W = C.cm.world; return { seed: W.seed, y: W.y, n: W.P.length, rk: !!W.rk, at: cmRankLbl() }; })()'));
    check(now.seed === had.seed && now.y === had.y && now.n === had.P.length && now.rk, fx + ': her saved world and ranking load as saved (' + now.n + ' players, season ' + now.y + ', ' + now.at + ')');
  }
  if (fx === 'v111-lily-mid-tournament-rivals.json') {
    const o = JSON.parse(save).cm, n = JSON.parse(again).cm;
    const W = await page.evaluate(() => window.RT.ev(`(function () { var c = C.cm, W = c.world, by = function (id) { return wdById(W, id); };
      return { life: c.rivals.filter(function (r) { return r.k === 'life'; }).length, earned: c.rivals.filter(function (r) { return r.k === 'earn' && r.pb === undefined && r.stage === undefined; }).length,
        riv: c.rivals.filter(function (r) { return r.k !== 'life'; }).map(function (r) { var v = rvView(c, r), a = by(v.pa), b = by(v.pb); return { a: v.a, b: v.b, w: r.w, l: r.l, na: a && a.n, nb: b && b.n, la: JSON.stringify(v.la), lb: JSON.stringify(v.lb), copies: r.a !== undefined || r.b !== undefined || r.la !== undefined || r.lb !== undefined, paired: !!(a && b && a.m === b.i) }; }),
        partner: c.partner && by(c.partner.wid) ? { n: by(c.partner.wid).n, m: by(c.partner.wid).m, name: c.partner.name } : null, ev: c.ev ? { wd: !!c.ev.wd, done: c.ev.done } : null }; })()`));
    check(W.riv.length === o.rivals.length && W.riv.every((r, i) => r.na === o.rivals[i].a && r.nb === o.rivals[i].b && r.a === o.rivals[i].a && r.b === o.rivals[i].b && r.la === JSON.stringify(o.rivals[i].la) && r.lb === JSON.stringify(o.rivals[i].lb) && !r.copies && r.paired && r.w === o.rivals[i].w && r.l === o.rivals[i].l), fx + ': ' + W.riv.length + ' rivals are world players with the same names, looks and head-to-head, and the career keeps no copy ' + W.riv.map((r) => r.a + '/' + r.b + ' ' + r.w + '-' + r.l).join(', '));
    check(W.life === 1 && W.earned === o.rivals.length, fx + ': the old pairs carry over as earned rivalries (a rival is a person now, docs/rivals.md Stage 3), and the lifelong rival is named');
    check(W.partner && W.partner.n === o.partner.name && W.partner.m === 'L', fx + ': her partner ' + o.partner.name + ' is a world player paired with Lily');
    check(W.ev && !W.ev.wd && !W.ev.done && n.ev.log.length === o.ev.log.length, fx + ': the event in progress (' + o.ev.name + ', ' + o.ev.log.length + ' matches played) keeps its old rules');
    const fin = await page.evaluate(() => window.RT.ev('(function () { var g = 0; while (C.cm.ev && !C.cm.ev.done && g++ < 10) cmPlay(false); return { done: C.cm.ev && C.cm.ev.done, fin: C.cm.ev && C.cm.ev.finish, log: C.cm.ev && C.cm.ev.log.length }; })()'));
    check(fin.done && fin.fin, fx + ': it finishes on the old rules: ' + fin.fin + ' after ' + fin.log + ' matches');
  }
  if (fx === 'v110-save-version.json') {
    // the real tour (decision C2): a pro event from an older save still finishes on its old rules; a new Futures event plays its draw
    const T = await page.evaluate(() => window.RT.ev(`(function () { var c = C.cm, W = c.world, g = 0;
      c.ev = { w: c.week, name: 'Pro Tour: Austin', kind: 'tourney', tier: 'pro', fmt: 'double', rounds: evRounds('double', 5), base: 64, ri: 0, pw: 0, pl: 0, log: [], done: false };
      cmWorldEnter(c, c.ev); while (c.ev && !c.ev.done && g++ < 12) cmPlay(false);
      var old = { done: c.ev.done, fin: c.ev.finish, td: !!c.ev.td };
      c.ev = null; c.week = 12; c.money = 0; delete c.evDone[c.year + '-12']; delete c.evDone[c.year + '-11']; delete c.evDone[c.year + '-10']; c.pending = null;
      var N = cmEventNow(); if (!N || !N.q) return { old: old, n: N && N.name, need: N && cmNeedTxt(N) };
      c.ev = Object.assign({}, N, { ri: 0, pw: 0, pl: 0, log: [], done: false }); delete c.ev.q; cmWorldEnter(c, c.ev);
      var E = c.ev, D = JSON.stringify(E.td), seen = []; g = 0;
      while (c.ev && !c.ev.done && g++ < 12) { seen.push(evRd(c.ev)); cmPlay(false); }
      var R1 = JSON.stringify(wdTourWalk(JSON.parse(D), E.tw, true).fin), R2 = JSON.stringify(wdTourWalk(JSON.parse(D), E.tw, true).fin);
      var ids = E.td.dir.concat(E.td.q).filter(function (id) { return id !== 'L'; }), wk = wdWk(c.year, 12);
      var rec = ids.every(function (id) { return id.split('-').every(function (pid) { var p = wdById(W, +pid); return p && p.res.some(function (x) { return wdDec(x).wk === wk; }); }); });
      return { old: old, n: N.name, tier: N.tier, fin: E.finish, rounds: seen, teams: ids.length + 1, same: R1 === R2, rec: rec, done: !!W.done[E.wd.k], lily: W.L.res.some(function (x) { return wdDec(x).wk === wk && wdDec(x).tier === 'futures'; }) }; })()`));
    check(T.old.done && T.old.fin && !T.old.td, fx + ': an old-style pro event finishes on its old rules (' + T.old.fin + ')');
    check(T.tier === 'futures' && T.fin, fx + ': ' + T.n + ' plays its draw: ' + (T.rounds || []).join(', ') + ' -> ' + T.fin + (T.need ? ' (' + T.need + ')' : ''));
    check(T.same && T.rec && T.done && T.lily, fx + ': walking the same draw gives the same event, and all ' + T.teams + ' teams, Lily included, got their finish');
  }
  check(!errs.length, fx + ': no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}

(async () => {
  const srv = await serve(GAME, PORT);
  const browser = await chromium.launch();
  try { for (const fx of fs.readdirSync(FIX).filter((f) => f.endsWith('.json')).sort()) await one(browser, fx); }
  finally { await browser.close(); srv.close(); }
  console.log(fails.length ? '\n' + fails.length + ' problem(s)' : '\nSave repair checks passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
