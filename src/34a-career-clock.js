
  /* ---------- Lily's career clock (Eli's picks, Dec 9 2026: 2B, 3B, 6B, 8A; days since step 3) ----------
     A clock that runs on its own with pause and three speeds. It holds NO game rules: each tick asks the career for one day
     of Continue (cmStepDay, src/34), and when Sunday ends for the week (cmStepWeek), so a career played on the clock is the
     career Continue gives. Speed only decides WHEN the next day is asked for, never what happens in it. The day of the week
     is in the save (c.day); the speed and the list of stops are kept on this device ('eli-cm-clock'). A career opens paused. */
  var CLK_KEY = 'eli-cm-clock', CLK_MS = [700, 250, 80];
  var CLK_STOPS = [
    ['inj', 'Injury or recovery', 'Stop when Lily gets hurt, and again when she is cleared to play.'],
    ['ab', 'Ability ready', 'Stop when a new [[ability]] is ready to learn.'],
    ['energy', 'Low energy', 'Stop when her [[energy]] drops under 25.'],
    ['news', 'Big news', 'Stop for headline news, such as a title or a birthday.']
  ];
  var CLK = { on: false, sp: 2, acc: 0, t: 0, held: '', why: '', open: false, down: false, stops: { inj: true, ab: true, energy: true, news: false } };
  (function () {
    try {
      var o = JSON.parse(localStorage.getItem(CLK_KEY) || 'null'); if (!o) return;
      if (o.sp >= 1 && o.sp <= 3) CLK.sp = Math.round(o.sp);
      if (o.stops) CLK_STOPS.forEach(function (s) { if (typeof o.stops[s[0]] === 'boolean') CLK.stops[s[0]] = o.stops[s[0]]; });
    } catch (e) {}
  })();
  function clkKeep() { try { localStorage.setItem(CLK_KEY, JSON.stringify({ sp: CLK.sp, stops: CLK.stops })); } catch (e) {} }
  // why time can't move right now ('' = it can). The clock waits and carries on by itself once this clears.
  function clkHeld(c) {
    if (!c || c.retired) return 'No career';
    if (cmBusy) return 'A match is on';
    var nd = cmNeedsYou(c); if (nd && !(c.ev && !c.ev.done && !c.pending)) return nd;   // a match day isn't a wait: the live box plays it (below)
    if (c.ev && c.ev.done) return 'Event result';
    if (cmSpecDue(c)) return 'Specialization pick';
    if (c.storyAfter || c.recap) return 'A message';
    if (tab !== 'cm' || !$('menu').hidden || document.hidden) return 'Away from the career';
    if (DD || TIPS.sheet.length || ASK.open || WD.tgt || (GUIDE && GUIDE.i >= 0)) return 'A panel is open';
    return '';
  }
  function clkDayNow(c) { return cmDay(c); }
  function clkWhyTxt() { var s = CLK_STOPS.filter(function (x) { return x[0] === CLK.why; })[0]; return s ? s[1] : ''; }
  function clkLabel(c) { return !CLK.on ? 'Paused' : CLK.held ? 'Waiting' : BOX ? 'Match' : CM_DAYN[clkDayNow(c)]; }
  function clkTip(c) {
    if (CLK.on && CLK.held) return 'Waiting on: ' + CLK.held + '. The clock carries on by itself after that.';
    return (CLK.on ? '' : 'Paused' + (CLK.why ? ' for: ' + clkWhyTxt() : '') + '. ') + CM_DAYL[cmDay(c)] + ', week ' + c.week + ' of 52, ' + cmMon(c.week) + ' ' + c.year + '. The week\'s training and news arrive when Sunday ends. Space pauses and 1 to 3 set the speed.';
  }
  function clkHtml(c) {
    var d = clkDayNow(c), pips = '';
    CLK.held = CLK.on ? clkHeld(c) : '';
    for (var i = 0; i < 7; i++) pips += '<i' + (i <= d ? ' class="on"' : '') + '></i>';
    return '<div class="clk' + (CLK.on ? ' run' : '') + (CLK.held ? ' held' : '') + '" data-clk>' +
      '<span class="clkd" tabindex="0"' + tipA('Clock', clkTip(c)) + '><b data-clkl>' + clkLabel(c) + '</b><span class="clkp" aria-hidden="true">' + pips + '</span></span>' +
      '<button type="button" class="clkb clkgo" data-act="clkgo" aria-pressed="' + CLK.on + '" aria-label="Run the clock"' + tipA('Run or pause', 'Time passes by itself while this is on. It always stops for an event Lily can enter, a decision or a result.') + '>' + (CLK.on ? '&#10074;&#10074;' : '&#9654;') + '</button>' +
      [1, 2, 3].map(function (n) { return '<button type="button" class="clkb" data-act="clksp" data-v="' + n + '" aria-pressed="' + (CLK.sp === n) + '" aria-label="Speed ' + n + '"' + tipA('Speed ' + n, ['A week in about 5 seconds.', 'A week in about 2 seconds.', 'A week in about half a second.'][n - 1] + ' Speed never changes what happens.') + '>' + n + '</button>'; }).join('') +
      '<button type="button" class="clkb clko" data-act="clkopt" aria-expanded="' + CLK.open + '"' + tipA('Stops', 'Choose what else pauses the clock. Events she can enter, decisions and results always do.') + '>Stops</button>' +
      '<div class="clkpop" role="group" aria-label="Stops"' + (CLK.open ? '' : ' hidden') + '>' + CLK_STOPS.map(function (s) { return '<button type="button" class="clks" role="switch" data-act="clkstop" data-k="' + s[0] + '" aria-checked="' + !!CLK.stops[s[0]] + '"' + tipA(s[1], s[2]) + '><span>' + s[1] + '</span><b>' + (CLK.stops[s[0]] ? 'On' : 'Off') + '</b></button>'; }).join('') + '</div></div>';
  }
  // day ticks and button presses change the clock in place: rebuilding it would swallow a click that is half way down
  function clkDraw() {
    var c = C.cm, R = document.querySelectorAll('#cmHud [data-clk]'); if (!c) return;
    Array.prototype.forEach.call(R, function (el) {
      var d = clkDayNow(c), L = el.querySelector('[data-clkl]'), go = el.querySelector('.clkgo'), dd = el.querySelector('.clkd'), pop = el.querySelector('.clkpop');
      el.classList.toggle('run', CLK.on); el.classList.toggle('held', !!CLK.held);
      if (L.textContent !== clkLabel(c)) L.textContent = clkLabel(c);
      dd.setAttribute('data-tip', clkTip(c));
      Array.prototype.forEach.call(el.querySelectorAll('.clkp i'), function (p, i) { p.className = i <= d ? 'on' : ''; });
      if (go.getAttribute('aria-pressed') !== String(CLK.on)) { go.setAttribute('aria-pressed', CLK.on); go.innerHTML = CLK.on ? '&#10074;&#10074;' : '&#9654;'; }
      Array.prototype.forEach.call(el.querySelectorAll('[data-act="clksp"]'), function (b) { b.setAttribute('aria-pressed', +b.dataset.v === CLK.sp); });
      el.querySelector('.clko').setAttribute('aria-expanded', CLK.open); pop.hidden = !CLK.open;
      Array.prototype.forEach.call(pop.querySelectorAll('.clks'), function (b) { var on = !!CLK.stops[b.dataset.k]; b.setAttribute('aria-checked', on); b.querySelector('b').textContent = on ? 'On' : 'Off'; });
    });
  }
  function clkSet(on) {
    var c = C.cm; if (!c || c.retired) on = false;
    if (on === CLK.on) return;
    CLK.on = on; CLK.t = Date.now(); CLK.acc = 0; CLK.held = on ? clkHeld(c) : '';
    if (on) CLK.why = ''; else if (c) save();   // pausing writes the account copy now (6B)
    clkDraw(); if (BOX) boxDraw();
  }
  function clkAct(a, b) {
    if (a === 'clkgo') clkSet(!CLK.on);
    else if (a === 'clksp') { CLK.sp = clamp(+b.dataset.v || 2, 1, 3); CLK.acc = 0; clkKeep(); }
    else if (a === 'clkopt') CLK.open = !CLK.open;
    else if (a === 'clkstop' && b.dataset.k in CLK.stops) { CLK.stops[b.dataset.k] = !CLK.stops[b.dataset.k]; clkKeep(); }
    clkDraw();
  }
  // Sunday is over: one week of Continue, with the player's own list of stops
  function clkWeek(c) {
    var pre = cmSnap(), s0 = cmStop0(c), F = document.activeElement, fa = F && F.closest && F.closest('#cmHud') ? [F.getAttribute('data-act'), F.getAttribute('data-v')] : null;
    CM = c;
    var why = cmStepWeek(c, s0, CLK.stops);
    CLK.acc = 0;
    if (why === 'need') cmTab = 'home';
    else if (why) { CLK.on = false; CLK.why = why; if (why === 'ab') { cmTab = 'train'; cmSubV = 'abil'; } }
    cmAch(); save(CLK.on); renderCM(); cmPost(pre);
    if (fa && fa[0]) { var nb = document.querySelector('#cmHud [data-act="' + fa[0] + '"]' + (fa[1] ? '[data-v="' + fa[1] + '"]' : '')); if (nb) nb.focus(); }
  }
  // the top bar again (energy moves by the day since step 5), keeping the focus on the clock's button
  function clkHud(c) {
    var F = document.activeElement, fa = F && F.closest && F.closest('#cmHud') ? [F.getAttribute('data-act'), F.getAttribute('data-v')] : null;
    $('cmHud').innerHTML = cmHudHtml(); sprFlush(); clkDraw();   // sprFlush draws her portrait: without it the bar's avatar stayed blank while the clock ran
    if (fa && fa[0]) { var nb = document.querySelector('#cmHud [data-act="' + fa[0] + '"]' + (fa[1] ? '[data-v="' + fa[1] + '"]' : '')); if (nb) nb.focus(); }
  }
  // Monday to Saturday: the day's rules, then the next day. Saturday waits if there is an event she can enter.
  function clkDayStep(c) {
    CM = c;
    var why = cmStepDay(c, cmStop0(c), CLK.stops);
    if (why === 'need') { cmTab = 'home'; save(true); renderCM(); }
    else if (why) { CLK.on = false; CLK.why = why; save(); renderCM(); }
    else { clkHud(c); cmDaysDraw(); trXpLive(); }
  }
  function clkTick() {
    var c = C.cm, now = Date.now(), dt = Math.min(now - CLK.t, 250); CLK.t = now;
    if (!CLK.on) return;
    if (!c || c.retired) { CLK.on = false; return; }
    if (CLK.down) return;   // a press is half way down: a redraw now would swallow the click
    var h = clkHeld(c); if (h !== CLK.held) { CLK.held = h; clkDraw(); if (h && BOX) boxDraw(); }   // draw the box when the hold starts, not on every tick (that rebuilt it 25 times a second)
    if (h) return;
    if (c.ev && !c.ev.done) { clkBoxTick(c, dt); return; }
    CLK.acc += dt; var per = CLK_MS[CLK.sp - 1]; if (CLK.acc < per) return;
    CLK.acc = Math.min(CLK.acc - per, per);
    if (cmDay(c) >= 6) clkWeek(c); else clkDayStep(c);
  }
  setInterval(clkTick, 40);
  document.addEventListener('visibilitychange', function () { if (document.hidden && CLK.on) clkSet(false); });   // a hidden game never plays on by itself
  $('cmRoot').addEventListener('pointerdown', function () { CLK.down = true; });
  ['pointerup', 'pointercancel'].forEach(function (k) { window.addEventListener(k, function () { CLK.down = false; }); });
  document.addEventListener('click', function (e) { if (CLK.open && !(e.target.closest && e.target.closest('[data-clk]'))) { CLK.open = false; clkDraw(); } });
  document.addEventListener('keydown', function (e) {
    var c = C.cm, k = e.key, t = e.target;
    if (!c || c.retired || tab !== 'cm' || cmBusy || !$('menu').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (t && t.closest && t.closest('input, select, textarea, button, a, summary, [role="dialog"], #arena')) return;
    if (k === ' ') { e.preventDefault(); clkSet(!CLK.on); }
    else if (k === '1' || k === '2' || k === '3') { CLK.sp = +k; CLK.acc = 0; clkKeep(); clkDraw(); }
  });

  /* ---------- the live score box (career clock step 6, Eli's pick 4C) ----------
     While the clock runs through a match day, Lily's match plays in a small box: the score moves rally by rally, and
     "Watch from here" opens the full match at that rally. The box's match IS the watched match: the same recipe as Watch
     (cmPlay's L, with abilities firing on their own, as nobody is coaching) and a seed from the career's fixed dice. It is
     simulated once when the box starts, kept as the watched-match save (src/30c) with a checkpoint after every rally,
     and joined through the same resume path a reload uses (mresMaybe). Left alone, it ends with the result counted as a
     watched match's would be. Pausing the clock pauses the box. Closing the game mid-box reopens the match where it was. */
  var BOX = null, BOX_MS = [1500, 700, 250];
  function cmBoxStart(L) {
    var o = cmWatchOpts(L), keep = mresSnap(o), M = seededSim(o.us, o.them, o.fmt, o.plan, o.len);
    mresBegin(keep, M); MRES.plan = mresClone(o.plan);
    BOX = { M: M, o: o, k: 0, acc: 0, end: 0, c: C.cm };
    save(); renderCM();
  }
  // a box whose career was closed, or whose event ended another way, is dropped (its saved match record decides what reopens)
  function boxStale() { if (BOX && (BOX.c !== C.cm || !C.cm.ev || C.cm.ev.done)) BOX = null; }
  function boxSave() { if (!BOX || !MRES || MRES_M !== BOX.M) return; MRES.k = BOX.k; MRES.cp = mresCp(BOX.k ? BOX.M.rallies[BOX.k - 1] : null); mresWrite(); }
  // the match is over (or skipped to its end): the result counts as a watched match's
  function cmBoxEnd() {
    var B = BOX; if (!B) return; BOX = null; boxDraw();
    CM = C.cm; B.o.onDone(B.M);
    cmAch(); save(); renderCM();
  }
  // into the full match, at the rally the box has reached
  function cmBoxWatch() {
    var B = BOX; if (!B) return;
    boxSave(); BOX = null; MRES = null; MRES_M = null; boxDraw();
    mresMaybe();
    if (!cmBusy) { BOX = B; cmBoxEnd(); }   // couldn't open it here: count the result instead
  }
  function boxHtml() {
    var B = BOX, M = B.M, k = B.k, r = k ? M.rallies[k - 1] : null, o = B.o;
    var sc = r ? r.score : [0, 0], set = r ? r.set : 0, done = M.sets.filter(function (s, i) { return i < set; }).map(function (s) { return s[0] + '-' + s[1]; });
    var fin = k >= M.rallies.length, last = M.sets[M.sets.length - 1];
    if (fin) { sc = last; done = M.sets.slice(0, -1).map(function (s) { return s[0] + '-' + s[1]; }); }
    return '<div class="lbt"><span class="lbl">' + (fin ? (M.res === 'W' ? 'WON' : 'LOST') : CLK.on ? 'LIVE' : 'PAUSED') + '</span><span class="lbe">' + esc(o.evName || '') + '</span></div>' +
      '<div class="lbs"><span class="lbn">' + esc(o.usLabel) + '</span><b>' + sc[0] + ' - ' + sc[1] + '</b><span class="lbn">' + esc(o.themLabel.replace(/ \(.*\)$/, '')) + '</span></div>' +
      '<div class="lbx">Set ' + (fin ? M.sets.length : set + 1) + (done.length ? ' · ' + done.join(', ') : '') + '</div>' +
      (fin ? '' : '<div class="lbb"><button type="button" class="btn big gobtn" data-act="boxwatch"' + tipA('Watch from here', 'Open the full match at this rally. Until then Lily plays it on her own, and her abilities fire by themselves.') + '>Watch from here</button><button type="button" class="btn ghost" data-act="boxend"' + tipA('Skip to result', 'Play the rest of this match at once. It is the same match either way.') + '>Skip</button></div>');
  }
  function boxDraw() {
    var el = $('liveBox'); if (!el) { el = document.createElement('div'); el.id = 'liveBox'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Live match'); $('cmRoot').appendChild(el); }
    boxStale(); var on = !!BOX && tab === 'cm' && !cmBusy && $('menu').hidden;
    el.hidden = !on; $('cmRoot').classList.toggle('boxon', on); if (!on) return;
    var F = document.activeElement, fa = F && el.contains(F) ? F.getAttribute('data-act') : null;
    el.innerHTML = boxHtml();
    if (fa) { var nb = el.querySelector('[data-act="' + fa + '"]'); if (nb) nb.focus(); }
  }
  // one clock tick on a match day
  function clkBoxTick(c, dt) {
    boxStale();
    if (!BOX) { CM = c; if (!gsWatch(c, c.ev)) { cmPlay(false); return; } cmDice(c, function () { cmPlay('box'); }); return; }   // a match she isn't set to watch is played out at once (Game settings)
    var M = BOX.M;
    if (BOX.k >= M.rallies.length) { BOX.end += dt; if (BOX.end > 1500) cmBoxEnd(); return; }
    BOX.acc += dt; var per = BOX_MS[CLK.sp - 1]; if (BOX.acc < per) return;
    BOX.acc = Math.min(BOX.acc - per, per); BOX.k++; boxSave(); boxDraw();
  }
  $('cmRoot').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#liveBox [data-act]'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.act === 'boxwatch') cmBoxWatch(); else if (b.dataset.act === 'boxend') cmBoxEnd();
  }, true);
