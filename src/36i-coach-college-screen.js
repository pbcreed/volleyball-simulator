  /* ---------- Coach Mode: the college jobs on screen (rules: src/36h) ----------
     The team's panel (Home, Office), the lineup with a head coach's pairings (Squad), the dual's score over the match day
     center, the recruiting class (Recruit) and where a new coach starts. Draws only. */
  var coSwapSel = 0;   // the player picked for a swap (her id): screen state, never saved
  // the level a player plays at, as a label: her age group, College
  function coDivL(c, p) { return p.st === 'c' ? 'College' : p.st === 'p' ? 'Pro' : wdDiv(c.world.y - p.by); }
  function coSchoolN(c) { return (CM_SCHOOLS[c.coach.sch] || {}).n || 'College'; }
  // her place in her level's ranking (juniors are ranked one by one, college and pro by pair)
  function coRankOf(c, p) { var W = c.world, T = wdTable(W, wdLvl(p, W.y), W.y, wdWk(c.year, c.week)); for (var i = 0; i < T.length; i++) if (T[i].ids.indexOf(p.i) >= 0) return T[i].rk || i + 1; return T.length + 1; }
  // the next dual still to play this season (null when none)
  function coDualNext(c) { return coDualList(c).filter(function (d) { return !d.done && d.w >= c.week; })[0] || null; }
  function coTeamGoalTxt(c) {
    var co = c.coach, du = coDuNow(c), g = co.tg && co.tg.y === c.year ? co.tg : null;
    return g ? du.w >= g.n ? 'Met' : (g.n - du.w) + ' more win' + (g.n - du.w > 1 ? 's' : '') + ' needed' : '';
  }
  // the school's line under a pair on Home (where a junior pair shows its families' goal)
  function coTeamLine(c) {
    var co = c.coach, du = coDuNow(c), g = co.tg && co.tg.y === c.year ? co.tg : null, met = g && du.w >= g.n;
    return '<div class="corow"><span class="tt" tabindex="0"' + tipA('Duals', 'A dual is your school against another: the pairs play in order of strength, and the school that wins more courts wins. Weeks ' + CM_CAL.college.duals.from + ' to ' + CM_CAL.college.duals.to + ', one school a week.' + (g ? ' The school asks you for ' + g.n + ' dual wins this season.' : coJob(c) === 'colA' ? ' The season\'s goal is the head coach\'s to answer for.' : '')) + '>Duals</span><span class="mini">' + du.w + '-' + du.l + ' this season' + (g ? ' · goal ' + g.n + ' wins' : '') + '</span><span class="' + (met ? 'cogood' : co.tm ? 'cobad' : '') + '">' + (g ? coTeamGoalTxt(c) : '') + '</span></div>';
  }
  // the team's panel: the school, its duals, the goal, the next dual
  function coTeamHtml(c) {
    var co = c.coach, S = CM_SCHOOLS[co.sch], du = coDuNow(c), nx = coDualNext(c), g = co.tg && co.tg.y === c.year ? co.tg : null, head = coJob(c) === 'colH';
    return '<section class="panel" id="coTeam">' + coHead('flag', S.n, 'Your school\'s beach team: ' + ['an Elite', 'a Strong', 'a Solid'][coTierI(co.sch)] + ' program. ' + (head ? 'You are its head coach: every pair is yours, with two assistants on your staff.' : 'You are an assistant: the head coach has given you two pairs, and picks the pairings and the recruits.')) +
      '<div class="plan"><div><span class="mini">Duals</span><b>' + du.w + '-' + du.l + '</b></div><div><span class="mini tt" tabindex="0"' + tipA('The school\'s goal', head ? 'Dual wins the school asks for this season, set from where its pairs stand among the six schools. Met: your reputation rises. Missed: it drops, and after two misses in a row the school lets you go.' : 'The season\'s goal is the head coach\'s to answer for. An assistant is not let go for it.') + '>Goal</span><b>' + (g ? g.n + ' wins' : head ? 'Next season' : 'Not yours') + '</b></div><div><span class="mini">Next dual</span><b>' + (nx ? 'Week ' + nx.w : 'None left') + '</b></div></div>' +
      (g ? '<div class="corow"><span>This season</span><span class="mini">' + (co.tm ? 'missed last season' : '') + '</span><span class="' + (du.w >= g.n ? 'cogood' : co.tm ? 'cobad' : '') + '">' + coTeamGoalTxt(c) + '</span></div>' : '') +
      (nx ? '<div class="corow"><span>' + esc(nx.name) + '</span><span class="mini">' + cmMon(nx.w) + '</span><span>' + (nx.w === c.week ? 'This Saturday' : 'In ' + (nx.w - c.week) + ' wk' + (nx.w - c.week > 1 ? 's' : '')) + '</span></div>' : '') + '</section>';
  }
  // Squad: the school's pairs in dual order. A head coach picks a player and then another from a different pair: they trade places.
  function coLineupHtml(c) {
    var co = c.coach, T = coColTeams(c, co.sch), can = coSwapCan(c), head = coJob(c) === 'colH', sel = can && coPrOfId(c, coSwapSel) ? coSwapSel : 0, n = Math.min(T.length, CO_COL.courts);
    if (n % 2 === 0) n--;
    return '<section class="panel" id="coLineup">' + coHead('team', 'Lineup', 'The school\'s pairs in order of strength: that is the order they play a dual in, as the rules ask. A dual has five courts when both schools have five pairs, and three when one has fewer.' + (head ? ' To change who plays with whom, press a player and then a player of another pair: they trade places. Each keeps her skills and her state; the two new pairs start their chemistry again.' + (can ? '' : ' Not while a match waits.') : ' The pairings are the head coach\'s.')) +
      T.map(function (t, i) {
        var pr = coPairOf(c, t), v = psFit(coPs(c, t.p[0]).k, coPs(c, t.p[1]).k);
        var nm = function (p) { return pr && head ? '<button type="button" class="btn' + (sel === p.i ? '' : ' ghost') + '" data-co="swap" data-id="' + p.i + '" aria-pressed="' + (sel === p.i) + '"' + (can ? '' : ' disabled') + tipA(p.n, coTypeL(p) + ', ' + coPs(c, p).n + ', ' + Math.round(p.o) + ' OVR.' + (sel && sel !== p.i && coPrOfId(c, sel) !== pr ? ' Press to trade her with ' + coFirst(wdById(c.world, sel)) + '.' : sel === p.i ? ' Press again to let go.' : ' Press, then press a player of another pair.')) + '>' + esc(coFirst(p)) + '</button>' : '<span>' + esc(coFirst(p)) + '</span>'; };
        return '<div class="corow colu' + (pr ? '' : ' past') + '"><b>' + (i < n ? 'Court ' + (i + 1) : 'Reserve') + '</b><span class="colun">' + nm(t.p[0]) + nm(t.p[1]) + '</span><span class="mini">' + Math.round(t.o) + ' OVR' + (pr ? ' · ' + (pr.w || 0) + '-' + (pr.l || 0) : ' · the head coach\'s') + '</span>' + coFitB(v) + '</div>';
      }).join('') + '</section>';
  }
  // the dual's score over the match day's courts
  function coDualBar(c) {
    var D = coDual(c); if (!D) return '';
    var s = coDualScore(c, D), need = (D.n + 1) / 2;
    return '<div class="corow codual"><b>' + esc(coSchoolN(c)) + ' ' + s[0] + ' - ' + s[1] + ' ' + esc(CM_SCHOOLS[D.sc].n) + '</b><span class="mini tt" tabindex="0"' + tipA('The dual', D.n + ' courts, the pairs in order of strength. The school that wins ' + need + ' wins the dual.' + (D.courts.some(function (x) { return !x.pr; }) ? ' The courts that are not yours are the head coach\'s: their results come in when yours are done.' : '')) + '>first to ' + need + ' of ' + D.n + ' courts</span></div>';
  }
  // making a coach: where to start
  function coStartRowHtml(D) {
    return '<div class="mini cosub"><span class="tt" tabindex="0"' + tipA('Start as', 'Where your career begins. A private coach plays the whole road from a first junior pair. The college starts skip ahead: you begin with the level and the reputation that job asks for, and attribute points to place.') + '>Start as</span></div>' +
      '<div class="seg cochips" id="coStartAs">' + CO_STARTS.map(function (s) { var on = (D.start || 'pair') === s[0]; return '<button type="button" class="btn' + (on ? '' : ' ghost') + '" data-co="mkstart" data-v="' + s[0] + '" aria-pressed="' + on + '"' + tipA(s[1], s[2]) + '>' + s[1] + '</button>'; }).join('') + '</div>';
  }
  // Recruit, for a college coach who is not the head coach
  function coNoRecruitHtml(c) {
    return '<section class="panel">' + coHead('flag', 'Recruit', 'Recruiting a college team is its head coach\'s work.') + '<div class="corow"><span class="mini">The head coach of ' + esc(coSchoolN(c)) + ' signs next year\'s players. When the team is yours, its recruiting class is on this tab.</span></div></section>';
  }
