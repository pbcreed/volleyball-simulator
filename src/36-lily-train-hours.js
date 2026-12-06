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
    var o = w === 'cm' ? C.cm : C.ec, t = (o && o.tr) || {};
    TRK.forEach(function (k) {
      var el = $('hb-' + w + '-' + k); if (!el) return; var v = t[k] || 0, on = Math.round(v * 2), cs = el.querySelectorAll('i'), n = cs.length;
      for (var i = 0; i < n; i++) cs[i].classList.toggle('on', i < on);
      el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', hTxt(v));
      el.previousElementSibling.setAttribute('aria-disabled', String(on <= 0)); el.nextElementSibling.setAttribute('aria-disabled', String(on >= n));
    });
  }
  function hbSet(w, k, v) {
    var o = w === 'cm' ? C.cm : C.ec; if (!o || (w === 'cm' && cmBusy)) return;
    var mx = trMax(w === 'cm' ? trBudgetCM(o) : ecBudget(o)); v = clamp(Math.round((+v || 0) * 2) / 2, 0, mx);
    if (o.tr && (o.tr[k] || 0) === v) return;
    trSet(w, k, v); trLive(w); save();
  }
  function hbCur(hb) { var o = hb.dataset.hbw === 'cm' ? C.cm : C.ec; return o && o.tr ? o.tr[hb.dataset.hbk] || 0 : 0; }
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
    var o = w === 'cm' ? C.cm : C.ec; if (!o || !o.tr || kind === 'real') return false;
    var B = w === 'cm' ? trBudgetCM(o) : ecBudget(o), weak = w === 'cm' ? cmRoleWeak(o) : SK.slice().sort(function (a, b) { return o.s[a] - o.s[b]; })[0], P = trPreset(kind, B, weak);
    return TRK.every(function (k) { return (P[k] || 0) === (o.tr[k] || 0); });
  }
  function subTabs(list, cur, at) { return '<div class="subtabs" role="tablist">' + list.map(function (s) { return '<button type="button" role="tab" class="stab' + (cur === s[0] ? ' on' : '') + '" aria-selected="' + (cur === s[0]) + '" ' + at + '="sub" data-v="' + s[0] + '">' + s[1] + (s[2] ? '<i class="sdot" aria-label="needs attention"></i>' : '') + '</button>'; }).join('') + '</div>'; }
  function scrHead(title, tabs) { return '<div class="scrhd"><h1 class="scrT">' + title + '</h1>' + (tabs || '') + '</div>'; }
  function cmTrainScreen() {
    var c = CM; cmBodyFix(c); var rest = trLoad(c.tr || {}) <= 0, PF = cmPracNow(), S = cmShopCfg(c);
    var subs = [['hours', 'Hours'], ['body', 'Body'], ['abil', 'Abilities', !c.proj && abReady(c).length > 0], ['spec', 'Specialization', cmSpecDue(c)], ['prac', 'Practice', !PF && !c.inj && !rest], ['shop', S.key === 'bud' ? 'Club shop' : S.key === 'nil' ? 'NIL' : 'Shop']];
    if (!subs.some(function (s) { return s[0] === cmSubV; })) cmSubV = 'hours';
    var sub = cmSubV, body;
    if (sub === 'body') body = '<section class="panel"><div class="ptitle">Body' + infoChip('Body', 'Height and [[reach]] come from growth; [[vert|vertical]], [[str|strength]], [[spd|sand speed]] and [[cond|conditioning]] come from the hours. Each tile compares her with a typical player at her level.') + '</div>' + cmBodyHtml(c) + '<div class="row">' + unitsBtn() + '</div></section><section class="panel">' + dsubHtml(c, 'data-act') + '</section>';
    else if (sub === 'abil') body = abPanelHtml(c, 'Lily', 'data-act');
    else if (sub === 'spec') body = specPanelHtml(c);
    else if (sub === 'prac') { var SS = CM_SESS[c.plan.focus] || CM_SESS.balanced; body = c.inj || rest ? '<section class="panel"><div class="mini">No practice this week (' + (c.inj ? 'injured' : 'rest week') + ').</div></section>' : PF ? cmPracDoneHtml() : '<section class="panel sess"><div class="ptitle">' + cmMon(c.week) + ' practice · ' + SS[0].charAt(0) + SS[0].slice(1).toLowerCase() + '</div><div class="mini">' + SS[1] + '</div>' + cmGradeHtml(SS[2]) + '<button type="button" class="btn big wide" data-act="practice">' + icon('ball', 14) + ' Watch practice</button></section>'; }
    else if (sub === 'shop') body = cmShopHtml();
    else body = stripHtml('cm', c.tr, 'Lily', '<span class="bchip coachN" tabindex="0"' + tipA('Coach', cmCoachTip(c)) + '>Coach\'s note</span>') + trPanelHtml('cm');
    return cmAlertHtml('train') + scrHead('Training', subTabs(subs, sub, 'data-act')) + body;
  }
  function cmInboxScreen() { var h = '<section class="panel inboxp">' + inboxHtml(CM, bubble, 'cm') + '</section>'; inboxSeen(CM); return h; }

  /* ---- hours panel: a table on the computer, compact rows on the phone ---- */
  function trSumHtml(D) {
    var R = D.R, B = R.B, o = D.T.o, eA = clamp(o.energy + R.dE, 0, 100), rk = R.risk * 100, w = o === C.cm ? 'cm' : 'ec', PF = w === 'cm' ? cmPracNow() : null;
    return '<div class="trm"><b class="tt" tabindex="0"' + tipA('Hours this week', (Math.round(R.L * 2) / 2) + ' of ' + B + ' hours. See [[budget|hours budget]].' + (R.over > 0 ? '\nOver by ' + (Math.round(R.over * 2) / 2) + ' h: [[energy]] drains faster and [[injury]] risk climbs steeply.' + (w === 'ec' ? ' For Bare the extra hours also come out of family and work.' : '') : '')) + '>' + (Math.round(R.L * 2) / 2) + ' / ' + B + ' h</b><span class="trbar' + (R.over > 0 ? ' over' : '') + '"><i style="width:' + clamp(R.L / (B * 1.6) * 100, 0, 100) + '%"></i><s style="left:' + (100 / 1.6) + '%"></s></span></div>' +
      '<div class="echips"><span class="echip" tabindex="0"' + tipA('Energy ' + Math.round(o.energy) + ' → ' + Math.round(eA), energyTip(o, D.T.t, D.T.ctx, R)) + '>Energy ' + Math.round(o.energy) + ' → ' + Math.round(eA) + '</span><span class="echip ' + (rk >= 3 ? 'bad' : rk >= 1.5 ? 'warn' : 'dark') + '" tabindex="0"' + tipA('Injury risk this week', riskTip(o, D.T.t, D.T.ctx, R)) + '>Injury risk ' + (rk < 0.95 ? rk.toFixed(1) : Math.round(rk)) + '%</span>' +
      (PF ? '<span class="echip ok" tabindex="0"' + tipA('Practice grade ' + PF.g, CM_FORMT[PF.g] + ' It counts for every training week this month. See [[practice|practice grade]].') + '>Practice ' + PF.g + ' · ' + (PF.mult >= 1 ? '+' : '') + Math.round((PF.mult - 1) * 100) + '% XP</span>' : '') +
      (R.over > 0 ? '<span class="echip bad">+' + (Math.round(R.over * 2) / 2) + ' h over</span>' : '') + '</div>';
  }
  function trNow(o, k) {
    var b = o.bd || {};
    if (SK.indexOf(k) >= 0) return { v: o.s[k], cap: o.cap[k], nx: Math.max(0, Math.round(cmNeed(o.s[k]) - (o.xp[k] || 0))), pr: clamp((o.xp[k] || 0) / cmNeed(o.s[k]) * 100, 0, 100) };
    if (k === 'str') return { t: b.str != null ? Math.round(b.str) : '-' }; if (k === 'plyo') return { t: b.vj != null ? fLen(b.vj, true) : '-' };
    if (k === 'cond') return { t: b.cond != null ? Math.round(b.cond) : '-' }; if (k === 'sand') return { t: b.spd != null ? Math.round(b.spd) : '-' };
    return { t: 'Energy ' + Math.round(o.energy) };
  }
  function trPanelHtml(w) {
    var D = trRowsData(w), T = D.T, o = T.o, t = T.t, B = T.ctx.B, mx = trMax(B), ro = !!T.real, ph = LAY() === 'phone', he = w === 'ec';
    var at = w === 'cm' ? 'data-act' : 'data-ec', weak = w === 'cm' ? cmRoleWeak(o) : SK.slice().sort(function (a, b) { return o.s[a] - o.s[b]; })[0];
    var tipOf = function (k, nm) { var base = SKD[k] ? SKD[k].replace(/\bher\b/g, he ? 'his' : 'her').replace(/\bshe\b/g, he ? 'he' : 'she') : TRD[k]; return base + (SK.indexOf(k) >= 0 ? '\n\nNow ' + o.s[k] + ', [[ceiling]] ' + o.cap[k] + '. The first hours in a skill each week count most. See [[xp|XP]].' : ''); };
    var slider = function (k, nm) { return '<input type="range" min="0" max="' + mx + '" step="0.5" value="' + (t[k] || 0) + '" data-tr="' + k + '" data-trw="' + w + '" id="tr-' + w + '-' + k + '" aria-label="' + nm + ' hours"' + (ro ? ' disabled' : '') + '>'; };
    var rows = function (list) {
      return list.map(function (k) {
        var nm = SKL[k] || TRL[k], N = trNow(o, k), isS = N.v != null;
        var rate = isS ? '<span class="rcap"><b>' + N.v + '</b><span class="cbar2" tabindex="0"' + tipA(nm + ' ' + N.v, 'Ceiling ' + N.cap + ' (the red tick). ' + N.nx + ' [[xp|XP]] to the next point.') + '><i style="width:' + N.v + '%"></i><s style="left:' + N.cap + '%"></s></span></span>' : '<span class="rnow">' + N.t + '</span>';
        if (w === 'cm') {
          var hb = hbHtml(w, k, nm, t[k] || 0, mx, TRB.indexOf(k) >= 0);
          if (ph) return '<div class="trrow3"><span class="trn tt" tabindex="0"' + tipA(nm, tipOf(k, nm)) + '>' + nm + '</span>' + rate + '<b id="trh-' + w + '-' + k + '">' + (t[k] || 0) + ' h</b><span class="trg" id="trg-' + w + '-' + k + '">' + trGainHtml(w, k, D.g[k], o, t) + '</span>' + hb + '</div>';
          return '<tr><th scope="row"><span class="tt" tabindex="0"' + tipA(nm, tipOf(k, nm)) + '>' + nm + '</span></th><td class="thb">' + hb + '</td><td class="thr"><b id="trh-' + w + '-' + k + '">' + (t[k] || 0) + ' h</b></td><td class="trg" id="trg-' + w + '-' + k + '">' + trGainHtml(w, k, D.g[k], o, t) + '</td><td>' + rate + '</td><td class="tnx">' + (isS ? N.nx + ' XP' : '') + '</td></tr>';
        }
        if (ph) return '<div class="trrow2"><span class="trn tt" tabindex="0"' + tipA(nm, tipOf(k, nm)) + '>' + nm + (isS ? ' <small>' + N.v + '</small>' : '') + '</span>' + slider(k, nm) + '<b id="trh-' + w + '-' + k + '">' + (t[k] || 0) + ' h</b><span class="trg" id="trg-' + w + '-' + k + '">' + trGainTxt(k, D.g[k]) + '</span></div>';
        return '<tr><th scope="row"><span class="tt" tabindex="0"' + tipA(nm, tipOf(k, nm)) + '>' + nm + '</span></th><td class="tsl">' + slider(k, nm) + '</td><td class="thr"><b id="trh-' + w + '-' + k + '">' + (t[k] || 0) + ' h</b></td><td class="trg" id="trg-' + w + '-' + k + '">' + trGainTxt(k, D.g[k]) + '</td><td>' + rate + '</td><td class="tnx">' + (isS ? N.nx + ' XP' : '') + '</td></tr>';
      }).join('');
    };
    var pre = [['bal', 'Balanced', 'Skills first, steady body work.'], ['skill', 'Skill focus', 'Most hours on ' + SKL[weak] + ', the weakest skill that matters for the role.'], ['athl', 'Athletic', 'Strength, jump and sand speed get the big share.'], ['taper', 'Taper', 'Light week, legs fresh for an event: no lifting or plyos.'], ['rest', 'Rest', 'Recovery only.']];
    if (he && REAL && realAvgHours()) pre.push(['real', 'My real week', 'The average of your last four logged weeks from the Quest Log.']);
    var realC = ro ? '<div class="realc"><b>Real week</b> · uses what you logged: ' + (Math.round(trLoad(t) * 2) / 2) + ' h (' + Object.keys(T.real.n).filter(function (k) { return REAL_MAP[k]; }).map(function (k) { return T.real.n[k] + ' ' + ({ full: 'full-body', court: 'court', mob: 'stretch', vert: 'vertical', rope: 'rope', sleep: 'sleep' })[k]; }).join(', ') + ')' + infoChip('Real week', 'From your Quest Log, synced on request. See [[realweek|real week]]. How logs turn into hours:\n' + Object.keys(REAL_ML).map(function (k) { return '· ' + REAL_ML[k]; }).join('\n')) + '<button type="button" class="btn ghost" ' + at + '="realoff">Use the sliders instead</button></div>' : (he && C.ec.realOn === false && realWeek(o.year, o.week) ? '<div class="realc">Real data exists for this week. <button type="button" class="btn ghost" ' + at + '="realon">Use my real week</button></div>' : '');
    var table = ph ? '<div class="trlist"><div class="trlh"><span>Skills</span><span>Hours · this week</span></div>' + rows(TRS) + '<div class="trlh"><span>Body</span><span></span></div>' + rows(TRB) + '</div>'
      : '<div class="trtw"><table class="trt' + (w === 'cm' ? ' hbt' : '') + '"><thead><tr><th scope="col">Skills</th><th scope="col">' + (w === 'cm' ? 'Half-hours' : 'Hours') + '</th><th scope="col"></th><th scope="col">This week</th><th scope="col">Rating · ceiling</th><th scope="col">To next point</th></tr></thead><tbody>' + rows(TRS) + '</tbody><thead><tr><th scope="col">Body</th><th></th><th></th><th scope="col">This week</th><th scope="col">Now</th><th></th></tr></thead><tbody>' + rows(TRB) + '</tbody></table></div>';
    return '<section class="panel trp" id="trp-' + w + '"><div class="ptitle">Weekly hours' + infoChip('Weekly hours', (w === 'cm' ? trStageTxt(o) + '. ' : 'Bare\'s volleyball time depends on the week plan (more in summer). ') + 'Split the hours however you like; the split carries over week to week. Spreading hours usually beats piling them on. See [[budget|hours budget]] and [[xp|XP]].') + (ro ? '' : '<div class="trpre">' + pre.map(function (p) { return '<button type="button" class="btn ghost" ' + at + '="trp" data-v="' + p[0] + '"' + (w === 'cm' ? ' aria-pressed="' + trPresetOn(w, p[0]) + '"' : '') + tipA(p[1], p[2]) + '>' + p[1] + '</button>'; }).join('') + '</div>') + '</div>' + realC +
      '<div id="trs-' + w + '">' + trSumHtml(D) + '</div>' + table +
      (w === 'cm' ? '<div class="trfoot"><label class="mochk"><input type="checkbox" data-cm="taper"' + (o.trTaper ? ' checked' : '') + '> Taper the week before an event' + infoChip('Auto-taper', 'The week before an event: no lifting or plyos and 40% fewer skill hours. Heavy leg work right before a tournament lowers that week\'s [[vert|vertical]].') + '</label><button type="button" class="btn ghost" data-act="week">' + (o.inj ? 'Rest 1 week' : 'Train 1 week only') + '</button></div>' : '') + '</section>';
  }

  // each panel renders on its own: one bad saved value can't stop the rest of the game (menu, buttons) from starting
  function renderAll() { [bareShow, applyScene, simPriRender, renderEliATK, renderEliSR, renderCard, renderMates, renderOpps, renderRoster, renderEliLook, renderFans, renderCareer, renderTour, renderCM].forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error('render failed:', f.name, e); } }); }
  renderAll();
  // theme: Auto follows the app/device; Dark and Light force it
  var hostTheme = document.documentElement.getAttribute('data-theme'), theme = 'auto';
  try { theme = localStorage.getItem('eli-career-theme') || 'auto'; } catch (e) {}
  var uiStyle = 'clean'; try { uiStyle = localStorage.getItem('eli-style') === 'classic' ? 'classic' : 'clean'; } catch (e) {}
  function applyStyle() { if (uiStyle === 'clean') document.documentElement.setAttribute('data-style', 'clean'); else document.documentElement.removeAttribute('data-style'); }
  applyStyle();
  function applyTheme() {
    if (theme === 'auto') { if (hostTheme) document.documentElement.setAttribute('data-theme', hostTheme); else document.documentElement.removeAttribute('data-theme'); }
    else document.documentElement.setAttribute('data-theme', theme);
    $('themeBtn').textContent = '\u25d0 ' + ({ auto: 'Auto', dark: 'Dark', light: 'Light' })[theme]; $('themeBtn').setAttribute('aria-label', 'Theme: ' + theme);
  }
  $('themeBtn').addEventListener('click', function () { theme = theme === 'auto' ? 'dark' : theme === 'dark' ? 'light' : 'auto'; try { localStorage.setItem('eli-career-theme', theme); } catch (e) {} applyTheme(); });
  applyTheme();
  var tab = 'sim'; try { tab = localStorage.getItem('eli-career-tab') || 'sim'; } catch (e) {}
  // Bare's Rec Career is hidden and frozen (Eli, Dec 6) until it's rebuilt on Lily's finished systems:
  // it shows only for a save that already has a Bare career, which keeps playing as before. Don't build on ec* code.
  function bareOn() { return !!C.ec; }
  function bareShow() {
    var on = bareOn(), b = document.querySelector('.mmList [data-mm="ec"]');
    if (b) b.hidden = !on; $('tabEC').hidden = !on; $('mmChip').hidden = !on;
  }
  function setTab(t) {
    if (t === 'idle') t = 'cm';   // Idle Tour is retired from the menu; its saved data stays put
    if (t === 'ec' && !bareOn()) t = 'cm';
    bareShow();
    tab = t; $('mainWrap').dataset.tab = t;
    var ml = $('modeLbl'); if (ml) ml.textContent = ({ cm: "Lily's Career", ec: 'Rec Career', sim: 'Simulator', idle: 'Idle Tour' })[t] || '';
    if (!play || play.done) musPlay('chill');
    $('tabSim').setAttribute('aria-pressed', String(t === 'sim')); $('tabCM').setAttribute('aria-pressed', String(t === 'cm')); $('tabEC').setAttribute('aria-pressed', String(t === 'ec'));
    try { localStorage.setItem('eli-career-tab', t); } catch (e) {}
    if (t === 'cm') renderCM();
    if (t === 'ec') renderEC();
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

