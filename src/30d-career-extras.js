
  /* ================= Career extras, stage 2 (docs/career-extras.md): casual coed 4s and skills contests =================
     Optional weekends for Lily only, on weeks with no event on her calendar. Nothing here draws dice or changes the career
     until the player presses Play, so a career that never plays them is the same career, and they never hold the week or
     stop the clock. The world, the ranking and her doubles record are never touched.
     Save (all optional): c.xw = the week (cmAbsW) of her last extra, c.xr = its result card, c.xc = her extras record. */
  var XC = {
    coedEvery: 4,      // a coed 4s weekend every 4th week with nothing on her calendar (indoor sand gyms in winter, the beach in summer)
    coedN: 3,          // pool play: three games
    coedLen: 'one21',  // of one set to 21
    coedXp: 2.2,       // four players share the ball, so she touches it about half as often as in doubles: this makes a coed game teach
                       // what a doubles game of the same length and level does (Eli, Q6: same skill gains; measured in tests/career-extras.js)
    coedMental: 2,     // Mental XP from a coed game: twice a doubles game's (Eli, Q6: casual, fun volleyball refreshes her)
    coedEnergy: 4,     // energy per coed game: +4 (a doubles match costs 7)
    ctTries: 10,       // attempts per contest entrant
    ctField: 8,        // entrants, Lily included
    ctXp: 8,           // XP in the contest's skill for taking part (about one short practice of reps); +4 more for a top-3 finish
    ctEnergy: 3        // a contest is a short morning: -3 energy
  };
  // the four contests (Eli, Q4), each on its own week of the season (moved to the next free week if her calendar has an event then)
  var XC_CT = {
    serve: { n: 'Serving contest', sk: 'serve', w: 15, d: 'Ten serves at targets in the deep corners and along the lines.' },
    hit: { n: 'Hitting contest', sk: 'hit', w: 25, d: 'Ten swings off a coach\'s set at zones on the far court.' },
    block: { n: 'Blocking contest', sk: 'block', w: 37, d: 'Ten jumps against a coach hitting from a box: a stuff or a clean touch scores.' },
    def: { n: 'Defense contest', sk: 'def', w: 43, d: 'Ten hard-driven balls from a coach: a dig the setter can play scores.' }
  };
  var XC_BOYS = ['Tyler', 'Justin', 'Marco', 'Andre', 'Kai', 'Diego', 'Luca', 'Jalen', 'Noah', 'Mateo', 'Owen', 'Theo', 'Malik', 'Rafa', 'Miles', 'Devin'];
  var xcLast = null;   // the last coed day's games, kept in memory only so they can be watched (never saved)

  function xcCalW(c) { var o = {}; cmEvents().forEach(function (e) { o[e.w] = 1; }); return o; }
  // each contest's week, moved forward past her calendar's events and the contests before it
  function xcCtWeeks(cal) { var o = {}, used = {}; Object.keys(XC_CT).forEach(function (k) { var w = XC_CT[k].w; while ((cal[w] || used[w]) && w < 52) w++; if (!cal[w] && !used[w]) { o[w] = k; used[w] = 1; } }); return o; }
  function xcKindAt(c, w, cal) {
    if (cal[w]) return null;
    return xcCtWeeks(cal)[w] || (w % XC.coedEvery === 0 ? 'coed' : null);
  }
  // what this week offers ('coed', a contest key, or null). Nothing while she is injured, an event or a decision is under way,
  // or this is an event week (entered, skipped or missed: the extras never share a week with her calendar).
  function xcNow(c) {
    if (!c || c.retired || c.inj || c.pending || c.ev || cmEventNow() || c.evDone[c.year + '-' + c.week]) return null;
    return xcKindAt(c, c.week, xcCalW(c));
  }
  function xcDone(c) { return !!(c && c.xw === cmAbsW(c)); }
  // the next extra on her calendar, for the Home card: [weeks away, kind]
  function xcNext(c) { var cal = xcCalW(c); for (var w = c.week + 1; w <= 52; w++) { var k = xcKindAt(c, w, cal); if (k) return [w - c.week, k]; } return null; }
  function xcRec(c, k) { c.xc = c.xc || {}; return c.xc[k] = c.xc[k] || [0, 0]; }

  // Coed 4s net (docs/realism.md, "Career extras"): the FIVB 4x4 age-group nets, the same for boys and girls (2.00 m to 12,
  // 2.12 m to 14, 2.24 m to 16); from 17, and for adults, the men's net (USA Volleyball Co-Ed 4's).
  function xcNet(c) { var a = c.age; return c.stage !== 'youth' || a > 16 ? NETS.m : a <= 12 ? 200 : a <= 14 ? 212 : 224; }
  function xcVenue(c) { return c.week <= 13 || c.week >= 44 ? 'gym' : 'beach'; }
  // a local player near Lily's level: girls and boys her age in youth (Eli: youth stay in her own age group), adults after
  function xcLocal(c, g, lv) {
    var nm = (g === 'f' ? oneOf(CM_FIRST) : oneOf(XC_BOYS)) + ' ' + oneOf(CM_LAST);
    return makeOpp(clamp(lv * TVK, 0.5, 13), 1, nm, { g: g, age: c.stage === 'youth' ? c.age : null })[0];
  }
  function xcCoed(c) {
    var lv = cmOvr(c.s), mates = [xcLocal(c, 'f', lv + rnd() * 6 - 3), xcLocal(c, 'm', lv + rnd() * 6 - 3), xcLocal(c, 'm', lv + rnd() * 6 - 3)];
    var G = [], ups = [], e0 = c.energy, xp = {}, w = 0;
    for (var gi = 0; gi < XC.coedN; gi++) {
      var tl = lv + rnd() * 8 - 4, them = [xcLocal(c, 'f', tl + rnd() * 4 - 2), xcLocal(c, 'f', tl + rnd() * 4 - 2), xcLocal(c, 'm', tl + rnd() * 4 - 2), xcLocal(c, 'm', tl + rnd() * 4 - 2)];
      var us = [cmAsPlayer(c, true)].concat(JSON.parse(JSON.stringify(mates)));
      var plan = autoPlan({ net: xcNet(c), age: c.stage === 'youth' ? c.age : null, venue: xcVenue(c), autoFire: true }, us, them);
      var seed = Math.floor(rnd() * 4294967296), M = seededSim(us, them, 4, plan, XC.coedLen, seed);
      var st = M.us[0].st, L = XPF.cm.lin(st), B = XPF.cm.bonus(M, st), x = {};
      SK.forEach(function (k) { x[k] = (L[k] || 0) * XC.coedXp + (B[k] || 0) * (k === 'mental' ? XC.coedMental : 1); xp[k] = (xp[k] || 0) + x[k]; });
      cmGain(x, cmXpMul(tl) * 0.6).forEach(function (u) { ups.push(u); });
      c.energy = clamp(c.energy + XC.coedEnergy, 0, 100);
      var win = M.res === 'W'; if (win) w++;
      G.push({ res: M.res, s: M.sets.map(function (q) { return q[0] + '-' + q[1]; }).join(', '), opp: them.map(function (p) { return p.name.split(' ')[0]; }).join(', '), k: st.k, dig: st.dig, ace: st.ace });
      xcLast.games.push({ M: M, us: us, them: them, plan: plan, lbl: them.map(function (p) { return p.name.split(' ')[0]; }).join(' / ') });
    }
    var de = Math.round(c.energy - e0), R = xcRec(c, 'coed'); R[0] += w; R[1] += XC.coedN - w;
    var top = Object.keys(xp).sort(function (a, b) { return xp[b] - xp[a]; }).slice(0, 3).filter(function (k) { return xp[k] >= 1; });
    c.xr = { k: 'coed', g: G, mates: mates.map(function (p) { return p.name; }), net: xcNet(c), venue: xcVenue(c), e: de, xp: top.map(function (k) { return [k, Math.round(xp[k])]; }) };
    cmNews('Casual coed 4s' + (xcVenue(c) === 'gym' ? ' at the sand gym' : ' on the beach') + ' with ' + mates.map(function (p) { return p.name.split(' ')[0]; }).join(', ') + ': won ' + w + ' of ' + XC.coedN + ' (' + G.map(function (g) { return g.s; }).join(' · ') + '). Energy +' + de + (ups.length ? ' · +' + ups.join(', +') : '') + '.');
  }
  // a contest: every entrant's tries come from her rating in that skill against the field's level (no input from the player,
  // so playing it can't make Lily better than her ratings: docs/career-extras.md, section 2)
  function xcFieldLv(c) { var E = cmEvents(); return E.length ? E.reduce(function (s, e) { return s + e.base; }, 0) / E.length : cmOvr(c.s); }
  function xcTry(v, lv) { return rnd() < clamp(0.5 + (v - lv) / 40, 0.08, 0.92) ? 1 : 0; }
  function xcContest(c, k) {
    var T = XC_CT[k], lv = xcFieldLv(c), F = [{ n: 'Lily', v: c.s[T.sk], me: 1 }];
    for (var i = 1; i < XC.ctField; i++) F.push({ n: cmName(), v: clamp(Math.round(lv + rnd() * 16 - 8), 1, 99) });
    F.forEach(function (p) { var h = ''; for (var t = 0; t < XC.ctTries; t++) h += xcTry(p.v, lv); p.h = h; p.sc = h.split('1').length - 1; p.tb = 0; });
    for (var r = 0; r < 10; r++) {   // sudden death between the leaders, one try each
      var best = Math.max.apply(null, F.map(function (p) { return p.sc * 100 + p.tb; })), lead = F.filter(function (p) { return p.sc * 100 + p.tb === best; });
      if (lead.length < 2) break;
      lead.forEach(function (p) { p.tb += xcTry(p.v, lv); });
    }
    F.sort(function (a, b) { return (b.sc * 100 + b.tb) - (a.sc * 100 + a.tb); });
    var pl = 0; F.forEach(function (p, j) { if (p.me) pl = j + 1; });
    var x = {}; x[T.sk] = XC.ctXp + (pl <= 3 ? 4 : 0); if (pl === 1) x.mental = 3;
    var ups = cmGain(x, 1), S = cmShopCfg(c), prize = pl === 1 ? ({ bud: 25, nil: 100, money: 1500 })[S.key] : 0;
    if (prize) c[S.key] = (c[S.key] || 0) + prize;
    c.energy = clamp(c.energy - XC.ctEnergy, 0, 100);
    var R = xcRec(c, k); R[1]++; if (pl === 1) R[0]++;
    c.xr = { k: k, pl: pl, prize: prize, f: F.map(function (p) { return [p.me ? 'Lily' : p.n, p.sc, p.h, p.tb, p.me ? 1 : 0]; }) };
    cmNews(T.n + ': ' + cmOrd(pl) + ' of ' + XC.ctField + ' (' + F[pl - 1].sc + '/' + XC.ctTries + ')' + (prize ? ', ' + money(prize) : '') + (ups.length ? ' · +' + ups.join(', +') : '') + '.', pl === 1);
  }
  // Play pressed (inside a press's career dice, src/32)
  function xcPlay(c) {
    var k = xcNow(c); if (!k || xcDone(c)) return;
    xcLast = { w: cmAbsW(c), games: [] };
    if (k === 'coed') xcCoed(c); else xcContest(c, k);
    c.xw = cmAbsW(c);
  }
  // watching a coed game already played: its result is in, so this is a replay (no timeouts or abilities: src/23, toLeft)
  function xcWatch(i) {
    var c = C.cm, g = xcLast && xcLast.w === cmAbsW(c) && xcLast.games[i]; if (!g || cmBusy) return;
    cmBusy = true; renderCM();
    launchMatch({ M: g.M, us: g.us, them: g.them, fmt: 4, len: XC.coedLen, plan: g.plan, crowd: 0.3, view: true, usLabel: 'Lily + ' + g.us.slice(1).map(function (p) { return p.name.split(' ')[0]; }).join(', '), themLabel: g.lbl + ' (coed 4s, game ' + (i + 1) + ')', evName: 'Coed 4s',
      onDone: function () { cmBusy = false; renderCM(); } });
  }
  var XC_TIP = {
    coed: 'Casual coed 4s: two women and two men a side, pool play of three games to 21. No ranking points and not in her doubles record. Skill gains like a doubles game, more Mental, and it gives energy back instead of using it.',
    ct: 'A skills contest at the club, camp or tour fan fest. Her rating in that skill decides how she does. Taking part gives a little XP in it; a win pays a small prize.'
  };
  function xcNetTxt(n) { return (n / 100).toFixed(2) + ' m net'; }
  // the Home card under the training week
  function xcHtml(c) {
    var k = xcNow(c), done = xcDone(c) && c.xr;
    if (done) return xcResultHtml(c, c.xr);
    if (!k) return '';
    var coed = k === 'coed', T = XC_CT[k];
    return '<div class="xcard"><div class="xtop"><span class="px">' + icon(coed ? 'ball' : 'star', 11) + ' OPTIONAL THIS WEEKEND</span>' + infoChip(coed ? 'Coed 4s' : T.n, coed ? XC_TIP.coed : XC_TIP.ct + ' ' + T.d) + '</div>' +
      '<b>' + (coed ? 'Casual coed 4s' + (xcVenue(c) === 'gym' ? ' at the sand gym' : ' on the beach') : T.n) + '</b><span class="mini">' + (coed ? 'Three games to 21 with local players' + (c.stage === 'youth' ? ' her age' : '') + ' · ' + xcNetTxt(xcNet(c)) + ' · energy +' + XC.coedN * XC.coedEnergy : SKL[T.sk] + ' ' + c.s[T.sk] + ' · ' + XC.ctField + ' entrants · energy -' + XC.ctEnergy) + '</span>' +
      '<button type="button" class="btn gobtn" data-act="xplay">' + (coed ? 'Play coed 4s' : 'Enter contest') + '</button></div>';
  }
  function xcResultHtml(c, R) {
    if (R.k === 'coed') {
      var can = xcLast && xcLast.w === cmAbsW(c);
      return '<div class="xcard done"><div class="xtop"><span class="px">' + icon('ball', 11) + ' COED 4S</span><span class="mini">' + esc(xcNetTxt(R.net)) + '</span></div><span class="mini">With ' + esc(R.mates.map(function (n) { return n.split(' ')[0]; }).join(', ')) + '</span>' +
        '<div class="xgames">' + R.g.map(function (g, i) { return '<div class="xg ' + (g.res === 'W' ? 'w' : 'l') + '"><b class="px">' + (g.res === 'W' ? 'W' : 'L') + ' ' + esc(g.s) + '</b><span class="mini">vs ' + esc(g.opp) + ' · ' + g.k + ' kills, ' + g.dig + ' digs</span>' + (can ? '<button type="button" class="btn ghost" data-act="xwatch" data-i="' + i + '">Watch</button>' : '') + '</div>'; }).join('') + '</div>' +
        '<span class="mini">Energy <b>+' + R.e + '</b>' + (R.xp.length ? ' · XP ' + R.xp.map(function (x) { return SKL[x[0]] + ' +' + x[1]; }).join(', ') : '') + '</span></div>';
    }
    var T = XC_CT[R.k];
    return '<div class="xcard done"><div class="xtop"><span class="px">' + icon(R.pl === 1 ? 'trophy' : 'star', 11) + ' ' + esc(T.n.toUpperCase()) + '</span><b class="px">' + cmOrd(R.pl) + ' of ' + R.f.length + '</b></div>' +
      '<div class="xfield">' + R.f.map(function (p, i) { return '<div class="xrow' + (p[4] ? ' me' : '') + '" style="animation-delay:' + (i * 60) + 'ms"><span>' + (i + 1) + '. ' + esc(p[0]) + '</span><span class="xpips" aria-label="' + p[1] + ' of ' + p[2].length + '">' + p[2].split('').map(function (q) { return '<i class="' + (q === '1' ? 'y' : 'n') + '"></i>'; }).join('') + '</span><b>' + p[1] + (p[3] ? '+' + p[3] : '') + '</b></div>'; }).join('') + '</div>' +
      (R.prize ? '<span class="mini">Prize <b>' + money(R.prize) + '</b></span>' : '') + '</div>';
  }
