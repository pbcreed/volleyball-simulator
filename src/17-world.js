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
     rv one of Lily's current rivals (their pair doesn't split while the rivalry is on). */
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
      base: { 12: 14, 13: 21.5, 14: 27.5, 15: 33.5, 16: 38.5, 17: 43.5, 18: 46 },   // field strength by age; CM_DIV if missing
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
        { w: 20, n: 'NCAA Pairs Championship', base: 61, tier: 'ncaa', fmt: 'pool', rounds: 5, need: { wins: 5 } },
        { w: 26, n: 'Amateur Open', base: 54, tier: 'open', fmt: 'cap' },
        { w: 30, n: 'Summer Open (Queen of the Beach)', base: 56, tier: 'open', fmt: 'kotb' }
      ]
    },
    pro: {
      stops: { weeks: [16, 19, 22, 25, 28, 31, 34], base: 62, step: 2, lvBonus: 7, ptsFull: 420, chal: 0.45 },   // tour stops; lv = season points / ptsFull
      olympics: { w: 31, from: 2040, every: 4, n: 'Olympic Games', base: 77, tier: 'olympics', fmt: 'pool', rounds: 5, need: { prank: 8 } },
      events: [
        { w: 37, n: 'Pro Tour Finals', base: 74, tier: 'finals', rounds: 4, need: { prank: 12 } }
      ]
    }
  };

  // ---- world settings (game assumptions where no real data was found; see docs/realism.md)
  var WD = {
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
  var WD_TIER = ['local', 'regional', 'nationals', 'dual', 'conference', 'ncaa', 'open', 'pro', 'finals', 'olympics'];
  var WD_FIN = ['champ', 'final', 'semi', 'qf', 'pool', 'early', 'kob2', 'kob3', 'kob4', 'dualW', 'dualL'];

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
  function wdPtsOf(tier, fin) { return Math.round((CM_P[fin] || 0) * (CM_TM[tier] || 1)); }
  function wdOly(y) { var O = CM_CAL.pro.olympics; return y >= O.from && (y - O.from) % O.every === 0; }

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
    for (var i = 0; i < WD.cohort; i++) wdAdd(W, y - 11);
    W.P.forEach(function (p) {
      if (p.st === 'x' || p.m === 'L') return;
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
          if (p.o >= WD.proDirect) p.st = 'p';
          else if (col < WD.college) { p.st = 'c'; p.sc = Math.min(CM_SCHOOLS.length - 1, Math.floor(col * CM_SCHOOLS.length / WD.college)); col++; }
          else p.st = 'x';
        });
      } else L.forEach(function (p, j) { p.st = j < WD.pro ? 'p' : 'x'; if (p.st === 'p') delete p.sc; });
    });
    W.P.forEach(function (p) { var age = y - p.by; if (p.st === 'p' && p.m !== 'L' && (age >= p.rt || (age >= 26 && p.o < WD.proMin))) p.st = 'x'; });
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
    var M = wdIdx(W), stay = WD.stay;
    W.P.forEach(function (p) {
      if (typeof p.m !== 'number' || !p.m) return;
      var q = M[p.m], lv = wdLvl(p, y);
      if (!q || q.m !== p.i || q.st === 'x' || p.st === 'x' || wdLvl(q, y) !== lv || (lv === 'c' && q.sc !== p.sc)) { p.m = 0; return; }
      if (mid || p.i > q.i || (only && only !== lv) || (p.rv && q.rv)) return;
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
    var S = C.pro.stops, O = C.pro.olympics, oly = wdOly(y);
    S.weeks.forEach(function (sw, i) {
      if (sw !== w) return;
      if (oly && sw === O.w) { ev.push({ key: y + '-' + w + '-p', lvl: 'p', tier: O.tier, fmt: O.fmt, base: O.base, name: O.n, top: true }); return; }
      var city = CM_CITY[(i + y) % CM_CITY.length], pf = i % 2 === 0 ? 'double' : 'pool';
      ev.push({ key: y + '-' + w + '-p1', lvl: 'p', tier: 'pro', fmt: pf, base: S.base + (i % 3) * S.step + S.lvBonus, name: 'Pro Tour: ' + city });
      ev.push({ key: y + '-' + w + '-p0', lvl: 'p', tier: 'pro', fmt: pf, base: S.base + (i % 3) * S.step, name: 'Pro Challenge: ' + city });
    });
    C.pro.events.forEach(function (e) { if (e.w === w) ev.push({ key: y + '-' + w + '-p', lvl: 'p', tier: e.tier, fmt: e.fmt, base: e.base, name: e.n, top: true, n: 8 }); });
    return ev;
  }

  // an event's entry list: teams near the event's level (the top events take the teams with the most points)
  function wdField(W, ev, y, wk, n, skip, width) {
    var T = wdTeams(W, ev.lvl, y, ev.sc).filter(function (t) { return !skip || (!skip[t.p[0].i] && !skip[t.p[1].i]); }), out = [];
    if (ev.top) return T.sort(function (a, b) { return (wdTeamEntry(b, wk) - wdTeamEntry(a, wk)) || (b.o - a.o); }).slice(0, n);
    var wt = T.map(function (t) { var d = (t.o - ev.base) / (width || WD.field); return Math.exp(-d * d) + 1e-6; });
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
  function wdBracket(W, ev, field, wk) {
    var S = wdSeeded(field, wk), n = 1; while (n < S.length) n *= 2;
    var slots = wdSlots(n).map(function (sd) { return S[sd - 1] ? { t: S[sd - 1], sd: sd } : null; });
    var fin = {}, st = { games: 0, upsets: 0, gap: [[0, 0], [0, 0], [0, 0]] }, rounds = Math.log(n) / Math.log(2), r = 0;
    var finOf = function (r2) { var left = rounds - r2; return left === 1 ? (ev.fmt === 'kotb' ? 'kob2' : 'final') : left === 2 ? (ev.fmt === 'kotb' ? 'kob3' : 'semi') : left === 3 ? 'qf' : ev.fmt === 'pool' || ev.fmt === 'cap' ? 'pool' : 'early'; };
    while (slots.length > 1) {
      var next = [];
      for (var i = 0; i < slots.length; i += 2) {
        var a = slots[i], b = slots[i + 1];
        if (!a || !b) { next.push(a || b); continue; }
        var aw = wdR(W) < wdWin(a.t.o, b.t.o), win = aw ? a : b, lose = aw ? b : a;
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
  function wdWeek(W, y, w, skip, busy) {
    var wk = wdWk(y, w), ev = wdEvents(y, w), used = {}, st = { games: 0, upsets: 0 };
    Object.keys(busy || {}).forEach(function (k) { used[k] = 1; });
    if (!ev.length) return st;
    ev.forEach(function (e) {
      if (W.done[e.key] || (skip && skip[e.key])) return;
      var f = wdField(W, e, y, wk, e.n || WD.n, e.lvl === 'p' ? used : null);
      if (e.lvl === 'p') f.forEach(function (t) { used[t.p[0].i] = used[t.p[1].i] = 1; });
      if (f.length >= 2) { var s = wdBracket(W, e, f, wk); st.games += s.games; st.upsets += s.upsets; }
      W.done[e.key] = 1;
    });
    if (ev.some(function (e) { return e.lvl === 'p'; })) {
      var M = wdIdx(W), any = false;
      W.P.forEach(function (p) { if (p.st === 'p' && typeof p.m === 'number' && p.m && p.i < p.m && !(p.rv && M[p.m].rv) && wdR(W) < WD.split) { M[p.m].m = 0; p.m = 0; any = true; } });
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
     Pro and college, like the FIVB: a player's entry points are their best 3 of their last 4 results; a team's entry points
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
