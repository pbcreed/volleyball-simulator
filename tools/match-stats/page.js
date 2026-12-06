// Runs inside the game page (added at the end of the game's script, so it sees the engine's own functions).
// It reads the engine and changes nothing in it, except two things while a cell runs:
// the dice (`rnd`, seeded per match) and, for the weather cells, the conditions newEnv() hands out.
// The matches play as the game does: volleyball IQ on the spatial model in every doubles match (Key Rallies K4c), with its
// timeline totals in raw.sp. iqOff: parts of it switched off again, comma-separated. With { classic: true } they play the
// old AI (plan.iq = false), and { spatial: true } also builds its timelines.
// Exported as source text by run.js.
'use strict';

function pageCode() {
  window.matchStats = (function () {
    var CONTACT = { serve: 1, pass: 1, set: 1, attack: 1, dig: 1, block: 1, joust: 1, over: 1 };
    function zeroSide() {
      return { serves: 0, aces: 0, serr: 0, recv: 0, so: 0, fbKill: 0, pq: [0, 0, 0], tight: 0,
        fb: { att: 0, k: 0, e: 0, b: 0 }, tr: { att: 0, k: 0, e: 0, b: 0 }, free: 0, stuffs: 0, digs: 0, bhe: 0, tips: 0, netB: 0, points: 0 };
    }
    function zero() {
      return { matches: 0, wins: 0, sets: 0, setsWon: 0, three: 0, rallies: 0, contacts: 0, len: [0, 0, 0, 0], jousts: 0, overs: 0, margin: 0,
        side: [zeroSide(), zeroSide()], me: { k: 0, ae: 0, att: 0, ace: 0, se: 0, sva: 0, blk: 0, dig: 0, rec: 0, sre: 0, pr: 0, prn: 0 }, ms: 0 };
    }
    function bodyFor(kind, g, tv, age) {
      var b = refBody(g, tv, age);
      b = { v: 1, g: b.g, h: b.h, reach: b.reach, vj: b.vj, str: b.str, spd: b.spd, cond: b.cond, wt: b.wt, build: 'average' };
      if (kind === 'short') b.h -= 10;
      if (kind === 'tall') b.h += 10;
      if (kind === 'short' || kind === 'tall') { b.reach = b.h * 1.33; b.wt = wtIdeal(b.h, b.g, 'average'); }
      if (kind === 'slow') b.spd = clamp(b.spd - 15, 5, 99);
      if (kind === 'fast') b.spd = clamp(b.spd + 15, 5, 99);
      return b;
    }
    var WX = {
      calm: { wind: 0, str: 0, sun: false, wx: 'clear', venue: 'gym', tod: 'night' },
      wind: { str: 2, sun: false, wx: 'overcast', venue: 'beach', tod: 'day' },
      sun: { str: 0, wind: 0, sun: true, wx: 'clear', venue: 'beach', tod: 'day' },
      drizzle: { str: 1, sun: false, wx: 'drizzle', venue: 'beach', tod: 'day' },
      hot: { str: 0, wind: 0, sun: true, wx: 'hot', venue: 'beach', tod: 'day' }
    };
    // classify one attack by what happens right after it
    function attackOutcome(ev, j, side) {
      for (var k = j + 1; k < ev.length; k++) {
        var e = ev[k];
        if (e.a === 'attack' || e.a === 'over' || e.a === 'joust') return 'cont';
        if (e.a === 'kill') return 'k';
        if (k === j + 1) {
          if (e.a === 'aerr') return 'e';
          if (e.a === 'whistle' && e.s === side) return 'e';
          if (e.a === 'net') return e.s === side ? 'e' : 'netB';
          if (e.a === 'block' && !e.cover) return 'b';
        }
      }
      return 'cont';
    }
    function tally(A, M, cell) {
      A.matches++; if (M.res === 'W') A.wins++;
      A.sets += M.sets.length; if (M.sets.length === 3) A.three++;
      M.sets.forEach(function (s) { if (s[0] > s[1]) A.setsWon++; A.margin += Math.abs(s[0] - s[1]); });
      M.rallies.forEach(function (r) {
        var ev = r.ev, sv = ev[0].s, rc = 1 - sv, S = A.side[sv], R = A.side[rc], n = 0, firstAtk = true;
        A.rallies++; A.side[r.win].points++;
        ev.forEach(function (e) { if (CONTACT[e.a] && !(e.a === 'block' && e.cover)) n++; });
        A.contacts += n; A.len[n <= 1 ? 0 : n <= 6 ? 1 : n <= 12 ? 2 : 3]++;
        S.serves++;
        if (ev[1] && ev[1].a === 'serr') S.serr++;
        else { R.recv++; if (r.win === rc) R.so++; }
        if (ev[1] && (ev[1].a === 'ace' || ev[1].a === 'shank')) S.aces++;
        if (ev[1] && ev[1].a === 'pass') { R.pq[ev[1].q]++; if (ev[1].tight) R.tight++; }
        ev.forEach(function (e, j) {
          if (e.a === 'joust') A.jousts++;
          if (e.a === 'over') A.overs++;
          if (e.a === 'dig' && !e.free && !e.joust && !e.lost) A.side[e.s].digs++;
          if (e.a === 'whistle' && e.call !== 'tip') A.side[e.s].bhe++;
          if (e.a !== 'attack') return;
          var T = A.side[e.s];
          if (e.shot === 'free') { T.free++; return; }
          var ph = firstAtk && e.s === rc && !e.over && j <= 3 ? T.fb : T.tr;
          firstAtk = false;
          var o = attackOutcome(ev, j, e.s);
          ph.att++;
          if (o === 'k') { ph.k++; if (ph === T.fb) T.fbKill++; }
          else if (o === 'e') { ph.e++; if (ev[j + 1].a === 'whistle') T.tips++; }
          else if (o === 'b') { ph.b++; A.side[1 - e.s].stuffs++; }
          else if (o === 'netB') A.side[1 - e.s].netB++;
        });
      });
      var me = M.us[0].st;
      Object.keys(A.me).forEach(function (k) { A.me[k] += me[k] || 0; });
    }
    function run(cell, n, opt) {
      opt = opt || {};
      var A = zero(), keepRnd = rnd, keepEnv = newEnv, seed0 = hashN(cell.id), age = cell.age < 19 ? cell.age : null;
      var forced = WX[cell.wx];
      newEnv = function (fmt, venue) {
        var e = keepEnv(fmt, venue);
        if (forced) { e = Object.assign({}, e, forced, { beach: true }); if (e.str && !e.wind) e.wind = 1; }
        return e;
      };
      var t0 = performance.now();
      try {
        for (var i = 0; i < n; i++) {
          rnd = srng((seed0 + i * 2654435761) >>> 0);
          var spec = cell.age >= 19, us = makeOpp(cell.tv, 2, 'A / B', { g: cell.g, age: age, spec: spec }), them = makeOpp(Math.max(0.5, cell.tv + cell.opp), 2, 'C / D', { g: cell.g, age: age, spec: spec });
          if (cell.body !== 'rand') { us[0].bd = bodyFor(cell.body, cell.g, cell.tv, age); }
          var idA = pickIdn(cell.tv), idB = pickIdn(cell.tv + cell.opp);
          applyIdn(us, idA, true); applyIdn(them, idB, true);
          var mine = idnPlan(idA, us) || {};
          var plan = { net: netOf(cell.g, age), age: age, venue: cell.wx === 'calm' ? 'gym' : cell.wx === 'mixed' ? null : 'beach',
            serve: mine.serve === 'tough' || mine.serve === 'safe' ? mine.serve : 'weak', tgs: mine.tgs || ['pass'], off: mine.off || 'balanced',
            calls: mine.calls || ['read'], opt: mine.opt || 'sometimes', blocker: mine.blk != null ? 'p' + mine.blk : undefined, opp: idnPlan(idB, them) };
          if (opt.classic) plan.iq = false; else if (opt.iqOff) plan.iqOff = opt.iqOff.split(',').reduce(function (o, k) { o[k] = 1; return o; }, {});
          if (opt.spatial) plan.spatial = true;
          var M = simMatch(us, them, 2, plan, cell.len);
          tally(A, M, cell);
          if (opt.spatial) {
            A.sp = A.sp || { rallies: 0, tl: 0, secs: 0, flights: 0 };
            M.rallies.forEach(function (r) { A.sp.rallies++; if (r.tl) { A.sp.tl++; A.sp.secs += r.tl.end; A.sp.flights += r.tl.fl.length; } });
          }
        }
      } finally { rnd = keepRnd; newEnv = keepEnv; }
      A.ms = performance.now() - t0;
      return A;
    }
    return { run: run };
  })();
}

module.exports = { pageCode };
