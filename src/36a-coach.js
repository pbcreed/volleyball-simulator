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
  function coStart(c, name, mk) {
    if (!c || !c.world || c.coach) return null;
    c.coach = { v: CO_V, n: String(name || '').replace(/\s+/g, ' ').trim().slice(0, 20) || 'Coach', r: 0, rep: 0, job: 'pair', y0: c.world.y, pairs: [], yes: [], hist: [] };
    coSetup(c, mk);
    coNews(c, 'Welcome, Coach ' + c.coach.n + '. Start on Recruit: sign two players born the same year, then pair them on Squad.', true);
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
    coNews(c, co.hist[0].n + (why === 'grown' ? ' have moved on from juniors.' : ' went separate ways.') + ' You can pair two new players.', true);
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
  function coAt(c) { var a = c.coach.at, o = {}; CO_AT.forEach(function (k) { o[k] = a && a[k] >= 1 ? a[k] : CO_AT0; }); return o; }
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
    if (d > 0) m = F.up * (k === 'com' ? coTrMul((A.voice + B.voice) / 2, 0.15) : k === 'tru' ? coTrMul((A.loyal + B.loyal) / 2, 0.15) * coAtMul(coAt(c).mot) : 1);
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
  function coTrainMul(c, p, st) { return coAtMul(coAt(c).tec) * coTrMul(coPs(c, p).tr.work) * (1 + (coMo(st) - CO_MO.base) / CO_MO.xp); }
  // and a match: the coach's Tactical and her Drive
  function coMatchMul(c, p) { return coAtMul(coAt(c).tac) * coTrMul(coPs(c, p).tr.drive); }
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
  function coApLeft(c) { var a = c.coach.ap; return a && a.w === wdWk(c.year, c.week) ? Math.max(0, CO_REC.ap - a.n) : CO_REC.ap; }
  function coApUse(c) { var wk = wdWk(c.year, c.week), co = c.coach; if (!co.ap || co.ap.w !== wk) co.ap = { w: wk, n: 0 }; if (co.ap.n >= CO_REC.ap) return false; co.ap.n++; return true; }
  function coSigned(c) { return c.coach.yes.map(function (id) { return wdById(c.world, id); }).filter(function (p) { return p; }); }
  function coIsSigned(c, p) { return c.coach.yes.indexOf(p.i) >= 0; }
  // her interest in you against the bar she sets: { v, bar, yes, parts: [[what, points]] }. Reads only; no dice.
  function coInterest(c, p) {
    var W = c.world, co = c.coach, G = coGroup(c, wdDiv(W.y - p.by)), i = G.indexOf(p), f = G.length > 1 ? (i < 0 ? 0 : i) / (G.length - 1) : 1;
    var T = coPs(c, p), at = coAt(c), sc = coScOf(c, p), L = [['A coach is asking', CO_REC.base]], add = function (t, v) { v = Math.round(v); if (v) L.push([t, v]); };
    add('Your reputation', co.rep * CO_REC.rep);
    add(CO_ATL[CO_WANT[T.k]] + ' ' + at[CO_WANT[T.k]] + ': what a ' + T.n + ' looks for', (at[CO_WANT[T.k]] - CO_AT0) * CO_REC.want);
    var n = 0, w = 0; co.pairs.forEach(function (pr) { n += (pr.w || 0) + (pr.l || 0); w += pr.w || 0; });
    if (n >= CO_REC.recMin) add('Your pair\'s results (' + w + '-' + (n - w) + ')', clamp((w / n - 0.5) * CO_REC.rec, CO_REC.recLo, CO_REC.recHi));
    if (sc && sc.s) add('You came to watch her', CO_REC.scout);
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
  function coSquadRoom(c) { return CO_REC.sq - c.coach.yes.length; }
  // sign her: only when her interest has reached her bar, and there is room
  function coSign(c, id) {
    var p = wdById(c.world, id), co = c.coach; if (!p || !coFree(p) || coIsSigned(c, p) || coSquadRoom(c) <= 0 || !coInterest(c, p).yes) return false;
    co.yes.push(id); coNews(c, p.n + ' signed with you. She waits in your squad for a partner born in ' + p.by + '.');
    return true;
  }
  function coRelease(c, id) { var co = c.coach, i = co.yes.indexOf(id), p = wdById(c.world, id); if (i < 0) return false; co.yes.splice(i, 1); if (p) coNews(c, p.n + ' was released from your squad.'); return true; }
  // can these two signed players be paired? Born the same year (they stay in one age group), both still free juniors, no pair yet
  function coCanPair(c, a, b) { var W = c.world, p = wdById(W, a), q = wdById(W, b), co = c.coach; return !!(p && q && a !== b && !co.pairs.length && co.yes.indexOf(a) >= 0 && co.yes.indexOf(b) >= 0 && p.by === q.by && coFree(p) && coFree(q)); }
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
    var at = coAt(c), out = pr.st[0].inj > 0 || pr.st[1].inj > 0;
    coDice(c, function () {
      ps.forEach(function (p, i) {
        var st = pr.st[i], o = { lift: coLift(coTrainMul(c, p, st)), risk: coRisk(at.phy), tire: 2 - coAtMul(at.phy) };
        var r = fpTrainWeek(p, st, pr.tr, coAge(c, p), wkN / 52 - 0.5, B, ev, o); lw.ups[i] = r.ups; lw.hurt[i] = r.hurt;
        coMoAdd(st, (CO_MO.rest + (at.mot - CO_AT0) * CO_MO.mot - coMo(st)) * CO_MO.back - (r.hurt ? CO_MO.hurt : 0) - (st.e < CO_MO.tiredE ? CO_MO.tired : 0));
      });
    });
    // the pair's chemistry by the partner rule's weekly steps: a little Communication and Trust while both are fit, Rhythm
    // from training together (a pair shares its training days), and Rhythm fades in a training week one of them sat out
    if (!out) { coChem(c, pr, 'com', PT_CP.week.com); coChem(c, pr, 'tru', PT_CP.week.tru); }
    if (!ev) coChem(c, pr, 'rhy', out ? PT_CP.apart : PT_CP.day * PT_SH.cap.youth);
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
    q.mental = clamp(q.mental + coMoMental(st) + coCompMental(coPs(c, p).tr), 1, 99);   // her morale and her Composure (Stage 2)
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
    var MF = coMatchFx(c, pr); ptFxApply(us, MF);   // chemistry and style fit, by the partner rule: Trust -> morale, Rhythm -> the set, Communication -> calls and receive
    var plan = autoPlan({ net: netOf('f', age), age: age, autoFire: true, opp: them, chem: MF.com, blocker: us[0].block >= us[1].block ? 'eli' : 'partner' }, us, them);
    return { key: coKey(ev, fin, opp), us: us, them: them, plan: plan, len: fin === 'pool' || fin === 'early' ? 'one21' : 'best3', seed: seed, oN: oN, o: opp.o, m: mine.o, ev: ev.name, f: fin };
  }
  function coMatchSim(S) { return seededSim(S.us, S.them, 2, S.plan, S.len, S.seed); }
  // the result goes on the pair: match XP by Lily's rule (what each of them did, times how strong the other team was), energy, their record
  function coMatchApply(c, pr, S, M) {
    var ps = coPlayers(c, pr), win = M.res === 'W';
    var ups = ps.map(function (p, i) {
      var s0 = Object.assign({}, p.s), tr = coPs(c, p).tr, mult = clamp(1 + (S.o - p.o) / 14, 0.45, 2.2) * 0.6 * fpTalent(p, coAge(c, p), coLift(coMatchMul(c, p)));
      coMoAdd(pr.st[i], win ? CO_MO.win : -CO_MO.loss * (1.5 - tr.comp / 20));
      xpStepsAt(M, XPF.cm, i, function (d) { fpGain(p, d, mult, coAge(c, p)); });
      pr.st[i].e = clamp(pr.st[i].e - 7, 0, 100);
      return SK.filter(function (k) { return p.s[k] > s0[k]; }).map(function (k) { return SKL[k] + ' ' + p.s[k]; });
    });
    pr.w = (pr.w || 0) + (win ? 1 : 0); pr.l = (pr.l || 0) + (win ? 0 : 1);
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
      (ps[1].res || []).forEach(function (x) { var r = wdDec(x); if (!mine[x] || r.wk !== wk) return; var ev = evs.filter(function (e) { return e.lvl === lvl && e.tier === r.tier; })[0]; coNews(c, (ev ? ev.name : (CO_TIERL[r.tier] || r.tier) + ' event') + ': ' + (FINL[r.fin] || r.fin), r.fin === 'champ' || r.fin === 'final'); if (r.fin === 'champ' && pr.st) pr.st.forEach(function (st) { coMoAdd(st, CO_MO.champ); }); });
    });
    c.coach.pairs.slice().forEach(function (pr) {
      var ps = coPlayers(c, pr);
      if (!ps || ps[0].m !== ps[1].i || ps[1].m !== ps[0].i || ps[0].st === 'x' || ps[1].st === 'x') coEnd(c, pr, ps && (ps[0].st !== 'y' || ps[1].st !== 'y') ? 'grown' : 'split');
    });
    c.coach.pairs.forEach(function (pr) { coTrain(c, pr, c.year, c.week); });
    coSquadWeek(c);
  }
