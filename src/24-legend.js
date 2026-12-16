  // Legend, all out (Eli, Dec 7: "sports anime", "how people make pixel art moments epic", "stick man fights").
  // The Legend test's camera and effects. Looks only: it reads segments and rallies the engine already decided, draws on
  // top of the court and uses only the cosmetic dice (fxR, fxOne). What each effect copies and why: docs/handoff.md.
  //   hero shot   the hit that ends a big point, or a great dig (in blue): bullet time and silence before contact, a punch-in on the ball, the court
  //               fading around it with focus lines, a two-frame impact frame, a freeze and a written sound effect.
  //               At most one every 18 s of match time for a powerful hit (35 s for others), always on set and match point:
  //               anime keeps its big cuts rare.
  //   tension     set and match point: letterbox bars, the color drains, a heartbeat, an eye close-up of the server.
  //   cut-in      the point card gets the scorer's portrait, faces of the other side reacting, red for a signature move.
  //   on fire     a team on a run of 3 or more burns.
  //   fooled      a red ?! over a defender beaten by a roll or cut shot.
  var LEGEND = { last: -1e9, heroT: -1e9, still: false, bt: null, z: null, imp: null, word: null, tense: null, fire: null, faces: [] };
  function legendReset() {
    LEGEND.last = LEGEND.heroT = -1e9; LEGEND.bt = LEGEND.z = LEGEND.imp = LEGEND.word = LEGEND.tense = LEGEND.fire = null; LEGEND.faces = [];
    LEGEND.still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  // Key rally replays (Eli, Dec 7: "the legends mode should coincide with the key rallies during the replay") always get
  // Legend, whatever the Hype setting: the point's last hit and great digs are hero shots. Its steps don't (no slow motion).
  function lgOn() { if (!play || play.done) return false; if (play.tlr) return !play.tlr.step && !!play.tlr.lg; return !!(play.legend && speed < 8); }
  function lgShow() { return !!(play && (play.tlr ? !play.tlr.step && play.tlr.lg : play.legend)); }
  // the replay's next hero shot, and how close it is (seconds of replay time)
  function lgNextHero() { var R = play && play.tlr; if (!R || !R.heroes) return null; for (var i = 0; i < R.heroes.length; i++) if (R.heroes[i].t > R.t) return R.heroes[i]; return null; }
  function lgFace(p, side) {   // the scoreboard portrait, drawn once per player and kept
    for (var i = 0; i < LEGEND.faces.length; i++) if (LEGEND.faces[i].p === p) return LEGEND.faces[i].c;
    var c = null; try { c = faceCanvas(p, tok(side === 0 ? '--leg' : '--opp'), side === 0 ? 1 : -1); } catch (e) {}
    LEGEND.faces.push({ p: p, c: c }); return c;
  }
  // 2 = hero shot, 1 = the written sound only. Decided once per hit, when the touch before it starts.
  function lgTier(sg) {
    if (!sg || !sg.lg) return 0;
    if (sg.lg.tier == null) {
      var r = play.M.rallies[play.ri], press = !!(r && (r.sp >= 0 || r.mp)), ck = arena.clock || 0;   // match time, so 3x speed doesn't change how often
      sg.lg.tier = press || ck - LEGEND.last > (sg.lg.big ? 18000 : 35000) ? 2 : 1;
      if (sg.lg.tier === 2) { LEGEND.last = ck; LEGEND.heroT = performance.now(); }
    }
    return sg.lg.tier;
  }
  // Bullet time: the second half of the touch before a hero shot runs at a fifth of the speed, and the crowd goes quiet.
  function legendPace(cs) {
    if (lgOn() && play.tlr) {   // the replay: bullet time over the last 0.45 s before a hero shot
      var h = lgNextHero(), dtc = h ? h.t - play.tlr.t : 9; if (dtc > 0.2) return cs;   // Dec 15 (Eli: too much slow motion between touches): 0.3 s, down from 0.45; that evening 0.2 s and no slower than 0.7x
      if (LEGEND.bt !== h) { LEGEND.bt = h; crowdHush(1.2); sfx('swell', 1); }
      return Math.min(cs, 0.7 + 0.3 * clamp((dtc - 0.1) / 0.1, 0, 1));
    }
    if (!lgOn() || !play.seg || !play.segs) return cs;
    var nx = play.segs[play.si], k = play.t / play.seg.dur;
    if (lgTier(nx) !== 2 || k < 0.5) return cs;
    if (LEGEND.bt !== play.seg) { LEGEND.bt = play.seg; crowdHush(1.6); sfx('swell', 1); }
    return Math.min(cs, 0.2 + 0.8 * Math.max(0, 1 - (k - 0.5) / 0.12));
  }
  // Contact. Called when a flagged segment starts, with the ball at the contact point.
  function legendHit(sg) {
    if (!lgOn() || !arena.ball) return;
    if (sg.lg.tier === 2 && play.tlr) { LEGEND.last = arena.clock || 0; LEGEND.heroT = performance.now(); }
    var t = lgTier(sg), now = performance.now(), b = arena.ball, p = proj(b.x, b.d, b.z), K = sg.lg.k;
    var D = K === 'dig' || K === 'pancake';   // defense: blue instead of red
    var words = K === 'stuff' ? ['BLAM!', 'THWACK!', 'DENIED!'] : K === 'ace' ? ['ZOOM!', 'WHOOSH!', 'FWOOM!'] : K === 'pancake' ? ['PANCAKE!'] : D ? ['DUG IT!', 'NOT TODAY!', 'SAVED!', 'UP!'] : ['BAM!', 'WHAM!', 'SMASH!', 'KA-BOOM!'];
    var up = p.y > 60 ? -24 : 26;
    LEGEND.word = { t0: now, d: D, txt: fxOne(words), x: clamp(p.x + (p.x < W / 2 ? 18 : -18), 46, W - 46), y: clamp(p.y + up, 24, H - 24), rot: (fxR() < 0.5 ? -1 : 1) * (0.1 + fxR() * 0.12), big: t === 2 };
    LEGEND.bt = null;
    if (t === 2) {
      if (!LEGEND.still) { LEGEND.z = { t0: now, f: { x: b.x, d: b.d, z: b.z } }; LEGEND.imp = { t0: now, d: D }; arena.shakeBig = now; }
      arena.hitstop = Math.max(arena.hitstop || 0, now + 130);
      sfx('impact', 1);
    } else sfx('impact', 0.4);
  }
  // The punch-in: zooms toward the ball as bullet time builds, holds on the contact point, then snaps back.
  function legendZoom() {
    if (!lgOn() || LEGEND.still) return null;
    var now = performance.now();
    if (LEGEND.z) { var a = now - LEGEND.z.t0; if (a < 520) return { z: 0.42 * (a < 140 ? 1 : Math.pow(1 - (a - 140) / 380, 2)), f: LEGEND.z.f, a: a < 140 ? 1 : Math.max(0, 1 - (a - 140) / 380) }; LEGEND.z = null; }
    if (LEGEND.bt && play.tlr && LEGEND.bt === lgNextHero() && arena.ball) { var kt = clamp(1 - (LEGEND.bt.t - play.tlr.t) / 0.45, 0, 1); return { z: 0.36 * (1 - Math.pow(1 - kt, 2)), f: arena.ball, a: clamp(kt / 0.7, 0, 1) }; }
    if (LEGEND.bt && play.seg === LEGEND.bt && arena.ball) { var k = clamp((play.t / play.seg.dur - 0.5) / 0.5, 0, 1); return { z: 0.36 * (1 - Math.pow(1 - k, 2)), f: arena.ball, a: clamp(k / 0.7, 0, 1) }; }
    return null;
  }
  function lgFocus() {   // where the hero shot sits on screen (the zoom keeps it in place), and how strong the fade is
    var Z = legendZoom(); if (!Z) return null;
    var p = proj(Z.f.x, Z.f.d, Z.f.z), zx = clamp(p.x, 24, W - 24), zy = clamp(p.y, 16, H - 16), zm = 1 + Z.z + (arena.camZ || 0);   // K7: on top of the replay's action camera
    return { x: zx + zm * (p.x - zx), y: zy + zm * (p.y - zy), r: 30 * zm, a: Z.a };
  }
  function lgDev(fn) { cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); fn(cx.canvas.width, cx.canvas.height); cx.restore(); }
  // Drawn by drawScene: 'court' after the court and players, 'top' last of all.
  function legendDraw(phase) {
    if (!lgShow()) return;   // a Legend match, or a key rally replay
    var now = performance.now(), ink = tok('--ink');
    cx.save(); cx.setTransform(2, 0, 0, 2, 0, 0);
    if (phase === 'top') { lgBars(now, ink); cx.restore(); return; }
    // Set and match point: the color drains out of the court.
    if (LEGEND.tense && lgOn() && now > LEGEND.tense.t0) lgDev(function (w, h) { cx.globalAlpha = 0.55 * Math.min(1, (now - LEGEND.tense.t0) / 400); cx.globalCompositeOperation = 'saturation'; cx.fillStyle = '#808080'; cx.fillRect(0, 0, w, h); });
    // The hero shot: everything but the ball fades away, focus lines close in on it.
    var F = lgFocus();
    if (F && F.a > 0) {
      var R = F.r * (1.6 - 0.6 * F.a), fb = Math.floor(now / 70);
      cx.globalAlpha = 0.62 * F.a;
      for (var y = 0; y < H; y++) {
        var dy = y + 0.5 - F.y;
        if (Math.abs(dy) >= R) { px(cx, 0, y, W, 1, ink); continue; }
        var hw = Math.sqrt(R * R - dy * dy), x1 = Math.max(0, Math.round(F.x - hw)), x2 = Math.min(W, Math.round(F.x + hw));
        px(cx, 0, y, x1, 1, ink); px(cx, x2, y, W - x2, 1, ink);
      }
      cx.globalAlpha = 0.8 * F.a; cx.fillStyle = pal(tok('--ball'));
      for (var i = 0; i < 24; i++) {
        var an = (i + hash(i * 7 + fb) * 0.8) / 24 * Math.PI * 2, r0 = R + 3 + hash(i * 13 + fb) * 16, wd = 0.012 + hash(i + fb * 3) * 0.022;
        cx.beginPath(); cx.moveTo(F.x + Math.cos(an) * r0, F.y + Math.sin(an) * r0);
        cx.lineTo(F.x + Math.cos(an - wd) * 340, F.y + Math.sin(an - wd) * 340); cx.lineTo(F.x + Math.cos(an + wd) * 340, F.y + Math.sin(an + wd) * 340); cx.closePath(); cx.fill();
      }
      cx.globalAlpha = 1;
    }
    // The impact frame: one inverted frame, one red-and-black frame, a white burst where the ball was hit.
    if (LEGEND.imp) {
      var ia = now - LEGEND.imp.t0;
      if (ia > 120 || !F) LEGEND.imp = null;
      else {
        lgDev(function (w, h) {
          if (ia < 55) { cx.globalCompositeOperation = 'difference'; cx.fillStyle = '#FFFFFF'; cx.fillRect(0, 0, w, h); }
          else { cx.globalCompositeOperation = 'saturation'; cx.fillStyle = '#808080'; cx.fillRect(0, 0, w, h); cx.globalCompositeOperation = 'multiply'; cx.fillStyle = pal(tok(LEGEND.imp.d ? '--up' : '--fx-hard')); cx.fillRect(0, 0, w, h); }
        });
        lgBurst(F.x, F.y, 9 + ia / 8, ia < 55 ? ink : tok('--ball'), ia < 55 ? tok('--ball') : ink);
      }
    }
    // The written sound: pops in big, shakes, settles, fades.
    if (LEGEND.word) {
      var wa = now - LEGEND.word.t0, WD = LEGEND.word.big ? 950 : 650;
      if (wa > WD) LEGEND.word = null;
      else {
        var s = (LEGEND.word.big ? 1 : 0.62) * (wa < 90 && !LEGEND.still ? 1.9 - 0.9 * wa / 90 : 1), jx = !LEGEND.still && wa < 260 ? (Math.floor(wa / 30) % 2 ? 1 : -1) : 0;
        var co = Math.cos(LEGEND.word.rot) * 2 * s, sn = Math.sin(LEGEND.word.rot) * 2 * s, tx = LEGEND.word.txt;
        cx.setTransform(co, sn, -sn, co, (LEGEND.word.x + jx) * 2, LEGEND.word.y * 2);
        cx.globalAlpha = wa > WD - 200 ? (WD - wa) / 200 : 1;
        cx.font = '16px "Press Start 2P", monospace'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillStyle = pal(tok(LEGEND.word.d ? '--up' : '--fx-hard')); cx.fillText(tx, 3, 3);
        cx.fillStyle = pal(ink); [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -2], [0, 2], [-2, 0], [2, 0]].forEach(function (o) { cx.fillText(tx, o[0], o[1]); });
        cx.fillStyle = pal(LEGEND.word.big ? tok('--sand') : tok('--ball')); cx.fillText(tx, 0, 0);
      }
    }
    cx.restore();
  }
  function lgBurst(x, y, r, fill, rim) {   // a spiky manga burst
    var n = 12;
    [[r + 2, rim], [r, fill]].forEach(function (q) {
      cx.beginPath();
      for (var i = 0; i <= n * 2; i++) { var an = i / (n * 2) * Math.PI * 2, rr2 = i % 2 ? q[0] * 0.45 : q[0] * (0.85 + 0.3 * hash(i)); cx[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * rr2, y + Math.sin(an) * rr2); }
      cx.closePath(); cx.fillStyle = pal(q[1]); cx.fill();
    });
    px(cx, Math.round(x) - 2, Math.round(y) - 2, 4, 4, ballPal().m);
  }
  // Set and match point: letterbox bars and, for the first moments, a close-up of the server's eyes.
  function lgBars(now, ink) {
    var T = LEGEND.tense; if (!T || !lgOn()) return;
    var a = now - T.t0; if (a < 0) return;
    var bh = Math.round(14 * (LEGEND.still ? 1 : Math.min(1, a / 300)));
    px(cx, 0, 0, W, bh, ink); px(cx, 0, H - bh, W, bh, ink);
    var CU = 1700; if (a > CU || !T.p) return;
    var left = (T.side === 0) !== !!arena.flip, cin = LEGEND.still ? 1 : Math.min(1, a / 180), cout = a > CU - 220 ? (CU - a) / 220 : 1;
    var off = Math.round((1 - cin) * W * (left ? -1 : 1)), y0 = 22, hh = 30;
    cx.globalAlpha = cout;
    px(cx, off, y0, W, hh, ink); px(cx, off, y0, W, 1, tok('--ball')); px(cx, off, y0 + hh - 1, W, 1, tok('--ball'));
    var fc = lgFace(T.p, T.side), fw = 65, fx0 = left ? 6 : W - 6 - fw;   // eyes and brows only: 9 by 4 sprite pixels
    if (fc) lgDev(function () { cx.globalAlpha = cout; cx.imageSmoothingEnabled = false; cx.drawImage(fc, T.side === 0 ? 18 : 3, 17, 27, 12, (fx0 + off) * 2, (y0 + 0.5) * 2, fw * 2, (hh - 1) * 2); });
    cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
    var tx0 = left ? (W + fw + 6) / 2 : (W - fw - 6) / 2;
    cx.font = '16px "Press Start 2P", monospace'; cx.fillStyle = pal(tok('--fx-hard')); cx.fillText(T.mp ? 'MATCH POINT' : 'SET POINT', tx0 + off, y0 + 18);
    cx.font = '8px "Press Start 2P", monospace'; cx.fillStyle = pal(tok('--sand')); cx.fillText(String(T.p.name || '').toUpperCase() + ' TO SERVE', tx0 + off, y0 + 27);
    cx.globalAlpha = 1;
  }
  function legendTense(r, srv) {   // called when a set or match point's serve starts
    if (!lgOn()) return;
    // The close-up waits for the last point's card, and the serve waits for the close-up: time stops for a moment.
    var now = performance.now(), t0 = arena.cut ? Math.max(now, arena.cut.t0 + 1400) : now;
    LEGEND.tense = { t0: t0, mp: !!r.mp, p: srv && srv.p, side: srv ? srv.side : 0 };
    arena.hitstop = Math.max(arena.hitstop || 0, t0 + 1200);
    [0, 760, 1520].forEach(function (d) { setTimeout(function () { if (LEGEND.tense && lgOn()) sfx('heart', 1); }, t0 - now + d); });
  }
  function legendEnd(r, run) {   // the point is over
    LEGEND.tense = null; LEGEND.bt = null;
    LEGEND.fire = run >= 3 ? { side: r.win, n: run } : null;
  }
  // On fire: flames rise behind each player of a team on a run of 3 or more.
  // Fooled: a red ?! pops over a defender who reads a roll or cut shot too late.
  function legendHuh(pl) { if (!lgOn()) return; pl.lgHuh = performance.now(); sfx('tap', 0.8); }
  function lgHuhItems(items) {
    var now = performance.now();
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) {
      var a = pl.lgHuh ? now - pl.lgHuh : 1e9; if (a > 1000) return;
      items.push({ d: pl.d + 0.002, draw: function () {
        var b = proj(pl.x, pl.d, 0), s = LEGEND.still || a > 120 ? 1 : 1.8 - 0.8 * a / 120, y = b.y - (pl.jh || 0) - 34 - (LEGEND.still ? 0 : Math.min(4, a / 40));
        cx.save(); cx.setTransform(2 * s, 0, 0, 2 * s, b.x * 2, y * 2); cx.globalAlpha = a > 800 ? (1000 - a) / 200 : 1;
        cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillStyle = pal(tok('--ink')); [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]].forEach(function (o) { cx.fillText('?!', o[0], o[1]); });
        cx.fillStyle = pal(tok('--fx-hard')); cx.fillText('?!', 0, 0); cx.restore();
      } });
    }); });
  }
  function legendItems(items) {
    if (lgOn()) lgHuhItems(items);
    if (!LEGEND.fire || !lgOn() || !arena.sides[LEGEND.fire.side]) return;
    var now = performance.now(), F = LEGEND.fire, nF = Math.min(26, 14 + (F.n - 3) * 4), hot = tok('--fx-hard'), cols = ['#FFF6D0', '#FF9A1F', hot, '#7A1E12'];   // white-hot to dark red, so it reads on sand
    arena.sides[F.side].forEach(function (pl, j) { items.push({ d: pl.d + 0.0005, draw: function () {   // in front, around the body's edges
      var b = proj(pl.x, pl.d, 0), by = b.y - (pl.jh || 0);
      for (var i = 0; i < nF; i++) {
        var ph = LEGEND.still ? hash(i * 5 + j) : (now / (520 + hash(i + j * 9) * 380) + hash(i * 3 + j)) % 1, sd = i % 2 ? 1 : -1;
        var x = b.x + sd * (5 + hash(i * 11 + j) * 7) * (1 - ph * 0.5) + (LEGEND.still ? 0 : Math.sin(now / 140 + i) * 1.2), y = by - 2 - ph * 34;
        cx.globalAlpha = 0.95 - ph * 0.5; px(cx, Math.round(x) - (ph < 0.35 ? 1 : 0), Math.round(y), ph < 0.35 ? 3 : ph < 0.6 ? 2 : 1, ph < 0.35 ? 4 : ph < 0.6 ? 2 : 1, cols[Math.min(3, Math.floor(ph * 4))]);
      }
      cx.globalAlpha = 1;
    } }); });
  }
  // The point card: an ink band through the court with the scorer's portrait, the other side's faces reacting,
  // and a red band when a signature ability won the point.
  function legendCutDraw() {
    var C = arena.cut, ca = performance.now() - C.t0, CD = 1400;
    if (ca > CD) { arena.cut = null; return; }
    cx.save(); cx.setTransform(2, 0, 0, 2, 0, 0); cx.textBaseline = 'alphabetic';
    var cin = C.still ? 1 : Math.min(1, ca / 160), cout = ca > CD - 220 ? (CD - ca) / 220 : 1, left = (C.side === 0) !== !!arena.flip, cdir = left ? -1 : 1, cy0 = 54, ch = 34;
    var off = Math.round((1 - cin) * W * cdir), band = C.tech ? tok('--fx-hard') : tok('--ink'), edge = C.tech ? tok('--ink') : tok('--ball');
    if (C.ult && !C.still && ca < 140) { cx.globalAlpha = 0.45 * (1 - ca / 140); px(cx, 0, 0, W, H, '#FFFFFF'); }   // an ability's card (Dec 15): a flash first, like an ultimate
    if (C.ult) { cx.globalAlpha = 0.5 * cout; for (var ur = 0; ur < 18; ur++) { var ua = ur / 18 * Math.PI * 2 + (C.still ? 0 : ca / 900), ul = 70 + (ur % 3) * 30; line(W / 2, cy0 + ch / 2, W / 2 + Math.cos(ua) * ul * 2, cy0 + ch / 2 + Math.sin(ua) * ul, tok('--sand')); } }   // and rays behind the band
    cx.globalAlpha = 0.95 * cout; px(cx, off - 3, cy0, W + 6, ch, band);
    cx.globalAlpha = cout; px(cx, off - 3, cy0, W + 6, 2, edge); px(cx, off - 3, cy0 + ch - 2, W + 6, 2, edge);
    for (var cl = 0; cl < 14; cl++) { var ly = cy0 + 4 + (cl * 7) % (ch - 8), lx = ((cl * 53 + (C.still ? 0 : ca * 0.9) * -cdir) % (W + 60) + W + 60) % (W + 60) - 30; px(cx, Math.round(lx) + off, ly, 18 + (cl % 3) * 8, 1, C.tech ? tok('--sand') : tok('--sand')); }
    var fc = C.p ? lgFace(C.p, C.pside) : null, pw = fc ? 40 : 0, px0 = left ? 6 : W - 6 - pw;
    if (fc) {
      px(cx, px0 + off - 1, cy0 - 5, pw + 2, ch + 10, edge);
      px(cx, px0 + off, cy0 - 4, pw, ch + 8, tok('--ink'));
      lgDev(function () { cx.globalAlpha = cout; cx.imageSmoothingEnabled = false; cx.drawImage(fc, 4, 0, 40, 42, (px0 + off) * 2, (cy0 - 4) * 2, pw * 2, (ch + 8) * 2); });
    }
    var tcx = W / 2 + (fc ? (left ? pw / 2 : -pw / 2) : 0) + off;
    cx.textAlign = 'center'; cx.font = '16px "Press Start 2P", monospace'; cx.fillStyle = pal(C.tech ? tok('--ink') : tok('--ball'));
    cx.fillText(C.big, tcx, cy0 + 20);
    cx.font = '8px "Press Start 2P", monospace'; cx.fillStyle = pal(C.tech ? tok('--ball') : tok('--sand'));
    cx.fillText((C.sub ? C.sub.toUpperCase() : '') + (C.sub && C.tag ? '  ·  ' : '') + (C.tag || ''), tcx, cy0 + 30);
    // the other side's faces, one after the other: manga reaction panels
    (C.react || []).forEach(function (q, i) {
      var t0 = 260 + i * 180; if (ca < t0) return;
      var f2 = lgFace(q.p, q.side); if (!f2) return;
      var pin = C.still ? 1 : Math.min(1, (ca - t0) / 90), bx = left ? W - 34 - i * 30 : 6 + i * 30, by = 18 - Math.round((1 - pin) * 8);
      cx.globalAlpha = cout * pin; px(cx, bx - 1, by - 1, 28, 30, tok('--ink')); px(cx, bx, by, 26, 28, tok('--panel'));
      lgDev(function () { cx.globalAlpha = cout * pin; cx.imageSmoothingEnabled = false; cx.drawImage(f2, 6, 2, 36, 38, bx * 2, by * 2, 52, 56); });
      cx.font = '8px "Press Start 2P", monospace'; cx.fillStyle = pal(tok('--fx-hard')); cx.textAlign = 'center'; cx.fillText(i ? '!?' : '!!', bx + 22, by + 9);
    });
    cx.globalAlpha = 1; cx.restore();
  }
