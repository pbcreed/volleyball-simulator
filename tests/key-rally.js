// Key rally decisions (Key Rallies K2): the career character decides for herself in a key rally.
//  1. A scripted "human" who always picks what the AI picked gets exactly the AI's match: every rally, box score and
//     timeline identical to the automatic match with the same seed (no manual bonus, no dice shifted). All six decision
//     points come up: receive, serve, set, attack, adjust, defend.
//  2. A committed choice can't be taken back, and only the career character is ever asked.
//  3. Perception is drawn once per decision point from its own dice: the match dice don't move, the same decision always
//     shows the same reading, and better readers see the opponents' tendencies more clearly.
//  4. Changing direction while running costs time, one rule for everyone.
//  5. A scripted human picking at random: every choice is checked (spots inside the reachable area), matches finish, and the
//     timelines stay physical (speed limits, continuous movement, contacts within reach, ball at the contact).
//  6. Her choices matter: receiving from the net corner gets her aced more; defending far from the system's spot gives up
//     more kills; aimed attacks land near the aim.
// Run: node tests/key-rally.js
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');

const PORT = 3993;
const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };

(async () => {
  const srv = await serve(path.join(__dirname, '..', 'game', 'index.html'), PORT);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/');
  await page.waitForFunction(() => window.RT);

  const r = await page.evaluate(() => RT.ev(`(function () {
    var out = { bad: [] }, lcg = function (s) { return function () { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; };
    var note = function (k, msg) { out[k] = (out[k] || 0) + 1; if (out[k] <= 3 && out.bad.length < 24) out.bad.push(k + ': ' + msg); };
    var teams = function (seed, tv, g, age) { var keep = rnd; rnd = lcg(seed); try { return { us: makeOpp(tv, 2, 'A / B', { g: g, age: age, spec: !age }), them: makeOpp(tv, 2, 'C / D', { g: g, age: age, spec: !age }) }; } finally { rnd = keep; } };
    var plan = function (age, g, extra) { return Object.assign({ serve: 'weak', off: 'balanced', venue: 'beach', net: netOf(g, age), age: age, spatial: true }, extra || {}); };
    var strip = function (M) { return JSON.stringify({ r: M.rallies, s: M.sets, res: M.res, line: M.line }, function (k, v) { return k === 'coached' || k === 'choice' || k === 'spotScore' || k === 'keyMoment' ? undefined : v; }); };
    var cases = [[1, 1.75, 'f', 12], [2, 3.4, 'f', 14], [3, 6.25, 'f', null], [4, 8.25, 'f', null], [5, 9.5, 'f', null], [6, 8.25, 'm', null], [7, 9.5, 'm', null], [8, 4.8, 'f', 16]];
    var play = function (drv, pickFn, onD) {
      var guard = 0;
      while (!drv.M.res && guard++ < 20000) {
        var d = drv.decision();
        if (d) { if (onD) onD(d); if (!drv.commit(d, pickFn(d))) { note('refused', 'commit refused'); break; } }
        else drv.next();
      }
      return drv.M;
    };
    var asAI = function (d) { return d._ai; };

    // 1. a human copying the AI gets the AI's match, timelines included
    var kinds = {}, asked = 0, others = 0;
    out.parity = cases.concat([[9, 6.25, 'f', null], [10, 8.25, 'f', null]]).every(function (c, k) {
      var ci = k % 2, a = teams(c[0], c[1], c[2], c[3]), b = teams(c[0], c[1], c[2], c[3]);
      var Ma = seededSim(a.us, a.them, 2, plan(c[3], c[2]), 'best3', 5100 + c[0]);
      var drv = krMatch(b.us, b.them, 2, plan(c[3], c[2]), 'best3', 5100 + c[0], null, ci);
      var Mb = play(drv, asAI, function (d) { kinds[d.kind] = (kinds[d.kind] || 0) + 1; asked++; if (d.player !== b.us[ci]) others++; });
      return strip(Ma) === strip(Mb) && Mb.rallies.every(function (x) { return x.tl; });
    });
    out.kinds = kinds; out.asked = asked; out.others = others;

    // 2. commitment
    var c2 = teams(21, 8.25, 'f', null), drv2 = krMatch(c2.us, c2.them, 2, plan(null, 'f'), 'best3', 777, null, 0), d2 = null;
    for (var g2 = 0; g2 < 400 && !d2; g2++) { d2 = drv2.decision(); if (!d2) drv2.next(); }
    var firstOk = drv2.commit(d2, d2._ai), snap = JSON.stringify(drv2.M.rallies) + JSON.stringify(drv2.M.line);
    var again = drv2.commit(d2, { tech: d2.options.length ? d2.options[d2.options.length - 1].id : null, spot: { u: 1, v: 3 } });
    out.commit = firstOk && !again && JSON.stringify(drv2.M.rallies) + JSON.stringify(drv2.M.line) === snap;

    // 3. perception: drawn once, off the match dice; better readers read more clearly
    var c3 = teams(22, 8.25, 'f', null), drv3 = krMatch(c3.us, c3.them, 2, plan(null, 'f'), 'best3', 778, null, 0), d3 = null, seenOnce = true, seeKeys = true;
    for (var g3 = 0; g3 < 2000 && !(d3 && d3.kind === 'defend'); g3++) { d3 = drv3.decision(); if (d3) { var s1 = JSON.stringify(d3.see); if (JSON.stringify(d3.see) !== s1) seenOnce = false; if (d3.kind !== 'defend') { drv3.commit(d3, d3._ai); d3 = null; } } else drv3.next(); }
    if (d3) { var shs = d3.see.shots, tot3 = Object.keys(shs).reduce(function (x, k) { return x + shs[k]; }, 0); seeKeys = Object.keys(shs).length > 0 && Math.abs(tot3 - 1) < 0.05; }
    out.seenOnce = seenOnce && !!d3 && seeKeys;
    var R0 = srng(5), err = function (sg) { var mix = { a: 0.5, b: 0.3, c: 0.2 }, e = 0; for (var q = 0; q < 400; q++) { var o = krBlur(R0, mix, sg); e += Math.abs(o.a - 0.5) + Math.abs(o.b - 0.3) + Math.abs(o.c - 0.2); } return e / 400; };
    out.sharp = err(krSigma(80, 0)); out.blurred = err(krSigma(35, 0)); out.disguised = err(krSigma(80, 1));

    // 4. changing direction mid-run costs time (one rule for everyone)
    var B4 = spBody(c3.us[0], plan(null, 'f')), L4 = [{ t0: 0, t1: 1.5, x0: 0, y0: 0, x1: 5, y1: 0, act: 'move' }];
    var cut4 = spStartFrom(B4, L4, 1.5, { x: 5, y: 0 }, 0.8, -5, 0).x;
    var on = spStartFrom(B4, L4, 1.5, { x: 5, y: 0 }, 0.8, 9, 0), back = spStartFrom(B4, L4, 1.5, { x: 5, y: 0 }, 0.8, -5, 0), side = spStartFrom(B4, L4, 1.5, { x: 5, y: 0 }, 0.8, cut4, 6);
    var stay = spStartFrom(B4, L4, 1.5, { x: 5, y: 0 }, 0.8, 5, 0);
    out.change = { on: on.t - 0.8, back: back.t - 0.8, side: side.t - 0.8, stay: stay.cut };

    // 5. random choices: valid, finished, physical
    var rnd5 = srng(99), pickR = function (d) {
      var ch = {};
      if (d.options.length) ch.tech = d.options[Math.floor(rnd5() * d.options.length)].id;
      if (d.aims) { if (Array.isArray(d.aims)) ch.aim = d.aims[Math.floor(rnd5() * d.aims.length)]; else { var A = d.aims[ch.tech]; if (A) ch.aim = { u: A.u + (rnd5() - 0.5) * 4, v: A.v + (rnd5() - 0.5) * 4 }; } }
      if (d.area) ch.spot = d.area.kind === 'box' ? { u: 0.5 + rnd5() * 8.5, v: -4.4 + rnd5() * 8.8 } : { u: d.area.u + (rnd5() - 0.5) * 8, v: d.area.v + (rnd5() - 0.5) * 8 };
      return ch;
    };
    var nR = 0, spotsOk = true, aimsNear = [], finished = 0;
    for (var m = 0; m < 10; m++) {
      var c = cases[m % cases.length], t = teams(300 + m, c[1], c[2], c[3]), ci = m % 2;
      var drv5 = krMatch(t.us, t.them, 2, plan(c[3], c[2]), 'best3', 6100 + m, null, ci);
      var M5 = play(drv5, pickR); if (M5.res) finished++;
      drv5.kr.log.forEach(function (lg) { if (lg.choice.spot && (lg.choice.spot.u < 0.3 - 1e-9 || Math.abs(lg.choice.spot.v) > 4.6 + 1e-9)) spotsOk = false; });
      var bodies = [t.us.map(function (p) { return spBody(p, plan(c[3], c[2])); }), t.them.map(function (p) { return spBody(p, plan(c[3], c[2])); })];
      M5.rallies.forEach(function (rl, ri) {
        var tl = rl.tl, id = m + '/' + ri; nR++;
        if (!tl) { note('noTimeline', id); return; }
        [0, 1].forEach(function (s) { [0, 1].forEach(function (i) {
          var px = tl.start[s][i].x, py = tl.start[s][i].y, pt = 0;
          tl.segs[s][i].forEach(function (g) {
            var d = Math.sqrt((g.x1 - g.x0) * (g.x1 - g.x0) + (g.y1 - g.y0) * (g.y1 - g.y0));
            if (g.t1 < g.t0 - 1e-9 || g.t0 < pt - 1e-6) note('order', id + ' ' + s + i + ' ' + g.act);
            if (Math.abs(g.x0 - px) > 1e-6 || Math.abs(g.y0 - py) > 1e-6) note('jump', id + ' ' + s + i + ' ' + g.act);
            if (d > spCovered(bodies[s][i], g.t1 - g.t0) + 1e-6) note('tooFast', id + ' ' + s + i + ' ' + g.act);
            px = g.x1; py = g.y1; pt = g.t1;
          });
        }); });
        tl.acts.forEach(function (a) {
          if (a.a === 'block jump') return;
          var P = spPosAt(tl, a.s, a.i, a.t), d = Math.sqrt((P.x - a.x) * (P.x - a.x) + (P.y - a.y) * (P.y - a.y));
          if (d > 2.0) note('reach', id + ' ' + a.a + ' ' + d.toFixed(2) + ' m');
          var b2 = spBallAt(tl, a.t);
          if (!b2 || Math.abs(b2.x - a.x) > 0.02 || Math.abs(b2.y - a.y) > 0.02) note('ballThere', id + ' ' + a.a);
        });
        // an aimed kill lands near the aim
        rl.ev.forEach(function (e, k) {
          if (e.a !== 'attack' || !e.aim || !rl.ev[k + 1] || rl.ev[k + 1].a !== 'kill' || rl.ev[k + 1].tool || rl.ev[k + 1].close || rl.ev[k + 1].shankLost) return;
          var f = tl.fl.filter(function (f2) { return f2.ev === k + 1 && f2.k === 'kill'; })[0]; if (!f) return;
          var L = spLoc(tl.cs[1 - e.s], f.p1); aimsNear.push(Math.sqrt((L.u - e.aim.u) * (L.u - e.aim.u) + (L.v - e.aim.v) * (L.v - e.aim.v)));
        });
      });
    }
    out.random = { rallies: nR, finished: finished, spotsOk: spotsOk };
    aimsNear.sort(function (a, b) { return a - b; }); out.aimMedian = aimsNear.length ? aimsNear[Math.floor(aimsNear.length / 2)] : -1; out.aimN = aimsNear.length;

    // 6. her choices matter (whole matches, adult women, she is player 0). The classic AI (iq: false) checks are kept as
    // K2 wrote them. With volleyball IQ, since K4b (Eli, Dec 7: path-based digs, who digs by geometry, hitters who see the
    // holes), defending far from the system's spot must cost clearly more kills (before K4b it cost none).
    var tally = function (pickFn, seed0, iqOn) {
      var o = { serves: 0, bad: 0, att: 0, kills: 0 };
      for (var i = 0; i < 48; i++) {
        var tt = teams(500 + i, 8.25, 'f', null), drv6 = krMatch(tt.us, tt.them, 2, plan(null, 'f', iqOn ? null : { iq: false }), 'best3', seed0 + i, null, 0), M6 = play(drv6, pickFn);
        M6.rallies.forEach(function (rl) {
          var e0 = rl.ev[0], e1 = rl.ev[1] || {};
          if (e0.s === 1 && e0.ti === 0 && e1.a !== 'serr') { o.serves++; if (e1.a === 'ace' || e1.a === 'shank' || (e1.a === 'pass' && e1.q === 0)) o.bad++; }
          rl.ev.forEach(function (e, k) { if (e.a === 'attack' && e.s === 1 && e.shot !== 'free') { o.att++; if (rl.ev[k + 1] && rl.ev[k + 1].a === 'kill') o.kills++; } });
        });
      }
      return o;
    };
    var atNet = function (d) { if (d.kind === 'receive') return { spot: { u: 1, v: 3.5 } }; return d._ai; };
    var farOff = function (d) {
      if (d.kind !== 'defend' || !d.area) return d._ai;
      var b = d.info.bases[d._ai.tech]; return { tech: d._ai.tech, spot: { u: b.u + (b.u < 4 ? 3 : -3), v: -b.v } };
    };
    var base6 = tally(asAI, 8800), net6 = tally(atNet, 8800), far6 = tally(farOff, 8800);
    out.recv = [base6.bad / base6.serves, net6.bad / net6.serves]; out.def = [base6.kills / base6.att, far6.kills / far6.att];
    var baseQ6 = tally(asAI, 8800, true), farQ6 = tally(farOff, 8800, true); out.defIQ = [baseQ6.kills / baseQ6.att, farQ6.kills / farQ6.att];
    // a blocker who leaves the net blocks nothing: the attack is played with no block up (her own blocking turns only)
    // On the classic AI (iq: false), the AI this check was written against: it must raise the kill rate. With volleyball IQ
    // (the default since K4c) the hitters already play around the block, so most of what she would have blocked goes to where
    // she now stands and becomes her dig: the block must still be gone (her digs rise, the preview shows no block). Since K4b
    // the hitters also see the open net and the hole she left, so the kill rate must rise too.
    var offNet = function (move, seed0, iqOn) {
      var o = { att: 0, kills: 0, digs: 0, preview: true };
      for (var i = 0; i < (iqOn ? 96 : 24); i++) {
        var tt = teams(600 + i, 8.25, 'f', null), drvB = krMatch(tt.us, tt.them, 2, plan(null, 'f', iqOn ? null : { iq: false }), 'best3', seed0 + i, null, 0), marks = [];
        play(drvB, function (d) {
          if (d.kind !== 'defend' || !d.area || d.info.role !== 'block') return d._ai;
          marks.push([d.ev, d.ev.length]); if (!move) return d._ai;
          var b = d.info.bases[d._ai.tech], sp = { u: b.u + 3, v: -b.v }, cv = d.cover(d._ai.tech, krClamp(d.area, sp));
          if (krClamp(d.area, sp).u > 1.2 && Object.keys(cv).some(function (t) { return cv[t].b !== 0; })) o.preview = false;
          return { tech: d._ai.tech, spot: sp };
        });
        marks.forEach(function (m) { var e = m[0][m[1]], nx = m[0][m[1] + 1]; if (!e || e.a !== 'attack') return; o.att++; if (nx && nx.a === 'kill') o.kills++; if (nx && nx.a === 'dig' && nx.i === 0) o.digs++; });
      }
      return o;
    };
    // K4b (choice 7A): her seam call before the attack decides who takes a ball between them
    var seamT = function (call) {
      var o = { mine: 0, part: 0, asked: 0 };
      for (var i = 0; i < 16; i++) {
        var tt = teams(700 + i, 3.4, 'f', 14), drvS = krMatch(tt.us, tt.them, 2, plan(14, 'f'), 'best3', 9300 + i, null, 0);
        var M7 = play(drvS, function (d) { if (d.kind === 'defend' && d.seam) { o.asked++; return { tech: d._ai.tech, spot: d._ai.spot, seam: call }; } return d._ai; });
        M7.rallies.forEach(function (rl) { rl.ev.forEach(function (e, k) { var n = rl.ev[k + 1]; if (e.a === 'attack' && e.s === 1 && e.seamCall && e.seam === 'ok' && n && n.a === 'dig') { if (n.i === 0) o.mine++; else o.part++; } }); });
      }
      return o;
    };
    out.seam = { mine: seamT('mine'), yours: seamT('yours') };
    // K4b (choices 4A, 5A): her hesitation and her setter's fake are played as she chose them
    var fk = { hesAsk: 0, hesOn: 0, hesOff: 0, fakeAsk: 0, fakeOn: 0, aiHes: 0, aiFake: 0 };
    for (var hi = 0; hi < 8; hi++) {
      var ttH = teams(800 + hi, 8.25, 'f', null), drvH = krMatch(ttH.us, ttH.them, 2, plan(null, 'f'), 'best3', 9500 + hi, null, 0), hm = [];
      var MH = play(drvH, function (d) {
        if (d.kind === 'attack' && d.hes) { fk.hesAsk++; if (d._ai.hes) fk.aiHes++; var on = fk.hesAsk % 2 === 0; if (on) fk.hesOff++; hm.push([d.ev, d.ev.length, on]); return { tech: d._ai.tech, aim: d._ai.aim, hes: on }; }
        if (d.kind === 'set' && d.options.some(function (o) { return o.id === 'fake'; })) { fk.fakeAsk++; if (d._ai.tech === 'fake') fk.aiFake++; return { tech: 'fake' }; }
        return d._ai;
      });
      hm.forEach(function (m) { var e = m[0].slice(m[1]).filter(function (x) { return x.a === 'attack'; })[0]; if (e && !!e.hes === m[2]) { if (m[2]) fk.hesOn++; } else fk.bad = (fk.bad || 0) + 1; });
      MH.rallies.forEach(function (rl) { rl.ev.forEach(function (e) { if (e.a === 'set' && e.s === 0 && e.fake && e.choice === 'fake') fk.fakeOn++; }); });
    }
    out.fk = fk;
    var onB = offNet(false, 9100), awayB = offNet(true, 9100), onQ = offNet(false, 9100, true), awayQ = offNet(true, 9100, true);
    out.offNet = { k: [onB.kills / onB.att, awayB.kills / awayB.att], dg: [onB.digs / onB.att, awayB.digs / awayB.att], preview: awayB.preview };
    out.offNetIQ = { k: [onQ.kills / onQ.att, awayQ.kills / awayQ.att], dg: [onQ.digs / onQ.att, awayQ.digs / awayQ.att], preview: awayQ.preview };
    // Eli, Dec 10 (choices 7 and 8B): with plan.krAuto she is never asked for her receive spot, her set or the moving
    // block, and copying the AI on the rest still gives exactly the AI's match
    var AUTO = { receive: 1, set: 1, adjust: 1 }, akinds = {};
    out.autoParity = cases.slice(0, 6).every(function (c, k) {
      var ci = k % 2, a = teams(c[0], c[1], c[2], c[3]), b = teams(c[0], c[1], c[2], c[3]);
      var Ma = seededSim(a.us, a.them, 2, plan(c[3], c[2], { iq: true }), 'best3', 5300 + c[0]);
      var Mb = play(krMatch(b.us, b.them, 2, plan(c[3], c[2], { iq: true, krAuto: AUTO }), 'best3', 5300 + c[0], null, ci), asAI, function (d) { akinds[d.kind] = (akinds[d.kind] || 0) + 1; });
      return strip(Ma) === strip(Mb);
    });
    out.autoKinds = akinds;
    // 8B: her backup. "stay" never changes her shot; a named shot is the only shot she switches to; with none she adjusts on her own
    var bk = { stay: { n: 0, adj: 0 }, named: { n: 0, adj: 0, other: 0 }, call: { n: 0, adj: 0 } };
    ['stay', 'named', 'call'].forEach(function (mode) {
      for (var bi = 0; bi < 6; bi++) {
        var tb = teams(820 + bi, 8.25, 'f', null), marks = [];
        play(krMatch(tb.us, tb.them, 2, plan(null, 'f', { iq: true, krAuto: AUTO }), 'best3', 9700 + bi, null, 0), function (d) {
          if (d.kind !== 'attack' || !d.alt) return d._ai;
          var alt = mode === 'stay' ? 'stay' : mode === 'named' ? (d.options.filter(function (o) { return o.id !== d._ai.tech; })[0] || {}).id : null;
          marks.push([d.ev, d.ev.length, d._ai.tech, alt]);
          return { tech: d._ai.tech, aim: d._ai.aim, hes: d._ai.hes, alt: alt };
        });
        marks.forEach(function (m) { var e = m[0].slice(m[1]).filter(function (x) { return x.a === 'attack'; })[0]; if (!e) return; bk[mode].n++;
          if (e.dir !== m[2]) { bk[mode].adj++; if (mode === 'named' && e.dir !== m[3]) bk.named.other++; } });
      }
    });
    out.bk = bk;
    // 4C: aim matters. Painting the sideline costs her errors, pulling the ball inside saves them, and her own number says so
    var am = { wide: { n: 0, e: 0 }, inside: { n: 0, e: 0 }, own: 0, ownN: 0 };
    ['wide', 'inside'].forEach(function (mode) {
      for (var ai2 = 0; ai2 < 30; ai2++) {
        var ta = teams(860 + ai2, 8.25, 'f', null), mk = [];
        play(krMatch(ta.us, ta.them, 2, plan(null, 'f', { iq: true, krAuto: AUTO }), 'best3', 9800 + ai2, null, 0), function (d) {
          if (d.kind !== 'attack' || !d.aims || !d.aims[d._ai.tech]) return d._ai;
          var A = d.aims[d._ai.tech], aim = null, bm = 0;   // wide: the edge of the area nearest a line or the net; inside: the edge furthest from them
          for (var q8 = 0; q8 < 8; q8++) { var c8 = krAimClamp(A, { u: A.u + A.r * Math.cos(q8 * Math.PI / 4), v: A.v + A.r * Math.sin(q8 * Math.PI / 4) }), m8 = krAimM(c8) * (mode === 'wide' ? -1 : 1); if (!aim || m8 > bm) { aim = c8; bm = m8; } }
          if (d.own) { var o0 = d.own(d._ai.tech, false, null).err, o1 = d.own(d._ai.tech, false, aim).err; am.ownN++; if (mode === 'wide' ? o1 >= o0 : o1 <= o0) am.own++; }
          mk.push([d.ev, d.ev.length]);
          return { tech: d._ai.tech, aim: aim, hes: d._ai.hes };
        });
        mk.forEach(function (m) { var i2 = -1; m[0].slice(m[1]).some(function (x, q) { if (x.a === 'attack') { i2 = m[1] + q; return true; } return false; }); if (i2 < 0 || m[0][i2].adj) return; am[mode].n++; if (m[0][i2 + 1] && m[0][i2 + 1].a === 'aerr') am[mode].e++; });   // a shot changed after seeing the block drops her aim
      }
    });
    out.am = am;
    // 9B: "Call it". Her call of their shot is settled on the shot: right or wrong, and 'no' means no call at all
    var cl = { top: { n: 0, made: 0, right: 0, bad: 0 }, no: { n: 0, made: 0 }, own: { n: 0, made: 0 } };
    ['top', 'no', 'own'].forEach(function (mode) {
      for (var ci2 = 0; ci2 < 8; ci2++) {
        var tc = teams(880 + ci2, 8.25, 'f', null), mk2 = [];
        play(krMatch(tc.us, tc.them, 2, plan(null, 'f', { iq: true, krAuto: AUTO }), 'best3', 9850 + ci2, null, 0), function (d) {
          if (d.kind !== 'defend' || !d.callOk) return d._ai;
          var top = krTopRead(d, d._ai), ch9 = { tech: d._ai.tech, spot: d._ai.spot };
          if (mode === 'top' && top) ch9.callIt = top.id; else if (mode === 'no') ch9.callIt = 'no';
          mk2.push([d.ev, d.ev.length, mode === 'top' && top ? top.id : null]);
          return ch9;
        });
        mk2.forEach(function (m) { var e = m[0].slice(m[1]).filter(function (x) { return x.a === 'attack'; })[0]; if (!e || e.over) return; cl[mode].n++;
          if (e.cl && e.cl.i === 0) { cl[mode].made++; if (mode === 'top') { if (e.cl.ok) cl.top.right++; if (e.cl.t !== m[2] || e.cl.ok !== (e.dir === m[2])) cl.top.bad++; } } });
      }
    });
    out.cl = cl;
    // 3B: an honest read. The shot her read rates likeliest comes about as often as her read says, and so does their block call
    // 1B: once with the hitters' tells off (her read of habits, plus their adjust share) and once with them on
    var calRun = function (tellOff) {
    var cal = { sn: 0, sHit: 0, sShown: 0, cn: 0, cHit: 0, cShown: 0, hab: 0 };
    for (var qi = 0; qi < 200; qi++) {
      var tq = teams(900 + qi, 8.25, 'f', null), cm = [];
      play(krMatch(tq.us, tq.them, 2, plan(null, 'f', { iq: true, krAuto: AUTO, iqOff: tellOff ? { tell: true } : undefined }), 'best3', 9900 + qi, null, qi % 2), function (d) {
        var rd = d.kind === 'defend' ? krShotRead(d, d._ai.tech, null) : d.kind === 'attack' ? d.see.calls : null; if (!rd) return d._ai;
        var top = Object.keys(rd).reduce(function (x, y) { return rd[y] > rd[x] ? y : x; }), hb = d.kind === 'defend' ? Object.keys(d.see.shots).reduce(function (x, y) { return d.see.shots[y] > d.see.shots[x] ? y : x; }) : null;
        cm.push([d.ev, d.ev.length, d.kind, top, rd[top], hb]); return d._ai;
      });
      cm.forEach(function (m) { var e = m[0].slice(m[1]).filter(function (x) { return x.a === 'attack' && x.dir; })[0]; if (!e) return;
        if (m[2] === 'defend') { cal.sn++; cal.sShown += m[4]; if (e.dir === m[3]) cal.sHit++; if (e.dir === m[5]) cal.hab++; }
        else if (e.call) { cal.cn++; cal.cShown += m[4]; if (e.call === m[3]) cal.cHit++; } });
    }
    return cal; };
    out.cal = calRun(true); out.calT = calRun(false);
    // 1C: habits by level and volleyball IQ. Young hitters lean on their favourite shots, so her read of them comes true far
    // more often than against pros, and it is still honest. 2B: her read of a player gets sharper with what she has seen of her.
    var hab = { n: 0, hit: 0, shown: 0 }, lrn = { n0: 0, s0: 0, n1: 0, s1: 0 };
    for (var yi = 0; yi < 12; yi++) {
      var ty = teams(940 + yi, 3, 'f', 12), ym = [];
      play(krMatch(ty.us, ty.them, 2, plan(12, 'f', { iq: true, krAuto: AUTO }), 'best3', 10100 + yi, null, yi % 2), function (d) {
        if (d.kind !== 'defend') return d._ai;
        var rd = krShotRead(d, d._ai.tech, null), top = Object.keys(rd).reduce(function (x, y) { return rd[y] > rd[x] ? y : x; });
        ym.push([d.ev, d.ev.length, top, rd[top]]); return d._ai;
      });
      ym.forEach(function (m) { var e = m[0].slice(m[1]).filter(function (x) { return x.a === 'attack' && x.dir; })[0]; if (!e) return; hab.n++; hab.shown += m[3]; if (e.dir === m[2]) hab.hit++; });
      var tl2 = teams(900 + yi, 8.25, 'f', null);
      play(krMatch(tl2.us, tl2.them, 2, plan(null, 'f', { iq: true, krAuto: AUTO }), 'best3', 9900 + yi, null, yi % 2), function (d) {
        if (d.kind === 'defend' && d.see) { if (!d.see.seen) { lrn.n0++; lrn.s0 += d.see.sd.shots; } else if (d.see.seen >= 8) { lrn.n1++; lrn.s1 += d.see.sd.shots; } }
        return d._ai;
      });
    }
    out.hab = hab; out.lrn = lrn;
    // 12C: What if on her attack is a longer look at the block. The same read, sharper (never a second draw); she sees the block
    // move more often; and it is hers to use: an attack without it is the AI's attack (the parity checks above)
    var fo = { n: 0, sharper: 0, same: 0, adj: [0, 0], att: [0, 0] };
    [false, true].forEach(function (use, ui) {
      for (var fi = 0; fi < 36; fi++) {
        var tf = teams(820 + fi, 8.25, 'f', null), fm = [];
        play(krMatch(tf.us, tf.them, 2, plan(null, 'f', { iq: true, krAuto: AUTO }), 'best3', 9700 + fi, null, 0), function (d) {
          if (d.kind !== 'attack' || !d.focus) return d._ai;
          if (use) { var c0 = JSON.stringify(d.see.calls), s0 = d.see.sd.calls, t0 = Object.keys(d.see.calls).reduce(function (x, y) { return d.see.calls[y] > d.see.calls[x] ? y : x; }); d.focus(); var c1 = JSON.stringify(d.see.calls); d.focus(); fo.n++; if (d.see.sd.calls < s0) fo.sharper++; if (JSON.stringify(d.see.calls) === c1 && c1 !== c0) fo.same++; }
          fm.push([d.ev, d.ev.length]);
          return { tech: d._ai.tech, aim: d._ai.aim, hes: d._ai.hes, focus: use };
        });
        fm.forEach(function (m) { var e = m[0].slice(m[1]).filter(function (x) { return x.a === 'attack'; })[0]; if (!e) return; fo.att[ui]++; if (e.adj) fo.adj[ui]++; });
      }
    });
    out.fo = fo;
    // 2C: scouting notes on the plan sharpen her first reads of a team she has met, and change nothing in the match
    var nk = { n: 0, sd0: 0, sd1: 0, same: true };
    for (var ni = 0; ni < 6; ni++) {
      var NOTES = [{ s: 5, c: 5, z: 5 }, { s: 5, c: 5, z: 5 }], sds = [[], []];
      var Ms = [null, NOTES].map(function (N, w) {
        var tn = teams(900 + ni, 8.25, 'f', null);
        return play(krMatch(tn.us, tn.them, 2, plan(null, 'f', { iq: true, krAuto: AUTO, krNotes: N }), 'best3', 9900 + ni, null, 0), function (d) {
          if (d.kind === 'defend' && d.see && sds[w].length < 3) sds[w].push(d.see.sd.shots); return d._ai;
        });
      });
      if (strip(Ms[0]) !== strip(Ms[1])) nk.same = false;
      sds[0].forEach(function (v, q) { if (sds[1][q] != null) { nk.n++; nk.sd0 += v; nk.sd1 += sds[1][q]; } });
    }
    out.nk = nk;
    // 3B (Eli, Dec 14): her odds on each ball. Working them out at every decision draws no dice and changes nothing; and
    // they are honest: what they say for the shot that was hit matches what happened, over many pro-level attacks.
    var od = { same: true, threw: 0, def: { n: 0, p: {}, a: {} }, atk: { n: 0, p: {}, a: {} } }, OK = ['err', 'blk', 'fault', 'kill', 'up'];
    var odCls = function (a, nx) { if (!nx) return null; if (nx.a === 'aerr' || nx.a === 'whistle' || (nx.a === 'net' && nx.s === a.s)) return 'err'; if (nx.a === 'block') return 'blk'; if (nx.a === 'net') return 'fault'; if (nx.a === 'kill') return 'kill'; if (nx.a === 'dig') return 'up'; return null; };
    var odSpot = function (d) { var f = d.info || {}; return f.role === 'block' || !d.area || !f.bases || !f.bases[f.call] ? null : krClamp(d.area, f.bases[f.call]); };
    var odAsk = function (d) {
      try { if (d.kind === 'defend' && d.odds) return d.odds((d.info || {}).role === 'block' ? d._ai.tech : d.info.call, odSpot(d)); if (d.kind === 'attack' && d.odds && d.see) return d.odds(d._ai.tech, !!d._ai.hes, null, d.see.calls); if (d.kind === 'adjust' && d.odds) return d.odds(d._ai.tech, null); }
      catch (e) { od.threw++; }
      return null;
    };
    for (var oi = 0; oi < 4; oi++) {
      var oc = cases[oi * 2 + 1], Mo = [false, true].map(function (ask) { var to = teams(950 + oi, oc[1], oc[2], oc[3]); return play(krMatch(to.us, to.them, 2, plan(oc[3], oc[2], { iq: true }), 'best3', 9950 + oi, null, oi % 2), function (d) { if (ask) odAsk(d); return d._ai; }); });
      if (strip(Mo[0]) !== strip(Mo[1])) od.same = false;
    }
    for (var oj = 0; oj < 140; oj++) {
      var tq = teams(1300 + oj, 8.25, 'f', null), pend = [];
      play(krMatch(tq.us, tq.them, 2, plan(null, 'f', { iq: true, krAuto: AUTO }), 'best3', 13000 + oj, null, oj % 2), function (d) {
        var O = odAsk(d), ch = d._ai;
        if (d.kind === 'defend') { var sp = odSpot(d); if ((d.info || {}).role !== 'block' && !sp) O = null; else ch = { tech: d._ai.tech, spot: sp }; }
        if (O) pend.push({ d: d, O: O, ev: d.ev, n: d.ev.length });
        return ch;
      });
      pend.forEach(function (x) {
        var a = null, nx = null; for (var q = x.n; q < x.ev.length; q++) if (x.ev[q].a === 'attack') { a = x.ev[q]; nx = x.ev[q + 1]; break; }
        if (!a) return;
        var p = x.d.kind === 'defend' ? x.O[a.dir] : x.d.odds(a.dir, !!a.hes, a.aim || null, (function () { var o = {}; o[a.call] = 1; return o; })()), c = odCls(a, nx), B = x.d.kind === 'defend' ? od.def : od.atk;
        if (!p || !c) return;
        B.n++; B.a[c] = (B.a[c] || 0) + 1; OK.forEach(function (k) { B.p[k] = (B.p[k] || 0) + p[k]; });
      });
    }
    out.od = od;
    // 2D (Eli, Dec 14, only when the hitter switches): a late second move comes only on a shot changed after seeing the block,
    // is never more than KR_LATE.t, draws no dice of its own, and keeps more switched shots up than with no second move
    var lt = { n: 0, adj: 0, bad: 0, up: [0, 0], sw: [0, 0] }, t0L = KR_LATE.t;
    [t0L, 0].forEach(function (tL, w) {
      KR_LATE.t = tL;
      try {
        for (var q = 0; q < 60; q++) {
          var tq = teams(7100 + q, 8.25, 'f', 24), Mq = seededSim(tq.us, tq.them, 2, plan(24, 'f', { iq: true }), 'best3', 7300 + q);
          Mq.rallies.forEach(function (rr) { rr.ev.forEach(function (e, k) {
            if (e.a !== 'attack' || e.shot === 'free' || e.over) return;
            if (w === 0 && e.lt) { lt.n++; if (!e.adj || !(e.lt.w > 0 && e.lt.w <= tL + 1e-9)) lt.bad++; }
            if (e.adj) { lt.sw[w]++; var nx = rr.ev[k + 1]; if (nx && nx.a === 'dig' && !nx.lost) lt.up[w]++; }
          }); });
        }
      } finally { KR_LATE.t = t0L; }
    });
    out.lt = lt;
    // 5B (Eli, Dec 14): blockers show their move a beat earlier, so hitters see the block and change their shot more often
    // Eli, Dec 15: late switches are rare (KR_SEEB.k, the rarer partner call). Three runs: today's numbers; today's
    // early look with all of the seeing back (k 1), where 5B still shows; and k 1 with no early look.
    var sb = { att: [0, 0, 0], adj: [0, 0, 0] }, e0 = KR_SEEB.early, k0 = KR_SEEB.k;
    [[e0, k0], [e0, 1], [0, 1]].forEach(function (cfg, w) {
      KR_SEEB.early = cfg[0]; KR_SEEB.k = cfg[1];
      try {
        for (var q = 0; q < 30; q++) {
          var tq = teams(7500 + q, 8.25, 'f', 24), Mq = seededSim(tq.us, tq.them, 2, plan(24, 'f', { iq: true }), 'best3', 7700 + q);
          Mq.rallies.forEach(function (rr) { rr.ev.forEach(function (e) { if (e.a !== 'attack' || e.shot === 'free' || e.over) return; sb.att[w]++; if (e.adj) sb.adj[w]++; }); });
        }
      } finally { KR_SEEB.early = e0; KR_SEEB.k = k0; }
    });
    out.sb = sb;
    // 8. Her ability on Manual (Eli, Dec 16, 5A and 6B): left alone it works exactly as on Auto; pressed in her menu it
    //    changes the match, a press is offered only where it fits, and a press ends with the ball it was pressed on
    out.press = (function () {
      var c = [4, 8.25, 'f', null], ci = 0, give = function (T) { T.us[ci].spec = { magician: 1, sniper: 1 }; return T; };
      var a = give(teams(c[0], c[1], c[2], c[3])), b = give(teams(c[0], c[1], c[2], c[3])), e = give(teams(c[0], c[1], c[2], c[3]));
      var Ma = seededSim(a.us, a.them, 2, plan(c[3], c[2]), 'best3', 5304);
      b.us[ci]._spm = 'manual'; e.us[ci]._spm = 'manual';
      var offered = 0, wrong = 0, stale = 0;
      var Mb = play(krMatch(b.us, b.them, 2, plan(c[3], c[2]), 'best3', 5304, null, ci), asAI, function (d) { if (d.press) offered++; if (d.press && !(d.kind === 'attack' && d.press === 'magician' || d.kind === 'serve' && d.press === 'sniper')) wrong++; });
      var Me = play(krMatch(e.us, e.them, 2, plan(c[3], c[2]), 'best3', 5304, null, ci), function (d) { if (SPM.ball) stale++; var ch = Object.assign({}, d._ai); if (d.press) ch.press = true; return ch; });
      return { same: strip(Ma) === strip(Mb), offered: offered, wrong: wrong, moved: strip(Me) !== strip(Ma), stale: stale };
    })();
    return out;
  })()`));

  console.log('Key rally decisions');
  check(r.press && r.press.same, 'Manual ability left alone plays exactly as Auto (Eli, Dec 16, 5A)');
  check(r.press && r.press.offered > 0 && r.press.wrong === 0, 'a press is offered only where it fits: No-Look on her attack, Target Lock on her serve (' + (r.press && r.press.offered) + ' offered)');
  check(r.press && r.press.moved && r.press.stale === 0, 'pressing changes the match, and a press is gone by her next decision (6B)');
  check(r.parity, "a human who picks what the AI picked gets exactly the AI's match, timelines included (10 matches, 12U to elite, women and men)");
  check(['receive', 'serve', 'set', 'attack', 'adjust', 'defend', 'call'].every((k) => r.kinds[k] > 0), 'all seven decision points come up: ' + JSON.stringify(r.kinds));
  check(r.others === 0, 'only the career character is ever asked (' + r.asked + ' decisions)');
  check(r.commit, "a committed choice can't be taken back");
  check(r.seenOnce, 'what she perceives is drawn once per decision point and stays the same');
  check(r.sharp < r.blurred && r.disguised > r.sharp, 'better readers read tendencies more clearly, disguise blurs them (error ' + r.sharp.toFixed(2) + ' sharp, ' + r.blurred.toFixed(2) + ' poor reader, ' + r.disguised.toFixed(2) + ' disguised)');
  check(r.change.on < 1e-6 && r.change.back > r.change.side && r.change.side > 0.1 && !r.change.stay, 'changing direction mid-run costs time: none straight on, ' + r.change.side.toFixed(2) + ' s sideways, ' + r.change.back.toFixed(2) + ' s reversing');
  check(r.random.finished === 10 && r.random.spotsOk, 'random choices: all 10 matches finish, every spot stays on her side (' + r.random.rallies + ' rallies)');
  const phys = ['noTimeline', 'order', 'jump', 'tooFast', 'reach', 'ballThere', 'refused'].filter((k) => r[k]);
  check(!phys.length, 'with her own choices the timelines stay physical (speed limits, continuous movement, contacts within reach, ball at the contact)' + (phys.length ? ': ' + phys.map((k) => k + ' ' + r[k]).join(', ') : ''));
  check(r.aimN > 10 && r.aimMedian < 1.2, 'an aimed kill lands near the aim (median ' + r.aimMedian.toFixed(2) + ' m over ' + r.aimN + ')');
  check(r.recv[1] > r.recv[0] + 0.03, 'receiving from the net corner: aces + scramble passes against her ' + (r.recv[0] * 100).toFixed(1) + '% -> ' + (r.recv[1] * 100).toFixed(1) + '%');
  check(r.def[1] > r.def[0] + 0.01, "defending far from the system's spot: opponents' kill rate " + (r.def[0] * 100).toFixed(1) + '% -> ' + (r.def[1] * 100).toFixed(1) + '%');
  check(r.offNet.k[1] > r.offNet.k[0] + 0.02 && r.offNet.dg[1] > 3 * r.offNet.dg[0] && r.offNet.preview, 'a blocker who leaves the net blocks nothing (classic AI): on her blocking turns the kill rate goes ' + (r.offNet.k[0] * 100).toFixed(1) + '% -> ' + (r.offNet.k[1] * 100).toFixed(1) + '%, she digs ' + (r.offNet.dg[0] * 100).toFixed(1) + '% -> ' + (r.offNet.dg[1] * 100).toFixed(1) + '%, and the coverage view shows no block');
  // K4b (choice 2A): IQ hitters see the open net and the holes, so the kill rate must rise (it was only reported before)
  check(r.offNetIQ.k[1] > r.offNetIQ.k[0] + 0.05 && r.offNetIQ.dg[1] > r.offNetIQ.dg[0] + 0.04 && r.offNetIQ.preview, 'a blocker who leaves the net blocks nothing (volleyball IQ): the kill rate goes ' + (r.offNetIQ.k[0] * 100).toFixed(1) + '% -> ' + (r.offNetIQ.k[1] * 100).toFixed(1) + '%, she digs ' + (r.offNetIQ.dg[0] * 100).toFixed(1) + '% -> ' + (r.offNetIQ.dg[1] * 100).toFixed(1) + '%, the coverage view shows no block');
  check(r.defIQ[1] > r.defIQ[0] + 0.04, "defending far from the system's spot (volleyball IQ): opponents' kill rate " + (r.defIQ[0] * 100).toFixed(1) + '% -> ' + (r.defIQ[1] * 100).toFixed(1) + '%');
  check(r.seam.mine.asked > 0 && r.seam.mine.mine > r.seam.mine.part && r.seam.yours.part > r.seam.yours.mine, 'her seam call: calling mine she digs ' + r.seam.mine.mine + ' and her partner ' + r.seam.mine.part + ' of the called balls; calling yours ' + r.seam.yours.mine + ' and ' + r.seam.yours.part);
  check(r.fk.hesAsk > 10 && r.fk.hesOn > 0 && !r.fk.bad && r.fk.aiHes < r.fk.hesAsk && r.fk.fakeAsk > 5 && r.fk.fakeOn > 0 && r.fk.aiFake < r.fk.fakeAsk, 'her hesitation and her fake on two: asked ' + r.fk.hesAsk + ' times to hesitate (the AI would have ' + r.fk.aiHes + '); she hesitated ' + r.fk.hesOff + ' times, ' + r.fk.hesOn + ' attacks hesitant, ' + (r.fk.bad || 0) + ' not as she chose; offered the fake ' + r.fk.fakeAsk + ' times (the AI would have ' + r.fk.aiFake + '), ' + r.fk.fakeOn + ' fakes played');
  check(r.autoParity && !r.autoKinds.receive && !r.autoKinds.set && !r.autoKinds.adjust && r.autoKinds.serve > 0 && r.autoKinds.attack > 0 && r.autoKinds.defend > 0, "her own receive spot and set (Eli, Dec 10): never asked for them or for the moving block, and copying the AI on the rest still gives the AI's match (asked: " + JSON.stringify(r.autoKinds) + ')');
  check(r.bk.stay.n > 50 && r.bk.stay.adj === 0 && r.bk.named.adj > 0 && r.bk.named.other === 0 && r.bk.call.adj > r.bk.named.adj, 'her backup when she sees the block move: "stay" kept her shot on all ' + r.bk.stay.n + ' attacks; a named backup was hit on ' + r.bk.named.adj + ' of ' + r.bk.named.n + ' and no other shot; on her own call she changed ' + r.bk.call.adj + ' of ' + r.bk.call.n);
  check(r.am.wide.n > 150 && r.am.inside.n > 150 && r.am.wide.e / r.am.wide.n > r.am.inside.e / r.am.inside.n + 0.02 && r.am.own === r.am.ownN, 'aim matters (4C): aiming at the edge nearest a line she errs on ' + r.am.wide.e + ' of ' + r.am.wide.n + ' attacks, aiming at the safest edge on ' + r.am.inside.e + ' of ' + r.am.inside.n + '; her own error number moved the same way on ' + r.am.own + ' of ' + r.am.ownN);
  check(r.cl.top.n > 80 && r.cl.top.made === r.cl.top.n && r.cl.top.bad === 0 && r.cl.top.right > 0 && r.cl.top.right < r.cl.top.made && r.cl.no.n > 80 && r.cl.no.made === 0 && r.cl.own.made > 0 && r.cl.own.made < r.cl.own.n, 'Call it (9B): calling her read on ' + r.cl.top.n + ' defenses made ' + r.cl.top.made + ' calls, ' + r.cl.top.right + ' right, each settled on the shot that was hit; "no" made ' + r.cl.no.made + ' of ' + r.cl.no.n + '; left to herself she called ' + r.cl.own.made + ' of ' + r.cl.own.n);
  const cs = r.cal, sS = cs.sShown / cs.sn, sH = cs.sHit / cs.sn, cS = cs.cShown / cs.cn, cH = cs.cHit / cs.cn;
  const ct = r.calT, tS = ct.sShown / ct.sn, tH = ct.sHit / ct.sn;
  check(ct.sn > 400 && Math.abs(tS - tH) < 0.05 && tH > sH + 0.04, 'tells (1B): with their approach and arm in her read, the likeliest shot shows at ' + (tS * 100).toFixed(0) + '% and comes ' + (tH * 100).toFixed(0) + '% of ' + ct.sn + ' (' + (sH * 100).toFixed(0) + '% with the tells off)');
  check(cs.sn > 400 && Math.abs(sS - sH) < 0.05 && sH > cs.hab / cs.sn - 0.01, 'an honest read of their shot (tells off; since Dec 15 hitters rarely switch late, so it is her read of their habits): the likeliest shot shows at ' + (sS * 100).toFixed(0) + '% and comes ' + (sH * 100).toFixed(0) + '% of ' + cs.sn + ' (her read of habits alone: ' + (cs.hab / cs.sn * 100).toFixed(0) + '%)');
  check(cs.cn > 200 && Math.abs(cS - cH) < 0.06, 'an honest read of their block: the likeliest call shows at ' + (cS * 100).toFixed(0) + '% and comes ' + (cH * 100).toFixed(0) + '% of ' + cs.cn);
  const hb = r.hab, hS = hb.shown / hb.n, hH = hb.hit / hb.n;
  check(hb.n > 150 && hH > sH + 0.15 && Math.abs(hS - hH) < 0.08, 'habits by level (1C): against 12-year-olds her likeliest shot comes ' + (hH * 100).toFixed(0) + '% of ' + hb.n + ' (shown at ' + (hS * 100).toFixed(0) + '%), against pros ' + (sH * 100).toFixed(0) + '%');
  check(r.lrn.n0 > 5 && r.lrn.n1 > 20 && r.lrn.s1 / r.lrn.n1 < 0.8 * r.lrn.s0 / r.lrn.n0, 'her read sharpens in the match (2B): the doubt in her read of a hitter she has not seen yet is ' + (r.lrn.s0 / r.lrn.n0).toFixed(3) + ', after 8 or more of her shots ' + (r.lrn.s1 / r.lrn.n1).toFixed(3));
  const fo = r.fo;
  check(fo.n > 80 && fo.sharper === fo.n && fo.same > 0.8 * fo.n && fo.adj[1] / fo.att[1] > fo.adj[0] / fo.att[0] + 0.03, 'What if on her attack (12C): her block read got sharper on ' + fo.sharper + ' of ' + fo.n + ' and a second look changed nothing; she saw the block move on ' + fo.adj[1] + ' of ' + fo.att[1] + ' attacks with it, ' + fo.adj[0] + ' of ' + fo.att[0] + ' without');
  check(r.nk.n > 10 && r.nk.same && r.nk.sd1 < 0.8 * r.nk.sd0, 'scouting notes (2C): her first reads of a team she knows are sharper (doubt ' + (r.nk.sd0 / r.nk.n).toFixed(3) + ' without notes, ' + (r.nk.sd1 / r.nk.n).toFixed(3) + ' with) and the matches are the same');
  const odTxt = (B) => ['err', 'blk', 'kill', 'up'].map((k) => k + ' ' + (100 * (B.p[k] || 0) / B.n).toFixed(1) + '/' + (100 * (B.a[k] || 0) / B.n).toFixed(1)).join(', ');
  const odGap = (B) => Math.max.apply(null, ['err', 'blk', 'kill', 'up'].map((k) => Math.abs((B.p[k] || 0) - (B.a[k] || 0)) / B.n));
  check(r.od.same && !r.od.threw, 'her odds (3B): worked out at every decision they draw no dice and change nothing (4 matches, 12U to elite)');
  check(r.od.def.n > 1500 && r.od.atk.n > 500 && odGap(r.od.def) < 0.04 && odGap(r.od.atk) < 0.05, 'her odds are honest (shown/real %, 140 pro matches): on defense ' + odTxt(r.od.def) + ' over ' + r.od.def.n + ' attacks; on her attack ' + odTxt(r.od.atk) + ' over ' + r.od.atk.n);
  check(r.lt.n > 50 && r.lt.bad === 0 && r.lt.up[0] / r.lt.sw[0] > r.lt.up[1] / r.lt.sw[1] + 0.03, 'late second move (2D): only on switched shots and within ' + 'its limit (' + r.lt.n + ' moves, ' + r.lt.bad + ' wrong); switched shots kept up ' + (100 * r.lt.up[0] / r.lt.sw[0]).toFixed(0) + '% of ' + r.lt.sw[0] + ' with it, ' + (100 * r.lt.up[1] / r.lt.sw[1]).toFixed(0) + '% of ' + r.lt.sw[1] + ' without');
  const sbP = (w) => r.sb.adj[w] / r.sb.att[w];
  check(sbP(0) < 0.2 && sbP(0) < sbP(1) - 0.1 && sbP(1) > sbP(2) + 0.03, 'late switches are rare (Eli, Dec 15): pro hitters change their shot on ' + (100 * sbP(0)).toFixed(0) + '% of ' + r.sb.att[0] + ' attacks; with all of the seeing back ' + (100 * sbP(1)).toFixed(0) + '%, and ' + (100 * sbP(2)).toFixed(0) + '% with the block shown no earlier (5B)');
  check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  if (r.bad.length) console.log('  first problems: ' + r.bad.join('\n                  '));

  await browser.close(); srv.close();
  if (fails.length) { console.log('\n' + fails.length + ' check(s) failed'); process.exit(1); }
  console.log('\nAll key-rally checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
