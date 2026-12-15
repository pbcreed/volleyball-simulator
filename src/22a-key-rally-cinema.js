  /* ---------- Key Rallies K7: the cinematic replay (Eli, 2026-12-07: 1A, 2C, 3B, 4A-4C, 5B-5D, 6A, 7A) ---------- */
  // Adds to the K3R replay (src/22) and Legend (src/24): an action camera that leans toward the next touch, slow motion on
  // her touches and on the rally's turning point, tags that name each of her picks and mark how it went, speed lines,
  // a trail in every attack's shot color, and a line-call close-up when the point ends on a close ball. Looks only: all
  // of it is worked out from the recording (rally.tl and rally.ev) at the replay's start and drawn by replay time, so
  // a replay of one rally is the same frame by frame and no result can change. Timings and sizes live in FX (src/20).
  var KC_BS = { hard: 'hard', roll: 'roll', cut: 'cut', poke: 'tip', soft: 'lob' };
  var KC_KIND = { receive: 'Receive', defend: 'Defense', serve: 'Serve', attack: 'Attack', adjust: 'Adjust', call: 'Call', set: 'Set' };
  function kcAtkBs(kd) {   // the ball's look after an attack: the steps keep their old look, the replay shows the shot (5C)
    if (play && play.tlr && play.tlr.step) return kd === 'hard' ? 'hard' : 'normal';
    return KC_BS[kd] || 'normal';
  }
  // her pick in a few words, for the replay's tag: the technique's short name, else the kind of decision
  function kcPickLbl(d, ch) {
    var o = (d.options || []).filter(function (q) { return ch && q.id === ch.tech; })[0];
    return o ? (KR_SHORT[o.id] || String(o.label).replace(/^\d · /, '')) : (KC_KIND[d.kind] || 'Pick');
  }
  // the camera's aim (2C): the ball, leaning toward where the next touch happens
  function kcLead(R, b) {
    var acts = R.tl.acts, nx = null;
    for (var j = 0; j < acts.length; j++) if (acts[j].t > R.t && acts[j].a !== 'block jump') { nx = acts[j]; break; }
    if (!nx) return b;
    var c = tlrPt(R.tl, nx), k = FX.camLead;
    return { x: b.x + (c.x - b.x) * k, d: b.d + (c.d - b.d) * k, z: b.z + (c.z - b.z) * k };
  }
  // how far a landing is from the nearest line (metres, outside positive), and which line: baseline (|x| 8) or sideline (|y| 4)
  function kcGap(p) {
    var ax = Math.abs(p.x), ay = Math.abs(p.y);
    return ax - 8 > ay - 4 ? { gap: ax - 8, base: true } : { gap: ay - 4, base: false };
  }
  // when the result of a pick shows: the touch after the one her pick steers (a set: the one after her partner's attack),
  // else where the ball came down
  function kcResT(tl, h) {
    var n = h.kind === 'set' ? 2 : 1, k = 0;
    for (var j = 0; j < tl.acts.length; j++) { var a = tl.acts[j]; if (a.t <= h.t + 1e-6 || a.a === 'block jump') continue; if (k++ === n) return a.t; }
    var lf = tl.fl[tl.fl.length - 1]; return lf ? lf.t0 + lf.T : tl.end;
  }
  var KC_SWITCH = ['Smart!', 'Nice switch!', 'Good eyes!', 'There you go!'];
  var KC_CHEER = ['Knew it!', 'Great read!', 'Called it!', 'Nice eyes!', 'You saw that!', 'All day!'];
  // everything K7 needs, worked out once when the replay starts
  function kcPlan(R) {
    var r = R.r, tl = R.tl, me = play.krCi || 0, EV = tlrEvs(r, tl), win = r.win, slow = [], tags = [];
    var hero = function (t) { return (R.heroes || []).some(function (h) { return Math.abs(h.t - t) < 1e-6; }); };
    // 4B: a short slow-down at each of her own contacts
    // no slow motion on her touches or the turning point any more (Eli, Dec 7: shorter key rallies); hero shots and the line call keep theirs
    // Eli, Dec 13: the replay runs at normal pace and slows only for the moment. Long and deep for a hard swing, a block or a
    // strong dig; brief and light for a cut, roll, poke or soft swing. By the recording's own touches, never the dice.
    tl.acts.forEach(function (a, j) {
      var e = EV[j]; if (!e || a.a === 'block jump') return;
      var big = a.a === 'block' || (a.a === 'attack' && swKind(e) === 'hard') || ((a.a === 'dig' || a.a === 'pass') && (e.hard || e.great));
      var fin = a.a === 'attack' && !big && (/^(roll|cut|poke|highline|soft|tip)$/.test(e.dir || '') || swKind(e) !== 'hard');
      if (big) slow.push({ t0: a.t - FX.slowBigPre, t1: a.t + FX.slowBigPost, k: FX.slowBig });
      else if (fin) slow.push({ t0: a.t - FX.slowSoftPre, t1: a.t + FX.slowSoftPost, k: FX.slowSoft });
    });
    // Eli, Dec 14: when Lily sees the block and changes her pick, her partner says so as she swings
    tl.acts.forEach(function (a, j) {
      var e = EV[j]; if (!e || a.a !== 'attack' || !(a.s === 0 && a.i === me) || !e.adj) return;
      var mate0 = arena.sides[0][1 - me]; if (mate0) tags.push({ pl: mate0, txt: KC_SWITCH[(play.ri + j) % KC_SWITCH.length], t0: a.t, t1: a.t + 1.3, res: Infinity, good: null, stamp: 'cheer', ping: true });   // Eli, Dec 14 (1F, 2A): her partner says it as she swings
    });
    // 4C: the turning point, the touch that decided the rally (not hers, not a hero shot): an error, a touch the losing
    // side got poorly, else the winners' last dig that kept the rally alive
    var best = null;
    tl.acts.forEach(function (a, j) {
      var e = EV[j]; if (!e || (a.s === 0 && a.i === me) || hero(a.t)) return;
      var nx = r.ev[r.ev.indexOf(e) + 1], sc = 0;
      if (a.a === 'attack' && nx && (nx.a === 'aerr' || nx.a === 'net') && a.s !== win) sc = 3;
      else if ((a.a === 'pass' || a.a === 'dig') && e.q === 0 && a.s !== win) sc = 2;
      else if (a.a === 'set' && (e.sq === 'off' || e.sq === 'over') && a.s !== win) sc = 2;
      else if (a.a === 'dig' && a.s === win) sc = 1;
      if (sc && (!best || sc >= best.sc)) best = { sc: sc, a: a };
    });
    if (best) {
      var ta = best.a, tp = arena.sides[ta.s] && arena.sides[ta.s][ta.i];
      if (tp) tags.push({ pl: tp, txt: 'Turning point', t0: ta.t - 0.3, t1: ta.t + 1.1, res: Infinity, good: null, turn: true });
    }
    R.turn = best ? best.a : null;
    // 3B: a tag by her for each of her picks, marked when its result shows
    var hist = play.krLast === play.ri && play.krHist ? play.krHist : [], her = arena.sides[0][me];
    // two picks at one instant (a set call of "Attack on two", then the swing itself) show together, the later one nearest her;
    // a tag otherwise ended where it began and never showed
    hist.forEach(function (h, j) {
      var fb = krOutcome({ ci: me }, h, r.ev, tl, 0), res = kcResT(tl, h), nx = null, row = 0;
      for (var q = j + 1; q < hist.length && !nx; q++) { if (hist[q].t > h.t + 1e-6) nx = hist[q]; else row++; }
      tags.push({ pl: her, txt: fb && fb.swTo ? fb.swTo : h.lbl || KC_KIND[h.kind] || 'Pick', t0: h.t, t1: nx ? Math.min(nx.t, res + 1) : res + 1.2, res: res, good: fb ? fb.good : null, row: row });
      // Eli, Dec 10 (6B, 6C): her read came true and her own touch won the ball: a stamp by her, a word from her partner,
      // and the crowd (kcDraw). No slow motion (Dec 7). Which word: by the rally and the pick, never the dice.
      if (fb && fb.read === true && fb.mine && isFinite(res)) {
        var mate = arena.sides[0][1 - me];
        tags.push({ pl: her, txt: 'Read it!', t0: res, t1: res + 1.5, res: Infinity, good: null, row: row + 1, stamp: 'read' });
        if (mate) tags.push({ pl: mate, txt: KC_CHEER[(play.ri * 3 + j) % KC_CHEER.length], t0: res + 0.25, t1: res + 1.6, res: Infinity, good: null, stamp: 'cheer' });
      }
    });
    // 5D: the line call, when the point ends on a close ball (the engine's own call: in for a kill, out for an attack error)
    var last = r.ev[r.ev.length - 1], lf = tl.fl[tl.fl.length - 1];
    R.call = null;
    if (last && last.close && !last.ant && (last.a === 'kill' || last.a === 'aerr') && lf) {
      var lp = spAt(lf, lf.T), g = kcGap(lp);
      R.call = { t: lf.t0 + lf.T, inn: last.a === 'kill', gap: g.gap, base: g.base, left: tlrPt(tl, lp).x < NETX };
      slow.push({ t0: R.call.t - 0.05, t1: R.call.t + 0.2, k: FX.slowCall });
    }
    R.slow = slow; R.tags = tags;
  }
  // 4B, 4C, 5D: the replay's speed at its current moment (eases in and out over 0.06 s)
  function kcPace(cs) {
    var R = play && play.tlr; if (!R || R.step || !R.slow) return cs;
    var s = 1;
    R.slow.forEach(function (w) { if (R.t < w.t0 || R.t > w.t1) return; var f = Math.min(1, (R.t - w.t0) / 0.06, (w.t1 - R.t) / 0.06); s = Math.min(s, 1 - (1 - w.k) * f); });
    return Math.min(cs, s);
  }
  // 5B: speed lines behind a hard-hit ball and behind anyone running flat out (not with reduced motion)
  function kcItems(items) {
    var R = play.tlr; if (!R.motion) return;
    var white = '#FFFFFF';
    if (arena.ball && arena.bs === 'hard' && arena.trail && arena.trail.length > 2) {
      var tr = arena.trail, b0 = proj(tr[tr.length - 3].x, tr[tr.length - 3].d, tr[tr.length - 3].z), b1 = proj(arena.ball.x, arena.ball.d, arena.ball.z);
      var dx = b1.x - b0.x, dy = b1.y - b0.y, L = Math.sqrt(dx * dx + dy * dy);
      if (L > 2) items.push({ d: clamp(arena.ball.d, 0, 1) - 0.0005, draw: function () {
        var ux = dx / L, uy = dy / L;
        // Eli, Dec 14: a hard ball must feel fast. Five streaks, longer the faster it moves, and a hot core right behind it
        var sp = Math.min(2.2, 0.8 + L / 14);
        [[-6, 8], [-3, 16], [0, 26], [3, 16], [6, 8]].forEach(function (q, i) {
          var ox = -uy * q[0], oy = ux * q[0], sx = b1.x - ux * 5 + ox, sy = b1.y - 1 - uy * 5 + oy, ln = Math.round(q[1] * sp);
          cx.globalAlpha = i === 2 ? 0.8 : 0.5; line(sx, sy, sx - ux * ln, sy - uy * ln, i === 2 ? tok('--fx-hard') : white);
        });
        cx.globalAlpha = 1;
      } });
    }
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) {
      var spd = Math.abs(pl.vx || 0) + Math.abs(pl.vd || 0) * 110; if (pl.air || spd < FX.speedRun) return;
      var dir = -Math.sign(pl.vx || 0) || (pl.side === 0 ? -1 : 1), f = proj(pl.x, pl.d, 0);
      items.push({ d: pl.d - 0.0005, draw: function () {
        cx.globalAlpha = 0.5;
        [[9, 7], [14, 9], [19, 6]].forEach(function (q) { var x0 = Math.round(f.x + dir * 6); px(cx, dir > 0 ? x0 : x0 - q[1], Math.round(f.y) - q[0], q[1], 1, white); });
        cx.globalAlpha = 1;
      } });
    }); });
  }
  // 3B, 4C, 5D: drawn at a fixed size over the camera's zoom
  function kcDraw() {
    var R = play.tlr; if (!R || !R.tags) return;
    var vm = arena.vm || [2, 0, 0, 2, 0, 0], at = function (x, d, z) { var p = proj(x, d, z); return { x: (vm[0] * p.x + vm[4]) / 2, y: (vm[3] * p.y + vm[5]) / 2 }; };
    cx.save(); cx.setTransform(2, 0, 0, 2, 0, 0);
    var ink = tok('--ink'), gold = tok('--sand'), hero = lgShow() && lgFocus();
    R.tags.forEach(function (g) {
      if (R.t < g.t0 || R.t >= g.t1 || hero) return;   // a Legend hero shot has the screen to itself
      var p = at(g.pl.x, g.pl.d, (g.pl.jh || 0) + 27), done = R.t >= g.res && g.good != null;
      cx.font = '6px "Press Start 2P", monospace'; cx.textAlign = 'left';
      var txt = g.txt.toUpperCase(), tw = Math.ceil(cx.measureText(txt).width), w = tw + 6 + (done ? 9 : 0), x0 = Math.round(clamp(p.x - w / 2, 2, W - w - 2)), y0 = Math.round(clamp(p.y - 11 - 13 * (g.row || 0), 2, H - 13));
      var edge = g.turn || g.stamp === 'cheer' ? '#FFFFFF' : g.stamp ? tok('--good') : gold;
      if (g.ping && !g.fired) { g.fired = true; if (speed < 8) sfx('tap', 0.8); }   // the soft ping of a switch (1F)
      if (g.stamp === 'read' && !g.fired) { g.fired = true; arena.crowdOoh = performance.now(); if (speed < 8) sfx('clap', 0.7); }   // 6C: the crowd reacts once
      px(cx, x0 - 1, y0 - 1, w + 2, 12, edge); px(cx, x0, y0, w, 10, ink);
      cx.fillStyle = pal(edge); cx.fillText(txt, x0 + 3, y0 + 8);
      if (done) {   // the mark: a green check or a red cross
        var mx = x0 + tw + 5, ok = g.good === true;
        px(cx, mx, y0 + 1, 8, 8, tok(ok ? '--good' : '--fx-hard'));
        (ok ? [[1, 4], [2, 5], [3, 6], [4, 5], [5, 4], [6, 3], [6, 2]] : [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [6, 1], [5, 2], [2, 5], [1, 6]]).forEach(function (q) { px(cx, mx + q[0], y0 + 1 + q[1], 1, 1, ink); });
      }
    });
    if (R.call && R.t >= R.call.t) kcCallDraw(R.call, Math.min(1, (R.t - R.call.t) / 0.05));
    cx.restore();
  }
  // 5D: the line-call close-up, like a challenge replay: the mark in the sand at 110 px a metre, next to the line.
  // The mark agrees with the engine's call: an "in" ball overlaps the line (the line is part of the court); an "out"
  // ball is drawn clear of it by the recorded distance.
  function kcCallDraw(c, a) {
    var w = 92, h = 74, x0 = c.left ? W - w - 6 : 6, y0 = H - h - 6, S = 110, ink = tok('--ink'), sand = PAL_RAMP.sand[0], gold = tok('--sand');
    var lineC = LINEC[scene().lines] || tok('--up'), ly = y0 + 50, lw = Math.round(0.05 * S), r = Math.round(0.105 * S);
    var off = clamp(c.inn ? c.gap : 0.025 + 0.105 + Math.max(0.02, c.gap), -0.2, 0.33), my = Math.round(ly - off * S), mxc = x0 + Math.round(w / 2);
    cx.globalAlpha = a;
    px(cx, x0 - 2, y0 - 2, w + 4, h + 4, ink); px(cx, x0, y0 + 10, w, h - 10, sand);
    cx.font = '6px "Press Start 2P", monospace'; cx.textAlign = 'left'; cx.fillStyle = pal(gold); cx.fillText('LINE CALL', x0 + 2, y0 + 8);
    px(cx, x0, ly - Math.floor(lw / 2), w, lw, lineC);   // the line; the court is below it
    for (var dy = -r; dy <= r; dy++) {   // the ball's print: pressed sand with a darker rim
      var hw = Math.round(Math.sqrt(r * r - dy * dy) * 1.15), yy = my + dy; if (yy < y0 + 10 || yy >= y0 + h) continue;
      px(cx, mxc - hw, yy, hw * 2 + 1, 1, PAL_RAMP.sand[2]); if (Math.abs(dy) < r - 1) px(cx, mxc - hw + 2, yy, Math.max(1, hw * 2 - 3), 1, PAL_RAMP.sand[1]);
    }
    cx.globalAlpha = a;
    var word = c.inn ? 'IN' : 'OUT', col = tok(c.inn ? '--good' : '--fx-hard');
    cx.font = '8px "Press Start 2P", monospace'; var ww = Math.ceil(cx.measureText(word).width) + 8;
    px(cx, x0 + w - ww - 2, y0 + 12, ww, 13, col); cx.fillStyle = pal(ink); cx.fillText(word, x0 + w - ww + 2, y0 + 22);
    cx.globalAlpha = 1;
  }
  /* ---------- After a key rally (Eli, 2026-12-07) ---------- */
  // the replay is skipped when the point ended on a ball that went out, unless there was a great dig or a long rally
  // (3 or more attacks): the last step already showed it. Read from the recording, so it is the same every time.
  function kcWorth(r) {
    var ev = r.ev || [], last = ev[ev.length - 1], tl = r.tl, lf = tl && tl.fl[tl.fl.length - 1];
    if (ev.some(function (x) { return x.a === 'dig' && x.great; })) return true;
    if (ev.filter(function (x) { return x.a === 'attack'; }).length >= 3) return true;
    if (!last || (last.a !== 'aerr' && last.a !== 'serr')) return true;
    if (last.ant) return false;
    var p = lf && lf.p1; if (!p) return true;
    var inNet = Math.abs(p.x) < 0.4 && Math.abs(p.y) <= 4.05;
    return inNet || !(Math.abs(p.x) > 8 || Math.abs(p.y) > 4);   // into the net, or somehow in: replay as before
  }
  // Eli, Dec 11 (choice 11B): with every rally played by hand (Rallies: Manual), only a big rally gets its replay: a set
  // or match point, a long rally (3 or more attacks) or a great dig, or one where a read of hers came true. The others end
  // on their last step, which already showed the point. Read from the recording and her picks, never the dice.
  function kcBig(r) {
    var ev = r.ev || [];
    if (r.mp || r.sp >= 0) return true;
    if (ev.some(function (x) { return x.a === 'dig' && x.great; }) || ev.filter(function (x) { return x.a === 'attack'; }).length >= 3) return true;
    if (r.krr > 0) return true;
    var hist = play && play.krLast === play.ri && play.krHist ? play.krHist : [];
    return hist.some(function (h) { var f = krOutcome({ ci: play.krCi || 0 }, h, ev, r.tl, 0); return !!(f && f.read === true); });
  }
  // a hard swing's ball off the sand: up and on along its line, a bounce or two, then a short roll. Metres, from the
  // last flight's speed as it lands; kcBounceAt gives the ball's spot a time after landing (null once it has stopped).
  function kcBounce(lf) {
    var e = 0.03, a = spAt(lf, lf.T - e), b = spAt(lf, lf.T), vx = (b.x - a.x) / e, vy = (b.y - a.y) / e, vz = (b.z - a.z) / e;
    return { p: { x: b.x, y: b.y }, vx: vx * FX.bounceFwd, vy: vy * FX.bounceFwd, vz: Math.min(FX.bounceMax, Math.abs(vz) * FX.bounceUp) };
  }
  function kcBounceAt(B, t) {
    if (!(t > 0)) return null;
    var g = 9.81, x = B.p.x, y = B.p.y, vx = B.vx, vy = B.vy, vz = B.vz, left = t;
    for (var n = 0; n < FX.bounceN && vz > 0.3; n++) {
      var T = 2 * vz / g;
      if (left < T) return { x: x + vx * left, y: y + vy * left, z: vz * left - g * left * left / 2 };
      x += vx * T; y += vy * T; left -= T; vz *= FX.bounceLoss; vx *= FX.bounceLoss + 0.2; vy *= FX.bounceLoss + 0.2;
    }
    var k = 3, r = (1 - Math.exp(-k * left)) / k;   // the roll: slows to a stop in the sand
    return { x: x + vx * r, y: y + vy * r, z: 0 };
  }

