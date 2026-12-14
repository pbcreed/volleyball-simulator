  /* ---------- Coach Mode: its own game mode (Eli, 2026-12-13: "an entirely separate game mode", "fully separate world").
     The coach's career is C.co = { v, year, week, day, seed, world, coach }: its own save slot, its own player world (src/17)
     and its own calendar. Lily is not in this world and her career (C.cm) is never read or written here. The rules in
     src/36a take a career `c` with a world, a date and a coach seat, so they run on C.co unchanged; src/36b draws the panels. ---------- */
  var CO_MODE_V = 1, coBusy = false, coEraseAt = 0;
  var CO_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  // a new coach: a fresh world from its own seed, with last season played out so entry lists and rankings have history
  function coNew(name, seed) {
    var c = { v: CO_MODE_V, year: CM_Y0, week: 1, day: 0, seed: seed == null ? newSeed() : seed };
    c.world = cmWorldMake(c, c.seed);
    coStart(c, name);
    C.co = c; return c;
  }
  // one day on. 'need': the pair's match waits (only with "Stop for their matches" on). On Sunday night the world plays
  // the week's events (the pair's own matches by the engine), then the pair trains; week 52 rolls the season.
  function coStepDay(c) {
    if (!coHas(c)) return 'none';
    if (coWaits(c)) return 'need';
    coSettle(c);
    if (c.day < 6) { c.day++; return 'day'; }
    wdWeek(c.world, c.year, c.week, null, null, coPlayFn(c));
    coWeek(c);
    c.day = 0; c.week++;
    if (c.week > 52) { c.year++; c.week = 1; wdSeason(c.world, c.year); }
    return 'week';
  }
  // to the next Monday, or to the pair's match if it waits first
  function coStepWeek(c) { var r = 'day', n = 0; while (r === 'day' && n++ < 8) r = coStepDay(c); return r; }
  // a coach seat saved inside a Lily career (the Dec 13 builds, before Coach Mode was its own mode): the pair goes back
  // to being world players and the seat is removed. Called once from the save repairs (src/31 migrate).
  function coSeatOut(c) {
    if (c.coach && c.coach.pairs && c.world) c.coach.pairs.forEach(function (pr) { [pr.a, pr.b].forEach(function (id) { var p = wdById(c.world, id); if (p) { fpDrop(p); delete p.co; } }); });
    delete c.coach;
  }
  function coModeHtml() {
    var c = C.co, head = function (t, tip) { return '<div class="ptitle px">' + icon('flag', 12) + ' <span class="tt" tabindex="0"' + tipA(t, tip) + '>' + t.toUpperCase() + '</span></div>'; };
    if (!c || !coHas(c)) return '<section class="panel">' + head('Coach Mode', 'Your own career as a coach, in its own world of players. It starts with one junior pair you ask yourself: plan their training week, follow their events, watch their matches and talk to them at time-outs and between sets. Lily\'s career is a different mode and is not touched.') +
      '<div class="costart"><input type="text" id="coName" maxlength="20" placeholder="Your name" aria-label="Your name as a coach" autocomplete="off"><button type="button" class="btn" data-co="new">Start coaching</button></div></section>';
    var w = coWaits(c), co = c.coach, ev = wdEvents(c.year, c.week).length;
    return '<section class="panel cotop"><div class="corow"><b>Coach ' + esc(co.n) + '</b><span class="mini tt" tabindex="0"' + tipA('The calendar', 'Days pass when you press a button. Events are played on Saturday; at the end of Sunday the week\'s results come in and your pair\'s training week is counted.' + (ev ? ' This week has ' + ev + ' event' + (ev > 1 ? 's' : '') + ' somewhere in the world.' : '')) + '>' + CO_DAYS[cmDay(c)] + ' · week ' + c.week + ' · ' + c.year + '</span>' +
      '<button type="button" class="btn ghost" data-co="day"' + (w || coBusy ? ' disabled' : '') + '>Next day</button><button type="button" class="btn" data-co="week"' + (w || coBusy ? ' disabled' : '') + '>Next week</button></div>' +
      (w ? '<div class="mini conote">Your pair plays: ' + esc(w.ev) + '. The calendar waits.</div>' : '') + '</section>' +
      coPanels(c) +
      '<div class="seg cochips coerase"><button type="button" class="btn ghost" data-co="erase">' + (Date.now() - coEraseAt < 4000 ? 'Press again to erase this coach' : 'Start over') + '</button></div>';
  }
  function renderCO() {
    var R = $('coRoot'); if (!R) return;
    R.classList.toggle('watching', !!coBusy);
    $('coScreen').innerHTML = coModeHtml(); sprFlush();
  }
  function coModeAct(a, b) {
    var c = C.co;
    if (a === 'new') { if (c && coHas(c)) return; coNew(($('coName') || {}).value); sfx('blip', 0.8); }
    else if (a === 'erase') { if (coBusy) return; if (Date.now() - coEraseAt < 4000) { C.co = null; coEraseAt = 0; } else { coEraseAt = Date.now(); renderCO(); return; } }
    else if (!c || coBusy) return;
    else if (a === 'day') { coStepDay(c); sfx('blip', 0.5); }
    else if (a === 'week') { coStepWeek(c); sfx('blip', 0.6); }
    save(); renderCO();
  }
