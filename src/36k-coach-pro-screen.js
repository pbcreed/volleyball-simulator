  /* ---------- Coach Mode: the pro pair coach on screen (rules: src/36j) ----------
     Recruit for a coach who has none to do, the pair's place on the tour, the offer's words. Draws only. */
  function coProNoRecruitHtml(c) {
    return '<section class="panel">' + coHead('flag', 'Recruit', 'A pro pair picks its coach. You do not sign players at this level.') + '<div class="corow"><span class="mini">Your pair hired you. A better pair asks when your reputation outgrows theirs: the offer comes to your inbox and to Office.</span></div></section>' + coProTableHtml(c);
  }
  // the tour's entry list around his pair: the top three, then the places near them (Recruit, for a pro coach)
  function coProTableHtml(c) {
    var T = coProTeams(c), wk = wdWk(c.year, c.week), pr = c.coach.pairs[0], r = pr ? coProRank(c, pr) : 0, at = r || Math.round(coProWant(coRep(c)) * (T.length - 1)) + 1;
    var lo = Math.max(3, at - 6), hi = Math.min(T.length, at + 5), rows = '';
    T.forEach(function (t, i) {
      if (!(i < 3 || (i >= lo && i < hi))) return;
      var mine = pr && coPairOf(c, t) === pr;
      if (i === lo && lo > 3) rows += '<div class="corow"><span class="mini">...</span></div>';
      rows += '<div class="corow"' + (mine ? ' style="border-color:var(--sand)"' : '') + ' data-rk="' + (i + 1) + '"><b>' + (i + 1) + '</b><span>' + esc(t.p[0].n + ' / ' + t.p[1].n) + '</span><span class="mini">' + (mine ? 'your pair' : t.p[0].co ? 'has a coach' : '') + '</span><span style="margin-left:auto">' + wdTeamEntry(t, wk) + ' pts</span></div>';
    });
    return '<section class="panel" id="coTourList">' + coHead('trophy', 'Tour entry list', 'A team\'s entry points are its best finishes of the last year. The list decides which events take it: Futures from ' + WD_TOUR.futures.band[0] + ' down, Challenge ' + WD_TOUR.challenge.band[0] + ' to ' + WD_TOUR.challenge.band[1] + ', Elite16 the top ' + WD_TOUR.elite.band[1] + '.') + rows + '</section>';
  }
  // the pair's place on the tour and the events it is in line for (Home, under the week's plan)
  function coProLine(c, pr) {
    var r = coProRank(c, pr), T = coProTiers(c, pr), n = coProTeams(c).length, L = Object.keys(T).map(function (t) { return CO_TIERL[t] || t; });
    return '<div class="corow" id="coTour"><span class="tt" tabindex="0"' + tipA('The tour', 'The pro tour takes teams by their place on its entry list: Futures from ' + WD_TOUR.futures.band[0] + ' down, Challenge ' + WD_TOUR.challenge.band[0] + ' to ' + WD_TOUR.challenge.band[1] + ', Elite16 the top ' + WD_TOUR.elite.band[1] + '. About one team in five sits a week out. The list is the pair\'s best finishes of the last year, so results move them up to bigger events.') + '>Tour</span><span class="mini">' + (r ? 'ranked ' + r + ' of ' + n : 'not ranked') + '</span><span>' + (L.length ? esc(L.join(', ')) : '') + '</span></div>';
  }
  // the offer's words on Office (O: coOfferOf)
  function coProOfferTxt(c, O) {
    var p = wdById(c.world, O.sc), q = p && typeof p.m === 'number' ? wdById(c.world, p.m) : null, r = p ? coProRankOfId(c, p.i) : 0;
    return { who: p && q ? p.n + ' and ' + q.n + ' (ranked ' + r + ' on the tour) want you as their coach.' : 'A pro pair wants you as its coach.',
      take: 'You become their coach: ' + coUsd(coProRet(r)) + ' a week and ' + Math.round(CO_PRO.cut * 100) + '% of their prize money. One pair, 25 training hours a week, and their matches on the tour. The pairs you coach now stay behind' + (coJob(c) === 'pro' ? '.' : ', and your squad is released.') };
  }
