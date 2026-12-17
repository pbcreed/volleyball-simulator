  /* ---- Lily: render ---- */
  function renderCM() {
    CM = C.cm;   // save repairs run in migrate(), when a save is loaded, never while drawing
    if (CM && !CM.retired && !CM.pending && !(CM.ev && !CM.ev.done)) specMaybe(CM);
    cancelAnimationFrame(heroRAF); cancelAnimationFrame(STRIP.raf); SPRQ = [];
    var R = $('cmRoot'), ph = LAY() === 'phone'; shEnsure('cm');
    lookApply(); $('mainWrap').classList.toggle('cmbar', !!CM);
    R.classList.toggle('watching', !!cmBusy);
    if (!$('cmBg')) { var bgc = document.createElement('canvas'); bgc.id = 'cmBg'; bgc.dataset.fit = '1'; bgc.setAttribute('aria-hidden', 'true'); R.insertBefore(bgc, R.firstChild); }
    R.classList.remove('homebg', 'phhome', 'courtbg'); R.classList.toggle('nocar', !CM || !!CM.retired);
    HERO_ID = 'hero';
    if (!CM) { $('cmHud').innerHTML = ''; $('cmNav').innerHTML = ''; $('cmInbox').innerHTML = ''; $('cmScreen').innerHTML = cmStartHtml(); sprFlush(); heroLoop(); return; }
    $('cmHud').innerHTML = cmHudHtml();
    if (CM.retired) { $('cmNav').innerHTML = ''; $('cmInbox').innerHTML = ''; $('cmScreen').innerHTML = cmRetiredHtml(); sprFlush(); heroLoop(); return; }
    if (cmTab === 'inbox' && !ph) cmTab = 'home';
    R.classList.toggle('courtbg', cmHomeBg()); R.classList.toggle('homebg', cmTab === 'home' && cmHomeBg()); R.classList.toggle('phhome', cmTab === 'home' && !cmBusy && ph);
    var T = { home: cmHomeHtml, train: cmTrainScreen, cal: cmCalScreen, team: cmTeamScreen, career: cmCareerScreen, inbox: cmInboxScreen }[cmTab] || cmHomeHtml;
    $('cmScreen').innerHTML = T(); $('cmNav').innerHTML = cmNavHtml(); guideRefresh(); scrAnim('cm', cmTab, cmTab === 'train' ? cmSubV : '');
    if (cmWeekHeld(CM)) $('cmScreen').querySelectorAll('[data-act="week"],[data-act="toevent"]').forEach(function (b2) { b2.disabled = true; });
    var ibo = !ph && IBX_OPEN && !cmBusy; R.classList.toggle('ibopen', ibo);   // the Inbox drawer (src/34): filled only while open, read when opened
    $('cmInbox').innerHTML = ibo ? '<button type="button" class="ibx-x" data-ibx aria-label="Close the Inbox">&#10005;</button>' + inboxHtml(CM, bubble, 'cm') : ''; if (ibo) inboxSeen(CM);
    tickDraw('cm');
    var sth = cmBusy ? '' : (CM.recap ? cmRecapHtml() : cmStoryHtml()); $('cmStory').innerHTML = sth; if (CM.recap) sth = ''; if (sth) { var P0 = CM.pending, A0 = CM.storyAfter, wq = A0 ? (cmChoiceQ(A0) || {}).w : P0 ? (cmChoiceQ(P0) || {}).w : 'Coach'; stStart($('cmStory'), wq, CM.look, A0 ? 1 : 0, 'cm'); }
    boxDraw();
    sprFlush(); if (cmTab === 'home') { HERO_ID = R.classList.contains('homebg') ? 'cmBg' : 'hero'; heroLoop(); } else if (R.classList.contains('courtbg')) { HERO_ID = 'cmBg'; heroLoop(); cancelAnimationFrame(heroRAF); }   // other tabs: one still frame of the court, dimmed behind the panels
    if (cmTab === 'train' && cmSubV === 'hours') stripStart('cm');
  }

  /* ---- main menu (big picture) ---- */
  var BIG = matchMedia('(min-width: 1100px) and (pointer: fine)'), mmCur = 'cm';
  function bigOn() { return BIG.matches; }
  function mmShowcase(k) {
    mmCur = k; SPRQ = [];
    document.querySelectorAll('.mmList button').forEach(function (b) { b.classList.toggle('on', b.dataset.mm === k); });
    var cm = C.cm; if (cm) CM = cm; var cl = cm ? cm.look : Object.assign({}, BASE_LOOK, { hair: 'ponytail', hc: 'brown', sk: 2, top: 'tank', shorts: 'black', head: 'visor', headc: 'gold' });
    var name, sub, stage;
    if (k === 'cm') { name = 'Lily'; sub = cm ? (cm.retired ? 'Retired legend' : 'Age ' + cm.age + ' · ' + cmStageLbl.call(null) + ' · OVR ' + Math.round(cmOvr(cm.s))) + ' · ' + cm.titles.length + ' titles' : 'Age 12 to the pros · new career'; stage = sprC(cl, tok('--leg'), 'idle', 'show', 1, 0); }
    else if (k === 'co') { var co0 = C.co; name = 'Coach Mode'; sub = co0 && co0.coach ? 'Coach ' + co0.coach.n + ' · ' + co0.year + ', week ' + co0.week + (co0.coach.pairs.length ? ' · one pair' : ' · no pair yet') : 'Coach a junior pair · new career'; stage = sprC(cl, tok('--up'), 'idle', 'show', 1, 0); }
    else if (k === 'sim') { name = 'Simulator'; sub = (C.roster.length + 1) + ' players · any matchup'; stage = (C.roster[0] ? sprC(C.roster[0].look, tok('--opp'), 'ready', 'side', 1, 2) : '') + sprC(cl, tok('--leg'), 'ready', 'show', 1, 0) + (C.roster[1] ? sprC(C.roster[1].look, tok('--opp'), 'ready', 'side', -1, 3) : ''); }
    else if (k === 'idle') { var I0 = C.idle; name = 'Idle Tour'; sub = I0 ? idleTier(I0.tier).n + ' · ' + I0.rec.w + '-' + I0.rec.l + ' · $' + idleMoney(I0.money) : 'An endless ladder that plays itself while the app is open'; stage = I0 ? sprC(I0.duo[1].look, tok('--leg'), 'ready', 'side', 1, 1) + sprC(I0.duo[0].look, tok('--leg'), 'ready', 'show', 1, 0) : sprC(Object.assign({}, BASE_LOOK, { hair: 'spiky', hc: 'blond', sk: 3, head: 'visor', headc: 'teal' }), tok('--leg'), 'ready', 'show', 1, 0); }
    else if (k === 'opt') { name = 'Options'; sub = 'Music · sound · visuals · save file'; stage = sprC(cl, tok('--leg'), 'idle', 'show', 1, 0); }
    else { name = 'Exit'; sub = 'Take a break'; stage = sprC(cl, tok('--leg'), 'idle', 'show', 1, 0); }
    $('mmShow').innerHTML = '<div class="mmStage">' + stage + '</div><div class="mmName">' + esc(name) + '</div><div class="mmSub">' + esc(sub) + '</div>';
    sprFlush();
  }
  function mmBg() { try { var g = $('mmBg').getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 640, 320); g.setTransform(2, 0, 0, 2, 0, 0); g.drawImage(bgCanvas(false), 0, 0); drawCrowd(g, 0, true); g.setTransform(1, 0, 0, 1, 0, 0); } catch (e) {} }
  function mmOptHtml() {
    var tg = function (id, on, lbl) { return '<div class="orow2"><span>' + lbl + '</span><button type="button" class="btn ghost" data-mmo="' + id + '" aria-pressed="' + on + '">' + (on ? 'On' : 'Off') + '</button></div>'; };
    return '<div class="ptitle px">OPTIONS</div>' + tg('music', MUS.on, 'Music') + tg('sound', SND.on, 'Sound effects') +
      '<div class="orow2"><span>Look' + infoChip('Look', 'Lily\'s career only. Follow Lily\'s stage: a beach club in youth, varsity in her school\'s colors in college, a TV broadcast as a pro. The look changes at the end of a season. Or pick one look to keep.') + '</span><button type="button" class="btn ghost" data-mmo="look">' + esc(lookPrefTxt()) + '</button></div>' +
      '<div class="orow2"><span>Key rallies' + infoChip('Key rallies', 'Lily\'s career only. Take rally: in a match you watch, play up to ' + KR_USES + ' rallies a match yourself, from before the serve to the point. You play her serve, her attack and her defense; she picks her own receive spot and set. A rally that never comes to her doesn\'t count. Every touch: you also pick her receive spot and set, and pause when she sees the block move. Off: her matches always play on their own. On the match screen, Rallies: Manual plays every rally as a key rally instead (for playtesting). Saved on this device.') + '</span><button type="button" class="btn ghost" data-mmo="kr">' + esc(KR_PREF_L[krPref()]) + '</button></div>' +
      '<div class="orow2"><span>Game settings' + infoChip('Game settings', 'Which matches you watch, and how long a set is, for new careers and for the career you have open. Also in the three-lines menu in Lily\'s career.') + '</span><button type="button" class="btn ghost" data-mmo="gs">Open</button></div>' +
      '<div class="orow2"><span>Court, scene and player looks</span><button type="button" class="btn ghost" data-mmo="vis">Visuals</button></div>' +
      '<div class="orow2"><span>Save file' + infoChip('Save file', 'Export writes every career, the Simulator roster, match history, unlocks, Lily\'s highlights and Coach\'s Corner to a .json file you keep. Import loads a save file and replaces what is on this device. Use it to back up, or to move careers between the web game and the downloadable game.') + '</span><span class="row" style="gap:6px;flex-wrap:nowrap"><button type="button" class="btn ghost" data-mmo="export">Export</button><button type="button" class="btn ghost" data-mmo="import">Import</button></span></div>' +
      '<div class="orow2"><span>Feedback' + infoChip('Feedback', 'Copies a short report (the build, your screen size and any page errors, never your save) to paste into a message to the person who sent you this game.') + '</span><span class="row" style="gap:6px;flex-wrap:nowrap">' + (FEEDBACK_URL ? '<a class="btn" href="' + esc(FEEDBACK_URL) + '" target="_blank" rel="noopener">Send feedback</a>' : '') + '<button type="button" class="btn ghost" data-mmo="fb">Copy report</button></span></div>' +
      (IO.fb ? '<textarea readonly rows="6" style="width:100%" aria-label="Feedback report">' + esc(IO.fb) + '</textarea>' : '') +
      (TESTER_BUILD ? '' : tg('tester', testerOn(), 'Tester view' + infoChip('Tester view', 'Hides the Quest Log and postgame notes, so the game shows what a tester sees. Your saves are not changed. Turn it off to bring everything back.'))) +
      '<div class="orow2"><span>What\'s new' + infoChip('What\'s new', 'Version ' + esc(GAME_VERSION) + '. What changed in each version, in plain words.') + '</span><button type="button" class="btn ghost" data-mmo="wn" aria-pressed="' + IO.wn + '">' + (IO.wn ? 'Hide' : esc(GAME_VERSION)) + '</button></div>' +
      (IO.wn ? '<div class="mini" id="wnList" style="max-height:40vh;overflow:auto;text-align:left">' + PATCH_NOTES.map(function (n) { return '<b>' + esc(n.v) + ' \u00b7 ' + esc(n.d) + '</b><ul style="margin:2px 0 8px 16px;padding:0">' + n.l.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'; }).join('') + '</div>' : '') +
      '<div class="mini">' + esc(GAME_BUILD) + '</div>' +
      (IO.pend ? '<div class="orow2"><span>' + esc(IO.pendTxt) + '</span><span class="row" style="gap:6px;flex-wrap:nowrap"><button type="button" class="btn" data-mmo="impgo">Replace</button><button type="button" class="btn ghost" data-mmo="impno">Cancel</button></span></div>' : '') +
      (IO.msg ? '<div class="mini" id="ioMsg" aria-live="polite">' + esc(IO.msg) + (IO.copy ? ' <button type="button" class="btn ghost" data-mmo="copy">Copy save instead</button>' : '') + '</div>' : '') +
      '<button type="button" class="btn big" data-mmo="close">Back</button>';
  }
  /* ---------- tester view and feedback (Dec 8, 2026) ----------
     Tester view hides what belongs to Eli's own life: the Quest Log / postgame notes. (Bare's rec career was retired on 2026-12-09.)
     It only hides screens. Saves are never touched, and turning it off brings everything back. ---- */
window.addEventListener('error', function (e) { ERR_LOG.push(String(e.message || e).slice(0, 160)); if (ERR_LOG.length > 5) ERR_LOG.shift(); });
  function testerApply() {
    var on = testerOn();
    document.body.classList.toggle('tester', on);
    var v = document.querySelector('.mmVer'); if (v) v.textContent = 'pixel beach volleyball \u00b7 ' + GAME_BUILD;
  }
  function feedbackText() {
    var c = C.cm, s = ['Volley Career feedback report', 'Build: ' + GAME_BUILD, 'Layout: ' + (bigOn() ? 'computer' : 'phone') + ', screen ' + innerWidth + 'x' + innerHeight,
      'Browser: ' + String(navigator.userAgent).slice(0, 140), c ? 'Lily: age ' + c.age + ', ' + (c.stage || '') + ', year ' + c.year + ' week ' + c.week : 'Lily: no career yet',
      'Page errors: ' + (ERR_LOG.length ? ERR_LOG.join(' | ') : 'none'), '', 'What happened (please add):'];
    return s.join('\n');
  }
  function feedbackCopy() {
    var t = feedbackText(), done = function (ok) { IO.msg = ok ? 'Report copied. Paste it into your message, then add what happened.' : 'Could not copy. Select the text in the box below and copy it.'; IO.fb = ok ? '' : t; ioRedraw(); };
    try { navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
  }
  /* ---------- save file export / import ---------- */
  var IO = { msg: '', pend: null, pendTxt: '', copy: false, fb: '', dl: null, wn: false };
  var SAVE_APP = 'eli-volley-career', SAVE_FMT = 1, GAME_VER = 107;
  function ioPack() { return JSON.stringify({ app: SAVE_APP, format: SAVE_FMT, game: GAME_VER, exported: new Date().toISOString(), career: C, highlights: HL }, null, 1); }
  function ioRedraw() { if ($('mmOpt') && !$('mmOpt').hidden) $('mmOpt').innerHTML = mmOptHtml(); }
  // The claude.ai page runs in a frame that ignores a plain download, so there the file goes through claude.ai's own
  // "downloads" helper (IO.dl, fetched at boot; the player confirms the file). Everywhere else it is a plain download.
  function ioExport() {
    var txt = ioPack(), d = new Date(), stamp = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), fn = 'volley-career-' + stamp + '.json';
    if (window.claude && window.claude.use) {
      var bad = function (e) { IO.msg = e && e.code === 'declined' ? 'Export cancelled. Nothing was saved.' : 'This window could not download a file.'; IO.copy = true; ioRedraw(); };
      if (!IO.dl) { bad(); return; }
      IO.msg = 'Confirm the download to keep ' + fn + '.'; IO.copy = false; ioRedraw();
      try { IO.dl.save({ filename: fn, data: txt }).then(function () { IO.msg = 'Save file exported (' + fn + ').'; IO.copy = false; ioRedraw(); }, bad); } catch (e) { bad(e); }
      return;
    }
    try {
      var url = URL.createObjectURL(new Blob([txt], { type: 'application/json' })), a = document.createElement('a');
      a.href = url; a.download = fn; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      IO.msg = 'Save file exported (' + fn + '). If no file appeared, copy the save instead.'; IO.copy = true;
    } catch (e) { IO.msg = 'This window could not download a file.'; IO.copy = true; }
    ioRedraw();
  }
  function ioCopy() {
    var txt = ioPack(), ok = function () { IO.msg = 'Save copied. Paste it into a text file ending in .json to keep it.'; IO.copy = false; ioRedraw(); }, bad = function () { IO.msg = 'Could not copy here either.'; IO.copy = false; ioRedraw(); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(ok, bad); return; } } catch (e) {}
    try { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); var r = document.execCommand('copy'); t.remove(); if (r) ok(); else bad(); } catch (e) { bad(); }
  }
  function ioRead(text) {
    var o; try { o = JSON.parse(text); } catch (e) { return { err: 'That file is not a save file (it could not be read as JSON).' }; }
    var car = o && o.app === SAVE_APP ? o.career : o;
    if (!car || typeof car !== 'object' || !Array.isArray(car.roster)) return { err: 'That file is not a Volley Career save.' };
    if (o.format && o.format > SAVE_FMT) return { err: 'That save comes from a newer version of the game. Update the game first.' };
    var c2; try { c2 = cleanC(car); } catch (e) { return { err: 'That save could not be loaded.' }; }
    var bits = []; if (car.cm) bits.push("Lily's career"); if (car.ec) bits.push("Bare's career"); bits.push((car.matches || []).length + ' Simulator matches');
    var h2; try { h2 = hlClean(o && o.app === SAVE_APP ? o.highlights : null); } catch (e) { h2 = hlClean(null); }
    var nh = HL_ERAS.reduce(function (a, e) { return a + Object.keys(h2.eras[e].clips).length; }, 0), nc = h2.corner.filter(Boolean).length;
    if (nh || nc) bits.push(nh + ' highlight' + (nh === 1 ? '' : 's') + (nc ? ', ' + nc + ' Coach\'s Corner match' + (nc === 1 ? '' : 'es') : ''));
    return { c: c2, h: h2, txt: 'Replace everything on this device with the save' + (o.exported ? ' from ' + String(o.exported).slice(0, 10) : '') + ' (' + bits.join(', ') + ')?' };
  }
  function ioImport() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      var r = new FileReader();
      r.onload = function () { var res = ioRead(String(r.result)); if (res.err) { IO.msg = res.err; IO.pend = null; } else { IO.pend = res.c; IO.pendH = res.h; IO.pendTxt = res.txt; IO.msg = ''; } IO.copy = false; ioRedraw(); };
      r.onerror = function () { IO.msg = 'That file could not be opened.'; ioRedraw(); };
      r.readAsText(f);
    });
    inp.click();
  }
  function ioApply() {
    if (!IO.pend) return; C = IO.pend; IO.pend = null;
    HL = IO.pendH || hlClean(null); IO.pendH = null; hlStoreAll();
    try { migrate(); } catch (e) {} save(); try { unlSync(); } catch (e) {} renderAll(); try { mmShowcase(mmCur); } catch (e) {}
    IO.msg = 'Save loaded.'; IO.copy = false; ioRedraw();
  }
  // Menu during a live match: the match pauses. Resume goes straight back; picking a different mode finishes the match first so the result still counts
  var MM_LIVE = null;
  function mmOpen() {
    if (HLR) hlStop(false);
    var live = !!(play && !play.done && !play.replay);
    MM_LIVE = live ? { tab: tab, wasPaused: paused, bgv: BGV } : null;
    if (live) setPause(true);
    $('mmResume').hidden = !live; $('mmLive').hidden = !live;
    $('mmLive').textContent = live ? 'Match paused. Resume to keep watching, or pick another mode to finish this match now (the result still counts).' : '';
    BGV = { venue: 'beach', tod: null };
    $('menu').hidden = false; $('mmOpt').hidden = true; $('mmBye').hidden = true; mmBg();
    mmShowcase(mmCur); var b = live ? $('mmResume') : document.querySelector('.mmList [data-mm="' + mmCur + '"]'); if (b) b.focus({ preventScroll: true });
    if (!live) musPlay('chill');
  }
  function mmClose() { $('menu').hidden = true; }
  function mmResume() { var L = MM_LIVE; MM_LIVE = null; if (!L) { mmClose(); return; } BGV = L.bgv; mmClose(); if (play && !play.done) setPause(L.wasPaused); }
  function wipeGo(t) { var w = $('wipe'); w.querySelector('b').textContent = t; w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); clearTimeout(w._t); w._t = setTimeout(function () { w.classList.remove('go'); }, 700); }
  var SCR_LAST = SCR_LAST || {};
  function paneIn(el) { if (!el) return; el.classList.remove('paneIn'); void el.offsetWidth; el.classList.add('paneIn'); clearTimeout(el._pt); el._pt = setTimeout(function () { el.classList.remove('paneIn'); }, 700); }
  function scrAnim(k, tab, sub) {
    if (!SCR_LAST) SCR_LAST = {};   // may run during startup, before this part of the script has set it up
    var key = tab + (sub ? ':' + sub : '');
    if (SCR_LAST[k] === key) return; var first = !(k in SCR_LAST), was = SCR_LAST[k] || ''; SCR_LAST[k] = key; if (first) return;
    if (sub && was.split(':')[0] === tab) {   // same tab, new sub-tab: the header stays put and the body below it slides in
      var hd = $(k + 'Screen').querySelector('.scrhd'), nx = hd && hd.nextElementSibling;
      while (nx) { paneIn(nx); nx = nx.nextElementSibling; }
      return;
    }
    var el = $(k + 'Screen'); el.classList.remove('scrIn'); void el.offsetWidth; el.classList.add('scrIn'); clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('scrIn'); }, 800);
    var nb = document.querySelector('#' + k + 'Nav .nb.on'); if (nb) nb.classList.add('pop');
  }
  document.addEventListener('toggle', function (e) { var d = e.target; if (!d.classList || !d.classList.contains('fold') || !d.open) return; d.classList.add('opening'); setTimeout(function () { d.classList.remove('opening'); }, 450); }, true);
  $('menu').addEventListener('mouseover', function (e) { var b = e.target.closest('.mmList [data-mm]'); if (b && b.dataset.mm !== mmCur) { mmShowcase(b.dataset.mm); b.focus({ preventScroll: true }); } });
  $('menu').addEventListener('focusin', function (e) { var b = e.target.closest('.mmList [data-mm]'); if (b && b.dataset.mm !== mmCur) mmShowcase(b.dataset.mm); });
  $('menu').addEventListener('click', function (e) {
    var o = e.target.closest('[data-mmo]');
    if (o) {
      var k = o.dataset.mmo;
      if (k === 'music') musToggle();
      else if (k === 'sound') $('sndBtn').click();
      else if (k === 'look') { cmLookPref = LOOK_PREF[(LOOK_PREF.indexOf(cmLookPref) + 1) % LOOK_PREF.length]; try { localStorage.setItem('eli-look', cmLookPref); } catch (x) {} if (C.cm) renderCM(); }
      else if (k === 'kr') { try { localStorage.setItem(KR_PREF_KEY, KR_PREFS[(KR_PREFS.indexOf(krPref()) + 1) % KR_PREFS.length]); } catch (x) {} krBtnUpd(); }
      else if (k === 'gs') { gsOpen(); return; }
      else if (k === 'vis') { mmClose(); if ($('visPanel').hidden) $('visBtn').click(); return; }
      else if (k === 'close') { $('mmOpt').hidden = true; IO.msg = ''; IO.fb = ''; IO.pend = null; IO.wn = false; return; }
      else if (k === 'wn') { IO.wn = !IO.wn; ioRedraw(); return; }
      else if (k === 'fb') { feedbackCopy(); return; }
      else if (k === 'tester') { try { localStorage.setItem(TESTER_KEY, testerOn() ? '0' : '1'); } catch (x) {} testerApply(); mmShowcase(mmCur); }
      else if (k === 'export') { ioExport(); return; }
      else if (k === 'copy') { ioCopy(); return; }
      else if (k === 'import') { IO.msg = ''; ioImport(); return; }
      else if (k === 'impgo') { ioApply(); return; }
      else if (k === 'impno') { IO.pend = null; IO.msg = 'Import cancelled. Nothing changed.'; ioRedraw(); return; }
      $('mmOpt').innerHTML = mmOptHtml(); var fb = $('mmOpt').querySelector('[data-mmo="' + k + '"]'); if (fb) fb.focus({ preventScroll: true }); return;
    }
    var b = e.target.closest('[data-mm]'); if (!b) return;
    var m = b.dataset.mm; sfx('blip');
    if (m === 'opt') { $('menu').setAttribute('data-look', cmLook(C.cm)); $('mmOpt').classList.add('lkS'); $('mmOpt').innerHTML = mmOptHtml(); $('mmOpt').hidden = false; return; }
    if (m === 'exit') { $('mmBye').hidden = false; musStop(); return; }
    if (m === 'back') { $('mmBye').hidden = true; musPlay(MM_LIVE ? 'match' : 'chill'); return; }
    if (m === 'resume') { mmResume(); return; }
    if (MM_LIVE) {
      if (m === MM_LIVE.tab) { mmResume(); return; }   // same mode: back to the match
      var L2 = MM_LIVE; MM_LIVE = null; BGV = L2.bgv; setPause(false);
      if (play && !play.done) skipToEnd();   // finish it so the result counts
      if (current && current.cm && $('cmDone')) $('cmDone').click();   // careers: apply the result like pressing Continue
    }
    mmClose(); setTab(m); window.scrollTo(0, 0); wipeGo(({ cm: "LILY'S CAREER", co: 'COACH MODE', sim: 'SIMULATOR', idle: 'IDLE TOUR' })[m] || '');
    $('modeLbl').textContent = ({ cm: "Lily's Career", co: 'Coach Mode', sim: 'Simulator', idle: 'Idle Tour' })[m] || '';
  });
  document.addEventListener('keydown', function (e) {
    if (!$('menu').hidden) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var L = Array.prototype.slice.call(document.querySelectorAll('.mmList button:not([hidden])')), i = L.indexOf(document.activeElement);
        if (i < 0) i = L.findIndex(function (b) { return b.dataset.mm === mmCur; });
        i = (i + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length; L[i].focus(); e.preventDefault();
      } else if (e.key === 'Escape') { if (!$('mmOpt').hidden || !$('mmBye').hidden) { $('mmOpt').hidden = true; $('mmBye').hidden = true; } else if (MM_LIVE) mmResume(); }
      return;
    }
    if (e.key === 'Escape' && !e.target.closest('input, select, textarea')) mmOpen();
  });
  // Esc closes only the top-most layer. Before this, one press reached every handler at once:
  // it closed a dropdown, wardrobe or panel AND opened the main menu, and on the measurements sheet it flipped the units.
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var vis = function (el) { return !!(el && !el.hidden && el.offsetParent !== null); };
    var done = function () { e.preventDefault(); e.stopPropagation(); };
    if (DD) { ddClose(); return done(); }
    if (TIPS.sheet.length) { sheetBack(); return done(); }
    if (TIPS.stack.some(function (x) { return !x.hidden; })) { tipCloseAll(); return done(); }
    if (ASK.open) { var sk = $('askSkip'); if (sk) sk.click(); return done(); }
    if (WD.tgt) { closeWardrobe(); return done(); }
    var hs = Array.prototype.filter.call(document.querySelectorAll('.sheet .sheeth .btn:not(.unitb)'), function (b) { return vis(b) && !b.closest('#askSheet'); })[0];
    if (hs) { hs.click(); return done(); }
    if (ST.on && ST.dr && !$('arena').hidden) { stDrawer(ST.dr); return done(); }
    // a match on screen with its controls put away: Escape brings them up (src/23); the next Escape opens the main menu
    if (ST.on && !$('arena').hidden && $('menu').hidden && play && !play.done && !$('arena').classList.contains('stui')) { stUi(true); return done(); }
  }, true);
  $('menuBtn').addEventListener('click', mmOpen);
  function applyBig() { document.body.classList.toggle('bigpic', bigOn()); }
  if (BIG.addEventListener) BIG.addEventListener('change', applyBig);
  applyBig();
  testerApply();
  mmOpen();   // every device starts at the main menu; it's the only way to switch modes
  try { migrateAndSave(); } catch (e) {}   // older saves are repaired once, here (Lily's body numbers too: the sheet that confirms them waits for her career)
  setStatus('Saved on this device only');
  sceneInit([Object.assign({ name: 'Bare', isEli: true, look: C.eliLook }, eli), C.roster[0]], makeOpp(5.6, 2, ''), 2); drawScene();
  try {
    if (window.claude && window.claude.use) {
      try { window.claude.use('downloads').then(function (dl) { IO.dl = dl || null; }, function () {}); } catch (x) {}   // Options > Save file > Export
      window.claude.use('db').then(function (db) {
        if (!db) { ASK_DB = false; return; }
        ref = db.doc('career/main');
        try { hlDbStart(db); } catch (x) {}
        ref.onSnapshot(function (snap) {
          if (pending > 0 || snap.metadata.hasPendingWrites) return;
          ASK_DB = false;
          // the device copy wins when it is newer (an account write failed, or this device played offline): keep it and send it up
          var rd = snap.exists ? snap.data() : null, rAt = rd && +rd.savedAt > 0 ? +rd.savedAt : 0, lAt = synced ? (+C.savedAt > 0 ? +C.savedAt : 0) : bootAt;
          synced = true;
          if (rd && lAt > rAt) { save(); }
          else if (snap.exists) { C = cleanC(rd); try { migrateAndSave(); } catch (x) {} renderAll(); setStatus('Saved'); }
          else setStatus('Your career saves here once you save a match or edit the roster.');
          try { askMaybe(); } catch (x) {}
        }, function () { ref = null; ASK_DB = false; setStatus('Saved on this device only'); });
        db.doc('reallife/latest').onSnapshot(function (snap) {
          if (!snap.exists || testerOn()) return;
          REAL = realBuild(snap.data());
          if (REAL && REAL.wt && C.eliBody) C.eliBody.wt = REAL.wt;
          try { renderEliBody(); } catch (x) {}
        }, function () {});
        db.doc('stats/eli').onSnapshot(function (snap) {
          if (!snap.exists || testerOn()) return;
          var d = snap.data();
          SK.forEach(function (k) { if (isFinite(+d[k])) eli[k] = clamp(Math.round(+d[k]), 1, 99); });
          eliMeta = { games: d.games || 0, syncedAt: d.syncedAt || '' };
          renderCard(); renderMates();
        }, function () {});
      }).catch(function () { ASK_DB = false; });
    }
  } catch (e) { ASK_DB = false; }
})();
