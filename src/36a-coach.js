  /* ---------- coach mode: the coach seat's rules (docs/coach-mode.md) ----------
     The coach seat lives inside Lily's career, in her world and on her clock: c.coach =
       { v, n coach's name, r dice counter, rep reputation, job rung ('pair'), y0 first season,
         pairs: [{ a, b world player ids, y0 }], yes: [ids who said yes, waiting for a second], ask: { id: season asked },
         last: { id, yes } the latest answer, hist: [{ a, b, n, y0, y1, why }] }.
     Coached players are full players (src/18) on their world players, marked co: 1 (and k: 1, kept).
     Rules here use their own dice (coDice), read Lily's career only through c.world, and write only c.coach and the
     coached players. Career code calls coWeek once a week and nothing else. Every name starts with co. */
  var CO_V = 1;
  var CO_NEEDS = ['clamp', 'rnd', 'hashN', 'srng', 'fpMake', 'fpDrop', 'wdById', 'wdDiv', 'wdLvl', 'wdPair'];
  // asking a junior to train with you: the best in her age group says yes 2 times in 10 to an unknown coach, the lowest 9 in 10;
  // each reputation point adds 0.4 points (docs/realism.md has no source for this; a game assumption, kept simple)
  var CO_ASK = { top: 0.2, last: 0.9, rep: 0.004, lo: 0.1, hi: 0.97 };
  var CO_DIVS = ['12U', '14U', '16U', '18U'];
  function coHas(c) { return !!(c && c.coach && c.coach.v === CO_V && c.world); }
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
    return c.coach;
  }
  // the age groups a coach can work in: not Lily's own (docs/coach-mode.md, open question 1)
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
    if (yes) { co.yes.push(id); if (co.yes.length === 1) co.ask = {}; else coPair(c); }   // after the first yes the question is new: who joins her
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
    co.pairs.push(pr); return pr;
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
  }
  // once a week, from the career's week end: a pair the world has parted (one stopped playing, or they left for different levels) ends
  function coWeek(c) {
    if (!coHas(c)) return;
    c.coach.pairs.slice().forEach(function (pr) {
      var ps = coPlayers(c, pr);
      if (!ps || ps[0].m !== ps[1].i || ps[1].m !== ps[0].i || ps[0].st === 'x' || ps[1].st === 'x') coEnd(c, pr, ps && (ps[0].st !== 'y' || ps[1].st !== 'y') ? 'grown' : 'split');
    });
  }
