  /* ---------- Lily's rivals (docs/rivals.md) ----------
     Stage 0, one home: a rival is two world players (src/17). Who they are (name, look) lives on the world player; the
     career keeps only the rivalry: c.rivals[] = { id, pa, pb (world ids), edge, w, l, last, stage, idn }.
     Everything else reads a rival through rvView(c, r), as the partner is read through ptView. A rival with no world
     players (a career that ended before the world, Dec 6) keeps her saved copies (a, b, la, lb), and the view returns those.
     Rules here use only the world, the career's dice and the helpers in RV_NEEDS: tests/rivals.js runs them in plain Node. */
  var RV_NEEDS = ['rnd', 'oneOf', 'cmOvr', 'cmLvl', 'cmAbsW', 'cmWdLook', 'cmTeamOf', 'cmNews', 'CM_LAST', 'LOOKS', 'BASE_LOOK', 'wdById', 'wdTeams', 'wdR', 'wdLvl'];
  // n: rivals a stage. edge: how far above herself a rival plays against Lily (edge0 to edge0 + edgeN - 1 rating points), bigAdd more in
  // semifinals and finals. meet: the chance a rival is the next opponent (meetBig in semifinals, finals and duals). carry: the chance
  // the most-played rival of the last stage stays one when the pair has moved up too. near: picked from the teams nearest her target.
  var RV_SET = { n: 2, edge0: 2, edgeN: 4, bigAdd: 2, meet: 0.22, meetBig: 0.45, carry: 0.6, near: 3 };
  function rvBig(rd) { return rd === 'Final' || rd === 'Semifinal'; }
  function rvLift(r, rd) { return r.edge + (rvBig(rd) ? RV_SET.bigAdd : 0); }   // rivals raise their game when it matters
  function rvNow(c) { return ((c && c.rivals) || []).filter(function (r) { return r.stage === c.stage; }); }
  function rvById(c, id) { return id == null ? null : ((c && c.rivals) || []).filter(function (r) { return r.id === id; })[0] || null; }
  // who a rival is, for every screen and line: names and looks from her world players
  function rvView(c, r) {
    if (!r) return null;
    var W = c && c.world, p = W && r.pa ? wdById(W, r.pa) : null, q = W && r.pb ? wdById(W, r.pb) : null;
    return { r: r, id: r.id, pa: r.pa, pb: r.pb, a: p ? p.n : r.a || 'Rival', b: q ? q.n : r.b || 'Rival', la: p ? cmWdLook(p) : r.la, lb: q ? cmWdLook(q) : r.lb,
      edge: r.edge, w: r.w, l: r.l, last: r.last || null, stage: r.stage, idn: r.idn };
  }
  function rvViews(c) { return rvNow(c).map(function (r) { return rvView(c, r); }); }
  // a world team that is one of her current rivals (either order)
  function cmRivalOf(c, t) { var a = t.p[0].i, b = t.p[1].i; return rvNow(c).filter(function (r) { return (r.pa === a && r.pb === b) || (r.pa === b && r.pb === a); })[0] || null; }
  // a match against a rival is over: the head-to-head and the last meeting
  function rvResult(c, r, win, last) { r[win ? 'w' : 'l']++; r.last = last; return r; }
  // an older save, once: the copies of a rival's names and looks go, now that her world players hold them. A look she was
  // shown with stays hers (it becomes the world player's kept look when she had none).
  function rvHomeFix(c) {
    var W = c && c.world; if (!W) return;
    (c.rivals || []).forEach(function (r) {
      if (r.a === undefined && r.la === undefined) return;
      var p = r.pa ? wdById(W, r.pa) : null, q = r.pb ? wdById(W, r.pb) : null; if (!p || !q) return;
      [[p, r.la], [q, r.lb]].forEach(function (x) { if (x[1] && !x[0].lk && JSON.stringify(cmWdLook(x[0])) !== JSON.stringify(x[1])) x[0].lk = x[1]; });
      delete r.a; delete r.b; delete r.la; delete r.lb;
    });
  }
  // a new rival: a real team at her level, a little better than her
  function cmWorldRival(c) {
    var W = c.world, lvl = cmLvl(c), mine = c.partner && c.partner.wid, taken = {};
    (c.rivals || []).forEach(function (r) { taken[r.pa] = taken[r.pb] = 1; });
    var edge = RV_SET.edge0 + Math.floor(rnd() * RV_SET.edgeN), tgt = cmOvr(c.s) + edge;
    var T = wdTeams(W, lvl, W.y).filter(function (t) { return !taken[t.p[0].i] && !taken[t.p[1].i] && t.p[0].i !== mine && t.p[1].i !== mine; });
    if (!T.length) return null;
    T.sort(function (a, b) { return Math.abs(a.o - tgt) - Math.abs(b.o - tgt); });
    var t = T[Math.floor(wdR(W) * Math.min(RV_SET.near, T.length))];
    t.p.forEach(function (p) { p.k = 1; p.rv = 1; });
    return { id: 'r' + cmAbsW(c).toString(36) + t.id, pa: t.p[0].i, pb: t.p[1].i, edge: edge, w: 0, l: 0, stage: c.stage };
  }
  // ---- a new stage (or a new career): named pairs that keep showing up at this level, with a head-to-head record
  function cmRandLook() { var rp = function (k) { return LOOKS[k][Math.floor(rnd() * LOOKS[k].length)]; }; return Object.assign({}, BASE_LOOK, { hair: rp('hair'), hc: LOOKS.hc[1 + Math.floor(rnd() * 5)], sk: rp('sk'), top: oneOf(['tank', 'tee', 'jersey']), shorts: rp('shorts'), head: rnd() < 0.4 ? rp('head') : 'none', headc: rp('headc'), glasses: rnd() < 0.3 ? 'sunglasses' : 'none' }); }
  function cmRivals(c) {
    c.rivals = c.rivals || [];
    var old = c.rivals.filter(function (r) { return r.stage !== c.stage && r.w + r.l > 0; }).sort(function (a2, b2) { return (b2.w + b2.l) - (a2.w + a2.l); })[0];
    var n = RV_SET.n, said = function (r) { var v = rvView(c, r); cmNews('Old rivals ' + v.a + ' and ' + v.b + ' have moved up too. The rivalry continues.', true); };
    if (c.world) {   // rivals are real teams in the player world; old rivals who moved up to her level keep the rivalry
      var W = c.world, keep = old && rnd() < RV_SET.carry && old.pa && cmTeamOf(W, [old.pa, old.pb]);
      W.P.forEach(function (p) { delete p.rv; });   // last stage's rivalries are over
      if (keep && keep.p[0].m === keep.p[1].i && wdLvl(keep.p[0], W.y) === cmLvl(c)) { keep.p.forEach(function (p) { p.rv = 1; }); var mw = JSON.parse(JSON.stringify(old)); mw.id = 'r' + cmAbsW(c).toString(36) + 'm'; mw.stage = c.stage; c.rivals.push(mw); n = RV_SET.n - 1; said(mw); }
      for (var wi = 0; wi < n; wi++) { var R = cmWorldRival(c); if (R) { R.id += wi; c.rivals.push(R); } }
      return;
    }
    if (old && rnd() < RV_SET.carry) { var mv = JSON.parse(JSON.stringify(old)); mv.id = 'r' + cmAbsW(c).toString(36) + 'm'; mv.stage = c.stage; mv.w = old.w; mv.l = old.l; c.rivals.push(mv); n = RV_SET.n - 1; said(mv); }
    for (var i = 0; i < n; i++) { var a = oneOf(CM_LAST), b = oneOf(CM_LAST.filter(function (x) { return x !== a; })); c.rivals.push({ id: 'r' + cmAbsW(c).toString(36) + i, a: a, b: b, la: cmRandLook(), lb: cmRandLook(), edge: RV_SET.edge0 + Math.floor(rnd() * RV_SET.edgeN), w: 0, l: 0, stage: c.stage }); }
  }
