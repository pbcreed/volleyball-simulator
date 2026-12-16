  /* ---------- Lily's rivals (docs/rivals.md) ----------
     Stage 0, one home: a rival is two world players (src/17). Who they are (name, look) lives on the world player; the
     career keeps only the rivalry: c.rivals[] = { id, pa, pb (world ids), edge, w, l, last, stage, idn }.
     Everything else reads a rival through rvView(c, r), as the partner is read through ptView. A rival with no world
     players (a career that ended before the world, Dec 6) keeps her saved copies (a, b, la, lb), and the view returns those.
     Rules here use only the world, the career's dice and the helpers in RV_NEEDS: tests/rivals.js runs them in plain Node. */
  var RV_NEEDS = ['rnd', 'oneOf', 'cmOvr', 'cmLvl', 'cmAbsW', 'cmWdLook', 'cmTeamOf', 'cmNews', 'CM_LAST', 'LOOKS', 'BASE_LOOK', 'wdById', 'wdTeams', 'wdR', 'wdLvl', 'psOf'];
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
  // one meeting with Lily: the head-to-head, the last result, the kept meetings (newest first) and the run. The one place a meeting is written.
  function rvResult(c, r, win, last) {
    var M = rvMeets(r), s = rvRun(r);
    r[win ? 'w' : 'l']++; r.ms = [last].concat(M).slice(0, RV_MS); r.st = win ? (s > 0 ? s + 1 : 1) : (s < 0 ? s - 1 : -1); r.last = last; return r;
  }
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

  /* ---- Stage 1 (docs/rivals.md): rivals with a memory. Story only: nothing below touches a match or draws dice. ----
     r.ms   her meetings with Lily, newest first (at most RV_MS): { y, ev, rd, res, sets }
     r.st   the run: +n Lily's wins in a row, -n her losses
     r.ll   the last line a rival said after a match (the next is never the same)
     c.vs   Lily's record against every world player she has met, by id: [won, lost, close, late rounds, knocked her out, year]
     c.exes[i].end   how that partnership ended: 'hard' (she left unhappy, or was dropped while she was invested) or 'warm'
                     (wished well). A hard one is a rival: vw, vl (Lily's record against her since), vlast, ll. */
  var RV_MS = 12, RV_VS_MAX = 400;
  var RV_EX = { chem: 60, min: 20, show: 2 };   // dropped while invested: chemistry at least chem after at least min matches together; Team shows the newest `show`
  function rvClose(sets) { var S = String(sets || '').split(','), z = (S[S.length - 1] || '').split('-'); return S.length >= 3 || Math.abs((+z[0] || 0) - (+z[1] || 0)) <= 2; }
  function rvRun(r) { return r.st != null ? r.st : r.last ? (r.last.res === 'W' ? 1 : -1) : 0; }
  function rvMeets(r) { return r.ms || (r.last ? [r.last] : []); }
  // her record against every player across the net (a world team's id is "id-id")
  function vsAdd(c, tid, win, sets, rd) {
    var ids = String(tid || '').split('-'); if (ids.length !== 2 || !ids[0] || !ids[1]) return;
    var V = c.vs || (c.vs = {}), cl = rvClose(sets) ? 1 : 0, late = rvBig(rd) ? 1 : 0, ko = !win && rd && rd !== 'Match' && !/^Pool/.test(rd) ? 1 : 0;
    ids.forEach(function (id) { var v = V[id] || (V[id] = [0, 0, 0, 0, 0, 0]); v[win ? 0 : 1]++; v[2] += cl; v[3] += late; v[4] += ko; v[5] = c.year || 0; });
    var all = Object.keys(V); if (all.length > RV_VS_MAX) all.sort(function (a, b) { return V[a][5] - V[b][5] || (V[a][0] + V[a][1]) - (V[b][0] + V[b][1]); }).slice(0, all.length - RV_VS_MAX).forEach(function (id) { delete V[id]; });
  }
  function vsOf(c, id) { var v = c && c.vs && c.vs[id]; return v ? { w: v[0], l: v[1], cl: v[2], lt: v[3], ko: v[4], y: v[5] } : null; }
  // who is speaking: a world player's personality type (src/18a), or null without a world
  function rvPs(c, id) { var p = c && c.world && id ? wdById(c.world, id) : null; return p ? psOf(c.world, p) : null; }
  // What a rival says. A line is a fact from the history plus a few words in her own voice (her personality type).
  // pre: before a match. w: after Lily won. l: after Lily lost.
  var RV_SAY = {
    fb: { pre: 'Let\'s go. Right now.', w: 'I hate this. See you soon.', l: 'Yes! That\'s how we play!' },
    ic: { pre: 'We\'ll see.', w: 'Noted.', l: 'As expected.' },
    ge: { pre: 'We have a plan for you.', w: 'We\'ll fix it.', l: 'The plan worked.' },
    wh: { pre: 'We put the hours in for this.', w: 'Back to work.', l: 'The work paid off.' },
    pf: { pre: 'We cleaned up every mistake.', w: 'Too many errors from us.', l: 'Almost a clean match.' },
    cp: { pre: 'I want this one.', w: 'I won\'t forget this.', l: 'I needed that.' },
    fs: { pre: 'Should be fun.', w: 'Good game. Fun one.', l: 'That was a good day.' },
    gl: { pre: 'Good luck to you both.', w: 'You two played well.', l: 'Proud of my partner today.' }
  };
  var RV_NTH = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
  function rvVoice(ps, k) { return (RV_SAY[ps && ps.k] || RV_SAY.ic)[k]; }
  function rvFirst(n) { return String(n || '').split(' ')[0]; }
  // before a match: { who, t }. Reads only; the same history always gives the same line.
  function rvPre(c, v) {
    var r = v.r, M = rvMeets(r), s = rvRun(r), last = M[0], yr = M.filter(function (m) { return m.y === c.year; }).length + 1, f;
    if (!M.length && !(r.w + r.l)) f = 'First time across the net.';
    else if (yr >= 3) f = (RV_NTH[yr] || 'One more') + ' time this season.';
    else if (s <= -2) f = 'That\'s ' + (-s) + ' in a row for us.';
    else if (s >= 2) f = 'You\'ve beaten us ' + s + ' straight.';
    else if (last && rvBig(last.rd)) f = 'We remember that ' + last.rd.toLowerCase() + ' at ' + last.ev + '.';
    else if (last && rvClose(last.sets)) f = 'Last time came down to a couple of points.';
    else if (r.l - r.w >= 2) f = 'We lead ' + r.l + '-' + r.w + '.';
    else if (r.w - r.l >= 2) f = 'You lead ' + r.w + '-' + r.l + '.';
    else f = r.w + '-' + r.l + ' between us.';
    return { who: rvFirst(v.a), t: f + ' ' + rvVoice(rvPs(c, r.pa), 'pre') };
  }
  // after a match (call it after rvResult): { who, t }. The line said is remembered, so the next one differs.
  function rvPost(c, v, win, was) {
    var r = v.r, s = rvRun(r), last = rvMeets(r)[0], f;
    if (win) f = r.w === 1 && r.l > 0 ? 'You finally got one.' : was <= -2 ? 'The run had to end sometime.' : s >= 3 ? s + ' straight for you.' : last && rvClose(last.sets) ? 'A couple of points in it.' : r.w + '-' + r.l + ' now.';
    else f = r.l === 1 && r.w > 0 ? 'First one for us.' : was >= 2 ? 'Your run is over.' : s <= -3 ? (-s) + ' in a row.' : last && rvClose(last.sets) ? 'Close, but ours.' : r.l + '-' + r.w + ' to us now.';
    var k = win ? 'w' : 'l', who = v.a, t = f + ' ' + rvVoice(rvPs(c, r.pa), k);
    if (t === r.ll) { who = v.b; t = f + ' ' + rvVoice(rvPs(c, r.pb), k); if (t === r.ll) t = f; }
    r.ll = t;
    return { who: rvFirst(who), t: t };
  }
  // ---- former partners (5B): a hard split makes a rival
  // how the partnership that is ending ends: she left ('warm' if Lily wished her well, 'hard' if the talk failed), or Lily
  // picked someone else while she was invested ('hard'); otherwise nothing is marked
  function rvExEnd(c) {
    var r = c.partner, h = r && r.h; if (!r || r.sub) return null;
    if (r.end) return r.end;
    return h && (r.chem || 0) >= RV_EX.chem && h.w + h.l >= RV_EX.min ? 'hard' : null;
  }
  function rvExHard(c) { return (c.exes || []).filter(function (e) { return e.end === 'hard' && e.wid; }); }
  function rvExMeet(e, win, last) { e[win ? 'vw' : 'vl'] = (e[win ? 'vw' : 'vl'] || 0) + 1; e.vlast = last; }
  function rvExPre(c, e) {
    var n = (e.vw || 0) + (e.vl || 0), f = !n ? 'Strange to be on this side of the net.' : (e.vl || 0) > (e.vw || 0) ? 'I know every shot you have.' : (e.vw || 0) > (e.vl || 0) ? 'You\'ve changed your game. I noticed.' : (e.vw || 0) + '-' + (e.vl || 0) + ' since we split.';
    return { who: rvFirst(e.n), t: f + ' ' + rvVoice(rvPs(c, e.wid), 'pre') };
  }
  function rvExPost(c, e, win) {
    var f = win ? 'You were always good.' : 'I told you I\'d be fine.', k = win ? 'w' : 'l', t = f + ' ' + rvVoice(rvPs(c, e.wid), k);
    if (t === e.ll) t = (e.vw || 0) + '-' + (e.vl || 0) + ' since we split. ' + rvVoice(rvPs(c, e.wid), k);
    e.ll = t;
    return { who: rvFirst(e.n), t: t };
  }
