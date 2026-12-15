// Key Rallies K3: the first playable slice. A watched Simulator doubles match, "Take rally", her decisions on the
// overhead court (techniques, aims, dragging her spot inside the reachable area), Commit, Hand back, then the normal
// playback and the end of the match. Computer and phone layouts, no page errors.
// Dec 7 (choice 1C, 2A, 2B): after each Commit the match view plays up to the next decision; on the computer the
// decision is drawn on the match view itself (#krOver), on the phone on the overhead court; a result line follows each step.
// KR_SHOTS=<dir> saves screenshots of each decision for a person to look at.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { instrument } = require('./lib-career');

const game = 'http://127.0.0.1:3994/index.html';
const html = fs.readFileSync(path.join(__dirname, '..', 'game', 'index.html'), 'utf8');
const instrumented = instrument(html, `
  // 7B: her partner hears her call at the top chance (KR_PCALL.hi) instead of one from Communication and volleyball IQ,
  // so the call comes up in every run (which rallies are taken depends on the machine's speed; at the usual chance a
  // slow run could miss it). Only how often the call comes changes; what it does is still checked.
  KR_PCALL.lo = KR_PCALL.hi;
  var krReadMoment0 = krReadMoment;
  krReadMoment = function (R, K, t0, t1, motion) { var rd = function () { return (R.tags || []).filter(function (g) { return g.stamp === 'read'; }); }, n0 = rd().length; krReadMoment0(R, K, t0, t1, motion); var rt = rd(); if (rt.length > n0) { window.krTest.rm++; var tg = rt[rt.length - 1], c = R.cues.filter(function (q) { return q.t > t0 && q.t <= t1 && Math.abs(q.t - tg.t0) < 1e-9; }); if (!c.length) window.krTest.rmBad++; } };   // only a read stamp counts (#212's "Switched!" line is a tag too)
  window.krTest = {
    choice: function () { return play && play.kr && play.kr.d ? krChoice(play.kr.d, play.kr.sel) : null; },
    seeded: function (seed) { return function () { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; }; },
    seedScene: function (seed) { rnd = this.seeded(seed); },
    live: function () { return play; },
    state: function () {
      var K = play && play.kr, d = K && K.d;
      return { kr: !!K, clip: !!(play && play.tlr && play.tlr.step), req: !!(play && play.krReq), can: krCan(), held: krHeld(), to: toLeft(), ri: play ? play.ri : -1, n: play ? play.M.rallies.length : 0, res: play ? play.M.res : null, done: !!(play && play.done),
        d: d ? { kind: d.kind, n: d.n, options: d.options.map(function (o) { return o.id; }), area: d.area ? d.area.kind : null, aims: d.aims ? (Array.isArray(d.aims) ? 'list' : Object.keys(d.aims)) : null,
          role: d.info && d.info.role, sel: JSON.parse(JSON.stringify(K.sel)), committed: K.n, age: performance.now() - (K.at || 0) } : null };
    },
    // the marker is inside the reachable area, and the area is on her side of the net
    spotOk: function () { var K = play.kr, d = K.d; return !K.sel.spot || krInArea(d.area, K.sel.spot); },
    // a canvas point (CSS pixels from the court's top-left) for a spot in a team's own frame
    toScreen: function (side, u, v) {
      var K = play.kr, q = spP(K.cs[side], u, v);
      if (KRV.mv) { var o = $('krOver'), ro = o.getBoundingClientRect(), pp = KRV.mv.P(q.x, q.y); return { x: ro.left + pp[0] / o.width * ro.width, y: ro.top + pp[1] / o.height * ro.height }; }   // the match view (computer)
      var c = $('krCourt'), r = c.getBoundingClientRect();
      return { x: r.left + (c.width / 2 + q.x * KRV.s) / c.width * r.width, y: r.top + (c.height / 2 - q.y * KRV.s) / c.height * r.height };
    },
    // choice 1C (Eli, Dec 7): where the decision is drawn, and the match view's mapping taken back from the screen
    where: function () {
      var V = KRV.mv, o = $('krOver'), c = $('court'), ro = o.getBoundingClientRect(), rc = c.getBoundingClientRect(), err = 0;
      if (V) for (var x = -7.5; x <= 7.5; x += 2.5) for (var y = -3.5; y <= 3.5; y += 1.75) { var pp = V.P(x, y), q = V.inv(pp[0], pp[1]); err = Math.max(err, Math.abs(q.x - x), Math.abs(q.y - y)); }
      return { over: !o.hidden && ro.width > 0, top: $('krCourt').getBoundingClientRect().width > 0, onCourt: krOnCourt(), err: err,
        fit: Math.max(Math.abs(ro.left - rc.left - c.clientLeft), Math.abs(ro.top - rc.top - c.clientTop), Math.abs(ro.width - c.clientWidth), Math.abs(ro.height - c.clientHeight)) };
    },
    // the court keeps its size however often it is refitted (Eli, Dec 9: the overlay was counted as taking room, so every
    // refit during a key rally shrank the court further, down to a small box in a dark screen)
    refit: function () { var c = $('court'), w0 = c.getBoundingClientRect().width; for (var i = 0; i < 4; i++) stFit(); return { w0: w0, w: c.getBoundingClientRect().width, vw: innerWidth }; },
    aimOf: function (id) { var A = play.kr.d.aims[id]; return { u: A.u, v: A.v, r: A.r }; },
    // nothing on the decision tells the screen what the AI would choose
    // What if (Eli, Dec 8): the pool, the ghost and her read as ranges; an unmoved defender stays where she stands (6A)
    ghostKey: function () { var K = play.kr, P = K.pv; return { key: P && P.key, on: !!P && P.key === krPvKey(K, K.d) }; },
    readPct: function () { return /%|~\d/.test($('krRead').textContent); },
    what: function () { var K = play.kr, P = K.pv, pool = krPool(); return { left: pool.left, max: pool.max, ghost: !!(P && P.tl && P.tl.acts.length), cl: P ? P.cl : null, top: P && P.top, ok: P ? P.ok : null, rows: document.querySelectorAll('#krWhat .krRg').length, btn: $('krWhatBtn').textContent, off: $('krWhatBtn').disabled }; },
    // Eli, Dec 11 (8D): the take-back; (6C): the read moments the steps marked; (11B): which rallies are big
    undo: function () { return { shown: !$('krUndo').hidden !== !$('krUndo2').hidden, both: !$('krUndo').hidden && !$('krUndo2').hidden, left: krUndoLeft(), log: play.kr ? play.kr.drv.kr.log.length : null }; },
    rm: 0, rmBad: 0, pause: function (on) { setPause(on); },
    big: function () { var at = { a: 'attack' }; return [kcBig({ ev: [at], sp: -1, mp: false }), kcBig({ ev: [], sp: 0, mp: false }), kcBig({ ev: [], sp: -1, mp: true }), kcBig({ ev: [at, at, at], sp: -1 }), kcBig({ ev: [{ a: 'dig', great: true }], sp: -1 }), kcBig({ ev: [], sp: -1, krr: 1 })]; },
    stays: function () {
      var K = play.kr, d = K.d; if (!krStays(d) || K.sel.spot) return null;
      var p = spLoc(K.cs[0], krPos(d, d.now.t)[0][K.ci]), b = krBase(d), ch = krChoice(d, K.sel);
      return !!ch.spot && Math.hypot(b.u - p.u, b.v - p.v) < 1e-6 && Math.hypot(ch.spot.u - p.u, ch.spot.v - p.v) < 1e-6;
    },
    noLeak: function () { var t = $('krPanel').textContent; return !/recommend|\bbest\b|suggest/i.test(t) && !/\bAI\b/.test(t); },
    key: function (k) { var r = play.M.rallies[k]; return r ? { kr: r.kr, ev: r.ev.length, tl: !!r.tl } : null; },
    // Key Rallies K3R: the replay of a decided key rally
    replay: function () { var R = play && play.tlr; return R && !R.step ? { t: R.t, t0: R.t0, lead: R.lead, end: R.end, ri: play.ri } : null; },
    // K7: what the replay plans from the recording: slow motion on each of her touches, a tag for each of her picks
    k7: function () {
      var R = play.tlr, me = play.krCi || 0, her = R.tl.acts.filter(function (a) { return a.s === 0 && a.i === me && a.a !== 'block jump'; });
      var slowHer = her.filter(function (a) { return a.a === 'set' || a.a === 'serve'; }).filter(function (a) { return R.slow.some(function (w) { return a.t > w.t0 && a.t < w.t1 && w.k !== FX.slowCall; }); }).length;
      var gaps = [kcGap({ x: 8.04, y: 1 }), kcGap({ x: -3, y: -4.1 }), kcGap({ x: 7.97, y: 0 })];
      return { her: her.length, slowHer: slowHer, tags: R.tags.filter(function (g) { return !g.turn && !g.stamp; }).length, stamps: R.tags.filter(function (g) { return g.stamp === 'read'; }).length, cheers: R.tags.filter(function (g) { return g.stamp === 'cheer' && !g.ping; }).length, picks: play.krLast === play.ri && play.krHist ? play.krHist.length : 0,
        labels: R.tags.every(function (g) { return typeof g.txt === 'string' && g.txt.length > 0 && g.t1 > g.t0; }), turns: R.tags.filter(function (g) { return g.turn; }).length,
        gapOk: gaps[0].base && Math.abs(gaps[0].gap - 0.04) < 1e-9 && !gaps[1].base && Math.abs(gaps[1].gap - 0.1) < 1e-9 && Math.abs(gaps[2].gap + 0.03) < 1e-9 };
    },
    // how far anyone is from the recording as drawn (tlrSpots: teammates parted, tests/key-rally-motion.js), after the lead-in, in arena units; a court is 276 long
    replayDev: function () {
      var R = play && play.tlr, m = 0; if (!R || R.t < R.t0 + R.lead) return 0;
      arena.sides.forEach(function (sd, s) { sd.forEach(function (pl, i) { var q = tlrPt(R.tl, tlrSpots(R.tl, Math.max(R.t, R.a0 - TLR.toss))[s][i]); m = Math.max(m, Math.abs(q.x - pl.x), Math.abs(q.d - pl.d) * 138); }); });
      return m;
    },
    // plays the current replay twice from the same start on a fixed 60 fps clock and returns both frame traces' summary
    replayTwice: function () {
      var R = play.tlr, r = R.r, k = play.ri, keepNow = performance.now, keepRaf = window.requestAnimationFrame, id = ++loopId, fake0 = keepNow.call(performance), fake = fake0;
      var prim = function (o) { var c = {}; for (var key in o) { var v = o[key]; if (v === null || (typeof v !== 'object' && typeof v !== 'function')) c[key] = v; } return c; };
      var snap = arena.sides.map(function (sd) { return sd.map(prim); }), clock0 = arena.clock, big0 = [LEGEND.heroT, arena.shakeBig, arena.shake];   // the fake clock restarts, so the big-moment stamps it set must go back too
      var result = function () { return JSON.stringify([play.M.res, play.M.sets, play.M.rallies.map(function (q) { return [q.ev, q.win, q.score, q.kr]; })]); }, res0 = result();
      var restore = function () {
        arena.sides.forEach(function (sd, s) { sd.forEach(function (pl, i) { var now = prim(pl); for (var key in now) if (!(key in snap[s][i])) delete pl[key]; Object.assign(pl, snap[s][i]); pl.apr = null; pl.ritual = null; }); });
        arena.clock = clock0; LEGEND.heroT = big0[0]; arena.shakeBig = big0[1]; arena.shake = big0[2]; play.ri = k; play.segs = null; play.tlr = null; play.wait = 0; play.keyContact = null; play.keyAction = null; arena.hitstop = 0; arena.ball = null; lastTs = 0;
      };
      performance.now = function () { return fake; }; window.requestAnimationFrame = function () { return 0; };
      var runs = [], dev = 0, beats = 0, moved = 0, camZ = 0;
      try {
        for (var run = 0; run < 2; run++) {
          restore(); fake = fake0; tlrStart(r);
          var tr = [], guard = 0, last = null;
          while (play.tlr && guard++ < 4000) {
            fake += 1000 / 60; tick(fake, id);
            var T = play.tlr; if (!T) break;
            tr.push([T.t, arena.ball && [arena.ball.x, arena.ball.d, arena.ball.z], T.cam && [T.cam.x, T.cam.d, T.cam.z], arena.sides.map(function (sd) { return sd.map(function (pl) { return [pl.x, pl.d, pl.jh || 0, pl.pose]; }); }), play.keyContact ? play.keyContact.text : null]);
            if (run === 0) {
              if (play.keyContact && play.keyContact.text !== last) { beats++; last = play.keyContact.text; }
              camZ = Math.max(camZ, arena.camZ || 0);
              if (arena.ball && tr.length > 1 && tr[tr.length - 2][1]) moved = Math.max(moved, Math.abs(arena.ball.x - tr[tr.length - 2][1][0]));
              if (T.t >= T.t0 + T.lead) arena.sides.forEach(function (sd, s) { sd.forEach(function (pl, i) { var q = tlrPt(T.tl, tlrSpots(T.tl, Math.max(T.t, T.a0 - TLR.toss))[s][i]); dev = Math.max(dev, Math.abs(q.x - pl.x), Math.abs(q.d - pl.d) * 138); }); });
            }
          }
          runs.push(JSON.stringify(tr));
        }
      } finally { performance.now = keepNow; window.requestAnimationFrame = keepRaf; lastTs = 0; requestAnimationFrame(function (ts) { tick(ts, id); }); }
      var A0 = JSON.parse(runs[0]), A1 = JSON.parse(runs[1]), fd = -1;
      for (var z = 0; z < Math.max(A0.length, A1.length) && fd < 0; z++) if (JSON.stringify(A0[z]) !== JSON.stringify(A1[z])) fd = z;
      return { firstDiff: fd < 0 ? null : { frame: fd, a: A0[fd], b: A1[fd] }, frames: A0.length, same: runs[0] === runs[1], dev: dev, beats: beats, moved: moved, sameResult: res0 === result(), played: play.ri === k + 1, end: !play.tlr, camZ: camZ };
    },
    stale: function () { return play.M.rallies.filter(function (r) { return r.kr != null; }).length; },
    // what the court's key lists, and whether the block and the contact point are drawn
    coverZone: function () { return krCoverZone(play.kr.d); },
    legend: function () { return Array.prototype.map.call(document.querySelectorAll('#krKey span'), function (e) { return e.textContent; }); },
    drawn: function () { var d = play.kr.d, f = d.info || {}, sp = play.kr.sel.spot, c = d.kind === 'defend' ? (f.role === 'block' ? play.kr.sel.tech : f.call) : null; return { shades: krShades(d).length, contact: !!krContact(d), call: c, over: !!f.over, away: f.role === 'block' && !!sp && sp.u > 1.2, cover: Object.keys(krCover(d)).length, conesOff: krConesOff(d), zone: !!krCoverZone(d) }; },
    // the coverage view uses the rally's own tables: with her at the AI's spot, each shot meets exactly BLK and DIG for the call
    coverOk: function () {
      var d = play.kr.d, f = d.info || {}, c = f.role === 'block' ? play.kr.sel.tech : f.call; if (!c || !d.cover) return true;
      var v = d.cover(c, null), z = CALLSET[c];
      return Object.keys(v).length === Object.keys(d.see.shots).length && Object.keys(v).every(function (t) { return v[t].b === BLK[z[0]][t] && v[t].d === DIG[z[1]][t]; });
    }
  };
`);

