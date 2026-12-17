  /* ---------- Coach Mode: things to spend money on (Eli's pick 2B, Dec 17; docs/coach-mode.md section 18) ----------
     Rules only; the screens are src/36m. Five things a coach can buy, each with a price on every rung of the ladder:
       a training camp   one pair, this week: their training counts for more and they enjoy it      pr.camp (the week booked), pr.campL (the week of the last)
       video analysis    every session filmed and reviewed, paid by the week: a little more growth   coach.buy.v
       better courts     deeper, softer sand, paid by the week: fewer training injuries, less wear   coach.buy.ct
       a scouting trip   this week only: two more pieces of scouting time                           coach.ap.x
       a home visit      one prospect, once a season: her interest in you rises                     coach.sc[id].v
     None of it rolls dice. Every price and size is an assumption (docs/realism.md 6h), in one table. */
  var CO_BUY = {
    sc: { pair: 1, club: 1.5, colA: 3, colH: 5, pro: 3 },   // prices by job: a college's or a pro pair's is a bigger operation
    camp: { cost: 400, lift: 2, mo: 3, every: 6 },          // a pair's week; rating points on where her talent settles that week (fpTalent); morale; weeks from one camp of a pair to the next
    video: { cost: 40, lift: 0.75 },                         // a week; rating points on where every coached player's talent settles
    court: { cost: 60, risk: 0.8, tire: 0.9 },               // a week; training injury risk and a training week's energy cost, times
    trip: { cost: 150, ap: 2 },                               // more scouting time this week
    visit: { cost: 100, v: 6 }                                // interest
  };
  function coBuyP(c, k) { return Math.round(CO_BUY[k].cost * (CO_BUY.sc[coJob(c)] || 1)); }
  function coBuyOn(c, k) { var b = c.coach.buy; return !!(b && b[k]); }
  // what this week's training gets from his spending (coTrain): fpTrainWeek's lift, risk and tire
  function coBuyO(c, pr, wk, o) {
    if (coBuyOn(c, 'v')) o.lift += CO_BUY.video.lift;
    if (coBuyOn(c, 'ct')) { o.risk *= CO_BUY.court.risk; o.tire *= CO_BUY.court.tire; }
    if (pr.camp === wk) o.lift += CO_BUY.camp.lift;
    return o;
  }
  // the week's end of a camp: enjoyed if they trained, paid back if they played an event instead (coTrain)
  function coCampEnd(c, pr, wk, ev) {
    if (pr.camp !== wk) return;
    delete pr.camp;
    if (ev) { coPay(c, 'buy', -coBuyP(c, 'camp')); delete pr.campL; coNews(c, coPairName(c, pr) + ' played an event in their camp week, so the camp was called off and paid back.'); return; }
    if (pr.st) pr.st.forEach(function (st) { coMoAdd(st, CO_BUY.camp.mo); });
  }
  // ---- the camp: one pair, this week, not in a week they are entered in an event or hurt
  function coCampWhy(c, pr) {
    var wk = wdWk(c.year, c.week), ps = coPlayers(c, pr);
    if (!ps) return 'No pair.';
    if (pr.camp === wk) return 'Booked for this week.';
    if (coDayHeld(c) || cmDay(c) >= CM_EVDAY) return 'Too late in the week: book a camp by Friday.';
    if (pr.campL && wk - pr.campL < CO_BUY.camp.every) return 'Their last camp was ' + (wk - pr.campL) + ' week' + (wk - pr.campL > 1 ? 's' : '') + ' ago: one every ' + CO_BUY.camp.every + ' weeks.';
    if (pr.st && (pr.st[0].inj > 0 || pr.st[1].inj > 0)) return 'One of them is hurt.';
    if (coSeason(c, coLvl(c, pr)).some(function (e) { return e.w === c.week && !e.done && e.tier !== 'dual' && coEntOf(pr, e.key) > 0; })) return 'They are entered in an event this week.';
    if (coCash(c) < coBuyP(c, 'camp')) return 'Not enough cash.';
    return '';
  }
  function coCamp(c, pr) {
    if (!pr || coCampWhy(c, pr)) return false;
    var wk = wdWk(c.year, c.week); pr.camp = pr.campL = wk; coPay(c, 'buy', coBuyP(c, 'camp'));
    coNews(c, coPairName(c, pr) + ' go to a training camp this week (' + coUsd(coBuyP(c, 'camp')) + ').');
    return true;
  }
  // ---- video and courts: a switch each, paid every week at the week's end
  function coSubSet(c, k, on) {
    var co = c.coach; if ((k !== 'v' && k !== 'ct') || coDayHeld(c)) return false;
    var cost = coBuyP(c, k === 'v' ? 'video' : 'court');
    if (on) { if (coBuyOn(c, k) || coCash(c) < cost) return false; if (!co.buy) co.buy = {}; co.buy[k] = 1; }
    else { if (!coBuyOn(c, k)) return false; delete co.buy[k]; if (!Object.keys(co.buy).length) delete co.buy; }
    return true;
  }
  function coSubWeek(c) {
    var co = c.coach, n = (coBuyOn(c, 'v') ? coBuyP(c, 'video') : 0) + (coBuyOn(c, 'ct') ? coBuyP(c, 'court') : 0); if (!n) return;
    coPay(c, 'buy', n);
    if (coCash(c) < 0) { delete co.buy; coNews(c, 'You could not pay for video and courts this week, so you have stopped both.', true); }
  }
  // ---- scouting trip: more scouting time this week (coApLeft reads ap.x)
  function coTripWhy(c) {
    var a = c.coach.ap, wk = wdWk(c.year, c.week);
    if (coJob(c) === 'pro' || coJob(c) === 'colA') return 'You do not recruit in this job.';
    if (a && a.w === wk && a.x) return 'You are on one this week.';
    if (coCash(c) < coBuyP(c, 'trip')) return 'Not enough cash.';
    return '';
  }
  function coTrip(c) {
    if (coTripWhy(c)) return false;
    var co = c.coach, wk = wdWk(c.year, c.week); if (!co.ap || co.ap.w !== wk) co.ap = { w: wk, n: 0 };
    co.ap.x = CO_BUY.trip.ap; coPay(c, 'buy', coBuyP(c, 'trip'));
    return true;
  }
  // ---- a home visit (in college, an official visit): once a player a season, on her page
  function coVisitWhy(c, p) {
    var sc = coScOf(c, p) || {};
    if (!p || !coFree(p)) return 'She is not free to sign.';
    if (sc.v) return 'You visited this season.';
    if (coIsSigned(c, p)) return 'She has signed.';
    if (coCash(c) < coBuyP(c, 'visit')) return 'Not enough cash.';
    return '';
  }
  function coVisit(c, id) {
    var p = wdById(c.world, id); if (!p || coVisitWhy(c, p)) return false;
    coScSet(c, p).v = 1; coPay(c, 'buy', coBuyP(c, 'visit'));
    return true;
  }
