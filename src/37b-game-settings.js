  /* ---------- Game settings (Eli, Dec 17): which career matches she watches, and how long a set is ----------
     Two settings, each with a game default (localStorage 'eli-gs', used by new careers) and an override for the career that is
     open (c.set, absent = follow the default). The standard game is every match, to 21: with both at their defaults nothing
     in the game changes. Opened from Options and from the three-lines menu in Lily's career. */
  // (functions, not variables: the career screen draws during boot, before this part's own lines have run)
  function gsKey() { return 'eli-gs'; }
  function gsDef(k) { return { watch: 'all', len: '21' }[k]; }
  function gsRows() { return [
    { k: 'watch', t: 'Matches you watch', tip: 'Every match: you choose Watch or Sim each time. Big matches only: semifinals, finals, rival matches and matches with a lot at stake open with Watch as the main button; every other match is simulated at once, with a result line, even while the career clock runs. Watch anyway stays on the card. None: the career clock plays every match out for you.', v: [['all', 'Every match'], ['big', 'Big matches only'], ['none', 'None']] },
    { k: 'len', t: 'Set length', tip: 'Points to win a set. 21 is real beach doubles. 15 and 11 make a watched match about a third or half shorter. Skill XP is scaled to match, so a career ends in about the same place, but shorter sets are more upset-prone, so results change. Applies from the next match.', v: [['21', 'To 21 (real)'], ['15', 'To 15'], ['11', 'To 11']] }
  ]; }
  function gsGlobal() { var o = {}; try { o = JSON.parse(localStorage.getItem(gsKey()) || '{}') || {}; } catch (e) {} return o; }
  function gsOk(k, v) { return gsRows().filter(function (r) { return r.k === k; })[0].v.some(function (x) { return x[0] === v; }); }
  function gsDefault(k) { var v = gsGlobal()[k]; return v && gsOk(k, v) ? v : gsDef(k); }
  function gsGet(k, c) { c = c || C.cm; var v = c && c.set && c.set[k]; return v && gsOk(k, v) ? v : gsDefault(k); }
  // the match's length key, shortened when the settings ask. Standard lengths stay exactly as they are.
  function gsLen(key) {
    var v = gsGet('len'); if (v === '21') return key;
    if (key === 'one21' || key === 'one21c') return v === '15' ? 'one15' : 'one11';
    if (key === 'best3' || key === 'cap3') return v === '15' ? 'best3s15' : 'best3s11';
    return key;
  }
  // XP follows the points played: a set to 15 gives 15/21 of the XP per match
  function gsXp(E) { var a = LENS[evLen0(E)], b = LENS[evLen(E)]; return (a.p || 21) / (b.p || 21); }
  // does she watch this match? (a rival, a semifinal or final, or a lot at stake counts as big)
  function gsWatch(c, E) {
    var w = gsGet('watch', c); if (w === 'all') return true; if (w === 'none') return false;
    if (!E || E.done) return true;
    var O = null; try { O = cmNextOpp(); } catch (e) {}
    return evStakes(E).big >= 0.25 || /Semifinal|Final/.test(evRd(E)) || !!(O && O.riv);
  }
  function gsHtml() {
    var c = C.cm, H = '<div class="ptitle px">GAME SETTINGS</div>';
    gsRows().forEach(function (r) {
      var lab = function (v) { return r.v.filter(function (x) { return x[0] === v; })[0][1]; };
      H += '<div class="orow2"><span>' + r.t + infoChip(r.t, r.tip) + '</span><span class="row" style="gap:6px;flex-wrap:nowrap">' +
        '<button type="button" class="btn ghost" data-gs="' + r.k + ':new" aria-label="' + r.t + ' for new careers: ' + lab(gsDefault(r.k)) + '">New careers: <b>' + lab(gsDefault(r.k)) + '</b></button>' +
        (c && !c.retired ? '<button type="button" class="btn ghost" data-gs="' + r.k + ':this" aria-label="' + r.t + ' for this career: ' + (c.set && c.set[r.k] ? lab(c.set[r.k]) : 'follows the default') + '">This career: <b>' + (c.set && c.set[r.k] && gsOk(r.k, c.set[r.k]) ? lab(c.set[r.k]) : 'Game default') + '</b></button>' : '') + '</span></div>';
    });
    return H + '<button type="button" class="btn big" data-gs="close">Done</button>';
  }
  function gsOpen() {
    var el = $('gsPanel');
    if (!el) { el = document.createElement('div'); el.id = 'gsPanel'; el.className = 'card'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Game settings'); document.body.appendChild(el); }
    el.innerHTML = gsHtml(); el.hidden = false; var b = el.querySelector('[data-gs]'); if (b) b.focus();
  }
  function gsClose() { var el = $('gsPanel'); if (el) el.hidden = true; if (C.cm && tab === 'cm') renderCM(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#gsPanel [data-gs]'); if (!b) return;
    var a = b.dataset.gs; if (a === 'close') { gsClose(); return; }
    var p = a.split(':'), r = gsRows().filter(function (x) { return x.k === p[0]; })[0], vs = r.v.map(function (x) { return x[0]; });
    if (p[1] === 'new') {
      var g = gsGlobal(); g[p[0]] = vs[(vs.indexOf(gsDefault(p[0])) + 1) % vs.length]; try { localStorage.setItem(gsKey(), JSON.stringify(g)); } catch (x) {}
    } else if (C.cm) {   // game default, then each value in turn, then back to the default
      var c = C.cm, cur = c.set && c.set[p[0]] && gsOk(p[0], c.set[p[0]]) ? c.set[p[0]] : '', i = cur ? vs.indexOf(cur) + 1 : 0;
      c.set = c.set || {}; if (i >= vs.length) delete c.set[p[0]]; else c.set[p[0]] = vs[i]; save();
    }
    $('gsPanel').innerHTML = gsHtml(); var nb = $('gsPanel').querySelector('[data-gs="' + a + '"]'); if (nb) nb.focus();
  });
  document.addEventListener('keydown', function (e) { var el = $('gsPanel'); if (e.key === 'Escape' && el && !el.hidden) { e.stopPropagation(); gsClose(); } }, true);
