  /* ---------- What if (Key Rallies K5, Dec 7; redesigned by Eli, Dec 8: choices 1B, 2D, 3A, 4B, 5C) ---------- */
  // What if shows what she reads they will do at this decision, as ranges as wide as her read is foggy (1B), and a ghost
  // of the single most likely way her pick plays out as she pictures it, to the end of the point (krLikely, 3A), as clear
  // as her read. No won or lost shares, no list of outcomes, no "what if they..." answers (4B): facts, no grading (rule 15).
  // Eli, Dec 11 (8C): What if is free, once per decision. The pool (2 at low Volleyball IQ up to 6 at the top, 2D) now
  // counts only the longer looks at the block on her own attack (12C: the one What if that changes anything in the rally),
  // so playing by hand can't take that look on every swing. tb: take-backs used (the Dec 11 Take back, gone Dec 16; still read from older match saves).
  // The pool is kept here for the match being watched. Nothing else in the real rally changes.
  var KR_PN = 24, KR_POOL = { M: null, max: 0, left: 0, tb: 0, pr: 0 };   // pr: her ability presses this match (Eli, Dec 16, 6B)
  function krPoolMax(p, plan) { return 2 + Math.round(4 * iqW(p || {}, plan || {})); }
  function krPool() {
    var K = play.kr, M = play.M;
    if (KR_POOL.M !== M) { var mx = krPoolMax(M.us[K ? K.ci : play.krCi || 0], current && current.plan); KR_POOL = { M: M, max: mx, left: mx, tb: 0, pr: 0 }; }
    return KR_POOL;
  }
  // how foggy her read is at this decision (krSigma: 0.15 sharp to about 1.25), and how clearly things she reads are drawn
  function krSig(d) { var s = d && d.see; return s && s.sigma != null ? s.sigma : krSigma(((d && d.player) || {})._rd || 50, 0); }
  function krClear(d) { return clamp(1 - (krSig(d) - 0.15) * 0.75, 0.2, 1); }
  // a read share as a range: her read is the real tendency times exp(sigma x noise), so one sigma either way, in 5% steps
  function krRange(p, sg) { var r5 = function (x) { return Math.round(clamp(x, 0, 1) * 20) * 5; }; return [r5(p * Math.exp(-sg)), r5(p * Math.exp(sg))]; }
  // Eli, Dec 10 (3B): her read of the shot that will come, for the call and spot picked right now (krShotRead, src/16a):
  // her read of the hitter's habits, and the open shot on the share of balls where this hitter sees the block
  function krShots(d) {
    if (!d || !d.see || !d.see.shots) return null;
    var K = play && play.kr, ch = K && K.d === d ? krChoice(d, K.sel) : {}, key = JSON.stringify([ch.tech || null, ch.spot || null]);
    if (!d._sr || d._sr.key !== key) d._sr = { key: key, v: krShotRead(d, ch.tech, ch.spot) };
    return d._sr.v;
  }
  function krTopShot(d) { var m = krShots(d), best = null; if (m) Object.keys(m).forEach(function (k) { if (m[k] > 0 && (best == null || m[k] > m[best])) best = k; }); return best; }
  // what she read they would do at this decision: the likeliest entry of the read the court draws (their shot, their block)
  function krReadOf(d) {
    if (d.kind === 'defend') { var t = krTopShot(d); return t ? { k: 'shots', id: t } : null; }
    if (d.kind === 'attack' && d.see && d.see.calls) { var m = d.see.calls, pz = {}, b = null; Object.keys(m).forEach(function (c) { var z = CALLSET[c] && CALLSET[c][0]; if (z) pz[z] = (pz[z] || 0) + m[c]; }); Object.keys(pz).forEach(function (z) { if (b == null || pz[z] > pz[b]) b = z; }); return b ? { k: 'blk', z: b } : null; }
    return null;
  }
  function krCallLab(c) { var z = CALLSET[c]; return String(CALLL[c] || c).replace(/^\d · /, '') + (z ? z[0] === 'none' ? ', both defend' : ', defender ' + (KR_SIDE[z[1]] || z[1]) : ''); }
  function krReadRows(d) {
    var s = d.see || {}, sg = krSig(d), o = [], sd = s.sd || {};
    // the range is what is left of her doubt (see.sd, an honest read: Eli, Dec 10, 3B); fix: the part of a share that is no guess
    var mix = function (title, m, L, dk, fix, part) {
      if (!m) return;
      var ks = Object.keys(m).filter(function (k) { return m[k] >= 0.03; }).sort(function (a, b) { return m[b] - m[a]; }), w = sd[dk] != null ? sd[dk] : sg;
      if (ks.length) o.push({ title: title, rows: ks.map(function (k) { var f = (fix && fix[k]) || 0, r = krRange((m[k] - f) / (part || 1), w), r5 = function (x) { return Math.round(clamp(x, 0, 100) / 5) * 5; }, lo = part ? r5(r[0] * part + f * 100) : r[0], hi = part ? r5(r[1] * part + f * 100) : r[1];
        return { lab: L(k), lo: lo, hi: hi, mid: Math.round(m[k] * 100), txt: lo + '–' + hi + '%' }; }) });
    };
    if (d.kind === 'defend') {
      var fin = krShots(d), a = d.open && s.adj ? s.adj : 0, ch = krChoice(d, play.kr.sel), op = a ? d.open(ch.tech || d.info.call, ch.spot || null) : {}, fx = {};
      Object.keys(op).forEach(function (k) { fx[k] = a * op[k]; });
      mix('Their shot', fin, function (k) { return KR_DIR[k] || k; }, 'shots', fx, 1 - a);
      if (a >= 0.1) o.push({ title: 'Sees the block and goes for the open shot: about ' + Math.round(a * 20) * 5 + '%', rows: [] });
    }
    else if (d.kind === 'attack') mix('Their block and defense', s.calls, krCallLab, 'calls');
    else if (d.kind === 'receive') { mix('Their serve', s.types, function (k) { return SVL[k] || k; }, 'types'); mix('Where it goes', s.zones, function (k) { return KR_ZONE[k] || k; }, 'zones'); }
    else if (d.kind === 'serve' && s.recv) o.push({ title: 'Their passing', rows: s.recv.map(function (r, i) {   // her read of each passer: within 10 x sigma either way (as the read is drawn)
      var w = Math.round(10 * sg), lo = clamp(r.pass - w, 0, 100), hi = clamp(r.pass + w, 0, 100);
      return { lab: krNm(play.M.them[i]), lo: lo, hi: hi, mid: r.pass, txt: lo + '–' + hi };
    }) });
    return o;
  }
  function krPvKey(K, d) { return JSON.stringify([K.n, krChoice(d, K.sel)]); }
  // one use opens What if for the whole decision (Eli, Dec 8 playtest: the ghost should play for the shot she picks): her
  // read stays up, and the ghost plays again for each pick she makes until she commits
  function krWhat() {
    var K = play && play.kr, d = K && K.d; if (!d || !K.src) return;
    var pool = krPool(); if (K.wr === K.n) return;
    K.wr = K.n;
    if (d.focus && pool.left > 0) { pool.left--; d.focus(); d._sr = null; krRender(); }   // 12C: on her attack a What if is a longer look at the block: the same read, sharper (while the match's longer looks last)
    krGhostRun(K, d);
    var pv = $('krWhat').querySelector('.krPv'); if (pv) pv.scrollIntoView({ block: 'nearest', behavior: krScrollB() });   // above the Commit bar (review fix)
  }
  function krGhostRun(K, d) {
    var ch = krChoice(d, K.sel), pick = krPickPt(d, K.sel), L = krLikely(K.src, K.drv.kr.log, d, ch, { n: KR_PN }), run = L.run;
    var tl = run ? run.r ? run.r.tl : run.d.now && run.d.now.tl : null, o = run ? krOutcome(K, { kind: d.kind, ev: d.ev.length, t: d.now ? d.now.t || 0 : 0, pt: pick }, run.r ? run.r.ev : run.d.ev, tl, 0) || {} : {};
    K.pv = { key: krPvKey(K, d), ok: L.ok, top: L.top, cl: krClear(d), tl: tl, ball: o.ball, good: run ? run.end === 'won' ? true : run.end === 'lost' ? false : o.good : null, t0: performance.now() };
    krRender();
  }
  // a new pick while What if is open: its ghost, once she stops dragging (a short wait, so a drag doesn't replay it every move)
  var KR_GT = null;
  function krGhostSoon(K, d) {
    clearTimeout(KR_GT);
    KR_GT = setTimeout(function () { if (play && play.kr === K && K.d === d && K.wr === K.n && !(K.pv && K.pv.key === krPvKey(K, d))) krGhostRun(K, d); }, 160);
  }
  function krTopLab(d, top) {
    if (!top) return '';
    if (top.key === 'shots') return 'they hit ' + (KR_DIR[top.id] || top.id);
    if (top.key === 'calls') return 'they call ' + krCallLab(top.id).charAt(0).toLowerCase() + krCallLab(top.id).slice(1);
    if (top.key === 'types') return 'they serve ' + String(SVL[top.id] || top.id).toLowerCase();
    return '';
  }
  function krWhatHtml(K, d) {
    var P = K.pv, rows = K.wr === K.n ? krReadRows(d) : [], h = '';
    if (!rows.length && !P) return '';
    var sg = krSig(d), rd = sg <= 0.35 ? 'clear' : sg <= 0.6 ? 'fair' : 'foggy';
    h += '<div class="krPv" aria-live="polite"><div class="mini"' + tipA('What if', 'What she reads they will do here, as ranges: the foggier her read (Reading, and their disguise), the wider. Her read, not what they really have planned. The ghost on the court plays the likeliest way your pick goes as she pictures it, clearer the clearer her read. On her own attack it is also a longer look at the block: her read of their block gets sharper, and she is a little likelier to see the block move in time to switch (her backup). She has a few of those longer looks a match, more with a higher Volleyball IQ. Nothing else here changes the real rally.') + '><b>What if</b> · her read: ' + rd +
      (P && P.top ? ' · ghost: ' + esc(krTopLab(d, P.top)) : '') + '</div>';
    rows.forEach(function (gp) {
      h += '<div class="krRgT mini">' + esc(gp.title) + '</div>' + gp.rows.map(function (r) {
        return '<div class="krRg"><span class="krRgL">' + esc(r.lab) + '</span><span class="krRgB" aria-hidden="true"><i style="left:' + r.lo + '%;width:' + Math.max(2, r.hi - r.lo) + '%"></i><b style="left:' + clamp(r.mid, 0, 100) + '%"></b></span><span class="num">' + r.txt + '</span></div>';
      }).join('');
    });
    return h + '</div>';
  }
  function krWhatBtn() {
    var K = play.kr, d = K.d, b = $('krWhatBtn'); if (!b || !d) return;
    var pool = krPool();
    b.textContent = 'What if' + (d.focus ? ' · ' + pool.left + (pool.left === 1 ? ' long look' : ' long looks') : '');   // 8C: free; only her attack's longer look is counted
    b.disabled = K.wr === K.n;   // open for this decision already
    // no tooltip: buttons in the match explain nothing (Eli, Dec 8: 3D)
  }
  // the ghost: the copy's players (rings) and ball, looping from her decision to the end of the point, as clear as her read
  // her ghost at the spot she picked: her own sprite, see-through, on the match view; a see-through dot on the overhead court
  // the seam call (Eli, Dec 8, 4A): the lane between the two defenders, from in front of them back to the baseline, tinted in the
  // taker's colour (gold her, blue her partner) with a dotted centre line; drawn on the pixel layer, so its fill is a solid step.
  // Returns where its tag goes. Looks only: the call itself is what the rally uses
  function krSeamLane(g, P, d, K, mm, ps0, ct, c0) {
    var mate = ps0[0][1 - K.ci], me = mm || ps0[0][K.ci], CZ = krCoverZone(d); if (CZ && CZ.ds[1]) mate = CZ.ds[1].q;
    if (!me || !mate) return null;
    var sg0 = spS(c0), M = { x: (me.x + mate.x) / 2, y: (me.y + mate.y) / 2 }, S0 = ct ? { x: ct.p.x, y: ct.p.y } : { x: 0, y: M.y };
    var dx = M.x - S0.x, dy = M.y - S0.y, L = Math.sqrt(dx * dx + dy * dy) || 1; dx /= L; dy /= L;
    if (dx * sg0 < 0.25) { dx = 0.25 * sg0; var n0 = Math.sqrt(dx * dx + dy * dy); dx /= n0; dy /= n0; }   // it always runs back into her court
    var a = { x: M.x - dx * 1.6, y: M.y - dy * 1.6 }; if (a.x * sg0 < 0.4) a = { x: 0.4 * sg0, y: a.y };
    var k = (8 * sg0 - M.x) / dx, b = { x: 8 * sg0, y: clamp(M.y + dy * k, -4, 4) }, nx = -dy, ny = dx, w = 0.6;
    var mine = K.sel.seam === 'mine', fill = mine ? 'rgba(242,194,91,0.42)' : 'rgba(31,143,196,0.38)', ink = mine ? '#f2c25b' : '#5fc3f0';
    var q = [P(a.x + nx * w * 0.7, a.y + ny * w * 0.7), P(b.x + nx * w, b.y + ny * w), P(b.x - nx * w, b.y - ny * w), P(a.x - nx * w * 0.7, a.y - ny * w * 0.7)];
    g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (var i = 1; i < 4; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); g.fillStyle = fill; g.fill();
    for (var j = 0; j <= 12; j++) { var f = j / 12, pt = P(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); g.fillStyle = ink; g.fillRect(Math.round(pt[0]) - 2, Math.round(pt[1]) - 2, 4, 4); }
    return { at: P(M.x + dx * 1.2, M.y + dy * 1.2), txt: mine ? 'SEAM: YOU' : 'SEAM: PARTNER', ink: ink };
  }
  function krSeamTag(V, tg) {
    var g = V.g, u = V.u || 1, fs = Math.max(8, Math.round(8 * u)); g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.font = fs + 'px "Press Start 2P", monospace'; var w = Math.ceil(g.measureText(tg.txt).width) + fs, h = fs + 8, x = Math.round(tg.at[0] - w / 2), y = Math.round(tg.at[1] - h / 2);
    x = clamp(x, 2, V.W - w - 2); y = clamp(y, 2, V.H - h - 2);
    g.fillStyle = 'rgba(16,32,46,0.9)'; g.fillRect(x, y, w, h); g.fillStyle = tg.ink; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(tg.txt, x + w / 2, y + h / 2 + 1); g.restore();
  }
  // Dec 8 (Eli: "the ghost of your player should still move"): she runs there as she really would, from where she stands now:
  // her reaction, then her own speed and acceleration (spBody, the same numbers the rally moves her with), in the run pose;
  // she holds the spot a moment, and the run starts over. A new spot starts a new run. Still with reduced motion
  var KR_GHOLD = 1.2;
  // Eli, Dec 16 (9A): on defense the ghost then runs on from her spot toward where her read's likeliest shot comes, at her
  // own speed from her reaction as the ball is hit, for as long as that ball takes, and stops where she would really be: on
  // it in time (the dig rule's own reach: 0.9 m for a hard swing, 1.6 m for a soft shot, spDigSlack), or short of it.
  // Drawing only: what she reads, never what they will really hit, and no result reads it.
  function krReadRun(K, d, spot) {
    var f = d.info || {}; if (d.kind !== 'defend' || !d.opponent || !d.player) return null;
    if (f.role === 'block' && !(K.sel.spot && K.sel.spot.u > 1.2)) return null;   // a blocker at the net blocks; she doesn't run to dig
    var t = krTopShot(d), ct = krContact(d); if (!t || !ct) return null;
    var pl = (K.src && K.src.plan) || (current && current.plan) || {}, hB = spBody(d.opponent, pl), B = spBody(d.player, pl), hard = SWINGS.indexOf(t) >= 0;
    var hp = { x: ct.p.x, y: ct.p.y, z: hB.touch * 0.97 }, q = spShotPt(K.cs[0], hp.y, t), T = spShotT(hp, q, t, false, (pl.net || NETS.f) / 100, hB), R = hard ? 0.9 : 1.6;
    var dx = q.x - spot.x, dy = q.y - spot.y, L = Math.sqrt(dx * dx + dy * dy), ok = spDigSlack(B, spot, hp, q, T, R, hard) >= 0;
    var need = Math.max(0, L - R), m = Math.min(need, spCovered(B, T - B.react));
    return { B: B, T: T, ok: ok, to: L > 1e-3 ? { x: spot.x + dx * m / L, y: spot.y + dy * m / L } : spot, m: m };
  }
  function krGhostAt(K, d, q, from) {
    var dx = q.x - from.x, dy = q.y - from.y, L = Math.sqrt(dx * dx + dy * dy), RR = krReadRun(K, d, q), key = q.x.toFixed(2) + ',' + q.y.toFixed(2) + (RR ? ',' + RR.to.x.toFixed(2) + ',' + RR.to.y.toFixed(2) : '');
    if (L < 1e-3 && !RR) return { x: q.x, y: q.y, run: false };
    if (!K.gm || K.gm.key !== key || K.gm.n !== K.n) K.gm = { key: key, n: K.n, t0: performance.now() };
    var B = spBody(d.player || play.M.us[K.ci] || {}, current && current.plan), t1 = L < 1e-3 ? 0 : B.react + spMoveT(B, L), t2 = RR ? RR.T + 0.15 : 0, cyc = t1 + t2 + KR_GHOLD;
    var a = matchMedia('(prefers-reduced-motion: reduce)').matches ? cyc : ((performance.now() - K.gm.t0) / 1000) % cyc;
    if (a <= t1 || !RR) { var m = L < 1e-3 ? 0 : Math.min(L, spCovered(B, a - B.react)); return { x: from.x + (L ? dx * m / L : 0), y: from.y + (L ? dy * m / L : 0), run: a > B.react && m < L - 1e-3 }; }
    var e = RR.to.x - q.x, f = RR.to.y - q.y, L2 = Math.sqrt(e * e + f * f), m2 = L2 < 1e-3 ? 0 : Math.min(L2, spCovered(RR.B, a - t1 - RR.B.react)), end = m2 >= L2 - 1e-3;
    return { x: q.x + (L2 ? e * m2 / L2 : 0), y: q.y + (L2 ? f * m2 / L2 : 0), run: !end && a - t1 > RR.B.react, end: end, ok: RR.ok, read: true };
  }
  function krGhostMe(V, K, q, from, d) {
    var g = V.g, u = V.u, pl = arena && arena.sides[0] && arena.sides[0][K.ci], at = from && d ? krGhostAt(K, d, q, from) : { x: q.x, y: q.y, run: false };
    if (!V.top && V.tf && mqOn()) {
      var A = tlrPt({ cs: V.cs }, { x: at.x, y: at.y, z: 0 }), pr = proj(A.x, A.d, 0), F = V.tf;
      g.save(); g.setTransform(F[0], F[1], F[2], F[3], F[4], F[5]); g.globalAlpha = 0.5;
      mqDraw(g, Math.round(pr.x), Math.round(pr.y), pl ? mqSlot(pl) : K.ci, at.run ? 'run' : at.end && at.ok ? 'pass' : 'ready', arena.flip ? -1 : 1, performance.now(), null, true);
      g.restore(); krGhostEnd(V, at); return;
    }
    var c = V.P(at.x, at.y), nm = (play.M.us[K.ci] && play.M.us[K.ci].name) || 'Bare';
    g.save(); g.globalAlpha = 0.55; g.beginPath(); g.arc(c[0], c[1], 11 * u, 0, Math.PI * 2); g.fillStyle = '#1f8fc4'; g.fill();
    g.setLineDash([3 * u, 2 * u]); g.strokeStyle = '#f2c25b'; g.lineWidth = 2.5 * u; g.stroke(); g.setLineDash([]);
    g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(11 * u) + 'px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm.charAt(0).toUpperCase(), c[0], c[1] + 1);
    g.restore(); krGhostEnd(V, at);
  }
  // 9A: where her run to the read ends, a ring at the ghost's feet: green when she gets there in time, red when she is short
  function krGhostEnd(V, at) {
    if (!at.read || !at.end) return;
    var g = V.g, u = V.u, c = V.P(at.x, at.y), e = V.P(at.x + 0.6, at.y), f = V.P(at.x, at.y + 0.6), rx = Math.max(8 * u, Math.abs(e[0] - c[0]) + Math.abs(e[1] - c[1])), ry = Math.max(5 * u, Math.min(rx, Math.abs(f[1] - c[1]) + Math.abs(f[0] - c[0]) * 0.3));
    g.save(); g.lineWidth = 2.5 * u; g.strokeStyle = at.ok ? '#2e9e5b' : '#e2574a'; g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  // the pixel pass's fades (Eli, Dec 8, coach's view 1B: solid steps, no checker dither): each see-through pixel snaps to
  // one of a few flat strengths, so a fade is a few flat bands with hard pixel edges; the faintest go clear
  var KR_STEPS = [0.25, 0.45, 0.7, 1];
  function krPixelOut(c, w, h) {
    var im = c.getImageData(0, 0, w, h), a = im.data;
    for (var i = 3; i < a.length; i += 4) { var v = a[i] / 255; if (v && v < 1) a[i] = v < 0.08 ? 0 : Math.round(KR_STEPS[v < 0.34 ? 0 : v < 0.57 ? 1 : v < 0.85 ? 2 : 3] * 255); }
    c.putImageData(im, 0, 0);
  }
  function krGhostPaint(V, K, d) {
    var P = K.pv, run = P, tl = P && P.tl; if (!tl || !tl.acts.length) return;
    var g = V.g, u = V.u, t0 = d.now && d.now.tl ? d.now.t || 0 : 0, la = tl.acts[tl.acts.length - 1], fz = tl.fl[tl.fl.length - 1];
    var t1 = Math.max(la.t, fz ? fz.t0 + fz.T : 0) + 0.2, span = Math.max(0.5, t1 - t0), cyc = span + 0.9;
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches, a = still ? span : ((performance.now() - P.t0) / 1000) % cyc, t = t0 + Math.min(span, a);
    var dot = function (p, r, fill, stroke, lw) { g.beginPath(); g.arc(p[0], p[1], r * u, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = (lw || 2) * u; g.stroke(); } };
    g.save(); g.setLineDash([3 * u, 2 * u]); g.globalAlpha = P.cl || 1;   // Eli, Dec 8 (3A): as clear as her read
    if (!V.top && V.tf && mqOn()) krGhostFigs(V, K, tl, t, P.cl || 1);   // G1a, G4b, G5a (Eli, Dec 7): the players themselves, see-through, on the match view
    else for (var s2 = 0; s2 < 2; s2++) for (var i2 = 0; i2 < 2; i2++) {
      var q = spPosAt(tl, s2, i2, t), her = s2 === 0 && i2 === K.ci;
      dot(V.P(q.x, q.y), her ? 11 : 9, s2 === 0 ? 'rgba(31,143,196,0.3)' : 'rgba(226,87,74,0.3)', her ? '#f2c25b' : s2 === 0 ? '#1f8fc4' : '#e2574a', 2.5);
    }
    g.setLineDash([]);
    krGhostBall(V, tl, t, P.cl || 1, fz);   // Eli, Dec 8 (ghost ball 1B): a comet
    if (a >= span && run.ball) dot(V.P(run.ball.x, run.ball.y), 9, null, run.good === true ? '#2e9e5b' : run.good === false ? '#e2574a' : '#fffaf0', 3);   // where it went, as in the feedback
    g.restore();
  }
  // the ghost's ball as a comet (Eli, Dec 8, ghost ball 1B): the game's own ball, six fading echoes behind it (spread out
  // when it is fast, bunched when slow) and its shadow on the sand, so its height reads; in game pixels, as clear as her read
  function krGhostBall(V, tl, t, cl, fz) {
    var g = V.g, px = V.tf ? Math.max(2, Math.round(1.5 * V.tf[0])) : Math.max(2, Math.round(2 * V.u)), BB = ballPal();
    var at = function (tt) { return spBallAt(tl, tt); }, b = at(t) || (fz ? spAt(fz, fz.T) : null); if (!b) return;
    var sq = function (p, n, c) { var w = Math.round(n * px); g.fillStyle = c; g.fillRect(Math.round(p[0] - w / 2), Math.round(p[1] - w / 2), w, w); };
    var bp = V.P(b.x, b.y, b.z || 0), sh = V.P(b.x, b.y, 0);
    g.globalAlpha = 0.35 * cl; g.fillStyle = '#1b2340'; g.beginPath(); g.ellipse(sh[0], sh[1], 2.2 * px, 1.1 * px, 0, 0, Math.PI * 2); g.fill();
    for (var k = 6; k >= 1; k--) { var e = at(t - k * 0.035); if (!e) continue; g.globalAlpha = 0.75 * (1 - k / 7) * cl; sq(V.P(e.x, e.y, e.z || 0), 4 - k * 0.4, BB.m); }
    g.globalAlpha = cl; sq(bp, 4, BB.m);
    g.fillStyle = BB.a; g.fillRect(Math.round(bp[0] - 2 * px), Math.round(bp[1] - 2 * px), 4 * px, px);
    g.fillStyle = BB.b; g.fillRect(Math.round(bp[0]), Math.round(bp[1] + px), 2 * px, px);
  }
  // the ghost players: each one's own atlas sprite at about half strength, where the copy has her at time t, in the pose of
  // what she is doing then (a contact, a jump, running or ready), facing the net. Looks only; drawn on the overlay.
  var KR_GPOSE = { serve: 'contact', pass: 'pass', dig: 'pass', set: 'set', attack: 'contact', block: 'block', 'block jump': 'block', joust: 'block' };
  function krGhostFigs(V, K, tl, t, cl) {
    var g = V.g, F = V.tf, now = performance.now(), figs = [];
    for (var s = 0; s < 2; s++) for (var i = 0; i < 2; i++) {
      var q = spPosAt(tl, s, i, t), q2 = spPosAt(tl, s, i, t + 0.05), sp = Math.sqrt(Math.pow(q2.x - q.x, 2) + Math.pow(q2.y - q.y, 2)) / 0.05;
      var ac = null; tl.acts.forEach(function (a) { if (a.s === s && a.i === i && Math.abs(a.t - t) < 0.22 && (!ac || Math.abs(a.t - t) < Math.abs(ac.t - t))) ac = a; });
      var pose = ac ? KR_GPOSE[ac.a] || 'ready' : sp > 1.5 ? 'run' : 'ready', jz = 0;
      if (ac && (ac.a === 'attack' || ac.a === 'block' || ac.a === 'block jump') && ac.z > 2) jz = Math.max(0, 0.55 * (1 - Math.pow((t - ac.t) / 0.3, 2)));   // in the air at the net
      var A = tlrPt({ cs: V.cs }, { x: q.x, y: q.y, z: 0 }), pr = proj(A.x, A.d, 0), pl = arena.sides[s] && arena.sides[s][i];
      figs.push({ d: A.d, X: Math.round(pr.x), Y: Math.round(pr.y - jz * TLR.z), ci: pl ? mqSlot(pl) : s * 2 + i, f: (s === 0) !== !!arena.flip ? 1 : -1, pose: pose, her: s === 0 && i === K.ci });
    }
    figs.sort(function (a, b) { return a.d - b.d; });   // back to front
    g.save(); g.setTransform(F[0], F[1], F[2], F[3], F[4], F[5]);
    figs.forEach(function (o) { g.globalAlpha = (o.her ? 0.6 : 0.45) * (cl || 1); mqDraw(g, o.X, o.Y, o.ci, o.pose, o.f, now, null, o.her); });
    g.restore();
  }
  // Eli, Dec 16 (8 Other, "playing defense should feel more rewarding"; Stage 3, A): her side's chance to keep each of
  // their shots up from where she stands and the block she called, as a whole percent of the balls that got past the block
  // and came in (atkOdds, d.odds: no dice). Worked out when she commits, shown only after the ball (krOutcome), never before.
  function krDigOdds(d, ch) {
    if (!d.odds || !ch.tech) return null;
    var o = null; try { o = d.odds(ch.tech, ch.spot || null); } catch (x) { o = null; }
    if (!o) return null;
    var r = {}, any = false; Object.keys(o).forEach(function (t) { var a = o[t], n = a ? a.up + a.kill : 0; if (n > 1e-6) { r[t] = Math.round(100 * a.up / n); any = true; } });
    return any ? r : null;
  }
  function krCommit() {
    var K = play && play.kr, d = K && K.d; if (!d || !krReady()) return;
    var s = K.sel, ch = krChoice(d, s);
    if (ch.press) krPool().pr = (krPool().pr || 0) + 1;   // 6B: a press is spent when the pick is made
    if (d.kind === 'attack' || d.kind === 'adjust') { K.lastTech = ch.tech; K.lastAim = ch.aim || null; }
    var dg = d.kind === 'defend' ? krDigOdds(d, ch) : null;   // Eli, Dec 16 (Stage 3, A): her dig odds, worked out now, shown after the ball
    K.hist.push({ t: d.now ? d.now.t || 0 : 0, form: d.now && !d.now.tl ? d.now.form : null, kind: d.kind, ev: d.ev.length, pt: krPickPt(d, s), lbl: kcPickLbl(d, ch), sk: krSkillOf(d), rd: krReadOf(d), alt: d.alt ? ch.alt || null : undefined, dg: dg || undefined });   // rd: what she read they would do, for the read check (4B)
    KRV.fb = null;
    K.d = null; krOverOff();
    if (!ST.on && LAY() !== 'desk') { var cr = $('court').getBoundingClientRect(); if (cr.top < 0 || cr.bottom > innerHeight) $('court').scrollIntoView({ block: 'start', behavior: krScrollB() }); }   // phone: watch the step it leads to (review fix)
    if (K.drv.commit(d, ch)) { mresKr(); krNext(); }   // a watched career match: her pick is saved the moment it is committed (src/30c)
  }
