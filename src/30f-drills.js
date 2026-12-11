  /* ---- Playable drills (docs/career-extras.md, stage 5; Eli's pick 8C with "bigger bonuses", Q5) ----
     Once a week, on a training week, the player can play a short drill for one skill she has hours of in the days still to
     come. Five reps of a timing bar (tap when the marker is in the green; the green is wider for a better skill and the
     marker speeds up each rep). Perfect counts 1, Good DR.good, Miss 0. The drill raises that skill's training gains for the
     rest of the week by up to DR.max (x1.5 for five perfect reps). This is the one place the player's own play makes Lily
     better (Q5, Eli 2026-12-11); the cap keeps one session from outweighing her real hours: it touches one skill, only
     the days still to come, once a week, and a poor drill never costs anything.
     The drill is pure screen play: it draws no career dice (the green's place uses the page's Math.random, not rnd), so a
     career that never plays a drill is the same career. Saved: c.dr = { w: absolute week, k: skill, m: multiplier, l: reps }. */
  var DR = { reps: 5, good: 0.5, max: 0.5, perfect: 0.35 };
  var cmDrill = null, drillRAF = 0;
  var CM_DRILLN = { serve: 'Serve toss timing', pass: 'Platform angle', set: 'Hand-set release', hit: 'Approach timing', block: 'Block jump timing', def: 'Read and dig', mental: 'Breathing under pressure' };
  // the hours of each skill on the days of this week still to come
  function cmDrillLeft(c) {
    var D = cmDayPlan(c), W = c.wd && c.wd.w === cmAbsW(c) ? c.wd : null, o = {}, d;
    for (d = 0; d < 7; d++) if (!(W && W.m & (1 << d))) D[d].a.forEach(function (y) { if (CM_DRILLN[y[0]]) o[y[0]] = (o[y[0]] || 0) + y[1]; });
    return o;
  }
  function cmDrillDone(c) { return !!(c.dr && c.dr.w === cmAbsW(c)); }
  // a week the daily rules will train (cmDayRules' own conditions), begun after daily gains, with hours of a drill skill left
  function cmDrillCan(c) {
    if (!c || c.retired || c.inj || c.ev || cmEvWaits(c) || !c.tr || trLoad(c.tr) <= 0 || cmDrillDone(c)) return false;
    if (c.wd && c.wd.w === cmAbsW(c) && c.wd.m && !c.wd.x) return false;
    var L = cmDrillLeft(c); return Object.keys(L).some(function (k) { return L[k] > 0; });
  }
  // today's training XP for the drilled skill (cmDayGain, src/30)
  function cmDrillX(c, x) { if (cmDrillDone(c) && x[c.dr.k]) x[c.dr.k] *= clamp(c.dr.m, 1, 1 + DR.max); }
  function cmDrillMul(log) { var p = 0; log.forEach(function (s) { p += s === 'Perfect' ? 1 : s === 'Good' ? DR.good : 0; }); return 1 + DR.max * clamp(p / DR.reps, 0, 1); }
  // the drill's result: the rest of the week's gains for that skill
  function cmDrillEnd(c, k, log) {
    var m = cmDrillMul(log);
    c.dr = { w: cmAbsW(c), k: k, m: Math.round(m * 100) / 100, l: log.slice() };
    cmNews('Drill (' + CM_DRILLN[k] + '): ' + log.join(', ') + '. ' + SKL[k] + ' training ' + (m > 1 ? 'x' + c.dr.m.toFixed(2) + ' for the rest of the week.' : 'unchanged this week.'));
  }
  function cmDrillZone() { cmDrill.zc = cmDrill.zw / 2 + 4 + Math.random() * (92 - cmDrill.zw); }   // screen only, not the career's dice
  function cmDrillStart(k) {
    var c = CM; if (!cmDrillCan(c) || !CM_DRILLN[k] || !(cmDrillLeft(c)[k] > 0)) return;
    cmDrill = { f: k, zw: clamp(14 + c.s[k] * 0.18, 14, 32), zc: 50, rep: 0, log: [], t0: performance.now(), sp: 1 }; cmDrillZone();
  }
  function drillPos(t) { var per = 1500 / cmDrill.sp, ph = (((t - cmDrill.t0) % per) + per) % per / per; return (ph < 0.5 ? ph * 2 : 2 - ph * 2) * 100; }
  function drillLoop() { cancelAnimationFrame(drillRAF); var mk = $('drillMk'); if (!cmDrill || !mk) return; mk.style.left = drillPos(performance.now()) + '%'; drillRAF = requestAnimationFrame(drillLoop); }
  function cmDrillScore(x) { var d = cmDrill, off = Math.abs(x - d.zc), half = d.zw / 2; return off <= half * DR.perfect ? 'Perfect' : off <= half ? 'Good' : 'Miss'; }
  function cmDrillTap() {
    var d = cmDrill; if (!d) return;
    var s = cmDrillScore(drillPos(performance.now()));
    sfx(s === 'Miss' ? 'tap' : 'blip', s === 'Perfect' ? 1.2 : 0.8);
    d.log.push(s); d.rep++; d.sp += 0.18; cmDrillZone(); d.t0 = performance.now() - Math.random() * 700;
    if (d.rep >= DR.reps) { cmDrill = null; cancelAnimationFrame(drillRAF); cmDrillEnd(CM, d.f, d.log); cmAch(); save(); }
    renderCM(); drillLoop();
  }
  function cmDrillStop() { cmDrill = null; cancelAnimationFrame(drillRAF); }
  var DR_TIP = 'A short drill for one skill she trains this week. Tap when the marker is in the green; the middle is perfect. The green is wider for a better skill. Played well, it raises that skill\'s training for the rest of the week, up to x' + (1 + DR.max).toFixed(1) + '. Once a week; a poor drill costs nothing.';
  // the Home card: pick a skill, the drill itself, or this week's result
  function cmDrillHtml(c) {
    var d = cmDrill;
    if (d) return '<div class="xcard drill"><div class="xtop"><span class="px">' + icon('train', 11) + ' ' + esc(CM_DRILLN[d.f].toUpperCase()) + '</span><span class="mini">Rep <b>' + (d.rep + 1) + '</b> of ' + DR.reps + '</span></div>' +
      '<div class="dbar"><span class="dz" style="left:' + (d.zc - d.zw / 2) + '%;width:' + d.zw + '%"></span><span class="dzp" style="left:' + (d.zc - d.zw * DR.perfect / 2) + '%;width:' + (d.zw * DR.perfect) + '%"></span><i id="drillMk"></i></div>' +
      '<div class="xpips dlog">' + d.log.map(function (s) { return '<i class="' + s.toLowerCase() + '" title="' + s + '"></i>'; }).join('') + '</div>' +
      '<div class="row2"><button type="button" class="btn big gobtn" data-act="dtap">TAP!</button><button type="button" class="btn big ghost" data-act="dskip">Stop</button></div></div>';
    if (cmDrillDone(c)) return '<div class="xcard done"><div class="xtop"><span class="px">' + icon('train', 11) + ' DRILL</span><b class="px">' + (c.dr.m > 1 ? 'x' + c.dr.m.toFixed(2) : 'x1.00') + '</b></div>' +
      '<span class="mini">' + esc(CM_DRILLN[c.dr.k]) + ': ' + esc((c.dr.l || []).join(', ')) + '. ' + SKL[c.dr.k] + ' training for the rest of the week.</span></div>';
    if (!cmDrillCan(c)) return '';
    var L = cmDrillLeft(c), ks = Object.keys(CM_DRILLN).filter(function (k) { return L[k] > 0; });
    ks.sort(function (a, b) { return L[b] - L[a]; });
    return '<div class="xcard"><div class="xtop"><span class="px">' + icon('train', 11) + ' DRILL</span>' + infoChip('Drills', DR_TIP) + '</div>' +
      '<div class="dpick">' + ks.map(function (k) { return '<button type="button" class="btn ghost" data-act="drill" data-k="' + k + '">' + SKL[k] + ' <span class="mini">' + (Math.round(L[k] * 2) / 2) + ' h</span></button>'; }).join('') + '</div></div>';
  }
  // computer: Space or Enter taps while a drill is on screen (before the clock's own Space, src/34a)
  document.addEventListener('keydown', function (e) {
    if (!cmDrill || !$('drillMk') || e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return;
    e.preventDefault(); e.stopImmediatePropagation(); cmDrillTap();
  });
