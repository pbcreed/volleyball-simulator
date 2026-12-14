  /* ---------- Coach Mode's panels (docs/coach-mode.md). Draw from c.coach and the world of the coach's career (C.co, src/36c); change them only through src/36a. ---------- */
  var coDivSel = '';
  function coTypeL(p) { return (CM_ARCH[WD_ARCH[p.a]] || CM_ARCH.allround).l; }
  function coOddsTxt(o) { return o >= 1 ? 'She will say yes' : 'About ' + Math.max(1, Math.round(o * 10)) + ' in 10 say yes'; }
  function coCard(W, p) {
    return '<div class="pcard">' + sprC(cmWdLook(p), tok('--up'), 'idle', 'big', 1, 1) + '<div class="pinfo"><div class="dname">' + esc(p.n) + '</div><div class="mini">Age ' + (W.y - p.by) + ' · ' + coTypeL(p) + '</div><div class="ovrbig px">' + Math.round(cmOvr(p.s)) + '<small>OVR</small></div></div></div>' +
      '<div class="sk7">' + SK.map(function (k) { return '<span class="tt" tabindex="0"' + tipA(SKL[k], 'Now ' + p.s[k] + '. Her ceiling is about ' + p.cp[k] + '.') + '>' + SKL[k].slice(0, 3) + '<b>' + p.s[k] + '</b></span>'; }).join('') + '</div>';
  }
  // one player's state under her card: energy, an injury, what last week did
  function coStateHtml(V, pr, i) {
    var st = V.st[i], lw = pr.lw, e = Math.round(st.e);
    var last = !lw ? '' : lw.hurt[i] ? 'Hurt in training: out ' + lw.hurt[i] + ' wk' + (lw.hurt[i] > 1 ? 's' : '') : lw.ev ? 'Played an event' : lw.ups[i].length ? '+' + lw.ups[i].join(', +') : st.inj ? 'Resting' : 'Trained';
    return '<div class="coSt"><span class="tt" tabindex="0"' + tipA('Energy', 'Training spends it, rest and recovery hours refill it. Under 25 she learns less and gets hurt about three times as often.') + '>Energy <b>' + e + '</b></span><span class="cobar"><i style="width:' + e + '%"></i></span>' +
      (st.inj ? '<span class="coinj">Out ' + st.inj + ' wk' + (st.inj > 1 ? 's' : '') + '</span>' : '') + '<span class="mini">' + esc(last) + '</span></div>';
  }
  // the pair's training week: presets and half-hour steps, with the same hours Lily plans
  function coPlanHtml(c, pr) {
    var V = coPlanView(c, pr), t = V.tr, L = trLoad(t), ps = coPlayers(c, pr);
    var R = trCalc(ps[0], t, { B: V.B, age: coAge(c, ps[0]), energy: V.st[0].e, base: 20 });
    var row = function (k, nm, tip) { return '<div class="cohr"><span class="tt" tabindex="0"' + tipA(nm, tip) + '>' + nm + '</span><button type="button" class="btn ghost" data-co="hr" data-k="' + k + '" data-d="-0.5" aria-label="Less ' + nm + '"' + ((t[k] || 0) <= 0 ? ' disabled' : '') + '>-</button><b>' + (t[k] || 0) + '</b><button type="button" class="btn ghost" data-co="hr" data-k="' + k + '" data-d="0.5" aria-label="More ' + nm + '">+</button></div>'; };
    return '<section class="panel"><div class="ptitle px">' + icon('train', 12) + ' <span class="tt" tabindex="0"' + tipA('Training week', 'One plan for the pair: they train together. Each week it turns into skill, body and energy by the same rules as Lily\'s training, at each player\'s own age. No training in a week they play an event.') + '>TRAINING WEEK</span></div>' +
      '<div class="plan"><div><span class="mini">Hours</span><b' + (L > V.B ? ' class="warn"' : '') + '>' + L + ' / ' + V.B + '</b></div><div><span class="mini tt" tabindex="0"' + tipA('Injury risk', 'The chance each player gets hurt this week on this plan. Hours past the weekly budget, jump work and low energy raise it; recovery hours lower it.') + '>Injury risk</span><b>' + (R.risk * 100).toFixed(1) + '%</b></div><div><span class="mini">Energy</span><b>' + (R.dE >= 0 ? '+' : '') + Math.round(R.dE) + ' / wk</b></div></div>' +
      '<div class="seg cochips">' + CO_PRE.map(function (x) { return '<button type="button" class="btn' + (V.pk === x[0] ? '' : ' ghost') + '" data-co="pre" data-v="' + x[0] + '" aria-pressed="' + (V.pk === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="cohrs">' + TRS.map(function (k) { return row(k, SKL[k], 'Hours a week on ' + SKL[k].toLowerCase() + '. The first hours in a skill count most.'); }).join('') + TRB.map(function (k) { return row(k, TRL[k], TRD[k]); }).join('') + '</div></section>';
  }
  // the pair's own matches, played by the match engine, newest first
  function coMatchesHtml(pr, n) {
    var L = (pr.ms || []).slice().reverse().slice(0, n || 6);
    return L.map(function (m) { var win = m.res === 'W';
      return '<div class="corow comatch tt" tabindex="0"' + tipA(m.ev, (CO_RDL[m.f] || m.f) + ' · week ' + (m.w % 52) + ' of ' + Math.floor(m.w / 52) + '. Their rating that week ' + Math.round(m.m) + ', the other team ' + Math.round(m.o) + '.' + ((m.ups[0] || []).concat(m.ups[1] || []).length ? ' Went up: ' + (m.ups[0] || []).concat(m.ups[1] || []).join(', ') + '.' : '')) + '><b class="' + (win ? 'cow' : 'col') + '">' + (win ? 'W' : 'L') + '</b><span>' + esc(m.sets) + '</span><span class="mini">' + esc(m.opp) + ' · ' + (CO_RDL[m.f] || m.f) + '</span></div>'; }).join('');
  }
  // results the two hold together, newest first, and where each stands in her age group
  function coResultsHtml(c, pr) {
    var W = c.world, ps = coPlayers(c, pr), wk = wdWk(c.year, c.week), mine = {}, L = [];
    (ps[0].res || []).forEach(function (x) { mine[x] = 1; }); (ps[1].res || []).forEach(function (x) { if (mine[x]) L.push(wdDec(x)); });
    L.sort(function (a, b) { return b.wk - a.wk; });
    var T = wdTable(W, wdLvl(ps[0], W.y), W.y, wk), rk = function (p) { for (var i = 0; i < T.length; i++) if (T[i].ids[0] === p.i) return (T[i].rk || i + 1); return T.length; };
    var rows = L.slice(0, 6).map(function (r) { return '<div class="corow"><b>' + (CO_TIERL[r.tier] || r.tier) + '</b><span class="mini">' + Math.floor(r.wk / 52) + ' · week ' + (r.wk % 52) + '</span><span>' + (FINL[r.fin] || r.fin) + '</span></div>'; }).join('');
    return '<section class="panel"><div class="ptitle px">' + icon('trophy', 12) + ' <span class="tt" tabindex="0"' + tipA('Results', 'Their age group\'s events. Their own matches are played out point by point by the match engine, and each one teaches them something: more against a stronger team. Rankings count each junior\'s best four results of the last year.') + '>RESULTS</span></div>' +
      '<div class="plan">' + ps.map(function (p) { return '<div><span class="mini">' + esc(p.n.split(' ')[0]) + '</span><b>' + wdDiv(W.y - p.by) + ' #' + rk(p) + '</b></div>'; }).join('') + '<div><span class="mini">Matches</span><b>' + (pr.w || 0) + '-' + (pr.l || 0) + '</b></div></div>' +
      coMatchesHtml(pr) + (rows ? '<div class="mini cosub">Finishes</div>' + rows : '<div class="mini">No events together yet.</div>') + '</section>';
  }
  // match day: the pair's next match waits for you (only with "Stop for their matches" on)
  function coDayHtml(c, w) {
    var S = w.S, d = S.m - S.o, odds = wdWin(S.m, S.o);
    return '<section class="panel coday"><div class="ptitle px">' + icon('flag', 12) + ' <span class="tt" tabindex="0"' + tipA('Match day', 'Your pair\'s next match. Watch it on the court or skip it: either way it is the same match, point for point. Skip the day plays every match they have left in this event. The clock waits until their day is done.') + '>MATCH DAY</span></div>' +
      '<div class="corow"><b>' + esc(w.ev) + '</b><span class="mini">' + (CO_RDL[w.fin] || w.fin) + (w.n ? ' · match ' + (w.n + 1) + ' today' : '') + '</span></div>' +
      '<div class="plan"><div><span class="mini">Against</span><b>' + esc(S.oN) + '</b></div><div><span class="mini tt" tabindex="0"' + tipA('Ratings', 'Your pair\'s rating against theirs. ' + (Math.abs(d) < 1.5 ? 'An even match.' : d > 0 ? 'Your pair is the stronger team.' : 'They are the stronger team.')) + '>Ratings</span><b>' + Math.round(S.m) + ' v ' + Math.round(S.o) + '</b></div><div><span class="mini tt" tabindex="0"' + tipA('Chance', 'What the ratings alone say. The match itself is played out point by point.') + '>Chance</span><b>' + Math.round(odds * 100) + '%</b></div></div>' +
      '<div class="seg cochips"><button type="button" class="btn" data-co="watch">Watch</button><button type="button" class="btn ghost" data-co="skip">Skip this match</button><button type="button" class="btn ghost" data-co="skipall">Skip the day</button></div></section>';
  }
  // watching: the match is already decided by its own dice, so this is the same match Skip would give
  function coWatch(c) {
    var w = coWaits(c); if (!w || coBusy) return;
    var S = w.S, M = coMatchSim(S);
    coBusy = true; renderCO();
    var plan = {}; Object.keys(S.plan).forEach(function (k) { plan[k] = S.plan[k]; });   // the talk changes this copy, never the match's recipe
      launchMatch({ slot: 'coArenaSlot', M: M, us: S.us, them: S.them, fmt: 2, len: S.len, plan: plan, crowd: 0.3, view: true, co: true, usLabel: S.us[0].name + ' + ' + S.us[1].name, themLabel: S.oN + ' (' + S.ev + ', ' + (CO_RDL[S.f] || S.f) + ')', evName: S.ev,
      onDone: function () { coBusy = false; coAnswer(C.co, M); save(); renderCO(); } });
  }
  function coHistHtml(co) {
    return co.hist.length ? '<section class="panel"><div class="ptitle px">' + icon('medal', 12) + ' FORMER PAIRS</div>' + co.hist.map(function (h) { return '<div class="corow"><b>' + esc(h.n) + '</b><span class="mini">' + h.y0 + (h.y1 > h.y0 ? ' to ' + h.y1 : '') + ' · ' + (h.why === 'grown' ? 'moved on from juniors' : 'went separate ways') + '</span></div>'; }).join('') + '</section>' : '';
  }
  /* ---- the tabs of the coach's screen (the shell around them is src/36c): Home, Squad, Train, Recruit, Calendar, Office ---- */
  function coHead(ic, t, tip) { return '<div class="ptitle px">' + icon(ic, 12) + ' <span class="tt" tabindex="0"' + tipA(t, tip) + '>' + t.toUpperCase() + '</span></div>'; }
  function coPair0(c) { var pr = c.coach.pairs[0], ps = pr && coPlayers(c, pr); return ps ? { pr: pr, ps: ps } : null; }
  function coGoBtn(v, lbl, ghost) { return '<button type="button" class="btn' + (ghost ? ' ghost' : '') + '" data-co="tab" data-v="' + v + '">' + lbl + '</button>'; }
  // the two calendar buttons: the same steps the clock takes
  function coStepBtns(c) {
    var w = coWaits(c), off = w || coBusy ? ' disabled' : '';
    return '<div class="seg cochips costep"><button type="button" class="btn ghost" data-co="day"' + off + tipA('Next day', 'One day on. The clock in the top bar takes the same steps by itself.') + '>Next day</button><button type="button" class="btn" data-co="week"' + off + tipA('Next week', 'To next Monday. Events are played on Saturday; when Sunday ends the week\'s results come in and the pair\'s training week is counted.') + '>Next week</button></div>' +
      (w ? '<div class="mini conote">Your pair plays: ' + esc(w.ev) + '. The calendar waits.</div>' : '');
  }
  function coNoPairHtml(c) {
    var co = c.coach, first = co.yes.length ? wdById(c.world, co.yes[0]) : null;
    return '<section class="panel">' + coHead('flag', 'No pair yet', 'A coach works with one pair of juniors. Ask two players from one age group, born the same year so they stay together as they grow up.') +
      '<div class="corow"><span class="mini">' + (first ? esc(first.n) + ' said yes and waits for a partner born in ' + first.by + '.' : 'Ask two players to start coaching.') + '</span>' + coGoBtn('recruit', 'Find a pair') + '</div></section>';
  }
  function coEvWhen(c, e) { var d = e.w - c.week; return e.done ? 'Played' : d < 0 ? 'Missed' : d === 0 ? 'This Saturday' : 'In ' + d + ' wk' + (d > 1 ? 's' : ''); }
  function coHomeHtml(c) {
    var P = coPair0(c), ph = LAY() === 'phone', ib = ph ? '<section class="panel inbox coib">' + inboxHtml(c, coBubble, 'co') + '</section>' : '';
    if (!P) return coNoPairHtml(c) + '<section class="panel">' + coHead('cal', 'Calendar', 'Days pass by the clock in the top bar, or by these buttons.') + coStepBtns(c) + '</section>' + ib + coHistHtml(c.coach);
    var pr = P.pr, ps = P.ps, W = c.world, w = coWaits(c), nx = coNextEv(c), V = coPlanView(c, pr), pre = CO_PRE.filter(function (x) { return x[0] === V.pk; })[0];
    var head = w ? 'MATCH DAY' : nx && !nx.inW ? 'EVENT WEEK' : 'TRAINING WEEK', sub = nx ? esc(nx.name) + (nx.inW ? ' in ' + nx.inW + ' wk' + (nx.inW > 1 ? 's' : '') : ' this Saturday') : 'No events left this season';
    var last = (pr.ms || []).length ? coMatchesHtml(pr, 3) : '<div class="mini">No matches yet. Their first event is on the Calendar.</div>';
    return (w ? coDayHtml(c, w) : '') +
      hubStage('coHero', 'Your pair passing a ball on the beach', esc(coFirst(ps[0]) + ' + ' + coFirst(ps[1])) + ' · ' + wdDiv(W.y - ps[0].by), head, sub, '') +
      '<section class="panel">' + coHead('train', 'This week', 'What your pair is doing this week. Change the plan on Train. No training in a week they play an event.') +
      '<div class="plan"><div><span class="mini">Plan</span><b>' + (pre ? pre[1] : 'Your own') + '</b></div><div><span class="mini">Hours</span><b>' + trLoad(V.tr) + ' / ' + V.B + '</b></div><div><span class="mini">Matches</span><b>' + (pr.w || 0) + '-' + (pr.l || 0) + '</b></div></div>' +
      coStepBtns(c) + '<div class="seg cochips">' + coGoBtn('train', 'Change the plan', 1) + coGoBtn('squad', 'See the pair', 1) + '</div></section>' +
      '<section class="panel">' + coHead('trophy', 'Latest matches', 'Their own matches, played out point by point by the match engine. All of them are on Squad.') + last + '</section>' + ib;
  }
  function coSquadHtml(c) {
    var P = coPair0(c), co = c.coach; if (!P) return coNoPairHtml(c) + coHistHtml(co);
    var W = c.world, V = coPlanView(c, P.pr);
    return '<section class="panel">' + coHead('team', 'Your pair', 'Coach ' + co.n + '\'s pair since ' + P.pr.y0 + ', playing ' + wdDiv(W.y - P.ps[0].by) + '.') + '<div class="copair">' + P.ps.map(function (p, i) { return '<div class="coP">' + coCard(W, p) + coStateHtml(V, P.pr, i) + '</div>'; }).join('') + '</div></section>' + coResultsHtml(c, P.pr) + coHistHtml(co);
  }
  function coTrainHtml(c) { var P = coPair0(c); return P ? coPlanHtml(c, P.pr) : coNoPairHtml(c); }
  function coRecruitHtml(c) {
    var W = c.world, co = c.coach;
    if (co.pairs.length) return '<section class="panel">' + coHead('flag', 'Recruiting', 'A coach has one pair for now. When they move on from juniors or go separate ways, you ask a new pair here.') + '<div class="mini">Your pair is set. You can ask new players when this pair moves on.</div><div class="seg cochips">' + coGoBtn('squad', 'See the pair', 1) + '</div></section>';
    var divs = coDivs(null), first = co.yes.length ? wdById(W, co.yes[0]) : null;
    if (divs.indexOf(coDivSel) < 0) coDivSel = divs[0];
    var div = first ? wdDiv(W.y - first.by) : coDivSel, L = coPool(c, div);
    var chips = first ? '<div class="corow"><b>' + esc(first.n) + '</b><span class="mini">said yes · needs a partner born in ' + first.by + '</span></div>' :
      '<div class="seg cochips">' + divs.map(function (d) { return '<button type="button" class="btn' + (d === div ? '' : ' ghost') + '" data-co="div" data-v="' + d + '" aria-pressed="' + (d === div) + '">' + d + '</button>'; }).join('') + '</div>';
    var last = co.last && wdById(W, co.last.id), note = last && !co.last.yes ? '<div class="mini conote">' + esc(last.n) + ' said no this season.</div>' : '';
    var rows = L.map(function (p) {
      var asked = coAsked(c, p), o = coAskOdds(c, p);
      return '<div class="corow"><b>' + esc(p.n) + '</b><span class="mini">' + (W.y - p.by) + ' · ' + coTypeL(p) + ' · ' + Math.round(p.o) + ' OVR</span>' +
        '<button type="button" class="btn ghost" data-co="ask" data-id="' + p.i + '"' + (asked ? ' disabled' : '') + tipA('Ask ' + p.n, asked ? 'She said no. One answer a season.' : coOddsTxt(o) + ' to a coach with your reputation. One answer a season.') + '>' + (asked ? 'Said no' : 'Ask') + '</button></div>';
    }).join('');
    return '<section class="panel">' + coHead('flag', 'Find a pair', 'Ask two players from one age group, born the same year so they stay together as they grow up. The better the player, the harder she is to win over.') + chips + note + '<div class="colist">' + (rows || '<div class="mini">Nobody is free to ask here this season.</div>') + '</div></section>';
  }
  function coCalHtml(c) {
    var P = coPair0(c), divs = coDivs(null); if (divs.indexOf(coDivSel) < 0) coDivSel = divs[0];
    var lvl = P ? coLvl(c) : 'y' + coDivSel, L = coSeason(c, lvl), nxt = false;
    var pick = P ? '' : '<div class="seg cochips">' + divs.map(function (d) { return '<button type="button" class="btn' + (d === coDivSel ? '' : ' ghost') + '" data-co="div" data-v="' + d + '" aria-pressed="' + (d === coDivSel) + '">' + d + '</button>'; }).join('') + '</div>';
    var rows = L.map(function (e) {
      var up = !e.done && e.w >= c.week && !nxt; if (up) nxt = true;
      return '<div class="corow coev' + (e.done || e.w < c.week ? ' past' : '') + (up ? ' next' : '') + '"><b>' + esc(e.name) + '</b><span class="mini">' + (CO_TIERL[e.tier] || e.tier) + ' · week ' + e.w + ' · ' + cmMon(e.w) + '</span><span>' + coEvWhen(c, e) + '</span></div>';
    }).join('');
    return '<section class="panel">' + coHead('cal', 'Season ' + c.year, 'The ' + (P ? 'events of your pair\'s age group' : coDivSel + ' events') + ' this season. Events are played on Saturday. A pair is entered by the world\'s own rule: fields are drawn from teams near the event\'s level, so they do not play every one.') +
      '<div class="corow"><b>' + CO_DAYS[cmDay(c)] + '</b><span class="mini">week ' + c.week + ' of 52 · ' + cmMon(c.week) + ' ' + c.year + '</span></div>' + coStepBtns(c) +
      '<div class="seg cochips"><button type="button" class="btn' + (c.coach.stop ? '' : ' ghost') + '" data-co="stop" role="switch" aria-checked="' + !!c.coach.stop + '"' + tipA('Stop for their matches', 'When on, the calendar waits on Saturday at each of your pair\'s matches so you can watch it or skip it. When off, their matches are played at the end of the week and you read the scores in the inbox.') + '>Stop for their matches: ' + (c.coach.stop ? 'On' : 'Off') + '</button></div></section>' +
      '<section class="panel">' + coHead('trophy', 'Events', 'This season\'s events, first to last.') + pick + '<div class="colist">' + (rows || '<div class="mini">No events for this age group.</div>') + '</div></section>';
  }
  function coOfficeHtml(c) {
    var co = c.coach, n = co.hist.length + co.pairs.length, P = coPair0(c);
    return '<section class="panel">' + coHead('medal', 'Coach ' + co.n, 'Your coaching career. It has its own world of players and its own save, apart from Lily\'s career.') +
      '<div class="plan"><div><span class="mini">Job</span><b>Private coach</b></div><div><span class="mini">Coaching since</span><b>' + co.y0 + '</b></div><div><span class="mini">Pairs coached</span><b>' + n + '</b></div></div>' +
      (P ? '<div class="corow"><b>' + esc(P.ps[0].n + ' / ' + P.ps[1].n) + '</b><span class="mini">since ' + P.pr.y0 + ' · ' + (P.pr.w || 0) + '-' + (P.pr.l || 0) + '</span></div>' : '') + '</section>' + coHistHtml(co) +
      '<section class="panel">' + coHead('gear', 'This save', 'Start over erases this coach and their world. Lily\'s career is not touched.') + '<div class="seg cochips"><button type="button" class="btn ghost" data-co="erase">' + (Date.now() - coEraseAt < 4000 ? 'Press again to erase this coach' : 'Start over') + '</button></div></section>';
  }
  // who "sent" a line in the coach's inbox
  function coWho(t) {
    if (/^Training/.test(t)) return ['Training', '#2E9E5B'];
    if (/^(Won|Lost) /.test(t)) return ['Scoreboard', '#1F8FC4'];
    if (/ said (yes|no)/.test(t)) return ['Recruiting', '#7A7F99'];
    if (/are your pair|moved on from juniors|separate ways/.test(t)) return ['Your pair', '#1E9E95'];
    if (/^Welcome/.test(t)) return ['Club office', '#C9921C'];
    if (/: [A-Z0-9]/.test(t)) return ['Tournament desk', '#1F8FC4'];
    return ['News', '#5C6485'];
  }
  function coBubble(n) { var w = coWho(n.t); return '<div class="msg' + (n.big ? ' big' : '') + '"><span class="mav px" aria-hidden="true" style="background:' + w[1] + '">' + esc(w[0].charAt(0)) + '</span><div class="mbody"><div class="mwho"><b>' + esc(w[0]) + '</b><span>' + cmMon(n.w) + ' ' + n.y + '</span></div><div>' + esc(n.t) + '</div></div></div>'; }
  // ---- the coach's voice (Stage 4b): a talk in the real windows of a watched match ----
  // Windows (docs/coach-mode.md section 4): the pair's time-out (yours by the Timeout button, or the one the pair calls
  // itself) and the break between sets. A talk changes the plan from the next rally on, and the rest of the match is
  // played again from there on dice from the match's own seed (matchResim, src/30c). No talk, no change: the match
  // stays the one Skip gives.
  var CO_TALK = [
    ['serve', 'Serve', 'How hard the pair serves from here on.', [['tough', 'Tough', 'More aces and harder passes for them, and more serves missed.'], ['weak', 'Normal', 'The usual serve at the usual target.'], ['safe', 'Safe', 'Fewer serves missed, and an easier pass for them.']]],
    ['off', 'Attack', 'What the hitter looks for.', [['power', 'Power', 'More hard swings: more kills, more errors and more balls into the block.'], ['balanced', 'Mix', 'Swings and shots as the set allows.'], ['place', 'Placement', 'More shots to open sand: fewer errors, fewer clean kills.']]],
    ['opt', 'On two', 'How often the setter attacks the second ball instead of setting.', [['never', 'Never', 'Always set the hitter.'], ['sometimes', 'Sometimes', 'Only when the pass invites it.'], ['often', 'Often', 'Look for it on every good pass.']]]
  ];
  var coTK = null;   // the open talk: { kind: 'call' | 'to' | 'set', k: rally, was: paused before, pick: {} }
  function coTalkVal(key, v) { return key === 'serve' && v !== 'tough' && v !== 'safe' ? 'weak' : key === 'opt' ? v || 'sometimes' : v || 'balanced'; }
  function coTalkDue(r) {
    var k = play.ri; if (!k || play.coAt === k) return false;
    var kind = r.set !== play.lastSet ? 'set' : r.to === 0 && !r.toShown ? 'to' : '';
    if (!kind) return false;
    play.coAt = k; if (kind === 'to' && play.coCalled) { play.coCalled = 0; return false; }   // the talk was given when you called it
    coTalk(kind); return true;
  }
  function coTalk(kind) {
    var P = current.plan, pick = {}; CO_TALK.forEach(function (R) { pick[R[0]] = coTalkVal(R[0], P[R[0]]); });
    coTK = { kind: kind, k: play.ri, was: paused, pick: pick }; setPause(true); coTalkDraw(true);
  }
  function coTalkDraw(anim) {
    var T = coTK, el = $('coTalk'); if (!el) { el = document.createElement('div'); el.id = 'coTalk'; $('arena').appendChild(el); }   // inside the arena: Stadium view may be full screen, and only what is inside it shows
    if (!T) { el.hidden = true; el.innerHTML = ''; return; }
    var r = play.M.rallies[T.k - 1], sc = T.kind === 'set' ? play.M.sets.slice(0, r.set + 1).map(function (s) { return s[0] + '-' + s[1]; }).join(', ') : r.score[0] + ' - ' + r.score[1];
    var ttl = T.kind === 'set' ? 'BETWEEN SETS' : T.kind === 'to' ? 'THEIR TIME-OUT' : 'CALL A TIME-OUT';
    var tip = T.kind === 'set' ? 'A coach may talk to the pair between sets. What you change here holds from the first serve of the next set.' : T.kind === 'to' ? 'Your pair called its time-out to stop a run. A coach may talk to them now. What you change holds from the next serve.' : 'One time-out a set. It breaks the other team\'s run, and what you tell the pair holds from the next serve.';
    el.hidden = false;
    el.innerHTML = '<div class="sheetbg' + (anim ? ' anim' : '') + '"></div><div class="sheet cotalk' + (anim ? ' anim' : '') + '" role="dialog" aria-modal="true" aria-label="Coach\'s talk"><div class="sheeth"><span class="px tt" tabindex="0"' + tipA('Coach\'s talk', tip + ' Change nothing and the match plays on as it would have.') + '>' + ttl + ' · ' + esc(sc) + '</span><button type="button" class="btn ghost" data-ct="no">' + (T.kind === 'call' ? 'Cancel' : 'No change') + '</button></div><div class="cotalkb">' +
      CO_TALK.map(function (R) {
        return '<div class="corow"><span class="mini tt" tabindex="0"' + tipA(R[1], R[2] + ' ' + R[3].map(function (o) { return o[1] + ': ' + o[2]; }).join(' ')) + '>' + R[1] + '</span><div class="seg cochips">' + R[3].map(function (o) { return '<button type="button" class="btn ghost" data-ct="' + R[0] + ':' + o[0] + '" aria-pressed="' + (T.pick[R[0]] === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div></div>';
      }).join('') +
      '<div class="seg cochips"><button type="button" class="btn" data-ct="go">' + (T.kind === 'call' ? 'Call the time-out' : 'Send them out') + '</button></div></div></div>';
  }
  // what the talk changed, in the engine's own plan words; a serve left on Normal keeps the plan's own target mode
  function coTalkDiff(T, P) { return CO_TALK.filter(function (R) { return coTalkVal(R[0], P[R[0]]) !== T.pick[R[0]]; }); }
  function coTalkEnd(go) {
    var T = coTK; if (!T) return; coTK = null; coTalkDraw();
    if (go && play && !play.done && current && current.co) {
      var P = current.plan, ch = coTalkDiff(T, P);
      ch.forEach(function (R) { P[R[0]] = T.pick[R[0]]; });
      if (ch.length) addFeed('<div class="setline">Coach: ' + esc(ch.map(function (R) { return R[1].toLowerCase() + ' ' + R[3].filter(function (o) { return o[0] === T.pick[R[0]]; })[0][1].toLowerCase(); }).join(', ')) + '</div>');
      if (T.kind === 'call') { play.coCalled = 1; play.toReq = true; if (!play.segs) { play.toReq = false; liveTimeout(); } updTO(); }
      else if (ch.length) liveResim(T.k, T.kind === 'to' ? 'timeout' : 'talk');
    }
    setPause(T.was);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-ct]') : null;
    if (!b) { if (coTK && (e.target.id === 'skip' || e.target.id === 'cmDone')) coTalkEnd(false); return; }
    if (!coTK) return;
    var v = b.getAttribute('data-ct');
    if (v === 'no') coTalkEnd(false); else if (v === 'go') coTalkEnd(true);
    else { v = v.split(':'); coTK.pick[v[0]] = v[1]; coTalkDraw(); }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-co]'); if (!b || b.disabled || tab !== 'co') return;
    var a = b.dataset.co, c = C.co;
    if (a === 'new' || a === 'day' || a === 'week' || a === 'erase' || a === 'tab' || a === 'cont' || a === 'clkgo' || a === 'clksp') { coModeAct(a, b); return; }
    if (!c) return;
    if (a === 'div') { coDivSel = b.dataset.v; renderCO(); return; }
    if (a === 'pre' && coHas(c) && c.coach.pairs[0]) { coPreset(c, c.coach.pairs[0], b.dataset.v); sfx('blip', 0.6); }
    else if (a === 'hr' && coHas(c) && c.coach.pairs[0]) { coHours(c, c.coach.pairs[0], b.dataset.k, +b.dataset.d); }
    else if (a === 'watch') { coWatch(c); return; }
    else if (a === 'skip' && coWaits(c)) { coAnswer(c, null); sfx('blip', 0.7); }
    else if (a === 'skipall' && coWaits(c)) { coSkipAll(c); sfx('blip', 0.7); }
    else if (a === 'stop' && coHas(c)) { if (c.coach.stop) { if (coMd(c) && !coMd(c).done) coSkipAll(c); delete c.coach.stop; } else c.coach.stop = 1; sfx('blip', 0.6); }
    else if (a === 'ask') { var y = coAsk(c, +b.dataset.id); if (y == null) return; if (c.coach.pairs.length) coTab = 'home'; sfx('blip', y ? 1 : 0.5); }
    else return;
    save(); renderCO();
  });
