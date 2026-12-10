  /* ================= SPATIAL RALLY (Key Rallies K1, hidden): metres, seconds, movement limits, ball flight ================= */
  // A rally's events become a physical timeline: where each player stands, how fast their body lets them get somewhere,
  // and how the ball flies between contacts (gravity, air drag, wind). Built after the rally from its events, on its own dice,
  // so it never changes what happened. Numbers: docs/realism.md section 6. Global frame: x along the court (net at 0;
  // court side cs 0 at x < 0), y across (-4 to 4), z up. A team's own frame: u = metres from the net into its court,
  // v = metres to the players' right as they face the net; global = sign(cs) * (u, v).
  // spRecvAdj / spCoverAdj are where a player standing somewhere other than the AI's spot changes the odds (Key Rallies K2-K3).
  // The AI's spots are the reference, so with every player on AI they change nothing and results equal today's engine.
  var SPX = { L: 8, W: 4, g: 9.81, k: 0.037, wind: [0, 4, 7, 10] };
  function spS(cs) { return cs === 0 ? -1 : 1; }
  function spP(cs, u, v, z) { var s = spS(cs); return { x: s * u, y: s * v, z: z || 0 }; }
  function spLoc(cs, p) { var s = spS(cs); return { u: s * p.x, v: s * p.y }; }
  function spDist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  // a body in metres and seconds: top speed on sand, acceleration, reaction, standing reach and attack (touch) height
  function spBody(p, plan) {
    var b = p.bd && p.bd.h ? p.bd : refBody(p.g || 'f', +p.tv || 5, plan && plan.age), S = bodyStats(b), m = (b.g || p.g) === 'm';
    var v = clamp(4.7 + 0.03 * S.spdE, 4, 7.8) * (m ? 1.08 : 1);
    return { v: v, a: 5.5 * v / 6.7, react: clamp(0.34 - ((p._rd || 50) - 50) * 0.0018, 0.24, 0.46), touch: S.touch / 100, reach: b.reach / 100, h: b.h / 100, pow: S.pow };
  }
  // seconds to run d metres from a standstill, and metres covered in t seconds
  function spMoveT(B, d) { if (d <= 0) return 0; var dA = B.v * B.v / (2 * B.a); return d <= dA ? Math.sqrt(2 * d / B.a) : B.v / B.a + (d - dA) / B.v; }
  function spCovered(B, t) { if (t <= 0) return 0; var tA = B.v / B.a; return t <= tA ? 0.5 * B.a * t * t : B.v * B.v / (2 * B.a) + B.v * (t - tA); }
  // a ball from p0 to p1 in T seconds: drag slows it (v = v0 / (1 + k v0 t)), gravity pulls it down, wind pushes it along x (aimed upwind to land on p1)
  function spFlight(p0, p1, T, wa) {
    var wx = 0.5 * (wa || 0) * T * T, ax = p1.x - p0.x - wx, dy = p1.y - p0.y, D = Math.sqrt(ax * ax + dy * dy);
    return { p0: p0, p1: p1, T: T, v0: D > 1e-6 ? (Math.exp(SPX.k * D) - 1) / (SPX.k * T) : 0, ux: D > 1e-6 ? ax / D : 0, uy: D > 1e-6 ? dy / D : 0, vz: (p1.z - p0.z + 0.5 * SPX.g * T * T) / T, wa: wa || 0 };
  }
  function spAt(f, t) {
    var s = f.v0 > 0 ? Math.log(1 + SPX.k * f.v0 * t) / SPX.k : 0;
    return { x: f.p0.x + f.ux * s + 0.5 * f.wa * t * t, y: f.p0.y + f.uy * s, z: f.p0.z + f.vz * t - 0.5 * SPX.g * t * t };
  }
  // flight time for a horizontal launch speed, or for an arc that peaks at `apex`
  function spTv(p0, p1, vh) { return Math.max(0.12, (Math.exp(SPX.k * spDist(p0, p1)) - 1) / (SPX.k * Math.max(1, vh))); }
  function spTh(z0, z1, apex) { var H = Math.max(apex, z0 + 0.15, z1 + 0.15); return (Math.sqrt(2 * SPX.g * (H - z0)) + Math.sqrt(2 * SPX.g * (H - z1))) / SPX.g; }
  // where the ball crosses the net plane (x = 0), or null if it doesn't
  function spNetCross(f) {
    var n = 40, prev = f.p0.x;
    for (var i = 1; i <= n; i++) {
      var t = f.T * i / n, x = spAt(f, t).x;
      if (prev !== 0 && (x < 0) !== (prev < 0)) {
        var a = t - f.T / n, b = t;
        for (var j = 0; j < 14; j++) { var m = (a + b) / 2; if ((spAt(f, m).x < 0) === (spAt(f, a).x < 0)) a = m; else b = m; }
        var c = spAt(f, (a + b) / 2); c.t = (a + b) / 2; return c;
      }
      prev = x;
    }
    return null;
  }
  // the AI's spots (team frame). Players keep their sides: player 0 left, player 1 right.
  function spSideV(i) { return i === 0 ? -1 : 1; }
  function spHitPt(cs, i, sq) { var u = sq === 'tight' || sq === 'option' ? 0.35 : sq === 'off' ? 2.6 : sq === 'good' ? 1.2 : 0.9; return spP(cs, u, spSideV(i) * (sq === 'off' || sq === 'tight' ? 1.8 : 2.2)); }
  // where each shot lands on the defending side (dcs), from a hitter at global y = hy: line keeps the hitter's side, cross goes to the other
  var SP_SHOT = { line: [6.6, 3.3], cross: [6.0, -2.9], middle: [6.4, -0.6], cut: [2.0, -3.2], poke: [2.8, 0.5], roll: [6.9, 1.4], highline: [7.0, 3.3] };
  function spShotPt(dcs, hy, dir) { var S = SP_SHOT[dir] || SP_SHOT.cross, sg = hy >= 0 ? 1 : -1; return { x: spS(dcs) * S[0], y: sg * S[1], z: 0 }; }
  // defenders' spots for a call: cross / line / split (after a pull) / both on one side when the signal got lost
  function spDefPt(dcs, hy, dz, blocker) {
    var sg = hy >= 0 ? 1 : -1, u, y;
    if (dz === 'split') { if (blocker) { u = 4.2; y = sg * 2.3; } else { u = 5.8; y = -sg * 1.8; } }
    else if (dz === 'line' || dz === 'lineHole') { u = 6.2; y = sg * 2.7; }
    else { u = 5.6; y = -sg * 1.9; }
    return { x: spS(dcs) * u, y: y, z: 0 };
  }
  var SP_SPEED = { cross: 21, line: 21, middle: 21, cut: 13, poke: 8, roll: 0, highline: 0 };
  function spShotT(p0, p1, dir, soft, net, Bh) {
    var pf = Bh ? clamp((Bh.pow - 25) / 60, 0, 1) : 0.5, vh = soft ? 12 : SP_SPEED[dir] ? SP_SPEED[dir] * (SWINGS.indexOf(dir) >= 0 ? 0.88 + 0.24 * pf : 1) : 0;
    if (!vh) return spTh(p0.z, p1.z, net + (dir === 'highline' ? 2.4 : 1.7));
    return spTv(p0, p1, vh);
  }
  // the blocker's spot: on the net, in the path of the shot the call takes away
  function spBlockPt(dcs, hp, bz) {
    var t = spShotPt(dcs, hp.y, bz === 'angle' ? 'cross' : 'line'), f = (0 - hp.x) / ((t.x - hp.x) || 1e-6);
    return { x: spS(dcs) * 0.4, y: hp.y + (t.y - hp.y) * f, z: 0 };
  }
  // how much of a shot's path the blocker's hands cover: 1 squarely in front, 0 well wide or under the ball
  function spShadow(bp, top, hp, tp) {
    var f = (0 - hp.x) / ((tp.x - hp.x) || 1e-6), yn = hp.y + (tp.y - hp.y) * f, zn = hp.z + (tp.z - hp.z) * f;
    var off = Math.abs(yn - bp.y) - 0.45 + Math.max(0, Math.abs(bp.x) - 0.6);   // off to the side, or away from the net
    return clamp(1 - off / 0.35, 0, 1) * clamp((top - zn) / 0.3 + 0.5, 0, 1);
  }
  function spSlack(B, from, to, T, R) { return T - B.react - spMoveT(B, Math.max(0, spDist(from, to) - R)); }
  // Key Rallies K4b (Eli, Dec 7, choice 1A): time to spare at a spot, counting being in the ball's path. A hard-driven ball
  // is dug by being in front of it: she only has to get her body into its line before it passes her, not to where it lands.
  // Soft shots (rolls, cuts, high lines) still count by the time to get to where they land.
  function spDigSlack(B, pos, hp, tp, T, R, hard) {
    var s = spSlack(B, pos, tp, T, R); if (!hard) return s;
    var dx = tp.x - hp.x, dy = tp.y - hp.y, L2 = dx * dx + dy * dy || 1e-6, f = clamp(((pos.x - hp.x) * dx + (pos.y - hp.y) * dy) / L2, 0, 1);
    var px = hp.x + dx * f, py = hp.y + dy * f, z = hp.z * (1 - f), lat = Math.sqrt((pos.x - px) * (pos.x - px) + (pos.y - py) * (pos.y - py));
    if ((px < 0) !== (tp.x < 0) || z > B.reach + 0.2) return s;   // still on the hitter's side of the net, or over her reach
    return Math.max(s, f * T - B.react - spMoveT(B, Math.max(0, lat - R)));
  }
  // K4b: where a defender stands for an attack: her own or her volleyball-IQ spot, else the AI's spot for the call
  function spDefAt(sp, T, ds, i, blI, bz, dz, hp) {
    var at = sp && (sp.once ? Object.assign({}, sp.at || {}, sp.once) : sp.at), o = at && at['d' + ds + i], dcs = T[ds].cs;
    if (o) return spP(dcs, o.u, o.v);
    if (i === blI) return bz === 'none' ? spDefPt(dcs, hp.y, 'split', true) : spBlockPt(dcs, hp, bz);
    return spDefPt(dcs, hp.y, dz, false);
  }
  // K4b (choice 3A): who plays the ball is whoever can get to it with more time to spare (a blocker who jumped lands first).
  // gap: how close the call is (seconds); a close one is a seam ball between the two.
  var SP_LAND = 0.45;
  function spDigWho(sp, T, side, hitI, blI, bz, dz, dir, hard, soft, sq) {
    var ds = 1 - side, dcs = T[ds].cs, pl = sp.plan || {}, hp = spHitPt(T[side].cs, hitI, sq || 'perfect'), hB = spBody(T[side].ps[hitI], pl); hp.z = hB.touch * 0.97;
    var tp = spShotPt(dcs, hp.y, dir), Tf = spShotT(hp, tp, dir, soft, (pl.net || NETS.f) / 100, hB), R = hard ? 0.9 : 1.6;
    var s = [0, 1].map(function (i) { var v = spDigSlack(spBody(T[ds].ps[i], pl), spDefAt(sp, T, ds, i, blI, bz, dz, hp), hp, tp, Tf, R, hard); return i === blI && bz !== 'none' ? v - SP_LAND : v; });
    return { i: s[0] >= s[1] ? 0 : 1, gap: Math.abs(s[0] - s[1]), best: Math.max(s[0], s[1]), s: s };
  }
  // ... and what that is worth in dig points against the AI's spots for the call (anchored, as K1: with everyone on her
  // usual spot it is 0). It counts whoever plays the ball, so leaving a ball to a partner who can't get there costs too.
  function spDigAdj(sp, T, side, hitI, blI, bz, dz, dir, hard, soft, sq) {
    var w = spDigWho(sp, T, side, hitI, blI, bz, dz, dir, hard, soft, sq), w0 = spDigWho({ plan: sp.plan, at: {} }, T, side, hitI, blI, bz, dz, dir, hard, soft, sq);
    w.b0 = w0.best; w.d = spGain(w.best, 6, 14) - spGain(w0.best, 6, 14); return w;
  }
  // Dig placement (Eli, Dec 9, choice 1B): on time is not the same as a perfect spot. On a ball the digger gets to, the
  // hitter's kill chance is cut by up to SP_DIGQ.cut as her time to spare grows to SP_DIGQ.hard seconds (a hard-driven
  // ball: squarely in its path) or SP_DIGQ.soft (a shot: there early). Barely in time changes nothing. For every player.
  // Real: elite women keep about 90% of forearm digs up and 64% of diving digs (Beijing 2008, docs/realism.md).
  // Weekly re-tune (Dec 9): a good spot only pays off as far as she can control the ball. The cut grows with her dig
  // skill for the ball (ctl, the same blend of Reading, Digging and Effort as her dig) from SP_DIGQ.ctl0 (none) to
  // SP_DIGQ.ctl1 (all of it), so a 12-year-old standing right there still shanks it and a pro gets the whole cut.
  var SP_DIGQ = { cut: 0.6, hard: 0.25, soft: 0.6, ctl0: 20, ctl1: 80 };
  function spDigQ(s, hard, ctl) { return s > 0 ? SP_DIGQ.cut * clamp(s / (hard ? SP_DIGQ.hard : SP_DIGQ.soft), 0, 1) * clamp((ctl - SP_DIGQ.ctl0) / (SP_DIGQ.ctl1 - SP_DIGQ.ctl0), 0, 1) : 0; }
  function spGain(s, up, dn) { return s >= 0 ? up * (1 - Math.exp(-s / 0.25)) : -dn * (1 - Math.exp(s / 0.3)); }
  // serve zones (receiving team frame) for receiver i
  function spZonePt(cs, zone, i, wside) {
    var v = spSideV(i) * 2.1;
    if (zone === 'deep') return spP(cs, 7.4, v + spSideV(i) * 0.5);
    if (zone === 'short') return spP(cs, 2.6, v * 0.85);
    if (zone === 'seam') return spP(cs, 5.4, 0);
    if (zone === 'line') return spP(cs, 5.6, (wside ? wside * spS(cs) : spSideV(i)) * 3.6);
    return spP(cs, 5.8, v);
  }
  function spRecvPt(cs, i) { return spP(cs, 5.8, spSideV(i) * 2.1); }
  // Serve receive spots (Eli, Dec 8, choices 1B and 3B): how much a receiver's time to spare on the serve is worth in
  // passing points. A spot that leaves her late costs up to SP_RECV.dn (was 12), a spot that gets her there early earns up
  // to SP_RECV.up (was 4). Choice 4B: the same for every receiver, computer players included.
  // aim: how hard a server leans toward the sand a receiver leaves open (choice 2C), times her zone serving (abM 'zone'):
  // a zone the receiver can't get to in time is served up to 1 + aim times as often. SP_SRV_T: the serve's flight (seconds).
  var SP_RECV = { up: 8, dn: 30, aim: 3 }, SP_SRV_T = { sky: 3.2, topspin: 0.95, basic: 1.6 };
  function spServeT(stype) { return SP_SRV_T[stype] || 1.3; }
  function spRecvGain(B, pos, tg, stype) { return spGain(spSlack(B, pos, tg, spServeT(stype), 0.9), SP_RECV.up, SP_RECV.dn); }
  // Positions chosen by a controller (Key Rallies K2-K3) live in sp.at, keyed 'r' + side + index (where she receives the serve)
  // and 'd' + side + index (where she defends the next attack), in her team's own frame { u, v }.
  // A receiver who starts somewhere else than her usual spot passes better or worse. 0 on the usual spot.
  function spRecvAdj(sp, T, rs, ri, zone, stype, wside) {
    var at = sp && sp.at && sp.at['r' + rs + ri]; if (!at) return 0;
    var p = T[rs].ps[ri], B = spBody(p, sp.plan || {}), cs = T[rs].cs, tg = spZonePt(cs, zone, ri, wside);
    return spRecvGain(B, spP(cs, at.u, at.v), tg, stype) - spRecvGain(B, spRecvPt(cs, ri), tg, stype);
  }
  // Choice 2C: the server sees where the receiver stands and serves more into the sand she leaves open, as well as her zone
  // serving lets her place it. A weight for each zone: 1 where the receiver is no worse off than on her usual spot.
  function spGapW(sp, T, rs, ri, zones, stype, wside, zm) {
    var o = {}; zones.forEach(function (z) { var a = zm > 0 ? spRecvAdj(sp, T, rs, ri, z, stype, wside) : 0; o[z] = 1 + SP_RECV.aim * zm * clamp(-a / SP_RECV.dn, 0, 1); });
    return o;
  }
  // A blocker or digger who stands somewhere else than the AI's spot for this call (K2-K3): dig points and a block multiplier. {d: 0, b: 1} for AI players.
  // sq: the set's quality, as spHitPt takes it (default perfect): the AI's spot and hers are judged from the same contact point.
  function spCoverAdj(sp, T, side, hitI, digI, blI, bz, dz, dir, hard, soft, sq) {
    var out = { d: 0, b: 1 }, at = sp && (sp.once ? Object.assign({}, sp.at || {}, sp.once) : sp.at); if (!at) return out;
    var ds = 1 - side, dcs = T[ds].cs, hp = spHitPt(T[side].cs, hitI, sq || 'perfect'), hB = spBody(T[side].ps[hitI], sp.plan || {}); hp.z = hB.touch * 0.97;
    var tp = spShotPt(dcs, hp.y, dir), Tf = spShotT(hp, tp, dir, soft, ((sp.plan && sp.plan.net) || NETS.f) / 100, hB);
    var dAt = at['d' + ds + digI];
    if (dAt) {
      var B = spBody(T[ds].ps[digI], sp.plan || {}), R = hard ? 0.9 : 1.6, std = spDefPt(dcs, hp.y, digI === blI && bz === 'none' ? 'split' : dz, digI === blI);
      out.d = spGain(spDigSlack(B, spP(dcs, dAt.u, dAt.v), hp, tp, Tf, R, hard), 6, 14) - spGain(spDigSlack(B, std, hp, tp, Tf, R, hard), 6, 14);
    }
    var bAt = at['d' + ds + blI];
    if (bAt && bz !== 'none') {
      var BB = spBody(T[ds].ps[blI], sp.plan || {}), top = BB.touch, bs = spBlockPt(dcs, hp, bz), nr = clamp(1 - (bAt.u - 0.6) / 0.6, 0, 1);   // nr: only a blocker at the net can block at all
      out.b = (0.2 * nr + spShadow(spP(dcs, bAt.u, bAt.v), top, hp, tp)) / (0.2 + spShadow(bs, top, hp, tp));
    }
    return out;
  }
  // a blocker who chose a spot away from the net (K2): she can't block or get a touch there
  function spAway(sp, ds, i) { var at = sp && (sp.once ? Object.assign({}, sp.at || {}, sp.once) : sp.at), o = at && at['d' + ds + i]; return !!o && o.u > 1.2; }
  // who blocks for the defending side: the first attack against it says; otherwise the same rule attack() uses
  function spBlocker(T, ds, plan, ev) {
    for (var k = 0; k < ev.length; k++) if (ev[k].a === 'attack' && ev[k].s !== ds && ev[k].bi != null) return ev[k].bi;
    var dps = T[ds].ps, b = dps.reduce(function (m, p, i, arr) { return p.block > arr[m].block ? i : m; }, 0);
    if (ds === 0 && /^p\d$/.test(plan.blocker || '') && +plan.blocker.charAt(1) < dps.length) b = +plan.blocker.charAt(1);
    else if (ds === 1 && plan.opp && plan.opp.blk != null && plan.opp.blk < dps.length) b = plan.opp.blk;
    return b;
  }

  // Where everyone stands for the serve (global frame): receivers at their spots (or a controller's), the server behind
  // the end line, the server's partner at the net if she blocks, deep if the server does.
  function spForm(T, sv, si, blS, AT0) {
    var rc = 1 - sv, out = [[], []];
    [0, 1].forEach(function (s) {
      [0, 1].forEach(function (i) {
        var c = T[s].cs, ov = AT0['r' + s + i];
        out[s][i] = s === rc ? (ov ? spP(c, ov.u, ov.v) : spRecvPt(c, i)) : i === si ? spP(c, 8.7, spSideV(i) * 1.6) : blS !== si ? spP(c, 1.2, 0) : spP(c, 5.5, 0);
      });
    });
    return out;
  }
  // Build the timeline of a finished (or paused) doubles rally from its events. R: the timeline's own dice.
  function spBuild(ev, T, plan, fmt, seed) {
    if (fmt !== 2 || !ev.length || ev[0].a !== 'serve' || T[0].ps.length !== 2 || T[1].ps.length !== 2) return null;
    var R = srng(seed >>> 0 || 1), rr = function (a, b) { return a + R() * (b - a); }, net = (plan.net || NETS.f) / 100;
    var wa = ENV && ENV.beach && ENV.str ? (ENV.wind || 0) * SPX.k * Math.pow(SPX.wind[ENV.str] || 0, 2) : 0;
    var cs = [T[0].cs, T[1].cs], Bd = [T[0].ps.map(function (p) { return spBody(p, plan); }), T[1].ps.map(function (p) { return spBody(p, plan); })];
    var pos = [[], []], segs = [[], []], fl = [], acts = [], start = [[], []];
    var sv = ev[0].s, si = ev[0].i, rc = 1 - sv, blS = spBlocker(T, sv, plan, ev);
    var AT0 = (ev.sp && ev.sp.at) || plan.spAt || {}, F0 = spForm(T, sv, si, blS, AT0);   // a key rally's own spots (K2) or the plan's (tests)
    [0, 1].forEach(function (s) {
      [0, 1].forEach(function (i) {
        var p = F0[s][i];
        pos[s][i] = { x: p.x, y: p.y, t: 0 }; start[s][i] = { x: p.x, y: p.y }; segs[s][i] = [];
      });
    });
    function go(s, i, tx, ty, t0, t1, act) {
      var P = pos[s][i], L0 = segs[s][i], S0 = spStartFrom(Bd[s][i], L0, P.t, P, t0, tx, ty);
      if (S0.cut) {   // she was still running somewhere else: the run stops here, and changing direction costs time
        var g0 = L0[L0.length - 1]; g0.x1 = S0.x; g0.y1 = S0.y; g0.t1 = t0; P.x = S0.x; P.y = S0.y; P.t = t0;
        if (S0.w > 1e-3) { L0.push({ t0: t0, t1: t0 + S0.w, x0: P.x, y0: P.y, x1: P.x, y1: P.y, act: 'plant' }); P.t = t0 + S0.w; }
      }
      var st = Math.max(t0, P.t), dx = tx - P.x, dy = ty - P.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 1e-3) return { x: P.x, y: P.y, ok: true };
      if (t1 <= st) return { x: P.x, y: P.y, ok: false };
      var B = Bd[s][i], end = st + spMoveT(B, d), f = 1;
      if (end > t1) { f = spCovered(B, t1 - st) / d; end = t1; }
      var nx = P.x + dx * f, ny = P.y + dy * f;
      segs[s][i].push({ t0: st, t1: end, x0: P.x, y0: P.y, x1: nx, y1: ny, act: act || 'move' });
      P.x = nx; P.y = ny; P.t = end;
      return { x: nx, y: ny, ok: f >= 1 };
    }
    var cur = null, tEnd = 0;
    function act(s, i, a, t, p, extra) { var o = { t: t, s: s, i: i, a: a, x: p.x, y: p.y, z: p.z }; if (extra) for (var k in extra) o[k] = extra[k]; acts.push(o); return o; }
    // a ball that has to clear the net loops higher until it does (low contact points, short players)
    function clearT(p1, T0) {
      var f = spFlight(cur.p, p1, T0, wa);
      for (var n = 0; n < 40; n++) { var c = spNetCross(f); if (!c || c.z >= net + 0.15) break; T0 *= 1.08; f = spFlight(cur.p, p1, T0, wa); }
      return T0;
    }
    function fly(p1, T0, kind, k, clear) {
      var f = spFlight(cur.p, p1, clear ? clearT(p1, T0) : T0, wa);
      f.t0 = cur.t; f.k = kind; f.ev = k; fl.push(f); return f;
    }
    // the next contact is made by player (s, i) near `ideal` after a flight of T0 seconds; they react, run, and reach
    // with radius rad. The contact happens where they can get to: the ball is played there.
    function meet(s, i, ideal, z, T0, kind, k, rad, opt) {
      opt = opt || {};
      if (opt.clear) T0 = clearT(ideal, T0);
      var B = Bd[s][i], tc = cur.t + T0, prep = opt.prep == null ? 0.15 : opt.prep;
      var r = go(s, i, ideal.x, ideal.y, cur.t + (opt.planned ? 0 : B.react), tc - prep, opt.move || 'move');
      var d = Math.sqrt((ideal.x - r.x) * (ideal.x - r.x) + (ideal.y - r.y) * (ideal.y - r.y)), p;
      if (d <= rad) p = { x: ideal.x, y: ideal.y, z: z };
      else p = { x: r.x + (ideal.x - r.x) * rad / d, y: r.y + (ideal.y - r.y) * rad / d, z: z };
      var f = fly(p, T0, kind, k, opt.clear);
      tc = cur.t + f.T;   // reaching short of the ideal spot can make the ball loop a little longer; she waits for it
      pos[s][i].t = Math.max(pos[s][i].t, tc + (opt.rec || 0.25));
      cur = { p: p, t: tc, s: s, i: i };
      act(s, i, kind, tc, p, opt.extra);
      return f;
    }
    function land(p1, T0, kind, k, clear) { var f = fly(p1, T0, kind, k, clear); tEnd = cur.t + f.T; cur = { p: p1, t: tEnd, s: -1, i: -1 }; return f; }
    function stop(t) { tEnd = Math.max(tEnd, t); }
    function partner(i) { return 1 - i; }
    function need(s2, i2, tp, after) { var P2 = pos[s2][i2], B2 = Bd[s2][i2]; return Math.max(P2.t - cur.t, B2.react) + spMoveT(B2, spDist(P2, tp)) + after; }
    // a ball sent straight over: it hangs long enough for the attacker to get to it, and for the blocker if the events say she blocked or touched it
    function overT(os, oi, op, ka, Tbase) {
      var Tn = Math.max(Tbase, need(os, oi, op, 0.35)), at = ev[ka], res = ev[ka + 1];
      if (at && res && (res.a === 'block' || (res.a === 'dig' && res.touch))) { var ds2 = 1 - os, b2 = at.bi != null ? at.bi : spBlocker(T, ds2, plan, ev); Tn = Math.max(Tn, need(ds2, b2, spBlockPt(cs[ds2], op, 'line'), 0.35)); }
      return Tn;
    }
    function inCourt(p, dcs) { var L = spLoc(dcs, p); return L.u >= 0.15 && L.u <= 7.9 && Math.abs(L.v) <= 3.9; }
    // pick a landing spot for an attack near the shot's spot that the digger can (or can't) reach
    // hp (a hard-driven kill only): count the ball's path too, as spDigSlack does, so a kill isn't drawn through her body
    function landFor(dcs, base, digS, digI, T0fn, want, rad, hp) {
      var P = pos[digS][digI], B = Bd[digS][digI], best = null, bestV = -1e9, list = [];
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
        var c = { x: base.x + a * 1.1 + rr(-0.25, 0.25), y: base.y + b * 1.1 + rr(-0.25, 0.25), z: 0 };
        if (!inCourt(c, dcs)) { var L = spLoc(dcs, c); L.u = clamp(L.u, 0.3, 7.8); L.v = clamp(L.v, -3.85, 3.85); var g = spP(dcs, L.u, L.v); c.x = g.x; c.y = g.y; }
        var sl = hp ? spDigSlack(B, P, hp, c, T0fn(c), rad, true) : spSlack(B, P, c, T0fn(c), rad); list.push({ c: c, sl: sl, d: Math.abs(a) + Math.abs(b) });
      }
      list.forEach(function (o) {
        var ok = want === 'kill' ? o.sl < -0.08 : want === 'touch' ? Math.abs(o.sl + 0.04) < 0.12 : o.sl >= 0;
        var v = (ok ? 100 : 0) - o.d * 2 + R() + (want === 'kill' && !ok ? -o.sl * 10 : want === 'dig' && !ok ? o.sl * 10 : 0);
        if (v > bestV) { bestV = v; best = o; }
      });
      return best;
    }
    var k = 0, n = ev.length;
    // the serve
    var e0 = ev[0], srv = T[sv].ps[si], SB = Bd[sv][si], st = e0.type || 'float';
    var zS = st === 'topspin' || st === 'jumpfloat' ? SB.touch * 0.95 : st === 'float' ? SB.reach + 0.15 : 0.95;
    var sp0 = pos[sv][si], tS = 0.9;
    segs[sv][si].push({ t0: 0, t1: tS, x0: sp0.x, y0: sp0.y, x1: sp0.x, y1: sp0.y, act: 'toss' });
    cur = { p: { x: sp0.x, y: sp0.y, z: zS }, t: tS, s: sv, i: si };
    act(sv, si, 'serve', tS, cur.p, { type: st });
    pos[sv][si].t = tS + 0.3;
    var skill = clamp(((srv.serve || 40) - 30) / 60, 0, 1), vS = ({ basic: 11, float: 15, jumpfloat: 17, topspin: 22 })[st] || 15;
    vS *= (0.85 + 0.3 * skill) * ((srv.g || (srv.bd && srv.bd.g)) === 'm' ? 1.12 : 1);
    var serveT = function (tp) { return st === 'sky' ? spTh(zS, tp.z, 12.5 + rr(0, 2.5)) : spTv(cur.p, tp, vS); };
    // the serving team gets into its spots: the blocker to the net, the server in after the serve
    var e1 = ev[1] || {};
    if (e1.a === 'serr') {
      var zt = spZonePt(cs[rc], e1.zone, 0), L1 = spLoc(cs[rc], zt);
      var out = e1.out === 'long' ? spP(cs[rc], rr(8.4, 9.6), clamp(L1.v, -3.5, 3.5)) : e1.out === 'wide' ? spP(cs[rc], rr(4, 7), (L1.v >= 0 ? 1 : -1) * rr(4.3, 5)) : null;
      if (out) land(out, serveT(out), 'serr', 1, true);
      else { var nz = spP(cs[sv], 0.05, clamp(L1.v * -1, -3, 3), net - rr(0.15, 0.6)); land(nz, spTv(cur.p, nz, vS) , 'serr', 1, false); }
      k = 2;
    } else if (e1.a === 'ace' || e1.a === 'shank' || e1.a === 'pass') {
      var ri = e0.ti, zp = spZonePt(cs[rc], e0.zone || 'body', ri, e0.wside);
      if (e1.a === 'ace') {
        var B1 = Bd[rc][ri];
        if (e1.let) { var lp = spP(cs[rc], rr(0.3, 0.9), rr(-2.5, 2.5)), tape = { x: 0, y: lp.y * 0.6, z: net + 0.03 }, ft = fly(tape, serveT(tape), 'let', 1, false); cur = { p: tape, t: cur.t + ft.T, s: sv, i: si }; land(lp, spTh(tape.z, 0, tape.z + 0.25), 'ace', 1, false).rb = 1; }   // rb: the ball starts at the net (off the tape or a block), so it has no net to clear
        else {
          var tA = serveT(zp), P1 = pos[rc][ri], dd = spDist(P1, zp), need = 0.9 + spCovered(B1, tA - B1.react - 0.1);
          if (dd < need + 0.3) { var ux = (zp.x - P1.x) / (dd || 1), uy = (zp.y - P1.y) / (dd || 1); if (dd < 0.01) { ux = 0; uy = 1; } zp = { x: P1.x + ux * (need + rr(0.3, 0.8)), y: P1.y + uy * (need + rr(0.3, 0.8)), z: 0 }; var Lz = spLoc(cs[rc], zp); Lz.u = clamp(Lz.u, 0.5, 7.9); Lz.v = clamp(Lz.v, -3.95, 3.95); zp = spP(cs[rc], Lz.u, Lz.v); }
          go(rc, ri, zp.x, zp.y, cur.t + B1.react + 0.1, cur.t + serveT(zp), 'chase');
          land(zp, serveT(zp), 'ace', 1, true);
        }
        k = 2;
      } else {
        zp.z = rr(0.6, 0.9);
        meet(rc, ri, zp, zp.z, serveT(zp), e1.a === 'shank' ? 'shank' : 'pass', 1, 0.9, { clear: true, extra: e1.a === 'pass' ? { q: e1.q } : null });
        if (e1.a === 'shank') { var so = spP(cs[rc], rr(7.5, 11), (R() < 0.5 ? -1 : 1) * rr(4.2, 7)); land(so, spTh(cur.p.z, 0, rr(2.5, 4.5)), 'shank', 1, false); k = 2; }
        else k = 1;
      }
      // the serving team's blocker steps to the net (or the server runs in if she blocks)
      var b0 = pos[sv][blS], bt = spP(cs[sv], 1.2, 0);
      go(sv, blS, bt.x, bt.y, blS === si ? tS + 0.3 : 0, tS + 2.5, blS === si ? 'run in' : 'set');
      var df = 1 - blS, dt = spP(cs[sv], 5.5, 0); go(sv, df, dt.x, dt.y, df === si ? tS + 0.3 : 0, tS + 3, 'run in');
    } else k = 1;
    // after the serve: contacts in pairs, each flight ends where the next player can reach it
    while (k < n && cur && cur.s >= 0) {
      var e = ev[k], s = e.s, nx = ev[k + 1] || null;
      if (e.a === 'pass' || e.a === 'dig') {
        // the outgoing ball: to the setter, over the net, or up for a joust
        var q = e.q, ownCs = cs[s], over = nx && nx.a === 'over', jn = over ? ev[k + 2] : nx;
        if (e.a === 'dig' && !e.joust && nx && nx.a !== 'over' && nx.a !== 'joust') {   // transition: the team that just attacked gets back into its defence
          var os3 = 1 - s, ob3 = spBlocker(T, os3, plan, ev), tb3 = spP(cs[os3], 1.2, 0), td3 = spP(cs[os3], 5.5, 0);
          go(os3, ob3, tb3.x, tb3.y, cur.t + Bd[os3][ob3].react, cur.t + 2.5, 'run in');
          go(os3, 1 - ob3, td3.x, td3.y, cur.t + Bd[os3][1 - ob3].react, cur.t + 3, 'run in');
        }
        if (over) {
          var os = 1 - s, oi = jn && jn.a === 'attack' ? jn.i : 0, op = spP(cs[os], rr(0.6, 1.6), spLoc(cs[os], pos[os][oi]).v * 0.6), Bo = Bd[os][oi];
          op.z = Math.min(Bo.touch * 0.95, rr(2.2, 2.8));
          meet(os, oi, op, op.z, overT(os, oi, op, k + 2, spTh(cur.p.z, op.z, Math.max(net + 0.6, op.z + rr(0.4, 1.4)))), 'attack', k + 2, 1.0, { clear: true, prep: 0.3, extra: { over: true } });
          k += 2; continue;
        }
        if (e.shank && e.lost) { var sl = spP(ownCs, rr(8.5, 11), (R() < 0.5 ? -1 : 1) * rr(4.5, 7)); land(sl, spTh(cur.p.z, 0, rr(3.5, 6)), 'shank', k, false); break; }
        if (!nx) { stop(cur.t + 1); break; }
        if (nx.a === 'joust') { k++; continue; }
        var to = nx.a === 'set' ? nx : nx.a === 'attack' ? nx : null;
        if (!to) { k++; continue; }
        var ti = to.i, tight = e.tight || (nx.a === 'attack' && nx.opt), ideal, apex;
        if (e.shank) { ideal = spP(ownCs, rr(6.5, 9), (R() < 0.5 ? -1 : 1) * rr(3, 4.6)); apex = rr(5, 7); }
        else if (e.touch) { ideal = spP(ownCs, rr(1, 2), spLoc(ownCs, cur.p).v * 0.7); apex = rr(3.2, 4.2); }
        else if (tight) { ideal = spP(ownCs, rr(0.3, 0.6), rr(-0.8, 0.8)); apex = rr(4.2, 5); }
        else if (q === 2) { ideal = spP(ownCs, rr(1.3, 2), rr(-0.5, 0.5)); apex = rr(4.6, 5.6); }
        else if (q === 1) { ideal = spP(ownCs, rr(2.5, 3.6), rr(-1.8, 1.8)); apex = rr(3.8, 4.8); }
        else { ideal = spP(ownCs, rr(3.5, 6), rr(-3.2, 3.2)); apex = rr(2.6, 6); }
        var zc = nx.a === 'attack' ? Bd[s][ti].touch * 0.95 : nx.js ? Bd[s][ti].touch * 0.9 : nx.hand ? Bd[s][ti].h + 0.3 : 1.0;
        ideal.z = zc;
        var tPass = cur.t;
        meet(s, ti, ideal, zc, spTh(cur.p.z, zc, apex), nx.a === 'set' ? 'set' : 'attack', k + 1, e.shank ? 1.4 : 0.8, { prep: nx.a === 'attack' ? 0.4 : 0.2, rec: 0.35, extra: nx.a === 'set' ? { sq: nx.sq, hand: !!nx.hand } : { opt: true } });
        // transition: while the pass is in the air, the hitter gets to where her approach starts, so she can hit at the net
        var ha = nx.a === 'set' ? ev[k + 2] : null;
        if (ha && ha.a === 'attack' && ha.s === s && !ha.over && ha.shot !== 'free') {
          var hl = spLoc(cs[s], spHitPt(cs[s], ha.i, nx.sq)), ht = spP(cs[s], hl.u + 2.4, hl.v);
          go(s, ha.i, ht.x, ht.y, tPass + Bd[s][ha.i].react, cur.t, 'transition');
        }
        k += 1; continue;
      }
      if (e.a === 'set') {
        if (!nx) { stop(cur.t + 1); break; }
        if (e.sq === 'bhe' || nx.a === 'whistle') { stop(cur.t + 0.6); break; }
        if (nx.a === 'attack' && nx.over) {
          var os2 = nx.s, oi2 = nx.i, op2 = spP(cs[os2], rr(0.5, 1.4), spLoc(cs[os2], pos[os2][oi2]).v * 0.6);
          op2.z = Math.min(Bd[os2][oi2].touch * 0.95, rr(2.3, 2.9));
          meet(os2, oi2, op2, op2.z, overT(os2, oi2, op2, k + 1, spTh(cur.p.z, op2.z, Math.max(net + 0.8, op2.z + 1))), 'attack', k + 1, 1.0, { clear: true, prep: 0.3, extra: { over: true } });
          k += 1; continue;
        }
        if (nx.a !== 'attack') { k++; continue; }
        // the hitter: back off, approach, jump; the ball meets her at the top
        var hi = nx.i, hp = spHitPt(cs[s], hi, nx.shot === 'free' ? 'off' : e.sq), HB = Bd[s][hi], zh = nx.shot === 'free' ? rr(1, 2.2) : HB.touch * 0.97;
        var aps = spLoc(cs[s], hp), a0 = spP(cs[s], aps.u + 2.4, aps.v), Ts = spTh(cur.p.z, zh, e.sq === 'perfect' ? rr(4.8, 5.8) : e.sq === 'good' ? rr(4.3, 5.2) : rr(3.6, 4.6)), tc = cur.t + Ts;
        if (nx.shot !== 'free') {
          go(s, hi, a0.x, a0.y, cur.t, tc - 0.95, 'back off');
          var a1 = spP(cs[s], aps.u + 0.6, aps.v); go(s, hi, a1.x, a1.y, tc - 0.95, tc - 0.42, 'approach');
          hp.z = zh; meet(s, hi, hp, zh, Ts, 'attack', k + 1, 0.6, { planned: true, prep: 0, rec: 0.6, move: 'jump', extra: { shot: nx.shot, dir: nx.dir } });
        } else { hp.z = zh; meet(s, hi, hp, zh, Ts, 'attack', k + 1, 0.9, { prep: 0.2, extra: { shot: 'free' } }); }
        // the setter covers behind the hitter
        var sc0 = spP(cs[s], aps.u + 2.2, aps.v * 0.5); go(s, e.i, sc0.x, sc0.y, cur.t - Ts + 0.4, cur.t, 'cover');
        k += 1; continue;
      }
      if (e.a === 'attack') {
        var ds = 1 - s, dcs = cs[ds], hP = cur.p, hB = Bd[s][e.i], bi = e.bi != null ? e.bi : spBlocker(T, ds, plan, ev);
        var call = e.call || 'line', CS = CALLSET[call] || CALLSET.line, bz = CS[0], dz = CS[1];
        var eAt = e.spAt || {}, ovOf = function (key) { return eAt[key] || (plan.spAt && plan.spAt[key]) || null; };
        if (e.miss) { if (call === 'pull') { bz = 'line'; dz = 'lineHole'; } else dz = bz === 'line' ? 'lineHole' : 'crossHole'; }
        var tHit = cur.t, tSet = tHit - 1.4;
        for (var q2 = fl.length - 1; q2 >= 0; q2--) if (fl[q2].ev < k) { tSet = fl[q2].t0; break; }
        // defenders: the blocker to the net in the path the call takes away (or off it for a pull), the digger to her spot
        var bov0 = ovOf('d' + ds + bi), free = e.shot === 'free', jumpB = !free && bz !== 'none' && !(bov0 && bov0.u > 1.2);   // a blocker who chose to play back doesn't jump at the net
        if (jumpB) {
          var bov = ovOf('d' + ds + bi), bp = bov ? spP(dcs, bov.u, bov.v) : spBlockPt(dcs, hP, bz), late = e.late ? 0.15 : 0;
          go(ds, bi, bp.x, bp.y, tSet + Bd[ds][bi].react, tHit - 0.3 + late, 'shuffle');
          var bj0 = Math.max(tHit - 0.3 + late, pos[ds][bi].t), bj1 = Math.max(bj0 + 0.3, tHit + 0.45);
          segs[ds][bi].push({ t0: bj0, t1: bj1, x0: pos[ds][bi].x, y0: pos[ds][bi].y, x1: pos[ds][bi].x, y1: pos[ds][bi].y, act: 'block' });
          pos[ds][bi].t = bj1 + 0.3;
          act(ds, bi, 'block jump', bj0, { x: pos[ds][bi].x, y: pos[ds][bi].y, z: Bd[ds][bi].touch }, { call: call });
        } else {
          var pov = ovOf('d' + ds + bi), pb = pov ? spP(dcs, pov.u, pov.v) : spDefPt(dcs, hP.y, 'split', true); go(ds, bi, pb.x, pb.y, tSet + Bd[ds][bi].react, tHit - 0.1, 'pull');
        }
        var dI = 1 - bi, dov = ovOf('d' + ds + dI), dp = dov ? spP(dcs, dov.u, dov.v) : spDefPt(dcs, hP.y, bz === 'none' ? 'split' : dz, false);
        go(ds, dI, dp.x, dp.y, tSet + Bd[ds][dI].react, tHit - 0.1, 'defend');
        var hard = !free && SWINGS.indexOf(e.dir) >= 0 && !e.soft, dir = e.dir || 'cross';
        var T0fn = function (c) { return free ? spTh(hP.z, 0.8, rr(3.6, 4.6)) : spShotT(hP, c, dir, e.soft, net, hB); };
        // Dec 9 (drawing only, Eli: "she just lets the ball fly by"): a kill the digger was in time for. The engine decided the
        // hitter won (too hard or too well placed to control), so she plays it and it comes off her arms: a hard-driven ball
        // flies off out of the court, a shot drops to the sand beside her. 'beat' is a contact with no event of its own.
        var beaten = function (c0, Tk) {
          var kd2 = nx.ti != null ? nx.ti : dI, P = pos[ds][kd2], B2 = Bd[ds][kd2], ideal, Tc;
          if (hard) {   // where she meets it: on its path, as near her as she can get in time
            var dx = c0.x - hP.x, dy = c0.y - hP.y, L2 = dx * dx + dy * dy || 1e-6, f = clamp(((P.x - hP.x) * dx + (P.y - hP.y) * dy) / L2, 0.35, 1);
            ideal = { x: hP.x + dx * f, y: hP.y + dy * f, z: clamp(hP.z * (1 - f), 0.35, Math.min(1.3, B2.reach)) }; Tc = Math.max(0.12, Tk * f);
          } else { ideal = { x: c0.x, y: c0.y, z: rr(0.25, 0.6) }; Tc = Tk; }
          meet(ds, kd2, ideal, ideal.z, Tc, 'beat', k + 1, hard ? 0.9 : 1.5, { clear: true, prep: 0.1, rec: 0.6, extra: { hard: hard } });
          var Lb = spLoc(dcs, cur.p), out;
          if (hard) { out = spP(dcs, clamp(Lb.u + rr(2.5, 4.5), 8.6, 11.5), clamp(Lb.v + (Lb.v >= 0 ? 1 : -1) * rr(1, 3.5), -7, 7)); land(out, spTh(cur.p.z, 0, cur.p.z + rr(1.2, 2.6)), 'shank', k + 1, false); }
          else { var an = R() * Math.PI * 2, rd = rr(0.7, 1.4); out = spP(dcs, clamp(Lb.u + Math.cos(an) * rd, 0.3, 7.8), clamp(Lb.v + Math.sin(an) * rd, -3.85, 3.85)); land(out, spTh(cur.p.z, 0, cur.p.z + rr(0.3, 0.8)), 'kill', k + 1, false); }
        };
        if (!nx) { stop(tHit + 1); break; }
        if (nx.a === 'whistle' || nx.a === 'net') { stop(tHit + 0.6); break; }
        if (nx.a === 'kill') {
          var kd = nx.ti != null ? nx.ti : dI, base = e.aim ? spP(dcs, e.aim.u, e.aim.v) : spShotPt(dcs, hP.y, dir), lp2;
          if (nx.tool) {   // off the blocker's hands at the net, then out wide (it used to fly straight out from the hitter's hand)
            var tb = { x: spS(dcs) * 0.05, y: pos[ds][bi].y + rr(-0.3, 0.3), z: Math.min(Bd[ds][bi].touch - 0.05, Math.max(net + 0.1, hP.z - 0.2)) };
            fly(tb, 0.07, 'tool', k + 1, false); cur = { p: tb, t: tHit + 0.07, s: ds, i: bi };
            lp2 = spP(dcs, rr(-1, 4), (hP.y >= 0 ? 1 : -1) * rr(4.6, 6.5)); land(lp2, spTv(tb, lp2, 12), 'tool', k + 1, false).rb = 1;
          }
          else {
            var pick0 = landFor(dcs, base, ds, kd, T0fn, nx.tch ? 'touch' : 'kill', hard ? 0.9 : 1.5, hard && !nx.tch ? hP : null), c0 = pick0.c;
            if (nx.close) { var Lc = spLoc(dcs, c0); if (Math.abs(Lc.v) > 2.5) Lc.v = (Lc.v > 0 ? 1 : -1) * 3.97; else Lc.u = 7.97; c0 = spP(dcs, Lc.u, Lc.v); }
            var Tk = T0fn(c0);
            if (!nx.tch && pick0.sl >= -0.08) beaten(c0, Tk);   // every spot near the shot is in her reach: she gets there and it beats her
            else {
              go(ds, kd, c0.x, c0.y, tHit + Bd[ds][kd].react, tHit + Tk, nx.tch ? 'dive' : 'chase');
              land(c0, Tk, 'kill', k + 1, true);
            }
          }
          break;
        }
        if (nx.a === 'aerr') {
          var sg = hP.y >= 0 ? 1 : -1, ep;
          if (nx.ant) ep = { x: 0, y: (dir === 'line' ? sg : -sg) * 4, z: net + rr(0.15, 0.6) };
          else if (dir === 'poke' || (dir === 'cut' && R() < 0.5)) ep = { x: spS(cs[s]) * 0.02, y: hP.y + rr(-0.6, 0.6), z: net - rr(0.1, 0.5) };
          else {
            var ou = dir === 'middle' || dir === 'roll' || (dir === 'cross' && R() < 0.4) ? rr(8.15, 9.3) : rr(4.5, 7.5);
            var ov = ou > 8 ? rr(-3, 3) : (dir === 'line' || dir === 'highline' ? sg : -sg) * rr(4.1, 4.9);
            if (nx.close) { if (ou > 8) ou = rr(8.04, 8.2); else ov = (ov > 0 ? 1 : -1) * rr(4.03, 4.2); }
            if (dir === 'cut') { ou = rr(1.2, 3); ov = -sg * rr(4.1, 4.8); }
            ep = spP(dcs, ou, ov);
          }
          land(ep, Math.max(0.15, T0fn(ep)), 'aerr', k + 1, ep.z === 0 && !nx.ant);
          break;
        }
        if (nx.a === 'block') {
          var bh = { x: spS(dcs) * 0.05, y: pos[ds][bi].y + rr(-0.3, 0.3), z: Math.min(Bd[ds][bi].touch - 0.05, Math.max(net + 0.1, hP.z - 0.2)) };
          var fb = fly(bh, 0.07, 'block', k + 1, false); cur = { p: bh, t: tHit + 0.07, s: ds, i: bi };
          act(ds, bi, 'block', cur.t, bh);
          if (nx.cover) {
            var cv = ev[k + 2], ci = cv && cv.a === 'dig' ? cv.i : partner(e.i), cp = spP(cs[s], rr(1.2, 3), spLoc(cs[s], hP).v * 0.7);
            cp.z = rr(0.4, 0.9);
            meet(s, ci, cp, cp.z, spTh(bh.z, cp.z, rr(2.8, 3.8)), 'dig', k + 2, 1.4, { rec: 0.5, extra: { cover: true } });
            fl[fl.length - 1].rb = 1;
            k += 2; continue;
          }
          var dpb = spP(cs[s], rr(0.3, 1.6), bh.y + rr(-0.8, 0.8)); land(dpb, spTh(bh.z, 0, bh.z + 0.05), 'stuff', k + 1, false);
          break;
        }
        if (nx.a === 'dig' && nx.touch) {
          var th = { x: spS(dcs) * 0.05, y: pos[ds][nx.i].y + rr(-0.3, 0.3), z: Math.min(Bd[ds][nx.i].touch - 0.05, Math.max(net + 0.1, hP.z - 0.2)) };
          fly(th, 0.07, 'touch', k + 1, false); cur = { p: th, t: tHit + 0.07, s: ds, i: nx.i };
          act(ds, nx.i, 'dig', cur.t, th, { q: nx.q, touch: true });
          k += 1; continue;
        }
        if (nx.a === 'dig') {
          var di = nx.i, base2 = e.aim ? spP(dcs, e.aim.u, e.aim.v) : spShotPt(dcs, hP.y, dir), rad = nx.dive ? 1.9 : hard ? 0.9 : 1.4;
          var pk = free ? { c: spP(dcs, rr(3, 5), rr(-1.5, 1.5)) } : landFor(dcs, base2, ds, di, T0fn, 'dig', rad), c1 = pk.c;
          c1.z = nx.dive ? rr(0.1, 0.35) : hard ? rr(0.4, 0.8) : rr(0.5, 1.1);
          meet(ds, di, c1, c1.z, T0fn(c1), 'dig', k + 1, rad, { clear: true, prep: nx.dive ? 0 : 0.15, rec: nx.dive ? 1.0 : 0.35, move: nx.dive ? 'dive' : 'move', extra: { q: nx.q, dive: !!nx.dive } });
          k += 1; continue;
        }
        k++; continue;
      }
      if (e.a === 'joust') {
        // the ball over the tape: one player from each side meets it at the top
        var jy = clamp(cur.p.y, -3.5, 3.5), jz = Math.min(Bd[e.s][e.i].touch, Bd[1 - e.s][e.bi].touch) * 0.98, jp = { x: 0, y: jy, z: jz };
        var pa = spP(cs[e.s], 0.35, spLoc(cs[e.s], { x: 0, y: jy }).v), pb2 = spP(cs[1 - e.s], 0.35, spLoc(cs[1 - e.s], { x: 0, y: jy }).v);
        // the ball hangs long enough for both to get there (the events say they met it)
        var needJ = function (s2, i2, tp) { var P2 = pos[s2][i2], B2 = Bd[s2][i2]; return Math.max(P2.t - cur.t, B2.react) + spMoveT(B2, spDist(P2, tp)) + 0.4; };
        var Tj = Math.max(spTh(cur.p.z, jz, Math.max(jz + 0.5, net + 0.8)), needJ(e.s, e.i, pa), needJ(1 - e.s, e.bi, pb2));
        go(e.s, e.i, pa.x, pa.y, cur.t + Bd[e.s][e.i].react, cur.t + Tj - 0.35, 'move');
        go(1 - e.s, e.bi, pb2.x, pb2.y, cur.t + Bd[1 - e.s][e.bi].react, cur.t + Tj - 0.35, 'move');
        var fj = fly(jp, Tj, 'joust', k, false); cur = { p: jp, t: cur.t + Tj, s: e.w, i: e.w === e.s ? e.i : e.bi };
        act(e.s, e.i, 'joust', cur.t, jp); act(1 - e.s, e.bi, 'joust', cur.t, jp, { w: e.w });
        pos[e.s][e.i].t = cur.t + 0.6; pos[1 - e.s][e.bi].t = cur.t + 0.6;
        if (e.up == null || e.up < 0) { var lw = 1 - e.w, lj = spP(cs[lw], rr(0.4, 1.4), clamp(spLoc(cs[lw], jp).v + rr(-1, 1), -3.8, 3.8)); land(lj, spTh(jz, 0, jz + 0.05), 'joust', k, false); break; }
        var jd = ev[k + 1];
        if (jd && jd.a === 'dig') { var jdp = spP(cs[e.up], rr(1, 2.5), clamp(spLoc(cs[e.up], jp).v + rr(-1.5, 1.5), -3.8, 3.8)); jdp.z = rr(0.5, 1); meet(e.up, jd.i, jdp, jdp.z, spTh(jz, jdp.z, jz + rr(0.6, 1.5)), 'dig', k + 1, 1.5, { rec: 0.4, extra: { joust: true } }); k += 1; continue; }
        break;
      }
      if (e.a === 'floor') { var fp = spP(cs[e.s], rr(2, 6), rr(-3, 3)); land(fp, spTh(cur.p.z, 0, cur.p.z + 2), 'floor', k, false); break; }
      k++;
    }
    if (cur && cur.s >= 0) stop(cur.t + 0.8);
    return { v: 1, net: net, cs: cs, seed: seed >>> 0, end: tEnd, start: start, segs: segs, fl: fl, acts: acts, busy: [pos[0].map(function (P) { return P.t; }), pos[1].map(function (P) { return P.t; })] };
  }
  // where a player is at time t, and where the ball is (null before the serve and after it lands)
  function spPosAt(tl, s, i, t) {
    var P = tl.start[s][i], x = P.x, y = P.y, L = tl.segs[s][i];
    for (var j = 0; j < L.length; j++) { var g = L[j]; if (t < g.t0) break; if (t >= g.t1) { x = g.x1; y = g.y1; continue; } var f = (t - g.t0) / ((g.t1 - g.t0) || 1); x = g.x0 + (g.x1 - g.x0) * f; y = g.y0 + (g.y1 - g.y0) * f; break; }
    return { x: x, y: y };
  }
  function spBallAt(tl, t) { for (var j = tl.fl.length - 1; j >= 0; j--) { var f = tl.fl[j]; if (t >= f.t0 && t <= f.t0 + f.T + 1e-9) return spAt(f, t - f.t0); } return null; }

  /* ================= KEY RALLY DECISIONS (Key Rallies K2, hidden): decision points, perception, commitment ================= */
  // In a key rally the career character (manual.kr, us[manual.i]) decides for herself; her partner and the opponents stay on AI.
  // At each of her decision points the engine first draws the AI's choice with exactly the dice an automatic rally uses,
  // then her choice replaces it. So a "human" who picks what the AI picked gets exactly the AI's rally (no manual bonus),
  // and a different choice changes the rally only through what she chose.
  // Decision points: 'receive' (before the serve, where she stands), 'serve' (serve and target), 'set' (technique),
  // 'attack' (shot and aim), 'adjust' (she sees the block commit and may change the shot), 'defend' (the opponents' set
  // is up: her block call and spot, or her defensive spot). What she perceives is drawn once per decision point from its own
  // dice, never the match's: better readers see the opponents' tendencies more clearly, and disguise blurs them.
  function krOn(m) { return !!(m && m.kr); }
  function krMine(m, side, i) { return !!(m && m.kr && side === 0 && i === m.i); }
  var SP_MOVE_ACTS = { move: 1, defend: 1, shuffle: 1, 'run in': 1, set: 1, cover: 1, pull: 1, chase: 1 };
  // Changing direction (one rule for everyone): cancel the speed that isn't going the new way, plus a plant step when reversing.
  function spChangeT(B, vx, vy, ux, uy) {
    var sp = Math.sqrt(vx * vx + vy * vy); if (sp < 1e-3) return 0;
    var c = (vx * ux + vy * uy) / sp;
    return sp * (1 - c) / (2 * B.a) + (c < 0 ? 0.08 : 0);   // straight on: free; sideways: half a stop; reversing: a full stop and a plant step
  }
  // Where and when a player can start a new move toward (tx, ty) at time t0. A run already under way is cut at t0
  // (position from the acceleration profile) and pays the change of direction; contacts, jumps and recovery are waited out.
  function spStartFrom(B, L, busy, P, t0, tx, ty) {
    var g = L.length ? L[L.length - 1] : null;
    if (busy > t0 && g && g.t1 === busy && g.t0 < t0 && SP_MOVE_ACTS[g.act] && Math.abs(tx - g.x1) + Math.abs(ty - g.y1) > 0.05) {
      var dx = g.x1 - g.x0, dy = g.y1 - g.y0, d = Math.sqrt(dx * dx + dy * dy), tau = t0 - g.t0;
      var cov = Math.min(d, spCovered(B, tau)), f = d > 1e-6 ? cov / d : 1, x = g.x0 + dx * f, y = g.y0 + dy * f;
      var vs = Math.min(B.v, B.a * tau), ux = tx - x, uy = ty - y, du = Math.sqrt(ux * ux + uy * uy);
      var w = du > 1e-6 && d > 1e-6 ? spChangeT(B, dx / d * vs, dy / d * vs, ux / du, uy / du) : 0;
      return { x: x, y: y, t: t0 + w, cut: true, f: f, w: w };
    }
    return { x: P.x, y: P.y, t: Math.max(t0, busy), cut: false };
  }
  // the area a player can reach by time t1 when she reacts at t0: her start (team frame) and 32 radii, angle k/32 of a turn in her team's frame
  function spReach(tl, s, i, B, t0, t1, cs) {
    var L = tl.segs[s][i], busy = tl.busy[s][i], P = spPosAt(tl, s, i, Math.max(t0, busy)), sg = spS(cs), r = [], st = null;
    for (var k = 0; k < 32; k++) {
      var a = k / 32 * Math.PI * 2;
      st = spStartFrom(B, L, busy, P, t0, P.x + sg * Math.cos(a) * 3, P.y + sg * Math.sin(a) * 3);
      r.push(Math.round(spCovered(B, t1 - st.t) * 1000) / 1000);
    }
    var C = spLoc(cs, st);
    return { kind: 'reach', u: C.u, v: C.v, r: r, t0: t0, t1: t1 };
  }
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
