  /* ---------- boot ---------- */
  /* ================= IDLE TOUR: an endless ladder that keeps playing while the app is open =================
     Watching (Idle tab on screen): every match plays live, then the next one rolls in by itself.
     Anywhere else in the app, or with the tab in the background: the duo keeps playing quick-sim matches. */
  var IDLE_TIERS = [['Sandlot', 2.0], ['Rec B', 3.0], ['Rec A', 3.9], ['Open', 4.8], ['AA', 5.7], ['AAA', 6.6], ['Pro Qualifier', 7.5], ['Pro Tour', 8.4], ['Elite Series', 9.3], ['Legends', 10.2]];
  var IDLE_ROMAN = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
  var IDLE_BG_MS = 45000, IDLE_XPK = 0.6;
  var IDLE_UP = [
    { k: 'coach', n: 'Coach', ic: 'gear', base: 150, max: 20, d: function (L) { return '+' + (L * 15) + '% XP from every match'; } },
    { k: 'sponsor', n: 'Sponsor', ic: 'star', base: 120, max: 20, d: function (L) { return '+' + (L * 20) + '% prize money'; } },
    { k: 'gear', n: 'Pro gear', ic: 'bolt', base: 240, max: 6, d: function (L) { return '+' + L + ' to every skill on match day'; } },
    { k: 'film', n: 'Film study', ic: 'eye', base: 200, max: 5, d: function (L) { return '+' + (2 * L) + ' Mental and +' + L + ' Defense on match day'; } },
    { k: 'chem', n: 'Partner camp', ic: 'users', base: 260, max: 6, d: function (L) { return '+' + (L * 8) + ' chemistry: cleaner calls and fewer missed signals'; } }
  ];
  var IDLE_TEAMS = ['Sand Crabs', 'Beach Bums', 'Dune Dogs', 'Tide Breakers', 'Salt Kings', 'Shore Thing', 'Net Gains', 'Dig Dynasty', 'Sunburn Club', 'Pancake House'];
  var IDLE = { t: 0, next: 0, tick: 0, draft: null, confirm: false, lastEntry: null };
  function setSpeed(v) { var b = $('spdSeg') && $('spdSeg').querySelector('[data-s="' + v + '"]'); if (b) b.click(); }
  function idleTier(t) { if (t < IDLE_TIERS.length) return { n: IDLE_TIERS[t][0], tv: IDLE_TIERS[t][1] }; var k = t - IDLE_TIERS.length; return { n: 'Legends ' + (IDLE_ROMAN[k] || (k + 2)), tv: Math.min(13, 10.2 + (k + 1) * 0.45) }; }
  function idleMoney(n) { n = Math.round(n || 0); return n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(n); }
  function idleCost(u, L) { return Math.round(u.base * Math.pow(1.7, L)); }
  function idleTV(p) { return tvOf(ovrOf(p.s)); }
  function idleDuoTV(I) { return (idleTV(I.duo[0]) + idleTV(I.duo[1])) / 2; }
  function idleMkPlayer(tv, used) {
    var nm; do { nm = oneOf(SIM_FIRST) + ' ' + oneOf(CM_LAST); } while (used.indexOf(nm) >= 0); used.push(nm);
    var o = makeOpp(tv, 1, nm)[0], p = { name: nm, look: o.look, s: {}, xp: {}, sr: o.sr, atk: o.atk };
    SK.forEach(function (k) { p.s[k] = o[k]; p.xp[k] = 0; });
    return p;
  }
  function idleDraft() { var used = []; return { team: oneOf(IDLE_TEAMS), duo: [idleMkPlayer(2.1, used), idleMkPlayer(2.1, used)] }; }
  function idleNew(D) { return { v: 1, team: D.team, duo: D.duo, tier: 0, pts: 20, peak: 0, rec: { w: 0, l: 0 }, streak: 0, best: 0, money: 0, earned: 0, up: {}, auto: true, paused: false, log: [], played: 0, bgLast: Date.now(), away: null, born: Date.now() }; }
  // as skills grow, new serves and shots open up (same ladder the random opponents use)
  function idleKit(p) {
    var tv = idleTV(p), hi = tv >= 7.5, mid = tv >= 5.5, lo = tv >= 3.5, news = [];
    var can = hi ? ['float', 'jumpfloat', 'topspin'] : mid ? ['basic', 'float', 'jumpfloat'] : lo ? ['basic', 'float'] : ['basic'];
    if (p.sr.can.indexOf('sky') >= 0) can = can.slice(0, 1).concat(['sky'], can.slice(1));
    can.forEach(function (t) { if (p.sr.can.indexOf(t) < 0) news.push(SVL[t].toLowerCase() + ' serve'); });
    p.sr.can = can; if (can.indexOf(p.sr.pref) < 0 || (p.sr.pref === 'basic' && can.length > 1)) p.sr.pref = can[can.length - 1];
    var oc = ['cross', 'middle', 'roll', 'poke']; if (tv >= 5) oc.push('line'); if (tv >= 6) oc.push('highline'); if (tv >= 7.5) oc.push('cut');
    var ac = ATT.filter(function (t) { return oc.indexOf(t) >= 0; });
    ac.forEach(function (t) { if (p.atk.can.indexOf(t) < 0) news.push(ATL[t].toLowerCase()); });
    p.atk.can = ac; if (ac.indexOf(p.atk.fav) < 0) p.atk.fav = ac[0];
    return news;
  }
  function idleGain(p, x, mult, tgt) {
    var T = tgt || p, ups = [];
    SK.forEach(function (k) {
      if (!x[k] || x[k] <= 0) return;
      var capM = clamp((99 - T.s[k]) / 30, 0.06, 1), add = x[k] * mult * capM, b = T.s[k];
      T.xp[k] = (T.xp[k] || 0) + add; if (tgt && tgt.log) tgt.log[k] = (tgt.log[k] || 0) + add;
      while (T.xp[k] >= cmNeed(T.s[k]) && T.s[k] < 99) { T.xp[k] -= cmNeed(T.s[k]); T.s[k]++; }
      if (T.s[k] > b) ups.push(SKL[k] + ' ' + T.s[k]);
    });
    return ups;
  }
  function idleP(p) {   // match-day player: real skills plus gear and film-study boosts
    var U = (C.idle && C.idle.up) || {}, o = Object.assign({ name: p.name.split(' ')[0], look: p.look, sr: JSON.parse(JSON.stringify(p.sr)), atk: JSON.parse(JSON.stringify(p.atk)) }, p.s);
    SK.forEach(function (k) { o[k] = clamp(o[k] + (U.gear || 0) + (k === 'mental' ? 2 * (U.film || 0) : k === 'def' ? (U.film || 0) : 0), 1, 99); });
    return o;
  }
  function idleOpp(I) {
    var T = idleTier(I.tier), tv = clamp(T.tv + (I.pts / 100) * 0.8 + (-0.45 + rnd() * 0.9), 0.8, 13.5), n1 = oneOf(SIM_FIRST), n2;
    do { n2 = oneOf(SIM_FIRST); } while (n2 === n1);
    tv = Math.round(tv * 10) / 10;
    var them = makeOpp(tv, 2, n1 + ' ' + oneOf(CM_LAST) + ' / ' + n2 + ' ' + oneOf(CM_LAST)), idn = pickIdn(tv); applyIdn(them, idn, true);
    return { tv: tv, them: them, label: n1 + ' & ' + n2 + (idn ? ' · ' + OPP_ID[idn].n : ''), idn: idn, opp: idnPlan(idn, them) };
  }
  function idlePlan(I) { return { venue: 'auto', serve: 'weak', tgs: ['pass', 'mental'], calls: ['read'], off: 'balanced', blocker: 'best', setStyle: 'auto', opt: 'sometimes', to: 'auto', chem: Math.min(60, 10 + 8 * (I.up.chem || 0)) }; }
  function idleXpMul(I, O) { var team = (ovrOf(I.duo[0].s) + ovrOf(I.duo[1].s)) / 2; return clamp(1 + (O.tv / TVK - team) / 14, 0.45, 2.2) * (1 + 0.15 * (I.up.coach || 0)) * IDLE_XPK; }
  // one finished match, watched or quick-simmed: XP for both, money, ladder points, promotions
  function idleApply(M, O, bg) {
    var I = C.idle, up = I.up, win = M.res === 'W', T = idleTier(I.tier);
    var ups = [];
    [0, 1].forEach(function (i) { var nm = I.duo[i].name.split(' ')[0]; xpApply(M, 'idle' + i, O.mult).forEach(function (u) { ups.push(nm + ' ' + u); }); idleKit(I.duo[i]).forEach(function (n) { ups.push(nm + ' learned the ' + n); }); });
    var sets = M.sets.map(function (q) { return q[0] + '-' + q[1]; }).join(', '), margin = M.sets.reduce(function (a, q) { return a + q[0] - q[1]; }, 0);
    var prize = Math.round((win ? 30 + 26 * I.tier : 6 + 5 * I.tier) * (1 + 0.2 * (up.sponsor || 0)) * (win ? 1 + Math.min(Math.max(I.streak, 0), 10) * 0.03 : 1));
    var dp = win ? Math.round(11 + clamp((O.tv - T.tv) * 4, -3, 6) + clamp(margin / 4, 0, 3)) : -Math.round(10 + clamp(-margin / 6, 0, 3));   // even stakes: the ladder settles where the duo wins about half
    I.rec[win ? 'w' : 'l']++; I.streak = win ? Math.max(1, I.streak + 1) : Math.min(-1, I.streak - 1); I.best = Math.max(I.best, I.streak);
    I.money += prize; I.earned += prize; I.played++;
    I.pts += dp; var promo = null;
    if (I.pts >= 100) { I.tier++; I.pts = 15; var bonus = Math.round((100 + 90 * I.tier) * (1 + 0.2 * (up.sponsor || 0))); I.money += bonus; I.earned += bonus; promo = 'Promoted to ' + idleTier(I.tier).n + '! +$' + idleMoney(bonus); if (I.tier > I.peak) I.peak = I.tier; }
    else if (I.pts < 0) { if (I.tier > 0) { I.tier--; I.pts = 65; promo = 'Dropped to ' + idleTier(I.tier).n; } else I.pts = 0; }
    var e = { r: win ? 'W' : 'L', sc: sets, opp: O.label, tv: O.tv, p: prize, d: dp, ups: ups, promo: promo, bg: !!bg, t: Date.now() };
    I.log.unshift(e); if (I.log.length > 40) I.log.length = 40;
    var bought = I.auto ? idleAutoBuy() : [];
    if (bought.length) e.buy = bought;
    if (bg && I.away) { var A = I.away; A.n++; A[win ? 'w' : 'l']++; A.money += prize + (promo && promo.indexOf('Promoted') === 0 ? 0 : 0); A.ups = A.ups.concat(ups).slice(-40); if (promo) A.promo.push(promo); A.buy = (A.buy || []).concat(bought); }
    save();
    return e;
  }
  function idleBuy(k) {
    var I = C.idle, u = IDLE_UP.filter(function (x) { return x.k === k; })[0], L = I.up[k] || 0; if (!u || L >= u.max) return false;
    var c = idleCost(u, L); if (I.money < c) return false;
    I.money -= c; I.up[k] = L + 1; return true;
  }
  function idleAutoBuy() {
    var I = C.idle, out = [];
    for (var g = 0; g < 20; g++) {
      var best = null; IDLE_UP.forEach(function (u) { var L = I.up[u.k] || 0; if (L >= u.max) return; var c = idleCost(u, L); if (c <= I.money && (!best || c < best.c)) best = { u: u, c: c }; });
      if (!best) break; idleBuy(best.u.k); out.push(best.u.n + ' ' + (I.up[best.u.k]));
    }
    return out;
  }
  // watching: live matches back to back
  function idleWatching() { return tab === 'idle' && !document.hidden && C.idle && !C.idle.paused; }
  function idleLaunch() {
    clearTimeout(IDLE.t); IDLE.next = 0;
    var I = C.idle; if (!idleWatching() || (play && !play.done)) { renderIdleTop(); return; }
    var O = idleOpp(I); O.mult = idleXpMul(I, O);
    var us = I.duo.map(idleP), T = idleTier(I.tier);
    if (I.spd && typeof setSpeed === 'function') setSpeed(I.spd);
    launchMatch({ slot: 'idleArenaSlot', auto: true, noScroll: true, xp: { kind: 'idle0', mult: O.mult, who: us[0].name },
      crowd: clamp(0.12 + I.tier * 0.08, 0.1, 0.95), us: us, them: O.them, fmt: 2, plan: Object.assign(idlePlan(I), { opp: O.opp || null }), len: 'one21', evName: T.n + ' ladder',
      themLabel: O.label + ' (' + O.tv.toFixed(1) + ')', usLabel: us[0].name + ' + ' + us[1].name,
      onDone: function (M) { IDLE.lastEntry = idleApply(M, O, false); if (IDLE.lastEntry.promo) { arena.msg = IDLE.lastEntry.promo.split('!')[0].toUpperCase(); } renderIdle(); idleQueue(3500); } });
    renderIdleTop();
  }
  function idleQueue(ms) { clearTimeout(IDLE.t); if (!idleWatching()) { IDLE.next = 0; renderIdleTop(); return; } IDLE.next = Date.now() + ms; IDLE.t = setTimeout(idleLaunch, ms); renderIdleTop(); }
  function idleEnter() {
    var I = C.idle; renderIdle();
    if (!I) return;
    I.bgLast = Date.now();
    if (!I.paused && (!play || play.done)) idleQueue(1600);
  }
  function idleLeave() { clearTimeout(IDLE.t); IDLE.next = 0; if (C.idle) C.idle.bgLast = Date.now(); }
  // everywhere else: quick-sim matches on a timer, catching up on throttled background timers
  function idleBgTick() {
    var I = C.idle; if (!I || I.paused || tab !== 'idle') return;
    var now = Date.now();
    if (idleWatching()) { I.bgLast = now; return; }
    var n = Math.min(30, Math.floor((now - (I.bgLast || now)) / IDLE_BG_MS)); if (n <= 0) return;
    I.bgLast = (I.bgLast || now) + n * IDLE_BG_MS;
    if (!I.away) I.away = { n: 0, w: 0, l: 0, money: 0, ups: [], promo: [], buy: [], since: now };
    var m0 = I.money;
    for (var i = 0; i < n; i++) { var O = idleOpp(I); O.mult = idleXpMul(I, O); var M = simMatch(I.duo.map(idleP), O.them, 2, Object.assign(idlePlan(I), { opp: O.opp || null }), 'one21'); idleApply(M, O, true); }
    if (tab === 'idle') renderIdle();
  }
  setInterval(idleBgTick, 5000);
  setInterval(function () { if (tab === 'idle' && IDLE.next) { var el = $('idleCd'); if (el) el.textContent = Math.max(0, Math.ceil((IDLE.next - Date.now()) / 1000)) + 's'; } }, 250);
  document.addEventListener('visibilitychange', function () {
    if (!C.idle) return;
    if (document.hidden) { if (tab === 'idle') { clearTimeout(IDLE.t); IDLE.next = 0; C.idle.bgLast = Date.now(); } }
    else { idleBgTick(); if (tab === 'idle') { renderIdle(); if (!C.idle.paused && (!play || play.done)) idleQueue(1500); } }
  });
  /* ---- idle UI ---- */
  function idleSkillRows(p) {
    return SK.map(function (k) { var need = cmNeed(p.s[k]), pc = clamp((p.xp[k] || 0) / need * 100, 0, 100); return '<div class="isk"><span>' + SKL[k] + '</span><b>' + p.s[k] + '</b><span class="xpb"><i style="width:' + pc.toFixed(1) + '%"></i></span></div>'; }).join('');
  }
  function idleDuoCard(p, i) {
    var tv = idleTV(p);
    return '<div class="iduo">' + sprC(p.look, tok('--leg'), i ? 'ready' : 'idle', 'iSpr', 1) + '<div class="iduoB"><div class="iduoH"><b>' + esc(p.name) + '</b><span class="iTV">CourtRating ' + tv.toFixed(1) + '</span></div>' +
      '<div class="mini">' + STYLES[p.atk.style] + ' · loves the ' + ATL[p.atk.fav].toLowerCase() + ' · serves ' + SVL[p.sr.pref].toLowerCase() + '</div><div class="iskills">' + idleSkillRows(p) + '</div></div></div>';
  }
  function renderIdleTop() {
    var el = $('idleTop'); if (!el || tab !== 'idle') return;
    var I = C.idle;
    if (!I) {
      var D = IDLE.draft || (IDLE.draft = idleDraft());
      el.innerHTML = '<section class="panel idleNew"><div class="ptitle px">IDLE TOUR</div><p>An endless beach ladder that plays itself. Keep the Idle Tour on screen to watch every match live, back to back. Switch to anything else in the app (or leave the tab in the background) and your duo keeps playing quick matches about every ' + Math.round(IDLE_BG_MS / 1000) + ' seconds while the app is open.</p>' +
        '<p class="mini">Wins pay prize money and ladder points. 100 points moves you up a tier, from the Sandlot all the way to Legends. Every touch earns XP, and playing up teaches more. Spend money on upgrades, or let auto-buy do it.</p>' +
        '<label class="lk"><span>Team name</span><input type="text" id="idleTeamIn" maxlength="28" value="' + esc(D.team) + '"></label>' +
        '<div class="iduos">' + D.duo.map(idleDuoCard).join('') + '</div>' +
        '<div class="row"><button type="button" class="btn" data-idle="reroll">&#127922; Re-roll the duo</button><button type="button" class="btn big gobtn" data-idle="start">Start the tour</button></div></section>';
      sprFlush(); return;
    }
    var T = idleTier(I.tier), live = play && !play.done && current && current.auto, A = I.away;
    var st = I.streak > 0 ? 'W' + I.streak : I.streak < 0 ? 'L' + (-I.streak) : '-';
    el.innerHTML = '<section class="panel ihud"><div class="ihudT"><div><div class="ptitle px">' + esc(I.team.toUpperCase()) + '</div><div class="iTier">' + esc(T.n) + ' <span class="mini">tier ' + (I.tier + 1) + ' · opponents around ' + T.tv.toFixed(1) + '</span></div></div><div class="iMoney px">$' + idleMoney(I.money) + '</div></div>' +
      '<div class="iLad"><span class="iLadB"><i style="width:' + clamp(I.pts, 0, 100) + '%"></i></span><span class="mini">' + Math.round(I.pts) + '/100 ladder points to ' + esc(idleTier(I.tier + 1).n) + '</span></div>' +
      '<div class="iStats"><span><b>' + I.rec.w + '-' + I.rec.l + '</b> record</span><span><b>' + st + '</b> streak</span><span><b>' + I.best + '</b> best run</span><span><b>' + I.played + '</b> played</span><span><b>$' + idleMoney(I.earned) + '</b> earned</span></div></section>' +
      (A && A.n ? '<section class="panel iAway"><div class="ptitle px">WHILE YOU WERE AWAY</div><div>' + A.n + ' match' + (A.n > 1 ? 'es' : '') + ', <b>' + A.w + '-' + A.l + '</b>, +$' + idleMoney(A.money) + '.' + (A.promo.length ? ' <b>' + esc(A.promo.join(' · ')) + '</b>' : '') + '</div>' +
        (A.ups.length ? '<div class="mini">' + esc(A.ups.slice(-8).join(' · ')) + (A.ups.length > 8 ? ' and ' + (A.ups.length - 8) + ' more' : '') + '</div>' : '') + (A.buy && A.buy.length ? '<div class="mini">Auto-bought: ' + esc(A.buy.join(', ')) + '</div>' : '') +
        '<button type="button" class="btn ghost" data-idle="awayok">Nice</button></section>' : '') +
      '<section class="panel iStatus">' + (I.paused ? '<div><b>Paused.</b> Nothing plays, here or in the background.</div>' : live ? '<div><span class="iLive">LIVE</span> ' + esc(T.n) + ' ladder · vs ' + esc(current.opp || '') + '</div>' : IDLE.next ? '<div>Next match in <b id="idleCd">' + Math.max(0, Math.ceil((IDLE.next - Date.now()) / 1000)) + 's</b></div>' : '<div>Ready.</div>') +
      '<div class="row">' + (!I.paused && !live ? '<button type="button" class="btn" data-idle="now">Play now</button>' : '') + '<button type="button" class="btn ghost" data-idle="pause">' + (I.paused ? '&#9654; Resume' : '&#10074;&#10074; Pause idle') + '</button>' +
      '<span class="iSpd" role="group" aria-label="Watch speed">' + [1, 3, 8].map(function (v) { return '<button type="button" class="btn ghost" data-idle="spd" data-v="' + v + '" aria-pressed="' + ((I.spd || speed) === v) + '">' + v + 'x</button>'; }).join('') + '</span></div></section>';
  }
  function renderIdleBottom() {
    var el = $('idleBottom'); if (!el || tab !== 'idle') return;
    var I = C.idle; if (!I) { el.innerHTML = ''; return; }
    var shop = IDLE_UP.map(function (u) {
      var L = I.up[u.k] || 0, mx = L >= u.max, c = idleCost(u, L), ok = !mx && I.money >= c;
      return '<div class="ishop"><div><b>' + u.n + '</b> <span class="mini">lv ' + L + (mx ? ' (max)' : '') + '</span><div class="mini">' + (L ? 'Now: ' + u.d(L) : 'Not bought yet') + (mx ? '' : ' &rarr; ' + u.d(L + 1)) + '</div></div>' +
        (mx ? '<span class="mini">Maxed</span>' : '<button type="button" class="btn' + (ok ? '' : ' ghost') + '" data-idle="buy" data-k="' + u.k + '"' + (ok ? '' : ' disabled') + '>$' + idleMoney(c) + '</button>') + '</div>';
    }).join('');
    var log = I.log.slice(0, 15).map(function (e) {
      return '<div class="ilog ' + e.r + '"><div class="ilogH"><span class="wl ' + e.r + '">' + e.r + '</span><span>' + esc(e.sc) + ' vs ' + esc(e.opp) + ' <span class="mini">(' + e.tv.toFixed(1) + ')</span>' + (e.bg ? ' <span class="mini">· quick sim</span>' : '') + '</span><span class="ilogR">+$' + idleMoney(e.p) + ' · ' + (e.d >= 0 ? '+' : '') + e.d + ' pts</span></div>' +
        (e.promo ? '<div class="ilogP">' + esc(e.promo) + '</div>' : '') + (e.ups.length ? '<div class="mini">' + esc(e.ups.join(' · ')) + '</div>' : '') + (e.buy && e.buy.length ? '<div class="mini">Bought: ' + esc(e.buy.join(', ')) + '</div>' : '') + '</div>';
    }).join('');
    el.innerHTML = '<section class="panel"><div class="ptitle px">THE DUO</div><div class="iduos">' + I.duo.map(idleDuoCard).join('') + '</div></section>' +
      '<section class="panel"><div class="ptitle px">UPGRADES</div><label class="rollEach"><input type="checkbox" id="idleAuto"' + (I.auto ? ' checked' : '') + '> Auto-buy the cheapest upgrade after each match</label><div class="ishops">' + shop + '</div></section>' +
      '<section class="panel"><div class="ptitle px">RECENT MATCHES</div>' + (log || '<div class="mini">No matches yet.</div>') + '</section>' +
      '<section class="panel"><div class="row">' + (IDLE.confirm ? '<span>Start over with a new duo? This wipes the Idle Tour.</span><button type="button" class="btn" data-idle="wipe">Yes, start over</button><button type="button" class="btn ghost" data-idle="nowipe">Keep my duo</button>' : '<button type="button" class="btn ghost" data-idle="over">Start over with a new duo</button>') + '</div></section>';
    sprFlush();
  }
  function renderIdle() { renderIdleTop(); renderIdleBottom(); }
  $('idleRoot').addEventListener('click', function (e) {
    var b = e.target.closest('[data-idle]'); if (!b) return;
    var a = b.dataset.idle, I = C.idle; if (typeof sfx === 'function') sfx('tap');
    if (a === 'reroll') { var tn = $('idleTeamIn') ? $('idleTeamIn').value : null; IDLE.draft = idleDraft(); if (tn) IDLE.draft.team = tn; renderIdle(); }
    else if (a === 'start') { var D = IDLE.draft || idleDraft(); D.team = (($('idleTeamIn') && $('idleTeamIn').value) || D.team).trim().slice(0, 28) || D.team; C.idle = idleNew(D); IDLE.draft = null; save(); idleEnter(); }
    else if (!I) return;
    else if (a === 'awayok') { I.away = null; save(); renderIdleTop(); }
    else if (a === 'now') { idleLaunch(); }
    else if (a === 'pause') { I.paused = !I.paused; I.bgLast = Date.now(); save(); if (I.paused) { clearTimeout(IDLE.t); IDLE.next = 0; } else if (!play || play.done) idleQueue(1200); renderIdleTop(); }
    else if (a === 'spd') { I.spd = +b.dataset.v; save(); if (typeof setSpeed === 'function') setSpeed(I.spd); renderIdleTop(); }
    else if (a === 'buy') { if (idleBuy(b.dataset.k)) { save(); renderIdle(); } }
    else if (a === 'over') { IDLE.confirm = true; renderIdleBottom(); }
    else if (a === 'nowipe') { IDLE.confirm = false; renderIdleBottom(); }
    else if (a === 'wipe') { IDLE.confirm = false; if (play && !play.done && current && current.auto) { $('arena').hidden = true; play = null; } C.idle = null; IDLE.draft = null; clearTimeout(IDLE.t); IDLE.next = 0; save(); renderIdle(); }
  });
  $('idleRoot').addEventListener('change', function (e) { if (e.target.id === 'idleAuto' && C.idle) { C.idle.auto = e.target.checked; if (C.idle.auto) idleAutoBuy(); save(); renderIdle(); } });


