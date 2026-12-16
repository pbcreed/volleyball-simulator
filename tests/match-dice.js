// Match dice (Key Rallies K0b): each match draws only its own dice, and screens never draw them.
//  1. A seeded match plays exactly the same way every time from its seed alone (seededSim, M.seed).
//  2. Running a match in its context leaves the outer dice and the shared match globals (ENV, PRESS, BIGV, FATN, SPM) untouched.
//  3. Playback (buildSegs: placement, sparks, shouts) and sprite canvases (sprC) draw no match dice,
//     and the same rally is laid out the same way every time it is shown.
//  4. Re-simulating the rest of a watched match (game plan, timeout, fired ability) uses dice derived from the match's seed,
//     so the same change at the same rally gives the same result.
//  5. A key rally match stores its seed, and with no rally taken the seed alone replays it.
// Run: node tests/match-dice.js
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');

const PORT = 3994;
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
    var out = {}, lcg = function (s) { return function () { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; };
    var draws = function (n) { var a = []; for (var i = 0; i < n; i++) a.push(rnd()); return a.join(','); };
    var teams = function (seed) { var keep = rnd; rnd = lcg(seed); try { return { us: makeOpp(6, 2, 'A / B', { g: 'f', spec: true }), them: makeOpp(6, 2, 'C / D', { g: 'f', spec: true }) }; } finally { rnd = keep; } };
    var plan = function () { return { serve: 'weak', off: 'balanced', venue: 'beach' }; };
    var strip = function (M) { return JSON.stringify({ r: M.rallies, s: M.sets, res: M.res, line: M.line, env: M.env }, function (k, v) { return k === 'spotScore' || k === 'keyMoment' ? undefined : v; }); };   // coached rallies also record where the score stood

    // 1. the seed alone replays a match
    var a = teams(7), b = teams(7), Ma = seededSim(a.us, a.them, 2, plan(), 'best3', 424242), Mb = seededSim(b.us, b.them, 2, plan(), 'best3', 424242);
    out.replay = strip(Ma) === strip(Mb) && Ma.seed === 424242 && Ma.rallies.length > 20;
    var c = teams(7), Mc = seededSim(c.us, c.them, 2, plan(), 'best3', 424243);
    out.otherSeed = strip(Mc) !== strip(Ma);

    // 2. outer dice and match globals untouched
    rnd = lcg(99); var ref = draws(5);
    rnd = lcg(99); var g0 = [ENV, PRESS, BIGV, FATN, SPM.ball];
    var d = teams(8); seededSim(d.us, d.them, 2, plan(), 'best3', 5150);
    out.outerDice = draws(5) === ref;
    out.globals = ENV === g0[0] && PRESS === g0[1] && BIGV === g0[2] && FATN === g0[3] && SPM.ball === g0[4];
    // without a seed, a watched match takes exactly one draw from the outer dice for its seed
    rnd = lcg(99); var e = teams(9); var Me = seededSim(e.us, e.them, 2, plan(), 'best3');
    out.oneDraw = Me.seed === Math.floor(lcg(99)() * 4294967296) && draws(4) === ref.split(',').slice(1).join(',');

    // 3. playback and sprite canvases draw no match dice; a rally is laid out the same way every time
    sceneInit(Ma.us, Ma.them, 2); arena.env = Ma.env;
    rnd = lcg(321); var ref2 = draws(5); rnd = lcg(321);
    var layout = function (rr2) { return JSON.stringify(buildSegs(rr2).map(function (s) { var o = {}; Object.keys(s).forEach(function (k) { if (typeof s[k] !== 'function' && k !== 'pts') o[k] = s[k]; }); return o; })); };
    var first = Ma.rallies.map(layout);
    for (var i = 0; i < 6; i++) sprC(Ma.us[0].look, '#d84', 'idle', 'mid');
    // the per-frame effects too (Dec 8: sand puffs and blowing sand drew match dice): a run, a take-off, a landing, a dive, wind
    var pl = arena.sides[0][0], env0 = arena.env;
    Object.assign(pl, { vx: 120, vd: 0, air: false, wasAir: false, stepT: 200 }); sandFx(pl, 16);
    pl.air = true; sandFx(pl, 16); pl.wasAir = true; pl.air = false; pl.peakJ = 30; sandFx(pl, 16);
    Object.assign(pl, { diveOn: true, diveT0: (arena.clock || 0) - 500, diveLanded: false }); sandFx(pl, 16); pl.diveOn = false;
    emitSand(pl.x, pl.d, 12, 1); arena.env = Object.assign({}, env0, { beach: true, str: 2, wind: 1 }); for (var w = 0; w < 8; w++) drawScene(); arena.env = env0;
    out.playbackDice = draws(5) === ref2;
    out.sameLayout = Ma.rallies.map(layout).join('|') === first.join('|');

    // 4. re-simulation from a rally uses dice derived from the match's seed
    var k = 30, base = function () { var t = teams(7); return seededSim(t.us, t.them, 2, plan(), 'best3', 424242); };
    var M1 = base(), M2 = base();
    var R1 = seededSim(M1.us, M1.them, 2, plan(), 'best3', resimSeed(M1, k, 'timeout'), { r: M1.rallies[k - 1], rallies: M1.rallies.slice(0, k), forceTO: true });
    var R2 = seededSim(M2.us, M2.them, 2, plan(), 'best3', resimSeed(M2, k, 'timeout'), { r: M2.rallies[k - 1], rallies: M2.rallies.slice(0, k), forceTO: true });
    out.resim = strip(R1) === strip(R2) && resimSeed(M1, k, 'timeout') !== resimSeed(M1, k, 'fire') && resimSeed(M1, k, 'timeout') !== resimSeed(M1, k + 1, 'timeout');

    // 6. a resumed match starts from the hidden player state recorded after the rally it resumes after (ability uses,
    //    Target Lock, Read & Erase), and ability learning counted from the discarded future is undone first, so the same
    //    players resumed twice from the same rally give the same match and the same learning (audit R8)
    var h = teams(7), lid = function () { return JSON.stringify(h.us.map(function (p) { return p.abRef; })); };
    h.us.forEach(function (p) { p.ab = {}; ABK.forEach(function (q) { if (!ABIL[q].base) p.ab[q] = 0.3; }); p.abRef = p.ab; });
    var ab0 = lid(), Mh = seededSim(h.us, h.them, 2, plan(), 'best3', 424242), abA = lid();
    var again = function () { return seededSim(h.us, h.them, 2, plan(), 'best3', resimSeed(Mh, k, 'timeout'), { r: Mh.rallies[k - 1], rallies: Mh.rallies.slice(0, k), forceTO: true }); };
    var S1 = again(), ab1 = lid(), S2 = again(), ab2 = lid();
    // fresh copies of the players that never played the discarded future, resumed from the same rally, give the same match too
    var f2 = teams(7); f2.us.forEach(function (p) { p.ab = {}; ABK.forEach(function (q) { if (!ABIL[q].base) p.ab[q] = 0.3; }); p.abRef = p.ab; });
    var S3 = seededSim(f2.us, f2.them, 2, plan(), 'best3', resimSeed(Mh, k, 'timeout'), { r: Mh.rallies[k - 1], rallies: Mh.rallies.slice(0, k), forceTO: true });
    out.resumeFresh = strip(S3) === strip(S1) && JSON.stringify(f2.us.map(function (p) { return p.abRef; })) === ab1;
    out.resumeTwice = abA !== ab0 && strip(S1) === strip(S2) && ab1 === ab2;
    out.hidRecorded = !!(Mh.rallies[k - 1].hid && Mh.rallies[k - 1].hid.length === 4 && Mh.rallies[k - 1].hid[0].u);

    // 5. a key rally match stores its seed; with no rally taken its seed replays it
    var f = teams(11), dr = krMatch(f.us, f.them, 2, plan(), 'best3', null, null, 0, function () { return false; });
    while (!dr.M.res) dr.next();
    var g = teams(11), Mg = seededSim(g.us, g.them, 2, plan(), 'best3', dr.seed);
    out.coachedSeed = typeof dr.seed === 'number' && dr.M.seed === dr.seed && strip(Mg) === strip(dr.M);
    return out;
  })()`));

  console.log('Match dice');
  check(r.replay, 'the seed alone replays a match exactly, and M.seed records it');
  check(r.otherSeed, 'a different seed plays a different match');
  check(r.outerDice, 'a match in its context leaves the outer dice untouched');
  check(r.globals, 'and leaves ENV, PRESS, BIGV, FATN and SPM as they were');
  check(r.oneDraw, 'a watched match without a seed takes exactly one outer draw for its seed');
  check(r.playbackDice, 'playback layout, sprite canvases and per-frame effects (sand, wind) draw no match dice');
  check(r.sameLayout, 'the same rally is laid out the same way every time it is shown');
  check(r.resim, 'a re-simulation uses dice derived from the seed, the rally and the change');
  check(r.hidRecorded, 'every rally records the hidden player state (ability uses, Target Lock, Read & Erase)');
  check(r.resumeTwice, 'resuming the same players twice from the same rally gives the same match and the same ability learning');
  check(r.resumeFresh, 'and it matches a resume by players who never played the discarded rest of the match');
  check(r.coachedSeed, 'a key rally match stores its seed, and with no rally taken the seed replays it');
  check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));

  await browser.close(); srv.close();
  if (fails.length) { console.log('\n' + fails.length + ' check(s) failed'); process.exit(1); }
  console.log('\nAll match-dice checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
