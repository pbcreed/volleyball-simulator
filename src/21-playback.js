  /* ---------- playback ---------- */
  var play = null, speed = 1, showTags = true, paused = false;
  try { showTags = localStorage.getItem('eli-career-tags') !== '0'; } catch (e) {}
  $('tagBtn').setAttribute('aria-pressed', String(showTags)); $('ticker').hidden = !showTags;
  var CALLN = { line: 1, angle: 2, fake3: 3, fake4: 4, pull: 5 }, CALLS2 = { line: 'block line', angle: 'block angle', fake3: 'fake cross, block line', fake4: 'fake line, block cross', pull: 'pull' };
  var tkT = 0;
  function sayPlay(t) { var el = $('tkPlay'); el.textContent = t; el.classList.remove('fade'); clearTimeout(tkT); tkT = setTimeout(function () { el.classList.add('fade'); }, 1800); }
  // the right-hand ticker; card: a block call's number, shown as the little card she flashes behind her back
  function sayCall(t, warn, card) {
    var el = $('tkCall'); el.textContent = t; el.className = warn ? 'warn' : '';
    if (card) { var k = document.createElement('b'); k.className = 'sigc tt'; k.textContent = card; k.setAttribute('data-tiph', 'Block call'); k.setAttribute('data-tip', 'The blocker flashes a card behind her back before the serve: 1 line, 2 angle, 3 fake cross, 4 fake line, 5 pull. A missed call shows as a mix-up in the feed.'); el.insertBefore(k, el.firstChild); }
  }
  var pName = function (pl) { return pl.p.name || 'Bare'; };
  function hand(pl) { return { x: pl.x + (pl.side === 0 ? 4 : -4), d: pl.d, z: (pl.jh || 0) + 11 }; }
  var GRAV = 700;
  // sand kicked up by footwork, landings and dives (beach only)
  function emitSand(x, d, n, power, dir) {
    if (arena.fmt === 6) return;
    for (var i = 0; i < n; i++) {
      if (arena.parts.length > 900) arena.parts.shift();
      var big = fxR() < 0.3;
      arena.parts.push({ x: x + rr(-3, 3), d: d + rr(-0.014, 0.014), z: 0.5, vx: (rr(-1, 1) * 45 + (dir || 0) * 55) * power, vd: rr(-0.3, 0.3) * power, vz: rr(25, 85) * power, life: rr(0.4, 0.9), max: 0.9, dark: fxR() < 0.4, big: big });
    }
  }
  function stepParts(dts) {
    if (!arena.parts.length) return;
    arena.parts = arena.parts.filter(function (q) {
      q.vz -= GRAV * 0.55 * dts; q.x += q.vx * dts; q.d += q.vd * dts; q.z += q.vz * dts;
      if (q.z <= 0) { q.z = 0; q.vx *= 0.3; q.vd *= 0.3; q.vz = 0; }
      q.life -= dts; return q.life > 0;
    });
  }
  function sandFx(pl, dt) {
    if (arena.fmt === 6) return;
    var now = performance.now(), spd = Math.abs(pl.vx) + Math.abs(pl.vd) * 110, de3 = pl.diveOn ? (arena.clock || 0) - pl.diveT0 : 1e9, diving = de3 >= 430 && de3 < 780;
    if (!pl.air && (spd > 28 || diving) && !(de3 >= 90 && de3 < 430)) {
      pl.stepT = (pl.stepT || 0) + dt;
      if (pl.stepT > (diving ? 30 : 95)) {
        pl.stepT = 0;
        pressSand(pl.x + rr(-1, 1), pl.d + rr(-0.006, 0.006), diving ? 'skid' : 'step', fxR());
        var fast = spd > 120, sprint = spd > FX.sprint;
        emitSand(pl.x, pl.d, diving ? 7 : sprint ? FX.sandSprint : fast ? FX.sandStepFast : FX.sandStep, diving ? 1 : sprint ? 0.95 : fast ? 0.8 : 0.6, -Math.sign(pl.vx || 0) * (sprint ? 0.9 : 0.6));   // every step kicks sand back; a sprint throws a puff behind (J4)
      }
    }
    if (pl.air) pl.peakJ = Math.max(pl.peakJ || 0, pl.jh || 0);
    if (pl.wasAir && !pl.air) { var bigJ = (pl.peakJ || 0) > FX.bigJump; emitSand(pl.x, pl.d, bigJ ? FX.sandLandBig : FX.sandLand, bigJ ? 1.15 : 0.95); pressSand(pl.x, pl.d, 'land', fxR()); pl.peakJ = 0; }   // landing dust, bigger after a big jump (J3)
    if (pl.air && !pl.wasAir) { emitSand(pl.x, pl.d, FX.sandTakeoff, 0.8); pressSand(pl.x, pl.d, 'step', fxR()); }
    if (pl.diveOn) pl.dove = true;
    if (pl.diveOn && de3 < 90 && !pl.divePush) { pl.divePush = true; emitSand(pl.x, pl.d, 12, 0.9, -Math.sign(pl.vx || 0)); }
    if (pl.diveOn && de3 >= 430 && !pl.diveLanded) { pl.diveLanded = true; emitSand(pl.x, pl.d, 34, 1.5, Math.sign(pl.vx || 0)); emitSand(pl.x, pl.d, 14, 0.5); pressSand(pl.x, pl.d, 'dive', (pl.side === 0 ? 0.7 : 0.2) + fxR() * 0.2); if (speed < 8) sfx('dive'); }
    pl.wasAir = pl.air; pl.lastPose = pl.pose;
  }
  var lead = function (h) { return Math.sqrt(2 * h / GRAV) * 1000; };
  // beach wind pushes a high, slow ball sideways along the court, most at the top of its arc
  function windX(sg, k) { var EW = arena.env; return EW && EW.beach && EW.str && (sg.h || 0) >= 24 && sg.bs !== 'hard' ? (arena.flip ? -1 : 1) * EW.wind * EW.str * 2.4 * Math.sin(Math.PI * k) * Math.min(1.8, sg.h / 40) : 0; }
  // ms into a segment when the ball crosses the net, flown the way step() flies it; a ball that never crosses ends at the tape
  function netT(sg, fx, tx) {
    for (var i = 1; i <= 200; i++) { var k = i / 200, x = fx + (tx - fx) * k + windX(sg, k); if ((x - NETX) * (fx - NETX) <= 0) return sg.dur * k; }
    return sg.dur;
  }
  var BLOCK_READ = 60;   // ms: the soonest a blocker leaves the sand after the hitter (reading the approach and arm)
  // what the contact looks like: big arms get a flash, a freeze and a crack; pokes are a knuckle tick
  function contactFx(ap, e, big, pf) {
    var b = arena.ball; if (!b) return; var nw = performance.now();
    if (big) { arena.hitstop = nw + FX.stopHit + Math.round(FX.stopHitPow * pf); arena.pops.push({ x: b.x, d: b.d, z: b.z, t0: nw, big: true }); arena.shake = nw; sparks(b, 10, ['--ball', '--fx-hard'], 1.1); }
    else if (e.shot === 'swing' && !e.soft && pf > 0.35) { arena.pops.push({ x: b.x, d: b.d, z: b.z, t0: nw, big: false }); }
    else if (e.dir === 'poke') sparks(b, 3, ['--ball'], 0.4);
  }
  // seeded per rally + contact (srng, in src/10), so the replay, the live view and the analysis court all put the ball in the same place
  function spotR(r, k, tag) { var R = srng(hashN(tag + r.set + ':' + (r.spotScore || r.score).join('-') + ':' + k)); return function (a, b) { return a + R() * (b - a); }; }
  function atkZone(e, r, k, hd) {
    var q = spotR(r, k, 'z'), dir = e.s === 0 ? 1 : -1, D = e.dir || 'middle', lineD = hd < 0.5 ? q(0.08, 0.15) : q(0.85, 0.92), crossD = hd < 0.5 ? q(0.72, 0.92) : q(0.08, 0.28), X = function (a1, b1) { return NETX + dir * q(a1, b1); };
    var Z = { line: { x: X(90, 130), d: lineD }, middle: { x: X(80, 125), d: q(0.42, 0.58) }, cross: { x: X(70, 120), d: crossD }, roll: { x: X(105, 132), d: q(0, 1) < 0.5 ? q(0.4, 0.6) : lineD }, cut: { x: X(18, 45), d: crossD }, poke: { x: X(10, 26), d: clamp(hd + q(-0.12, 0.12), 0.1, 0.9) }, highline: { x: X(100, 132), d: lineD } };
    return Z[D] || Z.middle;
  }
  function atkOut(e, r, k, hd) {
    var q = spotR(r, k, 'o'), dir = e.s === 0 ? 1 : -1, D = e.dir || 'middle', near = hd < 0.5 ? -0.12 : 1.12, far = hd < 0.5 ? 1.12 : -0.12;
    if (D === 'poke') return { x: NETX - dir * 2, d: hd, z: NETH - 8 };
    if (D === 'middle' || D === 'roll') return { x: e.s === 0 ? W - 8 : 8, d: q(0.3, 0.7), z: 0 };
    if (D === 'line' || D === 'highline') return { x: NETX + dir * q(70, 120), d: near, z: 0 };
    return { x: NETX + dir * q(30, 100), d: far, z: 0 };
  }
  function srvSpot(e, r, k, nx, hx, hd, hdO) {
    var q = spotR(r, k, 's'), sgT = e.ts === 0 ? -1 : 1, lx = hx + q(-8, 8), ld = clamp(hd + q(-0.1, 0.1), 0.08, 0.92), w1 = q(0.14, 0.2);
    if (e.wside) ld = clamp(hd + e.wside * w1, 0.06, 0.94);
    if (e.zone === 'deep') { lx = NETX + sgT * q(116, 132); ld = clamp(hd + q(-0.12, 0.12), 0.08, 0.92); }
    else if (e.zone === 'short') { lx = NETX + sgT * q(20, 34); ld = clamp(hd + q(-0.14, 0.14), 0.1, 0.9); }
    else if (e.zone === 'seam' && hdO != null) { lx = NETX + sgT * q(72, 96); ld = (hd + hdO) / 2 + q(-0.03, 0.03); }
    else if (e.zone === 'line') { lx = NETX + sgT * q(80, 124); ld = hd < 0.5 ? q(0.07, 0.11) : q(0.89, 0.93); }
    if (nx && nx.a === 'serr' && nx.out === 'long') lx = NETX + sgT * q(142, 150);
    if (nx && nx.a === 'serr' && nx.out === 'wide') ld = ld < 0.5 ? q(-0.1, -0.04) : q(1.04, 1.1);
    return { x: lx, d: ld };
  }
  function powOf(pl) { return clamp((((pl.p || pl).hit || 40) - 20) / 60, 0, 1); }
  function jumpOf(pl) { return Math.round(9 + 12 * powOf(pl)); }
  function swKind(ae) { if (!ae || ae.shot === 'free') return 'free'; var D = ae.dir; if (ae.soft) return 'soft'; if (D === 'poke') return 'poke'; if (D === 'roll' || D === 'highline') return 'roll'; if (D === 'cut') return 'cut'; return 'hard'; }
  var SWK_SERVE = { topspin: 'hard', float: 'poke', jumpfloat: 'poke', basic: 'under', sky: 'under' };   // the server's arm on each serve type (drawPerson): underhand serves have no run-up or jump
  function say(pl, txt) { if (!pl || !arena) return; arena.bubbles = (arena.bubbles || []).filter(function (b) { return b.pl !== pl; }); arena.bubbles.push({ pl: pl, txt: txt, t0: performance.now() }); }
  // Cosmetic dice (Key Rallies K0): playback placement, sparks, shouts and screen decoration never draw the match dice (rnd).
  // buildSegs reseeds them per rally piece, so the same rally is laid out the same way every time it is shown.
  var fxRnd = srng(0x2545F491);
  function fxR() { return fxRnd(); }
  function fxOne(a) { return a[Math.floor(fxR() * a.length)]; }
  var rr = function (a, b) { return a + fxR() * (b - a); };
  // reward effects are pure visuals: particle bursts, a hit-stop and an impact frame (no text)
  function sparks(b, n, cols, pw) {
    for (var i = 0; i < n; i++) {
      if (arena.sparks.length > 300) arena.sparks.shift();
      arena.sparks.push({ x: b.x, d: b.d, z: b.z, vx: rr(-1, 1) * 90 * pw, vd: rr(-1, 1) * 0.5 * pw, vz: rr(20, 110) * pw, life: rr(0.35, 0.75), max: 0.75, col: fxOne(cols) });
    }
  }
  function stepSparks(dts) {
    if (!arena.sparks || !arena.sparks.length) return;
    arena.sparks = arena.sparks.filter(function (q) {
      q.vz -= GRAV * 0.35 * dts; q.x += q.vx * dts; q.d += q.vd * dts; q.z += q.vz * dts;
      if (q.z < 0) { q.z = 0; q.vz *= -0.3; q.vx *= 0.5; q.vd *= 0.5; }
      q.life -= dts; return q.life > 0;
    });
  }
  // the stuff scales with who's playing (block skill, a soft swing, the hitter's power): 3 a roof, 2 a solid block, 1 off the hands.
  // Normal playback and the key rally replay both use these, so a block looks the same in both (Eli, Dec 8, 3A)
  function stuffTier(stP, ae, ap) { var bpw = clamp((((stP.p && stP.p.block) || 40) - 22) / 50, 0, 1) * (ae && ae.soft ? 0.55 : 1) * (0.7 + 0.3 * powOf(ap)); return bpw >= 0.62 ? 3 : bpw >= 0.35 ? 2 : 1; }
  function stuffFx(stT) {
    var b = arena.ball, nw = performance.now(); if (!b) return;
    if (stT === 3) { arena.hitstop = nw + FX.stopKill; arena.shakeBig = nw; arena.pops.push({ x: b.x, d: b.d, z: b.z, t0: nw, big: true }); arena.impact = { x: b.x, d: b.d, z: b.z, t0: nw, big: true }; sparks(b, 22, ['--ball', '--sand', '--fx-hard'], 1.4); }
    else if (stT === 2) { arena.hitstop = nw + FX.stopKillMid; arena.shake = nw; arena.pops.push({ x: b.x, d: b.d, z: b.z, t0: nw, big: false }); sparks(b, 9, ['--ball', '--sand'], 1); }
    else sparks(b, 3, ['--ball'], 0.5);
  }
  // a ball coming down on the sand at the end of a flight: dust, a mark, and for a hard-driven kill the shake (impact) or the
  // big one (boom). sg carries the flight's flags (dust, small, bs, impact, boom, boomA), from a playback segment or the replay
  function landFx(sg) {
    var b = arena.ball;
    if (sg.dust && b && b.z < 2) { pressSand(b.x, b.d, 'ball', fxR()); emitSand(b.x, b.d, sg.small ? 12 : sg.bs === 'hard' ? 40 : 22, sg.small ? 0.7 : sg.bs === 'hard' ? 1.45 : 0.95); if (speed < 8) sfx('sand', sg.small ? 0.6 : 1); }
    if (sg.dust && b) arena.dust = { x: b.x, d: b.d, t: 0, big: !!sg.impact };
    if (sg.impact) arena.shake = performance.now();
    if (sg.boom && b) { var nB2 = performance.now(); arena.shakeBig = nB2; arena.hitstop = nB2 + FX.stopBoom; (arena.rings = arena.rings || []).push({ x: b.x, d: b.d, t0: nB2, big: true }); emitSand(b.x, b.d, 46, 2.1); emitSand(b.x, b.d, 20, 0.7); pressSand(b.x, b.d, 'dive', fxR()); if (speed < 8) sfx('boom', sg.boomA || 1); }
  }
  function digFx(pl, res) {
    var b = arena.ball ? { x: arena.ball.x, d: arena.ball.d, z: arena.ball.z } : { x: pl.x, d: pl.d, z: 8 }, spec = pl.p.def >= 55, now = performance.now();
    if (res.hard) {
      var big = res.q === 2 || spec, bz2 = Math.max(4, b.z);
      arena.pops.push({ x: b.x, d: b.d, z: bz2, t0: now, big: big });
      arena.impact = { x: b.x, d: b.d, z: bz2, t0: now, big: big };
      arena.hitstop = now + (big ? FX.stopBlockBig : FX.stopBlock);
      arena.shake = now; emitSand(pl.x, pl.d, 8, 1.1);
      sparks({ x: b.x, d: b.d, z: bz2 }, big ? 18 : 10, ['--ball', '--sand', '--fx-hard'], big ? 1.3 : 1);
    }
    if (res.dive && res.q >= 1) {
      pl.starAt = now; if (pl.side === 0) arena.cheer = now;
      sparks({ x: pl.x, d: pl.d, z: 6 }, res.q === 2 ? 24 : 14, ['--sand', '--ball', '--sand'], 1);
      emitSand(pl.x, pl.d, 10, 1.3);
    } else if (res.read && res.q >= 1 && !res.hard) sparks(b, 8, ['--good', '--ball'], 0.7);
    if (spec && res.q >= 1 && (!pl.starAt || now - pl.starAt > 1700)) pl.glowAt = now;
  }
  function buildSegs(r, cursor, end) {
    var segs = [], ev = r.ev, sides = arena.sides, last = cursor && cursor.last;
    var start = cursor ? cursor.index : 0;
    fxRnd = srng(hashN('fx:' + r.set + ':' + (r.spotScore || r.score || []).join('-') + ':' + start + ':' + ev.length));
    if (end == null) end = ev.length;
    var P = function (s, i) { return sides[s][i]; };
    var bnow = function () { return { x: arena.ball.x, d: arena.ball.d, z: arena.ball.z }; };
    var sg = function (s) { return s === 0 ? -1 : 1; };
    var blkI = function (s) { return sides[s].reduce(function (b, pl, i, a) { return pl.p.block > a[b].p.block ? i : b; }, 0); };
    var defend = function (s, hd, bIdx, atk) {
      var call = atk && atk.call, bi = bIdx != null ? bIdx : blkI(s), others = [], lo = hd < 0.5, G = sg(s);
      var CSx = call ? CALLSET[call] : null, bz = CSx ? CSx[0] : 'line', dz = CSx ? CSx[1] : null;
      if (atk && atk.miss) { if (call === 'pull') { bz = 'line'; dz = 'line'; } else dz = bz === 'line' ? 'line' : 'cross'; }   // drawn as both covering the same side
      var isFake = call === 'fake3' || call === 'fake4', showZ = isFake ? (bz === 'line' ? 'angle' : 'line') : bz;
      var lineD = hd + (lo ? -0.07 : 0.07), angD = hd + (lo ? 0.08 : -0.08);
      sides[s].forEach(function (pl, i) {
        if (i === bi) {
          pl.tx = NETX + G * 9; pl.td = clamp(showZ === 'line' ? lineD : showZ === 'angle' ? angD : hd, 0.1, 0.9); pl.pose = 'idle';
          if (bz === 'none') { pl.tx = NETX + G * rr(30, 42); pl.td = clamp(lo ? hd + 0.3 : hd - 0.3, 0.15, 0.85); pl.pose = 'ready'; }
        } else others.push(pl);
      });
      var dd = { cross: lo ? 0.74 : 0.26, line: lo ? 0.2 : 0.8, split: lo ? 0.22 : 0.78 }[dz];
      others.forEach(function (pl, j) {
        if (j === 0 && dd != null) { pl.tx = NETX + G * rr(72, 92); pl.td = clamp(dd + rr(-0.04, 0.04), 0.1, 0.9); }
        else {
          pl.tx = NETX + G * rr(60, 100);
          pl.td = others.length === 1 ? (hd > 0.5 ? rr(0.25, 0.4) : rr(0.6, 0.75)) : clamp((j + 1) / (others.length + 1) + rr(-0.06, 0.06), 0.1, 0.9);
        }
        pl.pose = 'ready';
      });
      if (call) {
        var bp = sides[s][bi], nowS = performance.now(); bp.sig = { n: CALLN[call], t0: nowS };
        if (atk.miss && others[0]) { others[0].qAt = nowS + 250; others[0].dragAt = nowS + 250; bp.dragAt = nowS + 250; }
        sayCall(pName(bp) + ': ' + CALLS2[call] + (atk.miss ? ' · mix-up!' : ''), !!atk.miss, CALLN[call]);
      }
      // remember where the real block goes so the fake can slide there late
      if (atk) atk._realD = clamp(bz === 'line' ? lineD : bz === 'angle' ? angD : hd, 0.1, 0.9);
    };
    // a fake: the blocker shows one side, then slides to the real one before the hitter swings
    var blockCue = function (atk, res) {
      if (!atk || !res || atk.shot === 'free' || (atk.call !== 'fake3' && atk.call !== 'fake4') || atk.late) return null;
      var b2 = sides[1 - atk.s][atk.bi != null ? atk.bi : blkI(1 - atk.s)];
      return [{ at: -(lead(12) + 170), fn: function () { if (atk._realD != null) b2.td = atk._realD; } }];
    };
    // The block jump is timed from the ball, not the set: the blocker reads the hitter, leaves the sand after them,
    // and is at the top of the jump with the hands over the tape as the ball gets to the block.
    // pv is the segment that ends on the hitter's contact (null when it was played in an earlier build); at is the attack segment.
    var blockJump = function (atk, res, hp, pv, at, estX, dive) {
      if (!atk || !res || atk.shot === 'free' || (atk.call === 'pull' && !atk.miss)) return;
      var bi = atk.bi != null ? atk.bi : blkI(1 - atk.s), b2 = sides[1 - atk.s][bi];
      if (res.a === 'dig' && res.i === bi && !res.touch) return;
      var hgt = res.a === 'block' || res.touch ? 14 : 10, up = function () { b2.jump = hgt; b2.pose = 'block'; b2.tx = NETX + sg(1 - atk.s) * 5; };   // hands press over the tape
      var atBlock = res.a === 'block' || res.touch || (res.a === 'kill' && res.tool) || (res.a === 'aerr' && res.ant) || (res.a === 'net' && res.hitter);
      var hitUp = -(lead(jumpOf(hp)) + 10), early = null, late = null;   // the hitter's takeoff (hitCue), in ms from contact
      // ms from contact to takeoff: the ball's flight to the net (or the hands) minus the time to rise, never sooner than a read after the hitter
      var when = function (cx, tx) {
        var t = atBlock ? at.dur : netT(at, cx, tx);
        // a dive that starts mid-flight snaps the ball toward the diver's hands (a dive from the first frames has lunged back to the dig spot by then)
        if (dive && dive.t >= 60 && t > dive.t) t = Math.max(dive.t, netT(at, cx, dive.x()));
        return Math.round(Math.max(t - lead(hgt), hitUp + BLOCK_READ));
      };
      var NEVER = 1e9;
      // before contact the landing spot is an estimate; a jump due after contact waits for the real flight (read on its first frame, as a dive moves the target later)
      if (pv) pv.cues = (pv.cues || []).concat([{ at: function () { if (early == null) early = when(play.to.x, estX()); return early < 0 ? Math.max(early, -pv.dur) : NEVER; }, fn: up }]);
      at.cues = (at.cues || []).concat([{ at: function () { if (pv && early != null && early < 0) return NEVER; if (late == null) late = Math.max(0, when(play.from.x, play.to.x)); return late; }, fn: up }]);
    };
    // a 12-year-old barely leaves the sand and pushes the ball over; a pro is way above the tape and the ball comes off the arm
    // every attack has its own approach: a big swing backs way off the net and explodes in with a long, low last step;
    // placed shots use a shorter run-up; kids take a couple of steps and hop
    var APR = { big: { back: 36, run: 620, load: 230, n: 4 }, hard: { back: 28, run: 540, load: 190, n: 3 }, roll: { back: 20, run: 450, load: 160, n: 3 }, cut: { back: 20, run: 450, load: 160, n: 3 }, poke: { back: 15, run: 400, load: 140, n: 2 }, soft: { back: 10, run: 320, load: 120, n: 2 } };
    var hitCue = function (pl, ae, segDur) {
      var J = jumpOf(pl), kd = swKind(ae), big = kd === 'hard' && (powOf(pl) >= 0.62 || abM(pl.p, 'heavy') > 0), A = APR[big ? 'big' : kd] || APR.hard, tw = pl.side === 0 ? 1 : -1;
      var run = Math.max(200, Math.min(A.run, (segDur || 780) - lead(J) - 60)), load = Math.min(A.load, Math.round(run * 0.45));
      return [{ at: 0, fn: function () { pl._apT = arena.clock; pl._hx = pl.tx; pl._hd = pl.td; var st = pl._hx - tw * A.back; pl.tx = tw > 0 ? Math.min(st, Math.max(pl.x, st - 10)) : Math.max(st, Math.min(pl.x, st + 10)); } },
        { at: -(lead(J) + run), fn: function () {
          if (pl._hx == null) return; pl.tx = pl._hx; pl.td = pl._hd;
          var dist = Math.abs(pl._hx - pl.x) + Math.abs(pl._hd - pl.d) * 138;
          pl.apr = { t0: arena.clock, t1: arena.clock + run - 10, x0: pl.x, d0: pl.d, x1: pl._hx, d1: pl._hd, n: dist < 8 ? 1 : Math.min(A.n, Math.max(2, Math.round(dist / 10))), last: -1, e: 0 };
        } },
        { at: -(lead(J) + load), fn: function () { pl.loadT = arena.clock; pl.loadDur = load; pl.swK = kd; pl.big = big; } },
        { at: -(lead(J) + 10), fn: function () { pl.apr = null; pl.jump = J; pl.atkJ = J; pl.atkT = arena.clock; if (pl._hx != null) pl.tx = pl._hx + tw * (big ? 4 : 2);   // a broad jump: the approach carries them a little toward the net
          if (arena.fmt !== 6) { emitSand(pl.x, pl.d, big ? 10 : 6, big ? 1 : 0.75, -tw); pressSand(pl.x, pl.d, 'skid', fxR()); } } }];
    };
    var toBase = function (s) { sides[s].forEach(function (pl) { pl.tx = pl.hx; pl.td = pl.hd; }); };
    var addJumpSet = function (e) {
      if (!e || !e.js || !segs.length) return;
      var stp = P(e.s, e.i), pvS = segs[segs.length - 1], jH = 9, oldTo = pvS.to;
      pvS.cues = (pvS.cues || []).concat([{ at: -lead(jH), fn: function () { stp.jump = jH; stp.pose = 'set'; } }]); pvS.track = true;
      pvS.to = function () { return stp.jump ? { x: stp.x + (e.s === 0 ? 2 : -2), d: stp.d, z: (stp.jh || 0) + 24 } : (typeof oldTo === 'function' ? oldTo() : oldTo); };
      pvS.say = (pvS.say ? pvS.say + ' · ' : '') + 'jump set';
    };
    ev.slice(start, end).forEach(function (e, i) {
      var k = start + i, nx = ev[k + 1], s0 = segs.length;
      if (e.a === 'serve') {
        var sp = P(e.s, e.i), rp = P(e.ts, e.ti), sd0 = rr(0.15, 0.8);
        var jmpS = e.type === 'jumpfloat' || e.type === 'topspin', sbx = e.s === 0 ? (jmpS ? 1 : 8) : W - (jmpS ? 1 : 8), sdir = e.s === 0 ? 1 : -1;
        var sgP = sides[e.s].length === 2 ? sides[e.s][1 - e.i] : null, dCall = ev.filter(function (x) { return x.a === 'attack' && x.s === 1 - e.s && x.call; })[0];
        segs.push({ dur: Math.max(900, Math.round(Math.hypot(sp.x - sbx, (sp.d - sd0) * 138) / 95 * 1000) + 450), pre: function () {
            sides.forEach(function (sd) { sd.forEach(function (pl) { pl.tx = pl.hx; pl.td = pl.hd; pl.pose = 'idle'; pl.jump = 0; pl.dove = false; pl.ritual = null; }); }); sp.tx = sbx; sp.td = sd0;
            arena.ref = { pose: 'point', f: ((e.s === 0) !== !!arena.flip) ? -1 : 1, until: (arena.clock || 0) + 650 };
            if (r.sp >= 0) { arena.msg = r.mp ? 'MATCH POINT' : 'SET POINT'; if (speed < 8) { sfx('clap', 0.7); crowdHush(r.mp ? 2.6 : 1.8); } if (play && play.legend && speed < 8) { arena.msg = ''; legendTense(r, sp); } }
            if (sgP && arena.fmt !== 6) { sgP.tx = NETX + sg(e.s) * 12; sgP.td = clamp(sgP.hd + (0.5 - sgP.hd) * 0.6, 0.25, 0.75); if (dCall || !r.spotScore || e.s === 1) sgP.sig = { n: dCall ? CALLN[dCall.call] : (fxR() < 0.5 ? 1 : 2), t0: performance.now() + 250 }; }
          },
          from: function () { return arena.ball ? { x: arena.ball.x, d: arena.ball.d, z: 0 } : { x: NETX, d: 1.15, z: 0 }; }, to: function () { return { x: sbx + sdir * 4, d: sd0, z: 11 }; }, h: 26 });
        var RS = sides[e.ts], rOther = RS.length === 2 ? RS[1 - e.ti] : null, sS = srvSpot(e, r, k, nx, rp.hx, rp.hd, rOther ? rOther.hd : null), lx = sS.x, ld = sS.d;
        var SA = ({ basic: { j: 0, h: 58, d: 1050 }, sky: { j: 0, h: 96, d: 1700 }, float: { j: 4, h: 26, d: 880 }, jumpfloat: { j: 10, h: 22, d: 820 }, topspin: { j: 14, h: 34, d: 500 } })[e.type] || { j: 4, h: 26, d: 880 };

        var tossD = SA.j ? 640 : 420, SDRAW = { topspin: 420, jumpfloat: 300, float: 250 };
        segs.push({ dur: 420, from: bnow, to: function () { return hand(sp); }, h: 7 });   // a spin and a breath before the toss
        segs.push({ dur: tossD, pre: function () { if (SA.j) sp.tx = sbx + sdir * (SA.j >= 10 ? 7 : 3); if (r.sp >= 0) arena.msg = ''; }, from: function () { return hand(sp); }, to: function () { return { x: (SA.j ? sbx + sdir * (SA.j >= 10 ? 7 : 3) : sbx) + sdir * 4, d: sd0, z: 11 + SA.j + 6 }; }, h: SA.j ? 30 : 18,
          cues: (SA.j ? [{ at: -lead(SA.j), fn: function () { sp.jump = SA.j; sp.pose = 'serve'; } }] : []).concat(SDRAW[e.type] ? [{ at: -SDRAW[e.type], fn: function () { sp.drawT = arena.clock; sp.big = e.type === 'topspin'; } }] : []) });
        var SB = ({ basic: ['lob', 'BASIC'], sky: ['lob', 'SKYBALL'], float: ['float', 'FLOAT'], jumpfloat: ['float', 'JUMP FLOAT'], topspin: ['hard', 'TOPSPIN'] })[e.type] || ['float', 'SERVE'];
        segs.push({ bs: SB[0], lg: nx && nx.a === 'ace' && !nx.let ? { k: 'ace', big: e.type === 'topspin' || e.type === 'jumpfloat' } : null, say: pName(sp) + ' · ' + SVL[e.type].toLowerCase() + ' serve' + (sp.p.abRef && sp.p._ab && e.type !== 'basic' && sp.p._ab[e.type] < 0.75 ? ' (still learning it)' : ''), dur: SA.d, cues: nx && nx.a === 'pass' ? [{ at: -260, fn: function () { rp.bumpPrepT = arena.clock; } }] : null, pre: function () { sp.pose = SA.j ? 'serve' : 'ready'; sp.swingT = arena.clock; sp.swK = SWK_SERVE[e.type] || 'none'; if (e.type === 'topspin' && arena.ball) { var nw0 = performance.now(); arena.pops.push({ x: arena.ball.x, d: arena.ball.d, z: arena.ball.z, t0: nw0, big: powOf(sp) > 0.6 }); arena.hitstop = nw0 + FX.stopServe; } rp.tx = lx; rp.td = ld; rp.pose = 'ready'; if (nx && nx.a === 'serr' && nx.out !== 'net') { rp.tx = rp.x + (lx - rp.x) * 0.5; rp.td = rp.d + (ld - rp.d) * 0.5; } if (e.zone === 'seam' && rOther) { rOther.tx = rOther.x + (lx - rOther.x) * 0.6; rOther.td = rOther.d + (ld - rOther.d) * 0.6; if (nx && nx.a === 'pass') say(rp, 'Mine!'); } if (e.zone === 'short' && nx && nx.a === 'pass') rp.sprint = arena.clock + SA.d; if (sides[e.s].length === 2) { var pt = sides[e.s][1 - e.i]; pt.tx = NETX + sg(e.s) * 9; pt.td = 0.5; } },
          from: bnow,
          to: function () { return nx && nx.a === 'ace' && nx.let ? { x: NETX, d: (sp.d + ld) / 2, z: NETH + 1 } : nx && nx.a === 'serr' && nx.out !== 'net' ? { x: lx, d: ld, z: 0 } : nx && nx.a === 'serr' ? { x: NETX + (e.s === 0 ? -3 : 3), d: (sp.d + ld) / 2, z: NETH - 8 } : { x: lx + (rp.side === 0 ? 4 : -4), d: ld, z: nx && nx.a === 'ace' ? 0 : 11 }; },
          h: SA.h, post: function () { sp.pose = 'idle'; sp.tx = sp.hx; sp.td = sp.hd; } });
        last = rp;
      } else if (e.a === 'serr') { segs.push({ dur: 300, from: bnow, to: function () { return { x: arena.ball.x, d: arena.ball.d, z: 0 }; }, h: 0, dust: true, pre: function () { if (e.out && e.out !== 'net') { arena.msg = 'OUT'; var rr2 = sides[1 - ev[0].s]; say(rr2.reduce(function (b, pl) { return !b || Math.abs(pl.x - arena.ball.x) < Math.abs(b.x - arena.ball.x) ? pl : b; }, null), 'Out!'); } } }); }
      else if (e.a === 'ace') {
        if (e.let) { var lsd = ev[0].s === 0 ? 1 : -1; segs.push({ dur: 420, from: bnow, to: function () { return { x: NETX + lsd * rr(5, 9), d: arena.ball.d, z: 0 }; }, h: 5, dust: true, pre: function () { arena.msg = 'LET'; }, post: function () { arena.msg = ''; } }); }
        else if (ev[0].type === 'topspin' || ev[0].type === 'jumpfloat') {   // a driven serve skips off the sand too
          var asd = ev[0].s === 0 ? 1 : -1, ak2 = ev[0].type === 'topspin' ? 1 : 0.55;
          segs.push({ dur: 120, dust: true, hold: true });
          [[1, 1], [0.38, 0.4]].forEach(function (bf) { segs.push({ dur: Math.round((300 + 110 * ak2) * (bf[0] < 1 ? 0.7 : 1)), h: Math.round((5 + 8 * ak2) * bf[1]), from: bnow, dust: true, small: true, to: function () { var b0 = arena.ball; return { x: clamp(b0.x + asd * (10 + 22 * ak2) * bf[0], 2, W - 2), d: clamp(b0.d + rr(-0.04, 0.04), -0.3, 1.3), z: 0 }; } }); });
        }
        else segs.push({ dur: 160, dust: true, hold: true });
      }
      else if (e.a === 'shank') { var lp = last; segs.push({ dur: 560, from: function () { return hand(lp); }, to: function () { return { x: lp.side === 0 ? lp.x - 40 : lp.x + 40, d: lp.d < 0.5 ? -0.25 : 1.25, z: 4 }; }, h: 26, post: function () { lp.pose = 'idle'; } }); }
      else if (e.a === 'pass' || e.a === 'dig') {
        var pp = P(e.s, e.i); last = pp;
        var nxt = nx && nx.a === 'set' ? P(nx.s, nx.i) : null, scr = e.q === 0;
        var wild = scr && (e.shank || fxR() < 0.45), spotX = scr ? (e.s === 0 ? (wild ? rr(2, 36) : rr(36, 128)) : W - (wild ? rr(2, 36) : rr(36, 128))) : e.s === 0 ? NETX - (e.q === 1 ? rr(32, 58) : rr(16, 24)) : NETX + (e.q === 1 ? rr(32, 58) : rr(16, 24));
        var spotD = scr ? (wild ? (fxR() < 0.5 ? rr(-0.08, 0.05) : rr(0.95, 1.12)) : (fxR() < 0.5 ? rr(0.04, 0.25) : rr(0.75, 0.96))) : e.q === 1 ? (fxR() < 0.5 ? rr(0.2, 0.36) : rr(0.64, 0.8)) : rr(0.42, 0.58);
        if (e.tight && !scr) spotX = e.s === 0 ? NETX - rr(5, 9) : NETX + rr(5, 9);
        var pPose = e.dive ? 'dive' : 'ready';
        // anticipation: the player who will attack peels off to their approach as soon as the ball is passed
        var a2 = ev[k + 2], hp2 = a2 && a2.a === 'attack' && !a2.opt ? P(a2.s, a2.i) : null;
        var anticipate = function () { if (!hp2 || hp2 === nxt || (hp2 === pp && e.dive) || hp2.side !== e.s) return; hp2.tx = hp2.side === 0 ? NETX - rr(38, 52) : NETX + rr(38, 52); hp2.td = clamp(hp2.d + (0.5 - hp2.d) * 0.3, 0.15, 0.85); };
        // scramble: the shank wobbles off at a weird angle, the partner yells for it and sprints, sometimes both go and one peels off, long chases end in a lunge or a dive
        var sDur = scr ? rr(640, 920) : 0, sZ = scr ? rr(6, 16) : 28, sH = scr ? rr(26, 66) : 0, mixUp = scr && !e.dive && fxR() < 0.3;
        var chaseFar = scr && Math.sqrt(Math.pow((nxt ? nxt.hx : 0) - spotX, 2) / 900 + Math.pow((nxt ? nxt.hd : 0) - spotD, 2) * 25) > 2.2;
        var scrCues = !scr || !nxt ? null : [].concat(
          mixUp ? [{ at: Math.round(sDur * 0.38), fn: function () { pp.qAt = performance.now(); nxt.qAt = performance.now() + 120; pp.tx = pp.x + (pp.hx - pp.x) * 0.6; pp.td = pp.d + (pp.hd - pp.d) * 0.6; pp.sprint = 0; } }] : [],
          chaseFar ? [{ at: -Math.min(sDur - 10, fxR() < 0.5 ? 400 : 160), fn: function () { if (fxR() < 0.55) { nxt.tx = spotX - (nxt.side === 0 ? 4 : -4) * 2; nxt.pose = 'dive'; } else { nxt.pose = 'lunge'; nxt.lungeT = arena.clock; } } }] : []);
        var prepCue = nxt && nx ? [{ at: -(scr ? 180 : 300), fn: function () { if (nxt.diveOn) return; if (nx.hand) nxt.setPrepT = arena.clock; else nxt.bumpPrepT = arena.clock; } }] : [];
        if (nxt) segs.push({ dur: scr ? sDur : e.a === 'dig' ? (e.q === 2 ? 970 : 850) : (e.q === 2 ? 900 : 790), wob: scr, cues: [].concat(scrCues || [], prepCue),
          pre: function () {
            nxt.tx = spotX; nxt.td = spotD; pp.pose = pPose; pp.bumpT = arena.clock; anticipate();
            if (scr) {
              nxt.pose = 'run'; nxt.sprint = arena.clock + sDur + 200; var shout = fxOne(['Mine!', 'Got it!', "I'm up!", 'Go!']); sayCall(pName(nxt) + ': "' + shout + '"'); say(nxt, shout);
              if (mixUp) { pp.tx = pp.x + (spotX - pp.x) * 0.5; pp.td = pp.d + (spotD - pp.d) * 0.5; pp.sprint = arena.clock + 400; }
              sides[e.s].forEach(function (pl) { if (pl !== pp && pl !== nxt) { pl.tx = pl.x + rr(-14, 14); pl.td = clamp(pl.d + rr(-0.12, 0.12), 0.08, 0.92); pl.sprint = arena.clock + 500; } });   // bigger lineups scatter to cover
            }
          },
          post: function () { pp.pose = 'idle'; if (nxt.pose !== 'dive') nxt.pose = 'idle'; },
          from: function () { return hand(pp); }, to: function () { return { x: spotX, d: spotD, z: sZ }; }, h: scr ? sH : e.a === 'dig' ? (e.q === 2 ? 56 : 48) : (e.q === 2 ? 50 : 44) });   // sand tempo: controlled passes and digs float high to give the setter time
        else if (nx && nx.a === 'attack' && nx.opt) {
          // option: the pass drifts tight and the setter goes up and swings on two
          var oh = P(nx.s, nx.i), ox3 = e.s === 0 ? NETX - rr(6, 11) : NETX + rr(6, 11), od3 = clamp(oh.d + rr(-0.12, 0.12), 0.15, 0.85);
          segs.push({ dur: 780, pre: function () { pp.pose = pPose; pp.bumpT = arena.clock; oh.tx = ox3; oh.td = od3; defend(1 - e.s, od3, nx.bi, nx); }, post: function () { pp.pose = 'idle'; },
            cues: [].concat(hitCue(oh, nx, 780), blockCue(nx, ev[k + 2]) || []), from: function () { return hand(pp); }, to: function () { return { x: ox3 + (e.s === 0 ? 3 : -3), d: od3, z: 28 + jumpOf(oh) }; }, h: 34 });
          last = oh;
        }
        else if (nx && nx.a === 'joust') {
          var jA = P(nx.s, nx.i), jB = P(1 - nx.s, nx.bi), jd = clamp((jA.d + jB.d) / 2 + rr(-0.08, 0.08), 0.2, 0.8);
          segs.push({ dur: 860, pre: function () { pp.pose = pPose; pp.bumpT = arena.clock; jA.tx = NETX + sg(nx.s) * 7; jA.td = jd; jB.tx = NETX + sg(1 - nx.s) * 7; jB.td = jd; jA.sprint = jB.sprint = arena.clock + 860; jA.pose = jB.pose = 'run'; sayCall(pName(jA) + ' and ' + pName(jB) + ' both go up!'); },
            post: function () { pp.pose = 'idle'; }, cues: [{ at: -lead(15), fn: function () { jA.jump = 15; jB.jump = 15; jA.pose = jB.pose = 'block'; } }],
            from: function () { return hand(pp); }, to: function () { return { x: NETX, d: jd, z: NETH + 11 }; }, h: 24 });
          last = jA;
        }
        else if (e.lost) {
          var svP = P(e.s, e.sv != null ? e.sv : 1 - e.i), lsX = e.s === 0 ? rr(-14, 30) : W - rr(-14, 30), lsD = fxR() < 0.5 ? rr(-0.22, 0.02) : rr(0.98, 1.22);
          segs.push({ dur: 820, wob: true, h: rr(30, 58), from: function () { return hand(pp); }, to: function () { return { x: lsX, d: lsD, z: 0 }; }, dust: true,
            pre: function () { pp.pose = pPose; pp.bumpT = arena.clock; svP.tx = svP.x + (lsX - svP.x) * 0.8; svP.td = svP.d + (lsD - svP.d) * 0.8; svP.sprint = arena.clock + 900; svP.pose = 'run'; var sh2 = fxOne(['Go!', 'Mine!', 'Ball!']); say(svP, sh2); },
            cues: [{ at: -300, fn: function () { svP.tx = svP.x + (lsX - svP.x) * 0.7; svP.td = svP.d + (lsD - svP.d) * 0.7; svP.pose = 'dive'; } }], post: function () { pp.pose = 'idle'; } });
        }
        else if (nx && nx.a === 'over') {
          var op = P(1 - e.s, ev[k + 2].i), ox = e.s === 0 ? NETX + rr(14, 24) : NETX - rr(14, 24), od = rr(0.25, 0.75);
          segs.push({ dur: 760, pre: function () { pp.pose = pPose; pp.bumpT = arena.clock; op.tx = ox; op.td = od; defend(e.s, od, ev[k + 2].bi, ev[k + 2]); }, post: function () { pp.pose = 'idle'; }, cues: [].concat(hitCue(op, ev[k + 2]), blockCue(ev[k + 2], ev[k + 3]) || []),
            from: function () { return hand(pp); }, to: function () { return { x: ox + (e.s === 0 ? -3 : 3), d: od, z: 28 + jumpOf(op) }; }, h: 30 });
          last = op;
        }
      } else if (e.a === 'set') {
        var stp = P(e.s, e.i), sPose = e.hand ? 'set' : 'ready';
        addJumpSet(e);
        if (e.sq === 'bhe') {
          segs.push({ dur: 420, pre: function () { stp.pose = sPose; }, from: bnow, to: function () { return { x: stp.x + (e.s === 0 ? -6 : 6), d: stp.d, z: 0 }; }, h: 14, post: function () { stp.pose = 'idle'; } });
        } else if (e.sq === 'overset') {
          var op2 = P(1 - e.s, e.oi), ox2 = e.s === 0 ? NETX + rr(12, 20) : NETX - rr(12, 20), od2 = clamp(op2.hd + rr(-0.1, 0.1), 0.2, 0.8), nb = ev[k + 1] && ev[k + 1].bi;
          segs.push({ dur: 760, pre: function () { stp.pose = sPose; op2.tx = ox2; op2.td = od2; defend(e.s, od2, nb, ev[k + 1]); }, from: bnow, to: function () { return { x: ox2 + (e.s === 0 ? -3 : 3), d: od2, z: 28 + jumpOf(op2) }; }, h: 30, post: function () { stp.pose = 'idle'; }, cues: [].concat(hitCue(op2, ev[k + 1]), blockCue(ev[k + 1], ev[k + 2]) || []) });
          last = op2;
        } else {
          var hp = nx && nx.a === 'attack' ? P(nx.s, nx.i) : null;
          if (hp) {
            var off = { perfect: rr(12, 18), good: rr(18, 28), tight: rr(3, 6), off: rr(36, 54) }[e.sq] || 16;
            var hx = e.s === 0 ? NETX - off : NETX + off, hd = 0.5, setMid = fxR() < 0.45, sj = rr(-0.06, 0.06);
            var pickD = function () {
              if (arena.fmt === 6) return clamp(hp.hd + sj, 0.12, 0.88);
              var cur = hp.d;
              if (e.sq !== 'off' && (nx.dir === 'line' || nx.dir === 'highline')) return cur < 0.5 ? rr(0.17, 0.3) : rr(0.7, 0.83);
              if (e.sq === 'off') return clamp(cur + sj * 3, 0.12, 0.88);
              return setMid ? clamp(0.5 + (cur - 0.5) * 0.35 + sj, 0.2, 0.8) : clamp(cur + sj, 0.15, 0.85);
            };
            var hz = (e.sq === 'off' ? 18 : 28) + jumpOf(hp), sh = ({ perfect: 42, good: 38, tight: 32, off: 16 }[e.sq] || 38) + (e.hand ? 0 : 4), free = nx.shot === 'free';
            segs.push({ dur: ({ perfect: 810, good: 775, tight: 700, off: 620 })[e.sq] || 775, pre: function () {
                hd = pickD(); hp.tx = hx; hp.td = hd; stp.pose = sPose; if (e.hand) stp.setT = arena.clock; else stp.bumpT = arena.clock; if (e.sq === 'off') { hp.sprint = arena.clock + 700; hp.pose = 'run'; }
                if (free) { var ds = sides[1 - e.s]; ds.forEach(function (pl, j) { pl.tx = NETX + sg(1 - e.s) * rr(62, 92); pl.td = clamp((j + 1) / (ds.length + 1) + rr(-0.05, 0.05), 0.12, 0.88); pl.pose = 'ready'; }); }
                else defend(1 - e.s, hd, nx.bi, nx);
              }, from: bnow, to: function () { return { x: hx + (e.s === 0 ? 3 : -3), d: hd, z: hz }; }, h: sh, post: function () { stp.pose = 'idle'; },
              cues: free ? [] : [].concat(hitCue(hp, nx, ({ perfect: 810, good: 775, tight: 700, off: 620 })[e.sq] || 775), blockCue(nx, ev[k + 2]) || [], [{ at: -Math.round(((({ perfect: 810, good: 775, tight: 700, off: 620 })[e.sq] || 775)) * 0.35), fn: function () {
                if (arena.fmt === 6 || hp === stp) return; var cl = nx.call, fk = cl === 'fake3' || cl === 'fake4';
                var seen = fk && fxR() < 0.6 ? (cl === 'fake3' ? 'angle' : 'line') : cl === 'fake3' ? 'line' : cl === 'fake4' ? 'angle' : cl;
                say(stp, seen === 'line' ? 'Angle!' : seen === 'angle' ? 'Line!' : seen === 'pull' ? 'Nobody!' : 'Swing!');
              } }], [{ at: 260, fn: function () { stp.tx = e.s === 0 ? NETX - rr(30, 44) : NETX + rr(30, 44); stp.td = clamp(stp.d + (hd - stp.d) * 0.4, 0.15, 0.85); stp.pose = 'ready'; } }]) });   // setter releases to cover the hitter
            last = hp;
          }
        }
      } else if (e.a === 'joust') {
        var jw = e.w, ju = e.up, jl = 1 - jw, jP = P(e.s, e.i), jQ = P(1 - e.s, e.bi), jdn = ev[k + 1] && ev[k + 1].a === 'dig' ? P(ev[k + 1].s, ev[k + 1].i) : null, jS = null;
        segs.push({ dur: 480, wob: true, from: bnow, to: function () { return { x: NETX + sg(jl) * 1.5, d: arena.ball.d, z: NETH + 10 }; }, h: 0, pre: function () { arena.msg = 'JOUST'; arena.shake = performance.now(); } });
        if (ju < 0) segs.push({ dur: 340, h: 4, from: bnow, to: function () { return { x: NETX + sg(jl) * rr(6, 16), d: clamp(arena.ball.d + rr(-0.1, 0.1), 0.1, 0.9), z: 0 }; }, dust: true, impact: true, pre: function () { var wp2 = jw === e.s ? jP : jQ; wp2.jump = 4; }, post: function () { arena.msg = ''; } });
        else if (jdn) segs.push({ dur: 640, h: 22, from: bnow, to: function () { return jS; }, pre: function () { jS = { x: NETX + sg(ju) * rr(16, 26), d: clamp(arena.ball.d + rr(-0.15, 0.15), 0.12, 0.88), z: 9 }; jdn.tx = jS.x + sg(ju) * 3; jdn.td = jS.d; jdn.sprint = arena.clock + 640; jdn.pose = 'ready'; }, post: function () { arena.msg = ''; } });
        last = jdn || jP;
      } else if (e.a === 'net') {
        var nfp = P(e.s, e.i);
        // a ball the hitter drove into the tape drops to the sand under the call, instead of hanging there until the next rally (found Dec 15)
        if (e.hitter) { segs.push({ dur: 300, from: bnow, to: function () { return { x: arena.ball.x, d: arena.ball.d, z: 0 }; }, h: 0, dust: true, pre: function () { arena.msg = e.under ? (arena.fmt === 6 ? 'CENTER LINE' : 'INTERFERENCE') : 'NET'; nfp.qAt = performance.now(); if (!e.under) arena.netHit = { t0: performance.now(), d: clamp(nfp.d, 0, 1) }; } }); segs.push({ dur: 700, post: function () { arena.msg = ''; }, hold: true }); }
        else segs.push({ dur: 1000, pre: function () { arena.msg = e.under ? (arena.fmt === 6 ? 'CENTER LINE' : 'INTERFERENCE') : 'NET'; nfp.qAt = performance.now(); if (!e.under) arena.netHit = { t0: performance.now(), d: clamp(nfp.d, 0, 1) }; }, post: function () { arena.msg = ''; }, hold: true });
      } else if (e.a === 'whistle') {
        segs.push({ dur: 900, pre: function () { arena.msg = e.call === 'tip' ? 'OPEN HAND' : 'WHISTLE'; }, post: function () { arena.msg = ''; }, hold: true });
      } else if (e.a === 'attack') {
        var ap = P(e.s, e.i), res = nx, dir = e.s === 0 ? 1 : -1, free = e.shot === 'free', D = e.dir || 'middle';
        var zone = function () { return Object.assign({}, atkZone(e, r, k, ap.hd)); };
        var outT = function () { return Object.assign({}, atkOut(e, r, k, ap.hd)); };
        var tgt, digPre = null, killCue = null, diveCue = null, blkTrack = false;
        // placed shots that score find the real open spot; the nearest defender chases late
        var openSpot = function () {
          var q = spotR(r, k, 'open'), defs = sides[1 - e.s], best = null, bv = -1;
          var X2 = function (a1, b1) { return NETX + dir * q(a1, b1); };
          for (var t = 0; t < 16; t++) {
            var zz = D === 'roll' || D === 'highline' ? { x: X2(95, 135), d: q(0.1, 0.9) } : D === 'poke' ? { x: X2(8, 30), d: q(0.12, 0.88) } : zone();
            var v = Math.min.apply(null, defs.map(function (pl) { var dx = (pl.tx - zz.x) / 138, dd = pl.td - zz.d; return dx * dx + dd * dd; }));
            if (v > bv) { bv = v; best = zz; }
          }
          return best;
        };
        var lateLunge = function (sp) {
          var pool = sides[1 - e.s]; if (D === 'roll' || D === 'highline' || D === 'cut') { var far = pool.filter(function (pl) { return Math.abs(pl.x - NETX) > 34; }); if (far.length) pool = far; }   // deep shots are the defender's ball, not the blocker's
          var near = pool.reduce(function (b, pl) { var v = Math.pow((pl.x - sp.x) / 138, 2) + Math.pow(pl.d - sp.d, 2); return !b || v < b.v ? { pl: pl, v: v } : b; }, null);
          if (!near) return; var pl = near.pl;
          pl.tx = pl.x + (sp.x - pl.x) * 0.55; pl.td = pl.d + (sp.d - pl.d) * 0.55; pl.pose = near.v < 0.12 ? 'dive' : 'run';
          if (play && play.legend && (D === 'roll' || D === 'highline' || D === 'cut')) legendHuh(pl);   // Legend: fooled by the shot (Eli, Dec 7)
        };
        if (free) {
          var fp0 = P(res.s, res.i); tgt = function () { return hand(fp0); };
        } else if (res.a === 'whistle') tgt = function () { var zz = zone(); return { x: zz.x, d: zz.d, z: 0 }; };
        else if (res.a === 'net') tgt = res.hitter ? function () { return { x: NETX - dir * 4, d: ap.d, z: NETH - 6 }; } : function () { return { x: NETX + dir * rr(20, 40), d: clamp(ap.d + rr(-0.1, 0.1), 0.1, 0.9), z: 0 }; };
        else if (res.a === 'aerr' && res.ant) tgt = function () { return { x: NETX, d: ap.d < 0.5 ? 1 : 0, z: NETH + 9 }; };
        else if (res.a === 'aerr') tgt = function () { var t = outT(); if (res.close) { if (t.d < 0.5) t.d = Math.min(t.d, 0.045); else t.d = Math.max(t.d, 0.955); if (t.x < 22 || t.x > 298) t.x = t.x < 160 ? 19 : 301; } return t; };
        else if (res.a === 'kill' && res.tool) { var tbp = P(1 - e.s, e.bi != null ? e.bi : blkI(1 - e.s)); tgt = function () { return { x: NETX + dir * 3, d: tbp.d, z: NETH + 8 }; }; }
        else if (res.a === 'block') { var stB = P(1 - e.s, res.i), bOff = rr(-0.015, 0.015); blkTrack = true;
          tgt = function () { var zH = ((stB.jh || 0) + 20) / (0.9 + 0.1 * stB.d); return { x: stB.x - dir * 0.5, d: clamp(stB.d + bOff, 0.05, 0.95), z: Math.max(NETH + 2, zH) }; }; }
        else if (res.a === 'kill') {
          var placed = !free && ['roll', 'highline', 'cut', 'poke'].indexOf(D) >= 0, kSpot = null;
          // Pick once so the approach cue and the flight use the same landing spot.
          var killSpot = function () {
            if (!kSpot) {
              kSpot = placed ? openSpot() : zone();
              if (res.close) kSpot.d = kSpot.d < 0.5 ? 0.064 : 0.936;
            }
            return kSpot;
          };
          tgt = function () { var spot = killSpot(); return { x: spot.x, d: spot.d, z: res.tch ? 3 : 0 }; };
          if (res.tch) { var tP = P(1 - e.s, res.ti); killCue = function () { tP.tx = kSpot.x - (tP.side === 0 ? 4 : -4) * 2; tP.td = kSpot.d; tP.pose = 'dive'; tP.sprint = arena.clock + 700; }; }
          else if (placed) killCue = function () { lateLunge(kSpot); };
        }
        else if (res.a === 'dig') {
          var gp = P(res.s, res.i), dv = res.dive, dp = null;
          if (res.touch) tgt = function () { return { x: NETX + dir * 6, d: gp.d, z: 46 }; };
          else {
            // the ball goes toward the shot's zone; the defender reads it and closes the gap (or lays out)
            digPre = function () {
              var zz = zone(), mix = dv ? 0.85 : 0.55;
              dp = { x: gp.tx + (zz.x - gp.tx) * mix, d: clamp(gp.td + (zz.d - gp.td) * mix, 0.08, 0.92) };
              if (dv) { gp.tx = gp.x + (dp.x - gp.x) * 0.3; gp.td = gp.d + (dp.d - gp.d) * 0.3; gp.pose = 'ready'; gp.slowRead = true; }   // read it, take a step, stay low
              else { gp.tx = dp.x - (gp.side === 0 ? 4 : -4); gp.td = dp.d; gp.pose = 'ready'; }
            };
            if (dv) diveCue = function () { if (!dp) return; var dsg = dp.x > gp.x ? 1 : -1; if (Math.abs(dp.x - gp.x) < 6) dsg = gp.side === 0 ? 1 : -1; gp.tx = dp.x - dsg * 15; gp.td = dp.d; gp.pose = 'dive'; };
            // a dive is played off the hands at full stretch: the ball follows the diver's reach, not the body
            if (dv) blkTrack = true;
            tgt = function () {
              if (dv && gp.diveOn) { var de9 = arena.clock - gp.diveT0, fw = gp.diveDir ? gp.diveDir * (arena.flip ? -1 : 1) : (gp.side === 0 ? 1 : -1), hp = de9 < 90 ? 7 : de9 < 430 ? 6.5 + 7 * Math.sin(Math.PI * (de9 - 90) / 340) : 3;
                return { x: gp.x + fw * 15, d: gp.d, z: hp / (0.9 + 0.1 * gp.d) }; }
              return { x: dp.x, d: dp.d, z: dv ? 4 : 11 };
            };
          }
        } else tgt = function () { return { x: NETX + dir * 40, d: 0.5, z: 0 }; };
        var ST = free ? { dur: 1150, h: 58, bs: 'lob', tag: 'FREE BALL' } : ({
          line: { dur: 230, h: 0, bs: 'hard', tag: 'SPIKE' }, middle: { dur: 230, h: 0, bs: 'hard', tag: 'SPIKE' }, cross: { dur: 250, h: 0, bs: 'hard', tag: 'CROSS' },
          roll: { dur: 980, h: 48, bs: 'roll', tag: 'ROLL' }, highline: { dur: 900, h: 42, bs: 'roll', tag: 'HIGH LINE' },
          cut: { dur: 480, h: 10, bs: 'cut', tag: 'CUT' }, poke: { dur: 520, h: 14, bs: 'tip', tag: 'POKE' }
        })[D];
        if (e.soft && !free) { var sk = { cross: [1, 1, 'SOFT CROSS'], line: [0.82, 0.75, 'SOFT LINE'], middle: [1.15, 1.3, 'SOFT SEAM'] }[D] || [1, 1, 'SWING']; ST = { dur: Math.round((560 + Math.round((1 - powOf(ap)) * 140)) * sk[0]), h: Math.round((16 + Math.round((1 - powOf(ap)) * 8)) * sk[1]), bs: 'normal', tag: sk[2] }; }   // soft swing keeps its direction: cross = the base loop, line = flatter and quicker, seam = higher and slower   // soft swing: loopy and slow, no streak or shake
        var pfA = powOf(ap), bigA = ST.bs === 'hard' && !e.soft && (pfA >= 0.62 || abM(ap.p, 'heavy') > 0);
        if (ST.bs === 'hard') ST.dur = Math.round(ST.dur * (1.45 - 0.75 * pfA) * (abM(ap.p, 'heavy') > 0 ? 0.88 : 1));   // a 12U swing floats over; a pro swing is a blur
        else if (D === 'poke' && !free) ST.dur = Math.round(ST.dur * (1.2 - 0.3 * pfA));
        if (res.a === 'aerr' && D === 'poke') ST = { dur: 260, h: 4, bs: 'tip', tag: 'POKE' };
        if (res.a === 'kill' && D === 'roll') ST = { dur: 840, h: 44, bs: 'roll', tag: 'ROLL' };
        if (res.a === 'block' && !free && !e.soft && ['roll', 'highline', 'poke', 'cut'].indexOf(D) >= 0) ST = { dur: 360, h: 5, bs: 'tip', tag: ST.tag };   // a placed shot only gets blocked when it's hit flat into the hands
        segs.push({ dur: ST.dur, h: ST.h, bs: ST.bs, lg: !free && ST.bs === 'hard' && !e.soft && res.a === 'kill' && !res.tool && !res.tch ? { k: 'kill', big: bigA } : null, say: pName(ap) + ' · ' + (free ? 'free ball over' : (e.opt ? 'option, ' : '') + (e.soft ? 'soft ' : '') + ATL[D].toLowerCase()) + (e.adj ? ' (read the block)' : '') + (!free && ap.p.abRef && ap.p._ab && ap.p._ab[D] < 0.75 ? ' (still learning it)' : ''), pre: function () { if (free) { ap.jump = 0; ap.pose = 'set'; ap.bumpT = arena.clock; if (fxR() < 0.45) ap.awayT = arena.clock; return; } ap.swingT = arena.clock; ap.swK = swKind(e); ap.big = bigA; contactFx(ap, e, bigA, pfA); if (digPre) digPre(); sides[e.s].forEach(function (pl) { if (pl !== ap && !(res.cover && res.a === 'block')) { pl.tx = pl.hx; pl.td = pl.hd; } }); },   // the hitter's partner drops back to defense as the ball goes over
          from: bnow, to: tgt, track: blkTrack,
          post: function () { if (arena.ball && !free) { r.land = r.land || {}; r.land[k] = { x: arena.ball.x, d: arena.ball.d }; } sides.forEach(function (sd) { sd.forEach(function (pl) { if (pl.pose !== 'ready' && pl.pose !== 'dive') pl.pose = 'idle'; }); }); if (res.a === 'dig') { toBase(e.s); if (!res.touch && !res.free && gp) digFx(gp, res); } },
          dust: res.a !== 'dig' && res.a !== 'block' && !free && !res.cover && !res.tool && !res.ant && !res.tch, impact: ST.bs === 'hard' && (res.a === 'kill' || res.a === 'aerr') && !res.ant && !res.tch, boom: bigA && res.a === 'kill' && !res.tool && !res.tch && !res.close, boomA: 0.8 + 0.5 * pfA, cues: [].concat(killCue ? [{ at: -Math.min(ST.dur - 10, Math.round(ST.dur * 0.4), 420), fn: killCue }] : [], diveCue ? [{ at: -Math.min(ST.dur - 10, 390), fn: diveCue }] : [], res.a === 'dig' && !res.dive && !res.touch && gp ? [{ at: -Math.min(ST.dur - 10, 200), fn: function () { gp.bumpPrepT = arena.clock; } }] : []) });   // dives launch so the ball arrives as they land
        blockJump(e, res, ap, k > start && s0 > 0 ? segs[s0 - 1] : null, segs[segs.length - 1], function () {   // where the ball is headed, without spending playback randomness
          if (res.a === 'dig' && !res.touch) return dp ? dp.x : gp.tx + (zone().x - gp.tx) * (res.dive ? 0.85 : 0.55);
          if (res.a === 'aerr') return outT().x;
          if (res.a === 'net') return NETX + dir * 30;
          return killSpot ? killSpot().x : zone().x;
        }, dv && !res.touch ? { t: ST.dur - Math.min(ST.dur - 10, 390), x: function () {   // diveCue's start and the hands' spot (tgt) once the dive is on
          var tx2 = dp ? dp.x - (dp.x > gp.x ? 1 : -1) * 15 : gp.x, ddx = tx2 - gp.x;
          return gp.x + (Math.abs(ddx) > 5 ? (ddx > 0 ? 1 : -1) : gp.side === 0 ? 1 : -1) * 15;
        } } : null);
        if (res.a === 'aerr' && !res.ant && D !== 'poke') { var oc = segs[segs.length - 1], opre = oc.pre; oc.pre = function () { opre(); var nd = sides[1 - e.s].reduce(function (b, pl) { return !b || Math.abs(pl.x - NETX) > Math.abs(b.x - NETX) ? pl : b; }, null); say(nd, fxOne(['Out!', 'No!', 'Out!'])); if (nd) { nd.tx = nd.x; nd.td = nd.d; } }; }
        if (res.close) segs[segs.length - 1].post = (function (pf) { return function () { pf(); arena.msg = res.a === 'kill' ? 'IN!' : 'OUT'; }; })(segs[segs.length - 1].post);
        if (res.a === 'kill' && res.tool) {   // off the fingers and out of the court
          segs.push({ dur: 760, h: 40, bs: 'lob', from: bnow, to: function () { return { x: NETX + dir * rr(70, 135), d: ap.d < 0.5 ? rr(1.18, 1.35) : rr(-0.35, -0.18), z: 0 }; }, dust: true,
            pre: function () { sparks(arena.ball, 8, ['--ball', '--sand', '--fx-hard'], 1); sayCall(fxOne(['Off the block!', 'Tooled!', 'Wipe!'])); } });
        }
        // a driven ball doesn't die where it lands: it skips off the sand (harder arm, longer skip)
        if (ST.bs === 'hard' && ((res.a === 'kill' && !res.tool && !res.tch) || (res.a === 'aerr' && !res.ant && D !== 'poke'))) {
          var bk = 0.45 + 0.75 * pfA, bLast = null;
          [[1, 1], [0.38, 0.4]].forEach(function (bf, bi) {
            segs.push({ dur: Math.round((300 + 120 * bk) * (bi ? 0.7 : 1)), h: Math.round((5 + 9 * bk) * bf[1]), from: bnow, dust: true, small: true,
              to: function () { var b0 = arena.ball, dd = bLast ? b0.d - bLast.d : (b0.d - ap.d) * 0.12; bLast = { d: b0.d };
                return { x: clamp(b0.x + dir * (10 + 26 * bk) * bf[0], 2, W - 2), d: clamp(b0.d + clamp(dd, -0.12, 0.12) * bf[0], -0.3, 1.3), z: 0 }; } });
          });
        }
        if (res.a === 'kill' && res.tch) segs.push({ dur: 420, h: 14, from: bnow, to: function () { return { x: arena.ball.x + dir * rr(6, 22), d: clamp(arena.ball.d + rr(-0.18, 0.18), -0.1, 1.1), z: 0 }; }, dust: true, pre: function () { sparks(arena.ball, 8, ['--ball', '--sand'], 0.8); if (speed < 8) sfx('dig', 0.7); } });   // fingertips: it squirts off and dies
        if (res.a === 'block' && !res.cover) {   // the stuff scales with who's playing: a kid's block is the ball bouncing off hands; a pro roof gets the full treatment
          var stP = P(1 - e.s, res.i), stS = null, stT = stuffTier(stP, e, ap);
          segs.push({ dur: stT === 3 ? 190 : stT === 2 ? 260 : 380, h: stT === 3 ? 0 : stT === 2 ? 3 : 9, bs: stT === 3 ? 'hard' : 'normal', from: bnow, to: function () { return stS; }, boom: stT === 3, boomA: 1.25, lg: stT >= 2 ? { k: 'stuff', big: stT === 3 } : null, impact: stT >= 2, dust: true,
            pre: function () { var nw = performance.now(); stS = { x: NETX - dir * rr(stT === 1 ? 4 : 8, stT === 1 ? 14 : 22), d: clamp(arena.ball.d + rr(-0.12, 0.12), 0.06, 0.94), z: 0 };
              stuffFx(stT);
              if (speed < 8) sfx(stT === 3 ? 'stuff' : 'block', stT === 3 ? 1.2 : stT === 2 ? 1 : 0.7);
              if (stT >= 2) { stP.ritual = { pose: 'flex', from: arena.clock + 260, until: arena.clock + (stT === 3 ? 1500 : 900) }; say(stP, stT === 3 ? fxOne(['ROOF!', 'Not today!', 'Denied!', 'Get that outta here!', 'Nope!']) : fxOne(['Got it!', 'Yes!', 'Block!'])); }
              else if (fxR() < 0.4) say(stP, fxOne(['Got it!', 'Yes!']));
              sayCall(pName(stP) + (stT === 3 ? ' stuffs ' : ' blocks ') + pName(ap) + (stT === 3 ? '!' : '.'));
              if (stP.side === 0 && stT >= 2) arena.cheer = nw; if (stT >= 2) ap.qAt = nw + 250; } });
          if (stT < 3) segs[segs.length - 1].stuffLvl = stT;
        }
        if (res.a === 'aerr' && res.ant) segs.push({ dur: 420, h: 6, from: bnow, to: function () { return { x: NETX - dir * 5, d: ap.d < 0.5 ? 1.08 : -0.08, z: 0 }; }, dust: true, pre: function () { arena.msg = 'ANTENNA'; } });
        if (res.a === 'block' && res.cover) {
          var cvE = ev[k + 2], cvP = cvE ? P(cvE.s, cvE.i) : null, cvS = null;
          if (cvP) segs.push({ dur: 600, h: 18, from: bnow, to: function () { return cvS; },
            pre: function () { cvS = { x: NETX - dir * rr(14, 28), d: clamp(ap.d + rr(-0.12, 0.12), 0.1, 0.9), z: cvE.dive ? 2 : 7 }; cvP.tx = cvS.x - dir * 3; cvP.td = cvS.d; cvP.sprint = arena.clock + 600; cvP.pose = cvE.dive ? 'dive' : 'ready'; sparks(arena.ball, 6, ['--ball', '--sand'], 0.8); sayCall(pName(cvP) + ': "Cover!"'); say(cvP, 'Cover!'); } });
        }
        if (res.a === 'aerr' && D === 'poke') segs.push({ dur: 280, from: bnow, to: function () { return { x: NETX - dir * 6, d: arena.ball.d, z: 0 }; }, h: 0, dust: true });
      } else if (e.a === 'floor') { segs.push({ dur: 300, from: bnow, to: function () { return { x: arena.ball.x, d: arena.ball.d, z: 0 }; }, h: 0, dust: true }); }
      var made = segs.slice(s0);
      if (made.length) {
        var keyResult = keyContactResult(e, nx);
        if (keyResult) {
          var flight = made[e.a === 'serve' ? made.length - 1 : 0];
          made[0].keyStart = keyPlayLabel(e);
          flight.keyFlight = true;
          if (!(e.a === 'serve' && nx.a === 'ace' && nx.let)) flight.keyResult = keyResult;
        } else if (e.a === 'ace' && e.let && ev[0].coached) {
          made[0].keyFlight = true;
          made[0].keyResult = keyContactResult(ev[0], e);
        }
        if (e.a === 'serve') {
          if (e.coached && e.s === 0) made.forEach(function (seg) { seg.serveFocus = true; });
          made[0].snd = 'tweet'; var fl = made[made.length - 1]; fl.snd = 'serve'; fl.sndA = e.type === 'topspin' ? 1.25 : e.type === 'basic' || e.type === 'sky' ? 0.6 : 0.9;
        }
        else if (e.a === 'pass' || e.a === 'dig') { made[0].snd = e.a === 'dig' && !e.free ? 'dig' : 'bump'; made[0].sndA = e.hard ? 1.35 : 1; }
        else if (e.a === 'set') made[0].snd = e.hand ? 'set' : 'bump';
        else if (e.a === 'attack') { var apS = P(e.s, e.i), pfS = powOf(apS); made[0].snd = e.shot === 'free' ? 'bump' : e.dir === 'poke' && !e.soft ? 'knuck' : e.soft || e.shot === 'shot' ? 'shot' : 'spike'; made[0].sndA = made[0].snd === 'spike' ? 0.6 + 0.7 * pfS : e.soft ? 0.7 : 1; if (nx && nx.a === 'block' && nx.cover) made[0].sndEnd = 'block'; if (nx && nx.a === 'kill' && nx.tool && made[1]) made[1].snd = 'block'; }
        else if (e.a === 'joust') made[0].snd = 'block';
        else if (e.a === 'net') made[0].snd = 'net';
        else if (e.a === 'whistle') made[0].snd = 'whistle';
      }
      if (e.a === 'dig' && e.great && segs[s0]) segs[s0].lg = { k: e.pancake ? 'pancake' : 'dig', big: true };   // Legend: a great dig is a hero shot too (Eli, Dec 7)
    });
    // The preceding pass still gets its jump-set cue when the set is waiting on a call.
    addJumpSet(ev[end]);
    if (cursor) { cursor.index = end; cursor.last = last; }
    return segs;
  }
  var loopId = 0;
  // scoreboard portraits: head and shoulders, cropped from each player's sprite
  function faceCanvas(p, J, f) {
    var c = document.createElement('canvas'); c.width = 48; c.height = 48; c.className = 'face'; if (p.name) { c.setAttribute('data-tip', p.name); }
    var g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.setTransform(3, 0, 0, 3, 0, 0);
    g.fillStyle = pal(mixC(J, tok('--line'), 0.55)); g.fillRect(0, 0, 16, 16);
    player(mqSlotOfP(p), g, 8, 25, p.look || BASE_LOOK, J, null, 'idle', f, false, 0); return c;
  }
  function boardFaces(M) {
    [['usFaces', M.us, tok('--leg'), 1], ['themFaces', M.them, tok('--opp'), -1]].forEach(function (q) {
      var el = $(q[0]); if (!el) return; el.innerHTML = ''; (q[1] || []).slice(0, 2).forEach(function (p) {
        // the tip sits on a wrapper so the match screen can mark it with an "i" (a canvas can't carry one)
        var c = faceCanvas(p, q[2], q[3]), w = document.createElement('span'); w.className = 'fw';
        if (c.hasAttribute('data-tip')) { w.setAttribute('data-tip', c.getAttribute('data-tip')); c.removeAttribute('data-tip'); }
        w.appendChild(c); el.appendChild(w);
      });
      if ((q[1] || []).length > 2) { var mo = document.createElement('span'); mo.className = 'fmore'; mo.textContent = '+' + (q[1].length - 2); el.appendChild(mo); }
    });
  }
  var COACH_NAMES = {
    serve: ['Serve type', SVL, { basic: 'Basic', float: 'Float', jumpfloat: 'Jump float', topspin: 'Topspin', sky: 'Skyball' }],
    set: ['Set technique', { bump: 'Bump set', hand: 'Hand set', jump: 'Jump set', option: 'Attack on two' }, { bump: 'Bump', hand: 'Hands', jump: 'Jump', option: 'On two' }],
    attack: ['Attack', ATL, { line: 'Line', cross: 'Cross', middle: 'Middle', roll: 'Roll', cut: 'Cut', poke: 'Poke', highline: 'High line' }],
    block: ['Block', CALLL, { line: 'Line', angle: 'Angle', fake3: 'Fake → line', fake4: 'Fake → angle', pull: 'Pull' }],
    dig: ['Dig', { base: 'Hold base', line: 'Cover line', cross: 'Cover cross', split: 'Split court', tomahawk: 'Tomahawk dig' },
      { base: 'Base', line: 'Line', cross: 'Cross', split: 'Split', tomahawk: 'Tomahawk' }]
  };
