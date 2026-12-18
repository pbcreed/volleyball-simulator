// Key rally predictions (Key Rallies K5, "what if"): a prediction plays copies of the rally from the decision she is
// looking at, on dice of its own and from what she can see.
//  1. A copy stands exactly where she stands: replayed with the match's dice and her real choice, it ends the rally
//     exactly as the match does (or reaches her next decision exactly as the match does).
//  2. Predictions never touch the real match: the match, its dice and every player object are identical whether
//     0 or many predictions ran at every decision.
//  3. Asking again reveals nothing new: the same what-if always gives the same copies.
//  4. No peeking: at a defend decision the copies' shots follow her read of the hitter, not the shot the engine already
//     drew. The share of copies using the true shot matches her read's share for it.
//  5. A copy that sets their shot or their block call plays that answer (the ghost uses it for her read's likeliest one).
//     A shot it sets is hit as set: no switch on seeing the block, and a swing is a full swing (Eli, Dec 17).
//  6. The ghost (Eli, Dec 8, choice 3A, krLikely): the same pick always gives the same ghost, it plays to the end of the
//     point, and their shot in it is the one her read rates likeliest.
//  7. An unmoved defender stays where she stands (choice 6A): the screen's choice sends her current spot, and the attack
//     is played with her exactly there (Volleyball IQ doesn't move her).
// Run: node tests/key-rally-predict.js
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
    var note = function (k, msg) { out[k] = (out[k] || 0) + 1; if (out.bad.length < 12) out.bad.push(k + ': ' + msg); };
    var teams = function (seed, tv, g, age) { var keep = rnd; rnd = lcg(seed); try { return { us: makeOpp(tv, 2, 'A / B', { g: g, age: age, spec: !age }), them: makeOpp(tv, 2, 'C / D', { g: g, age: age, spec: !age }) }; } finally { rnd = keep; } };
    var plan = function (age, g) { return { serve: 'weak', off: 'balanced', venue: 'beach', net: netOf(g, age), age: age, spatial: true }; };
    var strip = function (M) { return JSON.stringify({ r: M.rallies, s: M.sets, res: M.res, line: M.line }); };
    var pls = function (M) { return JSON.stringify(M.us.concat(M.them), function (k, v) { return k === '_lock' ? (v ? v.n : null) : v; }); };
    var cases = [[1, 3.4, 'f', 14], [2, 6.25, 'f', null], [3, 8.25, 'f', null], [4, 9.5, 'm', null], [5, 8.25, 'm', null], [6, 4.8, 'f', 16]];
    // one key rally, as the screen runs it: an automatic match, then rally k taken from the state after rally k - 1
    var setup = function (c, k, ci) {
      var t = teams(c[0], c[1], c[2], c[3]), P = plan(c[3], c[2]), M = seededSim(t.us, t.them, 2, P, 'best3', 7300 + c[0]);
      k = Math.min(k, M.rallies.length - 1);
      var from = k ? { r: M.rallies[k - 1], rallies: M.rallies.slice(0, k), forceTO: false } : null, seed = k ? hashN('t:' + c[0] + ':' + k) : M.seed;
      var src = { us: krSnap(t.us), them: krSnap(t.them), fmt: 2, plan: JSON.parse(JSON.stringify(P)), len: 'best3', seed: seed, from: from && { r: from.r, rallies: from.rallies.slice(), forceTO: false }, k: k, ci: ci };
      var drv = krMatch(t.us, t.them, 2, P, 'best3', seed, from, ci, function (n) { return n === k; });
      return { drv: drv, src: src, k: k };
    };
    var pickRandom = function (R) { return function (d) {
      var ch = {};
      if (d.options.length) ch.tech = d.options[Math.floor(R() * d.options.length)].id;
      if (d.kind === 'serve' && d.aims) ch.aim = d.aims[Math.floor(R() * d.aims.length)];
      if (d.area) ch.spot = krClamp(d.area, { u: (d.area.u != null ? d.area.u : (d.area.u0 + d.area.u1) / 2) + (R() - 0.5) * 3, v: (d.area.v != null ? d.area.v : 0) + (R() - 0.5) * 3 });
      if (d.aims && d.kind !== 'serve' && ch.tech && d.aims[ch.tech]) ch.aim = { u: d.aims[ch.tech].u + (R() - 0.5), v: d.aims[ch.tech].v + (R() - 0.5) };
      return ch;
    }; };
    // play rally k to its end; at each decision call onD(d, choice) before committing
    var playRally = function (S, pickFn, onD) {
      var drv = S.drv, g = 0; drv.next();
      while (drv.M.rallies.length <= S.k && g++ < 400) { var d = drv.decision(); if (!d) { drv.next(); continue; } var ch = pickFn(d); if (onD) onD(d, ch); drv.commit(d, ch); }
      return drv;
    };

    // 1. fidelity: a copy with the match's dice and her real choice ends exactly as the match
    var fid = { n: 0, bad: 0 };
    cases.forEach(function (c, ci) {
      [3, 9, 17, 26, 33].forEach(function (k, j) {
        var S = setup(c, k, (ci + j) % 2), R = lcg(c[0] * 100 + k), pend = [];
        var drv = playRally(S, pickRandom(R), function (d, ch) { pend.push({ d: d, len: d.ev.length, p: krPredict(S.src, S.drv.kr.log, d, ch, { exact: true, n: 1 }) }); });
        var real = drv.M.rallies[S.k];
        pend.forEach(function (x, i) {
          fid.n++;
          var run = x.p.runs[0], nx = pend[i + 1];
          var same = x.p.ok && run && (run.end === 'on' ? nx && run.d.kind === nx.d.kind && run.d.n === nx.d.n && run.ev.length + x.len === nx.len : !nx && JSON.stringify(run.r.ev) === JSON.stringify(real.ev) && run.r.win === real.win);
          if (!same) { fid.bad++; var why = !run ? 'no run' : run.end === 'on' ? 'on ' + (nx ? nx.d.kind : 'none') + ' ' + run.ev.length + '+' + x.len + ' vs ' + (nx && nx.len) : (nx ? 'ended early' : 'ev ' + (function(){ var a = run.r.ev, b = real.ev; for (var q = 0; q < Math.max(a.length, b.length); q++) if (JSON.stringify(a[q]) !== JSON.stringify(b[q])) return q + ': ' + Object.keys(Object.assign({}, a[q], b[q])).filter(function (kk) { return JSON.stringify(a[q] && a[q][kk]) !== JSON.stringify(b[q] && b[q][kk]); }).map(function (kk) { return kk + '=' + JSON.stringify(a[q] && a[q][kk]) + '/' + JSON.stringify(b[q] && b[q][kk]); }).join(' '); return 'win'; })()); note('fidelity', 'case ' + c[0] + ' rally ' + k + ' ' + x.d.kind + ' ' + x.d.n + ': ' + why); }
        });
      });
    });
    out.fid = fid;

    // 2 and 3. no disturbance, and asking again is the same
    var dist = { n: 0, same: true, again: true, preds: 0 };
    cases.forEach(function (c, ci) {
      [5, 14, 23].forEach(function (k) {
        var A = setup(c, k, ci % 2), B = setup(c, k, ci % 2), RA = lcg(c[0] + k * 7), RB = lcg(c[0] + k * 7);
        var dA = playRally(A, pickRandom(RA));
        var dB = playRally(B, pickRandom(RB), function (d, ch) {
          var opts = [{}, ch, { force: null }];
          var p1 = krPredict(B.src, B.drv.kr.log, d, ch, { n: 6 }), p2 = krPredict(B.src, B.drv.kr.log, d, ch, { n: 6 });
          if (JSON.stringify(p1) !== JSON.stringify(p2)) dist.again = false;
          krPredict(B.src, B.drv.kr.log, d, {}, { n: 4 }); dist.preds += 3;
        });
        // and the rest of the match
        var g = 0; while (!dA.M.res && g++ < 5000) dA.next(); g = 0; while (!dB.M.res && g++ < 5000) dB.next();
        dist.n++;
        if (strip(dA.M) !== strip(dB.M) || pls(dA.M) !== pls(dB.M)) { dist.same = false; note('disturbed', 'case ' + c[0] + ' rally ' + k); }
      });
    });
    out.dist = dist;

    // 4 and 5. no peeking at a defend decision, and opponent answers
    var peek = { n: 0, truth: 0, read: 0 }, force = { def: 0, defHit: 0, free: 0, freeHit: 0, atk: 0, atkHit: 0 }, likely = { n: 0, again: true, full: 0, top: 0 };
    cases.forEach(function (c, ci) {
      for (var k = 2; k < 40; k += 1) {
        var S = setup(c, k, (ci + k) % 2);
        playRally(S, function (d) { return d._ai; }, function (d, ch) {
          if (d.kind === 'defend' && d.see && d.see.shots) {
            var L1 = krLikely(S.src, S.drv.kr.log, d, ch, { n: 12 }), L2 = krLikely(S.src, S.drv.kr.log, d, ch, { n: 12 });
            likely.n++;
            if (!L1.ok || JSON.stringify(L1.run.ev) !== JSON.stringify(L2.run.ev)) likely.again = false;
            if (L1.run && L1.run.end !== 'on') likely.full++;
            var la = L1.run && L1.run.ev.filter(function (e) { return e.a === 'attack'; })[0];
            if (L1.top && la && la.dir === L1.top.id) likely.top++;
            var truth = null;   // the shot the engine drew: what the match's own continuation plays
            var ex = krPredict(S.src, S.drv.kr.log, d, ch, { exact: true, n: 1 }).runs[0];
            var aE = ex && ex.ev.filter(function (e) { return e.a === 'attack'; })[0]; truth = aE && aE.dir;
            var p = krPredict(S.src, S.drv.kr.log, d, ch, { n: 16 });
            var dirs = p.runs.map(function (run) { var a = run.ev.filter(function (e) { return e.a === 'attack'; })[0]; return a && !a.adj ? a.dir : null; }).filter(function (x) { return x; });   // like the true shot: only copies whose hitter kept her shot (one changed after seeing the block says nothing of the draw)
            if (truth && !aE.adj && dirs.length) { peek.n++; peek.truth += dirs.filter(function (x) { return x === truth; }).length / dirs.length; peek.read += d.see.shots[truth] || 0; }
            var fs = Object.keys(d.see.shots)[0], pf = krPredict(S.src, S.drv.kr.log, d, ch, { n: 8, force: { shots: fs } });
            force.def += pf.runs.length; force.defHit += pf.runs.filter(function (run) { var a = run.ev.filter(function (e) { return e.a === 'attack'; })[0]; return a && a.dir === fs; }).length;
            pf.runs.forEach(function (run) { var a = run.ev.filter(function (e) { return e.a === 'attack'; })[0]; if (a && !a.adj) { force.free++; if (a.dir === fs) force.freeHit++; } if (a && a.shot === 'swing' && a.dir === fs) { force.sw = (force.sw || 0) + 1; if (a.soft) force.soft = (force.soft || 0) + 1; } });
          }
          if (d.kind === 'attack' && d.see && d.see.calls) {
            var fc = Object.keys(d.see.calls)[0], pa = krPredict(S.src, S.drv.kr.log, d, ch, { n: 8, force: { calls: fc } });
            force.atk += pa.runs.length; force.atkHit += pa.runs.filter(function (run) { var b = run.ev.filter(function (e) { return e.a === 'attack'; })[0]; return b && b.call === fc; }).length;
          }
        });
      }
    });
    out.peek = peek; out.force = force; out.likely = likely;

    // 7. an unmoved defender stays where she stands (the screen's own krChoice, as Commit sends it)
    var six = { n: 0, sent: 0, kept: 0 };
    cases.forEach(function (c, ci) {
      for (var k = 2; k < 40; k += 1) {   // every rally (every other one before Dec 14: engine changes left 10 cases, too few)
        var S = setup(c, k, (ci + k) % 2), st = S.src.from && S.src.from.r.state, c0 = st && st.flip ? 1 : 0, mine = [];
        playRally(S, function (d) {
          if (!(d.kind === 'defend' && d.info.role === 'defend' && d.area)) return d._ai;
          var keep = play, ch6, here;
          play = { kr: { sel: { tech: null, aim: null, spot: null, seam: null, hes: false }, ci: S.src.ci, cs: [c0, 1 - c0] } };
          try { ch6 = krChoice(d, play.kr.sel); here = krClamp(d.area, spLoc(c0, spPosAt(d.now.tl, 0, S.src.ci, d.now.t))); } finally { play = keep; }   // here: where she stands, or the nearest spot she can stop at when she is still moving
          six.n++; if (ch6.spot && Math.abs(ch6.spot.u - here.u) + Math.abs(ch6.spot.v - here.v) < 1e-6) six.sent++;
          mine.push({ at: d.ev.length, spot: ch6.spot });
          return ch6;
        });
        var R0 = S.drv.M.rallies[S.k];
        mine.forEach(function (m) {
          var a = R0 && R0.ev.slice(m.at).filter(function (e) { return e.a === 'attack'; })[0], got = a && a.spAt && a.spAt['d0' + S.src.ci];
          if (got && m.spot && Math.abs(got.u - m.spot.u) + Math.abs(got.v - m.spot.v) < 1e-6) six.kept++; else note('stays', 'case ' + c[0] + ' rally ' + k + ': ' + JSON.stringify(got) + ' vs ' + JSON.stringify(m.spot));
        });
      }
    });
    out.six = six;
    return out;
  })()`));

  console.log('Key rally predictions');
  check(r.fid.n > 40 && r.fid.bad === 0, 'a copy stands exactly where she stands: with the match dice it plays out as the match does (' + r.fid.n + ' decisions' + (r.fid.bad ? ', ' + r.fid.bad + ' differ' : '') + ')');
  check(r.dist.same && r.dist.n === 18, 'predictions never touch the real match: rallies, dice and players identical with and without ' + r.dist.preds + ' predictions');
  check(r.dist.again, 'asking the same what-if again gives the same copies');
  const pt = r.peek.truth / r.peek.n, pr = r.peek.read / r.peek.n;
  check(r.peek.n > 20 && Math.abs(pt - pr) < 0.06, 'no peeking: at ' + r.peek.n + ' defend decisions the copies use the true shot ' + (pt * 100).toFixed(1) + '% of the time, her read gives it ' + (pr * 100).toFixed(1) + '%');
  // every copy where the hitter didn't change her mind after reading the block hits the shot the what-if set; changing it
  // stays the exception (since Dec 9 opponents also carry shaky early shots, so they have a little more to switch to)
  check(r.force.def > 40 && r.force.free === r.force.def && r.force.defHit === r.force.def, 'opponent answers: their shot set by the what-if is the one hit in all ' + r.force.defHit + ' of ' + r.force.def + ' copies; the read already counts hitters who see the block, so the ghost never switches (Eli, Dec 17)');
  check(r.force.sw > 0 && !r.force.soft, 'a swing set by the what-if is a full swing in all ' + r.force.sw + ' copies (Eli, Dec 17: the ghost did not do the full swing her read showed)');
  check(r.force.atk > 20, 'opponent answers on her attack ran ' + r.force.atk + ' copies');
  check(r.likely.n > 20 && r.likely.again, 'the ghost: the same pick always gives the same likeliest play (' + r.likely.n + ' defend decisions)');
  check(r.likely.full === r.likely.n, 'the ghost plays to the end of the point (' + r.likely.full + ' of ' + r.likely.n + ')');
  check(r.likely.top / r.likely.n > 0.6, 'the ghost\'s shot is the one her read rates likeliest in ' + r.likely.top + ' of ' + r.likely.n + ' (the hitter can still change it after reading the block)');
  check(r.six.n > 10 && r.six.sent === r.six.n && r.six.kept === r.six.n, 'an unmoved defender stays where she stands: her spot sent ' + r.six.sent + ' and kept in the attack ' + r.six.kept + ' of ' + r.six.n + ' times');
  check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  if (r.bad.length) console.log('  first problems: ' + r.bad.join('\n                  '));

  await browser.close(); srv.close();
  if (fails.length) { console.log('\n' + fails.length + ' check(s) failed'); process.exit(1); }
  console.log('\nAll key-rally prediction checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
