  /* ---------- coach mode: the Coach tab (docs/coach-mode.md). Draws from c.coach and the world; changes them only through src/36a. ---------- */
  var coDivSel = '';
  function coTypeL(p) { return (CM_ARCH[WD_ARCH[p.a]] || CM_ARCH.allround).l; }
  function coOddsTxt(o) { return o >= 1 ? 'She will say yes' : 'About ' + Math.max(1, Math.round(o * 10)) + ' in 10 say yes'; }
  function coCard(W, p) {
    return '<div class="pcard">' + sprC(cmWdLook(p), tok('--up'), 'idle', 'big', 1, 1) + '<div class="pinfo"><div class="dname">' + esc(p.n) + '</div><div class="mini">Age ' + (W.y - p.by) + ' · ' + coTypeL(p) + '</div><div class="ovrbig px">' + Math.round(cmOvr(p.s)) + '<small>OVR</small></div></div></div>' +
      '<div class="sk7">' + SK.map(function (k) { return '<span class="tt" tabindex="0"' + tipA(SKL[k], 'Now ' + p.s[k] + '. Her ceiling is about ' + p.cp[k] + '.') + '>' + SKL[k].slice(0, 3) + '<b>' + p.s[k] + '</b></span>'; }).join('') + '</div>';
  }
  var CO_TIERL = { local: 'Local', regional: 'Regional', nationals: 'Nationals' };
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
  var CO_RDL = { pool: 'Pool', early: 'Early round', qf: 'Quarterfinal', semi: 'Semifinal', final: 'Final', kob2: 'Final', kob3: 'Semifinal' };
  // the pair's own matches, played by the match engine, newest first
  function coMatchesHtml(pr) {
    var L = (pr.ms || []).slice().reverse().slice(0, 6);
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
      '<div class="plan">' + ps.map(function (p) { return '<div><span class="mini">' + esc(p.n.split(' ')[0]) + '</span><b>' + wdDiv(W.y - p.by) + ' #' + rk(p) + '</b></div>'; }).join('') + '<div><span class="mini">Matches</span><b>' + (pr.w || 0) + '-' + (pr.l || 0) + '</b></div></div>' + coMatchesHtml(pr) + (rows ? '<div class="mini cosub">Finishes</div>' + rows : '<div class="mini">No events together yet.</div>') + '</section>';
  }
  function coHistHtml(co) {
    return co.hist.length ? '<section class="panel"><div class="ptitle px">' + icon('medal', 12) + ' FORMER PAIRS</div>' + co.hist.map(function (h) { return '<div class="corow"><b>' + esc(h.n) + '</b><span class="mini">' + h.y0 + (h.y1 > h.y0 ? ' to ' + h.y1 : '') + ' · ' + (h.why === 'grown' ? 'moved on from juniors' : 'went separate ways') + '</span></div>'; }).join('') + '</section>' : '';
  }
  function cmCoachScreen() {
    var c = CM, W = c.world; if (!W) return '';
    var head = function (t, tip) { return '<div class="ptitle px">' + icon('flag', 12) + ' <span class="tt" tabindex="0"' + tipA(t, tip) + '>' + t.toUpperCase() + '</span></div>'; };
    if (!coHas(c)) return '<section class="panel">' + head('Coach', 'A second seat in Lily\'s world: you coach a junior pair while her career runs on the same clock. It starts with one pair you ask yourself.') +
      '<div class="costart"><input type="text" id="coName" maxlength="20" placeholder="Your name" aria-label="Your name as a coach" autocomplete="off"><button type="button" class="btn" data-co="start">Start coaching</button></div></section>';
    var co = c.coach;
    if (co.pairs.length) {
      var pr = co.pairs[0], ps = coPlayers(c, pr), V = ps ? coPlanView(c, pr) : null;
      return (ps ? '<section class="panel">' + head('Your pair', 'Coach ' + co.n + '\'s pair since ' + pr.y0 + ', playing ' + wdDiv(W.y - ps[0].by) + '.') + '<div class="copair">' + ps.map(function (p, i) { return '<div class="coP">' + coCard(W, p) + coStateHtml(V, pr, i) + '</div>'; }).join('') + '</div></section>' + coPlanHtml(c, pr) + coResultsHtml(c, pr) : '') + coHistHtml(co);
    }
    var divs = coDivs(cmDiv(c.week >= CM_BDAY ? c.age : c.age + 1)), first = co.yes.length ? wdById(W, co.yes[0]) : null;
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
    return '<section class="panel">' + head('Find a pair', 'Ask two players from one age group, born the same year so they stay together as they grow up. The better the player, the harder she is to win over. Lily\'s own age group is left out.') + chips + note + '<div class="colist">' + (rows || '<div class="mini">Nobody is free to ask here this season.</div>') + '</div></section>' + coHistHtml(co);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-co]'); if (!b || !CM || b.disabled) return;
    var a = b.dataset.co, c = CM;
    if (a === 'div') { coDivSel = b.dataset.v; renderCM(); return; }
    if (a === 'start') { if (!coStart(c, ($('coName') || {}).value)) return; sfx('blip', 0.8); }
    else if (a === 'pre' && coHas(c) && c.coach.pairs[0]) { coPreset(c, c.coach.pairs[0], b.dataset.v); sfx('blip', 0.6); }
    else if (a === 'hr' && coHas(c) && c.coach.pairs[0]) { coHours(c, c.coach.pairs[0], b.dataset.k, +b.dataset.d); }
    else if (a === 'ask') { var y = coAsk(c, +b.dataset.id); if (y == null) return; sfx('blip', y ? 1 : 0.5); }
    else return;
    save(); renderCM();
  });
