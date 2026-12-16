  /* ---------- career ---------- */
  var FMT = { 2: 'Doubles', 4: "Coed 4's", 6: "Indoor 6's" };
  function renderCareer() {
    var ms = C.matches;
    $('fmtRec').innerHTML = [2, 4, 6].map(function (f) {
      var a = ms.filter(function (m) { return m.fmt === f; }), w = a.filter(function (m) { return m.res === 'W'; }).length;
      return '<span class="chip num">' + FMT[f] + ' ' + w + '-' + (a.length - w) + '</span>';
    }).join('');
    var th = C.tourHist || [], RANKF = ['Champion', 'Runner-up', 'Semifinalist', 'Out in pool'];
    if (th.length) { var bestF = RANKF.filter(function (r) { return th.some(function (t) { return t.finish === r; }); })[0] || '-'; $('fmtRec').insertAdjacentHTML('beforeend', '<span class="chip">Tournaments ' + th.length + ' · best: ' + esc(bestF) + '</span>'); }
    var wins = ms.filter(function (m) { return m.res === 'W'; });
    var best = wins.reduce(function (b, m) { return Math.max(b, m.oppTV); }, 0);
    var kills = ms.reduce(function (s, m) { return s + (m.line && m.line.kills || 0); }, 0);
    var B = [
      ['First win', 'Win any match', wins.length >= 1],
      ['League regular', 'Play 10 matches', ms.length >= 10],
      ['Giant killer', 'Beat a 6.0+ team', best >= 6],
      ['A-level win', 'Beat a 7.0+ team', best >= 7],
      ['Open upset', 'Beat an 8.5+ team', best >= 8.5],
      ['Tournament run', 'Win 3 tournament matches', ms.filter(function (m) { return m.ev === 'Tournament' && m.res === 'W'; }).length >= 3],
      ['Bracket run', 'Reach a tournament final', th.some(function (t) { return t.finish === 'Champion' || t.finish === 'Runner-up'; })],
      ['Champion', 'Win a tournament', th.some(function (t) { return t.finish === 'Champion'; })],
      ['Finisher', '50 career kills', kills >= 50],
      ['Ten wins', 'Win 10 matches', wins.length >= 10]
    ];
    $('badges').innerHTML = B.map(function (b) { return '<div class="badge' + (b[2] ? ' on' : '') + '"><b>' + b[0] + '</b>' + b[1] + (b[2] ? ' (unlocked)' : '') + '</div>'; }).join('');
    $('hist').innerHTML = ms.length ? ms.slice(-8).reverse().map(function (m) {
      return '<div class="hrow"><span class="wl ' + m.res + '">' + m.res + '</span><span>' + esc(FMT[m.fmt] || '') + ' ' + esc(m.ev) + (m.stage ? ' ' + ({ pool1: 'pool', pool2: 'pool', semi: 'semi', final: 'final' })[m.stage] : '') + ' vs ' + esc(m.opp || 'TV ' + m.oppTV) + ' (' + m.oppTV + ')' +
        '<span class="mini"> · with ' + esc((m.mates || []).join(', ')) + '</span></span><span class="num mini">' + (m.sets || []).map(function (s) { return s[0] + '-' + s[1]; }).join(', ') + '</span></div>';
    }).join('') : '<div class="mini">No saved matches yet. Play one above and tap "Save to career."</div>';
  }

  /* ---------- scene / visuals settings ---------- */
  // SCN_OPTS and scene() are in src/12: the match engine reads the time-of-day setting
  var SCN_L = { chars: 'Characters', sky: 'Time of day', sand: 'Sand', lines: 'Court lines', tape: 'Net tape', ball: 'Ball', crowd: 'Crowd', palms: 'Palm trees', clouds: 'Clouds', hype: 'Hype' };
  var SKYC = { day: '#CFE3EE', sunset: '#E9A27A', night: '#1D2A5A' }, SANDC = { golden: '#E7C27D', white: '#F1E6CC', pink: '#EBC3B0', dark: '#B58F5A', 'red clay': '#C98B5E' };
  var LINEC = { blue: '#1F8FC4', red: '#D8463B', yellow: '#F2D24B', white: '#F7F3E8', black: '#1E1B22' }, TAPEC = { black: '#1E1B22', red: '#D8463B', blue: '#1F5FC4', gold: '#E2A93B' };
  var CROWD = { empty: 1.01, light: 0.65, normal: 0.35, packed: 0.04 }, CROWD_NOW = null;
  var CM_CROWD = { local: 0.82, regional: 0.62, nationals: 0.4, dual: 0.55, conference: 0.45, ncaa: 0.2, open: 0.35, pro: 0.18, finals: 0.06, olympics: 0.02, futures: 0.3, challenge: 0.2, elite: 0.1, worlds: 0.04 };
  var ELI_BALL = { a: '#FBF236', b: '#000000', c: '#AC3232' }, ELI_BALL_PX = ['aabb', 'caab', 'baac', 'bbaa'];
  function ballPal() {
    var b = scene().ball;
    return b === 'yellow & blue' ? { m: '#F2D24B', a: '#1F5FC4', b: '#F7F3E8' } : b === 'red white & blue' ? { m: '#F7F3E8', a: '#D8463B', b: '#1F5FC4' } : b === 'pink' ? { m: '#F7F3E8', a: '#E58FB0', b: '#C2649A' } :
      b === 'neon' ? { m: '#C8F25B', a: '#1E1B22', b: '#F7F3E8' } : b === 'all white' ? { m: '#F7F3E8', a: '#DDD6C4', b: '#C9C1AD' } : { m: tok('--ball'), a: tok('--sand'), b: tok('--up') };
  }
  function applyScene() { var s = scene(), r = document.documentElement.style; tokReset(); if (SANDC[s.sand]) r.setProperty('--floor', SANDC[s.sand]); else r.removeProperty('--floor'); }
  function drawVisPrev() { if ($('visPanel').hidden || !arena) return; drawScene(); var g = $('visPrev').getContext('2d'); g.clearRect(0, 0, 640, 320); g.drawImage(cv, 0, 0); }
  function renderVis() {
    var s = scene();
    $('visGrid').innerHTML = Object.keys(SCN_OPTS).map(function (k) { return '<label class="field"><span class="label"' + (k === 'hype' ? tipA('Hype', 'Pro: matches look as they always have. Legend: sports-anime looks for the big plays (slow motion, impact frames, cut-ins, set point drama). Looks only: the same match, the same result.') : '') + '>' + SCN_L[k] + '</span><select data-scn="' + k + '">' + SCN_OPTS[k].map(function (o) { return '<option value="' + o + '"' + (o === s[k] ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></label>'; }).join('');
    drawVisPrev();
  }
  $('visGrid').addEventListener('change', function (e) { var k = e.target.dataset.scn; if (!k) return; C.scene = C.scene || {}; C.scene[k] = e.target.value; applyScene(); save(); drawVisPrev(); });
  function setVis(open) { $('visPanel').hidden = !open; $('visBtn').setAttribute('aria-pressed', String(open)); if (open) renderVis(); }
  $('visBtn').addEventListener('click', function () { setVis($('visPanel').hidden); });
  $('visClose').addEventListener('click', function () { setVis(false); });

  /* ---------- Lily's career mode ---------- */
  var CM_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var CM_BDAY = 15, CM_Y0 = 2038;
  var CM_R4 = ['Pool 1', 'Pool 2', 'Semifinal', 'Final'], CM_R5 = ['Pool 1', 'Pool 2', 'Quarterfinal', 'Semifinal', 'Final'];
  // ---- tournament formats: pool play, double elimination (contenders bracket), King/Queen of the Beach, capped sets
  var EV_FMT = {
    pool: { l: 'Pool play', d: function (n) { return 'Pool play (2 matches to 21), then ' + (n === 5 ? 'quarters, semis and final' : 'semis and final') + '. Win a pool match to advance.'; } },
    double: { l: 'Double elimination', d: function () { return 'Double elimination. Early rounds are one set to 21, semis and final 2 of 3. Lose once and you drop to the contenders bracket; lose twice and you are out.'; } },
    kotb: { l: 'King/Queen of the Beach', d: function () { return 'King/Queen of the Beach: 3 games to 21, a new random partner every game. Most wins takes it.'; } },
    cap: { l: 'Capped sets', d: function (n) { return 'Pool play, then ' + (n === 5 ? 'quarters, semis and final' : 'semis and final') + ' on a tight clock: sets are capped at 23 (17 in a third set), so the next point wins at 22-22.'; } },
    tour: { l: 'Tour draw', d: function (n, E) { return cmTourFmt(E); } }
  };
  var FINL = { champ: 'Champion', final: 'Runner-up', semi: 'Semifinalist', qf: 'Quarterfinalist', pool: 'Out in pool', early: 'Out early', kob2: 'Runner-up', kob3: '3rd place', kob4: '4th place',
    third: '3rd place', fourth: '4th place', r9: '9th place', r13: '13th place', r17: '17th place', r19: '19th place', r21: '21st place', r25: '25th place', r33: '33rd place' };
  function evRounds(fmt, n) { return fmt === 'kotb' ? ['KOB 1', 'KOB 2', 'KOB 3'] : fmt === 'double' ? (n === 5 ? ['Round 1', 'Round 2', 'Quarterfinal', 'Semifinal', 'Final'] : ['Round 1', 'Round 2', 'Semifinal', 'Final']) : n === 5 ? CM_R5 : CM_R4; }
  function evRd(E) { if (E.kind === 'dual' || E.kind === 'league') return 'Match'; var r = E.rounds[Math.min(E.ri, E.rounds.length - 1)]; return E.cont ? 'Contenders ' + r : r; }
  function evLen(E) {
    var f = E.fmt || 'pool', rd = evRd(E); if (E.kind === 'dual') return 'best3'; if (E.kind === 'league' || f === 'kotb') return 'one21';
    if (f === 'tour') return 'best3';   // every pro tour match is 2 of 3 sets
    if (f === 'double') return !E.cont && /^(Semifinal|Final)$/.test(rd) ? 'best3' : 'one21';
    var pool = rd.indexOf('Pool') === 0; return f === 'cap' ? (pool ? 'one21c' : 'cap3') : pool ? 'one21' : 'best3';
  }
  // moves the event on after a match; returns a finish key when the event is over for us
  function evAdvance(E, win) {
    var f = E.fmt || 'pool', rd = E.rounds[E.ri], last = E.ri >= E.rounds.length - 1;
    if (f === 'tour') return cmTourAdvance(E, win);
    if (f === 'kotb') { E.kw = (E.kw || 0) + (win ? 1 : 0); if (!last) { E.ri++; return null; } return ['kob4', 'kob3', 'kob2', 'champ'][E.kw]; }
    if (f === 'double') {
      var out = function () { return rd === 'Semifinal' ? 'semi' : rd === 'Quarterfinal' || (rd === 'Round 2' && E.rounds.length === 4) ? 'qf' : 'early'; };
      if (E.cont) { if (!win) return out(); E.cont = 0; E.ri++; return null; }
      if (win) { if (last) return 'champ'; E.ri++; return null; }
      if (last) return 'final';
      if (E.dl) return out();
      E.dl = 1; E.cont = 1; return null;
    }
    if (rd.indexOf('Pool') === 0) { if (win) E.pw = (E.pw || 0) + 1; else E.pl = (E.pl || 0) + 1; if (rd === 'Pool 1' || E.pw >= 1) { E.ri++; return null; } return 'pool'; }
    if (!win) return rd === 'Final' ? 'final' : rd === 'Semifinal' ? 'semi' : 'qf';
    if (last) return 'champ'; E.ri++; return null;
  }
  // what the next match decides (worked out on a copy, so nothing changes)
  var EV_BIG = { regional: 0.1, nationals: 0.2, conference: 0.1, ncaa: 0.2, finals: 0.2, olympics: 0.4, elite: 0.1, worlds: 0.3 };
  function evStakes(E) {
    if (E.kind === 'league') return { w: { next: 'a league win' }, l: { next: 'a league loss' }, elim: false, big: 0 };
    var a = JSON.parse(JSON.stringify(E)), b = JSON.parse(JSON.stringify(E)), rd = evRd(E);
    var fw = E.kind === 'dual' ? 'dualW' : evAdvance(a, true), fl = E.kind === 'dual' ? 'dualL' : evAdvance(b, false);
    var elim = !!fl && fl !== 'final' && E.kind !== 'dual' && (E.fmt || 'pool') !== 'kotb';
    var big = clamp((elim ? 0.35 : 0) + (/Final$/.test(rd) ? 0.5 : /Semifinal$/.test(rd) ? 0.25 : 0) + (E.fmt === 'kotb' && E.ri === E.rounds.length - 1 ? 0.25 : 0) + (EV_BIG[E.tier] || 0), 0, 1);
    return { w: fw ? { fin: fw } : { next: evRd(a) }, l: fl ? { fin: fl } : { next: evRd(b) }, elim: elim, big: big };
  }
  function stakesHtml(S, finTxt) {
    var kob = /^KOB/.test(S.w.next || S.l.next || ''), lose = S.l.fin ? finTxt(S.l.fin) : /^Contenders/.test(S.l.next) ? 'Drop to the ' + S.l.next : kob ? 'No win, next game ' + S.l.next : 'Still alive: ' + S.l.next;
    return '<div class="stakes"><div class="stk w"><span class="px">WIN</span><span>' + (S.w.fin ? finTxt(S.w.fin) : kob ? '+1 win, next game ' + S.w.next : 'On to ' + S.w.next) + '</span></div><div class="stk l"><span class="px">LOSE</span><span>' + lose + '</span></div>' +
      (S.big >= 0.45 ? '<div class="mini stkn">' + (S.elim ? 'Elimination match on a big stage. ' : 'Big stage. ') + 'Pressure magnifies Mental: strong heads play up, shaky ones tighten.</div>' : S.elim ? '<div class="mini stkn">Elimination match: lose and you are done.</div>' : '') + '</div>';
  }

  var CM_RB = { 'Pool 1': 0, 'Pool 2': 0.5, 'Round 1': 0, 'Round 2': 0.8, 'KOB 1': 0.5, 'KOB 2': 0.5, 'KOB 3': 0.5, Quarterfinal: 1.5, Semifinal: 2.5, Final: 4 };
  var CM_FIN = ['Champion', 'Runner-up', 'Semifinalist', '3rd place', 'Quarterfinalist', 'Won the dual', '4th place', '9th place', '13th place', '17th place', '19th place', '21st place', '25th place', '33rd place', 'Out early', 'Out in pool', 'Lost the dual', 'Skipped'];
  var CM_ARCH = {
    defender: { l: 'Defender', d: 'Reads hitters and digs everything.', plus: ['def', 'pass'] },
    blocker: { l: 'Blocker', d: 'Owns the net and swings hard.', plus: ['block', 'hit'] },
    allround: { l: 'All-around', d: 'Balanced, no weak spots.', plus: [] },
    setter: { l: 'Server and setter', d: 'Tough serves and clean hands.', plus: ['serve', 'set'] }
  };
  var CM_INT = {
    rest: { f: 0, o: 0, b: 0, cost: -18, risk: 0, d: 'Rest: no XP, recovers a lot of energy.' },
    light: { f: 10, o: 2, b: 4, cost: 6, risk: 0.002, d: 'Light: a little XP, energy keeps climbing.' },
    normal: { f: 18, o: 3, b: 6, cost: 18, risk: 0.008, d: 'Normal: steady XP, energy holds about even.' },
    hard: { f: 28, o: 4, b: 9, cost: 32, risk: 0.03, d: 'Hard: the most XP, drains energy, real injury risk (worse when tired).' }
  };
  var CM = null, cmBusy = false, cmResetArm = false;
  function cmDiv(a) { return wdDiv(a); }
  function cmMon(w) { return CM_MON[Math.min(11, Math.floor((w - 1) * 12 / 52))]; }
  function cmOvr(s) { return SK.reduce(function (a, k) { return a + s[k]; }, 0) / SK.length; }
  function cmRank() { var c = CM; return c.world && !c.retired ? cmMe(c).rk : cmRankF(c); }   // her place in the world's table (src/30b)
  function cmRankLbl() { var c = CM; return (c.stage === 'pro' ? 'World #' : c.stage === 'college' ? 'Collegiate #' : c.world && !c.retired ? cmDiv(cmAgeAtEvent(c)) + ' #' : cmDiv(c.age) + ' national #') + cmRank(); }
  function cmStageLbl() { var c = CM; return c.retired ? 'Retired' : c.stage === 'pro' ? 'Pro tour' : c.stage === 'college' ? c.school.n + ' · Year ' + Math.min(4, c.collegeYr + 1) : cmDiv(c.age) + ' club'; }
  function cmName() { return oneOf(CM_FIRST) + ' ' + oneOf(CM_LAST); }
  function cmOrd(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function cmNeed(v) { return 24 + 2.6 * v; }
  function cmAgeMult(a) { return a < 14 ? 1.35 : a < 16 ? 1.25 : a < 18 ? 1.15 : a < 22 ? 1 : a < 26 ? 0.85 : a < 30 ? 0.65 : a < 33 ? 0.45 : 0.3; }
  function cmBest(a, b) { if (!a) return b; var ia = CM_FIN.indexOf(a), ib = CM_FIN.indexOf(b); return ib >= 0 && ib < ia ? b : a; }
  // XP into skills: younger players grow faster, growth slows near her ceiling, better schools train faster
  function cmGain(x, mult, tgt) {
    // tgt (docs/coach-mode.md, Stage 1): another full player { s, xp, cap, age, sch? } grows by the same rule, at her own age
    var c = CM, T = tgt || c, ups = [], sch = tgt ? tgt.sch || 1 : c.stage === 'college' && c.school ? c.school.tb : 1, age = tgt && tgt.age != null ? tgt.age : c.age;
    SK.forEach(function (k) {
      if (!x[k] || x[k] <= 0) return;
      var capM = clamp((T.cap[k] - T.s[k]) / 18, 0.08, 1), before = T.s[k], add = x[k] * mult * cmAgeMult(age) * capM * sch * (tgt ? 1 : cmDiff(c, 'gro') * cmCoachX(c, k));
      T.xp[k] += add; if (!tgt && c._wk) c._wk.xp[k] = (c._wk.xp[k] || 0) + add; if (tgt && tgt.log) tgt.log[k] = (tgt.log[k] || 0) + add;
      while (T.xp[k] >= cmNeed(T.s[k]) && T.s[k] < 99) { T.xp[k] -= cmNeed(T.s[k]); T.s[k]++; }
      if (T.s[k] > before) ups.push(SKL[k] + ' ' + T.s[k]);
    });
    return ups;
  }
  // Challenge settings (career extras stage 1, Eli 2026-12-11): picked on the start screen, fixed for the career.
  // "Real" is today's game; a career keeps c.diff only when something isn't Real, so default careers and old saves are unchanged.
  var CM_DIFF = {
    inj: { off: ['Off', 0], few: ['Fewer', 0.5], real: ['Real', 1] },
    opp: { easy: ['Easier', -3], real: ['Real', 0], hard: ['Harder', 3] },
    gro: { slow: ['Slower', 0.75], real: ['Real', 1], fast: ['Faster', 1.33] }
  };
  var CM_DIFFL = { inj: 'Injuries', opp: 'Opponents', gro: 'Skill growth' };
  function cmDiff(c, k) { var T = CM_DIFF[k], d = c && c.diff && c.diff[k]; return (T[d] || T.real)[1]; }
  function cmDiffPick(P) { var d = {}, n = 0; Object.keys(CM_DIFF).forEach(function (k) { var v = P && P[k]; if (v && v !== 'real' && CM_DIFF[k][v]) { d[k] = v; n++; } }); return n ? d : null; }
  function cmDiffTxt(c) { return c && c.diff ? Object.keys(CM_DIFF).filter(function (k) { return c.diff[k]; }).map(function (k) { return CM_DIFFL[k] + ': ' + CM_DIFF[k][c.diff[k]][0].toLowerCase(); }).join(', ') : ''; }
  function cmNew(arch, P) {
    var s = {}, cap = {}, xp = {}; P = P || PAST;
    // no archetype at 12: just basics. Her aspiration only nudges XP; her past gives a small head start
    var ski = pastSki(P);
    SK.forEach(function (k) { s[k] = 11 + Math.floor(rnd() * 5) + (ski[k] || 0); cap[k] = 72 + Math.floor(rnd() * 12); xp[k] = 0; });
    var c = { v: 1, arch: CM_ARCH[arch] ? arch : 'allround', year: CM_Y0, week: CM_BDAY, age: 12, s: s, cap: cap, xp: xp, energy: 90, inj: 0, plan: { focus: 'balanced', int: 'normal' }, ps: cmPSDefault(),
      look: Object.assign({}, BASE_LOOK, { hair: 'ponytail', hc: 'brown', sk: 2, top: 'tank', shorts: 'black', head: 'visor', headc: 'gold' }, P.look || {}, { body: P.build || 'average' }),
      stage: 'youth', school: null, committed: null, recruited: false, collegeYr: 0, partner: null, pts: 0, money: 0,
      rec: { w: 0, l: 0 }, season: { w: 0, l: 0, titles: 0, best: '' }, seasons: [], titles: [], ach: {}, news: [], ev: null, evDone: {}, pending: null, retired: false,
      g: 'f', bd: cmBodyNew(P), past: { bg: P.bg, kid: P.kid }, spec: {}, specMode: 'auto', tr: trPreset('bal', 8), wo: [], woEv: 'taper', lk: 'youth' };
    var df = cmDiffPick(P); if (df) c.diff = df;
    if (P.pty && psType(P.pty)) c.pty = P.pty;   // her personality type, if it was chosen on the start screen (src/30a, Stage 5)
    c.rep = REP.start;   // reputation (src/30e): an unknown 12-year-old
    if (c.bd.adultH - c.bd.mpH >= 5) c.look.height = 'tall'; else if (c.bd.adultH - c.bd.mpH <= -5) c.look.height = 'short';
    return c;
  }
  var CM_PARCH = { defender: ['def', 'pass'], blocker: ['block', 'hit'], allround: [], setter: ['set', 'serve'] };
  // a skill sheet around a rating, shaped by playing type (one draw per skill)
  function cmGenSheet(base, arch) { var s = {}; SK.forEach(function (k) { s[k] = clamp(Math.round(base + rnd() * 6 - 3 + (CM_PARCH[arch].indexOf(k) >= 0 ? 6 : arch === 'allround' ? 1 : -2)), 5, 95); }); return s; }
  function cmGenPartner(base, archIn) {
    var arch = archIn || oneOf(Object.keys(CM_PARCH)), rp = function (k) { return LOOKS[k][Math.floor(rnd() * LOOKS[k].length)]; };
    var s = cmGenSheet(base, arch);
    var pbd = genBody('f', base * TVK, CM && CM.stage === 'youth' ? CM.age : null);
    return { name: cmName(), arch: arch, s: s, g: 'f', bd: pbd, look: Object.assign({}, BASE_LOOK, { body: pbd.build, hair: oneOf(['long', 'ponytail', 'ponytail', 'braids', 'bun', 'curly']), hc: LOOKS.hc[1 + Math.floor(rnd() * 4)], sk: rp('sk'), top: oneOf(['tank', 'sports bra', 'crop top']), slen: oneOf(['short', 'regular', 'compression']), shorts: rp('shorts'), head: oneOf(['none', 'visor', 'headband', 'none']), headc: rp('headc'), glasses: rnd() < 0.25 ? 'sunglasses' : 'none' }) };
  }
  // three kinds of partner, each a real trade-off: the star, the grinder, the project
  function cmPartnerOffers() {
    var c = CM, fr = cmRankFrac(), bonus = (c.stage === 'pro' ? (fr <= 0.05 ? 4 : fr <= 0.15 ? 2 : 0) : (fr <= 0.04 ? 4 : fr <= 0.12 ? 2 : 0)) + (c.stage === 'college' && c.school ? c.school.pb : 0), o = cmOvr(c.s), arches = Object.keys(CM_PARCH);
    var comp = c.arch === 'defender' ? 'blocker' : c.arch === 'blocker' ? 'defender' : oneOf(arches.filter(function (a) { return a !== c.arch; }));
    var star = Object.assign(cmGenPartner(o + 4 + bonus, oneOf(arches)), { role: 'star', growth: 'peaked', xpm: 0.8, rel: rnd() < 0.5 ? 0.25 : 0.12, split: 0.4 });
    var grind = Object.assign(cmGenPartner(o + 1 + bonus, comp), { role: 'grinder', growth: 'steady', xpm: 1, rel: 0, split: 0.5 });
    var proj = Object.assign(cmGenPartner(o - 4 + bonus, oneOf(arches)), { role: 'project', growth: 'rising', xpm: 1.25, rel: rnd() < 0.3 ? 0.15 : 0, split: 0.6 });
    var skip = rvSkip(c, {}); if (c.partner && c.partner.wid) skip[c.partner.wid] = 1;
    return [star, grind, proj].map(function (o2) { return cmWorldOffer(c, o2, skip); });   // real players from the world
  }
  // college and the pros (docs/partners.md, 4C): Lily asks any player at her level. Six real players from the world, from
  // well above her to a little below; each answers from her ranking, the fit and their own partner (ptAskOdds, src/30a).
  // The terms follow the gap: above her plays like the star, near her the grinder, below her the project; growth follows age.
  var CM_ASK_GAPS = [6, 4, 2, 0, -2, -5];
  function cmTerms(role) {
    return role === 'star' ? { role: 'star', xpm: 0.8, rel: rnd() < 0.5 ? 0.25 : 0.12, split: 0.4 } : role === 'project' ? { role: 'project', xpm: 1.25, rel: rnd() < 0.3 ? 0.15 : 0, split: 0.6 } : { role: 'grinder', xpm: 1, rel: 0, split: 0.5 };
  }
  function cmAskList(c) {
    var W = c.world, o = cmOvr(c.s), pb = c.stage === 'college' && c.school ? c.school.pb : 0, arches = Object.keys(CM_PARCH), fr = cmRankFrac();
    if (!W) return cmPartnerOffers();
    var lvl = cmLvl(c), sc = c.stage === 'college' && c.school ? cmSchIdx(c.school.n) : null, skip = rvSkip(c, {}); if (c.partner && c.partner.wid) skip[c.partner.wid] = 1;
    var L = [];
    CM_ASK_GAPS.forEach(function (g) {
      var p = wdNear(W, lvl, W.y, o + g + pb, sc, skip) || (sc != null ? wdNear(W, lvl, W.y, o + g + pb, null, skip) : null); if (!p) return; skip[p.i] = 1;
      L.push(cmAskOff(c, p, fr));
    });
    if (L.length && !L.some(function (x) { return x.ask.p >= 1; })) L[L.length - 1].ask = { p: 1, why: ['The last one on the list always says yes'] };
    return L;
  }
  // one world player as an ask-list offer: her sheet at the player's level, terms from the gap to Lily, her answer's odds
  function cmAskOff(c, p, fr) {
    var W = c.world, o = cmOvr(c.s), arch = WD_ARCH[p.a] || oneOf(Object.keys(CM_PARCH)), off = cmGenPartner(p.o, arch), d0 = p.o - cmOvr(off.s);
    SK.forEach(function (k) { off.s[k] = clamp(Math.round(off.s[k] + d0), 5, 95); });
    off.name = p.n; off.look = Object.assign({}, cmWdLook(p), { body: off.look.body }); off.wid = p.i; off.arch = arch;
    var d = cmOvr(off.s) - o, age = W.y - p.by;
    Object.assign(off, cmTerms(d >= 3 ? 'star' : d <= -3 ? 'project' : 'grinder'), { growth: age <= 23 ? 'rising' : age >= 29 ? 'peaked' : 'steady' });
    off.ask = cmRepAsk(c, ptAskOdds(d, fr, cmFit(c.arch, arch), typeof p.m === 'number' && p.m ? p.k || 1 : 0, c.stage));   // her reputation (src/30e)
    return off;
  }
  // the partner pick: the draft in youth, asking in college and the pros. She can only be kept if she isn't leaving (3B).
  function cmPartnerChoice() {
    var c = CM, o = c.stage === 'youth' ? cmPartnerOffers() : cmAskList(c), r = c.partner;
    if (r && !r.sub) {
      if (ptLeaving(c, cmOvr(c.s))) { var nm = ptView(c).name; r.end = r.lv && r.lv.st === 'go' ? 'warm' : 'hard'; r.lv = null; cmNews(nm + ' moves on to find a new partner. Time for Lily to find someone new.', true); return o; }
      if (r.lv) { cmNews(ptFirst(c) + ' decides to stay together.', true); r.lv = null; }
      o.push({ keep: true });
    }
    return o;
  }
  // weeks until the next partner pick: youth at her birthday (or January when she has committed), college each January
  // (or at graduation), the pros at week 10
  function cmPickIn(c) {
    if (c.stage === 'youth') { var w = (CM_BDAY - c.week + 52) % 52 || 52; return c.committed ? Math.min(w, 53 - c.week) : w; }
    if (c.stage === 'college') return c.collegeYr === 3 && c.week < 22 ? 22 - c.week : 53 - c.week;
    return (10 - c.week + 52) % 52 || 52;
  }
  var CM_ROLEL = { star: 'The star', grinder: 'The grinder', project: 'The project' };
  // a named step reached with this partner for the first time (rule: ptStepUp, src/30a): one line in the inbox each
  function cmStepTxt(k, n) { var F = ptStepFx(k, n); return k === 'tru' ? 'Mental +' + F.mental + ' for both in a match' : k === 'rhy' ? 'Set +' + F.set + ' for both in a match' : 'block and seam calls land as at Communication ' + F.com + ', Pass +' + F.pass + ' for both'; }
  // her friend on tour (rules: src/30g). After a match: the record against her, or a friendship that starts from the record.
  function cmFriendAfter(c, tid, win) {
    if (frMeet(c, tid, win)) { var V = frView(c); cmNews((win ? 'Lily beat her friend ' : 'Lily lost to her friend ') + V.n + '. ' + V.r.w + '-' + V.r.l + ' against her since they started training together.'); return; }
    var r = frMaybe(c, tid); if (!r) return;
    var F = frView(c), v = vsOf(c, r.id);
    cmNews('A friend on tour: Lily and ' + F.n + ' (' + psType(F.k).n + (F.fit > 0 ? ', they click' : '') + ') have played each other ' + (v.w + v.l) + ' times and get along. They will train together some weeks and trade scouting. Across the net, nothing changes.', true);
  }
  var FR_NOTE = { s: 'shots', c: 'block calls', z: 'serves' };
  function cmFriendWeek(c) {
    var o = frShare(c); if (!o) return;
    var V = frView(c), q = o.note ? wdById(c.world, o.note.id) : null;
    cmNews('Trained with ' + V.first + ' this week' + (o.k ? ' (' + SKL[o.k] + ' counts as trained together)' : '') + (q ? '. She passed on a note about ' + q.n + '\'s ' + FR_NOTE[o.note.k] : '') + '.');
  }
  function cmStepNews(c) { ptStepUp(c).forEach(function (u) { cmNews('Lily and ' + ptFirst(c) + ' reached ' + PT_CPN[u.k] + ' step ' + u.n + ', "' + u.name + '": ' + cmStepTxt(u.k, u.n) + '.', true); }); }
  function cmPartnerPros(o, noTrait) {
    var c = CM, fit = cmFit(c.arch, o.arch), L = [], g = o.growth || 'steady', xm = o.xpm || 1;
    if (!o.ask && !o.no) {   // the three-card draft (youth); asking (college, pros) shows each player's own odds instead
      if (o.role === 'star') L.push(['+', 'Best player available right now']);
      if (o.role === 'project') L.push(['-', 'Lowest rated of these three offers']);
    }
    { var Tp = psType(ptPsOf(c, o)), ft = ptFitK(c, Tp.k); L.push([ft > 0 ? '+' : ft < 0 ? '-' : '=', (noTrait ? '' : Tp.n + '. ') + (!ptLilyPs(c) ? 'Lily has no personality chosen yet, so every match-up is neutral' : ft > 0 ? 'They click: chemistry starts higher, builds faster and wears slower' : ft < 0 ? 'They clash: chemistry starts lower, builds slower and wears faster' : 'Neutral match-up with Lily')]); }
    L.push(fit === 'great' ? ['+', 'Great fit: their roles complement Lily. Better communication and morale'] : fit === 'poor' ? ['-', 'Poor fit: both want the same job. More mix-ups, worse morale'] : ['=', 'Good fit with Lily']);
    L.push(g === 'rising' ? ['+', 'Rising: improves about as fast as Lily on a normal Balanced week'] : g === 'peaked' ? ['-', 'Peaked: won\'t improve, may slip'] : ['=', 'Steady: improves a bit slower than Lily on a normal week']);
    if (xm > 1) L.push(['+', 'Lets Lily lead: +' + Math.round((xm - 1) * 100) + '% match XP for her']); else if (xm < 1) L.push(['-', 'Wants the spotlight: -' + Math.round((1 - xm) * 100) + '% match XP for Lily']);
    L.push(o.rel ? ['-', 'Busy schedule: misses about 1 in ' + Math.round(1 / o.rel) + ' events (a weaker sub fills in)'] : ['+', 'Never misses an event']);
    if (c.stage === 'pro') { var sp = o.split || 0.5; L.push([sp > 0.5 ? '+' : sp < 0.5 ? '-' : '=', 'Lily keeps ' + Math.round(sp * 100) + '% of prize money']); }
    return '<ul class="pc">' + L.map(function (x) { return '<li class="' + (x[0] === '+' ? 'pro' : x[0] === '-' ? 'con' : 'neu') + '">' + (x[0] === '=' ? '·' : x[0]) + ' ' + esc(x[1]) + '</li>'; }).join('') + '</ul>';
  }
  // older saves: rising partners used to gain ~10 OVR a year and leave Lily far behind (ptOverFix in src/30a)
  function cmPartnerFix(c) {
    if (c.pfix || !c.partner || !ptSheet(c)) { c.pfix = 1; return; }
    c.pfix = 1; var cut = ptOverFix(c);
    if (cut) cmNews('Rebalance: partners were improving far too fast (a bug, not anything you did). ' + ptFirst(c) + "'s ratings were brought back to about 8 OVR above Lily's.", true);
  }
  function cmOffers() {
    var fr = cmRankFrac(), o = cmOvr(CM.s) + (fr <= 0.08 ? 4 : fr <= 0.2 ? 2 : 0), out = [];   // top 8% / 20% of her age group
    ['Elite', 'Strong', 'Solid'].forEach(function (t) { var el = CM_SCHOOLS.filter(function (s) { return s.tier === t && s.min <= o; }); if (el.length) out.push(oneOf(el)); });
    if (o >= 58) out.push({ pro: true, n: 'Turn pro now' });
    return out.map(function (s) { return s.pro ? s : cmOfferX(CM, s, fr); });
  }
  /* Richer offers (career extras stage 3, Eli's Q1: all four). Each college offer also carries a scholarship share, the
     head coach's style and a teammate who comes with the school; the player can visit before committing (src/32).
     All of it comes from the career's world seed and the school, with no dice, so the career's other draws are unchanged.
     An offer or a school saved before this has none of it and plays as before. */
  var CM_COACH = {
    def: { n: 'Defense first', sk: ['def', 'pass'], q: 'We win with defense here. You will dig a thousand balls a week.' },
    serve: { n: 'Serve and block', sk: ['serve', 'block'], q: 'We put teams in trouble from the service line and take away their best shot at the net.' },
    off: { n: 'Side-out machine', sk: ['hit', 'set'], q: 'First ball wins. We rep the pass, the set and the swing until it is automatic.' },
    film: { n: 'Film room', sk: ['mental', 'set'], q: 'We study every opponent. Smart players beat athletic ones here.' }
  };
  var CM_COACHX = 1.1;     // XP in the coach's two skills while she plays there (a game assumption: docs/realism.md, "Career extras")
  var CM_SCHOLAR = 1000;   // NIL money a full scholarship frees up each college year; a share pays that share
  function cmCoachX(c, k) { var cs = c.stage === 'college' && c.school && CM_COACH[c.school.cs]; return cs && cs.sk.indexOf(k) >= 0 ? CM_COACHX : 1; }
  function cmOfferX(c, s, fr) {
    var o = Object.assign({}, s), h = hashN((c.world ? c.world.seed : 0) + ':offer:' + s.n), ks = Object.keys(CM_COACH);
    o.cs = ks[h % ks.length];
    // equivalency sport: budgets are split into partial awards; deep programs spread theirs thin, a top recruit gets more
    o.sch = Math.round(clamp(({ Elite: 0.3, Strong: 0.5, Solid: 0.7 })[s.tier] + (fr <= 0.08 ? 0.3 : fr <= 0.2 ? 0.15 : 0) + ((h >>> 8) % 5 - 2) * 0.05, 0.1, 1) * 20) / 20;
    var tm = cmOfferMate(c, s); if (tm) o.tm = tm;
    return o;
  }
  // a player at the school now who will still be there next year, closest to Lily's level (a real world player, src/17)
  function cmOfferMate(c, s) {
    var W = c.world, sc = cmSchIdx(s.n), o = cmOvr(c.s), best = null, bd = 1e9; if (!W || sc == null) return null;
    W.P.forEach(function (p) { if (p.st !== 'c' || p.sc !== sc || p.m === 'L' || W.y - p.by > 19) return; var d = Math.abs(p.o - o); if (d < bd) { bd = d; best = p; } });
    return best ? { wid: best.i, n: best.n, a: WD_ARCH[best.a] || 'allround', o: Math.round(best.o) } : null;
  }
  // freshman year: the teammate from the offer heads her ask list and says yes (if she is still at the school)
  function cmOfferMateAsk(c, to, opts) {
    var W = c.world, tm = to.tm; if (!W || !tm) return opts;
    var p = W.P.filter(function (q) { return q.i === tm.wid; })[0];
    if (!p || p.st !== 'c' || p.sc !== cmSchIdx(to.n) || p.m === 'L') { cmNews(tm.n + ' left ' + to.n + ' before Lily arrived.'); return opts; }
    var off = cmAskOff(c, p, cmRankFrac()); off.ask = { p: 1, why: ['She came with the offer: they already talked on the visit'] }; off.mate = 1;
    return [off].concat(opts.filter(function (x) { return x.wid !== p.i; }));
  }
  function cmOppSchool(w) { var c = CM, list = CM_SCHOOLS.filter(function (s) { return !c.school || s.n !== c.school.n; }); return list[(w * 3 + c.year) % list.length].n; }
  function cmCalEv(e, base) {
    var E = { w: e.w, name: e.n, kind: 'tourney', base: base, tier: e.tier };
    if (e.fmt) E.fmt = e.fmt;
    E.rounds = evRounds(e.fmt, e.rounds || 4);
    if (e.need) E.need = e.need;
    return E;
  }
  // this season's calendar, by stage
  function cmEvents() {
    var c = CM, y = c.year, ev = [], T = CM_CAL[c.stage];
    if (c.stage === 'youth') {
      var ag = c.week >= CM_BDAY ? c.age : c.age + 1, div = cmDiv(ag), b = T.base[ag] || CM_DIV[div];
      T.events.forEach(function (e) {
        var E = cmCalEv(e, b + e.add); E.name = div + ' ' + e.n + (e.fmt === 'kotb' ? ' (Queen of the Beach)' : ''); E.need = e.need || null; ev.push(E);
      });
    } else if (c.stage === 'college') {
      var sb = c.school.base, D = T.duals;
      for (var w = D.from; w <= D.to; w++) ev.push({ w: w, name: 'Dual vs ' + cmOppSchool(w), kind: 'dual', base: sb + ((w * 7 + y) % D.spread) + D.off, tier: 'dual' });
      T.events.forEach(function (e) { ev.push(cmCalEv(e, e.base != null ? e.base : sb + e.add)); });
    } else if (c.stage === 'pro') {
      ev = cmTourEvents(c);   // the real tour (src/30b)
    }
    return ev;
  }
  function cmQual(E) { var n = E.need; if (!n) return true; if (n.tour) return cmTourQual(E); if (n.rank) return cmRank() <= n.rank; if (n.wins) return CM.season.w >= n.wins; if (n.prank) return cmRank() <= n.prank; return true; }
  function cmNeedTxt(E) { var n = E.need; return n.tour ? cmTourNeed(E) : n.rank ? 'top ' + n.rank + ' in her age group only, she is #' + cmRank() : n.wins ? n.wins + '+ wins this season, she has ' + CM.season.w : 'top ' + n.prank + ' in the world, she is #' + cmRank(); }
  function cmEventNow() { var c = CM; if (c.evDone[c.year + '-' + c.week]) return null; var E = cmEvents().filter(function (e) { return e.w === c.week; })[0]; if (!E) return null; E.q = cmQual(E); if (!E.q && cmWcOk(c, E)) { E.q = true; E.wc = 1; } return E; }
  // a wildcard (src/30e) covers a missed ranking or win count, or a reserve-list place on the tour, not money or rest
  function cmWcOk(c, E) { var n = E.need; if (!n || !cmWcCan(c)) return false; if (n.tour) { if (!c.world) return false; var S = cmTourSt(c, E.tier, E.w); return S.st === 'out' && !WD_TOUR[E.tier].top && (c.money || 0) >= cmTourCost(E) && cmTourRest(c, E.w); } return !!(n.rank || n.wins); }
  function cmNextEvent() { var c = CM, E = cmEvents().filter(function (e) { return e.w > c.week; })[0]; return E ? { name: E.name, inW: E.w - c.week } : null; }
  // what she can use depends on her skills; what she uses is up to you
  var CM_SHOTUNL = { cross: 0, middle: 0, roll: 0, poke: 0, line: 25, highline: 35, cut: 48 }, CM_SRVUNL = { basic: 0, sky: 30, float: 22, jumpfloat: 48, topspin: 66 };
  function cmPSDefault() { return { style: 'balanced', shots: [], fav: 'cross', serve: '', smode: 'weak', tg1: 'pass', tg2: 'mental', off: 'balanced', def: 'read', blk: 'auto', set: 'auto', opt: 'sometimes', to: 'auto', tgs: ['pass', 'mental'], calls: ['read'], shotPri: ['cross', 'roll'], svPri: ['best'] }; }
  function cmPS(c) {
    if (!c.ps) { c.ps = cmPSDefault(); if (c.style) c.ps.style = c.style; }
    var P = c.ps;   // older saves: one-pick settings become priority lists
    if (!Array.isArray(P.tgs)) P.tgs = planTgs({ tg1: P.tg1, tg2: P.tg2 }).slice();
    if (!Array.isArray(P.calls)) P.calls = [P.def || 'read'];
    if (!Array.isArray(P.shotPri)) P.shotPri = [P.fav || 'cross'].concat((P.shots || []).filter(function (t) { return t !== P.fav; }));
    if (!Array.isArray(P.svPri)) P.svPri = [P.serve || 'best'];
    return P;
  }
  function cmServes(v, ps, ab) {
    var can = SVT.filter(function (t) { return t === 'basic' || (ab ? ab[t] > 0 : abTry(ABIL[t]) <= v); });
    var pri = ps && ps.svPri ? ps.svPri.map(function (t) { return t === 'best' ? can[can.length - 1] : t; }).filter(function (t, i, a) { return can.indexOf(t) >= 0 && a.indexOf(t) === i; }) : [];
    var st = ab ? can : can.filter(function (t) { return t === 'basic' || ABIL[t].lv <= v; });   // others lead with their newest steady serve and try the shaky one now and then
    return { can: can, pref: pri[0] || (ps && ps.serve && can.indexOf(ps.serve) >= 0 ? ps.serve : (st.length ? st : can)[(st.length ? st : can).length - 1]), weak: [], side: 'none', pri: pri };
  }
  function cmShots(v, style, ps, ab) {
    var unl = ATT.filter(function (t) { return ABIL[t].base || (ab ? ab[t] > 0 : abTry(ABIL[t]) <= v); }), can = unl;
    if (ps && ps.shotPri) { var pri = ps.shotPri.filter(function (t) { return can.indexOf(t) >= 0; }); return { can: can, fav: pri[0] || (can.indexOf('cross') >= 0 ? 'cross' : can[0]), style: style, pri: pri }; }
    return { can: can, fav: ps && can.indexOf(ps.fav) >= 0 ? ps.fav : can.indexOf('cross') >= 0 ? 'cross' : can[0], style: style };
  }
  function cmAsPlayer(src, me) {
    var p = { name: me ? 'Lily' : src.name.split(' ')[0], isEli: !!me, look: src.look, g: 'f', bd: me ? CM.bd : src.bd, spec: me ? CM.spec : src.spec, _spm: me ? (CM.specMode || 'auto') : 'auto', say: me ? null : PT_SAY[ptPsOf(CM, src)] || null }, f = me ? (CM.spec && CM.spec.lungs ? 1 : clamp(0.86 + CM.energy / 700, 0.86, 1)) : 1;   // tired legs play worse (Iron Lungs: not on tournament day)
    SK.forEach(function (k) { p[k] = clamp(Math.round(src.s[k] * f), 1, 99); });
    var ps = me ? cmPSDefault() : null;   // no playstyle to set: the game picks her shots and serves from what she knows
    if (me) { abCareerFix(CM, 'Lily'); p.ab = CM.ab; p.abRef = CM.ab; p.ds = CM.ds; p.abNote = cmAbNote; }
    if (!me && src.n0) p.hn = String(src.n0).split(' ')[0];   // renamed (src/30b): she plays as before
    var ag0 = me ? CM.age : src.age; if (ag0 != null) p.age = ag0;
    p.sr = cmServes(src.s.serve, ps, me ? CM.ab : null); p.atk = cmShots(src.s.hit, me ? ps.style : src.arch === 'blocker' ? 'power' : src.arch === 'setter' ? 'placement' : 'balanced', ps, me ? CM.ab : null);
    return p;
  }
  // a month's index (monthly practice was removed Dec 15, 2026, Eli: an old save's c.form is kept but never read)
  function cmMonIdx(c, w) { return c.year * 12 + Math.min(11, Math.floor(((w || c.week) - 1) * 12 / 52)); }
  // winter events and big-city tour stops are played in indoor sand gyms
  function cmVenue(E, rd) { var w = CM.week, cold = w <= 13 || w >= 44, city = /Chicago|New York|Denver|Seattle/.test(E.name || ''); return cold || city || (E.tier === 'finals' && rd === 'Final') ? 'gym' : 'beach'; }
  // match XP scales with how strong the other team is compared to Lily: playing up teaches a lot, easy draws teach little
  var CM_SHOP = {
    coach: { n: 'Private coach', cost: 12000, wk: 12, d: 'Abilities learn 50% faster and training XP +10% for 12 weeks.' },
    physio: { n: 'Physio', cost: 8000, wk: 12, d: 'Injury risk cut by 60% and +6 energy every week for 12 weeks.' },
    camp: { n: 'Sand camp', cost: 10000, wk: 0, d: 'One intense week away: +25 XP to every skill now, -15 energy.' }
  };
  function cmAbsW(c) { return c.year * 52 + c.week; }
  // days (career clock step 3): c.day is 0 (Monday) to 6 (Sunday). Events are played on Saturday; training happens day by day (step 5), and the week's news and abilities land when Sunday ends.
  var CM_EVDAY = 5, CM_DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], CM_DAYL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  function cmDay(c) { var d = c ? +c.day : 0; return d >= 0 && d <= 6 ? Math.floor(d) : 0; }
  function cmAbsD(c) { return cmAbsW(c) * 7 + cmDay(c); }
  // an event Lily can enter is on this week's calendar, on any day of it
  function cmEvWaits(c) { if (!c || c.retired || c.inj || c.pending || c.ev) return null; var N = cmEventNow(); return N && N.q ? N : null; }
  // the current injury's name, read back from the inbox news it came with (only if that news is recent enough to be this injury)
  function cmInjName(c) {
    var L = c.news || [], now = cmAbsW(c);
    for (var i = 0; i < L.length; i++) {
      var x = L[i]; if (now - (x.y * 52 + x.w) > 10) break;
      if (/^Injury: /.test(x.t)) { var n = x.t.slice(8).split('. Out')[0].split(' (')[0]; return n.charAt(0).toUpperCase() + n.slice(1); }
    }
    return 'Injured';
  }
  function cmPerk(k) { var c = CM; return !!(c && c.perk && c.perk[k] && c.perk[k] > cmAbsW(c)); }
  // every level has somewhere to spend: the family's club budget, college NIL money, then pro prize money
  function cmShopCfg(c) {
    if (c.stage === 'youth') { if (c.bud == null) c.bud = 300;
      return { key: 'bud', title: 'CLUB SHOP', bal: c.bud, intro: 'Mom and Dad set aside a volleyball budget each season, plus a little extra when she wins an event.', tip: '$300 at the start of every season (it can build up to $600) and $50 for each title.',
        items: { coach: { n: 'Private lessons', cost: 240, wk: 8, d: 'A club coach one-on-one: training XP +10% and abilities learn 50% faster for 8 weeks.' },
          physio: { n: 'Recovery kit', cost: 120, wk: 8, d: 'Foam roller, sand socks and ice packs: injury risk cut by 60% and +6 energy a week for 8 weeks.' },
          camp: { n: 'Summer sand camp', cost: 300, wk: 0, d: 'A week of camp with college coaches: +25 XP to every skill now, -15 energy.' } } };
    }
    if (c.stage === 'college') { if (c.nil == null) c.nil = 0;
      return { key: 'nil', title: 'NIL + EQUIPMENT ROOM', bal: c.nil, intro: 'Name, image and likeness deals pay a little for wins and titles. Spend it on extras the program does not cover.', tip: 'NIL money: $40 a match win, $400 a title, plus a signing deal when she commits.',
        items: { coach: { n: 'Extra film sessions', cost: 600, wk: 12, d: 'A grad assistant breaks down her film: training XP +10% and abilities learn 50% faster for 12 weeks.' },
          physio: { n: 'Sports science lab', cost: 450, wk: 12, d: 'Recovery testing and a sleep plan: injury risk cut by 60% and +6 energy a week for 12 weeks.' },
          camp: { n: 'Spring break beach camp', cost: 500, wk: 0, d: 'A week training with pros: +25 XP to every skill now, -15 energy.' } } };
    }
    return { key: 'money', title: 'SPEND PRIZE MONEY', bal: c.money || 0, intro: 'Prize money is the pro tour\'s other scoreboard.', tip: 'Prize money comes from finishes on the pro tour, sponsor bonuses and goals.', items: CM_SHOP };
  }
  function cmShopHtml() {
    var c = CM, S = cmShopCfg(c), m = S.bal;
    return '<section class="panel"><div class="ptitle px">' + icon('star', 12) + ' ' + S.title + infoChip(S.title.charAt(0) + S.title.slice(1).toLowerCase(), S.intro + ' ' + S.tip) + '</div><div class="shopbal"><span class="mini">Balance</span><b class="num">' + money(m) + '</b></div><div class="shop">' +
      Object.keys(S.items).map(function (k) { var S2 = S.items[k], on = cmPerk(k), left = on ? c.perk[k] - cmAbsW(c) : 0, can = m >= S2.cost && !on;
        return '<div class="shopi' + (on ? ' on' : '') + '"><b>' + S2.n + '</b><span class="mini">' + S2.d + '</span><button type="button" class="btn ' + (can ? 'gobtn' : 'ghost') + '" data-act="buy" data-k="' + k + '"' + (can ? '' : ' disabled') + '>' + (on ? left + ' wk left' : money(S2.cost)) + '</button></div>'; }).join('') + '</div></section>';
  }
  function cmMatchMul(base) { var c = CM, E = c.ev; return cmXpMul(base) * 0.6 * (E && E.sub ? 1 : ptXpm(c)); }
  function cmXpMul(base) { return clamp(1 + (base - cmOvr(CM.s)) / 14, 0.45, 2.2); }
  function cmAbNote(k, th) { cmNews(th >= 1 ? 'Lily has mastered the ' + ABIL[k].n.toLowerCase() + '.' : ABIL[k].n + ' is getting reliable (' + Math.round(th * 100) + '%).', th >= 1); }
  function cmAbToast(k) { try { cmToast('<span class="px tl">NEW ABILITY</span><span class="up">' + ABIL[k].n + '</span>', 'lvl'); } catch (x) {} }
  function launchMatch(o) {
    $(o.slot || 'cmArenaSlot').appendChild($('arena'));
    var keep = o.mres && !o.M ? mresSnap(o) : null;   // a watched career match: its recipe, taken before the first serve (src/30c)
    var M = o.M || seededSim(o.us, o.them, o.fmt, o.plan, o.len);
    current = { date: today(), fmt: o.fmt, ev: o.evName, oppTV: 0, opp: o.themLabel, mates: [], plan: o.plan, res: M.res, sets: M.sets, line: M.line, len: o.len, stage: null, cm: true, usLabel: o.usLabel, onDone: o.onDone, onPlan: o.onPlan, xp: o.xp || null, auto: !!o.auto, view: !!o.view, co: !!o.co, hl: o.hl ? { base: o.hl.base } : null };
    $('arena').hidden = false; $('usName').textContent = o.usLabel; $('themName').textContent = o.themLabel;
    $('score').textContent = '0 - 0'; $('setsTxt').textContent = 'Set 1';
    CROWD_NOW = o.crowd != null ? o.crowd : null; sceneInit(o.us, o.them, o.fmt); arena.cm = true;
    startPlayback(M); if (keep) mresBegin(keep, M);
    if (!o.noScroll) (matchMedia('(max-height: 500px) and (orientation: landscape)').matches ? document.querySelector('#arena .board') : $('arena')).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  // The next opponent is drawn when a screen first shows it, which doesn't write the save. Its own dice, seeded from
  // the career and the match, make a reload draw the same team (game dice would give a new one, and a rival's style).
  function cmNextOpp() {
    var c = CM = C.cm, E = c && c.ev; if (!E || E.done) return null;
    var key = E.name + ':' + (E.kind === 'dual' ? 'm' : E.ri) + (E.fmt ? '.' + E.log.length : '');
    if (E.opp && E.opp.key === key) return E.opp;
    var r0 = rnd; rnd = srng(hashN(JSON.stringify(c.cap || c.s) + ':' + c.year + ':' + c.week + ':' + key));
    try { return cmNextOppDraw(c, E, key); } finally { rnd = r0; }
  }
  function cmNextOppDraw(c, E, key) {
    if (E.fmt === 'kotb') E.sub = cmGenPartner(E.base);   // King/Queen of the Beach: a new random partner every game
    var rd = E.kind === 'dual' ? 'Match' : E.rounds[E.ri];
    var X = E.td && c.world ? cmTourOpp(c, E) : E.wd && c.world ? cmWorldOpp(c, E, rd) : null;
    if (X) {   // a real team from her entry list (src/30b)
      var P0 = X.t.p, wbase = X.tgt + (X.riv && !X.own ? rvLift(X.riv, rd) : 0) + cmDiff(c, 'opp'), wN = cmSurname(P0[0]) + ' / ' + cmSurname(P0[1]);
      var wthem = makeOpp(clamp(wbase * TVK, 0.5, 13), 2, wN, { g: 'f', age: c.stage === 'youth' ? c.age : null, spec: c.stage !== 'youth' });
      wthem.forEach(function (q, j) { q.look = Object.assign({}, cmWdLook(P0[j]), { body: q.look.body, height: q.look.height }); });
      wthem.forEach(function (q, j) { cmHabit(q, P0[j]); if (P0[j].n0) q.hn = cmSurname({ n: P0[j].n0 }); });   // a renamed player plays as before (src/30b)   // 2B: each of the two plays like herself every time
      var widn = X.riv ? (X.riv.idn !== undefined ? X.riv.idn : (X.riv.idn = pickIdn(wbase * TVK))) : pickIdn(wbase * TVK); applyIdn(wthem, widn, true);
      E.opp = { key: key, base: wbase, riv: X.riv ? X.riv.id : null, oppN: wN, idn: widn, blk: wthem._blk, them: JSON.parse(JSON.stringify(wthem)), tid: X.t.id };
      return E.opp;
    }
    var base = E.base + (CM_RB[rd] || 0) + (rnd() * 4 - 2) + cmDiff(c, 'opp');
    var riv = null, rv = rvNow(c), rvw = null;
    if (rv.length && rnd() < (rvBig(rd) ? RV_SET.meetBig : RV_SET.meet)) { riv = oneOf(rv); rvw = rvView(c, riv); base += rvLift(riv, rd); }
    var oppN = riv ? rvw.a + ' / ' + rvw.b : oneOf(CM_LAST) + ' / ' + oneOf(CM_LAST), them = makeOpp(clamp(base * TVK, 0.5, 13), 2, oppN, { g: 'f', age: c.stage === 'youth' ? c.age : null, spec: c.stage !== 'youth' });
    if (riv) { them[0].look = rvw.la; them[1].look = rvw.lb; }
    var idn = riv ? (riv.idn !== undefined ? riv.idn : (riv.idn = pickIdn(base * TVK))) : pickIdn(base * TVK); applyIdn(them, idn, true);
    E.opp = { key: key, base: base, riv: riv ? riv.id : null, oppN: oppN, idn: idn, blk: them._blk, them: JSON.parse(JSON.stringify(them)) };
    return E.opp;
  }
  function cmScoutHtml(O) {
    if (!O) return '';
    var c = CM = C.cm, pp = (c.ev && c.ev.sub) || ptView(c), us = [cmAsPlayer(c, true)].concat(pp ? [cmAsPlayer(pp, false)] : []);
    var avg = function (arr) { return arr.reduce(function (a, p) { return a + SK.reduce(function (b, k) { return b + p[k]; }, 0) / SK.length; }, 0) / arr.length; };
    var mine = avg(us), theirs = avg(O.them), gap = theirs - mine;
    var kn0 = O.tid ? cmNotesOf(c, O.tid) : null;   // 2B: a world player she has met plays the same way again
    var tip = '', lines = O.them.map(function (p, pj) {
      var best = SK.reduce(function (b, k) { return p[k] > p[b] ? k : b; }, SK[0]), worst = SK.reduce(function (b, k) { return p[k] < p[b] ? k : b; }, SK[0]);
      var sr = p.sr || DEF_SR, ak = p.atk || DEF_ATK, first = p.name.split(' ')[0];
      var weak = sr.side !== 'none' ? 'shaky passing on the ' + sr.side + ' side' : sr.weak && sr.weak.length ? 'hates the ' + SVL[sr.weak[0]].toLowerCase() : '';
      if (!tip && sr.side !== 'none') tip = 'Serve ' + first + "'s " + sr.side + ' side.';
      else if (!tip && sr.weak && sr.weak.length && us[0].sr.can.indexOf(sr.weak[0]) >= 0) tip = 'Serve ' + first + ' the ' + SVL[sr.weak[0]].toLowerCase() + '.';
      var att = (ak.style === 'power' ? 'Swings hard' : ak.style === 'placement' ? 'Lives on shots' : 'Mixes it up') + ', loves the ' + ATL[ak.fav || 'cross'].toLowerCase() + (kn0 && kn0[pj] && kn0[pj].s + kn0[pj].c + kn0[pj].z > 0 ? ' · as when you last met' : '');
      return '<div class="scp">' + sprC(p.look, tok('--opp'), 'idle', 'mid', 1, 2) + '<div><b>' + esc(first) + '</b><span>Serves ' + SVL[sr.pref].toLowerCase() + (sr.can.indexOf('sky') >= 0 && sr.pref !== 'sky' ? ' (has a skyball)' : '') + '</span><span>' + att + '</span><span>Best ' + SKL[best] + ' ' + p[best] + ' · weakest ' + SKL[worst] + ' ' + p[worst] + (weak ? ' · ' + weak : '') + '</span><span>Mental ' + p.mental + ' · Reads ' + dsubOf(p, 'rd') + ' / Digs ' + dsubOf(p, 'dg') + ' / Effort ' + dsubOf(p, 'ef') + '</span>' + (p.bd ? '<span>' + fLen(p.bd.h) + ' · touches ' + fSgn(bodyStats(p.bd).touch - netOf('f', c.age)) + ' over the net</span>' : '') + (p.spec && specTxt(p.spec) ? '<span class="noc">' + esc(specTxt(p.spec)) + ': ' + esc(Object.keys(p.spec).filter(function (k) { return SPEC[k]; }).map(function (k) { return SPEC[k].ab + '. ' + SPEC[k].d; }).join(' ')) + '</span>' : '') + '</div></div>';
    }).join('');
    if (!tip) { var pl = O.them.filter(function (p) { return (p.atk || DEF_ATK).style === 'placement'; })[0], pw = O.them.filter(function (p) { return (p.atk || DEF_ATK).style === 'power'; })[0];
      tip = pl ? pl.name.split(' ')[0] + ' lives on shots. Defender stays home and reads the roll.' : pw ? 'Block ' + pw.name.split(' ')[0] + "'s " + ((pw.atk.fav === 'line' || pw.atk.fav === 'highline') ? 'line' : 'angle') + '.' : 'Serve tough and make them earn it.'; }
    // second note: a shaky head to serve at, or soft hands to swing at
    var shk = O.them.slice().sort(function (a, b) { return a.mental - b.mental; }), soft = O.them.slice().sort(function (a, b) { return dsubOf(a, 'dg') - dsubOf(b, 'dg'); })[0], tip2 = '';
    if (shk.length > 1 && (shk[1].mental - shk[0].mental >= 8 || shk[0].mental < 40)) tip2 = shk[0].name.split(' ')[0] + ' is the shakier head (Mental ' + shk[0].mental + '). Try "Shakiest head" as a serve target.';
    else if (soft && dsubOf(soft, 'dg') <= us[0].hit - 8) tip2 = soft.name.split(' ')[0] + " has soft hands on hard balls (Digs " + dsubOf(soft, 'dg') + '). Swing hard at her.';
    if (tip2) tip += ' ' + tip2;
    if (ptCoach(c) && us.length > 1 && !(c.ev && c.ev.sub)) { var wp = us[0].pass <= us[1].pass ? 0 : 1, wn = wp ? us[1].name : 'Lily', sn = wp ? 'Lily' : us[1].name; tip += ' Team coach: they will serve ' + wn + ' (Pass ' + us[wp].pass + '). ' + wn + ' sets her feet early and passes to the middle; ' + sn + ' takes more court.'; }
    var RV = rvView(c, rvById(c, O.riv)), rvH = '';
    if (RV) { var lead = RV.w - RV.l, tt = rvPre(c, RV).t;
      rvH = '<div class="rvbox"><span class="px rvt">RIVALS</span> Head-to-head <b>' + RV.w + '-' + RV.l + '</b>' + (RV.last ? '. Last time: ' + (RV.last.res === 'W' ? 'Lily won' : 'they won') + ' ' + esc(RV.last.sets) + ' at ' + esc(RV.last.ev) + (RV.last.rd && RV.last.rd !== 'Match' ? ' (' + esc(RV.last.rd.toLowerCase()) + ')' : '') + ' in ' + RV.last.y + '.' : '. First meeting.') + '<div class="rvq">' + esc(RV.a.split(' ')[0]) + ': "' + esc(tt) + '"</div></div>'; }
    var xm = cmXpMul(O.base); tip += ' Match XP vs this team: x' + xm.toFixed(1) + (xm >= 1.15 ? ' (they are better, she learns more)' : xm <= 0.8 ? ' (an easy draw teaches little)' : '') + '.';
    var IDX = O.idn && OPP_ID[O.idn], idH = IDX ? '<div class="idnbox"><span class="px idnt">' + esc(IDX.n.toUpperCase()) + '</span><span>' + esc(IDX.d) + '</span><span class="idnc"><b>Counter:</b> ' + esc(IDX.tip) + '</span></div>' : '<div class="mini">No clear team identity: they just play.</div>';
    return '<div class="scout"><div class="ptitle px">' + icon('star', 10) + ' SCOUTING REPORT</div>' + rvH + idH + lines +
      '<div class="mini">' + (gap > 3 ? 'They are stronger on paper (' : gap < -3 ? 'You are stronger on paper (' : 'Even matchup (') + Math.round(theirs) + ' vs ' + Math.round(mine) + ' avg). Coach: ' + esc(tip) + '</div></div>';
  }
  function cmPlay(watch) {
    var c = CM = C.cm, E = c.ev; if (!E || E.done) return;
    if (!c.partner) { c.partner = cmGenPartner(cmOvr(c.s)); ptStartHist(c); ptStartChem(c); }   // no draft answered: a partner without a world player
    // the opponent was already scouted for this round (sometimes it's one of Lily's rivals)
    var rd = E.kind === 'dual' ? 'Match' : E.rounds[E.ri], O = cmNextOpp(), base = O.base, riv = rvById(c, O.riv);
    var oppN = O.oppN, them = JSON.parse(JSON.stringify(O.them)), pp = E.sub || ptView(c), us = [cmAsPlayer(c, true), cmAsPlayer(pp, false)];
    rvAdaptApply(riv, them, O.tid);   // a rival plays Lily a little differently after each meeting (src/30f; her shifts add up to zero)
    if (E.wd) E.wd.cur = O.tid || null;
    hlNewMatch();   // (the round's opponent, E.opp, is used up when the result comes in: cmAfterMatch)
    // fit, chemistry's three parts and court side (src/30a, ptMatchFx): Trust -> morale, Rhythm -> the set, Communication -> calls and receive
    var MF = ptMatchFx(c, ({ great: 4, poor: -4 })[cmFit(c.arch, pp.arch)] || 0, !!E.sub), chem = MF.com;
    ptFxApply(us, MF);
    var len = evLen(E), stk = evStakes(E); rd = evRd(E);
    var ps = cmPS(c), plan = autoPlan({ net: netOf('f', c.age), age: c.stage === 'youth' ? c.age : null, autoFire: watch !== true, big: rvBigOf(c, riv, stk.big), opp: idnPlan(O.idn, O.blk != null ? Object.assign(them.slice(), { _blk: O.blk }) : them), venue: cmVenue(E, rd), chem: chem, blocker: ps.blk === 'none' ? 'none' : ps.blk === 'clover' ? 'eli' : ps.blk === 'partner' ? 'partner' : E.sub ? (us[0].block >= us[1].block ? 'eli' : 'partner') : cmRole(c) === 'blocker' ? 'eli' : 'partner' }, us, them);
    var kn = cmNotesOf(c, O.tid); if (kn) plan.krNotes = kn;   // 2C: her notes on these two sharpen her reads in a key rally (no result changes)
    var L = { base: base, riv: riv ? riv.id : null, tid: O.tid || null, mult: cmMatchMul(base), crowd: (CM_CROWD[E.tier] != null ? CM_CROWD[E.tier] : 0.5) - (rd === 'Final' ? 0.15 : rd === 'Semifinal' ? 0.07 : 0), us: us, them: them, len: len, plan: plan, usLabel: 'Lily + ' + us[1].name, themLabel: (riv ? 'Rivals ' : '') + oppN + (O.idn && OPP_ID[O.idn] ? ' · ' + OPP_ID[O.idn].n : '') + ' (' + E.name + (E.kind === 'dual' ? '' : ' · ' + rd) + ')', evName: E.name };   // the match's recipe: what a watched match, or the clock's live box (src/34a), plays
    if (watch === 'box') { cmBoxStart(L); return; }
    if (watch) {
      cmBusy = true; renderCM();
      launchMatch(cmWatchOpts(L));
      save();   // the match's seed was a draw from the career's fixed dice: keep the count (c.dk), so a reload mid-match plays on with the same dice
    } else cmAfterMatch(simMatch(us, them, 2, plan, len), base, riv);
  }
  // The launch options of a watched match of Lily's. L is plain data (the match's recipe, saved by src/30c so a reload
  // can resume it): base and riv (a rival's id) are what the result needs; the callbacks are rebuilt from them.
  function cmWatchOpts(L) {
    var riv = rvById(C.cm, L.riv);
    return Object.assign({}, L, { mres: true, hl: { base: L.base }, xp: { kind: 'cm', mult: L.mult, who: 'Lily' }, fmt: 2,
      onDone: function (M) { mresClear(); cmBusy = false; var pre = cmSnap(); cmAfterMatch(M, L.base, riv); cmPost(pre); } });
  }
  // XP from what she actually did in the match
  function cmAfterMatch(M, base, riv) { return cmDice(C.cm, function () { cmAfterMatchRun(M, base, riv); }); }
  function cmAfterMatchRun(M, base, riv) {
    var c = CM = C.cm, E = c.ev; if (!E) { renderCM(); return; }
    var opp0 = E.opp;   // kept for the former-partner line below
    if (opp0 && opp0.tid) cmNotesAdd(c, opp0.tid, M);   // 2C: what she saw of these two goes in her scouting notes
    E.opp = null;   // this round's opponent is used up; it stayed scouted while the match was watched, so the screen didn't scout another
    hlAfterMatch(M, base);   // highlights: no randomness, so results are unchanged
    var st = M.us[0].st, win = M.res === 'W', sets = M.sets.map(function (s) { return s[0] + '-' + s[1]; }).join(', '), rd = E.kind === 'dual' ? '' : evRd(E);
    if (win && c.stage === 'college') c.nil = (c.nil || 0) + 40;
    var close = M.sets.filter(function (s) { return Math.abs(s[0] - s[1]) <= 3; }).length;
    var dmul = cmXpMul(base);
    c._wk = { xp: {} }; var ups = xpApply(M, 'cm', cmMatchMul(base)), mx = c._wk.xp; c._wk = null;
    var top = Object.keys(mx).sort(function (a2, b2) { return mx[b2] - mx[a2]; }).slice(0, 3).filter(function (k) { return mx[k] >= 1; });
    c.lastMx = { xp: mx, mul: dmul, sre: st.sre, ae: st.ae };
    if (top.length) cmToast('<span class="px tl">MATCH XP' + (dmul >= 1.15 ? ' · PLAYED UP x' + dmul.toFixed(1) : dmul <= 0.8 ? ' · EASY DRAW x' + dmul.toFixed(1) : '') + '</span>' + top.map(function (k) { return '<span class="up">' + SKL[k] + ' <b>+' + Math.round(mx[k]) + '</b></span>'; }).join(''), dmul >= 1.15 ? 'lvl' : '');
    if (win && (!c.season.bw || base > c.season.bw.base)) c.season.bw = { base: base, opp: M.them.map(function (p) { return (p.name || '').split(' ')[0]; }).join(' / '), ev: E.name, rd: rd };
    c.rec[win ? 'w' : 'l']++; c.season[win ? 'w' : 'l']++; c.energy = clamp(c.energy - 7 - (M && M.env && M.env.wx === 'hot' ? 3 : 0), 0, 100);
    if (E.kind === 'tourney') E.log.push({ rd: rd, res: M.res, sets: sets });
    if (E.wd && E.wd.cur) { E.wd.met.push({ t: E.wd.cur, rd: rd || 'Match', win: win }); E.wd.cur = null; }
    cmNews((win ? 'Won ' : 'Lost ') + sets + ' · ' + E.name + (rd ? ' (' + rd + ')' : '') + ' · ' + st.k + ' kills, ' + st.dig + ' digs, ' + st.ace + ' aces' + (ups.length ? ' · +' + ups.join(', +') : ''));
    if (!E.sub && c.partner) { ptMatch(c, win, E.name); cmStepNews(c); }
    var exO = opp0 && ptExIn(c, opp0.tid); if (exO) cmNews((win ? 'Beat' : 'Lost to') + ' her old partner ' + exO.n.split(' ')[0] + '\'s team.');
    var mt = { y: c.year, ev: E.name, rd: rd, res: win ? 'W' : 'L', sets: sets };
    if (opp0 && opp0.tid) vsAdd(c, opp0.tid, win, sets, rd);   // her record against every player she meets (src/30f)
    if (exO && exO.end === 'hard') { rvExMeet(exO, win, mt); var xl = rvExPost(c, exO, win); cmNews(xl.who + ' (former partner): "' + xl.t + '"'); }
    if (riv) { var R2 = rvById(c, riv.id); if (R2) {
      var was = rvRun(R2), SK4 = rvStakes(c, R2), sk4 = win ? SK4.w : SK4.l, koL = !win && !!rd && rd !== 'Match' && !/^Pool/.test(rd);
      if (win) cmRepAdd(c, sk4.rep); else cmRepDrop(c, sk4.rep);   // heat: what the match was worth outside the score (src/30f)
      if (sk4.tru && !E.sub && c.partner) ptChem(c, win ? sk4.tru : -sk4.tru);
      rvResult(c, R2, win, mt); rvHeatAdd(c, R2, mt, koL); if (opp0) rvAdapt(R2, rvStatOf(R2, M, opp0.tid));
      var V2 = rvView(c, R2); cmNews('Rivalry: ' + (win ? 'beat ' : 'lost to ') + rvNames(V2) + '. Head-to-head now ' + R2.w + '-' + R2.l + '.' + (sk4.rep || sk4.tru ? ' Heat ' + SK4.h + ': reputation ' + (win ? '+' : '−') + sk4.rep + (sk4.tru && !E.sub && c.partner ? ', Trust ' + (win ? '+' : '−') + Math.abs(ptChemShown(c, win ? sk4.tru : -sk4.tru)) : '') + '.' : ''), true); cmFeedRival(c, V2, win, was); } }
    else if (opp0 && opp0.tid && !(exO && exO.end === 'hard')) rvEarnMaybe(c, opp0.tid);   // a rivalry is earned from results (src/30f)
    if (opp0 && opp0.tid) cmFriendAfter(c, opp0.tid, win);   // her friend on tour: a match against her, or a friendship that starts (src/30g)
    if (win) cmRepWin(c, base);
    cmAdvanceEvent(win); cmGoals(); cmAch(); save(); renderCM();
  }
  function cmAdvanceEvent(win) {
    var E = CM.ev;
    if (E.kind === 'dual') { cmFinishEvent(win ? 'dualW' : 'dualL'); return; }
    var fin = evAdvance(E, win); if (fin) cmFinishEvent(fin);
  }
  function cmFinishEvent(fin) {
    var c = CM, E = c.ev;
    var FL = Object.assign({ dualW: 'Won the dual', dualL: 'Lost the dual' }, FINL);
    var pts = wdPtsOf(E.tier, fin); c.pts += pts;
    if (fin === 'champ' && c.stage === 'youth') c.bud = (c.bud == null ? 300 : c.bud) + 50; else if (fin === 'champ' && c.stage === 'college') c.nil = (c.nil || 0) + 400;
    E.done = true; E.finish = FL[fin]; E.pts = pts; E.prize = 0;
    if (E.td) { E.prize = cmTourPrize(c, E, fin); c.money += E.prize; }
    else if (c.stage === 'pro' && E.tier !== 'olympics') { var PR = { champ: 30000, final: 18000, kob2: 14000, semi: 10000, kob3: 8000, qf: 6000, pool: 2000, early: 2000, kob4: 2000 }; E.prize = Math.round((PR[fin] || 0) * (E.tier === 'finals' ? 2 : 1) * ptSplit(c) / 0.5); c.money += E.prize; }
    var fee = ptCoachFee(c, E.prize); if (fee) { c.money -= fee; E.prize -= fee; E.fee = fee; }   // the team coach's share (Stage 4)
    if (fin === 'champ') { c.titles.push({ y: c.year, n: E.name }); c.season.titles++; }
    if (fin === 'champ' || fin === 'final') c.finals = (c.finals || 0) + 1;
    if (E.tier === 'olympics') { c.ach.olympian = c.ach.olympian || c.year; if (fin === 'champ') c.ach.gold = c.year; }
    c.season.best = cmBest(c.season.best, E.finish);
    if (!E.sub && c.partner) ptEvent(c, fin === 'champ', function (b) { return cmBest(b, E.finish); });
    c.evDone[c.year + '-' + E.w] = E.finish;
    cmWorldFinish(c, E, fin);
    cmNews(E.name + ': ' + E.finish + ' (+' + pts + ' ranking pts' + (E.prize ? ', $' + E.prize.toLocaleString() : '') + ')', fin === 'champ' || E.tier === 'olympics');
    cmRepFin(c, E, fin); cmFeed(c, E, fin);   // reputation and the feed (src/30e)
  }
  var CM_ACH = [
    ['firstwin', 'First win', 'Win a match', function (c) { return c.rec.w >= 1; }],
    ['firsttitle', 'First title', 'Win any event', function (c) { return c.titles.length >= 1; }],
    ['jrnats', 'Junior National Champion', 'Win Junior Nationals', function (c) { return c.titles.some(function (t) { return /Junior Nationals/.test(t.n); }); }],
    ['elite', 'Elite recruit', 'Sign with an Elite program', function (c) { return !!(c.school && c.school.tier === 'Elite') || !!(c.committed && c.committed.tier === 'Elite'); }],
    ['ncaa', 'Collegiate champion', 'Win the Collegiate Pairs Championship', function (c) { return c.titles.some(function (t) { return /Collegiate/.test(t.n); }); }],
    ['pro', 'Turned pro', 'Reach the pro tour', function (c) { return c.stage === 'pro'; }],
    ['protitle', 'Pro champion', 'Win a pro tour event', function (c) { return c.titles.some(function (t) { return /^(Pro Tour|Futures|Challenge|Elite16):/.test(t.n); }); }],
    ['finals', 'Tour Finals champion', 'Win the Pro Tour Finals', function (c) { return c.titles.some(function (t) { return /Tour Finals/.test(t.n); }); }],
    ['olympian', 'Summiteer', 'Play in the Summit Games', function (c) { return !!c.ach.olympian; }],
    ['gold', 'Summit gold', 'Win the Summit Games', function (c) { return !!c.ach.gold; }],
    ['no1', 'World #1', 'Reach #1 in the world', function (c) { return c.stage === 'pro' && cmRank() === 1; }],
    ['w100', '100 wins', 'Win 100 career matches', function (c) { return c.rec.w >= 100; }],
    ['sk80', 'Elite skill', 'Get any skill to 80', function (c) { return SK.some(function (k) { return c.s[k] >= 80; }); }],
    ['million', 'Millionaire', 'Earn $1,000,000 in prize money', function (c) { return c.money >= 1e6; }]
  ];
  function cmAch() { var c = CM; if (!c) return; CM_ACH.forEach(function (a) { if (!c.ach['a_' + a[0]] && a[3](c)) { c.ach['a_' + a[0]] = c.year; cmNews('Achievement unlocked: ' + a[1] + '!', true); grantUnl('cm_' + a[0]); } }); }
  function cmFlavor() {
    var c = CM; if (rnd() > 0.07) return;
    var F = [['Sunset pickup games with friends.', { mental: 4, pass: 3 }]];
    if (c.age <= 17) F.push(['Backyard pepper with Dad after dinner.', { def: 6, pass: 6 }], ['Mom filmed her serves and they broke down the video together.', { serve: 6, mental: 3 }], ['Big week of school tests. Less time on the sand.', null, -12]);
    if (c.stage === 'college') F.push(['Film session with the coaching staff.', { mental: 6, set: 4 }], ['Lifting block in the weight room.', { hit: 4, block: 2 }, -6]);
    if (c.stage === 'pro') F.push(['Sponsor photo shoot.', null, 0, 4000], ['Ran a youth clinic back home.', { mental: 6 }]);
    var f = oneOf(F), ups = f[1] ? cmGain(f[1], 1) : [];
    if (f[2]) c.energy = clamp(c.energy + f[2], 0, 100);
    if (f[3]) c.money += f[3];
    cmNews(f[0] + (ups.length ? ' (+' + ups.join(', +') + ')' : ''));
  }
  function cmBirthday() {
    var c = CM; c.age++;
    cmNews('Happy ' + cmOrd(c.age) + ' birthday, Lily!', true);
    if (c.age >= 31) { ['hit', 'block', 'def'].forEach(function (k) { c.s[k] = Math.max(1, c.s[k] - (1 + Math.floor(rnd() * 2))); }); c.s.mental = Math.min(99, c.s.mental + 1); cmNews('A step slower at the net and on defense, but smarter than ever.'); }
    ptAge(c);   // her partner ages too
    if (c.stage === 'youth') { c.pending = { type: 'partner', opts: cmPartnerChoice() }; cmNews('New club season: time to pick a ' + cmDiv(c.age) + ' partner.'); cmNewGoals(); }
    if (c.age >= 40) c.pending = { type: 'retire' };
  }
  function cmNewYear() {
    var c = CM, s = c.season;
    var y0 = c.yr0 || { s: c.s, ab: Object.keys(c.ab || {}), rank: cmRank(), ovr: cmOvr(c.s) };
    c.recap = { y: c.year, age: c.age, st: cmStageLbl(), w: s.w, l: s.l, t: s.titles, best: s.best || '-', bw: s.bw || null, s0: y0.s, s1: Object.assign({}, c.s), ab: Object.keys(c.ab || {}).filter(function (k) { return y0.ab.indexOf(k) < 0; }), rank0: y0.rank, rank1: cmRank(), chem: c.partner ? Math.round(c.partner.chem || 0) : 0, pn: c.partner ? ptView(c).name : '' };
    c.seasons.push({ y: c.year, age: c.age, st: c.stage === 'college' && c.collegeYr ? c.school.n + ' \u00b7 Year ' + c.collegeYr : cmStageLbl(), w: s.w, l: s.l, t: s.titles, best: s.best || '-', rank: cmRank(), lk: cmLookStage(c) });
    c.year++; c.week = 1; c.pts = Math.round(c.pts * 0.4);
    if (c.world) wdSeason(c.world, c.year); c.season = { w: 0, l: 0, titles: 0, best: '' };
    if (c.stage === 'youth') c.bud = Math.min(600, (c.bud == null ? 300 : c.bud) + 300);
    // (partners no longer get a free yearly bump; they grow week by week on the same XP rules as Lily)
    if (c.committed) {
      var to = c.committed; c.committed = null; c.pts = 0; cmRepStage(c);
      if (to.pro) { c.stage = 'pro'; cmNews('Lily skips college and joins the pro tour!', true); }
      else { c.stage = 'college'; c.school = to; c.collegeYr = 0; var sgn = to.tier === 'Elite' ? 1500 : to.tier === 'Strong' ? 800 : 300; c.nil = (c.nil || 0) + sgn; cmNews('Freshman year at ' + to.n + ' begins. Her first NIL deal pays ' + money(sgn) + '.', true); }
      c.pending = { type: 'partner', opts: to.pro ? cmPartnerChoice() : cmOfferMateAsk(c, to, cmPartnerChoice()) };
      cmRivals(c);
    } else if (c.stage === 'college') c.pending = { type: 'partner', opts: cmPartnerChoice() };
    if (c.stage === 'college' && c.school && c.school.sch) { var sv = Math.round(c.school.sch * CM_SCHOLAR); c.nil = (c.nil || 0) + sv; cmNews('Scholarship (' + Math.round(c.school.sch * 100) + '%): ' + money(sv) + ' the family doesn\'t spend on school goes into her NIL budget.'); }
    if (c.stage !== 'youth') cmNewGoals();
    c.lk = c.stage;   // the look follows a move up at season end; graduation switches it at once (cmTransitions)
    c.yr0 = { s: Object.assign({}, c.s), ab: Object.keys(c.ab || {}), rank: cmRank(), ovr: cmOvr(c.s) };
  }
  function cmRecapHtml() {
    var R = CM.recap; if (!R) return '';
    var gr = SK.map(function (k) { var d = (R.s1[k] || 0) - (R.s0[k] || 0); return '<div class="rcs"><span>' + SKL[k] + '</span><b class="px">' + R.s1[k] + '</b><i class="' + (d > 0 ? 'g' : d < 0 ? 'b' : '') + '">' + (d > 0 ? '+' : '') + d + '</i></div>'; }).join('');
    var o0 = SK.reduce(function (a, k) { return a + (R.s0[k] || 0); }, 0) / SK.length, o1 = SK.reduce(function (a, k) { return a + R.s1[k]; }, 0) / SK.length;
    return '<div class="story recap" role="dialog" aria-modal="true" aria-label="Season recap"><div class="stIn"><div class="rcHead"><div class="px rcY">' + R.y + ' SEASON</div><div class="rcSub">' + esc(R.st) + ' · age ' + R.age + '</div></div><div class="stBox">' +
      '<div class="rcBig"><div><b class="px">' + R.w + '-' + R.l + '</b><span>Record</span></div><div><b class="px">' + R.t + '</b><span>Titles</span></div><div><b class="px">' + esc(R.best) + '</b><span>Best finish</span></div><div><b class="px">#' + R.rank1 + '</b><span>Ranking' + (R.rank0 ? ' (was #' + R.rank0 + ')' : '') + '</span></div></div>' +
      (R.bw ? '<div class="rcRow"><span class="label">Best win</span><div>Beat ' + esc(R.bw.opp) + (R.bw.rd ? ' in the ' + esc(R.bw.rd.toLowerCase()) : '') + ' at ' + esc(R.bw.ev) + '</div></div>' : '') +
      '<div class="rcRow"><span class="label">Growth · OVR ' + Math.round(o0) + ' → ' + Math.round(o1) + '</span><div class="rcGrid">' + gr + '</div></div>' +
      '<div class="rcRow"><span class="label">New abilities</span><div>' + (R.ab.length ? R.ab.map(function (k) { return '<span class="rcAb">' + esc(ABIL[k] ? ABIL[k].n : k) + '</span>'; }).join('') : 'None this season') + '</div></div>' +
      (R.pn ? '<div class="rcRow"><span class="label">Partnership</span><div>' + esc(R.pn) + ' · chemistry ' + R.chem + '/100</div></div>' : '') +
      '<div class="stOpts"><button type="button" class="btn big gobtn" data-act="recapok">On to ' + (R.y + 1) + '</button></div></div></div></div>';
  }
  function cmTransitions() {
    var c = CM;
    if (c.stage === 'youth' && c.age >= 17 && c.week === 44 && !c.recruited) { c.recruited = true; c.pending = { type: 'recruit', opts: cmOffers() }; cmNews('College offers are in!', true); }
    if (c.stage === 'college' && c.week === 22) { c.collegeYr++; if (c.collegeYr >= 4) { c.stage = 'pro'; c.lk = 'pro'; c.pts = 0; cmRepStage(c); cmNews('Lily graduates from ' + c.school.n + ' and turns pro!', true); c.pending = { type: 'partner', opts: cmPartnerChoice() }; cmRivals(c); cmNewGoals(); } }
    if (c.stage === 'pro' && c.week === 10 && !c.pending) c.pending = { type: 'partner', opts: cmPartnerChoice() };
  }
  /* ---- fixed dice (Eli, 2026-12-09, pick 7B) ----
     Everything that happens to a career between matches draws from dice that depend only on the career so far: the world's
     seed, the week, and how many dice-drawing steps this week has already had (c.dk). So a reload can't re-roll an injury, a
     career played fast or slow is the same career, and a bug can be played again.
     A step (a week, a press, a match result) gets its dice at its first draw and takes the week's next number then, so a step
     that draws nothing (opening a tab) doesn't count, and a week is the same week whether a press or the clock asked for it.
     Matches keep their own dice (matchCtx, src/13); a watched match's seed is one draw from here. */
  function cmDice(c, run) {
    if (!c || !c.world) return run();
    var gen = null, r0 = rnd;
    rnd = function () {
      if (!gen) { var ad = cmAbsD(c), n = c.dk && c.dk.d === ad ? c.dk.n : 0; gen = srng(hashN(c.world.seed + ':' + ad + ':' + n)); c.dk = { d: ad, n: n + 1 }; }
      return gen();
    };
    try { return run(); } finally { rnd = r0; }
  }
  // the week's XP multipliers by skill: specializations, then the skills she trains with her partner (src/30a, ptShareX)
  // and, on a week together, one with her friend (src/30g, frShareX)
  function cmXpM(c) {
    var o = specXpM(c), P = frShareX(c, ptShareX(c));
    Object.keys(P).forEach(function (k) { o[k] = (o[k] || 1) * P[k]; });
    return o;
  }
  // one week passes
  function cmWeek(train, mult, quiet, G) { return cmDice(CM, function () { cmWeekRun(train, mult, quiet, G); }); }
  /* ---- saved workouts (Eli's picks 2C, 3A, Dec 15 2026): c.wo = [{ id, n: name, t: hours }], at most WO_MAX, none to start.
     Loading one copies its hours onto Train > Hours. c.woEv says what the week before an event trains: '' the usual hours,
     'taper' the built-in light week (no lifting or plyos, 40% fewer skill hours), or a workout's id. Older saves: c.trTaper
     on becomes 'taper', off or missing becomes '' (cmWoFix, once on load). ---- */
  var WO_MAX = 6;
  function cmWoFix(c) { if (!Array.isArray(c.wo)) c.wo = []; if (typeof c.woEv !== 'string') c.woEv = c.trTaper ? 'taper' : ''; }
  function cmWoById(c, id) { return (c.wo || []).filter(function (x) { return x.id === id; })[0] || null; }
  function cmWoSave(c, name) {
    cmWoFix(c); name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 20) || 'Workout ' + (c.wo.length + 1);
    var W = c.wo.filter(function (x) { return x.n.toLowerCase() === name.toLowerCase(); })[0];
    if (W) { W.n = name; W.t = trNorm(c.tr); return W; }   // the same name saves over it (a rename is a new save)
    if (c.wo.length >= WO_MAX) return null;
    var n = 1; while (cmWoById(c, 'w' + n)) n++;
    W = { id: 'w' + n, n: name, t: trNorm(c.tr) }; c.wo.push(W); return W;
  }
  function cmWoLoad(c, id) { var W = cmWoById(c, id); if (!W) return false; c.tr = trNorm(W.t); c.plan.focus = trTop(c.tr); c.plan.int = trInt(c.tr, trBudgetCM(c)); return true; }
  function cmWoDel(c, id) { cmWoFix(c); c.wo = c.wo.filter(function (x) { return x.id !== id; }); if (c.woEv === id) c.woEv = ''; }
  // this week's hours: the week before an event runs what c.woEv says
  function cmWkT(c) {
    var NX = cmNextEvent(), t = c.tr, E = typeof c.woEv === 'string' ? c.woEv : (c.trTaper ? 'taper' : ''), W;
    if (E && E !== 'taper' && NX && NX.inW === 1 && (W = cmWoById(c, E))) return trNorm(W.t);
    if (E === 'taper' && NX && NX.inW === 1) { t = Object.assign({}, t, { str: 0, plyo: 0, rec: Math.max(c.tr.rec || 0, 1.5) }); TRS.forEach(function (k) { t[k] = Math.round((c.tr[k] || 0) * 0.6 * 2) / 2; }); }
    return t;
  }
  function cmInjure(c, R) {
    var kn = R.knee >= R.shoulder; c.inj = trInjWeeks(R); c.injN = (c.injN || 0) + 1;
    cmNews('Injury: ' + oneOf(kn ? ['sore knee (jumper\'s knee)', 'heel pain from all the jumping', 'rolled an ankle', 'strained a hamstring'] : ['tweaked a shoulder', 'sore hitting shoulder', 'jammed a finger', 'tight back']) + '. Out ' + c.inj + ' week' + (c.inj > 1 ? 's' : '') + '.' + (R.over > 0 ? ' The extra hours caught up with her.' : ''), true);
  }
  /* ---- step 5 (Eli's pick 1C, first half): energy and injuries by day ----
     When a training day ends, it costs energy for its share of the week's hours and refills a seventh of the week's rest,
     and the injury dice roll for that day. A day's risk is its share of the week's risk, raised for a long day (square root
     of its hours against an even six-day week), by 1.3 after another hard day, and tripled while her energy is under 25.
     A Steady week lands where the weekly rule did. No rule runs in an event week, a rest week or while she is injured.
     Second half (Eli's go, Dec 9): the gains come by the day too (cmDayGain). Each skill trained that day gets its part of the
     week's XP (trCalc at full energy, split by the day's hours of that skill), at the energy she had that morning, with her
     partner's rate on a day they train together. Her body takes a seventh of a week's step every day. c.wd holds this week's
     progress: { w: week, e0: energy on Monday, m: days done (bits), hd: hours done, inj: day she got hurt or -1, x: XP gained
     by skill, s0: skills on Monday, b0: body on Monday }; it is cleared when the week ends. A c.wd without x (saved before
     the second half) finishes its week the old way: gains when Sunday ends. */
  var CM_B2B = 1.3;
  function cmBd0(b) { b = b || {}; return { str: b.str, vj: b.vj, spd: b.spd, cond: b.cond, wt: b.wt, h: b.h }; }
  function cmWdOf(c) { if (!c.wd || c.wd.w !== cmAbsW(c)) c.wd = { w: cmAbsW(c), e0: c.energy, m: 0, hd: 0, inj: -1, x: {}, s0: Object.assign({}, c.s), b0: cmBd0(c.bd) }; return c.wd; }
  // the month's practice, played on its first training day unless she watched it first (Train > Practice); its grade counts for the rest of the month
  // one training day's skill XP (into c.wd.x through cmGain): today's hours of each skill take their part of the week's XP
  function cmDayGain(c, W, D, d, t, e) {
    var tot = {}, i, PX = frShareX(c, ptShareX(c));   // with her partner, and one skill with her friend on a week together (src/30g)
    for (i = 0; i < 7; i++) D[i].a.forEach(function (y) { tot[y[0]] = (tot[y[0]] || 0) + y[1]; });
    var A = cmAsp(c), R = trCalc(c, t, { B: trBudgetCM(c), age: c.age, energy: 70, asp: A.asp, aspF: A.aspF, spx: specXpM(c), riskM: 1, base: 20 }), x = {};
    D[d].a.forEach(function (y) { var k = y[0]; if (R.x[k] > 0 && tot[k] > 0) x[k] = (x[k] || 0) + R.x[k] * y[1] / tot[k] * (PX[k] || 1); });
    var m = clamp(e / 70, 0.45, 1.1) * (cmPerk('coach') ? 1.1 : 1);
    var k0 = c._wk; c._wk = { xp: W.x }; try { cmGain(x, m); } finally { c._wk = k0; }
  }
  function cmDayRules(c, d) {
    if (c.retired || c.inj || c.ev || cmEvWaits(c) || trLoad(c.tr) <= 0) return;
    var W = cmWdOf(c); if (W.m & (1 << d)) return;
    W.m |= 1 << d;
    cmDice(c, function () {
      var D = cmDayPlan(c), tot = 0, i; for (i = 0; i < 7; i++) tot += D[i].h;
      var t = cmWkT(c), A = cmAsp(c), R = trCalc(c, t, { B: trBudgetCM(c), age: c.age, energy: 70, asp: A.asp, aspF: A.aspF, spx: specXpM(c), riskM: cmPerk('physio') ? 0.4 : 1, base: 20 });
      var sh = tot > 0 ? D[d].h / tot : 0, e = c.energy;
      c.energy = clamp(c.energy + 20 / 7 - R.cost * sh, 0, 100);
      if (W.x) { if (sh > 0) cmDayGain(c, W, D, d, t, e); bodyWeek(c.bd, t, c.age, null, 1 / 7); }   // today's gains, at this morning's energy
      if (sh <= 0) return;
      var p = R.risk * sh * Math.sqrt(D[d].h / (tot / 6)) * (d > 0 && D[d].k === 'hard' && D[d - 1].k === 'hard' ? CM_B2B : 1) * (c.energy < 25 ? 3 : 1);
      W.hd += D[d].h;
      if (rnd() < p * cmDiff(c, 'inj')) { W.inj = d; cmInjure(c, R); }
    });
  }
  function cmWeekRun(train, mult, quiet, G) {
    var c = CM; if (c.retired) return; c.storyAfter = null; cmBodyFix(c);
    var wd0 = c.wd && c.wd.w === cmAbsW(c) ? c.wd : null, old = !!(wd0 && wd0.m && !wd0.x);   // a week begun before daily gains
    // the days not played one by one yet (Train 1 week, Until next event, or Sunday itself) get their daily rules now, in order
    if (train) { var dNow = c.day; for (var dd = cmDay(c); dd < 7; dd++) { c.day = dd; cmDayRules(c, dd); } c.day = dNow; }
    cmGrow(c);   // after the days, so a week grows the same whether it was played day by day or at once
    var shN = null, WD = c.wd && c.wd.w === cmAbsW(c) && c.wd.m ? c.wd : null, hurt = !!(WD && WD.inj >= 0), daily = !!(WD && WD.x);
    if (c.inj > 0 && !hurt) { c.inj--; c.energy = clamp(c.energy + 25, 0, 100); bodyWeek(c.bd, { rec: 2 }, c.age); if (!c.inj) cmNews('Cleared to play again.'); }
    else if (train) {
      var e0 = WD ? WD.e0 : c.energy; shN = ptShareDays(c, cmDayPlan(c)).filter(Boolean).length;   // days with her partner (Rhythm, src/30a)
      c._wk = { xp: daily ? WD.x : {}, s0: daily ? WD.s0 : Object.assign({}, c.s), e0: e0, pj: c.proj, pp: c.proj ? (c.prog[c.proj] || 0) : 0 };
      var B = trBudgetCM(c), t = cmWkT(c);
      if (hurt) { var Th = trLoad(c.tr), fr = Th > 0 ? clamp(WD.hd / Th, 0, 1) : 0, tf = {}; TRK.forEach(function (k) { tf[k] = (t[k] || 0) * fr; }); t = tf; }   // hurt mid-week: only the hours she trained count
      var f = trTop(t); c.plan.focus = trTop(c.tr); c.plan.int = trInt(c.tr, B);
      var A = cmAsp(c), R = trCalc(c, t, { B: B, age: c.age, energy: e0, asp: A.asp, aspF: A.aspF, spx: cmXpM(c), riskM: cmPerk('physio') ? 0.4 : 1, base: 20 });
      var ups, bdd;
      if (daily) {   // the days already gave the gains: report them, and rest the body on the days lost to an injury
        ups = SK.filter(function (k) { return c.s[k] > WD.s0[k]; }).map(function (k) { return SKL[k] + ' ' + c.s[k]; });
        for (var dl = 0; dl < 7; dl++) if (!(WD.m & (1 << dl))) bodyWeek(c.bd, { rec: 2 }, c.age, null, 1 / 7);
        bdd = {}; Object.keys(WD.b0).forEach(function (k) { bdd[k] = c.bd[k] - WD.b0[k]; });
      } else {
        ups = cmGain(R.x, clamp(e0 / 70, 0.45, 1.1) * (mult || 1) * (cmPerk('coach') ? 1.1 : 1));
        bdd = bodyWeek(c.bd, t, c.age);
      }
      abCareerFix(c, 'Lily'); abWeek(c, f === 'def' || (t.def || 0) >= B * 0.2 ? 'def' : 'balanced', clamp(R.sh / B, 0, 1.4) * 0.75 * (mult || 1) * (cmPerk('coach') ? 1.5 : 1), 'Lily', cmNews, cmAbToast, t);
      abAnnounce(c, 'Lily', cmNews, function (ks) { try { cmToast('<span class="px tl">READY TO LEARN</span><span class="up">' + ks.map(function (k) { return ABIL[k].n; }).join(', ') + '</span>', 'lvl'); } catch (x) {} });
      if (!WD) c.energy = clamp(c.energy + R.dE, 0, 100);   // with daily rules the days already spent and refilled it
      var W0 = c._wk, PF2 = null;
      c.lastWk = { y: c.year, w: c.week, xp: W0.xp, s0: W0.s0, e0: W0.e0, e1: c.energy, int: c.plan.int, focus: f, g: PF2 ? PF2.g : null, mult: mult || 1, watched: !!(G && !quiet && G.S && G.fresh),
        pj: W0.pj, pa: W0.pp, pb: W0.pj ? (c.prog[W0.pj] != null ? c.prog[W0.pj] : ABIL[W0.pj].wk) : 0, learned: W0.pj && !c.proj && c.ab[W0.pj] > 0, hrs: Math.round(R.L * 2) / 2, B: B, risk: R.risk, bd: bdd, taper: t !== c.tr };
      c._wk = null;
      if (ups.length) cmNews('Training: +' + ups.join(', +'));
      if (cmPerk('physio')) c.energy = clamp(c.energy + 6, 0, 100);
      if (!WD && rnd() < R.risk * cmDiff(c, 'inj')) cmInjure(c, R);
    } else { c.energy = clamp(c.energy + 12, 0, 100); bodyWeek(c.bd, c.ev && c.ev.log && c.ev.log.length ? { hit: 1, block: 0.6, def: 0.8, pass: 0.6, serve: 0.4, set: 0.5, sand: 0.5 } : {}, c.age); }
    if (train && shN != null) cmFriendWeek(c);   // a training week with her friend: counted, and a scouting note traded (src/30g)
    ptWeek(c, shN); cmStepNews(c);   // her partner: chemistry and training (src/30a), and a named step reached (Stage 5)
    cmRepWeek(c);   // reputation: sponsor and NIL money, then this week's fade (src/30e)
    if (train && ptLeaveDue(c, cmPickIn(c)) && ptLeaveRoll(c, ptLeaveWhy(c, cmOvr(c.s)))) cmLeaveAsk(c);   // she may want to move on (3B)
    cmFlavor(); cmGoals();
    var oe = ptOwnEnds(c); if (oe) cmNews(cmOwnEndT(c, oe));   // her own story ends (src/31a): a line in the inbox, no question
    if (train) cmChoiceMaybe();
    cmWorldWeek(c);
    rvWeek(c);   // her rivals: a new partner, a rivalry that cooled (src/30f)
    frWeek(c);   // her friend: still playing, still at her level (src/30g)
    c.ev = null; c.wd = null; c.week++; c.day = 0;
    if (c.week > 52) cmNewYear();
    if (c.week === CM_BDAY) cmBirthday();
    cmTransitions(); specMaybe(c);
    cmWk0(c);
  }
  // where energy, health and money stood when this week began: the top bar's small bars show the change since (Eli, Dec 16, 2C).
  // Only the bar reads it; a save without it shows no change until the next week starts.
  function cmWk0(c) { c.wk0 = { w: cmAbsW(c), e: Math.round(c.energy), m: cmShopCfg(c).bal, inj: c.inj || 0 }; }
