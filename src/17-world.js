  /* ---------- the player world (audit R11 and R12; Eli's decision 2026-12-06: W2 + U2) ----------
     Everyone Lily can meet: individual players who age, improve, pair up, split and retire, the schools they play for
     and the calendar tables everyone plays in. Other teams' results come from a quick formula (wdWin), not the match
     engine; Lily's own matches stay on the engine. Rules for this part:
     - no page, storage, screen or career code, so it loads and runs in plain Node (tests/world.js);
     - never the game's dice (rnd): the world rolls its own seeded dice (W.r), so it can't shift a seeded career's dice;
     - the world is plain data (C.cm.world), saved with the career. Old results are trimmed after 365 days.
     Players: i id, n name, by birth year, pt potential (OVR at their peak), o OVR now, a archetype (WD_ARCH index),
     ls look seed (or lk, a look kept from an older save), st y youth / c college / p pro, sc school (CM_SCHOOLS index),
     m partner id (0 none, 'L' Lily), rt retirement age, res recent results (wdEnc numbers), k kept (part of Lily's story),
     rv one of Lily's current rivals (their pair doesn't split while the rivalry is on). Lily's current partner also holds
     s skill sheet, xp skill XP, bd body and g (src/30a-partner.js owns those). */
  var CM_FIRST = ['Maya', 'Kenzie', 'Ava', 'Brooke', 'Sienna', 'Jada', 'Riley', 'Harper', 'Nia', 'Tessa', 'Leah', 'Camila', 'Quinn', 'Paige', 'Sofia', 'Morgan', 'Kira', 'Elena', 'Dani', 'Rory', 'Ella', 'Zoe', 'Lia', 'Grace', 'Hana', 'Ivy', 'Jules', 'Mila', 'Nora', 'Skye'];
  var CM_LAST = ['Reyes', 'Carter', 'Nguyen', 'Brooks', 'Okafor', 'Larsen', 'Patel', 'Silva', 'Kim', 'Morales', 'Hayes', 'Fischer', 'Tanaka', 'Bennett', 'Ortiz', 'Walsh', 'Rossi', 'Diaz', 'Park', 'Moreau', 'Hale', 'Stone', 'Vega', 'Price', 'Lowe'];
  var CM_CITY = ['Huntington Beach', 'Manhattan Beach', 'Chicago', 'Austin', 'Atlanta', 'Denver', 'Oklahoma City', 'Hermosa Beach', 'Miami', 'Virginia Beach', 'New York', 'Seattle'];
  var CM_SCHOOLS = [
    { n: 'Pacific Tech', tier: 'Elite', min: 46, tb: 1.15, pb: 5, base: 55 }, { n: 'Sunset State', tier: 'Elite', min: 44, tb: 1.14, pb: 4, base: 54 },
    { n: 'Gulf Coast University', tier: 'Strong', min: 38, tb: 1.08, pb: 2, base: 51 }, { n: 'Red River College', tier: 'Strong', min: 36, tb: 1.07, pb: 1, base: 50 },
    { n: 'Prairie A&M', tier: 'Solid', min: 0, tb: 1.0, pb: -1, base: 47 }, { n: 'Lakeshore University', tier: 'Solid', min: 0, tb: 1.0, pb: -2, base: 46 }
  ];
  var CM_DIV = { '12U': 16, '14U': 29, '16U': 40, '18U': 47 };
  // ranking points per finish, times the tier's weight (Lily's and everyone else's)
  var CM_P = { champ: 100, final: 70, kob2: 60, semi: 45, kob3: 40, qf: 30, pool: 12, early: 12, kob4: 12, dualW: 8, dualL: 2 }, CM_TM = { local: 1, regional: 1.8, nationals: 3, dual: 1, conference: 1.6, ncaa: 3, open: 1.2, pro: 1, finals: 2, olympics: 3 };
  // Lily's calendar, as data: one table per stage. cmEvents() turns this season's table into events.
  // Each event: w = week, n = name, tier, fmt = format (pool, double, cap, kotb; none = plain bracket), rounds = 4 or 5,
  // need = entry rule (rank: youth rank, wins: season wins, prank: pro rank). Field strength: youth add to the age group's base,
  // college add to the school's base (or a fixed base), pro a fixed base or the tour formula.
  var CM_CAL = {
    youth: {
      base: { 12: 11, 13: 18.5, 14: 24.5, 15: 30.5, 16: 35.5, 17: 40.5, 18: 43 },   // field strength by age; CM_DIV if missing (Eli, Dec 13, 2B: 3 points easier than before)
      events: [
        { w: 18, n: 'Spring Club Open', add: 0, tier: 'local', fmt: 'pool' },
        { w: 21, n: 'Beach Bash', add: 0, tier: 'local', fmt: 'kotb' },
        { w: 24, n: 'Summer Classic', add: 2, tier: 'local', fmt: 'double' },
        { w: 27, n: 'Regional Championship', add: 4, tier: 'regional', fmt: 'pool' },
        { w: 30, n: 'Sandstorm Open', add: 2, tier: 'local', fmt: 'cap' },
        { w: 33, n: 'Junior Nationals', add: 8, tier: 'nationals', fmt: 'pool', rounds: 5, need: { rank: 16 } }   // top 16 of her age group's table
      ]
    },
    college: {
      duals: { from: 8, to: 16, spread: 9, off: -3 },   // weekly duals vs other schools: school base + (w*7 + year) % spread + off
      events: [
        { w: 18, n: 'Conference Championship', add: 3, tier: 'conference', fmt: 'double' },
        { w: 20, n: 'Collegiate Pairs Championship', base: 61, tier: 'ncaa', fmt: 'pool', rounds: 5, need: { wins: 5 } },
        { w: 26, n: 'Amateur Open', base: 54, tier: 'open', fmt: 'cap' },
        { w: 30, n: 'Summer Open (Queen of the Beach)', base: 56, tier: 'open', fmt: 'kotb' }
      ]
    },
    pro: {   // the real tour shape (decision C2): one tour event a week, the big events on their cycles. Formats and points: WD_TOUR
      futures: [12, 15, 18, 21, 24, 27, 30, 33, 36], challenge: [13, 16, 19, 22, 25, 28, 31, 34], elite: [14, 17, 20, 23, 26, 29, 32, 35],
      worlds: { w: 38, from: 2039, every: 2 }, olympics: { w: 31, from: 2040, every: 4 }, finals: { w: 40 }
    }
  };

  // ---- world settings (game assumptions where no real data was found; see docs/realism.md)
  var WD_SET = {
    cohort: 28,          // new 11-year-olds each year
    college: 15,         // of each year's 18-year-olds, how many play college (the rest stop playing seriously)
    pro: 10,             // of each year's college seniors, how many turn pro
    proDirect: 58,       // an 18-year-old this good skips college
    proMin: 54,          // a pro of 26 or older below this retires
    stay: { y: 0.45, c: 0.5, p: 0.62, pOly: 0.45 },   // chance a pair stays together into the next season (pOly: after an Olympic year)
    split: 0.012,        // chance a pro pair splits at any one event week
    lily: 4,             // Lily's own entry lists cluster closer to her event's level, so her opponents stay as strong as before
    field: 12,           // how tightly an event's entry list clusters around its level (OVR); sets the pro upset rate (docs/realism.md)
    n: 16                // entry list size
  };
  var WD_ARCH = ['defender', 'blocker', 'allround', 'setter'];
  // the typical (median) player's OVR by age; a player's curve is their potential times this over 60
  var WD_AGE = { 11: 9, 12: 14, 13: 21.5, 14: 27.5, 15: 33.5, 16: 38.5, 17: 43.5, 18: 46, 19: 49, 20: 51.5, 21: 53.5, 22: 55.5, 23: 57, 24: 58, 25: 59, 26: 59.5,
    27: 60, 28: 60, 29: 60, 30: 60, 31: 59.5, 32: 59, 33: 58, 34: 57, 35: 56, 36: 54.5, 37: 53, 38: 51.5, 39: 50, 40: 48.5 };
  // stored codes: append only, never reorder (saved results use the positions)
  var WD_TIER = ['local', 'regional', 'nationals', 'dual', 'conference', 'ncaa', 'open', 'pro', 'finals', 'olympics', 'futures', 'challenge', 'elite', 'worlds'];
  var WD_FIN = ['champ', 'final', 'semi', 'qf', 'pool', 'early', 'kob2', 'kob3', 'kob4', 'dualW', 'dualL', 'third', 'fourth', 'r9', 'r13', 'r17', 'r19', 'r21', 'r25', 'r33'];   // 20 at most (wdEnc)

  function wdClamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wdR1(v) { return Math.round(v * 10) / 10; }
  // the world's own dice: mulberry32 on W.r, which is saved, so a reload continues the same sequence
  function wdR(W) { var a = W.r = (W.r + 0x6D2B79F5) | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function wdN(W) { var u = Math.max(1e-9, wdR(W)), v = wdR(W); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function wdPick(W, a) { return a[Math.floor(wdR(W) * a.length)]; }
  function wdAgeF(a) { return (WD_AGE[wdClamp(Math.round(a), 11, 40)] || 9) / 60; }
  function wdDiv(a) { return a <= 12 ? '12U' : a <= 14 ? '14U' : a <= 16 ? '16U' : '18U'; }
  function wdDivAges(d) { return ({ '12U': [11, 12], '14U': [13, 14], '16U': [15, 16], '18U': [17, 18] })[d]; }
  function wdWk(y, w) { return y * 52 + w; }
  function wdEnc(wk, tier, fin) { return wk * 1000 + Math.max(0, WD_TIER.indexOf(tier)) * 20 + Math.max(0, WD_FIN.indexOf(fin)); }
  function wdDec(x) { var wk = Math.floor(x / 1000), r = x - wk * 1000; return { wk: wk, tier: WD_TIER[Math.floor(r / 20)], fin: WD_FIN[r % 20] }; }
  function wdPtsOf(tier, fin) { var T = WD_TOUR[tier]; if (T && T.pts[fin] != null) return Math.round(T.pts[fin] / WD_PDIV); return Math.round((CM_P[fin] || 0) * (CM_TM[tier] || 1)); }
  function wdOly(y) { return wdCycle(CM_CAL.pro.olympics, y); }
  function wdCycle(c, y) { return y >= c.from && (y - c.from) % c.every === 0; }

  function wdIdx(W) { var m = {}; W.P.forEach(function (p) { m[p.i] = p; }); return m; }
  function wdLvl(p, y) { return p.st === 'y' ? 'y' + wdDiv(y - p.by) : p.st === 'c' ? 'c' : p.st === 'p' ? 'p' : ''; }
  function wdAdd(W, by, o, st, sc) {
    var age = W.y - by, p = { i: W.nx++, n: wdPick(W, CM_FIRST) + ' ' + wdPick(W, CM_LAST), by: by, pt: 0, o: 0, a: Math.floor(wdR(W) * 4), ls: Math.floor(wdR(W) * 1e9), st: st || 'y', m: 0, rt: Math.round(wdClamp(33 + wdN(W) * 2.5, 28, 40)), res: [] };
    if (o == null) { p.pt = wdR1(wdClamp(60 + wdN(W) * 8, 35, 90)); p.o = wdR1(wdClamp(p.pt * wdAgeF(age) + wdN(W) * 1.5, 1, 99)); }
    else { p.o = wdR1(o); p.pt = wdR1(wdClamp(o / wdAgeF(age), o, 95)); }
    if (sc != null) p.sc = sc;
    W.P.push(p); return p;
  }

  // a new world for a career starting in year y: thirty seasons of history are played out first, so every age is filled
  function wdNew(seed, y) {
    var W = { v: 1, seed: seed >>> 0, r: seed | 0, y: y - 31, nx: 1, P: [], done: {}, L: { res: [] } };
    for (var yy = y - 30; yy <= y; yy++) wdSeason(W, yy);
    return W;
  }

  // a new season: everyone is a year older, grows or declines, moves up a level or stops, and pairs up again
  function wdSeason(W, y) {
    if (W.y >= y) return;
    W.y = y;
    for (var i = 0; i < WD_SET.cohort; i++) wdAdd(W, y - 11);
    W.P.forEach(function (p) {
      if (p.st === 'x' || p.m === 'L' || p.s) return;   // a full player's rating comes from her skill sheet (src/18), not from the curve
      var age = y - p.by, dev = p.o - p.pt * wdAgeF(age - 1);   // form above or below their curve fades, plus a new year's luck
      p.o = wdR1(wdClamp(p.pt * wdAgeF(age) + dev * 0.6 + wdN(W) * 1.2, 1, 99));
    });
    // moving up: by birth year, the best go on
    var byY = {};
    W.P.forEach(function (p) { if (p.m !== 'L' && ((p.st === 'y' && y - p.by >= 19) || (p.st === 'c' && y - p.by >= 23))) (byY[p.st + p.by] = byY[p.st + p.by] || []).push(p); });
    Object.keys(byY).forEach(function (k) {
      var L = byY[k].sort(function (a, b) { return b.o - a.o; });
      if (k.charAt(0) === 'y') {
        var col = 0;
        L.forEach(function (p) {
          if (p.o >= WD_SET.proDirect) p.st = 'p';
          else if (col < WD_SET.college) { p.st = 'c'; p.sc = Math.min(CM_SCHOOLS.length - 1, Math.floor(col * CM_SCHOOLS.length / WD_SET.college)); col++; }
          else p.st = 'x';
        });
      } else L.forEach(function (p, j) { p.st = j < WD_SET.pro ? 'p' : 'x'; if (p.st === 'p') delete p.sc; });
    });
    W.P.forEach(function (p) { var age = y - p.by; if (p.st === 'p' && p.m !== 'L' && (age >= p.rt || (age >= 26 && p.o < WD_SET.proMin))) p.st = 'x'; });
    var M = wdIdx(W);
    W.P.forEach(function (p) { if (p.st === 'x' && typeof p.m === 'number' && p.m && M[p.m]) { M[p.m].m = 0; p.m = 0; } });
    W.P = W.P.filter(function (p) { return p.st !== 'x' || p.k; });
    W.P.forEach(function (p) { wdTrim(p, wdWk(y, 1)); });
    wdTrim(W.L, wdWk(y, 1)); if (W.L.cy) W.L.cy = W.L.cy.filter(function (c) { return c.wk > wdWk(y, 1) - 52; });
    Object.keys(W.done).forEach(function (k) { if (+k.split('-')[0] < y - 1) delete W.done[k]; });
    wdPair(W, y, false);
  }
  function wdTrim(p, wk) { p.res = p.res.filter(function (x) { return Math.floor(x / 1000) > wk - 52; }); }

  // pairing: pairs that stay together keep going, everyone else pairs with the closest player at their level
  function wdPair(W, y, mid, only) {
    var M = wdIdx(W), stay = WD_SET.stay;
    W.P.forEach(function (p) {
      if (typeof p.m !== 'number' || !p.m) return;
      var q = M[p.m], lv = wdLvl(p, y);
      if (!q || q.m !== p.i || q.st === 'x' || p.st === 'x' || wdLvl(q, y) !== lv || (lv === 'c' && q.sc !== p.sc)) { p.m = 0; return; }
      if (mid || p.i > q.i || (only && only !== lv) || (p.rv && q.rv) || (p.co && q.co)) return;   // rivals and a coach's pair (src/36a) don't split by lot
      var s = lv === 'p' ? (wdOly(y - 1) ? stay.pOly : stay.p) : lv === 'c' ? stay.c : stay.y;
      if (wdR(W) > s) { p.m = 0; q.m = 0; }
    });
    var groups = {};
    W.P.forEach(function (p) { if (p.m || p.st === 'x') return; var lv = wdLvl(p, y); if (only && only !== lv) return; var g = lv + (lv === 'c' ? ':' + p.sc : ''); (groups[g] = groups[g] || []).push(p); });
    Object.keys(groups).sort().forEach(function (g) {
      var L = groups[g].sort(function (a, b) { return (b.o - a.o) || (a.i - b.i); });
      for (var i = 0; i + 1 < L.length; i += 2) {
        var j = i + 1;
        if (i + 2 < L.length && wdR(W) < 0.25) j = i + 2;   // not always the very next player down
        var a = L[i], b = L[j]; L.splice(j, 1); L.splice(i + 1, 0, b); a.m = b.i; b.m = a.i;
      }
    });
  }

  // teams at a level (college: optionally one school), each [stronger id first]
  function wdTeams(W, lvl, y, sc) {
    var M = wdIdx(W), T = [];
    W.P.forEach(function (p) {
      if (typeof p.m !== 'number' || !p.m || p.i > p.m || wdLvl(p, y) !== lvl || (sc != null && p.sc !== sc)) return;
      var q = M[p.m]; if (!q || q.m !== p.i || wdLvl(q, y) !== lvl) return;
      T.push({ id: p.i + '-' + q.i, p: [p, q], o: (p.o + q.o) / 2 });
    });
    return T;
  }

  // the quick formula: the chance team A beats team B, from their OVRs. Its slope (per OVR point) is fitted to the match
  // engine's own results (reports/match-stats/baseline.json): younger, lower-rated players are less predictable.
  function wdK(o) { return wdClamp(0.21 + (o - 14) * 0.0075, 0.21, 0.4); }
  function wdWin(oA, oB) { return 1 / (1 + Math.exp(-wdK((oA + oB) / 2) * (oA - oB))); }

  // this week's events for the whole world (Lily's own event, if she is in one, is one of these keys)
  function wdEvents(y, w) {
    var ev = [], C = CM_CAL;
    C.youth.events.forEach(function (e) {
      if (e.w !== w) return;
      ['12U', '14U', '16U', '18U'].forEach(function (d) {
        var A = wdDivAges(d), b = ((C.youth.base[A[0]] || CM_DIV[d]) + (C.youth.base[A[1]] || CM_DIV[d])) / 2;
        ev.push({ key: y + '-' + w + '-y' + d, lvl: 'y' + d, tier: e.tier, fmt: e.fmt, base: b + e.add, name: d + ' ' + e.n });
      });
    });
    var sb = CM_SCHOOLS.reduce(function (a, s) { return a + s.base; }, 0) / CM_SCHOOLS.length;
    C.college.events.forEach(function (e) { if (e.w === w) ev.push({ key: y + '-' + w + '-c', lvl: 'c', tier: e.tier, fmt: e.fmt, base: e.base != null ? e.base : sb + e.add, name: e.n }); });
    wdProEvents(y).forEach(function (e) { if (e.w === w) ev.push({ key: e.key, lvl: 'p', tier: e.tier, name: e.name, tour: true }); });
    return ev;
  }

  // an event's entry list: teams near the event's level (the top events take the teams with the most points)
  // add (optional): team ids entered ahead of the draw (a coach's entry, src/36f); never for a field taken from the top
  function wdField(W, ev, y, wk, n, skip, width, add) {
    var T = wdTeams(W, ev.lvl, y, ev.sc).filter(function (t) { return !skip || (!skip[t.p[0].i] && !skip[t.p[1].i]); }), out = [];
    if (ev.top) return T.sort(function (a, b) { return (wdTeamEntry(b, wk) - wdTeamEntry(a, wk)) || (b.o - a.o); }).slice(0, n);
    if (add) T = T.filter(function (t) { if (!add[t.id] || out.length >= n) return true; out.push(t); return false; });
    var wt = T.map(function (t) { var d = (t.o - ev.base) / (width || WD_SET.field); return Math.exp(-d * d) + 1e-6; });
    while (out.length < n && T.length) {
      var sum = wt.reduce(function (a, b) { return a + b; }, 0), r = wdR(W) * sum, j = 0;
      while (j < wt.length - 1 && (r -= wt[j]) > 0) j++;
      out.push(T[j]); T.splice(j, 1); wt.splice(j, 1);
    }
    return out;
  }
  function wdRec(p, wk, tier, fin) { p.res.push(wdEnc(wk, tier, fin)); }
  function wdSeeded(field, wk) { return field.slice().sort(function (a, b) { return (wdTeamEntry(b, wk) - wdTeamEntry(a, wk)) || (b.o - a.o) || (a.p[0].i - b.p[0].i); }); }
  // seed positions in a bracket of size n (1 plays n, 2 plays n-1, and the top two can only meet in the final)
  function wdSlots(n) { var s = [1]; while (s.length < n) { var m = s.length * 2 + 1, t = []; s.forEach(function (x) { t.push(x, m - x); }); s = t; } return s; }

  // an event Lily isn't in: a seeded bracket, every match by the formula. Returns the upset count for the realism check.
  // play (optional): a caller's own match. play(teamA, teamB, ev, the loser's finish) returns true when A won, or null to keep the formula's answer.
  // The formula's roll is always drawn first, so everyone else's dice are the same with or without it.
  function wdBracket(W, ev, field, wk, play) {
    var S = wdSeeded(field, wk), n = 1; while (n < S.length) n *= 2;
    var slots = wdSlots(n).map(function (sd) { return S[sd - 1] ? { t: S[sd - 1], sd: sd } : null; });
    var fin = {}, st = { games: 0, upsets: 0, gap: [[0, 0], [0, 0], [0, 0]] }, rounds = Math.log(n) / Math.log(2), r = 0;
    var finOf = function (r2) { var left = rounds - r2; return left === 1 ? (ev.fmt === 'kotb' ? 'kob2' : 'final') : left === 2 ? (ev.fmt === 'kotb' ? 'kob3' : 'semi') : left === 3 ? 'qf' : ev.fmt === 'pool' || ev.fmt === 'cap' ? 'pool' : 'early'; };
    while (slots.length > 1) {
      var next = [];
      for (var i = 0; i < slots.length; i += 2) {
        var a = slots[i], b = slots[i + 1];
        if (!a || !b) { next.push(a || b); continue; }
        var aw = wdR(W) < wdWin(a.t.o, b.t.o), pv = play ? play(a.t, b.t, ev, finOf(r)) : null; if (pv != null) aw = !!pv;
        var win = aw ? a : b, lose = aw ? b : a;
        st.games++; if (win.sd > lose.sd) st.upsets++;
        var gb = Math.abs(a.sd - b.sd) <= 4 ? 0 : Math.abs(a.sd - b.sd) <= 12 ? 1 : 2; st.gap[gb][1]++; if (win.sd < lose.sd) st.gap[gb][0]++;   // better seed won, by seed gap
        fin[lose.t.id] = finOf(r); next.push(win);
      }
      slots = next; r++;
    }
    if (slots[0]) fin[slots[0].t.id] = 'champ';
    S.forEach(function (t) { t.p.forEach(function (p) { wdRec(p, wk, ev.tier, fin[t.id] || 'early'); }); });
    return st;
  }

  // the finishes an event of this size hands out, best first
  function wdFinList(n, fmt) {
    var L = fmt === 'kotb' ? ['champ', 'kob2', 'kob3', 'kob4'] : ['champ', 'final', 'semi', 'semi', 'qf', 'qf', 'qf', 'qf'];
    while (L.length < n) L.push(fmt === 'pool' || fmt === 'cap' ? 'pool' : 'early');
    return L.slice(0, n);
  }
  var WD_RDFIN = { Final: 'final', Semifinal: 'semi', Quarterfinal: 'qf' };
  // Lily's event: her own finish and the teams she met are fixed by her real matches; everyone else is placed by the formula.
  // met: [{ t: team id, rd: round name, win: Lily won }]. lily: { fin, ids: [world ids on her team, if any] }
  function wdPlace(W, ev, field, wk, lily, met) {
    var fins = wdFinList(field.length + 1, ev.fmt), take = function (f) { var j = fins.indexOf(f); if (j >= 0) { fins.splice(j, 1); return f; } return null; };
    var got = {}, beat = null;
    take(lily.fin);
    (met || []).forEach(function (m) { if (m.win && WD_RDFIN[m.rd] && !got[m.t]) { var f = take(WD_RDFIN[m.rd]); if (f) got[m.t] = f; } else if (!m.win) beat = m.t; });
    var li = wdFinList(field.length + 1, ev.fmt).indexOf(lily.fin), better = fins.filter(function (f) { return wdFinList(field.length + 1, ev.fmt).indexOf(f) < li; }).length;
    var rest = field.filter(function (t) { return !got[t.id]; }).map(function (t) { var u = wdClamp(wdR(W), 1e-6, 1 - 1e-6); return { t: t, sc: t.o + Math.log(u / (1 - u)) / wdK(t.o) }; });
    rest.sort(function (a, b) { return b.sc - a.sc; });
    if (beat && better > 0) { var bi = -1; rest.forEach(function (x, j) { if (x.t.id === beat) bi = j; }); if (bi >= better) { var bx = rest.splice(bi, 1)[0]; rest.splice(better - 1, 0, bx); } }
    rest.forEach(function (x, j) { got[x.t.id] = fins[j] || (ev.fmt === 'pool' || ev.fmt === 'cap' ? 'pool' : 'early'); });
    field.forEach(function (t) { t.p.forEach(function (p) { wdRec(p, wk, ev.tier, got[t.id]); }); });
    wdRec(W.L, wk, ev.tier, lily.fin);
    var M = wdIdx(W); (lily.ids || []).forEach(function (id) { if (M[id]) wdRec(M[id], wk, ev.tier, lily.fin); });
  }

  // one event week for everyone: events Lily isn't playing (skip: their keys) and the odd mid-season pro split
  // only (optional): one level's events alone, ahead of the week's end (a coach's match day, src/36a)
  // ent (optional): function (event) -> { skip: { player id: 1 }, add: { team id: 1 } } or null, a coach's entries (src/36f)
  function wdWeek(W, y, w, skip, busy, play, only, ent) {
    var wk = wdWk(y, w), ev = wdEvents(y, w), used = {}, st = { games: 0, upsets: 0, gap: [[0, 0], [0, 0], [0, 0]] };   // st: the pro matches' upsets, for the realism check
    // the seed-gap rates count the top level only (Elite16, Worlds, Olympics), like the real FIVB and AVP numbers they are checked against
    var add = function (s2, top) { st.games += s2.games; st.upsets += s2.upsets; if (top) s2.gap.forEach(function (x, i) { st.gap[i][0] += x[0]; st.gap[i][1] += x[1]; }); };
    Object.keys(busy || {}).forEach(function (k) { used[k] = 1; });
    if (!ev.length) return st;
    ev.forEach(function (e) {
      if (W.done[e.key] || (skip && skip[e.key]) || (only && e.lvl !== only)) return;
      if (e.tour) { add(wdTourRun(W, e, y, wk, used, play), /^(elite|worlds|olympics)$/.test(e.tier)); W.done[e.key] = 1; return; }
      var en = ent && e.lvl !== 'p' ? ent(e) : null;
      var f = wdField(W, e, y, wk, e.n || WD_SET.n, e.lvl === 'p' ? used : en ? en.skip : null, null, en ? en.add : null);
      if (e.lvl === 'p') f.forEach(function (t) { used[t.p[0].i] = used[t.p[1].i] = 1; });
      if (f.length >= 2) wdBracket(W, e, f, wk, play);
      W.done[e.key] = 1;
    });
    if (!only && ev.some(function (e) { return e.lvl === 'p'; })) {
      var M = wdIdx(W), any = false;
      W.P.forEach(function (p) { if (p.st === 'p' && typeof p.m === 'number' && p.m && p.i < p.m && !(p.rv && M[p.m].rv) && !(p.co && M[p.m].co) && wdR(W) < WD_SET.split) { M[p.m].m = 0; p.m = 0; any = true; } });
      if (any) wdPair(W, y, true, 'p');
    }
    return st;
  }

  // Lily and the world: her partner is a world player paired with her ('L'); letting go puts them back in the pool
  function wdById(W, id) { for (var i = 0; i < W.P.length; i++) if (W.P[i].i === id) return W.P[i]; return null; }
  function wdLilyPair(W, id) {
    var p = wdById(W, id); if (!p) return null;
    if (typeof p.m === 'number' && p.m) { var q = wdById(W, p.m); if (q) q.m = 0; }
    p.m = 'L'; p.k = 1; wdPair(W, W.y, true, wdLvl(p, W.y));
    return p;
  }
  function wdLilyRelease(W, id, o) {
    var p = wdById(W, id); if (!p) return;
    if (p.m === 'L') p.m = 0;
    if (o != null) { p.o = wdR1(o); p.pt = wdR1(Math.max(p.pt, o / wdAgeF(W.y - p.by))); }
    wdPair(W, W.y, true, wdLvl(p, W.y));
  }
  // the player at a level closest to an OVR (not already Lily's partner); a new player joins if nobody is close
  function wdNear(W, lvl, y, o, sc, skip, ageOK) {
    var best = null, bd = 1e9;
    W.P.forEach(function (p) {
      if (p.m === 'L' || wdLvl(p, y) !== lvl || (sc != null && p.sc !== sc) || (skip && skip[p.i]) || (ageOK && !ageOK(y - p.by))) return;
      var d = Math.abs(p.o - o); if (d < bd) { bd = d; best = p; }
    });
    if (best && bd <= 4) return best;
    var age = lvl === 'c' ? 20 : lvl === 'p' ? 24 + Math.floor(wdR(W) * 6) : wdDivAges(lvl.slice(1))[Math.floor(wdR(W) * 2)];
    var np = wdAdd(W, y - age, o, lvl.charAt(0), lvl === 'c' ? (sc != null ? sc : 0) : null);
    return np;
  }

  /* ---- rankings (decision K2, FIVB style). A result counts for 365 days.
     Pro and college, like the World Federation: a player's entry points are their best 3 of their last 4 results; a team's entry points
     are its two players' entry points added (entry lists and seeds use these); the ranking table is each team's best 8
     results together. Youth, like USA Volleyball's junior rankings: each player on her own, best 4 results, in her age group.
     Old saves place Lily at her old rank with carried points (W.L.cy: [{ wk, p }]) that count as results until they expire. */
  var WD_RK = { entryLast: 4, entryBest: 3, table: 8, youth: 4 };
  function wdResPts(res, wk) { return (res || []).map(wdDec).filter(function (d) { return d.wk > wk - 52 && d.wk <= wk; }).map(function (d) { return { wk: d.wk, p: wdPtsOf(d.tier, d.fin), x: d }; }); }
  function wdCarry(L, wk) { return (L && L.cy || []).filter(function (c) { return c.wk > wk - 52 && c.wk <= wk; }).map(function (c) { return { wk: c.wk, p: c.p }; }); }
  function wdBest(list, n) { return list.map(function (r) { return r.p; }).sort(function (a, b) { return b - a; }).slice(0, n).reduce(function (a, b) { return a + b; }, 0); }
  function wdEntry(p, wk) { var L = wdResPts(p.res, wk).concat(wdCarry(p, wk)).sort(function (a, b) { return b.wk - a.wk; }).slice(0, WD_RK.entryLast); return wdBest(L, WD_RK.entryBest); }
  function wdTeamEntry(t, wk) { return wdEntry(t.p[0], wk) + wdEntry(t.p[1], wk); }
  // results a pair earned together (both players hold the same result)
  function wdShared(a, b, wk) { var hb = {}; (b.res || []).forEach(function (x) { hb[x] = (hb[x] || 0) + 1; }); return wdResPts((a.res || []).filter(function (x) { if (hb[x]) { hb[x]--; return true; } return false; }), wk); }
  function wdTablePts(a, b, wk) { return wdBest(wdShared(a, b, wk).concat(wdCarry(a, wk)), WD_RK.table); }
  function wdYouthPts(p, wk) { return wdBest(wdResPts(p.res, wk).concat(wdCarry(p, wk)), WD_RK.youth); }
  // the ranking table at a level: youth lists players, college and pro list teams. lily: { ids: partner ids } adds her entry.
  function wdTable(W, lvl, y, wk, lily) {
    var out = [];
    if (lvl.charAt(0) === 'y') {
      W.P.forEach(function (p) { if (wdLvl(p, y) === lvl) out.push({ ids: [p.i], n: p.n, pts: wdYouthPts(p, wk) }); });
      if (lily) out.push({ ids: ['L'], n: 'Lily', pts: wdYouthPts(W.L, wk), me: true });
    } else {
      wdTeams(W, lvl, y).forEach(function (t) { out.push({ ids: [t.p[0].i, t.p[1].i], n: t.p[0].n + ' / ' + t.p[1].n, pts: wdTablePts(t.p[0], t.p[1], wk), o: t.o }); });
      if (lily) { var q = lily.ids && lily.ids.length ? wdById(W, lily.ids[0]) : null; out.push({ ids: ['L'].concat(q ? [q.i] : []), n: 'Lily' + (q ? ' / ' + q.n : ''), pts: q ? wdTablePts(W.L, q, wk) : wdBest(wdCarry(W.L, wk), WD_RK.table), me: true }); }
    }
    out.sort(function (a, b) { return (b.pts - a.pts) || (a.me ? -1 : b.me ? 1 : 0) || ((b.o || 0) - (a.o || 0)); });
    out.forEach(function (e, i) { e.rk = i + 1; });
    return out;
  }

  /* ---- the real tour shape (decision C2): Futures, Challenge and Elite16 with their real draws, qualifiers, entry by
     ranking and serpentine seeding; World Championships every 2 years, the Olympics every 4, the Tour Finals for the top 10.
     Real FIVB 2026 points per finish (Elite 600 : Challenge 400 : Futures 200), divided by 6 so an Elite16 title is worth
     what a pro title always was (100). Every draw is pure: the non-Lily matches are decided by the formula with dice made
     from the draw's own seed and the match (wdHash), so walking the same draw with the same results of Lily's always gives
     the same event. A team id is 'a-b' (its players' ids); Lily's team is 'L'. */
  var WD_PDIV = 6;   // real FIVB points / 6 = game points (an Elite16 title = 100)
  // cost: Lily's travel money per event (her federation covers Futures travel, a game assumption); prize: share of the Elite16 purse
  var WD_TOUR = {
    futures: { n: 'Futures', main: 16, q: 16, qa: 4, fed: true, pool: 'mod', adv: 'elite', prize: 0.1, cost: 0, band: [25, 999], qOut: ['r21', 'r17'], out3: 'r9', outL: 'r13',
      pts: { champ: 200, final: 180, third: 160, fourth: 140, qf: 120, r9: 90, r13: 70, r17: 50, r21: 30 } },
    challenge: { n: 'Challenge', main: 24, q: 32, qa: 8, pool: 'mod', adv: 16, prize: 0.35, cost: 1500, band: [9, 64], qOut: ['r33', 'r25'], out3: 'r17', outL: 'r19',
      pts: { champ: 400, final: 380, third: 360, fourth: 340, qf: 300, r9: 230, r17: 180, r19: 150, r25: 110, r33: 70 } },
    elite: { n: 'Elite16', main: 16, q: 16, qa: 4, pool: 'rr', adv: 'elite', prize: 1, cost: 2500, band: [1, 28], qOut: ['r21', 'r17'], out3: 'r9', outL: 'r13',
      pts: { champ: 600, final: 550, third: 500, fourth: 450, qf: 380, r9: 300, r13: 230, r17: 200, r21: 170 } },
    // the World Championships' points are the Elite16's times 800/600 (the 1st-place ratio); the Olympics use the same (a game assumption)
    worlds: { n: 'World Championships', main: 48, q: 0, pool: 'rr', adv: 32, prize: 1.5, cost: 2500, top: 'entry', out3: 'r25', outL: 'r33',
      pts: { champ: 800, final: 733, third: 667, fourth: 600, qf: 507, r9: 400, r17: 307, r25: 267, r33: 227 } },
    olympics: { n: 'Summit Games', main: 24, q: 0, pool: 'rr', adv: 16, prize: 0, cost: 0, top: 'entry', out3: 'r17', outL: 'r19',
      pts: { champ: 800, final: 733, third: 667, fourth: 600, qf: 507, r9: 400, r17: 307, r19: 267 } },
    finals: { n: 'Tour Finals', main: 10, q: 0, pool: 'rr', ps: 5, adv: 4, prize: 2, cost: 0, top: 'table', out3: 'qf', outL: 'r9', pts: { champ: 0, final: 0, third: 0, fourth: 0, qf: 0, r9: 0 } }   // the Finals give no ranking points
  };
  var WD_CITY = ['Doha', 'Gstaad', 'Hamburg', 'Ostrava', 'Paris', 'Rio de Janeiro', 'Tepic', 'Espinho', 'Montreal', 'Itapema', 'Brasilia', 'Cape Town', 'Kusadasi', 'Agadir', 'Goa', 'Torquay'];
  // this year's pro events, in week order: { w, tier, name, key }
  function wdProEvents(y) {
    var S = CM_CAL.pro, ev = [];
    ['futures', 'challenge', 'elite'].forEach(function (t, ti) {
      S[t].forEach(function (w, i) {
        if (t === 'challenge' && w === S.olympics.w && wdCycle(S.olympics, y)) return;
        var L = t === 'elite' ? WD_CITY : t === 'futures' ? CM_CITY : CM_CITY.concat(WD_CITY);
        ev.push({ w: w, tier: t, name: WD_TOUR[t].n + ': ' + L[(i * 5 + y + ti * 3) % L.length] });
      });
    });
    if (wdCycle(S.olympics, y)) ev.push({ w: S.olympics.w, tier: 'olympics', name: 'Summit Games' });
    if (wdCycle(S.worlds, y)) ev.push({ w: S.worlds.w, tier: 'worlds', name: 'World Championships' });
    ev.push({ w: S.finals.w, tier: 'finals', name: 'Tour Finals' });
    ev.forEach(function (e) { e.key = y + '-' + e.w + '-p'; });
    return ev.sort(function (a, b) { return a.w - b.w; });
  }
  function wdHash(seed, tag) { var h = (seed ^ 0x811c9dc5) >>> 0; tag = String(tag); for (var i = 0; i < tag.length; i++) { h ^= tag.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } var W = { r: h | 0 }; wdR(W); return wdR(W); }

  // who enters a tour event: pro teams by entry points. World teams enter the tiers that fit their place in the ranking
  // (WD_TOUR band; about 1 in 5 skip any given week, by a fixed lot so asking twice gives the same list); the big events take the top teams. lily: { ep, o } adds her team.
  // Returns { dir: direct entries, q: qualifier entries, lily: 'main' | 'qual' | 'out' | 'high' (ranked too high for this tier) } (ids, best first), plus o and ep maps.
  function wdTourEntry(W, tier, y, wk, lily, skip) {
    var T = WD_TOUR[tier], all = wdTeams(W, 'p', y).filter(function (t) { return !skip || (!skip[t.p[0].i] && !skip[t.p[1].i]); }), o = {}, ep = {};
    all.forEach(function (t) { ep[t.id] = T.top === 'table' ? wdTablePts(t.p[0], t.p[1], wk) : wdTeamEntry(t, wk); o[t.id] = t.o; });
    all.sort(function (a, b) { return (ep[b.id] - ep[a.id]) || (b.o - a.o); });
    var cap = T.main + (T.q || 0), list;
    if (T.top) list = all.map(function (t) { return t.id; });
    else list = all.filter(function (t, i) { return i + 1 >= T.band[0] && i + 1 <= T.band[1] && wdHash(wk * 16 + WD_TIER.indexOf(tier), t.id) > 0.2; }).map(function (t) { return t.id; });
    var st = null, fed = false;
    if (lily) {
      ep.L = lily.ep; o.L = lily.o; var at = 0; while (at < list.length && (ep[list[at]] > lily.ep || (ep[list[at]] === lily.ep && o[list[at]] >= lily.o))) at++;
      list.splice(at, 0, 'L'); st = at < T.main - (T.qa || 0) || (!T.q && at < T.main) ? 'main' : at < cap ? 'qual' : 'out';
      // the same band as the world's teams: a team ranked above it plays the higher tiers instead (game rule, like world teams)
      var rk = 1; all.forEach(function (t) { if (ep[t.id] > lily.ep || (ep[t.id] === lily.ep && t.o >= lily.o)) rk++; });
      if (T.band && rk < T.band[0]) { st = 'high'; list.splice(at, 1); }
      // Futures: if she misses the cut, her federation's entry gives her the last qualifier place (like the real national quotas)
      // a wildcard (Lily's reputation, src/30e) gives the same last qualifier place at any tier
      else if (st === 'out' && (T.fed || lily.wc)) { list.splice(at, 1); list.splice(cap - 1, 0, 'L'); st = 'qual'; fed = true; }
    }
    list = list.slice(0, cap);
    var nd = T.q ? T.main - T.qa : T.main;
    return { dir: list.slice(0, nd), q: list.slice(nd), lily: st, fed: fed, o: o, ep: ep };
  }
  function wdTourDraw(tier, entry, seed) { var D = { t: tier, seed: seed >>> 0, dir: entry.dir, q: entry.q, o: {} }; D.dir.concat(D.q).forEach(function (id) { D.o[id] = entry.o[id]; }); return D; }

  // walk a draw: res = Lily's results so far (true = won). Returns { next: { rd, opp } } when her next match is due,
  // { fin } when she is out (or never in), and with full = true also every team's finish (fin map) and the upset count.
  var WD_STOP = {};
  function wdTourWalk(D, res, full, hook) {
    var T = WD_TOUR[D.t], li = 0, out = { fin: {}, path: [], st: { games: 0, upsets: 0, gap: [[0, 0], [0, 0], [0, 0]] } }, seedOf = {}, lilyIn = false;
    D.dir.concat(D.q).forEach(function (id, i) { seedOf[id] = i + 1; if (id === 'L') lilyIn = true; });
    var play = function (a, b, rd, tag) {
      if (a === 'L' || b === 'L') {
        var opp = a === 'L' ? b : a;
        if (li >= res.length) { if (!out.next) out.next = { rd: rd, opp: opp }; out.path.push(rd); if (!full) throw WD_STOP; return null; }
        out.path.push(rd); return res[li++] ? 'L' : opp;
      }
      var pv = hook ? hook(a, b, rd, tag) : null;   // a match somebody plays for real (a coach's pro pair, src/36j): true = a won
      var w = (pv != null ? !!pv : wdHash(D.seed, tag + ':' + a + ':' + b) < wdWin(D.o[a], D.o[b])) ? a : b, l = w === a ? b : a;
      out.st.games++; if (seedOf[w] > seedOf[l]) out.st.upsets++;
      var g = Math.abs(seedOf[a] - seedOf[b]), gb = g <= 4 ? 0 : g <= 12 ? 1 : 2; out.st.gap[gb][1]++; if (seedOf[w] < seedOf[l]) out.st.gap[gb][0]++;
      return w;
    };
    var lose = function (id, f) { if (id != null && !out.fin[id]) out.fin[id] = f; };
    try {
      // 1. the qualifier: single elimination until qa teams are left
      var main = D.dir.slice();
      if (D.q.length) {
        var n = 1; while (n < D.q.length) n *= 2;
        var slots = wdSlots(n).map(function (s) { return D.q[s - 1] || null; }), r = 0;
        while (slots.length > T.qa) {
          var nx = [];
          for (var i = 0; i < slots.length; i += 2) {
            var a = slots[i], b = slots[i + 1];
            if (a == null || b == null) { nx.push(a != null ? a : b); continue; }
            var w = play(a, b, 'Qualifier ' + (r + 1), 'q' + r); if (w == null) { nx.push(null); continue; }
            lose(w === a ? b : a, T.qOut[Math.min(r, T.qOut.length - 1)]); nx.push(w);
          }
          slots = nx; r++;
        }
        main = main.concat(slots.filter(function (x) { return x != null; }));
      }
      // 2. pools, filled in serpentine order (1, 8, 9, 16 in pool A when there are four pools)
      var ps = T.ps || 4, P = Math.max(1, Math.round(T.main / ps)), pools = [];
      for (var k = 0; k < P; k++) pools.push([]);
      main.forEach(function (id, j) { var row = Math.floor(j / P), col = j % P; pools[row % 2 ? P - 1 - col : col].push(id); });
      var places = pools.map(function (pl, pi) { return wdPool(pl, T.pool, function (a, b, rd, tag) { return play(a, b, rd, 'p' + pi + tag); }); });
      // 3. out of the pools: 'elite' = winners to the quarterfinals, 2nd and 3rd to a round of 12; n = the top two of each pool and the best thirds
      var adv = [], firsts = [], seconds = [], thirds = [], rest = [];
      places.forEach(function (pl) { firsts.push(pl[0]); seconds.push(pl[1]); thirds.push(pl[2]); rest = rest.concat(pl.slice(3)); });
      firsts = firsts.filter(function (x) { return x != null; }); seconds = seconds.filter(function (x) { return x != null; }); thirds = thirds.filter(function (x) { return x != null; });
      var size;
      if (T.adv === 'elite') { adv = firsts.concat(seconds, thirds); size = 16; }
      else {
        thirds.sort(function (a, b) { return wdHash(D.seed, 'b3:' + a) - wdHash(D.seed, 'b3:' + b); });   // best thirds: by lot (their pool records are alike)
        var need = Math.max(0, T.adv - firsts.length - seconds.length);
        adv = firsts.concat(seconds, thirds.slice(0, need)); thirds.slice(need).forEach(function (id) { lose(id, T.out3); });
        size = T.adv; thirds = [];
      }
      rest.forEach(function (id) { lose(id, T.outL); });
      // 4. the knockout bracket, with a bronze medal match
      var bs = 1; while (bs < Math.max(size, adv.length)) bs *= 2;
      var br = wdSlots(bs).map(function (s) { return adv[s - 1] != null ? adv[s - 1] : null; }), sf = [];
      while (br.length > 1) {
        var label = br.length === 2 ? 'Final' : br.length === 4 ? 'Semifinal' : br.length === 8 ? 'Quarterfinal' : T.adv === 'elite' && br.length === 16 ? 'Round of 12' : 'Round of ' + br.length;
        var nb = [];
        for (var m = 0; m < br.length; m += 2) {
          var x = br[m], yv = br[m + 1];
          if (x == null || yv == null) { nb.push(x != null ? x : yv); continue; }
          var wn = play(x, yv, label, 'k' + br.length); if (wn == null) { nb.push(null); continue; }
          var ls = wn === x ? yv : x;
          if (br.length === 2) { lose(ls, 'final'); out.fin[wn] = 'champ'; }
          else if (br.length === 4) sf.push(ls);
          else lose(ls, br.length === 8 ? 'qf' : br.length === 32 ? 'r17' : 'r9');
          nb.push(wn);
        }
        br = nb;
      }
      if (sf.length === 2) { var bw = play(sf[0], sf[1], 'Bronze medal', 'bz'); if (bw != null) { out.fin[bw] = 'third'; lose(bw === sf[0] ? sf[1] : sf[0], 'fourth'); } }
    } catch (e) { if (e !== WD_STOP) throw e; }
    if (!lilyIn) out.lily = null; else out.lily = out.fin.L || null;
    return out;
  }
  // one pool: 'mod' = modified pool play (1v4 and 2v3, then winners and losers play), 'rr' = everyone plays everyone.
  // Returns the pool's teams in finishing order.
  function wdPool(pl, kind, play) {
    if (kind === 'mod' && pl.length === 4) {
      var a = play(pl[0], pl[3], 'Pool 1', 'm1'), b = play(pl[1], pl[2], 'Pool 1', 'm2');
      var la = a === pl[0] ? pl[3] : pl[0], lb = b === pl[1] ? pl[2] : pl[1];
      var w = a != null && b != null ? play(a, b, 'Pool 2', 'mw') : null, l = la != null && lb != null && a != null && b != null ? play(la, lb, 'Pool 2', 'ml') : null;
      return [w, w == null ? null : w === a ? b : a, l, l == null ? null : l === la ? lb : la];
    }
    var n = pl.length, wins = {}, beat = {}, ids = pl.slice(), rounds = n % 2 ? n : n - 1, rot = n % 2 ? ids.concat([null]) : ids.slice();
    pl.forEach(function (id) { wins[id] = 0; });
    for (var r = 0; r < rounds; r++) {
      for (var i = 0; i < rot.length / 2; i++) {
        var x = rot[i], y = rot[rot.length - 1 - i];
        if (x == null || y == null) continue;
        var wn = play(x, y, 'Pool ' + (r + 1), 'r' + r + i);
        if (wn != null) { wins[wn]++; beat[wn + '>' + (wn === x ? y : x)] = 1; }
      }
      rot = [rot[0]].concat([rot[rot.length - 1]], rot.slice(1, rot.length - 1));
    }
    return pl.slice().sort(function (p, q) { return (wins[q] - wins[p]) || (beat[q + '>' + p] ? 1 : beat[p + '>' + q] ? -1 : 0) || (pl.indexOf(p) - pl.indexOf(q)); });
  }
  // a tour event nobody is watching: entry, draw and every match by the formula; everyone gets their finish
  // play (optional, as in wdBracket): play(team a, team b, event, round name) answers true or false for a match played
  // for real and null for the formula's
  function wdTourRun(W, e, y, wk, used, play) {
    var TM = null, hook = !play ? null : function (a, b, rd) { if (!TM) { TM = {}; wdTeams(W, 'p', y).forEach(function (t) { TM[t.id] = t; }); } return TM[a] && TM[b] ? play(TM[a], TM[b], e, rd) : null; };
    var en = wdTourEntry(W, e.tier, y, wk, null, used), D = wdTourDraw(e.tier, en, Math.floor(wdR(W) * 4294967296)), R = wdTourWalk(D, [], true, hook), M = wdIdx(W);
    D.dir.concat(D.q).forEach(function (id) { var ps = id.split('-'); if (used) { used[ps[0]] = used[ps[1]] = 1; } ps.forEach(function (pid) { var p = M[+pid]; if (p) wdRec(p, wk, e.tier, R.fin[id] || (e.tier === 'finals' ? 'r9' : 'r33')); }); });
    return R.st;
  }
