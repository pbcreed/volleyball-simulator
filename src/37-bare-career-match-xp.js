  /* ================= Bare's Career: rec ladder + real life ================= */
  var EC_DIV = [{ k: 'B', base: 33 }, { k: 'BB', base: 42 }, { k: 'A', base: 51 }, { k: 'AA', base: 59 }, { k: 'Open', base: 67 }];
  var EC_PLAN = {
    beach: { l: 'Beach-heavy', d: 'Open gym, extra reps, the gym and sand sprints.', xp: 20, fam: -5, work: -1, e: -12 },
    bal: { l: 'Balanced', d: 'A couple of sessions, home for dinner.', xp: 12, fam: 1, work: 2, e: -2 },
    fam: { l: 'Family first', d: 'Prez and Lily get the week. One quick session.', xp: 4, fam: 8, work: 1, e: 8 },
    work: { l: 'Work catch-up', d: 'Paperwork, planning, emails. Minimal volleyball.', xp: 2, fam: -1, work: 9, e: -4 },
    rest: { l: 'Rest', d: 'No volleyball. Recover.', xp: 0, fam: 3, work: 1, e: 18 }
  };
  var EC_SUMMER = function (w) { return w >= 23 && w <= 32; };   // quieter season: more time, less work pressure
  var ecTab = 'home', ecBusy = false, EC = null;
  try { ecTab = localStorage.getItem('eli-ec-tab') || 'home'; } catch (e) {}
  function ecOvr(s) { return SK.reduce(function (a, k) { return a + s[k]; }, 0) / SK.length; }
  function ecDiv() { return EC_DIV[EC.div]; }
  function ecWk() { var d = new Date(); return Math.min(52, Math.max(1, Math.ceil(((d - new Date(d.getFullYear(), 0, 1)) / 864e5 + 1) / 7))); }
  // Bare's Rec Career achievements; each one unlocks wardrobe items (see LOCKS)
  var EC_ACH = [['firstwin', 'First Rec win', 'Win a match in the Rec Career'], ['title', 'Tournament champ', 'Win a Rec tournament'], ['promo', 'Moving up', 'Move up a Rec level'],
    ['kob', 'King of the Beach', 'Win a King of the Beach event'], ['comeback', 'Through the contenders', 'Win a double-elimination event after dropping to the contenders bracket'], ['fours', 'Boombox champs', 'Win the Boombox Coed 4s'],
    ['league', 'Winning league season', 'Finish a league season above .500 (at least 5 league matches)'], ['balance', 'Family first', 'End a year with Family and Work both at 60 or more'],
    ['state', 'State champion', 'Win the State Championship'], ['w50', 'Fifty wins', 'Win 50 Rec matches'], ['open', 'Open player', 'Reach the Open level']];
  var EC_UNL = { fours: 'ec_4s' };
  function ecAchieve(id) { var c = EC; if (!c) return; c.ach = c.ach || {}; if (c.ach[id]) return; c.ach[id] = c.year; var A = EC_ACH.filter(function (a) { return a[0] === id; })[0]; if (A) ecNews('Achievement unlocked: ' + A[1] + '!', true); grantUnl(EC_UNL[id] || 'ec_' + id); }
  function ecAchSync() { var c = EC; if (!c) return; c.ach = c.ach || {};
    var q = function (id, ok) { if (ok && !c.ach[id]) { c.ach[id] = c.year; grantUnl(EC_UNL[id] || 'ec_' + id, true); } };
    q('firstwin', c.rec.w > 0); q('title', c.titles.length > 0); q('promo', c.promos && c.promos.length > 0); q('w50', c.rec.w >= 50); q('open', c.div >= EC_DIV.length - 1);
    q('state', c.titles.some(function (t) { return /State Championship/.test(t.n); })); q('fours', c.titles.some(function (t) { return /Boombox/.test(t.n); })); q('kob', c.titles.some(function (t) { return /King of the Beach/.test(t.n); }));
  }
  function ecNew(age) {
    var s = {}, cap = {}, xp = {};
    SK.forEach(function (k) { s[k] = clamp(Math.round(eli[k]), 5, 95); cap[k] = clamp(s[k] + 10 + Math.floor(rnd() * 8), 20, 96); xp[k] = 0; });
    var o = ecOvr(s), dv = 0; EC_DIV.forEach(function (d, i) { if (o >= d.base - 1) dv = i; });
    var crew = C.roster.map(function (m) { return m.id; });
    var o2 = { v: 1, age: age, year: new Date().getFullYear(), week: ecWk(), s: s, cap: cap, xp: xp, energy: 80, fam: 70, work: 70, plan: 'bal', focus: 'balanced', div: dv, divPts: 0, partner: crew.indexOf('tavren') >= 0 ? 'tavren' : crew[0] || null, chem: {}, rec: { w: 0, l: 0 }, league: { w: 0, l: 0 }, season: { w: 0, l: 0, titles: 0 }, titles: [], seasons: [], news: [], ev: null, evDone: {}, pending: null, lastChoice: null, promos: [] };
    abCareerFix(o2, 'Bare', eli); o2.g = 'm'; o2.realOn = true; o2.bd = JSON.parse(JSON.stringify(C.eliBody || eliBodyDefault())); o2.tr = realAvgHours() || trPreset('bal', 6); return o2;
  }
  function ecMate(id) { return C.roster.filter(function (m) { return m.id === id; })[0] || null; }
  function ecAgeMult(a) { return a < 26 ? 1 : a < 30 ? 0.9 : a < 35 ? 0.8 : a < 40 ? 0.62 : 0.45; }
  function ecMatchMul() { var c = EC, E = c.ev; return clamp(1 + (((E && E.base) || ecOvr(c.s)) - ecOvr(c.s)) / 14, 0.45, 2.2); }
  function ecGain(x, mult, tgt) {
    var c = EC, T = tgt || c, ups = [];
    SK.forEach(function (k) {
      if (!x[k] || x[k] <= 0) return;
      var capM = clamp((T.cap[k] - T.s[k]) / 14, 0.08, 1), before = T.s[k], add = x[k] * mult * ecAgeMult(c.age) * capM;
      T.xp[k] += add; if (tgt && tgt.log) tgt.log[k] = (tgt.log[k] || 0) + add;
      while (T.xp[k] >= cmNeed(T.s[k]) && T.s[k] < 99) { T.xp[k] -= cmNeed(T.s[k]); T.s[k]++; }
      if (T.s[k] > before) ups.push(SKL[k] + ' ' + T.s[k]);
    });
    return ups;
  }
  /* ---- match XP, rally by rally: the same steps run live in the log and for real after the match ---- */
  var XPF = {
    cm: { lin: function (st) { return { serve: st.sva * 0.8 + st.ace * 3 + st.se, pass: st.rec * 1.1 + st.sre * 2.5, set: st.sa * 0.9 + st.sg * 0.8 + st.bhe * 2, hit: st.att * 0.8 + st.k * 2.5 + st.ae * 1.2, block: st.blk * 5 + (st.nf || 0) * 2, def: st.dig * 1.6 + (st.gd || 0) * 3, mental: 0 }; },
      bonus: function (M, st) { var close = M.sets.filter(function (q) { return Math.abs(q[0] - q[1]) <= 3; }).length, b = { pass: (st.prn ? st.pr / st.prn : 0) * 3, block: 3, mental: 5 + (M.res === 'W' ? 3 : 0) + close * 3 + (M.line.rattled || 0) * 2 };
        M.rallies.forEach(function (r) { if (r.krx) Object.keys(r.krx).forEach(function (k) { b[k] = (b[k] || 0) + r.krx[k]; }); });   // key rallies she played (src/22, krXpMark)
        return b; } },
    ec: { lin: function (st) { return { hit: (st.k * 1.2 + st.att * 0.15 + st.ae * 0.6) / 2, def: (st.dig * 1.4 + (st.gd || 0) * 2) / 2, serve: (st.ace * 3 + st.se * 0.6) / 2, block: (st.blk * 3 + (st.nf || 0)) / 2, set: (st.ast * 0.8 + st.bhe) / 2, pass: (st.rec * 0.25 + st.sre * 1.5) / 2, mental: 0 }; },
      bonus: function (M) { return { serve: 1, set: 0.5, pass: 0.5, mental: ((M.res === 'W' ? 6 : 3) + (M.line.rattled || 0) * 2) / 2 }; } }
  };
  function xpSrc(kind) {
    if (kind === 'cm') return { o: CM, G: cmGain, F: XPF.cm, i: 0 };
    if (kind === 'ec') return { o: EC, G: ecGain, F: XPF.ec, i: 0 };
    var i = +String(kind).slice(4) || 0, p = C.idle.duo[i];
    return { o: p, G: function (x, mult, tgt) { return idleGain(p, x, mult, tgt); }, F: XPF.cm, i: i };
  }
  function xpSteps(M, kind, fn) {
    var X = xpSrc(kind), F = X.F, prev = F.lin(ZST());
    M.rallies.forEach(function (r, i) { var cur = F.lin(r.box[0][X.i]), d = {}; SK.forEach(function (k) { d[k] = (cur[k] || 0) - (prev[k] || 0); }); prev = cur; fn(d, i); });
    fn(F.bonus(M, M.us[X.i].st), M.rallies.length);
  }
  function xpApply(M, kind, mult) {
    var X = xpSrc(kind), src = X.o, G = X.G, s0 = Object.assign({}, src.s);
    xpSteps(M, kind, function (d) { G(d, mult); });
    return SK.filter(function (k) { return src.s[k] > s0[k]; }).map(function (k) { return SKL[k] + ' ' + src.s[k]; });
  }
  function xpTrack(M, kind, mult) {
    var X = xpSrc(kind), src = X.o, G = X.G, T = { s: Object.assign({}, src.s), xp: Object.assign({}, src.xp), cap: src.cap }, out = [];
    xpSteps(M, kind, function (d) { var b = Object.assign({}, T.s); T.log = {}; G(d, mult, T); out.push({ add: T.log, ups: SK.filter(function (k) { return T.s[k] > b[k]; }).map(function (k) { return { k: k, from: b[k], to: T.s[k] }; }), s: Object.assign({}, T.s), xp: Object.assign({}, T.xp) }); });
    return out;
  }
  function ecStress() { return EC.fam < 30 || EC.work < 30; }
  // the season: league nights and division tournaments from April to October
  function ecEvents() {
    var c = EC, d = ecDiv(), ev = [], T = { 18: ['Spring Open', 'pool'], 22: ['Lake Classic (King of the Beach)', 'kotb'], 26: ['Sand Slam', 'double'], 30: ['Summer Smash', 'cap'], 34: ['Dog Days Open', 'pool'], 38: ['Boombox Coed 4s', 'pool', 1] };
    for (var w = 15; w <= 39; w++) {
      if (T[w]) ev.push({ w: w, name: d.k + ' ' + T[w][0], kind: 'tourney', base: d.base, tier: 'local', fmt: T[w][1], n4: !!T[w][2], rounds: evRounds(T[w][1], 4) });
      else ev.push({ w: w, name: 'League night', kind: 'league', base: d.base - 3, tier: 'league' });
    }
    ev.push({ w: 41, name: d.k + ' State Championship', kind: 'tourney', base: d.base + 3, tier: 'regional', fmt: 'double', rounds: evRounds('double', 5), need: true });
    return ev;
  }
  function ecEventNow() { var c = EC; if (c.evDone[c.year + '-' + c.week]) return null; var E = ecEvents().filter(function (e) { return e.w === c.week; })[0]; if (!E) return null; E.q = !c.inj && (!E.need || c.season.w >= 8 || c.titles.some(function (t) { return t.y === c.year; })); return E; }
  function ecNextEvent() { var c = EC, E = ecEvents().filter(function (e) { return e.w > c.week && e.kind === 'tourney'; })[0]; return E ? { name: E.name, inW: E.w - c.week } : null; }
  function ecBodyFix(c) {
    if (!c) return; c.g = 'm';
    if (!c.bd || !c.bd.h) c.bd = JSON.parse(JSON.stringify(C.eliBody || eliBodyDefault()));
    if (REAL && REAL.wt) c.bd.wt = REAL.wt;   // weigh-ins come from the Quest Log
    if (!c.tr) c.tr = trFromOld(c.focus, c.plan === 'rest' ? 'rest' : 'normal', ecBudget(c));
  }
  function ecWeek(train) {
    EC.storyAfter = null; var c = EC, P = EC_PLAN[c.plan] || EC_PLAN.bal, sum = EC_SUMMER(c.week); ecBodyFix(c);
    if (c.inj > 0) { c.inj--; train = false; if (!c.inj) ecNews('Body: healthy again and back on the sand.'); }
    if (train) {
      // a week Bare actually logged plays out as it happened; otherwise the sliders decide
      var RW = ecRealOn(c) ? realWeek(c.year, c.week) : null, B = ecBudget(c), t = RW ? RW.tr : c.plan === 'rest' ? trPreset('rest', 0) : c.tr;
      var R = trCalc(c, t, { B: Math.max(1, RW ? Math.max(B, trLoad(t)) : B), age: c.age, energy: c.energy, base: 22 });
      var mult = clamp(c.energy / 70, 0.5, 1.1) * (ecStress() ? 0.8 : c.fam >= 50 && c.work >= 50 ? 1.08 : 1);
      var ups = ecGain(R.x, mult); if (ups.length) ecNews('Training: +' + ups.join(', +'));
      var bdd = bodyWeek(c.bd, t, c.age, { wtFixed: !!(REAL && REAL.wt) }); if (REAL && REAL.wt) c.bd.wt = REAL.wt;
      abCareerFix(c, 'Bare', eli); abWeek(c, trTop(t) === 'def' ? 'def' : 'balanced', clamp(R.sh / 6, 0, 1.4) * 0.7 * (sum ? 1.1 : 1), 'Bare', ecNews); abAnnounce(c, 'Bare', ecNews);
      c.energy = clamp(c.energy + R.dE + (c.plan === 'fam' || c.plan === 'rest' ? 4 : 0), 0, 100);
      var ov = RW ? 0 : R.over;   // hours past the budget come out of family and work time
      c.fam = clamp(c.fam + P.fam - 1 - ov * 1.5, 0, 100);
      c.work = clamp(c.work + P.work - (sum ? 0 : 2) - ov, 0, 100);
      c.lastWk = { y: c.year, w: c.week, hrs: Math.round(R.L * 2) / 2, B: B, real: !!RW, bd: bdd, risk: R.risk };
      if (RW) ecNews('Real week: ' + (Math.round(R.L * 2) / 2) + ' h logged (' + Object.keys(RW.n).filter(function (k) { return REAL_MAP[k]; }).map(function (k) { return RW.n[k] + ' ' + k; }).join(', ') + ').');
      else if (rnd() < R.risk) { var kn = R.knee >= R.shoulder; c.inj = 1 + Math.floor(rnd() * (kn ? 3 : 2)); ecNews('Body: ' + oneOf(kn ? ['knees are barking', 'tweaked an ankle in the sand', 'sore heel after a jump-heavy week'] : ['sore hitting shoulder', 'tight lower back', 'jammed a finger']) + '. Out ' + c.inj + ' week' + (c.inj > 1 ? 's' : '') + '.', true); }
    } else { c.energy = clamp(c.energy + 10, 0, 100); c.fam = clamp(c.fam - 1, 0, 100); c.work = clamp(c.work - (sum ? 0 : 2), 0, 100); bodyWeek(c.bd, c.ev ? { hit: 0.6, def: 0.5, pass: 0.4, block: 0.3, serve: 0.3, set: 0.3 } : {}, c.age, { wtFixed: !!(REAL && REAL.wt) }); }
    if (c.week === 23) ecNews('Work is quieter this summer. More time for the beach!', true);
    if (c.week === 33) ecNews('The busy season starts. Work picks up again.', true);
    if (c.fam < 30 && rnd() < 0.3) ecNews('Family time has been thin lately. A Family first week would help.');
    if (c.work < 30 && rnd() < 0.3) ecNews('The backlog is growing. A Work catch-up week would help.');
    if (train) ecChoiceMaybe();
    c.ev = null; c.week++;
    if (c.week > 52) ecNewYear();
  }
  function ecNewYear() {
    var c = EC; c.seasons.push({ y: c.year, div: ecDiv().k, w: c.season.w, l: c.season.l, t: c.season.titles });
    if (c.league && c.league.w + c.league.l >= 5 && c.league.w > c.league.l) ecAchieve('league'); if (c.fam >= 60 && c.work >= 60) ecAchieve('balance');
    var sw = c.season.w, sl = c.season.l;
    if (c.div > 0 && sw + sl >= 10 && sw / (sw + sl) < 0.35) { c.div--; c.divPts = 0; ecNews('Rating lapsed: after a rough season Bare is back to ' + EC_DIV[c.div].k + '. Time to earn it again.', true); }
    c.year++; c.week = 1; c.age++; c.season = { w: 0, l: 0, titles: 0 }; c.league = { w: 0, l: 0 };
    if (c.age >= 38) { ['def', 'hit'].forEach(function (k) { if (rnd() < 0.5) c.s[k] = Math.max(5, c.s[k] - 1); }); }
    ecNews('Happy New Year! Bare is ' + c.age + '. The ' + ecDiv().k + ' season starts in April.', true);
  }
  function ecUntil() { var c = EC, n = 0; while (n++ < 60) { ecWeek(true); if (c.pending || ecEventNow()) break; } }
  // ---- life moments ----
  var EC_CHOICES = [
    { w: 'Tavren', t: 'Saturday 7am doubles at the courts?', o: [["I'm in", { x: { all: 3 }, fam: -3, e: -6, ch: 5 }, 'Early sand session with Tavren.'], ['Sleep in', { e: 8, fam: 2 }, 'Slept in and made pancakes.']] },
    { w: 'Prez', t: 'Family beach day this weekend? Lily loves the sand.', o: [["Let's go", { fam: 10, x: { pass: 4 }, e: 4 }, 'Family beach day. Lily ate a little sand.'], ['Tournament prep instead', { x: { all: 4 }, fam: -5 }, 'Skipped the beach day to get reps in.']] },
    { w: 'Work', t: 'Meetings run late all week.', busySeason: true, o: [['Stay on top of it', { work: 8, e: -8 }, 'Meetings went well. Tired, though.'], ['Leave on time', { fam: 4, work: -5 }, 'Left on time every day.']] },
    { w: 'Work', t: 'Open gym tonight, but there is a lot of paperwork.', busySeason: true, o: [['Open gym', { x: { hit: 6, block: 4 }, work: -5 }, 'Great open gym. The paperwork can wait... right?'], ['Catch up', { work: 7 }, 'Paperwork done. Inbox zero, almost.']] },
    { w: 'League', t: 'A league team needs a sub tonight.', o: [['Sub in', { x: { all: 2, mental: 4 }, fam: -3, e: -6 }, 'Subbed in and got some good touches.'], ['Pass', { e: 4, fam: 2 }, 'Stayed home.']] },
    { w: 'Prez', t: 'Date night this week?', o: [['Date night', { fam: 9, e: 3 }, 'Date night. Worth it.'], ['Rain check', { x: { def: 4 }, fam: -4 }, 'Rain check on date night.']] },
    { w: 'Tavren', t: 'Want to film our games and break them down?', o: [['Film session', { x: { mental: 10 }, ch: 4, fam: -2 }, 'Film night with Tavren. Spotted a few habits.'], ['Nah', { e: 3 }, 'Skipped the film.']] },
    { w: 'Coach', t: 'A local pro is running a Saturday clinic ($40).', o: [['Sign up', { x: { set: 6, serve: 6 }, fam: -3, e: -5 }, 'The clinic was worth it. New serve toss.'], ['Skip it', { fam: 2 }, 'Skipped the clinic.']] },
    { w: 'Prez', t: "Lily wants to 'play volleyball' with Dad in the backyard.", o: [['Of course', { fam: 8, x: { pass: 2 } }, 'Backyard volleyball with Lily. Best rally of the week.'], ['After practice', { x: { all: 2 }, fam: -2 }, 'Played with her after practice.']] },
    { w: 'Body', t: 'Your knees are barking after a heavy week.', o: [['Ice and rest', { e: 14 }, 'Iced, stretched, rested.'], ['Push through', { x: { def: 6 }, inj: [0.25, 2] }, 'Pushed through it.']] }
  ];
  function ecChoiceMaybe() {
    var c = EC; if (c.pending || c.inj || rnd() > 0.14) return;
    var pool = EC_CHOICES.map(function (q, i) { return i; }).filter(function (i) { return i !== c.lastChoice && !(EC_CHOICES[i].busySeason && EC_SUMMER(c.week)); });
    var id = oneOf(pool); c.lastChoice = id; c.pending = { type: 'choice', id: id };
  }
  function ecApplyFx(fx) {
    var c = EC, out = [];
    if (fx.e) c.energy = clamp(c.energy + fx.e, 0, 100); if (fx.fam) c.fam = clamp(c.fam + fx.fam, 0, 100); if (fx.work) c.work = clamp(c.work + fx.work, 0, 100);
    if (fx.x) { var x = {}; Object.keys(fx.x).forEach(function (k) { if (k === 'all') SK.forEach(function (s2) { x[s2] = (x[s2] || 0) + fx.x.all; }); else x[k] = (x[k] || 0) + fx.x[k]; }); var ups = ecGain(x, 1); if (ups.length) out.push('+' + ups.join(', +')); }
    if (fx.ch && c.partner) c.chem[c.partner] = clamp((c.chem[c.partner] || 0) + fx.ch, 0, 100);
    if (fx.inj && rnd() < fx.inj[0]) { c.inj = fx.inj[1]; out.push('Tweaked something: out ' + c.inj + ' weeks.'); }
    return out;
  }
  // ---- matches ----
  function ecGP() {
    if (!EC.gp) EC.gp = { serve: 'weak', tg1: 'pass', tg2: 'mental', off: 'balanced', def: 'read', blocker: 'best', setStyle: 'auto', opt: 'sometimes', to: 'auto' };
    var g = EC.gp; if (!Array.isArray(g.tgs)) g.tgs = planTgs(g).slice(); if (!Array.isArray(g.calls)) g.calls = [g.def || 'read'];
    return g;
  }
  function ecPlanHtml() {
    var g = ecGP(), pm = ecMate(EC.partner);
    priReg('ec-tgs', function () { return ecGP().tgs; }, function (L) { ecGP().tgs = L; save(); }, renderEC);
    priReg('ec-calls', function () { return ecGP().calls; }, function (L) { ecGP().calls = L; save(); }, renderEC);
    var sel = function (key, opts) { return '<label class="lk"><span>' + opts[0] + '</span><select data-ecgp="' + key + '">' + opts[1].map(function (o) { return '<option value="' + o[0] + '"' + (g[key] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; };
    return '<section class="panel"><details class="fold" open><summary><span class="ptitle px">' + icon('gear', 12) + ' GAME PLAN</span></summary><div class="mini">How Bare and ' + esc(pm ? pm.name : 'his partner') + ' play. You can also change it mid-match with the Game plan button.</div><div class="srgrid">' +
      GP_KEYS.map(function (k) { return sel(k[0], CM_PSOPT[k[1]]); }).join('') + sel('blocker', ['Who takes the net', [['best', 'Better blocker takes the net'], ['p0', 'Bare takes the net'], ['p1', (pm ? pm.name : 'Partner') + ' takes the net']]]) +
      priHtml('ec-tgs', 'Serve targets', TG_ITEMS, g.tgs, { share: tgShare(g.tgs.length), foot: 'The other ' + Math.round((1 - tgShare(g.tgs.length)) * 100) + '%: anywhere.' }) + priHtml('ec-calls', 'Block calls', CALL_ITEMS, g.calls, { foot: 'Each call is used about 85% of the time it comes up.' }) + '</div><div class="mini">' + PRI_NOTE + ' Bare\'s own shot and serve priorities are on his player card in the Simulator.</div></details></section>';
  }
  function ecMe() { var c = EC, f = clamp(0.86 + c.energy / 700, 0.86, 1) * (ecStress() ? 0.96 : 1), p = { name: 'Bare', isEli: true, look: C.eliLook, sr: C.eliSR, atk: C.eliATK, g: 'm', bd: c.bd || C.eliBody || null }; SK.forEach(function (k) { p[k] = clamp(Math.round(c.s[k] * f), 1, 99); });
    var RF = realForm(c.year, c.week); if (RF) { SK.forEach(function (k) { if (RF[k]) p[k] = clamp(p[k] + Math.round(RF[k]), 1, 99); }); if (RF._e) p._frM = 1 - 0.06 * RF._e; }   /* real form: recent game ratings, never his permanent stats */ abCareerFix(c, 'Bare', eli); p.ab = c.ab; p.abRef = c.ab; p.ds = c.ds; p.abNote = ecAbNote; return p; }
  function ecAbNote(k, th) { ecNews(th >= 1 ? 'Bare has mastered the ' + ABIL[k].n.toLowerCase() + '.' : ABIL[k].n + ' is getting reliable (' + Math.round(th * 100) + '%).', th >= 1); }
  function ecPartner() { var m = ecMate(EC.partner); if (!m) return null; return Object.assign({}, m, { g: guessG(m), sr: cleanSR(m.sr), atk: cleanATK(m.atk), isEli: false }); }
  function ecEnter() {
    var c = EC, N = ecEventNow(); if (!N || !N.q) return;
    c.ev = { name: N.name, kind: N.kind, base: N.base, tier: N.tier, fmt: N.fmt, n4: N.n4, rounds: N.kind === 'league' ? ['Match'] : N.rounds, ri: 0, log: [], done: false, w: N.w };
  }
  function ecPlay(watch) {
    var c = EC, E = c.ev; if (!E || E.done) return;
    var pp = ecPartner(); if (!pp) { ecNews('Add players to your roster in the Simulator tab to have a partner.'); return; }
    var rd = E.rounds[E.ri], base = E.base + (CM_RB[rd] || 0) + (rnd() * 4 - 2);
    var n4 = !!E.n4, fmtN = n4 ? 4 : 2, oppN = oneOf(CM_LAST) + ' / ' + oneOf(CM_LAST) + (n4 ? ' / ' + oneOf(CM_LAST) + ' / ' + oneOf(CM_LAST) : ''), them = makeOpp(clamp(base * TVK, 0.5, 13), fmtN, oppN, { g: n4 ? 'mix' : 'm' }), idn = n4 ? null : pickIdn(base * TVK); applyIdn(them, idn, true);
    if (E.fmt === 'kotb') { pp = makeOpp(clamp(base * TVK, 0.5, 13), 1, oneOf(SIM_FIRST) + ' ' + oneOf(CM_LAST))[0]; pp.isEli = false; }   // King of the Beach: a stranger for a partner every game
    var us = [ecMe(), pp];
    if (n4) C.roster.filter(function (m) { return m.id !== EC.partner; }).slice(0, 2).forEach(function (m) { us.push(Object.assign({}, m, { g: guessG(m), sr: cleanSR(m.sr), atk: cleanATK(m.atk), isEli: false })); });
    while (us.length < fmtN) { var fill = makeOpp(clamp(base * TVK, 0.5, 13), 1, oneOf(SIM_FIRST), { g: us.filter(function (q) { return q.g === 'f'; }).length < 1 || rnd() < 0.5 ? 'f' : 'm' })[0]; fill.isEli = false; us.push(fill); }
    var chem = Math.round(c.chem[c.partner] || 0), fb = Math.floor(chem / 25);
    if (fb && E.fmt !== 'kotb') us.slice(0, 2).forEach(function (p) { p.mental = clamp(p.mental + fb, 1, 99); p.set = clamp(p.set + fb, 1, 99); });
    var len = evLen(E), stk = evStakes(E); rd = evRd(E);
    var plan = Object.assign({ net: NETS.m, chem: chem, big: stk.big, venue: /State Championship|Boombox/.test(E.name) ? 'gym' : 'beach' }, ecGP()); plan.tgs = plan.tgs.slice(); plan.calls = plan.calls.slice(); plan.opp = idnPlan(idn, them);
    if (watch) {
      ecBusy = true; renderEC();
      launchMatch({ xp: { kind: 'ec', mult: ecMatchMul(), who: 'Bare' }, slot: 'ecArenaSlot', crowd: E.kind === 'league' ? 0.9 : rd === 'Final' ? 0.55 : 0.75, us: us, them: them, fmt: fmtN, len: len, plan: plan, usLabel: us.map(function (p) { return p.name.split(' ')[0]; }).join(' + '), themLabel: oppN + (idn ? ' · ' + OPP_ID[idn].n : '') + ' (' + E.name + (E.kind === 'league' ? '' : ' · ' + rd) + ')', evName: E.name,
        onPlan: function (pl) { var g = ecGP(); GP_KEYS.forEach(function (k) { g[k[0]] = pl[k[0]]; }); g.tgs = planTgs(pl).slice(); g.calls = planCalls(pl).slice(); g.blocker = pl.blocker; save(); }, onDone: function (M) { ecBusy = false; ecAfter(M); save(); renderEC(); } });
    } else { ecAfter(simMatch(us, them, fmtN, plan, len)); save(); renderEC(); }
  }
  function ecAfter(M) {
    var c = EC, E = c.ev, win = M.res === 'W', me = M.us[0].st, rd = evRd(E);
    if (win) { ecAchieve('firstwin'); if (c.rec.w + 1 >= 50) ecAchieve('w50'); }
    var ups = xpApply(M, 'ec', ecMatchMul());   // playing up teaches more (learn by doing)
    c.rec[win ? 'w' : 'l']++; c.season[win ? 'w' : 'l']++; if (E.kind === 'league') c.league[win ? 'w' : 'l']++;
    c.energy = clamp(c.energy - 7, 0, 100); if (c.partner) c.chem[c.partner] = clamp((c.chem[c.partner] || 0) + (win ? 2 : 1), 0, 100);
    var sets = M.sets.map(function (s2) { return s2[0] + '-' + s2[1]; }).join(', ');
    E.log.push({ rd: rd, res: win ? 'W' : 'L', sets: sets });
    ecNews((E.kind === 'league' ? 'League night' : E.name + ' · ' + rd) + ': ' + (win ? 'won ' : 'lost ') + sets + '.' + (ups.length ? ' +' + ups.join(', +') : ''));
    if (E.kind === 'league') ecFinish(win ? 'Won' : 'Lost');
    else { var fin = evAdvance(E, win); if (fin) ecFinish(FINL[fin]); }
  }
  function ecFinish(f) {
    var c = EC, E = c.ev; E.done = true; E.finish = f; c.evDone[c.year + '-' + c.week] = true;
    if (E.kind !== 'tourney') return;
    if (f === 'Champion') { ecAchieve('title'); if (E.n4) ecAchieve('fours'); if (E.fmt === 'kotb') ecAchieve('kob'); if (E.fmt === 'double' && E.dl) ecAchieve('comeback'); if (/State Championship/.test(E.name)) ecAchieve('state'); c.titles.push({ y: c.year, n: E.name }); c.season.titles++; c.divPts += 2; ecNews('CHAMPION! Bare and ' + (ecMate(c.partner) || {}).name + ' win the ' + E.name + '!', true); }
    else if (f === 'Runner-up') { c.divPts += 1; ecNews('Runner-up at the ' + E.name + '. So close.'); }
    else ecNews(E.name + ': ' + f + '.');
    if (c.divPts >= 2 && c.div < EC_DIV.length - 1) { ecAchieve('promo'); c.div++; c.divPts = 0; c.promos.push({ y: c.year, k: EC_DIV[c.div].k }); if (c.div >= EC_DIV.length - 1) ecAchieve('open'); ecNews('PROMOTED! Bare is now rated ' + EC_DIV[c.div].k + '. Tougher draws from here.', true); }
  }
  // ---- UI ----
  function ecMsg(n) { var w = /^(Tavren|Prez|League|Work|Coach|Body)\b/.exec(n.t), who = w ? w[1] : 'Bare', col = ({ Tavren: 'var(--up)', Prez: '#D9568A', Work: '#3E7CC4', League: '#2E9E5B', Coach: '#2E9E5B', Body: '#8C6BC8' })[who] || 'var(--leg)', txt = w ? n.t.replace(/^[A-Za-z]+: /, '') : n.t; return '<div class="msg' + (n.big ? ' big' : '') + '"><span class="mav px" style="background:' + col + '">' + who.charAt(0) + '</span><div class="mbody"><div class="mwho"><b>' + who + '</b><span>' + cmMon(n.w) + ' ' + n.y + '</span></div><div>' + esc(txt) + '</div></div></div>'; }
  var ecHub = null;
  function ecHomeHub() {
    var c = EC, E = c.ev, P = c.pending, N = !E ? ecEventNow() : null, nx = ecNextEvent(), pm = ecMate(c.partner), hd;
    hd = P && P.type === 'choice' ? ['DECISION', 'Something needs an answer'] : E && !E.done ? [E.kind === 'league' ? 'LEAGUE NIGHT' : 'MATCH DAY', esc(E.name) + (E.kind === 'league' ? '' : ' · ' + esc(evRd(E)))] : E && E.done ? [esc(E.finish.toUpperCase()), esc(E.name)] :
      N ? [N.kind === 'league' ? 'LEAGUE NIGHT' : 'EVENT WEEK', esc(N.name) + (N.fmt && N.fmt !== 'pool' ? ' · ' + EV_FMT[N.fmt].l : '')] : ['THIS WEEK', nx ? esc(nx.name) + ' in ' + nx.inW + ' wk' + (nx.inW > 1 ? 's' : '') : 'Off-season'];
    var nextK = EC_DIV[c.div + 1];
    var T = [['season', 'trophy', 'Season', c.season.w + '-' + c.season.l, (c.season.titles || 0) + ' title' + (c.season.titles === 1 ? '' : 's') + ' · league ' + (c.league ? c.league.w + '-' + c.league.l : '-')],
      ['ladder', 'flag', 'Ladder', ecDiv().k, nextK ? c.divPts + ' / 2 pts to ' + nextK.k : 'Top of the ladder'],
      ['life', 'home', 'Home life', 'Fam ' + Math.round(c.fam) + ' · Work ' + Math.round(c.work), pm ? 'Chemistry with ' + esc(pm.name) + ': ' + Math.round(c.chem[c.partner] || 0) : 'No partner yet'],
      ['msgs', 'chat', 'Inbox', c.news.length ? ((/^(Tavren|Prez|League|Work|Coach|Body)\b/.exec(c.news[0].t) || [0, 'Bare'])[1]) : '-', c.news.length ? esc(c.news[0].t.replace(/^[A-Za-z]+: /, '').slice(0, 54)) + (c.news[0].t.length > 54 ? '…' : '') : 'Nothing yet']];
    var dr = ecHub === 'plan' && E && !E.done ? ecPlanHtml() : ecHub === 'msgs' ? '<section class="panel"><div class="ptitle px">' + icon('chat', 12) + ' MESSAGES</div><div class="msgs">' + c.news.slice(0, 6).map(ecMsg).join('') + '</div></section>' :
      ecHub === 'season' ? '<section class="panel"><div class="ptitle px">' + icon('trophy', 12) + ' THIS SEASON</div><div class="plan"><div><span class="mini">Record</span><b>' + c.season.w + '-' + c.season.l + '</b></div><div><span class="mini">Titles</span><b>' + (c.season.titles || 0) + '</b></div><div><span class="mini">Career</span><b>' + c.rec.w + '-' + c.rec.l + '</b></div></div><button type="button" class="btn ghost wide" data-ec="tab" data-v="cal">Full calendar</button></section>' :
      ecHub === 'ladder' ? '<section class="panel"><div class="ptitle px">' + icon('flag', 12) + ' THE REC LADDER</div><div class="ladder">' + EC_DIV.map(function (d, i) { return '<span class="lstep' + (i === c.div ? ' on' : i < c.div ? ' past' : '') + '">' + d.k + '</span>'; }).join('') + '</div><div class="mini">A title is worth 2 promotion points, a runner-up finish 1. Two points moves Bare up a level, where the draws get tougher.</div></section>' :
      ecHub === 'life' ? '<section class="panel"><div class="ptitle px">' + icon('home', 12) + ' HOME LIFE</div><div class="plan"><div><span class="mini">Family</span>' + segBar(c.fam, 10, 'var(--good)') + '</div><div><span class="mini">Work</span>' + segBar(c.work, 10, 'var(--up)') + '</div><div><span class="mini">Energy</span>' + segBar(c.energy, 10, 'var(--sand)') + '</div></div><button type="button" class="btn ghost wide" data-ec="tab" data-v="week">Plan the week</button></section>' : '';
    return '<div class="hub">' + hubStage('heroEc', 'Bare and his partner passing on the beach while Prez watches', 'REC ' + ecDiv().k + ' · ' + cmMon(c.week) + ' ' + c.year, hd[0], hd[1], 'eli') + '<div class="hubact">' + ecPanel() + '</div></div>' +
      (E && !E.done ? '<button type="button" class="btn ghost wide" data-ec="hub" data-v="plan">Game plan</button>' : '') + hubTiles(T, ecHub, 'ec') + hubSheet(dr, 'ec', ecHub, ({ plan: 'Game plan', season: 'This season', ladder: 'The rec ladder', life: 'Home life', msgs: 'Messages' })[ecHub] || '');
  }
  function ecPanel() {
    var c = EC, P = c.pending, E = c.ev, N = !E ? ecEventNow() : null, nx = ecNextEvent();
    if (P && P.type === 'choice') { var q = EC_CHOICES[P.id]; return '<section class="panel choicep"><div class="ptitle px">' + icon('chat', 12) + ' QUICK DECISION</div>' + ecMsg({ t: q.w + ': ' + q.t, y: c.year, w: c.week }) + '<div class="row2">' + q.o.map(function (o, i) { return '<button type="button" class="btn big ' + (i ? 'ghost' : 'gobtn') + '" data-ec="choice" data-i="' + i + '">' + esc(o[0]) + '</button>'; }).join('') + '</div><div class="mini">' + q.o.map(function (o) { return '<b>' + esc(o[0]) + ':</b> ' + ecFxTxt(o[1]); }).join(' · ') + '</div></section>'; }
    if (E && !E.done) { var rd = evRd(E), pm = ecMate(c.partner); return '<section class="panel matchday"><div class="mdtop"><span class="px">' + icon('ball', 12) + (E.kind === 'league' ? ' LEAGUE NIGHT' : ' MATCH DAY') + '</span><span class="tchip" style="background:var(--sand)">' + ecDiv().k + '</span></div><div class="mdname px">' + esc(E.name.toUpperCase()) + '</div>' + (E.kind === 'league' ? '' : cmSteps(E)) + '<div class="mini">' + (E.kind === 'league' ? '' : 'Next: <b>' + esc(rd) + '</b> · ') + 'Partner: <b>' + (E.fmt === 'kotb' ? 'a random draw' : esc(pm ? pm.name : 'none')) + (E.n4 ? ' + 2 from your crew' : '') + '</b> · ' + LENS[evLen(E)].l + '</div>' + stakesHtml(evStakes(E), function (f) { return FINL[f] + (f === 'champ' ? ' (2 promotion pts)' : f === 'final' || f === 'kob2' ? ' (1 promotion pt)' : ''); }) + '<div class="row2"><button type="button" class="btn big gobtn" data-ec="watch">' + icon('ball', 14) + ' Watch</button><button type="button" class="btn big ghost" data-ec="sim">Sim match</button></div></section>'; }
    if (E && E.done) return '<section class="panel ' + (E.finish === 'Champion' || E.finish === 'Won' ? 'result-w' : 'result-l') + '"><div class="resicon">' + icon(E.finish === 'Champion' ? 'trophy' : 'ball', 28) + '</div><div class="resbig px">' + esc(E.finish.toUpperCase()) + '</div><div>' + esc(E.name) + '</div>' + (E.kind === 'league' ? '' : cmSteps(E)) + '<button type="button" class="btn big gobtn wide" data-ec="next">Next week</button></section>';
    if (N) return '<section class="panel matchday"><div class="mdtop"><span class="px">' + icon('flag', 12) + (N.kind === 'league' ? ' LEAGUE NIGHT' : ' EVENT THIS WEEK') + '</span></div><div class="mdname px">' + esc(N.name.toUpperCase()) + '</div><div class="mini">' + (N.q ? (N.kind === 'league' ? 'Wednesday league, one set to 21. Counts toward your season record.' : (N.n4 ? 'Coed 4s in the Boombox sand gym: Bare, your partner and two from your crew. ' : '') + EV_FMT[N.fmt || 'pool'].d(N.rounds.length) + ' Win it to move up a level.') : 'Invite only: 8 season wins or a title this year.') + '</div><div class="row2">' + (N.q ? '<button type="button" class="btn big gobtn" data-ec="enter">' + (N.kind === 'league' ? 'Play' : 'Enter') + '</button>' : '') + '<button type="button" class="btn big ghost" data-ec="skip">Skip it</button></div></section>';
    var Pl = EC_PLAN[c.plan]; ecBodyFix(c); var RWk = ecRealOn(c);
    return '<section class="panel"><div class="ptitle px">' + icon('cal', 12) + ' THIS WEEK</div><div class="plan"><div><span class="mini">Week</span><b>' + Pl.l + '</b></div><div><span class="mini">' + (RWk ? 'Real week' : 'Hours') + '</span><b>' + (Math.round(trLoad(RWk ? realWeek(c.year, c.week).tr : c.tr) * 2) / 2) + (RWk ? ' h logged' : ' / ' + ecBudget(c)) + '</b></div><div><span class="mini">Next event</span><b>' + (nx ? nx.inW + ' wk' : c.week > 41 ? 'Spring' : '-') + '</b></div></div><div class="row2"><button type="button" class="btn big gobtn" data-ec="week">Play the week</button><button type="button" class="btn big ghost" data-ec="until">Until next event</button></div><button type="button" class="btn ghost wide" data-ec="tab" data-v="week">Plan the week</button></section>';
  }
  function ecFxTxt(fx) { var t = []; if (fx.x) Object.keys(fx.x).forEach(function (k) { t.push((k === 'all' ? 'every skill' : SKL[k]) + ' +' + fx.x[k] + ' XP'); }); if (fx.fam) t.push('family ' + (fx.fam > 0 ? '+' : '') + fx.fam); if (fx.work) t.push('work ' + (fx.work > 0 ? '+' : '') + fx.work); if (fx.e) t.push((fx.e > 0 ? '+' : '') + fx.e + ' energy'); if (fx.ch) t.push('+' + fx.ch + ' chemistry'); if (fx.inj) t.push('injury risk'); return t.join(', '); }
  function ecAlert() { var c = EC, E = c.ev && !c.ev.done, N = !c.ev && !c.pending && ecEventNow(); if (c.pending) return '<section class="panel alertp"><div class="px">' + icon('chat', 12) + ' DECISION WAITING</div><button type="button" class="btn big wide" data-ec="tab" data-v="home">Go to Home</button></section>'; if (E || N) return '<section class="panel alertp"><div class="px">' + icon('ball', 12) + (E ? ' MATCH DAY' : N.kind === 'league' ? ' LEAGUE NIGHT' : ' EVENT THIS WEEK') + '</div><div>' + esc(E ? c.ev.name : N.name) + ' is waiting on Home.</div><button type="button" class="btn big wide" data-ec="tab" data-v="home">Go to it</button></section>'; return ''; }
  function ecXpWeek(k, focus) {
    var c = EC, P = EC_PLAN[c.plan] || EC_PLAN.bal, base = P.xp * (EC_SUMMER(c.week) ? 1.25 : 1), x = focus === 'balanced' ? base * 0.45 : k === focus ? base : base * 0.2;
    var mult = clamp(c.energy / 70, 0.5, 1.1) * (ecStress() ? 0.8 : c.fam >= 50 && c.work >= 50 ? 1.08 : 1);
    return x * mult * ecAgeMult(c.age) * clamp((c.cap[k] - c.s[k]) / 14, 0.08, 1);
  }
  function ecCal() {
    var c = EC, ev = ecEvents().filter(function (e) { return e.kind !== 'league'; });
    return ecAlert() + '<section class="panel"><div class="ptitle px">' + icon('cal', 12) + ' ' + c.year + ' SEASON · ' + ecDiv().k + infoChip('The season', 'League nights every week from April to early October, plus these tournaments. Win one (or finish runner-up twice) to move up a level.') + '</div>' +
      ev.map(function (e) { var past = e.w < c.week, dn = c.evDone[c.year + '-' + e.w]; return '<div class="evrow"' + (past ? ' style="opacity:.55"' : '') + '><div class="evd px"><b>' + e.w + '</b>' + cmMon(e.w) + '</div><div><b>' + esc(e.name) + '</b><div class="mini">' + (e.need ? 'Invite only' : 'Open entry') + (dn ? ' · played' : '') + '</div></div><span class="tdot" style="background:var(--sand)"></span></div>'; }).join('') + '</section>' +
      '<section class="panel"><div class="ptitle px">' + icon('star', 12) + ' THE LADDER</div><div class="ladder">' + EC_DIV.map(function (d, i) { return '<span class="lad' + (i === c.div ? ' on' : i < c.div ? ' done' : '') + ' px">' + d.k + '</span>'; }).join('<i></i>') + '</div><div class="mini">Opponents get tougher at each level. Open is the top of the rec ladder.</div></section>';
  }
  function ecCrew() {
    var c = EC;
    return ecAlert() + '<section class="panel"><div class="ptitle px">' + icon('team', 12) + ' YOUR CREW' + infoChip('Your crew', 'Pick who Bare plays with. [[chem|Chemistry]] builds every match you play together. Edit players in the Simulator.') + '</div>' +
      (C.roster.length ? C.roster.map(function (m) { var on = c.partner === m.id; return '<button type="button" class="stile wide crewp' + (on ? ' on' : '') + '" data-ec="partner" data-v="' + esc(m.id) + '">' + sprC(m.look, tok('--up'), 'idle', 'mid') + '<span><span class="stn">' + esc(m.name) + (on ? ' · partner' : '') + '</span><span class="mini">OVR ' + Math.round(ovrOf(m)) + ' · TV ' + tvOf(ovrOf(m)).toFixed(1) + ' · chemistry ' + Math.round(c.chem[m.id] || 0) + '/100</span></span></button>'; }).join('') : '<div class="mini">No players yet. Add some in the Simulator tab.</div>') + '</section>';
  }
  function ecCareer() {
    var c = EC;
    return '<section class="panel plaque"><div class="ptitle px">' + icon('trophy', 12) + ' BARE\'S CAREER</div><div class="tstats"><div><b class="px">' + c.rec.w + '-' + c.rec.l + '</b><span>All matches</span></div><div><b class="px">' + c.titles.length + '</b><span>Titles</span></div><div><b class="px">' + ecDiv().k + '</b><span>Level</span></div><div><b class="px">' + Math.round(ecOvr(c.s)) + '</b><span>OVR</span></div></div>' +
      '<div class="sgrid">' + SK.map(function (k) { return '<div class="srow"><span>' + SKL[k] + '</span><span class="xpt2"><i style="width:' + c.s[k] + '%"></i></span><b class="px">' + c.s[k] + '</b></div>'; }).join('') + '</div></section>' +
      (c.titles.length ? '<section class="panel"><div class="ptitle px">' + icon('medal', 12) + ' TITLES</div><div class="shelf">' + c.titles.map(function (t) { return '<div class="tro">' + icon('trophy', 30) + '<span>' + t.y + '</span><small>' + esc(t.n) + '</small></div>'; }).join('') + '</div></section>' : '') +
      (function () { c.ach = c.ach || {}; var n = EC_ACH.filter(function (a) { return c.ach[a[0]]; }).length;
        return '<section class="panel"><div class="ptitle px">' + icon('star', 12) + ' ACHIEVEMENTS · ' + n + ' / ' + EC_ACH.length + infoChip('Rec achievements', 'Each one unlocks wardrobe items for every character. The Simulator never unlocks anything.') + '</div><div class="achs">' + EC_ACH.map(function (a) { var on = c.ach[a[0]], id = EC_UNL[a[0]] || 'ec_' + a[0], rw = Object.keys(LOCKS).filter(function (q) { return LOCKS[q] === id; }).map(function (q) { var kv = q.split(':'); return lookName(kv[0], kv[1]); });
          return '<div class="ach' + (on ? ' on' : '') + '"' + tipA(a[1], a[2] + (rw.length ? '\n\nUnlocks in the wardrobe: ' + rw.join(', ') + '.' : '')) + '>' + icon(on ? 'star' : 'plus', 14) + '<b>' + esc(a[1]) + '</b><small>' + (on ? on : esc(a[2])) + '</small>' + (rw.length ? '<small class="achrw">' + icon(on ? 'gear' : 'lock', 9) + ' ' + esc(rw.join(', ')) + '</small>' : '') + '</div>'; }).join('') + '</div></section>'; })() +
      (c.promos.length ? '<section class="panel"><div class="ptitle px">' + icon('star', 12) + ' PROMOTIONS</div>' + c.promos.map(function (p2) { return '<div class="mini">' + p2.y + ': moved up to <b>' + p2.k + '</b></div>'; }).join('') + '</section>' : '') +
      '<section class="panel"><div class="ptitle px">' + icon('chat', 12) + ' ALL MESSAGES</div><div class="msgs">' + c.news.slice(0, 30).map(ecMsg).join('') + '</div></section>' +
      '<section class="panel"><div class="mini">Starting over uses Bare\'s current synced stats from the Simulator.</div><button type="button" class="btn ghost wide" data-ec="reset">' + (ecReset ? 'Tap again to start over' : 'Start over') + '</button></section>';
  }
  var ecReset = false;
  function ecStart() {
    var b = C.eliBody || eliBodyDefault();
    return '<section class="panel plaque"><div class="ptitle px">' + icon('star', 12) + " BARE'S CAREER</div>" + sprC(C.eliLook, tok('--up'), 'idle', 'big') +
      '<div>Start with a player rating (OVR  ' + Math.round(ovrOf(eli)) + ', about ' + tvOf(ovrOf(eli)).toFixed(1) + ' CourtRating) and adjustable body measurements, then climb the rec ladder: B, BB, A, AA, Open. Each week, split time between the beach, family and work. Weeks you log in the Quest Log play out as they happened once Claude syncs them.</div>' +
      bodyHtml(b, { net: NETS.m, ref: { tv: tvOf(ovrOf(eli)) } }) + '<div class="row"><button type="button" class="btn ghost" id="eliBodyEdit">Edit measurements</button>' + unitsBtn() + '</div>' +
      '<label class="lk"><span>Bare\'s age</span><input type="number" id="ecAge" min="18" max="60" value="30" inputmode="numeric"></label>' +
      '<button type="button" class="btn big gobtn wide" data-ec="new">Start career</button></section>';
  }
  function ecClick(e) {
    var b = e.target.closest('[data-ec]'); if (!b || b.closest('#arena')) return;
    var a = b.dataset.ec;
    if (a === 'hub') { sfx('blip', 0.8); ecHub = ecHub === b.dataset.v ? null : b.dataset.v; renderEC(); return; }
    if (a === 'new') { var ag = clamp(parseInt($('ecAge').value, 10) || 30, 18, 60); C.ec = ecNew(ag); EC = C.ec; migrate(); C.asked = C.asked || {}; C.asked.eli = 1; if (!C.eliBody) C.eliBody = cleanBody(EC.bd || eliBodyDefault(), 'm'); ecNews('Bare starts his rec career at ' + ecDiv().k + '. Partner: ' + ((ecMate(EC.partner) || {}).name || 'none yet') + '.', true); save(); renderEC(); return; }
    EC = C.ec; if (!EC) return;
    if (a === 'tab') { sfx('blip', 0.8); ecTab = b.dataset.v; try { localStorage.setItem('eli-ec-tab', ecTab); } catch (x) {} renderEC(); window.scrollTo(0, 0); return; }
    if (a === 'plan') EC.plan = b.dataset.v;
    else if (a === 'trp') trApplyPreset('ec', b.dataset.v);
    else if (a === 'realoff') EC.realOn = false;
    else if (a === 'realon') EC.realOn = true;
    else if (a === 'focus') EC.focus = b.dataset.v;
    else if (a === 'partner') EC.partner = b.dataset.v;
    else if (a === 'abl') { var ak = b.dataset.k; abCareerFix(EC, 'Bare', eli); if (ABIL[ak] && !(EC.ab[ak] > 0) && abSkOf(EC, ABIL[ak].sk) >= ABIL[ak].lv) { EC.proj = ak; ecNews('Started learning ' + ABIL[ak].n + '.'); } }
    else if (a === 'demph') EC.demph = b.dataset.v;
    else if (a === 'week') { if (EC.pending || (EC.ev && !EC.ev.done) || ecEventNow()) return; ecWeek(true); }
    else if (a === 'until') { if (EC.pending || (EC.ev && !EC.ev.done) || ecEventNow()) return; ecUntil(); }
    else if (a === 'enter') ecEnter();
    else if (a === 'skip') { EC.evDone[EC.year + '-' + EC.week] = true; ecNews('Skipped this week\'s ' + ((ecEventNow() || {}).kind === 'league' ? 'league night.' : 'event.')); }
    else if (a === 'cont') ecContinue();
    else if (a === 'sub') { ecSubV = b.dataset.v; try { localStorage.setItem('eli-ec-sub', ecSubV); } catch (x) {} }
    else if (a === 'next') ecWeek(true);
    else if (a === 'watch') { ecPlay(true); return; }
    else if (a === 'sim') { ecPlay(false); return; }
    else if (a === 'choice') { var q = EC_CHOICES[EC.pending && EC.pending.id], o = q && q.o[+b.dataset.i]; if (!o) return; var cid = EC.pending.id; EC.pending = null; var r2 = ecApplyFx(o[1]); ecNews(q.w + ': ' + o[2] + (r2.length ? ' ' + r2.join(' ') : '')); EC.storyAfter = { id: cid, i: +b.dataset.i, res: r2 }; }
    else if (a === 'storyok') EC.storyAfter = null;
    else if (a === 'reset') { if (!ecReset) { ecReset = true; renderEC(); setTimeout(function () { ecReset = false; }, 4000); return; } ecReset = false; C.ec = null; EC = null; }
    save(); renderEC();
  }

  $('tabSim').addEventListener('click', function () { setTab('sim'); });
  $('tabEC').addEventListener('click', function () { setTab('ec'); });
  $('ecRoot').addEventListener('change', function (e) { var k = e.target.dataset.ecgp; if (!k || !C.ec) return; EC = C.ec; ecGP()[k] = e.target.value; save(); });
  $('ecRoot').addEventListener('click', function (e) { var E0 = C.ec; EC = E0; var had = !!(E0 && (E0.pending || (E0.ev && !E0.ev.done) || ecEventNow())); ecClick(e); var E1 = C.ec; EC = E1; if (E1 && !had && (E1.pending || (E1.ev && !E1.ev.done) || ecEventNow()) && !ecBusy) window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('tabCM').addEventListener('click', function () { setTab('cm'); });
  setTab(tab);