// every: Options > Key rallies set to "Take rally, every touch" (Eli, Dec 10: by default Lily picks her own receive spot and
// set, and seeing the block move is no pause)
async function open(browser, options) {
  const { every, ...rest } = options || {};
  const context = await browser.newContext({ reducedMotion: 'reduce', ...rest });
  if (every) await context.addInitScript(() => { try { localStorage.setItem('eli-kr', 'all'); } catch (e) {} });
  await context.route(game, (route) => route.fulfill({ contentType: 'text/html', body: instrumented }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(game);
  return { context, page, errors };
}

const shots = process.env.KR_SHOTS;
const state = (page) => page.evaluate(() => window.krTest.state());
const seen = new Set();
let undone = null, owns = 0, odds = 0, cores = 0;   // 8D: the one take-back of the match was tried; 4B and 5B: her own numbers showed
let clips = 0, lines = 0, covers = 0, whats = 0, poolOut = 0, stays = 0, defs = 0, ghostFollows = 0, k7tags = 0, k7turns = 0, k7stamps = 0, backups = 0, calls = 0;   // key rally steps, their result lines and what-ifs, per layout
// waits for the match to reach a state
async function until(page, fn, arg, timeout) {
  const t0 = Date.now();
  for (;;) {
    if (await page.evaluate(fn, arg)) return;
    if (Date.now() - t0 > timeout) throw new Error('timed out waiting for ' + fn);
    await page.waitForTimeout(80);
  }
}

async function tap(page, pt, touch) {
  if (touch) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
}

// one decision: pick a technique, an aim or a spot as the screen allows, check the marker stays reachable, then Commit
async function decide(page, touch, label, step) {
  const t0 = Date.now();
  const s = await state(page);
  assert(s.d, 'a decision is on screen');
  const w = await page.evaluate(() => window.krTest.where());
  if (w.onCourt) {
    assert(w.over && !w.top, 'on the computer the decision is drawn on the match view, with no overhead court');
    assert(w.fit < 1.5, `the overlay sits exactly on the match view (off by ${w.fit} px)`);
    assert(w.err < 1e-6, `a point on the sand maps back from the screen (off by ${w.err} m)`);
    const rf = await page.evaluate(() => window.krTest.refit());
    assert(Math.abs(rf.w - rf.w0) < 1, `the court keeps its size when refitted during a key rally (${rf.w0} -> ${rf.w} px)`);
    await page.locator('#court').scrollIntoViewIfNeeded();
  } else {
    assert(!w.over && w.top, 'on the phone the decision is drawn on the overhead court');
    await page.locator('#krCourt').scrollIntoViewIfNeeded();
  }
  seen.add(s.d.kind);
  if (s.d.kind === 'attack' && Array.isArray(s.d.aims)) {   // Eli, Dec 8: the bar covered shot areas when hitting on a shorter screen
    const hid = await page.evaluate(() => {
      var K = window.krTest.live().kr, d = K.d, out = [];
      Object.keys(d.aims).forEach(function (id) { var A = d.aims[id]; [[0, 0], [A.r, 0], [-A.r, 0], [0, A.r], [0, -A.r]].forEach(function (o) {
        var p = window.krTest.toScreen(1, A.u + o[0], A.v + o[1]), el = document.elementFromPoint(p.x, p.y);
        if (!el || ['krOver', 'court', 'krCourt'].indexOf(el.id) < 0) out.push(id + ' under ' + (el ? el.id || el.className : 'the screen edge')); }); });
      return out;
    });
    assert.deepEqual(hid, [], 'every shot area is on screen, clear of the bar and the score');
  }
  assert(await page.locator('#krPanel').isVisible(), 'the key rally panel is visible');
  assert(await page.evaluate(() => window.krTest.noLeak()), 'the panel shows no recommendation');
  {   // Eli, Dec 15 (3B, core first): seam, Call it, the block switch, Hesitate and the backup open with More
    const more = page.locator('#krTrail');
    assert.equal(await more.getAttribute('aria-pressed'), 'false', 'a decision opens with More off');
    assert.equal(await page.locator('#krPanel [data-krs], #krPanel [data-krc], #krPanel [data-krb], #krPanel [data-krh], #krPanel [data-kra]').count(), 0, 'with More off the panel shows only the core: no seam, Call it, block switch, Hesitate or backup');
    assert(!/Full swing/.test(await page.locator('#krSum').textContent()), 'with More off the summary has no full-swing number');
    await more.click(); cores++;
  }
  assert(!(await page.evaluate(() => window.krTest.readPct())), 'More shows no read shares or passing numbers: those are What if\'s (Eli, Dec 8 playtest)');
  const commit = page.locator('#krCommit');
  if (s.d.options.length > 1) {
    assert(await commit.isDisabled(), 'Commit waits for a technique when there is a choice');
    await page.locator('#krOpts [data-krt]').nth(step % s.d.options.length).click();
  }
  // Eli, Dec 10 (7, 8B): by default she is never asked for her receive spot, her set or the moving block; her attack has a backup
  const every = await page.evaluate(() => localStorage.getItem('eli-kr') === 'all');
  if (!every) assert(!['receive', 'set', 'adjust'].includes(s.d.kind), `by default Lily picks her own receive spot and set, and the moving block is no pause (asked: ${s.d.kind})`);
  const alt = page.locator('#krAims [data-kra]');
  assert.equal(await alt.count(), s.d.kind === 'attack' && !every ? 1 : 0, 'the backup button shows on her attack by default, and nowhere else');
  if (await alt.count()) {
    assert(/her call/.test(await alt.textContent()), 'with no backup picked, the moving block is her call');
    await alt.click(); assert(/stay/.test(await alt.textContent()), 'a press: stay with this shot');
    if (step % 2) { await alt.click(); assert(!/stay|her call/.test(await alt.textContent()), 'another press names a backup shot'); assert((await state(page)).d.sel.alt !== (await state(page)).d.sel.tech, 'the backup is another shot than the one picked'); }
    backups++;
  }
  if (s.d.kind === 'serve') {
    await page.locator('#krAims [data-krr]').first().click();
    await page.locator('#krAims [data-krz]').nth(step % 5).click();
  }
  if (s.d.kind === 'call') {   // 7B: her call of the open shot for her partner: a shot or No call, never an aim
    calls++;
    const c7 = await page.evaluate(() => ({ no: [...document.querySelectorAll('#krOpts [data-krt]')].some((b) => /No call/.test(b.textContent)), chip: /is listening/.test(document.querySelector('#krPanel').textContent), title: document.querySelector('#krTitle').textContent }));
    assert(c7.no && c7.chip && /^Call the open shot/.test(c7.title), 'her partner\'s attack: the panel asks her to call the open shot, with No call offered (' + JSON.stringify(c7) + ')');
    const id7 = s.d.options.map((o) => o.id || o).filter((id) => id !== 'no')[0], A7 = await page.evaluate((id) => window.krTest.aimOf(id), id7);
    await tap(page, await page.evaluate((a) => window.krTest.toScreen(1, a.u, a.v), A7), touch);
    const s7 = (await state(page)).d.sel;
    assert(s7.tech && s7.tech !== 'no' && !s7.aim, 'a tap on a shot area calls that shot and sets no aim (' + JSON.stringify(s7) + ')');
  } else if (Array.isArray(s.d.aims) && s.d.aims.length) {
    const sel = (await state(page)).d.sel.tech;
    const A = await page.evaluate((id) => window.krTest.aimOf(id), sel);
    // aim beyond the area's edge (toward the net): the aim stays inside the area
    const pt = await page.evaluate((a) => window.krTest.toScreen(1, a.u - a.r * 1.8, a.v), A);
    await tap(page, pt, touch);
    const aim = (await state(page)).d.sel.aim;
    assert(aim, 'a tap on the opponents\' court sets the aim');
    assert(Math.hypot(aim.u - A.u, aim.v - A.v) <= A.r + 0.02, 'the aim is clamped into the shot\'s area');
  }
  if (s.d.area) {
    const st = await page.evaluate(() => window.krTest.stays());
    if (s.d.role === 'defend') defs++;
    if (st !== null) { assert(st, 'a defender\'s marker starts where she stands, and Commit without moving it keeps her there'); stays++; }
    // tap far away (the far corner of her court), then drag: the marker is clamped into what she can reach
    const far = await page.evaluate(() => window.krTest.toScreen(0, 9.2, -4.3));
    await tap(page, far, touch);
    assert(await page.evaluate(() => window.krTest.spotOk()), 'her spot stays inside the reachable area');
    if (!touch) {
      const a = await page.evaluate(() => window.krTest.toScreen(0, 4, 0));
      const b = await page.evaluate(() => window.krTest.toScreen(0, 1, 3));
      await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 5 }); await page.mouse.up();
      assert(await page.evaluate(() => window.krTest.spotOk()), 'a dragged spot stays inside the reachable area');
    }
  }
  // the key explains what's drawn; the block's hands, the coverage dots and the hit's contact point show when a call is in play
  const legend = await page.evaluate(() => window.krTest.legend());
  if (s.d.area || s.d.aims || s.d.kind === 'defend') assert(legend.length > 0, 'the court has a key for what is drawn');   // K6 (4A): a set draws nothing extra, so no key
  if (s.d.area) {   // Eli, Dec 7: once she picks a defense spot, what she covers from it replaces where she can reach
    const cz = await page.evaluate(() => { const z = window.krTest.coverZone(); if (!z) return null; const q = z.ds[1].q, sg = Math.sign(q.x); return { n: z.ds.length, near: z.slack(q.x, q.y), far: Math.min(z.slack(sg * 7.9, 3.9), z.slack(sg * 7.9, -3.9), z.slack(sg * 0.3, 3.9), z.slack(sg * 0.3, -3.9)) }; });
    if (cz) assert(legend.includes('Coverage') && !legend.includes('You can reach') && legend.includes('Your spot') && cz.n === 2 && cz.near > cz.far, `the key names the coverage and her spot, and the sand is better covered at her partner's spot than in a corner (${cz.near.toFixed(2)} s vs ${cz.far.toFixed(2)} s)`);
    else assert(legend.includes('You can reach') && legend.includes('Your spot'), 'the key names the reachable area and her spot');
    if (cz) covers++;
  }
  const dr = await page.evaluate(() => window.krTest.drawn());
  if (s.d.kind === 'defend' && s.d.role === 'defend') {   // 9B: Call it, on the defender's panel
    const c9 = await page.evaluate(() => {
      const b = document.querySelector('#krPanel [data-krc]'); if (!b) return null;
      const o = { text: b.textContent, off: b.disabled }; if (b.disabled) return o;
      b.click(); const b2 = document.querySelector('#krPanel [data-krc]'); o.on = b2.getAttribute('aria-pressed') === 'true'; o.pick = window.krTest.choice ? window.krTest.choice() : null; o.sum = document.getElementById('krPanel').textContent.includes('call: ');
      b2.click(); o.back = document.querySelector('#krPanel [data-krc]').getAttribute('aria-pressed') === 'false'; return o;
    });
    assert(c9 && /^Call it/.test(c9.text), 'a defender\'s panel offers Call it');
    if (c9 && !c9.off) assert(c9.on && c9.back && c9.sum && c9.pick && typeof c9.pick.callIt === 'string', 'Call it switches on and off, the summary names the call, and her choice carries the shot she called');
  }
  if (s.d.kind === 'defend') {
    assert(dr.contact && legend.includes('Contact'), 'their hitter\'s contact point is drawn when she defends');
    if (dr.call && dr.call !== 'pull') assert(dr.shades === 1 && legend.includes(dr.away ? 'No block' : 'Block'), 'the block call\'s hands are drawn (none when she blocks from away from the net)');
    if (dr.call === 'pull') assert(dr.shades === 0 && legend.includes('No block'), 'a pull draws no block');
    if (dr.conesOff) assert(dr.zone && !['Covered', 'Partly covered', 'Open'].some((k) => legend.includes(k)), 'a picked block keeps only the blocked shot cones and shows the defender\'s coverage');
    else if (dr.call) {
      assert(dr.cover > 0 && ['Blocked', 'Covered', 'Partly covered', 'Open'].some((k) => legend.includes(k)), 'coverage: a cone for each of their shots, named in the key');
      assert(await page.evaluate(() => window.krTest.coverOk()), 'coverage uses the rally\'s block and dig tables');
    }
  }
  if (s.d.kind === 'attack' && !dr.over) assert(dr.contact && legend.includes('Contact') && legend.includes('Shot area'), 'her contact point and shot areas are drawn when she attacks');
  if (!w.onCourt && step === 1) {   // K6 (5A): the phone can switch to the match view and back
    await page.locator('#krView').click();
    const w2 = await page.evaluate(() => window.krTest.where());
    assert(w2.over && !w2.top, 'the phone\'s Match view draws the decision on the match view');
    await page.locator('#krView').click();
    const w3 = await page.evaluate(() => window.krTest.where());
    assert(!w3.over && w3.top, 'and switches back to the overhead court');
  }
  if (await page.locator('#krTrack .krTk.now').count() !== 1) assert.fail('the rally track lights the decision in front of her');   // K6 (4D)
  if (step % 2 === 0) {   // What if (Eli, Dec 8): her read as ranges and a ghost of the likeliest play. Free since Dec 11 (8C): only her attack's longer look is counted
    const w0 = await page.evaluate(() => window.krTest.what());
    assert(!w0.off && /^What if/.test(w0.btn) && !/ left/.test(w0.btn), `What if is free and ready at every decision (${w0.btn})`);
    assert(w0.max >= 2 && w0.max <= 6 && w0.left >= 0 && w0.left <= w0.max, `the longer looks of the match come from her Volleyball IQ (${w0.left} of ${w0.max})`);
    assert.equal(/long look/.test(w0.btn), s.d.kind === 'attack', `only her attack names the longer looks left (${s.d.kind}: ${w0.btn})`);
    if (s.d.kind === 'attack') assert(w0.btn.includes(w0.left + ' long look'), `her attack shows the longer looks left (${w0.btn})`);
    await page.locator('#krWhatBtn').click();
    const w1 = await page.evaluate(() => window.krTest.what());
    const pv = await page.locator('#krWhat .krPv').textContent();
    assert(w1.off, 'What if is open for this decision, so it can\'t be asked again for the same one');
    assert.equal(w1.left, s.d.kind === 'attack' && w0.left > 0 ? w0.left - 1 : w0.left, `only a longer look on her attack is counted (${s.d.kind}: ${w0.left} to ${w1.left})`);
    if (s.d.kind === 'attack' && !w0.left) poolOut++;
    assert(/What if/.test(pv) && /her read/.test(pv) && !/\b(won|lost|goes on)\b/.test(pv), 'a what-if shows her read, with no won or lost shares: ' + pv.slice(0, 80));
    assert(await page.locator('#krWhat [data-kra], #krWhat [data-krg]').count() === 0, 'no "what if they" answers and no list of outcomes');
    if (['defend', 'attack', 'receive', 'serve'].includes(s.d.kind)) assert(w1.rows > 0, `her read of them shows as ranges (${s.d.kind}: ${w1.rows} rows)`);
    assert(w1.ok && w1.ghost && w1.cl > 0 && w1.cl <= 1, `the ghost plays the likeliest play as she pictures it, as clear as her read (${w1.cl && w1.cl.toFixed(2)})`);
    if (s.d.options.length > 1) {   // Eli, Dec 8 playtest: once What if is open, the ghost plays for each shot she picks
      const k0 = await page.evaluate(() => window.krTest.ghostKey());
      await page.locator('#krOpts [data-krt]').nth((step + 1) % s.d.options.length).click();
      await page.waitForTimeout(400);
      const w2 = await page.evaluate(() => window.krTest.what()), k1 = await page.evaluate(() => window.krTest.ghostKey());
      assert(w2.ghost && k1.on && k1.key !== k0.key && w2.left === w1.left && w2.off, `a new pick gets its own ghost without another longer look (${w1.left} left)`);
      ghostFollows++;
    }
    assert(await page.evaluate(() => window.krTest.noLeak()), 'a what-if shows no recommendation');
    whats++;
  }
  {   // Eli, Dec 11 (4B, 5B): her own chance to miss the pick, and what she has shown them, on her serve and her attack only
    const cur = await state(page), sum = await page.locator('#krSum').textContent(), mineK = s.d.kind === 'serve' || s.d.kind === 'attack';
    assert.equal(/They've seen: /.test(sum), mineK, `"they've seen" shows on her serve and attack only (${s.d.kind}: ${sum.slice(0, 90)})`);
    if (mineK && cur.d.sel.tech) { assert(/Your error \d+(–\d+)?%/.test(sum), `her own error chance shows for her pick (${sum.slice(0, 90)})`); owns++; }
    if (!mineK) assert(!/Your error/.test(sum), 'no error chance on a decision that isn\'t her own serve or swing');
    // Eli, Dec 15 (2B, the mind game, replacing Dec 14's 3B odds line): no odds for the ball on any decision
    assert(!/\b(ace|kill|block(ed)?|dug|dig)\b:? [a-z ]*\d+%/i.test(sum), 'no odds for the ball on screen (' + s.d.kind + ': ' + sum.slice(0, 120) + ')'); odds++;
  }
  await page.locator('#krTrail').click();   // More off again: the next decision opens on its core
  if (shots) await page.screenshot({ path: path.join(shots, label + '-' + step + '-' + s.d.kind + '.png') });
  await page.waitForTimeout(Math.max(0, 330 - (Date.now() - t0)));   // a click right after a decision appears is ignored, and Commit shows it is off until then
  assert(await commit.isEnabled(), 'Commit is ready');
  const before = s.d.committed;
  // Eli, Dec 11 (8D): one Commit a match can be taken back while the step it led to is still playing. Paused here, so the
  // step can't finish before the press. The same decision comes back, with her earlier picks as they were.
  const tryUndo = !undone && step > 0, log0 = tryUndo ? (await page.evaluate(() => window.krTest.undo())).log : null;
  if (tryUndo) await page.evaluate(() => window.krTest.pause(true));
  await commit.click();
  if (tryUndo) {
    const mid = await state(page), u0 = await page.evaluate(() => window.krTest.undo());
    if (mid.clip && (mid.kr || !touch || step >= 6)) {   // the phone tries it mid-rally first, where the panel stays up over the commands
      assert(u0.shown && u0.left === 1, 'Take back shows while the step her pick led to plays, with one left this match');
      await page.locator('#krUndo:visible, #krUndo2:visible').click();
      const s2 = await state(page), u1 = await page.evaluate(() => window.krTest.undo());
      assert(s2.kr && s2.d && s2.d.kind === s.d.kind && s2.d.n === s.d.n && s2.d.options.join() === s.d.options.join() && s2.d.committed === before, `Take back brings the same decision back (${s.d.kind} ${s.d.n} → ${s2.d && s2.d.kind} ${s2.d && s2.d.n})`);
      assert(u1.left === 0 && !u1.shown && !u1.both && u1.log === log0, `the taken-back pick is gone from her picks and no take-back is left (${log0} picks, now ${u1.log})`);
      assert(await page.locator('#krPanel').isVisible() && !(await page.evaluate(() => window.krTest.state().clip)), 'the decision is up again at once');
      undone = mid.kr ? 'mid-rally' : 'last pick';
      await page.evaluate(() => window.krTest.pause(false));
      return;
    }
    await page.evaluate(() => window.krTest.pause(false));
  }
  const after = await state(page);
  if (undone) assert(await page.locator('#krUndo').isHidden() && await page.locator('#krUndo2').isHidden(), 'one take-back a match: it isn\'t offered again');
  if (after.kr && after.clip) clips++;   // Key rally steps: the match view plays up to her next decision
  if (s.d.committed > 1 || after.clip) { const fb = await page.evaluate(() => { const e = document.getElementById('krLast'); return e && !e.hidden ? e.textContent : ''; }); if (fb) { lines++; assert(!/\b(should|mistake|wrong pick|bad pick|best|recommend)\b/i.test(fb), 'the result line states facts, never a grade: ' + fb); } }
  assert(!after.d || after.d.n !== s.d.n, 'the decision is gone once committed');
  if (after.d) {   // a fast second click (a double click) doesn't answer the next decision
    await commit.click({ force: true, timeout: 1000 }).catch(() => {});
    const again = await state(page);
    assert(again.d && again.d.n === after.d.n, 'a double click does not answer the next decision');
  }
  // a second click on the same Commit can't commit again (the next decision, if any, still waits for its own choice)
  if (after.d && after.d.options.length > 1) assert.equal(after.d.committed, before + 1, 'one commit per decision');
}

async function slice(browser, options, label) {
  const touch = !!options.hasTouch;
  const { context, page, errors } = await open(browser, options);
  try {
    await page.locator('.mmList [data-mm="sim"]').click();
    await page.evaluate(() => window.krTest.seedScene(40));
    await page.locator('[data-u="rand"]').click();
    await page.locator('#play').click();
    await page.locator('#spdSeg [data-s="8"]').click();
    const btn = page.locator('#krBtn');
    await btn.waitFor({ state: 'visible' });
    // request, cancel, request again (paused, so the queued rally can't start between the two presses at 8x speed)
    await page.locator('#pauseBtn').click();
    await btn.click(); assert((await state(page)).req, 'Take rally queues the next rally');
    await btn.click(); assert(!(await state(page)).req, 'a second press cancels it');
    await page.locator('#pauseBtn').click();
    undone = null; owns = 0; odds = 0; cores = 0; await page.evaluate(() => { window.krTest.rm = 0; window.krTest.rmBad = 0; });
    clips = 0; lines = 0; covers = 0; whats = 0; poolOut = 0; stays = 0; defs = 0; ghostFollows = 0; k7tags = 0; k7turns = 0; k7stamps = 0; backups = 0;
    let rallies = 0, decisions = 0, handBack = false, instant = false, replays = 0, watched = false, skipped = 0;
    const want = options.every ? ['receive', 'serve', 'set', 'attack', 'defend'] : ['serve', 'attack', 'defend'], mine = new Set();
    for (let round = 0; round < 24 && (decisions < 9 || want.some((k) => !mine.has(k)) || !handBack || !calls); round++) {   // a partner call (7B) is rare: keep taking rallies until one comes (which rallies are taken depends on the machine's speed)
      // right after a key rally is decided, before it plays back, it can't be taken again and no timeout can simulate over it
      if (round) {
        const held = await state(page);
        if (held.held) { assert(!held.can && !held.to, 'a decided key rally is held until it has played'); assert(await btn.isDisabled() || !(await state(page)).held, 'Take rally is disabled while it is held'); }
      }
      await until(page, () => { const s = window.krTest.state(); return s.can && !s.req; }, null, 60000);
      const marked = await page.evaluate(() => window.krTest.stale());
      await btn.click();
      await until(page, (m) => window.krTest.state().kr || window.krTest.stale() > m, marked, 60000);
      const start = await state(page);
      const k = start.ri;
      rallies++;
      // the first key rally from the fourth round on hands back after its first decision (the fourth can pass without one)
      for (let step = 0; step < 12; step++) {
        // Key rally steps (Eli, Dec 7): the match view plays up to each decision before the decision shows
        await until(page, () => { const x = window.krTest.state(); return !x.kr || !!x.d; }, null, 20000);
        const s = await state(page);
        if (!s.kr) break;
        if (rallies >= 4 && !handBack && step === 0) {
          // a press right as the decision appears is ignored (a double click from the last decision); a later one hands back
          const age = (await state(page)).d.age;
          await page.locator('#krBack').click({ force: true });   // force: the button shows it is off for that moment, so press it anyway
          const early = await state(page);
          if (age < 200) { assert(early.kr && early.d && early.d.n === s.d.n, 'Hand back pressed right as the decision appears is ignored'); instant = true; }
          if (early.kr) {
            await page.waitForFunction(() => { const x = window.krTest.state(); return !x.kr || x.d.age > 320; });
            await page.locator('#krBack').click();
          }
          handBack = true; break;
        }
        mine.add(s.d.kind); if (process.env.KR_DEBUG) console.log("    round", round, "rally", start.ri, "step", step, s.d.kind, s.d.options.join("/"));
        await decide(page, touch, label, decisions);
        decisions++;
      }
      await page.waitForFunction(() => !window.krTest.state().kr, null, { timeout: 10000 });
      assert(!(await page.locator('#krPanel').isVisible()), 'the panel closes when the rally is decided');
      const kr = await page.evaluate((i) => window.krTest.key(i), k);
      assert(kr && kr.kr != null, 'the key rally is marked in the match');
      assert(kr.tl, 'the key rally has its recorded timeline');
      // K3R: the decided rally plays back from its recording; the first one in full, the rest skipped
      await until(page, (i) => !!window.krTest.replay() || window.krTest.state().ri > i, k, 20000);
      if (await page.evaluate(() => !!window.krTest.replay())) {
        replays++;
        assert(await page.locator('#krSkip').isVisible(), 'Skip replay shows during the replay');
        assert.equal((await page.evaluate(() => window.krTest.replay())).ri, k, 'the replay is of the key rally itself: its point is scored once, when the replay ends');
        const k7 = await page.evaluate(() => window.krTest.k7());
        assert(k7.slowHer === 0, `her sets and serves play at full speed; slow motion is only for swings, digs and blocks (Eli, Dec 13): ${k7.slowHer} of ${k7.her} slowed`);
        assert(k7.tags === k7.picks && k7.labels && k7.turns <= 1, `K7: a tag for each of her picks (${k7.tags} tags, ${k7.picks} picks, ${k7.turns} turning point)`);
        assert(k7.gapOk, 'K7: the line call measures the gap to the nearest line');
        assert(k7.cheers <= k7.stamps && k7.stamps <= k7.picks, `a Read it! stamp at most once a pick, her partner's word only with one (${k7.stamps} stamps, ${k7.cheers} cheers)`);
        k7tags += k7.tags; k7turns += k7.turns; k7stamps += k7.stamps;
        if (replays === 1) {
          let dev = 0, samples = 0;
          while (await page.evaluate(() => !!window.krTest.replay())) { dev = Math.max(dev, await page.evaluate(() => window.krTest.replayDev())); samples++; await page.waitForTimeout(120); }
          assert(samples >= 10, `the replay plays at a watchable speed (${samples} samples)`);
          assert(dev < 1e-6, `after the lead-in everyone is where the recording has them (off by ${dev})`);
          watched = true;
        } else {
          await page.locator('#krSkip').click();
          assert(!(await page.evaluate(() => !!window.krTest.replay())), 'Skip replay ends it at once');
          skipped++;
        }
        assert((await state(page)).ri > k, 'the rally is counted once its replay ends');
        assert(await page.locator('#krSkip').isHidden(), 'Skip replay hides after the replay');
      }
    }
    assert(watched && skipped > 0, `a replay was watched and others skipped (${replays} replays)`);
    assert(decisions >= 3, `she made decisions on the court (${decisions})`);
    assert(clips > 0, `the match view played up to the next decision after a Commit (${clips} times)`);
    assert(covers > 0, 'a picked defense spot shows what she covers from it');
    assert(whats > 0, `what-ifs ran (${whats}, ${poolOut} asked with none left)`);
    assert(ghostFollows > 0, `the ghost followed a new pick (${ghostFollows} times)`);
    assert(stays === defs, `an unmoved defender's marker started where she stood (${stays} of ${defs} defender decisions)`);
    assert(lines > 0, `a result line said what her last pick led to (${lines} times)`);
    assert.deepEqual(want.filter((k) => !mine.has(k)), [], `every common decision kind came up on the ${label} layout`);
    assert(handBack, 'Hand back was tried');
    assert(undone, 'the match\'s one take-back was tried');
    assert(owns > 0, `her own error chance showed on her serves and swings (${owns} times)`);
    assert(odds > 0 && cores > 0, `no odds for the ball on any decision (${odds} looked at), and each opened on its core with More off (${cores})`);
    const rm = await page.evaluate(() => ({ n: window.krTest.rm, bad: window.krTest.rmBad, big: window.krTest.big() }));
    assert.equal(rm.bad, 0, `a read that comes true is marked in the step itself, at its own moment (${rm.n} marked)`);
    assert.deepEqual(rm.big, [false, true, true, true, true, true], '11B: a set point, a match point, a long rally, a great dig or a read that came true make a rally big; a plain one isn\'t');
    // the match plays on to its end
    await page.locator('#skip').click();
    await page.waitForFunction(() => window.krTest.state().done, null, { timeout: 30000 });
    assert((await state(page)).res, 'the match has a result');
    assert(await page.locator('#result').isVisible(), 'the result shows');
    assert.deepEqual(errors, [], 'no page errors');
    console.log(`  ok   ${label}: ${rallies} key rallies, ${decisions} decisions made on the court (${[...mine].sort().join(', ')}), Hand back${instant ? ' (an instant press ignored)' : ''}, ${replays} replays (1 watched on the recording, ${skipped} skipped), take-back at ${undone}, ${whats} what-ifs (${poolOut} with none left), ${stays} of ${defs} defender starts where she stood, ${k7tags} pick tags and ${k7turns} turning points in replays, match finished, no page errors`);
  } finally {
    await context.close();
  }
}

// K3R: one replay played twice from the same start on a fixed frame clock is identical frame by frame, and no result changes
async function replayRepeat(browser) {
  const { context, page, errors } = await open(browser, { viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
  try {
    await page.locator('.mmList [data-mm="sim"]').click();
    await page.evaluate(() => window.krTest.seedScene(53));
    await page.locator('[data-u="rand"]').click();
    await page.locator('#play').click();
    await page.locator('#spdSeg [data-s="8"]').click();
    let out = null;
    for (let round = 0; round < 6 && !(out && out.beats); round++) {
      await until(page, () => { const s = window.krTest.state(); return s.can && !s.req; }, null, 60000);
      await page.locator('#krBtn').click();
      await until(page, () => { const x = window.krTest.state(); return x.kr || !x.req; }, null, 60000);
      if (!(await state(page)).kr) continue;   // the rally never came to her (an ace, or an error before her first touch): it's decided at once
      await until(page, () => { const x = window.krTest.state(); return !x.kr || !!x.d; }, null, 20000);
      await page.locator('#krBack').click({ delay: 0 });
      await page.waitForFunction(() => { const x = window.krTest.state(); return !x.kr || x.d.age > 320; });
      if ((await state(page)).kr) await page.locator('#krBack').click();
      await until(page, () => !!window.krTest.replay(), null, 20000);
      out = await page.evaluate(() => window.krTest.replayTwice());
      assert(out.same, 'two replays of one recording are identical frame by frame: ' + JSON.stringify(out.firstDiff));
      assert(out.sameResult, 'replaying changes no result');
      assert(out.frames > 200 && out.moved > 0, `the replay moves (${out.frames} frames)`);
      assert(out.dev < 1e-6, `after the lead-in everyone is where the recording has them (off by ${out.dev})`);
      assert(out.played && out.end, 'the rally counts once, after its replay');
      assert(Math.abs(out.camZ - 0.30) < 1e-9, `K7 (2C): the replay's action camera zooms in to +0.30 (${out.camZ})`);
    }
    assert(out && out.beats > 0, 'a replay with her own touches shows their contact bursts');
    // skipping to the end of the match in the middle of a replay ends the replay with it
    for (let t = 0; t < 6; t++) {
      await until(page, () => { const s = window.krTest.state(); return s.can && !s.req; }, null, 60000);
      await page.locator('#krBtn').click();
      await until(page, () => { const x = window.krTest.state(); return x.kr || !x.req; }, null, 60000);
      if ((await state(page)).kr) break;
    }
    await page.waitForFunction(() => { const x = window.krTest.state(); return x.d && x.d.age > 320; });
    await page.locator('#krBack').click();
    await until(page, () => !!window.krTest.replay(), null, 20000);
    await page.locator('#skip').click();
    await page.waitForFunction(() => window.krTest.state().done, null, { timeout: 30000 });
    assert(!(await page.evaluate(() => !!window.krTest.replay())) && await page.locator('#krSkip').isHidden(), 'skipping the match ends a replay in progress');
    assert(await page.locator('#result').isVisible(), 'the result shows');
    assert.deepEqual(errors, [], 'no page errors');
    console.log(`  ok   replay: twice from one recording, identical over ${out.frames} frames at 60 fps; ${out.beats} contact bursts; no result changed; skipping the match mid-replay ends it`);
  } finally {
    await context.close();
  }
}

async function hiddenElsewhere(browser) {
  // Key Moments and both Manual modes were retired (Eli, Dec 7): the Simulator has no coaching choice, and Take rally is
  // the way to play your own touches in a doubles match.
  const { context, page, errors } = await open(browser, { viewport: { width: 1280, height: 800 } });
  try {
    await page.locator('.mmList [data-mm="sim"]').click();
    for (const name of ['Key Moments', 'Manual (blocks)', 'Manual (custom)']) assert.equal(await page.getByRole('button', { name, exact: true }).count(), 0, name + ' is gone');
    assert.equal(await page.locator('#planCoach, #coachPanel, #coachDelegates').count(), 0, 'no coaching setup or panel left');
    await page.locator('[data-u="rand"]').click();
    await page.locator('#play').click();
    await page.waitForFunction(() => !document.getElementById('krBtn').hidden, null, { timeout: 15000 });
    assert.deepEqual(errors, []);
    console.log('  ok   no Key Moments or Manual coaching in the Simulator; Take rally is offered in a doubles match');
  } finally {
    await context.close();
  }
}

(async () => {
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch();
  try {
    await slice(browser, { viewport: { width: 1280, height: 620 } }, 'computer');   // a short laptop window: the browser's own bars take the rest
    await slice(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, every: true }, 'phone');   // every touch, as before Dec 10
    await replayRepeat(browser);
    await hiddenElsewhere(browser);
    const want = ['receive', 'serve', 'set', 'attack', 'defend'];
    const missing = want.filter((k) => !seen.has(k));
    console.log(`  decision kinds on screen: ${[...seen].sort().join(', ')}`);
    assert.deepEqual(missing, [], 'the common decision kinds came up on screen');
    assert(calls > 0, 'her call of the open shot for her partner came up at least once (7B)');
    console.log('\nAll key-rally screen checks passed');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
