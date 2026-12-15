  /* ---------- Coach Mode, overhaul Stage 6: the control screens (rules: src/36f) ----------
     Train: a focus for each player and the standing match plan. Calendar: enter, sit out or leave an event to the draw.
     A player's page: talks and promises. A waiting court: the scouting report. */
  function coTypeNames(kind, fx) { return coAnd(PS_TYPES.filter(function (T) { return coChatFx(T.k, kind) === fx; }).map(function (T) { return T.n + 's'; })); }
  // Train: one row a player, None and her seven skills
  function coFocusHtml(c, pr) {
    var ps = coPlayers(c, pr);
    return '<section class="panel" id="coFocus">' + coHead('star', 'Individual focus', 'The pair trains one plan together. A focus moves ' + CO_CTL.foH + ' of her own skill hours a week onto one skill, taken evenly from her other skills. Her load, energy and injury risk stay the plan\'s.') +
      ps.map(function (p, i) {
        var f = coFoOf(pr, i);
        return '<div class="cofo"><span class="lbn">' + esc(coFirst(p)) + '</span><div class="seg cochips"><button type="button" class="btn' + (f ? ' ghost' : '') + '" data-co="fo" data-i="' + i + '" data-v="" aria-pressed="' + !f + '">None</button>' +
          TRS.map(function (k) { return '<button type="button" class="btn' + (f === k ? '' : ' ghost') + '" data-co="fo" data-i="' + i + '" data-v="' + k + '" aria-pressed="' + (f === k) + '"' + tipA(SKL[k], coFirst(p) + ' is at ' + p.s[k] + ', with a ceiling near ' + p.cp[k] + '.') + '>' + SKL[k] + '</button>'; }).join('') + '</div></div>';
      }).join('') + '</section>';
  }
  function coGpHtml(c, pr) {
    var held = coDayHeld(c);
    return '<section class="panel" id="coGp">' + coHead('flag', 'Match plan', 'What the pair starts every match on, watched or not. "Their call" leaves a setting to the pair, as before. It is a plan the match is played on, point by point, never a bonus: every choice gives something up. You can still change it in a watched match at a time-out or between sets.' + (held ? ' Locked while a match is waiting.' : '')) +
      CO_TALK.map(function (R) {
        var v = coGpOf(pr, R[0]);
        return '<div class="corow cogp"><span class="mini tt" tabindex="0"' + tipA(R[1], R[2] + ' ' + R[3].map(function (o) { return o[1] + ': ' + o[2]; }).join(' ')) + '>' + R[1] + '</span><div class="seg cochips"><button type="button" class="btn' + (v ? ' ghost' : '') + '" data-co="gp" data-k="' + R[0] + '" data-v="" aria-pressed="' + !v + '"' + (held ? ' disabled' : '') + '>Their call</button>' +
          R[3].map(function (o) { return '<button type="button" class="btn' + (v === o[0] ? '' : ' ghost') + '" data-co="gp" data-k="' + R[0] + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '"' + (held ? ' disabled' : '') + tipA(o[1], o[2]) + '>' + o[1] + '</button>'; }).join('') + '</div></div>';
      }).join('') + '</section>';
  }
  // Calendar: one event's entry for the pair on show
  function coEntHtml(c, pr, e) {
    var v = coEntOf(pr, e.key), open = coEntOpen(c, e) && !coDayHeld(c), cost = CO_CAR.trv[e.tier] || 0, tour = !!WD_TOUR[e.tier], top = tour || e.tier === 'nationals' || e.tier === 'ncaa';
    if (e.tier === 'dual') return '';   // a dual is the whole team's: nobody enters it or sits it out
    if (!open) return v && !e.done ? '<span class="mini coentv">' + (v > 0 ? 'Entered' : 'Sitting out') + '</span>' : '';
    var b = function (val, lbl, tip, off) { return '<button type="button" class="btn' + (v === val ? '' : ' ghost') + '" data-co="ent" data-k="' + e.key + '" data-v="' + val + '" aria-pressed="' + (v === val) + '"' + (off ? ' disabled' : '') + tipA(lbl, tip) + '>' + lbl + '</button>'; };
    return '<div class="seg cochips coent" role="group" aria-label="Entry for ' + esc(e.name) + '">' +
      b(1, 'Enter', tour ? 'The tour takes teams by their place on its entry list: a place is earned, not entered.' : top ? 'The national event takes the teams at its level: a place there is earned, not entered.' : 'They play it for certain, taking one of the field\'s places. ' + (cost ? 'Your trip costs ' + coUsd(cost) + '. ' : '') + 'An event week has no training.', top) +
      b(0, tour ? 'Play' : 'Draw', tour ? 'They play it when the tour\'s entry list has a place for them. Every match costs energy, and a tired pair plays worse.' : 'Leave it to the field\'s own draw: teams near the event\'s level get in, so they may or may not play.') +
      b(-1, 'Sit out', tour ? 'They skip this event and train that week: a light week is how a pro pair gets its energy back.' : 'They stay home and train that week.') + '</div>';
  }
  // a player's page: talks and promises
  function coTalkHtml(c, P, i) {
    var pr = P.pr, p = P.ps[i], st = (pr.st && pr.st[i]) || {}, T = coPs(c, p), wait = coChatIn(c, st), pin = coPmIn(c, st), pm = st.pm, e = coPmEv(c, pr);
    var last = st.tl ? st.tl.split(':') : null, lk = last ? CO_CHAT.filter(function (x) { return x[0] === last[0]; })[0] : null;
    var lastTxt = lk ? 'Last talk: ' + lk[1].toLowerCase() + ', ' + (+last[1] > 0 ? 'and it landed' : +last[1] < 0 ? 'and it fell flat' : 'and she took it fine') + '.' : '';
    return '<section class="panel" id="coTalkP">' + coHead('team', 'Talk to ' + coFirst(p), 'One talk every ' + CO_CTL.chatEvery + ' weeks. How it lands depends on her type: each button says who it suits. It moves her morale (+' + CO_CTL.chat[0] + ' when it lands, +' + CO_CTL.chat[1] + ' when it is fine, ' + CO_CTL.chat[2] + ' when it falls flat) and nothing else.') +
      '<div class="seg cochips">' + CO_CHAT.map(function (x) {
        var fx = coChatFx(T.k, x[0]);
        return '<button type="button" class="btn' + (fx > 0 ? '' : ' ghost') + '" data-co="chat" data-i="' + i + '" data-v="' + x[0] + '"' + (wait ? ' disabled' : '') + tipA(x[1], x[2] + ' Lands with ' + coTypeNames(x[0], 1) + '. Falls flat with ' + coTypeNames(x[0], -1) + '. ' + coFirst(p) + ' is ' + (/^[AEIOU]/.test(T.n) ? 'an ' : 'a ') + T.n + '.') + '>' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="mini cotalkl">' + (wait ? 'Next talk in ' + wait + ' week' + (wait > 1 ? 's' : '') + '. ' : '') + lastTxt + '</div>' +
      '<div class="corow"><span class="tt" tabindex="0"' + tipA('Promises', 'One open promise a player, and a new one ' + CO_CTL.pmEvery + ' weeks after the last. Making one lifts her morale a little and keeping it a little more. Breaking one costs her far more than both, and costs you a point of reputation.') + '>Promises</span><span class="mini">kept <b>' + (st.pk || 0) + '</b> · broken <b>' + (st.pb || 0) + '</b></span></div>' +
      (pm ? '<div class="corow copm"><b>' + (pm.k === 'ev' ? 'She plays the ' + esc(pm.n) : 'A light week') + '</b><span class="mini">' + (pm.k === 'ev' ? 'week ' + (pm.w % 52 || 52) + ': enter the pair on Calendar' : 'by week ' + (pm.by % 52 || 52) + ': 60% of the hours or less, on Train') + '</span></div>' :
        '<div class="seg cochips">' + CO_PM.map(function (x) {
          var can = coPmCan(c, pr, i, x[0]);
          return '<button type="button" class="btn ghost" data-co="pm" data-i="' + i + '" data-v="' + x[0] + '"' + (can ? '' : ' disabled') + tipA(x[1], x[2] + (x[0] === 'ev' ? (e ? ' That is the ' + e.name + ', week ' + e.w + '. Enter the pair on Calendar to be sure of it.' : ' No Regional event is left to promise this season.') : ' A week at 60% of the hours or less, with no event.') + (pin ? ' You can make her a new promise in ' + pin + ' week' + (pin > 1 ? 's' : '') + '.' : '')) + '>' + x[1] + '</button>';
        }).join('') + '</div>') + '</section>';
  }
  // a waiting court: what the coach knows about the other team
  function coReportHtml(c, S) {
    var R = coReport(c, S); if (S.pr2) return '';
    var tip = !R.lv ? 'Your Scouting is too low to know more than their rating. From ' + CO_CTL.rep[0] + ' you learn each player\'s best skill, from ' + CO_CTL.rep[1] + ' her weakest and who to serve, from ' + CO_CTL.rep[2] + ' the numbers.' :
      R.ps.map(function (q) { return q.n + ': best at ' + SKL[q.best].toLowerCase() + (q.v ? ' (' + q.v[0] + ')' : '') + (q.worst ? ', weakest at ' + SKL[q.worst].toLowerCase() + (q.v ? ' (' + q.v[1] + ')' : '') : '') + '.'; }).join(' ') + (R.serve ? ' ' + R.serve + ' is the weaker passer.' : '') + (R.lv < 3 ? ' More Scouting shows more.' : '');
    return '<span class="tt coctr" tabindex="0"' + tipA('Scouting report', tip) + '>' + icon('flag', 10) + ' Scouting report</span>';
  }
