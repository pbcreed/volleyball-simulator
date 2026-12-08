// Spatial rally model (Key Rallies K1): the hidden physical layer under a rally.
//  1. With every player on AI it changes nothing: the same seed gives exactly the same match with and without it.
//  2. Its timelines obey physics: nobody runs faster or accelerates harder than their body allows, the ball flies on its
//     computed path from contact to contact, every contact happens within reach of the player who makes it, balls that cross
//     the net clear it, kills land in, errors land out, and building a timeline draws no match dice.
//  3. Standing somewhere other than the AI's spot changes the odds the right way (the Key Rallies hook):
//     out of position passes, digs and blocks get worse; at the AI's own spot nothing changes.
// Run: node tests/spatial.js
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');

const PORT = 3995;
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
    // these are checks of the spatial layer itself, under the classic AI (iq: false). Volleyball IQ, the doubles default since
    // Key Rallies K4c, moves players on the spatial model and has its own checks in tests/ai-iq.js.
    var plan = function (age, g, extra) { return Object.assign({ serve: 'weak', off: 'balanced', venue: 'beach', net: netOf(g, age), age: age, iq: false }, extra || {}); };
    var strip = function (M) { return JSON.stringify({ r: M.rallies, s: M.sets, res: M.res, line: M.line }, function (k, v) { return k === 'tl' ? undefined : v; }); };
    var cases = [[1, 1.75, 'f', 12], [2, 3.4, 'f', 14], [3, 6.25, 'f', null], [4, 8.25, 'f', null], [5, 9.5, 'f', null], [6, 8.25, 'm', null], [7, 9.5, 'm', null], [8, 4.8, 'f', 16]];

    // 1. parity: the spatial layer never changes a result
    out.parity = cases.every(function (c) {
      var a = teams(c[0], c[1], c[2], c[3]), b = teams(c[0], c[1], c[2], c[3]);
      var Ma = seededSim(a.us, a.them, 2, plan(c[3], c[2]), 'best3', 9000 + c[0]), Mb = seededSim(b.us, b.them, 2, plan(c[3], c[2], { spatial: true }), 'best3', 9000 + c[0]);
      return strip(Ma) === strip(Mb) && Mb.rallies.every(function (x) { return x.tl; });
    });

    // 2. physics over many rallies (ages, bodies, men, wind)
    var n = 0, durs = [], kinds = {}, serveT = {}, M2s = [];
    for (var m = 0; m < 24; m++) {
      var c = cases[m % cases.length], t = teams(100 + m, c[1], c[2], c[3]);
      var M2 = seededSim(t.us, t.them, 2, plan(c[3], c[2], { spatial: true }), 'best3', 7000 + m); M2s.push(M2);
      var bodies = [t.us.map(function (p) { return spBody(p, plan(c[3], c[2])); }), t.them.map(function (p) { return spBody(p, plan(c[3], c[2])); })];
      M2.rallies.forEach(function (rl, ri) {
        var tl = rl.tl, id = m + '/' + ri; n++;
        if (!tl || !(tl.end > 0) || !tl.fl.length) { note('noTimeline', id); return; }
        durs.push(tl.end - 0.9);
        // movement within the body's limits, in order and continuous
        [0, 1].forEach(function (s) { [0, 1].forEach(function (i) {
          var px = tl.start[s][i].x, py = tl.start[s][i].y, pt = 0;
          tl.segs[s][i].forEach(function (g) {
            var d = Math.sqrt((g.x1 - g.x0) * (g.x1 - g.x0) + (g.y1 - g.y0) * (g.y1 - g.y0));
            if (g.t1 < g.t0 - 1e-9 || g.t0 < pt - 1e-6) note('order', id + ' ' + s + i + ' ' + g.act);
            if (Math.abs(g.x0 - px) > 1e-6 || Math.abs(g.y0 - py) > 1e-6) note('jump', id + ' ' + s + i + ' ' + g.act);
            if (d > spCovered(bodies[s][i], g.t1 - g.t0) + 1e-6) note('tooFast', id + ' ' + s + i + ' ' + g.act + ' ' + d.toFixed(2) + ' m in ' + (g.t1 - g.t0).toFixed(2) + ' s');
            px = g.x1; py = g.y1; pt = g.t1;
          });
        }); });
        // the ball: each flight starts and ends where it says, on time
        tl.fl.forEach(function (f, j) {
          var a0 = spAt(f, 0), a1 = spAt(f, f.T);
          if (!(f.T > 0) || Math.abs(a1.x - f.p1.x) > 0.01 || Math.abs(a1.y - f.p1.y) > 0.01 || Math.abs(a1.z - f.p1.z) > 0.01 || Math.abs(a0.x - f.p0.x) > 1e-9) note('flight', id + ' ' + f.k);
          if (j && f.t0 < tl.fl[j - 1].t0 - 1e-9) note('clock', id);
          kinds[f.k] = (kinds[f.k] || 0) + 1;
          var c2 = spNetCross(f), legal = ['serr', 'aerr', 'block', 'touch', 'joust', 'stuff', 'tool', 'shank', 'let'].indexOf(f.k) < 0 && !f.rb;   // rb: starts at the net (off a block or the tape)
          if (c2 && legal && c2.z < tl.net + 0.1) note('net', id + ' ' + f.k + ' crosses at ' + c2.z.toFixed(2) + ' m (net ' + tl.net + ')');
        });
        // contacts: within reach, at a height the player can get to, and the ball is there at that moment
        tl.acts.forEach(function (a) {
          if (a.a === 'block jump') return;
          var P = spPosAt(tl, a.s, a.i, a.t), d = Math.sqrt((P.x - a.x) * (P.x - a.x) + (P.y - a.y) * (P.y - a.y)), B = bodies[a.s][a.i];
          if (d > 2.0) note('reach', id + ' ' + a.a + ' ' + d.toFixed(2) + ' m');
          if ((a.a === 'attack' || a.a === 'block' || a.a === 'joust') && a.z > B.touch + 0.05) note('height', id + ' ' + a.a + ' ' + a.z.toFixed(2) + ' > ' + B.touch.toFixed(2));
          var b2 = spBallAt(tl, a.t);
          if (!b2 || Math.abs(b2.x - a.x) > 0.02 || Math.abs(b2.y - a.y) > 0.02) note('ballThere', id + ' ' + a.a);
        });
        // outcomes: where the ball ends up
        var last = rl.ev[rl.ev.length - 1], lf = tl.fl[tl.fl.length - 1], L = lf && lf.p1;
        var inC = function (side) { var q = spLoc(tl.cs[side], L); return q.u >= -0.01 && q.u <= 8.01 && Math.abs(q.v) <= 4.01; };
        var dSide = function () { for (var k = rl.ev.length - 1; k >= 0; k--) if (rl.ev[k].a === 'attack') return 1 - rl.ev[k].s; return -1; };
        if (last.a === 'kill' && !last.tool && !last.shankLost && lf.k === 'kill' && !(L.z === 0 && inC(dSide()))) note('killIn', id);
        if (last.a === 'aerr' && L.z === 0 && inC(dSide())) note('errOut', id);
        if (last.a === 'serr' && L.z === 0 && inC(1 - rl.ev[0].s)) note('serveOut', id);
        if (last.a === 'ace' && !(L.z === 0 && inC(1 - rl.ev[0].s))) note('aceIn', id);
        if (rl.ev[0].type) { var sf = tl.fl[0]; if (rl.ev[1] && rl.ev[1].a === 'pass') (serveT[rl.ev[0].type] = serveT[rl.ev[0].type] || []).push(sf.T); }
      });
    }
    out.rallies = n; out.kinds = kinds;
    durs.sort(function (a, b) { return a - b; });
    out.meanRally = durs.reduce(function (a, v) { return a + v; }, 0) / durs.length;
    out.serveT = {}; Object.keys(serveT).forEach(function (k) { var a = serveT[k]; out.serveT[k] = a.reduce(function (x, v) { return x + v; }, 0) / a.length; });
    // the same rally builds the same timeline, and building it draws no match dice
    var M3 = M2s[3], rl3 = M3.rallies[10], T3 = [{ ps: M3.us, side: 0, cs: rl3.tl.cs[0] }, { ps: M3.them, side: 1, cs: rl3.tl.cs[1] }];
    rnd = lcg(55); var ref = [rnd(), rnd(), rnd()].join(); rnd = lcg(55);
    var keepEnv = ENV; ENV = M3.env;
    var again = spBuild(rl3.ev, T3, plan(null, 'f', { spatial: true }), 2, rl3.tl.seed);
    ENV = keepEnv;
    out.noDice = [rnd(), rnd(), rnd()].join() === ref;
    out.sameTimeline = JSON.stringify(again) === JSON.stringify(rl3.tl);

    // 3. out of position: the hook changes the odds the right way, and not at all at the AI's spot
    var t4 = teams(41, 8.25, 'f', null), Tm = [{ ps: t4.us, side: 0, cs: 0 }, { ps: t4.them, side: 1, cs: 1 }];
    t4.us.concat(t4.them).forEach(abPrep);
    var spAI = { at: { r00: spLoc(0, spRecvPt(0, 0)) }, plan: plan(null, 'f') };
    out.recvAtSpot = spRecvAdj(spAI, Tm, 0, 0, 'deep', 'float', 0);
    out.recvFar = spRecvAdj({ at: { r00: { u: 1, v: 3.5 } }, plan: plan(null, 'f') }, Tm, 0, 0, 'deep', 'float', 0);
    out.recvDeep = spRecvAdj({ at: { r00: { u: 7.2, v: -2.4 } }, plan: plan(null, 'f') }, Tm, 0, 0, 'deep', 'topspin', 0);
    // Eli, Dec 8 (2C): servers lean toward the sand a receiver leaves open, as far as their zone serving lets them
    var zs = ['body', 'deep', 'short', 'seam', 'line'], atNet = { at: { r00: { u: 1, v: -2 } }, plan: plan(null, 'f') };
    out.gapAtSpot = spGapW(spAI, Tm, 0, 0, zs, 'float', 0, 1);
    out.gapNet = spGapW(atNet, Tm, 0, 0, zs, 'float', 0, 1);
    out.gapNoSkill = spGapW(atNet, Tm, 0, 0, zs, 'float', 0, 0);
    var hp = spHitPt(1, 0, 'perfect'), std = spLoc(0, spDefPt(0, hp.y, 'cross', false)), bstd = spLoc(0, spBlockPt(0, hp, 'line'));
    out.digAtSpot = spCoverAdj({ at: { d01: std }, plan: plan(null, 'f') }, Tm, 1, 0, 1, 0, 'line', 'cross', 'cross', true, false).d;
    out.digFar = spCoverAdj({ at: { d01: { u: 6.5, v: -std.v } }, plan: plan(null, 'f') }, Tm, 1, 0, 1, 0, 'line', 'cross', 'cross', true, false).d;
    out.blockAtSpot = spCoverAdj({ at: { d00: bstd }, plan: plan(null, 'f') }, Tm, 1, 0, 1, 0, 'line', 'cross', 'line', true, false).b;
    out.blockOff = spCoverAdj({ at: { d00: { u: bstd.u, v: bstd.v + 2 } }, plan: plan(null, 'f') }, Tm, 1, 0, 1, 0, 'line', 'cross', 'line', true, false).b;
    // whole matches: our player 0 standing at the net when receiving gets aced more; our defenders out of position give up more kills
    var tally = function (extra, seed0) {
      var o = { serves: 0, aces: 0, poor: 0, att: 0, kills: 0 };
      for (var i = 0; i < 40; i++) {
        var tt = teams(500 + i, 8.25, 'f', null), M = seededSim(tt.us, tt.them, 2, plan(null, 'f', Object.assign({ spatial: true }, extra)), 'best3', seed0 + i);
        M.rallies.forEach(function (x) {
          var ev = x.ev; if (ev[0].s === 1 && ev[0].ti === 0) { o.serves++; if (ev[1] && (ev[1].a === 'ace' || ev[1].a === 'shank')) o.aces++; if (ev[1] && ev[1].a === 'pass' && ev[1].q === 0) o.poor++; }
          ev.forEach(function (e, j) { if (e.a === 'attack' && e.s === 1 && e.shot !== 'free') { o.att++; if (ev.slice(j + 1).some(function (f) { return f.a === 'kill'; }) && !ev.slice(j + 1).some(function (f) { return f.a === 'attack'; })) o.kills++; } });
        });
      }
      return o;
    };
    out.base = tally({}, 3100);
    out.badRecv = tally({ spAt: { r00: { u: 0.8, v: -3.6 } } }, 3100);
    out.badDef = tally({ spAt: { d00: { u: 7.8, v: 3.8 }, d01: { u: 7.8, v: -3.8 } } }, 3100);
    return out;
  })()`));

  check(r.parity, 'with every player on AI the spatial layer changes nothing (8 matches: 12U to elite, women and men)');
  check(!r.noTimeline, 'every doubles rally gets a timeline (' + r.rallies + ' rallies)');
  check(!r.tooFast && !r.order && !r.jump, 'nobody runs faster or accelerates harder than their body allows, and movement is continuous');
  check(!r.flight && !r.clock, 'the ball flies its computed path from contact to contact, in time order');
  check(!r.reach && !r.height && !r.ballThere, 'every contact is within reach, at a height the player can get to, with the ball there');
  check(!r.net, 'balls that cross the net clear it');
  check(!r.killIn && !r.errOut && !r.serveOut && !r.aceIn, 'kills and aces land in; attack and serve errors land out (or in the net)');
  check(r.meanRally > 5 && r.meanRally < 10, 'rallies last ' + r.meanRally.toFixed(1) + ' s from the serve on average (real elite women about 7 s, men about 9.5 s)');
  check(r.serveT.topspin < r.serveT.float && (r.serveT.sky || 9) > r.serveT.float, 'serve flight times: topspin ' + (r.serveT.topspin || 0).toFixed(2) + ' s, float ' + (r.serveT.float || 0).toFixed(2) + ' s, skyball ' + (r.serveT.sky || 0).toFixed(2) + ' s');
  check(r.noDice, 'building a timeline draws no match dice');
  check(r.sameTimeline, 'the same rally always builds the same timeline');
  var zsOk = function (o) { var ks = Object.keys(o.gapAtSpot); return ks.every(function (k) { return o.gapAtSpot[k] === 1 && o.gapNoSkill[k] === 1; }) && o.gapNet.deep > 3 && o.gapNet.deep <= 4; };
  check(zsOk(r), 'servers aim at open sand: no lean at her usual spot, deep served up to ' + r.gapNet.deep.toFixed(1) + 'x when she stands at the net, no lean without zone serving');
  check(r.recvAtSpot === 0 && r.recvFar < -3 && r.recvDeep > 0, 'receiving: at the AI spot no change (' + r.recvAtSpot + '), at the net for a deep serve worse (' + r.recvFar.toFixed(1) + '), already deep better (' + r.recvDeep.toFixed(1) + ')');
  check(r.digAtSpot === 0 && r.digFar < -5, 'digging a cross swing: at the AI spot no change, on the wrong side ' + r.digFar.toFixed(1) + ' points');
  check(r.blockAtSpot === 1 && r.blockOff < 0.5, 'blocking line: at the AI spot no change, 2 m off ' + r.blockOff.toFixed(2) + ' times the block chance');
  const rate = (a, b) => (100 * a / Math.max(1, b)).toFixed(1) + '%';
  check(r.badRecv.aces + r.badRecv.poor > r.base.aces + r.base.poor + 10, 'receiving from the net corner: aces + scramble passes against her ' + rate(r.base.aces + r.base.poor, r.base.serves) + ' -> ' + rate(r.badRecv.aces + r.badRecv.poor, r.badRecv.serves));
  check(r.badDef.kills / r.badDef.att > r.base.kills / r.base.att + 0.03, "defenders out of position: opponents' kill rate " + rate(r.base.kills, r.base.att) + ' -> ' + rate(r.badDef.kills, r.badDef.att));
  check(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  if (r.bad.length) console.log('  first problems: ' + r.bad.join('\n                  '));
  console.log('  flight kinds: ' + JSON.stringify(r.kinds));
  await browser.close(); srv.close();
  if (fails.length) { console.log('\n' + fails.length + ' spatial check(s) failed'); process.exit(1); }
  console.log('\nAll spatial checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
