  /* ---------- Coach Mode: its own game mode (Eli, 2026-12-13: "an entirely separate game mode", "fully separate world").
     The coach's career is C.co = { v, year, week, day, seed, world, coach }: its own save slot, its own player world (src/17)
     and its own calendar. Lily is not in this world and her career (C.cm) is never read or written here. The rules in
     src/36a take a career `c` with a world, a date and a coach seat, so they run on C.co unchanged; src/36b draws the panels. ---------- */
  var CO_MODE_V = 1, coBusy = false, coEraseAt = 0;
  var CO_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  // a new coach: a fresh world from its own seed, with last season played out so entry lists and rankings have history
  function coNew(name, seed, mk) {
    var c = { v: CO_MODE_V, year: CM_Y0, week: 1, day: 0, seed: seed == null ? newSeed() : seed };
    c.world = cmWorldMake(c, c.seed);
    coStart(c, name, mk);   // mk: the coach's sheet { bg, at, ls } (src/36a coSetup); without one the coach is a plain 6 in everything
    C.co = c; return c;
  }
  // one day on. 'need': the pair's match waits (only with "Stop for their matches" on). On Sunday night the world plays
  // the week's events (the pair's own matches by the engine), then the pair trains; week 52 rolls the season.
  function coStepDay(c) {
    if (!coHas(c)) return 'none';
    if (coWaits(c)) return 'need';
    if (coDayOn(c)) coCommit(c);   // a match day left open with nothing waiting (a save from an older build whose bracket has since changed): close it
    coSettle(c);
    if (c.day < 6) { c.day++; return 'day'; }
    wdWeek(c.world, c.year, c.week, null, coProSit(c), coPlayFn(c), null, coEntFn(c));
    coWeek(c);
    c.day = 0; c.week++;
    if (c.week > 52) { c.year++; c.week = 1; wdSeason(c.world, c.year); coCarYear(c); }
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
  /* ---- the shell (overhaul Stage 1, Eli 2026-12-14: "Make the ui look nice. Match it with lily's career"): Lily's frame
     (src/34 shEnsure: top bar, tabs, screen, inbox) and Lily's styles (the style rules name both roots), with the youth look
     for a juniors coach. The tabs' screens are src/36b. Nothing here is a rule of the game. ---- */
  var coTab = 'home';
  var CO_TABS = [['home', 'Home', 'home'], ['squad', 'Squad', 'team'], ['train', 'Train', 'train'], ['recruit', 'Recruit', 'flag'], ['cal', 'Calendar', 'cal'], ['office', 'Office', 'cup']];
  function coStartHtml() {
    return '<section class="panel">' + coHead('flag', 'Coach Mode', 'Your own career as a coach, in its own world of players. It starts with one junior pair you ask yourself: plan their training week, follow their events, watch their matches and talk to them at time-outs and between sets. Lily\'s career is a different mode and is not touched.') +
      coMakeHtml(true) + '</section>';
  }
  // what Continue runs to
  function coStopTxt(c) { if (!c.coach.pairs.length) return 'next week'; var nx = coNextEv(c); return nx ? nx.name + (nx.inW ? ' · ' + nx.inW + ' wk' + (nx.inW > 1 ? 's' : '') : ' · this week') : 'the new season'; }
  function coContBtn(c) {
    var w = coWaits(c), nd = w ? 'Match day' : '', ns = coStopTxt(c);
    return '<button type="button" class="contb' + (nd ? ' need' : '') + '" data-co="cont"' + (coBusy ? ' disabled' : '') + tipA('Continue', nd ? 'Your pair\'s match waits for you. Continue takes you to it.' : 'Skips ahead week by week and stops at: ' + ns + '. It also stops sooner for a match day, an injury, or when your pair moves on.') + '><span>' + (nd ? 'Go to it' : 'Continue') + ' &#9656;</span><small>' + esc(nd ? 'Needs you: ' + nd : 'Stops at: ' + ns) + '</small></button>';
  }
  function coHudHtml(c) {
    var co = c.coach, P = coPair0(c), nx = coNextEv(c), np = co.pairs.length, tot = co.pairs.reduce(function (a, pr) { return [a[0] + (pr.w || 0), a[1] + (pr.l || 0)]; }, [0, 0]);
    var av = '<span class="mav px coav" aria-hidden="true">' + esc(co.n.charAt(0).toUpperCase()) + '</span>', job = coJobL(c) + (coIsCol(c) ? ', ' + esc(coSchoolN(c)) : ' · since ' + co.y0);
    var pairT = np > 1 ? np + ' pairs' : P ? esc(coFirst(P.ps[0]) + ' + ' + coFirst(P.ps[1])) : 'None', date = cmMon(c.week) + ' ' + c.year;
    var pairsTip = co.pairs.map(function (pr) { var ps = coPlayers(c, pr); return ps ? ps[0].n + ' and ' + ps[1].n + ', ' + coDivL(c, ps[0]) + ', since ' + pr.y0 : ''; }).filter(function (x) { return x; }).join('\n');
    if (LAY() === 'phone') {
      var all = job + '\n' + coCarLines(c) + '\n' + (np > 1 ? 'Pairs:\n' + pairsTip : 'Pair: ' + (P ? P.ps[0].n + ' and ' + P.ps[1].n + ', ' + coDivL(c, P.ps[0]) : 'none yet')) + '\nMatches ' + tot[0] + '-' + tot[1] + (nx ? '\nNext event: ' + nx.name + (nx.inW ? ', in ' + nx.inW + ' wk' + (nx.inW > 1 ? 's' : '') : ', this week') : '') + '\nWeek ' + c.week + ' · ' + date;
      return '<div class="pstrip tt" tabindex="0"' + tipA('Coach ' + co.n, all) + '>' + av + '<span class="psm"><b>Coach ' + esc(co.n) + '</b><br><span>Wk ' + c.week + ' · ' + date + '</span></span><span class="psr">' + pairT + '<br>' + tot[0] + '-' + tot[1] + '</span><span class="psv" aria-hidden="true">&#9662;</span></div>' + (coBusy ? '' : '<div class="phone-cont">' + cokHtml(c) + coContBtn(c) + '</div>');
    }
    var chips = [
      bChip(np > 1 ? 'Pairs' : 'Pair', np > 1 ? String(np) : pairT, np > 1 ? 'Your pairs' : 'Your pair', np > 1 ? pairsTip : P ? P.ps[0].n + ' and ' + P.ps[1].n + ', playing ' + coDivL(c, P.ps[0]) + ' since ' + P.pr.y0 + '.' : coIsCol(c) ? 'No pair this season.' : 'No pair yet. Sign two players on Recruit.'),
      bChip('Matches', tot[0] + '-' + tot[1], 'Matches', 'Your pairs\' own matches, won and lost.'),
    ].concat(coCarChips(c)).concat([
      bChip('Next', nx ? esc(nx.name) : 'None', 'Next event', nx ? (nx.inW ? 'In ' + nx.inW + ' week' + (nx.inW > 1 ? 's' : '') : 'This Saturday') + '. The season is on Calendar.' : 'No event is left for your pairs this season.'),
      bChip('Wk ' + c.week, date, 'Calendar', 'Week ' + c.week + ' of 52.')
    ]);
    return '<div class="bbar"><div class="bwho">' + av + '<div><div class="bnm">Coach ' + esc(co.n) + '</div><div class="bsub">' + job + '</div></div></div><div class="bchips">' + chips.join('') + '</div>' + cokHtml(c) + coContBtn(c) + '</div>';
  }
  function coWatchList(c) {
    var L = [], at = 'data-co', co = c.coach, P = coPair0(c), w = coWaits(c), nx = coNextEv(c);
    if (w) L.push(wlItem('Match day', esc(w.ev), at, 'home', 'hot'));
    if (!P && coIsCol(c)) L.push(wlItem('No pair', 'Until the new season', at, 'squad', 'warn'));
    else if (!P) L.push(coPairable(c).length ? wlItem('No pair yet', 'Two can be paired', at, 'squad', 'hot') : wlItem('No pair yet', co.yes.length ? co.yes.length + ' signed' : 'Sign two players', at, 'recruit', 'warn'));
    else co.pairs.forEach(function (pr) {
      var ps = coPlayers(c, pr); if (!ps) return; var V = coPlanView(c, pr);
      ps.forEach(function (p, i) { var st = V.st[i]; if (st.inj) L.push(wlItem(esc(coFirst(p)) + ' is hurt', 'Out ' + st.inj + ' wk' + (st.inj > 1 ? 's' : ''), at, 'squad', 'hot')); else if (st.e < 30) L.push(wlItem(esc(coFirst(p)) + ': low energy', Math.round(st.e) + ' of 100', at, 'train', 'warn')); });
    });
    if (P && coPairable(c).length && co.pairs.length < coPairsMax(c)) L.push(wlItem('A new pair', 'Two can be paired', at, 'squad', 'warn'));
    L.push(coPlanNudge(c));   // a season not planned, a goal not agreed (src/36m)
    if (nx && !w) L.push(wlItem(esc(nx.name), nx.inW ? 'in ' + nx.inW + ' wk' + (nx.inW > 1 ? 's' : '') : 'this Saturday', at, 'cal'));
    return L.join('');
  }
  function coNavHtml(c) {
    var ph = LAY() === 'phone', dot = coWaits(c) ? 'home' : coOfferOf(c) ? 'office' : !c.coach.pairs.length && !coIsCol(c) ? 'recruit' : '';
    return CO_TABS.map(function (n) { return '<button type="button" class="nb' + (coTab === n[0] ? ' on' : '') + '" data-co="tab" data-v="' + n[0] + '"' + (coTab === n[0] ? ' aria-current="page"' : '') + '>' + icon(n[2], ph ? 18 : 14) + '<span>' + n[1] + '</span>' + (dot === n[0] && coTab !== n[0] ? '<em></em>' : '') + '</button>'; }).join('') +
      (ph ? '' : '<div class="wlT">Watch list</div>' + coWatchList(c));
  }
  // the pair on Home's beach scene (src/32 heroLoop draws it)
  function coHeroLooks() { var c = C.co, P = c && coHas(c) ? coPair0(c) : null; return P ? [cmWdLook(P.ps[0]), cmWdLook(P.ps[1])] : null; }
  function renderCO() {
    var R = $('coRoot'); if (!R) return;
    var c = C.co, has = !!(c && coHas(c)), ph = LAY() === 'phone';
    cancelAnimationFrame(heroRAF); SPRQ = [];
    shEnsure('co');
    ['coHud', 'coTick', 'coNav', 'coScreen', 'coInbox'].forEach(function (id) { var el = $(id); if (el) el.classList.add('lkS'); });
    var lk = has && coIsCol(c) ? 'college' : has && coJob(c) === 'pro' ? 'pro' : 'youth';   // the look of the level he coaches: Lily's youth look, her college look in his school's colors, or her pro look
    if (lk === 'college') { var SL = lookSchool(CM_SCHOOLS[c.coach.sch]); R.style.setProperty('--sc-p', SL.p); R.style.setProperty('--sc-s', SL.s); R.style.setProperty('--sc-hi', SL.hi); }
    R.setAttribute('data-look', lk); lookSync();
    R.classList.toggle('watching', !!coBusy); R.classList.toggle('nocar', !has);
    if (!has) { COK.on = false; $('coHud').innerHTML = ''; $('coNav').innerHTML = ''; $('coInbox').innerHTML = ''; $('coScreen').innerHTML = coStartHtml(); sprFlush(); return; }
    var F = document.activeElement, fa = F && F.closest && F.closest('#coHud, #coNav') ? [F.getAttribute('data-co'), F.getAttribute('data-v')] : null, fk = F && F.closest && F.closest('#coScreen') && F.getAttribute('data-k') ? [F.getAttribute('data-co'), F.getAttribute('data-k'), F.getAttribute('data-d')] : null;
    COK.held = COK.on ? cokHeld(c) : '';
    $('coHud').innerHTML = coHudHtml(c);
    var T = { home: coHomeHtml, squad: coSquadHtml, train: coTrainHtml, recruit: coRecruitHtml, cal: coCalHtml, office: coOfficeHtml }[coTab] || coHomeHtml;
    $('coScreen').innerHTML = T(c); $('coNav').innerHTML = coNavHtml(c); scrAnim('co', coTab, '');
    $('coInbox').innerHTML = ph ? '' : inboxHtml(c, coBubble, 'co');
    if (!ph || coTab === 'home') inboxSeen(c);
    if (fa && fa[0]) { var nb = document.querySelector(':is(#coHud, #coNav) [data-co="' + fa[0] + '"]' + (fa[1] ? '[data-v="' + fa[1] + '"]' : '')); if (nb) nb.focus(); }
    if (fk) { var kb = document.querySelector('#coScreen [data-co="' + fk[0] + '"][data-k="' + fk[1] + '"][data-d="' + fk[2] + '"]'); if (kb && !kb.disabled) kb.focus(); }
    sprFlush();
    if ((coTab === 'home' || !T) && coHeroLooks() && $('coHero')) { HERO_ID = 'coHero'; heroLoop(); }
  }
  // Continue: week by week to the next thing worth stopping for
  function coContinue(c) {
    if (coWaits(c)) { coTab = 'home'; return; }
    if (!c.coach.pairs.length) { coStepWeek(c); return; }   // no pair yet: one week (scouting time refills), never a whole season unseen
    var y0 = c.year, n = 0, r, pr, of0 = c.coach.offer;
    do { r = coStepWeek(c); n++; pr = c.coach.pairs[0]; }
    while (r === 'week' && n < 53 && c.year === y0 && c.coach.offer === of0 && !(c.coach.du && c.coach.du.y === c.year && c.coach.du.r[c.week - 1]) && !c.coach.pairs.some(function (x) { return x.lw && (x.lw.ev || x.lw.hurt[0] || x.lw.hurt[1]); }) && !(n > 0 && !pr && c.coach.hist.length && c.coach.hist[0].y1 === c.world.y && c.news && c.news[0] && c.news[0].w === c.week - 1 && /moved on|separate ways/.test(c.news[0].t)));
    if (coWaits(c)) coTab = 'home';
  }
  function coModeAct(a, b) {
    var c = C.co;
    if (a === 'new') { if (c && coHas(c)) return; var D = coDraftGet(); coNew(($('coName') || {}).value, null, { bg: D.bg, at: D.at, ls: D.ls, start: D.start }); coDraft = null; coView = 0; coTab = coPaid(C.co) ? 'home' : 'recruit'; sfx('blip', 0.8); }
    else if (a === 'erase') { if (coBusy) return; if (Date.now() - coEraseAt < 4000) { C.co = null; coEraseAt = 0; coTab = 'home'; coSel = ''; LIVE.on = false; LIVE.M = {}; LIVE.plan = {}; LIVE.end = {}; cokSet(false); } else { coEraseAt = Date.now(); renderCO(); return; } }
    else if (!c) return;
    else if (a === 'tab') { var v = b.dataset.v; if (!CO_TABS.some(function (t) { return t[0] === v; }) || (v === coTab && !coView)) return; coTab = v; coView = 0; renderCO(); window.scrollTo(0, 0); return; }
    else if (a === 'clkgo') { cokSet(!COK.on); return; }
    else if (a === 'clksp') { COK.sp = clamp(+b.dataset.v || 2, 1, 3); COK.acc = 0; cokKeep(); cokDraw(); return; }
    else if (coBusy) return;
    else if (a === 'day') { coStepDay(c); sfx('blip', 0.5); }
    else if (a === 'week') { coStepWeek(c); sfx('blip', 0.6); }
    else if (a === 'cont') { coContinue(c); sfx('blip', 0.6); }
    save(); renderCO();
  }

  /* ---- the coach's clock: pause and three speeds, like Lily's (src/34a), and like hers it holds NO rules: each tick asks for
     one day of coStepDay, the step the Next day button takes, so a career run on the clock is the career the buttons give.
     It opens paused, waits while a match day or a match needs you, and never runs while the game is hidden. The speed is
     kept on this device ('eli-co-clock'). ---- */
  var COK_KEY = 'eli-co-clock', COK = { on: false, sp: 2, acc: 0, t: 0, held: '', down: false, md: 0 };
  (function () { try { var o = JSON.parse(localStorage.getItem(COK_KEY) || 'null'); if (o && o.sp >= 1 && o.sp <= 3) COK.sp = Math.round(o.sp); } catch (e) {} })();
  function cokKeep() { try { localStorage.setItem(COK_KEY, JSON.stringify({ sp: COK.sp })); } catch (e) {} }
  function cokHeld(c) {
    if (!c || !coHas(c)) return 'No coach';
    if (coBusy) return 'A match is on';
    if (tab !== 'co' || !$('menu').hidden || document.hidden) return 'Away from Coach Mode';
    if (DD || TIPS.sheet.length || ASK.open || WD.tgt) return 'A panel is open';
    if (coWaits(c)) return 'Match day';
    return '';
  }
  function cokLabel(c) { return !COK.on ? 'Paused' : COK.held ? 'Waiting' : CM_DAYN[cmDay(c)]; }
  function cokTip(c) {
    if (COK.on && COK.held) return 'Waiting on: ' + COK.held + '. The clock carries on by itself after that.';
    return (COK.on ? '' : 'Paused. ') + CO_DAYS[cmDay(c)] + ', week ' + c.week + ' of 52, ' + cmMon(c.week) + ' ' + c.year + '. Events are played on Saturday; the week\'s training and results arrive when Sunday ends. Space pauses and 1 to 3 set the speed.';
  }
  function cokHtml(c) {
    var d = cmDay(c), pips = '';
    for (var i = 0; i < 7; i++) pips += '<i' + (i <= d ? ' class="on"' : '') + '></i>';
    return '<div class="clk' + (COK.on ? ' run' : '') + (COK.held ? ' held' : '') + '" data-coclk>' +
      '<span class="clkd" tabindex="0"' + tipA('Clock', cokTip(c)) + '><b data-clkl>' + cokLabel(c) + '</b><span class="clkp" aria-hidden="true">' + pips + '</span></span>' +
      '<button type="button" class="clkb clkgo" data-co="clkgo" aria-pressed="' + COK.on + '" aria-label="Run the clock"' + tipA('Run or pause', 'Time passes by itself while this is on. It always stops for your pair\'s match day when "Stop for their matches" is on.') + '>' + (COK.on ? '&#10074;&#10074;' : '&#9654;') + '</button>' +
      [1, 2, 3].map(function (n) { return '<button type="button" class="clkb" data-co="clksp" data-v="' + n + '" aria-pressed="' + (COK.sp === n) + '" aria-label="Speed ' + n + '"' + tipA('Speed ' + n, ['A week in about 5 seconds.', 'A week in about 2 seconds.', 'A week in about half a second.'][n - 1] + ' Speed never changes what happens.') + '>' + n + '</button>'; }).join('') + '</div>';
  }
  // day ticks and button presses change the clock in place: rebuilding it would swallow a click that is half way down
  function cokDraw() {
    var c = C.co; if (!c || !coHas(c)) return;
    Array.prototype.forEach.call(document.querySelectorAll('#coHud [data-coclk]'), function (el) {
      var d = cmDay(c), L = el.querySelector('[data-clkl]'), go = el.querySelector('.clkgo');
      el.classList.toggle('run', COK.on); el.classList.toggle('held', !!COK.held);
      if (L.textContent !== cokLabel(c)) L.textContent = cokLabel(c);
      el.querySelector('.clkd').setAttribute('data-tip', cokTip(c));
      Array.prototype.forEach.call(el.querySelectorAll('.clkp i'), function (p, i) { p.className = i <= d ? 'on' : ''; });
      if (go.getAttribute('aria-pressed') !== String(COK.on)) { go.setAttribute('aria-pressed', COK.on); go.innerHTML = COK.on ? '&#10074;&#10074;' : '&#9654;'; }
      Array.prototype.forEach.call(el.querySelectorAll('[data-co="clksp"]'), function (b) { b.setAttribute('aria-pressed', +b.dataset.v === COK.sp); });
    });
  }
  function cokSet(on) {
    var c = C.co; if (!c || !coHas(c)) on = false;
    if (on === COK.on) return;
    COK.on = on; COK.t = Date.now(); COK.acc = 0; COK.held = on ? cokHeld(c) : '';
    if (!on && c) save();   // pausing writes the save now
    cokDraw();
  }
  function cokTick() {
    var c = C.co, now = Date.now(), dt = Math.min(now - COK.t, 250); COK.t = now;
    coLiveTick(c, dt);   // the match day's courts keep their own time (src/36b)
    if (!COK.on) return;
    if (!c || !coHas(c)) { COK.on = false; return; }
    if (COK.down) return;   // a press is half way down: a redraw now would swallow the click
    var h = cokHeld(c);
    if (h === 'Match day') { var k = c.year * 400 + c.week * 7 + c.day; if (COK.md !== k) { COK.md = k; COK.held = h; coTab = 'home'; save(true); renderCO(); return; } }   // once a match day: bring Home up, where the match waits
    if (h !== COK.held) { COK.held = h; cokDraw(); }
    if (h) return;
    COK.acc += dt; var per = CLK_MS[COK.sp - 1]; if (COK.acc < per) return;
    COK.acc = Math.min(COK.acc - per, per);
    var r = coStepDay(c);
    if (r === 'week') { save(true); renderCO(); } else cokDraw();
  }
  setInterval(cokTick, 40);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (LIVE.on) { LIVE.on = false; save(); } if (COK.on) cokSet(false); } });   // a hidden game never plays on by itself
  $('coRoot').addEventListener('pointerdown', function () { COK.down = true; });
  ['pointerup', 'pointercancel'].forEach(function (k) { window.addEventListener(k, function () { COK.down = false; }); });
  document.addEventListener('keydown', function (e) {
    var c = C.co, k = e.key, t = e.target;
    if (!c || !coHas(c) || tab !== 'co' || coBusy || !$('menu').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (t && t.closest && t.closest('input, select, textarea, button, a, summary, [role="dialog"], #arena')) return;
    if (k === ' ') { e.preventDefault(); cokSet(!COK.on); }
    else if (k === '1' || k === '2' || k === '3') { COK.sp = +k; COK.acc = 0; cokKeep(); cokDraw(); }
  });
