  /* ---------- Coach Mode's panels (docs/coach-mode.md). Draw from c.coach and the world of the coach's career (C.co, src/36c); change them only through src/36a. ---------- */
  var coDivSel = '', coSel = '';   // the age group on show, and the pair on show (its key): neither is saved
  function coTypeL(p) { return (CM_ARCH[WD_ARCH[p.a]] || CM_ARCH.allround).l; }
  function coCard(W, p) {
    return '<div class="pcard">' + sprC(cmWdLook(p), tok('--up'), 'idle', 'big', 1, 1) + '<div class="pinfo"><div class="dname">' + esc(p.n) + '</div><div class="mini">Age ' + (W.y - p.by) + ' · ' + coTypeL(p) + '</div><div>' + coPsBadge(psOf(W, p)) + '</div><div class="ovrbig px">' + Math.round(cmOvr(p.s)) + '<small>OVR</small></div></div></div>' +
      '<div class="sk7">' + SK.map(function (k) { return '<span class="tt" tabindex="0"' + tipA(SKL[k], 'Now ' + p.s[k] + '. Her ceiling is about ' + p.cp[k] + '.') + '>' + SKL[k].slice(0, 3) + '<b>' + p.s[k] + '</b></span>'; }).join('') + '</div>';
  }
  // one player's state under her card: energy, an injury, what last week did
  function coStateHtml(V, pr, i) {
    var st = V.st[i], lw = pr.lw, e = Math.round(st.e), mo = Math.round(coMo(st)), mm = coMoMental(st);
    var last = !lw ? '' : lw.hurt[i] ? 'Hurt in training: out ' + lw.hurt[i] + ' wk' + (lw.hurt[i] > 1 ? 's' : '') : lw.ev ? 'Played an event' : lw.ups[i].length ? '+' + lw.ups[i].join(', +') : st.inj ? 'Resting' : 'Trained';
    return '<div class="coSt"><span class="tt" tabindex="0"' + tipA('Energy', 'Training spends it, rest and recovery hours refill it. Under 25 she learns less and gets hurt about three times as often.') + '>Energy <b>' + e + '</b></span><span class="cobar"><i style="width:' + e + '%"></i></span>' +
      '<span class="tt" tabindex="0"' + tipA('Morale', 'Wins lift it and losses cost it, less for a composed player. A title lifts it more; an injury and tired weeks cost it. Each week it drifts back toward a resting level your Motivation sets. Now: Mental ' + (mm >= 0 ? '+' : '') + mm + ' in a match, and ' + coPts(1 + (coMo(st) - CO_MO.base) / CO_MO.xp) + ' on where training takes her.') + '>Morale <b>' + mo + '</b></span><span class="cobar mo"><i style="width:' + mo + '%"></i></span>' +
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
    var rk = function (p) { return coRankOf(c, p); }, col = ps[0].st !== 'y';
    var rows = L.slice(0, 6).map(function (r) { return '<div class="corow"><b>' + (CO_TIERL[r.tier] || r.tier) + '</b><span class="mini">' + Math.floor(r.wk / 52) + ' · week ' + (r.wk % 52) + '</span><span>' + (FINL[r.fin] || r.fin) + '</span></div>'; }).join('');
    return '<section class="panel"><div class="ptitle px">' + icon('trophy', 12) + ' <span class="tt" tabindex="0"' + tipA('Results', (col ? 'Their duals and the college events.' : 'Their age group\'s events.') + ' Their own matches are played out point by point by the match engine, and each one teaches them something: more against a stronger team. ' + (col ? 'The college ranking counts a pair\'s best eight results together; duals are not in it.' : 'Rankings count each junior\'s best four results of the last year.')) + '>RESULTS</span></div>' +
      '<div class="plan">' + ps.map(function (p) { return '<div><span class="mini">' + esc(p.n.split(' ')[0]) + '</span><b>' + coDivL(c, p) + ' #' + rk(p) + '</b></div>'; }).join('') + '<div><span class="mini">Matches</span><b>' + (pr.w || 0) + '-' + (pr.l || 0) + '</b></div></div>' +
      coMatchesHtml(pr) + (rows ? '<div class="mini cosub">Finishes</div>' + rows : '<div class="mini">No events together yet.</div>') + '</section>';
  }
  /* ---- overhaul Stage 4: the match day center (Eli 2026-12-14: "if I'm coaching multiple pairs I want to be able to watch
     all of their matches at once, or focus in on one"). Every match of the coach's pairs that can be played now is a court
     (coRound, src/36a). A court's match is simulated once on its own dice; the court only shows how far into it you are
     (coach.md.live). "Play the courts" moves every court one rally at a time, together. Watch brings one court into the
     full match view from the rally it has reached; while you watch, the other courts move one rally for each rally of
     yours, and you can step back to all courts or over to another at any time. You talk only to the court you watch.
     A match is the same match however it is shown: watched, in its box, skipped. LIVE is screen state, never saved. ---- */
  var LIVE = { on: false, acc: 0, M: {}, plan: {}, end: {}, foc: '', last: 0 }, CO_LIVE_MS = [1500, 700, 250];
  function coLiveM(c, w) { return LIVE.M[w.S.key] || (LIVE.M[w.S.key] = coCourtSim(c, w.S)); }
  function coRoundOf(c, key) { return coRound(c).filter(function (x) { return x.S.key === key; })[0] || null; }
  function coPairName(c, pr) { var ps = coPlayers(c, pr); return ps ? coFirst(ps[0]) + ' + ' + coFirst(ps[1]) : 'Pair'; }
  // what a court shows now: the score after the rallies shown, the sets finished, and whether it is over
  function coCourtNow(c, w) {
    var k = coCourtK(c, w.S.key), M = k ? coLiveM(c, w) : LIVE.M[w.S.key] || null, n = M ? M.rallies.length : 0, fin = !!M && k >= n, r = M && k ? M.rallies[Math.min(k, n) - 1] : null;
    var sets = M ? M.sets.map(function (x) { return x[0] + '-' + x[1]; }) : [];
    return { k: k, fin: fin, win: fin && M.res === 'W', sc: fin ? M.sets[M.sets.length - 1] : r ? r.score : [0, 0], set: fin ? sets.length : r ? r.set + 1 : 1, done: fin ? sets.slice(0, -1) : r ? sets.slice(0, r.set) : [] };
  }
  function coCourtHtml(c, w) {
    var S = w.S, N = coCourtNow(c, w), d = S.m - S.o, odds = wdWin(S.m, S.o), key = esc(S.key), off = coBusy ? ' disabled' : '';
    var state = N.fin ? (N.win ? 'WON' : 'LOST') : !N.k ? 'READY' : LIVE.on ? 'LIVE' : 'PAUSED';
    return '<div class="coct' + (N.fin ? N.win ? ' won' : ' lost' : N.k && LIVE.on ? ' live' : '') + '" data-ck="' + key + '"><div class="coctt"><span class="lbl px">' + state + '</span><span class="mini">' + esc(w.ev) + ' · ' + (CO_RDL[w.fin] || w.fin) + (w.n ? ' · match ' + (w.n + 1) + ' today' : '') + '</span></div>' +
      '<div class="cocts"><span class="lbn">' + esc(coPairName(c, w.pr)) + '</span><b class="px">' + N.sc[0] + ' - ' + N.sc[1] + '</b><span class="lbn">' + esc(w.pr2 ? coPairName(c, w.pr2) : S.oN) + '</span></div>' +
      '<div class="mini coctx">' + (N.k ? 'Set ' + N.set + (N.done.length ? ' · ' + N.done.join(', ') : '') : '<span class="tt" tabindex="0"' + tipA('Ratings', 'Your pair\'s rating against theirs. ' + (w.pr2 ? 'Both pairs are yours.' : Math.abs(d) < 1.5 ? 'An even match.' : d > 0 ? 'Your pair is the stronger team.' : 'They are the stronger team.') + ' The chance is what the ratings alone say: the match itself is played out point by point.') + '>Ratings ' + Math.round(S.m) + ' v ' + Math.round(S.o) + ' · chance ' + Math.round(odds * 100) + '%</span> ' + coReportHtml(c, S)) + '</div>' +
      (N.fin ? '' : '<div class="seg cochips"><button type="button" class="btn" data-co="watch" data-k="' + key + '"' + off + tipA('Watch', 'The full match on this court, from the rally it has reached. You can talk to this pair at its time-outs and between sets. The other courts play on, one rally for each of yours.') + '>Watch</button><button type="button" class="btn ghost" data-co="skip" data-k="' + key + '"' + off + tipA('Skip this match', 'Play the rest of this match at once. It is the same match either way.') + '>Skip this match</button></div>') + '</div>';
  }
  function coCenterIn(c, R) {
    return '<div class="ptitle px">' + icon('flag', 12) + ' <span class="tt" tabindex="0"' + tipA('Match day', 'Every match your pairs can play now, one court each. Play the courts moves them all one rally at a time, together, at the clock\'s speed. Watch one on the court or skip it: either way it is the same match, point for point. A pair whose next opponent is still playing waits for that court. The calendar waits until their day is done.') + '>MATCH DAY</span></div>' +
      coDualBar(c) + '<div class="cocourts n' + Math.min(R.length, 3) + '">' + R.map(function (w) { return coCourtHtml(c, w); }).join('') + '</div>' +
      '<div class="seg cochips"><button type="button" class="btn' + (LIVE.on ? '' : ' ghost') + '" data-co="live" aria-pressed="' + LIVE.on + '"' + (coBusy ? ' disabled' : '') + tipA('Play the courts', 'Every court moves one rally at a time, together. Press again to pause them all. Speed 1 to 3 in the top bar sets the pace.') + '>' + (LIVE.on ? 'Pause the courts' : 'Play the courts') + '</button><button type="button" class="btn ghost" data-co="skipall"' + (coBusy ? ' disabled' : '') + tipA('Skip the day', 'Plays every match your pairs have left today at once.') + '>Skip the day</button></div>';
  }
  function coCenterHtml(c, R) { return '<section class="panel coday" id="coCenter">' + coCenterIn(c, R) + '</section>'; }
  // a tick changed only the courts: redraw them in place (a full redraw would swallow a press that is half way down)
  function coCenterDraw(c) {
    var el = $('coCenter'), R = coRound(c); if (!el || !R.length) { renderCO(); return; }
    var F = document.activeElement, fa = F && el.contains(F) ? [F.getAttribute('data-co'), F.getAttribute('data-k')] : null;
    el.innerHTML = coCenterIn(c, R);
    if (fa && fa[0]) { var nb = el.querySelector('[data-co="' + fa[0] + '"]' + (fa[1] ? '[data-k="' + fa[1] + '"]' : '')); if (nb && !nb.disabled) nb.focus(); }
  }
  // every court but `skip` plays d rallies on; a court that has shown its last rally for a moment is counted (true: one was)
  function coLiveStep(c, d, skip) {
    var any = false;
    coRound(c).map(function (w) { return w.S.key; }).forEach(function (key) {
      var w = coRoundOf(c, key); if (!w || key === skip) return;
      var M = coLiveM(c, w), k = coCourtK(c, key), n = M.rallies.length;
      if (k < n) { coCourtSet(c, key, Math.min(n, k + d)); return; }
      LIVE.end[key] = (LIVE.end[key] || 0) + d;
      if (LIVE.end[key] >= 3) { coLiveDrop(key); coAnswer(c, M, w); any = true; }
    });
    return any;
  }
  // skip the day from the screen: a court under way (and what the coach changed in it) finishes as the match it is
  function coSkipDay(c) { var n = 0, w; LIVE.on = false; while ((w = coWaits(c)) && n++ < 40) { var M = coLiveM(c, w); coLiveDrop(w.S.key); coAnswer(c, M, w); } }
  function coLiveDrop(key) { delete LIVE.M[key]; delete LIVE.plan[key]; delete LIVE.end[key]; }
  // from the clock's timer (src/36c), every 40 ms: the courts' own time
  function coLiveTick(c, dt) {
    if (!c || !coHas(c)) { LIVE.on = false; return; }
    if (coBusy) {   // a court is in focus: the others move one rally for each of its rallies
      if (!LIVE.foc || !play || play.M !== LIVE.M[LIVE.foc] || COK.down) return;   // (a press half way down: a redraw now would swallow it)
      var d = play.ri - LIVE.last; LIVE.last = play.ri;
      if (d > 0) { coCourtSet(c, LIVE.foc, play.ri); coLiveStep(c, d, LIVE.foc); coCourtsDraw(c); }
      return;
    }
    if (!LIVE.on) return;
    var R = coRound(c); if (!R.length) { LIVE.on = false; return; }
    if (tab !== 'co' || !$('menu').hidden || document.hidden || COK.down || DD || TIPS.sheet.length) return;
    LIVE.acc += dt; var per = CO_LIVE_MS[COK.sp - 1]; if (LIVE.acc < per) return;
    LIVE.acc = Math.min(LIVE.acc - per, per);
    if (coLiveStep(c, 1, '')) { if (!coRound(c).length) LIVE.on = false; save(); renderCO(); }
    else { LIVE.n = (LIVE.n || 0) + 1; if (LIVE.n % 5 === 0) save(true); if (coTab === 'home') coCenterDraw(c); }
  }
  // the coach changed something in the match he watches (liveResim, src/30c): kept with the match day
  function coLiveAct(k, why) { var c = C.co; if (c && coHas(c) && LIVE.foc) coCourtAct(c, LIVE.foc, k, why, current.plan); }
  // watching: the match is already decided by its own dice, so this is the same match Skip would give
  function coWatch(c, key) {
    var w = key ? coRoundOf(c, key) : coWaits(c); if (!w || coBusy) return;
    var S = w.S, M = coLiveM(c, w), k = coCourtK(c, S.key);
    coBusy = true; LIVE.foc = S.key; renderCO();
    var plan = LIVE.plan[S.key] || (LIVE.plan[S.key] = coCourtPlan(c, S));   // the talk changes this copy, never the match's recipe
    launchMatch({ slot: 'coArenaSlot', M: M, us: M.us, them: M.them, fmt: 2, len: S.len, plan: plan, crowd: 0.3, view: true, co: true, usLabel: M.us[0].name + ' + ' + M.us[1].name, themLabel: S.oN + ' (' + S.ev + ', ' + (CO_RDL[S.f] || S.f) + ')', evName: S.ev,
      onDone: function () { var c2 = C.co, key2 = S.key; coBusy = false; LIVE.foc = ''; coLiveDrop(key2); coCourtsDraw(c2); coAnswer(c2, M, { S: { key: key2 } }); save(); renderCO(); } });
    if (k > 0 && play && play.M === M) { mresSkipTo(k); if (play && !play.done) { play.lastSet = M.rallies[k - 1].set; play.coAt = k; } }   // in from the rally the court had reached
    LIVE.last = play && play.M === M ? play.ri : 0; coCourtsDraw(c);
  }
  // step away from the court in focus: its match stays where it is, to be played on with the others or watched again
  function coWatchLeave(c) {
    if (!coBusy || !LIVE.foc || !play || play.M !== LIVE.M[LIVE.foc] || play.done) return false;
    if (coTK) coTalkEnd(false);
    coCourtSet(c, LIVE.foc, play.ri);
    loopId++; ambStop(); play = null; arena.ball = null; $('arena').hidden = true;
    coBusy = false; LIVE.foc = ''; coCourtsDraw(c);
    return true;
  }
  // inside the arena while a court is in focus: the way back to all courts, and a line for each of the others
  function coCourtsDraw(c) {
    var el = $('coCourts'); if (!el) { el = document.createElement('div'); el.id = 'coCourts'; $('arena').insertBefore(el, $('arena').firstChild); }
    var on = !!(coBusy && LIVE.foc && c && coHas(c)); el.hidden = !on; if (!on) { el.innerHTML = ''; return; }
    var F = document.activeElement, fa = F && el.contains(F) ? [F.getAttribute('data-co'), F.getAttribute('data-k')] : null;
    el.innerHTML = '<button type="button" class="btn ghost" data-co="courts"' + tipA('All courts', 'Step back to the match day screen. This match stays where it is: play it on with the others, or watch it again.') + '>&#9666; All courts</button>' +
      coRound(c).filter(function (w) { return w.S.key !== LIVE.foc; }).map(function (w) { var N = coCourtNow(c, w);
        return '<button type="button" class="btn ghost coctl' + (N.fin ? N.win ? ' won' : ' lost' : '') + '" data-co="court" data-k="' + esc(w.S.key) + '"' + tipA('Watch this court', 'Leave this match where it is and watch ' + coPairName(c, w.pr) + ' instead, from the rally their court has reached.') + '><span>' + esc(coPairName(c, w.pr)) + '</span> <b>' + N.sc[0] + '-' + N.sc[1] + '</b> <span class="mini">' + (N.fin ? (N.win ? 'won' : 'lost') : 'set ' + N.set) + '</span></button>'; }).join('');
    if (fa && fa[0]) { var nb = el.querySelector('[data-co="' + fa[0] + '"]' + (fa[1] ? '[data-k="' + fa[1] + '"]' : '')); if (nb) nb.focus(); }
  }
  function coHistHtml(co) {
    return co.hist.length ? '<section class="panel"><div class="ptitle px">' + icon('medal', 12) + ' FORMER PAIRS</div>' + co.hist.map(function (h) { return '<div class="corow"><b>' + esc(h.n) + '</b><span class="mini">' + h.y0 + (h.y1 > h.y0 ? ' to ' + h.y1 : '') + ' · ' + (h.why === 'grown' ? 'moved on from juniors' : h.why === 'left' ? 'left for another coach' : h.why === 'job' ? 'you changed jobs' : h.why === 'grad' ? 'their last season together' : 'went separate ways') + '</span></div>'; }).join('') + '</section>' : '';
  }
  /* ---- overhaul Stage 2: who they are. Personality badges and the ring of types, the pair's chemistry, a page per
     player, the coach's own sheet and how a coach is made. Draws only; the rules are src/18a and src/36a. ---- */
  var coView = 0, coDraft = null;   // the open player page (her id) and a coach being made { n, bg, at, ls }: neither is saved
  function coAnd(L) { return L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0] || 'nobody'; }
  function coPct(m) { var d = Math.round((m - 1) * 100); return (d >= 0 ? '+' : '') + d + '%'; }
  // a multiplier as the rating points it is worth to a player (coLift)
  function coPts(m) { var d = Math.round(coLift(m) * 10) / 10; return (d >= 0 ? '+' : '') + d.toFixed(1) + ' rating point' + (Math.abs(d) === 1 ? '' : 's'); }
  function coBar(v, max, cls, mark) { return '<span class="cobar' + (cls ? ' ' + cls : '') + '"><i style="width:' + clamp(Math.round(v / max * 100), 0, 100) + '%"></i>' + (mark != null ? '<u style="left:' + clamp(Math.round(mark / max * 100), 0, 100) + '%"></u>' : '') + '</span>'; }
  function coPsTip(T) { return T.d + ' Clicks with ' + coAnd(psList(T.k, 1)) + '. Clashes with ' + coAnd(psList(T.k, -1)) + '.'; }
  // plain: without the tooltip, for inside a row that is itself a button
  function coPsBadge(T, plain) { return '<span class="cops' + (plain ? '"' : ' tt" tabindex="0"' + tipA(T.n, coPsTip(T))) + ' style="--pc:' + T.c + '">' + esc(T.n) + '</span>'; }
  var CO_FITC = { '1': 'cow', '0': '', '-1': 'col' };
  function coFitTip(v) {
    var F = PS_FIT[v];
    return v > 0 ? 'Neighbors on the ring of types. Their chemistry starts higher, grows about ' + Math.round((F.up - 1) * 100) + '% faster and falls slower.' :
      v < 0 ? 'These two types rub each other the wrong way. Their chemistry starts low, grows about ' + Math.round((1 - F.up) * 100) + '% slower and falls faster. Time, and a coach who handles people well, can still make it work.' :
      'Neither a click nor a clash. Their chemistry starts ordinary and grows at the ordinary pace.';
  }
  function coFitB(v) { return '<b class="tt ' + CO_FITC[v] + '" tabindex="0"' + tipA(PS_FIT[v].n, coFitTip(v)) + '>' + PS_FIT[v].n + '</b>'; }
  // the ring of eight types, seen from type k: green lines to the types she clicks with, red dashes to the ones she clashes with; k2 marks her partner
  function coRingSvg(k, k2) {
    var n = PS_TYPES.length, me = psIdx(k), h = '', pt = function (i) { var a = i / n * Math.PI * 2 - Math.PI / 2; return [Math.round((100 + 74 * Math.cos(a)) * 10) / 10, Math.round((100 + 74 * Math.sin(a)) * 10) / 10]; }, A = pt(me);
    PS_TYPES.forEach(function (T, i) { var f = psFit(k, T.k), B = pt(i); if (f && i !== me) h += '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" class="' + (f > 0 ? 'rgc' : 'rgx') + '"/>'; });
    PS_TYPES.forEach(function (T, i) { var B = pt(i); h += '<g class="' + (i === me ? 'me' + (psFit(k, k) < 0 ? ' self' : '') : T.k === k2 ? 'mate' : '') + '"><circle cx="' + B[0] + '" cy="' + B[1] + '" r="' + (i === me ? 19 : 15) + '" fill="' + T.c + '"/><text x="' + B[0] + '" y="' + (B[1] + 3.5) + '">' + T.n.slice(0, 2).toUpperCase() + '</text></g>'; });
    var T0 = PS_TYPES[me];
    return '<svg class="coring" viewBox="0 0 200 200" role="img" aria-label="' + esc(T0.n + ' on the ring of eight types. Clicks with ' + coAnd(psList(k, 1)) + '. Clashes with ' + coAnd(psList(k, -1)) + '.') + '">' + h + '</svg>';
  }
  var CO_CPT = {
    com: 'Block calls, seam calls and serve-receive calls. In a match it sharpens their calls and adds to Pass. Matches together build it most; players with Voice build it faster.',
    tru: 'How the two carry wins and losses together. In a match it adds to Mental. Wins build it and a losing run wears on it; loyal players and a coach with Motivation build it faster.',
    rhy: 'The set and the hit connecting. In a match it adds to Set. Training weeks together build it; it fades in a week one of them sits out.'
  };
  function coChemHtml(c, pr) {
    var ps = coPlayers(c, pr), v = coFit(c, pr), P = coCp(c, pr), sf = coStyleFit(c, pr), fx = coMatchFx(c, pr).p[0];
    return '<section class="panel">' + coHead('team', 'Chemistry', 'How well the two play as one team: three parts, each 0 to 100, by the same rule as Lily and her partner. Their personalities set where it starts and how fast it moves; their playing styles add a fit of their own.') +
      '<div class="corow cofit">' + coPsBadge(coPs(c, ps[0])) + '<span class="mini">+</span>' + coPsBadge(coPs(c, ps[1])) + coFitB(v) + '</div>' +
      '<div class="corow cofit"><span>' + coTypeL(ps[0]) + ' + ' + coTypeL(ps[1]) + '</span><b class="tt" tabindex="0"' + tipA('Playing styles', 'A blocker with a defender is a great fit: +4 Mental, +3 Set and +2 Pass for both in every match. Two of the same specialist is a poor fit: the same, taken away. Anything else is a good fit and changes nothing.') + '>' + ({ great: 'Great fit', poor: 'Poor fit' }[sf] || 'Good fit') + '</b></div>' +
      PT_CP.k.map(function (k) { return '<div class="cotr"><span class="tt" tabindex="0"' + tipA(PT_CPN[k], CO_CPT[k] + ' Every 25 points is one more step.') + '>' + PT_CPN[k] + '</span>' + coBar(P[k], 100, 'wide') + '<b>' + Math.round(P[k]) + '</b></div>'; }).join('') +
      '<div class="corow"><span class="mini tt" tabindex="0"' + tipA('In a match now', 'What chemistry and style fit add to each of them in their next match.') + '>In a match now</span><b>' + ['mental', 'set', 'pass'].map(function (k) { return SKL[k] + ' ' + (fx[k] >= 0 ? '+' : '') + fx[k]; }).join(' · ') + '</b></div></section>';
  }
  // what each trait does for this player, in her own numbers
  function coTraitTip(k, tr) {
    var v = tr[k];
    return k === 'drive' ? 'How much she takes from a match. Hers: ' + coPts(coTrMul(v)) + ' on where her matches take her.' :
      k === 'comp' ? 'How she carries pressure and defeat. Hers: Mental ' + (coCompMental(tr) >= 0 ? '+' : '') + coCompMental(tr) + ' in a match, and a loss costs her ' + (CO_MO.loss * (1.5 - v / 20)).toFixed(1) + ' morale.' :
      k === 'work' ? 'How much she takes from a training week. Hers: ' + coPts(coTrMul(v)) + ' on where training takes her.' :
      k === 'loyal' ? 'How readily she trusts a partner. The pair\'s Trust grows by the two players\' Loyalty together: two like her would be ' + coPct(coTrMul(v, 0.15)) + '.' :
      'How much she talks on the court. The pair\'s Communication grows by the two players\' Voice together: two like her would be ' + coPct(coTrMul(v, 0.15)) + '.';
  }
  // one player's page: who she is, how she is, what she can do
  function coPlayerHtml(c, P, i) {
    var W = c.world, pr = P.pr, p = P.ps[i], q = P.ps[1 - i], T = coPs(c, p), T2 = coPs(c, q), V = coPlanView(c, pr), age = W.y - p.by, v = psFit(T.k, T2.k);
    var rk = coRankOf(c, p);
    var res = (p.res || []).map(wdDec).sort(function (a, b) { return b.wk - a.wk; }).slice(0, 5).map(function (r) { return '<div class="corow"><b>' + (CO_TIERL[r.tier] || r.tier) + '</b><span class="mini">' + Math.floor(r.wk / 52) + ' · week ' + (r.wk % 52) + '</span><span>' + (FINL[r.fin] || r.fin) + '</span></div>'; }).join('');
    return '<section class="panel"><div class="seg cochips"><button type="button" class="btn ghost" data-co="view" data-id="0">&#9666; Squad</button><button type="button" class="btn ghost" data-co="view" data-id="' + q.i + '">' + esc(coFirst(q)) + ' &#9656;</button></div>' +
      '<div class="coP">' + coCard(W, p) + coStateHtml(V, pr, i) + '</div></section>' + coTalkHtml(c, P, i) +
      '<section class="panel">' + coHead('star', 'Personality', 'Every player is one of eight types, set for life. Types that sit next to each other on the ring click; some pairs clash. Her five traits run from 1 to 20, with 10 or 11 ordinary. They act on what she gets from your coaching, never on who she plays against.') +
      '<div class="copsrow">' + coRingSvg(T.k, T2.k) + '<div><div class="corow cofit">' + coPsBadge(T) + '<span class="mini">with ' + esc(coFirst(q)) + '</span>' + coFitB(v) + '</div><div class="copsd">' + esc(T.d) + '<div class="mini">Clicks with ' + coAnd(psList(T.k, 1)) + ' · Clashes with ' + coAnd(psList(T.k, -1)) + '</div></div>' +
      PS_TR.map(function (k) { return '<div class="cotr"><span class="tt" tabindex="0"' + tipA(PS_TRL[k], coTraitTip(k, T.tr)) + '>' + PS_TRL[k] + '</span>' + coBar(T.tr[k], 20, 'wide') + '<b>' + T.tr[k] + '</b></div>'; }).join('') + '</div></div></section>' +
      '<section class="panel">' + coHead('train', 'Skills', 'Her seven skills now. The mark on each bar is her ceiling: she slows down as she nears it.') +
      SK.map(function (k) { return '<div class="cotr"><span>' + SKL[k] + '</span>' + coBar(p.s[k], 99, 'wide', p.cp[k]) + '<b class="tt" tabindex="0"' + tipA(SKL[k], 'Now ' + p.s[k] + '. Her ceiling is about ' + p.cp[k] + '.') + '>' + p.s[k] + '</b></div>'; }).join('') + '</section>' +
      '<section class="panel">' + coHead('body', 'Body', 'Height and reach come from growth; vertical, strength, sand speed and conditioning come from the training hours. Each tile compares her with a typical player at her level.') +
      bodyHtml(p.bd, { net: netOf('f', age), ref: { tv: p.o * TVK, age: age < 19 ? age : null }, age: age, proj: p.bd.adultH && age < 17 ? cmHtProj(p.bd, age) : null }) + '<div class="row">' + unitsBtn() + '</div></section>' +
      '<section class="panel">' + coHead('trophy', 'Her results', p.st === 'y' ? 'Her own finishes in the last year, and where she stands in her age group. Rankings count each junior\'s best four results.' : 'Her own finishes in the last year, and where her pair stands in the ranking of its level.') +
      '<div class="plan"><div><span class="mini">Ranking</span><b>' + coDivL(c, p) + ' #' + rk + '</b></div><div><span class="mini">Rating</span><b>' + Math.round(cmOvr(p.s)) + ' OVR</b></div><div><span class="mini">Injuries</span><b>' + (V.st[i].injN || 0) + '</b></div></div>' + (res || '<div class="mini">No finishes in the last year.</div>') + '</section>';
  }
  // the coach's own sheet
  var CO_ATT = {
    tec: 'How well you teach the skills. A player settles at a rating her talent sets; your teaching moves where training takes her, up or down from there.',
    phy: 'How well you look after bodies. It moves how often your players get hurt in training and how much a week tires them.',
    tac: 'How well you read the game. It moves where your players\' matches take them, the same way Technical does for training.',
    mot: 'How well you handle people. It moves where your players\' morale settles and how fast a pair builds Trust.',
    sco: 'How well you judge a player you do not coach. It moves how exactly you see the rating of a player you could ask.'
  };
  function coAtNow(k, v) {
    var m = coAtMul(v);
    return k === 'tec' ? coPts(m) + ' from training' : k === 'phy' ? coPct(coRisk(v)) + ' training injuries, ' + coPct(2 - m) + ' tiredness' : k === 'tac' ? coPts(m) + ' from matches' :
      k === 'mot' ? coPct(m) + ' Trust, and morale rests at ' + Math.round(CO_MO.rest + (v - CO_AT0) * CO_MO.mot) : (function (w) { return w ? 'ratings shown within ' + 2 * w + ' points' : 'ratings shown exactly'; })(clamp(Math.round(5 - (v - 1) * 0.25), 0, 5));
  }
  function coLook(ls) { return Object.assign({}, cmWdLook({ ls: ls >>> 0 }), { top: 'tee', head: 'visor', glasses: 'none' }); }
  function coAtRow(k, v, extra) { return '<div class="coat"><span class="tt" tabindex="0"' + tipA(CO_ATL[k], CO_ATT[k] + ' At ' + v + ': ' + coAtNow(k, v) + '. An ordinary coach is a 6.') + '>' + CO_ATL[k] + '</span>' + coBar(v, CO_ATMAX, 'wide') + (extra || '<b>' + v + '</b>') + '</div>'; }
  function coDraftGet() { if (!coDraft) coDraft = { n: '', bg: CO_BG[0][0], at: coAtBase(CO_BG[0][0]), ls: hashN('coach:' + Date.now()) || 1 }; return coDraft; }
  function coDraftLeft(D) { var b = coAtBase(D.bg), sp = 0; CO_AT.forEach(function (k) { sp += D.at[k] - b[k]; }); return CO_MAKE.pts - sp; }
  // making a coach: a look, a background and points to place. named: with the name box (a new coach); without, for a coach from before Stage 2
  function coMakeHtml(named) {
    var D = coDraftGet(), b = coAtBase(D.bg), left = coDraftLeft(D);
    return '<div class="comk"><div class="comkL">' + sprC(coLook(D.ls), tok('--up'), 'idle', 'big', 1, 1) + '<button type="button" class="btn ghost" data-co="mklook">New look</button></div><div class="comkR">' +
      (named ? '<div class="costart"><input type="text" id="coName" maxlength="20" placeholder="Your name" aria-label="Your name as a coach" autocomplete="off" value="' + esc(D.n) + '"></div>' : '') +
      (named ? coStartRowHtml(D) : '') +
      '<div class="mini cosub"><span class="tt" tabindex="0"' + tipA('Background', 'Where you come from as a coach. It sets where your attributes start; you place ' + CO_MAKE.pts + ' more points yourself, up to ' + CO_MAKE.cap + ' in one attribute. Attributes grow later with your career.') + '>Background</span></div>' +
      '<div class="seg cochips">' + CO_BG.map(function (g) { return '<button type="button" class="btn' + (g[0] === D.bg ? '' : ' ghost') + '" data-co="mkbg" data-v="' + g[0] + '" aria-pressed="' + (g[0] === D.bg) + '"' + tipA(g[1], g[2]) + '>' + g[1] + '</button>'; }).join('') + '</div>' +
      '<div class="mini cosub">Attributes · <b id="coLeft">' + left + '</b> point' + (left === 1 ? '' : 's') + ' to place</div>' +
      CO_AT.map(function (k) { var v = D.at[k]; return coAtRow(k, v, '<button type="button" class="btn ghost" data-co="mk" data-k="' + k + '" data-d="-1" aria-label="Less ' + CO_ATL[k] + '"' + (v <= b[k] ? ' disabled' : '') + '>-</button><b>' + v + '</b><button type="button" class="btn ghost" data-co="mk" data-k="' + k + '" data-d="1" aria-label="More ' + CO_ATL[k] + '"' + (left <= 0 || v >= CO_MAKE.cap ? ' disabled' : '') + '>+</button>'); }).join('') +
      '<div class="seg cochips costep"><button type="button" class="btn" data-co="' + (named ? 'new' : 'mkset') + '">' + (named ? 'Start coaching' : 'Set my coach') + '</button></div></div></div>';
  }
  function coSheetHtml(c) {
    var co = c.coach, at = coAt(c), B = coBg(co.bg);
    if (!co.at) return '<section class="panel">' + coHead('star', 'Set up your coach', 'This coach began before coaches had attributes. Until you set them, you coach as an ordinary 6 in everything, which is how it has been so far. Setting them is done once.') + coMakeHtml(false) + '</section>';
    var pts = co.pts || 0, plus = function (k) { return pts ? '<span></span><b>' + at[k] + '</b><button type="button" class="btn" data-co="spend" data-k="' + k + '"' + (at[k] >= CO_ATMAX ? ' disabled' : '') + ' aria-label="Raise ' + CO_ATL[k] + '">+</button>' : ''; };
    return '<section class="panel">' + coHead('star', 'Your coaching', 'Your five attributes, from 1 to 20. An ordinary coach is a 6 in each. Each coach level gives one point to add here.') +
      (pts ? '<div class="mini conote">' + pts + ' attribute point' + (pts > 1 ? 's' : '') + ' to spend</div>' : '') +
      '<div class="comk"><div class="comkL">' + sprC(coLook(co.ls), tok('--up'), 'idle', 'big', 1, 1) + '<span class="mini tt" tabindex="0"' + tipA(B ? B[1] : 'Coach', B ? B[2] : '') + '>' + (B ? B[1] : 'Coach') + '</span></div><div class="comkR">' + CO_AT.map(function (k) { return coAtRow(k, at[k], plus(k)); }).join('') + '</div></div></section>';
  }
  function coDraftAct(a, b) {
    var D = coDraftGet(), nm = $('coName'); if (nm) D.n = nm.value;
    if (a === 'mklook') D.ls = hashN(D.ls + ':next') || 1;
    else if (a === 'mkstart') D.start = CO_STARTS.some(function (x) { return x[0] === b.dataset.v; }) ? b.dataset.v : 'pair';
    else if (a === 'mkbg' && coBg(b.dataset.v)) { D.bg = b.dataset.v; D.at = coAtBase(D.bg); }
    else if (a === 'mk') { var k = b.dataset.k, d = +b.dataset.d, base = coAtBase(D.bg); if (CO_AT.indexOf(k) < 0) return; if (d > 0 ? coDraftLeft(D) > 0 && D.at[k] < CO_MAKE.cap : D.at[k] > base[k]) D.at[k] += d > 0 ? 1 : -1; }
  }
  /* ---- the tabs of the coach's screen (the shell around them is src/36c): Home, Squad, Train, Recruit, Calendar, Office ---- */
  function coHead(ic, t, tip) { return '<div class="ptitle px">' + icon(ic, 12) + ' <span class="tt" tabindex="0"' + tipA(t, tip) + '>' + t.toUpperCase() + '</span></div>'; }
  // the pair on show: the one picked (coSel), or the first
  function coPair0(c) { var pr = coPrByKey(c, coSel) || c.coach.pairs[0], ps = pr && coPlayers(c, pr); return ps ? { pr: pr, ps: ps } : null; }
  // with several pairs, every tab that shows one pair starts with this row
  function coPairPick(c) {
    var L = c.coach.pairs, P = coPair0(c); if (L.length < 2) return '';
    return '<div class="seg cochips copick" role="group" aria-label="Which pair">' + L.map(function (pr) { var on = !!P && P.pr === pr, ps = coPlayers(c, pr);
      return '<button type="button" class="btn' + (on ? '' : ' ghost') + '" data-co="selpair" data-v="' + coPrKey(pr) + '" aria-pressed="' + on + '">' + esc(coPairName(c, pr)) + (ps && ps[0].st === 'y' ? ' <span class="mini">' + wdDiv(c.world.y - ps[0].by) + '</span>' : '') + '</button>'; }).join('') + '</div>';
  }
  // the coach's working week between his pairs (coShare, src/36a)
  function coTimeHtml(c) {
    var L = c.coach.pairs, f = coFocus(c), off = coDayHeld(c) || coBusy ? ' disabled' : ''; if (L.length < 2) return '';
    return '<section class="panel">' + coHead('medal', 'Your time', 'You have one working week and ' + L.length + ' pairs. What your attributes add (or cost) reaches each pair by its share of you: an even split, or ' + Math.round(CO_SHARE * 100) + '% for one pair in focus and the rest shared by the others. Scouting is not shared.') +
      '<div class="seg cochips"><button type="button" class="btn' + (f ? ' ghost' : '') + '" data-co="focus" data-v="" aria-pressed="' + !f + '"' + off + '>Even</button>' + L.map(function (pr) { var k = coPrKey(pr); return '<button type="button" class="btn' + (f === k ? '' : ' ghost') + '" data-co="focus" data-v="' + k + '" aria-pressed="' + (f === k) + '"' + off + '>Focus on ' + esc(coPairName(c, pr)) + '</button>'; }).join('') + '</div>' +
      L.map(function (pr) { var sh = coShare(c, pr); return '<div class="cotr"><span>' + esc(coPairName(c, pr)) + '</span>' + coBar(Math.round(sh * 100), 100, 'wide') + '<b>' + Math.round(sh * 100) + '%</b></div>'; }).join('') + '</section>';
  }
  // the match day switch (Home and Calendar)
  function coStopBtn(c) { return '<button type="button" class="btn' + (c.coach.stop ? '' : ' ghost') + '" data-co="stop" role="switch" aria-checked="' + !!c.coach.stop + '"' + tipA('Stop for their matches', 'When on, the calendar waits on Saturday at your pairs\' matches: every match that can be played is a court on Home, to watch, play together or skip. When off, their matches are played at the end of the week and you read the scores in the inbox.') + '>Stop for their matches: ' + (c.coach.stop ? 'On' : 'Off') + '</button>'; }
  function coGoBtn(v, lbl, ghost) { return '<button type="button" class="btn' + (ghost ? ' ghost' : '') + '" data-co="tab" data-v="' + v + '">' + lbl + '</button>'; }
  // the two calendar buttons: the same steps the clock takes
  function coStepBtns(c) {
    var w = coWaits(c), off = w || coBusy ? ' disabled' : '';
    return '<div class="seg cochips costep"><button type="button" class="btn ghost" data-co="day"' + off + tipA('Next day', 'One day on. The clock in the top bar takes the same steps by itself.') + '>Next day</button><button type="button" class="btn" data-co="week"' + off + tipA('Next week', 'To next Monday. Events are played on Saturday; when Sunday ends the week\'s results come in and the pair\'s training week is counted.') + '>Next week</button></div>' +
      (w ? '<div class="mini conote">' + (c.coach.pairs.length > 1 ? 'Match day' : 'Your pair plays') + ': ' + esc(w.ev) + '. The calendar waits.</div>' : '');
  }
  function coNoPairHtml(c) {
    var n = c.coach.yes.length, can = coPairable(c).length;
    if (coIsCol(c)) return '<section class="panel">' + coHead('flag', 'No pair yet', 'A college coach works with the pairs of his school\'s team.') + '<div class="corow"><span class="mini">' + esc(coSchoolN(c)) + ' has no pair for you this season. The team is paired again when the new season starts.</span></div></section>';
    return '<section class="panel">' + coHead('flag', 'No pair yet', 'A coach works with a pair of juniors. Sign players on Recruit, then pair two who were born the same year, so they stay together as they grow up.') +
      '<div class="corow"><span class="mini">' + (can ? 'Two of your signed players can be paired.' : n ? n + ' signed. A pair needs two born the same year.' : 'Sign two players to start coaching.') + '</span>' + (can ? coGoBtn('squad', 'Pair them') : coGoBtn('recruit', 'Recruit')) + '</div></section>';
  }
  function coEvWhen(c, e) { var d = e.w - c.week; return e.done ? 'Played' : d < 0 ? 'Missed' : d === 0 ? 'This Saturday' : 'In ' + d + ' wk' + (d > 1 ? 's' : ''); }
  function coHomeHtml(c) {
    var P = coPair0(c), ph = LAY() === 'phone', ib = ph ? '<section class="panel inbox coib">' + inboxHtml(c, coBubble, 'co') + '</section>' : '';
    if (!P) return coNoPairHtml(c) + '<section class="panel">' + coHead('cal', 'Calendar', 'Days pass by the clock in the top bar, or by these buttons.') + coStepBtns(c) + '</section>' + ib + coHistHtml(c.coach);
    var pr = P.pr, ps = P.ps, W = c.world, R = coRound(c), w = R[0] || null, nx = coNextEv(c, pr), V = coPlanView(c, pr), pre = CO_PRE.filter(function (x) { return x[0] === V.pk; })[0];
    var head = w ? 'MATCH DAY' : nx && !nx.inW ? (nx.tier === 'dual' ? 'DUAL WEEK' : 'EVENT WEEK') : 'TRAINING WEEK', sub = nx ? esc(nx.name) + (nx.inW ? ' in ' + nx.inW + ' wk' + (nx.inW > 1 ? 's' : '') : ' this Saturday') : 'No events left this season';
    var last = (pr.ms || []).length ? coMatchesHtml(pr, 3) : '<div class="mini">No matches yet. Their first event is on the Calendar.</div>';
    return (w ? coCenterHtml(c, R) : '') + coPairPick(c) +
      hubStage('coHero', 'Your pair passing a ball on the beach', esc(coFirst(ps[0]) + ' + ' + coFirst(ps[1])) + ' · ' + (coIsCol(c) ? esc(coSchoolN(c)) : coDivL(c, ps[0])), head, sub, '') +
      '<section class="panel">' + coHead('train', 'This week', 'What this pair is doing this week. Change the plan on Train. No training in a week they play an event.') +
      '<div class="plan"><div><span class="mini">Plan</span><b>' + (pre ? pre[1] : 'Your own') + '</b></div><div><span class="mini">Hours</span><b>' + trLoad(V.tr) + ' / ' + V.B + '</b></div><div><span class="mini">Matches</span><b>' + (pr.w || 0) + '-' + (pr.l || 0) + '</b></div></div>' +
      coGoalLine(c, pr) + (coJob(c) === 'pro' ? coProLine(c, pr) : '') + coStepBtns(c) + '<div class="seg cochips">' + coGoBtn('train', 'Change the plan', 1) + coGoBtn('squad', 'See the pair', 1) + coStopBtn(c) + '</div></section>' +
      '<section class="panel">' + coHead('trophy', 'Latest matches', 'Their own matches, played out point by point by the match engine. All of them are on Squad.') + last + '</section>' + ib;
  }
  function coSquadHtml(c) {
    var P = coPair0(c), co = c.coach; if (!P) return coNoPairHtml(c) + coBenchHtml(c) + coHistHtml(co);
    if (coView) co.pairs.forEach(function (pr) { if (pr.a === coView || pr.b === coView) { coSel = coPrKey(pr); P = coPair0(c) || P; } });   // a player's page: of whichever pair she is in
    var W = c.world, V = coPlanView(c, P.pr), vi = coView === P.ps[0].i ? 0 : coView === P.ps[1].i ? 1 : -1;
    if (vi >= 0) return coPlayerHtml(c, P, vi);
    return (coIsCol(c) ? coLineupHtml(c) : '') + coPairPick(c) + '<section class="panel">' + coHead('team', co.pairs.length > 1 ? coPairName(c, P.pr) : 'Your pair', 'Coach ' + co.n + '\'s pair since ' + P.pr.y0 + ', playing ' + (coIsCol(c) ? 'for ' + coSchoolN(c) : coDivL(c, P.ps[0])) + '.' + (co.pairs.length > 1 ? ' You have ' + co.pairs.length + ' pairs, of ' + coPairsMax(c) + ' at most.' : '')) + '<div class="copair">' + P.ps.map(function (p, i) { return '<div class="coP">' + coCard(W, p) + coStateHtml(V, P.pr, i) + '<button type="button" class="btn ghost" data-co="view" data-id="' + p.i + '">' + esc(coFirst(p)) + '\'s page</button></div>'; }).join('') + '</div></section>' + coChemHtml(c, P.pr) + coBenchHtml(c) + coResultsHtml(c, P.pr) + coHistHtml(co);
  }
  function coTrainHtml(c) { var P = coPair0(c); return P ? coPairPick(c) + coPlanHtml(c, P.pr) + coFocusHtml(c, P.pr) + coGpHtml(c, P.pr) + coTimeHtml(c) : coNoPairHtml(c); }
  /* ---- overhaul Stage 3: recruiting by interest. The list, a prospect's page (what her interest is made of, and the
     work that raises it), and the squad's signed players with the pairs you could make of them. ---- */
  function coMeter(I) { return '<span class="cobar wide coint' + (I.yes ? ' yes' : '') + '"><i style="width:' + I.v + '%"></i><u style="left:' + I.bar + '%"></u></span>'; }
  // her rating as this coach knows it: exact once watched or signed, a range before
  function coRateTxt(c, p) { var S = coSeen(c, p); return (coScOf(c, p) || {}).s || coIsSigned(c, p) || !S.w ? '' + Math.round(p.o) : S.lo + '-' + S.hi; }
  function coApHtml(c) { var n = coApLeft(c), h = ''; for (var i = 0; i < CO_REC.ap; i++) h += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return '<span class="coap tt" tabindex="0"' + tipA('Scouting time', 'Three pieces a week. Watching a player takes one and a pitch takes one. It refills every Monday.') + '>Scouting time <span class="coapd">' + h + '</span></span>'; }
  // signed players who could be paired now: [[a, b], ...]
  function coPairable(c) { var L = coSigned(c), out = []; for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) if (coCanPair(c, L[i].i, L[j].i)) out.push([L[i], L[j]]); return out; }
  var coRecSort = '';   // the Recruit list's order: '' best first, 'near' closest to signing (a view, never saved)
  function coRecruitHtml(c) {
    var W = c.world, co = c.coach, V = coView ? wdById(W, coView) : null;
    var col = coIsCol(c); if (col && coJob(c) !== 'colH') return coNoRecruitHtml(c);
    if (coJob(c) === 'pro') return coProNoRecruitHtml(c);
    if (V && coFree(V)) return coProspectHtml(c, V);
    var divs = coDivs(null); if (divs.indexOf(coDivSel) < 0) coDivSel = divs[0];
    var L = col ? coClass(c) : coPool(c, coDivSel);
    if (coRecSort === 'near') L = L.map(function (p, j) { var I = coInterest(c, p); return [p, coIsSigned(c, p) ? 1e6 : I.bar - I.v, j]; }).sort(function (a, b) { return (a[1] - b[1]) || (a[2] - b[2]); }).map(function (x) { return x[0]; });
    var sort = '<div class="seg cochips corsort" role="group" aria-label="Order"><button type="button" class="btn' + (coRecSort ? ' ghost' : '') + '" data-co="recsort" data-v="" aria-pressed="' + !coRecSort + '">Best first</button><button type="button" class="btn' + (coRecSort === 'near' ? '' : ' ghost') + '" data-co="recsort" data-v="near" aria-pressed="' + (coRecSort === 'near') + '"' + tipA('Closest to signing', 'Orders the list by how little interest each player still needs.') + '>Closest to signing</button></div>';
    var chips = '<div class="seg cochips">' + divs.map(function (d) { return '<button type="button" class="btn' + (d === coDivSel ? '' : ' ghost') + '" data-co="div" data-v="' + d + '" aria-pressed="' + (d === coDivSel) + '">' + d + '</button>'; }).join('') + '</div>';
    var rows = L.map(function (p) {
      var I = coInterest(c, p), sg = coIsSigned(c, p);
      return '<button type="button" class="corow corec' + (sg ? ' signed' : I.yes ? ' ready' : '') + '" data-co="view" data-id="' + p.i + '" aria-label="' + esc(p.n + ', interest ' + I.v + ', needs ' + I.bar) + '"><b>' + esc(p.n) + '</b><span class="mini">' + (W.y - p.by) + ' · ' + coTypeL(p) + ' · ' + coRateTxt(c, p) + ' OVR</span>' + coPsBadge(coPs(c, p), true) + coMeter(I) + '<span class="coiv">' + (sg ? 'Signed' : I.yes ? 'Ready' : I.v + ' / ' + I.bar) + '</span></button>';
    }).join('');
    return '<section class="panel">' + coHead('flag', col ? 'Recruiting class' : 'Recruit', (col ? 'The best eighteen-year-olds, who go on to college next season. A player who commits comes to ' + coSchoolN(c) + ' when the season turns, in place of the weakest newcomer the school would have had.' : 'Every free junior in the age group, best first.') + ' The bar on a row is her interest in you and the mark is what she needs to sign: the better she is, the more she needs. Nothing is left to chance. Open a player to see what her interest is made of and to work on it. A rating is a range until you watch her; better Scouting narrows it.') +
      '<div class="corow"><span>' + (col ? 'Committed' : 'Squad') + ': <b>' + co.yes.length + '</b> of ' + coSquadMax(c) + (col ? ' for next season' : ' signed and waiting') + '</span>' + coApHtml(c) + '</div>' + (col ? '' : chips) + sort + '<div class="colist">' + (rows || '<div class="mini">Nobody is free to sign here this season.</div>') + '</div></section>';
  }
  function coProspectHtml(c, p) {
    var W = c.world, I = coInterest(c, p), T = coPs(c, p), sc = coScOf(c, p) || {}, sg = coIsSigned(c, p), ap = coApLeft(c), known = !!sc.s || sg, room = coSquadRoom(c);
    var parts = I.parts.map(function (x) { return '<div class="corow coipt"><b class="' + (x[1] > 0 ? 'cow' : 'col') + '">' + (x[1] > 0 ? '+' : '') + x[1] + '</b><span>' + esc(x[0]) + '</span></div>'; }).join('');
    var pitch = CO_PITCH.map(function (P) {
      var d = clamp((T.tr[P[2]] - 10) * CO_REC.pitch, CO_REC.pitchLo, CO_REC.pitchHi);
      return '<button type="button" class="btn' + (sc.p === P[0] ? '' : ' ghost') + '" data-co="pitch" data-id="' + p.i + '" data-v="' + P[0] + '" aria-pressed="' + (sc.p === P[0]) + '"' + (sc.p || !ap || sg ? ' disabled' : '') + tipA(P[1], 'A pitch speaks to one trait: this one to her ' + PS_TRL[P[2]] + '. ' + (known ? 'Hers is ' + T.tr[P[2]] + ', so it is worth ' + (d >= 0 ? '+' : '') + d + '.' : 'Watch her play first to learn it.') + ' One pitch per player a season, one piece of scouting time.') + '>' + P[1] + '</button>'; }).join('');
    var mates = coSigned(c).filter(function (q) { return q !== p; }).map(function (q) { return '<div class="corow cofit"><span>With ' + esc(q.n) + '</span>' + (q.by === p.by || coIsCol(c) ? coFitB(psFit(T.k, coPs(c, q).k)) : '<span class="mini">born ' + q.by + ', she ' + p.by + ': they cannot pair</span>') + '</div>'; }).join('');
    return '<section class="panel"><div class="seg cochips"><button type="button" class="btn ghost" data-co="view" data-id="0">&#9666; Recruit</button></div>' +
      '<div class="pcard">' + sprC(cmWdLook(p), tok('--up'), 'idle', 'big', 1, 1) + '<div class="pinfo"><div class="dname">' + esc(p.n) + '</div><div class="mini">Age ' + (W.y - p.by) + ' · born ' + p.by + ' · ' + coTypeL(p) + '</div><div>' + coPsBadge(T) + '</div><div class="ovrbig px">' + coRateTxt(c, p) + '<small>OVR</small></div></div></div></section>' +
      '<section class="panel">' + coHead('flag', 'Interest', 'She signs when her interest in you reaches what she needs. What she needs comes from her place in her age group. Her interest is the sum of the lines below: nothing is rolled.') +
      '<div class="cotr"><span>' + (sg ? 'Signed' : I.yes ? 'Ready to sign' : 'Not yet') + '</span>' + coMeter(I) + '<b>' + I.v + ' / ' + I.bar + '</b></div>' + parts +
      '<div class="corow">' + coApHtml(c) + '</div><div class="seg cochips"><button type="button" class="btn ghost" data-co="scout" data-id="' + p.i + '"' + (sc.s || !ap || sg ? ' disabled' : '') + tipA('Watch her play', 'One piece of scouting time. You learn her five traits and her exact rating, and she notices you came: +' + CO_REC.scout + ' interest.') + '>' + (sc.s ? 'Watched' : 'Watch her play') + '</button>' + pitch + coVisitBtn(c, p) + '</div>' +
      '<div class="seg cochips costep"><button type="button" class="btn" data-co="sign" data-id="' + p.i + '"' + (sg || !I.yes || room <= 0 ? ' disabled' : '') + tipA('Sign her', sg ? 'She is in your squad.' : room <= 0 ? (coIsCol(c) ? 'Your class is full: ' + coSquadMax(c) + ' recruits a season.' : 'Your squad is full: ' + coSquadMax(c) + ' signed players can wait at once.') : I.yes ? (coIsCol(c) ? 'She commits to ' + coSchoolN(c) + ' and arrives when the season turns.' : 'She joins your squad and waits there until you pair her with a player born in ' + p.by + '.') : 'Her interest is ' + (I.bar - I.v) + ' short of what she needs.') + '>' + (sg ? 'Signed' : I.yes ? 'Sign her' : 'Needs ' + (I.bar - I.v) + ' more') + '</button>' + (sg ? '<button type="button" class="btn ghost" data-co="release" data-id="' + p.i + '">Release</button>' : '') + '</div></section>' +
      '<section class="panel">' + coHead('star', 'Personality', 'Her type is plain to see. Her five traits you learn by watching her play.') +
      '<div class="copsrow">' + coRingSvg(T.k, '') + '<div><div class="copsd">' + esc(T.d) + '<div class="mini">Clicks with ' + coAnd(psList(T.k, 1)) + ' · Clashes with ' + coAnd(psList(T.k, -1)) + '</div></div>' +
      (known ? PS_TR.map(function (k) { return '<div class="cotr"><span>' + PS_TRL[k] + '</span>' + coBar(T.tr[k], 20, 'wide') + '<b>' + T.tr[k] + '</b></div>'; }).join('') : '<div class="corow"><span class="mini">Traits unknown: watch her play.</span></div>') + mates + '</div></div></section>';
  }
  // the signed players waiting in the squad, and the pairs you could make of them
  function coBenchHtml(c) {
    var W = c.world, L = coSigned(c), has = c.coach.pairs.length >= coPairsMax(c), day = coDayHeld(c); if (!L.length) return '';
    if (coIsCol(c)) return '<section class="panel">' + coHead('team', 'Next season\'s recruits', 'Players who have committed to ' + coSchoolN(c) + '. They arrive when the season turns, and the team is paired again then.') +
      L.map(function (p) { return '<div class="corow corec"><b>' + esc(p.n) + '</b><span class="mini">' + (W.y - p.by) + ' · ' + coTypeL(p) + ' · ' + Math.round(p.o) + ' OVR</span>' + coPsBadge(coPs(c, p)) + '<button type="button" class="btn ghost" data-co="release" data-id="' + p.i + '">Release</button></div>'; }).join('') + '</section>';
    var duos = []; for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) if (L[i].by === L[j].by) duos.push([L[i], L[j]]);
    return '<section class="panel">' + coHead('team', 'Signed players', 'Players who signed with you and wait for a partner. Pair two who were born the same year. Their match-up and playing styles show before you choose.') +
      L.map(function (p) { return '<div class="corow corec"><b>' + esc(p.n) + '</b><span class="mini">' + (W.y - p.by) + ' · born ' + p.by + ' · ' + coTypeL(p) + ' · ' + Math.round(p.o) + ' OVR</span>' + coPsBadge(coPs(c, p)) + '<button type="button" class="btn ghost" data-co="release" data-id="' + p.i + '">Release</button></div>'; }).join('') +
      (duos.length ? '<div class="mini cosub">Pairs you could make</div>' + duos.map(function (d) {
        var sf = cmFit(WD_ARCH[d[0].a] || 'allround', WD_ARCH[d[1].a] || 'allround');
        return '<div class="corow corec"><b>' + esc(coFirst(d[0]) + ' + ' + coFirst(d[1])) + '</b>' + coFitB(psFit(coPs(c, d[0]).k, coPs(c, d[1]).k)) + '<span class="mini">' + coTypeL(d[0]) + ' + ' + coTypeL(d[1]) + ': ' + ({ great: 'great fit', poor: 'poor fit' }[sf] || 'good fit') + '</span><button type="button" class="btn" data-co="pairup" data-a="' + d[0].i + '" data-b="' + d[1].i + '"' + (has || day ? ' disabled' : '') + tipA('Pair them', has ? 'You coach ' + coPairsMax(c) + ' pairs, which is the most you can have. When one moves on you can pair two new players.' : day ? 'Not in the middle of a match day.' : 'They leave their old partners and become your pair.') + '>Pair them</button></div>'; }).join('') : '<div class="mini conote">No two of them were born the same year yet.</div>') + '</section>';
  }
  function coCalHtml(c) {
    var P = coPair0(c), divs = coDivs(null); if (divs.indexOf(coDivSel) < 0) coDivSel = divs[0];
    var lvl = P ? coLvl(c, P.pr) : coIsCol(c) ? 'c' : 'y' + coDivSel, L = coSeason(c, lvl), nxt = false;
    var pick = P || coIsCol(c) ? '' : '<div class="seg cochips">' + divs.map(function (d) { return '<button type="button" class="btn' + (d === coDivSel ? '' : ' ghost') + '" data-co="div" data-v="' + d + '" aria-pressed="' + (d === coDivSel) + '">' + d + '</button>'; }).join('') + '</div>';
    var rows = L.map(function (e) {
      var up = !e.done && e.w >= c.week && !nxt; if (up) nxt = true;
      return '<div class="corow coev' + (e.done || e.w < c.week ? ' past' : '') + (up ? ' next' : '') + '"><b>' + esc(e.name) + '</b><span class="mini">' + (CO_TIERL[e.tier] || e.tier) + ' · week ' + e.w + ' · ' + cmMon(e.w) + '</span><span>' + (e.res || coEvWhen(c, e)) + '</span>' + (P ? coEntHtml(c, P.pr, e) : '') + '</div>';
    }).join('');
    return '<section class="panel">' + coHead('cal', 'Season ' + c.year, coJob(c) === 'pro' ? 'The tour events your pair is in line for by its place on the entry list today: one event a week, Friday to Sunday in real life and played on Saturday here. The tour\'s list decides who plays, so there is nothing to enter, but you can sit them out: left alone they play about four weeks in five, every match costs energy, and a tired pair plays worse. As their results move them up the list, bigger events open.' : coIsCol(c) ? 'Your team\'s season: a dual against another school every week from week ' + CM_CAL.college.duals.from + ' to ' + CM_CAL.college.duals.to + ', then the college events for pairs. Everything is played on Saturday. Left alone, a pair gets into an event by the world\'s own draw; Enter puts it in for certain and Sit out keeps it home.' : 'The ' + (P ? 'events of your pair\'s age group' : coDivSel + ' events') + ' this season. Events are played on Saturday. Left alone, a pair is entered by the world\'s own draw: fields are drawn from teams near the event\'s level, so they do not play every one. Enter puts them in a Local or Regional event for certain; Sit out keeps them home to train.') +
      '<div class="corow"><b>' + CO_DAYS[cmDay(c)] + '</b><span class="mini">week ' + c.week + ' of 52 · ' + cmMon(c.week) + ' ' + c.year + '</span></div>' + coStepBtns(c) +
      '<div class="seg cochips">' + coStopBtn(c) + '</div></section>' + coSeasonPlanHtml(c) +
      '<section class="panel">' + coHead('trophy', 'Events', 'This season\'s events, first to last.') + pick + coPairPick(c) + '<div class="colist">' + (rows || '<div class="mini">No events for this age group.</div>') + '</div></section>';
  }
  // who "sent" a line in the coach's inbox
  function coWho(t) {
    if (/^Training|training camp/.test(t)) return ['Training', '#2E9E5B'];
    if (/^(Won|Lost) |^Dual: /.test(t)) return ['Scoreboard', '#1F8FC4'];
    if (/ said yes| signed with you|released from your squad|left your squad|has committed to|has arrived at|turned pro instead|not going on to play|had no place left/.test(t)) return ['Recruiting', '#7A7F99'];
    if (/^You are (the head coach|an assistant coach)|has let you go|the school\'s goal|wants you as/.test(t)) return ['Athletics office', '#C9921C'];
    if (/^New pairings|last season together/.test(t)) return ['Your team', '#1E9E95'];
    if (/are your pair|moved on from juniors|separate ways|^You are the coach of |want you as their coach|are a pair no more|^You have no pro pair/.test(t)) return ['Your pair', '#1E9E95'];
    if (/^Welcome/.test(t)) return [/Your pairs are on Squad/.test(t) ? 'Athletics office' : /Your pair is on Squad/.test(t) ? 'Tour desk' : 'Club office', '#C9921C'];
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
    if (coTK) return;   // one talk at a time: a second would take the first's place and leave the match paused when it closed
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
    if (a === 'mk' || a === 'mkbg' || a === 'mklook' || a === 'mkstart') { coDraftAct(a, b); renderCO(); return; }
    if (a === 'new' || a === 'day' || a === 'week' || a === 'erase' || a === 'tab' || a === 'cont' || a === 'clkgo' || a === 'clksp') { coModeAct(a, b); return; }
    if (!c) return;
    if (a === 'view') { coView = +b.dataset.id || 0; renderCO(); window.scrollTo(0, 0); return; }
    if (a === 'mkset' && coHas(c)) { var D = coDraftGet(); if (!coSetup(c, { bg: D.bg, at: D.at, ls: D.ls })) return; coDraft = null; sfx('blip', 0.8); save(); renderCO(); return; }
    if (a === 'div') { coDivSel = b.dataset.v; renderCO(); return; }
    if (a === 'recsort') { coRecSort = b.dataset.v === 'near' ? 'near' : ''; renderCO(); return; }
    if (a === 'selpair') { coSel = b.dataset.v; coView = 0; renderCO(); return; }
    if (a === 'swap' && coHas(c)) {   // a head coach's pairings: the first press picks a player, the second a player of another pair
      var id = +b.dataset.id, s0 = coSwapSel; if (!coSwapCan(c)) return;
      if (!s0 || s0 === id || coPrOfId(c, s0) === coPrOfId(c, id) || !coPrOfId(c, s0)) { coSwapSel = s0 === id ? 0 : id; renderCO(); return; }
      coSwapSel = 0; if (!coSwap(c, s0, id)) { renderCO(); return; }
      coSel = ''; sfx('blip', 0.8); save(); renderCO(); return;
    }
    if (a === 'courts') { if (coWatchLeave(c)) { save(); renderCO(); } return; }
    if (a === 'court') { var kk = b.dataset.k; if (coRoundOf(c, kk) && coWatchLeave(c)) { save(); coWatch(c, kk); } return; }
    if (a === 'live') { if (!coWaits(c) || coBusy) return; LIVE.on = !LIVE.on; LIVE.acc = 0; if (!LIVE.on) save(); coCenterDraw(c); return; }
    var P0 = coHas(c) ? coPair0(c) : null;
    if (a === 'pre' && P0) { coPreset(c, P0.pr, b.dataset.v); sfx('blip', 0.6); }
    else if (a === 'hr' && P0) { coHours(c, P0.pr, b.dataset.k, +b.dataset.d); }
    else if (a === 'spend' && coHas(c)) { if (!coSpend(c, b.dataset.k)) return; sfx('blip', 0.7); }
    else if (a === 'asst' && coHas(c)) { if (!coHelpSet(c, b.dataset.v === '1')) return; sfx('blip', 0.6); }
    else if (a === 'job' && coHas(c)) { if (!coJobTake(c, b.dataset.v === 'yes')) return; sfx('blip', 0.8); }
    else if (a === 'fo' && P0) { if (!coFoSet(c, P0.pr, +b.dataset.i, b.dataset.v)) return; sfx('blip', 0.6); }
    else if (a === 'gp' && P0) { if (!coGpSet(c, P0.pr, b.dataset.k, b.dataset.v)) return; sfx('blip', 0.6); }
    else if (a === 'ent' && P0) { var ee = coSeason(c, coLvl(c, P0.pr)).filter(function (x) { return x.key === b.dataset.k; })[0]; if (!coEntSet(c, P0.pr, ee, +b.dataset.v)) return; sfx('blip', 0.6); }
    else if (a === 'chat' && P0) { if (!coChat(c, P0.pr, +b.dataset.i, b.dataset.v)) return; sfx('blip', 0.8); }
    else if (a === 'pm' && P0) { if (!coPromise(c, P0.pr, +b.dataset.i, b.dataset.v)) return; sfx('blip', 0.8); }
    else if (a === 'focus' && coHas(c)) { if (!coFocusSet(c, b.dataset.v)) return; sfx('blip', 0.6); }
    else if (a === 'watch') { coWatch(c, b.dataset.k); return; }
    else if (a === 'skip' && coWaits(c)) { var ws = b.dataset.k ? coRoundOf(c, b.dataset.k) : coWaits(c); if (!ws) return; var Ms = coLiveM(c, ws); coLiveDrop(ws.S.key); coAnswer(c, Ms, ws); sfx('blip', 0.7); }
    else if (a === 'skipall' && coWaits(c)) { coSkipDay(c); sfx('blip', 0.7); }
    else if (a === 'stop' && coHas(c)) { if (c.coach.stop) { if (coMd(c) && !coMd(c).done) coSkipDay(c); delete c.coach.stop; } else c.coach.stop = 1; sfx('blip', 0.6); }
    else if (a === 'scout') { if (!coScout(c, +b.dataset.id)) return; sfx('blip', 0.7); }
    else if (a === 'pitch') { if (!coPitch(c, +b.dataset.id, b.dataset.v)) return; sfx('blip', 0.7); }
    else if (a === 'sign') { if (!coSign(c, +b.dataset.id)) return; sfx('blip', 1); }
    else if (a === 'release') { if (!coRelease(c, +b.dataset.id)) return; sfx('blip', 0.5); }
    else if (a === 'pairup') { var np = coPairUp(c, +b.dataset.a, +b.dataset.b); if (!np) return; coSel = coPrKey(np); coTab = 'home'; coView = 0; sfx('blip', 1); }
    else return;
    save(); renderCO();
  });
