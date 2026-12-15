// Volleyball IQ (Key Rallies K4, plan.iq): players read the other side and act on it.
//  1. Off (plan.iq === false), nothing changes: the same seed gives exactly the classic match (and plan.iq does nothing without
//     the spatial model). Unset, it is on: since Key Rallies K4c every doubles match plays with volleyball IQ.
//  2. On, it is repeatable: the same seed gives the same match, timelines included.
//  3. No manual bonus: a scripted human who copies the AI in a key rally gets exactly the AI's match.
//  4. Timelines stay physical (speed limits, continuous movement, contacts within reach, ball at the contact).
//  5. Nobody reacts before they could have seen: after a serve or an attack, no player on the other side starts a move
//     before their reaction time has passed (IQ on and off). A blocker's jump in place, timed from the set, isn't a move.
//  6. The AI never sees the shot before it is hit: with the shot that is actually hit swapped for another (a test-only patch
//     that draws no dice), the block call and the defender's spot for that attack stay exactly the same.
//  7. Memory: when she hits line in every key rally, their blockers take line away more often with this match's memory
//     than without it.
//  8. The Simulator plays doubles with volleyball IQ unless its Decisions setting says Classic (old).
// Run: node tests/ai-iq.js
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { instrument } = require('./lib-career');

const PORT = 3987;
const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };

// the test-only patch for check 6: window.__dirX may swap the shot that is hit (it draws no dice); unset, nothing changes
const DRAW = 'var dir = chosenDir || pool[pick(pool, shotWeight)];';
let html = fs.readFileSync(path.join(__dirname, '..', 'game', 'index.html'), 'utf8');
if (html.split(DRAW).length !== 2) throw new Error('Patch target not found exactly once: ' + DRAW);
html = instrument(html.replace(DRAW, 'var dir = chosenDir || (function (d) { return window.__dirX ? window.__dirX(d, pool) : d; })(pool[pick(pool, shotWeight)]);'));

