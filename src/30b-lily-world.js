  /* ---------- Lily in the player world (src/17): her partner, rivals and opponents are world players ----------
     The world lives in C.cm.world and rolls its own dice; this part only connects Lily's career to it.
     Lily's event gets an entry list when she enters (E.wd: k event key, f teams as player-id pairs, met, cur); her opponents
     come from that list; when the event ends everyone in it gets a finish (wdPlace). Events she isn't in are played by
     the formula at the end of each week (wdWeek). An event entered before the world existed (an older save) has no E.wd
     and finishes on the old rules. */
  function cmLvl(c) { var ag = c.week >= CM_BDAY ? c.age : c.age + 1; return c.stage === 'pro' ? 'p' : c.stage === 'college' ? 'c' : 'y' + cmDiv(ag); }
  function cmSchIdx(n) { for (var i = 0; i < CM_SCHOOLS.length; i++) if (CM_SCHOOLS[i].n === n) return i; return null; }
  function cmEvKey(c, E) {
    if (E.kind === 'dual') return null;
    var k = c.year + '-' + E.w + '-';
    if (c.stage === 'youth') return k + cmLvl(c);
    if (c.stage === 'college') return k + 'c';
    return k + (E.tier === 'pro' ? (/^Pro Challenge/.test(E.name) ? 'p0' : 'p1') : 'p');
  }
  // a world player's look: kept from an older save, or made from their look seed (never the game's dice)
  function cmWdLook(p) {
    if (p.lk) return p.lk;
    var R = srng(p.ls >>> 0), pk = function (a) { return a[Math.floor(R() * a.length)]; };
    return Object.assign({}, BASE_LOOK, { hair: pk(['long', 'ponytail', 'ponytail', 'braids', 'bun', 'curly', 'high ponytail', 'wavy', 'bob']), hc: LOOKS.hc[1 + Math.floor(R() * 4)], sk: pk(LOOKS.sk), top: pk(['tank', 'sports bra', 'crop top']), slen: pk(['short', 'regular', 'compression']), shorts: pk(LOOKS.shorts), head: pk(['none', 'visor', 'headband', 'none']), headc: pk(LOOKS.headc), glasses: R() < 0.25 ? 'sunglasses' : 'none' });
  }
  function cmSurname(p) { return String(p.n).split(' ').pop(); }
  function cmTeamOf(W, ids) { var p = wdById(W, ids[0]), q = wdById(W, ids[1]); return p && q ? { id: p.i + '-' + q.i, p: [p, q], o: (p.o + q.o) / 2 } : null; }

  // a new world: last season is played out too, then this season up to this week, so entry lists and seeds have history
  function cmWorldMake(c, seed) {
    var W = wdNew(seed, c.year - 1), w;
    for (w = 1; w <= 52; w++) wdWeek(W, c.year - 1, w);
    wdSeason(W, c.year);
    for (w = 1; w < c.week; w++) wdWeek(W, c.year, w);
    return W;
  }
  // an older save, once: the world is made from a seed taken from the save; her rivals and partner join it
  function cmWorldInit(c) {
    var W = c.world = cmWorldMake(c, hashN(JSON.stringify(c.cap || c.s) + ':' + c.year + ':' + c.week)), lvl = cmLvl(c), sc = c.stage === 'college' && c.school ? cmSchIdx(c.school.n) : null;
    var age = c.stage === 'pro' ? 26 : c.stage === 'college' ? 20 : c.week >= CM_BDAY ? c.age : c.age + 1;
    var join = function (name, look, o) { var p = wdAdd(W, W.y - age, o, lvl.charAt(0), sc); p.n = name; if (look) p.lk = look; p.k = 1; return p; };
    (c.rivals || []).forEach(function (r) {
      if (r.pa) return;
      var o = cmOvr(c.s) + (r.edge || 0) / 2, a = join(r.a, r.la, o), b = join(r.b, r.lb, o);
      a.m = b.i; b.m = a.i; r.pa = a.i; r.pb = b.i; if (r.stage === c.stage) a.rv = b.rv = 1;
    });
    if (c.partner && c.partner.s && !c.partner.wid) { var p = join(c.partner.name, c.partner.look, cmOvr(c.partner.s)); p.m = 'L'; c.partner.wid = p.i; }   // a partner saved before Stage 0; ptHomeFix then moves her in
  }
  // a partner offer becomes a real world player near the offer's level (same school in college)
  function cmWorldOffer(c, off, skip) {
    var W = c.world; if (!W || !off || !off.s) return off;
    var lvl = cmLvl(c), sc = c.stage === 'college' && c.school ? cmSchIdx(c.school.n) : null;
    var age = c.stage !== 'pro' ? null : off.role === 'star' ? function (a) { return a >= 26; } : off.role === 'project' ? function (a) { return a <= 25; } : null;
    var p = wdNear(W, lvl, W.y, cmOvr(off.s), sc, skip, age), d = p.o - cmOvr(off.s);
    SK.forEach(function (k) { off.s[k] = clamp(Math.round(off.s[k] + d), 5, 95); });
    off.name = p.n; off.look = Object.assign({}, cmWdLook(p), { body: off.look.body }); off.wid = p.i;
    if (skip) skip[p.i] = 1;
    return off;
  }
  // Lily changes partner: the old one goes back to the pool, the new one leaves their pair and moves onto her world player
  // (src/30a ptMove). Returns the new c.partner: the partnership only (or the whole partner when there is no world).
  function cmWorldPartner(c, np) {
    var W = c.world; if (!W) return np;
    var old = c.partner, oh = ptHome(c);
    if (old && old.wid) { wdLilyRelease(W, old.wid, cmOvr(ptSheet(c))); ptDrop(oh); }
    if (np && !np.wid && np.s) { var lvl = cmLvl(c), q = wdAdd(W, W.y - (c.stage === 'pro' ? 26 : c.stage === 'college' ? 20 : c.age), cmOvr(np.s), lvl.charAt(0), c.stage === 'college' && c.school ? cmSchIdx(c.school.n) : null); q.n = np.name; q.lk = np.look; np.wid = q.i; }
    if (np && np.wid) { var p = wdLilyPair(W, np.wid); if (p) return ptMove(np, p); }
    return np;
  }
  // rivals: real teams at her level, a little better than her
  function cmWorldRival(c) {
    var W = c.world, lvl = cmLvl(c), mine = c.partner && c.partner.wid, taken = {};
    (c.rivals || []).forEach(function (r) { taken[r.pa] = taken[r.pb] = 1; });
    var edge = 2 + Math.floor(rnd() * 4), tgt = cmOvr(c.s) + edge;
    var T = wdTeams(W, lvl, W.y).filter(function (t) { return !taken[t.p[0].i] && !taken[t.p[1].i] && t.p[0].i !== mine && t.p[1].i !== mine; });
    if (!T.length) return null;
    T.sort(function (a, b) { return Math.abs(a.o - tgt) - Math.abs(b.o - tgt); });
    var t = T[Math.floor(wdR(W) * Math.min(3, T.length))];
    t.p.forEach(function (p) { p.k = 1; p.rv = 1; });
    return { id: 'r' + cmAbsW(c).toString(36) + t.id, a: t.p[0].n, b: t.p[1].n, la: cmWdLook(t.p[0]), lb: cmWdLook(t.p[1]), pa: t.p[0].i, pb: t.p[1].i, edge: edge, w: 0, l: 0, stage: c.stage };
  }
  // Renaming (Eli, Dec 16: "Characters should be able to be renamed. Especially your partner"): a world player's name is her
  // one home (n), so the new name shows everywhere from now on; rivals keep a copy, which follows. n0 keeps the name she was
  // made with, because her defense splits come from it (dsubOf, src/10): a renamed player plays exactly as before.
  // A partner with no world player (some old saves) keeps her name in c.partner. History (former partners) is left as it was.
  var CM_RN_MAX = 24;
  function cmRnClean(nm) { return String(nm == null ? '' : nm).replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim().slice(0, CM_RN_MAX); }
  function cmRename(c, wid, nm) {
    nm = cmRnClean(nm); if (!nm || !c) return false;
    var p = wid && c.world ? wdById(c.world, wid) : null, r = c.partner;
    if (!p && !(wid === 'pt' && r && r.name)) return false;
    var o = p ? p : r, k = p ? 'n' : 'name', was = o[k]; if (was === nm) return false;
    if (o.n0 == null) o.n0 = was; else if (o.n0 === nm) delete o.n0;
    o[k] = nm;
    if (p) (c.rivals || []).forEach(function (rv) {
      [['pa', 'a'], ['pb', 'b']].forEach(function (f) { if (rv[f[0]] === p.i) rv[f[1]] = rv[f[1]] === was ? nm : cmSurname({ n: nm }); });
    });
    return true;
  }
  function cmRivalOf(c, t) { var a = t.p[0].i, b = t.p[1].i; return (c.rivals || []).filter(function (r) { return r.stage === c.stage && ((r.pa === a && r.pb === b) || (r.pa === b && r.pb === a)); })[0] || null; }

  // Lily enters: her entry list (her rivals enter whenever they are a team at her level)
  function cmWorldEnter(c, E) {
    var W = c.world; if (!W || !E) return;
    if (E.fmt === 'tour') { cmTourEnter(c, E); return; }
    var y = c.year, wk = wdWk(y, E.w), key = cmEvKey(c, E), lvl = cmLvl(c), f;
    if (E.kind === 'dual') f = wdTeams(W, 'c', y, cmSchIdx(cmOppSchool(E.w)));
    else {
      var ev = { lvl: lvl, base: E.base + 1.5, top: E.tier === 'olympics' || E.tier === 'finals', sc: null }, n = (E.tier === 'finals' ? 8 : WD_SET.n) - 1;
      f = wdField(W, ev, y, wk, n, null, WD_SET.lily);
      (c.rivals || []).forEach(function (r) {
        if (r.stage !== c.stage) return;
        var t = cmTeamOf(W, [r.pa, r.pb]);
        if (!t || t.p[0].m !== t.p[1].i || wdLvl(t.p[0], y) !== lvl || f.some(function (x) { return x.id === t.id; })) return;
        var far = 0; f.forEach(function (x, j) { if (Math.abs(x.o - E.base) > Math.abs(f[far].o - E.base)) far = j; });
        if (f.length >= n) f[far] = t; else f.push(t);
      });
    }
    E.wd = { k: key, f: f.map(function (t) { return [t.p[0].i, t.p[1].i]; }), met: [] };
  }
  // her next opponent: a team from the entry list, the one closest to the strength this round usually brings (tgt).
  // For now the team plays Lily at tgt (as before the world), so her difficulty doesn't change; the real tour (piece C2)
  // switches this to the team's own rating once entry lists follow the ranking.
  function cmWorldOpp(c, E, rd) {
    var W = c.world, met = {}, T;
    E.wd.met.forEach(function (m) { met[m.t] = 1; });
    T = E.wd.f.map(function (ids) { return cmTeamOf(W, ids); }).filter(function (t) { return t; });
    var left = T.filter(function (t) { return !met[t.id]; }); if (left.length) T = left;
    if (!T.length) return null;
    var tgt = E.base + (CM_RB[rd] || 0) + (rnd() * 4 - 2), big = rd === 'Final' || rd === 'Semifinal';
    var rv = T.filter(function (t) { return cmRivalOf(c, t); });
    if (rv.length && rnd() < (big || E.kind === 'dual' ? 0.45 : 0.22)) { var rt = rv[Math.floor(wdR(W) * rv.length)]; return { t: rt, riv: cmRivalOf(c, rt), tgt: tgt }; }
    var wt = T.map(function (t) { var d = (t.o - tgt) / 1.5; return Math.exp(-d * d) + 1e-6; }), sum = wt.reduce(function (a, b) { return a + b; }, 0), r = wdR(W) * sum, j = 0;
    while (j < wt.length - 1 && (r -= wt[j]) > 0) j++;
    return { t: T[j], riv: cmRivalOf(c, T[j]), tgt: tgt };
  }
  // Lasting habits (Eli, Dec 11, choice 2B): a world player plays like herself every time Lily meets her. Her serve habits
  // and attack habits are the ones makeOpp would draw (same chances), but drawn from her own id instead of the match's
  // dice, so they are the same next week and next year. What she can do still grows with her level (q.sr.can, q.atk.can).
  // Nothing is saved: the habits are worked out from the id each time. A team style (applyIdn) may still shape them after.
  function cmHabit(q, wp) {
    if (!q || !wp || wp.i == null) return q;
    var R = srng(hashN('habit:' + wp.i)), u = []; for (var k = 0; k < 10; k++) u.push(R());
    var tv = q.tv || 5, hi = tv >= 7.5, mid = tv >= 5.5, lo = tv >= 3.5, gF = q.g === 'f';
    var can = ((q.sr && q.sr.can) || ['basic']).filter(function (t) { return t !== 'sky'; });
    if (tv >= 4 && u[0] < 0.12) can = can.slice(0, 1).concat(['sky'], can.slice(1));
    var pref = can.indexOf('sky') >= 0 && u[1] < 0.4 ? 'sky' : hi ? (u[2] < 0.5 ? 'topspin' : 'jumpfloat') : mid ? (u[2] < 0.5 ? 'jumpfloat' : 'float') : lo ? (u[2] < 0.8 ? 'float' : 'basic') : 'basic';
    if (gF && pref === 'topspin' && u[3] < 0.6) pref = 'jumpfloat';
    if (can.indexOf(pref) < 0) pref = can[can.length - 1];
    q.sr = { can: can, pref: pref, weak: u[4] < 0.3 ? [u[5] < 0.5 ? 'jumpfloat' : 'topspin'] : [], side: u[6] < 0.35 ? (u[7] < 0.5 ? 'left' : 'right') : 'none' };
    var ak = (q.atk && q.atk.can) || DEF_ATK.can, ost = u[8] - (gF ? 0.08 : 0), style = ost < 0.35 ? 'power' : ost < 0.7 ? 'balanced' : 'placement';
    var fav = style === 'placement' ? (u[9] < 0.6 ? 'roll' : 'poke') : u[9] < 0.7 ? 'cross' : 'middle';
    q.atk = { can: ak, style: style, fav: ak.indexOf(fav) >= 0 ? fav : ak[0] };
    return q;
  }
  // Scouting notes (Eli, Dec 10, choice 2C): what Lily has seen of a world player in earlier matches, kept on her career as
  // c.notes[playerId] = [shots, block calls, serves, year], each 0 to CM_NOTES.cap. A match against a player adds what she
  // saw of her (a CM_NOTES.per-th of the count) to CM_NOTES.keep of the old note; a note fades by CM_NOTES.fade a year
  // unmet, and only the CM_NOTES.max most recent players are kept. The notes sharpen her reads in a key rally and
  // pre-fill the Take rally data bar (src/16a krNote, src/22 krBar); they change no match result.
  var CM_NOTES = { keep: 0.5, per: 4, cap: 5, fade: 0.7, max: 60 };
  function cmNoteIds(tid) { var ids = String(tid || '').split('-'); return ids.length === 2 && ids[0] && ids[1] ? ids : null; }
  function cmNotesOf(c, tid) {
    var ids = cmNoteIds(tid); if (!ids || !c.notes) return null;
    var out = ids.map(function (id) {
      var n = c.notes[id], f = n ? Math.pow(CM_NOTES.fade, Math.max(0, (c.year || 0) - (n[3] || 0))) : 0, r = function (v) { return Math.round((v || 0) * f * 10) / 10; };
      return n ? { s: r(n[0]), c: r(n[1]), z: r(n[2]) } : { s: 0, c: 0, z: 0 };
    });
    return out.some(function (o) { return o.s + o.c + o.z > 0; }) ? out : null;
  }
  function cmNotesAdd(c, tid, M) {
    var ids = cmNoteIds(tid); if (!ids || !M || !M.rallies) return;
    var seen = krSeenOf(M.rallies, M.rallies.length), old = cmNotesOf(c, tid) || [{ s: 0, c: 0, z: 0 }, { s: 0, c: 0, z: 0 }];
    c.notes = c.notes || {};
    ids.forEach(function (id, j) {
      var up = function (k) { return Math.round(Math.min(CM_NOTES.cap, old[j][k] * CM_NOTES.keep + seen[j][k] / CM_NOTES.per) * 10) / 10; };
      c.notes[id] = [up('s'), up('c'), up('z'), c.year || 0];
    });
    var all = Object.keys(c.notes);
    if (all.length > CM_NOTES.max) all.sort(function (a, b) { return (c.notes[a][3] || 0) - (c.notes[b][3] || 0); }).slice(0, all.length - CM_NOTES.max).forEach(function (id) { delete c.notes[id]; });
  }
  // the event is over: everyone in it gets a finish (duals: only Lily and her partner have a result)
  function cmWorldFinish(c, E, fin) {
    var W = c.world; if (!W || !E.wd) return;
    if (E.td) { cmTourFinish(c, E, fin); return; }
    var wk = wdWk(c.year, E.w), ids = !E.sub && c.partner && c.partner.wid ? [c.partner.wid] : [];
    if (E.kind === 'dual') { wdRec(W.L, wk, 'dual', fin); ids.forEach(function (id) { var p = wdById(W, id); if (p) wdRec(p, wk, 'dual', fin); }); return; }
    var field = E.wd.f.map(function (x) { return cmTeamOf(W, x); }).filter(function (t) { return t; });
    wdPlace(W, { tier: E.tier, fmt: E.fmt }, field, wk, { fin: fin, ids: ids }, E.wd.met);
    if (E.wd.k) W.done[E.wd.k] = 1;
  }
  // end of each week: the rest of the world plays its events; her partner's rating follows their skill sheet
  function cmWorldWeek(c) {
    var W = c.world; if (!W || c.retired) return;
    fpSync(ptHome(c));
    var busy = {}; if (c.ev && c.ev.wd) c.ev.wd.f.forEach(function (x) { busy[x[0]] = busy[x[1]] = 1; });
    if (c.ev && c.ev.td) c.ev.td.dir.concat(c.ev.td.q).forEach(function (id) { if (id !== 'L') id.split('-').forEach(function (pid) { busy[+pid] = 1; }); });
    wdWeek(W, c.year, c.week, null, busy);
  }

  /* ---- Lily's ranking (decision K2): her place in the world's table at her level (src/17 wdTable). Youth: her own best
     4 results in her age group; college and pro: her team's (Lily and her current partner) best 8 results together. */
  var cmRkMemo = { k: '', v: null };
  function cmTable(c) {
    var W = c.world, wk = wdWk(c.year, c.week), pid = c.partner && c.partner.wid, key = [c.year, c.week, W.r, W.L.res.length, pid, cmLvl(c)].join(':');
    if (cmRkMemo.k !== key) cmRkMemo = { k: key, v: wdTable(W, cmLvl(c), c.year, wk, { ids: pid ? [pid] : [] }) };
    return cmRkMemo.v;
  }
  function cmMe(c) { var T = cmTable(c); for (var i = 0; i < T.length; i++) if (T[i].me) return { rk: T[i].rk, n: T.length, pts: T[i].pts, T: T }; return { rk: T.length, n: T.length, pts: 0, T: T }; }
  // the old formula rank, from season points (careers without a world, and the starting place for older saves)
  function cmRankF(c) { return c.stage === 'pro' ? Math.max(1, Math.round(80 * Math.exp(-c.pts / 300))) : Math.max(1, Math.round(250 * Math.exp(-c.pts / 220))); }
  // her rank as a share of the table (1 = last): rules written for the old 250-place youth scale use this
  function cmRankFrac() { var c = CM; if (!c.world || c.retired) return cmRankF(c) / (c.stage === 'pro' ? 80 : 250); var m = cmMe(c); return m.rk / m.n; }
  // older saves, once: carried points put her where her old rank was, as a share of today's table; they expire in 365 days
  function cmRankInit(c) {
    var W = c.world; if (!W || W.rk) return; W.rk = 1;
    var T = cmTable(c), want = Math.max(1, Math.round(cmRankF(c) / (c.stage === 'pro' ? 80 : 250) * T.length)), others = T.filter(function (e) { return !e.me; });
    var ref = others[Math.min(others.length, want) - 1], pts = ref ? ref.pts + 1 : 0, mine = cmMe(c).pts;
    if (pts > mine) { W.L.cy = [{ wk: wdWk(c.year, c.week), p: pts - mine }]; cmRkMemo.k = ''; }
  }
  // the table on the Season sheet: the top five, then the rows around her
  function cmRankHtml(c) {
    if (!c.world || c.retired) return '';
    var m = cmMe(c), T = m.T, show = T.filter(function (e) { return e.rk <= 5 || Math.abs(e.rk - m.rk) <= 1; }), last = 0, h = '';
    show.forEach(function (e) { if (e.rk > last + 1) h += '<div class="rkrow gap">…</div>'; last = e.rk; h += '<div class="rkrow' + (e.me ? ' me' : '') + '"><span>' + e.rk + '</span><b>' + esc(e.n) + '</b><span>' + e.pts + '</span></div>'; });
    var how = c.stage === 'youth' ? 'Youth, like USA Volleyball: each player on her own, her best 4 results in the last 365 days, in her age group.' : 'Like the World Federation: a result counts for 365 days. The table is each team\'s best 8 results together, so a new partnership starts from what the two have won together. Entry lists and seeds use each player\'s best 3 of their last 4 results, added for the pair.';
    return '<div class="rktab"><div class="ptitle px">' + icon('trophy', 10) + ' ' + esc(c.stage === 'pro' ? 'WORLD RANKING' : c.stage === 'college' ? 'COLLEGE RANKING' : cmDiv(cmAgeAtEvent(c)) + ' RANKING') + infoChip('Ranking', how) + '</div>' + h + '</div>';
  }
  function cmAgeAtEvent(c) { return c.week >= CM_BDAY ? c.age : c.age + 1; }

  /* ---- the real tour (decision C2): Lily enters Futures, Challenge and Elite16 events by her team's entry points, within
     travel money and rest limits; the draw (src/17 wdTourWalk) decides who she plays, and every other match of the event.
     E.td is the draw, E.tw her results so far (true = won). */
  var CM_TOUR_PRIZE = { champ: 30000, final: 18000, third: 12000, fourth: 10000, qf: 6000, r9: 4000, r13: 3000, r17: 2500, r19: 2000, r21: 1500, r25: 1000, r33: 800 };
  function cmTourPartner(c) { return c.world && c.partner && c.partner.wid ? wdById(c.world, c.partner.wid) : null; }
  // her team for an entry list: entry points (the Finals go by the ranking table) and rating
  function cmTourTeam(c, tier, wk) {
    var W = c.world, q = cmTourPartner(c), ps = ptSheet(c), po = ps ? cmOvr(ps) : cmOvr(c.s);
    var ep = WD_TOUR[tier].top === 'table' ? (q ? wdTablePts(W.L, q, wk) : wdBest(wdCarry(W.L, wk), WD_RK.table)) : wdEntry(W.L, wk) + (q ? wdEntry(q, wk) : 0);
    return { ep: ep, o: (cmOvr(c.s) + po) / 2 };
  }
  // where she stands on an event's entry list today: main draw, qualifier or reserve (out); memoized per week
  var cmTourMemo = { k: '', v: {} };
  function cmTourSt(c, tier, w) {
    var W = c.world, wk = wdWk(c.year, c.week), q = cmTourPartner(c);
    var k = [c.year, c.week, W.r, W.L.res.length, q ? q.i : 0, Math.round(cmOvr(c.s))].join(':');
    if (cmTourMemo.k !== k) cmTourMemo = { k: k, v: {} };
    var mk = tier + w; if (cmTourMemo.v[mk]) return cmTourMemo.v[mk];
    var en = wdTourEntry(W, tier, c.year, wdWk(c.year, w), cmTourTeam(c, tier, wk)), all = en.dir.concat(en.q), at = all.indexOf('L');
    var os = all.filter(function (id) { return id !== 'L'; }).map(function (id) { return en.o[id]; });
    return (cmTourMemo.v[mk] = { st: en.lily, fed: en.fed, at: at < 0 ? null : at + 1, base: os.length ? os.reduce(function (a, b) { return a + b; }, 0) / os.length : 62, n: all.length });
  }
  // this season's pro events for Lily's calendar
  function cmTourEvents(c) {
    return wdProEvents(c.year).map(function (e) {
      var S = c.world ? cmTourSt(c, e.tier, e.w) : { st: 'main', base: 62 };
      return { w: e.w, name: e.name, kind: 'tourney', tier: e.tier, fmt: 'tour', base: Math.round(S.base * 10) / 10, rounds: [S.st === 'qual' ? 'Qualifier 1' : 'Pool 1'], need: { tour: 1 } };
    });
  }
  // the limits: a place on the entry list, travel money, two weeks of events in a row at most
  function cmTourRest(c, w) { var d1 = c.evDone[c.year + '-' + (w - 1)], d2 = c.evDone[c.year + '-' + (w - 2)]; return !(d1 && d1 !== 'Skipped' && d2 && d2 !== 'Skipped'); }
  function cmTourCost(E) { return WD_TOUR[E.tier].cost || 0; }
  function cmTourQual(E) {
    var c = CM; if (!c.world) return true;
    var S = cmTourSt(c, E.tier, E.w), cost = cmTourCost(E);
    return S.st !== 'out' && S.st !== 'high' && (c.money || 0) >= cost && cmTourRest(c, E.w);
  }
  function cmTourNeed(E) {
    var c = CM; if (!c.world) return '';
    var S = cmTourSt(c, E.tier, E.w), T = WD_TOUR[E.tier], cost = cmTourCost(E), cut = T.main + (T.q || 0);
    if (S.st === 'high') return T.n + ' events are for teams ranked ' + T.band[0] + ' and below; hers is in the top ' + (T.band[0] - 1);
    if (S.st === 'out') return T.top === 'table' ? 'top ' + T.main + ' in the world ranking only, she is #' + cmRank() : T.top ? 'top ' + T.main + ' teams by entry points only' : 'reserve list: her team is #' + S.at + ' by entry points, the cut is #' + cut;
    if (!cmTourRest(c, E.w)) return 'she needs a rest week after two events in a row';
    if ((c.money || 0) < cost) return 'travel costs ' + money(cost) + ', she has ' + money(c.money || 0);
    return (S.st === 'qual' ? 'qualifier' : 'main draw') + (S.fed ? ' (her federation\'s place)' : ' (entry #' + S.at + ')') + (cost ? ' · travel ' + money(cost) : '');
  }
  function cmTourEnter(c, E) {
    var W = c.world, wk = wdWk(c.year, E.w), cost = cmTourCost(E);
    var tm = cmTourTeam(c, E.tier, wk); if (E.wc) tm.wc = 1;   // a wildcard: the last qualifier place (src/30e)
    var en = wdTourEntry(W, E.tier, c.year, wk, tm);
    E.td = wdTourDraw(E.tier, en, Math.floor(wdR(W) * 4294967296)); E.tw = [];
    var R = wdTourWalk(E.td, []); E.rounds = [R.next ? R.next.rd : 'Pool 1']; E.ri = 0;
    E.wd = { k: cmEvKey(c, E), f: [], met: [] };
    if (cost) { c.money -= cost; E.cost = cost; }
  }
  // after each of her matches: walk the draw again with her results; the next round, or her finish
  function cmTourAdvance(E, win) {
    E.tw = (E.tw || []).concat([!!win]);
    var R = wdTourWalk(E.td, E.tw);
    if (R.next) { E.rounds.push(R.next.rd); E.ri = E.rounds.length - 1; return null; }
    return R.lily || 'r33';
  }
  // her next opponent is whoever the draw sends; they play at their own rating
  function cmTourOpp(c, E) {
    var R = wdTourWalk(E.td, E.tw || []); if (!R.next) return null;
    var id = R.next.opp, t = cmTeamOf(c.world, id.split('-').map(Number)); if (!t) return null;
    return { t: t, riv: cmRivalOf(c, t), tgt: E.td.o[id], own: true };
  }
  function cmTourFinish(c, E, fin) {
    var W = c.world, wk = wdWk(c.year, E.w), R = wdTourWalk(E.td, E.tw || [], true), M = wdIdx(W);
    E.td.dir.concat(E.td.q).forEach(function (id) { if (id === 'L') return; id.split('-').forEach(function (pid) { var p = M[+pid]; if (p) wdRec(p, wk, E.tier, R.fin[id] || 'r33'); }); });
    wdRec(W.L, wk, E.tier, fin);
    var q = !E.sub && cmTourPartner(c); if (q) wdRec(q, wk, E.tier, fin);
    if (E.wd && E.wd.k) W.done[E.wd.k] = 1;
  }
  function cmTourPrize(c, E, fin) { return Math.round((CM_TOUR_PRIZE[fin] || 0) * (WD_TOUR[E.tier].prize || 0) * ptSplit(c) / 0.5); }
  // the format line on the event card
  function cmTourFmt(E) {
    var T = E && WD_TOUR[E.tier]; if (!T) return '';
    var S = CM.world ? cmTourSt(CM, E.tier, E.w) : { st: 'main' }, pools = Math.round(T.main / (T.ps || 4)), ko = T.adv === 'elite' ? 'pool winners to the quarterfinals, 2nd and 3rd to a round of 12' : 'the top two of each pool' + (T.adv > pools * 2 ? ' and the best thirds' : '') + ' to the knockout rounds';
    return T.n + ': ' + T.main + ' teams in ' + pools + ' pools of ' + (T.ps || 4) + (T.pool === 'mod' ? ' (winners and losers play a second match)' : ' (everyone plays everyone)') + ', then ' + ko + '. Every match 2 of 3 sets.' +
      (T.q ? ' ' + T.q + ' teams play a qualifier for ' + T.qa + ' places: one loss and you are out.' : '') + (S.st === 'qual' ? ' Lily starts in the qualifier.' : '');
  }
