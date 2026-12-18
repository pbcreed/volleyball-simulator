  /* ---------- Coach Mode: the season plan, the agreed goal and the Spend panel (Eli's picks 2B, 4C, 5C, Dec 17) ----------
     Screens only; the rules are src/36f (entries), src/36d (goals) and src/36l (spending). */
  // ---- the season plan (4C): every pair's entries for the season on one grid, one row an event week, one column a pair
  var CO_TIERS = { local: 'Local', regional: 'Regional', nationals: 'Nationals', conference: 'Conference', ncaa: 'National' };
  function coPlanPairs(c) { return coJob(c) === 'pro' ? [] : c.coach.pairs.filter(function (pr) { return coPlayers(c, pr); }); }
  function coPlanEvs(c, pr) { return coSeason(c, coLvl(c, pr)).filter(function (e) { return e.tier !== 'dual'; }); }
  function coPlanEnt(e) { return !(e.tier === 'nationals' || e.tier === 'ncaa' || WD_TOUR[e.tier]); }   // can be entered (a place at nationals is earned)
  // what a press on a cell does next: Draw, then Enter, then Sit out, then Draw again
  function coPlanNext(e, v) { return v === 0 ? (coPlanEnt(e) ? 1 : -1) : v === 1 ? -1 : 0; }
  // every open Local and Regional event of a pair entered, or every choice of the pair cleared
  function coPlanAll(c, pr, v) {
    var n = 0; coPlanEvs(c, pr).forEach(function (e) { if (coEntOpen(c, e) && (v === 0 || coPlanEnt(e)) && coEntOf(pr, e.key) !== v && coEntSet(c, pr, e, v)) n++; });
    return n;
  }
  function coSeasonPlanHtml(c) {
    var L = coPlanPairs(c); if (!L.length) return '';
    var held = coDayHeld(c), wks = {};
    L.forEach(function (pr) { coPlanEvs(c, pr).forEach(function (e) { wks[e.w] = 1; }); });
    var W = Object.keys(wks).map(Number).sort(function (a, b) { return a - b; }); if (!W.length) return '';
    var cell = function (pr, w) {
      var e = coPlanEvs(c, pr).filter(function (x) { return x.w === w; })[0]; if (!e) return '<td class="coplx"></td>';
      var v = coEntOf(pr, e.key), lbl = v > 0 ? 'Enter' : v < 0 ? 'Sit out' : 'Draw', T = CO_TIERS[e.tier] || CO_TIERL[e.tier] || e.tier;
      if (e.done || !coEntOpen(c, e)) return '<td class="copld"><small>' + T + '</small>' + (e.res ? esc(String(e.res).replace(/<[^>]*>/g, '')) : e.done ? 'Played' : lbl) + '</td>';
      var nx = coPlanNext(e, v), nl = nx > 0 ? 'Enter' : nx < 0 ? 'Sit out' : 'Draw';
      return '<td><button type="button" class="btn copl' + (v > 0 ? ' on' : v < 0 ? ' out' : ' ghost') + '" data-co="plan" data-p="' + coPrKey(pr) + '" data-k="' + e.key + '"' + (held ? ' disabled' : '') + tipA(esc(e.name), coPairName(c, pr) + ': ' + lbl + '. Press for ' + nl + '.' + (coPlanEnt(e) ? ' Enter: they play it for certain' + (CO_CAR.trv[e.tier] && !coPaid(c) ? ' (your trip ' + coUsd(CO_CAR.trv[e.tier]) + ')' : '') + '. Draw: the field\'s own draw decides. Sit out: they train at home.' : ' A place here is earned: Draw or Sit out.')) + '><small>' + T + '</small>' + lbl + '</button></td>';
    };
    return '<section class="panel" id="coPlan">' + coHead('cal', 'Season plan', 'Every pair\'s events this season on one grid. Press a cell to go from Draw (the field\'s own draw decides) to Enter (they play it for certain) to Sit out (they train at home). A choice stays open until the event\'s Saturday.' + (held ? ' Locked while a match is waiting.' : '')) +
      '<div class="coplw"><table class="coplan"><thead><tr><th>Week</th>' + L.map(function (pr) { return '<th>' + esc(coPairName(c, pr)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      W.map(function (w) { return '<tr class="' + (w < c.week ? 'past' : w === c.week ? 'now' : '') + '"><th>' + w + ' <span class="mini">' + cmMon(w) + '</span></th>' + L.map(function (pr) { return cell(pr, w); }).join('') + '</tr>'; }).join('') +
      '<tr class="coplall"><th></th>' + L.map(function (pr) { return '<td><button type="button" class="btn ghost" data-co="planall" data-p="' + coPrKey(pr) + '" data-v="1"' + (held ? ' disabled' : '') + tipA('Enter all', 'Enter ' + coPairName(c, pr) + ' in every Local and Regional event still open this season.') + '>All in</button><button type="button" class="btn ghost" data-co="planall" data-p="' + coPrKey(pr) + '" data-v="0"' + (held ? ' disabled' : '') + tipA('Clear', 'Back to the draw for every event still open.') + '>Clear</button></td>'; }).join('') + '</tr>' +
      '</tbody></table></div></section>';
  }
  // the watch list's nudges: a season with no plan yet, a goal not yet agreed
  function coPlanNudge(c) {
    var L = coPlanPairs(c), np = 0, ng = 0;
    L.forEach(function (pr) { var open = coPlanEvs(c, pr).filter(function (e) { return coEntOpen(c, e) && coPlanEnt(e); }); if (open.length >= 2 && !pr.ent) np++; if (coGoalCan(c, pr) && !pr.goal.ok) ng++; });
    return (np ? wlItem('Plan the season', np + ' pair' + (np > 1 ? 's' : '') + ' on the draw', 'data-co', 'cal', 'warn') : '') + (ng ? wlItem('Agree the goals', ng + ' pair' + (ng > 1 ? 's' : '') + ' to agree', 'data-co', 'office', 'warn') : '');
  }
  // ---- the goal agreed with the family (5C): two buttons under the goal while it is open
  function coGoalPickHtml(c, pr) {
    var g = pr.goal; if (!g || !g.b || g.y !== c.year || coIsCol(c)) return '';
    if (!coGoalCan(c, pr)) return '';
    var O = coGoalOpts(c, pr, g.b), pro = coJob(c) === 'pro';
    var b = function (k, lbl) { var on = g.k === k; return '<button type="button" class="btn' + (on ? '' : ' ghost') + '" data-co="goalpick" data-p="' + coPrKey(pr) + '" data-v="' + k + '" aria-pressed="' + on + '"' + tipA(lbl + ': ' + coGoalL(O[k]), (k === 's' ? 'A step under where the pair stands' : 'A step over where the pair stands') + '. Met: +' + CO_CAR.goalRep[k] + ' reputation. Missed: ' + CO_CAR.repMiss + ', and two misses in a row lose the pair. ' + (pro ? 'You and the pair' : 'You and the families') + ' can change it until their first event of the season.') + '>' + lbl + ': ' + coGoalL(O[k]).replace(/^(an?|the) /, '') + '</button>'; };
    return '<div class="seg cochips cogpick" role="group" aria-label="Agree the goal">' + b('s', 'Safer') + b('h', 'Harder') + '</div>';
  }
  // ---- Spend (2B), on Office
  function coBuyHtml(c) {
    var co = c.coach, held = coDayHeld(c), L = c.coach.pairs.filter(function (pr) { return coPlayers(c, pr); }), rec = !(coJob(c) === 'pro' || coJob(c) === 'colA');
    var sw = function (k, nm, what, tip) {
      var on = coBuyOn(c, k), cost = coBuyP(c, k === 'v' ? 'video' : 'court');
      return '<button type="button" class="btn' + (on ? '' : ' ghost') + '" data-co="sub" data-k="' + k + '" data-v="' + (on ? 0 : 1) + '" role="switch" aria-checked="' + on + '"' + (held || (!on && coCash(c) < cost) ? ' disabled' : '') + tipA(nm, what + ' ' + coUsd(cost) + ' a week, paid at the week\'s end. ' + tip) + '>' + nm + ': ' + (on ? 'On' : 'Off') + ' <span class="mini">' + coUsd(cost) + '/wk</span></button>';
    };
    var camp = L.map(function (pr) {
      var why = coCampWhy(c, pr), wk = wdWk(c.year, c.week), on = pr.camp === wk;
      return '<div class="corow"><b>' + esc(coPairName(c, pr)) + '</b><span class="mini">' + (on ? 'At camp this week' : why && !/cash/.test(why) ? why : '') + '</span><button type="button" class="btn ghost" data-co="camp" data-p="' + coPrKey(pr) + '"' + (why ? ' disabled' : '') + tipA('Training camp', 'This week\'s training counts for more (about ' + Math.round((Math.exp(CO_BUY.camp.lift / FP_TAL.g) - 1) * 100) + '% more growth this week) and they enjoy it (+' + CO_BUY.camp.mo + ' morale). One camp a pair every ' + CO_BUY.camp.every + ' weeks. If they end up playing an event this week, it is called off and paid back.') + '>Camp ' + coUsd(coBuyP(c, 'camp')) + '</button></div>';
    }).join('');
    var trip = rec ? '<div class="corow"><span class="tt" tabindex="0"' + tipA('Scouting trip', CO_BUY.trip.ap + ' more pieces of scouting time this week, to watch players and make pitches on Recruit.') + '>Scouting trip</span><span class="mini">' + (coTripWhy(c) === 'You are on one this week.' ? 'On one this week' : '') + '</span><button type="button" class="btn ghost" data-co="trip"' + (coTripWhy(c) ? ' disabled' : '') + '>Go ' + coUsd(coBuyP(c, 'trip')) + '</button></div>' : '';
    return '<section class="panel" id="coBuy">' + coHead('gear', 'Spend', 'What your money can buy' + (coPaid(c) ? ' (the program\'s budget runs through your books)' : '') + '. Every price is higher in a bigger job. A home visit to a recruit is on her page.') +
      '<div class="seg cochips">' + sw('v', 'Video analysis', 'Every session filmed and reviewed with your players: a little more growth from every training week (about +' + CO_BUY.video.lift + ' on where each player settles).', 'It stops by itself if you cannot pay.') +
      sw('ct', 'Better courts', 'Deeper, softer sand and your own court time.', 'Training injuries ' + Math.round((1 - CO_BUY.court.risk) * 100) + '% rarer and a training week costs ' + Math.round((1 - CO_BUY.court.tire) * 100) + '% less energy. It stops by itself if you cannot pay.') + '</div>' +
      (camp ? '<div class="mini cosub">Training camps</div>' + camp : '') + trip + '</section>';
  }
  // a prospect's page: the paid visit beside the free watch and pitch
  function coVisitBtn(c, p) {
    var why = coVisitWhy(c, p), sc = coScOf(c, p) || {}, col = coIsCol(c);
    return '<button type="button" class="btn ghost" data-co="visit" data-id="' + p.i + '"' + (why ? ' disabled' : '') + tipA(col ? 'Official visit' : 'Home visit', (col ? 'The school brings her to campus' : 'You visit her and her family') + ': +' + CO_BUY.visit.v + ' interest. ' + coUsd(coBuyP(c, 'visit')) + ', once a season, no scouting time.' + (why ? ' ' + why : '')) + '>' + (sc.v ? 'Visited' : (col ? 'Official visit ' : 'Visit ') + coUsd(coBuyP(c, 'visit'))) + '</button>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-co]'); if (!b || b.disabled || tab !== 'co') return;
    var a = b.dataset.co, c = C.co; if (!c || !coHas(c)) return;
    var pr = b.dataset.p ? coPrByKey(c, b.dataset.p) : null;
    if (a === 'plan' && pr) { var ev = coPlanEvs(c, pr).filter(function (x) { return x.key === b.dataset.k; })[0]; if (!ev || !coEntSet(c, pr, ev, coPlanNext(ev, coEntOf(pr, ev.key)))) return; sfx('blip', 0.6); }
    else if (a === 'planall' && pr) { if (!coPlanAll(c, pr, +b.dataset.v)) return; sfx('blip', 0.7); }
    else if (a === 'goalpick' && pr) { if (!coGoalPick(c, pr, b.dataset.v)) return; sfx('blip', 0.7); }
    else if (a === 'camp' && pr) { if (!coCamp(c, pr)) return; sfx('blip', 0.8); }
    else if (a === 'sub') { if (!coSubSet(c, b.dataset.k, b.dataset.v === '1')) return; sfx('blip', 0.6); }
    else if (a === 'trip') { if (!coTrip(c)) return; sfx('blip', 0.7); }
    else if (a === 'visit') { if (!coVisit(c, +b.dataset.id)) return; sfx('blip', 0.8); }
    else return;
    save(); renderCO();
    var k = b.dataset.k, nb = document.querySelector('#coScreen [data-co="' + a + '"]' + (b.dataset.p ? '[data-p="' + b.dataset.p + '"]' : '') + (k ? '[data-k="' + k + '"]' : '') + (a === 'goalpick' || a === 'planall' ? '[data-v="' + b.dataset.v + '"]' : ''));
    if (nb && !nb.disabled) nb.focus();
  });
