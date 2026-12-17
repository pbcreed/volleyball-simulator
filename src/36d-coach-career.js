  /* ================= Coach Mode, overhaul Stage 5: the coach's own career (docs/coach-mode.md, section 14) =================
     Levels, reputation, money, season goals, the first job above private coach, and a legacy. Rules only (the screens are
     in src/36e). Nothing here rolls dice or touches the world: it reads what the pairs did and keeps the coach's books.
     Saved on c.coach, every field optional so an older coach is a level 1 coach with the starting cash:
       xp, pts (attribute points not spent yet), rep (0 to 100), cash, asst (1: an assistant is hired),
       led { y, fee, pay, trv, help } this season's money, offer ('club', or 'no:<year>' once declined), since (the year
       the job began), leg [{ i, n, y0, y1, o0, o1, bf, t }] the players he coached, book { w, l, t [local, regional,
       nationals titles], bf, met, miss, ss [{ y, w, l, t, rep, cash, lv }] }.
     On a pair: o0 [ratings when paired], hi [highest whole rating reached with him], sb (best finish this season, in
     ranking points), bf (best finish with him), t (titles), goal { y, s } and miss (seasons in a row the goal was missed). */
  var CO_CAR = {
    lvMax: 25, lv0: 60, lvStep: 40,            // level L to L + 1 takes lv0 + lvStep * L experience
    xpWeek: 2, xpMatch: 1, xpWin: 2, xpUp: 3, xpFin: 0.1,   // a pair's training week, a match, a win, a rating point a player gains, a finish (per ranking point)
    repFin: 0.008, repMin: 30, repFade: 0.12, repGoal: 3, repMiss: -3, repSteps: [30, 65],   // a finish worth repMin ranking points or more counts
    repTitle: 1,                               // any title adds this on top of its finish (Eli's pick 1C, Dec 17; with repFin 0.008 a local title is 1.8, was 1)
    repUp: { c: 1.5, p: 2 }, repUpYrs: 2,      // a player he coached reaches college, or the pro tour (1C): full credit for a player he had 2 seasons or more
    goalRep: { s: 2, h: 5 },                   // a goal met, by the one agreed with the family: the safer or the harder (5C); a goal set before has repGoal
    cash0: 2000, fee: [120, 180, 260],         // a pair's weekly fee by reputation step: two sessions at $60, $90 and $130 (docs/realism.md 6h)
    trv: { local: 40, regional: 250, nationals: 900 },   // the coach's own trip to an event, per pair
    help: 300, helpShare: 0.5, helpBack: 1200, // an assistant: weekly wage, the extra coaching he adds, the cash needed to hire one
    club: { rep: 30, lv: 5, pay: 350, pairs: 5, sq: 6 },
    slack: 8, leave: 2, leg: 60, ss: 30
  };
  var CO_JOBS = [['pair', 'Private coach', 'You coach pairs whose families pay you by the week. Up to three pairs.'],
    ['club', 'Club director', 'You run a junior beach club: a weekly salary on top of the fees, an assistant coach on the staff, up to five pairs and a squad of six.'],
    ['colA', 'College assistant', 'You join a college beach team\'s staff: a salary, and two of the team\'s pairs to coach. The head coach picks the pairings and recruits.'],
    ['colH', 'College head coach', 'You run a college beach team: every pair, who plays with whom, next year\'s recruits, two assistants on your staff, and a season goal in duals from the school.'],
    ['pro', 'Pro pair coach', 'A pro pair hires you: a weekly retainer and a share of their prize money, their weeks of training and their matches on the tour. One pair, no squad: a pro pair picks its coach.']];
  var CO_JOBI = ['pair', 'club', 'colA', 'colH', 'pro'];   // the ladder, in order (the jobs that are open)
  var CO_REPL = ['Local', 'Regional', 'National'];
  // what a season's goal can ask for, by the ranking points the finish is worth (wdPtsOf, src/17: one table for what a finish is worth)
  var CO_GOALS = [[30, 'a local quarterfinal'], [45, 'a local semifinal'], [54, 'a regional quarterfinal'], [70, 'a local final'], [81, 'a regional semifinal'], [100, 'a local title'], [126, 'a regional final'], [135, 'a nationals semifinal'], [180, 'a regional title'], [210, 'the nationals final'], [300, 'the national title']];
  // the goal by where the pair stands among the teams of its age group (0 the best, 1 the last)
  var CO_GOALBY = [[0.1, 135], [0.2, 126], [0.35, 100], [0.55, 70], [1, 45]];
  function coJob(c) { var j = c.coach.job; return CO_JOBI.indexOf(j) > 0 ? j : 'pair'; }
  function coJobL(c) { var j = coJob(c); return CO_JOBS.filter(function (x) { return x[0] === j; })[0][1]; }
  function coIsCol(c) { var j = coJob(c); return j === 'colA' || j === 'colH'; }
  function coPairsMax(c) { var j = coJob(c); return j === 'pro' ? 1 : j === 'colH' ? CO_COL.max : j === 'colA' ? CO_COL.asst.pairs : j === 'club' ? CO_CAR.club.pairs : CO_PAIRS; }
  function coSquadMax(c) { var j = coJob(c); return j === 'colH' ? CO_COL.commits : j === 'colA' || j === 'pro' ? 0 : j === 'club' ? CO_CAR.club.sq : CO_REC.sq; }
  // how much coach there is to share: himself, the club's assistant or a head coach's two, an assistant he pays
  function coStaff(c) { var j = coJob(c); return 1 + (j === 'club' ? CO_CAR.helpShare : j === 'colH' ? CO_COL.head.staff * CO_CAR.helpShare : 0) + (c.coach.asst ? CO_CAR.helpShare : 0); }
  // the weekly salary a job pays (a private coach lives on fees)
  function coSalary(c) { var j = coJob(c); return j === 'club' ? CO_CAR.club.pay : j === 'colA' ? CO_COL.asst.pay : j === 'colH' ? CO_COL.head.pay[coTierI(c.coach.sch)] : j === 'pro' ? c.coach.ret || CO_PRO.pay[2] : 0; }
  // a job that pays him by the week and has no families' fees: the college jobs and the pro pair
  function coPaid(c) { return coIsCol(c) || coJob(c) === 'pro'; }
  // where a fading reputation stops: his level (30 at most), or what a college job itself carries
  function coRepFloor(c) { return Math.max(Math.min(coLv(c), CO_CAR.repSteps[0]), coIsCol(c) ? CO_COL.floor[coJob(c)] : coJob(c) === 'pro' ? CO_PRO.floor : 0); }
  // ---- levels
  function coXp(c) { return c.coach.xp || 0; }
  function coLvNeed(L) { return CO_CAR.lv0 + CO_CAR.lvStep * L; }
  function coLvOf(xp) { var L = 1; while (L < CO_CAR.lvMax && xp >= coLvNeed(L)) { xp -= coLvNeed(L); L++; } return { lv: L, in: xp, need: L < CO_CAR.lvMax ? coLvNeed(L) : 0 }; }
  function coLv(c) { return coLvOf(coXp(c)).lv; }
  function coXpAdd(c, n) {
    if (!(n > 0)) return;
    var co = c.coach, l0 = coLv(c); co.xp = Math.round((coXp(c) + n) * 10) / 10;
    var up = coLv(c) - l0; if (up > 0) { co.pts = (co.pts || 0) + up; coNews(c, 'You reached coach level ' + coLv(c) + '. ' + (up > 1 ? up + ' attribute points' : 'An attribute point') + ' to spend on Office.', true); }
  }
  // spend a point: one attribute up by one, to 20 at most
  function coSpend(c, k) {
    var co = c.coach; if (!co.at || !(co.pts > 0) || CO_AT.indexOf(k) < 0 || !(co.at[k] < CO_ATMAX)) return false;
    co.at[k]++; co.pts--; if (!co.pts) delete co.pts; return true;
  }
  // ---- reputation: 0 to 100 in three steps. Finishes raise it, it fades by the week down to his level, goals move it.
  function coRep(c) { return c.coach.rep || 0; }
  function coRepStep(c) { var r = coRep(c); return r >= CO_CAR.repSteps[1] ? 2 : r >= CO_CAR.repSteps[0] ? 1 : 0; }
  function coRepAdd(c, n) { var co = c.coach, s0 = coRepStep(c); co.rep = Math.round(clamp(coRep(c) + n, 0, 100) * 100) / 100; var s1 = coRepStep(c); if (s1 > s0) coNews(c, 'Your name now carries ' + ['', 'across the region', 'across the country'][s1] + ': ' + CO_REPL[s1] + ' reputation. Families pay more, and better players will listen.', true); }
  // ---- money
  function coCash(c) { return c.coach.cash == null ? CO_CAR.cash0 : c.coach.cash; }
  function coLed(c) { var co = c.coach; if (!co.led || co.led.y !== c.year) co.led = { y: c.year, fee: 0, pay: 0, trv: 0, help: 0 }; return co.led; }
  function coPay(c, k, n) { if (!n) return; var co = c.coach, L = coLed(c), out = k === 'trv' || k === 'help' || k === 'buy'; L[k] = (L[k] || 0) + n; co.cash = coCash(c) + (out ? -n : n); }
  function coFee(c) { return CO_CAR.fee[coRepStep(c)]; }
  function coHelpCan(c) { return !c.coach.asst && !coPaid(c) && coCash(c) >= CO_CAR.helpBack; }   // a college team's staff is the school's
  function coHelpSet(c, on) {
    var co = c.coach; if (coDayHeld(c)) return false;   // the courts' matches were made with the coaching the day began with
    if (on) { if (!coHelpCan(c)) return false; co.asst = 1; coNews(c, 'You hired an assistant coach for $' + CO_CAR.help + ' a week. Each pair gets more coaching.'); }
    else { if (!co.asst) return false; delete co.asst; coNews(c, 'Your assistant coach has left the staff.'); }
    return true;
  }
  // ---- season goals
  function coGoalL(s) { var g = CO_GOALS.concat(CO_PRO.goals).filter(function (x) { return x[0] === s; })[0]; return g ? g[1] : s + ' ranking points'; }   // (a pro pair's goals are tour finishes: their points are not a junior finish's, src/36j)
  // where the pair stands among the teams of its level: 0 the best, 1 the last
  function coStand(c, pr) {
    var ps = coPlayers(c, pr); if (!ps) return 1;
    var W = c.world, T = wdTeams(W, wdLvl(ps[0], W.y), W.y), o = (ps[0].o + ps[1].o) / 2, above = T.filter(function (t) { return t.o > o && t.p.indexOf(ps[0]) < 0; }).length;
    return T.length > 1 ? clamp(above / (T.length - 1), 0, 1) : 1;
  }
  // the steps a goal can be set at, easiest first: the standing table's own, with one more at each end (5C)
  var CO_GOALLAD = [30, 45, 70, 100, 126, 135, 180], CO_GOALLADP = [20, 33, 50, 63, 83, 92];
  // the two goals the family can agree to: one step under where the pair stands (safer) and one over it (harder)
  function coGoalOpts(c, pr, base) {
    var L = coLvl(c, pr) === 'p' ? CO_GOALLADP : CO_GOALLAD, i = L.indexOf(base); if (i < 0) i = 0;
    return { s: L[Math.max(0, i - 1)], h: L[Math.min(L.length - 1, i + 1)] };
  }
  function coGoalSet(c, pr) {
    var f = coStand(c, pr), BY = coLvl(c, pr) === 'p' ? CO_PRO.goalBy : CO_GOALBY, g = BY.filter(function (x) { return f <= x[0]; })[0] || BY[BY.length - 1];   // a pro pair's goal is a finish on the tour (src/36j)
    var O = coGoalOpts(c, pr, g[1]);
    pr.goal = { y: c.year, s: O.s, b: g[1], k: 's' }; pr.sb = 0;   // the family's own pick until the coach agrees another: the safer one
    return pr.goal;
  }
  // agree the season's goal with the family (or the pro pair): 's' safer or 'h' harder, until their first event of the season
  function coGoalCan(c, pr) { var g = pr.goal; return !!g && g.y === c.year && !!g.b && !g.lk && !coIsCol(c) && !coDayHeld(c); }
  function coGoalPick(c, pr, k) {
    if ((k !== 's' && k !== 'h') || !coGoalCan(c, pr)) return false;
    var g = pr.goal; g.k = k; g.s = coGoalOpts(c, pr, g.b)[k]; g.ok = 1;
    return true;
  }
  // what a met goal is worth: the harder one more (a goal set before this rule: as it was)
  function coGoalRep(g) { return g && g.b ? CO_CAR.goalRep[g.k === 'h' ? 'h' : 's'] : CO_CAR.repGoal; }
  function coGoalMet(pr) { return !!pr.goal && (pr.sb || 0) >= pr.goal.s; }
  // ---- the record book and the players he coached
  function coBook(c) { var co = c.coach; if (!co.book) co.book = { w: 0, l: 0, t: [0, 0, 0], bf: 0, met: 0, miss: 0, ss: [] }; return co.book; }
  // a pair is his (coPair): what its players were then, and the season's goal
  function coCarPair(c, pr) {
    var ps = coPlayers(c, pr); if (!ps) return;
    if (!pr.o0) pr.o0 = [ps[0].o, ps[1].o];
    if (!pr.hi) pr.hi = [Math.floor(ps[0].o), Math.floor(ps[1].o)];
    if (coIsCol(c)) { delete pr.goal; delete pr.miss; }   // a college pair has no families' goal: the school sets one for the team (src/36h)
    else if (!pr.goal || pr.goal.y !== c.year) coGoalSet(c, pr);
  }
  // a pair is over (coEnd): both players go on the list of players he coached
  function coCarEnd(c, pr, ps) {
    var co = c.coach; if (!co.leg) co.leg = [];
    ps.forEach(function (p, i) { if (!p) return; co.leg.unshift({ i: p.i, n: p.n, y0: pr.p0 ? pr.p0[i] : pr.y0, y1: c.world.y, o0: pr.o0 ? pr.o0[i] : p.o, o1: p.o, bf: pr.bf || 0, t: pr.t || 0, s: coLegLv(pr, p) }); });
    if (co.leg.length > CO_CAR.leg) co.leg.length = CO_CAR.leg;
  }
  // ---- players sent on (Eli's pick 1C): a player he coached who later reaches college or the pro tour lifts his name once
  // for each. A leg entry's s is the level she played at with him, up the level she has reached since (y, c, p).
  var CO_LEGLV = ['y', 'c', 'p'];
  function coLegLv(pr, p) { return pr.sl || p.st; }   // (pr.sl: the level the pair played at in its last week with him)
  function coLegUp(c) {
    var co = c.coach, seen = {}; (co.leg || []).forEach(function (e) {
      var p = wdById(c.world, e.i), now = p ? CO_LEGLV.indexOf(p.st) : -1, was = CO_LEGLV.indexOf(e.s);
      if (was < 0 || seen[e.i]) { if (now > was || was < 0) e.s = now >= 0 ? p.st : 'x'; return; }   // a player from a save before this rule: today's level is where she starts, nothing is paid for the past (and a player he coached in two pairs counts once)
      seen[e.i] = 1;
      if (now <= was) return;
      e.s = p.st;
      var m = clamp(((e.y1 || 0) - (e.y0 || 0)) / CO_CAR.repUpYrs, 0, 1); if (!m) return;   // the seasons he had her: full credit from repUpYrs, none for under a season
      if (now >= 1 && was < 1) { coRepAdd(c, CO_CAR.repUp.c * m); if (now < 2) coNews(c, p.n + ', who you coached, now plays college beach volleyball. Your name grows with hers.'); }
      if (now >= 2) { coRepAdd(c, CO_CAR.repUp.p * m); coNews(c, p.n + ', who you coached, has made the pro tour. Your name grows with hers.', true); }
    });
  }
  // a match of a pair's is counted (coMatchApply)
  function coCarMatch(c, win) { var B = coBook(c); if (win) B.w++; else B.l++; coXpAdd(c, CO_CAR.xpMatch + (win ? CO_CAR.xpWin : 0)); }
  // a finish the two hold together this week (coWeek): experience, reputation, the trip, the season's best, the book
  function coCarFinish(c, pr, tier, fin, name) {
    var pts = wdPtsOf(tier, fin), B = coBook(c), ti = ['local', 'regional', 'nationals'].indexOf(tier);
    coXpAdd(c, pts * CO_CAR.xpFin);
    if (pts >= CO_CAR.repMin) coRepAdd(c, pts * CO_CAR.repFin + (fin === 'champ' ? CO_CAR.repTitle : 0));
    if (pr.goal && pr.goal.y === c.year) pr.goal.lk = 1;   // the season's first event is played: the goal agreed with the family is set
    coPay(c, 'trv', CO_CAR.trv[tier] || 0);
    if (coJob(c) === 'pro') coPay(c, 'cut', coProCut(tier, fin));   // his share of what the finish pays the pair (src/36j)
    pr.sb = Math.max(pr.sb || 0, pts); pr.bf = Math.max(pr.bf || 0, pts);
    if (ti >= 0) B.bf = Math.max(B.bf, pts); else if (WD_TOUR[tier]) B.bp = Math.max(B.bp || 0, pts);   // the book's best finish: juniors' (bf) and the pro tour's (bp) are different scales
    if (fin === 'champ') { pr.t = (pr.t || 0) + 1; if (ti >= 0) B.t[ti]++; else if (WD_TOUR[tier]) B.tp = (B.tp || 0) + 1; else B.tc = (B.tc || 0) + 1; }   // (tc: college titles, tp: pro titles)
  }
  // the week's end for his career, after the pairs' training week: experience, fees and wages, fading reputation, second
  // thoughts in the squad, a job offer
  function coCarWeek(c) {
    var co = c.coach, n = co.pairs.length;
    co.pairs.forEach(function (pr) {
      coCarPair(c, pr);
      var ps = coPlayers(c, pr); if (!ps) return;
      pr.sl = ps[0].st;
      coXpAdd(c, CO_CAR.xpWeek);
      ps.forEach(function (p, i) { var o = Math.floor(p.o); if (o > pr.hi[i]) { coXpAdd(c, (o - pr.hi[i]) * CO_CAR.xpUp); pr.hi[i] = o; } });
    });
    if (n && !coPaid(c)) coPay(c, 'fee', n * coFee(c));
    coPay(c, 'pay', coSalary(c));
    if (co.asst) { coPay(c, 'help', CO_CAR.help); if (coCash(c) < 0) { delete co.asst; coNews(c, 'You could not pay your assistant coach, and he has left the staff.', true); } }
    coSubWeek(c);   // video and courts (src/36l)
    var floor = coRepFloor(c); if (coRep(c) > floor) co.rep = Math.round(Math.max(floor, coRep(c) - CO_CAR.repFade) * 100) / 100;
    // a signed player who waits weighs you again each week: well under what she needs now, she leaves
    co.yes.slice().forEach(function (id) { var p = wdById(c.world, id); if (!p || !coFree(p)) return; var I = coInterest(c, p); if (I.v < I.bar - CO_CAR.slack) { co.yes.splice(co.yes.indexOf(id), 1); coNews(c, p.n + ' has had second thoughts and left your squad. Her interest in you fell well under what she needs.'); } });
    coLegUp(c);
    coOfferCheck(c);
  }
  // the job on offer: { job, sc (the school, for a college job) }, or null
  function coOfferOf(c) { var o = c.coach.offer, x = typeof o === 'string' ? o.split(':') : []; return CO_JOBI.indexOf(x[0]) > 0 ? { job: x[0], sc: x[1] == null ? null : +x[1] } : null; }
  // one offer at a time, the highest job he has earned above his own: a college team's head coach, a college assistant, a club's director
  function coOfferCheck(c) {
    var co = c.coach, j = CO_JOBI.indexOf(coJob(c)), rep = coRep(c), lv = coLv(c), H = CO_COL.head, A = CO_COL.asst, K = CO_CAR.club, P = CO_PRO; if (co.offer) return;
    var id = j < 4 ? (rep >= P.rep && lv >= P.lv ? coProPick(c) : 0) : coProUp(c);   // a pro pair asks (src/36j)
    if (id) {
      var pp = wdById(c.world, id), pq = pp ? wdById(c.world, pp.m) : null;
      if (pp && pq) { co.offer = 'pro:' + id; coNews(c, pp.n + ' and ' + pq.n + ', ranked ' + coProRankOfId(c, id) + ' on the pro tour, want you as their coach. The offer is on Office.', true); return; }
    }
    if (lv >= H.lv && ((j === 2 && c.year - (co.since || c.year) >= H.yrs) || (j < 2 && rep >= H.direct) || coColUp(c))) { co.offer = 'colH:' + coColPick(c, 'colH'); coNews(c, CM_SCHOOLS[coOfferOf(c).sc].n + ' wants you as the head coach of its beach team. The offer is on Office.', true); }
    else if (j < 2 && rep >= A.rep && lv >= A.lv) { co.offer = 'colA:' + coColPick(c, 'colA'); coNews(c, CM_SCHOOLS[coOfferOf(c).sc].n + ' wants you as an assistant coach on its beach team. The offer is on Office.', true); }
    else if (j < 1 && rep >= K.rep && lv >= K.lv) { co.offer = 'club'; coNews(c, 'A junior beach club wants you as its director. The offer is on Office.', true); }
  }
  // take or turn down the job on offer
  function coJobTake(c, yes) {
    var co = c.coach, O = coOfferOf(c); if (!O || coDayHeld(c)) return false;
    if (!yes) { co.offer = 'no:' + c.year; coNews(c, 'You turned the job down. An offer comes again next season if your name still stands.'); return true; }
    delete co.offer;
    if (O.job === 'club') { co.job = 'club'; co.since = c.year; coNews(c, 'You are the director of a junior beach club: $' + CO_CAR.club.pay + ' a week, an assistant coach on the staff, up to ' + CO_CAR.club.pairs + ' pairs.', true); }
    else if (O.job === 'pro') coProTake(c, O.sc);
    else coColTake(c, O.job, O.sc);
    return true;
  }
  // the season turns (after the world's own new season): each pair's goal is settled and a new one set, the book gets its line
  function coCarYear(c) {
    var co = c.coach, B = coBook(c), y = c.year - 1, w = 0, l = 0;
    if (coJob(c) === 'pro') coPrune(c);   // a pro pair one of whom stopped playing over the winter is over before its goal is read (src/36j)
    if (coIsCol(c)) coColYear(c);   // the school's goal, the recruits who arrive, the team as the new season pairs it (src/36h)
    co.pairs.slice().forEach(function (pr) {
      var ps = coPlayers(c, pr), nm = ps ? coFirst(ps[0]) + ' and ' + coFirst(ps[1]) : 'Your pair', pro = coJob(c) === 'pro';
      if (pr.goal && pr.goal.y === y) {
        if (coGoalMet(pr)) { B.met++; pr.miss = 0; coRepAdd(c, coGoalRep(pr.goal)); if (pr.st) pr.st.forEach(function (st) { coMoAdd(st, CO_MO.champ); }); coNews(c, nm + ' met the season\'s goal (' + coGoalL(pr.goal.s) + '). ' + (pro ? 'They are pleased with their coach.' : 'The families are pleased.'), true); }
        else {
          B.miss++; pr.miss = (pr.miss || 0) + 1; coRepAdd(c, CO_CAR.repMiss);
          if (pr.miss >= CO_CAR.leave && ps) { coNews(c, nm + ' missed the season\'s goal for the second year running. ' + (pro ? 'They have hired another coach.' : 'Their families have found another coach.'), true); coEnd(c, pr, 'left'); return; }
          coNews(c, nm + ' missed the season\'s goal (' + coGoalL(pr.goal.s) + '). ' + (pro ? 'Another miss and they will look for another coach.' : 'Another miss and their families will look elsewhere.'), true);
        }
      }
      if (ps && !coIsCol(c)) coGoalSet(c, pr);
    });
    coProCheck(c);   // a pro coach whose pair has left is a private coach again (src/36j)
    w = B.w - B.ss.reduce(function (s, x) { return s + x.w; }, 0); l = B.l - B.ss.reduce(function (s, x) { return s + x.l; }, 0);
    B.ss.unshift({ y: y, w: w, l: l, t: B.t[0] + B.t[1] + B.t[2] - B.ss.reduce(function (s, x) { return s + x.t; }, 0), rep: Math.round(coRep(c)), cash: Math.round(coCash(c)), lv: coLv(c) });
    if (B.ss.length > CO_CAR.ss) B.ss.length = CO_CAR.ss;
    if (typeof co.offer === 'string' && co.offer.indexOf('no:') === 0) delete co.offer;   // a job turned down can be offered again
  }
  // where a player he once coached is now (read from the world as it stands; nothing saved)
  function coLegNow(c, e) {
    var p = wdById(c.world, e.i); if (!p || p.st === 'x') return { o: null, txt: 'No longer playing' };
    return { o: p.o, txt: p.st === 'y' ? wdDiv(c.world.y - p.by) + ' junior' : p.st === 'c' ? 'College player' : p.st === 'p' ? 'Pro' : 'Playing' };
  }
