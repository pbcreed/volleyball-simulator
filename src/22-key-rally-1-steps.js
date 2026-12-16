  /* ---------- Key rally screen (Key Rallies K3, Simulator doubles) ---------- */
  // "Take rally" plays the next rally as a key rally. The rest of the match is simulated again from there on new dice (as a
  // timeout does), with the career character deciding for herself in that one rally (krMatch). At each of her decisions an
  // overhead court shows the rally frozen at that moment: where everyone is, where they were at her earlier decisions, the
  // ball's path so far, the area she can still reach and where her shots can go. A committed choice can't be taken back,
  // except once a match with Take back (Eli, Dec 11, choice 8D; krTakeBack below).
  // When the rally is over it plays back as usual and the match carries on. Nothing here shows what the AI would do.
  var KRV = { s: 40, trails: false, drag: false, view: 'top' };   // trails: the More switch (K6, choice 4A); view: the phone's court (5A)
  var KR_KIND = { receive: 'Serve receive', serve: 'Serve', set: 'Set', attack: 'Attack', adjust: 'Attack: the block moves', call: 'Call the open shot', defend: 'Defense' };
  var KR_ZONE = { body: 'Body', deep: 'Deep', short: 'Short', seam: 'Seam', line: 'Line' };
  var KR_SIDE = { line: 'line', angle: 'angle', none: 'no block', cross: 'cross', split: 'split', lineHole: 'line', crossHole: 'cross' };
  var KR_SQ = { perfect: 'perfect', good: 'good', tight: 'tight', off: 'off the net', option: 'on two', over: 'overpass' };
  var KR_TIPS = {
    defend: { line: 'The blocker takes away the line. The defender covers the angle (cross-court).', angle: 'The blocker takes away the angle (cross-court). The defender covers the line.', fake3: 'Show angle, then slide and take the line. The defender covers the angle.', fake4: 'Show line, then take the angle. The defender covers the line.', pull: 'No block: the blocker drops off the net and both defend.' },
    set: { bump: 'A forearm set: safe, a little less accurate.', hand: 'A hand set: cleaner, but refs whistle doubles and lifts, more so with a wet ball.', option: 'Attack the ball on the second contact instead of setting.', fake: 'Show the attack on two, then hand set. A blocker who believes it is late to your partner; the set is a touch less accurate.' },
    shot: { cross: 'A hard swing across the court, to the far corner.', roll: 'A soft topspin shot over the block, deep into the court.' },
    serve: { basic: 'A plain serve: safe, rarely an ace.' },
    callIt: 'Call it: she commits to the shot her read rates likeliest. Called right, her morale rises for the rallies that follow and the read counts twice for her Reading. Called wrong, her morale drops. Left alone, she calls on her own only when her read is sure. Every defender plays by this.',
    seam: 'A ball between you and your partner. Mine: you take it. Yours: she does. No call: whoever is closer goes. A call she misses can mean you both go for it, or neither does.',
    alt: 'If she sees the block move in time. Her call: she picks for herself. Stay: she hits this shot anyway. A named shot: she switches to it when it looks better against the block she sees.',
    hes: 'Hold your swing a beat to watch the defenders commit. They can\'t read you early and you see the court longer, but the swing is a little weaker and a little riskier.'
  };
  var KR_SETTLE = 300;   // ms after a decision shows before Commit and Hand back take a press
  function krTip(d, id) {
    var T = KR_TIPS, a = ABIL[id] && ABIL[id].d;
    if (d.kind === 'defend') return T.defend[id] || '';
    if (d.kind === 'set') return T.set[id] || '';
    if (d.kind === 'call') return id === 'no' ? 'Say nothing: she hits the shot she already has in mind.' : 'Call this shot. She has heard you, so she hits it: ' + (T.shot[id] || '').replace(/^./, function (c) { return c.toLowerCase(); });
    if (d.kind === 'attack' || d.kind === 'adjust') return a || T.shot[id] || '';
    if (d.kind === 'serve') return a || T.serve[id] || '';
    return '';
  }
  function krTake() { return !!(play && !play.replay && current && (!current.cm || krCareer()) && current.fmt === 2 && play.M && play.M.us.length === 2 && play.M.them.length === 2); }
  // Lily's career (Eli, Dec 8: 1D, 2C, 3A, 9A, 11B): Take rally in her own watched matches, 3 a match, unless Options >
  // Key rallies is Off (a setting of this device, like Look: never in the save). A key rally that never came to her
  // (an ace, or an error before her first touch) doesn't use one up. Practice, Idle Tour and Bare's matches don't have it.
  var KR_USES = 3, KR_PREF_KEY = 'eli-kr', KR_PREFS = ['take', 'all', 'off'], KR_PREF_L = { take: 'Take rally', all: 'Take rally, every touch', off: 'Off' };
  // Eli, Dec 10 (choices 7 and 8B): by default she picks her own receive spot and her own set, and seeing the block move is
  // no pause (her backup, on the attack). "Every touch" asks her all of it, as before. Kept on the plan the key rally is
  // played with (plan.krAuto), so a saved match replays each key rally with the touches it was played with.
  var KR_AUTO = { receive: 1, set: 1, adjust: 1 };
  function krAuto() { return krPref() === 'all' ? null : JSON.parse(JSON.stringify(KR_AUTO)); }
  function krPref() { var v = null; try { v = localStorage.getItem(KR_PREF_KEY); } catch (e) {} return KR_PREFS.indexOf(v) >= 0 ? v : KR_PREFS[0]; }
  function krLily() { return !!(current && current.cm && current.xp && current.xp.kind === 'cm'); }
  function krCareer() { return krLily() && !current.auto && krPref() !== 'off'; }
  function krUsed(M) { return M.rallies.filter(function (r) { return r.kr > 0; }).length; }
  function krLeft() { return current && current.cm ? Math.max(0, KR_USES - krUsed(play.M)) : Infinity; }
  // a decided key rally can't be played again or simulated over before it has been seen (commitment)
  function krHeld() { return !!(play && play.krLast != null && play.ri <= play.krLast && !play.segs); }
  // Eli, Dec 10 (choice 13D): the data bar. In her career a rally can be taken once she has seen enough of these two
  // opponents: their serves, attacks and block calls so far this match (krSeenOf), plus her scouting notes from earlier
  // meetings (plan.krNotes, each note point worth KR_BAR.note). The bar is full at KR_BAR.full and Take rally needs
  // KR_BAR.need of it; the three uses a match stay (KR_USES). Outside her career there is no bar.
  var KR_BAR = { full: 24, need: 0.5, note: 0.5 };
  function krBar() {
    if (!play || !play.M || !(current && current.cm)) return 1;
    var nx = play.ri + (play.segs ? 1 : 0), B = play.krBarC;
    if (!B || B.M !== play.M || B.nx !== nx) {
      var n = 0, N = current.plan && current.plan.krNotes, add = function (o) { n += (o.s || 0) + (o.c || 0) + (o.z || 0); };
      krSeenOf(play.M.rallies, nx).forEach(add); var nn = 0; if (N) N.forEach(function (o) { nn += (o.s || 0) + (o.c || 0) + (o.z || 0); });
      B = play.krBarC = { M: play.M, nx: nx, v: clamp((n + nn * KR_BAR.note) / KR_BAR.full, 0, 1) };
    }
    return B.v;
  }
  // Eli, Dec 11: a playtest switch on the match screen, Rallies: Auto (today: Take rally, 3 a match) or Manual (every rally
  // of the match she plays herself, from the next one on: no uses, no data bar). Kept on this device (eli-kr-mode), never
  // in the save. XP stays what three key rallies give (src/37 counts only the first KR_USES), so Manual can't speed up
  // her career, and nothing about the match itself changes (rule 14: no hidden bonus for playing by hand).
  var KR_MODE_KEY = 'eli-kr-mode';
  function krManual() { var v = null; try { v = localStorage.getItem(KR_MODE_KEY); } catch (e) {} return v === 'manual'; }
  function krManualSet(on) { try { localStorage.setItem(KR_MODE_KEY, on ? 'manual' : 'auto'); } catch (e) {} if (play) play.krReq = false; krBtnUpd(); }
  // Manual: the next rally starts as a key rally (a decided one not yet seen plays as its replay first)
  function krCanManual() { return krManual() && krTake() && !play.done && !play.kr && !play.segs && play.ri < play.M.rallies.length && !(play.krLast != null && play.ri <= play.krLast); }
  function krCan() { var nx = play ? play.ri + (play.segs ? 1 : 0) : 0; return krTake() && !play.done && !play.kr && krLeft() > 0 && krBar() >= KR_BAR.need && nx < play.M.rallies.length && !(play.krLast != null && nx <= play.krLast); }
  function krBtnUpd() {
    var b = $('krBtn'); if (!b) return;
    var req = !!(play && (play.krReq || play.kr)), mb = $('krMode'), man = krManual();
    if (mb) { mb.hidden = !krTake(); mb.setAttribute('aria-pressed', String(man)); mb.textContent = 'Rallies: ' + (man ? 'Manual' : 'Auto');
      mb.setAttribute('data-tiph', 'Rallies: Auto or Manual');
      mb.setAttribute('data-tip', 'Auto: the match plays on its own and Take rally lets you play ' + (current && current.cm ? 'up to ' + KR_USES + ' rallies a match' : 'a rally') + ' yourself. Manual: you play every rally from the next one on, as a key rally' + (current && current.cm ? ', with no limit and no data bar. Key rally XP stays what ' + KR_USES + ' key rallies give' : '') + '. Saved on this device.'); }
    b.hidden = !krTake() || man; b.disabled = !!(play && play.kr) || (!req && !krCan()); b.setAttribute('aria-pressed', String(req));
    var left = krTake() ? krLeft() : Infinity;   // her career: how many are left this match
    if (left === Infinity) { b.textContent = 'Take rally'; b.removeAttribute('data-tip'); b.removeAttribute('data-tiph'); return; }
    // her career: the uses left and the data bar (13D), with a mark where a rally can be taken
    var v = krBar(), ok = v >= KR_BAR.need;
    b.innerHTML = 'Take rally · ' + left + '<span class="krData' + (ok ? ' on' : '') + '" aria-hidden="true"><i style="width:' + Math.round(v * 100) + '%"></i></span>';
    b.setAttribute('data-tiph', 'Data on them: ' + Math.round(v * 100) + '%');
    b.setAttribute('data-tip', 'What Lily has seen of these two: their serves, attacks and block calls this match, and her scouting notes from earlier meetings. A rally can be taken once the bar is half full, up to ' + KR_USES + ' a match. The more she has seen, the sharper her read in the rally.');
    b.setAttribute('aria-label', 'Take rally, ' + left + ' left, data ' + Math.round(v * 100) + ' percent' + (ok ? '' : ', not enough yet'));
  }
  // pre (a saved match reopened mid-way through a key rally, src/30c): the picks she had committed are made again, in
  // order, and she carries on from her next decision
  function krStart(pre) {
    var M = play.M, k = play.ri, ci = Math.max(0, M.us.findIndex(function (p) { return p.isEli; })), st = k ? M.rallies[k - 1].state : null, c0 = st && st.flip ? 1 : 0;
    current.plan.krAuto = pre ? pre.auto || null : krAuto();   // a key rally reopened from a save keeps the touches it began with
    var F = krFrom(M, k), from = F.from, seed = F.seed;   // a timeout already called before this rally (ours always comes first) is kept
    // K5: the rally as it starts, for "what if" copies (krPredict), taken before the real rally moves any player
    var src = { us: krSnap(M.us), them: krSnap(M.them), fmt: current.fmt, plan: JSON.parse(JSON.stringify(current.plan)), len: current.len, seed: seed, from: from && { r: from.r, rallies: from.rallies.slice(), forceTO: from.forceTO }, k: k, ci: ci };
    var drv = krMatch(M.us, M.them, current.fmt, current.plan, current.len, seed, from, ci, function (n) { return n === k; });
    play.kr = { k: k, drv: drv, src: src, ci: ci, cs: [c0, 1 - c0], hist: [], n: 0, d: null, pv: null, ans: null };
    play.krCi = ci;
    drv.next();
    if (pre) { var d0;
      (pre.picks || []).forEach(function (ch) { if ((d0 = drv.decision()) && drv.M.rallies.length === k) { play.kr.n++; drv.commit(d0, ch); } });
      play.kr.hist = (pre.hist || []).slice(); }
    mresKr();
    krBtnUpd(); updTO();
    krNext();
    if (ST.on) stFit();   // the raised key rally court from its first moment (stKr)
  }
  function krNext() {
    var K = play.kr, d = K.drv.decision();
    if (d && K.drv.M.rallies.length === K.k) return krStepTo(d);
    krFinish();
  }
  /* ---------- Key rally feedback (Eli, Dec 7, choices 2A and 2B): what her last pick led to ---------- */
  // Facts only (rule 15: nothing grades a pick). The words come from the rally's events after her pick; the distance and
  // the marks from the recording: her pick (gold) and where the ball was next played or came down (green when her team
  // played it or it won the point, red when it beat them or went wrong).
  var KR_DIR = { cross: 'cross', line: 'line', middle: 'seam', roll: 'roll shot', cut: 'cut shot', poke: 'poke', highline: 'high line shot' }, KR_Q = ['poor', 'good', 'perfect'];
  function krShotW(e) { if (!e || e.shot === 'free') return 'free ball'; var w = KR_DIR[e.dir] || 'shot'; return e.shot === 'swing' && /^(cross|line|seam)$/.test(w) ? (e.soft ? 'soft ' + w : w + ' swing') : w; }   // a soft swing keeps its direction: "soft cross", never a bare "attack"
  function krDirW(t) { var w = KR_DIR[t] || t; return /^(cross|line|seam)$/.test(w) ? 'a ' + w + ' swing' : 'a ' + w; }
  function krBlkW(z) { return z === 'none' ? 'no block' : (z === 'angle' ? 'an ' : 'a ') + z + ' block'; }
  function krSay(a, e) { return a.a === 'attack' && e && e.dir ? krShotW(e) : TLR_SAY[a.a] || a.a; }
  // her pick as a point on the sand (metres): her spot, her aim, or her serve's target
  function krPickPt(d, s) {
    var K = play.kr, A;
    if (d.area) { var b = s.spot || krBase(d); return b ? spP(K.cs[0], b.u, b.v) : null; }
    if (d.kind === 'serve') { A = (d.aims || []).filter(function (a) { return a.ri === s.ri && a.zone === s.zone && (a.zone !== 'line' || !!a.weak === !!s.weak); })[0]; return A ? spP(K.cs[1], A.u, A.v) : null; }
    if (d.aims && !Array.isArray(d.aims)) { A = s.aim || (s.tech && d.aims[s.tech]); return A ? spP(K.cs[1], A.u, A.v) : null; }
    return null;
  }
  function krOutcome(K, h, ev, tl, n) {
    if (!h) return null;
    var M = play.M, nm = function (s, i) { return krNm((s === 0 ? M.us : M.them)[i]); }, me = function (e) { return e.s === 0 && e.i === K.ci; };
    var after = ev.slice(h.ev), find = function (f) { for (var j = 0; j < after.length; j++) if (f(after[j])) return after[j]; return null; };
    var acts = (tl && tl.acts) || [], w = [], ball = null, good = null;
    var beat = null; for (var b0 = 0; b0 < acts.length; b0++) if (acts[b0].a === 'beat' && acts[b0].t >= h.t - 1e-6) { beat = acts[b0]; break; }   // a kill that got there and beat the digger
    // where the ball went after a contact by side s at or after her pick: the other side's next touch, or where it came down
    var flightOf = function (s, kinds) {
      for (var j = 0; j < acts.length; j++) { var a = acts[j]; if (a.t < h.t - 1e-6 || a.s !== s || kinds.indexOf(a.a) < 0) continue;
        for (var q = j + 1; q < acts.length; q++) if (acts[q].a !== 'block jump' && acts[q].s !== s) return { x: acts[q].x, y: acts[q].y };
        var f = tl.fl[tl.fl.length - 1]; if (f && f.t0 >= a.t - 1e-6) { var e = spAt(f, f.T); return { x: e.x, y: e.y }; }
        return null; }
      return null;
    };
    // how far from her pick it was played or came down (left out under 0.2 m: a zone's own spot says nothing new)
    var dist = function (lab) { if (!ball || !h.pt) return ''; var m = Math.sqrt(Math.pow(ball.x - h.pt.x, 2) + Math.pow(ball.y - h.pt.y, 2)); return m < 0.2 ? '' : ' ' + m.toFixed(1) + ' m from ' + lab + '.'; };
    var k = h.kind, e, o, read = null, mine = false, called = null, swTo = null;
    if (k === 'receive') {
      e = find(function (x) { return x.a === 'serve' || x.a === 'serr' || x.a === 'ace'; });
      if (find(function (x) { return x.a === 'serr'; })) { w.push('Their serve went out.'); good = true; }
      else {
        ball = flightOf(1, ['serve']);
        o = find(function (x) { return x.a === 'pass' || x.a === 'ace' || x.a === 'shank'; });
        if (!o || o.a === 'ace') { w.push('Ace: it came down' + (dist('your spot') || '.')); good = false; }
        else if (o.a === 'pass' && me(o)) { w.push('You passed it, ' + KR_Q[o.q] + '.' + (dist('your spot') ? ' It came' + dist('your spot') : '')); good = true; }
        else if (o.a === 'pass') { w.push('It went to ' + nm(o.s, o.i) + ' (' + KR_Q[o.q] + ' pass).'); good = true; }
        else { w.push('Shanked.'); good = false; }
      }
    } else if (k === 'defend') {
      e = find(function (x) { return x.a === 'attack' && x.s === 1; });
      if (e) {
        // Eli, Dec 10 (4B): her read next to what came. A fact, not a grade: the read was hers, the shot was theirs.
        if (e.cl && e.cl.i === K.ci) { called = e.cl.ok; w.push(called ? 'Called it: ' + krDirW(e.cl.t) + '.' : 'She called ' + krDirW(e.cl.t) + '.'); }   // 9B: her call of the shot, settled
        if (h.rd && h.rd.k === 'shots' && h.rd.id && e.dir) { read = h.rd.id === e.dir; w.push(read ? 'You read ' + krDirW(h.rd.id) + ', and they hit it.' : 'You read ' + krDirW(h.rd.id) + ', they hit a ' + krShotW(e) + (e.adj ? ' after seeing the block.' : '.')); }
        else w.push('They hit a ' + krShotW(e) + '.');
        if (e.adj) { var tsw = krShotW(e); swTo = 'They switched › ' + tsw.charAt(0).toUpperCase() + tsw.slice(1); }   // Eli, Dec 15: the shot they switched to
        ball = flightOf(1, ['attack']);
        o = find(function (x) { return x.a === 'block' || x.a === 'dig' || x.a === 'kill' || x.a === 'aerr' || x.a === 'net' || x.a === 'whistle'; });
        if (!o) { good = null; }
        else if (o.a === 'block' && me(o)) { w.push(o.cover ? 'You got a touch on it at the net.' : 'You blocked it.'); good = true; mine = true; }
        else if (o.a === 'block') { w.push(nm(o.s, o.i) + ' blocked it.'); good = true; }
        else if (o.a === 'dig' && me(o)) { w.push('You dug it, ' + KR_Q[o.q] + '.' + (dist('your spot') ? ' It came' + dist('your spot') : '')); good = true; mine = o.q > 0; }
        else if (o.a === 'dig') { w.push(nm(o.s, o.i) + ' dug it.' + (dist('your spot') ? ' It came' + dist('your spot') : '')); good = true; }
        else if (o.a === 'kill' && o.tool) { w.push('It came off the block and out.'); good = false; }   // a tool: the ball mark is out of the court, and that is right
        else if (o.a === 'kill' && o.shankLost) { w.push('Dug, but shanked out of reach.'); good = false; }
        else if (o.a === 'kill' && beat) { w.push(beat.i === K.ci ? (beat.hard ? 'Right at you, but too hard to control: off your arms.' : 'You got to it, but it came off your arms.') : 'It went to ' + nm(beat.s, beat.i) + ', ' + (beat.hard ? 'too hard to control.' : 'who got there but couldn\'t control it.')); good = false; }   // she was in time: the hitter won the duel
        else if (o.a === 'kill') { w.push('It went down' + (dist('your spot') || '.')); good = false; }
        else if (o.a === 'aerr') { w.push('It went out.'); good = true; }
        else { w.push('Fault at the net.'); good = o.s === 1; }
      } else w.push('No attack came: ' + (find(function (x) { return x.a === 'over'; }) ? 'they sent it over.' : 'the rally ended first.'));
    } else if (k === 'serve') {
      e = find(function (x) { return x.a === 'serve'; });
      if (find(function (x) { return x.a === 'serr'; })) { w.push('Your serve went out.'); good = false; }
      else {
        ball = flightOf(0, ['serve']);
        o = find(function (x) { return x.a === 'pass' || x.a === 'ace' || x.a === 'shank'; });
        var to = e && e.ti != null ? ' to ' + nm(1, e.ti) : '';
        if (!o || o.a === 'ace') { w.push('Ace' + to + '!' + (dist('your target') ? ' It landed' + dist('your target') : '')); good = true; }
        else if (o.a === 'pass') { w.push('Served' + to + ': ' + KR_Q[o.q] + ' pass.' + (dist('your target') ? ' It went' + dist('your target') : '')); good = o.q < 2 ? true : null; }
        else { w.push('Served' + to + ': shanked!'); good = true; }
      }
    } else if (k === 'attack' || k === 'adjust') {
      e = find(function (x) { return x.a === 'attack' && me(x); });
      if (e) {
        var sw = krShotW(e); sw = sw.charAt(0).toUpperCase() + sw.slice(1);
        // 4B: her read of their block next to the block that came (a fake counts as the block it ends in)
        var zr = h.rd && h.rd.k === 'blk' ? h.rd.z : null, za = e.call && CALLSET[e.call] ? (e.miss && e.call === 'pull' ? 'line' : CALLSET[e.call][0]) : null;
        if (zr && za && !e.over) { read = zr === za; w.push(read ? 'You read ' + krBlkW(zr) + ', and it came.' : 'You read ' + krBlkW(zr) + ', they ' + (za === 'none' ? 'pulled off the net.' : 'blocked ' + za + '.')); }
        if (e.adj && h.alt !== undefined) w.push('She saw the block and switched.');   // 8B: her backup, or her own call
        if (e.adj) swTo = 'Switched › ' + sw;   // Eli, Dec 15: the shot she switched to, for her tag in place of the one picked
        ball = flightOf(0, ['attack']);
        o = find(function (x) { return x.a === 'block' || x.a === 'dig' || x.a === 'kill' || x.a === 'aerr' || x.a === 'net' || x.a === 'whistle'; });
        if (!o) w.push(sw + '.');
        else if (o.a === 'kill' && o.tool) { w.push(sw + ': off the block and out. Kill!'); good = true; mine = true; }
        else if (o.a === 'kill' && o.shankLost) { w.push(sw + ': they shanked the dig. Kill!'); good = true; mine = true; }
        else if (o.a === 'kill' && beat) { w.push(sw + ': too hot for ' + nm(beat.s, beat.i) + '. Kill!'); good = true; mine = true; }
        else if (o.a === 'kill') { w.push(sw + ': kill!' + (dist('your aim') ? ' It landed' + dist('your aim') : '')); good = true; mine = true; }
        else if (o.a === 'block' && !o.cover) { w.push(sw + ': blocked by ' + nm(o.s, o.i) + '.'); good = false; }
        else if (o.a === 'block') { w.push(sw + ': touched by the block.'); good = null; }
        else if (o.a === 'dig') { w.push(sw + ': dug by ' + nm(o.s, o.i) + ', ' + KR_Q[o.q] + '.' + (dist('your aim') ? ' It went' + dist('your aim') : '')); good = null; }
        else if (o.a === 'aerr') { w.push(sw + ': out.'); good = false; }
        else { w.push(sw + ': fault.'); good = false; }
      }
    } else if (k === 'call') {   // 7B: her call of the open shot for her partner
      o = find(function (x) { return x.a === 'attack' && x.s === 0 && !me(x); });
      if (o) {
        var r3 = find(function (x) { return x.a === 'kill' || (x.a === 'block' && !x.cover) || x.a === 'dig' && x.s === 1 || x.a === 'aerr' || x.a === 'net'; }), ct = o.pc ? o.pc.t : null;
        w.push((ct && ct !== 'no' ? 'You called ' + (KR_DIR[ct] || ct) + '. ' : 'No call. ') + nm(0, o.i) + "'s " + krShotW(o) + (r3 ? ': ' + (r3.a === 'kill' ? (r3.tool ? 'off the block and out, kill!' : 'kill!') : r3.a === 'block' ? 'blocked.' : r3.a === 'aerr' || r3.a === 'net' ? 'out.' : 'dug.') : '.'));
        ball = flightOf(0, ['attack']);
        good = r3 ? r3.a === 'kill' : null;
      }
    } else if (k === 'set') {
      e = find(function (x) { return x.a === 'set' && me(x); });
      if (e) w.push('Your set: ' + (KR_SQ[e.sq] || e.sq) + '.');
      o = find(function (x) { return x.a === 'attack' && x.s === 0 && !me(x); });
      if (o) {
        var r2 = find(function (x) { return x.a === 'kill' || (x.a === 'block' && !x.cover) || x.a === 'dig' && x.s === 1 || x.a === 'aerr'; });
        w.push(nm(0, o.i) + "'s " + krShotW(o) + (r2 ? ': ' + (r2.a === 'kill' ? (r2.tool ? 'off the block and out, kill!' : 'kill!') : r2.a === 'block' ? 'blocked.' : r2.a === 'aerr' ? 'out.' : 'dug.') : '.'));
        good = r2 ? r2.a === 'kill' : null;
      }
    }
    return { n: n, txt: w.join(' '), pick: h.pt, ball: ball, good: good, read: read, mine: mine, called: called, swTo: swTo };   // read: her read came true (4B); mine: her own touch won the ball (6B)
  }
  // 2B on either court: her pick (gold, dashed), where the ball went (a ring, green or red) and a line between them
  // what her last pick led to (Eli, Dec 8): a ball mark where the ball went, a pixel check (green) or cross (red) above it,
  // and a dashed line from her pick. g2 and px: the pixel pass's canvas and its pixel size (krPaint, krPixelLayer).
  var KR_TICK = { yes: [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1], [6, 0]], no: [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [4, 0], [3, 1], [1, 3], [0, 4]] };
  function krFbPaint(V, fb, g2, px) {
    if (!fb || !fb.ball) return;
    var g = g2 || V.g, u = V.u; px = px || 2 * u;
    if (fb.pick) {
      var a = V.P(fb.pick.x, fb.pick.y), b = V.P(fb.ball.x, fb.ball.y);
      g.setLineDash([px, 2 * px]); g.strokeStyle = 'rgba(184,134,11,0.9)'; g.lineWidth = px; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]);
      g.fillStyle = 'rgba(184,134,11,0.9)'; g.fillRect(a[0] - 1.5 * px, a[1] - 1.5 * px, 3 * px, 3 * px);   // her pick, a small gold square
    }
    krBallMark(g, V.P, px, fb.ball.x, fb.ball.y, 1);
    if (fb.good == null) return;
    var c = V.P(fb.ball.x, fb.ball.y), m = fb.good ? KR_TICK.yes : KR_TICK.no, w = fb.good ? 7 : 5, x0 = c[0] - w / 2 * px * 1.5, y0 = c[1] - 7 * px;
    m.forEach(function (o) { g.fillStyle = '#1b2340'; g.fillRect(x0 + o[0] * 1.5 * px - px * 0.5, y0 + o[1] * 1.5 * px - px * 0.5, 2.5 * px, 2.5 * px); });   // a dark outline under it
    m.forEach(function (o) { g.fillStyle = fb.good ? '#4fc276' : '#e2574a'; g.fillRect(x0 + o[0] * 1.5 * px, y0 + o[1] * 1.5 * px, 1.5 * px, 1.5 * px); });
  }
  // the pixel pass for anything drawn outside krPaint's own pass: fn(g) draws in full-size coordinates on a small canvas,
  // whose fades snap to solid steps (krPixelOut), scaled up sharp onto V's canvas
  function krPxs(V) { return Math.max(2, Math.round(V.top ? 2 * V.u : 1.5 * V.tf[0])); }
  // the players stand on the markings (Eli, Dec 8, coach's view 5B): each court sprite, where the match view last drew it
  // (MQ_LAST), is cut out of the overlay, so what is drawn before this sits on the sand under them
  function krUnderPlayers(V) {
    var cv1 = $('court'), k = cv1 && cv1.width ? V.W / cv1.width : 0, now = performance.now(), g = V.g; if (!k || !mqOn()) return;
    g.save(); g.globalCompositeOperation = 'destination-out';
    Object.keys(MQ_LAST).forEach(function (ci) { var o = MQ_LAST[ci], m = o.m; if (now - o.at > 500) return; g.setTransform(m[0] * k, m[1] * k, m[2] * k, m[3] * k, m[4] * k, m[5] * k); mqDraw(g, o.X, o.Y, o.ci, o.pose, o.f, o.t, null, false); });
    g.restore();
  }
  function krPixelLayer(V, fn) {
    var px = krPxs(V), ow = Math.ceil(V.W / px), oh = Math.ceil(V.H / px), pc = KRV.pxc2 || (KRV.pxc2 = document.createElement('canvas'));
    if (pc.width !== ow || pc.height !== oh) { pc.width = ow; pc.height = oh; }
    var g = pc.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ow, oh); g.setTransform(1 / px, 0, 0, 1 / px, 0, 0);
    fn(g, px); krPixelOut(g, ow, oh);
    V.g.save(); V.g.setTransform(1, 0, 0, 1, 0, 0); V.g.imageSmoothingEnabled = false; V.g.drawImage(pc, 0, 0, ow * px, oh * px); V.g.restore();
  }
  /* ---------- Key rally steps (Eli, Dec 7, choice 1C): the match view plays the rally up to each decision ---------- */
  // After each Commit the match view plays the rally from her last decision to the next one, from the timeline the
  // decision itself carries (d.now: the spatial model's recording so far), then holds that moment while she picks.
  // Before the serve there is no recording yet: everyone walks to the serve formation. Looks only: a clip reads the
  // recording and never the match dice, so it can't change a result.
  function krLastT(K) { var h = K.hist[K.hist.length - 1]; return h ? h.t : null; }
  function krStepTo(d) {
    var K = play.kr, now = d.now || {}, t0 = krLastT(K);
    $('krPanel').classList.toggle('busy', K.n > 0);
    var h = K.hist[K.hist.length - 1];
    KRV.fb = h && now.tl ? krOutcome(K, h, d.ev, now.tl, K.n + 1) : null;
    if (now.tl && now.tl.acts.length) krClip(now.tl, { ev: d.ev, win: -1 }, t0, now.t, true, function () { krShow(d); });
    else if (now.form) krClip(null, null, 0, 0, true, function () { krShow(d); }, now.form);
    else krShow(d);
  }
  // one clip: tl from t0 (null: the start, with a walk-on from where everyone stands) to t1; form: walk to a formation
  function krClip(tl, r, t0, t1, mid, done, form) {
    var motion = !matchMedia('(prefers-reduced-motion: reduce)').matches, K = play.kr, cs = tl ? tl.cs : K.cs, a0 = tl ? tl.acts[0].t : 0, far = 0;
    var tgt = function (s, i, t) { return tlrPt({ cs: cs }, form ? form[s][i] : spPosAt(tl, s, i, Math.max(t, a0 - TLR.toss))); };
    var st = t0 == null ? a0 - TLR.toss : t0, walk = t0 == null || !!form;
    arena.sides.forEach(function (sd, s) { sd.forEach(function (pl, i) { var q = tgt(s, i, st); far = Math.max(far, Math.sqrt(Math.pow(q.x - pl.x, 2) + Math.pow((q.d - pl.d) * 138, 2))); }); });
    // a walk to the start or to a formation is paced by the longest walk (TLR.walk units a second on average, Dec 8: the
    // formation walk used to take 0.3 s whatever the distance); between steps, where everyone stood eases into the
    // recording fast enough that nobody runs more than about 3 m/s faster than the recording has them
    var lead = walk ? clamp(far / TLR.walk, form ? 0.6 : TLR.lead, TLR.walkMax) : clamp(1.5 * far / TLR.px / 3, 0.3, 1.2);
    if (t0 == null) st -= lead;
    if (form) t1 = st + lead + 0.2;
    play.segs = []; play.si = 0; play.seg = null; play.from = play.to = null;
    play.tlr = { step: true, mid: mid, done: done, form: form, cs: cs, r: r || { ev: [], win: -1 }, tl: tl, t: st, t0: st, a0: a0, lead: lead, end: t1, motion: motion && !mid, bs: 'normal', landed: !!mid, ci: 0, cam: null,
      from: arena.sides.map(function (sd, s) { return sd.map(function (pl, i) { var q = tgt(s, i, st); return { x: pl.x, d: pl.d, ox: pl.x - q.x, od: pl.d - q.d }; }); }), action: { text: mid ? 'Live' : 'Point', motion: motion } };
    play.tlr.cues = tl ? tlrCues(play.tlr.r, tl) : [];
    if (tl && !form && t0 != null) krReadMoment(play.tlr, K, t0, t1, motion);
    var thr = t0 == null ? st + lead - 0.05 : t0 + 0.001;
    while (play.tlr.ci < play.tlr.cues.length && play.tlr.cues[play.tlr.ci].t < thr) play.tlr.ci++;   // what the last clip already played stays done
    if (form || t0 == null) arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.apr = null; pl.ritual = null; pl.jump = 0; pl.pose = 'ready'; }); });
    arena.trail = []; arena.path = []; arena.msg = '';
    if (form) arena.ball = null;
    play.keyAction = play.tlr.action;
    var b = $('krSkip'); if (b) { b.hidden = false; b.textContent = mid ? 'Skip' : 'Skip replay'; }
    krUndoBtn();
  }
  /* ---------- A read that comes true, in the moment (Eli, Dec 11, choice 6C) ---------- */
  // When the step her pick led to shows her read coming true on a ball she wins herself (the "Read it!" of Dec 10), the
  // step itself marks it as it happens: a short freeze, a pop at the ball, the crowd, the stamp by her and a word from
  // her partner. This changes the Dec 8 pick of no freeze-frames while a key rally plays live, for this one moment.
  // Looks only: it reads the recording and her pick, never the dice.
  var KR_READ_FX = { stop: 150, win: 320 };   // ms the step freezes, and how long that freeze is let through (src/22-match-playback)
  function krReadMoment(R, K, t0, t1, motion) {
    var j = K && K.hist ? K.hist.length - 1 : -1, h = j >= 0 ? K.hist[j] : null; if (!h) return;
    var swE = R.tl.acts.filter(function (a) { return a.a === 'attack' && a.s === 0 && a.i === K.ci && a.t > t0 && a.t <= t1; })[0];   // Dec 14: she saw the block and changed her pick: say so as she swings
    if (swE) { var swEv = tlrEvs(R.r, R.tl)[R.tl.acts.indexOf(swE)]; if (swEv && swEv.adj) { var swW = krShotW(swEv); R.tags = (R.tags || []).concat([{ pl: arena.sides[0][K.ci], txt: 'Switched › ' + swW.charAt(0).toUpperCase() + swW.slice(1), t0: swE.t, t1: swE.t + 1.3, res: Infinity, good: null, row: 1 }]); if (arena.sides[0][1 - K.ci]) R.tags = (R.tags || []).concat([{ pl: arena.sides[0][1 - K.ci], txt: KC_SWITCH[(K.k + j) % KC_SWITCH.length], t0: swE.t, t1: swE.t + 1.3, res: Infinity, good: null, stamp: 'cheer', ping: true }]); } }
    // Eli, Dec 14 (2D): the hitter switched and she saw it as the hitter committed: her late second move, said as the ball is hit
    var ltE = R.tl.acts.filter(function (a) { return a.a === 'attack' && a.s === 1 && a.t > t0 && a.t <= t1; })[0], ltEv = ltE ? tlrEvs(R.r, R.tl)[R.tl.acts.indexOf(ltE)] : null;
    if (ltEv && ltEv.lt && ltEv.lt.i === K.ci && arena.sides[0][K.ci]) R.tags = (R.tags || []).concat([{ pl: arena.sides[0][K.ci], txt: 'Second move › ' + krShotW(ltEv), t0: ltE.t, t1: ltE.t + 1.2, res: Infinity, good: null, stamp: 'late', ping: true }]);
    if (ltEv && ltEv.lt && ltEv.lt.i === K.ci && motion) R.cues.push({ t: ltE.t, fn: function () { arena.hitstop = performance.now() + KR_READ_FX.stop; } });   // Dec 15: a beat to see her set off for it
    R.cues.sort(function (a, b) { return a.t - b.t; });
    var f = krOutcome(K, h, R.r.ev, R.tl, 0), rs = f && f.read === true && f.mine ? kcResT(R.tl, h) : null;
    if (rs == null || !isFinite(rs) || rs <= t0 || rs > t1) return;
    var her = arena.sides[0][K.ci], mate = arena.sides[0][1 - K.ci];
    R.tags = (R.tags || []).concat([{ pl: her, txt: f.called === true ? 'Called it!' : 'Read it!', t0: rs, t1: rs + 1.5, res: Infinity, good: null, row: 0, stamp: 'read' }]);
    if (mate) R.tags.push({ pl: mate, txt: KC_CHEER[(K.k * 3 + j) % KC_CHEER.length], t0: rs + 0.25, t1: rs + 1.6, res: Infinity, good: null, stamp: 'cheer' });
    R.cues.push({ t: rs, fn: function () {
      var nw = performance.now(), b = arena.ball; R.rdAt = nw; arena.cheer = nw;
      if (motion) { arena.hitstop = nw + KR_READ_FX.stop; arena.shake = nw; if (b) arena.pops.push({ x: b.x, d: b.d, z: b.z, t0: nw, big: true }); }
    } });
    R.cues.sort(function (a, b) { return a.t - b.t; });
  }
  /* ---------- Take back (Eli, Dec 11, choice 8D): one Commit a match can be undone ---------- */
  // Once a match, while the step her pick led to is still playing (until her next decision shows, or the point's last
  // stretch ends), Take back puts the rally back to that decision: the key rally starts again from the rally's own start
  // with her earlier picks made again (as a saved match reopens one, krStart's pre), so the same dice give the same rally
  // up to there. This changes the Dec 5 rule "a committed choice can't be taken back" by exactly one pick a match. The
  // count is kept with the match being watched (KR_POOL.tb, saved with a watched career match).
  var KR_UNDO = 1;
  function krUndoLeft() { return play && play.M ? Math.max(0, KR_UNDO - (krPool().tb || 0)) : 0; }
  function krUndoOk() { var U = play && play.krUndo, R = play && play.tlr; return !!(U && R && R.step && !play.done && play.ri === U.k); }
  // two buttons, one shown: beside Skip in the commands, or in the panel's head where the panel stays up during a step and
  // covers the commands (the phone's sheet)
  function krUndoBtn() {
    var b = $('krUndo'), b2 = $('krUndo2'), p = $('krPanel'), ok = krUndoOk(), up = !!(p && !p.hidden && getComputedStyle(p).display !== 'none');
    if (b) b.hidden = !(ok && !up); if (b2) b2.hidden = !(ok && up);
  }
  function krTakeBack() {
    if (!krUndoOk()) return;
    var U = play.krUndo, M = play.M, o = U.old;
    play.krUndo = null; play.tlr = null; play.keyAction = null; play.keyContact = null; play.segs = null; play.wait = 0; arena.hitstop = 0; arena.trail = []; arena.path = []; KRV.hold = null; KRV.fb = null;
    if (o) {   // the point had ended: the match goes back to what it was before this key rally was decided
      M.rallies = o.rallies; M.sets = o.sets; M.res = o.res; M.line = o.line; current.res = o.res; current.sets = o.sets; current.line = o.line;
      play.krLast = o.krLast; play.krCi = o.krCi; play.krHist = o.krHist; play.krFeed = [];
      if (o.acts != null && MRES.acts.length > o.acts) MRES.acts.length = o.acts;
    }
    krPool().tb = (krPool().tb || 0) + 1;
    play.kr = null;
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.jump = 0; pl.air = false; pl.jh = 0; pl.vz = 0; pl.apr = null; pl.pose = 'ready'; }); });
    krStart({ picks: U.picks, hist: U.hist, auto: U.auto });
    var R = play.tlr;   // no second watch of the way there: everyone is put straight back at the decision (a cut, faded in)
    if (R && R.step) { R.t = R.end; if (!R.form && R.tl) { var b = tlrBall(R); if (b) { arena.ball = { x: b.x, d: b.d, z: b.z }; R.last = arena.ball; } } arena.fade = performance.now(); tlrEnd(); }
    sayPlay('Taken back.');
    krBtnUpd(); krUndoBtn();
  }
  // the clip is over: everyone holds the moment of the decision, as the clip's last frame showed it (tlrStep stops a step's
  // clock at its end). A step in the middle of the rally is a freeze frame: a runner keeps her stride and a jumper stays in
  // the air until the next step plays on (Dec 8: they used to keep moving and land while the decision was up)
  function krClipEnd(R) {
    tlrPlace(R, 0);
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.tx = pl.x; pl.td = pl.d; if (!R.mid) { pl.vx = 0; pl.vd = 0; } }); });
    if (!R.mid) arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.jump = 0; pl.air = false; pl.jh = 0; pl.vz = 0; if (pl.pose === 'block' || pl.pose === 'serve' || pl.pose === 'set') pl.pose = 'ready'; }); });
    if (!R.landed && R.last) arena.ball = R.last;
    play.tlr = null; play.keyAction = null; play.segs = null; arena.trailC = null;   // playback picks up the rally where it stood
    var b = $('krSkip'); if (b) { b.hidden = true; b.textContent = 'Skip replay'; }
    $('krPanel').classList.remove('busy');
    play.krUndo = null; krUndoBtn();   // 8D: the step has played, so the pick behind it stands
    if (R.done) R.done();
    if (!R.mid && ST.on) stFit();   // the point's last stretch is over: the court goes back down (stKr)
  }
  // the rally is decided: the rest of the match plays on its own, then playback carries on from the key rally
  function krFinish() {
    var K = play.kr, M = play.M, M2 = K.drv.M, oldR = M.rallies[K.k];
    if (play.krUndo) play.krUndo.old = { rallies: M.rallies, sets: M.sets, res: M.res, line: M.line, krLast: play.krLast, krCi: play.krCi, krHist: play.krHist, acts: mresLive() ? MRES.acts.length : null };   // 8D: what Take back puts back
    while (!M2.res) K.drv.next();
    if (M2.rallies[K.k]) { M2.rallies[K.k].kr = K.n; if (krLily()) { krXpMark(M2.rallies[K.k], krXpSk(K.hist)); K.reads = krReads(K, M2.rallies[K.k]); if (K.reads) M2.rallies[K.k].krr = K.reads; } }
    play.krLast = K.k; play.krCi = K.ci; play.krHist = K.hist;   // K7: her picks, for the replay's tags
    M.rallies = M2.rallies; M.sets = M2.sets; M.res = M2.res; M.line = M2.line;
    current.res = M.res; current.sets = M.sets; current.line = M.line;
    mresKrDone(K);   // a watched career match: the key rally goes on the list of what she did (src/30c)
    var t0 = krLastT(K), r = M.rallies[K.k];
    if (r && oldR && oldR.toShown) r.toShown = true;   // a timeout already shown before the key rally isn't shown again after it
    play.kr = null; krHide(); play.krFeed = [];   // the feed waits for the point to end, so it doesn't tell the replay's ending (review fix)
    if (t0 != null && r && r.tl && r.tl.acts && r.tl.acts.length && tlrOk(r)) {   // her last decision to the end of the point, then the replay
      var fb = krOutcome(K, K.hist[K.hist.length - 1], r.ev, r.tl, -1);
      play.kr = K; krClip(r.tl, r, t0, r.tl.end + FX.tailLast, false, function () {
        play.wait = Math.max(play.wait, fb && fb.txt ? FX.holdLast : 500);
        if (fb && fb.txt) { sayPlay(fb.txt); KRV.hold = { fb: fb, cs: K.cs, until: performance.now() + FX.holdLast }; }
        krPayoff(r, fb && fb.txt ? FX.holdLast : 500);
      }); play.kr = null;
      if (fb && fb.txt) play.krFeed.push('<div class="setline">' + esc(fb.txt) + '</div>');
    }
    // Eli, Dec 10 (6B, 6C): a read that came true on a ball she won herself, in the feed with her partner's word (the replay stamps it)
    if (r) K.hist.forEach(function (h, j) { var f2 = krOutcome(K, h, r.ev, r.tl, 0), mate = M.us[1 - K.ci]; if (f2 && f2.read === true && f2.mine) play.krFeed.push('<div class="setline"><b>' + (f2.called === true ? 'Called it!' : 'Read it!') + '</b>' + (mate ? ' ' + krNm(mate) + ': "' + KC_CHEER[(K.k * 3 + j) % KC_CHEER.length] + '"' : '') + '</div>'); });
    play.krFeed.push('<div class="setline">Key rally' + (K.n ? ': ' + K.n + (K.n > 1 ? ' decisions' : ' decision') : ': it never reached ' + esc((M.us[K.ci].name || 'Bare').split(' ')[0]) + '.' + (current.cm && !krManual() ? ' Take rally kept.' : '')) + '</div>');
    if (!K.n) sayPlay('It never reached ' + (M.us[K.ci].name || 'Bare').split(' ')[0] + '.' + (current.cm && !krManual() ? ' Take rally kept.' : ''));   // Eli, Dec 10 (9A)
    if (!(play.tlr && play.tlr.step)) play.krUndo = null;   // no last stretch to watch: nothing to take back
    krBtnUpd(); updTO(); krUndoBtn();
  }
  // The point's payoff as the last stretch ends (Eli, Dec 12, choice C): a key rally with no replay ends right there, with
  // the whistle, the crowd, the score and Legend's card, while her result line stays up; one that gets its replay has the
  // whistle, the crowd and the score now and keeps its card for after the replay (endRally then skips the whistle). Before,
  // all of it waited for the result line (1.2 s) or the whole replay. Looks and sounds only: the rally is already decided.
  function krPayoff(r, hold) {
    if (!r || !play || play.done || play.ri !== play.krLast || play.M.rallies[play.ri] !== r) return;
    var rep = tlrOk(r) && r.kr > 0 && kcWorth(r) && !(krManual() && !kcBig(r));   // the same test step() makes (src/22-match-playback)
    if (!rep) { endRally(); play.wait = Math.max(play.wait, hold); krBtnUpd(); return; }
    var M = play.M, done = M.sets.filter(function (q, i) { return i < r.set; }).map(function (q) { return q[0] + '-' + q[1]; });
    play.krPaid = play.ri;
    $('score').textContent = r.score[0] + ' - ' + r.score[1];
    $('setsTxt').textContent = 'Set ' + (r.set + 1) + (done.length ? ' · ' + done.join(', ') : '');
    boardUpd(M, play.ri);
    if (r.win === 0) arena.cheer = performance.now();
    if (speed < 8) { setTimeout(function () { sfx('whistle', 0.6); }, 120); arena.crowdPt = { t: performance.now(), side: r.win, big: false }; sfx('cheer', (r.win === 0 ? 0.8 : 0.45) * (SND.crowd || 1)); }
  }
  // XP for playing a key rally (Eli, Dec 8, 5B and 12C): +1 a key rally in her career, split across the skills of the picks she
  // made herself (a Hand back makes none), before the match's XP multiplier. Added after the match with its bonus (src/37).
  var KR_XP = 1;
  // Eli, Dec 10 (5C): a read of hers that came true (the read check) also earns KR_READ_XP, half Defense and half Mental
  // (the two skills her Reading and volleyball IQ come from). Counted on the rally (r.krr), added with the match's bonus (src/37).
  var KR_READ_XP = 1;
  function krReads(K, r) { var n = 0; (K.hist || []).forEach(function (h) { var f = krOutcome(K, h, r.ev, r.tl, 0); if (f && f.read === true) n++; if (f && f.called === true) n++; }); return n; }   // 9B: a called shot that comes counts twice
  function krSkillOf(d) { return d.kind === 'call' ? 'mental' : d.kind === 'receive' ? 'pass' : d.kind === 'serve' ? 'serve' : d.kind === 'set' ? 'set' : d.kind === 'defend' ? (d.info && d.info.role === 'block' ? 'block' : 'def') : 'hit'; }
  function krXpSk(hist) { return (hist || []).map(function (h) { return h.sk; }).filter(function (k) { return SK.indexOf(k) >= 0; }); }
  // the shares are rounded to 0.001 and the last skill takes what's left, so three picks still add up to the full KR_XP (not 0.999)
  function krXpMark(r, sk) { if (!sk || !sk.length) return; var n = {}, x = {}, left = KR_XP; sk.forEach(function (k) { n[k] = (n[k] || 0) + 1; }); var ks = Object.keys(n); ks.forEach(function (k, i) { x[k] = Math.round((i === ks.length - 1 ? left : KR_XP * n[k] / sk.length) * 1000) / 1000; left -= x[k]; }); r.krx = x; }
  function krHandBack() {
    var K = play && play.kr, d; if (!K) return;
    play.krUndo = null;
    while ((d = K.drv.decision()) && K.drv.M.rallies.length === K.k) K.drv.commit(d, {});
    krFinish();
  }
