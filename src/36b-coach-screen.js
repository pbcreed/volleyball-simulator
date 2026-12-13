  /* ---------- coach mode: the Coach tab (docs/coach-mode.md). Draws from c.coach and the world; changes them only through src/36a. ---------- */
  var coDivSel = '';
  function coTypeL(p) { return (CM_ARCH[WD_ARCH[p.a]] || CM_ARCH.allround).l; }
  function coOddsTxt(o) { return o >= 1 ? 'She will say yes' : 'About ' + Math.max(1, Math.round(o * 10)) + ' in 10 say yes'; }
  function coCard(W, p) {
    return '<div class="pcard">' + sprC(cmWdLook(p), tok('--up'), 'idle', 'big', 1, 1) + '<div class="pinfo"><div class="dname">' + esc(p.n) + '</div><div class="mini">Age ' + (W.y - p.by) + ' · ' + coTypeL(p) + '</div><div class="ovrbig px">' + Math.round(cmOvr(p.s)) + '<small>OVR</small></div></div></div>' +
      '<div class="sk7">' + SK.map(function (k) { return '<span class="tt" tabindex="0"' + tipA(SKL[k], 'Now ' + p.s[k] + '. Her ceiling is about ' + p.cp[k] + '.') + '>' + SKL[k].slice(0, 3) + '<b>' + p.s[k] + '</b></span>'; }).join('') + '</div>';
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
      var ps = coPlayers(c, co.pairs[0]);
      return (ps ? '<section class="panel">' + head('Your pair', 'Coach ' + co.n + '\'s pair since ' + co.pairs[0].y0 + ', playing ' + wdDiv(W.y - ps[0].by) + '. Training and events come with the next update.') + '<div class="copair">' + ps.map(function (p) { return '<div class="coP">' + coCard(W, p) + '</div>'; }).join('') + '</div></section>' : '') + coHistHtml(co);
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
    else if (a === 'ask') { var y = coAsk(c, +b.dataset.id); if (y == null) return; sfx('blip', y ? 1 : 0.5); }
    else return;
    save(); renderCM();
  });
