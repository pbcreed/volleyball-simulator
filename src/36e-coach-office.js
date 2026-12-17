  /* ---- Coach Mode, overhaul Stage 5: the coach's career on screen (rules: src/36d). Office is the coach's own page:
     his job, level, reputation and money, his sheet with points to spend, each pair's goal for the season, the ladder of
     jobs, and what he leaves behind. ---- */
  function coUsd(n) { n = Math.round(n); return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US'); }
  function coRepTxt(c) { return CO_REPL[coRepStep(c)] + ' ' + Math.round(coRep(c)); }
  // top bar chips for his career
  function coCarChips(c) {
    var L = coLvOf(coXp(c)), pts = c.coach.pts || 0, rs = coRepStep(c);
    return [
      bChip('Lv', String(L.lv) + (pts ? ' <span class="mini">+' + pts + '</span>' : ''), 'Coach level ' + L.lv, (L.need ? L.in.toFixed(0) + ' of ' + L.need + ' experience to the next level. ' : 'The highest level. ') + 'Experience comes from your pairs\' training weeks, their matches and wins, their finishes, and every rating point a player gains with you. Each level is one attribute point to spend on Office.' + (pts ? '\n' + pts + ' to spend now.' : ''), pts ? 'hot' : ''),
      bChip('Rep', coRepTxt(c), 'Reputation', 'From 0 to 100: Local, Regional from ' + CO_CAR.repSteps[0] + ', National from ' + CO_CAR.repSteps[1] + '. Quarterfinals and better raise it, more at bigger events; a season\'s goal met raises it and a goal missed costs it; it fades a little every week. It decides which players will listen' + (coIsCol(c) ? ', and which jobs are offered to you.' : ' and what families pay' + (rs < 2 ? ' ($' + CO_CAR.fee[rs] + ' a pair a week now, $' + CO_CAR.fee[rs + 1] + ' at ' + CO_REPL[rs + 1] + ').' : ' ($' + CO_CAR.fee[rs] + ' a pair a week).'))),
      bChip('Cash', coUsd(coCash(c)), 'Money', coJob(c) === 'pro' ? 'Your retainer comes in every week, and a share of the prize money when your pair wins some. The season\'s books are on Office.' : coIsCol(c) ? 'Your salary comes in every week. The school pays for the team\'s travel. The season\'s books are on Office.' : 'Fees come in every week for each pair. Your trips to their events go out, and an assistant\'s wage if you hire one. The season\'s books are on Office.', coCash(c) < 0 ? 'hot' : '')
    ];
  }
  function coCarLines(c) { var L = coLvOf(coXp(c)); return 'Level ' + L.lv + ((c.coach.pts || 0) ? ' (' + c.coach.pts + ' to spend)' : '') + '\nReputation: ' + coRepTxt(c) + '\nCash: ' + coUsd(coCash(c)); }
  // his job, level, reputation and money
  function coCareerHtml(c) {
    var co = c.coach, L = coLvOf(coXp(c)), n = co.hist.length + co.pairs.length, rs = coRepStep(c), Ld = co.led && co.led.y === c.year ? co.led : { fee: 0, pay: 0, trv: 0, help: 0 };
    var col = coPaid(c), pro = coJob(c) === 'pro', net = (Ld.fee || 0) + (Ld.pay || 0) + (Ld.cut || 0) - (Ld.trv || 0) - (Ld.help || 0) - (Ld.buy || 0), wk = (col ? 0 : co.pairs.length * coFee(c)) + coSalary(c) - (co.asst ? CO_CAR.help : 0) - (coBuyOn(c, 'v') ? coBuyP(c, 'video') : 0) - (coBuyOn(c, 'ct') ? coBuyP(c, 'court') : 0);   // (col: a job that pays by the week, college or pro)
    var row = function (lbl, tipH, tipT, bar, val) { return '<div class="cotr cocar"><span class="tt" tabindex="0"' + tipA(tipH, tipT) + '>' + lbl + '</span>' + bar + '<b>' + val + '</b></div>'; };
    var led = function (lbl, v, tipT) { return '<div class="corow"><span class="tt" tabindex="0"' + tipA(lbl, tipT) + '>' + lbl + '</span><span class="mini"></span><b>' + coUsd(v) + '</b></div>'; };
    var off = coDayHeld(c) ? ' disabled' : '';
    return '<section class="panel">' + coHead('medal', 'Coach ' + co.n, 'Your coaching career. It has its own world of players and its own save, apart from Lily\'s career.') +
      '<div class="plan"><div><span class="mini">Job</span><b>' + coJobL(c) + (coIsCol(c) ? ', ' + esc(coSchoolN(c)) : '') + '</b></div><div><span class="mini">Coaching since</span><b>' + co.y0 + '</b></div><div><span class="mini">Pairs coached</span><b>' + n + '</b></div></div>' +
      row('Level ' + L.lv, 'Coach level', 'Experience comes from your pairs\' training weeks, their matches and wins, their finishes, and every rating point a player gains with you. Each level is one attribute point.', coBar(L.need ? L.in : 1, L.need || 1, 'wide'), L.need ? Math.floor(L.in) + '/' + L.need : 'Max') +
      row('Reputation', 'Reputation', 'Local, Regional from ' + CO_CAR.repSteps[0] + ', National from ' + CO_CAR.repSteps[1] + '. Quarterfinals and better raise it, more at bigger events. A goal met raises it, a goal missed costs it, and it fades a little each week, never below your level.', '<span class="cobar wide"><i style="width:' + clamp(Math.round(coRep(c)), 0, 100) + '%"></i><u style="left:' + CO_CAR.repSteps[0] + '%"></u><u style="left:' + CO_CAR.repSteps[1] + '%"></u></span>', coRepTxt(c)) +
      '</section><section class="panel">' + coHead('gear', 'Money', pro ? 'This season\'s books. Your pair pays you a retainer by the week and ' + Math.round(CO_PRO.cut * 100) + '% of the prize money it wins.' : col ? 'This season\'s books. The school pays you a salary by the week and pays for the team\'s travel.' : 'This season\'s books. Families pay a weekly fee for each pair, set by your reputation. You pay for your own trip to each event a pair plays. Juniors play for no prize money.') +
      '<div class="plan"><div><span class="mini">Cash</span><b' + (coCash(c) < 0 ? ' class="warn"' : '') + '>' + coUsd(coCash(c)) + '</b></div><div><span class="mini">This season</span><b' + (net < 0 ? ' class="warn"' : '') + '>' + (net >= 0 ? '+' : '') + coUsd(net) + '</b></div><div><span class="mini">A week now</span><b' + (wk < 0 ? ' class="warn"' : '') + '>' + (wk >= 0 ? '+' : '') + coUsd(wk) + '</b></div></div>' +
      (!col || Ld.fee ? led('Fees', Ld.fee || 0, coUsd(coFee(c)) + ' a pair a week at ' + CO_REPL[rs] + ' reputation (two sessions a week; $' + CO_CAR.fee.join(', $') + ' by reputation).') : '') +
      (coSalary(c) || Ld.pay ? led(coJob(c) === 'club' ? 'Club salary' : pro ? 'Retainer' : 'Salary', Ld.pay || 0, coSalary(c) ? coUsd(coSalary(c)) + ' a week as ' + (coJob(c) === 'club' ? 'the club\'s director.' : pro ? 'your pair\'s coach, set when they hired you from their place on the tour.' : coJob(c) === 'colH' ? 'head coach of ' + coSchoolN(c) + ' (about ' + coUsd(coSalary(c) * 52) + ' a year).' : 'an assistant coach at ' + coSchoolN(c) + ' (about ' + coUsd(coSalary(c) * 52) + ' a year).') : 'From a job earlier this season.') : '') +
      (pro || Ld.cut ? led('Prize share', Ld.cut || 0, Math.round(CO_PRO.cut * 100) + '% of what your pair\'s finishes on the tour pay them.') : '') +
      (!col || Ld.trv ? led('Travel', -(Ld.trv || 0), 'Your own trip to each event a pair plays: $' + CO_CAR.trv.local + ' local, $' + CO_CAR.trv.regional + ' regional, $' + CO_CAR.trv.nationals + ' nationals.') : '') +
      (!col || Ld.help ? led('Assistant coach', -(Ld.help || 0), coUsd(CO_CAR.help) + ' a week while one is hired.') : '') +
      (Ld.buy ? led('Spending', -Ld.buy, 'Camps, video, courts, scouting trips and visits this season. What each one buys is under Spend.') : '') +
      (col ? '</section>' : '<div class="seg cochips"><button type="button" class="btn' + (co.asst ? '' : ' ghost') + '" data-co="asst" data-v="' + (co.asst ? 0 : 1) + '" role="switch" aria-checked="' + !!co.asst + '"' + (off || (!co.asst && !coHelpCan(c)) ? ' disabled' : '') + tipA('Assistant coach', 'An assistant adds half a coach to what your pairs share: two pairs get 75% of you each instead of 50%. One pair already has all of you. He costs ' + coUsd(CO_CAR.help) + ' a week, you need ' + coUsd(CO_CAR.helpBack) + ' in hand to hire him, and he leaves if you cannot pay.') + '>Assistant coach: ' + (co.asst ? 'Hired' : 'None') + '</button></div></section>');
  }
  // each pair's goal for the season
  function coGoalsHtml(c) {
    var co = c.coach; if (coIsCol(c)) return coTeamHtml(c);
    if (!co.pairs.length) return '';
    var pro = coJob(c) === 'pro', GL = pro ? CO_PRO.goals : CO_GOALS;
    return '<section class="panel">' + coHead('flag', 'Season goals', (pro ? 'You and your pair agree a goal for the season' : 'You and each pair\'s families agree a goal for the season') + ', from where the pair stands: a safer one a step under it, or a harder one a step over it, until their first event of the season. A finish worth as much or more meets it: ' + GL.map(function (g) { return g[1]; }).join(', ') + ', in that order. Met: your reputation rises (+' + CO_CAR.goalRep.s + ' for the safer goal, +' + CO_CAR.goalRep.h + ' for the harder) and the pair is lifted. Missed, either one: your reputation drops ' + (-CO_CAR.repMiss) + ', and after two misses in a row the pair leaves you.') +
      co.pairs.map(function (pr) {
        var g = pr.goal, met = coGoalMet(pr);
        return '<div class="corow"><b>' + esc(coPairName(c, pr)) + '</b><span class="mini">' + (g ? 'Reach ' + coGoalL(g.s) + (pr.miss ? ' · missed last season' : '') : 'Set at the end of the week') + '</span><span class="' + (met ? 'cogood' : pr.miss ? 'cobad' : '') + '">' + (!g ? '' : met ? 'Met' : (pr.sb || 0) >= GL[0][0] ? 'Best: ' + coGoalL(pro ? coProNear(pr.sb) : coGoalNear(pr.sb)) : 'Not yet') + '</span></div>' + coGoalPickHtml(c, pr);
      }).join('') + '</section>';
  }
  // the named finish at or under a number of ranking points
  function coGoalNear(s) { var best = CO_GOALS[0][0]; CO_GOALS.forEach(function (g) { if (g[0] <= s) best = g[0]; }); return best; }
  function coGoalLine(c, pr) {
    if (coIsCol(c)) return coTeamLine(c);
    var g = pr.goal; if (!g) return '';
    return '<div class="corow"><span class="tt" tabindex="0"' + tipA('Season goal', 'Agreed with ' + (coJob(c) === 'pro' ? 'the pair, from where it stands on the tour' : 'their families, from where the pair stands') + ': a safer goal or a harder one, until their first event of the season. A finish worth as much or more meets it. All goals are on Office.') + '>Season goal</span><span class="mini">Reach ' + coGoalL(g.s) + '</span><span class="' + (coGoalMet(pr) ? 'cogood' : pr.miss ? 'cobad' : '') + '">' + (coGoalMet(pr) ? 'Met' : pr.miss ? 'Missed last season' : 'Not yet') + '</span></div>' + coGoalPickHtml(c, pr);
  }
  // the ladder of jobs, and the offer when there is one
  function coJobBar(c, k) {
    var K = CO_CAR.club, A = CO_COL.asst, H = CO_COL.head, r = Math.round(coRep(c)), lv = coLv(c), yrs = coJob(c) === 'colA' ? c.year - (c.coach.since || c.year) : 0;
    return k === 'club' ? 'Reputation ' + r + ' of ' + K.rep + ' · level ' + lv + ' of ' + K.lv : k === 'colA' ? 'Reputation ' + r + ' of ' + A.rep + ' · level ' + lv + ' of ' + A.lv :
      k === 'colH' ? (coJob(c) === 'colA' ? 'Seasons as an assistant ' + Math.min(yrs, H.yrs) + ' of ' + H.yrs : 'Reputation ' + r + ' of ' + H.direct) + ' · level ' + lv + ' of ' + H.lv : k === 'pro' ? 'Reputation ' + r + ' of ' + CO_PRO.rep + ' · level ' + lv + ' of ' + CO_PRO.lv : '';
  }
  function coLadderHtml(c) {
    var co = c.coach, j = coJob(c), ji = CO_JOBI.indexOf(j), K = CO_CAR.club, A = CO_COL.asst, H = CO_COL.head, off = coDayHeld(c) ? ' disabled' : '', O = coOfferOf(c), OP = O && O.job === 'pro' ? coProOfferTxt(c, O) : null, OS = O && !OP && O.sc != null ? CM_SCHOOLS[O.sc] : null;
    var take = !O ? '' : OP ? OP.take : O.job === 'club' ? 'You become the club\'s director: ' + coUsd(K.pay) + ' a week on top of the fees, an assistant coach on the staff at no cost to you, up to ' + K.pairs + ' pairs and a squad of ' + K.sq + '. Your pairs come with you.' :
      O.job === 'colA' ? 'You join ' + OS.n + ' (' + OS.tier + ') as an assistant coach: ' + coUsd(A.pay) + ' a week, and two of the team\'s pairs to coach. ' + (coIsCol(c) && co.sch === O.sc ? '' : 'The pairs you coach now stay behind, and your squad is released.') :
      'You become the head coach of ' + OS.n + ' (' + OS.tier + '): ' + coUsd(H.pay[coTierI(O.sc)]) + ' a week, every pair of the team, two assistants, the pairings and the recruits. The school sets a goal in dual wins each season. ' + (coIsCol(c) && co.sch === O.sc ? 'The pairs you coach now stay with you.' : 'The pairs you coach now stay behind.');
    return '<section class="panel">' + coHead('trophy', 'Jobs', 'The ladder. A junior beach club asks at Regional reputation (' + K.rep + ') and level ' + K.lv + '. A college team asks for an assistant at reputation ' + A.rep + ' and level ' + A.lv + ', and makes an assistant its head coach after ' + H.yrs + ' seasons at level ' + H.lv + ' (or hires one straight in at reputation ' + H.direct + '). Better schools ask as your reputation grows. A pro pair asks at National reputation (' + CO_PRO.rep + ') and level ' + CO_PRO.lv + '.') +
      CO_JOBS.map(function (J) {
        var i = CO_JOBI.indexOf(J[0]), cur = J[0] === j, open = i >= 0, offered = !!O && O.job === J[0];
        var st = !open ? 'Later' : cur ? (offered ? (OS ? 'Offered: ' + OS.n : 'Another pair asks') : 'Your job' + (co.since && i > 0 ? ' since ' + co.since : '')) : offered ? 'Offered to you' : i < ji ? 'Behind you' : coJobBar(c, J[0]);
        return '<div class="corow coev' + (open && i < ji ? ' past' : cur ? ' next' : '') + '"><b class="tt" tabindex="0"' + tipA(J[1], J[2]) + '>' + J[1] + '</b><span class="mini">' + (open ? cur && coIsCol(c) ? esc(coSchoolN(c)) : '' : 'Not open yet') + '</span><span>' + st + '</span></div>';
      }).join('') +
      (O ? '<div class="corow"><span class="mini">' + (OP ? esc(OP.who) : OS ? esc(OS.n) + ' (' + OS.tier + ') wants you as ' + (O.job === 'colH' ? 'its head coach.' : 'an assistant coach.') : 'A junior beach club wants you as its director.') + '</span></div><div class="seg cochips"><button type="button" class="btn" data-co="job" data-v="yes"' + off + tipA('Take the job', take) + '>Take the job</button><button type="button" class="btn ghost" data-co="job" data-v="no"' + off + tipA('Not now', 'You stay where you are. An offer comes again next season if your name still stands.') + '>Not now</button></div>' : '') + '</section>';
  }
  // what he leaves behind: the record book, the seasons, the players
  function coLegacyHtml(c) {
    var co = c.coach, B = co.book || { w: 0, l: 0, t: [0, 0, 0], bf: 0, met: 0, miss: 0, ss: [] }, leg = co.leg || [];
    var now = []; co.pairs.forEach(function (pr) { var ps = coPlayers(c, pr); if (ps) ps.forEach(function (p, i) { now.push({ p: p, o0: pr.o0 ? pr.o0[i] : p.o, y0: pr.y0 }); }); });
    return '<section class="panel">' + coHead('medal', 'Record book', 'Everything your pairs have done with you.') +
      '<div class="plan"><div><span class="mini">Matches</span><b>' + B.w + '-' + B.l + '</b></div><div><span class="mini tt" tabindex="0"' + tipA('Titles', B.t[0] + ' local, ' + B.t[1] + ' regional, ' + B.t[2] + ' national' + (B.tc ? ', ' + B.tc + ' in college' : '') + (B.tp ? ', ' + B.tp + ' on the pro tour' : '') + '.') + '>Titles</span><b>' + (B.t[0] + B.t[1] + B.t[2] + (B.tc || 0) + (B.tp || 0)) + '</b></div><div><span class="mini">Goals met</span><b>' + B.met + ' of ' + (B.met + B.miss) + '</b></div></div>' +
      (B.dw || B.dl ? '<div class="corow"><span>College duals</span><span class="mini"></span><b>' + (B.dw || 0) + '-' + (B.dl || 0) + '</b></div>' : '') +
      (coProNear(B.bp || 0) ? '<div class="corow"><span>Best tour finish</span><span class="mini"></span><b>' + coGoalL(coProNear(B.bp)).replace(/^(an?|the) /, '') + '</b></div>' : '') +
      (B.bf >= CO_GOALS[0][0] ? '<div class="corow"><span>Best finish</span><span class="mini"></span><b>' + coGoalL(coGoalNear(B.bf)).replace(/^(a|the) /, '') + '</b></div>' : '') +
      B.ss.slice(0, 6).map(function (s) { return '<div class="corow"><b>' + s.y + '</b><span class="mini">' + s.w + '-' + s.l + (s.t ? ' · ' + s.t + ' title' + (s.t > 1 ? 's' : '') : '') + ' · level ' + s.lv + ' · reputation ' + s.rep + '</span><span>' + coUsd(s.cash) + '</span></div>'; }).join('') + '</section>' +
      (now.length || leg.length ? '<section class="panel">' + coHead('team', 'Your players', 'Every player you have coached: her rating when she came to you, when she left, and where she is now. The world goes on after they leave you.') +
        now.map(function (x) { return '<div class="corow"><b>' + esc(x.p.n) + '</b><span class="mini">with you since ' + x.y0 + ' · came at ' + Math.round(x.o0) + '</span><span>' + Math.round(x.p.o) + ' now</span></div>'; }).join('') +
        leg.slice(0, 24).map(function (e) { var N = coLegNow(c, e); return '<div class="corow coev past"><b>' + esc(e.n) + '</b><span class="mini">' + e.y0 + (e.y1 > e.y0 ? ' to ' + e.y1 : '') + ' · ' + Math.round(e.o0) + ' to ' + Math.round(e.o1) + (e.t ? ' · ' + e.t + ' title' + (e.t > 1 ? 's' : '') : '') + '</span><span>' + N.txt + (N.o != null ? ' · ' + Math.round(N.o) : '') + '</span></div>'; }).join('') + '</section>' : '');
  }
  function coOfficeHtml(c) {
    var co = c.coach;
    return coCareerHtml(c) + coBuyHtml(c) + coSheetHtml(c) + coGoalsHtml(c) + coLadderHtml(c) + coLegacyHtml(c) + coHistHtml(co) +
      '<section class="panel">' + coHead('gear', 'This save', 'Start over erases this coach and their world. Lily\'s career is not touched.') + '<div class="seg cochips"><button type="button" class="btn ghost" data-co="erase">' + (Date.now() - coEraseAt < 4000 ? 'Press again to erase this coach' : 'Start over') + '</button></div></section>';
  }
