  function startPlayback(M) {
    try { boardFaces(M); } catch (e) {}
    paused = false; if ($('pauseBtn')) { $('pauseBtn').setAttribute('aria-pressed', 'false'); $('pauseBtn').textContent = 'Pause'; }
    krHide(); $('krSkip').hidden = true; $('krUndo').hidden = true; $('krUndo2').hidden = true; musPlay('match');
    loopId++; lastTs = 0; ambStop(); ambStart(M.env && M.env.beach, M.env && M.env.str);
    play = { M: M, ri: 0, segs: null, si: 0, t: 0, seg: null, from: null, to: null, wait: 0, done: false, lastSet: -1, legend: scene().hype === 'legend' };   // Legend: Visuals > Hype (Eli, Dec 7: in career too)
    arena.cut = null; legendReset();
    $('coachStatus').textContent = '';
    $('live').open = window.innerWidth > 560;
    arena.flip = false; arena.env = M.env; BGV = { venue: (M.env && M.env.venue) || 'beach', tod: (M.env && M.env.tod) || null }; $('envTxt').textContent = envText(M.env); updTO();
    $('feed').innerHTML = ''; $('feed2').innerHTML = ''; $('feed').classList.remove('done'); xpInit();
    var OPI = current && current.plan && current.plan.opp && OPP_ID[current.plan.opp.id];
    if (OPI) addFeed('<div class="setline idnline"' + tipA('Scouting: ' + OPI.n, OPI.d + ' Counter: ' + OPI.tip) + '>Scouting: <b>' + esc(OPI.n) + '</b></div>');
    $('result').hidden = true; $('live').hidden = false; renderLive(M, -1); boardUpd(M, -1); setMorale([0, 0]); sayPlay(' '); sayCall('');
    var myId = loopId;
    requestAnimationFrame(function (ts) { tick(ts, myId); });
  }
  // Key Rallies pace (Eli, Dec 8): steps between decisions and the replay run faster than real time; the replay slows and
  // freezes only on its big moments (a hero shot's bullet time and impact, a roof block or a big kill's boom, a close line call)
  var KR_PACE = { step: 1.75, replay: 1.5 };   // Dec 15 (Eli: replays still too slow): 1.5, up from 1.25
  function krBigNow(ts) { return (LEGEND.heroT && ts - LEGEND.heroT < 600) || (arena.shakeBig && ts - arena.shakeBig < 400); }
  // Watched matches (Eli, Dec 9: 2B): runs are drawn at real sand speeds, about 6.7 m/s flat out and 7.4 on an all-out chase
  // (docs/realism.md; the court is 17.25 px a metre), and players read the ball sooner so they still get there. Drawing only.
  var RUN_PX = 116, CHASE_PX = 128;
  var lastTs = 0;
  function tick(ts, id) {
    if (!play || id !== loopId) return;
    var playSpeed = speed;
    if (play.tlr && !play.tlr.step) playSpeed = KR_PACE.replay;   // a key rally replay: one brisk pace whatever the match speed, slowed only for its big moments (Eli, Dec 8)
    var flight = play.seg || (play.segs && play.segs[play.si]);
    if (flight && flight.keyFlight && play.keyAction && play.keyAction.motion) {
      var approach = play.seg === flight ? play.t / flight.dur : 0;
      playSpeed = Math.max(playSpeed, KR_PACE.step);   // key rally live play: no slow motion (Eli, Dec 8); cinema is for the replay
    }
    if (play.tlr && play.tlr.step) playSpeed = Math.max(playSpeed, KR_PACE.step);   // a step runs faster than real time (Eli, Dec 8: still too slow at 1.25x)
    if (play.legend && !play.tlr && speed < 8 && play.segs && play.si >= play.segs.length - 2) { var rSP = play.M.rallies[play.ri]; if (rSP && rSP.sp >= 0) playSpeed = Math.min(playSpeed, 0.45); }   // Legend: the last touches of a set or match point in slow motion
    playSpeed = kcPace(playSpeed);   // K7: slow motion on her touches, the turning point and a close line call
    playSpeed = legendPace(playSpeed);   // Legend: bullet time before a hero shot
    var noStop = (play.tlr && play.tlr.step && !(play.tlr.rdAt && performance.now() - play.tlr.rdAt < KR_READ_FX.win)) || (flight && flight.keyFlight) || (play.tlr && !krBigNow(ts));   // no freeze-frames while a key rally plays live, and in its replay only on a big moment (Eli, Dec 8)
    var dt = paused || (!noStop && arena.hitstop && ts < arena.hitstop) ? 0 : Math.min(64, lastTs ? ts - lastTs : 16) * playSpeed; lastTs = ts;
    var held = !!(play.kr && play.kr.d && !play.tlr);   // a key rally decision is up: the players' clock stops, so the moment holds (Dec 8)
    arena.clock = (arena.clock || 0) + (held ? 0 : dt);
    var dts = dt / 1000, n = Math.max(1, Math.ceil(dts / 0.016)), h = dts / n;
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) {
      pl.vx = pl.vx || 0; pl.vd = pl.vd || 0; pl.jh = pl.jh || 0; pl.vz = pl.vz || 0;
      if (pl.jump > 0 && !pl.air) { pl.air = true; pl.vz = Math.sqrt(2 * GRAV * pl.jump); }
      if (pl.pose === 'dive' && !pl.diveOn) { pl.diveOn = true; pl.diveT0 = arena.clock; pl.diveLanded = false; pl.divePush = false; var ddx = pl.tx - pl.x; pl.diveDir = Math.abs(ddx) > 5 ? Math.sign(ddx) * (arena.flip ? -1 : 1) : 0; }
      var de = pl.diveOn ? arena.clock - pl.diveT0 : 1e9;
      if (pl.diveOn && de > 950 && pl.pose !== 'dive') pl.diveOn = false;
      if (held) return;
      if (play && play.tlr) { tlrActor(pl, dt, n, h); return; }   // Key Rallies K3R: the replay places everyone
      // movement: accelerate smoothly toward the spot, cruise, then ease in to a stop (one 2D vector, so diagonals stay even)
      if (!play || !play.swAt) { if (pl.side === 0 && pl.tx > NETX - 3) pl.tx = NETX - 3; else if (pl.side === 1 && pl.tx < NETX + 3) pl.tx = NETX + 3; }
      var DS = 138, vmx = de < 460 ? 300 : RUN_PX, acc = de < 460 ? 2200 : 950;
      if (de >= 460 && pl.sprint && arena.clock < pl.sprint) { vmx = CHASE_PX; acc = 1500; }   // all-out chase on a scramble
      // read, then move: a new spot means a beat of reaction first, then a run paced to get there just before the ball,
      // instead of sprinting the instant the ball leaves the hand and waiting at the spot
      var sg0 = play && play.seg, mvd = pl._ltx == null ? 99 : Math.abs(pl.tx - pl._ltx) + Math.abs(pl.td - pl._ltd) * DS;
      if (sg0 && !(play && play.swAt) && mvd > 10) {
        var rem = Math.max(120, sg0.dur - play.t), quick = pl.diveOn || pl.pose === 'dive' || pl.apr || pl.air || pl.pose === 'serve';
        if (!(pl.reactUntil && arena.clock < pl.reactUntil)) { var rd0 = pl.p ? clamp(290 - ((pl.p.def || 50) - 50) * 2.2 - ((pl.p.mental || 50) - 50) * 0.6, 150, 360) : 240; pl.reactUntil = quick || pl._ltx == null ? 0 : arena.clock + (pl.slowRead ? Math.min(rd0, rem * 0.35) : Math.min(rd0 * 0.5, rem * 0.15)); pl._otx = pl._ltx; pl._otd = pl._ltd; }
        // a pass or a set is finished before she runs on: the follow-through never slides (Dec 9)
        var busy = Math.max(pl.bumpT == null ? 0 : pl.bumpT + 300, pl.setT == null ? 0 : pl.setT + 280); if (!quick && pl._ltx != null && busy > arena.clock && busy - arena.clock <= 300) pl.reactUntil = Math.max(pl.reactUntil || 0, busy);
        pl.arrBy = quick ? 0 : arena.clock + rem - (pl.slowRead ? Math.min(170, rem * 0.2) : Math.min(340, rem * 0.32));   // there early enough to plant before the ball (Eli, Dec 9: 3B)
      }
      pl.slowRead = false;   // (src/21: a digger about to dive reads the hitter a full beat first; the blocker's jump is timed from where she stands)
      if (!sg0) { pl.reactUntil = 0; pl.arrBy = 0; }
      pl._ltx = pl.tx; pl._ltd = pl.td;
      var reacting = pl.reactUntil && arena.clock < pl.reactUntil && pl._otx != null, ptx = reacting ? pl._otx : pl.tx, ptd = reacting ? pl._otd : pl.td;
      var sandy = arena.fmt !== 6, spd0 = Math.sqrt(pl.vx * pl.vx + pl.vd * pl.vd * DS * DS), gap0 = Math.sqrt(Math.pow(pl.tx - pl.x, 2) + Math.pow((pl.td - pl.d) * DS, 2));
      // sand: the first step is heavy (feet sink before they push), so a standing player gets going slowly and kicks sand back
      if (sandy && spd0 < 12 && gap0 > 6 && !pl.air && !pl.diveOn && (pl.startT == null || arena.clock - pl.startT > 420)) { pl.startT = arena.clock; emitSand(pl.x, pl.d, 5, 0.65, -Math.sign(pl.tx - pl.x)); pressSand(pl.x, pl.d, 'step', fxR()); }
      // legs get heavy deep in a long rally, and a little over a long match
      if (sandy && de >= 460 && play && play.segs) vmx *= (1 - clamp((play.si - 10) * 0.012, 0, 0.16)) * (1 - clamp(play.ri / 420, 0, 0.06));
      if (pl.ritual && pl.ritual.jump && !pl.ritual.jumped && arena.clock >= pl.ritual.from) { pl.ritual.jumped = true; pl.jump = pl.ritual.jump; }
      // everyone shades a little toward the ball's side of the court, so nobody stands frozen between contacts
      var free = arena.ball && pl.pose !== 'set' && pl.pose !== 'serve' && !pl.diveOn;
      var shd = free ? clamp((arena.ball.d - ptd) * 0.24, -0.08, 0.08) : 0;   // a dive is a fast lunge, then the sand slows you down
      // track the ball's flight on your own side: drift under it a little instead of waiting for your cue
      var own = arena.ball && ((pl.side === 0 && arena.ball.x < NETX) || (pl.side === 1 && arena.ball.x > NETX));
      var shx = free && own && arena.ball.z > 18 && !reacting ? clamp((arena.ball.x - ptx) * 0.1, -7, 7) : 0;
      // live feet: in a rally nobody stands flat-footed. Little shuffles around the spot, re-picked every half second or so
      // live feet: in a rally nobody stands flat-footed. A smooth, never-repeating sway around the spot (no stop-start)
      var live = play && play.segs && free && !pl.air && pl.pose !== 'block', ph = (pl.hx || 0) * 0.37 + pl.side * 2.1, tt = arena.clock / 1000;
      pl.liveA = clamp((pl.liveA || 0) + (live ? 1 : -1) * dts * 2.5, 0, 1);   // eases in and out so nothing snaps
      var jx = pl.liveA * (6 * Math.sin(tt * 2.3 + ph) + 3 * Math.sin(tt * 4.1 + ph * 1.7)), jd = pl.liveA * (0.03 * Math.sin(tt * 1.9 + ph * 2.3) + 0.015 * Math.sin(tt * 3.7 + ph)), tgx = ptx + shx + jx;
      if (pl.side === 0 && tgx > NETX - 3 && !(play && play.swAt)) tgx = NETX - 3; else if (pl.side === 1 && tgx < NETX + 3 && !(play && play.swAt)) tgx = NETX + 3;
      var AP = pl.apr;
      if (AP && (pl.air || pl.diveOn || arena.clock > AP.t1 + 60)) AP = pl.apr = null;
      if (AP && arena.clock >= AP.t0 && dts > 0) {
        var au = clamp((arena.clock - AP.t0) / Math.max(1, AP.t1 - AP.t0), 0, 1), ae2 = au < 0.8 ? 0.86 * Math.pow(au / 0.8, 1.5) : 0.86 + 0.14 * (1 - Math.pow(1 - (au - 0.8) / 0.2, 2)), ox2 = pl.x, od2 = pl.d;   // accelerate, then brake on the last two steps
        pl.x = AP.x0 + (AP.x1 - AP.x0) * ae2; pl.d = AP.d0 + (AP.d1 - AP.d0) * ae2; pl.vx = (pl.x - ox2) / dts; pl.vd = (pl.d - od2) / dts; AP.e = ae2;
        pl.stride = (pl.stride || 0) + Math.abs(pl.x - ox2);
        var stN = Math.min(AP.n, Math.floor(ae2 * AP.n + 1e-4));
        if (stN > AP.last) { AP.last = stN; if (sandy && stN > 0) { pressSand(pl.x, pl.d, 'step', fxR()); emitSand(pl.x, pl.d, stN >= AP.n - 1 ? 5 : 2, stN >= AP.n - 1 ? 0.7 : 0.45, -Math.sign(AP.x1 - AP.x0)); } }
      }
      else for (var i = 0; i < n; i++) {
        var mdx = tgx - pl.x, mdd = (ptd + shd + jd - pl.d) * DS, dist = Math.sqrt(mdx * mdx + mdd * mdd);
        var vcap = vmx; if (pl.arrBy && arena.clock < pl.arrBy && !reacting && dist > 4) vcap = clamp(dist / Math.max(0.08, (pl.arrBy - arena.clock) / 1000) * 1.12 + 18, 45, vmx);   // paced run
        var spd = Math.min(vcap, Math.sqrt(2 * acc * dist) * 0.85), wx = dist > 0.05 ? mdx / dist * spd : 0, wd = dist > 0.05 ? mdd / dist * spd : 0;
        var ax = wx - pl.vx, ad = wd - pl.vd * DS, am = Math.sqrt(ax * ax + ad * ad), lim = acc * h;
        if (am > lim) { ax *= lim / am; ad *= lim / am; }
        pl.vx += ax; pl.vd += ad / DS;
        pl.x += pl.vx * h; pl.d += pl.vd * h;
        pl.stride = (pl.stride || 0) + Math.sqrt(pl.vx * pl.vx + pl.vd * pl.vd * DS * DS) * h;
        if (pl.air) { pl.jh += pl.vz * h; pl.vz -= GRAV * h; if (pl.jh <= 0) { pl.jh = 0; pl.vz = 0; pl.air = false; pl.jump = 0; pl.landT = arena.clock; } }
      }
      // braking hard in sand: the feet slide and spray sand forward
      var spd1 = Math.sqrt(pl.vx * pl.vx + pl.vd * pl.vd * DS * DS);
      if (sandy && !pl.air && !pl.diveOn && (pl.prevSpd || 0) > 70 && (pl.prevSpd - spd1) / Math.max(dts, 0.001) > 520 && (pl.skidT == null || arena.clock - pl.skidT > 260)) { pl.skidT = arena.clock; emitSand(pl.x, pl.d, 9, 0.85, Math.sign(pl.vx || 0)); pressSand(pl.x, pl.d, 'skid', fxR()); }
      pl.prevSpd = spd1;
      sandFx(pl, dt);
    }); });
    stepParts(dts); stepSparks(dts);
    if (arena.dust) { arena.dust.t += dt / 80; if (arena.dust.t > 6) arena.dust = null; }
    if (!play.done) step(dt);
    drawScene();
    if (play && play.kr && play.kr.d && (KRV.mv || play.kr.pv || (play.kr.gm && play.kr.gm.n === play.kr.n))) krDraw();   // the overlay follows the match view's camera every frame (and her ghost runs to her spot)
    else if (KRV.hold) krHoldDraw();
    if (play && !(play.done && !arena.dust)) requestAnimationFrame(function (t) { tick(t, id); }); else lastTs = 0;
  }
  function step(dt) {
    if (play.keyContact && performance.now() < play.keyContact.stopUntil) return;
    if (play.kr) { if (play.tlr && play.tlr.step) tlrStep(dt); return; }   // a key rally is being planned: only its step clips move
    var M = play.M;
    if (play.wait > 0) {
      if (play.swAt && (arena.clock || 0) >= play.swAt) { play.swAt = 0; arena.flip = !arena.flip; arena.fade = performance.now(); arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.tx = pl.hx; pl.td = pl.hd; }); }); }
      play.wait -= dt; return;
    }
    if (play.tlr) { tlrStep(dt); return; }
    if (!play.segs) {
      var r = M.rallies[play.ri];
      if (!r) { if (play.krReq) { play.krReq = false; krBtnUpd(); } if (play.replay) replayDone(); else finish(); return; }
      if (current.co && !play.replay && coTalkDue(r)) return;   // the coach's windows: a set break, the pair's time-out (src/36b)
      if (r.set !== play.lastSet) { play.lastSet = r.set; arena.msg = 'SET ' + (r.set + 1); play.wait = 900; addFeed('<div class="setline">Set ' + (r.set + 1) + '</div>'); updTO(); return; }
      if (r.to >= 0 && !r.toShown) {
        r.toShown = true; arena.msg = 'TIMEOUT'; play.wait = 2200; addFeed('<div class="setline">Timeout: ' + esc(r.to === 0 ? $('usName').textContent : $('themName').textContent) + '</div>');
        if (r.to === 0 && !play.replay && seenShow(M, play.ri)) play.wait += 1500;
        var ckT = arena.clock || 0;
        arena.sides.forEach(function (sd, si) { sd.forEach(function (pl, j) {
          pl.tx = NETX + (si === 0 ? -1 : 1) * (52 + j * 10); pl.td = 1.09 + (j % 2) * 0.03; pl.pose = 'idle';
          pl.ritual = si === r.to ? { pose: j === 0 ? 'point' : 'hips', from: ckT + 900, until: ckT + 2100, f: j === 0 ? 1 : -1 } : { pose: 'knees', from: ckT + 1000, until: ckT + 1900 };
        }); });
        if (arena.sides[r.to] && arena.sides[r.to][0]) setTimeout(function () { say(arena.sides[r.to][0], fxOne(['Reset.', 'Breathe.', 'Next ball.', 'Serve the seam.', 'Line is open.'])); }, 450);
        return;
      }
      // a key rally starts after the set's banner and a timeout before it (Dec 11: they used to show after her first point)
      if (play.krReq) { play.krReq = false; if (krCan()) { arena.msg = ''; krStart(); return; } krBtnUpd(); }
      if (krCanManual()) { arena.msg = ''; krStart(); return; }   // Rallies: Manual (Eli, Dec 11): every rally is hers to play
      arena.msg = '';
      if (tlrOk(r) && r.kr > 0 && (!kcWorth(r) || krManual() && !kcBig(r))) { endRally(); krBtnUpd(); return; }   // Eli, Dec 11 (11B): with Rallies on Manual only the big ones are replayed   // a ball that just went out isn't replayed (Eli, Dec 7): the last step showed it
      if (tlrOk(r)) { tlrStart(r); krBtnUpd(); return; }   // the replay runs from the next frame; its end calls endRally once (tlrEnd)
      setRallySegments(r);
      krBtnUpd();
    }
    if (!play.seg) {
      if (play.si >= play.segs.length) { endRally(); return; }
      var s = play.segs[play.si++]; play.seg = s; play.t = 0;
      if (s.pre) s.pre();
      if (s.keyStart && !play.keyAction) showKeyAction(s.keyStart);
      play.from = s.from ? s.from() : null; play.to = s.to ? s.to() : null;
      // the last flight can end a little away from where this touch really is (a diver slides on): the gap is closed over a few
      // pictures instead of in one (Dec 9). Only inside a rally, and only for small gaps: a serve toss or a new ball starts clean.
      // A flight that starts from the ball itself (an attack, a set) has no gap, so this only touches flights from a player's hands,
      // including a shanked dig that goes straight over the net (Dec 9: it skipped 1.8 m there); the easing is over long before the net.
      play.skip = null;
      if (play.from && play.to && arena.ball && play.si > 1) { var skx = arena.ball.x - play.from.x, skd = arena.ball.d - play.from.d, skz = arena.ball.z - play.from.z, skm = Math.sqrt(skx * skx + skd * skd * 19044 + skz * skz); if (skm > 5 && skm < 60) play.skip = { x: skx, d: skd, z: skz }; }
      if (play.from) arena.ball = { x: play.from.x, d: play.from.d, z: play.from.z };
      if (!arena.trail) arena.trail = [];
      arena.bs = s.bs || 'normal'; if (arena.bs !== 'hard') arena.trail = []; play.lastDot = -999;
      if (s.lg && play.legend) legendHit(s);
      if (s.say) sayPlay(s.say);
      if (s.snd && speed < 8) { sfx(s.snd, s.sndA); if (s.snd === 'spike' || s.snd === 'shot') { play.nAtk = (play.nAtk || 0) + 1; if (play.nAtk >= 3) sfx('build', Math.min(1.6, 0.6 + 0.25 * (play.nAtk - 3)) * (SND.crowd || 1)); } }
    }
    var sg = play.seg; play.t += dt;
    if (sg.track && sg.to && play.to) {   // the ball meets the blocker's (or a diver's) hands wherever they end up
      var nt = sg.to(), ef = Math.min(1, dt / 60);   // Dec 9: eased over about 60 ms, so a target that jumps (a dive starting) doesn't make the ball skip
      play.to = { x: play.to.x + (nt.x - play.to.x) * ef, d: play.to.d + (nt.d - play.to.d) * ef, z: play.to.z + (nt.z - play.to.z) * ef };
    }
    var k = Math.min(1, play.t / sg.dur);
    if (play.from && play.to) {
      var to = play.to;
      arena.ball = { x: play.from.x + (to.x - play.from.x) * k, d: play.from.d + (to.d - play.from.d) * k, z: Math.max(0, play.from.z + (to.z - play.from.z) * k + (sg.h || 0) * 4 * k * (1 - k)) };
      if (sg.wob && k < 0.97) { var wb = Math.sin(k * Math.PI); arena.ball.x += Math.sin(play.t / 52) * 2.4 * wb; arena.ball.d += Math.cos(play.t / 75) * 0.025 * wb; }   // shanked ball knuckles
      arena.ball.x += windX(sg, k);
      if (play.skip && play.t < 100) { var skk = 1 - play.t / 100; arena.ball.x += play.skip.x * skk; arena.ball.d += play.skip.d * skk; arena.ball.z = Math.max(0, arena.ball.z + play.skip.z * skk); }
      if (sg.bs === 'float' && k < 0.95) { var wa = Math.sin(k * Math.PI); arena.ball.d += Math.sin(play.t / 34) * 0.04 * wa; arena.ball.z += Math.sin(play.t / 50) * 3.2 * wa; }
      if (sg.bs === 'hard') { arena.trail.push({ x: arena.ball.x, d: arena.ball.d, z: arena.ball.z }); if (arena.trail.length > 10) arena.trail.shift(); }
      else if (sg.bs && sg.bs !== 'normal' && play.t - (play.lastDot || 0) >= 30) { play.lastDot = play.t; arena.path.push({ x: arena.ball.x, d: arena.ball.d, z: arena.ball.z, t0: performance.now(), bs: sg.bs }); }
    } else if (arena.trail.length) arena.trail.shift();
    if (sg.cues) sg.cues.forEach(function (c) { if (c.done) return; var ca = typeof c.at === 'function' ? c.at() : c.at; if (play.t >= (ca < 0 ? sg.dur + ca : ca)) { c.done = true; c.fn(); } });
    if (k >= 1) {
      if (sg.post) sg.post();
      if (sg.keyResult) showKeyContact(sg.keyResult);
      landFx(sg);   // dust, impact and boom (src/21), shared with the key rally replay
      if (sg.sndEnd && speed < 8) sfx(sg.sndEnd);
      arena.bs = 'normal';
      play.seg = null;
    }
  }
  function setRallySegments(r) {
    play.segs = buildSegs(r, null, r.ev.length);
    play.si = 0; play.seg = null;
  }
  function setMorale(tm) {
    [['morUs', tm[0]], ['morThem', tm[1]]].forEach(function (m) {
      var el = $(m[0]); el.style.width = Math.round((m[1] + 1) / 2 * 100) + '%';
      el.style.backgroundColor = m[1] > 0.15 ? 'var(--good)' : m[1] < -0.15 ? 'var(--leg)' : 'var(--sand)';
      var ve = $(m[0] + 'V'); if (ve) ve.textContent = (m[1] > 0.15 ? 'High ' : m[1] < -0.15 ? 'Low ' : 'Even ') + Math.round((m[1] + 1) / 2 * 100);
    });
  }
  /* ---- scoreboard extras: serve, timeouts, point ladder, score bug on the court, player tips. Read-only: nothing here changes a result ---- */
  function boardUpd(M, idx, ended) {
    var r = idx >= 0 ? M.rallies[idx] : null, sv = -1;
    if (ended) sv = -1; else if (r) sv = r.win; else if (!ended) { var f0 = M.rallies[0] && M.rallies[0].ev.filter(function (e) { return e.a === 'serve'; })[0]; if (f0) sv = f0.s; }
    var to = r && r.state && r.state.to ? r.state.to : [0, 0];
    [['usMeta', 0], ['themMeta', 1]].forEach(function (q) {
      var el = $(q[0]); if (!el) return;
      el.innerHTML = (sv === q[1] ? '<span class="sv" data-tipo="serving"' + tipA('Serving', 'This team has the serve. Beach volleyball is rally scoring: whoever wins the point serves next.') + '>&#9679; Serving</span>' : '') +
        '<span class="tos" data-tipo="timeout"' + tipA('Timeout', 'One timeout per team per set. A full dot is still available, an empty one is used.') + '>TO ' + (to[q[1]] ? '&#9675;' : '&#9679;') + '</span>' + specChips(M, q[1], r);
    });
    var sc = r ? r.score : [0, 0], nm = function (id, d) { var t = $(id) ? $(id).textContent.trim() : d; return esc((t || d).slice(0, 3).toUpperCase()); };
    var bug = $('sbug'); if (bug) bug.innerHTML = '<b>' + nm('usName', 'US') + '</b><span class="num">' + sc[0] + ' - ' + sc[1] + '</span><b>' + nm('themName', 'OPP') + '</b><i>S' + ((r ? r.set : 0) + 1) + '</i>' + specChips(M, 0, r, true);
    var tk = $('ticker'); if (tk) tk.dataset.sv = sv;
    var lad = $('pointStrip');
    if (lad) {
      var h = '', ls = -1;
      for (var i = 0; i <= idx; i++) { var q = M.rallies[i]; if (q.set !== ls) { if (ls >= 0) h += '<span class="gap"></span>'; ls = q.set; } h += '<i class="lw' + q.win + '"></i>'; /* no tip: "Set 1, 1-0" only repeated the dot (Eli, Dec 8: 5A) */ }
      lad.innerHTML = h; lad.hidden = idx < 0;
    }
    if (r) [['usFaces', 0], ['themFaces', 1]].forEach(function (q) {
      var fs = $(q[0]) ? $(q[0]).querySelectorAll('.fw') : [];
      Array.prototype.forEach.call(fs, function (c, i) {
        var E = r.box[q[1]][i], p = (q[1] ? M.them : M.us)[i]; if (!E || !p) return;
        c.setAttribute('data-tiph', (p.name || 'Bare')); c.setAttribute('data-tip', E.k + ' kills, hitting ' + hitPct(E) + ', ' + E.dig + ' digs, ' + E.blk + ' blocks, ' + E.ace + ' aces, ' + (E.ae + E.se) + ' errors so far.');
      });
    });
  }
  function roofPw(r, x) { var bl = arena.sides[x.s] && arena.sides[x.s][x.i], at = r.ev[r.ev.indexOf(x) - 1]; return bl ? clamp((((bl.p && bl.p.block) || 40) - 22) / 50, 0, 1) * (at && at.soft ? 0.55 : 1) : 0; }
  // Key Rallies K4c follow-up (Eli, Dec 6): "What we've seen", the player's scouting note at her own timeouts and at side
  // switches in doubles. Only what her team could see on court this match (the same events the players' memory keeps,
  // iqMemAdd), never the other side's plan or ratings. Read-only: draws no dice and changes nothing.
  var SEEN_N = 3, SEEN_CALL = { line: 'took line', fake3: 'took line', angle: 'took angle', fake4: 'took angle', pull: 'pulled off the net' };
  function seenNote(M, upto) {
    if ((current && current.hlView) || !M || !M.us || M.us.length !== 2 || !M.them || M.them.length !== 2 || !(upto > 0)) return '';
    var mem = {}, out = [], nm = function (s, i) { var T = s ? M.them : M.us; return anNm(M, s, 0) === anNm(M, s, 1) ? T[i].name || 'Bare' : anNm(M, s, i); };   // full names when first names match
    iqMemAdd(mem, [].concat.apply([], M.rallies.slice(0, upto).map(function (r) { return r.ev || []; })));
    var get = function (kind, s, i) { return (mem[kind] && mem[kind][s + ':' + i]) || null; };
    var top = function (o, lab) {   // "5 of 8 cross swing, 2 cut shot": the two most common, with the total
      var ks = Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }), n = 0; ks.forEach(function (k) { n += o[k]; });
      return n < SEEN_N ? null : { n: n, txt: o[ks[0]] + ' of ' + n + ' ' + lab(ks[0]) + (ks[1] ? ', ' + o[ks[1]] + ' ' + lab(ks[1]) : '') };
    };
    [0, 1].forEach(function (i) {   // their hitters
      var t = top(get('shot', 1, i) || {}, function (k) { return (ATL[k] || k).toLowerCase(); });
      if (t) out.push('<b>' + esc(nm(1, i)) + '</b> attacks: ' + t.txt);
    });
    [0, 1].forEach(function (i) {   // their blockers, by where the block ended up (a fake shows one side, then takes the other)
      var c = get('call', 1, i); if (!c) return;
      var o = {}, fk = (c.fake3 || 0) + (c.fake4 || 0);
      Object.keys(c).forEach(function (k) { var w = SEEN_CALL[k] || k; o[w] = (o[w] || 0) + c[k]; });
      var t = top(o, function (k) { return k; }); if (t) out.push('<b>' + esc(nm(1, i)) + '</b> blocking our swings: ' + t.txt + (fk ? ' (' + fk + (fk === 1 ? ' fake' : ' fakes') + ')' : ''));
    });
    var rc = [0, 1].map(function (i) { var p = get('pass', 0, i); return p ? p.n : 0; });   // who they serve
    if (rc[0] + rc[1] >= SEEN_N + 1) out.push('Their serves: ' + rc[0] + ' at ' + esc(nm(0, 0)) + ', ' + rc[1] + ' at ' + esc(nm(0, 1)));
    var pr = [0, 1].map(function (i) { var p = get('pass', 1, i); return p && p.n >= SEEN_N ? { n: p.n, v: p.sum / p.n + 1 } : null; });   // their passing, on the 0 to 3 scale of the PR column
    if (pr[0] && pr[1]) out.push('Their passing: ' + esc(nm(1, 0)) + ' ' + pr[0].v.toFixed(1) + ' (' + pr[0].n + '), ' + esc(nm(1, 1)) + ' ' + pr[1].v.toFixed(1) + ' (' + pr[1].n + ')');
    if (!out.length) return '';
    return '<div class="setline seennote"><span' + tipA("What we've seen", 'What your team has seen the other side do this match, counted from the rallies so far. It is not their plan, and they can change. Passing uses the 0 to 3 scale of the PR column.') + ">What we've seen</span>" +
      out.map(function (x) { return '<span class="mini">' + x + '</span>'; }).join('') + '</div>';
  }
  function seenShow(M, upto) { var h = seenNote(M, upto); if (h) addFeed(h); return !!h; }
  // Legend (the Hype test, Eli Dec 6: choices A and B): a cut-in for the play that ended the point, read from the rally's
  // events. Looks only: nothing here draws match dice or changes a result.
  function legendCut(r, run) {
    var ev = r.ev, last = null, k, P = function (s, i) { return arena.sides[s] && arena.sides[s][i]; };
    for (k = ev.length - 1; k >= 0 && !last; k--) if (ev[k].a === 'ace' || ev[k].a === 'kill' || (ev[k].a === 'block' && !ev[k].cover) || ev[k].a === 'serr' || ev[k].a === 'aerr') last = ev[k];
    var big = '', who = null, tag = '', atk = null, tech = false;
    if (last && last.a === 'ace') { big = 'ACE!'; who = P(ev[0].s, ev[0].i); }
    else if (last && last.a === 'kill') { for (k = ev.indexOf(last) - 1; k >= 0 && !atk; k--) if (ev[k].a === 'attack') atk = ev[k]; if (atk && atk.shot !== 'free') { who = P(atk.s, atk.i); big = atk.shot === 'swing' && !atk.soft ? 'KILL!' : 'PUT AWAY'; } }
    else if (last && last.a === 'block') { who = P(last.s, last.i); big = 'STUFF!'; }
    var nA = ev.filter(function (x) { return x.a === 'attack'; }).length;
    if (!big && nA >= 4) big = 'WHAT A RALLY';
    var p = who && who.p, press = r.sp >= 0 || r.mp;
    var su = specWon(r), spl = su && specPl(su);
    if (spl) { if (!who) who = spl; tag = (spl !== who ? pName(spl).toUpperCase() + ' · ' : '') + SPEC[su.k].n.toUpperCase() + ' · ' + SPEC[su.k].ab; tech = true; if (!big) big = SPEC[su.k].ab.toUpperCase() + '!'; }   // the engine says which ability made the point (r.spx)
    else if (p && press && abM(p, 'clutch') > 0) tag = 'CLUTCH';
    else if (press && last && (last.a === 'serr' || last.a === 'aerr')) { var er = last.a === 'serr' ? P(ev[0].s, ev[0].i) : null; if (!er) for (k = ev.indexOf(last) - 1; k >= 0 && !er; k--) if (ev[k].a === 'attack') er = P(ev[k].s, ev[k].i); if (er && er.p && er.p.trait === 'nervous') { tag = 'NERVES'; who = er; } }
    var gdg = ev.filter(function (x) { return x.a === 'dig' && x.great && x.s === r.win; }).pop(), gdp = gdg && P(gdg.s, gdg.i);
    if (!tag && gdp) { tag = (gdg.pancake ? 'PANCAKE' : 'GREAT DIG') + (gdp === who ? '' : ' · ' + pName(gdp).toUpperCase()); if (!big) big = 'DEFENSE!'; }   // Legend: the dig that kept the point alive (Eli, Dec 7)
    if (!tag && run >= 3) tag = 'ON FIRE · ' + run + ' STRAIGHT';
    if (!big && !tag) return false;
    arena.cut = { t0: performance.now(), big: big || (r.mp ? 'MATCH POINT WON' : r.sp >= 0 ? 'SET POINT WON' : 'POINT'), sub: who ? pName(who) : '', tag: tag, side: r.win, press: !!press, still: LEGEND.still, tech: tech,
      p: who && who.p, pside: who ? who.side : r.win,
      react: (press || performance.now() - LEGEND.heroT < 4000) ? (arena.sides[1 - r.win] || []).slice(0, 2).map(function (pl) { return { p: pl.p, side: pl.side }; }) : [] };
    return true;
  }
  /* ---- specializations on the court (Eli, Dec 15: "If it's an active, it should get special attention like the court wide
     tag when a point is won, kind of like an ultimate ability. If it's a passive it should be visible on top of the screen").
     The engine writes which ability made a play on the rally (r.spx). A point won by one gets Legend's card in red with
     the ability's name, Hype or not; firing one gets its own card; the scoreboard lists every player's abilities. Looks only. ---- */
  var SP_GAP = 4;   // rallies before the same always-on ability gets the card again, so it stays special
  function specWon(r) { var L = (r.spx || []).filter(function (u) { return u.s === r.win && SPEC[u.k]; }); return L.length ? L[L.length - 1] : null; }
  function specPl(u) { return arena.sides[u.s] && arena.sides[u.s][u.i]; }
  function specShow(pl, big, tag) {
    arena.cut = { t0: performance.now(), big: big, sub: '', tag: tag, side: pl.side, press: false, still: LEGEND.still, tech: true, ult: true, p: pl.p, pside: pl.side, react: [] };
    sfx('swell', 0.8); setTimeout(function () { sfx('clap', 0.9 * (SND.crowd || 1)); }, 250);
  }
  function specCard(r) {
    var u = specWon(r), pl = u && specPl(u); if (!pl) return false;
    var key = u.k + ':' + u.s + ':' + u.i, last = (play.spLast || {})[key], st = r.state || {};
    if (!(st.fire > 0 || (pl.p && pl.p._spm === 'manual')) && last != null && play.ri - last < SP_GAP) return false;   // a fired one always shows
    (play.spLast = play.spLast || {})[key] = play.ri;
    specShow(pl, SPEC[u.k].ab.toUpperCase() + '!', pName(pl).toUpperCase() + '  ·  ' + SPEC[u.k].n.toUpperCase());
    return true;
  }
  // the first rally of a fired ability (the button, or Auto firing it): its own card as that rally starts
  function specFirePl() { var o = null; (arena.sides[0] || []).forEach(function (q) { if (o || !q.p || q.p._spm !== 'manual' || !q.p.spec) return; var ks = Object.keys(q.p.spec).filter(function (x) { return SPEC[x] && !SPEC[x].pas; }); if (ks.length) o = { pl: q, k: ks[0] }; }); return o; }
  function specFired(r, nr) {
    if (!nr || !nr.state || nr.set !== r.set || !(nr.state.fire === 7) || (r.state && r.state.fire > 0) || play.fireCard === nr.set) return null;
    var o = specFirePl(); if (!o) return null; play.fireCard = nr.set;
    return function () { specShow(o.pl, SPEC[o.k].ab.toUpperCase(), 'FIRED  ·  NEXT 8 RALLIES'); };
  }
  function specFireNow() {   // the Fire button: the card at once
    var o = specFirePl(), st = play && play.M.rallies[play.ri] && play.M.rallies[play.ri].state; if (!o) return;
    if (st) play.fireCard = play.M.rallies[play.ri].set;
    if (speed < 8) specShow(o.pl, SPEC[o.k].ab.toUpperCase(), 'FIRED  ·  NEXT 8 RALLIES');
  }
  // the scoreboard's ability chips: passive ones always on, fired ones with the rallies left, a flash when one just made a play
  function specChips(M, s, r, bug) {   // bug: the short version for the score bug over the court (no tooltips there)
    var ps = (s ? M.them : M.us) || [], st = r && r.state, h = '';
    ps.forEach(function (p, i) {
      Object.keys(p.spec || {}).forEach(function (k) {
        var S = SPEC[k]; if (!S) return;
        var man = p._spm === 'manual' && !S.pas, cls = S.pas ? ' pas' : '', stx = S.pas ? 'on' : '';
        if (man) { if (st && st.fire > 0) { stx = st.fire + ' left'; cls += ' live'; } else if (st && st.fset === st.s) stx = 'used'; else stx = 'ready'; }
        if (r && (r.spx || []).some(function (u) { return u.s === s && u.i === i && u.k === k; })) cls += ' hot';
        var how = S.pas ? ' Passive: always on.' : man ? ' You fire it: much stronger for 8 rallies, once a set (the Fire button).' : ' Active: works by itself when the play calls for it. A point it wins gets the big card on the court.';
        if (bug) { h += '<em class="spc' + cls + '">&#9733; ' + esc(S.ab) + (stx && stx !== 'on' ? ' ' + stx : '') + '</em>'; return; }
        h += '<span class="spc' + cls + '"' + tipA((p.name || 'Bare').split(' ')[0] + ': ' + S.n + (p.spec[k] > 1 ? ' ' + ROMAN[p.spec[k]] : ''), S.ab + '. ' + S.d + how) + '>&#9733; ' + esc(S.ab) + (stx ? ' <em>' + stx + '</em>' : '') + '</span>';
      });
    });
    return h;
  }
  function endRally() {
    var M = play.M, r = M.rallies[play.ri], run = 0, cutOn = false;   // cutOn: Legend's card is up, so it's the only banner (review fix)
    if (play.krFeed) { play.krFeed.forEach(addFeed); play.krFeed = null; }
    for (var rj = play.ri; rj >= 0 && M.rallies[rj].win === r.win && M.rallies[rj].set === r.set; rj--) run++;   // current scoring run
    if (play.replay) run = 0;
    var lgR = play.legend || (r.kr != null && !play.replay);   // a key rally ends with Legend's card too (Eli, Dec 7)
    if (lgR) legendEnd(r, run);
    if (r.mor) {
      setMorale(r.mor.tm);
      arena.sides.forEach(function (sd, si) { sd.forEach(function (pl, i) { pl.mor = r.mor.ps[si][i]; }); });
      (r.lifts || []).forEach(function (l) { var pl = arena.sides[l.s][l.i]; pl.liftAt = performance.now(); sayCall(pName(pl) + ' fires the team up'); });
      (r.drags || []).forEach(function (l) { arena.sides[l.s][l.i].dragAt = performance.now(); });
    }
    $('score').textContent = r.score[0] + ' - ' + r.score[1];
    var done = M.sets.filter(function (s, i) { return i < r.set; }).map(function (s) { return s[0] + '-' + s[1]; });
    $('setsTxt').textContent = 'Set ' + (r.set + 1) + (done.length ? ' · ' + done.join(', ') : '');
    boardUpd(M, play.ri);
    if (!play.replay) addRallyLogs(r, play.ri, M); else if (play.replay.hl) hlLog(r, play.ri, M);
    if (r.win === 0) arena.cheer = performance.now();
    if (!play.replay) renderLive(M, play.ri);
    play.ri++; play.segs = null; play.nAtk = 0; play.wait = play.replay ? 700 : 950;
    if (play.keyContact) play.wait = Math.max(play.wait, (play.keyContact.at + KEY_HOLD - performance.now()) * speed);
    play.keyAction = null;
    arena.ref = { pose: 'point', f: ((r.win === 0) !== !!arena.flip) ? -1 : 1, until: (arena.clock || 0) + 1000 };
    if (speed < 8) {
      var bigS = r.ev.filter(function (x) { return x.a === 'attack'; }).length >= 3 || r.ev.some(function (x) { return x.a === 'ace' || x.a === 'joust' || (x.a === 'block' && !x.cover && roofPw(r, x) >= 0.5) || (x.a === 'kill' && x.tool); }), nearS = r.ev.some(function (x) { return (x.a === 'aerr' && (x.close || x.ant)); });
      var paid = play.krPaid === play.ri; play.krPaid = null;   // a key rally's whistle and crowd came as its last stretch ended (krPayoff)
      if (!paid) setTimeout(function () { sfx('whistle', 0.6); }, 120);
      if (nearS) { sfx('ooh', 0.8); arena.crowdOoh = performance.now(); }
      arena.crowdPt = { t: performance.now(), side: r.win, big: !!bigS || run >= 4 };
      var runA = run >= 3 ? 1 + Math.min(0.8, (run - 2) * 0.2) : 1;   // the crowd gets louder with every point of a run
      if (!lgR && !play.replay && specCard(r)) { cutOn = true; play.wait = Math.max(play.wait, 1500); }
      if (lgR && legendCut(r, run)) { cutOn = true; play.wait = Math.max(play.wait, 1500); sfx('cheer', 0.5 * (SND.crowd || 1)); if (arena.cut.tag) setTimeout(function () { sfx('clap', 0.9 * (SND.crowd || 1)); }, 300); }   // Legend: the crowd gets louder too
      var fireCard = !play.replay ? specFired(r, M.rallies[play.ri]) : null;
      if (fireCard) { if (cutOn) { var plF = play; setTimeout(function () { if (play === plF && !play.done) fireCard(); }, 1450); play.wait = Math.max(play.wait, 3000); } else { fireCard(); cutOn = true; play.wait = Math.max(play.wait, 1500); } }
      if (!paid) sfx('cheer', (r.win === 0 ? 0.8 : 0.45) * (bigS ? 1.6 : 1) * runA * (SND.crowd || 1)); if (bigS || run >= 4) sfx('clap', 0.8 * runA * (SND.crowd || 1)); if (run >= 5) setTimeout(function () { sfx('chant', 0.9 * (SND.crowd || 1)); }, 700);
    }
    if (arena.fmt !== 6 && !r.sw) {
      var ck2 = arena.clock || 0, wS = arena.sides[r.win], lS = arena.sides[1 - r.win];
      var nAtk = r.ev.filter(function (x) { return x.a === 'attack'; }).length, bigP = nAtk >= 3 || r.ev.some(function (x) { return x.a === 'ace' || x.a === 'joust' || (x.a === 'block' && !x.cover && roofPw(r, x) >= 0.5) || (x.a === 'dig' && x.great); });
      if (wS.length === 2) {
        var a5 = wS[0], b5 = wS[1], mx5 = (a5.x + b5.x) / 2, md5 = (a5.d + b5.d) / 2, sg5 = a5.side === 0 ? -1 : 1;
        mx5 = NETX + sg5 * clamp(Math.abs(mx5 - NETX), 30, 110);
        a5.tx = mx5; a5.td = clamp(md5 - 0.06, 0.1, 0.9); b5.tx = mx5; b5.td = clamp(md5 + 0.06, 0.1, 0.9);
        var rit = bigP ? 'block' : 'five', fr5 = ck2 + 380;
        a5.ritual = { pose: rit, from: fr5, until: fr5 + 520, jump: bigP ? 6 : 0 }; b5.ritual = { pose: rit, from: fr5, until: fr5 + 520, jump: bigP ? 6 : 0 };
        if (bigP && !cutOn) say(fxR() < 0.5 ? a5 : b5, fxOne(['Yes!', "Let's go!", 'Come on!']));
        // a stuff gets its moment: the blocker stays at the net flexing, the partner runs up for the leaping high five
        var stE = r.ev.filter(function (x) { return x.a === 'block' && !x.cover; })[0], stAtk = stE ? r.ev[r.ev.indexOf(stE) - 1] : null;
        var stBl = stE && arena.sides[stE.s] && arena.sides[stE.s][stE.i], stPw = stBl ? clamp((((stBl.p && stBl.p.block) || 40) - 22) / 50, 0, 1) * (stAtk && stAtk.soft ? 0.55 : 1) : 0;
        if (stE && stBl && stPw >= 0.5) {
          var bp5 = arena.sides[stE.s][stE.i], op5 = bp5 === a5 ? b5 : a5;
          bp5.tx = bp5.x; bp5.td = bp5.d; bp5.ritual = { pose: 'flex', from: ck2, until: ck2 + 1000 };
          op5.tx = bp5.x + sg5 * 9; op5.td = clamp(bp5.d + (op5.d < bp5.d ? -0.07 : 0.07), 0.08, 0.92); op5.sprint = ck2 + 700; op5.ritual = { pose: 'block', from: ck2 + 1050, until: ck2 + 1600, jump: 7 };
          play.wait = Math.max(play.wait, 1750);
        }
      }
      lS.forEach(function (pl) { if (pl.dove) pl.ritual = { pose: 'brush', from: ck2 + 250, until: ck2 + 1150 }; else if (nAtk >= 3) pl.ritual = { pose: 'knees', from: ck2 + 200, until: ck2 + 1200 }; else if (fxR() < 0.35) pl.ritual = { pose: 'hips', from: ck2 + 200, until: ck2 + 900 }; });
      if (nAtk >= 4) wS.forEach(function (pl) { if (pl.ritual) pl.ritual.until += 0; });
      // the partner's personality shows up between points
      var pt = arena.sides[0].filter(function (pl) { return !pl.p.isEli && pl.p.trait; })[0];
      if (pt && !cutOn && fxR() < 0.3) { var TR = pt.p.trait, lost = r.win !== 0, Lx = null;
        if (TR === 'fiery') Lx = lost ? (run >= 2 ? ['LET\'S GO! Wake up!', 'Come ON!', 'Our ball. Next one!'] : null) : ['YES!', 'That\'s us!'];
        else if (TR === 'steady') Lx = lost ? ['Next ball.', 'All good. Reset.', 'Breathe.'] : ['Nice.', 'Good, keep it simple.'];
        else if (TR === 'nervous') Lx = lost ? ['Sorry...', 'My bad.', 'Ugh.'] : (r.sp >= 0 ? ['Okay okay okay...'] : null);
        else if (TR === 'hype') Lx = lost ? (run >= 2 ? ['Noooo!', 'Come on, ref!'] : null) : ['YEAAAH!', 'Let\'s GOOO!', 'Too easy!'];
        else if (TR === 'critic') Lx = lost ? ['Come on, Lily.', 'Talk to me!', 'That has to go.'] : ['Better.', 'That\'s what we drilled.'];
        if (Lx) say(pt, fxOne(Lx)); }
      // a run: the team that's bleeding points huddles up and slaps hands; the crowd gets into it
      if (run >= 3 && lS.length === 2) {
        var h1 = lS[0], h2 = lS[1], hx5 = (h1.x + h2.x) / 2, hd5 = (h1.d + h2.d) / 2;
        h1.tx = hx5 - (h1.side === 0 ? -3 : 3); h1.td = clamp(hd5 - 0.05, 0.1, 0.9); h2.tx = hx5 - (h2.side === 0 ? -3 : 3); h2.td = clamp(hd5 + 0.05, 0.1, 0.9);
        h1.ritual = { pose: 'five', from: ck2 + 550, until: ck2 + 950 }; h2.ritual = { pose: 'five', from: ck2 + 550, until: ck2 + 950 };
        if (!cutOn) say(h1, fxOne(['Shake it off.', 'Next one.', 'Reset. We got this.', 'One at a time.', 'Breathe.']));
        if (!(r.sp >= 0) && !cutOn) arena.msg = run + '-0 RUN';
        play.wait = Math.max(play.wait, 1300);
      }
    }
    if (r.sw) { arena.msg = r.tto ? 'TECHNICAL TIMEOUT' : 'SWITCH SIDES'; play.swAt = (arena.clock || 0) + (r.tto ? 1300 : 850); play.wait = r.tto ? 2900 : 2100; arena.sides.forEach(function (sd, si) { sd.forEach(function (pl, j) { pl.tx = NETX + (si === 0 ? -1 : 1) * (7 + j * 8); pl.td = 1.1 + j * 0.05; pl.ritual = null; pl.pose = 'idle'; }); }); addFeed('<div class="setline">' + (r.tto ? 'Technical timeout at 21 points, then switch sides' : 'Switch sides') + '</div>'); if (!play.replay && seenShow(M, play.ri + 1)) play.wait += 1500; }
    if (play.toReq) { play.toReq = false; liveTimeout(); }
    if (play.fireReq) { play.fireReq = false; liveFire(); }
    updTO();
    mresCheckpoint();   // a watched career match is saved after every rally (src/30c)
    if (arena.ball) arena.ball.z = 0;
    arena.trail = [];
  }
  function renderLive(M, idx) {
    var zero = function (ps) { return ps.map(function () { return { k: 0, ae: 0, att: 0, ace: 0, se: 0, blk: 0, dig: 0, ast: 0, sre: 0, rec: 0, sa: 0, sg: 0, bhe: 0, sva: 0, pr: 0, prn: 0, nf: 0, oht: 0, gd: 0 }; }); };
    var b = idx >= 0 ? M.rallies[idx].box : [zero(M.us), zero(M.them)];
    var ei = Math.max(0, M.us.findIndex(function (p) { return p.isEli; })), E = b[0][ei];
    var done = M.rallies.slice(0, idx + 1), uw = done.filter(function (r) { return r.win === 0; }).length;
    var D = { Kills: STD.K, 'Hit%': STD['Hit%'], Aces: STD.Ace, Blocks: STD.Blk, Digs: STD.Dig, Assists: STD.Ast, 'Good sets': STD['Set%'], 'Handling calls': STD.BHE, 'Serve misses': STD.SE, 'Serves in': STD['Srv%'], 'Hit errors': STD.E, 'SR errors': STD.SRE, 'Pass rating': STD.PR, 'Net faults': STD.NF },
      tile = function (x) { var d = D[x[0]]; return '<div' + (d ? tipA(x[0], d) : '') + '><b class="num">' + x[1] + '</b>' + x[0] + '</div>'; },
      key = [['Kills', E.k], ['Hit%', hitPct(E)], ['Digs', E.dig], ['Hit errors', E.ae]],
      rest = [['Aces', E.ace], ['Blocks', E.blk], ['Assists', E.ast], ['Good sets', setPct(E)], ['Handling calls', E.bhe], ['Serve misses', E.se], ['Serves in', servePct(E)], ['SR errors', E.sre], ['Pass rating', passRt(E)], ['Net faults', E.nf || 0]],
      head = '<span class="label">' + esc(M.us[ei].name || 'Bare') + "'s line · " + done.length + ' rallies played, you won ' + uw + '</span>',
      full = '<div class="line">' + key.concat(rest).map(tile).join('') + '</div><span class="label">' + esc($('usName').textContent) + '</span>' + boxTable(M.us, b[0]) +
        '<span class="label">' + esc($('themName').textContent) + '</span>' + boxTable(M.them, b[1]);
    $('liveBody').innerHTML = head + '<div class="line key">' + key.map(tile).join('') + '</div><details class="lmore"><summary>All numbers and the box score</summary>' + full + '</details>';
    if ($('feed3')) $('feed3').innerHTML = head + full;
  }
  function addRallyLogs(r, i, M) {
    if (r.kr != null || r.ev.some(function (e) { return !!e.coached; })) {
      addFeed('<div class="' + (r.win === 0 ? 'us' : 'them') + ' hl" data-ri="' + i + '">' + r.score[0] + '-' + r.score[1] + ' · ' + esc(r.text) + '</div>');
    }
    addFeed2(pbpHtml(r, i, M)); xpShow(i);
  }
  function addFeed2(h) { var f = $('feed2'); f.insertAdjacentHTML('beforeend', h); if (!f.hidden) f.scrollTop = f.scrollHeight; }
