  /* ---------- Key Rallies K3R: the key rally plays back from its recording ---------- */
  // Once a key rally is decided, the match view plays it from the spatial model's timeline (rally.tl): everyone where the
  // model had them, the ball on its recorded flights, a camera that follows the ball, and Key Moments' frame, contact
  // bursts and hit-stops on her own touches. It reads only the recording (plus the rally's own effect dice, like every
  // rally), so it can't change a result. Skip jumps to the end of the rally.
  // Metres to the arena: court lines x 22..298 (16 m), d 0.06..0.94 (8 m); a 24-unit player is about 1.85 m tall.
  var TLR = { px: 276 / 16, d: 0.88 / 8, z: 13, lead: 0.8, toss: 0.6, tail: 1.1, zoom: 0.16, cam: 160, walk: 55, walkMax: 2.2, gap: 0.7 };   // a faster walk-on makes the eased walk peak over 8.5 m/s (tests/key-rally-motion.js), so steps speed up by their playback pace instead (KR_PACE)
  var TLR_SND = { serve: 'serve', pass: 'bump', dig: 'dig', block: 'block' }, TLR_SAY = { serve: 'serve', pass: 'pass', set: 'set', attack: 'attack', dig: 'dig', beat: 'off the arms', block: 'block touch', joust: 'joust at the net' };
  function tlrOk(r) { return !!(r && r.kr && r.tl && r.tl.v === 1 && r.tl.acts && r.tl.acts.length && play && !play.replay && arena && arena.fmt === 2 && arena.sides[0].length === 2 && arena.sides[1].length === 2); }
  function tlrPt(tl, p) { var s0 = spS(tl.cs[0]); return { x: NETX - s0 * p.x * TLR.px, d: 0.5 + s0 * p.y * TLR.d, z: Math.max(0, (p.z || 0) * TLR.z) }; }
  // where the screen draws everyone at time t (metres, global frame): the recording, except that two teammates the model
  // has closer than TLR.gap are drawn that far apart, so two figures never merge into one (Dec 8: about one team-rally in
  // twelve had teammates within 0.4 m, crossing paths or both standing on one spot). Drawing only: the model, the decisions
  // and the results never see it.
  function tlrSpots(tl, t) {
    var raw = function (tt) { return [0, 1].map(function (s) { return [0, 1].map(function (i) { var p = spPosAt(tl, s, i, tt); return { x: p.x, y: p.y }; }); }); };
    return tlrSep(raw, t, tl.acts[0].t - TLR.toss - 3, tl.end, tl);
  }
  // parts teammates who are closer than TLR.gap at time t; fn(t) gives everyone's spot (metres) at any time in [t0, t1].
  // They part along one direction for the whole time they are close (between the ways they stood when they came together
  // and when they parted), so the side each passes on stays the same all the way through (no swapping sides in one frame),
  // and the parting starts and ends at nothing. Nobody is moved near her own contact (tl's acts), so every touch is drawn exactly where the model played it.
  function tlrSep(fn, t, t0, t1, tl) {
    var o = fn(t), G2 = 2 * TLR.gap, D = function (P, s) { return Math.sqrt(Math.pow(P[s][1].x - P[s][0].x, 2) + Math.pow(P[s][1].y - P[s][0].y, 2)); };
    for (var s = 0; s < 2; s++) {
      if (D(o, s) >= G2) continue;
      var w = [0, 1].map(function (i) { var m = 1; if (tl) tl.acts.forEach(function (q) { if (q.s === s && q.i === i) m = Math.min(m, clamp((Math.abs(q.t - t) - 0.15) / 0.3, 0, 1)); }); return m; });
      if (w[0] + w[1] < 1e-6) continue;
      // the moments they come within twice the gap and leave it again (or the clip's ends)
      var ends = [-1, 1].map(function (dir) {
        var tt = t, lim = dir < 0 ? t0 : t1;
        for (var n = 0; n < 60; n++) {
          var t2 = dir < 0 ? Math.max(lim, tt - 0.05) : Math.min(lim, tt + 0.05);
          if (D(fn(t2), s) >= G2) { var lo = tt, hi = t2; for (var b = 0; b < 6; b++) { var mid = (lo + hi) / 2; if (D(fn(mid), s) >= G2) hi = mid; else lo = mid; } return fn(hi); }   // the moment itself, not the nearest sample
          tt = t2; if (t2 === lim) break;
        }
        return fn(tt);
      });
      var r = function (P) { var x = P[s][1].x - P[s][0].x, y = P[s][1].y - P[s][0].y, l = Math.sqrt(x * x + y * y) || 1; return { x: x, y: y, ux: x / l, uy: y / l }; };
      var rs = r(ends[0]), re = r(ends[1]), rn = r(o), nx = rs.ux + re.ux, ny = rs.uy + re.uy, nl = Math.sqrt(nx * nx + ny * ny);
      if (nl < 1e-3) { nx = -rs.uy; ny = rs.ux; nl = 1; }   // a head-on swap: part them sideways
      nx /= nl; ny /= nl;
      // push b along n (a the other way) until they are f(d) apart: d itself from twice the gap out, easing to the gap when
      // the model has them on one spot (f = gap + d * d / (4 gap) meets d smoothly, so nobody lurches); nothing when they
      // come together or part, as n points from a to b at both of those moments
      var rd = rn.x * nx + rn.y * ny, rr2 = rn.x * rn.x + rn.y * rn.y, f = TLR.gap + rr2 / (2 * G2), lam = -rd + Math.sqrt(Math.max(0, rd * rd - rr2 + f * f));
      if (!(lam > 0)) continue;
      var k0 = lam * w[0] / (w[0] + w[1]), k1 = lam * w[1] / (w[0] + w[1]);
      o[s][0].x -= nx * k0; o[s][0].y -= ny * k0; o[s][1].x += nx * k1; o[s][1].y += ny * k1;
    }
    return o;
  }
  // each timeline act's event in rally.ev (the n-th act of a kind is the n-th event of that kind); block jumps have none
  function tlrEvs(r, tl) {
    var used = {};
    return tl.acts.map(function (a) {
      if (a.a === 'block jump') return null;
      var k = 0, n = used[a.a] || 0; for (var j = 0; j < r.ev.length; j++) if (r.ev[j].a === a.a && k++ === n) { used[a.a] = n + 1; return r.ev[j]; }
      return null;
    });
  }
  // Eli, Dec 15: the blocker leaves the sand after the hitter, timed off the ball, as normal play does (src/21 blockJump):
  // at the top of her jump as the ball gets to the net, never sooner than a read after the hitter's takeoff. A hard swing
  // gets there fast, so she goes soon after the hitter; a soft shot hangs, so she waits. Drawing only (the recording's
  // block jump act keeps its time for everything else).
  function tlrBlockT(tl, bj) {
    var at = null; for (var j = 0; j < tl.acts.length; j++) { var q = tl.acts[j]; if (q.a === 'attack' && q.s !== bj.s && q.t >= bj.t - 0.05) { at = q; break; } }
    if (!at) return bj.t;
    var hp = arena.sides[at.s] && arena.sides[at.s][at.i], J = hp ? jumpOf(hp) : 12, up = (lead(J) + 10) / 1000, rise = lead(14) / 1000;
    var f = null; tl.fl.forEach(function (g) { if (!f && g.t0 >= at.t - 1e-6) f = g; });
    var c = f ? spNetCross(f) : null, tn = c ? c.t : f ? f.T : 0.1;   // a ball stopped at the block ends its flight there
    return Math.max(at.t - up + BLOCK_READ / 1000, at.t + tn - rise);
  }
  // the cues that animate the recording: run-ups, jumps and contacts, each at its recorded time (seconds)
  // Eli, Dec 16 (4): "I've never seen my character dive in a key rally." The recording marks a dig made at full stretch
  // (the engine's dive: about a quarter of digs), but the replay drew every dig as a standing bump. It now draws the dive.
  var TLR_DIVE = { lead: 0.28, hold: 0.75 };
  function tlrDive(tl, a, e) { return !!(a.dive || (e && e.dive)); }
  function tlrCues(r, tl) {
    var q = [], A = arena.sides, me = play.krCi || 0, EV = tlrEvs(r, tl);
    // Legend in the replay (Eli, Dec 7): the hit that ends the point and great digs are hero shots. Dec 8 (3B): by the same
    // rules as normal play, only a hard-driven kill, a big serve's ace, a roof block or a hard-driven dig gets the full moment
    // (tier 2: bullet time, punch-in); a roll, cut, poke or soft kill, a float ace, a lighter block or a soft great dig only its word
    var atkOf = function (j) { for (var m = j - 1; m >= 0; m--) if (r.ev[m].a === 'attack') return r.ev[m]; return null; };
    var stuffOf = function (a, j) { var ae = atkOf(j), bp = A[a.s] && A[a.s][a.i], ap = ae && A[ae.s] && A[ae.s][ae.i]; return bp && ap ? stuffTier(bp, ae, ap) : 1; };
    var lgOf = function (a, e) {
      if (!e) return null; var j = r.ev.indexOf(e), nx = r.ev[j + 1];
      if (a.a === 'serve' && nx && nx.a === 'ace' && !nx.let) { var bgS = e.type === 'topspin' || e.type === 'jumpfloat'; return { k: 'ace', big: bgS, tier: bgS ? 2 : 1 }; }
      if (a.a === 'attack' && nx && nx.a === 'kill' && !nx.tool && !nx.tch) { var hd = swKind(e) === 'hard', bt = tl.acts.some(function (q) { return q.a === 'beat'; }); return { k: 'kill', big: hd, tier: hd ? 2 : 1, fooled: !bt && /^(roll|cut|highline)$/.test(e.dir || '') ? nx : null }; }   // she got to it (beat): not fooled
      if (a.a === 'block' && !e.cover && j === r.ev.length - 1) { var stT = stuffOf(a, j); return stT >= 2 ? { k: 'stuff', big: stT === 3, tier: stT === 3 ? 2 : 1 } : null; }
      if ((a.a === 'dig' || a.a === 'pass') && e.great) return { k: e.pancake ? 'pancake' : 'dig', big: !!e.hard, tier: e.hard ? 2 : 1 };
      return null;
    };
    var cue = function (t, fn) { q.push({ t: t, fn: fn }); };
    tl.acts.forEach(function (a, ai) {
      var pl = A[a.s] && A[a.s][a.i]; if (!pl) return;
      var e = EV[ai], mine = a.s === 0 && a.i === me, lg = lgOf(a, e);
      if (lg && lg.fooled) {   // the defender the shot beat: a red ?! as it lands
        var lf = null; tl.fl.forEach(function (f) { if (!lf && f.t0 >= a.t - 1e-6) lf = f; });
        var dv = A[1 - a.s] && A[1 - a.s][lg.fooled.ti != null ? lg.fooled.ti : 0];
        if (lf && dv) cue(lf.t0 + lf.T * 0.8, function () { legendHuh(dv); });
      }
      var touch = function (snd, amt, bs) { return function () {
        if (snd) sfx(snd, amt);
        if (a.a !== 'block jump') sayPlay(pName(pl) + ' · ' + krSay(a, e));
        play.tlr.bs = bs || 'normal'; arena.trail = []; play.tlr.lastDot = -1;   // Dec 8 (3C): a streak only behind a hard-driven ball, dots behind the rest, as in normal play
        if (a.a === 'attack') play.tlr.atk = { pl: pl, e: e, bs: bs || 'normal' };
        if (!play.tlr.step) tlrTouchFx(a, e, pl);   // Dec 8 (3A): the same contact effects as normal play
        if (lg && !play.tlr.step) { legendHit({ lg: lg }); return; }   // the replay's hero shot (Legend)
        if (mine && a.a !== 'block jump' && !play.tlr.step) showKeyContact([krSay(a, e).replace(/^./, function (c) { return c.toUpperCase(); }), 'live']);   // steps play straight through (Eli, Dec 7)
      }; };
      if (a.a === 'serve') {
        var ty = (e && e.type) || 'float', sj = { float: 4, jumpfloat: 10, topspin: 14 }[ty] || 0, dr = { topspin: 420, jumpfloat: 300, float: 250 }[ty];
        cue(a.t - TLR.toss, function () { pl.pose = 'ready'; });
        if (dr) cue(a.t - dr / 1000, function () { pl.drawT = arena.clock; pl.big = ty === 'topspin'; });
        if (sj) cue(a.t - lead(sj) / 1000, function () { pl.jump = sj; pl.pose = 'serve'; });
        cue(a.t, function () { pl.swingT = arena.clock; pl.swK = SWK_SERVE[ty] || 'none'; if (!sj) pl.pose = 'ready'; touch('serve', 1, ({ basic: 'lob', sky: 'lob', topspin: 'hard' })[ty] || 'float')(); });
        cue(a.t + 0.5, function () { if (pl.pose === 'serve') pl.pose = 'ready'; });   // landed: she runs in as herself, not in the serve pose (Dec 8)
      } else if (a.a === 'pass' || a.a === 'dig' || a.a === 'beat') {
        if (tlrDive(tl, a, e)) {   // Eli, Dec 16 (4): a dig at full stretch is drawn as the dive normal play draws
          cue(a.t - TLR_DIVE.lead, function () { var c = tlrPt(tl, a); pl.tx = c.x; pl.td = c.d; pl.pose = 'dive'; });
          cue(a.t + TLR_DIVE.hold, function () { if (pl.pose === 'dive') pl.pose = 'ready'; });
        }
        cue(tlrPrep(tl, a, 0.4), function () { pl.bumpPrepT = arena.clock; });
        cue(a.t, function () { pl.bumpT = arena.clock; touch(a.a === 'beat' || e && e.a === 'dig' && !e.free ? 'dig' : 'bump')(); });
      } else if (a.a === 'set') {
        var hand = !!(e && e.hand);
        cue(tlrPrep(tl, a, 0.45), function () { if (hand) pl.setPrepT = arena.clock; else pl.bumpPrepT = arena.clock; });
        cue(a.t, function () { pl.pose = 'set'; if (hand) pl.setT = arena.clock; else pl.bumpT = arena.clock; touch(hand ? 'set' : 'bump')(); });
        cue(a.t + 0.3, function () { if (pl.pose === 'set') pl.pose = 'ready'; });   // the ball is gone: she moves off to cover with her hands down (Dec 8)
      } else if (a.a === 'attack') {
        var kd = swKind(e), free = kd === 'free', J = free ? 0 : jumpOf(pl), big = kd === 'hard' && (powOf(pl) >= 0.62 || abM(pl.p, 'heavy') > 0);
        if (J) {
          cue(a.t - (lead(J) + 190) / 1000, function () { pl.loadT = arena.clock; pl.loadDur = 180; pl.swK = kd; pl.big = big; if (pl.pose === 'serve' || pl.pose === 'set') pl.pose = 'ready'; });   // no old serve or set pose comes back on landing (Dec 11)
          cue(a.t - (lead(J) + 10) / 1000, function () { pl.jump = J; pl.atkJ = J; pl.atkT = arena.clock; if (arena.fmt !== 6) { emitSand(pl.x, pl.d, big ? 10 : 6, big ? 1 : 0.75, pl.side === 0 ? -1 : 1); pressSand(pl.x, pl.d, 'skid', fxR()); } });
        }
        cue(a.t, function () { pl.swingT = arena.clock; if (free) pl.bumpT = arena.clock; touch(free ? 'bump' : kd === 'hard' ? 'spike' : 'shot', kd === 'hard' ? 0.6 + 0.7 * powOf(pl) : 1, kcAtkBs(kd))(); });
      } else if (a.a === 'block jump') {
        var bjT = tlrBlockT(tl, a);
        cue(bjT, function () { pl.jump = 14; pl.pose = 'block'; });
        cue(bjT + 0.75, function () { if (pl.pose === 'block') pl.pose = 'ready'; });
      } else if (a.a === 'joust') {
        cue(a.t - lead(15) / 1000, function () { pl.jump = 15; pl.pose = 'block'; });
        cue(a.t, touch('block'));
        cue(a.t + 0.6, function () { pl.pose = 'ready'; });
      } else cue(a.t, touch(TLR_SND[a.a] || 'bump'));
    });
    tl.fl.forEach(function (f, j) {   // a tool: the ball meets the blocker's hands (no event of its own), then flies out
      if (f.k !== 'tool' || !tl.fl[j + 1] || tl.fl[j + 1].k !== 'tool') return;
      var bj = tl.acts.filter(function (a) { return a.a === 'block jump' && a.t <= f.t0 + f.T + 1e-6; }).pop(), bp = bj && A[bj.s] && A[bj.s][bj.i];
      cue(f.t0 + f.T, function () { sfx('block', 0.7); if (bp) sayPlay(pName(bp) + ' · off the hands'); play.tlr.bs = 'normal'; arena.trail = []; });
    });
    return q.sort(function (x, y) { return x.t - y.t; });
  }
  // the replay's contact effects (Eli, Dec 8, 3A), by normal playback's own rules and helpers (src/21): a topspin serve's pop, a
  // dig's burst, a block's stuff. Looks only, on the replay's cosmetic dice
  function tlrTouchFx(a, e, pl) {
    if (!e || !arena.ball) return;
    if (a.a === 'serve' && e.type === 'topspin') { var nw = performance.now(); arena.pops.push({ x: arena.ball.x, d: arena.ball.d, z: arena.ball.z, t0: nw, big: powOf(pl) > 0.6 }); arena.hitstop = nw + FX.stopServe; }
    else if (a.a === 'dig' && e.a === 'dig' && !e.touch && !e.free) digFx(pl, e);
    else if (a.a === 'block' && e.a === 'block' && !e.cover) { var R = play.tlr, at = R && R.atk; stuffFx(at ? stuffTier(pl, at.e, at.pl) : 1); }
  }
  // when a passer or setter shows her platform or hands before a contact: `early` seconds before it, but not while she is
  // still running to the ball (Dec 8: the pose slid across the sand); at the latest 0.1 s before the touch
  function tlrPrep(tl, a, early) {
    var arr = a.t - early; tl.segs[a.s][a.i].forEach(function (g) { if (g.t0 < a.t - 1e-6 && g.t1 > arr && Math.abs(g.x1 - g.x0) + Math.abs(g.y1 - g.y0) > 0.05) arr = Math.min(g.t1, a.t); });
    return Math.min(arr, a.t - 0.1);
  }
  // Eli, Dec 17 (*1: "they should look exactly like how the simulator is played"): the replay after a key rally is the
  // watched match's own playback of the rally (setRallySegments, src/21 buildSegs), at the match's speed, with its walk to
  // the line, spin, toss, contact freezes and Hype. It opens on a cut (arena.fade) with everyone on their base spot. The
  // recording still drives the steps between her decisions (krClip); the replay no longer redraws it. Looks only.
  function tlrWatch(r) {
    KRV.hold = null; krOverOff();
    arena.fade = performance.now();
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.x = pl.tx = pl.hx; pl.d = pl.td = pl.hd; pl.vx = pl.vd = 0; pl.apr = null; pl.ritual = null; pl.jump = 0; pl.air = false; pl.jh = 0; pl.vz = 0; pl.pose = 'idle'; }); });
    arena.trail = []; arena.path = []; arena.msg = '';
    play.krRep = play.ri;
    setRallySegments(r);
    var b = $('krSkip'); if (b) b.hidden = false;
    sayPlay('Key rally · replay');
  }
  // Eli, Dec 17 (3B): a pause during the replay lists her picks, each with the same result line the steps gave
  var KR_RECAP_L = { serve: 'Serve', receive: 'Receive', defend: 'Defense', attack: 'Attack', adjust: 'Attack', set: 'Set', call: 'Call' };
  function krRecapRows() {
    if (!tlrWatching() || play.krLast !== play.ri || !play.krHist || !play.krHist.length) return [];
    var r = play.M && play.M.rallies[play.ri]; if (!r || !r.ev) return [];
    var K = { ci: play.krCi || 0 }, out = [];
    play.krHist.forEach(function (h) { var f = krOutcome(K, h, r.ev, r.tl, 0); if (f && f.txt) out.push({ k: KR_RECAP_L[h.kind] || h.kind, txt: f.txt, good: f.good }); });
    return out;
  }
  function krRecapUpd() {
    var el = $('krRecap'); if (!el) return;
    var rows = paused ? krRecapRows() : [];
    if (!rows.length) { el.hidden = true; return; }
    el.innerHTML = '<div class="rh">Your picks</div><ol>' + rows.map(function (o) { return '<li class="' + (o.good === true ? 'g' : o.good === false ? 'b' : '') + '"><b>' + esc(o.k) + '</b>' + esc(o.txt) + '</li>'; }).join('') + '</ol>';
    var cv = $('court');   // Stadium places it from the court's own edges (CSS); the plain page from the canvas here
    el.style.left = ST.on ? '' : (cv.offsetLeft + cv.clientLeft + cv.clientWidth / 2) + 'px'; el.style.top = ST.on ? '' : (cv.offsetTop + cv.clientTop + cv.clientHeight - 6) + 'px';
    el.hidden = false;
  }
  function tlrWatching() { return !!(play && play.krRep != null && play.krRep === play.ri && play.segs); }
  // Eli, Dec 16 (floats didn't float in key rallies and replays): a float serve wobbles in the air as it does in a watched
  // match (src/22-match-playback: the same sway, the same size, strongest mid-flight). Drawing only
  function tlrFloat(tl, t, q) {
    var f = tl.fl[0]; if (!f || t < f.t0 || t >= f.t0 + f.T) return;
    var k = (t - f.t0) / f.T, ms = (t - f.t0) * 1000; if (k >= 0.95) return;
    var wa = Math.sin(k * Math.PI); q.d += Math.sin(ms / 34) * 0.04 * wa; q.z += Math.sin(ms / 50) * 3.2 * wa;
  }
  // Eli, Dec 16 (*2): the ball meets the hands. The recording's contact heights are in metres and the drawn jumps are the
  // sprites' own, so a spike met the ball about a head above her hand. Within TLR_HAND.w seconds of each touch the drawn
  // ball eases onto her hand (normal play's hand(), src/21): exactly there at the touch, the recorded flight elsewhere.
  var TLR_HAND = { w: 0.2 };
  // where her hands are: normal play's hand(), or at full stretch in a dive (normal play's dive, src/21)
  function tlrHandOf(pl) {
    if (!pl.diveOn) return hand(pl);
    var de = arena.clock - pl.diveT0, fw = pl.diveDir ? pl.diveDir * (arena.flip ? -1 : 1) : (pl.side === 0 ? 1 : -1), hp = de < 90 ? 7 : de < 430 ? 6.5 + 7 * Math.sin(Math.PI * (de - 90) / 340) : 3;
    return { x: pl.x + fw * 15, d: pl.d, z: hp / (0.9 + 0.1 * pl.d) };
  }
  function tlrHand(R, q) {
    var tl = R.tl, best = null, bw = 0;
    for (var j = 0; j < tl.acts.length; j++) {
      var a = tl.acts[j]; if (a.a === 'block jump' || a.a === 'beat' || a.a === 'whistle') continue;
      var u = 1 - Math.abs(R.t - a.t) / TLR_HAND.w; if (u <= bw) continue;
      var pl = arena.sides[a.s] && arena.sides[a.s][a.i]; if (pl) { best = pl; bw = u; }
    }
    if (!best) return q;
    var h = tlrHandOf(best), w = bw * bw * (3 - 2 * bw);
    return { x: q.x + (h.x - q.x) * w, d: q.d + (h.d - q.d) * w, z: q.z + (h.z - q.z) * w };
  }
  function tlrBall(R) {
    var tl = R.tl, a = tl.acts[0], b = R.t >= R.a0 ? spBallAt(tl, R.t) : null;
    if (b) { var q = tlrPt(tl, b); if (R.bs === 'float') tlrFloat(tl, R.t, q); return tlrHand(R, q); }
    if (R.t < R.a0) {   // in the server's hand while she walks to her spot, then the toss up to the contact
      var sv = arena.sides[a.s][a.i], c = tlrPt(tl, a), hx = sv.x + (a.s === 0 ? 3 : -3), u = clamp((R.t - (R.a0 - TLR.toss)) / TLR.toss, 0, 1);
      return tlrHand(R, { x: hx + (c.x - hx) * u, d: sv.d + (c.d - sv.d) * u, z: 13 + (c.z - 13) * Math.sin(u * Math.PI / 2) });
    }
    return R.last;   // after the last flight: where it came down
  }
  function tlrStep(dt) {
    var R = play.tlr, tl = R.tl;
    R.t += dt / 1000;
    if (R.step) R.t = Math.min(R.t, R.end);   // a step's last frame is exactly the moment of the decision
    tlrPlace(R, dt);
    if (R.form) { if (R.t >= R.end) tlrEnd(); return; }
    var b = tlrBall(R);
    if (b) {
      arena.ball = { x: b.x, d: b.d, z: b.z }; R.last = arena.ball; arena.bs = R.bs;
      if (R.bs === 'hard') { arena.trail.push({ x: b.x, d: b.d, z: b.z }); if (arena.trail.length > 10) arena.trail.shift(); } else if (arena.trail.length) arena.trail.shift();
      if (R.bs !== 'hard' && R.bs !== 'normal' && R.t - (R.lastDot || 0) >= 0.03) { R.lastDot = R.t; arena.path.push({ x: b.x, d: b.d, z: b.z, t0: performance.now(), bs: R.bs }); }   // as normal play: dots behind a placed, floated or lobbed ball
      var k = 1 - Math.exp(-dt / TLR.cam), cg = b;   // every clip is a step now (the replay is the watched playback, Dec 17)
      if (!R.cam) R.cam = { x: cg.x, d: cg.d, z: cg.z }; else { R.cam.x += (cg.x - R.cam.x) * k; R.cam.d += (cg.d - R.cam.d) * k; R.cam.z += (cg.z - R.cam.z) * k; }
    }
    while (R.ci < R.cues.length && R.cues[R.ci].t <= R.t) R.cues[R.ci++].fn();
    var lf = tl.fl[tl.fl.length - 1];
    if (!R.landed && lf && R.t >= lf.t0 + lf.T && b) {
      R.landed = true;
      if (b.z < 3) {   // the ball comes down: normal play's landing (src/21 landFx), with the shake and the boom of a hard-driven kill
        var lastE = R.r.ev[R.r.ev.length - 1] || {}, at = R.atk, hardK = !!(at && at.bs === 'hard' && !R.step && (lastE.a === 'kill' || lastE.a === 'aerr') && !lastE.ant && !lastE.tch);
        var bigK = hardK && lastE.a === 'kill' && !lastE.tool && !lastE.close && !at.e.soft && (powOf(at.pl) >= 0.62 || abM(at.pl.p, 'heavy') > 0);
        arena.ball = { x: b.x, d: b.d, z: Math.min(b.z, 1.9) }; landFx({ dust: true, bs: R.bs, impact: hardK, boom: bigK, boomA: at ? 0.8 + 0.5 * powOf(at.pl) : 1 });
      }
      if (R.r.win === 0) arena.cheer = performance.now();
      if (R.bs === 'hard' && b.z < 3) R.bnc = kcBounce(lf);   // a hard swing's ball bounces off the sand (Eli, Dec 7)
    }
    if (R.bnc) { var bq = kcBounceAt(R.bnc, R.t - (lf.t0 + lf.T)); if (bq) { var bp = tlrPt(tl, bq); arena.ball = { x: bp.x, d: bp.d, z: bp.z }; R.last = arena.ball; } }
    if (!play.keyAction) play.keyAction = R.action;
    if (R.t >= R.end) tlrEnd();
  }
  // everyone during the replay: the recorded spot, eased in from where they stood (placed after the clock moves, so
  // players and ball always show the same moment). Where they stood is an offset from the recording that fades out
  // (Dec 8: a straight blend toward a moving spot left them standing, then sprinting at up to 12 m/s to catch up)
  function tlrPlace(R, dt) {
    var tl = R.tl, dts = dt / 1000, at = function (t) {   // everyone's spot (metres) at clip time t: the recording plus the fading offset
      var u = clamp((t - R.t0) / R.lead, 0, 1), e = u * u * (3 - 2 * u);
      return [0, 1].map(function (s) { return [0, 1].map(function (i) {
        var q = R.form ? tlrPt({ cs: R.cs }, R.form[s][i]) : tlrPt(tl, spPosAt(tl, s, i, Math.max(t, R.a0 - TLR.toss))), f = R.from[s][i];
        return { x: (q.x + f.ox * (1 - e)) / TLR.px, y: (q.d + f.od * (1 - e)) / TLR.d };
      }); });
    };
    // teammates parted (tlrSpots' rule) on the eased spots, so a walk-on or the fading offset can't cross them either; once
    // the offset is gone this is exactly tlrSpots
    var G = tlrSep(at, R.t, R.t0, R.end, tl), A = at(R.t), ramp = clamp((R.t - R.t0) / Math.min(R.lead, 0.4), 0, 1);   // arena units / scale, so the gap is in metres here too
    ramp = ramp * ramp * (3 - 2 * ramp);   // the parting eases in, so nobody jumps on the clip's first frame
    arena.sides.forEach(function (sd, s) { sd.forEach(function (pl, i) {
      var x = (A[s][i].x + (G[s][i].x - A[s][i].x) * ramp) * TLR.px, d = (A[s][i].y + (G[s][i].y - A[s][i].y) * ramp) * TLR.d, ox = pl.x, od = pl.d;
      pl.x = pl.tx = x; pl.d = pl.td = d;
      if (dts > 0) { pl.vx = (x - ox) / dts; pl.vd = (d - od) / dts; }
      pl.stride = (pl.stride || 0) + Math.sqrt(Math.pow(x - ox, 2) + Math.pow((d - od) * 138, 2));
    }); });
  }

  // a player's own frame during the replay: jumps and landings as usual, and footprints; the replay places them
  function tlrActor(pl, dt, n, h) {
    for (var k = 0; k < n; k++) if (pl.air) { pl.jh += pl.vz * h; pl.vz -= GRAV * h; if (pl.jh <= 0) { pl.jh = 0; pl.vz = 0; pl.air = false; pl.jump = 0; pl.landT = arena.clock; } }
    sandFx(pl, dt);
  }
  function tlrEnd() {
    var R = play.tlr; if (!R) return;
    if (R.step) return krClipEnd(R);
    // everyone stays where the last frame showed them (Dec 8: snapping to the rally's end pulled a server still running in back 3 m)
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) {
      pl.tx = pl.x; pl.td = pl.d; pl.vx = 0; pl.vd = 0; pl.jump = 0; pl.air = false; pl.jh = 0; pl.vz = 0; if (pl.pose === 'block' || pl.pose === 'serve' || pl.pose === 'set') pl.pose = 'ready';
    }); });
    if (!R.landed && R.last) arena.ball = R.last;
    play.tlr = null; play.keyAction = null; arena.trailC = null;
    var b = $('krSkip'); if (b) b.hidden = true;
    endRally();
  }
  function tlrSkip() {
    if (play && play.tlr) { play.keyContact = null; arena.hitstop = 0; tlrEnd(); return; }
    if (tlrWatching()) { play.keyContact = null; arena.hitstop = 0; play.wait = 0; play.seg = null; play.keyFlight = null; endRally(); }   // the watched replay ends at once, and the point is scored
  }
