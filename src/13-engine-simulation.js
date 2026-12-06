  /* ---------- simulation ---------- */
  function makeOpp(tv, n, name, opt) {
    var base = clamp(tv / TVK, 5, 95), names = String(name || '').split(/[\/,&+]| and /).map(function (s) { return s.trim(); }).filter(Boolean);
    var ps = []; opt = opt || {};
    // coed lineups vary: not always two and two
    var gs = []; for (var gi = 0; gi < n; gi++) gs.push(opt.g === 'f' ? 'f' : 'm');
    if (opt.g === 'mix' && n >= 2) { var nf = n === 4 ? oneOf([1, 2, 2, 2, 3]) : 1; gs = gs.map(function (g0, i0) { return i0 < nf ? 'f' : 'm'; }); gs.sort(function () { return rnd() - 0.5; }); }
    for (var i = 0; i < n; i++) {
      var p = { name: names[i] || ('Opp ' + (i + 1)) }, gF = gs[i] === 'f';
      SK.forEach(function (k) { p[k] = clamp(Math.round(base + (rnd() * 16 - 8)), 3, 97); });
      var rp = function (k) { return LOOKS[k][Math.floor(rnd() * LOOKS[k].length)]; };
      var hi = tv >= 7.5, mid = tv >= 5.5, lo = tv >= 3.5;
      var can = hi ? ['float', 'jumpfloat', 'topspin'] : mid ? ['basic', 'float', 'jumpfloat'] : lo ? ['basic', 'float'] : ['basic'];
      if (tv >= 4 && rnd() < 0.12) can = can.slice(0, 1).concat(['sky'], can.slice(1));   // a few beach players love the skyball
      p.sr = { can: can, pref: can.indexOf('sky') >= 0 && rnd() < 0.4 ? 'sky' : hi ? (rnd() < 0.5 ? 'topspin' : 'jumpfloat') : mid ? (rnd() < 0.5 ? 'jumpfloat' : 'float') : lo ? (rnd() < 0.8 ? 'float' : 'basic') : 'basic',
        weak: rnd() < 0.3 ? [rnd() < 0.5 ? 'jumpfloat' : 'topspin'] : [], side: rnd() < 0.35 ? (rnd() < 0.5 ? 'left' : 'right') : 'none' };
      var ocan = ['cross', 'middle', 'roll', 'poke'];
      if (tv >= 5) ocan.push('line'); if (tv >= 6) ocan.push('highline'); if (tv >= 7.5) ocan.push('cut');
      if (gF && p.sr.pref === 'topspin' && rnd() < 0.6) p.sr.pref = 'jumpfloat';   // a tendency only: more floats in the women's game
      var ost = rnd() - (gF ? 0.08 : 0); p.atk = { can: ATT.filter(function (t) { return ocan.indexOf(t) >= 0; }), style: ost < 0.35 ? 'power' : ost < 0.7 ? 'balanced' : 'placement' };
      p.atk.fav = p.atk.style === 'placement' ? (rnd() < 0.6 ? 'roll' : 'poke') : rnd() < 0.7 ? 'cross' : 'middle';
      p.look = Object.assign({}, BASE_LOOK, { body: oneOf(['average', 'average', 'lean', 'athletic', 'athletic', 'sturdy']), height: oneOf(['average', 'average', 'average', 'tall', 'short']), hair: rp('hair'), hc: LOOKS.hc[1 + Math.floor(rnd() * 4)], sk: rp('sk'), top: rnd() < 0.3 ? 'tank' : 'tee', head: rnd() < 0.25 ? rp('head') : 'none', headc: rp('headc'), glasses: rnd() < 0.2 ? 'sunglasses' : 'none', knee: rnd() < 0.25 ? 'knee pads' : 'none' });
      p.g = gF ? 'f' : 'm'; p.bd = genBody(p.g, tv, opt.age, p.look.body === 'average' ? null : p.look.body); p.look.body = p.bd.build;
      p.look.height = p.bd.h - refBody(p.g, tv, opt.age).h >= 6 ? 'tall' : p.bd.h - refBody(p.g, tv, opt.age).h <= -6 ? 'short' : 'average';
      if (gF) Object.assign(p.look, { hair: oneOf(['long', 'ponytail', 'ponytail', 'braids', 'bun', 'high ponytail', 'wavy', 'bob', 'pixie']), top: oneOf(['sports bra', 'crop top', 'tank', 'tank']), slen: oneOf(['short', 'short', 'compression', 'regular']), face: 'none' });
      else Object.assign(p.look, { hair: oneOf(['short', 'buzz', 'curly', 'fade', 'spiky', 'mohawk', 'short', 'long']), top: rnd() < 0.08 ? 'shirtless' : oneOf(['tank', 'tank', 'muscle tank', 'tee']), face: rnd() < 0.3 ? oneOf(['stubble', 'beard', 'goatee', 'mustache']) : 'none' });
      if (p.look.top === 'shirtless') p.look.tcw = 'shorts';
      if (opt.spec) oppSpec(p, tv);
      p.tv = tv; ps.push(p);
    }
    return ps;
  }
  // Match conditions on sand: wind (direction and strength) and which side squints into the sun.
  var ENV = { wind: 0, str: 0, sun: false, beach: false }, PRESS = { on: false }, BIGV = 0;
  // Weather switched off for now (Eli, Dec 5: no good data for it yet, try again later). Wind is always calm and drizzle
  // becomes an overcast sky. The dice are still drawn in the same order, and every wind and drizzle rule stays in the code,
  // so setting these back to false brings the weather back exactly as it was.
  var WXOFF = { wind: true, drizzle: true };
  // where and when a match is played: open beach (wind, sun, weather, day / sunset / night) or an indoor sand gym (none of that)
  function newEnv(fmt, venue) {
    if (fmt === 6) return { wind: 0, str: 0, sun: false, beach: false };
    var gym = venue === 'gym' || (venue !== 'beach' && rnd() < 0.15);
    if (gym) return { wind: 0, str: 0, sun: false, beach: true, wx: 'clear', venue: 'gym', tod: 'night' };
    var sc = scene(), tr = rnd(), tod = sc.sky !== 'auto' ? sc.sky : tr < 0.62 ? 'day' : tr < 0.84 ? 'sunset' : 'night', night = tod === 'night';
    var wr = rnd(), wx = wr < 0.5 ? 'clear' : wr < 0.74 ? 'overcast' : wr < 0.86 ? 'drizzle' : 'hot';
    if (wx === 'hot' && tod !== 'day') wx = 'clear';
    if (wx === 'drizzle' && WXOFF.drizzle) wx = 'overcast';
    var dir = rnd() < 0.5 ? -1 : 1, str = Math.floor(rnd() * 3);
    if (WXOFF.wind) str = 0;
    return { wind: dir, str: str, sun: !night && (wx === 'clear' || wx === 'hot'), beach: true, wx: wx, venue: 'beach', tod: tod };
  }
  if (WXOFF.wind) SPEC.wind.d += ' Wind is switched off for now, so this ability does nothing until it returns, and nobody can pick it. The serve and pass XP and caps still count.';

  // ("They adjust", the team-level mid-match adjustment, was removed in Key Rallies K4c (Eli, Dec 6): each player's
  // volleyball IQ and her memory of this match do the adapting now.)
  var ZST = function () { return { k: 0, ae: 0, att: 0, ace: 0, se: 0, blk: 0, dig: 0, ast: 0, sre: 0, rec: 0, sa: 0, sg: 0, bhe: 0, sva: 0, pr: 0, prn: 0, nf: 0, oht: 0, gd: 0 }; };
  // Simulates a whole match. With `from`, it resumes after a given rally (used when you call a live timeout).
  function simMatch(us, them, fmt, plan, len, from) {
    return matchDriver(us, them, fmt, plan, len, from, false).next();
  }
  // Watched coaching and the synchronous simulator share point setup and scoring.
  function matchDriver(us, them, fmt, plan, len, from, manual) {
    // Key Rallies K4c (Eli, Dec 6): volleyball IQ, on the spatial model, plays every doubles match. plan.iq === false is the old (classic) AI.
    // The caller's plan stays live: a coached match reads changes to it (the game plan panel, a new blocker) from the next point on.
    var plan0 = plan, livePlan = function () { return fmt === 2 && plan0.iq == null ? Object.assign({}, plan0, { iq: true, spatial: true }) : plan0; };
    plan = livePlan();
    var T = [{ ps: us, side: 0, cs: 0 }, { ps: them, side: 1, cs: 1 }], ALL = us.concat(them);
    // resuming: first undo ability learning counted from the future this resume throws away, so the rest of the match
    // plays with the reliabilities the match started with (learning is applied once, when the match ends)
    if (from) ALL.forEach(function (p) { if (p._learned && p._abBase) Object.keys(p._abBase).forEach(function (k) { p.abRef[k] = p._abBase[k]; }); p._learned = false; });
    ALL.forEach(abPrep);
    // hidden per-player state that lives on the player objects (ability uses, Target Lock, Read & Erase):
    // recorded after every rally, so a resumed match starts from the rally it resumes after, not from the end of a future it throws away
    var hidOf = function () { return ALL.map(function (p) { return { u: Object.assign({}, p._use || {}), l: p._lock ? { r: ALL.indexOf(p._lock.r), n: p._lock.n } : null, d: p._ld ? p._ld.slice() : null }; }); };
    var LN = LENS[len] || LENS.best3, target = LN.p || (fmt === 6 ? 25 : 21), need = LN.n === 1 ? 1 : 2, S, rallies;
    if (from) {
      S = JSON.parse(JSON.stringify(from.r.state)); rallies = from.rallies;
      [us, them].forEach(function (ps, si) { ps.forEach(function (p, i) { p.st = Object.assign({}, from.r.box[si][i]); p.mor = from.r.mor.ps[si][i]; p.tm = from.r.mor.tm[si]; }); });
      var H = from.r.hid;
      ALL.forEach(function (p, i) {
        if (H && H[i]) { p._use = Object.assign({}, H[i].u); p._lock = H[i].l && ALL[H[i].l.r] ? { r: ALL[H[i].l.r], n: H[i].l.n } : null; p._ld = H[i].d ? H[i].d.slice() : undefined; }
      });
    } else {
      us.concat(them).forEach(function (p) { p.mor = p.mor0 || 0; p.tm = 0; p.st = ZST(); });
      S = { s: 0, sc: [0, 0], won: [0, 0], sets: [], srv: rnd() < 0.5 ? 0 : 1, rot: [0, 0], streak: [0, 0], to: [0, 0], flip: false, env: newEnv(fmt, plan.venue),
        line: { aces: 0, serr: 0, kills: 0, aerr: 0, blocks: 0, digs: 0, srerr: 0, sets: 0, bhe: 0, lifts: 0, rattled: 0, oppLifts: 0, netf: 0, tips: 0, tos: 0 } };
      rallies = [];
    }
    ENV = S.env; BIGV = clamp(+plan.big || 0, 0, 1); bodyPrepAll(us, them, plan);
    if (from && from.fire) { S.fire = 8; S.fset = S.s; }
    var snap = function (p) { return Object.assign({}, p.st); };
    var prev = [us.map(snap), them.map(snap)], forceTO = !!(from && from.forceTO), TOT = { early: 2, auto: 3, late: 4, never: 99 };
    var M = { rallies: rallies, sets: S.sets, res: null, line: S.line, us: us, them: them, env: S.env };
    var pending = null, point = null, moments = manual && manual.key ? us.map(function () { return {}; }) : null;
    function next(choice) {
      if (M.res) return M;
      if (pending) {
        var resume = pending.resume;
        if (moments && pending.options.indexOf(Array.isArray(choice) ? choice[0] : choice) >= 0) point.keyMoment = pending.touch;
        pending = null;
        pending = resume(choice).decision || null;
        return M;
      }
      while (S.won[0] < need && S.won[1] < need) {
        var goal = S.s === 2 ? (LN.dec || 15) : target, sc = S.sc;
        var capT = S.s === 2 ? (LN.dcap || LN.cap) : LN.cap;   // hard cap: next point wins at 22-22 in a set capped at 23
        var over = ((sc[0] >= goal || sc[1] >= goal) && Math.abs(sc[0] - sc[1]) >= 2) || (capT && (sc[0] >= capT || sc[1] >= capT)) || sc[0] + sc[1] >= 120;
        if (over) { S.sets.push(sc.slice()); S.won[sc[0] > sc[1] ? 0 : 1]++; S.s++; S.sc = [0, 0]; S.to = [0, 0]; S.streak = [0, 0]; continue; }
        pending = beginPoint(goal, sc).decision || null;
        if (manual) return M;
      }
      abLearn(us.concat(them), plan); FATN = 0; SPM.on = false;
      M.res = S.won[0] > S.won[1] ? 'W' : 'L';
      return M;
    }
    function beginPoint(goal, sc) {
      plan = livePlan(); var pointPlan = manual ? Object.assign({}, plan) : plan;
      if (plan.drill === 'sideout') S.srv = 1; else if (plan.drill === 'serve') S.srv = 0;
      if (plan.drill === 'pressure' && sc[0] + sc[1] === 0) { sc[0] = goal - 4; sc[1] = goal - 4; }
      T[0].cs = S.flip ? 1 : 0; T[1].cs = 1 - T[0].cs;
      // timeouts: one per team per set, called to stop the other team's run
      var toSide = -1;
      if (forceTO && S.to[0] < 1) toSide = 0;
      else for (var q = 0; q < 2 && toSide < 0; q++) {
        var thr = q === 0 ? TOT[plan.to || 'auto'] : 3 + (rnd() < 0.4 ? 1 : 0);
        if (S.to[q] < 1 && S.streak[1 - q] >= thr) toSide = q;
      }
      forceTO = false;
      if (toSide >= 0) {
        S.to[toSide]++; if (toSide === 0) S.line.tos++;
        T[toSide].ps.forEach(function (p) { p.mor = p.mor * 0.3 + 0.12; });
        T[1 - toSide].ps.forEach(function (p) { p.mor *= 0.6; });
        T.forEach(function (tm) { var av = tm.ps.reduce(function (a2, p) { return a2 + p.mor; }, 0) / tm.ps.length; tm.ps.forEach(function (p) { p.tm = av; }); });
        S.streak[1 - toSide] = 0;
      }
      var spT = -1, mpT = false;
      for (var q2 = 0; q2 < 2; q2++) if (sc[q2] >= goal - 1 && sc[q2] > sc[1 - q2]) { spT = q2; mpT = S.won[q2] === need - 1; }
      PRESS = { on: spT >= 0 || (sc[0] >= goal - 3 && sc[1] >= goal - 3 && Math.abs(sc[0] - sc[1]) <= 1) };
      if (PRESS.on) us.concat(them).forEach(function (p) { if (abM(p, 'clutch')) abU(p, 'clutch'); });
      if (plan.autoFire && S.fset !== S.s && (S.streak[1] >= 3 || S.sc[0] + S.sc[1] >= (S.s === 2 ? 14 : 26)) && us.some(function (q3) { return q3._spm === 'manual' && q3.spec && Object.keys(q3.spec).some(function (k3) { return SPEC[k3] && !SPEC[k3].pas; }); })) { S.fire = 8; S.fset = S.s; }
      FATN = rallies.length; SPM.on = (S.fire || 0) > 0;
      point = manual ? { set: S.s, spotScore: sc.slice(), to: toSide, sp: spT, mp: mpT } : null;
      var pointTouches = manual;
      if (manual && manual.kr) {   // Key Rallies K2: this rally is hers if the controller says so
        pointTouches = manual.on(rallies.length) ? manual : null;
        if (pointTouches) { manual.n = 0; manual.at = rallies.length; manual.seed = hashN('kr:' + (M.seed == null ? 0 : M.seed) + ':' + rallies.length); manual.tlSeed = hashN('sp:' + S.s + ':' + sc.join('-') + ':' + rallies.length); }
      }
      if (moments) pointTouches = sc[0] + sc[1] < 10 ? null : {
        key: true, available: function (touch, i) { return !pointTouches.offered && !moments[i][touch]; }
      };
      var rPlan = pointPlan;
      if (iqOn(plan) && fmt === 2) { S.mem = S.mem || {}; rPlan = Object.assign({}, rPlan, { _mem: S.mem }); }   // Key Rallies K4: what each player has seen this match
      var r = rally(T, S.srv, S.rot[S.srv], fmt, rPlan, S.streak, S.line, pointTouches);
      if (moments && r.decision) {
        pointTouches.offered = true;
        moments[us.indexOf(r.decision.player)][r.decision.touch] = true;
      }
      return afterDecision(r, commitPoint);

      function commitPoint(r) {
        var tl = pointPlan.spatial && fmt === 2 ? spBuild(r.ev, T, pointPlan, fmt, hashN('sp:' + S.s + ':' + sc.join('-') + ':' + rallies.length)) : null;
        if (iqOn(plan) && fmt === 2) { S.mem = S.mem || {}; iqMemAdd(S.mem, r.ev); }
        PRESS = { on: false };
        var nA = r.ev.filter(function (x) { return x.a === 'attack'; }).length;
        if (spT >= 0) r.text = (r.win === spT ? (mpT ? 'Match point, converted. ' : 'Set point, converted. ') : (mpT ? 'Saves a match point! ' : 'Saves a set point! ')) + r.text;
        if (nA >= 5) r.text = 'What a rally: ' + nA + ' attacks. ' + r.text;
        var srvWas = S.srv, runWas = S.streak[S.srv];
        sc[r.win]++; S.streak[r.win]++; S.streak[1 - r.win] = 0;
        if (S.fire > 0) S.fire--;
        if (S.streak[r.win] === 3) { var thf = T[1 - r.win].ps.filter(function (q3) { return spk(q3, 'thief'); })[0]; if (thf) { var thm = spk(thf, 'thief'); thf.mor = clamp((thf.mor || 0) + 0.45 * thm, -1, 1); T[1 - r.win].ps.forEach(function (q3) { if (q3 !== thf) q3.mor = clamp((q3.mor || 0) + 0.1 * thm, -1, 1); }); T[r.win].ps.forEach(function (q3) { q3.mor = (q3.mor || 0) * 0.5; }); S.streak[r.win] = 0; r.text += ' ' + (thf.name || 'Bare').split(' ')[0] + ' steals the momentum back.'; } }
        if (r.win !== S.srv) { S.srv = r.win; S.rot[S.srv] = (S.rot[S.srv] + 1) % T[S.srv].ps.length; }
        var mo = moraleStep(T, prev, r.win, S.line, srvWas, runWas);
        prev = [us.map(snap), them.map(snap)];
        // side switch every 7 points (every 5 in a set to 15) on sand
        var sw = false, tot = sc[0] + sc[1], setOver = (sc[0] >= goal || sc[1] >= goal) && Math.abs(sc[0] - sc[1]) >= 2;
        if (ENV.beach && !setOver && tot % (goal <= 15 ? 5 : 7) === 0) { S.flip = !S.flip; sw = true; }
        var tto = ENV.beach && fmt !== 6 && goal === 21 && S.s < 2 && tot === 21 && !setOver;
        if (tto) { T.forEach(function (tm) { tm.ps.forEach(function (p) { p.mor *= 0.7; p.tm *= 0.7; }); }); S.streak = [0, 0]; }
        var mtxt = mo.notes.length ? ' ' + mo.notes.join(' ') : '';
        rallies.push({ set: S.s, score: sc.slice(), ev: r.ev, text: r.text + mtxt, win: r.win, box: prev, mor: mo.snap, lifts: mo.lifts, drags: mo.drags, to: toSide, sw: sw, tto: tto, sp: spT, mp: mpT, state: JSON.parse(JSON.stringify(S)), hid: hidOf() });
        if (tl) rallies[rallies.length - 1].tl = tl;
        if (point) {
          var played = rallies[rallies.length - 1];
          played.spotScore = point.spotScore;
          if (point.keyMoment) played.keyMoment = point.keyMoment;
        }
        point = null;
        return r;
      }
    }
    return {
      M: M, next: next,
      pending: function () { return pending; },
      point: function () { point.ev = pending.ev; return point; },
      timeout: function () { forceTO = true; }
    };
  }
  // Carry the work after a touch across any decision reached deeper in that rally.
  function afterDecision(result, done) {
    var d = result.decision;
    if (!d) return done(result);
    var resume = d.resume;
    d.resume = function (choice) { return afterDecision(resume(choice), done); };
    return result;
  }
  // A match context (Key Rallies K0): one match's own dice and the shared match globals (ENV, PRESS, BIGV, FATN, SPM).
  // Code run through ctx.run() draws only this match's dice; everything outside (screens, playback, other matches) keeps its own.
  // With a seed, the seed alone replays the match exactly. `random` (tests) supplies the dice directly; the seed is then unknown.
  function newSeed() { return Math.floor(rnd() * 4294967296); }
  function matchCtx(seed, random) {
    var ctx = { seed: random ? null : seed >>> 0, random: random || srng(seed >>> 0) }, state = [ENV, PRESS, BIGV, FATN, SPM.on];
    ctx.run = function (run) {
      var prev = [ENV, PRESS, BIGV, FATN, SPM.on, rnd];
      ENV = state[0]; PRESS = state[1]; BIGV = state[2]; FATN = state[3]; SPM.on = state[4]; rnd = ctx.random;
      try { return run(); }
      finally {
        state = [ENV, PRESS, BIGV, FATN, SPM.on];
        ENV = prev[0]; PRESS = prev[1]; BIGV = prev[2]; FATN = prev[3]; SPM.on = prev[4]; rnd = prev[5];
      }
    };
    return ctx;
  }
  // A watched match: simulated on its own seeded dice and stored with its seed (M.seed). `from` resumes after a rally, as simMatch does.
  function seededSim(us, them, fmt, plan, len, seed, from) {
    var ctx = matchCtx(seed == null ? newSeed() : seed), M = ctx.run(function () { return simMatch(us, them, fmt, plan, len, from); });
    M.seed = ctx.seed;
    return M;
  }
  // Re-simulating the rest of a watched match (new game plan, timeout, fired ability) uses dice derived from the match's seed,
  // the rally it resumes after and what changed, so the result never depends on how much playback happened before it.
  function resimSeed(M, k, why) { return M.seed == null ? newSeed() : hashN(M.seed + ':' + k + ':' + why); }
  function coachedMatch(us, them, fmt, plan, len, touches, random) {
    // Keep scene effects and other simulations from consuming this match's random draws or context.
    var ctx = matchCtx(random ? 0 : newSeed(), random);
    var driver = ctx.run(function () { return matchDriver(us, them, fmt, plan, len, null, touches); }), next = driver.next;
    if (ctx.seed != null) driver.seed = driver.M.seed = ctx.seed;
    driver.keyMoments = !!touches.key;
    driver.next = function (choice) { return ctx.run(function () { return next(choice); }); };
    return driver;
  }

  var K = 0.4;
  // Mental decides how hard errors hit you, how fast you bounce back, and whether you lift or drag your teammates.
  function moraleStep(T, prev, win, line, srvSide, run) {
    var notes = [], lifts = [], drags = [], nm = function (p) { return p.name || 'Bare'; };
    var sideout = win !== srvSide, breaker = sideout && run >= 3;
    if (breaker) notes.push('Side-out breaks the run.');
    T.forEach(function (tm, side) {
      tm.ps.forEach(function (p, i) {
        var a = prev[side][i], st = p.st, before = p.mor;
        var dErr = (st.se - a.se) + (st.ae - a.ae) + (st.sre - a.sre) + (st.bhe - a.bhe), dGood = (st.k - a.k) + (st.ace - a.ace) + (st.blk - a.blk) + 0.3 * (st.dig - a.dig) + 0.5 * ((st.gd || 0) - (a.gd || 0));
        var sens = 1.25 - p.mental / 100;                    // mental 30 -> 0.95, mental 70 -> 0.55
        var rsm = abM(p, 'reset'); if (dErr > 0 && rsm) abU(p, 'reset');
        var mates = tm.ps.filter(function (q) { return q !== p; }), tErr = mates.some(function (q) { return q.trait === 'steady'; }) ? 0.85 : mates.some(function (q) { return q.trait === 'critic'; }) ? 1.2 : 1;
        p.mor += -dErr * 0.28 * sens * (1 - 0.35 * rsm) * tErr + dGood * 0.1 * (0.7 + sens * 0.3);
        if (mates.some(function (q) { return q.trait === 'hype'; })) p.mor += win === side ? 0.03 : -0.02;
        if (win !== side && p.trait === 'fiery' && p.mor < 0) { p.mor += 0.04; mates.forEach(function (q) { q.mor = clamp(q.mor + 0.025, -1, 1); }); }
        if (sideout) p.mor += win === side ? 0.1 + (breaker ? 0.12 : 0) + p.mental / 1000 : -0.02;   // siding out resets the mood
        else p.mor += win === side ? 0.025 : -0.045 * sens;                                       // points on serve build slowly
        p.mor *= 1 - (0.07 + p.mental / 800);                // everyone drifts back to neutral; strong heads faster
        p.mor = clamp(p.mor, -1, 1);
        if (before > -0.5 && p.mor <= -0.5) { notes.push(nm(p) + ' looks rattled.'); if (p.isEli) line.rattled++; }
      });
      var avg = tm.ps.reduce(function (s2, p) { return s2 + p.mor; }, 0) / tm.ps.length;
      // leaders pick the team up when it sags
      if (avg < -0.15) tm.ps.forEach(function (p, i) {
        var ldm = abM(p, 'leader');
        if (ldm > 0 && p.mor > -0.4 && rnd() < (0.1 + Math.max(0, p.mental - 52) / 120) * (0.6 + 0.4 * ldm)) {
          abU(p, 'leader');
          tm.ps.forEach(function (q) { if (q !== p) q.mor = clamp(q.mor + 0.12 + (p.mental - 58) / 300, -1, 1); });
          lifts.push({ s: side, i: i }); notes.push(nm(p) + ' rallies the team.');
          if (side === 0) line.lifts++; else line.oppLifts++;
        }
      });
      // a rattled, low-mental player drags the others down a little
      tm.ps.forEach(function (p, i) {
        if (p.mental <= 42 && p.mor < -0.45 && rnd() < 0.35) {
          tm.ps.forEach(function (q) { if (q !== p) q.mor = clamp(q.mor - 0.04, -1, 1); });
          drags.push({ s: side, i: i });
        }
      });
      var tmAvg = tm.ps.reduce(function (s2, p) { return s2 + p.mor; }, 0) / tm.ps.length;
      tm.ps.forEach(function (p) { p.tm = tmAvg; });
    });
    return { notes: notes.slice(0, 2), lifts: lifts, drags: drags, snap: { ps: T.map(function (tm) { return tm.ps.map(function (p) { return Math.round(p.mor * 100) / 100; }); }), tm: T.map(function (tm) { return Math.round(tm.ps[0].tm * 100) / 100; }) } };
  }
  var FATN = 0, SPM = { on: false };
  // a specialization's ability strength: passive ones always on; Manual ones only while fired
  function spk(p, k) { var t = p.spec && p.spec[k]; if (!t || !SPEC[k]) return 0; var m = TIERM[t] || 1; if (p._spm === 'manual' && !SPEC[k].pas) return SPM.on ? m * 2.5 : 0; return m; }
  // body traits against a typical player at this level and net height; conditioning decides how much the legs fade
  function bodyPrepAll(us, them, plan) {
    var all = us.concat(them), tvs = them.map(function (p) { return +p.tv; }).filter(function (v) { return isFinite(v) && v > 0; });
    var tv = plan.tv != null ? plan.tv : tvs.length ? tvs.reduce(function (a, v) { return a + v; }, 0) / tvs.length : tvOf(all.reduce(function (a, p) { return a + ovrOf(p); }, 0) / all.length);
    var net = plan.net || (all.some(function (p) { return (p.g || (p.bd && p.bd.g) || 'm') !== 'f'; }) ? NETS.m : NETS.f), hot = ENV.wx === 'hot';
    all.forEach(function (p) {
      p._bm = null; p._fr = 0.0306 * (hot ? 1.35 : 1);
      if (p.bd && p.bd.h) { var g = p.g || p.bd.g || 'm', M = bodyMods(p.bd, net, refBody(g, tv, plan.age), netOf(g, plan.age), hot); p._bm = M; p._fr = M.fr; }
      var il = p.spec && p.spec.lungs; if (il) p._fr *= [1, 0.3, 0.1, 0][il] || 0;
      if (p._frM) p._fr *= p._frM;
    });
  }
  function eff(p, k, side, streak, rating) {
    var bm = p._bm ? (p._bm[k] || 0) : 0, ft = k === 'mental' ? 0 : Math.min(4, (p._fr || 0) * FATN);
    // morale: your own head (up to about +/-7) plus the team's mood (+/-3)
    // big points: strong heads rise, shaky ones tighten up
    return bm - ft + 50 + ((rating == null ? p[k] : rating) - 50) * K + (p.mor || 0) * 5 + (p.tm || 0) * 2 + (PRESS.on ? (p.mental - 50) * 0.07 + abM(p, 'clutch') * 3 - (p.trait === 'nervous' ? 3 : 0) : 0) + (BIGV ? (p.mental - 50) * 0.04 * BIGV - (p.trait === 'nervous' ? 2 * BIGV : 0) : 0);
  }
  var oneOf = function (a) { return a[Math.floor(rnd() * a.length)]; };
  // priorities: a ranked list, most important first. The top pick gets about half, the next about a quarter, and so on down the list
  var PRW = [0.5, 0.25, 0.13, 0.07, 0.05, 0.03, 0.02];
  function priPick(list) { var n = list.length, tot = 0, i; for (i = 0; i < n; i++) tot += PRW[i] || 0.02; var r = rnd() * tot; for (i = 0; i < n; i++) { r -= PRW[i] || 0.02; if (r <= 0) return list[i]; } return list[n - 1]; }
  function priShare(n, i) { var tot = 0; for (var j = 0; j < n; j++) tot += PRW[j] || 0.02; return (PRW[i] || 0.02) / tot; }
  function tgShare(n) { return Math.min(0.85, 0.6 + 0.1 * n); }
  function planTgs(pl) { if (pl && Array.isArray(pl.tgs) && pl.tgs.length) return pl.tgs; var a = [(pl && pl.tg1) || (pl && pl.serve === 'spread' ? 'spread' : 'pass')]; if (pl && pl.tg2 && pl.tg2 !== 'none' && pl.tg2 !== a[0]) a.push(pl.tg2); return a; }
  function planCalls(pl) { return pl && Array.isArray(pl.calls) && pl.calls.length ? pl.calls : [(pl && pl.def) || 'read']; }
  var SHOT_RM = [3.2, 2.2, 1.7, 1.35, 1.15, 1.05, 1];
  function shotMul(AK, t) { if (AK.pri && AK.pri.length) { var i = AK.pri.indexOf(t); return i < 0 ? 0.5 : SHOT_RM[i] || 1; } return t === AK.fav ? 3 : 1; }
  function pick(arr, wf) { var tot = 0, w = arr.map(function (x) { var v = Math.max(0.01, wf(x)); tot += v; return v; }); var r = rnd() * tot; for (var i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return i; } return arr.length - 1; }
  function digRead(reading, hitting, direction, baseCoverage) {
    var read = reading > hitting;
    var best = 'base', merit = baseCoverage;
    if (read) ['line', 'cross', 'split'].forEach(function (key) {
      if (DIG[key][direction] > merit) { best = key; merit = DIG[key][direction]; }
    });
    return {
      title: 'Incoming shot', readDirection: read, bestCover: read ? best : null,
      details: read ? ATL[direction] : 'The swing is hard to read.'
    };
  }
  var SERVE_AIMS = { body: 'Body', deep: 'Deep corner', short: 'Short', seam: 'Seam', line: 'Sideline' };
  // Opportunity thresholds select prompts. Outcome odds are still resolved by the touch itself.
  var KEY_MIN = { serve: 0.055, block: 0.24, attack: 0.70, set: 0.82, dig: 0.48 };
  // No manual-control bonus (Key Rallies point 14): a coached touch uses exactly the same odds as an automatic one.
  function mayCoach(manual, touch, i) {
    return manual && (manual.key ? manual.available(touch, i) : manual[touch]);
  }
  function touchDecision(touch, ev, player, other, options, context, resume, aims) {
    return { decision: {
      touch: touch, ev: ev, player: player, opponent: other, options: options, aims: aims,
      context: context, resume: function (choice) {
        var technique = Array.isArray(choice) ? choice[0] : choice;
        if (options.indexOf(technique) < 0) return resume(null);
        var aim = Array.isArray(choice) && choice[1];
        return resume(technique, aims && Object.prototype.hasOwnProperty.call(aims, aim) ? aim : null);
      }
    } };
  }
