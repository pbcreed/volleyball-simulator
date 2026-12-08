  /* ---- Save and resume a watched career match (Key Rallies K8, first step; Eli's picks 6A and 7B, Dec 8) ----
     A watched match of Lily's is kept on this device, apart from the career save, under 'eli-career-match':
       - its recipe: both teams and the plan as they were before the first serve, and the match's dice seed;
       - the list of everything the player did that changed it (timeouts, fired abilities, game plan changes),
         each with the rally it came after and the plan at that moment;
       - a checkpoint after every rally: the score and the players' state (match stats, morale, ability uses).
     On reload the recipe and the list replay the match up to the checkpoint and playback goes on from there, so
     it's the same match as never closing. If the replay doesn't reach the same checkpoint (the game changed in
     between), the score is kept and Lily finishes the match on her own. The career save's shape doesn't change. */
  var MRES_KEY = 'eli-career-match', MRES_V = 1;
  var MRES = null, MRES_M = null;   // the record of the career match being watched, and its match object

  function mresClone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  // which career, event, round and moment a saved match belongs to (her skill caps are set once, at random, when a career starts)
  function mresAt(c) {
    var E = c && c.ev; if (!E) return '';
    return [c.year, c.week, E.name, E.kind, E.ri, (E.log || []).length, c.rec.w, c.rec.l, SK.map(function (k) { return c.cap[k]; }).join('.')].join('|');
  }
  // the checkpoint: everything a resumed match restarts from (the same fields the engine's own resume reads)
  function mresCp(r) { return r ? { sc: r.score, set: r.set, state: r.state, box: r.box, mor: r.mor, hid: r.hid } : null; }
  function mresSame(r, cp) { return !!r && !!cp && JSON.stringify([r.state, r.box, r.mor, r.hid]) === JSON.stringify([cp.state, cp.box, cp.mor, cp.hid]); }
  function mresWrite() { if (MRES) lsPut(MRES_KEY, JSON.stringify(MRES)); }
  function mresClear() { MRES = null; MRES_M = null; try { if (localStorage.getItem(MRES_KEY) != null) lsPut(MRES_KEY, null); } catch (e) {} }
  // a saved match, read with defaults; anything unreadable or from another version is dropped
  function mresRead() {
    var R = null, txt = null; try { txt = localStorage.getItem(MRES_KEY); R = JSON.parse(txt || 'null'); } catch (e) { R = null; }
    if (!R) { if (txt != null) mresClear(); return null; }
    var o = R.o, ok = R.v === MRES_V && typeof R.at === 'string' && typeof R.seed === 'number' && o && Array.isArray(o.us) && Array.isArray(o.them) && o.plan && typeof o.base === 'number';
    if (!ok) { mresClear(); return null; }
    R.acts = Array.isArray(R.acts) ? R.acts.filter(function (a) { return a && a.k > 0 && (a.t === 'timeout' || a.t === 'fire' || a.t === 'plan') && a.plan; }) : [];
    R.k = R.k > 0 ? Math.floor(R.k) : 0; if (!R.cp) R.k = 0;
    R.req = R.req || {}; o.len = o.len || 'best3';
    return R;
  }
  // launchMatch (src/30): the recipe is copied before the first serve, then the record starts once the match has its seed
  function mresSnap(o) {
    var L = {}; Object.keys(o).forEach(function (k) { if (typeof o[k] !== 'function' && k !== 'mres' && k !== 'hl' && k !== 'xp' && k !== 'slot') L[k] = o[k]; });
    return { at: mresAt(C.cm), nid: C.cm.nid || 0, o: mresClone(L) };
  }
  function mresBegin(keep, M) {
    MRES = { v: MRES_V, at: keep.at, nid: keep.nid, o: keep.o, seed: M.seed, acts: [], k: 0, cp: null, req: {}, plan: null };
    MRES_M = M; mresWrite();
  }
  function mresLive() { return !!(MRES && play && play.M === MRES_M && !play.replay); }
  // after every rally, and when a timeout or ability is asked for during one
  function mresCheckpoint() {
    if (!mresLive()) return;
    var k = play.ri; MRES.k = k; MRES.cp = mresCp(k ? MRES_M.rallies[k - 1] : null);
    MRES.req = { to: !!play.toReq, fire: !!play.fireReq, plan: !!play.planReq }; MRES.plan = mresClone(current.plan);
    mresWrite();
  }
  // Re-simulates the rest of a match after rally k (a timeout, a fired ability or a new game plan), on dice derived from the
  // match's seed, the rally and what changed. The one place this is done: live (below) and when a saved match is replayed.
  function matchResim(M, k, why, plan, fmt, len) {
    var from = { r: M.rallies[k - 1], rallies: M.rallies.slice(0, k) };
    if (why === 'fire') from.fire = true; else if (why === 'timeout') from.forceTO = true;
    var M2 = seededSim(M.us, M.them, fmt, plan, len, resimSeed(M, k, why === 'plan' ? 'plan:' + JSON.stringify(plan) : why), from);
    M.rallies = M2.rallies; M.sets = M2.sets; M.res = M2.res; M.line = M2.line;
  }
  function liveResim(k, why) {
    var M = play.M; matchResim(M, k, why, current.plan, current.fmt, current.len);
    current.res = M.res; current.sets = M.sets; current.line = M.line;
    if (mresLive()) { MRES.acts.push({ k: k, t: why, plan: mresClone(current.plan) }); mresCheckpoint(); }
  }

  // The career is put back to how it was at the first serve, whenever it was last saved during the match: her abilities
  // (the match learns into them) and the news since (new abilities are announced as the match is simulated). The replay
  // then does both again, exactly once. Lily's own player links back to her career, as cmAsPlayer made her.
  function mresTeams(R) {
    var c = C.cm, us = mresClone(R.o.us), them = mresClone(R.o.them), E = c.ev;
    if (R.nid >= 0 && c.news) { c.news = c.news.filter(function (n) { return !(n.id > R.nid); }); c.nid = R.nid; }
    if (E && E.wd) E.wd.cur = R.o.tid || null; hlNewMatch();   // as when the match started (cmPlay)
    us.forEach(function (p) {
      if (!p.isEli) return;
      if (p.ab && c.ab) { Object.keys(c.ab).forEach(function (k) { delete c.ab[k]; }); Object.assign(c.ab, p.ab); p.ab = c.ab; p.abRef = c.ab; }
      if (c.ds) p.ds = c.ds; p.abNote = cmAbNote;
    });
    return { us: us, them: them };
  }
  // Opening Lily's career with a match saved: replay it and watch on from where it was left. Runs once the screen is up
  // (never behind the main menu, and never over another match).
  function mresMaybe() {
    var R = mresRead(); if (!R) return;
    var c = C.cm, E = c && c.ev;
    if (!c || c.retired || !E || E.done || R.at !== mresAt(c)) { mresClear(); return; }
    if (tab !== 'cm' || !$('menu').hidden || cmBusy || (play && !play.done && !play.replay)) return;
    CM = c; var o = R.o, L = cmWatchOpts(o), T = mresTeams(R), M = null, plan = R.plan || (R.acts.length ? R.acts[R.acts.length - 1].plan : o.plan);
    cmBusy = true; renderCM();
    try {
      M = seededSim(T.us, T.them, 2, mresClone(o.plan), o.len, R.seed);
      R.acts.forEach(function (a) { if (a.k <= M.rallies.length) matchResim(M, a.k, a.t, mresClone(a.plan), 2, o.len); else M = null; });
      if (M && R.k && !(R.k <= M.rallies.length && mresSame(M.rallies[R.k - 1], R.cp))) M = null;
    } catch (e) { M = null; }
    if (!M) { mresAuto(R, L); return; }
    MRES = R; launchMatch(Object.assign({}, L, { M: M, us: M.us, them: M.them, plan: mresClone(plan) })); MRES_M = M;
    mresSkipTo(R.k);
    if (play && !play.done) { play.toReq = !!R.req.to; play.fireReq = !!R.req.fire; play.planReq = !!R.req.plan; updTO(); }
    mresCheckpoint();
  }
  // Playback catches up to rally k without showing the rallies: their logs, scores and side switches, as Skip does.
  function mresSkipTo(k) {
    var M = play.M;
    if (k >= M.rallies.length) { skipToEnd(); return; }
    if (!k) return;
    logRallies(M, 0, k);
    var r = M.rallies[k - 1], done = M.sets.filter(function (s, i) { return i < r.set; }).map(function (s) { return s[0] + '-' + s[1]; });
    play.ri = k; play.segs = null; play.seg = null; play.wait = 900;
    $('score').textContent = r.score[0] + ' - ' + r.score[1];
    $('setsTxt').textContent = 'Set ' + (r.set + 1) + (done.length ? ' · ' + done.join(', ') : '');
    if (r.mor) arena.sides.forEach(function (sd, si) { sd.forEach(function (pl, i) { pl.mor = r.mor.ps[si][i]; }); });
    boardUpd(M, k - 1); renderLive(M, k - 1); updTO();
  }
  // Decision 7B: the replay didn't reach the saved point (the game changed since), so the score is kept and Lily plays
  // out the rest on her own, from the checkpoint, on dice of its own. If even that fails, the match is played again.
  function mresAuto(R, L) {
    var c = C.cm, M = null, cp = R.cp;
    mresClear();
    try {
      var T = mresTeams(R), plan = mresClone(R.plan || R.o.plan);
      if (cp) {
        var stub = { set: cp.set, score: cp.sc, box: cp.box, mor: cp.mor, state: cp.state, hid: cp.hid, ev: [], text: '', win: -1, stub: true }, pre = [];
        for (var i = 0; i < R.k; i++) pre.push(stub);   // the rallies already played: only their totals are known
        M = seededSim(T.us, T.them, 2, plan, R.o.len, hashN(R.seed + ':' + R.k + ':auto'), { r: cp, rallies: pre });
      } else M = seededSim(T.us, T.them, 2, plan, R.o.len, hashN(R.seed + ':auto'));
      if (!M || !M.res) M = null;
    } catch (e) { M = null; }
    if (!M) { cmBusy = false; cmNews("The match in progress couldn't be picked up after the game was updated, so it will be played again."); save(); renderCM(); return; }
    cmNews("The game was updated during the match, so it couldn't be replayed exactly. Lily finished it herself" + (cp ? ' from ' + cp.sc[0] + '-' + cp.sc[1] + ' in set ' + (cp.set + 1) : '') + '.');
    L.onDone(M);
  }
