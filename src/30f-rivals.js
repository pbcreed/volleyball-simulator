  /* ---------- Lily's rivals (docs/rivals.md) ----------
     Stage 0, one home: a rival is two world players (src/17). Who they are (name, look) lives on the world player; the
     career keeps only the rivalry: c.rivals[] = { id, pa, pb (world ids), edge, w, l, last, stage, idn }.
     Everything else reads a rival through rvView(c, r), as the partner is read through ptView. A rival with no world
     players (a career that ended before the world, Dec 6) keeps her saved copies (a, b, la, lb), and the view returns those.
     Rules here use only the world, the career's dice and the helpers in RV_NEEDS: tests/rivals.js runs them in plain Node. */
  var RV_NEEDS = ['rnd', 'oneOf', 'cmOvr', 'cmLvl', 'cmAbsW', 'cmWdLook', 'cmNews', 'CM_LAST', 'CM_BDAY', 'SK', 'LOOKS', 'BASE_LOOK', 'wdById', 'wdLvl', 'psOf', 'ptEx', 'clamp', 'frId'];
  // n: rivals a stage. edge: how far above herself a rival plays against Lily (edge0 to edge0 + edgeN - 1 rating points), bigAdd more in
  // semifinals and finals. meet: the chance a rival is the next opponent (meetBig in semifinals, finals and duals). carry: the chance
  // the most-played rival of the last stage stays one when the pair has moved up too. near: picked from the teams nearest her target.
  var RV_SET = { n: 2, edge0: 2, edgeN: 4, bigAdd: 2, meet: 0.22, meetBig: 0.45, carry: 0.6, near: 3 };
  function rvBig(rd) { return rd === 'Final' || rd === 'Semifinal'; }
  // the lift a rival pair from before Stage 3 plays with against Lily (a career with no player world). A rival who is a
  // person has none: she plays as herself, like every other opponent (Eli's pick 2D; Stage 4 adds heat in its place).
  function rvLift(r, rd) { return r.k ? 0 : r.edge + (rvBig(rd) ? RV_SET.bigAdd : 0); }
  // her rivals now, the lifelong one first. A rival from before Stage 3 with no world player (r.k missing) still goes by her stage.
  function rvNow(c) { return ((c && c.rivals) || []).filter(function (r) { return !r.off && (r.k || r.stage === c.stage); }).sort(function (a, b) { return (b.k === 'life') - (a.k === 'life'); }); }
  // who she plays with now: the world's word for a rival who is a person (Stage 3), the saved partner for an older one
  function rvMate(c, r) { if (!r.k) return r.pb || 0; var p = c && c.world ? wdById(c.world, r.pa) : null; return p && typeof p.m === 'number' && p.m ? p.m : 0; }
  function rvById(c, id) { return id == null ? null : ((c && c.rivals) || []).filter(function (r) { return r.id === id; })[0] || null; }
  // who a rival is, for every screen and line: names and looks from her world players
  function rvView(c, r) {
    if (!r) return null;
    var W = c && c.world, pb = rvMate(c, r), p = W && r.pa ? wdById(W, r.pa) : null, q = W && pb ? wdById(W, pb) : null;
    return { r: r, id: r.id, k: r.k || '', pa: r.pa, pb: q ? pb : r.k ? 0 : r.pb, a: p ? p.n : r.a || 'Rival', b: q ? q.n : r.k ? '' : r.b || 'Rival', la: p ? cmWdLook(p) : r.la, lb: q ? cmWdLook(q) : r.k ? null : r.lb,
      edge: r.edge, w: r.w, l: r.l, last: r.last || null, stage: r.stage, idn: r.idn };
  }
  function rvViews(c) { return rvNow(c).map(function (r) { return rvView(c, r); }); }
  // a world team that is one of her current rivals (either order)
  function cmRivalOf(c, t) { var a = t.p[0].i, b = t.p[1].i; return rvNow(c).filter(function (r) { return r.k ? r.pa === a || r.pa === b : (r.pa === a && r.pb === b) || (r.pa === b && r.pb === a); })[0] || null; }
  // both names, for a line about a match ("Tessa Walsh and Maya Vega"; her alone when she has no partner)
  function rvNames(v) { return v.a + (v.b ? ' and ' + v.b : ''); }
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
  // ---- a new stage (or a new career): named pairs that keep showing up at this level, with a head-to-head record
  function cmRandLook() { var rp = function (k) { return LOOKS[k][Math.floor(rnd() * LOOKS[k].length)]; }; return Object.assign({}, BASE_LOOK, { hair: rp('hair'), hc: LOOKS.hc[1 + Math.floor(rnd() * 5)], sk: rp('sk'), top: oneOf(['tank', 'tee', 'jersey']), shorts: rp('shorts'), head: rnd() < 0.4 ? rp('head') : 'none', headc: rp('headc'), glasses: rnd() < 0.3 ? 'sunglasses' : 'none' }); }
  function cmRivals(c) {
    c.rivals = c.rivals || [];
    if (c.world) { rvLifeSet(c); return; }   // in the player world rivals are people (Stage 3, below): the lifelong one is named, the rest are earned
    // a career with no player world (it ended before Dec 6): named pairs by stage, as before
    var old = c.rivals.filter(function (r) { return r.stage !== c.stage && r.w + r.l > 0; }).sort(function (a2, b2) { return (b2.w + b2.l) - (a2.w + a2.l); })[0];
    var n = RV_SET.n, said = function (r) { var v = rvView(c, r); cmNews('Old rivals ' + v.a + ' and ' + v.b + ' have moved up too. The rivalry continues.', true); };
    if (old && rnd() < RV_SET.carry) { var mv = JSON.parse(JSON.stringify(old)); mv.id = 'r' + cmAbsW(c).toString(36) + 'm'; mv.stage = c.stage; mv.w = old.w; mv.l = old.l; c.rivals.push(mv); n = RV_SET.n - 1; said(mv); }
    for (var i = 0; i < n; i++) { var a = oneOf(CM_LAST), b = oneOf(CM_LAST.filter(function (x) { return x !== a; })); c.rivals.push({ id: 'r' + cmAbsW(c).toString(36) + i, a: a, b: b, la: cmRandLook(), lb: cmRandLook(), edge: RV_SET.edge0 + Math.floor(rnd() * RV_SET.edgeN), w: 0, l: 0, stage: c.stage }); }
  }

  /* ---- Stage 3 (docs/rivals.md, 1D and 4C): a rival is a person, and rivals are no longer assigned ----
     c.rivals[] = { id, pa (her world id), k ('life' the lifelong rival, 'earn' earned from results), w, l, last, ms, st, ll,
                    y0 (the year it began), pm (her partner when last looked), off (the year it cooled; missing while it is on) }
     Her partner is whoever she plays with in the world now (rvMate), so the rivalry follows her through every split.
     The lifelong rival: a player born in Lily's year with a ceiling like hers, named when the career starts. The world
     keeps her playing while Lily plays (p.lf, src/17). Earned rivals: one rule of Lily's record against a player (c.vs).
     None of this draws dice. */
  // under: a typical Lily peaks about this far below the average of her skill ceilings (her world-scale potential).
  // lvl: for a career already under way, how much a player at another level counts against her.
  var RV_LIFE = { under: 8, lvl: 6, span: 2 };
  // n: fewest meetings. min: the score to reach. max: earned rivals at one time. cool: years without a meeting before it cools.
  var RV_EARN = { n: 3, min: 10, max: 2, cool: 2 };
  function rvBy(c) { return c.year - c.age - (c.week >= CM_BDAY ? 0 : 1); }   // Lily's birth year
  function rvLife(c) { return ((c && c.rivals) || []).filter(function (r) { return r.k === 'life'; })[0] || null; }
  function rvOf(c, id) { return ((c && c.rivals) || []).filter(function (r) { return r.k && r.pa === id; })[0] || null; }   // her rivalry with this player, on or cooled
  function rvRecord(c, id) { var v = vsOf(c, id); return v ? { w: v.w, l: v.l } : { w: 0, l: 0 }; }
  // name the lifelong rival, once: the player born in Lily's year whose ceiling is nearest hers (a young Lily), or who is
  // nearest her now and at her level (a career already under way). No one that near her age: the year either side, then two.
  function rvLifeSet(c) {
    var W = c && c.world; if (!W || c.retired || c.lf0 || rvLife(c)) return null;
    var by = rvBy(c), mine = c.partner && c.partner.wid, young = c.stage === 'youth', lvl = cmLvl(c), o = cmOvr(c.s), best = null, bd = 0;
    var tgt = c.cap ? SK.reduce(function (a, k) { return a + (c.cap[k] || 0); }, 0) / SK.length - RV_LIFE.under : o;
    for (var d = 0; d <= RV_LIFE.span && !best; d++) W.P.forEach(function (p) {
      if (Math.abs(p.by - by) !== d || p.st === 'x' || p.m === 'L' || p.i === mine || p.s || p.co || rvOf(c, p.i) || ((ptEx(c, p.i) || {}).end === 'hard')) return;
      var cost = young && c.cap ? Math.abs(p.pt - tgt) : Math.abs(p.o - o) + (wdLvl(p, W.y) === lvl ? 0 : RV_LIFE.lvl);
      if (!best || cost < bd || (cost === bd && p.i < best.i)) { best = p; bd = cost; }
    });
    if (!best) { c.lf0 = 1; return null; }
    best.k = 1; best.lf = 1;
    var rec = rvRecord(c, best.i), r = { id: 'rl' + best.i, pa: best.i, k: 'life', w: rec.w, l: rec.l, y0: c.year, pm: typeof best.m === 'number' ? best.m : 0 };
    c.rivals = c.rivals || []; c.rivals.push(r);
    cmNews(young && c.age <= 13 ? best.n + ' was born the same year as Lily and looks every bit as promising. They will see a lot of each other.' : 'Lily\'s lifelong rival: ' + best.n + ', born ' + (best.by === by ? 'the same year' : 'within a year or two of her') + '. Their story is kept from here on.');
    return r;
  }
  // Lily has retired: the world no longer holds her lifelong rival in the game
  function rvRetire(c) { var W = c && c.world; if (W) W.P.forEach(function (p) { delete p.lf; }); }
  // the rule for an earned rival, from Lily's record against one player (vsOf): meetings, close ones, late rounds,
  // the times she knocked Lily out, and how even it is. The one place it is decided.
  function rvEarnScore(v) { return v ? (v.w + v.l) + 2 * v.cl + 2 * v.lt + v.ko + 2 * Math.min(v.w, v.l) : 0; }
  function rvEarned(v) { return !!v && v.w + v.l >= RV_EARN.n && rvEarnScore(v) >= RV_EARN.min; }
  // after a match against a world team (tid 'a-b') that is not a rival's: has one of them earned it? Returns the rivalry
  // (new, or an old one back on), or null. Of two partners who both qualify, the one with the higher score; her partner
  // is then covered while they play together.
  function rvEarnMaybe(c, tid) {
    var W = c && c.world; if (!W || !tid || c.retired) return null;
    var ids = String(tid).split('-').map(Number), now = rvNow(c);
    if (ids.length !== 2 || ids.some(function (id) { return !(id > 0) || now.some(function (r) { return r.pa === id; }); })) return null;
    var mine = c.partner && c.partner.wid, pal = frId(c), C2 = ids.filter(function (id) { var p = wdById(W, id); return p && p.st !== 'x' && id !== mine && id !== pal && (ptEx(c, id) || {}).end !== 'hard' && rvEarned(vsOf(c, id)); });
    if (!C2.length) return null;
    C2.sort(function (a, b) { return (rvEarnScore(vsOf(c, b)) - rvEarnScore(vsOf(c, a))) || (a - b); });
    var id = C2[0], p = wdById(W, id), r = rvOf(c, id), v = vsOf(c, id);
    if (r) { delete r.off; r.pm = typeof p.m === 'number' ? p.m : 0; r.h = Math.max(rvHeat(c, r), RV_HEAT.start); r.ha = cmAbsW(c); cmNews('The rivalry with ' + p.n + ' is back on.', true); return r; }
    if (now.filter(function (x) { return x.k === 'earn'; }).length >= RV_EARN.max) return null;
    p.k = 1;
    r = { id: 're' + id, pa: id, k: 'earn', w: v.w, l: v.l, y0: c.year, pm: typeof p.m === 'number' ? p.m : 0, h: RV_HEAT.start, ha: cmAbsW(c) };
    c.rivals = c.rivals || []; c.rivals.push(r);
    cmNews('A rivalry: Lily and ' + p.n + ' have met ' + (v.w + v.l) + ' times (' + v.w + '-' + v.l + ')' + (v.cl >= 2 ? ', ' + v.cl + ' of them close' : '') + '. This one means something now.', true);
    return r;
  }
  // every week: a rival who changed partner (a line in the inbox), an earned rival who stopped playing or whom Lily
  // hasn't met in RV_EARN.cool years (the rivalry cools; its record is kept and it can come back)
  function rvWeek(c) {
    var W = c && c.world; if (!W || c.retired) return;
    (c.rivals || []).forEach(function (r) {
      if (!r.k || r.off) return;
      var p = wdById(W, r.pa);
      if (!p || (p.st === 'x' && r.k === 'earn')) { r.off = c.year; if (p) cmNews(p.n + ' has stopped playing. The rivalry ends at ' + r.w + '-' + r.l + '.'); return; }
      var m = typeof p.m === 'number' ? p.m : 0, q = m ? wdById(W, m) : null, was = r.pm ? wdById(W, r.pm) : null;
      if (q && m !== r.pm) { cmNews(p.n + ' (rival) has a new partner: ' + q.n + '.' + (was ? ' She and ' + was.n + ' have split.' : '')); r.pm = m; }
      if (r.k === 'earn' && c.year - Math.max(r.y0 || 0, r.last ? r.last.y : 0) > RV_EARN.cool) { r.off = c.year; cmNews('The rivalry with ' + p.n + ' has cooled: no meeting in over ' + RV_EARN.cool + ' years.'); }
    });
  }
  // an older save, once: its rival pairs become earned rivalries with the first player of each (her partner is whoever she
  // plays with now; the second player if the first has stopped playing); pairs from an earlier stage, or with nobody still playing, are kept as cooled. The lifelong rival is named. Pairs no longer freeze.
  function rvPeopleFix(c) {
    var W = c && c.world, ch = false; if (!W) return false;
    (c.rivals || []).forEach(function (r) {
      if (r.k || !r.pa || !wdById(W, r.pa)) return;
      var q = r.pb ? wdById(W, r.pb) : null;
      r.k = 'earn'; r.pm = r.pb || 0; r.y0 = r.last ? r.last.y : c.year;
      if (wdById(W, r.pa).st === 'x' && q && q.st !== 'x' && q.m !== 'L' && !rvOf(c, q.i)) { r.pa = q.i; r.pm = typeof q.m === 'number' ? q.m : 0; }   // the first has stopped playing: the rivalry goes on with her partner
      if (r.stage !== c.stage || wdById(W, r.pa).st === 'x') r.off = r.y0;
      delete r.pb; delete r.stage; delete r.edge; ch = true;
    });
    W.P.forEach(function (p) { if (p.rv) { delete p.rv; ch = true; } });
    if (rvLifeSet(c)) ch = true;
    return ch;
  }
  // ---- Stage 4: heat (what a rival match is worth) and rivals who adapt (docs/rivals.md, section 10)
  // Heat is 0 to 100 on a rivalry with a person. It rises with every meeting (more for a close one, a semifinal or final,
  // a loss that put Lily out) and cools by the week. The lifelong rival's never cools below the floor.
  //   big: how much the engine's own big-match pressure (plan.big, 0 to 1) rises at heat 100, on both teams alike.
  //   rep / repL: reputation won or lost at heat 100. tru / truL: Trust with her partner, the same way.
  var RV_HEAT = { start: 30, life: 15, meet: 6, close: 7, late: 7, ko: 4, cool: 0.5, big: 0.5, rep: 3, repL: 1.5, tru: 2, truL: 1 };
  function rvHeat(c, r) {
    if (!r || !r.k) return 0;
    var fl = r.k === 'life' ? RV_HEAT.life : 0, h = r.h == null ? (r.k === 'life' ? fl : RV_HEAT.start) : r.h;
    return Math.round(clamp(h - RV_HEAT.cool * Math.max(0, cmAbsW(c) - (r.ha == null ? cmAbsW(c) : r.ha)), fl, 100));
  }
  // one more meeting: last is the meeting as rvResult keeps it; ko: the loss put Lily out
  function rvHeatAdd(c, r, last, ko) {
    if (!r || !r.k) return 0;
    r.h = clamp(rvHeat(c, r) + RV_HEAT.meet + (rvClose(last.sets) ? RV_HEAT.close : 0) + (rvBig(last.rd) ? RV_HEAT.late : 0) + (ko ? RV_HEAT.ko : 0), 0, 100); r.ha = cmAbsW(c);
    return r.h;
  }
  // what the match is worth outside the score, at today's heat: reputation and Trust, won or lost
  function rvStakes(c, r) {
    var f = rvHeat(c, r) / 100, r1 = function (v) { return Math.round(v * 10) / 10; };
    return { h: Math.round(f * 100), w: { rep: r1(RV_HEAT.rep * f), tru: Math.round(RV_HEAT.tru * f) }, l: { rep: r1(RV_HEAT.repL * f), tru: Math.round(RV_HEAT.truL * f) } };
  }
  // the pressure both teams play under: the match's own big-match value, raised by heat (the engine caps it at 1)
  function rvBigOf(c, r, big) { return r && r.k ? clamp((big || 0) + RV_HEAT.big * rvHeat(c, r) / 100, 0, 1) : big || 0; }
  // Rivals adapt. After a meeting she works on what Lily exposed and leans on what worked, read from her own stat line.
  // Each is one rating point for the next meetings with Lily, paid for by a point off a skill the match didn't call on,
  // so her shifts always add up to zero: she is a different player against Lily, not a better one. No skill moves more
  // than RV_AD.cap either way. The shifts are kept on the rivalry (r.ad), with what she last worked on and leaned on (r.af).
  var RV_AD = { cap: 3, sk: ['serve', 'pass', 'set', 'hit', 'block', 'def'], sre: 0.12, ae: 0.2, se: 0.2, ace: 2, kill: 6, blk: 2, dig: 6 };   // the bars for exposed (rates) and for what worked (counts in the match)
  function rvAdaptRead(st) {
    if (!st) return { fix: null, lean: null, use: {} };
    var bad = { pass: (st.sre || 0) / Math.max(4, st.rec || 0) / RV_AD.sre, hit: (st.ae || 0) / Math.max(6, st.att || 0) / RV_AD.ae, serve: (st.se || 0) / Math.max(6, st.sva || 0) / RV_AD.se };
    var use = { serve: (st.ace || 0) * 2.5, pass: (st.rec || 0) * 0.15, set: (st.ast || 0) * 0.5, hit: (st.k || 0) - (st.ae || 0), block: (st.blk || 0) * 2.5, def: (st.dig || 0) * 0.8 };
    var fix = null, lean = null;
    ['pass', 'hit', 'serve'].forEach(function (k) { if (bad[k] >= 1 && (!fix || bad[k] > bad[fix])) fix = k; });
    var good = { serve: (st.ace || 0) / RV_AD.ace, hit: ((st.k || 0) - (st.ae || 0)) / RV_AD.kill, block: (st.blk || 0) / RV_AD.blk, def: (st.dig || 0) / RV_AD.dig };   // each against an ordinary match of hers
    ['serve', 'hit', 'block', 'def'].forEach(function (k) { if (k !== fix && good[k] >= 1 && (!lean || good[k] > good[lean])) lean = k; });
    return { fix: fix, lean: lean, use: use };
  }
  function rvAdapt(r, st) {
    if (!r || !r.k || !st) return null;
    var R = rvAdaptRead(st), ad = r.ad || {}, done = { fix: null, lean: null }, gave = null;
    ['fix', 'lean'].forEach(function (w) {
      var up = R[w]; if (!up || (ad[up] || 0) >= RV_AD.cap) return;
      var from = RV_AD.sk.filter(function (k) { return k !== R.fix && k !== R.lean && (ad[k] || 0) > -RV_AD.cap; }).sort(function (a, b) { return ((a === gave) - (b === gave)) || (R.use[a] - R.use[b]) || ((ad[b] || 0) - (ad[a] || 0)) || (RV_AD.sk.indexOf(a) - RV_AD.sk.indexOf(b)); })[0];
      if (!from) return;
      ad[up] = (ad[up] || 0) + 1; ad[from] = (ad[from] || 0) - 1; done[w] = up; gave = from;
    });
    RV_AD.sk.forEach(function (k) { if (!ad[k]) delete ad[k]; });
    r.ad = ad; if (done.fix || done.lean) r.af = [done.fix || '', done.lean || '']; else delete r.af;
    return done;
  }
  // her sheet against Lily: the shifts applied to her (one of the two players of the team; ids in the team's order)
  function rvAdaptApply(r, them, tid) {
    if (!r || !r.k || !r.ad || !them) return them;
    var j = String(tid || '').split('-').map(Number).indexOf(r.pa); if (j < 0 || !them[j]) return them;
    Object.keys(r.ad).forEach(function (k) { if (typeof them[j][k] === 'number') them[j][k] = clamp(them[j][k] + r.ad[k], 1, 99); });
    return them;
  }
  // her stat line from a finished match (M.them is in the team's order)
  function rvStatOf(r, M, tid) { var j = String(tid || '').split('-').map(Number).indexOf(r.pa); return j >= 0 && M && M.them && M.them[j] ? M.them[j].st : null; }
  var RV_SKN = { serve: 'serve', pass: 'passing', set: 'setting', hit: 'hitting', block: 'block', def: 'defense' };
  // one plain line for the rival page and the match-day box, or ''
  function rvAdaptTxt(r) {
    var f = r && r.af; if (!f || (!f[0] && !f[1])) return '';
    return 'Since the last meeting she has ' + (f[0] ? 'worked on her ' + RV_SKN[f[0]] : '') + (f[0] && f[1] ? ' and ' : '') + (f[1] ? 'leaned on her ' + RV_SKN[f[1]] : '') + '.';
  }
  // players Lily can't be offered as a partner: her rivals
  function rvSkip(c, skip) { rvNow(c).forEach(function (r) { if (r.k) skip[r.pa] = 1; }); return skip; }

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
    if (t === r.ll) { if (v.pb) { who = v.b; t = f + ' ' + rvVoice(rvPs(c, v.pb), k); } if (t === r.ll) t = f; }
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
