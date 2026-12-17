  /* ---------- coach mode: the coach seat's rules (docs/coach-mode.md) ----------
     The coach seat lives in the coach's own career (C.co, src/36c: its own world and calendar): c.coach =
       { v, n coach's name, r dice counter, rep reputation, job rung ('pair'), y0 first season,
         pairs: [{ a, b world player ids, y0, tr the week's training hours (Lily's shape), pk the preset it came from ('' = set by hand), B the budget it was made for,
                   st: [{ e energy, inj weeks out, injN }, ...] one per player, lw last week { w, ev, ups, hurt },
                   stop: 1 when the clock waits at the pair's matches, md: today's match day { wk, o the pair's ratings when it began, ans results so far, done },
         (on a pair) w, l their match record, ms their last matches [{ w, ev, f round, opp, o their rating, m the pair's, res, sets, ups }] }], yes: [ids of signed players waiting in the squad for a partner], sc: { id: { y, s, p } } scouting notes, ap: { w, n } scouting time used this week
         (ask and last, in saves from before overhaul Stage 3, are no longer read), hist: [{ a, b, n, y0, y1, why }],
         at: { tec, phy, tac, mot, sco } the coach's own sheet, 1 to 20 each, bg the background it began from, ls the coach's look seed
         (overhaul Stage 2; a seat from before has none and coaches as a plain 6 in everything, which changes nothing) }.
       Also on a pair (Stage 2): cp { com, tru, rhy } its chemistry (the partner rule's three parts, src/30a), ls losses in a row;
       and on each st: mo her morale, 0 to 100.
     Coached players are full players (src/18) on their world players, marked co: 1 (and k: 1, kept).
     Rules here use their own dice (coDice), read the coach's career only through c.world and its date, and write only c.coach and the
     coached players. Career code calls coWeek once a week and nothing else. Every name starts with co. */
  var CO_V = 1;
  var CO_NEEDS = ['clamp', 'rnd', 'hashN', 'srng', 'fpMake', 'fpDrop', 'fpTrainWeek', 'fpBodyCap', 'fpTalent', 'fpGain', 'wdById', 'wdDiv', 'wdLvl', 'wdPair', 'wdWk', 'wdDec', 'wdEvents', 'FINL', 'trPreset', 'trNorm', 'trBudgetCM', 'TRK', 'psOf', 'psFit', 'PS_FIT', 'ptFxOf', 'ptFxApply', 'ptCpAdd', 'PT_CP', 'PT_SH', 'cmFit'];
  var CO_DIVS = ['12U', '14U', '16U', '18U'];
  function coHas(c) { return !!(c && c.coach && c.coach.v === CO_V && c.world); }
  // the coach's inbox: plain lines on the coach's career, newest first (the same shape as Lily's news, so the shell's inbox draws it). No dice.
  var CO_NEWS = 40;
  var CO_RDL = { pool: 'Pool', early: 'Early round', qf: 'Quarterfinal', semi: 'Semifinal', final: 'Final', kob2: 'Final', kob3: 'Semifinal', d1: 'Court 1', d2: 'Court 2', d3: 'Court 3', d4: 'Court 4', d5: 'Court 5' };
  var CO_TIERL = { local: 'Local', regional: 'Regional', nationals: 'Nationals', dual: 'Dual', conference: 'Conference', ncaa: 'National', open: 'Open', futures: 'Futures', challenge: 'Challenge', elite: 'Elite16', worlds: 'World Championships', olympics: 'Summit Games', finals: 'Tour Finals' };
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
  function coStart(c, name, mk) {
    if (!c || !c.world || c.coach) return null;
    c.coach = { v: CO_V, n: String(name || '').replace(/\s+/g, ' ').trim().slice(0, 20) || 'Coach', r: 0, rep: 0, job: 'pair', y0: c.world.y, pairs: [], yes: [], hist: [] };
    coSetup(c, mk);
    if (mk && mk.start && mk.start !== 'pair' && coStartAt(c, mk.start)) coNews(c, 'Welcome, Coach ' + c.coach.n + (coJob(c) === 'pro' ? '. Your pair is on Squad' : '. Your pairs are on Squad') + ', and your attribute points wait on Office.', true);   // (a start with years behind him, src/36h)
    else coNews(c, 'Welcome, Coach ' + c.coach.n + '. Start on Recruit: sign two players born the same year, then pair them on Squad.', true);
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
  // everyone you could sign in an age group, best first
  function coPool(c, div) { return coGroup(c, div); }
  // two signed players become a pair (coPairUp, Stage 3, checks they may): they leave the squad's waiting list and their old
  // partners, pair up, and become full players (sheet, ceilings, body) on the coach's dice
  function coPair(c, ia, ib) {
    var W = c.world, co = c.coach, a = wdById(W, ia), b = wdById(W, ib);
    if (!a || !b) return null;
    co.yes = co.yes.filter(function (id) { return id !== ia && id !== ib; });
    [a, b].forEach(function (p) { if (typeof p.m === 'number' && p.m) { var q = wdById(W, p.m); if (q) q.m = 0; } });
    a.m = b.i; b.m = a.i; a.k = b.k = 1; a.co = b.co = 1;
    coDice(c, function () { fpMake(W, a); fpMake(W, b); });
    wdPair(W, W.y, true, wdLvl(a, W.y));   // their old partners find new ones; no dice
    var pr = { a: a.i, b: b.i, y0: W.y };
    coPlanFix(c, pr);
    co.pairs.push(pr);
    coCarPair(c, pr);   // what they were when they came to him, and the season's goal (Stage 5)
    coNews(c, a.n + ' and ' + b.n + ' are your pair. They play ' + wdDiv(W.y - a.by) + '.', true);
    return pr;
  }
  function coPlayers(c, pr) { var W = c.world, a = wdById(W, pr.a), b = wdById(W, pr.b); return a && b ? [a, b] : null; }
  // a pair is over: both are plain world players again, and the seat keeps a line of history
  // (why: grown, split, left; job: he took another job or was let go; grad: a college pair's last season together.
  //  A college player who is still on his team keeps her sheet and what she carries for her next pair: coStays, src/36h)
  function coEnd(c, pr, why) {
    var W = c.world, co = c.coach, i = co.pairs.indexOf(pr); if (i < 0) return;
    var ps = [wdById(W, pr.a), wdById(W, pr.b)], stay = ps.map(function (p) { return !!p && coStays(c, p, why); });
    coCarEnd(c, pr, ps.map(function (p, j) { return stay[j] ? null : p; }));
    ps.forEach(function (p, j) { if (!p) return; if (stay[j]) { if (!co.keep) co.keep = {}; co.keep[p.i] = coCarry(pr, j); return; } fpDrop(p); delete p.co; });
    co.hist.unshift({ a: pr.a, b: pr.b, n: ps.map(function (p) { return p ? p.n : '?'; }).join(' / '), y0: pr.y0, y1: W.y, why: why });
    if (co.hist.length > 30) co.hist.length = 30;
    co.pairs.splice(i, 1);
    if (why === 'grad') coNews(c, co.hist[0].n + ' have played their last season together.');
    else if (why === 'retired') coNews(c, co.hist[0].n + ' are a pair no more: one of them has stopped playing.', true);
    else if (why !== 'left' && why !== 'job') coNews(c, co.hist[0].n + (why === 'grown' ? ' have moved on from juniors.' : ' went separate ways.') + (coJob(c) === 'pro' ? '' : ' You can pair two new players.'), true);
  }
  // the players his job coaches: juniors for a private coach or a club's director, his school's players for a college coach
  function coMine(c, p) { return coIsCol(c) ? p.st === 'c' && p.sc === c.coach.sch : coJob(c) === 'pro' ? p.st === 'p' : p.st === 'y'; }
  // a pair is still his: both there, still partners, still at the level he coaches
  function coPairLive(c, pr) { var ps = coPlayers(c, pr); return !!ps && ps[0].m === ps[1].i && ps[1].m === ps[0].i && coMine(c, ps[0]) && coMine(c, ps[1]); }
  // pairs the world has parted (one stopped playing, or they moved up a level) end
  function coPrune(c) {
    c.coach.pairs.slice().forEach(function (pr) {
      if (coPairLive(c, pr)) return;
      var ps = coPlayers(c, pr);
      coEnd(c, pr, coIsCol(c) ? 'grad' : coJob(c) === 'pro' ? (ps && (ps[0].st !== 'p' || ps[1].st !== 'p') ? 'retired' : 'split') : ps && (ps[0].st !== 'y' || ps[1].st !== 'y') ? 'grown' : 'split');
    });
    coProCheck(c);   // a pro coach without his pair (src/36j)
  }
  /* ---- overhaul Stage 2: individuals. The coach has a sheet of five attributes; every player has a personality (src/18a:
     a type and five traits, worked out, never saved); a pair has chemistry by the partner rule (src/30a) that its match-up
     starts and paces; each player has morale. All of it acts only on the coach's own players, by a few percent, so the
     world's own growth and Lily's career do not move. The sizes are game assumptions (docs/realism.md). ---- */
  var CO_AT = ['tec', 'phy', 'tac', 'mot', 'sco'], CO_AT0 = 6, CO_ATMAX = 20;
  var CO_ATL = { tec: 'Technical', phy: 'Physical', tac: 'Tactical', mot: 'Motivation', sco: 'Scouting' };
  var CO_MAKE = { pts: 6, cap: 14 };   // making a coach: points to place freely, and the most one attribute can start at
  // where a coach comes from: key, name, what it says, the attributes it starts higher in
  var CO_BG = [
    ['player', 'Former player', 'You played for years. You can show every skill yourself, and players listen to someone who has been there.', { tec: 4, mot: 2 }],
    ['trainer', 'Strength coach', 'You come from the weight room. Your players stay fresher and get hurt less.', { phy: 4, tec: 2 }],
    ['student', 'Student of the game', 'You have watched more film than anyone. Your players learn the most from their matches.', { tac: 4, sco: 2 }],
    ['teacher', 'Teacher', 'You have taught young people for years. Your players stay in good spirits and trust each other sooner.', { mot: 4, tac: 2 }],
    ['spotter', 'Talent spotter', 'You have an eye for a player. You see what someone is worth before others do.', { sco: 4, phy: 2 }]
  ];
  function coBg(k) { return CO_BG.filter(function (b) { return b[0] === k; })[0] || null; }
  // a background's starting sheet, before the free points
  function coAtBase(bg) { var B = coBg(bg), at = {}; CO_AT.forEach(function (k) { at[k] = CO_AT0 + ((B && B[3][k]) || 0); }); return at; }
  // a sheet a new coach may start with: the background's base, no attribute lowered or past the cap, free points not overspent
  function coMakeOk(mk) {
    if (!mk || !coBg(mk.bg) || !mk.at) return false;
    var b = coAtBase(mk.bg), sp = 0;
    return CO_AT.every(function (k) { var v = mk.at[k]; sp += v - b[k]; return v === Math.round(v) && v >= b[k] && v <= Math.max(b[k], CO_MAKE.cap); }) && sp <= CO_MAKE.pts;
  }
  // the coach's sheet is set once: at the start, or the first time a seat from before Stage 2 is given one
  function coSetup(c, mk) {
    var co = c && c.coach; if (!co || co.at || !coMakeOk(mk)) return false;
    co.at = {}; CO_AT.forEach(function (k) { co.at[k] = mk.at[k]; }); co.bg = mk.bg; co.ls = (mk.ls >>> 0) || 1;
    return true;
  }
  // what the rules read (never changes the save): a seat without a sheet is a plain 6 in everything
  // With a pair named, it is the sheet as that pair gets it: several pairs share the coach (coShare, Stage 4), so what an
  // attribute is above or below an ordinary 6 is cut to the pair's share. Scouting is the coach's own and is never shared.
  function coAt(c, pr) {
    var a = c.coach.at, o = {}, sh = pr ? coShare(c, pr) : 1;
    CO_AT.forEach(function (k) { var v = a && a[k] >= 1 ? a[k] : CO_AT0; o[k] = sh === 1 || k === 'sco' ? v : CO_AT0 + (v - CO_AT0) * sh; });
    return o;
  }
  /* ---- overhaul Stage 4: several pairs. A coach has up to CO_PAIRS pairs at once and one working week to give them:
     with no pair in focus each gets an equal share of the coach, and a pair in focus (coach.focus, its key) gets
     CO_SHARE of him while the others split the rest. One pair gets all of him, exactly as before Stage 4. ---- */
  var CO_PAIRS = 3, CO_SHARE = 0.6;
  function coPrKey(pr) { return pr.a + ':' + pr.b; }
  function coPrByKey(c, k) { return c.coach.pairs.filter(function (pr) { return coPrKey(pr) === k; })[0] || null; }
  function coFocus(c) { var f = c.coach.focus; return f && coPrByKey(c, f) ? f : ''; }
  function coShare(c, pr) {
    var n = c.coach.pairs.length, f = coFocus(c), S = coStaff(c); if (n <= 1) return 1;   // (S: himself and any assistant, Stage 5)
    if (!f) return Math.min(1, S / n);
    var top = Math.min(1, Math.max(1 / n, CO_SHARE) * S);
    return coPrKey(pr) === f ? top : Math.min(1, (S - top) / (n - 1));
  }
  // (not while a match of theirs waits or is on: the courts' matches are made with the shares the day began with)
  function coFocusSet(c, k) { if (coDayHeld(c)) return false; if (k && coPrByKey(c, k)) c.coach.focus = k; else delete c.coach.focus; return true; }
  // an attribute as a multiplier: 1 gives 0.95, 6 gives 1 (an ordinary coach), 20 gives 1.15. Lily's private coach (+10%) is the yardstick.
  function coAtMul(a) { return a <= CO_AT0 ? 0.95 + (a - 1) * 0.05 / (CO_AT0 - 1) : 1 + (a - CO_AT0) / (CO_ATMAX - CO_AT0) * 0.15; }
  // What better teaching is worth. A world player's growth is pulled toward her own curve (fpTalent, src/18), so a plain
  // XP multiplier would be swallowed by that pull. Instead a coach's multiplier m moves where she settles: CO_LIFT rating
  // points for each +100%, so +15% (the best coach) is about 2 points and -5% about two thirds of a point down.
  var CO_LIFT = 13;
  function coLift(m) { return CO_LIFT * (m - 1); }
  // Physical on injuries: an ordinary coach changes nothing, the best cuts training injuries by about 40%, the worst adds about 13%
  function coRisk(phy) { return 1 - (coAtMul(phy) - 1) * 2.67; }
  // a trait of 1 to 20 as a multiplier around 1: w each way at the ends (0.06: 0.94 to 1.06)
  function coTrMul(v, w) { return 1 + (v - 10.5) / 9.5 * (w == null ? 0.06 : w); }
  function coPs(c, p) { return psOf(c.world, p); }
  // the pair's match-up (1 they click, 0 neutral, -1 they clash) and their playing-style fit (the partner rule's: great, good, poor)
  function coFit(c, pr) { var ps = coPlayers(c, pr); return ps ? psFit(coPs(c, ps[0]).k, coPs(c, ps[1]).k) : 0; }
  function coStyleFit(c, pr) { var ps = coPlayers(c, pr); return ps ? cmFit(WD_ARCH[ps[0].a] || 'allround', WD_ARCH[ps[1].a] || 'allround') : 'good'; }
  // the pair's chemistry (read only: a pair that has none yet reads as where its match-up starts)
  function coCp(c, pr) {
    var P = pr.cp, S = PS_FIT[coFit(c, pr)].cp, o = {};
    PT_CP.k.forEach(function (k) { o[k] = P && typeof P[k] === 'number' && P[k] === P[k] ? P[k] : S[k]; });
    return o;
  }
  // change one part by the partner rule's own step d: the match-up paces it, Voice helps Communication, Loyalty and the
  // coach's Motivation help Trust
  function coChem(c, pr, k, d) {
    var ps = coPlayers(c, pr); if (!ps || !d) return;
    var P = coCp(c, pr), F = PS_FIT[coFit(c, pr)], A = coPs(c, ps[0]).tr, B = coPs(c, ps[1]).tr, m = F.dn;
    if (d > 0) m = F.up * (k === 'com' ? coTrMul((A.voice + B.voice) / 2, 0.15) : k === 'tru' ? coTrMul((A.loyal + B.loyal) / 2, 0.15) * coAtMul(coAt(c, pr).mot) : 1);
    ptCpAdd(P, k, d * m); P[k] = Math.round(P[k] * 100) / 100;
    pr.cp = P;
  }
  // what their chemistry and style fit give them in a match now (the partner rule's formula)
  function coMatchFx(c, pr) { return ptFxOf(coCp(c, pr), ({ great: 4, poor: -4 })[coStyleFit(c, pr)] || 0, null); }
  // morale, 0 to 100: wins lift it and losses cost it (less for a composed player), a title lifts it more, an injury and
  // tired weeks cost it, and each week it drifts back toward a resting level the coach's Motivation sets.
  // It moves her Mental in a match by up to 3 either way and her training by a few percent (coLift).
  var CO_MO = { base: 60, win: 5, loss: 5, champ: 8, hurt: 6, tired: 3, tiredE: 30, back: 0.08, rest: 55, mot: 1.5, mental: 10, cap: 3, xp: 400 };   // xp: morale points for +100% training (100 morale is +10%, 0 is -15%)
  function coMo(st) { return st && typeof st.mo === 'number' ? st.mo : CO_MO.base; }
  function coMoAdd(st, d) { st.mo = Math.round(clamp(coMo(st) + d, 0, 100) * 10) / 10; }
  // what a training week is worth to her next to an ordinary coach and an ordinary player: the coach's Technical, her Work ethic, her morale
  function coTrainMul(c, p, st, pr) { return coAtMul(coAt(c, pr).tec) * coTrMul(coPs(c, p).tr.work) * (1 + (coMo(st) - CO_MO.base) / CO_MO.xp); }
  // and a match: the coach's Tactical and her Drive
  function coMatchMul(c, p, pr) { return coAtMul(coAt(c, pr).tac) * coTrMul(coPs(c, p).tr.drive); }
  function coMoMental(st) { return clamp(Math.round((coMo(st) - CO_MO.base) / CO_MO.mental), -CO_MO.cap, CO_MO.cap); }
  // Composure in a match: up to 2 Mental either way
  function coCompMental(tr) { return Math.round((tr.comp - 10.5) / 5); }
  // how a free player's rating looks to this coach: a range that always holds her true rating, narrower with Scouting
  // (20 sees it exactly). No dice: where the range sits is fixed for each player.
  function coSeen(c, p) {
    var w = clamp(Math.round(5 - (coAt(c).sco - 1) * 0.25), 0, 5), o = Math.round(p.o), lo = o - hashN(c.world.seed + ':sc:' + p.i) % (2 * w + 1);
    return { lo: Math.max(1, lo), hi: Math.max(1, lo) + 2 * w, w: w };
  }
  /* ---- overhaul Stage 3: recruiting by interest (Eli 2026-12-14: "Make asking to be your pair much less arbitrary").
     No dice. A player signs when her interest in you reaches the bar her standing sets, and every point of both is shown.
     You raise interest by work you choose, on scouting time that refills each week: watch her play, make the pitch that
     fits her, have someone signed she would click with. Signed players wait in the squad (coach.yes) until you pair two
     born the same year. coach.sc = { id: { y season, s 1 watched, p pitch made } }, coach.ap = { w week, n time used }. ---- */
  var CO_REC = { ap: 3, sq: 4, base: 30, barLo: 36, barHi: 78, rep: 0.4, want: 2, scout: 6, pitch: 2, pitchLo: -6, pitchHi: 14, mate: 8, loyal: 1, rec: 40, recLo: -8, recHi: 12, recMin: 10 };
  // what each type looks for in a coach
  var CO_WANT = { fb: 'mot', ic: 'tac', ge: 'tac', wh: 'phy', pf: 'tec', cp: 'phy', fs: 'mot', gl: 'tec' };
  // the three pitches: key, what you say, the trait it speaks to
  var CO_PITCH = [['win', 'We will win', 'drive'], ['grow', 'You will get better', 'work'], ['home', 'You will have a home here', 'loyal']];
  function coScOf(c, p) { var x = c.coach.sc && c.coach.sc[p.i]; return x && x.y === c.world.y ? x : null; }
  function coScSet(c, p) { var co = c.coach; if (!co.sc) co.sc = {}; if (!co.sc[p.i] || co.sc[p.i].y !== c.world.y) co.sc[p.i] = { y: c.world.y }; return co.sc[p.i]; }
  // scouting time left this week (it refills by itself: the count belongs to its week)
  function coApLeft(c) { var a = c.coach.ap; return a && a.w === wdWk(c.year, c.week) ? Math.max(0, CO_REC.ap + (a.x || 0) - a.n) : CO_REC.ap; }   // (x: a scouting trip's extra time, src/36l)
  function coApUse(c) { var wk = wdWk(c.year, c.week), co = c.coach; if (!co.ap || co.ap.w !== wk) co.ap = { w: wk, n: 0 }; if (co.ap.n >= CO_REC.ap + (co.ap.x || 0)) return false; co.ap.n++; return true; }
  function coSigned(c) { return c.coach.yes.map(function (id) { return wdById(c.world, id); }).filter(function (p) { return p; }); }
  function coIsSigned(c, p) { return c.coach.yes.indexOf(p.i) >= 0; }
  // her interest in you against the bar she sets: { v, bar, yes, parts: [[what, points]] }. Reads only; no dice.
  function coInterest(c, p) {
    var W = c.world, co = c.coach, col = coIsCol(c), G = col ? coClass(c) : coGroup(c, wdDiv(W.y - p.by)), i = G.indexOf(p), f = G.length > 1 ? (i < 0 ? 0 : i) / (G.length - 1) : 1;
    var T = coPs(c, p), at = coAt(c), sc = coScOf(c, p), L = [['A coach is asking', CO_REC.base]], add = function (t, v) { v = Math.round(v); if (v) L.push([t, v]); };
    if (col) add(CM_SCHOOLS[co.sch].n + ': ' + ['an Elite', 'a Strong', 'a Solid'][coTierI(co.sch)] + ' school', CO_COL.school[coTierI(co.sch)]);
    add('Your reputation', coRep(c) * CO_REC.rep);
    add(CO_ATL[CO_WANT[T.k]] + ' ' + at[CO_WANT[T.k]] + ': what a ' + T.n + ' looks for', (at[CO_WANT[T.k]] - CO_AT0) * CO_REC.want);
    var n = 0, w = 0; co.pairs.forEach(function (pr) { n += (pr.w || 0) + (pr.l || 0); w += pr.w || 0; });
    if (n >= CO_REC.recMin) add('Your pair\'s results (' + w + '-' + (n - w) + ')', clamp((w / n - 0.5) * CO_REC.rec, CO_REC.recLo, CO_REC.recHi));
    if (sc && sc.s) add('You came to watch her', CO_REC.scout);
    if (sc && sc.v) add(col ? 'Her official visit' : 'You visited her family', CO_BUY.visit.v);   // (paid for, src/36l)
    if (sc && sc.p) { var P = CO_PITCH.filter(function (x) { return x[0] === sc.p; })[0]; if (P) add('Your pitch: ' + P[1], clamp((T.tr[P[2]] - 10) * CO_REC.pitch, CO_REC.pitchLo, CO_REC.pitchHi)); }
    var best = null; coSigned(c).forEach(function (q) { if (q === p || q.by !== p.by) return; var v = psFit(T.k, coPs(c, q).k); if (!best || v > best.v) best = { v: v, q: q }; });
    if (best && best.v) add(best.v > 0 ? 'She would click with ' + coFirst(best.q) : 'She would clash with ' + coFirst(best.q), best.v * CO_REC.mate);
    if (typeof p.m === 'number' && p.m) add(T.tr.loyal > 10 ? 'Loyal to her partner' : 'Ready for a change', -(T.tr.loyal - 10) * CO_REC.loyal);
    var v = L.reduce(function (s, x) { return s + x[1]; }, 0), bar = Math.round(CO_REC.barHi - (CO_REC.barHi - CO_REC.barLo) * f);
    return { v: clamp(v, 0, 100), bar: bar, yes: v >= bar, parts: L };
  }
  // watch her play: one piece of scouting time. You learn her traits and her exact rating, and she notices.
  function coScout(c, id) {
    var p = wdById(c.world, id); if (!p || !coFree(p) || (coScOf(c, p) || {}).s || !coApLeft(c)) return false;
    coApUse(c); coScSet(c, p).s = 1; return true;
  }
  // make your pitch: one piece of scouting time, one pitch per player a season
  function coPitch(c, id, k) {
    var p = wdById(c.world, id); if (!p || !coFree(p) || (coScOf(c, p) || {}).p || !CO_PITCH.some(function (x) { return x[0] === k; }) || !coApLeft(c)) return false;
    coApUse(c); coScSet(c, p).p = k; return true;
  }
  function coSquadRoom(c) { return coSquadMax(c) - c.coach.yes.length; }
  // sign her: only when her interest has reached her bar, and there is room
  function coSign(c, id) {
    var p = wdById(c.world, id), co = c.coach; if (!p || !coFree(p) || coIsSigned(c, p) || coSquadRoom(c) <= 0 || !coInterest(c, p).yes) return false;
    co.yes.push(id); coNews(c, coIsCol(c) ? p.n + ' has committed to ' + CM_SCHOOLS[co.sch].n + '. She arrives next season.' : p.n + ' signed with you. She waits in your squad for a partner born in ' + p.by + '.');
    return true;
  }
  function coRelease(c, id) { var co = c.coach, i = co.yes.indexOf(id), p = wdById(c.world, id); if (i < 0) return false; co.yes.splice(i, 1); if (p) coNews(c, p.n + ' was released from your squad.'); return true; }
  // can these two signed players be paired? Born the same year (they stay in one age group), both still free juniors, room for
  // another pair (CO_PAIRS, Stage 4), and not in the middle of a match day
  function coCanPair(c, a, b) { var W = c.world, p = wdById(W, a), q = wdById(W, b), co = c.coach; return !!(p && q && a !== b && !coPaid(c) && co.pairs.length < coPairsMax(c) && !coDayHeld(c) && co.yes.indexOf(a) >= 0 && co.yes.indexOf(b) >= 0 && p.by === q.by && coFree(p) && coFree(q)); }
  function coPairUp(c, a, b) { return coCanPair(c, a, b) ? coPair(c, a, b) : null; }
  // every week: signed players who are no longer free juniors leave the squad; scouting notes from older seasons go
  function coSquadWeek(c) {
    var co = c.coach, W = c.world;
    co.yes.slice().forEach(function (id) { var p = wdById(W, id); if (!p || !coFree(p)) { co.yes.splice(co.yes.indexOf(id), 1); if (p) coNews(c, p.n + ' has moved on and left your squad.'); } });
    if (co.sc) Object.keys(co.sc).forEach(function (k) { if (co.sc[k].y !== W.y) delete co.sc[k]; });
    delete co.ask; delete co.last;   // the old asking rule's notes (before Stage 3): nothing reads them
  }
  /* ---- Stage 3: the training week. One plan for the pair (they train together), Lily's own weekly rules per player (fpTrainWeek). ---- */
  var CO_PRE = [['bal', 'Balanced'], ['skill', 'Skills'], ['athl', 'Athletic'], ['taper', 'Taper'], ['rest', 'Rest']];
  function coAge(c, p) { return c.world.y - p.by; }
  function coBudget(age, st) { return trBudgetCM({ stage: st === 'c' ? 'college' : st === 'p' ? 'pro' : 'youth', age: age }); }   // the weekly hours of her stage: Lily's own rule
  function coPairBudget(c, pr) { var ps = coPlayers(c, pr); return ps ? Math.min(coBudget(coAge(c, ps[0]), ps[0].st), coBudget(coAge(c, ps[1]), ps[1].st)) : 8; }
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
    var at = coAt(c, pr), out = pr.st[0].inj > 0 || pr.st[1].inj > 0;
    coDice(c, function () {
      ps.forEach(function (p, i) {
        var st = pr.st[i], o = coBuyO(c, pr, wk, { lift: coLift(coTrainMul(c, p, st, pr)), risk: coRisk(at.phy), tire: 2 - coAtMul(at.phy) });   // (what he pays for: camps, video, courts, src/36l)
        var was = st.inj > 0, r = fpTrainWeek(p, st, coFoPlan(pr, i), coAge(c, p), wkN / 52 - 0.5, B, ev, o); lw.ups[i] = r.ups; lw.hurt[i] = r.hurt;
        if (!ev && !was) coMoAdd(st, coLoadMo(c, p, pr.tr, B));   // a Workhorse likes a full week and a Free spirit a light one (Stage 6)
        coMoAdd(st, (CO_MO.rest + (at.mot - CO_AT0) * CO_MO.mot - coMo(st)) * CO_MO.back - (r.hurt ? CO_MO.hurt : 0) - (st.e < CO_MO.tiredE ? CO_MO.tired : 0));
      });
    });
    // the pair's chemistry by the partner rule's weekly steps: a little Communication and Trust while both are fit, Rhythm
    // from training together (a pair shares its training days), and Rhythm fades in a training week one of them sat out
    if (!out) { coChem(c, pr, 'com', PT_CP.week.com); coChem(c, pr, 'tru', PT_CP.week.tru); }
    if (!ev) coChem(c, pr, 'rhy', out ? PT_CP.apart : PT_CP.day * PT_SH.cap.youth);
    pr.lw = lw;
    coCampEnd(c, pr, wk, ev);
    coCtlWeek(c, pr, wk, ev);
    var bits = ps.map(function (p, i) { return lw.hurt[i] ? coFirst(p) + ' is hurt, out ' + lw.hurt[i] + ' wk' + (lw.hurt[i] > 1 ? 's' : '') : lw.ups[i].length ? coFirst(p) + ' +' + lw.ups[i].join(', +') : ''; }).filter(function (x) { return x; });
    if (bits.length) coDigest(c, wk, bits.join(' · '));
  }
  // the week's training in the inbox (Eli's pick 3B, Dec 17): one message a week for all the pairs, a line each, and only the
  // last few weeks are kept, so a season's news (goals, matches, a pair leaving) is not pushed out by training lines
  var CO_DIGEST = 3;
  function coDigest(c, wk, line) {
    var N = (c.news || []).filter(function (x) { return x.tw === wk; })[0];
    if (N) { N.t += '\n' + line; return; }
    coNews(c, 'Training this week:\n' + line); c.news[0].tw = wk;
    var n = 0; c.news = c.news.filter(function (x) { return !x.tw || ++n <= CO_DIGEST; });
  }
  /* ---- Stage 3: the pair's matches. In their age group's events the pair's own matches are played by the match engine
     (the world's formula still plays everyone else's). Each match has its own seeded dice; nothing else's dice move. ---- */
  var CO_MS = 14;   // matches kept in the list
  // a full world player as a match player: her sheet, body and look; tired legs cost her what they cost Lily
  function coAsPlayer(c, p, st) {
    var q = { name: p.n.split(' ')[0], isEli: false, look: cmWdLook(p), g: 'f', bd: p.bd, age: coAge(c, p), _spm: 'auto', trait: null }, e = st ? st.e : 100, arch = WD_ARCH[p.a];
    // tiredness: a rested junior or college player plays at her rating and a tired one under it. A pro's rating is what she plays at
    // at the tour's usual tiredness (CO_PRO.eMid, src/36j): fresher than that she plays over it, more tired under it.
    var f = p.st === 'p' ? clamp(1 + (e - CO_PRO.eMid) / 700, 0.9, 1.04) : clamp(0.86 + e / 700, 0.86, 1);
    SK.forEach(function (k) { q[k] = clamp(Math.round(p.s[k] * f), 1, 99); });
    q.mental = clamp(q.mental + coMoMental(st) + coCompMental(coPs(c, p).tr), 1, 99);   // her morale and her Composure (Stage 2)
    q.sr = cmServes(p.s.serve, null, null); q.atk = cmShots(p.s.hit, arch === 'blocker' ? 'power' : arch === 'setter' ? 'placement' : 'balanced', null, null);
    return q;
  }
  function coPairOf(c, t) { var L = c.coach.pairs; for (var i = 0; i < L.length; i++) if ((L[i].a === t.p[0].i && L[i].b === t.p[1].i) || (L[i].a === t.p[1].i && L[i].b === t.p[0].i)) return L[i]; return null; }
  // the world's bracket asks: who won? (null: not one of the coach's matches)
  function coPlayFn(c) {
    if (!coHas(c) || !c.coach.pairs.length) return null;
    return function (ta, tb, ev, fin) {
      var pa = coPairOf(c, ta), pb = coPairOf(c, tb); if (!pa && !pb) return null;
      var won = coMatch(c, pa || pb, pa ? ta : tb, pa ? tb : ta, ev, fin, pa && pb ? pb : null);
      return pa ? won : !won;
    };
  }
  // one match of the pair's: fin is the finish the loser gets, which names the round
  // (pr2: the other team is a pair of the coach's too, so it is one match for both of them)
  function coMatch(c, pr, mine, opp, ev, fin, pr2) { var S = coMatchSet(c, pr, mine, opp, ev, fin, pr2); return coMatchApply(c, pr, S, coMatchSim(S)); }
  // the match before it is played: both teams, the plan and its own seed
  function coMatchSet(c, pr, mine, opp, ev, fin, pr2) {
    coPlanFix(c, pr); if (pr2) coPlanFix(c, pr2);
    var W = c.world, ps = coPlayers(c, pr), seed = hashN(W.seed + ':co:' + ev.key + ':' + fin + ':' + opp.id), age = Math.max(coAge(c, ps[0]), coAge(c, ps[1]));
    var us = [coAsPlayer(c, ps[0], pr.st[0]), coAsPlayer(c, ps[1], pr.st[1])], oN = cmSurname(opp.p[0]) + ' / ' + cmSurname(opp.p[1]), them, r0 = rnd, qs = pr2 ? coPlayers(c, pr2) : null;
    if (qs) { them = [coAsPlayer(c, qs[0], pr2.st[0]), coAsPlayer(c, qs[1], pr2.st[1])]; ptFxApply(them, coMatchFx(c, pr2)); }   // his other pair plays as itself: its own sheets, energy and chemistry
    else {
      rnd = srng(seed);   // the other team is made on this match's own dice
      try {
        them = makeOpp(clamp(opp.o * TVK, 0.5, 13), 2, oN, { g: 'f', age: age });
        them.forEach(function (q, j) { q.look = Object.assign({}, cmWdLook(opp.p[j]), { body: q.look.body, height: q.look.height }); cmHabit(q, opp.p[j]); });
        applyIdn(them, pickIdn(opp.o * TVK), true);
      } finally { rnd = r0; }
    }
    var MF = coMatchFx(c, pr); ptFxApply(us, MF);   // chemistry and style fit, by the partner rule: Trust -> morale, Rhythm -> the set, Communication -> calls and receive
    var plan = autoPlan({ net: netOf('f', age), age: age, autoFire: true, opp: them, chem: MF.com, blocker: us[0].block >= us[1].block ? 'eli' : 'partner' }, us, them);
    coGpApply(pr, plan);   // the coach's standing match plan (Stage 6); none set, and it is the pair's own plan
    return { key: coKey(ev, fin, opp), us: us, them: them, plan: plan, len: fin === 'pool' || fin === 'early' ? 'one21' : 'best3', seed: seed, oN: oN, o: opp.o, m: mine.o, ev: ev.name, f: fin, uN: cmSurname(ps[0]) + ' / ' + cmSurname(ps[1]), pr2: pr2 ? coPrKey(pr2) : '' };
  }
  function coMatchSim(S) { return seededSim(S.us, S.them, 2, S.plan, S.len, S.seed); }
  // the result goes on the pair: match XP by Lily's rule (what each of them did, times how strong the other team was), energy, their record
  function coMatchApply(c, pr, S, M) {
    var ps = coPlayers(c, pr), win = M.res === 'W', pr2 = S.pr2 ? coPrByKey(c, S.pr2) : null;
    if (pr2) {   // the same match from his other pair's side of the net
      var flip = function (x) { return [x[1], x[0]]; };
      coMatchApply(c, pr2, { o: S.m, m: S.o, oN: S.uN, ev: S.ev, f: S.f }, { res: win ? 'L' : 'W', sets: M.sets.map(flip), line: {}, us: M.them, rallies: M.rallies.map(function (r) { return { box: flip(r.box) }; }) });
    }
    var ups = ps.map(function (p, i) {
      var s0 = Object.assign({}, p.s), tr = coPs(c, p).tr, mult = clamp(1 + (S.o - p.o) / 14, 0.45, 2.2) * 0.6 * fpTalent(p, coAge(c, p), coLift(coMatchMul(c, p, pr)));
      coMoAdd(pr.st[i], win ? CO_MO.win : -CO_MO.loss * (1.5 - tr.comp / 20));
      xpStepsAt(M, XPF.cm, i, function (d) { fpGain(p, d, mult, coAge(c, p)); });
      pr.st[i].e = clamp(pr.st[i].e - 7, 0, 100);
      return SK.filter(function (k) { return p.s[k] > s0[k]; }).map(function (k) { return SKL[k] + ' ' + p.s[k]; });
    });
    pr.w = (pr.w || 0) + (win ? 1 : 0); pr.l = (pr.l || 0) + (win ? 0 : 1);
    coCarMatch(c, win);
    // a match together, by the partner rule's steps: Communication and Rhythm, Trust more for a win; a losing run wears on Trust
    coChem(c, pr, 'com', PT_CP.match.com); coChem(c, pr, 'rhy', PT_CP.match.rhy); coChem(c, pr, 'tru', win ? PT_CP.match.win : PT_CP.match.loss);
    pr.ls = win ? 0 : (pr.ls || 0) + 1; if (pr.ls >= PT_CP.run) coChem(c, pr, 'tru', PT_CP.runFall);
    pr.ms = (pr.ms || []).concat([{ w: wdWk(c.year, c.week), ev: S.ev, f: S.f, opp: S.oN, o: S.o, m: S.m, res: M.res, sets: M.sets.map(function (x) { return x[0] + '-' + x[1]; }).join(', '), ups: ups }]).slice(-CO_MS);
    coNews(c, (win ? 'Won ' : 'Lost ') + pr.ms[pr.ms.length - 1].sets + ' against ' + S.oN + ' (' + S.ev + ', ' + (CO_RDL[S.f] || S.f) + ')');
    return win;
  }

  /* ---- Stage 4: match days. With "Stop for their matches" on, the clock waits on Saturday at each of the pair's matches, so
     you can watch it or skip it. The world's bracket can't pause, so the seat looks ahead instead: it runs the week's events
     for the pair's age group on a COPY of the world, stopping at the pair's first match without a result (coProbe). Each
     result you get is kept (c.coach.md.ans); when none is left the events are run once for real with those results
     (coCommit). Nothing else may move the world's dice in between, so the calendar waits until their day is done. ---- */
  var coPM = { c: null, k: '', v: null };   // the look-ahead for this career as it stands (never another career's: its pairs are that career's own objects)
  function coKey(ev, fin, opp) { return ev.key + ':' + fin + ':' + opp.id; }
  function coMd(c) { var m = c.coach.md; return m && m.wk === wdWk(c.year, c.week) ? m : null; }
  function coDayOn(c) { var m = coMd(c); return !!(m && !m.done); }
  // a match day is on or a match of theirs waits: who the coach has and how his week is shared stay as they are
  function coDayHeld(c) { return coDayOn(c) || coRound(c).length > 0; }
  // the ratings the day began with, by player id (a day begun before Stage 4 kept them as the one pair's two numbers)
  function coMdO(c, md) { if (!Array.isArray(md.o)) return md.o || {}; var pr = c.coach.pairs[0], o = {}; if (pr) { o[pr.a] = md.o[0]; o[pr.b] = md.o[1]; } return o; }
  // the levels the coach's pairs play at that still have an event this week, in the week's own order. Each level's
  // events are run by themselves, in this order, by the look-ahead, by the real run and when nothing waits (coSettle).
  // The world rolls one of its dice for every bracket match whoever plays it (src/17 wdBracket), so a level's dice do
  // not depend on anyone's results: one level's matches never move another's.
  function coLvls(c) {
    var W = c.world, mine = {}, out = [];
    c.coach.pairs.forEach(function (pr) { var ps = coPlayers(c, pr); if (ps) mine[wdLvl(ps[0], W.y)] = 1; });
    wdEvents(c.year, c.week).forEach(function (e) { if (mine[e.lvl] && !W.done[e.key] && out.indexOf(e.lvl) < 0) out.push(e.lvl); });
    return out;
  }
  // every match of the coach's pairs that can be played now: [{ pr, pr2, S (the match, ready to play), ev, fin, n }], at
  // most one a pair. A pair whose next opponent hangs on a match not played yet is not in it until that match is over.
  function coRound(c) {
    if (!coHas(c) || !c.coach.stop || !c.coach.pairs.length || !c.world || c.retired || c.pending || c.ev || cmDay(c) < CM_EVDAY) return [];
    var md = coMd(c); if (md && md.done) return [];
    var D = coDual(c), L = D ? [] : coLvls(c); if (!D && !L.length) return [];   // (D: a college dual, src/36h: its courts are known at once)
    var k = [c.world.seed, wdWk(c.year, c.week), c.world.r, coFocus(c), md ? Object.keys(md.ans).sort().join(',') : '', coCtlKey(c), D ? 'dual' : ''].concat(c.coach.pairs.map(coPrKey)).join('|');
    if (coPM.c !== c || coPM.k !== k) coPM = { c: c, k: k, v: D ? coDualHits(c, D, md) : coProbe(c, L) };
    return coPM.v;
  }
  // the first of them (null when nothing waits)
  function coWaits(c) { return coRound(c)[0] || null; }
  function coProbe(c, L) {
    var md = coMd(c), W2 = JSON.parse(JSON.stringify(c.world)), hits = [], unsure = {}, busy = {}, O = md ? coMdO(c, md) : {};
    Object.keys(O).forEach(function (id) { var p = wdById(W2, +id); if (p) p.o = O[id]; });   // the ratings the day began with: the field and seeds must not move between matches
    L.forEach(function (lvl) {
      wdWeek(W2, c.year, c.week, null, coProSit(c), function (ta, tb, ev, fin) {
        var pa = coPairOf(c, ta), pb = coPairOf(c, tb), shaky = unsure[ta.id] || unsure[tb.id];
        if (!pa && !pb) { if (shaky) unsure[ta.id] = unsure[tb.id] = 1; return null; }
        var mine = pa ? ta : tb, opp = pa ? tb : ta, pr = pa || pb, a = md && !shaky ? md.ans[coKey(ev, fin, opp)] : null;
        if (a != null) return pa ? !!a : !a;
        // not played yet, or who plays it is not settled yet: whoever comes out of it is not known, and so on down the bracket
        if (!shaky && !busy[coPrKey(pr)] && !(pa && pb && busy[coPrKey(pb)])) hits.push({ pr: pr, pr2: pa && pb ? pb : null, mine: mine, opp: opp, ev: ev, fin: fin });
        busy[coPrKey(pr)] = 1; if (pa && pb) busy[coPrKey(pb)] = 1;
        unsure[ta.id] = unsure[tb.id] = 1;
        return null;
      }, lvl, coEntFn(c));
    });
    return hits.map(function (h) { return { pr: h.pr, pr2: h.pr2, S: coMatchSet(c, h.pr, h.mine, h.opp, h.ev, h.fin, h.pr2), ev: h.ev.name, fin: h.fin, n: md && md.n ? md.n[coPrKey(h.pr)] || 0 : 0 }; });
  }
  // today's match day record, begun the first time it is needed: { wk, o: { player id: rating as the day began },
  // ans: { match key: 1 won, 0 lost }, n: { pair key: matches played today }, live: { match key: rallies shown on its court },
  // acts: { match key: [{ k, t, plan }] what the coach changed in it, as a watched match of Lily's keeps them (src/30c) } }
  function coMdGet(c) {
    var md = coMd(c);
    if (!md) { md = c.coach.md = { wk: wdWk(c.year, c.week), o: {}, ans: {}, n: {} }; c.coach.pairs.forEach(function (pr) { (coPlayers(c, pr) || []).forEach(function (p) { md.o[p.i] = p.o; }); }); }
    if (!md.n) md.n = {};
    return md;
  }
  // a match on its court: played once on its own dice, then again from each point the coach changed something (the same
  // steps a watched match takes live), so a court reopened later is the same match
  function coCourtSim(c, S) {
    var md = coMd(c), A = (md && md.acts && md.acts[S.key]) || [], M = coMatchSim(S);
    A.forEach(function (a) { if (a.k <= M.rallies.length) matchResim(M, a.k, a.t, JSON.parse(JSON.stringify(a.plan)), 2, S.len); });
    return M;
  }
  function coCourtPlan(c, S) { var md = coMd(c), A = (md && md.acts && md.acts[S.key]) || []; return JSON.parse(JSON.stringify(A.length ? A[A.length - 1].plan : S.plan)); }
  function coCourtAct(c, key, k, t, plan) { var md = coMdGet(c); if (!md.acts) md.acts = {}; (md.acts[key] = md.acts[key] || []).push({ k: k, t: t, plan: JSON.parse(JSON.stringify(plan)) }); }
  function coCourtK(c, key) { var md = coMd(c); return (md && md.live && md.live[key]) || 0; }
  function coCourtSet(c, key, k) { var md = coMdGet(c); if (!md.live) md.live = {}; md.live[key] = k; }
  // a result comes in (M: the match as played; w: which waiting match, the first when left out). When it was the last
  // match of the day for every pair, the events are run for real.
  function coAnswer(c, M, w) {
    var R = coRound(c); w = w ? R.filter(function (x) { return x.S.key === w.S.key; })[0] : R[0]; if (!w) return;
    var md = coMdGet(c);
    [w.pr, w.pr2].forEach(function (pr) { if (pr) md.n[coPrKey(pr)] = (md.n[coPrKey(pr)] || 0) + 1; });
    md.ans[w.S.key] = coMatchApply(c, w.pr, w.S, M || coMatchSim(w.S)) ? 1 : 0;
    if (md.live) delete md.live[w.S.key]; if (md.acts) delete md.acts[w.S.key];
    if (!coRound(c).length) coCommit(c);
  }
  // With "Stop for their matches" on, coRound looks ahead on a copy of the world with only the pairs' levels. When that look
  // finds no match for them, the Saturday plays nothing, and the week's end would play every level in a different order on
  // different dice, so a pair could land in a match the calendar never stopped for. Play their levels first, as the
  // look-ahead did, so the week's end finds nothing new for them.
  function coSettle(c) {
    if (!coHas(c) || !c.coach.stop || !c.coach.pairs.length || cmDay(c) < CM_EVDAY || coMd(c) || coWaits(c)) return;
    coLvls(c).forEach(function (lvl) { wdWeek(c.world, c.year, c.week, null, coProSit(c), coPlayFn(c), lvl, coEntFn(c)); });
  }
  function coSkipAll(c) { var n = 0; while (coWaits(c) && n++ < 40) coAnswer(c, null); }
  function coCommit(c) {
    var md = coMd(c), W = c.world; if (!md || md.done) return;
    var D = coDual(c); if (D) { coDualEnd(c, D, md); md.done = 1; md.ans = {}; delete md.live; delete md.acts; return; }
    var O = coMdO(c, md), now = {}, P = [];
    c.coach.pairs.forEach(function (pr) { (coPlayers(c, pr) || []).forEach(function (p) { P.push(p); now[p.i] = p.o; if (O[p.i] != null) p.o = O[p.i]; }); });
    try {
      coLvls(c).forEach(function (lvl) {
        wdWeek(W, c.year, c.week, null, coProSit(c), function (ta, tb, ev, fin) {
          var pa = coPairOf(c, ta), pb = coPairOf(c, tb); if (!pa && !pb) return null;
          var a = md.ans[coKey(ev, fin, pa ? tb : ta)];
          if (a == null) a = coMatch(c, pa || pb, pa ? ta : tb, pa ? tb : ta, ev, fin, pa && pb ? pb : null) ? 1 : 0;   // never expected: a match the look-ahead did not see is played now
          return pa ? !!a : !a;
        }, lvl, coEntFn(c));
      });
    } finally { P.forEach(function (p) { p.o = now[p.i]; fpSync(p); }); }
    md.done = 1; md.ans = {}; delete md.live; delete md.acts;
  }

  // the pair's next event this season (null when none is left), and every event of one level this season
  // (pr left out: the coach's first pair, or for coNextEv the soonest event of any of his pairs)
  function coLvl(c, pr) { pr = pr || c.coach.pairs[0]; var ps = pr && coPlayers(c, pr); return ps ? wdLvl(ps[0], c.world.y) : ''; }
  function coNextEv(c, pr) {
    var W = c.world, lv = {}; (pr ? [pr] : c.coach.pairs).forEach(function (x) { var l = coLvl(c, x); if (l) lv[l] = 1; });
    if (!Object.keys(lv).length) return null;
    var D = coDualList(c).filter(function (d) { return !d.done && d.w >= c.week; })[0];   // a college team's next dual
    var PT = coJob(c) === 'pro' && c.coach.pairs[0] ? coProTiers(c, c.coach.pairs[0]) : null;   // a pro pair: the tour events its place is in line for
    for (var w = c.week; w <= 52; w++) {
      if (D && D.w === w) return { name: D.name, tier: 'dual', w: w, inW: w - c.week };
      var L = wdEvents(c.year, w).filter(function (e) { return lv[e.lvl] && !W.done[e.key] && (!PT || PT[e.tier]); }); if (L.length) return { name: L[0].name, tier: L[0].tier, w: w, inW: w - c.week };
    }
    return null;
  }
  function coSeason(c, lvl) {
    var out = [], W = c.world;
    var PT = lvl === 'p' && coJob(c) === 'pro' && c.coach.pairs[0] ? coProTiers(c, c.coach.pairs[0]) : null;   // a pro pair's season: the tour events its place is in line for (src/36j)
    for (var w = 1; w <= 52; w++) wdEvents(c.year, w).forEach(function (e) { if (e.lvl === lvl && (!PT || W.done[e.key] || PT[e.tier])) out.push({ key: e.key, name: e.name, tier: e.tier, w: w, done: !!W.done[e.key] }); });
    if (lvl === 'c') out = coDualList(c).concat(out);   // a college coach's duals come first in the season
    return out;
  }
  // once a week, from the career's week end, after the world's events: each pair's training week, then a pair the world has parted (one stopped playing, or they left for different levels) ends
  function coWeek(c) {
    if (!coHas(c)) return;
    coDualWeek(c);       // a college dual nobody stopped for is played now (src/36h)
    delete c.coach.md;   // yesterday's match day is over
    var wk = wdWk(c.year, c.week), evs = wdEvents(c.year, c.week);
    c.coach.pairs.forEach(function (pr) {   // the finish the two hold together this week
      var ps = coPlayers(c, pr); if (!ps) return;
      var lvl = wdLvl(ps[0], c.world.y), mine = {};
      (ps[0].res || []).forEach(function (x) { mine[x] = 1; });
      (ps[1].res || []).forEach(function (x) { var r = wdDec(x); if (!mine[x] || r.wk !== wk) return; var ev = evs.filter(function (e) { return e.lvl === lvl && e.tier === r.tier; })[0]; coNews(c, (ev ? ev.name : (CO_TIERL[r.tier] || r.tier) + ' event') + ': ' + (FINL[r.fin] || r.fin), r.fin === 'champ' || r.fin === 'final'); coCarFinish(c, pr, r.tier, r.fin); if (r.fin === 'champ' && pr.st) pr.st.forEach(function (st) { coMoAdd(st, CO_MO.champ); }); });
    });
    coPrune(c);
    c.coach.pairs.forEach(function (pr) { coTrain(c, pr, c.year, c.week); });
    coSquadWeek(c);
    coCarWeek(c);
  }
