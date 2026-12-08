  /* ---- play-by-play: every touch with a grade ---- */
  var PB_PASS = [['g0', 'Poor pass (1)'], ['g2', 'Good pass (2)'], ['g3', 'Perfect pass (3)']];
  var PB_SET = { perfect: ['g3', 'Perfect set'], good: ['g2', 'Good set'], tight: ['g1', 'Tight set'], off: ['g1', 'Off-the-net set'], overset: ['g0', 'Overset'], option: ['g2', 'Attack on two'] };
  var PB_DIG = [['g1', 'Scramble dig'], ['g2', 'Good dig'], ['g3', 'Great dig']];
  function pbpHtml(r, idx, M) {
    var T = [M.us, M.them], who = function (s2, i) { var p = T[s2] && T[s2][i]; return p ? esc((p.name || 'Bare').split(' ')[0]) : '?'; }, side = function (s2) { return s2 === 0 ? 'us' : 'them'; };
    var out = [], lastA = null, line = function (s2, html) { out.push('<div class="pb' + (s2 == null ? '' : s2 === 0 ? ' pu' : ' pt') + '">' + html + '</div>'); }, tag = function (g) { return '<span class="' + g[0] + '">' + g[1] + '</span>'; };
    r.ev.forEach(function (e) {
      if (e.a === 'serve') line(e.s, '<b>' + who(e.s, e.i) + '</b> serves ' + (SVL[e.type] || 'it').toLowerCase() + ' at <b>' + who(e.ts, e.ti) + '</b>' + (e.zone ? ' <i>(' + e.zone + ')</i>' : ''));
      else if (e.a === 'serr') line(null, tag(['g0', 'Service error']) + ' <i>' + (e.out || '') + '</i>');
      else if (e.a === 'ace') line(null, tag(['g0', 'Ace']) + ' (pass grade 0)');
      else if (e.a === 'shank') line(null, tag(['g0', 'Shanked pass']) + ' (pass grade 0)');
      else if (e.a === 'pass') line(e.s, '<b>' + who(e.s, e.i) + '</b> ' + tag(PB_PASS[e.q] || PB_PASS[1]) + (e.tight ? ' <i>tight to the net</i>' : '') + (e.short ? ' <i>off a short serve</i>' : ''));
      else if (e.a === 'set') line(e.s, '<b>' + who(e.s, e.i) + '</b> ' + tag(PB_SET[e.sq] || ['g2', 'Set']) + (e.sq !== 'option' ? ' <i>' + (e.js ? 'jump set' : e.hand ? 'hand set' : 'bump set') + '</i>' : ''));
      else if (e.a === 'attack') { lastA = e; line(e.s, '<b>' + who(e.s, e.i) + '</b> ' + (e.shot === 'free' ? 'sends a free ball' : (e.soft ? 'soft ' : '') + (ATL[e.dir] || 'attack').toLowerCase() + (e.over ? ' on the overpass' : '')) + (e.call ? ' <i>vs ' + (CALLL[e.call] || e.call) + (e.miss ? ', signal missed' : '') + '</i>' : '')); }
      else if (e.a === 'dig') line(e.s, '<b>' + who(e.s, e.i) + '</b> ' + (e.shank ? tag(['g0', 'Shanked dig']) : e.touch ? tag(['g2', 'Block touch, kept alive']) : tag(PB_DIG[e.q] || PB_DIG[1])) + (e.pancake ? ' <i>pancake!</i>' : e.dive ? ' <i>diving</i>' : '') + (e.cover ? ' <i>covers the block</i>' : '') + (e.hard ? ' <i>off a hard swing</i>' : '') + (e.free ? ' <i>free ball</i>' : '') + (e.lost ? ' <i>can\'t keep it in</i>' : ''));
      else if (e.a === 'block') line(e.s, '<b>' + who(e.s, e.i) + '</b> ' + tag(['g3', 'STUFF BLOCK']));
      else if (e.a === 'kill') line(lastA ? lastA.s : null, tag(['g3', 'Kill']) + (e.tool ? ' <i>off the block</i>' : '') + (e.close ? ' <i>on the line</i>' : ''));
      else if (e.a === 'aerr') line(lastA ? lastA.s : null, tag(['g0', 'Attack error']) + (e.close ? ' <i>just out</i>' : ''));
      else if (e.a === 'net') line(e.s, '<b>' + who(e.s, e.i) + '</b> ' + tag(['g0', 'Net violation']));
      else if (e.a === 'whistle') line(e.s, tag(['g0', e.call === 'tip' ? 'Open-hand tip called' : 'Ball-handling call']));
      else if (e.a === 'joust') line(null, 'Joust at the net: <b>' + who(e.s, e.i) + '</b> vs <b>' + who(1 - e.s, e.bi) + '</b>');
      else if (e.a === 'over') line(e.s, '<b>' + who(e.s, e.i) + '</b> ' + tag(['g1', 'Overpass']));
      else if (e.a === 'floor') line(null, 'The ball drops.');
    });
    return '<div class="pbr ' + side(r.win) + '"><div class="pbh"><b class="num">' + (r.win === 0 ? '&#9650; ' : '&#9660; ') + r.score[0] + '-' + r.score[1] + '</b><span>Point ' + (idx + 1) + '</span></div>' + out.join('') + '</div>';
  }
  /* ---- XP in the log: bars at the top, gains and level-ups per point ---- */
  function xpBarHtml(e) {
    var X = current && current.xp; if (!X) return '';
    return '<div class="xpT px">' + esc(X.who) + ' XP' + (X.mult >= 1.15 ? ' <em>playing up x' + X.mult.toFixed(1) + '</em>' : '') + '</div>' + SK.map(function (k) {
      var need = cmNeed(e.s[k]), pc = clamp(e.xp[k] / need * 100, 0, 100);
      return '<div class="xpr" data-k="' + k + '"><span class="xpn">' + SKL[k] + '</span><b class="xpl">' + e.s[k] + '</b><span class="xpb"><i style="width:' + pc.toFixed(1) + '%"></i></span></div>';
    }).join('');
  }
  function xpBarSet(e, ups) {
    var bar = $('xpBar'); if (!bar || bar.hidden) return;
    SK.forEach(function (k) {
      var row = bar.querySelector('[data-k="' + k + '"]'); if (!row) return;
      var need = cmNeed(e.s[k]), pc = clamp(e.xp[k] / need * 100, 0, 100), lv = row.querySelector('.xpl'), fill = row.querySelector('i');
      if (+lv.textContent !== e.s[k]) { lv.textContent = e.s[k]; row.classList.remove('up'); void row.offsetWidth; row.classList.add('up'); }
      fill.style.width = pc.toFixed(1) + '%';
    });
  }
  function xpInit() {
    var X = current && current.xp, bar = $('xpBar');
    if (!X || !play || play.replay) { bar.hidden = true; bar.innerHTML = ''; return; }
    var src = xpSrc(X.kind).o;
    bar.hidden = false; bar.innerHTML = xpBarHtml({ s: src.s, xp: src.xp });
  }
  function xpShow(i) {
    var X = current && current.xp; if (!X || !play || play.replay) return;
    if (!X.T || X.R !== play.M.rallies) { X.R = play.M.rallies; X.T = xpTrack(play.M, X.kind, X.mult); }
    var e = X.T[i]; if (!e) return;
    var keys = SK.filter(function (k) { return (e.add[k] || 0) >= 0.05; }).sort(function (a, b) { return e.add[b] - e.add[a]; });
    var bonus = i === play.M.rallies.length;
    if (keys.length) addFeed('<div class="xpline' + (bonus ? ' bonus' : '') + '">' + (bonus ? '<span class="xpk">Match bonus</span>' : '') + keys.map(function (k) { return '<span class="xpc">+' + e.add[k].toFixed(1) + ' ' + SKL[k] + '</span>'; }).join('') + '</div>');
    e.ups.forEach(function (u) { addFeed('<div class="lvup"><span class="px">LEVEL UP</span> ' + esc(X.who) + '\'s ' + SKL[u.k] + ' ' + u.from + ' &rarr; <b>' + u.to + '</b></div>'); arena.msg = SKL[u.k].toUpperCase() + ' UP! ' + u.to; if (typeof sfx === 'function') sfx('lvl'); });
    xpBarSet(e);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('.ftab'); if (!t) return;
    var k = t.dataset.ft;
    if (k === 'plan') {   // shortcut: opens (or closes) the existing Game plan panel, which stays where Key Rallies expects it
      var gb = $('gpBtn'); if (gb && !gb.hidden) { gb.click(); t.setAttribute('aria-pressed', String(!$('gpPanel').hidden)); if (!$('gpPanel').hidden) $('gpPanel').scrollIntoView({ block: 'nearest' }); }
      return;
    }
    document.querySelectorAll('.ftab').forEach(function (b) { b.setAttribute('aria-selected', String(b === t)); });
    $('feed').hidden = k !== 'feed'; $('feed2').hidden = k !== 'feed2'; $('feed3').hidden = k !== 'feed3'; $('fkey').hidden = k !== 'feed2';
    $('logs').dataset.ft = k; var f = $(k); f.scrollTop = f.scrollHeight;
  });
  function addFeed(h) { var f = $('feed'); f.insertAdjacentHTML('beforeend', h); f.scrollTop = f.scrollHeight; }
  function finish() {
    if (play.done) return;
    if (!play.replay) xpShow(play.M.rallies.length);
    play.done = true; paused = false; $('pauseBtn').setAttribute('aria-pressed', 'false'); $('pauseBtn').textContent = 'Pause'; arena.ball = null; arena.msg = play.M.res === 'W' ? 'YOU WIN!' : 'GAME OVER'; arena.cheerAll = play.M.res === 'W'; ambStop(); if (play.M.res === 'W') { sfx('fanfare', 0.8); sfx('cheer', 1.6); } else sfx('whistle', 0.7); musStop(); MUS.want = 'chill'; setTimeout(function () { if (!play || play.done) musPlay('chill'); }, 2600);
    var M = play.M, last = M.sets[M.sets.length - 1], tmsg = '';
    $('score').textContent = last[0] + ' - ' + last[1];
    $('setsTxt').textContent = M.sets.map(function (s) { return s[0] + '-' + s[1]; }).join(', ');
    boardUpd(M, M.rallies.length - 1, true); renderLive(M, M.rallies.length - 1);
    $('live').hidden = !ST.on; if (ST.on && ST.dr) stDrawer(ST.dr);   // close any panel so the result shows
    tmsg = advanceTour(M);
    if (C.tour && C.tour.done && C.tour.finish === 'Champion' && current && current.stage === 'final') arena.msg = 'CHAMPIONS!';
    showResult(M, tmsg);
    if (current && current.auto) { var cc = current; setTimeout(function () { if (current === cc && $('cmDone') && !$('arena').hidden) $('cmDone').click(); }, 2800); }   // idle: roll on to the next match
    AN.M = M; AN.lab = [$('usName').textContent, $('themName').textContent]; $('feed').classList.add('done');
    drawScene();
  }
  function skipToEnd() {
    if (!play || play.done) return;
    if (play.replay) { replayDone(); drawScene(); return; }
    play.krReq = false; if (play.kr) krHandBack();
    if (play.swAt) { play.swAt = 0; arena.flip = !arena.flip; }
    if (play.tlr) { play.tlr = null; play.keyAction = null; play.keyContact = null; $('krSkip').hidden = true; }   // a key rally replay in progress ends with the rest
    var M = play.M;
    for (var i = play.ri; i < M.rallies.length; i++) {
      var r = M.rallies[i];
      if (r.mor) setMorale(r.mor.tm);
      if (r.set !== play.lastSet) { play.lastSet = r.set; addFeed('<div class="setline">Set ' + (r.set + 1) + '</div>'); }
      if (r.to >= 0) { addFeed('<div class="setline">Timeout: ' + esc(r.to === 0 ? $('usName').textContent : $('themName').textContent) + '</div>'); if (r.to === 0 && !play.replay) seenShow(M, i); }
      addRallyLogs(r, i, M);
      if (r.sw) { addFeed('<div class="setline">' + (r.tto ? 'Technical timeout at 21 points, then switch sides' : 'Switch sides') + '</div>'); arena.flip = !arena.flip; if (!play.replay) seenShow(M, i + 1); }
    }
    play.ri = M.rallies.length; play.segs = null; play.seg = null;
    finish(); updTO();
  }
  var current = null;
  function envText(e) { if (!e || !e.beach) return 'Indoor: no wind, no sun.'; if (e.venue === 'gym') return 'Indoor sand gym: no wind, no sun, a loud crowd under the lights · Switch sides every 7 points.'; return (e.tod === 'night' ? 'Night under the lights · ' : e.tod === 'sunset' ? 'Sunset · ' : '') + (e.wx === 'hot' ? 'Hot: legs get heavy, tired players fade · ' : e.wx === 'drizzle' ? 'Drizzle: slick ball, more bump sets · ' : e.wx === 'overcast' ? 'Overcast · ' : '') + 'Wind: ' + ['calm', 'breezy', 'windy'][e.str] + (e.str ? (e.wind > 0 ? ' →' : ' ←') : '') + (e.sun ? ' · Sun in the eyes of whoever is on the left side' : '') + ' · Switch sides every 7 points.'; }
  // live timeout: the rest of the match is re-simulated from the current score with your timeout called
  function toLeft() { if (!play || play.done || !play.ri || play.kr || krHeld()) return 0; var st = play.M.rallies[play.ri - 1].state; return st ? 1 - st.to[0] : 0; }
  function fireSpec() { var c = C.cm; if (!current || !current.cm || !c || (c.specMode || 'auto') !== 'manual' || !c.spec) return null; var k = Object.keys(c.spec).filter(function (q) { return SPEC[q] && !SPEC[q].pas; })[0]; return k ? SPEC[k] : null; }
  function fireLeft() { if (!play || play.done || !play.ri) return 0; var st = play.M.rallies[play.ri - 1].state; return st && st.fset !== st.s && !(st.fire > 0) ? 1 : 0; }
  function liveFire() { var M = play.M, k = play.ri; if (!k || !fireLeft()) return; var M2 = seededSim(M.us, M.them, current.fmt, current.plan, current.len, resimSeed(M, k, 'fire'), { r: M.rallies[k - 1], rallies: M.rallies.slice(0, k), fire: true }); M.rallies = M2.rallies; M.sets = M2.sets; M.res = M2.res; M.line = M2.line; current.res = M.res; current.sets = M.sets; current.line = M.line; var F = fireSpec(); try { addFeed('<div class="setline">' + esc(F ? F.ab : 'Ability') + ' fired: 8 rallies</div>'); } catch (x) {} }
  function updTO() { var fb = $('fireBtn'), FS = fireSpec(); if (fb) { fb.hidden = !FS; if (FS) { var fl = fireLeft(); fb.disabled = !fl || !!(play && play.fireReq); var fst = play && play.ri ? play.M.rallies[play.ri - 1].state : null; fb.textContent = play && play.fireReq ? 'Firing…' : 'Fire ' + FS.ab + (fl || !fst ? '' : fst.fire > 0 ? ' (on)' : ' (used this set)'); } } krBtnUpd(); var b2 = $('toBtn'); if (!b2) return; var n = toLeft(); b2.disabled = !n || !!(play && play.toReq); b2.textContent = play && play.toReq ? 'Timeout called' : 'Timeout' + (n ? ' (1 left)' : ''); }
  /* ---- dropdowns: every select gets an animated menu (a bottom sheet on phones); the real select stays underneath, so forms, labels and saved values work as before ---- */
  var DD = null;
  function ddText(sel) { var o = sel.options[sel.selectedIndex]; return o ? o.textContent : ''; }
  function ddTitle(sel) {
    var t = sel.getAttribute('aria-label');
    if (!t && sel.id) { var l = document.querySelector('label[for="' + sel.id + '"]'); if (l) t = l.textContent; }
    if (!t) { var l2 = sel.closest('label'); if (l2) { var sp = l2.querySelector('span'); t = sp ? sp.textContent : l2.textContent; } }
    return (t || 'Choose').trim().split('·')[0].trim();
  }
  function ddSync(sel) {
    var b = sel._dd; if (!b) return;
    var t = ddText(sel), v = b.querySelector('.ddV');
    if (v.textContent !== t) v.textContent = t;
    b.disabled = sel.disabled; b.setAttribute('aria-label', ddTitle(sel) + ': ' + t);
  }
  function ddWrap(sel) {
    if (sel._dd || sel.multiple || sel.size > 1 || !sel.parentNode) return;
    var w = document.createElement('span'); w.className = 'dd';
    sel.parentNode.insertBefore(w, sel); w.appendChild(sel);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ddBtn';
    b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<span class="ddV"></span><span class="ddC" aria-hidden="true"></span>';
    w.appendChild(b); sel._dd = b; b._sel = sel; sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    ddSync(sel);
  }
  function ddScan(root) { if (!root || !root.querySelectorAll) return; if (root.tagName === 'SELECT') ddWrap(root); else root.querySelectorAll('select').forEach(ddWrap); }
  function ddOpen(sel) {
    ddClose(true);
    var b = sel._dd, r = b.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    var sheet = vw < 640 || (vw < 900 && window.matchMedia && matchMedia('(pointer: coarse)').matches);
    var pop = document.createElement('div'), back = null, cur = sel.value, i = 0, h = '';
    pop.className = 'ddPop' + (sheet ? ' sheet' : ''); pop.setAttribute('role', 'listbox'); pop.setAttribute('aria-label', ddTitle(sel));
    if (sheet) h += '<div class="ddHd">' + esc(ddTitle(sel)) + '</div>';
    var opt = function (o) { return '<button type="button" role="option" class="ddO' + (o.value === cur ? ' on' : '') + '" data-v="' + esc(o.value) + '" style="--d:' + (i++) + '" aria-selected="' + (o.value === cur) + '"' + (o.disabled ? ' disabled' : '') + '><span>' + esc(o.textContent) + '</span><i class="ddK" aria-hidden="true"></i></button>'; };
    Array.prototype.forEach.call(sel.children, function (ch) {
      if (ch.tagName === 'OPTGROUP') { h += '<div class="ddG">' + esc(ch.label) + '</div>'; Array.prototype.forEach.call(ch.children, function (o) { h += opt(o); }); }
      else if (ch.tagName === 'OPTION' && !ch.hidden) h += opt(ch);
    });
    pop.innerHTML = h;
    var host = document.fullscreenElement || document.body;
    if (sheet) { back = document.createElement('div'); back.className = 'ddBack'; host.appendChild(back); }
    host.appendChild(pop);
    if (!sheet) {
      var w = Math.min(Math.max(r.width, 220), vw - 16), below = vh - r.bottom - 10, above = r.top - 10, up = below < 220 && above > below;
      pop.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px'; pop.style.width = w + 'px';
      pop.style.maxHeight = Math.max(140, Math.min(380, up ? above : below)) + 'px';
      if (up) { pop.classList.add('up'); pop.style.bottom = (vh - r.top + 4) + 'px'; } else pop.style.top = (r.bottom + 4) + 'px';
    }
    b.setAttribute('aria-expanded', 'true');
    DD = { sel: sel, pop: pop, back: back, b: b, sheet: sheet };
    var on = pop.querySelector('.ddO.on') || pop.querySelector('.ddO:not(:disabled)');
    if (on) { on.focus({ preventScroll: true }); on.scrollIntoView({ block: 'nearest' }); }
    if (typeof sfx === 'function') sfx('tap');
  }
  function ddClose(now, keepFocus) {
    if (!DD) return; var d = DD; DD = null;
    d.b.setAttribute('aria-expanded', 'false');
    var gone = function () { if (d.pop.parentNode) d.pop.remove(); if (d.back && d.back.parentNode) d.back.remove(); };
    if (now) gone(); else { d.pop.classList.add('out'); if (d.back) d.back.classList.add('out'); setTimeout(gone, 210); }
    if (!keepFocus && document.contains(d.b)) d.b.focus({ preventScroll: true });
  }
  function ddPick(v) {
    if (!DD) return; var sel = DD.sel, b = DD.b, ch = sel.value !== v;
    ddClose(false, true);
    if (ch) { sel.value = v; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    var nb = document.contains(b) ? b : null;
    if (nb) { nb.focus({ preventScroll: true }); nb.classList.remove('pulse'); void nb.offsetWidth; if (ch) nb.classList.add('pulse'); }
  }
  ['value', 'selectedIndex'].forEach(function (k) {   // keep the button in step when code sets a select directly
    var d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, k); if (!d || !d.set) return;
    Object.defineProperty(HTMLSelectElement.prototype, k, { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { d.set.call(this, v); if (this._dd) ddSync(this); } });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.ddBtn');
    if (b && b._sel) { if (DD && DD.b === b) ddClose(); else ddOpen(b._sel); return; }
    var o = e.target.closest('.ddO');
    if (o && DD && DD.pop.contains(o)) { if (!o.disabled) ddPick(o.dataset.v); return; }
    if (DD && !DD.pop.contains(e.target)) ddClose(false, true);
  });
  document.addEventListener('keydown', function (e) {
    if (!DD) return;
    var opts = Array.prototype.slice.call(DD.pop.querySelectorAll('.ddO:not(:disabled)')), at = opts.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ddClose(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); var n = opts[clamp(at + (e.key === 'ArrowDown' ? 1 : -1), 0, opts.length - 1)] || opts[0]; if (n) n.focus(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); var n2 = e.key === 'Home' ? opts[0] : opts[opts.length - 1]; if (n2) n2.focus(); }
    else if (e.key === 'Tab') ddClose(false, true);
  }, true);
  document.addEventListener('change', function (e) { if (e.target._dd) ddSync(e.target); }, true);
  window.addEventListener('resize', function () { if (DD && !DD.sheet) ddClose(true, true); });
  document.addEventListener('scroll', function (e) { if (DD && !DD.sheet && !DD.pop.contains(e.target)) ddClose(true, true); }, true);
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      var t = m.target, sel = t.tagName === 'SELECT' ? t : t.parentNode && t.parentNode.tagName === 'SELECT' ? t.parentNode : t.parentNode && t.parentNode.parentNode && t.parentNode.parentNode.tagName === 'SELECT' ? t.parentNode.parentNode : null;
      if (sel) { ddSync(sel); return; }
      m.addedNodes.forEach(function (n) { if (n.nodeType === 1) ddScan(n); });
    });
    if (DD && !document.contains(DD.b)) ddClose(true, true);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected'] });
  ddScan(document.body);
  /* ---- priority lists: pick from a dropdown per rank, reorder with the arrows ---- */
  var PRI = {}, PRI_SEEN = {}, PRI_FLASH = null;
  var TG_ITEMS = [['pass', 'Weakest passer'], ['mental', 'Shakiest head (lowest Mental)'], ['rattled', 'Whoever is rattled right now'], ['weakhit', 'Make their weakest hitter attack'], ['spread', 'Spread it around']];
  var CALL_ITEMS = [['read', 'Read the hitter (1 and 2 mostly)'], ['line', '1 · Block line'], ['angle', '2 · Block angle'], ['fake3', '3 · Fake cross, block line'], ['fake4', '4 · Fake line, block cross'], ['pull', '5 · Pull']];
  var PRI_TAG = ['Go-to', 'Often', 'Sometimes', 'Now and then', 'Rarely', 'Rarely', 'Rarely'];
  function priReg(pid, get, set, after) { PRI[pid] = { get: get, set: set, after: after }; }
  function priHtml(pid, title, items, list, o) {
    o = o || {};
    var ok = items.filter(function (it) { return !it[2]; }).map(function (it) { return it[0]; });
    list = (list || []).filter(function (v, i, a) { return ok.indexOf(v) >= 0 && a.indexOf(v) === i; });
    if (!list.length && ok.length) list = [ok[0]];
    var n = list.length, anim = !PRI_SEEN[pid], free = ok.filter(function (v) { return list.indexOf(v) < 0; }), max = o.max || 6;
    PRI_SEEN[pid] = 1;
    var rows = list.map(function (v, i) {
      var pct = o.tags ? PRI_TAG[i] : Math.round(priShare(n, i) * (o.share || 1) * 100) + '%';
      var fl = PRI_FLASH && PRI_FLASH.pid === pid && PRI_FLASH.i === i;
      return '<li class="priR' + (anim ? ' anim' : '') + (fl ? ' flash' : '') + '" style="--d:' + i + '"><b class="priN px">' + (i + 1) + '</b>' +
        '<select data-pi="' + i + '" aria-label="' + esc(title) + ', priority ' + (i + 1) + '">' + items.map(function (it) { return '<option value="' + it[0] + '"' + (it[0] === v ? ' selected' : '') + (it[2] ? ' disabled' : '') + '>' + esc(it[1]) + (it[2] ? ' (not learned)' : '') + '</option>'; }).join('') + '</select>' +
        '<span class="priP">' + pct + '</span><span class="priB">' +
        '<button type="button" data-pa="up" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move up">&#9650;</button>' +
        '<button type="button" data-pa="dn" data-i="' + i + '"' + (i === n - 1 ? ' disabled' : '') + ' aria-label="Move down">&#9660;</button>' +
        '<button type="button" data-pa="del" data-i="' + i + '"' + (n <= 1 ? ' disabled' : '') + ' aria-label="Remove">&#10005;</button></span></li>';
    }).join('');
    if (PRI_FLASH && PRI_FLASH.pid === pid) PRI_FLASH = null;
    return '<div class="pri" data-pid="' + pid + '" data-free="' + free.join(',') + '"><div class="priT"><span>' + esc(title) + '</span><span class="priSub">' + (o.sub || 'Most important first') + '</span></div>' +
      '<ol class="priL">' + rows + '</ol>' +
      (free.length && n < max ? '<button type="button" class="priAdd" data-pa="add">+ Add a priority</button>' : '') +
      (o.foot ? '<div class="priFoot">' + o.foot + '</div>' : '') + '</div>';
  }
  document.addEventListener('change', function (e) {
    var s2 = e.target; if (!s2.matches || !s2.matches('.pri select[data-pi]')) return;
    var box = s2.closest('.pri'), R = PRI[box.dataset.pid]; if (!R) return;
    var L = R.get().slice(), i = +s2.dataset.pi, j = L.indexOf(s2.value);
    if (j >= 0 && j !== i) L[j] = L[i];   // picking one that is already on the list swaps the two
    L[i] = s2.value; PRI_FLASH = { pid: box.dataset.pid, i: i };
    R.set(L); R.after();
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.pri [data-pa]'); if (!b) return;
    var box = b.closest('.pri'), R = PRI[box.dataset.pid]; if (!R) return;
    e.preventDefault();
    var L = R.get().slice(), a = b.dataset.pa, i = +b.dataset.i, fl = i;
    if (a === 'add') { var fr = (box.dataset.free || '').split(',').filter(Boolean); if (!fr.length) return; L.push(fr[0]); fl = L.length - 1; }
    else if (a === 'del') { if (L.length <= 1) return; L.splice(i, 1); fl = -1; }
    else { var j = i + (a === 'up' ? -1 : 1); if (j < 0 || j >= L.length) return; var t = L[i]; L[i] = L[j]; L[j] = t; fl = j; }
    PRI_FLASH = fl >= 0 ? { pid: box.dataset.pid, i: fl } : null;
    if (typeof sfx === 'function') sfx('tap');
    R.set(L); R.after();
  });
  var PRI_NOTE = 'Priorities run top to bottom: the first gets about half the time, the second about a quarter, and so on. Use the arrows to reorder.';
  function simPri() { if (!C.simPri) C.simPri = { tgs: ['pass', 'mental'], calls: ['read'] }; return C.simPri; }
  function simPriRender() {
    var P = simPri();
    priReg('sim-tgs', function () { return simPri().tgs; }, function (L) { simPri().tgs = L; save(); }, simPriRender);
    priReg('sim-calls', function () { return simPri().calls; }, function (L) { simPri().calls = L; save(); }, simPriRender);
    $('planTgsBox').innerHTML = priHtml('sim-tgs', 'Serve targets', TG_ITEMS, P.tgs, { share: tgShare(P.tgs.length), foot: 'The other ' + Math.round((1 - tgShare(P.tgs.length)) * 100) + '%: anywhere.' });
    $('planCallsBox').innerHTML = priHtml('sim-calls', 'Block calls', CALL_ITEMS, P.calls, { foot: 'Each call is used about 85% of the time it comes up; the blocker reads the hitter the rest. Calls 3 to 5 need the blocker to have learned them.' });
  }
  // change tactics mid-match: everything from the next point on is replayed with the new plan
  var GP_KEYS = [['serve', 'smode'], ['off', 'off'], ['setStyle', 'set'], ['opt', 'opt'], ['to', 'to']];
  function gpNorm(pl) { if (pl.blocker === 'eli') pl.blocker = 'p0'; else if (pl.blocker === 'partner') pl.blocker = play && play.M ? 'p' + Math.max(0, play.M.us.findIndex(function (p) { return !p.isEli; })) : 'p1'; return pl; }
  function gpRender() {
    if (!current || !current.plan || !play) return;
    var pl = gpNorm(current.plan), us = play.M.us;
    var sel = function (key, opts) { return '<label class="lk"><span>' + opts[0] + '</span><select data-gp="' + key + '">' + opts[1].map(function (o) { return '<option value="' + o[0] + '"' + (pl[key] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; };
    var tg = planTgs(pl).slice(), cl = planCalls(pl).slice();
    priReg('gp-tgs', function () { return planTgs(current.plan).slice(); }, function (L) { current.plan.tgs = L; }, gpApplied);
    priReg('gp-calls', function () { return planCalls(current.plan).slice(); }, function (L) { current.plan.calls = L; }, gpApplied);
    $('gpPanel').innerHTML = '<div class="mini">Changes kick in from the next point.' + (play.gpMsg ? ' <b>' + esc(play.gpMsg) + '</b>' : '') + '</div><div class="srgrid">' +
      GP_KEYS.map(function (k) { return sel(k[0], CM_PSOPT[k[1]]); }).join('') +
      sel('blocker', ['Who takes the net', [['best', 'Better blocker takes the net']].concat(us.map(function (p, i) { return ['p' + i, (p.name || 'Bare') + ' takes the net']; }))]) +
      priHtml('gp-tgs', 'Serve targets', TG_ITEMS, tg, { share: tgShare(tg.length) }) + priHtml('gp-calls', 'Block calls', CALL_ITEMS, cl) + '</div>';
  }
  function liveReplan() {
    var M = play.M, k = play.ri; if (!k) return false;
    var M2 = seededSim(M.us, M.them, current.fmt, current.plan, current.len, resimSeed(M, k, 'plan:' + JSON.stringify(current.plan)), { r: M.rallies[k - 1], rallies: M.rallies.slice(0, k) });
    M.rallies = M2.rallies; M.sets = M2.sets; M.res = M2.res; M.line = M2.line;
    current.res = M.res; current.sets = M.sets; current.line = M.line;
    if (current.onPlan) current.onPlan(current.plan);
    return true;
  }
  function gpApplied() {
    if (!play || play.done) { gpRender(); return; }
    play.planReq = true;
    if (!play.segs && play.ri && !play.kr && !krHeld()) { play.planReq = false; liveReplan(); }
    play.gpMsg = 'New plan in.'; gpRender(); addFeed('<div class="setline">Game plan changed</div>');
  }
  $('gpPanel').addEventListener('change', function (e) {
    var k = e.target.dataset.gp; if (!k || !play || play.done) return;
    current.plan[k] = e.target.value; gpApplied();
  });
  function liveTimeout() {
    var M = play.M, k = play.ri; if (!k || toLeft() < 1) return;
    var M2 = seededSim(M.us, M.them, current.fmt, current.plan, current.len, resimSeed(M, k, 'timeout'), { r: M.rallies[k - 1], rallies: M.rallies.slice(0, k), forceTO: true });
    M.rallies = M2.rallies; M.sets = M2.sets; M.res = M2.res; M.line = M2.line;
    current.res = M.res; current.sets = M.sets; current.line = M.line;
  }
  function sumSt(ps) { var t = { k: 0, ae: 0, att: 0, ace: 0, se: 0, blk: 0, dig: 0, ast: 0, sre: 0, rec: 0, sa: 0, sg: 0, bhe: 0, sva: 0, pr: 0, prn: 0, nf: 0, oht: 0, gd: 0 }; ps.forEach(function (p) { Object.keys(t).forEach(function (k) { t[k] += p.st[k]; }); }); return t; }
  function hitPct(s) { if (!s.att) return '.000'; var v = (s.k - s.ae) / s.att; return (v < 0 ? '-' : '') + Math.abs(v).toFixed(3).replace(/^0/, ''); }
  function passRt(s) { return s.prn ? (s.pr / s.prn).toFixed(2) : '-'; }
  function servePct(s) { return s.sva ? Math.round((s.sva - s.se) / s.sva * 100) + '%' : '-'; }
  function setPct(s) { return s.sa ? Math.round(s.sg / s.sa * 100) + '%' : '-'; }
  function boxTable(ps, sts) {
    var stOf = function (p, i) { return sts ? sts[i] : p.st; };
    var cols = [['K', 'k'], ['E', 'ae'], ['TA', 'att'], ['Hit%', hitPct], ['Ace', 'ace'], ['SE', 'se'], ['Srv%', servePct], ['Blk', 'blk'], ['Dig', 'dig'], ['GD', 'gd'], ['Ast', 'ast'], ['SA', 'sa'], ['Set%', setPct], ['BHE', 'bhe'], ['NF', 'nf'], ['Rec', 'rec'], ['SRE', 'sre'], ['PR', passRt]];
    var row = function (name, st, cls) { return '<tr class="' + (cls || '') + '"><td>' + esc(name) + '</td>' + cols.map(function (c) { return '<td>' + (typeof c[1] === 'function' ? c[1](st) : st[c[1]] || 0) + '</td>'; }).join('') + '</tr>'; };
    return '<div class="box"><table><thead><tr><th>Player</th>' + cols.map(function (c) { return '<th' + (STD[c[0]] ? tipA(c[0], STD[c[0]]) : '') + '>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      ps.map(function (p, i) { return row(p.name || 'Bare', stOf(p, i), p.isEli ? 'me' : ''); }).join('') + row('Team', sumSt(ps.map(function (p, i) { return { st: stOf(p, i) }; })), 'tot') + '</tbody></table></div>';
  }
  function callTable(L) {
    var c = L.calls || {}, ks = CALLS.filter(function (k) { return c[k] && c[k].n; });
    if (!ks.length) return '';
    return '<span class="label">Your block calls when they attacked</span><div class="box"><table><thead><tr><th>Call</th><th>Times</th><th>Mix-ups</th><th>Stuffs</th><th>Digs</th><th>Their errors</th><th>Our net faults</th><th>Kills against</th><th>Stopped</th></tr></thead><tbody>' +
      ks.map(function (k) { var x = c[k]; return '<tr><td>' + CALLL[k] + '</td><td>' + x.n + '</td><td>' + (x.miss || 0) + '</td><td>' + x.stuff + '</td><td>' + x.dig + '</td><td>' + x.err + '</td><td>' + (x.nf || 0) + '</td><td>' + x.kill + '</td><td>' + Math.round((x.n - x.kill - (x.nf || 0)) / x.n * 100) + '%</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function pointsTable(M) {
    var u = sumSt(M.us), t = sumSt(M.them);
    var uw = M.rallies.filter(function (r) { return r.win === 0; }).length, tw = M.rallies.length - uw;
    var rows = [
      ['Kills', u.k, t.k], ['Aces', u.ace, t.ace], ['Blocks', u.blk, t.blk],
      ['Their errors', t.se + (t.ae - u.blk) + t.bhe + (t.nf || 0), u.se + (u.ae - t.blk) + u.bhe + (u.nf || 0)]
    ];
    rows.push(['Other', uw - rows.reduce(function (s, r) { return s + r[1]; }, 0), tw - rows.reduce(function (s, r) { return s + r[2]; }, 0)]);
    rows.push(['Total points', uw, tw]);
    return '<div class="pts"><span class="label">Points from</span><span class="label">Us</span><span class="label">Them</span>' +
      rows.filter(function (r, i) { return i !== 4 || r[1] || r[2]; }).map(function (r) { return '<span>' + r[0] + '</span><b>' + r[1] + '</b><b>' + r[2] + '</b>'; }).join('') + '</div>';
  }
  // the beach triangle: did a point end on the serve, on the receiving team's first attack, or later in transition?
  function phaseOf(r) {
    var ev = r.ev, last = ev[ev.length - 1].a, sv = ev[0].s;
    if (last === 'serr' || last === 'ace' || last === 'shank') return 'serve';
    var atts = ev.filter(function (e) { return e.a === 'attack'; });
    return atts.length <= 1 && (!atts.length || atts[0].s !== sv) ? 'first' : 'trans';
  }
  function phaseTable(M) {
    var P = { serve: [0, 0], first: [0, 0], trans: [0, 0] }, so = [0, 0], soN = [0, 0];
    M.rallies.forEach(function (r) { P[phaseOf(r)][r.win]++; var rc = 1 - r.ev[0].s; soN[rc]++; if (r.win === rc) so[rc]++; });
    var rows = [['Ended on the serve', 'serve'], ['First ball', 'first'], ['Transition', 'trans']].map(function (x) { var a = P[x[1]], d = a[0] - a[1]; return '<span>' + x[0] + '</span><b>' + a[0] + '</b><b>' + a[1] + '</b><b class="' + (d > 0 ? 'pos' : d < 0 ? 'neg' : '') + '">' + (d > 0 ? '+' : '') + d + '</b>'; }).join('');
    var pct = function (i) { return soN[i] ? Math.round(so[i] / soN[i] * 100) + '%' : '-'; };
    var rk = ['serve', 'first', 'trans'].map(function (k) { return [k, P[k][0] - P[k][1]]; }).sort(function (a, b) { return b[1] - a[1]; });
    var NM = { serve: 'the serving game', first: 'first-ball offense', trans: 'transition (digs turned into points)' };
    var note = (rk[0][1] > 0 ? 'Won the most in ' + NM[rk[0][0]] + ' (+' + rk[0][1] + ').' : 'No phase went your way.') + (rk[2][1] < 0 ? ' Lost the most in ' + NM[rk[2][0]] + ' (' + rk[2][1] + ').' : '');
    return '<div class="pts tri"><span class="label">Phase</span><span class="label">Us</span><span class="label">Them</span><span class="label">+/-</span>' + rows +
      '<span>Sideout %</span><b>' + pct(0) + '</b><b>' + pct(1) + '</b><b></b></div><p class="mini trinote">' + note + ' Real beach teams side out roughly 55 to 70% of the time.</p>';
  }
  /* ---------- replays and analysis: every point can be replayed; every skill gets a breakdown ---------- */
  var AN = { M: null, s: 0, i: -1, sk: 'hit', lab: ['', ''], maps: {}, mid: 0, from: null };
  var AN_SK = [['serve', 'Serve'], ['pass', 'Pass'], ['set', 'Set'], ['hit', 'Hit'], ['block', 'Block'], ['def', 'Defense'], ['mental', 'Mental']];
  var Q3 = ['scramble', 'OK', 'perfect'], SQL = { perfect: 'perfect', good: 'good', tight: 'tight to the net', off: 'off the net', overset: 'overset', bhe: 'whistled', option: 'option' };
  function anNm(M, s, i) { var p = (s === 0 ? M.us : M.them)[i]; return p ? (p.name || 'Bare').split(' ')[0] : '?'; }
  function anRes(ev, k) {   // what an attack turned into
    var n = ev[k + 1]; if (!n) return 'other';
    if (n.a === 'kill' || (n.a === 'dig' && n.lost)) return 'kill';
    if (n.a === 'aerr' || n.a === 'whistle' || (n.a === 'net' && n.hitter)) return 'err';
    if (n.a === 'block') return n.cover ? 'cover' : 'blk';
    if (n.a === 'net') return 'fault';
    if (n.a === 'dig') return 'dug';
    return 'other';
  }
  // step-by-step story of one point
  function anPoint(M, ri) {
    var r = M.rallies[ri], ev = r.ev, nm = function (s, i) { return anNm(M, s, i); }, L = [], keyNote = '';
    ev.forEach(function (e, k) {
      var feedback = keyContactResult(e, ev[k + 1]);
      if (feedback) keyNote = ' · Coached ' + e.coached + ' · ' + feedback[0];
      var t = '';
      if (e.a === 'serve') t = nm(e.s, e.i) + ' serves a ' + SVL[e.type].toLowerCase() + ' at ' + nm(e.ts, e.ti) + (e.zone ? ' (' + ({ body: 'at the body', deep: 'deep', short: 'short', seam: 'the seam', line: 'down the line' })[e.zone] + ')' : '');
      else if (e.a === 'serr') t = 'Service error' + (e.out ? ' (' + e.out + ')' : '');
      else if (e.a === 'ace') t = 'Ace' + (e.let ? ' off the tape' : '');
      else if (e.a === 'shank') t = 'Shanked pass: point to the server';
      else if (e.a === 'pass') t = nm(e.s, e.i) + ' passes: ' + Q3[e.q] + (e.tight ? ', drifts tight' : '');
      else if (e.a === 'set') t = nm(e.s, e.i) + ' sets: ' + (SQL[e.sq] || e.sq) + (e.js ? ' (jump set)' : e.hand ? ' (hands)' : ' (bump)');
      else if (e.a === 'attack') t = e.shot === 'free' ? nm(e.s, e.i) + ' sends a free ball over' : nm(e.s, e.i) + ': ' + (e.opt ? 'option, ' : '') + (e.soft ? 'soft ' : '') + ATL[e.dir].toLowerCase() + (e.call ? ' vs ' + CALLL[e.call] : '') + (e.adj ? ', read the block' : '') + (e.faked ? ', fooled by the fake' : '') + (e.miss ? ', defense had a mix-up' : '');
      else if (e.a === 'dig') t = nm(e.s, e.i) + (e.pancake ? ' pancakes it' : e.shank ? (e.lost ? ' gets to it but shanks it; ' + nm(e.s, e.sv) + " can't run it down" : ' shanks it; ' + nm(e.s, e.sv) + ' runs it down') : e.touch ? ' gets a block touch' : ' digs it: ' + Q3[e.q] + (e.dive ? ', diving' : '') + (e.read ? ', read it early' : ''));
      else if (e.a === 'block') t = nm(e.s, e.i) + (e.cover ? ' blocks it, covered' : ' stuffs it');
      else if (e.a === 'kill') t = e.shankLost ? '' : e.tool ? 'Kill off the block' : e.tch ? 'Kill (a defender got a hand on it)' : 'Kill';
      else if (e.a === 'aerr') t = 'Attack error' + (e.ant ? ' (antenna)' : e.close ? ' (just out)' : '');
      else if (e.a === 'net') t = nm(e.s, e.i) + (e.under ? ' interference' : ' net fault');
      else if (e.a === 'whistle') t = 'Whistle: ' + (e.call === 'tip' ? 'open-hand tip' : 'fault');
      else if (e.a === 'joust') t = 'Joust at the net';
      else if (e.a === 'over') t = 'Pass drifts over the net';
      if (t) L.push('<li>' + esc(t) + '</li>');
    });
    return '<div class="ptbox"><div class="row"><button type="button" class="btn" data-rp="' + ri + '">▶ Replay (slow)</button><span class="mini">Point ' + (ri + 1) + ' · ' + (r.win === 0 ? esc(AN.lab[0] || 'Us') : esc(AN.lab[1] || 'Them')) + ' win it' + (r.sp >= 0 ? (r.mp ? ' · match point' : ' · set point') : '') + esc(keyNote) + '</span></div><ol class="ptl">' + L.join('') + '</ol></div>';
  }
  // replay one rally in slow motion on the court, then put the final score back
  function replayRally(ri, returnTo) {
    var M = AN.M; if (!M || !M.rallies[ri] || !play || !play.done) return;
    var r = M.rallies[ri], r2 = Object.assign({}, r, { to: -1, toShown: true, sw: false, tto: false }); if (M.env) BGV = { venue: M.env.venue || 'beach', tod: M.env.tod || null };
    loopId++; lastTs = 0; paused = false;
    var showResultAfter = !$('result').hidden;
    $('result').hidden = true;
    if (ST.on && ST.dr) stDrawer(ST.dr);
    play = { M: { rallies: [r2], us: M.us, them: M.them, env: M.env, sets: M.sets, res: M.res, line: M.line }, legend: play.legend, ri: 0, segs: null, si: 0, t: 0, seg: null, from: null, to: null, wait: 300, done: false, lastSet: r.set, replay: { M: M, ri: ri, returnTo: returnTo, showResultAfter: showResultAfter, speed: speed } };
    $('coachStatus').textContent = '';
    arena.flip = ri ? !!M.rallies[ri - 1].state.flip : false; arena.ball = null; arena.msg = ''; arena.cheerAll = false;
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.x = pl.tx = pl.hx; pl.d = pl.td = pl.hd; pl.vx = pl.vd = 0; pl.jump = 0; pl.air = false; pl.jh = 0; pl.vz = 0; pl.apr = null; pl.pose = 'idle'; pl.ritual = null; pl.diveOn = false; pl.swingT = pl.atkT = pl.loadT = pl.drawT = null; pl._hx = null; pl.sprint = 0; }); });
    var pv = ri ? M.rallies[ri - 1] : null; $('score').textContent = pv ? pv.score[0] + ' - ' + pv.score[1] : '0 - 0';
    setSpeed(0.5);
    $('pauseBtn').textContent = 'Pause'; $('pauseBtn').setAttribute('aria-pressed', 'false');
    if (returnTo) $('pauseBtn').focus({ preventScroll: true });
    sayPlay('Replay: point ' + (ri + 1) + ' at ½ speed'); sayCall('');
    $('court').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    var myId = loopId; requestAnimationFrame(function (ts) { tick(ts, myId); });
  }
  function replayDone() {
    if (play.replay.hl) { hlDone(); return; }
    var replay = play.replay, M = replay.M, last = M.sets[M.sets.length - 1];
    play.done = true; arena.ball = null; arena.msg = ''; play.M = M;
    $('result').hidden = !replay.showResultAfter;
    setSpeed(replay.speed);
    $('score').textContent = last[0] + ' - ' + last[1]; $('setsTxt').textContent = M.sets.map(function (s2) { return s2[0] + '-' + s2[1]; }).join(', '); sayPlay('Replay over. Tap another point to watch it.');
    if (replay.returnTo && replay.returnTo.isConnected) {
      replay.returnTo.focus({ preventScroll: true });
      replay.returnTo.scrollIntoView({ block: 'nearest' });
    }
  }
  // ---- per-skill breakdowns ----
  function anClips(list) {
    var u = []; list.forEach(function (x) { if (u.indexOf(x) < 0) u.push(x); });
    if (!u.length) return '';
    return '<span class="clips">' + u.slice(0, 6).map(function (ri) { return '<button type="button" class="clip" data-rp="' + ri + '" aria-label="Replay point ' + (ri + 1) + '">▶ ' + (ri + 1) + '</button>'; }).join('') + (u.length > 6 ? '<span class="mini">+' + (u.length - 6) + ' more</span>' : '') + '</span>';
  }
  function anCR(list) { var c = anClips(list); return c ? '<tr class="cr"><td colspan="@C"><span class="mini">Replay:</span> ' + c + '</td></tr>' : ''; }
  function anPct(a, b) { return b ? Math.round(100 * a / b) + '%' : '-'; }
  function anTable(head, rows) { return '<div class="antw"><table class="antab"><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('').replace(/@C/g, head.length) + '</tbody></table></div>'; }
  function anBar(share) { return '<span class="anbarx"><i style="width:' + Math.round(share * 100) + '%"></i></span>'; }
  function anHeat(v) { return v == null ? 'transparent' : v >= 0.35 ? 'color-mix(in srgb, var(--good) 70%, transparent)' : v >= 0.15 ? 'color-mix(in srgb, var(--good) 38%, transparent)' : v >= 0 ? 'color-mix(in srgb, var(--sand) 45%, transparent)' : 'color-mix(in srgb, var(--leg) 55%, transparent)'; }
  // schematic of the far court: net on the left, line side on top
  function anMap(zones, title, note) {
    return '<div class="anmap"><span class="label">' + title + '</span><svg viewBox="0 0 220 112" role="img" aria-label="' + esc(title) + '"><rect x="10" y="6" width="200" height="100" fill="none" stroke="var(--line)" stroke-width="2"/><line x1="10" y1="2" x2="10" y2="110" stroke="var(--ink)" stroke-width="4" stroke-dasharray="3 2"/>' +
      zones.map(function (z) { return '<rect x="' + (10 + z.x) + '" y="' + (6 + z.y) + '" width="' + z.w + '" height="' + z.h + '" fill="' + anHeat(z.v) + '" stroke="var(--line)" stroke-width=".6" stroke-dasharray="2 2"/><text x="' + (10 + z.x + z.w / 2) + '" y="' + (6 + z.y + z.h / 2 - 2) + '" text-anchor="middle" font-size="7" fill="var(--ink)" font-weight="700">' + esc(z.l) + '</text><text x="' + (10 + z.x + z.w / 2) + '" y="' + (6 + z.y + z.h / 2 + 7) + '" text-anchor="middle" font-size="6.5" fill="var(--ink)">' + (z.n ? z.t : '—') + '</text>'; }).join('') +
      '<text x="12" y="111" font-size="6" fill="var(--mute)">net</text></svg><div class="mini">' + note + '</div></div>';
  }
  // the real court: every ball drawn where it actually went (tap a dot to replay that point)
  var AN_COL = { kill: '#2E9E5B', dug: '#E2A93B', blk: '#6A4FB3', err: '#D8463B', ace: '#2E9E5B', q0: '#8BD49C', q1: '#E2A93B', q2: '#9AA0B5' };
  function anHome(s2, i) { var f = (arena && arena.fmt) || 2, h = (HOME[f] || HOME[2])[i] || [80, 0.5]; return { x: s2 === 0 ? h[0] : W - h[0], d: h[1] }; }
  function anCourt(spots, title, legend) {
    var id = 'anc' + (++AN.mid); AN.maps[id] = spots;
    return '<div class="anmap"><span class="label">' + title + '</span><canvas class="ancv" id="' + id + '" width="640" height="320" role="img" aria-label="' + esc(title) + ': ' + spots.length + ' balls"></canvas><div class="anleg">' + legend.map(function (l) { return '<span><i style="background:' + AN_COL[l[0]] + '"></i>' + l[1] + '</span>'; }).join('') + '</div><div class="mini">The real court, net in the middle. Tap a dot to replay that point.</div></div>';
  }
  function anDrawMaps() {
    if (!arena) return; if (AN.M && AN.M.env) BGV = { venue: AN.M.env.venue || 'beach', tod: AN.M.env.tod || null };
    Object.keys(AN.maps).forEach(function (id) {
      var cv2 = $(id); if (!cv2) return; var g = cv2.getContext('2d'), fl = arena.flip, spots = AN.maps[id], indoor = arena.fmt === 6, L = tok('--line');
      arena.flip = false;
      g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = indoor ? tok('--panel2') : tok('--sky'); g.fillRect(0, 0, W, H); g.drawImage(bgCanvas(indoor), 0, 0); if (!indoor) drawCrowd(g, 0, true);
      var P = function (x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
      var ln = function (A, B, c) { var n = Math.max(Math.abs(B.x - A.x), Math.abs(B.y - A.y)) | 0; for (var i = 0; i <= n; i++) P(A.x + (B.x - A.x) * i / (n || 1), A.y + (B.y - A.y) * i / (n || 1), 1, 1, c); };
      var lc = indoor ? tok('--ball') : (LINEC[scene().lines] || tok('--up')), a = proj(22, 0.06), b = proj(298, 0.06), c2 = proj(298, 0.94), e = proj(22, 0.94);
      ln(a, b, lc); ln(b, c2, lc); ln(c2, e, lc); ln(e, a, lc);
      var n0 = proj(NETX, -0.04, NETH), n1 = proj(NETX, 1.04, NETH), b0 = proj(NETX, -0.04, 0), b1 = proj(NETX, 1.04, 0);
      ln(b0, n0, L); ln(b1, n1, L); for (var t = 0; t <= 3; t++) ln({ x: n0.x, y: n0.y + t * 3 }, { x: n1.x, y: n1.y + t * 3 }, t ? 'rgba(27,35,64,.35)' : L);
      spots.slice().sort(function (p1, p2) { return p1.d - p2.d; }).forEach(function (sp) {
        var q = proj(sp.x, clamp(sp.d, -0.3, 1.3), 0); sp.sx = q.x * 2; sp.sy = q.y * 2;
        if (sp.c === 'blk' || sp.c === 'err') { P(q.x - 3, q.y - 3, 7, 7, L); P(q.x - 2, q.y - 2, 5, 5, AN_COL[sp.c]); P(q.x - 1, q.y - 1, 3, 3, L); }   // misses get a hollow marker
        else { P(q.x - 3, q.y - 2, 7, 5, L); P(q.x - 2, q.y - 3, 5, 7, L); P(q.x - 2, q.y - 2, 5, 5, AN_COL[sp.c]); P(q.x - 1, q.y - 2, 1, 1, '#FFFFFF'); }
      });
      arena.flip = fl;
    });
  }
  function anSpotsHit(M, S, I) {
    var out = [], hd = anHome(S, I).d;
    M.rallies.forEach(function (r, ri) { r.ev.forEach(function (e, k) {
      if (e.a !== 'attack' || e.s !== S || e.i !== I || e.shot === 'free') return;
      var o = anRes(r.ev, k), n = r.ev[k + 1] || {}, dir = e.s === 0 ? 1 : -1, sp;
      if (o === 'blk') { sp = { x: NETX - dir * 5, d: clamp(hd + (hashN(ri + ':' + k) % 9 - 4) / 40, 0.1, 0.9), c: 'blk' }; }
      else if (o === 'err') { if (n.a === 'aerr') { sp = n.ant ? { x: NETX + dir * 3, d: hd < 0.5 ? 1.02 : -0.02 } : n.close ? atkZone(e, r, k, hd) : atkOut(e, r, k, hd); if (n.close && !n.ant) sp = { x: sp.x, d: sp.d < 0.5 ? 0.04 : 0.96 }; } else sp = { x: NETX - dir * 4, d: hd }; sp = { x: sp.x, d: sp.d, c: 'err' }; }
      else if (o === 'kill' || o === 'dug' || o === 'cover') { var lz = r.land && r.land[k] ? r.land[k] : atkZone(e, r, k, hd); sp = { x: lz.x, d: lz.d, c: o === 'kill' ? 'kill' : 'dug' }; }
      else return;
      sp.ri = ri; out.push(sp);
    }); });
    return out;
  }
  function anSpotsServe(M, S, I) {
    var out = [];
    M.rallies.forEach(function (r, ri) { r.ev.forEach(function (e, k) {
      if (e.a !== 'serve' || e.s !== S || e.i !== I) return;
      var n = r.ev[k + 1] || {}, RS = e.ts === 0 ? M.us : M.them, rh = anHome(e.ts, e.ti), oh = RS.length === 2 ? anHome(e.ts, 1 - e.ti) : null, sp = srvSpot(e, r, k, n, rh.x, rh.d, oh ? oh.d : null);
      if (n.a === 'serr' && n.out === 'net') sp = { x: NETX + (e.s === 0 ? -4 : 4), d: sp.d };
      out.push({ x: sp.x, d: sp.d, ri: ri, c: n.a === 'serr' ? 'err' : (n.a === 'ace' || n.a === 'shank') ? 'ace' : n.a === 'pass' ? 'q' + n.q : 'q1' });
    }); });
    return out;
  }
  function anSpotsDef(M, S, I) {
    var out = [];
    M.rallies.forEach(function (r, ri) { r.ev.forEach(function (e, k) {
      if (e.a !== 'attack' || e.s === S || e.shot === 'free') return;
      var n = r.ev[k + 1] || {}, mine = (n.a === 'dig' && n.s === S && n.i === I) || (n.a === 'kill' && n.s === S && n.ti === I && !n.tool); if (!mine) return;
      var hd = anHome(e.s, e.i).d, lz = r.land && r.land[k] ? r.land[k] : atkZone(e, r, k, hd);
      out.push({ x: lz.x, d: lz.d, ri: ri, c: n.a === 'kill' || n.lost ? 'err' : n.q >= 1 ? 'kill' : 'dug' });
    }); });
    return out;
  }
  function anHit(M, S, I) {
    var D = {}, calls = {}, tot = 0, fb = [0, 0, 0], tr = [0, 0, 0];
    M.rallies.forEach(function (r, ri) { r.ev.forEach(function (e, k) {
      if (e.a !== 'attack' || e.s !== S || e.i !== I || e.shot === 'free') return;
      var key = (e.soft ? 's_' : '') + e.dir, o = anRes(r.ev, k), d = D[key] = D[key] || { n: 0, kill: 0, err: 0, blk: 0, dug: 0, clips: [], w: [] }; tot++;
      d.n++; if (o === 'kill') d.kill++; else if (o === 'err') d.err++; else if (o === 'blk') d.blk++; else if (o === 'dug' || o === 'cover') d.dug++;
      d.clips.push(ri); if (o === 'kill') d.w.push(ri);
      var first = !r.ev.slice(0, k).some(function (x) { return x.a === 'attack'; }), ph = first ? fb : tr; ph[0]++; if (o === 'kill') ph[1]++; if (o === 'err' || o === 'blk') ph[2]++;
      if (e.call) { var c = calls[e.call] = calls[e.call] || { n: 0, kill: 0, err: 0, clips: [] }; c.n++; if (o === 'kill') c.kill++; if (o === 'err' || o === 'blk') c.err++; c.clips.push(ri); }
    }); });
    if (!tot) return '<div class="mini">No attacks in this match.</div>';
    var keys = Object.keys(D).sort(function (a, b) { return D[b].n - D[a].n; }), best = keys.filter(function (k) { return D[k].n >= 3; }).sort(function (a, b) { return (D[b].kill - D[b].err - D[b].blk) / D[b].n - (D[a].kill - D[a].err - D[a].blk) / D[a].n; });
    var lbl = function (k) { return k.indexOf('s_') === 0 ? 'Soft ' + ATL[k.slice(2)].toLowerCase() : ATL[k]; };
    var rows = keys.map(function (k) { var d = D[k], eff = (d.kill - d.err - d.blk) / d.n; return '<tr><td><b>' + lbl(k) + '</b>' + anBar(d.n / tot) + '</td><td>' + d.n + '</td><td>' + anPct(d.kill, d.n) + '</td><td>' + (d.err + d.blk) + '</td><td>' + d.dug + '</td><td class="' + (eff >= 0.25 ? 'g' : eff < 0 ? 'b' : '') + '">' + eff.toFixed(3).replace(/^0/, '').replace(/^-0/, '-') + '</td></tr>' + anCR(d.clips); });
    AN.from = anHome(S, I); var map = anCourt(anSpotsHit(M, S, I), 'Where every attack went', [['kill', 'Kill'], ['dug', 'Dug'], ['blk', 'Blocked (at the net)'], ['err', 'Error']]);
    var callRows = Object.keys(calls).map(function (c) { var d = calls[c]; return '<tr><td>' + CALLL[c] + '</td><td>' + d.n + '</td><td>' + anPct(d.kill, d.n) + '</td><td>' + d.err + '</td></tr>' + anCR(d.clips); });
    var go = best[0] ? lbl(best[0]) + ' worked best (' + anPct(D[best[0]].kill, D[best[0]].n) + ' kills on ' + D[best[0]].n + ')' : 'Not enough swings to call a best shot';
    return '<div class="ansum"><b>Most used:</b> ' + lbl(keys[0]) + ' (' + Math.round(D[keys[0]].n / tot * 100) + '% of attacks). <b>What worked:</b> ' + go + '. Off the serve: ' + anPct(fb[1], fb[0]) + ' kills on ' + fb[0] + '; in transition: ' + anPct(tr[1], tr[0]) + ' on ' + tr[0] + '.</div>' +
      anTable(['Shot', 'Att', 'Kill%', 'Err+Blk', 'Dug', 'Eff'], rows) + map + (callRows.length ? '<span class="label">Against each block call</span>' + anTable(['Defense showed', 'Att', 'Kill%', 'Err+Blk'], callRows) : '') +
      '<div class="mini">Eff = (kills − errors − blocked) ÷ attempts. Above .250 is good on sand; below 0 is costing points.</div>';
  }
  function anServe(M, S, I) {
    var T = {}, Zs = {}, tot = 0;
    M.rallies.forEach(function (r, ri) { r.ev.forEach(function (e, k) {
      if (e.a !== 'serve' || e.s !== S || e.i !== I) return; tot++;
      var n = r.ev[k + 1] || {}, o = n.a === 'serr' ? 'err' : n.a === 'ace' || n.a === 'shank' ? 'ace' : 'in', q = n.a === 'pass' ? n.q : null;
      [[T, e.type], [Zs, e.zone || 'body']].forEach(function (pr) { var d = pr[0][pr[1]] = pr[0][pr[1]] || { n: 0, err: 0, ace: 0, pq: 0, pn: 0, won: 0, clips: [] }; d.n++; if (o === 'err') d.err++; if (o === 'ace') d.ace++; if (q != null) { d.pq += q + 1; d.pn++; } if (r.win === S) d.won++; d.clips.push(ri); });
    }); });
    if (!tot) return '<div class="mini">No serves in this match.</div>';
    var row = function (lbl, d) { return '<tr><td><b>' + lbl + '</b>' + anBar(d.n / tot) + '</td><td>' + d.n + '</td><td>' + d.ace + '</td><td>' + d.err + '</td><td>' + (d.pn ? (d.pq / d.pn).toFixed(1) : '-') + '</td><td>' + anPct(d.won, d.n) + '</td></tr>' + anCR(d.clips); };
    var ZL = { body: 'At the body', deep: 'Deep', short: 'Short', seam: 'The seam', line: 'Down the line' };
    AN.from = null; var map = anCourt(anSpotsServe(M, S, I), 'Where every serve landed', [['ace', 'Ace'], ['q0', 'Forced a scramble'], ['q1', 'OK pass'], ['q2', 'Perfect pass'], ['err', 'Error']]);
    return anTable(['Serve', 'Srv', 'Aces', 'Err', 'Their pass', 'Won'], Object.keys(T).map(function (t) { return row(SVL[t], T[t]); })) +
      anTable(['Target', 'Srv', 'Aces', 'Err', 'Their pass', 'Won'], Object.keys(Zs).map(function (z) { return row(ZL[z] || z, Zs[z]); })) + map +
      '<div class="mini">Their pass is the receiver\'s pass rating (1 scramble, 2 OK, 3 perfect). Lower means the serve did its job.</div>';
  }
  function anPass(M, S, I) {
    var T = {}, tot = 0, so = 0, cl = { q: [[], [], []], ace: [] };
    M.rallies.forEach(function (r, ri) { r.ev.forEach(function (e, k) {
      if (e.a !== 'serve' || e.ts !== S || e.ti !== I) return;
      var n = r.ev[k + 1] || {}; if (n.a === 'serr') return; tot++;
      var d = T[e.type] = T[e.type] || { n: 0, r: 0, ace: 0, so: 0, clips: [] }; d.n++; d.clips.push(ri);
      if (n.a === 'ace' || n.a === 'shank') { d.ace++; cl.ace.push(ri); } else if (n.a === 'pass') { d.r += n.q + 1; cl.q[n.q].push(ri); }
      if (r.win === S) { d.so++; so++; }
    }); });
    if (!tot) return '<div class="mini">They never served at this player.</div>';
    var avg = 0, pn = 0; Object.keys(T).forEach(function (t) { avg += T[t].r; pn += T[t].n - T[t].ace; });
    return '<div class="ansum">Served ' + tot + ' times. Pass rating ' + (pn ? (avg / pn).toFixed(2) : '-') + ' (3 is perfect). Sided out ' + anPct(so, tot) + '.</div>' +
      anTable(['Serve faced', 'Times', 'Pass avg', 'Aced', 'Sided out'], Object.keys(T).map(function (t) { var d = T[t], pc = d.n - d.ace; return '<tr><td><b>' + SVL[t] + '</b>' + anBar(d.n / tot) + '</td><td>' + d.n + '</td><td>' + (pc ? (d.r / pc).toFixed(1) : '-') + '</td><td>' + d.ace + '</td><td>' + anPct(d.so, d.n) + '</td></tr>' + anCR(d.clips); })) +
      '<div class="anrow"><span>Perfect passes</span>' + anClips(cl.q[2]) + '</div><div class="anrow"><span>Scramble passes</span>' + anClips(cl.q[0]) + '</div><div class="anrow"><span>Aced</span>' + anClips(cl.ace) + '</div>';
  }
  function anSet(M, S, I) {
    var Q = {}, tot = 0, hand = 0, opt = [];
    M.rallies.forEach(function (r, ri) { r.ev.forEach(function (e, k) {
      if (e.a === 'attack' && e.s === S && e.i === I && e.opt) opt.push(ri);
      if (e.a !== 'set' || e.s !== S || e.i !== I) return; tot++; if (e.hand) hand++;
      var n = r.ev[k + 1], o = n && n.a === 'attack' ? anRes(r.ev, k + 1) : e.sq === 'bhe' ? 'err' : 'other', d = Q[e.sq] = Q[e.sq] || { n: 0, kill: 0, clips: [] }; d.n++; if (o === 'kill') d.kill++; d.clips.push(ri);
    }); });
    if (!tot) return '<div class="mini">No sets in this match.</div>' + (opt.length ? '<div class="anrow"><span>Options on two</span>' + anClips(opt) + '</div>' : '');
    var order = ['perfect', 'good', 'tight', 'off', 'overset', 'bhe'];
    return '<div class="ansum">' + tot + ' sets, ' + anPct(hand, tot) + ' with the hands. Good or perfect: ' + anPct(((Q.perfect || {}).n || 0) + ((Q.good || {}).n || 0), tot) + '.</div>' +
      anTable(['Set', 'Count', 'Hitter kill%'], order.filter(function (q) { return Q[q]; }).map(function (q) { var d = Q[q]; return '<tr><td><b>' + (SQL[q] || q) + '</b>' + anBar(d.n / tot) + '</td><td>' + d.n + '</td><td>' + (q === 'bhe' || q === 'overset' ? '-' : anPct(d.kill, d.n)) + '</td></tr>' + anCR(d.clips); })) +
      (opt.length ? '<div class="anrow"><span>Attacked on two</span>' + anClips(opt) + '</div>' : '') + '<div class="mini">Hitter kill% shows how often her partner scored off each kind of set.</div>';
  }
  function anBlock(M, S, I) {
    var C2 = {}, tot = 0, sold = [];
    M.rallies.forEach(function (r, ri) { r.ev.forEach(function (e, k) {
      if (e.a !== 'attack' || e.s === S || e.bi !== I || e.over || e.shot === 'free' || !e.call) return; tot++;
      var o = anRes(r.ev, k), n = r.ev[k + 1] || {}, d = C2[e.call] = C2[e.call] || { n: 0, stuff: 0, touch: 0, kill: 0, err: 0, dug: 0, clips: [] }; d.n++; d.clips.push(ri);
      if (o === 'blk' && n.i === I) d.stuff++; else if (o === 'cover') d.touch++; else if (o === 'kill') d.kill++; else if (o === 'err') d.err++; else if (o === 'dug') d.dug++;
      if (e.faked) sold.push(ri);
    }); });
    if (!tot) return '<div class="mini">This player did not take the net.</div>';
    return '<div class="ansum">At the net for ' + tot + ' attacks. Fakes sold: ' + sold.length + '.</div>' +
      anTable(['Call', 'Att', 'Stuffs', 'Touches', 'Their kills', 'Their errors', 'Dug behind'], Object.keys(C2).map(function (c) { var d = C2[c]; return '<tr><td><b>' + CALLL[c] + '</b>' + anBar(d.n / tot) + '</td><td>' + d.n + '</td><td>' + d.stuff + '</td><td>' + d.touch + '</td><td>' + d.kill + '</td><td>' + d.err + '</td><td>' + d.dug + '</td></tr>' + anCR(d.clips); })) +
      (sold.length ? '<div class="anrow"><span>Fakes that fooled them</span>' + anClips(sold) + '</div>' : '');
  }
  function anDef(M, S, I) {
    var A = {}, tot = 0, cl = { great: [], shank: [], lost: [], pan: [], save: [], gotby: [] };
    M.rallies.forEach(function (r, ri) { r.ev.forEach(function (e, k) {
      if (e.a === 'dig' && e.s === S && e.sv === I && e.shank && !e.lost) cl.save.push(ri);
      if (e.a !== 'attack' || e.s === S || e.shot === 'free') return;
      var n = r.ev[k + 1] || {}, mine = (n.a === 'dig' && n.s === S && n.i === I) || (n.a === 'kill' && n.s === S && n.ti === I && !n.tool);
      if (!mine) return; tot++;
      var key = e.shot === 'swing' && !e.soft ? 'Hard-driven swings' : 'Shots and soft swings', d = A[key] = A[key] || { n: 0, dug: 0, good: 0, got: 0, clips: [] }; d.n++; d.clips.push(ri);
      if (n.a === 'kill') { d.got++; cl.gotby.push(ri); }
      else { if (n.lost) { d.got++; cl.lost.push(ri); } else { d.dug++; if (n.q >= 1) d.good++; } if (n.great) cl.great.push(ri); if (n.shank) cl.shank.push(ri); if (n.pancake) cl.pan.push(ri); }
    }); });
    var p = (S === 0 ? M.us : M.them)[I];
    var head = '<div class="ansum">Reading ' + dsubOf(p, 'rd') + ' · Digging ' + dsubOf(p, 'dg') + ' · Effort ' + dsubOf(p, 'ef') + '. Balls hit at her zone: ' + tot + '.</div>';
    if (!tot) return head + '<div class="mini">Nothing came her way.</div>';
    AN.from = null; var dmap = anCourt(anSpotsDef(M, S, I), 'Where the balls came at her', [['kill', 'Dug, playable'], ['dug', 'Dug, scramble'], ['err', 'Got by her']]);
    return head + dmap + anTable(['Ball type', 'Came at her', 'Dug', 'Playable', 'Got by her'], Object.keys(A).map(function (k) { var d = A[k]; return '<tr><td><b>' + k + '</b></td><td>' + d.n + '</td><td>' + anPct(d.dug, d.n) + '</td><td>' + d.good + '</td><td>' + d.got + '</td></tr>' + anCR(d.clips); })) +
      [['Great digs', cl.great], ['Pancakes', cl.pan], ['Shanks (partner had to chase)', cl.shank], ['Shanks nobody saved', cl.lost], ['Saved her partner\'s shank', cl.save], ['Got by her', cl.gotby]].filter(function (x) { return x[1].length; }).map(function (x) { return '<div class="anrow"><span>' + x[0] + ' (' + x[1].length + ')</span>' + anClips(x[1]) + '</div>'; }).join('') +
      '<div class="mini">Playable means the dig could be set. Low Digging shows up as shanks on hard swings; low Effort as shots that got by her.</div>';
  }
  function anMental(M, S, I) {
    var pts = [], press = { n: 0, w: 0, clips: [] }, errs = [], rat = [], lifts = [], prevM = 0, errAfter = 0, afterErr = 0;
    M.rallies.forEach(function (r, ri) {
      var m = r.mor ? r.mor.ps[S][I] : 0; pts.push(m);
      if (prevM > -0.5 && m <= -0.5) rat.push(ri); prevM = m;
      if (r.sp >= 0 || r.mp) { press.n++; if (r.win === S) press.w++; press.clips.push(ri); }
      var mine = r.ev.some(function (e) { return (e.a === 'serr' && r.ev[0].s === S && r.ev[0].i === I) || ((e.a === 'aerr' || e.a === 'whistle') && r.ev.some(function (x, k) { return x.a === 'attack' && x.s === S && x.i === I && r.ev[k + 1] === e; })); });
      if (mine) errs.push(ri);
      (r.lifts || []).forEach(function (l) { if (l.s === S && l.i === I) lifts.push(ri); });
    });
    errs.forEach(function (ri) { if (M.rallies[ri + 1]) { afterErr++; if (M.rallies[ri + 1].win === S) errAfter++; } });
    var W2 = 220, H2 = 60, n = Math.max(1, pts.length - 1), path = pts.map(function (v, k) { return (k ? 'L' : 'M') + (5 + k / n * (W2 - 10)).toFixed(1) + ' ' + (H2 / 2 - v * (H2 / 2 - 4)).toFixed(1); }).join(' ');
    return '<div class="anmap"><span class="label">Morale through the match</span><svg viewBox="0 0 ' + W2 + ' ' + H2 + '" role="img" aria-label="Morale line"><line x1="0" y1="' + H2 / 2 + '" x2="' + W2 + '" y2="' + H2 / 2 + '" stroke="var(--mute)" stroke-dasharray="3 3" stroke-width=".7"/><path d="' + path + '" fill="none" stroke="var(--up)" stroke-width="2"/><text x="3" y="9" font-size="7" fill="var(--good)">fired up</text><text x="3" y="' + (H2 - 3) + '" font-size="7" fill="var(--leg)">rattled</text></svg></div>' +
      '<div class="anrow"><span>Set and match points: won ' + press.w + ' of ' + press.n + '</span>' + anClips(press.clips) + '</div>' +
      '<div class="anrow"><span>Her errors (' + errs.length + '). Won the next point ' + anPct(errAfter, afterErr) + ' of the time</span>' + anClips(errs) + '</div>' +
      (rat.length ? '<div class="anrow"><span>Got rattled</span>' + anClips(rat) + '</div>' : '') + (lifts.length ? '<div class="anrow"><span>Fired the team up</span>' + anClips(lifts) + '</div>' : '') +
      '<div class="mini">Bouncing back after her own error is the clearest sign of a strong head: about 50% or better is good.</div>';
  }
  function anRender() {
    var M = AN.M, bx = $('anBox'); if (!M || !bx) return;
    if (AN.i < 0 || !(AN.s === 0 ? M.us : M.them)[AN.i]) { AN.s = 0; AN.i = Math.max(0, M.us.findIndex(function (p) { return p.isEli; })); }
    var who = M.us.map(function (p, i) { return [0, i, p]; }).concat(M.them.map(function (p, i) { return [1, i, p]; }));
    var F = { serve: anServe, pass: anPass, set: anSet, hit: anHit, block: anBlock, def: anDef, mental: anMental }[AN.sk]; AN.maps = {};
    bx.innerHTML = '<div class="anwho" role="group" aria-label="Player">' + who.map(function (w) { return '<button type="button" class="btn ghost" data-anp="' + w[0] + '-' + w[1] + '" aria-pressed="' + (AN.s === w[0] && AN.i === w[1]) + '">' + esc(w[0] ? (w[2].name || 'Opponent') : (w[2].name || 'Bare').split(' ')[0]) + '</button>'; }).join('') + '</div>' +
      '<div class="antabs" role="tablist">' + AN_SK.map(function (k) { return '<button type="button" role="tab" class="antb" data-ans="' + k[0] + '" aria-selected="' + (AN.sk === k[0]) + '">' + k[1] + '</button>'; }).join('') + '</div><div class="anbody">' + F(M, AN.s, AN.i) + '</div>';
    anDrawMaps();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-rp],[data-anp],[data-ans]');
    if (t && t.closest('#arena')) {
      if (t.dataset.rp != null) { replayRally(+t.dataset.rp); return; }
      if (t.dataset.anp) { var pr = t.dataset.anp.split('-'); AN.s = +pr[0]; AN.i = +pr[1]; anRender(); return; }
      if (t.dataset.ans) { AN.sk = t.dataset.ans; anRender(); return; }
    }
    var cvT = e.target.closest('canvas.ancv');
    if (cvT && AN.maps[cvT.id]) { var rc = cvT.getBoundingClientRect(), mx = (e.clientX - rc.left) * cvT.width / rc.width, my = (e.clientY - rc.top) * cvT.height / rc.height, best = null, bd = 30 * 30;
      AN.maps[cvT.id].forEach(function (sp) { var dd = Math.pow(sp.sx - mx, 2) + Math.pow(sp.sy - my, 2); if (dd < bd) { bd = dd; best = sp; } });
      if (best) replayRally(best.ri); return; }
    var f = e.target.closest('#feed.done [data-ri]');
    if (f && AN.M && !e.target.closest('.ptbox')) {
      var open = f.nextElementSibling && f.nextElementSibling.classList.contains('ptbox');
      $('feed').querySelectorAll('.ptbox').forEach(function (x) { x.remove(); });
      if (!open) f.insertAdjacentHTML('afterend', anPoint(AN.M, +f.dataset.ri));
    }
  });
  function abProgHtml(M) {
    var me = M.us.filter(function (p) { return p.abRef && p._prog && p._prog.length; })[0]; if (!me) return '';
    return '<span class="label">New abilities getting reps</span><div class="abreps">' + me._prog.map(function (g) { return '<div><b>' + esc(ABIL[g.k].n) + '</b><span class="xpt2"><i style="width:' + Math.round(g.b * 100) + '%"></i></span><span class="mini">' + Math.round(g.a * 100) + '% → ' + Math.round(g.b * 100) + '% reliable (' + g.n + ' use' + (g.n === 1 ? '' : 's') + ')</span></div>'; }).join('') + '</div>';
  }
  function resultStory(M) {
    var R = M.rallies, best = [[0, 0], [0, 0]], run = 0, rs = -1, rw = -1, i;
    for (i = 0; i < R.length; i++) { if (R[i].win === rw && R[i].set === rs) run++; else { run = 1; rw = R[i].win; rs = R[i].set; } if (run > best[rw][0]) best[rw] = [run, R[i].set + 1]; }
    var lb = R.length ? R[R.length - 1].box : null, er = [0, 0];
    if (lb) [0, 1].forEach(function (q) { lb[q].forEach(function (E) { er[q] += E.ae + E.se; }); });
    var last = M.sets[M.sets.length - 1], close = M.sets.filter(function (x) { return Math.abs(x[0] - x[1]) <= 2; }).length;
    var out = [];
    out.push('Longest run: ' + (best[0][0] >= best[1][0] ? best[0][0] + ' points for you in set ' + best[0][1] : best[1][0] + ' points for them in set ' + best[1][1]) + '.');
    out.push('Errors (hit and serve): you ' + er[0] + ', them ' + er[1] + '.');
    if (close) out.push(close + (close === 1 ? ' set was' : ' sets were') + ' decided by two points or fewer.');
    return out.join(' ');
  }
  function showResult(M, tmsg) {
    var el = $('result'); el.hidden = false; el.className = 'result ' + (M.res === 'W' ? 'win' : 'loss');
    var L = M.line;
    el.innerHTML = '<div class="big">' + (M.res === 'W' ? 'Win' : 'Loss') + ' · ' + M.sets.map(function (s) { return s[0] + '-' + s[1]; }).join(', ') + '</div>' +
      '<div class="mini rstory">' + esc(resultStory(M)) + '</div>' +
      (tmsg ? '<div class="tourmsg">' + esc(tmsg) + '</div>' : '') +
      '<span class="label">' + esc((M.us.filter(function (p) { return p.isEli; })[0] || M.us[0]).name || 'Bare') + "'s line</span><div class=\"line key\" id=\"resLine\">" +
      (function () { var E = (M.us.filter(function (p) { return p.isEli; })[0] || M.us[0]).st; return [['Kills', E.k], ['Hit%', hitPct(E)], ['Aces', E.ace], ['Blocks', E.blk], ['Digs', E.dig], ['Assists', E.ast], ['Good sets', setPct(E)], ['Handling calls', E.bhe], ['Serve misses', E.se], ['Serves in', servePct(E)], ['Hit errors', E.ae], ['SR errors', E.sre], ['Pass rating', passRt(E)], ['Great digs', E.gd || 0], ['Net faults', E.nf || 0], ['Open-hand tips', E.oht || 0]]; })()
        .map(function (x) { var d = { Kills: STD.K, 'Hit%': STD['Hit%'], Aces: STD.Ace, Blocks: STD.Blk, Digs: STD.Dig, Assists: STD.Ast, 'Good sets': STD['Set%'], 'Handling calls': STD.BHE, 'Serve misses': STD.SE, 'Serves in': STD['Srv%'], 'Hit errors': STD.E, 'SR errors': STD.SRE, 'Pass rating': STD.PR, 'Net faults': STD.NF }[x[0]]; return '<div' + (d ? tipA(x[0], d) : '') + '><b class="num">' + x[1] + '</b>' + x[0] + '</div>'; }).join('') + '</div>' +
      '<span class="label">Momentum</span><div class="line">' + [['Pick-me-ups (us)', L.lifts || 0], ['Pick-me-ups (them)', L.oppLifts || 0], ['Times you got rattled', L.rattled || 0]].map(function (x) { return '<div><b class="num">' + x[1] + '</b>' + x[0] + '</div>'; }).join('') + '</div>' +
      '<div class="anbar"><button type="button" class="btn big wide" id="anBtn" aria-expanded="false" data-tiph="Analysis and replays" data-tip="Break down every serve, pass, set, hit, block and dig, see what worked, and replay any play in slow motion. You can also tap any point in the play-by-play.">Analysis and replays</button></div><div id="anBox" hidden></div>' +
      abProgHtml(M) +
      '<details class="lmore"><summary>More analysis: block calls, how the points were won, the beach triangle</summary>' + callTable(L) +
      '<span class="label">How the points were won</span>' + pointsTable(M) +
      '<span class="label">The beach triangle</span>' + phaseTable(M) + '</details>' +
      '<span class="label">Box score: ' + esc(current.usLabel || (current.team || ['Bare'].concat(current.mates)).join(' + ')) + '</span>' + boxTable(M.us) +
      '<span class="label">Box score: ' + esc(current.opp || 'Opponents') + '</span>' + boxTable(M.them) +
      (current.cm ? hlResultHtml() + '<div class="row"><button type="button" class="btn big" id="cmDone">Continue</button></div>' : '<div class="row"><button type="button" class="btn" id="saveM">Save to history</button><button type="button" class="btn ghost" id="again">' + (current.stage ? (C.tour && C.tour.done ? 'New tournament' : 'Next tournament match') : 'Play again') + '</button></div>');
    var rl = $('resLine');
    if (rl) {
      var want = ['Kills', 'Hit%', 'Digs', 'Hit errors'], det = document.createElement('details'), dl;
      det.className = 'lmore'; det.innerHTML = '<summary>All of the numbers</summary><div class="line"></div>'; dl = det.lastChild;
      Array.prototype.slice.call(rl.children).forEach(function (t) { if (want.indexOf(t.lastChild.textContent) < 0) dl.appendChild(t); });
      Array.prototype.slice.call(rl.children).sort(function (x, y) { return want.indexOf(x.lastChild.textContent) - want.indexOf(y.lastChild.textContent); }).forEach(function (t) { rl.appendChild(t); });
      rl.parentNode.insertBefore(det, rl.nextSibling);
    }
    $('anBtn').addEventListener('click', function () { var bx = $('anBox'), op = bx.hidden; bx.hidden = !op; this.setAttribute('aria-expanded', String(op)); if (op) { AN.M = M; anRender(); } });
    if (current.cm) { $('cmDone').addEventListener('click', function () { var cb = current.onDone; $('arena').hidden = true; play = null; if (cb) cb(M); }); return; }
    $('saveM').addEventListener('click', function () {
      C.matches.push(current); save(); renderCareer(); renderCard();
      this.disabled = true; this.textContent = 'Saved';
    });
    $('again').addEventListener('click', startMatch);
  }

  function startMatch() {
    CROWD_NOW = null;
    $('simArenaSlot').appendChild($('arena'));
    if (cmBusy) { cmBusy = false; renderCM(); }   // an unfinished career match can just be replayed
    var fmt = setup.fmt;
    var mkP = function (id, side) {
      if (id === 'eli') return Object.assign({ name: 'Bare', isEli: side === 0, look: C.eliLook, g: 'm', bd: C.eliBody || eliBodyDefault() }, eli, { sr: C.eliSR, atk: C.eliATK });
      var m = simPlayer(id); return m ? Object.assign({}, m, { g: guessG(m), sr: cleanSR(m.sr), atk: cleanATK(m.atk), isEli: false }) : null;
    };
    if (setup.usSrc === 'rand' && (simRollPrefA().each || !usRolled())) { simRollA(); renderMates(); }
    var us = usRolled() ? setup.rollA.map(function (op) { var q = JSON.parse(JSON.stringify(op)); q.isEli = false; return q; }) : setup.mates.map(function (id) { return mkP(id, 0); }).filter(Boolean);
    if (us.length !== fmt) return;
    var mates = us.filter(function (p) { return !p.isEli; });
    var fromRoster = setup.oppSrc === 'roster';
    if (fromRoster && setup.oppMates.length !== fmt) return;
    var tourSt = null;
    if (setup.ev === 'Tournament') { if (!C.tour || C.tour.done) C.tour = newRun(); tourSt = TSTAGES[C.tour.stage]; setup.len = tourSt.len; }
    var bump = tourSt ? tourSt.bump : 0;
    var defTV = clamp((parseFloat($('oppTV').value) || 5) + bump, 0, 14), names = [];
    var them = fromRoster ? setup.oppMates.map(function (id) { var q = mkP(id, 1); q.tv = Math.round(tvOf(ovrOf(q)) * 10) / 10; return q; }) : [];
    if (!fromRoster && simRollPref().each) simRoll();
    var rolled = !fromRoster && setup.roll && setup.roll.length === fmt;
    if (rolled) {   // exactly the opponents on the cards (a tournament round still makes them a bit tougher)
      renderRoll();
      setup.roll.forEach(function (op) { var q = JSON.parse(JSON.stringify(op)); if (bump) { var up = makeOpp(clamp(op.tv + bump, 0, 14), 1, op.name)[0]; SK.forEach(function (k) { q[k] = up[k]; }); q.tv = clamp(op.tv + bump, 0, 14); } them.push(q); names.push(op.name); });
    }
    for (var oi = 0; oi < (fromRoster || rolled ? 0 : fmt); oi++) {
      var o = setup.opps[oi] || {}, tvi = parseFloat(o.tv);
      tvi = isFinite(tvi) ? clamp(tvi + bump, 0, 14) : defTV;
      var op = makeOpp(tvi, 1, o.name || ('Opp ' + (oi + 1)), { g: fmt === 4 ? (oi % 2 ? 'f' : 'm') : us.every(function (q) { return q.g === 'f'; }) ? 'f' : 'm' })[0]; op.tv = tvi; them.push(op);
      if (o.name) names.push(o.name);
    }
    var oppTV = Math.round(them.reduce(function (s2, p2) { return s2 + p2.tv; }, 0) / fmt * 10) / 10;
    var simIdn = fmt === 2 && !fromRoster ? pickIdn(oppTV, true) : null; if (simIdn) applyIdn(them, simIdn, false);
    var plan = { opp: idnPlan(simIdn, them), venue: $('planVenue').value, serve: $('planServe').value, tgs: simPri().tgs.slice(), calls: simPri().calls.slice(), off: $('planOff').value, blocker: $('planBlock').value, setStyle: $('planSet').value, opt: $('planOpt').value, to: $('planTO').value };
    if (fmt === 2 && $('planIQ').value === 'classic') plan.iq = false;   // the old AI, for comparison (volleyball IQ is the default in doubles: see matchDriver)
    var len = setup.len || 'best3';
    var M = seededSim(us, them, fmt, plan, len);
    var teamTV = tvOf(us.reduce(function (s, p) { return s + ovrOf(p); }, 0) / us.length);
    current = { date: today(), fmt: fmt, ev: setup.ev, oppTV: oppTV, opp: fromRoster ? them.map(function (p) { return p.name; }).join(' + ') : String($('oppName').value || names.join(' & ') || '').slice(0, 40), mates: mates.map(function (m) { return m.name; }), team: us.map(function (p) { return p.name; }), eli: us.some(function (p) { return p.isEli; }), usLabel: us.map(function (p) { return p.name; }).join(' + '),
      res: M.res, sets: M.sets, line: M.line, teamTV: Math.round(teamTV * 10) / 10, plan: plan, onPlan: function (pl) { $('planServe').value = pl.serve; simPri().tgs = planTgs(pl).slice(); simPri().calls = planCalls(pl).slice(); simPriRender(); $('planOff').value = pl.off; $('planSet').value = pl.setStyle; $('planOpt').value = pl.opt; $('planTO').value = pl.to; if ($('planBlock').querySelector('option[value="' + pl.blocker + '"]')) $('planBlock').value = pl.blocker; }, len: setup.len || 'best3', stage: tourSt ? tourSt.k : null };
    if (tourSt && !current.opp) current.opp = tourSt.l + ' opponent';
    if (tourSt) renderTour();
    $('arena').hidden = false;
    $('usName').textContent = current.usLabel;
    $('themName').textContent = current.opp || ('Opponents (' + oppTV.toFixed(1) + ')');
    $('score').textContent = '0 - 0'; $('setsTxt').textContent = 'Set 1';
    sceneInit(us, them, fmt);
    startPlayback(M);
    (matchMedia('(max-height: 500px) and (orientation: landscape)').matches ? document.querySelector('#arena .board') : $('arena')).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  $('play').addEventListener('click', startMatch);
  $('spdSeg').addEventListener('click', function (e) {
    if (e.target.id === 'pauseBtn') { setPause(!paused); return; }
    if (e.target.id === 'skip') { setPause(false); skipToEnd(); return; }
    if (e.target.id === 'fireBtn') { if (fireLeft() && play && !play.done) { play.fireReq = true; if (!play.segs) { play.fireReq = false; liveFire(); } updTO(); } return; }
    if (e.target.id === 'krSkip') { tlrSkip(); return; }
    if (e.target.id === 'krBtn') { if (play && play.krReq && !play.kr) play.krReq = false; else if (krCan()) play.krReq = true; krBtnUpd(); return; }
    if (e.target.id === 'toBtn') { if (toLeft() && play && !play.done) { play.toReq = true; if (!play.segs) { play.toReq = false; liveTimeout(); } updTO(); } return; }
    if (e.target.id === 'musBtn2') { musToggle(); return; }
    if (e.target.id === 'gpBtn') { var gp = $('gpPanel'), open = gp.hidden; gp.hidden = !open; e.target.setAttribute('aria-expanded', String(open)); if (open) gpRender(); return; }
    if (e.target.id === 'sndBtn') { SND.on = !SND.on; e.target.setAttribute('aria-pressed', String(SND.on)); try { localStorage.setItem('eli-sound', SND.on ? '1' : '0'); } catch (x) {} if (!SND.on) ambStop(); else if (play && !play.done) ambStart(arena.env && arena.env.beach, arena.env && arena.env.str); return; }
    if (e.target.id === 'tagBtn') { showTags = !showTags; e.target.setAttribute('aria-pressed', String(showTags)); try { localStorage.setItem('eli-career-tags', showTags ? '1' : '0'); } catch (x) {} $('ticker').hidden = !showTags; return; }
    var b = e.target.closest('[data-s]'); if (!b) return;
    speed = +b.dataset.s; setPause(false);
    $('spdSeg').querySelectorAll('[data-s]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  });



  /* ---------- stadium view: the match takes the whole screen, everything else opens as a panel ---------- */
  var ST = { on: false, dr: null };
  function stPref() { try { return localStorage.getItem('eli-stadium') !== '0'; } catch (e) { return true; } }   // Stadium is the default (Eli, Dec 8); only an explicit Exit keeps the classic view
  function stSetPref(v) { try { localStorage.setItem('eli-stadium', v ? '1' : '0'); } catch (e) {} }
  function stDrawer(k) {
    var A = $('arena'); ST.dr = ST.dr === k ? null : k;
    if (k === 'plan' || (ST.dr !== 'plan' && !$('gpPanel').hidden)) { var gp = $('gpPanel'), open = ST.dr === 'plan'; gp.hidden = !open; $('gpBtn').setAttribute('aria-expanded', String(open)); if (open) gpRender(); }
    var fx = A.querySelector('.fxk'); if (fx) fx.open = ST.dr === 'trail';
    if (ST.dr === 'log' || ST.dr === 'xp') { var lg = $('logs'); lg.scrollTop = 0; }
    if (ST.dr === 'stats') $('live').open = true;
    if (ST.dr) A.setAttribute('data-dr', ST.dr); else A.removeAttribute('data-dr');
    $('stDock').querySelectorAll('[data-dr]').forEach(function (b) { if (b.dataset.dr !== 'exit') b.setAttribute('aria-pressed', String(ST.dr === b.dataset.dr)); });
    stUi(true); stFit();
  }
  function stFit() {
    var A = $('arena'), cv = $('court');
    if (!ST.on || A.hidden) { cv.style.width = ''; cv.style.height = ''; return; }
    var used = 0; Array.prototype.forEach.call(A.children, function (el) { if (el === cv || el.hidden || getComputedStyle(el).position === 'fixed' || getComputedStyle(el).display === 'none') return; used += el.getBoundingClientRect().height; });
    var cs = getComputedStyle(A), gap = parseFloat(cs.rowGap) || 0, vis = Array.prototype.filter.call(A.children, function (el) { return !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).position !== 'fixed'; }).length;
    var availH = A.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - used - gap * Math.max(0, vis - 1) - 6;
    var availW = A.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), wide = innerWidth > 640;
    var krOn = !$('krPanel').hidden, side = ST.dr === 'plan' || krOn ? Math.min(680, innerWidth * 0.56) : Math.min(420, innerWidth * 0.46), resOn = !$('result').hidden;
    if ((ST.dr || resOn || krOn) && wide) availW -= side + 14;   // the side panel sits next to the court, not on top of it
    A.classList.toggle('stside', !!(ST.dr || resOn || krOn) && wide); A.classList.toggle('stplan', ST.dr === 'plan' || (krOn && wide));
    var w = Math.max(200, Math.min(availW, availH * 2)); cv.style.width = Math.floor(w) + 'px'; cv.style.height = Math.floor(w / 2) + 'px';
    // where the court sits: the score bug, the play-by-play line and the hint float over its corners
    var cr = cv.getBoundingClientRect(), bd = A.querySelector('.board');
    A.style.setProperty('--cvL', Math.round(cr.left) + 'px'); A.style.setProperty('--cvT', Math.round(cr.top) + 'px');
    A.style.setProperty('--cvW', Math.round(cr.width) + 'px'); A.style.setProperty('--cvBot', Math.max(0, Math.round(innerHeight - cr.bottom)) + 'px');
    if (bd) A.style.setProperty('--stBoardH', Math.round(bd.getBoundingClientRect().height) + 'px');
    var hb = $('hlBot'); A.style.setProperty('--stBotBar', (hb ? Math.round(hb.getBoundingClientRect().height) + 8 : 0) + 'px');   // a highlight replay's own bottom bar stays clear
    // phones held upright: the space under the court is where the bottom panel goes
    A.style.setProperty('--stFree', Math.max(120, Math.floor(innerHeight - cr.bottom - 24)) + 'px');
    A.style.setProperty('--stDock', Math.round(Math.min(cr.bottom + 8, innerHeight * 0.6)) + 'px');
  }
  /* clean screen: the controls come up on a mouse move, a key or a tap, and fade 3 s later unless something needs them */
  var STUI = { t: 0, hover: false, eat: false, last: 0, hint: 0 };
  function stKeep() { var wide = innerWidth > 640; return paused || (wide && (!!ST.dr || !$('krPanel').hidden || !$('result').hidden)) || !play || play.done; }
  function stUi(on) {
    var A = $('arena'); clearTimeout(STUI.t);
    if (innerWidth <= 640 && (!$('krPanel').hidden || !$('result').hidden)) on = false;   // phones: a Key Rally or the result needs the space under the court
    if (!ST.on || !on) { A.classList.toggle('stui', false); return; }
    A.classList.add('stui'); STUI.t = setTimeout(stUiIdle, 3000); stSheet();
  }
  function stSheet() {   // phones: the score and morale sit on top of the commands sheet, not over the small court
    var A = $('arena'), rw = A.querySelector('.row'), mo = A.querySelector('.momo'); if (!rw || !mo || innerWidth > 640) return;
    A.style.setProperty('--stRowTop', Math.round(rw.getBoundingClientRect().top) + 'px'); A.style.setProperty('--stMomoH', Math.round(mo.getBoundingClientRect().height) + 'px');
  }
  function stUiIdle() {
    if (!ST.on) return;
    if (stKeep() || STUI.hover) { STUI.t = setTimeout(stUiIdle, 1200); return; }
    $('arena').classList.remove('stui');
    if (STUI.hint) { STUI.hint = 0; var h = $('stHint'); if (h) { h.hidden = false; setTimeout(function () { h.hidden = true; }, 4500); } }
  }
  function stHintPrep() {
    var n = 0; try { n = +localStorage.getItem('eli-st-hint') || 0; } catch (e) {}
    if (n >= 3) return; try { localStorage.setItem('eli-st-hint', String(n + 1)); } catch (e) {}
    var h = $('stHint'); if (!h) { h = document.createElement('div'); h.id = 'stHint'; h.className = 'sthint'; h.setAttribute('aria-hidden', 'true'); $('arena').appendChild(h); }
    h.textContent = matchMedia('(pointer: coarse)').matches ? 'Tap the court for controls' : 'Move the mouse or press Space for controls'; h.hidden = true; STUI.hint = 1;
  }
  function stSet(on) {
    ST.on = !!on; var A = $('arena');
    A.classList.toggle('stadium', ST.on); document.body.classList.toggle('stadium-on', ST.on && !A.hidden);
    $('stBtn').setAttribute('aria-pressed', String(ST.on)); $('stBtn').textContent = ST.on ? 'Exit stadium' : 'Stadium';
    if (play && play.done) $('live').hidden = !ST.on;
    if (!ST.on) { if (ST.dr) stDrawer(ST.dr); A.removeAttribute('data-dr'); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} }
    else { try { if (!document.fullscreenElement && A.requestFullscreen && !matchMedia('(pointer: coarse)').matches) { var pr = A.requestFullscreen(); if (pr && pr.catch) pr.catch(function () {}); } } catch (e) {} }
    var xb = $('stDock').querySelector('[data-dr="xp"]'); if (xb) xb.disabled = $('xpBar').hidden;
    if (ST.on && !ST.dr && innerHeight > innerWidth * 1.3) stDrawer('log');   // upright phone: open the log in the empty space under the court
    if (ST.on) stHintPrep(); stUi(ST.on);
    requestAnimationFrame(stFit);
  }
  (function () {
    var A = $('arena'), ctl = '#spdSeg .btn, #stDock .btn';
    A.addEventListener('mousemove', function () { if (!ST.on) return; var n = Date.now(); if (n - STUI.last < 150) return; STUI.last = n; stUi(true); });
    A.addEventListener('pointerover', function (e) { STUI.hover = !!(e.target.closest && e.target.closest(ctl + ', .board, .momo')); });
    A.addEventListener('focusin', function () { if (ST.on) stUi(true); });
    // a finger can't hover: the first tap on a faded control only brings the controls up, and a tap on the court shows or hides them
    A.addEventListener('pointerdown', function (e) {
      if (!ST.on || e.pointerType === 'mouse') return;
      var up = A.classList.contains('stui');
      if (!up && e.target.closest(ctl)) { STUI.eat = true; stUi(true); return; }
      if (e.target === $('court')) { if (up && !stKeep()) stUi(false); else stUi(true); }
    }, true);
    A.addEventListener('click', function (e) { if (!STUI.eat) return; STUI.eat = false; e.preventDefault(); e.stopPropagation(); }, true);
    document.addEventListener('keydown', function (e) { if (ST.on && !A.hidden && e.key !== 'Escape') stUi(true); });
    new MutationObserver(function () { if (ST.on) stUi(true); }).observe($('krPanel'), { attributes: true, attributeFilter: ['hidden'] });
  })();
  $('stBtn').addEventListener('click', function () { var v = !ST.on; stSetPref(v); stSet(v); });
  $('stDock').addEventListener('click', function (e) { var b = e.target.closest('[data-dr]'); if (!b) return; if (b.dataset.dr === 'exit') { stSetPref(false); stSet(false); return; } stDrawer(b.dataset.dr); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !ST.on) return; if (ST.dr) stDrawer(ST.dr); else { stSetPref(false); stSet(false); } });
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && ST.on && !$('arena').hidden) requestAnimationFrame(stFit); });
  window.addEventListener('resize', function () { if (ST.on) stFit(); });
  // follow the arena: a match that opens uses the remembered view; a closed match gives the page back
  new MutationObserver(function () { var A = $('arena'); if (A.hidden) { document.body.classList.remove('stadium-on'); if (ST.dr) stDrawer(ST.dr); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} } else stSet(stPref()); }).observe($('arena'), { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(function () { var xb = $('stDock').querySelector('[data-dr="xp"]'); if (xb) xb.disabled = $('xpBar').hidden; if (ST.on) requestAnimationFrame(stFit); }).observe($('xpBar'), { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(function () { if (ST.on) { stUi(true); requestAnimationFrame(stFit); } }).observe($('result'), { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var sh = document.querySelector('.sheet:not([hidden]) .sheeth .btn'); if (sh && sh.offsetParent) sh.click(); });
  function setPause(on) {
    paused = !!on && !!play && !play.done; var b = $('pauseBtn');
    b.setAttribute('aria-pressed', String(paused)); b.textContent = paused ? 'Resume' : 'Pause';
    if (ST.on) stUi(true);
    if (MUS.gain && SND.ctx && MUS.cur && TRACKS[MUS.cur]) { try { MUS.gain.gain.setTargetAtTime(TRACKS[MUS.cur].vol * (paused ? 0.3 : 1), SND.ctx.currentTime, 0.15); } catch (x) {} }
  }
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.key !== ' ') return;
    var t = e.target, tg = t && t.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (t && t.isContentEditable)) return;
    if (!play || play.done || $('arena').hidden) return;
    if (tg === 'BUTTON' && !$('arena').contains(t) && t.id !== 'play') return;
    e.preventDefault(); if (e.repeat) return; if (tg === 'BUTTON') t.blur(); setPause(!paused);
  });

  /* ---------- sound: everything is synthesized, no files ---------- */
  var SND = { on: true, ctx: null, master: null, noise: null, amb: null };
  try { SND.on = localStorage.getItem('eli-sound') !== '0'; } catch (e) {}
  function audio() {
    if (!SND.on) return null;
    var c0 = actx(); if (c0 && SND.master) SND.master.gain.value = 0.55;
    if (!SND.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      try { SND.ctx = new AC(); } catch (e) { return null; }
      SND.master = SND.ctx.createGain(); SND.master.gain.value = 0.55; SND.master.connect(SND.ctx.destination);
      var n = SND.ctx.sampleRate * 2, buf = SND.ctx.createBuffer(1, n, SND.ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      SND.noise = buf;
    }
    if (SND.ctx.state === 'suspended') { try { SND.ctx.resume(); } catch (e) {} }
    return SND.ctx;
  }
  function nz(t0, dur, type, freq, q, vol, att) {
    var c = SND.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = SND.noise; f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t0 + (att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(SND.master); src.start(t0, Math.random() * 1.5); src.stop(t0 + dur + 0.05); return f;
  }
  function tone(t0, dur, type, f0, f1, vol, att) {
    var c = SND.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t0 + (att || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(SND.master); o.start(t0); o.stop(t0 + dur + 0.05); return o;
  }
  function sfx(k, amt) {
    var c = audio(); if (!c || c.state !== 'running') return;
    var t = c.currentTime + 0.01, a = amt == null ? 1 : amt;
    try {
      if (k === 'bump') { tone(t, 0.09, 'sine', 170, 90, 0.35 * a); nz(t, 0.06, 'lowpass', 700, 1, 0.25 * a); }                 // forearms: a dull thump
      else if (k === 'dig') { tone(t, 0.12, 'sine', 150, 70, 0.45 * a); nz(t, 0.08, 'lowpass', 900, 1, 0.35 * a); }
      else if (k === 'set') { nz(t, 0.05, 'bandpass', 1400, 1.5, 0.22 * a); tone(t, 0.05, 'triangle', 420, 300, 0.1 * a); }      // hands: a soft pat
      else if (k === 'spike') { nz(t, 0.09, 'highpass', 1200, 0.7, 0.55 * a, 0.002); tone(t, 0.07, 'square', 260, 120, 0.12 * a, 0.002); }   // the slap
      else if (k === 'shot') nz(t, 0.05, 'bandpass', 1800, 1.2, 0.22 * a);
      else if (k === 'knuck') { tone(t, 0.04, 'square', 520, 300, 0.07 * a, 0.002); nz(t, 0.03, 'bandpass', 2600, 2, 0.12 * a); }                 // knuckles on leather: a dry tick
      else if (k === 'boom') { tone(t, 0.22, 'sine', 95, 38, 0.6 * a, 0.002); nz(t, 0.3, 'lowpass', 520, 0.8, 0.5 * a, 0.004); nz(t + 0.02, 0.12, 'highpass', 1800, 0.7, 0.18 * a); }   // ball buries itself in the sand
      else if (k === 'stuff') { nz(t, 0.1, 'bandpass', 800, 1, 0.65 * a, 0.002); tone(t, 0.16, 'square', 150, 60, 0.2 * a, 0.002); tone(t, 0.25, 'sine', 80, 40, 0.4 * a, 0.002); }
      else if (k === 'serve') { nz(t, 0.07, 'highpass', 900, 0.7, 0.4 * a, 0.002); tone(t, 0.06, 'triangle', 220, 140, 0.12 * a); }
      else if (k === 'block') { nz(t, 0.08, 'bandpass', 900, 1, 0.5 * a, 0.002); tone(t, 0.1, 'square', 180, 90, 0.14 * a); }
      else if (k === 'sand') nz(t, 0.18, 'lowpass', 380, 0.8, 0.35 * a, 0.01);                                                  // ball into the sand: pff
      else if (k === 'dive') nz(t, 0.32, 'lowpass', 1100, 0.7, 0.25 * a, 0.03);
      else if (k === 'net') { for (var i = 0; i < 4; i++) nz(t + i * 0.035, 0.05, 'bandpass', 2400 - i * 200, 3, 0.18 * a); }
      else if (k === 'whistle') { var o = tone(t, 0.3, 'sine', 2900, 0, 0.14 * a, 0.01), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 28; lg.gain.value = 120; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.4); }
      else if (k === 'tweet') tone(t, 0.11, 'sine', 2950, 2800, 0.08 * a, 0.008);                                               // ref waves the server on
      else if (k === 'cheer') { nz(t, 1.3 * Math.min(1.6, a), 'bandpass', 1200, 0.6, 0.2 * Math.min(1.5, a), 0.15); nz(t + 0.05, 1.1 * Math.min(1.6, a), 'bandpass', 2600, 0.8, 0.08 * Math.min(1.5, a), 0.2); }
      else if (k === 'ooh') { var f2 = nz(t, 0.9, 'bandpass', 620, 2, 0.2 * a, 0.12); f2.frequency.exponentialRampToValueAtTime(360, t + 0.8); }
      else if (k === 'clap') { for (var j = 0; j < 12; j++) nz(t + Math.random() * 0.9, 0.03, 'bandpass', 1500 + Math.random() * 900, 1.5, 0.12 * a); }
      else if (k === 'build') { var fb = nz(t, 1.6, 'bandpass', 500, 0.9, 0.11 * a, 0.9); fb.frequency.exponentialRampToValueAtTime(1300, t + 1.5); }   // the crowd leans in during a long rally
      else if (k === 'key-call') { tone(t, 0.12, 'triangle', 220, 0, 0.12); tone(t + 0.07, 0.2, 'triangle', 440, 0, 0.09); }
      else if (k === 'key-point') { tone(t, 0.23, 'sine', 145, 55, 0.36, 0.004); tone(t + 0.07, 0.3, 'triangle', 660, 880, 0.13); }
      else if (k === 'key-edge' || k === 'key-live') { tone(t, 0.16, 'sine', 165, 75, 0.22, 0.004); tone(t + 0.065, 0.18, 'triangle', k === 'key-edge' ? 530 : 385, 0, 0.095); }
      else if (k === 'key-miss') { tone(t, 0.22, 'triangle', 230, 115, 0.18, 0.005); nz(t, 0.13, 'lowpass', 620, 0.8, 0.12); }
      else if (k === 'chant') { [0, 0.28, 0.56, 0.7, 0.84].forEach(function (d0) { for (var m = 0; m < 7; m++) nz(t + d0 + Math.random() * 0.025, 0.035, 'bandpass', 1400 + Math.random() * 800, 1.4, 0.07 * a); }); }   // clap, clap, clap-clap-clap
      else if (k === 'impact') { tone(t, 0.38, 'sine', 120, 30, 0.7 * a, 0.002); nz(t, 0.06, 'highpass', 2500, 0.7, 0.5 * a, 0.001); nz(t, 0.42, 'lowpass', 420, 0.8, 0.5 * a, 0.003); tone(t, 0.14, 'square', 90, 45, 0.2 * a, 0.002); }   // Legend: the hero shot's crack and drop
      else if (k === 'swell') { var fs = nz(t, 0.6, 'bandpass', 300, 1.2, 0.2 * a, 0.5); fs.frequency.exponentialRampToValueAtTime(2600, t + 0.55); tone(t, 0.6, 'sine', 55, 110, 0.18 * a, 0.5); }   // Legend: the rush into bullet time
      else if (k === 'heart') { tone(t, 0.13, 'sine', 70, 40, 0.5 * a, 0.004); tone(t + 0.17, 0.11, 'sine', 64, 38, 0.38 * a, 0.004); }   // Legend: a heartbeat on set point
      else if (k === 'blip') tone(t, 0.06, 'square', 660, 0, 0.05 * a);
      else if (k === 'tap') tone(t, 0.05, 'square', 880, 0, 0.06 * a);
      else if (k === 'lvl') [523, 659, 784, 1047].forEach(function (fq, i) { tone(t + i * 0.07, 0.12, 'square', fq, 0, 0.06 * a); });
      else if (k === 'fanfare') [392, 523, 659, 784, 659, 784, 1047].forEach(function (fq, i) { var dd = i === 6 ? 0.55 : 0.14; tone(t + i * 0.11, dd, 'square', fq, 0, 0.07 * a); tone(t + i * 0.11, dd, 'triangle', fq / 2, 0, 0.06 * a); });
    } catch (e) {}
  }
  // big points: the crowd bed drops away for the serve, then comes back
  function crowdHush(sec) { var c = SND.ctx, G = SND.crowdG; if (!c || !G) return; try { var t = c.currentTime, b = SND.crowdBase || 0.022; G.gain.cancelScheduledValues(t); G.gain.setValueAtTime(G.gain.value, t); G.gain.linearRampToValueAtTime(b * 0.15, t + 0.6); G.gain.setValueAtTime(b * 0.15, t + sec); G.gain.linearRampToValueAtTime(b, t + sec + 1.2); } catch (e) {} }
  // the beach underneath it all: surf rolling in and out, a crowd murmur, more hiss when it's windy
  function ambStart(beach, wind) {
    var c = audio(); if (!c || SND.amb) return;
    SND.crowd = CROWD_NOW != null ? clamp(1.5 - CROWD_NOW * 1.6, 0.25, 1.5) : 1;
    try {
      var g = c.createGain(), src = c.createBufferSource(), lp = c.createBiquadFilter(); src.buffer = SND.noise; src.loop = true; lp.type = 'lowpass'; lp.frequency.value = beach ? 520 : 260;
      src.connect(lp); lp.connect(g); g.connect(SND.master); g.gain.value = beach ? 0.06 + 0.025 * (wind || 0) : 0.015;
      var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.11; lg.gain.value = beach ? 0.045 : 0; l.connect(lg); lg.connect(g.gain);
      var s2 = c.createBufferSource(), bp = c.createBiquadFilter(), g2 = c.createGain(); s2.buffer = SND.noise; s2.loop = true; bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.5; g2.gain.value = 0.022 * (SND.crowd || 1);
      s2.connect(bp); bp.connect(g2); g2.connect(SND.master); SND.crowdG = g2; SND.crowdBase = g2.gain.value;
      src.start(); s2.start(); l.start(); SND.amb = [src, s2, l];
    } catch (e) { SND.amb = null; }
  }
  function ambStop() { if (!SND.amb) return; SND.amb.forEach(function (n) { try { n.stop(); } catch (e) {} }); SND.amb = null; }
  document.addEventListener('pointerdown', function () { if (SND.on) audio(); }, { passive: true });
  try { $('sndBtn').setAttribute('aria-pressed', String(SND.on)); } catch (e) {}

  /* ---------- music: two original chiptune loops, synthesized live ---------- */
  var MUS = { on: true, want: null, cur: null, timer: null, step: 0, nextT: 0, gain: null, pulse: null };
  try { MUS.on = localStorage.getItem('eli-music') !== '0'; } catch (e) {}
  function actx() {
    if (!SND.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      try { SND.ctx = new AC(); } catch (e) { return null; }
      SND.master = SND.ctx.createGain(); SND.master.gain.value = SND.on ? 0.55 : 0; SND.master.connect(SND.ctx.destination);
      var n = SND.ctx.sampleRate * 2, buf = SND.ctx.createBuffer(1, n, SND.ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      SND.noise = buf;
    }
    if (SND.ctx.state === 'suspended') { try { SND.ctx.resume(); } catch (e) {} }
    return SND.ctx;
  }
  var mid = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  // chill: laid-back beach loop in C (Fmaj7 Em7 Dm7 Cmaj7 / Fmaj7 Em7 Dm7 G); match: driving loop in A minor (Am F C G)
  var TRACKS = {
    chill: { bpm: 88, vol: 0.11, swing: 0.12,
      chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59], [53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 59, 62, 65]],
      mel: [[[0, 76, 3], [4, 79, 2], [6, 81, 4], [12, 79, 3]], [[0, 76, 4], [6, 74, 2], [8, 71, 6]], [[2, 72, 2], [4, 74, 2], [6, 77, 4], [12, 76, 3]], [[0, 74, 6], [8, 72, 6]],
            [[0, 76, 3], [4, 79, 2], [6, 81, 3], [10, 84, 4]], [[0, 83, 3], [4, 81, 2], [6, 79, 6]], [[2, 77, 2], [4, 76, 2], [6, 74, 3], [10, 77, 4]], [[0, 74, 4], [6, 71, 2], [8, 74, 7]]] },
    match: { bpm: 136, vol: 0.09, swing: 0,
      chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
      mel: [[[0, 76, 2], [2, 76, 2], [4, 74, 2], [6, 72, 2], [8, 74, 3], [12, 76, 3]], [[0, 77, 3], [4, 76, 2], [6, 72, 2], [8, 69, 6]], [[0, 72, 2], [2, 74, 2], [4, 76, 2], [6, 79, 4], [12, 76, 2]], [[0, 74, 4], [6, 71, 2], [8, 74, 2], [10, 79, 5]],
            [[0, 81, 2], [2, 81, 2], [4, 79, 2], [6, 76, 2], [8, 79, 3], [12, 81, 3]], [[0, 77, 3], [4, 79, 2], [6, 77, 2], [8, 72, 6]], [[0, 76, 2], [2, 79, 2], [4, 84, 4], [10, 83, 2], [12, 79, 3]], [[0, 83, 4], [4, 79, 2], [6, 74, 2], [8, 71, 6]]] }
  };
  function mNote(t, f, dur, type, vol, att) {
    var c = SND.ctx, o = c.createOscillator(), g = c.createGain();
    if (type === 'pulse' && MUS.pulse) o.setPeriodicWave(MUS.pulse); else o.type = type === 'pulse' ? 'square' : type;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (att || 0.01)); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(MUS.gain); o.start(t); o.stop(t + dur + 0.05);
  }
  function mNoise(t, dur, type, freq, vol) {
    var c = SND.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = SND.noise; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(MUS.gain); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  function mKick(t, vol) { var c = SND.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g); g.connect(MUS.gain); o.start(t); o.stop(t + 0.2); }
  function musStep(T, k, t, sd) {
    var bar = Math.floor(k / 16) % 8, st = k % 16, ch = T.chords[bar], root = ch[0];
    if (T === TRACKS.chill) {
      if (st === 0 || st === 8) mNote(t, mid(root - 12), sd * 6, 'triangle', 0.5);
      if (st === 14) mNote(t, mid(root - 12 + 7), sd * 2, 'triangle', 0.35);
      if (st % 2 === 0) mNote(t, mid(ch[(st / 2) % ch.length] + 12), sd * 1.6, 'triangle', 0.13);
      if (st === 0 || st === 8) mKick(t, 0.35);
      if (st % 4 === 2) mNoise(t, 0.05, 'highpass', 6500, 0.12);
      if (st === 12) mNoise(t, 0.04, 'bandpass', 2500, 0.1);
    } else {
      if (st % 2 === 0) mNote(t, mid(root - 12 + (st % 4 === 2 ? 12 : 0)), sd * 1.7, 'pulse', 0.22);
      mNote(t, mid(ch[st % ch.length] + 12 + (st >= 8 ? 12 : 0)), sd * 0.9, 'square', 0.04);
      if (st === 0 || st === 8 || st === 10) mKick(t, 0.6);
      if (st === 4 || st === 12) { mNoise(t, 0.13, 'bandpass', 1800, 0.4); mNote(t, 190, 0.08, 'triangle', 0.2); }
      if (st % 2 === 0) mNoise(t, 0.03, 'highpass', 7500, 0.12);
    }
    T.mel[bar].forEach(function (n) { if (n[0] === st) mNote(t, mid(n[1]), sd * n[2] * 0.95, 'pulse', T === TRACKS.chill ? 0.16 : 0.18, 0.012); });
  }
  function musTick() {
    var c = SND.ctx, T = TRACKS[MUS.cur]; if (!c || !T) return;
    var sd = 60 / T.bpm / 4;
    while (MUS.nextT < c.currentTime + 0.15) {
      var sw = (MUS.step % 2 === 1) ? T.swing * sd : 0;
      try { musStep(T, MUS.step, MUS.nextT + sw, sd); } catch (e) {}
      MUS.nextT += sd; MUS.step = (MUS.step + 1) % 128;
    }
  }
  // ask for a track; it starts once audio is allowed (after a tap) and crossfades from the old one
  function musPlay(name) {
    MUS.want = name;
    if (!MUS.on || !name || document.hidden) { musStop(); return; }
    var c = actx(); if (!c || c.state !== 'running') return;
    if (MUS.cur === name && MUS.timer) return;
    musStop();
    MUS.gain = c.createGain(); MUS.gain.gain.setValueAtTime(0.0001, c.currentTime); MUS.gain.gain.linearRampToValueAtTime(TRACKS[name].vol, c.currentTime + 1.2); MUS.gain.connect(c.destination);
    if (!MUS.pulse) { var re = new Float32Array(32), im = new Float32Array(32); for (var n = 1; n < 32; n++) im[n] = 2 / (n * Math.PI) * Math.sin(n * Math.PI * 0.25); MUS.pulse = c.createPeriodicWave(re, im); }   // 25% pulse, the classic chip lead
    MUS.cur = name; MUS.step = 0; MUS.nextT = c.currentTime + 0.1;
    MUS.timer = setInterval(musTick, 30); musTick();
  }
  function musStop() {
    if (MUS.timer) { clearInterval(MUS.timer); MUS.timer = null; }
    if (MUS.gain && SND.ctx) { var g = MUS.gain, t = SND.ctx.currentTime; try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 0.4); } catch (e) {} setTimeout(function () { try { g.disconnect(); } catch (e) {} }, 600); }
    MUS.gain = null; MUS.cur = null;
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) musStop(); else if (MUS.want) musPlay(MUS.want); });
  document.addEventListener('pointerdown', function () { if (MUS.on && MUS.want && !MUS.timer) { actx(); setTimeout(function () { musPlay(MUS.want); }, 50); } }, { passive: true });