(async () => {
  const srv = await new Promise((ok) => { const s = http.createServer((q, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(html); }); s.listen(PORT, '127.0.0.1', () => ok(s)); });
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
    var plan = function (age, g, extra) { return Object.assign({ serve: 'weak', off: 'balanced', venue: 'beach', net: netOf(g, age), age: age }, extra || {}); };
    var IQP = { spatial: true, iq: true };
    var strip = function (M, keepTl) { return JSON.stringify({ r: M.rallies, s: M.sets, res: M.res, line: M.line }, function (k, v) { return (!keepTl && k === 'tl') || k === 'coached' || k === 'choice' || k === 'spotScore' || k === 'keyMoment' ? undefined : v; }); };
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

    // 1. off: the classic match, exactly
    out.off = cases.every(function (c) {
      var a = teams(c[0], c[1], c[2], c[3]), b = teams(c[0], c[1], c[2], c[3]), d = teams(c[0], c[1], c[2], c[3]);
      var Ma = seededSim(a.us, a.them, 2, plan(c[3], c[2], { iq: false }), 'best3', 8100 + c[0]);
      var Mb = seededSim(b.us, b.them, 2, plan(c[3], c[2], { spatial: true, iq: false }), 'best3', 8100 + c[0]);
      var Md = seededSim(d.us, d.them, 2, plan(c[3], c[2], { iq: true }), 'best3', 8100 + c[0]);
      return strip(Ma) === strip(Mb) && strip(Ma) === strip(Md);
    });
    // 1b. unset, it is on (K4c): the default doubles match is the volleyball IQ match, timelines included
    out.dflt = cases.every(function (c) {
      var a = teams(c[0], c[1], c[2], c[3]), b = teams(c[0], c[1], c[2], c[3]);
      return strip(seededSim(a.us, a.them, 2, plan(c[3], c[2]), 'best3', 8150 + c[0]), true) === strip(seededSim(b.us, b.them, 2, plan(c[3], c[2], IQP), 'best3', 8150 + c[0]), true);
    });

    // 2. on: repeatable, and it does play differently
    var differs = 0;
    out.repeat = cases.every(function (c) {
      var a = teams(c[0], c[1], c[2], c[3]), b = teams(c[0], c[1], c[2], c[3]), o = teams(c[0], c[1], c[2], c[3]);
      var Ma = seededSim(a.us, a.them, 2, plan(c[3], c[2], IQP), 'best3', 8200 + c[0]), Mb = seededSim(b.us, b.them, 2, plan(c[3], c[2], IQP), 'best3', 8200 + c[0]);
      if (strip(seededSim(o.us, o.them, 2, plan(c[3], c[2], { iq: false }), 'best3', 8200 + c[0])) !== strip(Ma)) differs++;
      return strip(Ma, true) === strip(Mb, true) && Ma.rallies.every(function (x) { return x.tl; });
    });
    out.differs = differs;

    // 3. a human copying the AI gets the AI's match
    var kinds = {};
    out.parity = cases.slice(0, 6).every(function (c, k) {
      var ci = k % 2, a = teams(c[0], c[1], c[2], c[3]), b = teams(c[0], c[1], c[2], c[3]);
      var Ma = seededSim(a.us, a.them, 2, plan(c[3], c[2], IQP), 'best3', 8300 + c[0]);
      var Mb = play(krMatch(b.us, b.them, 2, plan(c[3], c[2], IQP), 'best3', 8300 + c[0], null, ci), function (d) { return d._ai; }, function (d) { kinds[d.kind] = (kinds[d.kind] || 0) + 1; });
      return strip(Ma, true) === strip(Mb, true);
    });
    out.kinds = kinds;

    // 4 and 5. physical timelines; nobody moves before their reaction time after a serve or an attack
    var nR = 0, nW = 0;
    for (var m = 0; m < 12; m++) {
      var c = cases[m % cases.length], t = teams(400 + m, c[1], c[2], c[3]), pl = plan(c[3], c[2], m < 8 ? IQP : { spatial: true, iq: false });
      var M5 = seededSim(t.us, t.them, 2, pl, 'best3', 8400 + m);
      var bodies = [t.us.map(function (p) { return spBody(p, pl); }), t.them.map(function (p) { return spBody(p, pl); })];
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
          if (a.a !== 'block jump') {
            var P = spPosAt(tl, a.s, a.i, a.t), d = Math.sqrt((P.x - a.x) * (P.x - a.x) + (P.y - a.y) * (P.y - a.y));
            if (d > 2.0) note('reach', id + ' ' + a.a + ' ' + d.toFixed(2) + ' m');
            var b2 = spBallAt(tl, a.t);
            if (!b2 || Math.abs(b2.x - a.x) > 0.02 || Math.abs(b2.y - a.y) > 0.02) note('ballThere', id + ' ' + a.a);
          }
          if (a.a !== 'serve' && a.a !== 'attack') return;
          [0, 1].forEach(function (i) {
            nW++;
            // 2D (Dec 15): a defender making her late second move saw the switch as the hitter committed: she may start sooner by its head start
            tl.segs[1 - a.s][i].forEach(function (g) { if (Math.abs(g.x1 - g.x0) + Math.abs(g.y1 - g.y0) > 0.01 && g.t0 > a.t + 1e-6 && g.t0 < a.t + bodies[1 - a.s][i].react - (a.lt && a.lt.i === i ? a.lt.w : 0) - 1e-6) note('early', id + ' ' + a.a + ' ' + g.act + ' ' + (g.t0 - a.t).toFixed(2) + ' s after'); });
          });
        });
      });
    }
    out.phys = { rallies: nR, windows: nW };

    // 6. the shot actually hit stays hidden: swap it, and the first attack's call and defender spot don't change
    var first = function (M) { var ev = M.rallies[0].ev; for (var j = 0; j < ev.length; j++) if (ev[j].a === 'attack' && ev[j].shot !== 'free' && !ev[j].over) return ev[j]; return null; };
    // Eli, Dec 11 (1B): a hitter's approach and arm now tell something of her shot, so a defender's spot may follow the
    // shot through those tells and through nothing else. Checked two ways: with the tells off nothing changes at all,
    // and with them on nothing changes whenever the swapped shot shows the same tells. The block call never changes.
    var same = 0, swapped = 0, compared = 0, shaded = 0, tl = { n: 0, same: 0, call: 0, all: 0, moved: 0 };
    // 500 (300 before Dec 14): with truer tells (1C) fewer swapped shots show the same tells, so more are needed for 20
    for (var n2 = 0; n2 < 500; n2++) {
      var c2 = cases[2 + n2 % 5], t2a = teams(600 + n2, c2[1], c2[2], c2[3]), t2b = teams(600 + n2, c2[1], c2[2], c2[3]);
      window.__dirX = null;
      var A7 = first(seededSim(t2a.us, t2a.them, 2, plan(c2[3], c2[2], IQP), 'best3', 8600 + n2));
      window.__dirX = function (d, pool) { return pool.length > 1 ? pool[(pool.indexOf(d) + 1) % pool.length] : d; };
      var B7 = first(seededSim(t2b.us, t2b.them, 2, plan(c2[3], c2[2], IQP), 'best3', 8600 + n2));
      window.__dirX = null;
      if (!A7 || !B7) continue;
      tl.all++; if (A7.call === B7.call) tl.call++;
      var sameSpot = JSON.stringify(A7.spAt || null) === JSON.stringify(B7.spAt || null);
      if (A7.tl === B7.tl) { tl.n++; if (sameSpot) tl.same++; } else if (!sameSpot) tl.moved++;
    }
    out.tells = tl;
    var IQP0 = Object.assign({}, IQP, { iqOff: Object.assign({}, IQP.iqOff || {}, { tell: true }) });
    for (var n = 0; n < 300; n++) {
      var cc = cases[2 + n % 5], ta = teams(600 + n, cc[1], cc[2], cc[3]), tb = teams(600 + n, cc[1], cc[2], cc[3]);
      window.__dirX = null;
      var A6 = first(seededSim(ta.us, ta.them, 2, plan(cc[3], cc[2], IQP0), 'best3', 8600 + n));
      window.__dirX = function (d, pool) { return pool.length > 1 ? pool[(pool.indexOf(d) + 1) % pool.length] : d; };
      var B6 = first(seededSim(tb.us, tb.them, 2, plan(cc[3], cc[2], IQP0), 'best3', 8600 + n));
      window.__dirX = null;
      if (!A6 || !B6) continue;
      compared++;
      if (A6.dir !== B6.dir) swapped++;
      if (A6.spAt) shaded++;
      if (A6.call === B6.call && JSON.stringify(A6.spAt || null) === JSON.stringify(B6.spAt || null)) same++;
    }
    out.hidden = { compared: compared, same: same, swapped: swapped, shaded: shaded };

    // 7. memory: she hits line in every key rally; their blockers take line away more often when they remember
    var mem = {};
    ['on', 'off'].forEach(function (md) {
      var met = 0, tot = 0;
      for (var q = 0; q < 50; q++) {
        var t7 = teams(1900 + q, 8.25, 'f', null), pl7 = plan(null, 'f', md === 'on' ? IQP : { spatial: true, iq: true, iqOff: { mem: 1 } });
        var M7 = play(krMatch(t7.us, t7.them, 2, pl7, 'best3', 4000 + q, null, 0), function (d) {
          if ((d.kind === 'attack' || d.kind === 'adjust') && d.options.some(function (o) { return o.id === 'line'; })) return { tech: 'line', aim: null };
          return d._ai;
        });
        M7.rallies.forEach(function (x) { x.ev.forEach(function (e) { if (e.a === 'attack' && e.s === 0 && e.i === 0 && e.call && !e.over && e.dir === 'line') { tot++; if (CALLSET[e.call][0] === 'line') met++; } }); });
      }
      mem[md] = { share: met / Math.max(1, tot), n: tot };
    });
    out.mem = mem;
    return out;
  })()`));

  console.log('Volleyball IQ (Key Rallies K4)');
  check(r.off, 'off, nothing changes: the classic match exactly, 8 levels (and plan.iq alone, without the spatial model, does nothing)');
  check(r.dflt, 'unset, it is on: a doubles match with no IQ setting is exactly the volleyball IQ match, timelines included (8 levels)');
  check(r.repeat && r.differs >= 6, 'on, it is repeatable: the same seed gives the same match, timelines included; it plays differently from classic in ' + r.differs + ' of 8 matches');
  const kinds = Object.keys(r.kinds);
  check(r.parity && ['receive', 'serve', 'set', 'attack', 'defend'].every((k) => r.kinds[k] > 0), 'no manual bonus: a human copying the AI gets exactly the AI\'s match, timelines included (6 matches; ' + kinds.map((k) => k + ' ' + r.kinds[k]).join(', ') + ')');
  const phys = ['noTimeline', 'order', 'jump', 'tooFast', 'reach', 'ballThere', 'refused'].filter((k) => r[k]);
  check(!phys.length, 'timelines stay physical with IQ on (' + r.phys.rallies + ' rallies: speed limits, continuous movement, contacts within reach, ball at the contact)' + (phys.length ? ': ' + phys.map((k) => k + ' ' + r[k]).join(', ') : ''));
  check(!r.early, 'nobody reacts before they could have seen: no move starts within the reaction time after a serve or an attack (' + r.phys.windows + ' windows)' + (r.early ? ': ' + r.early + ' early' : ''));
  const h = r.hidden;
  check(r.tells.all >= 200 && r.tells.call === r.tells.all && r.tells.n >= 20 && r.tells.same === r.tells.n && r.tells.moved > 0, 'tells (1B): the shot shows only through the hitter\'s approach and arm: swapped for a shot with the same tells, the defender\'s spot is the same on ' + r.tells.same + ' of ' + r.tells.n + ' attacks; with other tells it moved on ' + r.tells.moved + '; the block call never changed (' + r.tells.call + ' of ' + r.tells.all + ')');
  check(h.compared >= 200 && h.same === h.compared && h.swapped >= 100 && h.shaded >= 30, 'the shot stays hidden until it is hit (tells off): with it swapped, the block call and the defender\'s spot stay the same (' + h.same + ' of ' + h.compared + ' attacks; the shot changed in ' + h.swapped + ', the defender shaded in ' + h.shaded + ')');
  check(r.mem.on.share >= r.mem.off.share + 0.05 && r.mem.on.n >= 400 && r.mem.off.n >= 400, 'memory: when she hits line every time, their blockers take line away on ' + (100 * r.mem.on.share).toFixed(1) + '% of her line shots with memory, ' + (100 * r.mem.off.share).toFixed(1) + '% without');
  if (r.bad.length) console.log('  details: ' + r.bad.join(' | '));

  // 8. the Simulator's Decisions setting
  await page.evaluate(() => { localStorage.clear(); });
  await page.goto('http://127.0.0.1:' + PORT + '/');
  await page.waitForFunction(() => window.RT);
  // the default: no setting touched, the match plays with volleyball IQ (its rallies carry timelines and the match's memory)
  const simMatch = async (iqSel) => {
    await page.locator('.mmList [data-mm="sim"]').click();
    await page.locator('[data-u="rand"]').click();
    if (iqSel) await page.selectOption('#planIQ', iqSel);
    await page.locator('#play').click();
    await page.locator('#skip').click();
    await page.waitForFunction(() => RT.ev('!!(play && play.M && play.M.res)'), null, { timeout: 30000 });
    const o = await page.evaluate(() => RT.ev('(function () { var M = play.M; return { fmt: current.fmt, iq: current.plan.iq, n: M.rallies.length, tl: M.rallies.every(function (r) { return r.tl; }), mem: M.rallies.some(function (r) { return r.state && r.state.mem; }) }; })()'));
    await page.goto('http://127.0.0.1:' + PORT + '/');
    await page.waitForFunction(() => window.RT);
    return o;
  };
  const dflt = await simMatch(null), classic = await simMatch('classic');
  check(dflt.fmt === 2 && dflt.iq !== false && dflt.n > 20 && dflt.tl && dflt.mem, 'the Simulator plays doubles with volleyball IQ by default (' + dflt.n + ' rallies, every one on the spatial model, with the match\'s memory)');
  check(classic.fmt === 2 && classic.iq === false && classic.n > 20 && !classic.tl && !classic.mem, 'its Decisions setting "Classic (old)" plays the old AI (' + classic.n + ' rallies, no spatial model)');
  check(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));

  await browser.close(); srv.close();
  if (fails.length) { console.log('\n' + fails.length + ' volleyball IQ check(s) failed'); process.exit(1); }
  console.log('\nAll volleyball IQ checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
