  /* ================= Match XP, rally by rally (Lily's career and the Idle Tour) =================
     Bare's rec career was retired (Eli, 2026-12-09): a save that has one keeps C.ec untouched until Bare is rebuilt on Lily's systems. */
  // the same steps run live in the log and for real after the match
  var XPF = {
    cm: { lin: function (st) { return { serve: st.sva * 0.8 + st.ace * 3 + st.se, pass: st.rec * 1.1 + st.sre * 2.5, set: st.sa * 0.9 + st.sg * 0.8 + st.bhe * 2, hit: st.att * 0.8 + st.k * 2.5 + st.ae * 1.2, block: st.blk * 5 + (st.nf || 0) * 2, def: st.dig * 1.6 + (st.gd || 0) * 3, mental: 0 }; },
      bonus: function (M, st) { var close = M.sets.filter(function (q) { return Math.abs(q[0] - q[1]) <= 3; }).length, b = { pass: (st.prn ? st.pr / st.prn : 0) * 3, block: 3, mental: 5 + (M.res === 'W' ? 3 : 0) + close * 3 + (M.line.rattled || 0) * 2 };
        var nk = 0;   // only the first KR_USES key rallies she played count, so Rallies: Manual (Eli, Dec 11) gives no more XP than three key rallies
        M.rallies.forEach(function (r) { if (!(r.kr > 0) || nk++ >= KR_USES) return;
          if (r.krx) Object.keys(r.krx).forEach(function (k) { b[k] = (b[k] || 0) + r.krx[k]; });   // key rallies she played (src/22, krXpMark)
          if (r.krr) { b.def = (b.def || 0) + r.krr * KR_READ_XP / 2; b.mental += r.krr * KR_READ_XP / 2; } });   // her reads that came true (5C)
        return b; } }
  };
  function xpSrc(kind) {
    if (kind === 'cm') return { o: CM, G: cmGain, F: XPF.cm, i: 0 };
    var i = +String(kind).slice(4) || 0, p = C.idle.duo[i];
    return { o: p, G: function (x, mult, tgt) { return idleGain(p, x, mult, tgt); }, F: XPF.cm, i: i };
  }
  function xpSteps(M, kind, fn) { var X = xpSrc(kind); xpStepsAt(M, X.F, X.i, fn); }
  // the steps for any player on the "us" side (i: 0 or 1): used for Lily, and for a coach's players (src/36a)
  function xpStepsAt(M, F, i, fn) {
    var prev = F.lin(ZST());
    M.rallies.forEach(function (r, n) { var cur = F.lin(r.box[0][i]), d = {}; SK.forEach(function (k) { d[k] = (cur[k] || 0) - (prev[k] || 0); }); prev = cur; fn(d, n); });
    fn(F.bonus(M, M.us[i].st), M.rallies.length);
  }
  function xpApply(M, kind, mult) {
    var X = xpSrc(kind), src = X.o, G = X.G, s0 = Object.assign({}, src.s);
    xpSteps(M, kind, function (d) { G(d, mult); });
    return SK.filter(function (k) { return src.s[k] > s0[k]; }).map(function (k) { return SKL[k] + ' ' + src.s[k]; });
  }
  function xpTrack(M, kind, mult) {
    var X = xpSrc(kind), src = X.o, G = X.G, T = { s: Object.assign({}, src.s), xp: Object.assign({}, src.xp), cap: src.cap }, out = [];
    xpSteps(M, kind, function (d) { var b = Object.assign({}, T.s); T.log = {}; G(d, mult, T); out.push({ add: T.log, ups: SK.filter(function (k) { return T.s[k] > b[k]; }).map(function (k) { return { k: k, from: b[k], to: T.s[k] }; }), s: Object.assign({}, T.s), xp: Object.assign({}, T.xp) }); });
    return out;
  }

  $('tabSim').addEventListener('click', function () { setTab('sim'); });
  $('tabCM').addEventListener('click', function () { setTab('cm'); });
  setTab(tab);

