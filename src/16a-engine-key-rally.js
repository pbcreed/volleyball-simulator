  /* ================= Key rallies: the engine side, in one place (Eli, Dec 10) =================
     Everything a key rally adds to the match engine that is not inside a rally's own steps: what she perceives (the
     blur, the honest read, how it sharpens), her scouting notes, asking her for a decision (krAsk), playing a match one
     decision at a time (krMatch), replaying it from saved picks (krReplay) and the What if copies (krPredict, krLikely).
     The rally's steps call in from src/15 (serve, receive, set) and src/16 (attack, block, defense), where each
     decision's facts are built. The screens are src/22-key-rally-1 to -4 and src/22a; the match save's part is src/30c.
     The map of all of it: docs/key-rallies-systems.md, "Where the code lives". */

  // ---- what she perceives, and small helpers (moved from src/14) ----
  /* ================= KEY RALLY DECISIONS (Key Rallies K2, hidden): decision points, perception, commitment ================= */
  // In a key rally the career character (manual.kr, us[manual.i]) decides for herself; her partner and the opponents stay on AI.
  // At each of her decision points the engine first draws the AI's choice with exactly the dice an automatic rally uses,
  // then her choice replaces it. So a "human" who picks what the AI picked gets exactly the AI's rally (no manual bonus),
  // and a different choice changes the rally only through what she chose.
  // Decision points: 'receive' (before the serve, where she stands), 'serve' (serve and target), 'set' (technique),
  // 'attack' (shot and aim), 'adjust' (she sees the block commit and may change the shot), 'call' (she calls the open shot for her partner, 7B), 'defend' (the opponents' set
  // is up: her block call and spot, or her defensive spot). What she perceives is drawn once per decision point from its own
  // dice, never the match's: better readers see the opponents' tendencies more clearly, and disguise blurs them.
  function krOn(m) { return !!(m && m.kr); }
  function krMine(m, side, i) { return !!(m && m.kr && side === 0 && i === m.i); }
  // the nearest spot inside an area (team frame { u, v }), on her own side of the net
  function krClamp(area, sp) {
    if (!sp || !isFinite(+sp.u) || !isFinite(+sp.v)) return null;
    var u = +sp.u, v = +sp.v;
    if (area.kind === 'reach') {
      var du = u - area.u, dv = v - area.v, d = Math.sqrt(du * du + dv * dv), x = (Math.atan2(dv, du) / (2 * Math.PI) + 1) % 1 * 32, k0 = Math.floor(x) % 32, k1 = (k0 + 1) % 32;
      var rr0 = area.r[k0] + (area.r[k1] - area.r[k0]) * (x - Math.floor(x));
      if (d > rr0) { u = area.u + du * rr0 / d; v = area.v + dv * rr0 / d; }
      return { u: clamp(u, 0.3, 9.5), v: clamp(v, -4.6, 4.6) };
    }
    return { u: clamp(u, area.u0, area.u1), v: clamp(v, area.v0, area.v1) };
  }
  function krInArea(area, sp) { var c = krClamp(area, sp); return !!c && Math.abs(c.u - sp.u) < 1e-6 && Math.abs(c.v - sp.v) < 1e-6; }
  // perception: how clearly she reads an opponent (0.15 sharp to about 1.2 very blurred)
  function krSigma(skill, disguise) { return clamp(0.8 - (skill - 40) / 75, 0.15, 0.9) + 0.35 * (disguise || 0); }
  function krGauss(R) { var u = Math.max(1e-9, R()), v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  // a tendency as she sees it: the real mix, blurred once by her own reading noise, as shares that add to 1
  function krBlur(R, mix, sigma) {
    var ks = Object.keys(mix), tot = 0, o = {};
    ks.forEach(function (k) { o[k] = Math.max(0, mix[k]) * Math.exp(sigma * krGauss(R)); tot += o[k]; });
    ks.forEach(function (k) { o[k] = tot ? Math.round(o[k] / tot * 100) / 100 : 0; });
    return o;
  }
  // Eli, Dec 10 (3B): an honest read. A blurred tendency whose likeliest entry is simply the biggest noisy number looks
  // surer than it is, so her read is pulled toward "no idea" by how much of what she sees is noise: with habits that
  // differ by tau (the spread of the logs of real shares, measured over real players) and her noise sigma, the share she
  // should believe is the noisy one to the power tau^2 / (tau^2 + sigma^2). A shot shown at 30% then comes about 30%.
  var KR_TAU = { shots: 0.85, calls: 1.0, types: 1.35, zones: 0.55 };
  function krTrust(sigma, tau) { return tau * tau / (tau * tau + sigma * sigma); }
  function krHonest(mix, sigma, tau) {
    var w = krTrust(sigma, tau), tot = 0, o = {};
    Object.keys(mix).forEach(function (k) { o[k] = mix[k] > 0 ? Math.pow(mix[k], w) : 0; tot += o[k]; });
    Object.keys(mix).forEach(function (k) { o[k] = tot ? Math.round(o[k] / tot * 100) / 100 : 0; });
    return o;
  }
  // what is left of her doubt about one share after that (the logs' spread): the ranges in What if are one of these either way
  function krDoubt(sigma, tau) { return Math.round(Math.sqrt(tau * tau * sigma * sigma / (tau * tau + sigma * sigma)) * 100) / 100; }
  function krNorm(mix) { var tot = 0, o = {}; Object.keys(mix).forEach(function (k) { tot += Math.max(0, mix[k]); }); Object.keys(mix).forEach(function (k) { o[k] = tot ? Math.max(0, mix[k]) / tot : 0; }); return o; }

  // ---- decisions, the key rally match, replays and What if (moved from src/15) ----
  // Eli, Dec 10 (2B): her read of a player sharpens with what that player has done this match. The more of a
  // player's serves, shots or block calls she has seen, the less blurred her read of the next one (faster for smart
  // players, the computer players' own learning speed). Counts are not mixed into the read: one hitter's shots come
  // from many different sets and blocks, and measured, mixing them in made the read wrong more often.
  function krLearn(sigma, seen, p, plan, note) {
    var n = (note || 0) * KR_NOTE.n; if (seen) Object.keys(seen).forEach(function (k) { n += seen[k] || 0; });
    if (!n) return { sigma: sigma, n: 0 };
    var k0 = IQ.k0 + IQ.k1 * (1 - iqW(p, plan));
    return { sigma: sigma * Math.sqrt(k0 / (k0 + n)), n: Math.round(n) };
  }
  // Eli, Dec 10 (2C): scouting notes. What she has seen of an opponent in earlier meetings (her career keeps it, src/30b)
  // comes into the match on the plan: plan.krNotes[i] = { s: shots, c: block calls, z: serves } for their player i, each
  // 0 to 5. A note counts as KR_NOTE.n things seen (krLearn), so her read of a team she knows starts sharper. Her reads
  // only: nothing in the match changes. krSeenOf counts the same three things in the rallies of a match so far.
  var KR_NOTE = { n: 2 };
  function krNote(plan, s, i, k) { var N = plan && plan.krNotes; return (N && s === 1 && N[i] && N[i][k]) || 0; }
  function krSeenOf(rallies, upto) {
    var o = [{ s: 0, c: 0, z: 0 }, { s: 0, c: 0, z: 0 }];
    for (var j = 0; j < upto && j < rallies.length; j++) (rallies[j].ev || []).forEach(function (e) {
      if (e.a === 'serve' && e.s === 1 && o[e.i]) o[e.i].z++;
      else if (e.a === 'attack' && e.dir) { if (e.s === 1 && o[e.i]) o[e.i].s++; else if (e.s === 0 && e.call && e.bi != null && !e.over && o[e.bi]) o[e.bi].c++; }
    });
    return o;
  }
  // the rally so far as a timeline: where everyone is when the decision comes up (K3 draws it)
  function krNow(m, ev, T, plan) {
    var tl = ev.length ? spBuild(ev, T, plan, 2, m.tlSeed) : null, t = 0;
    if (tl && tl.acts.length) t = tl.acts[tl.acts.length - 1].t;
    return { tl: tl, t: t };
  }
  // before the serve there is no timeline yet: everyone at their serve formation
  function krForm(T, sv, si, plan, ev) { return { tl: null, t: 0, form: spForm(T, sv, si, spBlocker(T, sv, plan, ev), (ev.sp && ev.sp.at) || {}) }; }
  // A decision point. info: { player, options [{ id, label, m (mastery) }], aims, area, ai { tech, aim, spot }, see(R), ... }.
  // The choice { tech, aim, spot } is checked against what she can do; anything else falls back to the AI's choice
  // for that part. The decision answers once: a committed choice can't be taken back (driver.commit).
  // Volleyball tells (Eli, Dec 11, choice 1B), for every hitter and defender on the volleyball IQ engine. As a hitter goes
  // up she shows two things, drawn once with the rally's dice from the shot she has chosen:
  // - her approach (ap): to the line side (line, high line), the cross side (cross, cut) or the middle (middle, poke, roll);
  // - her arm (arm): loading a hard swing or shaping a soft shot.
  // Each is true with chance q (krTellQ): KR_TELL.q for a beginner, less for a hitter with a good arm and head
  // (KR_TELL.hide at most) and for the Magician. A tell that isn't true shows one of the other answers.
  // A defender (not the blocker, who has made her call) weighs her read by the tells (krTellRead, Bayes): each shot's
  // share times the chance of seeing these tells if that were the shot. How much she trusts them grows with her Reading
  // (krTellSee): a poor reader leans on them less. A shot changed after seeing the block isn't in the tells.
  // Eli, Dec 11 (7B): the partner's call of the open shot. How often a hitter who hasn't seen the block herself hears it:
  // from Communication (the career team's; other teams count as settled, 40, as for seam balls), scaled by the caller's
  // volleyball IQ (a beginner rarely sees the open court in time to call it).
  // take: with a partner who calls, that much of a hitter's own "seeing the block" is counted as the call instead, so
  // shots change about as often as before (measured Dec 11: more changed shots made every defender's read come true less).
  // Eli, Dec 15 (late switches are far too common): base 0.2 to 0.1, with KR_SEEB.k below.
  var KR_PCALL = { base: 0.1, chem: 300, iq0: 25, iq: 45, lo: 0.01, hi: 0.45, take: 0.5 };
  function krPcallP(caller, s, plan) {
    var ch = s === 0 && plan && plan.chem != null ? plan.chem : 40;
    return clamp((KR_PCALL.base + (ch - 40) / KR_PCALL.chem) * clamp((aiIQ(caller, plan) - KR_PCALL.iq0) / KR_PCALL.iq, 0.1, 1.2), KR_PCALL.lo, KR_PCALL.hi);
  }
  // Eli, Dec 14 (1C, Reading decides how sure a read is, for everyone): tells are clearer (q 0.85 to 0.97, hide 0.2 to
  // 0.1, lo 0.45 to 0.75) and how much a defender trusts them is her Reading against the hitter's disguise (her Hitting and
  // head, and the Magician), over KR_TELL.w points: level with the hitter, half; 20 points better, all of it.
  var KR_TELL = { q: 0.97, hide: 0.1, lo: 0.75, see0: 30, see1: 80, w: 40, mid: 0.85 };
  // Eli, Dec 14 (2D, only when the hitter switches): the late second move's head start, seconds, for a defender who sees
  // through the hitter fully (krTellSee 1); level with her, half of it.
  var KR_LATE = { t: 0.3 };
  // Eli, Dec 14 (5B): blockers show their move a beat earlier: how much more often a hitter sees it, and the most she can
  // Eli, Dec 15: "split second adjustments are already made far too much": a player with years on the sand can hardly
  // see a block and change her shot at the last moment. k: how much of that seeing is left, for everyone (pro hitters
  // switched 1 ball in 3 before; with k 0.25 and the rarer partner call, about 1 in 7; college 1 in 11).
  var KR_SEEB = { early: 0.12, hi: 0.6, k: 0.25 };
  var KR_TAP = { line: 'line', highline: 'line', cross: 'cross', cut: 'cross', middle: 'mid', poke: 'mid', roll: 'mid' };
  function krTellQ(h, plan) { return clamp(KR_TELL.q - KR_TELL.hide * clamp(((h.hit || 50) + aiIQ(h, plan)) / 2 - 40, 0, 50) / 50 - 0.1 * Math.min(1.2, spk(h, 'magician')), KR_TELL.lo, 0.97); }
  function krTellDraw(R, dir, swing, h, plan) {
    var q = krTellQ(h, plan), ap = KR_TAP[dir] || 'mid', arm = swing ? 'hard' : 'soft', r1 = R(), r2 = R();
    if (r1 >= q) ap = ['line', 'cross', 'mid'].filter(function (x) { return x !== ap; })[r1 - q < (1 - q) / 2 ? 0 : 1];
    if (r2 >= q) arm = arm === 'hard' ? 'soft' : 'hard';
    return { ap: ap, arm: arm, q: Math.round(q * 100) / 100 };
  }
  function krTellSee(p, h, plan) { return h ? clamp(KR_TELL.mid + ((p._rd || 50) - ((h.hit || 50) + aiIQ(h, plan)) / 2 - 10 * Math.min(1.2, spk(h, 'magician'))) / KR_TELL.w, 0, 1) : clamp(((p._rd || 50) - KR_TELL.see0) / (KR_TELL.see1 - KR_TELL.see0), 0, 1); }
  function krTellRead(mix, tell, nt) {
    if (!tell || !mix) return mix;
    var q3 = 1 / 3 + (tell.q - 1 / 3) * nt, q2 = 0.5 + (tell.q - 0.5) * nt, o = {}, tot = 0;
    Object.keys(mix).forEach(function (t) { o[t] = mix[t] * ((KR_TAP[t] || 'mid') === tell.ap ? q3 : (1 - q3) / 2) * ((SWINGS.indexOf(t) >= 0 ? 'hard' : 'soft') === tell.arm ? q2 : 1 - q2); tot += o[t]; });
    Object.keys(o).forEach(function (t) { o[t] = tot ? Math.round(o[t] / tot * 100) / 100 : 0; });
    return o;
  }
  // "Call it" (Eli, Dec 11, choice 9B), for every defender on the volleyball IQ engine: a defender who acts on her read
  // and rates one shot at KR_CALL.min or more calls it. Called right, her morale rises by KR_CALL.up; called wrong, it
  // drops by KR_CALL.down. Nothing else changes: the stakes are her head for the next rallies. Lily in a key rally may
  // call the shot herself or leave it to her own instinct (this same rule); a called read that comes true counts twice
  // for her Reading XP (krReads, src/22).
  var KR_CALL = { min: 0.4, up: 0.08, down: 0.05 };
  function krCallAI(mix) { var top = null; Object.keys(mix || {}).forEach(function (t) { if (top == null || mix[t] > mix[top]) top = t; }); return top != null && mix[top] >= KR_CALL.min ? top : null; }
  var KR_FOCUS = { see: 0.6, adj: 0.1 };   // What if on her attack (Eli, Dec 10, 12C): her read's noise times see; her chance to see the block move plus adj
  // Eli, Dec 16 (5A): the abilities she can press in a key rally's menu, when her ability is on Manual: the first of ks she has
  function krPressK(p, ks) { if (!p || p._spm !== 'manual' || !p.spec) return null; for (var i = 0; i < ks.length; i++) if (p.spec[ks[i]] && SPEC[ks[i]] && KR_PRESS.k.indexOf(ks[i]) >= 0) return ks[i]; return null; }
  var KR_LOCK = { per: 3, max: 4, cap: 36 };   // Target Lock: pressure on the passer's pass per stack, at most max stacks and cap in all (cap only reached when pressed). Eli, Dec 16 (7C): stronger waits for the weekly re-tune (4.5 tipped the world formula check)
  function krAsk(m, kind, ev, info, done) {
    m.n = (m.n || 0) + 1;
    SPM.ball = null;   // a press lasts one ball: her next touch ends it
    // Eli, Dec 10 (choice 7): a touch she leaves to herself (plan.krAuto: her receive spot and her set by default) is
    // played exactly as an automatic rally plays it. It is no decision: nothing is asked and nothing joins her picks.
    if (m.auto && m.auto[kind]) { var ai0 = info.ai || {}; return done({ tech: ai0.tech, aim: info.aimOk ? ai0.aim || null : undefined, spot: ai0.spot || null, seam: info.seamOk ? null : undefined, callIt: info.callOk ? null : undefined, hes: info.hesOk ? !!ai0.hes : undefined, focus: info.focusOk ? false : undefined, alt: info.altOk ? null : undefined }); }
    var R = srng(hashN('krsee:' + m.seed + ':' + m.n)), d = { kr: true, kind: kind, touch: kind, ev: ev, n: m.n, player: info.player, opponent: info.opponent || null,
      options: info.options || [], aims: info.aims || null, area: info.area || null, seam: !!info.seamOk, hes: !!info.hesOk, alt: !!info.altOk, now: info.now || null, info: info.facts || {}, _ai: info.ai };
    d.see = info.see ? info.see(R) : null;   // drawn once, here, and then fixed
    // Eli, Dec 10 (12C): What if is her taking a longer look. Her read is drawn again from the same noise, a good part
    // of it gone (KR_FOCUS.see): the same read, sharper, never a second guess to average with the first.
    d.focus = info.focusOk && info.see ? function () { if (!d.focused) { d.focused = true; d.see = info.see(srng(hashN('krsee:' + m.seed + ':' + d.n)), KR_FOCUS.see); } return d.see; } : null;
    d.cover = info.cover || null;
    d.own = info.own || null;
    d.odds = info.odds || null;   // Eli, Dec 14 (3B): her odds on each ball (atkOdds in src/16), never anything she can't see   // 4B: her own numbers for a pick (never anything about their answer)
    d.open = info.open || null;
    d.callOk = info.callOk || null;   // 9B: the shots she may call
    d.press = info.press || null; d.pressOn = info.pressOn || null; d.lock = info.lock || null;   // 6B, 7C
    d.resume = function (choice) {
      var ch = choice && typeof choice === 'object' ? choice : {}, ai = info.ai || {}, ok = {};
      if (info.press && ch.press) { SPM.ball = { k: info.press, p: info.player }; ok.press = true; }   // Eli, Dec 16 (6B): pressed, for this ball
      ok.tech = d.options.some(function (o) { return o.id === ch.tech; }) ? ch.tech : ai.tech;
      if (info.aimOk) ok.aim = ch.aim != null && info.aimOk(ch.aim) ? info.aimOk(ch.aim) : ai.aim || null;
      ok.spot = d.area && ch.spot ? krClamp(d.area, ch.spot) : ai.spot || null;
      if (info.seamOk) ok.seam = ch.seam === 'mine' || ch.seam === 'yours' ? ch.seam : null;   // K4b (choice 7A): who takes a seam ball, called before the attack
      if (info.callOk) ok.callIt = ch.callIt === 'no' || info.callOk.indexOf(ch.callIt) >= 0 ? ch.callIt : null;   // Eli, Dec 11 (9B): she calls their shot (null: as she would on her own, krCallAI; 'no': no call)
      if (info.hesOk) ok.hes = typeof ch.hes === 'boolean' ? ch.hes : !!ai.hes;   // K4b (choices 4A, 5A): hold the swing a beat
      if (info.focusOk) ok.focus = !!ch.focus;   // 12C: she used What if on this decision
      if (info.altOk) ok.alt = ch.alt === 'stay' || d.options.some(function (o) { return o.id === ch.alt; }) ? ch.alt : null;   // Eli, Dec 10 (8B): her backup if she sees the block move (null: her own call)
      m.log.push({ kind: kind, n: d.n, choice: ok, raw: JSON.parse(JSON.stringify(ch)), same: JSON.stringify(ok) === JSON.stringify({ tech: ai.tech, aim: info.aimOk ? ai.aim || null : undefined, spot: ai.spot || null, seam: info.seamOk ? null : undefined, callIt: info.callOk ? null : undefined, hes: info.hesOk ? !!ai.hes : undefined, focus: info.focusOk ? false : undefined, alt: info.altOk ? null : undefined }) });
      return done(ok);
    };
    return { decision: d };
  }
  // Where each shot can be aimed (the defending team's frame): around the shot's usual spot, inside the court.
  // The ball lands where she aimed in the timeline, and (Eli, Dec 11, 4C) the aim counts: see KR_AIM below.
  var KR_AIM_R = { cross: 1.4, line: 1.2, middle: 1.3, cut: 0.8, poke: 0.9, roll: 1.5, highline: 1.1 };
  function krAimArea(dcs, hy, t) { var c = spLoc(dcs, spShotPt(dcs, hy, t)); return { u: clamp(c.u, 0.6, 7.6), v: clamp(c.v, -3.6, 3.6), r: KR_AIM_R[t] || 1.2 }; }
  function krAimClamp(A, a) {
    if (!A || !a) return null;
    var du = a.u - A.u, dv = a.v - A.v, d = Math.sqrt(du * du + dv * dv), k = d > A.r ? A.r / d : 1;
    return { u: Math.round(clamp(A.u + du * k, 0.4, 7.7) * 100) / 100, v: Math.round(clamp(A.v + dv * k, -3.7, 3.7) * 100) / 100 };
  }
  // Aim matters (Eli, Dec 11, choice 4C), for every hitter on the volleyball IQ engine. Two things follow the aimed point,
  // and at the area's centre (the shot's usual spot) both are exactly what they were:
  // - her error chance: times exp(KR_AIM.err per metre closer to the nearest line or the net than the usual spot),
  //   within KR_AIM.lo to KR_AIM.hi. Painting the line is riskier; pulling the ball into the court is safer.
  // - the dig: the defenders' time to the ball is worked out to the aimed point (spDigWho takes sp.aim), so a ball aimed
  //   away from the digger is harder to reach and one aimed at her is easier.
  // A hitter who isn't given an aim picks her own (krAimAI, no dice): away from the defender she can see, as far as
  // her volleyball IQ carries (KR_AIM.ai of the area's radius at full IQ), never closer to a line than KR_AIM.safe
  // unless the usual spot already is. Lily's own choice with no aim is that same aim, so copying the AI is the AI's match.
  var KR_AIM = { err: 0.45, lo: 0.6, hi: 2.5, ai: 0.6, safe: 0.6 };
  function krAimM(p) { return Math.min(p.u, 8 - p.u, 4 - Math.abs(p.v)); }
  function krAimErr(A, a) { return A && a ? clamp(Math.exp((krAimM(A) - krAimM(a)) * KR_AIM.err), KR_AIM.lo, KR_AIM.hi) : 1; }
  function krAimAI(A, g, w) {
    var du = A.u - g.u, dv = A.v - g.v, d = Math.sqrt(du * du + dv * dv), k = A.r * KR_AIM.ai * clamp(w, 0, 1), need = Math.min(krAimM(A), KR_AIM.safe), a = null;
    if (d < 0.3 || k < 0.05) return null;
    for (var j = 0; j < 6 && k >= 0.05; j++, k *= 0.6) { a = krAimClamp(A, { u: A.u + du / d * k, v: A.v + dv / d * k }); if (krAimM(a) >= need - 1e-9) return a; }
    return null;
  }
  // One match in which the career character (us[ci]) plays the rallies `on(k)` says (k = rally number) as key rallies.
  // driver.decision() is the pending decision, driver.commit(decision, choice) answers it once, driver.next() plays on.
  function krMatch(us, them, fmt, plan, len, seed, from, ci, on) {
    var kr = { kr: true, i: ci, on: on || function () { return true; }, log: [], auto: (plan && plan.krAuto) || null };
    var ctx = matchCtx(seed == null ? newSeed() : seed), pl = Object.assign({}, plan, { spatial: true });
    var driver = ctx.run(function () { return matchDriver(us, them, fmt, pl, len, from, kr); }), next = driver.next;
    driver.seed = driver.M.seed = ctx.seed; driver.kr = kr;
    driver.next = function (choice) { return ctx.run(function () { return next(choice); }); };
    driver.decision = function () {
      var p = driver.pending(); if (!p || !p.kr) return null;
      // her odds read the match's own state (morale, pressure, weather): worked out inside the match, never with its dice
      if (p.odds && !p._oddsIn) { var f = p.odds; p._oddsIn = true; p.odds = function () { var A = arguments, r0 = ctx.random; ctx.random = function () { throw new Error('odds drew a die'); }; try { return ctx.run(function () { return f.apply(null, A); }); } finally { ctx.random = r0; } }; }
      return p;
    };
    driver.commit = function (d, choice) { if (!d || driver.pending() !== d) return false; driver.next(choice); return true; };
    driver.dice = function (R) { ctx.random = R; };   // Key Rallies K5: a prediction's copy switches to dice of its own at the decision
    return driver;
  }
  // A key rally at rally k of a match being watched: its dice (derived from the match's seed, so the same rally gives the
  // same key rally every time) and where it starts from (the state after rally k-1, keeping a timeout of ours already
  // called before it). The one place this is worked out: the live key rally (src/22) and a saved match replayed (src/30c).
  function krFrom(M, k) {
    return { seed: k ? resimSeed(M, k, 'kr') : M.seed, from: k ? { r: M.rallies[k - 1], rallies: M.rallies.slice(0, k), forceTO: !!(M.rallies[k] && M.rallies[k].to === 0) } : null };
  }
  // Plays a decided key rally again from her picks as she gave them (driver.kr.log's raw choices, in order; a missing one is
  // a Hand back) and the rest of the match on its own. The same picks give the same match (tests/match-resume.js).
  function krReplay(M, k, fmt, plan, len, ci, picks) {
    var f = krFrom(M, k), drv = krMatch(M.us, M.them, fmt, plan, len, f.seed, f.from, ci, function (n) { return n === k; }), i = 0, g = 0, d;
    drv.next();
    while (!drv.M.res && g++ < 20000) { d = drv.decision(); if (d && drv.M.rallies.length === k) drv.commit(d, (picks || [])[i++] || {}); else drv.next(); }
    return drv;
  }
  // Key Rallies K5 (Eli, Dec 7; rebuilt Dec 8): "what if". A prediction plays copies of the rally: the match's dice
  // up to the decision she is looking at (her committed choices replayed, so the copy stands exactly where she stands),
  // then dice of its own, seeded only from what she can see (the decision, her read, her what-if), never from the match.
  // What she can't see and the engine already drew (the hitter's shot at a defend decision, a fake at an adjust) is drawn
  // again from her read, and the opponents' next choice (their block call, their serve) comes from her read too, unless the
  // what-if sets it (opt.force: the ghost sets her read's likeliest answer, krLikely). Copies stop when the point ends or
  // her next decision comes up (opt.full: they play to the end of the point, her later decisions as she'd play them herself).
  // The real match, its dice and its player objects are never touched: the copies use their own players.
  // src: the key rally as it started ({ us, them, fmt, plan, len, seed, from, k, ci }, players as krSnap took them).
  // log: her committed choices so far (driver.kr.log). Returns { runs: [{ end: 'won'|'lost'|'on', ev, r, d }], ok }.
  function krSnap(ps) { return JSON.parse(JSON.stringify(ps, function (k, v) { return k === '_lock' ? undefined : v; })); }
  function krPredPick(m, key, ok) {
    var P = m && m.pred; if (!P || P.used[key]) return null;
    P.used[key] = 1;
    var f = P.force && P.force[key];
    if (f != null && (!ok || ok.indexOf(f) >= 0)) return f;
    var mix = P.see && P.see[key]; if (!mix) return null;
    var ks = Object.keys(mix).filter(function (k) { return mix[k] > 0 && (!ok || ok.indexOf(k) >= 0); });
    return ks.length ? ks[pick(ks, function (k) { return mix[k]; })] : null;
  }
  function krPredict(src, log, d, choice, opt) {
    opt = opt || {};
    var N = opt.n || 24, at = d.n, runs = [], ok = true, prior = log.slice(0, at - 1).map(function (x) { return x.raw || x.choice; });   // as she gave them, so the replay checks them the same way
    var see = d.kind === 'adjust' || d.kind === 'call' ? { fake: { seen: 1 } } : d.see || {};
    var key = JSON.stringify({ k: src.k, kind: d.kind, n: at, prior: prior, see: d.see || null, c: choice || {}, f: opt.force || null });
    for (var i = 0; i < N; i++) {
      var from = src.from ? { r: src.from.r, rallies: src.from.rallies.slice(), forceTO: src.from.forceTO } : null;
      var drv = krMatch(krSnap(src.us), krSnap(src.them), src.fmt, JSON.parse(JSON.stringify(src.plan)), src.len, src.seed, from, src.ci, function (n) { return n === src.k; });
      var k0 = src.k, ev0 = 0, run = null, guard = 0, q;
      drv.next();
      while (!run && guard++ < 400) {
        if (drv.M.rallies.length > k0) { var r = drv.M.rallies[k0]; run = { end: r.win === 0 ? 'won' : 'lost', ev: r.ev.slice(ev0), r: r }; break; }
        if (drv.M.res) break;
        q = drv.decision();
        if (!q) { drv.next(); continue; }
        if (q.n < at) { drv.commit(q, prior[q.n - 1]); continue; }
        if (q.n === at) {
          if (q.kind !== d.kind) { ok = false; break; }   // the copy must stand where she stands
          ev0 = q.ev.length;
          if (!opt.exact) { drv.kr.pred = { see: see, force: opt.force || null, used: {} }; drv.dice(srng(hashN('krpred:' + key + ':' + i))); }
          drv.commit(q, choice || {});
          continue;
        }
        if (q.kind === 'adjust' && d.kind === 'attack' && !opt.exact) { drv.commit(q, { tech: (choice || {}).tech, aim: (choice || {}).aim }); continue; }   // her shot stays as she planned it
        if (opt.full) { drv.commit(q, {}); continue; }   // to the end of the point: her later decisions as she would play them herself
        run = { end: 'on', ev: q.ev.slice(ev0), d: q };
      }
      if (!run) { ok = false; break; }
      runs.push(run);
    }
    return { runs: runs, ok: ok };
  }
  // Key Rallies (Eli, Dec 8, choice 3A): the single most likely way her pick plays out, as she pictures it. Their answer is
  // the one her read rates likeliest (their shot when she defends, their block call when she attacks, their serve when she
  // receives); the copies play to the end of the point, and the most common run of touches is the one returned.
  // Her read only: nothing the real rally has drawn is used. Returns { run, top: { key, id } | null, n, ok }.
  // Eli, Dec 10 (3B): her read of the shot that will come. Her read of the hitter's habits, and on the share of balls
  // where this hitter sees the block in time (see.adj), the shot that call c with her at spot leaves most open (d.open).
  function krShotRead(d, c, spot) {
    var s = d.see || {}; if (!s.shots) return null;
    var a = d.open && s.adj ? s.adj : 0, op = a ? d.open(c || (d.info && d.info.call), spot || null) : {}, o = {};
    Object.keys(s.shots).forEach(function (t) { o[t] = Math.round(((1 - a) * s.shots[t] + a * (op[t] || 0)) * 100) / 100; });
    return o;
  }
  function krTopRead(d, ch) {
    var s = d.see || {}, key = d.kind === 'defend' ? 'shots' : d.kind === 'attack' ? 'calls' : d.kind === 'receive' ? 'types' : null, mix = key && s[key];
    if (mix && key === 'shots') mix = krShotRead(d, ch && ch.tech, ch && ch.spot);
    if (!mix) return null;
    var best = null; Object.keys(mix).forEach(function (k) { if (mix[k] > 0 && (best == null || mix[k] > mix[best])) best = k; });
    return best == null ? null : { key: key, id: best };
  }
  function krLikely(src, log, d, choice, opt) {
    opt = opt || {};
    var top = krTopRead(d, choice), f = null; if (top) { f = {}; f[top.key] = top.id; }
    var res = krPredict(src, log, d, choice, { n: opt.n || 24, force: f, full: true }), G = {}, best = null;
    res.runs.forEach(function (run) {
      var sig = run.end + '|' + run.ev.map(function (e) { return e.a + e.s + (e.i != null ? e.i : ''); }).join(',');
      G[sig] = G[sig] || { n: 0, run: run }; G[sig].n++;
      if (!best || G[sig].n > best.n) best = G[sig];
    });
    return { run: best ? best.run : null, top: top, n: res.runs.length, ok: res.ok && !!best };
  }
