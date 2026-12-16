  /* ---- half-hour blocks: one cell per 0.5 h, with - and + (Lily's Train > Hours) ---- */
  function hTxt(v) { v = v || 0; return v === 1 ? '1 hour' : v + ' hours'; }
  function hbHtml(w, k, nm, v, mx, body) {
    // one cell per half hour; each hour is a pair (a wider gap before every odd cell). Long rows on a phone break into two lines of whole hours.
    var n = Math.round(mx * 2), on = Math.round((v || 0) * 2), cells = '', per = LAY() === 'phone' && n > 16 ? 2 * Math.ceil(n / 4) : n;
    for (var i = 1; i <= n; i++) {
      var first = (i - 1) % per === 0, cl = (i <= on ? 'on' : '') + (i % 2 === 1 && !first ? ' hp' : '');
      if (first && i > 1) cells += '<s class="hbr" aria-hidden="true"></s>';
      cells += '<i data-hbv="' + (i / 2) + '"' + (cl ? ' class="' + cl.replace(/^ /, '') + '"' : '') + '></i>';
    }
    return '<div class="hb" data-hbw="' + w + '" data-hbk="' + k + '"><button type="button" class="hbb" data-hb="-1" aria-label="' + esc(nm) + ': half an hour less" aria-disabled="' + (on <= 0) + '">&minus;</button>' +
      '<div class="hbc' + (body ? ' body' : '') + '" id="hb-' + w + '-' + k + '" role="slider" tabindex="0" aria-label="' + esc(nm) + ' hours" aria-valuemin="0" aria-valuemax="' + mx + '" aria-valuenow="' + (v || 0) + '" aria-valuetext="' + hTxt(v) + '" style="--hbn:' + per + '">' + cells + '</div>' +
      '<button type="button" class="hbb p" data-hb="1" aria-label="' + esc(nm) + ': half an hour more" aria-disabled="' + (on >= n) + '">+</button></div>';
  }
  function hbSync(w) {
    var o = C.cm, t = (o && o.tr) || {};
    TRK.forEach(function (k) {
      var el = $('hb-' + w + '-' + k); if (!el) return; var v = t[k] || 0, on = Math.round(v * 2), cs = el.querySelectorAll('i'), n = cs.length;
      for (var i = 0; i < n; i++) cs[i].classList.toggle('on', i < on);
      el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', hTxt(v));
      el.previousElementSibling.setAttribute('aria-disabled', String(on <= 0)); el.nextElementSibling.setAttribute('aria-disabled', String(on >= n));
    });
  }
  function hbSet(w, k, v) {
    var o = C.cm; if (!o || cmBusy) return;
    var mx = k === 'rec' ? TR_RECMAX : trMax(trBudgetCM(o)); v = clamp(Math.round((+v || 0) * 2) / 2, 0, mx);
    if (o.tr && (o.tr[k] || 0) === v) return;
    trSet(w, k, v); trLive(w); save();
  }
  function hbCur(hb) { var o = C.cm; return o && o.tr ? o.tr[hb.dataset.hbk] || 0 : 0; }
  function hbMax(hb) { var c = hb.querySelector('.hbc'); return c ? c.querySelectorAll('i').length / 2 : 0; }
  var HBD = null, hbPT = 'mouse';
  // mouse and pen: press a cell and drag along the row. Touch: tap a cell (a swipe still scrolls the page).
  document.addEventListener('pointerdown', function (e) {
    hbPT = e.pointerType || 'mouse'; if (hbPT === 'touch' || e.button) return;
    var cell = e.target.closest && e.target.closest('.hbc i'); if (!cell) return;
    var hb = cell.closest('.hb'), v = +cell.dataset.hbv; if (v === hbCur(hb)) v -= 0.5;   // pressing the last filled block takes it away
    HBD = { hb: hb, row: cell.parentNode }; e.preventDefault(); cell.parentNode.focus({ preventScroll: true }); hbSet(hb.dataset.hbw, hb.dataset.hbk, v);
  });
  document.addEventListener('pointermove', function (e) {
    if (!HBD) return; if (!(e.buttons & 1)) { HBD = null; return; }
    var el = document.elementFromPoint(e.clientX, e.clientY), cell = el && el.closest && el.closest('.hbc i');
    if (cell && cell.parentNode === HBD.row) hbSet(HBD.hb.dataset.hbw, HBD.hb.dataset.hbk, +cell.dataset.hbv);
  });
  document.addEventListener('pointerup', function () { HBD = null; });
  document.addEventListener('pointercancel', function () { HBD = null; });
  document.addEventListener('click', function (e) {
    var hb = e.target.closest && e.target.closest('.hb'); if (!hb) return;
    var b = e.target.closest('[data-hb]');
    if (b) { if (b.getAttribute('aria-disabled') !== 'true') hbSet(hb.dataset.hbw, hb.dataset.hbk, hbCur(hb) + 0.5 * +b.dataset.hb); return; }
    var cell = e.target.closest('.hbc i'); if (!cell || hbPT !== 'touch') return;
    var v = +cell.dataset.hbv; if (v === hbCur(hb)) v -= 0.5; hbSet(hb.dataset.hbw, hb.dataset.hbk, v);
  });
  // arrow keys change the focused row by half an hour (on the blocks or on its - and + buttons)
  document.addEventListener('keydown', function (e) {
    var hb = e.target.closest && e.target.closest('.hb'); if (!hb || e.altKey || e.ctrlKey || e.metaKey) return;
    var d = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, PageUp: 2, PageDown: -2 }[e.key], cur = hbCur(hb), v;
    if (d != null) v = cur + d; else if (e.key === 'Home') v = 0; else if (e.key === 'End') v = hbMax(hb); else return;
    e.preventDefault(); hbSet(hb.dataset.hbw, hb.dataset.hbk, v);
  });

  /* ---- the court strip on Lily's Train: "Now drilling" sits in a bar above the scene ---- */
  var DRILL_N = { serve: 'serving at targets', pass: 'serve receive reps', set: 'hand sets to the hitter', hit: 'approach and swing', block: 'block footwork at the net', def: 'digging hard-driven balls', mental: 'film and reads', str: 'strength in the weight room', plyo: 'plyo jumps', cond: 'sand intervals', sand: 'sand sprints and footwork', rec: 'recovery and mobility' };
  // the scene is always the sand, so the caption names the main drill done on it; weights, film and recovery go in an Also note
  var SAND_K = ['serve', 'pass', 'set', 'hit', 'block', 'def', 'plyo', 'cond', 'sand'], OFF_K = [['str', 'weight room'], ['mental', 'film'], ['rec', 'recovery']];
  function trSandTop(t) { var b = 'rec', bv = 0; t = t || {}; TRK.forEach(function (k) { if (SAND_K.indexOf(k) >= 0 && (t[k] || 0) > bv) { bv = t[k]; b = k; } }); return { k: b, h: bv, t: t }; }
  function stripCapHtml(T) { return '<b class="nowK">NOW</b><span><span class="nowP">Now drilling: </span><span class="nowD">' + esc(DRILL_N[T.k] || DRILL_N.rec) + '</span>' + (T.h ? ' · ' + T.h + ' h' : '') + '</span>'; }
  function stripMostHtml(T) {
    var L = OFF_K.filter(function (o) { return (T.t[o[0]] || 0) > 0 && !(o[0] === 'rec' && T.k === 'rec'); }).sort(function (a, b) { return (T.t[b[0]] || 0) - (T.t[a[0]] || 0); });
    if (LAY() === 'phone') L = L.slice(0, 2);
    return L.length ? 'Also: ' + L.map(function (o) { return '<b>' + o[1] + '</b> ' + T.t[o[0]] + ' h'; }).join(' · ') : '';
  }
  function stripLive(m, t) {
    var T = trSandTop(t), a = $('stripNow-' + m), b = $('stripMost-' + m), cv = $('strip-' + m); if (!a) return;
    a.innerHTML = stripCapHtml(T);
    if (a.getAttribute('data-k') !== T.k) { a.setAttribute('data-k', T.k); if (cv) { cv.setAttribute('aria-label', 'Lily: ' + (DRILL_N[T.k] || DRILL_N.rec)); stripStart(m); } }
    if (b) { b.innerHTML = stripMostHtml(T); b.hidden = !b.innerHTML; }
  }
  function trPresetOn(w, kind) {
    var o = C.cm; if (!o || !o.tr || kind === 'real') return false;
    if (/^w\d+$/.test(kind)) { var W = cmWoById(o, kind); return !!W && woSame(o, W); }   // a saved workout
    var B = trBudgetCM(o), weak = cmRoleWeak(o), P = trPreset(kind, B, weak);
    return TRK.every(function (k) { return (P[k] || 0) === (o.tr[k] || 0); });
  }
  function subTabs(list, cur, at) { return '<div class="subtabs" role="tablist">' + list.map(function (s) { return '<button type="button" role="tab" class="stab' + (cur === s[0] ? ' on' : '') + '" aria-selected="' + (cur === s[0]) + '" ' + at + '="sub" data-v="' + s[0] + '">' + s[1] + (s[2] ? '<i class="sdot" aria-label="needs attention"></i>' : '') + '</button>'; }).join('') + '</div>'; }
  function scrHead(title, tabs) { return '<div class="scrhd"><h1 class="scrT">' + title + '</h1>' + (tabs || '') + '</div>'; }
  function cmTrainScreen() {
    var c = CM; cmBodyFix(c); var S = cmShopCfg(c);
    var subs = [['hours', 'Hours'], ['body', 'Body'], ['abil', 'Abilities', !c.proj && abReady(c).length > 0], ['spec', 'Specialization', cmSpecDue(c)], ['shop', S.key === 'bud' ? 'Club shop' : S.key === 'nil' ? 'NIL' : 'Shop']];
    if (!subs.some(function (s) { return s[0] === cmSubV; })) cmSubV = 'hours';
    var sub = cmSubV, body;
    if (sub === 'body') body = '<section class="panel"><div class="ptitle">Body' + infoChip('Body', 'Height and [[reach]] come from growth; [[vert|vertical]], [[str|strength]], [[spd|sand speed]] and [[cond|conditioning]] come from the hours. Each tile compares her with a typical player at her level.') + '</div>' + cmBodyPicHtml(c) + cmBodyHtml(c) + '<div class="row">' + unitsBtn() + '</div></section>';
    else if (sub === 'abil') body = abPanelHtml(c, 'Lily', 'data-act');
    else if (sub === 'spec') body = specPanelHtml(c);
    else if (sub === 'shop') body = cmShopHtml();
    else body = stripHtml('cm', c.tr, 'Lily', '<span class="bchip coachN" tabindex="0"' + tipA('Coach', cmCoachTip(c)) + '>Coach\'s note</span>') + trPanelHtml('cm') + '<section class="panel">' + dsubHtml(c, 'data-act') + '</section>';   // defense's three skills sit with the hours (Eli, Dec 15)
    return cmAlertHtml('train') + scrHead('Training', subTabs(subs, sub, 'data-act')) + body;
  }
  function cmInboxScreen() { var h = '<section class="panel inboxp">' + inboxHtml(CM, bubble, 'cm') + '</section>'; inboxSeen(CM); return h; }

  /* ---- hours panel: a table on the computer, compact rows on the phone ---- */
  function trSumHtml(D) {
    var R = D.R, B = R.B, o = D.T.o, eA = clamp(o.energy + R.dE, 0, 100), rk = R.risk * 100, w = o === C.cm ? 'cm' : 'ec';
    return '<div class="trm"><b class="tt" tabindex="0"' + tipA('Hours this week', (Math.round(R.L * 2) / 2) + ' of ' + B + ' hours. See [[budget|hours budget]].' + (R.over > 0 ? '\nOver by ' + (Math.round(R.over * 2) / 2) + ' h: [[energy]] drains faster and [[injury]] risk climbs steeply.' + (w === 'ec' ? ' For Bare the extra hours also come out of family and work.' : '') : '')) + '>' + (Math.round(R.L * 2) / 2) + ' / ' + B + ' h</b><span class="trbar' + (R.over > 0 ? ' over' : '') + '"><i style="width:' + clamp(R.L / (B * 1.6) * 100, 0, 100) + '%"></i><s style="left:' + (100 / 1.6) + '%"></s></span></div>' +
      '<div class="echips"><span class="echip" tabindex="0"' + tipA('Energy ' + Math.round(o.energy) + ' → ' + Math.round(eA), energyTip(o, D.T.t, D.T.ctx, R)) + '>Energy ' + Math.round(o.energy) + ' → ' + Math.round(eA) + '</span><span class="echip ' + (rk >= 3 ? 'bad' : rk >= 1.5 ? 'warn' : 'dark') + '" tabindex="0"' + tipA('Injury risk this week', riskTip(o, D.T.t, D.T.ctx, R)) + '>Injury risk ' + (rk < 0.95 ? rk.toFixed(1) : Math.round(rk)) + '%</span>' +
      (w === 'cm' && !o.inj && ptShareCap(o) ? '<span class="echip" tabindex="0"' + tipA('With ' + ptFirst(o), 'Passing, setting, hitting, defense and blocking need a second player. Checked skills train with ' + esc(ptFirst(o)) + ' (x' + PT_SH.on + ' XP); the rest of those train alone (x' + PT_SH.solo + '). Her own schedule allows ' + ptShareCap(o) + ' at ' + ({ youth: 'youth', college: 'college', pro: 'pro' })[o.stage] + ' level. Serving, mental and body work are the same either way.') + '>With ' + esc(ptFirst(o)) + ' ' + Object.keys(ptShareSk(o)).length + ' / ' + ptShareCap(o) + '</span>' : '') +
      (R.over > 0 ? '<span class="echip bad">+' + (Math.round(R.over * 2) / 2) + ' h over</span>' : '') + '</div>';
  }
  function trNow(o, k) {
    var b = o.bd || {};
    if (SK.indexOf(k) >= 0) return { v: o.s[k], cap: o.cap[k], nx: Math.max(0, Math.round(cmNeed(o.s[k]) - (o.xp[k] || 0))), pr: clamp((o.xp[k] || 0) / cmNeed(o.s[k]) * 100, 0, 100) };
    if (k === 'str') return { t: b.str != null ? Math.round(b.str) : '-' }; if (k === 'plyo') return { t: b.vj != null ? fLen(b.vj, true) : '-' };
    if (k === 'cond') return { t: b.cond != null ? Math.round(b.cond) : '-' }; if (k === 'sand') return { t: b.spd != null ? Math.round(b.spd) : '-' };
    return { t: 'Energy ' + Math.round(o.energy) };
  }
  // the clock's day step: skill XP moves every training day, so the meters under each rating follow it without a full redraw
  function trXpLive() {
    var o = C.cm; if (!o || !o.s) return;
    SK.forEach(function (k) {
      var x = $('trx-cm-' + k); if (!x) return; var N = trNow(o, k), v = $('trv-cm-' + k), cb = $('trc-cm-' + k), n = $('trn-cm-' + k);
      x.style.width = N.pr + '%'; if (v) v.textContent = N.v; if (cb) cb.style.width = N.v + '%'; if (n) n.textContent = N.nx + ' XP';
    });
  }
  /* ---- saved workouts on Train > Hours (rules in src/30, cmWo*) ---- */
  function woSame(o, W) { var a = trNorm(o.tr); return TRK.every(function (k) { return (a[k] || 0) === (W.t[k] || 0); }); }
  function woRowHtml(o) {
    cmWoFix(o);
    var L = o.wo.map(function (W) { var on = woSame(o, W); return '<span class="wo"><button type="button" class="btn ghost" data-act="wo" data-v="' + W.id + '" aria-pressed="' + on + '"' + tipA(W.n, 'Load this workout: ' + (Math.round(trLoad(W.t) * 2) / 2) + ' h a week. ' + TRK.filter(function (k) { return (W.t[k] || 0) > 0; }).map(function (k) { return (SKL[k] || TRL[k]) + ' ' + W.t[k]; }).join(', ') + '.') + '>' + esc(W.n) + '</button><button type="button" class="wox" data-act="wodel" data-v="' + W.id + '" aria-label="Delete ' + esc(W.n) + '">&times;</button></span>'; }).join('');
    var full = o.wo.length >= WO_MAX;
    return L + '<span class="wonew"><input type="text" id="woName" maxlength="20" placeholder="' + (full ? 'Name to save over' : 'Name this week') + '" aria-label="Workout name"><button type="button" class="btn ghost" data-act="wosave"' + tipA('Save workout', 'Save the hours below as a workout' + (full ? '. Six is the most: type a saved name to save over it.' : ' (up to six). The same name saves over an old one.')) + '>Save</button></span>';
  }
  function woEvHtml(o) {
    cmWoFix(o);
    var opts = [['', 'Usual hours'], ['taper', 'Light taper']].concat(o.wo.map(function (W) { return [W.id, W.n]; }));
    return '<label class="mochk woev">Week before an event <select data-cm="woev">' + opts.map(function (p) { return '<option value="' + p[0] + '"' + (o.woEv === p[0] ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select>' + infoChip('Week before an event', 'What Lily trains the week before a tournament, by itself. The other weeks run the hours on this screen. Light taper: no lifting or plyos and 40% fewer skill hours. Heavy leg work right before a tournament lowers that week\'s [[vert|vertical]].') + '</label>';
  }
  function trPanelHtml(w) {
    var D = trRowsData(w), T = D.T, o = T.o, t = T.t, B = T.ctx.B, mx = trMax(B), ro = !!T.real, ph = LAY() === 'phone', he = w === 'ec';
    var at = w === 'cm' ? 'data-act' : 'data-ec', weak = w === 'cm' ? cmRoleWeak(o) : SK.slice().sort(function (a, b) { return o.s[a] - o.s[b]; })[0];
    var tipOf = function (k, nm) { var base = SKD[k] ? SKD[k].replace(/\bher\b/g, he ? 'his' : 'her').replace(/\bshe\b/g, he ? 'he' : 'she') : TRD[k]; return base + (SK.indexOf(k) >= 0 ? '\n\nNow ' + o.s[k] + ', [[ceiling]] ' + o.cap[k] + '. The first hours in a skill each week count most. See [[xp|XP]].' : ''); };
    var slider = function (k, nm) { return '<input type="range" min="0" max="' + mx + '" step="0.5" value="' + (t[k] || 0) + '" data-tr="' + k + '" data-trw="' + w + '" id="tr-' + w + '-' + k + '" aria-label="' + nm + ' hours"' + (ro ? ' disabled' : '') + '>'; };
    // training with her partner (src/30a): a check by each together-skill, up to her schedule's cap
    var pCap = w === 'cm' && !o.inj ? ptShareCap(o) : 0, pOn = pCap ? ptShareSk(o) : {}, pN = Object.keys(pOn).length, pNm = pCap ? ptFirst(o) : '';
    var ptChk = function (k, nm) {
      if (!pCap || PT_SH.sk.indexOf(k) < 0) return '';
      var on = !!pOn[k], full = !on && pN >= pCap;
      return '<button type="button" class="ptk' + (on ? ' on' : '') + '" data-act="ptk" data-k="' + k + '" aria-pressed="' + on + '"' + (full ? ' aria-disabled="true"' : '') + tipA(nm + (on ? ' with ' + pNm : ' alone'), on ? 'Trained with ' + esc(pNm) + ': x' + PT_SH.on + ' XP.' : 'Trained alone: x' + PT_SH.solo + ' XP.' + (full ? ' Her schedule is full: uncheck another skill first.' : ' Check to train it with ' + esc(pNm) + '.')) + '>' + (on ? '&#10003;' : '') + '</button>';
    };
    var rows = function (list) {
      return list.map(function (k) {
        var nm = SKL[k] || TRL[k], N = trNow(o, k), isS = N.v != null;
        var rate = isS ? '<span class="rcap"><b id="trv-' + w + '-' + k + '">' + N.v + '</b><span class="rbars"><span class="cbar2" tabindex="0"' + tipA(nm + ' ' + N.v, 'Ceiling ' + N.cap + ' (the red tick). The thin bar under it is her [[xp|XP]] toward the next point: it fills a little each day she trains ' + nm + '.') + '><i id="trc-' + w + '-' + k + '" style="width:' + N.v + '%"></i><s style="left:' + N.cap + '%"></s></span><span class="xpm" aria-hidden="true"><i id="trx-' + w + '-' + k + '" style="width:' + N.pr + '%"></i></span></span></span>' : '<span class="rnow">' + N.t + '</span>';
        if (w === 'cm') {
          var hb = hbHtml(w, k, nm, Math.min(t[k] || 0, k === 'rec' ? TR_RECMAX : mx), k === 'rec' ? TR_RECMAX : mx, TRB.indexOf(k) >= 0);
          if (ph) return '<div class="trrow3"><span class="trn"><span class="tt" tabindex="0"' + tipA(nm, tipOf(k, nm)) + '>' + nm + '</span>' + ptChk(k, nm) + '</span>' + rate + '<b id="trh-' + w + '-' + k + '">' + (t[k] || 0) + ' h</b><span class="trg" id="trg-' + w + '-' + k + '">' + trGainHtml(w, k, D.g[k], o, t) + '</span>' + hb + '</div>';
          return '<tr><th scope="row"><span class="tt" tabindex="0"' + tipA(nm, tipOf(k, nm)) + '>' + nm + '</span>' + ptChk(k, nm) + '</th><td class="thb">' + hb + '</td><td class="thr"><b id="trh-' + w + '-' + k + '">' + (t[k] || 0) + ' h</b></td><td class="trg" id="trg-' + w + '-' + k + '">' + trGainHtml(w, k, D.g[k], o, t) + '</td><td>' + rate + '</td><td class="tnx"' + (isS ? ' id="trn-' + w + '-' + k + '">' + N.nx + ' XP' : '>') + '</td></tr>';
        }
        if (ph) return '<div class="trrow2"><span class="trn tt" tabindex="0"' + tipA(nm, tipOf(k, nm)) + '>' + nm + (isS ? ' <small>' + N.v + '</small>' : '') + '</span>' + slider(k, nm) + '<b id="trh-' + w + '-' + k + '">' + (t[k] || 0) + ' h</b><span class="trg" id="trg-' + w + '-' + k + '">' + trGainTxt(k, D.g[k]) + '</span></div>';
        return '<tr><th scope="row"><span class="tt" tabindex="0"' + tipA(nm, tipOf(k, nm)) + '>' + nm + '</span></th><td class="tsl">' + slider(k, nm) + '</td><td class="thr"><b id="trh-' + w + '-' + k + '">' + (t[k] || 0) + ' h</b></td><td class="trg" id="trg-' + w + '-' + k + '">' + trGainTxt(k, D.g[k]) + '</td><td>' + rate + '</td><td class="tnx">' + (isS ? N.nx + ' XP' : '') + '</td></tr>';
      }).join('');
    };
    var pre = [['rest', 'Rest', 'Recovery only.']];   // the old presets gave way to saved workouts (Eli, Dec 15: 2C)
    if (he && REAL && !testerOn() && realAvgHours()) pre.push(['real', 'My real week', 'The average of your last four logged weeks from the Quest Log.']);
    var realC = ro ? '<div class="realc"><b>Real week</b> · uses what you logged: ' + (Math.round(trLoad(t) * 2) / 2) + ' h (' + Object.keys(T.real.n).filter(function (k) { return REAL_MAP[k]; }).map(function (k) { return T.real.n[k] + ' ' + ({ full: 'full-body', court: 'court', mob: 'stretch', vert: 'vertical', rope: 'rope', sleep: 'sleep' })[k]; }).join(', ') + ')' + infoChip('Real week', 'From your Quest Log, synced on request. See [[realweek|real week]]. How logs turn into hours:\n' + Object.keys(REAL_ML).map(function (k) { return '· ' + REAL_ML[k]; }).join('\n')) + '<button type="button" class="btn ghost" ' + at + '="realoff">Use the sliders instead</button></div>' : (he && C.ec.realOn === false && realWeek(o.year, o.week) ? '<div class="realc">Real data exists for this week. <button type="button" class="btn ghost" ' + at + '="realon">Use my real week</button></div>' : '');
    var table = ph ? '<div class="trlist"><div class="trlh"><span>Skills</span><span>Hours · this week</span></div>' + rows(TRS) + '<div class="trlh"><span>Body</span><span></span></div>' + rows(TRB) + '</div>'
      : '<div class="trtw"><table class="trt' + (w === 'cm' ? ' hbt' : '') + '"><thead><tr><th scope="col">Skills</th><th scope="col">' + (w === 'cm' ? 'Half-hours' : 'Hours') + '</th><th scope="col"></th><th scope="col">This week</th><th scope="col">Rating · ceiling</th><th scope="col">To next point</th></tr></thead><tbody>' + rows(TRS) + '</tbody><thead><tr><th scope="col">Body</th><th></th><th></th><th scope="col">This week</th><th scope="col">Now</th><th></th></tr></thead><tbody>' + rows(TRB) + '</tbody></table></div>';
    return '<section class="panel trp" id="trp-' + w + '"><div class="ptitle">Weekly hours' + infoChip('Weekly hours', (w === 'cm' ? trStageTxt(o) + '. ' : 'Bare\'s volleyball time depends on the week plan (more in summer). ') + 'Split the hours however you like; the split carries over week to week. Spreading hours usually beats piling them on. See [[budget|hours budget]] and [[xp|XP]].') + (ro ? '' : '<div class="trpre">' + (w === 'cm' ? woRowHtml(o) : '') + pre.map(function (p) { return '<button type="button" class="btn ghost" ' + at + '="trp" data-v="' + p[0] + '"' + (w === 'cm' ? ' aria-pressed="' + trPresetOn(w, p[0]) + '"' : '') + tipA(p[1], p[2]) + '>' + p[1] + '</button>'; }).join('') + '</div>') + '</div>' + realC +
      '<div id="trs-' + w + '">' + trSumHtml(D) + '</div>' + table +
      (w === 'cm' ? '<div class="trfoot">' + woEvHtml(o) + '<button type="button" class="btn ghost" data-act="week">' + (o.inj ? 'Rest 1 week' : 'Train 1 week only') + '</button></div>' : '') + '</section>';
  }

  // each panel renders on its own: one bad saved value can't stop the rest of the game (menu, buttons) from starting
  function renderAll() { [applyScene, renderEliATK, renderEliSR, renderCard, renderMates, renderOpps, renderRoster, renderEliLook, renderFans, renderCareer, renderTour, renderCM].forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error('render failed:', f.name, e); } }); }
  renderAll();
  // theme: the game is always light (the light and dark switch was removed on Eli's request, Dec 6 2026)
  document.documentElement.setAttribute('data-theme', 'light');
  var tab = 'sim'; try { tab = localStorage.getItem('eli-career-tab') || 'sim'; } catch (e) {}
  function setTab(t) {
    if (t === 'idle') t = 'cm';   // Idle Tour is retired from the menu; its saved data stays put
    if (t === 'ec') t = 'cm';   // Bare's rec career is retired (Eli, 2026-12-09); a save that has one keeps it untouched
    tab = t; $('mainWrap').dataset.tab = t;
    var ml = $('modeLbl'); if (ml) ml.textContent = ({ cm: "Lily's Career", co: 'Coach Mode', sim: 'Simulator', idle: 'Idle Tour' })[t] || '';
    if (!play || play.done) musPlay('chill');
    $('tabSim').setAttribute('aria-pressed', String(t === 'sim')); $('tabCM').setAttribute('aria-pressed', String(t === 'cm'));
    try { localStorage.setItem('eli-career-tab', t); } catch (e) {}
    if (t === 'cm') { renderCM(); setTimeout(mresMaybe, 0); }
    if (t === 'co') renderCO();   // Coach Mode (src/36c)   // a career match left mid-way picks up where it was (src/30c)
    if (t === 'idle') idleEnter(); else idleLeave();
    lookSync();
    try { askMaybe(); } catch (e) {}
  }
  function musToggle() {
    MUS.on = !MUS.on; try { localStorage.setItem('eli-music', MUS.on ? '1' : '0'); } catch (e) {}
    ['musBtn', 'musBtn2'].forEach(function (id) { var b = $(id); if (b) b.setAttribute('aria-pressed', String(MUS.on)); });
    if (MUS.on) { actx(); musPlay(MUS.want || 'chill'); } else musStop();
  }
  $('musBtn').addEventListener('click', musToggle);
  ['musBtn', 'musBtn2'].forEach(function (id) { var b = $(id); if (b) b.setAttribute('aria-pressed', String(MUS.on)); });

