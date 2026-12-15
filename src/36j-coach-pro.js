  /* ================= Coach Mode: the pro pair coach (docs/coach-mode.md, section 17) =================
     Eli, 2026-12-15: "Build with assumed numbers". The top of the ladder: one pro pair hires him.
     Rules only (the screens are src/36k). No dice of its own.
     - The pair is two pro players of the coach's world (st 'p'). They are full players while he coaches them, train on
       the pro's 25 hours, and play the real tour (src/17: wdTourRun) by its own entry list. Their matches there are
       engine matches and courts of the match day center, through the same play hook a junior bracket uses.
     - He is paid a weekly retainer set when he is hired (by where the pair stands on the tour) and a share of the
       prize money the pair wins. No fees, no trips to pay, no squad, no recruiting: a pro pair picks its coach.
     - The pair's goal for the season is a finish on the tour (coGoalSet reads CO_PRO.goalBy for a pro pair). Two
       misses in a row and they hire another coach (the junior rule, CO_CAR.leave); a pair that parts or stops playing
       also ends the job. Without a pair he is a private coach again, and with his name the next pair asks soon.
     Saved on c.coach, optional: ret (the weekly retainer); in the season's books `cut` (prize share); in the book tp
     (pro titles); coach.offer may be 'pro:<player id>'. Sizes: CO_PRO (assumptions: docs/realism.md 6i). */
  var CO_PRO = {
    rep: 65, lv: 14,              // a pro pair asks at National reputation and this level
    pay: [1600, 1000, 600],       // the weekly retainer by where the pair stands on the tour: top 16, top 48, the rest (an assumption: no public figures)
    band: [16, 48],
    cut: 0.1,                     // his share of the pair's prize money (an assumption)
    floor: 55,                    // a pro coach's reputation does not fade below this
    up: 0.15, upBy: 8,            // a better pair asks when his reputation fits a standing this much better than his pair's, and the pair that asks is at least this many places above them
    eMid: 75,                     // the energy a pro's rating stands for: the world's pro teams play four weeks in five and are never fresh (an assumption)
    old: 32, last: 2, low: 3,     // a pair near its end does not hire a new coach: a player this old, within this many years of the age she stops at, or (from 25) within this many rating points of the tour's floor
    goalBy: [[0.08, 83], [0.16, 63], [0.32, 50], [0.6, 33], [1, 20]],   // the season's goal by where the pair stands among the pro teams (0 the best): game points of a tour finish
    // what a tour finish is called, by its game points (wdPtsOf: the real points / 6); none of these is a junior finish's number (CO_GOALS)
    goals: [[20, 'a Futures quarterfinal'], [33, 'a Futures title'], [50, 'a Challenge quarterfinal'], [63, 'an Elite16 quarterfinal'], [67, 'a Challenge title'], [75, 'an Elite16 semifinal'], [83, 'an Elite16 medal'], [92, 'an Elite16 final'], [133, 'a world title']]
  };
  // a new coach may start here too (making a coach, src/36b; the other starts are in src/36h)
  CO_STARTS.push(['pro', 'Pro pair coach', 'You skip to the tour: a level ' + CO_PRO.lv + ' coach with ' + (CO_PRO.lv - 1) + ' attribute points to place on Office, National reputation, and a pro pair that has just hired you.']);
  function coProNear(s) { var best = 0; CO_PRO.goals.forEach(function (g) { if (g[0] <= s) best = g[0]; }); return best; }
  // the tour's teams as its entry lists rank them (entry points, then rating), best first
  function coProTeams(c) {
    var W = c.world, wk = wdWk(c.year, c.week), T = wdTeams(W, 'p', W.y), ep = {};
    T.forEach(function (t) { ep[t.id] = wdTeamEntry(t, wk); });
    return T.sort(function (a, b) { return (ep[b.id] - ep[a.id]) || (b.o - a.o) || (a.p[0].i - b.p[0].i); });
  }
  // a pair's place on the tour (1 the best; 0 when it is not a pro pair)
  function coProRank(c, pr) { var T = coProTeams(c); for (var i = 0; i < T.length; i++) if (coPairOf(c, T[i]) === pr) return i + 1; return 0; }
  function coProRankOfId(c, id) { var T = coProTeams(c); for (var i = 0; i < T.length; i++) if (T[i].p[0].i === id || T[i].p[1].i === id) return i + 1; return 0; }
  // the standing his reputation fits: 0 the best team, 0.5 the middle of the tour (National 65 is the middle, 100 the top twentieth)
  function coProWant(rep) { return clamp(0.5 - (rep - CO_PRO.rep) / (100 - CO_PRO.rep) * 0.45, 0.05, 0.5); }
  // a player near the end of her career (the world retires a pro at her own age, or from 26 under the tour's floor: wdSeason)
  function coProLate(c, p) { var age = c.world.y - p.by; return age >= CO_PRO.old || (p.rt && age >= p.rt - CO_PRO.last) || (age >= 25 && p.o < WD_SET.proMin + CO_PRO.low); }
  // the pair that asks: the one nearest the standing his reputation fits that has no coach, is not near its end and is not his own
  // (the id of its first player, or 0)
  function coProPick(c) {
    var W = c.world, T = coProTeams(c), n = T.length, at = Math.round(coProWant(coRep(c)) * (n - 1)), best = 0, bd = 1e9;
    T.forEach(function (t, i) {
      if (t.p[0].co || t.p[1].co || t.p[0].rv || t.p[1].rv || coProLate(c, t.p[0]) || coProLate(c, t.p[1])) return;
      var d = Math.abs(i - at) + (i < at ? 0.5 : 0);   // of two as near, the lower one asks
      if (d < bd) { bd = d; best = t.p[0].i; }
    });
    return best;
  }
  // a pro coach whose name has outgrown his pair hears from a better one (the id of its first player, or 0)
  function coProUp(c) {
    var co = c.coach; if (coJob(c) !== 'pro' || !co.pairs.length) return 0;
    var n = coProTeams(c).length, r = coProRank(c, co.pairs[0]); if (!r || n < 2) return 0;
    if (!(coProWant(coRep(c)) < (r - 1) / (n - 1) - CO_PRO.up)) return 0;
    var id = coProPick(c), r2 = id ? coProRankOfId(c, id) : 0;
    return r2 && r2 <= r - CO_PRO.upBy ? id : 0;
  }
  function coProRet(rank) { return CO_PRO.pay[rank && rank <= CO_PRO.band[0] ? 0 : rank && rank <= CO_PRO.band[1] ? 1 : 2]; }
  // what a finish on the tour pays the pair, and his share of it
  function coProPrize(tier, fin) { return WD_TOUR[tier] ? Math.round((CM_TOUR_PRIZE[fin] || 0) * (WD_TOUR[tier].prize || 0)) : 0; }
  function coProCut(tier, fin) { return Math.round(coProPrize(tier, fin) * CO_PRO.cut); }
  // taking the job: the pairs he had stay behind, and the pro pair is his (id: one of its players)
  function coProTake(c, id) {
    var W = c.world, co = c.coach, p = wdById(W, id), q = p && typeof p.m === 'number' && p.m ? wdById(W, p.m) : null;
    if (!p || !q || p.st !== 'p' || q.st !== 'p' || q.m !== p.i || p.co || q.co) {   // the pair that asked is no more: the next one that fits
      id = coProPick(c); p = id ? wdById(W, id) : null; q = p ? wdById(W, p.m) : null;
      if (!p || !q) { coNews(c, 'The pair that asked for you has parted. No other pro pair is looking for a coach right now.', true); return false; }
    }
    var rank = coProRankOfId(c, p.i);
    co.pairs.slice().forEach(function (pr) { coEnd(c, pr, 'job'); });
    co.yes = []; delete co.asst; delete co.focus; delete co.sch; delete co.du; delete co.tg; delete co.tm; delete co.keep;
    co.job = 'pro'; co.since = c.year; co.ret = coProRet(rank);
    if (coRep(c) < CO_PRO.floor) co.rep = CO_PRO.floor;
    var pr = coAdopt(c, { p: p.i < q.i ? [p, q] : [q, p] });
    coNews(c, 'You are the coach of ' + p.n + ' and ' + q.n + ', ranked ' + rank + ' on the tour: ' + coUsd(co.ret) + ' a week and ' + Math.round(CO_PRO.cut * 100) + '% of their prize money. Their goal this season: ' + coGoalL(pr.goal.s) + '.', true);
    return true;
  }
  // a pro coach without a pair is a private coach again, with his name as it stands
  function coProCheck(c) {
    var co = c.coach; if (co.job !== 'pro' || co.pairs.length) return;
    co.job = 'pair'; co.since = c.year; delete co.ret; delete co.focus;
    coNews(c, 'You have no pro pair now. You are a private coach again: your name still stands, Recruit is open, and another pro pair may ask.', true);
  }
  // the tour events his pair is in line for: the tiers whose entry band holds its place now (the big events take the top teams)
  function coProTiers(c, pr) {
    var r = coProRank(c, pr), out = {}; if (!r) return out;
    Object.keys(WD_TOUR).forEach(function (t) { var T = WD_TOUR[t]; if (T.band ? r >= T.band[0] && r <= T.band[1] : r <= T.main) out[t] = 1; });
    return out;
  }
  // who sits this week's tour event out (Calendar's Sit out, pr.ent, src/36f): the players the tour's entry list leaves
  // out (wdWeek's `busy`), or null. A week off is how a pro pair gets its energy back: the list would have them play
  // four weeks in five.
  function coProSit(c) {
    if (!coHas(c) || coJob(c) !== 'pro') return null;
    var out = null;
    wdEvents(c.year, c.week).forEach(function (e) {
      if (!e.tour) return;
      c.coach.pairs.forEach(function (pr) { if (coEntOf(pr, e.key) < 0) { out = out || {}; out[pr.a] = out[pr.b] = 1; } });
    });
    return out;
  }
