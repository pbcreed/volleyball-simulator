  /* ================= Coach Mode: the college jobs (docs/coach-mode.md, section 16) =================
     Eli, 2026-12-15: "Build with assumed numbers". Two jobs above the club: a college assistant, then a college head coach.
     Rules only (the screens are src/36i). No dice of its own: a court his pairs do not play is decided by the world's
     formula on a hash of the dual, and the recruits' arrival re-pairs the school on the world's dice.
     - The team is the school's players in the coach's world (st 'c', sc his school): four to six pairs, as the world
       pairs them. An assistant coaches two of them (the second and third pairs when he arrives); a head coach all of them.
     - Duals (NCAA: five pairs, the school that wins three courts wins): weeks 8 to 16, one school a week. His pairs'
       courts are engine matches and courts of the match day center; the world's own results never see a dual.
     - A head coach also swaps partners (coSwap), signs next year's recruits (coClass, coach.yes), and has the school's
       goal for the season in dual wins (coach.tg); two misses in a row and he is let go, back to private coach.
     Saved on c.coach, all optional: sch (school, CM_SCHOOLS index), du { y, w, l, r: { week: [us, them, school] } } this
     season's duals, tg { y, n } the goal, tm misses in a row, keep { player id: what she carries to her next pair };
     on a pair p0 [the year each player came to him]; in the book dw, dl. Sizes: CO_COL (assumptions: docs/realism.md 6h). */
  var CO_COL = {
    asst: { rep: 45, lv: 8, pay: 1050, pairs: 2 },            // offered at this reputation and level; $54,600 a year (a real Division I posting)
    head: { lv: 11, yrs: 2, direct: 65, pay: [2400, 1900, 1400], staff: 2 },   // after two seasons as an assistant, or straight in at National reputation; $125K, $99K, $73K a year by school
    tierA: [60, 52], tierH: [70, 62],     // the reputation an Elite and a Strong school ask of an assistant and of a head coach
    floor: { colA: 40, colH: 50 },        // a college coach's reputation does not fade below this
    max: 6, courts: 5, commits: 3, classN: 18,
    xpDual: 4, repDual: 0.6, repDualA: 0.3,          // a dual won (Eli's pick 1C, Dec 17: was 0.4 and 0.2)
    goal: [8, 7, 6, 3, 3, 1],             // dual wins of nine the school asks for, by its standing among the six schools (best first): a little under what an ordinary coach gets there
    leave: 2, school: [16, 8, 0]          // what an Elite, Strong and Solid school adds to a recruit's interest
  };
  // where a new coach may start (making a coach, src/36b): the whole road, or with years already behind him
  var CO_STARTS = [['pair', 'Private coach', 'The whole road. You begin with nothing and sign your first junior pair.'],
    ['colA', 'College assistant', 'You skip the junior years: a level ' + CO_COL.asst.lv + ' coach with ' + (CO_COL.asst.lv - 1) + ' attribute points to place on Office, Regional reputation, and a college team that has just hired you as an assistant.'],
    ['colH', 'College head coach', 'You skip to your own program: a level ' + CO_COL.head.lv + ' coach with ' + (CO_COL.head.lv - 1) + ' attribute points to place on Office, and a college team to run.']];
  function coTierI(sc) { return Math.max(0, ['Elite', 'Strong', 'Solid'].indexOf((CM_SCHOOLS[sc] || {}).tier)); }
  function coColTierFor(rep, job) { var T = job === 'colH' ? CO_COL.tierH : CO_COL.tierA; return rep >= T[0] ? 0 : rep >= T[1] ? 1 : 2; }
  // the school that asks: one whose standing fits his reputation (his own, when it fits)
  function coColPick(c, job) {
    var co = c.coach, ti = coColTierFor(coRep(c), job), L = [];
    CM_SCHOOLS.forEach(function (s, i) { if (coTierI(i) === ti) L.push(i); });
    if (coIsCol(c) && L.indexOf(co.sch) >= 0) return co.sch;
    return L[hashN(c.world.seed + ':job:' + c.year + ':' + job) % L.length];
  }
  // a head coach whose name has outgrown his school hears from a better one
  function coColUp(c) { var co = c.coach; return coJob(c) === 'colH' && coColTierFor(coRep(c), 'colH') < coTierI(co.sch); }
  // a new coach who starts with years behind him: the level and reputation the job asks for, and the job
  function coStartAt(c, job) {
    var co = c.coach, lv = job === 'pro' ? CO_PRO.lv : job === 'colH' ? CO_COL.head.lv : job === 'colA' ? CO_COL.asst.lv : 0, xp = 0; if (!lv) return false;
    for (var L = 1; L < lv; L++) xp += coLvNeed(L);
    co.xp = xp; co.pts = lv - 1; co.rep = job === 'pro' ? CO_PRO.rep + 5 : job === 'colH' ? CO_COL.floor.colH + 5 : CO_COL.asst.rep;
    if (job === 'pro') coProTake(c, coProPick(c)); else coColTake(c, job, coColPick(c, job));
    return true;
  }
  // ---- the team
  // the school's pairs, strongest first (O: ratings to read instead of today's, by player id: a match day's own)
  function coColTeams(c, sc, O) {
    var T = wdTeams(c.world, 'c', c.world.y, sc);
    if (O) T.forEach(function (t) { var a = O[t.p[0].i], b = O[t.p[1].i]; if (a != null && b != null) t.o = (a + b) / 2; });
    return T.sort(function (a, b) { return (b.o - a.o) || (a.p[0].i - b.p[0].i); });
  }
  // what a player carries from one pair of his to her next: her state, what she was when she came, her focus
  function coCarry(pr, i) { return { st: pr.st ? pr.st[i] : null, o0: pr.o0 ? pr.o0[i] : null, hi: pr.hi ? pr.hi[i] : null, y0: pr.p0 ? pr.p0[i] : pr.y0, fo: pr.fo ? pr.fo[i] || '' : '' }; }
  // a college player whose pair ends stays his while she is still on his team (not when he leaves the job)
  function coStays(c, p, why) { return coIsCol(c) && why !== 'job' && p.st === 'c' && p.sc === c.coach.sch; }
  // a pair of two players, with what each carries (K: [for a, for b]; none: new to him)
  function coColPair(c, a, b, K, old) {
    var W = c.world, pr = { a: a.i, b: b.i, y0: W.y }, fresh = function () { return { e: 90, inj: 0, injN: 0 }; };
    K = [K[0] || null, K[1] || null];
    if (K[0] || K[1]) {
      pr.st = K.map(function (k) { return (k && k.st) || fresh(); });
      pr.o0 = K.map(function (k, i) { return k && k.o0 != null ? k.o0 : [a, b][i].o; });
      pr.hi = K.map(function (k, i) { return k && k.hi != null ? k.hi : Math.floor([a, b][i].o); });
      pr.p0 = K.map(function (k) { return k && k.y0 != null ? k.y0 : W.y; });
      if ((K[0] && K[0].fo) || (K[1] && K[1].fo)) pr.fo = K.map(function (k) { return (k && k.fo) || ''; });
    }
    if (old) { pr.tr = old.tr; pr.pk = old.pk; pr.B = old.B; if (old.gp) pr.gp = old.gp; }
    return pr;
  }
  // a pair the world made at his school becomes his: both are full players on the coach's dice (a player he already had keeps her sheet)
  function coAdopt(c, t) {
    var W = c.world, co = c.coach, a = t.p[0], b = t.p[1], keep = co.keep || {};
    a.k = b.k = 1; a.co = b.co = 1;
    coDice(c, function () { fpMake(W, a); fpMake(W, b); });
    var pr = coColPair(c, a, b, [keep[a.i], keep[b.i]]);
    delete keep[a.i]; delete keep[b.i];
    coPlanFix(c, pr); co.pairs.push(pr); coCarPair(c, pr);
    return pr;
  }
  // who he coaches: a head coach every pair of the school, an assistant two (the second and third when he has none)
  function coColSync(c) {
    var co = c.coach, T = coColTeams(c, co.sch), head = coJob(c) === 'colH', free = T.filter(function (t) { return !coPairOf(c, t); });
    if (head) free.forEach(function (t) { if (co.pairs.length < CO_COL.max) coAdopt(c, t); });
    else {
      if (!co.pairs.length && free.length > CO_COL.asst.pairs) free.shift();   // the head coach keeps the first pair
      while (co.pairs.length < CO_COL.asst.pairs && free.length) coAdopt(c, free.shift());
    }
    // a player he kept who is in none of his pairs now is coached by someone else: she is a plain world player again
    Object.keys(co.keep || {}).forEach(function (id) {
      var p = wdById(c.world, +id), k = co.keep[id]; if (!p) return;
      if (!co.leg) co.leg = [];
      co.leg.unshift({ i: p.i, n: p.n, y0: k.y0 != null ? k.y0 : c.world.y, y1: c.world.y, o0: k.o0 != null ? k.o0 : p.o, o1: p.o, bf: 0, t: 0 });
      fpDrop(p); delete p.co;
    });
    delete co.keep;
  }
  // taking a college job: the pairs he had stay behind (unless he stays at his school), and the team is his
  function coColTake(c, job, sc) {
    var co = c.coach, S = CM_SCHOOLS[sc], same = coIsCol(c) && co.sch === sc;
    if (!same) { co.pairs.slice().forEach(function (pr) { coEnd(c, pr, 'job'); }); delete co.keep; delete co.du; }
    co.yes = []; delete co.asst; delete co.focus; delete co.tg; delete co.tm;
    co.job = job; co.sch = sc; co.since = c.year;
    if (coRep(c) < CO_COL.floor[job]) co.rep = CO_COL.floor[job];   // the job itself carries a name
    coColSync(c);
    if (job === 'colH' && c.week < CM_CAL.college.duals.from) coColGoal(c);   // hired after the duals began: the school's first goal is next season's
    coNews(c, job === 'colH' ? 'You are the head coach of ' + S.n + ': $' + CO_COL.head.pay[coTierI(sc)] + ' a week, two assistants, ' + co.pairs.length + ' pairs. ' + (co.tg ? 'The school asks for ' + co.tg.n + ' dual wins this season.' : 'The school sets its first goal next season.') :
      'You are an assistant coach at ' + S.n + ': $' + CO_COL.asst.pay + ' a week. The head coach has given you ' + (co.pairs.length === 1 ? 'one pair' : co.pairs.length + ' pairs') + '.', true);
  }
  // let go: a private coach again, with his name as it stands
  function coLetGo(c) {
    var co = c.coach, S = CM_SCHOOLS[co.sch];
    co.pairs.slice().forEach(function (pr) { coEnd(c, pr, 'job'); });
    co.yes = []; co.job = 'pair'; co.since = c.year;
    delete co.sch; delete co.tg; delete co.tm; delete co.du; delete co.keep; delete co.focus; delete co.offer;
    coNews(c, S.n + ' has let you go after two seasons under its goal. You are a private coach again: your name still stands, and Recruit is open.', true);
  }
  // ---- the school's goal for a head coach: dual wins, by where the school stands among the six
  function coColStr(c, sc) { var T = coColTeams(c, sc).slice(0, CO_COL.courts); return T.length ? T.reduce(function (s, t) { return s + t.o; }, 0) / T.length : 0; }
  function coColRank(c) { var me = coColStr(c, c.coach.sch), r = 0; CM_SCHOOLS.forEach(function (s, i) { if (i !== c.coach.sch && coColStr(c, i) > me) r++; }); return r; }
  function coColGoal(c) { var co = c.coach; co.tg = { y: c.year, n: CO_COL.goal[Math.min(coColRank(c), CO_COL.goal.length - 1)] }; return co.tg; }
  // ---- duals
  function coDu(c) { var co = c.coach; if (!co.du || co.du.y !== c.year) co.du = { y: c.year, w: 0, l: 0, r: {} }; return co.du; }
  function coDuNow(c) { var d = c.coach.du; return d && d.y === c.year ? d : { y: c.year, w: 0, l: 0, r: {} }; }
  function coDualWk(w) { var D = CM_CAL.college.duals; return w >= D.from && w <= D.to; }
  // the school across the net in a week: the other schools in turn
  function coDualOpp(c, w) { var o = []; CM_SCHOOLS.forEach(function (s, i) { if (i !== c.coach.sch) o.push(i); }); return o[(w - CM_CAL.college.duals.from + c.year) % o.length]; }
  // this week's dual while it is still to play: { ev, sc, n courts, courts: [{ i, fin, mine, opp, pr (his pair, or null) }] }
  // Courts: the two schools' pairs in order of strength, the largest odd number both can fill, five at most (the
  // game's schools have four to six pairs). Ratings are the match day's own once a day has begun, so the lineup holds.
  function coDual(c) {
    var co = c.coach; if (!coIsCol(c) || !coDualWk(c.week) || coDuNow(c).r[c.week]) return null;
    var md = coMd(c), sc = coDualOpp(c, c.week), A = coColTeams(c, co.sch, md ? coMdO(c, md) : null), B = coColTeams(c, sc), n = Math.min(A.length, B.length, CO_COL.courts);
    if (n % 2 === 0) n--; if (n < 1) return null;
    var ev = { key: c.year + '-' + c.week + '-dual', name: 'Dual v ' + CM_SCHOOLS[sc].n }, courts = [];
    for (var i = 0; i < n; i++) courts.push({ i: i, fin: 'd' + (i + 1), mine: A[i], opp: B[i], pr: coPairOf(c, A[i]) });
    return { ev: ev, sc: sc, n: n, courts: courts };
  }
  // his courts that have no result yet, as the match day center's courts (coRound, src/36a)
  function coDualHits(c, D, md) {
    return D.courts.filter(function (x) { return x.pr && !(md && md.ans[coKey(D.ev, x.fin, x.opp)] != null); })
      .map(function (x) { return { pr: x.pr, pr2: null, S: coMatchSet(c, x.pr, x.mine, x.opp, D.ev, x.fin), ev: D.ev.name, fin: x.fin, n: 0 }; });
  }
  // the courts as they stand: [us, them] won so far (his courts from the day's results, nobody else's until the end)
  function coDualScore(c, D) { var md = coMd(c), s = [0, 0]; D.courts.forEach(function (x) { var a = x.pr && md ? md.ans[coKey(D.ev, x.fin, x.opp)] : null; if (a != null) s[a ? 0 : 1]++; }); return s; }
  // the dual is over: a court of his without a result is played now, anyone else's court goes by the world's formula
  function coDualEnd(c, D, md) {
    var co = c.coach, W = c.world, us = 0, them = 0, head = coJob(c) === 'colH';
    D.courts.forEach(function (x) {
      var a = x.pr && md ? md.ans[coKey(D.ev, x.fin, x.opp)] : null;
      if (a == null) a = x.pr ? (coMatch(c, x.pr, x.mine, x.opp, D.ev, x.fin) ? 1 : 0) : (wdHash(W.seed, D.ev.key + ':' + x.i) < wdWin(x.mine.o, x.opp.o) ? 1 : 0);
      if (a) us++; else them++;
    });
    var du = coDu(c), win = us > them, B = coBook(c);
    du.r[c.week] = [us, them, D.sc]; if (win) du.w++; else du.l++;
    B.dw = (B.dw || 0) + (win ? 1 : 0); B.dl = (B.dl || 0) + (win ? 0 : 1);
    if (win) { coXpAdd(c, CO_COL.xpDual); coRepAdd(c, head ? CO_COL.repDual : CO_COL.repDualA); }
    coNews(c, 'Dual: ' + CM_SCHOOLS[co.sch].n + ' ' + us + ', ' + CM_SCHOOLS[D.sc].n + ' ' + them + '. ' + (win ? 'Won' : 'Lost') + ' (' + du.w + '-' + du.l + ' this season).', true);
    return win;
  }
  // from the week's end (coWeek): a dual nobody stopped for
  function coDualWeek(c) { var D = coHas(c) ? coDual(c) : null; if (D) coDualEnd(c, D, coMd(c)); }
  // the season's duals for the calendar: [{ key, name, tier 'dual', w, done, res }]
  function coDualList(c) {
    var D = CM_CAL.college.duals, du = coDuNow(c), out = []; if (!coIsCol(c)) return out;
    for (var w = D.from; w <= D.to; w++) { var r = du.r[w]; out.push({ key: c.year + '-' + w + '-dual', name: 'Dual v ' + CM_SCHOOLS[r ? r[2] : coDualOpp(c, w)].n, tier: 'dual', w: w, done: !!r, res: r ? (r[0] > r[1] ? 'Won ' : 'Lost ') + r[0] + '-' + r[1] : '' }); }
    return out;
  }
  // ---- a head coach's pairings: two players of two of his pairs trade places. Each keeps her state; the two new pairs
  // start their chemistry and their record again.
  function coPrOfId(c, id) { return c.coach.pairs.filter(function (pr) { return pr.a === id || pr.b === id; })[0] || null; }
  function coSwapCan(c) { return coJob(c) === 'colH' && !coDayHeld(c); }
  function coSwap(c, ia, ib) {
    var co = c.coach, W = c.world, A = coPrOfId(c, ia), B = coPrOfId(c, ib); if (!coSwapCan(c) || !A || !B || A === B) return false;
    coPlanFix(c, A); coPlanFix(c, B);
    var K = {}; [A, B].forEach(function (pr) { K[pr.a] = coCarry(pr, 0); K[pr.b] = coCarry(pr, 1); });
    var mk = function (old, stayId, inId) {
      var p = wdById(W, stayId), q = wdById(W, inId); p.m = q.i; q.m = p.i;
      var pr = coColPair(c, p, q, [K[stayId], K[inId]], old); coPlanFix(c, pr); coCarPair(c, pr); return pr;
    };
    var a2 = A.a === ia ? A.b : A.a, b2 = B.a === ib ? B.b : B.a, iA = co.pairs.indexOf(A), iB = co.pairs.indexOf(B);
    co.pairs[iA] = mk(A, a2, ib); co.pairs[iB] = mk(B, b2, ia);
    delete co.focus;
    coNews(c, 'New pairings: ' + [co.pairs[iA], co.pairs[iB]].map(function (pr) { var ps = coPlayers(c, pr); return coFirst(ps[0]) + ' with ' + coFirst(ps[1]); }).join(', ') + '.');
    return true;
  }
  // ---- a head coach's recruits: the best eighteen-year-olds, who go to college next season. Interest is the junior
  // rule (coInterest, src/36a) with his school's standing added. A recruit who signs takes the place of the weakest
  // newcomer the world sent to his school, who goes where she would have gone.
  function coClass(c) { var W = c.world; return W.P.filter(function (p) { return coFree(p) && W.y - p.by === 18; }).sort(function (a, b) { return (b.o - a.o) || (a.i - b.i); }).slice(0, CO_COL.classN); }
  function coClassArrive(c) {
    var co = c.coach, W = c.world, sch = co.sch, S = CM_SCHOOLS[sch], moved = false, mine = {};
    co.yes.forEach(function (id) { mine[id] = 1; });
    var L = co.yes.map(function (id) { return wdById(W, id); }).filter(function (p) { return p; }).sort(function (a, b) { return (b.o - a.o) || (a.i - b.i); });
    var slots = W.P.filter(function (p) { return p.st === 'c' && p.sc === sch && W.y - p.by === 19 && !mine[p.i]; }).sort(function (a, b) { return (a.o - b.o) || (a.i - b.i); });
    L.forEach(function (p) {
      if (p.st !== 'c') { coNews(c, p.n + (p.st === 'p' ? ' has turned pro instead of coming to ' + S.n + '.' : ' is not going on to play in college.')); return; }
      if (p.sc !== sch) { var x = slots.shift(); if (!x) { coNews(c, S.n + ' had no place left for ' + p.n + '.'); return; } x.sc = p.sc; p.sc = sch; moved = true; }
      coNews(c, p.n + ' has arrived at ' + S.n + ', as she promised.', true);
    });
    co.yes = [];
    if (moved) wdPair(W, W.y, true, 'c');   // the schools that traded a newcomer pair up again (the world's own rule and dice)
  }
  // the season turns, after the world's new season: the school's goal is settled, the recruits arrive, and the team is
  // what the new season makes it
  function coColYear(c) {
    var co = c.coach, y = c.year - 1, B = coBook(c), S = CM_SCHOOLS[co.sch], head = coJob(c) === 'colH';
    if (head && co.tg && co.tg.y === y) {
      var du = co.du && co.du.y === y ? co.du : { w: 0, l: 0 };
      if (du.w >= co.tg.n) { B.met++; delete co.tm; coRepAdd(c, CO_CAR.repGoal); coNews(c, S.n + ' won ' + du.w + ' duals and met the school\'s goal of ' + co.tg.n + '.', true); }
      else {
        B.miss++; co.tm = (co.tm || 0) + 1; coRepAdd(c, CO_CAR.repMiss);
        if (co.tm >= CO_COL.leave) { coLetGo(c); return; }
        coNews(c, S.n + ' won ' + du.w + ' duals, under the school\'s goal of ' + co.tg.n + '. Another season under it and the school will look for a new head coach.', true);
      }
    }
    if (head) coClassArrive(c); else co.yes = [];
    coPrune(c); coColSync(c);
    if (head) coColGoal(c);
  }
