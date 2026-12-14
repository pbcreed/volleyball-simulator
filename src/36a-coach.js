  /* ---------- coach mode: the coach seat's rules (docs/coach-mode.md) ----------
     The coach seat lives in the coach's own career (C.co, src/36c: its own world and calendar): c.coach =
       { v, n coach's name, r dice counter, rep reputation, job rung ('pair'), y0 first season,
         pairs: [{ a, b world player ids, y0, tr the week's training hours (Lily's shape), pk the preset it came from ('' = set by hand), B the budget it was made for,
                   st: [{ e energy, inj weeks out, injN }, ...] one per player, lw last week { w, ev, ups, hurt },
                   stop: 1 when the clock waits at the pair's matches, md: today's match day { wk, o the pair's ratings when it began, ans results so far, done },
         (on a pair) w, l their match record, ms their last matches [{ w, ev, f round, opp, o their rating, m the pair's, res, sets, ups }] }], yes: [ids who said yes, waiting for a second], ask: { id: season asked },
         last: { id, yes } the latest answer, hist: [{ a, b, n, y0, y1, why }] }.
     Coached players are full players (src/18) on their world players, marked co: 1 (and k: 1, kept).
     Rules here use their own dice (coDice), read the coach's career only through c.world and its date, and write only c.coach and the
     coached players. Career code calls coWeek once a week and nothing else. Every name starts with co. */
  var CO_V = 1;
  var CO_NEEDS = ['clamp', 'rnd', 'hashN', 'srng', 'fpMake', 'fpDrop', 'fpTrainWeek', 'fpBodyCap', 'fpTalent', 'fpGain', 'wdById', 'wdDiv', 'wdLvl', 'wdPair', 'wdWk', 'wdDec', 'wdEvents', 'FINL', 'trPreset', 'trNorm', 'trBudgetCM', 'TRK'];
  // asking a junior to train with you: the best in her age group says yes 2 times in 10 to an unknown coach, the lowest 9 in 10;
  // each reputation point adds 0.4 points (docs/realism.md has no source for this; a game assumption, kept simple)
  var CO_ASK = { top: 0.2, last: 0.9, rep: 0.004, lo: 0.1, hi: 0.97 };
  var CO_DIVS = ['12U', '14U', '16U', '18U'];
  function coHas(c) { return !!(c && c.coach && c.coach.v === CO_V && c.world); }
  // the coach's inbox: plain lines on the coach's career, newest first (the same shape as Lily's news, so the shell's inbox draws it). No dice.
  var CO_NEWS = 40;
  var CO_RDL = { pool: 'Pool', early: 'Early round', qf: 'Quarterfinal', semi: 'Semifinal', final: 'Final', kob2: 'Final', kob3: 'Semifinal' };
  var CO_TIERL = { local: 'Local', regional: 'Regional', nationals: 'Nationals' };
  function coNews(c, t, big) {
    if (!c.news) c.news = [];
    c.nid = (c.nid || 0) + 1;
    c.news.unshift({ y: c.year, w: c.week, t: t, big: !!big, id: c.nid });
    if (c.news.length > CO_NEWS) c.news.length = CO_NEWS;
  }
  function coFirst(p) { return String(p.n).split(' ')[0]; }
  // the seat's own fixed dice: its nth roll in this world. Never the career's, the world's or a match's dice.
  function coDice(c, run) {
    var co = c.coach, r0 = rnd, gen = srng(hashN(c.world.seed + ':coach:' + co.r));
    co.r++;
    rnd = function () { return gen(); };
    try { return run(); } finally { rnd = r0; }
  }
  function coStart(c, name) {
    if (!c || !c.world || c.coach) return null;
    c.coach = { v: CO_V, n: String(name || '').replace(/\s+/g, ' ').trim().slice(0, 20) || 'Coach', r: 0, rep: 0, job: 'pair', y0: c.world.y, pairs: [], yes: [], ask: {}, last: null, hist: [] };
    coNews(c, 'Welcome, Coach ' + c.coach.n + '. Start by asking two players from one age group, born the same year.', true);
    return c.coach;
  }
  // the age groups a coach can work in (pass an age group to leave one out)
  function coDivs(lilyDiv) { return CO_DIVS.filter(function (d) { return d !== lilyDiv; }); }
  function coFree(p) { return p.st === 'y' && p.m !== 'L' && !p.rv && !p.k && !p.co && !p.s; }
  // everyone in an age group a coach could ask, best first
  function coGroup(c, div) {
    var W = c.world;
    return W.P.filter(function (p) { return coFree(p) && wdDiv(W.y - p.by) === div; }).sort(function (a, b) { return (b.o - a.o) || (a.i - b.i); });
  }
  // who can be asked now: after a first yes, only players born the same year in her group (a pair stays in one age group as it grows up)
  function coPool(c, div) {
    var W = c.world, f = c.coach.yes.length ? wdById(W, c.coach.yes[0]) : null;
    if (!f) return coGroup(c, div);
    return coGroup(c, wdDiv(W.y - f.by)).filter(function (p) { return p.by === f.by && p !== f; });
  }
  function coAsked(c, p) { return c.coach.ask[p.i] === c.world.y; }
  // her chance of yes: from her place in her age group and the coach's reputation; the last one left to ask always says yes
  function coAskOdds(c, p) {
    var W = c.world, G = coGroup(c, wdDiv(W.y - p.by)), i = G.indexOf(p); if (i < 0) return 0;
    var left = coPool(c, wdDiv(W.y - p.by)).filter(function (q) { return !coAsked(c, q); });
    if (left.length === 1 && left[0] === p) return 1;
    var f = G.length > 1 ? i / (G.length - 1) : 1;
    return clamp(CO_ASK.top + (CO_ASK.last - CO_ASK.top) * f + c.coach.rep * CO_ASK.rep, CO_ASK.lo, CO_ASK.hi);
  }
  // ask her: one answer per player per season. A first yes waits for a second; the second makes the pair.
  function coAsk(c, id) {
    var W = c.world, co = c.coach, p = wdById(W, id);
    if (!p || co.pairs.length || !coFree(p) || coAsked(c, p) || co.yes.indexOf(id) >= 0 || coPool(c, wdDiv(W.y - p.by)).indexOf(p) < 0) return null;
    var odds = coAskOdds(c, p), yes = coDice(c, function () { return rnd() < odds; });
    Object.keys(co.ask).forEach(function (k) { if (co.ask[k] !== W.y) delete co.ask[k]; });
    co.ask[id] = W.y; co.last = { id: id, yes: yes ? 1 : 0 };
    if (yes) {   // after the first yes the question is new: who joins her
      co.yes.push(id);
      if (co.yes.length === 1) { co.ask = {}; coNews(c, p.n + ' said yes. She needs a partner born in ' + p.by + '.'); } else { coNews(c, p.n + ' said yes.'); coPair(c); }
    }
    return yes;
  }
  // two yeses: they leave their old partners, pair up, and become full players (sheet, ceilings, body) on the coach's dice
  function coPair(c) {
    var W = c.world, co = c.coach, a = wdById(W, co.yes[0]), b = wdById(W, co.yes[1]); co.yes = []; co.ask = {};
    if (!a || !b) return null;
    [a, b].forEach(function (p) { if (typeof p.m === 'number' && p.m) { var q = wdById(W, p.m); if (q) q.m = 0; } });
    a.m = b.i; b.m = a.i; a.k = b.k = 1; a.co = b.co = 1;
    coDice(c, function () { fpMake(W, a); fpMake(W, b); });
    wdPair(W, W.y, true, wdLvl(a, W.y));   // their old partners find new ones; no dice
    var pr = { a: a.i, b: b.i, y0: W.y };
    coPlanFix(c, pr);
    co.pairs.push(pr);
    coNews(c, a.n + ' and ' + b.n + ' are your pair. They play ' + wdDiv(W.y - a.by) + '.', true);
    return pr;
  }
  function coPlayers(c, pr) { var W = c.world, a = wdById(W, pr.a), b = wdById(W, pr.b); return a && b ? [a, b] : null; }
  // a pair is over: both are plain world players again, and the seat keeps a line of history
  function coEnd(c, pr, why) {
    var W = c.world, co = c.coach, i = co.pairs.indexOf(pr); if (i < 0) return;
    var ps = [wdById(W, pr.a), wdById(W, pr.b)];
    ps.forEach(function (p) { if (p) { fpDrop(p); delete p.co; } });
    co.hist.unshift({ a: pr.a, b: pr.b, n: ps.map(function (p) { return p ? p.n : '?'; }).join(' / '), y0: pr.y0, y1: W.y, why: why });
    if (co.hist.length > 30) co.hist.length = 30;
    co.pairs.splice(i, 1);
    coNews(c, co.hist[0].n + (why === 'grown' ? ' have moved on from juniors.' : ' went separate ways.') + ' You can ask a new pair.', true);
  }
  /* ---- Stage 3: the training week. One plan for the pair (they train together), Lily's own weekly rules per player (fpTrainWeek). ---- */
  var CO_PRE = [['bal', 'Balanced'], ['skill', 'Skills'], ['athl', 'Athletic'], ['taper', 'Taper'], ['rest', 'Rest']];
  function coAge(c, p) { return c.world.y - p.by; }
  function coBudget(age) { return trBudgetCM({ stage: 'youth', age: age }); }   // a junior's weekly hours: Lily's own rule
  function coPairBudget(c, pr) { var ps = coPlayers(c, pr); return ps ? coBudget(Math.min(coAge(c, ps[0]), coAge(c, ps[1]))) : 8; }
  // a pair always has a plan and a state per player (a pair saved before Stage 3 gets them here, from the week's hook or a plan change)
  function coPlanFix(c, pr) {
    if (!pr.st) pr.st = [{ e: 90, inj: 0, injN: 0 }, { e: 90, inj: 0, injN: 0 }];
    (coPlayers(c, pr) || []).forEach(function (p) { fpBodyCap(p, coAge(c, p)); });   // a pair made before Stage 3's matches gets its athletic ceilings once
    if (!pr.tr || (pr.pk && pr.B !== coPairBudget(c, pr))) coPresetSet(c, pr, pr.tr ? pr.pk : 'bal');   // a preset follows the budget as they grow up; hand-set hours are left alone
    return pr;
  }
  // what the screen reads: never changes the save
  function coPlanView(c, pr) { var q = coPlanFix(c, JSON.parse(JSON.stringify(pr))); return { tr: q.tr, pk: q.pk, st: q.st, B: coPairBudget(c, pr) }; }
  function coPresetSet(c, pr, kind) {
    var ps = coPlayers(c, pr), B = coPairBudget(c, pr), weak = null;
    if (ps && ps[0].s && ps[1].s) SK.forEach(function (k) { if (k !== 'mental' && (weak === null || ps[0].s[k] + ps[1].s[k] < ps[0].s[weak] + ps[1].s[weak])) weak = k; });
    pr.tr = trPreset(kind, B, weak); pr.pk = kind; pr.B = B;   // Skills leans on the pair's weakest skill
  }
  function coPreset(c, pr, kind) { if (!coPlayers(c, pr) || !CO_PRE.some(function (x) { return x[0] === kind; })) return; coPlanFix(c, pr); coPresetSet(c, pr, kind); }
  function coHours(c, pr, k, d) { if (TRK.indexOf(k) < 0) return; coPlanFix(c, pr); var t = {}; TRK.forEach(function (x) { t[x] = pr.tr[x] || 0; }); t[k] += d; pr.tr = trNorm(t); pr.pk = ''; }
  // did they play an event this week? (the world's events have run when the hook is called)
  function coPlayed(p, wk) { return (p.res || []).some(function (x) { return wdDec(x).wk === wk; }); }
  function coTrain(c, pr, yr, wkN) {
    var ps = coPlayers(c, pr); if (!ps) return;
    coPlanFix(c, pr);
    var wk = wdWk(yr, wkN), B = coPairBudget(c, pr), ev = coPlayed(ps[0], wk) || coPlayed(ps[1], wk), lw = { w: wk, ev: ev ? 1 : 0, ups: [[], []], hurt: [0, 0] };
    coDice(c, function () {
      ps.forEach(function (p, i) { var r = fpTrainWeek(p, pr.st[i], pr.tr, coAge(c, p), wkN / 52 - 0.5, B, ev); lw.ups[i] = r.ups; lw.hurt[i] = r.hurt; });
    });
    pr.lw = lw;
    var bits = ps.map(function (p, i) { return lw.hurt[i] ? coFirst(p) + ' is hurt, out ' + lw.hurt[i] + ' wk' + (lw.hurt[i] > 1 ? 's' : '') : lw.ups[i].length ? coFirst(p) + ' +' + lw.ups[i].join(', +') : ''; }).filter(function (x) { return x; });
    if (bits.length) coNews(c, 'Training: ' + bits.join(' · '));
  }
  /* ---- Stage 3: the pair's matches. In their age group's events the pair's own matches are played by the match engine
     (the world's formula still plays everyone else's). Each match has its own seeded dice; nothing else's dice move. ---- */
  var CO_MS = 14;   // matches kept in the list
  // a full world player as a match player: her sheet, body and look; tired legs cost her what they cost Lily
  function coAsPlayer(c, p, st) {
    var q = { name: p.n.split(' ')[0], isEli: false, look: cmWdLook(p), g: 'f', bd: p.bd, age: coAge(c, p), _spm: 'auto', trait: null }, f = clamp(0.86 + (st ? st.e : 100) / 700, 0.86, 1), arch = WD_ARCH[p.a];
    SK.forEach(function (k) { q[k] = clamp(Math.round(p.s[k] * f), 1, 99); });
    q.sr = cmServes(p.s.serve, null, null); q.atk = cmShots(p.s.hit, arch === 'blocker' ? 'power' : arch === 'setter' ? 'placement' : 'balanced', null, null);
    return q;
  }
  function coPairOf(c, t) { var L = c.coach.pairs; for (var i = 0; i < L.length; i++) if ((L[i].a === t.p[0].i && L[i].b === t.p[1].i) || (L[i].a === t.p[1].i && L[i].b === t.p[0].i)) return L[i]; return null; }
  // the world's bracket asks: who won? (null: not one of the coach's matches)
  function coPlayFn(c) {
    if (!coHas(c) || !c.coach.pairs.length) return null;
    return function (ta, tb, ev, fin) {
      var pa = coPairOf(c, ta), pb = coPairOf(c, tb); if (!pa === !pb) return null;
      var won = coMatch(c, pa || pb, pa ? ta : tb, pa ? tb : ta, ev, fin);
      return pa ? won : !won;
    };
  }
  // one match of the pair's: fin is the finish the loser gets, which names the round
  function coMatch(c, pr, mine, opp, ev, fin) { var S = coMatchSet(c, pr, mine, opp, ev, fin); return coMatchApply(c, pr, S, coMatchSim(S)); }
  // the match before it is played: both teams, the plan and its own seed
  function coMatchSet(c, pr, mine, opp, ev, fin) {
    coPlanFix(c, pr);
    var W = c.world, ps = coPlayers(c, pr), seed = hashN(W.seed + ':co:' + ev.key + ':' + fin + ':' + opp.id), age = Math.max(coAge(c, ps[0]), coAge(c, ps[1]));
    var us = [coAsPlayer(c, ps[0], pr.st[0]), coAsPlayer(c, ps[1], pr.st[1])], oN = cmSurname(opp.p[0]) + ' / ' + cmSurname(opp.p[1]), them, r0 = rnd;
    rnd = srng(seed);   // the other team is made on this match's own dice
    try {
      them = makeOpp(clamp(opp.o * TVK, 0.5, 13), 2, oN, { g: 'f', age: age });
      them.forEach(function (q, j) { q.look = Object.assign({}, cmWdLook(opp.p[j]), { body: q.look.body, height: q.look.height }); cmHabit(q, opp.p[j]); });
      applyIdn(them, pickIdn(opp.o * TVK), true);
    } finally { rnd = r0; }
    var plan = autoPlan({ net: netOf('f', age), age: age, autoFire: true, opp: them, blocker: us[0].block >= us[1].block ? 'eli' : 'partner' }, us, them);
    return { key: coKey(ev, fin, opp), us: us, them: them, plan: plan, len: fin === 'pool' || fin === 'early' ? 'one21' : 'best3', seed: seed, oN: oN, o: opp.o, m: mine.o, ev: ev.name, f: fin };
  }
  function coMatchSim(S) { return seededSim(S.us, S.them, 2, S.plan, S.len, S.seed); }
  // the result goes on the pair: match XP by Lily's rule (what each of them did, times how strong the other team was), energy, their record
  function coMatchApply(c, pr, S, M) {
    var ps = coPlayers(c, pr), win = M.res === 'W';
    var ups = ps.map(function (p, i) {
      var s0 = Object.assign({}, p.s), mult = clamp(1 + (S.o - p.o) / 14, 0.45, 2.2) * 0.6 * fpTalent(p, coAge(c, p));
      xpStepsAt(M, XPF.cm, i, function (d) { fpGain(p, d, mult, coAge(c, p)); });
      pr.st[i].e = clamp(pr.st[i].e - 7, 0, 100);
      return SK.filter(function (k) { return p.s[k] > s0[k]; }).map(function (k) { return SKL[k] + ' ' + p.s[k]; });
    });
    pr.w = (pr.w || 0) + (win ? 1 : 0); pr.l = (pr.l || 0) + (win ? 0 : 1);
    pr.ms = (pr.ms || []).concat([{ w: wdWk(c.year, c.week), ev: S.ev, f: S.f, opp: S.oN, o: S.o, m: S.m, res: M.res, sets: M.sets.map(function (x) { return x[0] + '-' + x[1]; }).join(', '), ups: ups }]).slice(-CO_MS);
    coNews(c, (win ? 'Won ' : 'Lost ') + pr.ms[pr.ms.length - 1].sets + ' against ' + S.oN + ' (' + S.ev + ', ' + (CO_RDL[S.f] || S.f) + ')');
    return win;
  }

  /* ---- Stage 4: match days. With "Stop for their matches" on, the clock waits on Saturday at each of the pair's matches, so
     you can watch it or skip it. The world's bracket can't pause, so the seat looks ahead instead: it runs the week's events
     for the pair's age group on a COPY of the world, stopping at the pair's first match without a result (coProbe). Each
     result you get is kept (c.coach.md.ans); when none is left the events are run once for real with those results
     (coCommit). Nothing else may move the world's dice in between, so the calendar waits until their day is done. ---- */
  var CO_STOP = { stop: 1 }, coPM = { k: '', v: null };
  function coKey(ev, fin, opp) { return ev.key + ':' + fin + ':' + opp.id; }
  function coMd(c) { var m = c.coach.md; return m && m.wk === wdWk(c.year, c.week) ? m : null; }
  // the pair's next match today that has no result yet: { S (the match, ready to play), ev, fin, left: false } or null
  function coWaits(c) {
    if (!coHas(c) || !c.coach.stop || !c.coach.pairs.length || !c.world || c.retired || c.pending || c.ev || cmDay(c) < CM_EVDAY) return null;
    var md = coMd(c); if (md && md.done) return null;
    var W = c.world, pr = c.coach.pairs[0], ps = coPlayers(c, pr); if (!ps) return null;
    var lvl = wdLvl(ps[0], W.y); if (!wdEvents(c.year, c.week).some(function (e) { return e.lvl === lvl && !W.done[e.key]; })) return null;
    var k = [wdWk(c.year, c.week), W.r, md ? Object.keys(md.ans).length : 0, pr.a, pr.b].join(':');
    if (coPM.k !== k) coPM = { k: k, v: coProbe(c, pr, lvl) };
    return coPM.v;
  }
  function coProbe(c, pr, lvl) {
    var md = coMd(c), W2 = JSON.parse(JSON.stringify(c.world)), hit = null;
    if (md) [pr.a, pr.b].forEach(function (id, i) { wdById(W2, id).o = md.o[i]; });   // the ratings the day began with: the field and seeds must not move between matches
    try {
      wdWeek(W2, c.year, c.week, null, null, function (ta, tb, ev, fin) {
        var pa = coPairOf(c, ta), pb = coPairOf(c, tb); if (!pa === !pb) return null;
        var mine = pa ? ta : tb, opp = pa ? tb : ta, key = coKey(ev, fin, opp), a = md && md.ans[key];
        if (a == null) { hit = { mine: mine, opp: opp, ev: ev, fin: fin }; throw CO_STOP; }
        return pa ? !!a : !a;
      }, lvl);
    } catch (e) { if (e !== CO_STOP) throw e; }
    if (!hit) return null;
    return { S: coMatchSet(c, pr, hit.mine, hit.opp, hit.ev, hit.fin), ev: hit.ev.name, fin: hit.fin, n: md ? Object.keys(md.ans).length : 0 };
  }
  // a result comes in (M: the match as played). When it was the pair's last match today, the events are run for real.
  function coAnswer(c, M) {
    var w = coWaits(c); if (!w) return;
    var pr = c.coach.pairs[0], ps = coPlayers(c, pr), md = coMd(c);
    if (!md) md = c.coach.md = { wk: wdWk(c.year, c.week), o: [ps[0].o, ps[1].o], ans: {} };
    md.ans[w.S.key] = coMatchApply(c, pr, w.S, M || coMatchSim(w.S)) ? 1 : 0;
    if (!coWaits(c)) coCommit(c);
  }
  // With "Stop for their matches" on, coWaits looks ahead on a copy of the world with only the pair's level. When that look finds
  // no match for the pair, the Saturday plays nothing, and the week's end would play every level in a different order on
  // different dice, so the pair could land in a match the calendar never stopped for. Play the pair's level first, as the
  // look-ahead did, so the week's end finds nothing new for them.
  function coSettle(c) {
    if (!coHas(c) || !c.coach.stop || !c.coach.pairs.length || cmDay(c) < CM_EVDAY || coMd(c) || coWaits(c)) return;
    var W = c.world, ps = coPlayers(c, c.coach.pairs[0]); if (!ps) return;
    var lvl = wdLvl(ps[0], W.y); if (!wdEvents(c.year, c.week).some(function (e) { return e.lvl === lvl && !W.done[e.key]; })) return;
    wdWeek(W, c.year, c.week, null, null, coPlayFn(c), lvl);
  }
  function coSkipAll(c) { var n = 0; while (coWaits(c) && n++ < 12) coAnswer(c, null); }
  function coCommit(c) {
    var md = coMd(c), W = c.world, pr = c.coach.pairs[0], ps = coPlayers(c, pr); if (!md || md.done || !ps) return;
    var now = [ps[0].o, ps[1].o]; ps.forEach(function (p, i) { p.o = md.o[i]; });
    try {
      wdWeek(W, c.year, c.week, null, null, function (ta, tb, ev, fin) {
        var pa = coPairOf(c, ta), pb = coPairOf(c, tb); if (!pa === !pb) return null;
        var mine = pa ? ta : tb, opp = pa ? tb : ta, a = md.ans[coKey(ev, fin, opp)];
        if (a == null) a = coMatch(c, pr, mine, opp, ev, fin) ? 1 : 0;   // never expected: a match the look-ahead did not see is played now
        return pa ? !!a : !a;
      }, wdLvl(ps[0], W.y));
    } finally { ps.forEach(function (p, i) { p.o = now[i]; fpSync(p); }); }
    md.done = 1; md.ans = {};
  }

  // the pair's next event this season (null when none is left), and every event of one level this season
  function coLvl(c) { var pr = c.coach.pairs[0], ps = pr && coPlayers(c, pr); return ps ? wdLvl(ps[0], c.world.y) : ''; }
  function coNextEv(c) {
    var lvl = coLvl(c), W = c.world; if (!lvl) return null;
    for (var w = c.week; w <= 52; w++) { var L = wdEvents(c.year, w).filter(function (e) { return e.lvl === lvl && !W.done[e.key]; }); if (L.length) return { name: L[0].name, tier: L[0].tier, w: w, inW: w - c.week }; }
    return null;
  }
  function coSeason(c, lvl) {
    var out = [], W = c.world;
    for (var w = 1; w <= 52; w++) wdEvents(c.year, w).forEach(function (e) { if (e.lvl === lvl) out.push({ name: e.name, tier: e.tier, w: w, done: !!W.done[e.key] }); });
    return out;
  }
  // once a week, from the career's week end, after the world's events: each pair's training week, then a pair the world has parted (one stopped playing, or they left for different levels) ends
  function coWeek(c) {
    if (!coHas(c)) return;
    delete c.coach.md;   // yesterday's match day is over
    var wk = wdWk(c.year, c.week), evs = wdEvents(c.year, c.week);
    c.coach.pairs.forEach(function (pr) {   // the finish the two hold together this week
      var ps = coPlayers(c, pr); if (!ps) return;
      var lvl = wdLvl(ps[0], c.world.y), mine = {};
      (ps[0].res || []).forEach(function (x) { mine[x] = 1; });
      (ps[1].res || []).forEach(function (x) { var r = wdDec(x); if (!mine[x] || r.wk !== wk) return; var ev = evs.filter(function (e) { return e.lvl === lvl && e.tier === r.tier; })[0]; coNews(c, (ev ? ev.name : (CO_TIERL[r.tier] || r.tier) + ' event') + ': ' + (FINL[r.fin] || r.fin), r.fin === 'champ' || r.fin === 'final'); });
    });
    c.coach.pairs.slice().forEach(function (pr) {
      var ps = coPlayers(c, pr);
      if (!ps || ps[0].m !== ps[1].i || ps[1].m !== ps[0].i || ps[0].st === 'x' || ps[1].st === 'x') coEnd(c, pr, ps && (ps[0].st !== 'y' || ps[1].st !== 'y') ? 'grown' : 'split');
    });
    c.coach.pairs.forEach(function (pr) { coTrain(c, pr, c.year, c.week); });
  }
