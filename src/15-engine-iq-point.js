  /* ---------- Key Rallies K4: volleyball IQ (plan.iq, with the spatial model; off by default) ---------- */
  // Each player's head for the game, from Mental, Reading and (for youth) age. It sets how often she acts on what she reads
  // of the other side instead of her habits (the classic rules), and how fast what she has seen this match sharpens her
  // read. Reads go through the same perception as the career character's (krSigma, krBlur), and only use what a player
  // on court could know: tendencies, this match's memory and her own team's call. Smarter choices pay off through the
  // usual tables and spatial hooks; no odds are added.
  var IQ = { lo: 25, span: 60, k0: 3, k1: 12, tau: 0.03, tauH: 0.06, tgt: [0.35, 0.45], pass: 25, near: 1, step: 0.5, def: 0.5 };
  function iqOn(plan) { return !!(plan && plan.iq && plan.spatial); }
  // each part can be switched off on its own for measurement (plan.iqOff: tgt, recv, call, tilt, adj, def, mem)
  function iqPart(plan, k) { return iqOn(plan) && !(plan.iqOff && plan.iqOff[k]); }
  function aiIQ(p, plan) { return clamp(0.5 * (p.mental != null ? p.mental : 50) + 0.5 * (p._rd != null ? p._rd : p.def != null ? p.def : 50) + Math.min(0, ((plan && plan.age) || 18) - 18) * 1.5, 5, 95); }
  function iqW(p, plan) { return clamp((aiIQ(p, plan) - IQ.lo) / IQ.span, 0, 1); }
  // Key Rallies K4b (Eli, Dec 7, choice 6A): seam balls, between the two partners. The right one takes it, both go, or
  // neither does. A clean call comes from chemistry (the career team's; other teams count as settled, 40), both players'
  // volleyball IQ and Mental, and pressure. SEAM.gap: how close (seconds to spare) two defenders must be for a dig to be a seam ball.
  // Key Rallies K4b (Eli, Dec 7, choice 8B; realism gap 2, option B): real pro attacks end more rallies than the engine's did,
  // with fewer stuff blocks and digs (docs/realism.md 4b). On the volleyball IQ engine only: a defender's skill above
  // GAP2.dig0 adds less to her dig (GAP2.dig of each point is taken back), and a blocker's stuffs shrink toward GAP2.blk
  // as her Block rises from GAP2.blk0 to GAP2.blk0 + 20. Youth numbers have no reference (gap 4), so they barely move.
  // Weekly re-tune (Dec 9): dig 0.2 -> 0.22 and dig0 55 -> 45, giving back the pro kill rate that graded digs took.
  var KR_HAB = { k: 0.8 };   // 1C: how much harder a hitter with no volleyball IQ leans on her favourites (0 = everyone mixes alike)
  var GAP2 = { dig: 0.22, dig0: 45, blk: 0.8, blk0: 45 };
  function realDig(plan, raw) { return iqOn(plan) ? GAP2.dig * Math.max(0, raw - GAP2.dig0) : 0; }
  function realBlk(plan, bs) { return iqOn(plan) ? 1 - (1 - GAP2.blk) * clamp((bs - GAP2.blk0) / 20, 0, 1) : 1; }
  var SEAM = { gap: 0.15, reach: -0.4, base: 0.84, both: 10, none: 35 };
  function seamP(ps, s, plan) {
    var ch = s === 0 && plan && plan.chem != null ? plan.chem : 40, iq = (aiIQ(ps[0], plan) + aiIQ(ps[1], plan)) / 2, mt = ((ps[0].mental || 50) + (ps[1].mental || 50)) / 2;
    return clamp(SEAM.base + (ch - 40) / 400 + (iq - 50) / 300 + (mt - 50) / 400 - (PRESS && PRESS.on ? 0.04 : 0), 0.6, 0.97);
  }
  // this match's memory (S.mem, handed to the rally as plan._mem): what each player has done so far
  function iqSeen(plan, kind, s, i) { var m = plan && !(plan.iqOff && plan.iqOff.mem) && plan._mem; return (m && m[kind] && m[kind][s + ':' + i]) || null; }
  function iqMemAdd(mem, ev) {
    var add = function (kind, s, i, k, n) { var b = mem[kind] = mem[kind] || {}, o = b[s + ':' + i] = b[s + ':' + i] || {}; o[k] = (o[k] || 0) + (n == null ? 1 : n); };
    ev.forEach(function (e, j) {
      if (e.a === 'serve') {
        if (e.zone) add('zone', e.s, e.i, e.zone);
        var nx = ev[j + 1], q = !nx ? null : nx.a === 'pass' ? nx.q : nx.a === 'ace' || nx.a === 'shank' ? -1 : null;
        if (q != null && e.ts != null) { add('pass', e.ts, e.ti, 'n'); add('pass', e.ts, e.ti, 'sum', q); }
      } else if (e.a === 'attack' && e.dir) {
        add('shot', e.s, e.i, e.dir);
        if (e.call && e.bi != null && !e.over) add('call', 1 - e.s, e.bi, e.call);
      }
    });
  }
  // a tendency as she reads it: her blurred read, pulled toward what she has seen this match (faster for smart players)
  function iqMix(read, seen, w) {
    var P = krNorm(read); if (!seen) return P;
    var n = 0, o = {}, k0 = IQ.k0 + IQ.k1 * (1 - w);
    Object.keys(P).forEach(function (k) { n += seen[k] || 0; });
    Object.keys(P).forEach(function (k) { o[k] = (P[k] * k0 + (seen[k] || 0)) / (k0 + n); });
    return o;
  }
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
  // a choice among options by value (higher is better), softened by tau so it stays a mix, drawn with one die
  function iqPick(vals, tau, R) {
    var ks = Object.keys(vals), mx = -1e9, tot = 0, w = {};
    ks.forEach(function (k) { mx = Math.max(mx, vals[k]); });
    ks.forEach(function (k) { w[k] = Math.exp((vals[k] - mx) / tau); tot += w[k]; });
    var r = R() * tot;
    for (var j = 0; j < ks.length; j++) { r -= w[ks[j]]; if (r <= 0) return ks[j]; }
    return ks[ks.length - 1];
  }
  // a spot near her usual one (team frame) that pays best against what she expects; her usual spot unless one is better
  function iqSpot(base, gainAt) {
    var best = { u: base.u, v: base.v }, bv = 0;
    for (var du = -IQ.near; du <= IQ.near + 1e-9; du += IQ.step) for (var dv = -IQ.near; dv <= IQ.near + 1e-9; dv += IQ.step) {
      if (!du && !dv || du * du + dv * dv > IQ.near * IQ.near + 1e-9) continue;
      var c = { u: base.u + du, v: base.v + dv }, g = gainAt(c);
      if (g > bv + 1e-9) { bv = g; best = c; }
    }
    return { u: Math.round(best.u * 100) / 100, v: Math.round(best.v * 100) / 100, gain: bv };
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
  var KR_FOCUS = { see: 0.6, adj: 0.1 };   // What if on her attack (Eli, Dec 10, 12C): her read's noise times see; her chance to see the block move plus adj
  function krAsk(m, kind, ev, info, done) {
    m.n = (m.n || 0) + 1;
    // Eli, Dec 10 (choice 7): a touch she leaves to herself (plan.krAuto: her receive spot and her set by default) is
    // played exactly as an automatic rally plays it. It is no decision: nothing is asked and nothing joins her picks.
    if (m.auto && m.auto[kind]) { var ai0 = info.ai || {}; return done({ tech: ai0.tech, aim: info.aimOk ? ai0.aim || null : undefined, spot: ai0.spot || null, seam: info.seamOk ? null : undefined, hes: info.hesOk ? !!ai0.hes : undefined, focus: info.focusOk ? false : undefined, alt: info.altOk ? null : undefined }); }
    var R = srng(hashN('krsee:' + m.seed + ':' + m.n)), d = { kr: true, kind: kind, touch: kind, ev: ev, n: m.n, player: info.player, opponent: info.opponent || null,
      options: info.options || [], aims: info.aims || null, area: info.area || null, seam: !!info.seamOk, hes: !!info.hesOk, alt: !!info.altOk, now: info.now || null, info: info.facts || {}, _ai: info.ai };
    d.see = info.see ? info.see(R) : null;   // drawn once, here, and then fixed
    // Eli, Dec 10 (12C): What if is her taking a longer look. Her read is drawn again from the same noise, a good part
    // of it gone (KR_FOCUS.see): the same read, sharper, never a second guess to average with the first.
    d.focus = info.focusOk && info.see ? function () { if (!d.focused) { d.focused = true; d.see = info.see(srng(hashN('krsee:' + m.seed + ':' + d.n)), KR_FOCUS.see); } return d.see; } : null;
    d.cover = info.cover || null;
    d.open = info.open || null;
    d.resume = function (choice) {
      var ch = choice && typeof choice === 'object' ? choice : {}, ai = info.ai || {}, ok = {};
      ok.tech = d.options.some(function (o) { return o.id === ch.tech; }) ? ch.tech : ai.tech;
      if (info.aimOk) ok.aim = ch.aim != null && info.aimOk(ch.aim) ? info.aimOk(ch.aim) : ai.aim || null;
      ok.spot = d.area && ch.spot ? krClamp(d.area, ch.spot) : ai.spot || null;
      if (info.seamOk) ok.seam = ch.seam === 'mine' || ch.seam === 'yours' ? ch.seam : null;   // K4b (choice 7A): who takes a seam ball, called before the attack
      if (info.hesOk) ok.hes = typeof ch.hes === 'boolean' ? ch.hes : !!ai.hes;   // K4b (choices 4A, 5A): hold the swing a beat
      if (info.focusOk) ok.focus = !!ch.focus;   // 12C: she used What if on this decision
      if (info.altOk) ok.alt = ch.alt === 'stay' || d.options.some(function (o) { return o.id === ch.alt; }) ? ch.alt : null;   // Eli, Dec 10 (8B): her backup if she sees the block move (null: her own call)
      m.log.push({ kind: kind, n: d.n, choice: ok, raw: JSON.parse(JSON.stringify(ch)), same: JSON.stringify(ok) === JSON.stringify({ tech: ai.tech, aim: info.aimOk ? ai.aim || null : undefined, spot: ai.spot || null, seam: info.seamOk ? null : undefined, hes: info.hesOk ? !!ai.hes : undefined, focus: info.focusOk ? false : undefined, alt: info.altOk ? null : undefined }) });
      return done(ok);
    };
    return { decision: d };
  }
  // Where each shot can be aimed (the defending team's frame): around the shot's usual spot, inside the court.
  // Within the area the odds don't change yet (K2); the ball lands where she aimed in the timeline.
  var KR_AIM_R = { cross: 1.4, line: 1.2, middle: 1.3, cut: 0.8, poke: 0.9, roll: 1.5, highline: 1.1 };
  function krAimArea(dcs, hy, t) { var c = spLoc(dcs, spShotPt(dcs, hy, t)); return { u: clamp(c.u, 0.6, 7.6), v: clamp(c.v, -3.6, 3.6), r: KR_AIM_R[t] || 1.2 }; }
  function krAimClamp(A, a) {
    if (!A || !a) return null;
    var du = a.u - A.u, dv = a.v - A.v, d = Math.sqrt(du * du + dv * dv), k = d > A.r ? A.r / d : 1;
    return { u: Math.round(clamp(A.u + du * k, 0.4, 7.7) * 100) / 100, v: Math.round(clamp(A.v + dv * k, -3.7, 3.7) * 100) / 100 };
  }
  // the block-call mix chooseCall draws from (no dice): for what a hitter can read off the blocker
  function callMix(mode, hitter, blocker, sq) {
    var okC = function (c) { return abM(blocker, CALLAB[c]) > 0; }, ok = CALLS.filter(okC), AK = hitter._atk || hitter.atk || DEF_ATK;
    var w = { line: 2.2, angle: 2.6, fake3: 0.35, fake4: 0.35, pull: 0.3 };
    if (AK.fav === 'cross') w.angle += 2; else if (AK.fav === 'line' || AK.fav === 'highline') w.line += 2;
    if (AK.style === 'placement') w.pull += 0.8;
    if (sq === 'off') w.pull += 1.8; else if (sq === 'tight') { w.line += 0.6; w.angle += 0.6; }
    if (blocker.block < 40) w.pull += 0.8;
    var savvy = clamp((blocker.block + blocker.mental) / 2 - 45, 0, 40) / 20; w.fake3 *= 1 + savvy; w.fake4 *= 1 + savvy;
    var base = {}; ok.forEach(function (c) { base[c] = w[c] * (0.5 + 0.5 * abM(blocker, CALLAB[c])); }); base = krNorm(base);
    var modes = Array.isArray(mode) ? mode : [mode], out = {};
    ok.forEach(function (c) { out[c] = 0; });
    modes.forEach(function (md, k) {
      var sh = Array.isArray(mode) ? priShare(modes.length, k) : 1, fixed = md && md !== 'read' && okC(md);
      ok.forEach(function (c) { out[c] += sh * ((fixed ? 0.15 : 1) * base[c] + (fixed && c === md ? 0.85 : 0)); });
    });
    return out;
  }
  // One match in which the career character (us[ci]) plays the rallies `on(k)` says (k = rally number) as key rallies.
  // driver.decision() is the pending decision, driver.commit(decision, choice) answers it once, driver.next() plays on.
  function krMatch(us, them, fmt, plan, len, seed, from, ci, on) {
    var kr = { kr: true, i: ci, on: on || function () { return true; }, log: [], auto: (plan && plan.krAuto) || null };
    var ctx = matchCtx(seed == null ? newSeed() : seed), pl = Object.assign({}, plan, { spatial: true });
    var driver = ctx.run(function () { return matchDriver(us, them, fmt, pl, len, from, kr); }), next = driver.next;
    driver.seed = driver.M.seed = ctx.seed; driver.kr = kr;
    driver.next = function (choice) { return ctx.run(function () { return next(choice); }); };
    driver.decision = function () { var p = driver.pending(); return p && p.kr ? p : null; };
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
    var see = d.kind === 'adjust' ? { fake: { seen: 1 } } : d.see || {};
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

  function rally(T, sv, rotIdx, fmt, plan, streak, line, manual) {
    var A = T[sv], B = T[1 - sv], ev = [], text = '';
    if (plan.spatial && fmt === 2) ev.sp = { at: krOn(manual) ? Object.assign({}, plan.spAt || {}) : plan.spAt || null, plan: plan };   // Key Rallies K1: positions that differ from the AI's spots change the odds (a key rally keeps its own)
    var si = rotIdx % A.ps.length, server = A.ps[si];
    var nm = function (p) { return p.name || 'Bare'; };
    var SR = server._sr || server.sr || DEF_SR, OPX = plan.opp || {}, mode = sv === 0 ? plan.serve : (OPX.serve || 'normal'), stype;
    var spri = SR.pri && SR.pri.length ? SR.pri.filter(function (t) { return SR.can.indexOf(t) >= 0; }) : [];
    // placement weights: at the body, deep corner, short, the seam between the two passers, or down the sideline
    function serveZW(st) {
      var ZW = { body: 4, deep: 2, short: 1.1, seam: 1.3, line: 1 };
      if (mode === 'tough') { ZW.deep += 1.5; ZW.seam += 1; ZW.line += 0.8; ZW.body = 2; } else if (mode === 'safe') { ZW.body += 4; ZW.short = 0.4; ZW.line = 0.3; }
      if (st === 'basic') { ZW.short = 0.5; ZW.line = 0.4; } if (st === 'topspin') ZW.short = 0.3;
      if (st === 'sky') ZW = { body: 3, deep: 0.5, short: 0.01, seam: 2, line: 0.01 };
      if (B.ps.length !== 2) ZW.seam = 0.4;
      var zm0 = abM(server, 'zone'); ZW.seam *= 0.35 + 0.65 * zm0; ZW.line *= 0.25 + 0.75 * zm0; ZW.deep *= 0.6 + 0.4 * zm0;   // without zone serving, placement is mostly luck
      return ZW;
    }
    // where the server aims at receiver ri: her usual placement, leaning toward the sand the receiver leaves open (Eli, Dec 8, choice 2C)
    function aimZW(st, ri, wside) {
      var ZW = serveZW(st); if (!ev.sp || !ev.sp.at || !ev.sp.at['r' + (1 - sv) + ri]) return ZW;
      var zk = Object.keys(ZW), gw = spGapW(ev.sp, T, 1 - sv, ri, zk, st, wside, abM(server, 'zone'));
      zk.forEach(function (z) { ZW[z] *= gw[z]; });
      return ZW;
    }
    // the server's serve types, as a mix (her tendencies: what the receivers read)
    // 6C (Eli, Dec 9): a serve that isn't reliable yet (under 75%) is tried early and when ahead; tight and late, or chasing by 3+, the server goes back to her steadiest one
    function serveSafe(st) {
      if (st === 'basic' || abM(server, st) >= 0.75) return st;
      var d = PRESS.sc ? PRESS.sc[sv] - PRESS.sc[1 - sv] : 0; if (!PRESS.on && d > -3) return st;
      var safe = SR.can.filter(function (t) { return t === 'basic' || abM(server, t) >= 0.75; });   // can runs from simplest to hardest: take the hardest steady one
      return safe.length ? safe[safe.length - 1] : st;
    }
    function serveTypes() {
      var ty = {}, n = SR.can.length;
      if (spri.length) { SR.can.forEach(function (t) { ty[t] = 0.1 / n; }); spri.forEach(function (t, k) { ty[t] += 0.9 * priShare(spri.length, k); }); }
      else if (mode === 'tough') ty[SR.can[n - 1]] = 1;
      else if (mode === 'safe') ty[SR.can[0]] = 1;
      else { SR.can.forEach(function (t) { ty[t] = 0.15 / n; }); ty[SR.pref] = (ty[SR.pref] || 0) + 0.85; }
      return ty;
    }
    // Key Rallies K4 (plan.iq): each receiver who acts on her read shades toward the serves she expects, within a metre of
    // her usual spot. A spot the career character chose (key rally) or a test set stays.
    function iqRecvShade() {
      if (!iqPart(plan, 'recv') || !ev.sp || B.ps.length !== 2) return;
      var cs = B.cs, rs = 1 - sv;
      B.ps.forEach(function (rp2, i) {
        var wR = iqW(rp2, plan); if (rnd() >= wR) return;
        var sg = krSigma(rp2._rd || 50, 0), tb = krBlur(rnd, serveTypes(), sg), top = Object.keys(tb).reduce(function (a, b) { return tb[b] > tb[a] ? b : a; });
        var zr = iqMix(krBlur(rnd, krNorm(serveZW(top)), sg), iqSeen(plan, 'zone', sv, si), wR), key = 'r' + rs + i;
        if (ev.sp.at && ev.sp.at[key]) return;
        var Bd = spBody(rp2, plan), base = spRecvPt(cs, i), zp = {}, g0 = {};
        Object.keys(zr).forEach(function (z) { zp[z] = spZonePt(cs, z, i, null); g0[z] = spRecvGain(Bd, base, zp[z], top); });
        var sp = iqSpot(spLoc(cs, base), function (c) { var g = 0, pc = spP(cs, c.u, c.v); Object.keys(zr).forEach(function (z) { if (zr[z] > 0) g += zr[z] * (spRecvGain(Bd, pc, zp[z], top) - g0[z]); }); return g; });
        if (sp.gain > 0) { ev.sp.at = Object.assign({}, ev.sp.at || {}); ev.sp.at[key] = { u: sp.u, v: sp.v }; }
      });
    }
    // Key Rallies K2: before the serve she picks where to stand to receive (no dice: the serve hasn't been drawn yet)
    if (krOn(manual) && sv === 1 && ev.sp && B.ps.length === 2) {
      var rme = manual.i, rp = B.ps[rme];
      return krAsk(manual, 'receive', ev, {
        player: rp, opponent: server, area: { kind: 'box', u0: 0.5, u1: 9, v0: -4.4, v1: 4.4 }, now: krForm(T, sv, si, plan, ev),
        facts: { server: si, base: spLoc(B.cs, spRecvPt(B.cs, rme)) },
        ai: { spot: null },
        see: function (R, fk) {
          var ty = serveTypes(), top = Object.keys(ty).reduce(function (a, b) { return ty[b] > ty[a] ? b : a; });
          var L = krLearn(krSigma(rp._rd || 50, 0) * (fk || 1), iqSeen(plan, 'zone', sv, si), rp, plan, krNote(plan, sv, si, 'z')), sg = L.sigma;   // 2B: sharper with every serve this server has hit
          return { types: krHonest(krBlur(R, ty, sg), sg, KR_TAU.types), zones: krHonest(krBlur(R, krNorm(serveZW(top)), sg), sg, KR_TAU.zones), sigma: Math.round(sg * 100) / 100, sd: { types: krDoubt(sg, KR_TAU.types), zones: krDoubt(sg, KR_TAU.zones) }, seen: L.n };
        }
      }, function (ch) { if (ch.spot) ev.sp.at['r' + (1 - sv) + rme] = ch.spot; return resolveServe(null); });
    }
    return resolveServe(null);

    function resolveServe(chosenServe, chosenZone) {
      iqRecvShade();
      var pT = chosenServe ? null : krPredPick(manual, 'types', SR.can);   // K5: in a prediction, the serve as she reads it
      if (chosenServe) stype = chosenServe;
      else if (pT) stype = pT;
      else if (spri.length) stype = rnd() < 0.9 || SR.can.length === 1 ? priPick(spri) : SR.can[Math.floor(rnd() * SR.can.length)];
      else if (mode === 'tough') stype = SR.can[SR.can.length - 1];
      else if (mode === 'safe') stype = SR.can[0];
      else stype = rnd() < 0.85 || SR.can.length === 1 ? SR.pref : SR.can[Math.floor(rnd() * SR.can.length)];
      if (!chosenServe && !pT) stype = serveSafe(stype);
      var SQ = SVQ[stype], rsr = function (p) { return p.sr || DEF_SR; };
      var passFor = function (p) { return p.pass - (rsr(p).weak.indexOf(stype) >= 0 ? 6 : 0) - (rsr(p).side !== 'none' ? 3 : 0); };
      var weakest = function () { return B.ps.reduce(function (b, p, i, a) { return passFor(p) < passFor(a[b]) ? i : b; }, 0); };
      // serve targets are priorities, not orders: most serves go to the first pick, some to the second, the rest anywhere
      var TGF = { pass: function (p) { return -passFor(p); }, mental: function (p) { return -(p.mental + (p.mor || 0) * 25); }, rattled: function (p) { return -(p.mor || 0) * 100 - p.mental / 10; }, weakhit: function (p) { return -p.hit; } };
      var pickBy = function (key) { var f = TGF[key]; if (!f && /^p\d$/.test(key)) return Math.min(+key.charAt(1), B.ps.length - 1); if (!f) return Math.floor(rnd() * B.ps.length); return B.ps.reduce(function (b, p, i, a) { return f(p) > f(a[b]) ? i : b; }, 0); };
      var tgs = sv === 0 ? planTgs(plan) : (OPX.tgs || ['pass']);
      var smart = sv === 1 || tgs.indexOf('pass') >= 0, rT = rnd();
      // Key Rallies K4 (plan.iq): the weaker passer as the server reads them (her read, then how they have passed this match)
      var iqS = iqPart(plan, 'tgt') && B.ps.length === 2, wS = iqS ? iqW(server, plan) : 0;
      var weakRead = function () {
        var sg = krSigma(server._rd || 50, 0), k0 = IQ.k0 + IQ.k1 * (1 - wS);
        var sc = B.ps.map(function (p, i) { var m = iqSeen(plan, 'pass', 1 - sv, i), n = m ? m.n || 0 : 0; return passFor(p) + 12 * sg * krGauss(rnd) + (n ? IQ.pass * ((m.sum || 0) / n - 1.2) * n / (n + k0) : 0); });
        return sc[0] <= sc[1] ? 0 : 1;
      };
      if (iqS) { var pickBy0 = pickBy; pickBy = function (key) { return key === 'pass' ? weakRead() : pickBy0(key); }; }
      var ri = sv === 1 && !OPX.tgs ? (rT < (iqS ? IQ.tgt[0] + IQ.tgt[1] * wS : 0.6) ? (iqS ? weakRead() : weakest()) : Math.floor(rnd() * B.ps.length)) : (rT < tgShare(tgs.length) ? pickBy(priPick(tgs)) : Math.floor(rnd() * B.ps.length));
      var rcv = B.ps[ri], RR = rsr(rcv);
      var bdk0 = spk(rcv, 'bedrock'); if (bdk0 && B.ps.length === 2 && rnd() < 0.2 * Math.min(1.5, bdk0)) { ri = 1 - ri; rcv = B.ps[ri]; RR = rsr(rcv); }   // Lockdown: they stop serving her
      // Key Rallies K2: her serve. The AI's side and placement are drawn here with the same dice the automatic serve uses; hers replace them.
      var krS = krMine(manual, sv, si) && B.ps.length === 2, krZone = null, krWeak = false;
      if (krS) {
        var aiWeak = RR.side !== 'none' && rnd() < (smart ? 0.55 : 0.33), aiZW = aimZW(stype, ri, aiWeak ? (RR.side === 'right' ? 1 : -1) * ((1 - sv) === 0 ? 1 : -1) : 0), aiZK = Object.keys(aiZW), aiZone = aiZK[pick(aiZK, function (k) { return aiZW[k]; })];
        var faceS = (1 - sv) === 0 ? 1 : -1, sAims = [], aimId = function (r2, z, wk) { return r2 + ':' + z + (wk ? ':w' : ''); };
        B.ps.forEach(function (p, r2) {
          var sd = rsr(p).side;
          ['body', 'deep', 'short', 'seam', 'line'].forEach(function (z) {
            [false, true].forEach(function (wk) {
              if (wk && sd === 'none') return;
              var Lz = spLoc(B.cs, spZonePt(B.cs, z, r2, wk ? (sd === 'right' ? faceS : -faceS) : 0));
              sAims.push({ id: aimId(r2, z, wk), ri: r2, zone: z, weak: wk, u: Lz.u, v: Lz.v });
            });
          });
        });
        var aimOf = function (a) { var id = typeof a === 'string' ? a : a && aimId(a.ri, a.zone, !!a.weak); return sAims.filter(function (x) { return x.id === id; })[0] || null; };
        var sk0 = server._rd || 50;
        return krAsk(manual, 'serve', ev, {
          player: server, opponent: rcv, now: krForm(T, sv, si, plan, ev),
          options: SR.can.map(function (t) { return { id: t, label: SVL[t], m: t === 'basic' ? 1 : abM(server, t) }; }),
          aims: sAims, aimOk: aimOf, ai: { tech: stype, aim: aimOf(aimId(ri, aiZone, aiWeak)) },
          see: function (R) {   // how well each of them passes, as she reads them
            var sg = krSigma(sk0, 0);
            return { sigma: Math.round(sg * 100) / 100, recv: B.ps.map(function (p) { var R2 = rsr(p); return { pass: Math.round(p.pass + 10 * sg * krGauss(R)), weak: R2.weak.slice(), side: R2.side }; }) };
          }
        }, function (ch) {
          if (ch.tech !== stype) { stype = ch.tech; SQ = SVQ[stype]; }
          var A2 = ch.aim || aimOf(aimId(ri, aiZone, aiWeak));
          if (A2.ri !== ri) { ri = A2.ri; rcv = B.ps[ri]; RR = rsr(rcv); }
          krZone = A2.zone; krWeak = A2.weak;
          return serveRest();
        });
      }
      return serveRest();
      function serveRest() {
      rcv.mor = clamp((rcv.mor || 0) - 0.05 * clamp((55 - rcv.mental) / 25, 0, 1.4), -1, 1);   // getting picked on wears on a shaky head
      var onWeak = krS ? krWeak && RR.side !== 'none' : RR.side !== 'none' && rnd() < (smart ? 0.55 : 0.33), struggle = RR.weak.indexOf(stype) >= 0;
      var faceSign = (1 - sv) === 0 ? 1 : -1, wside = onWeak ? (RR.side === 'right' ? faceSign : -faceSign) : 0;
      var agg = sv === 0 ? ({ tough: [1.25, 1.2], safe: [0.8, 0.8], weak: [1, 1], spread: [1, 1] })[plan.serve] : (({ tough: [1.25, 1.2], safe: [0.8, 0.8] })[OPX.serve] || [1, 1]);
      var svv = eff(server, 'serve', sv, streak), psv = eff(rcv, 'pass', 1 - sv, streak) - (PRESS.on ? Math.max(0, 50 - rcv.mental) * 0.12 : 0) - Math.max(0, -(rcv.mor || 0)) * 6 - (onWeak ? 5 : 0) - (struggle ? 6 : 0) - (ENV.sun && B.cs === 0 ? (stype === 'sky' ? 8 : 3) : 0), sp2 = svv + SQ.pr;
      server.st.sva++;
      var snp = spk(server, 'sniper'); if (snp) { if (server._lock && server._lock.r === rcv) server._lock.n++; else server._lock = { r: rcv, n: 1 }; psv -= Math.min(4, server._lock.n - 1) * 3 * snp; }   // Target Lock
      // placement: at the body, deep corner, short, the seam between the two passers, or down the sideline
      var ZW = aimZW(stype, ri, wside), zm = abM(server, 'zone');
      var ZK = Object.keys(ZW), stm = stype === 'basic' ? 1 : abM(server, stype);
      return finishServe(krS ? krZone : chosenZone);

      function serveOdds(zone) {
        var ZQ = { body: { e: 0.85, a: 0.8, p: 0 }, deep: { e: 1.3, a: 1.1, p: 2 }, short: { e: 1.25, a: 0.7, p: 1 }, seam: { e: 1, a: 1.35, p: 2 }, line: { e: 1.35, a: 1.15, p: 2 } }[zone], receive = psv - ZQ.p + (1 - stm) * 5;   // 3B: a shaky serve that goes in is often a hopeful one, easier to pass
        if (ev.sp) { var spR = spRecvAdj(ev.sp, T, 1 - sv, ri, zone, stype, wside); if (spR) receive += spR; }
        var pErr = 0.085 * Math.exp((50 - svv) / 22) * agg[0] * SQ.err * (SQ.g ? Math.exp(Math.max(0, SQ.g - svv) / 20) : 1), pAce = 0.0135 * Math.exp((sp2 - receive) / 22) * agg[1] * SQ.ace, pShank = 0.012 * Math.exp((sp2 - receive) / 20) + 0.04 * Math.exp((35 - receive) / 12);
        var wsS = spk(server, 'wind'), wsR = spk(rcv, 'wind'), pE0 = pErr, pA0 = pAce, pS0 = pShank;
        if (ENV.str) {   // serving with the wind sails long; into the wind, floaters dance
          var withW = (A.cs === 0 && ENV.wind > 0) || (A.cs === 1 && ENV.wind < 0), floaty = stype !== 'topspin';
          if (stype === 'sky') { pErr *= 1 + 0.3 * ENV.str; pAce *= 1 + 0.25 * ENV.str; pShank *= 1 + 0.2 * ENV.str; }   // the skyball lives and dies by the wind
          if (withW) { pErr *= 1 + 0.12 * ENV.str; pAce *= 1 - 0.05 * ENV.str; }
          if (withW && zone === 'deep') pErr *= 1 + 0.15 * ENV.str;
          else { pErr *= 1 + 0.04 * ENV.str; if (floaty) { pAce *= 1 + 0.15 * ENV.str; pShank *= 1 + 0.1 * ENV.str; } }
        }
        if (ENV.str && wsS) { pErr = pE0 + (pErr - pE0) * Math.max(0, 1 - wsS); pAce = Math.max(pAce, pA0) * (1 + 0.2 * ENV.str * wsS); pShank *= 1 + 0.12 * ENV.str * wsS; }
        if (ENV.str && wsR) { pAce = pA0 + (pAce - pA0) * Math.max(0, 1 - 0.9 * wsR); pShank = pS0 + (pShank - pS0) * Math.max(0, 1 - 0.9 * wsR); }
        var wet = ENV.wx === 'drizzle'; if (wet) { pErr *= 1.1; pShank *= 1.15; }
        if (ENV.wx === 'hot') pErr *= 1.05;
        if (PRESS.on && mode !== 'tough') { pErr *= 0.78; pAce *= 0.85; }
        pErr *= 1 + (1 - stm) * 0.9; pAce *= 0.7 + 0.3 * stm;   // a new serve misses a lot until it has reps
        if (PRESS.on && abM(server, 'ice')) { var icm = abM(server, 'ice'); pErr *= 1 - 0.3 * icm; pAce *= 1 + 0.15 * icm; }
        pErr *= ZQ.e; pAce *= ZQ.a; if (zone === 'seam') pShank *= iqOn(plan) && B.ps.length === 2 ? 1 + 1.5 * (1 - seamP(B.ps, 1 - sv, plan)) : 1.15;   // K4b: the seam serve tests their communication
        var bdk = spk(rcv, 'bedrock'); if (bdk) { pAce *= 1 - 0.45 * Math.min(1.3, bdk); pShank *= 1 - 0.45 * Math.min(1.3, bdk); receive += 3 * bdk; }
        return { err: pErr, ace: pAce, shank: pShank, pass: receive, wet: wet, windRead: wsR };
      }
      function finishServe(aim) {
        var zone = aim || ZK[pick(ZK, function (k) { return ZW[k]; })];
        var odds = serveOdds(zone), pErr = odds.err, pAce = odds.ace, pShank = odds.shank;
        if (zm && (zone === 'seam' || zone === 'line' || zone === 'deep')) abU(server, 'zone');
        if (stype !== 'basic') abU(server, stype);
        if (PRESS.on && abM(server, 'ice')) abU(server, 'ice');
        ev.push({ a: 'serve', s: sv, i: si, ts: 1 - sv, ti: ri, type: stype, wside: wside, zone: zone });
        if (chosenServe || aim) ev[ev.length - 1].coached = 'serve';
        var r = rnd(), lbl = SVL[stype].toLowerCase(), whr = onWeak ? ' to the ' + RR.side + ' side' : '';
        if (r < pErr) { var zOut = zone === 'deep' ? 'long' : zone === 'line' ? 'wide' : rnd() < 0.3 && zone !== 'short' ? 'long' : 'net'; ev.push({ a: 'serr', zone: zone, out: zOut }); server.st.se++; if (server.isEli) line.serr++; return { win: 1 - sv, ev: ev, text: zOut === 'long' ? nm(server) + ' sails the ' + lbl + (stype === 'basic' ? ' serve' : '') + ' long.' : zOut === 'wide' ? nm(server) + ' goes for the sideline and misses wide.' : zone === 'short' ? nm(server) + ' tries a short serve and puts it in the net.' : nm(server) + ' misses the ' + lbl + (stype === 'basic' ? ' serve.' : '.') }; }
        if (r < pErr + pAce) { var letS = stype !== 'basic' && stype !== 'sky' && rnd() < 0.12; ev.push({ a: 'ace', let: letS }); server.st.ace++; rcv.st.sre++; rcv.st.prn++; if (server.isEli) line.aces++; if (rcv.isEli) line.srerr++; return { win: sv, ev: ev, text: letS ? 'Ace! ' + nm(server) + "'s " + lbl + ' clips the tape and trickles over. Nothing ' + nm(rcv) + ' can do.' : stype === 'sky' ? 'Ace! ' + nm(server) + "'s skyball comes down out of the " + (ENV.sun ? 'sun' : 'wind') + ' and ' + nm(rcv) + ' never finds it.' : zone === 'seam' ? 'Ace! ' + nm(server) + ' splits the seam. Both passers look at each other.' : zone === 'short' ? 'Ace! ' + nm(server) + ' drops a short serve in front of ' + nm(rcv) + '.' : zone === 'deep' ? 'Ace! ' + nm(server) + "'s " + lbl + ' finds the deep corner.' : zone === 'line' ? 'Ace! ' + nm(server) + ' paints the sideline. ' + nm(rcv) + ' lets it go and it is in.' : 'Ace! ' + nm(server) + "'s " + lbl + (stype === 'basic' ? ' serve' : '') + ' beats ' + nm(rcv) + whr + '.' }; }
        if (r < pErr + pAce + pShank) { var hnd = B.ps.filter(function (q2) { return q2 !== rcv && spk(q2, 'hound'); })[0]; if (hnd && rnd() < 0.55 * spk(hnd, 'hound')) { rcv.st.rec++; rcv.st.pr += 1; rcv.st.prn++; ev.push({ a: 'pass', s: 1 - sv, i: ri, q: 0 }); return afterDecision(attack(T, 1 - sv, ri, 0, fmt, plan, streak, line, ev, 0, false, false, manual), function (rh) { rh.text = nm(rcv) + ' shanks it, but ' + nm(hnd) + ' runs it down (Lost Cause). ' + rh.text; return tagScramble(rh); }); } ev.push({ a: 'shank' }); server.st.ace++; rcv.st.sre++; rcv.st.prn++; if (rcv.isEli) line.srerr++; return { win: sv, ev: ev, text: zone === 'seam' ? 'Seam serve: ' + nm(rcv) + ' and partner both go for it and it caroms off.' : zone === 'short' ? nm(rcv) + ' charges the short serve and shanks it.' : nm(rcv) + ' shanks a ' + lbl + (stype === 'basic' ? ' serve' : '') + whr + '.' }; }
        rcv.st.rec++;
        var pv = (odds.pass - sp2 * 0.6 - 10) / 12 - (odds.wet ? 0.15 : 0) - (stype === 'sky' ? 0.3 * (ENV.str || 0) * (1 - Math.min(1, odds.windRead)) : 0), q = rnd() < sig(pv + 0.7) * 0.84 ? 2 : rnd() < 0.8 ? 1 : 0;
        rcv.st.pr += q === 2 ? 3 : q === 1 ? 2 : 1; rcv.st.prn++;
        var tightPass = q >= 1 && rnd() < (q === 2 ? 0.09 : 0.15) + clamp((45 - rcv.pass) / 250, 0, 0.08);   // pass drifts tight to the net
        ev.push({ a: 'pass', s: 1 - sv, i: ri, q: q, tight: tightPass, short: zone === 'short' });
        return afterDecision(attack(T, 1 - sv, ri, q, fmt, plan, streak, line, ev, 0, false, tightPass, manual), tagScramble);
      }
      }
    }
  }
