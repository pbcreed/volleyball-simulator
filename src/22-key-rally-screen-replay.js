  /* ---------- Key rally screen (Key Rallies K3, Simulator doubles) ---------- */
  // "Take rally" plays the next rally as a key rally. The rest of the match is simulated again from there on new dice (as a
  // timeout does), with the career character deciding for herself in that one rally (krMatch). At each of her decisions an
  // overhead court shows the rally frozen at that moment: where everyone is, where they were at her earlier decisions, the
  // ball's path so far, the area she can still reach and where her shots can go. A committed choice can't be taken back.
  // When the rally is over it plays back as usual and the match carries on. Nothing here shows what the AI would do.
  var KRV = { s: 40, trails: false, drag: false, view: 'top' };   // trails: the More switch (K6, choice 4A); view: the phone's court (5A)
  var KR_KIND = { receive: 'Serve receive', serve: 'Serve', set: 'Set', attack: 'Attack', adjust: 'Attack: the block moves', defend: 'Defense' };
  var KR_ZONE = { body: 'Body', deep: 'Deep', short: 'Short', seam: 'Seam', line: 'Line' };
  var KR_SIDE = { line: 'line', angle: 'angle', none: 'no block', cross: 'cross', split: 'split', lineHole: 'line', crossHole: 'cross' };
  var KR_SQ = { perfect: 'perfect', good: 'good', tight: 'tight', off: 'off the net', option: 'on two', over: 'overpass' };
  var KR_TIPS = {
    defend: { line: 'The blocker takes away the line. The defender covers the angle (cross-court).', angle: 'The blocker takes away the angle (cross-court). The defender covers the line.', fake3: 'Show angle, then slide and take the line. The defender covers the angle.', fake4: 'Show line, then take the angle. The defender covers the line.', pull: 'No block: the blocker drops off the net and both defend.' },
    set: { bump: 'A forearm set: safe, a little less accurate.', hand: 'A hand set: cleaner, but refs whistle doubles and lifts, more so with a wet ball.', option: 'Attack the ball on the second contact instead of setting.', fake: 'Show the attack on two, then hand set. A blocker who believes it is late to your partner; the set is a touch less accurate.' },
    shot: { cross: 'A hard swing across the court, to the far corner.', roll: 'A soft topspin shot over the block, deep into the court.' },
    serve: { basic: 'A plain serve: safe, rarely an ace.' },
    seam: 'A ball between you and your partner. Mine: you take it. Yours: she does. No call: whoever is closer goes. A call she misses can mean you both go for it, or neither does.',
    hes: 'Hold your swing a beat to watch the defenders commit. They can\'t read you early and you see the court longer, but the swing is a little weaker and a little riskier.'
  };
  var KR_SETTLE = 300;   // ms after a decision shows before Commit and Hand back take a press
  function krTip(d, id) {
    var T = KR_TIPS, a = ABIL[id] && ABIL[id].d;
    if (d.kind === 'defend') return T.defend[id] || '';
    if (d.kind === 'set') return T.set[id] || '';
    if (d.kind === 'attack' || d.kind === 'adjust') return a || T.shot[id] || '';
    if (d.kind === 'serve') return a || T.serve[id] || '';
    return '';
  }
  function krTake() { return !!(play && !play.replay && current && (!current.cm || krCareer()) && current.fmt === 2 && play.M && play.M.us.length === 2 && play.M.them.length === 2); }
  // Lily's career (Eli, Dec 8: 1D, 2C, 3A, 9A, 11B): Take rally in her own watched matches, 3 a match, unless Options >
  // Key rallies is Off (a setting of this device, like Look: never in the save). A key rally that never came to her
  // (an ace, or an error before her first touch) doesn't use one up. Practice, Idle Tour and Bare's matches don't have it.
  var KR_USES = 3, KR_PREF_KEY = 'eli-kr', KR_PREFS = ['take', 'off'], KR_PREF_L = { take: 'Take rally', off: 'Off' };
  function krPref() { var v = null; try { v = localStorage.getItem(KR_PREF_KEY); } catch (e) {} return KR_PREFS.indexOf(v) >= 0 ? v : KR_PREFS[0]; }
  function krLily() { return !!(current && current.cm && current.xp && current.xp.kind === 'cm'); }
  function krCareer() { return krLily() && !current.auto && krPref() !== 'off'; }
  function krUsed(M) { return M.rallies.filter(function (r) { return r.kr > 0; }).length; }
  function krLeft() { return current && current.cm ? Math.max(0, KR_USES - krUsed(play.M)) : Infinity; }
  // a decided key rally can't be played again or simulated over before it has been seen (commitment)
  function krHeld() { return !!(play && play.krLast != null && play.ri <= play.krLast && !play.segs); }
  function krCan() { var nx = play ? play.ri + (play.segs ? 1 : 0) : 0; return krTake() && !play.done && !play.kr && krLeft() > 0 && nx < play.M.rallies.length && !(play.krLast != null && nx <= play.krLast); }
  function krBtnUpd() {
    var b = $('krBtn'); if (!b) return;
    var req = !!(play && (play.krReq || play.kr));
    b.hidden = !krTake(); b.disabled = !!(play && play.kr) || (!req && !krCan()); b.setAttribute('aria-pressed', String(req));
    var left = krTake() ? krLeft() : Infinity;   // her career: how many are left this match
    b.textContent = left === Infinity ? 'Take rally' : 'Take rally · ' + left;
  }
  // pre (a saved match reopened mid-way through a key rally, src/30c): the picks she had committed are made again, in
  // order, and she carries on from her next decision
  function krStart(pre) {
    var M = play.M, k = play.ri, ci = Math.max(0, M.us.findIndex(function (p) { return p.isEli; })), st = k ? M.rallies[k - 1].state : null, c0 = st && st.flip ? 1 : 0;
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
    var k = h.kind, e, o;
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
        w.push('They hit a ' + krShotW(e) + '.');
        ball = flightOf(1, ['attack']);
        o = find(function (x) { return x.a === 'block' || x.a === 'dig' || x.a === 'kill' || x.a === 'aerr' || x.a === 'net' || x.a === 'whistle'; });
        if (!o) { good = null; }
        else if (o.a === 'block' && me(o)) { w.push(o.cover ? 'You got a touch on it at the net.' : 'You blocked it.'); good = true; }
        else if (o.a === 'block') { w.push(nm(o.s, o.i) + ' blocked it.'); good = true; }
        else if (o.a === 'dig' && me(o)) { w.push('You dug it, ' + KR_Q[o.q] + '.' + (dist('your spot') ? ' It came' + dist('your spot') : '')); good = true; }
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
        ball = flightOf(0, ['attack']);
        o = find(function (x) { return x.a === 'block' || x.a === 'dig' || x.a === 'kill' || x.a === 'aerr' || x.a === 'net' || x.a === 'whistle'; });
        if (!o) w.push(sw + '.');
        else if (o.a === 'kill' && o.tool) { w.push(sw + ': off the block and out. Kill!'); good = true; }
        else if (o.a === 'kill' && o.shankLost) { w.push(sw + ': they shanked the dig. Kill!'); good = true; }
        else if (o.a === 'kill' && beat) { w.push(sw + ': too hot for ' + nm(beat.s, beat.i) + '. Kill!'); good = true; }
        else if (o.a === 'kill') { w.push(sw + ': kill!' + (dist('your aim') ? ' It landed' + dist('your aim') : '')); good = true; }
        else if (o.a === 'block' && !o.cover) { w.push(sw + ': blocked by ' + nm(o.s, o.i) + '.'); good = false; }
        else if (o.a === 'block') { w.push(sw + ': touched by the block.'); good = null; }
        else if (o.a === 'dig') { w.push(sw + ': dug by ' + nm(o.s, o.i) + ', ' + KR_Q[o.q] + '.' + (dist('your aim') ? ' It went' + dist('your aim') : '')); good = null; }
        else if (o.a === 'aerr') { w.push(sw + ': out.'); good = false; }
        else { w.push(sw + ': fault.'); good = false; }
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
    return { n: n, txt: w.join(' '), pick: h.pt, ball: ball, good: good };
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
    var thr = t0 == null ? st + lead - 0.05 : t0 + 0.001;
    while (play.tlr.ci < play.tlr.cues.length && play.tlr.cues[play.tlr.ci].t < thr) play.tlr.ci++;   // what the last clip already played stays done
    if (form || t0 == null) arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.apr = null; pl.ritual = null; pl.jump = 0; pl.pose = 'ready'; }); });
    arena.trail = []; arena.path = []; arena.msg = '';
    if (form) arena.ball = null;
    play.keyAction = play.tlr.action;
    var b = $('krSkip'); if (b) { b.hidden = false; b.textContent = mid ? 'Skip' : 'Skip replay'; }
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
    if (R.done) R.done();
  }
  // the rally is decided: the rest of the match plays on its own, then playback carries on from the key rally
  function krFinish() {
    var K = play.kr, M = play.M, M2 = K.drv.M;
    while (!M2.res) K.drv.next();
    if (M2.rallies[K.k]) { M2.rallies[K.k].kr = K.n; if (krLily()) krXpMark(M2.rallies[K.k], krXpSk(K.hist)); }
    play.krLast = K.k; play.krCi = K.ci; play.krHist = K.hist;   // K7: her picks, for the replay's tags
    M.rallies = M2.rallies; M.sets = M2.sets; M.res = M2.res; M.line = M2.line;
    current.res = M.res; current.sets = M.sets; current.line = M.line;
    mresKrDone(K);   // a watched career match: the key rally goes on the list of what she did (src/30c)
    var t0 = krLastT(K), r = M.rallies[K.k];
    play.kr = null; krHide(); play.krFeed = [];   // the feed waits for the point to end, so it doesn't tell the replay's ending (review fix)
    if (t0 != null && r && r.tl && r.tl.acts && r.tl.acts.length && tlrOk(r)) {   // her last decision to the end of the point, then the replay
      var fb = krOutcome(K, K.hist[K.hist.length - 1], r.ev, r.tl, -1);
      play.kr = K; krClip(r.tl, r, t0, r.tl.end + FX.tailLast, false, function () {
        play.wait = Math.max(play.wait, fb && fb.txt ? FX.holdLast : 500);
        if (fb && fb.txt) { sayPlay(fb.txt); KRV.hold = { fb: fb, cs: K.cs, until: performance.now() + FX.holdLast }; }
      }); play.kr = null;
      if (fb && fb.txt) play.krFeed.push('<div class="setline">' + esc(fb.txt) + '</div>');
    }
    play.krFeed.push('<div class="setline">Key rally' + (K.n ? ': ' + K.n + (K.n > 1 ? ' decisions' : ' decision') : ': nothing came to ' + esc((M.us[K.ci].name || 'Bare').split(' ')[0])) + '</div>');
    krBtnUpd(); updTO();
  }
  // XP for playing a key rally (Eli, Dec 8, 5B and 12C): +1 a key rally in her career, split across the skills of the picks she
  // made herself (a Hand back makes none), before the match's XP multiplier. Added after the match with its bonus (src/37).
  var KR_XP = 1;
  function krSkillOf(d) { return d.kind === 'receive' ? 'pass' : d.kind === 'serve' ? 'serve' : d.kind === 'set' ? 'set' : d.kind === 'defend' ? (d.info && d.info.role === 'block' ? 'block' : 'def') : 'hit'; }
  function krXpSk(hist) { return (hist || []).map(function (h) { return h.sk; }).filter(function (k) { return SK.indexOf(k) >= 0; }); }
  // the shares are rounded to 0.001 and the last skill takes what's left, so three picks still add up to the full KR_XP (not 0.999)
  function krXpMark(r, sk) { if (!sk || !sk.length) return; var n = {}, x = {}, left = KR_XP; sk.forEach(function (k) { n[k] = (n[k] || 0) + 1; }); var ks = Object.keys(n); ks.forEach(function (k, i) { x[k] = Math.round((i === ks.length - 1 ? left : KR_XP * n[k] / sk.length) * 1000) / 1000; left -= x[k]; }); r.krx = x; }
  function krHandBack() {
    var K = play && play.kr, d; if (!K) return;
    while ((d = K.drv.decision()) && K.drv.M.rallies.length === K.k) K.drv.commit(d, {});
    krFinish();
  }
  /* ---------- Key Rallies K3R: the key rally plays back from its recording ---------- */
  // Once a key rally is decided, the match view plays it from the spatial model's timeline (rally.tl): everyone where the
  // model had them, the ball on its recorded flights, a camera that follows the ball, and Key Moments' frame, contact
  // bursts and hit-stops on her own touches. It reads only the recording (plus the rally's own effect dice, like every
  // rally), so it can't change a result. Skip jumps to the end of the rally.
  // Metres to the arena: court lines x 22..298 (16 m), d 0.06..0.94 (8 m); a 24-unit player is about 1.85 m tall.
  var TLR = { px: 276 / 16, d: 0.88 / 8, z: 13, lead: 0.8, toss: 0.6, tail: 1.1, zoom: 0.16, cam: 160, walk: 55, walkMax: 2.2, gap: 0.7 };   // a faster walk-on makes the eased walk peak over 8.5 m/s (tests/key-rally-motion.js), so steps speed up by their playback pace instead (KR_PACE)
  var TLR_SND = { serve: 'serve', pass: 'bump', dig: 'dig', block: 'block' }, TLR_SAY = { serve: 'serve', pass: 'pass', set: 'set', attack: 'attack', dig: 'dig', beat: 'off the arms', block: 'block touch', joust: 'joust at the net' };
  function tlrOk(r) { return !!(r && r.kr && r.tl && r.tl.v === 1 && r.tl.acts && r.tl.acts.length && play && !play.replay && arena && arena.fmt === 2 && arena.sides[0].length === 2 && arena.sides[1].length === 2); }
  function tlrPt(tl, p) { var s0 = spS(tl.cs[0]); return { x: NETX - s0 * p.x * TLR.px, d: 0.5 + s0 * p.y * TLR.d, z: Math.max(0, (p.z || 0) * TLR.z) }; }
  // where the screen draws everyone at time t (metres, global frame): the recording, except that two teammates the model
  // has closer than TLR.gap are drawn that far apart, so two figures never merge into one (Dec 8: about one team-rally in
  // twelve had teammates within 0.4 m, crossing paths or both standing on one spot). Drawing only: the model, the decisions
  // and the results never see it.
  function tlrSpots(tl, t) {
    var raw = function (tt) { return [0, 1].map(function (s) { return [0, 1].map(function (i) { var p = spPosAt(tl, s, i, tt); return { x: p.x, y: p.y }; }); }); };
    return tlrSep(raw, t, tl.acts[0].t - TLR.toss - 3, tl.end, tl);
  }
  // parts teammates who are closer than TLR.gap at time t; fn(t) gives everyone's spot (metres) at any time in [t0, t1].
  // They part along one direction for the whole time they are close (between the ways they stood when they came together
  // and when they parted), so the side each passes on stays the same all the way through (no swapping sides in one frame),
  // and the parting starts and ends at nothing. Nobody is moved near her own contact (tl's acts), so every touch is drawn exactly where the model played it.
  function tlrSep(fn, t, t0, t1, tl) {
    var o = fn(t), G2 = 2 * TLR.gap, D = function (P, s) { return Math.sqrt(Math.pow(P[s][1].x - P[s][0].x, 2) + Math.pow(P[s][1].y - P[s][0].y, 2)); };
    for (var s = 0; s < 2; s++) {
      if (D(o, s) >= G2) continue;
      var w = [0, 1].map(function (i) { var m = 1; if (tl) tl.acts.forEach(function (q) { if (q.s === s && q.i === i) m = Math.min(m, clamp((Math.abs(q.t - t) - 0.15) / 0.3, 0, 1)); }); return m; });
      if (w[0] + w[1] < 1e-6) continue;
      // the moments they come within twice the gap and leave it again (or the clip's ends)
      var ends = [-1, 1].map(function (dir) {
        var tt = t, lim = dir < 0 ? t0 : t1;
        for (var n = 0; n < 60; n++) {
          var t2 = dir < 0 ? Math.max(lim, tt - 0.05) : Math.min(lim, tt + 0.05);
          if (D(fn(t2), s) >= G2) { var lo = tt, hi = t2; for (var b = 0; b < 6; b++) { var mid = (lo + hi) / 2; if (D(fn(mid), s) >= G2) hi = mid; else lo = mid; } return fn(hi); }   // the moment itself, not the nearest sample
          tt = t2; if (t2 === lim) break;
        }
        return fn(tt);
      });
      var r = function (P) { var x = P[s][1].x - P[s][0].x, y = P[s][1].y - P[s][0].y, l = Math.sqrt(x * x + y * y) || 1; return { x: x, y: y, ux: x / l, uy: y / l }; };
      var rs = r(ends[0]), re = r(ends[1]), rn = r(o), nx = rs.ux + re.ux, ny = rs.uy + re.uy, nl = Math.sqrt(nx * nx + ny * ny);
      if (nl < 1e-3) { nx = -rs.uy; ny = rs.ux; nl = 1; }   // a head-on swap: part them sideways
      nx /= nl; ny /= nl;
      // push b along n (a the other way) until they are f(d) apart: d itself from twice the gap out, easing to the gap when
      // the model has them on one spot (f = gap + d * d / (4 gap) meets d smoothly, so nobody lurches); nothing when they
      // come together or part, as n points from a to b at both of those moments
      var rd = rn.x * nx + rn.y * ny, rr2 = rn.x * rn.x + rn.y * rn.y, f = TLR.gap + rr2 / (2 * G2), lam = -rd + Math.sqrt(Math.max(0, rd * rd - rr2 + f * f));
      if (!(lam > 0)) continue;
      var k0 = lam * w[0] / (w[0] + w[1]), k1 = lam * w[1] / (w[0] + w[1]);
      o[s][0].x -= nx * k0; o[s][0].y -= ny * k0; o[s][1].x += nx * k1; o[s][1].y += ny * k1;
    }
    return o;
  }
  // each timeline act's event in rally.ev (the n-th act of a kind is the n-th event of that kind); block jumps have none
  function tlrEvs(r, tl) {
    var used = {};
    return tl.acts.map(function (a) {
      if (a.a === 'block jump') return null;
      var k = 0, n = used[a.a] || 0; for (var j = 0; j < r.ev.length; j++) if (r.ev[j].a === a.a && k++ === n) { used[a.a] = n + 1; return r.ev[j]; }
      return null;
    });
  }
  // the cues that animate the recording: run-ups, jumps and contacts, each at its recorded time (seconds)
  function tlrCues(r, tl) {
    var q = [], A = arena.sides, me = play.krCi || 0, EV = tlrEvs(r, tl);
    // Legend in the replay (Eli, Dec 7): the hit that ends the point and great digs are hero shots. Dec 8 (3B): by the same
    // rules as normal play, only a hard-driven kill, a big serve's ace, a roof block or a hard-driven dig gets the full moment
    // (tier 2: bullet time, punch-in); a roll, cut, poke or soft kill, a float ace, a lighter block or a soft great dig only its word
    var atkOf = function (j) { for (var m = j - 1; m >= 0; m--) if (r.ev[m].a === 'attack') return r.ev[m]; return null; };
    var stuffOf = function (a, j) { var ae = atkOf(j), bp = A[a.s] && A[a.s][a.i], ap = ae && A[ae.s] && A[ae.s][ae.i]; return bp && ap ? stuffTier(bp, ae, ap) : 1; };
    var lgOf = function (a, e) {
      if (!e) return null; var j = r.ev.indexOf(e), nx = r.ev[j + 1];
      if (a.a === 'serve' && nx && nx.a === 'ace' && !nx.let) { var bgS = e.type === 'topspin' || e.type === 'jumpfloat'; return { k: 'ace', big: bgS, tier: bgS ? 2 : 1 }; }
      if (a.a === 'attack' && nx && nx.a === 'kill' && !nx.tool && !nx.tch) { var hd = swKind(e) === 'hard', bt = tl.acts.some(function (q) { return q.a === 'beat'; }); return { k: 'kill', big: hd, tier: hd ? 2 : 1, fooled: !bt && /^(roll|cut|highline)$/.test(e.dir || '') ? nx : null }; }   // she got to it (beat): not fooled
      if (a.a === 'block' && !e.cover && j === r.ev.length - 1) { var stT = stuffOf(a, j); return stT >= 2 ? { k: 'stuff', big: stT === 3, tier: stT === 3 ? 2 : 1 } : null; }
      if ((a.a === 'dig' || a.a === 'pass') && e.great) return { k: e.pancake ? 'pancake' : 'dig', big: !!e.hard, tier: e.hard ? 2 : 1 };
      return null;
    };
    var cue = function (t, fn) { q.push({ t: t, fn: fn }); };
    tl.acts.forEach(function (a, ai) {
      var pl = A[a.s] && A[a.s][a.i]; if (!pl) return;
      var e = EV[ai], mine = a.s === 0 && a.i === me, lg = lgOf(a, e);
      if (lg && lg.tier === 2) { var LT = { t: a.t, lg: lg }; q.push({ t: a.t, hero: LT, fn: function () {} }); }   // bullet time builds only toward a full hero shot
      if (lg && lg.fooled) {   // the defender the shot beat: a red ?! as it lands
        var lf = null; tl.fl.forEach(function (f) { if (!lf && f.t0 >= a.t - 1e-6) lf = f; });
        var dv = A[1 - a.s] && A[1 - a.s][lg.fooled.ti != null ? lg.fooled.ti : 0];
        if (lf && dv) cue(lf.t0 + lf.T * 0.8, function () { legendHuh(dv); });
      }
      var touch = function (snd, amt, bs) { return function () {
        if (snd) sfx(snd, amt);
        if (a.a !== 'block jump') sayPlay(pName(pl) + ' · ' + krSay(a, e));
        play.tlr.bs = bs || 'normal'; arena.trail = []; play.tlr.lastDot = -1;   // Dec 8 (3C): a streak only behind a hard-driven ball, dots behind the rest, as in normal play
        if (a.a === 'attack') play.tlr.atk = { pl: pl, e: e, bs: bs || 'normal' };
        if (!play.tlr.step) tlrTouchFx(a, e, pl);   // Dec 8 (3A): the same contact effects as normal play
        if (lg && !play.tlr.step) { legendHit({ lg: lg }); return; }   // the replay's hero shot (Legend)
        if (mine && a.a !== 'block jump' && !play.tlr.step) showKeyContact([krSay(a, e).replace(/^./, function (c) { return c.toUpperCase(); }), 'live']);   // steps play straight through (Eli, Dec 7)
      }; };
      if (a.a === 'serve') {
        var ty = (e && e.type) || 'float', sj = { float: 4, jumpfloat: 10, topspin: 14 }[ty] || 0, dr = { topspin: 420, jumpfloat: 300, float: 250 }[ty];
        cue(a.t - TLR.toss, function () { pl.pose = 'ready'; });
        if (dr) cue(a.t - dr / 1000, function () { pl.drawT = arena.clock; pl.big = ty === 'topspin'; });
        if (sj) cue(a.t - lead(sj) / 1000, function () { pl.jump = sj; pl.pose = 'serve'; });
        cue(a.t, function () { pl.swingT = arena.clock; pl.swK = SWK_SERVE[ty] || 'none'; if (!sj) pl.pose = 'ready'; touch('serve', 1, ({ basic: 'lob', sky: 'lob', topspin: 'hard' })[ty] || 'float')(); });
        cue(a.t + 0.5, function () { if (pl.pose === 'serve') pl.pose = 'ready'; });   // landed: she runs in as herself, not in the serve pose (Dec 8)
      } else if (a.a === 'pass' || a.a === 'dig' || a.a === 'beat') {
        cue(tlrPrep(tl, a, 0.4), function () { pl.bumpPrepT = arena.clock; });
        cue(a.t, function () { pl.bumpT = arena.clock; touch(a.a === 'beat' || e && e.a === 'dig' && !e.free ? 'dig' : 'bump')(); });
      } else if (a.a === 'set') {
        var hand = !!(e && e.hand);
        cue(tlrPrep(tl, a, 0.45), function () { if (hand) pl.setPrepT = arena.clock; else pl.bumpPrepT = arena.clock; });
        cue(a.t, function () { pl.pose = 'set'; if (hand) pl.setT = arena.clock; else pl.bumpT = arena.clock; touch(hand ? 'set' : 'bump')(); });
        cue(a.t + 0.3, function () { if (pl.pose === 'set') pl.pose = 'ready'; });   // the ball is gone: she moves off to cover with her hands down (Dec 8)
      } else if (a.a === 'attack') {
        var kd = swKind(e), free = kd === 'free', J = free ? 0 : jumpOf(pl), big = kd === 'hard' && (powOf(pl) >= 0.62 || abM(pl.p, 'heavy') > 0);
        if (J) {
          cue(a.t - (lead(J) + 190) / 1000, function () { pl.loadT = arena.clock; pl.loadDur = 180; pl.swK = kd; pl.big = big; });
          cue(a.t - (lead(J) + 10) / 1000, function () { pl.jump = J; pl.atkJ = J; pl.atkT = arena.clock; if (arena.fmt !== 6) { emitSand(pl.x, pl.d, big ? 10 : 6, big ? 1 : 0.75, pl.side === 0 ? -1 : 1); pressSand(pl.x, pl.d, 'skid', fxR()); } });
        }
        cue(a.t, function () { pl.swingT = arena.clock; if (free) pl.bumpT = arena.clock; touch(free ? 'bump' : kd === 'hard' ? 'spike' : 'shot', kd === 'hard' ? 0.6 + 0.7 * powOf(pl) : 1, kcAtkBs(kd))(); });
      } else if (a.a === 'block jump') {
        cue(a.t, function () { pl.jump = 14; pl.pose = 'block'; });
        cue(a.t + 0.75, function () { if (pl.pose === 'block') pl.pose = 'ready'; });
      } else if (a.a === 'joust') {
        cue(a.t - lead(15) / 1000, function () { pl.jump = 15; pl.pose = 'block'; });
        cue(a.t, touch('block'));
        cue(a.t + 0.6, function () { pl.pose = 'ready'; });
      } else cue(a.t, touch(TLR_SND[a.a] || 'bump'));
    });
    tl.fl.forEach(function (f, j) {   // a tool: the ball meets the blocker's hands (no event of its own), then flies out
      if (f.k !== 'tool' || !tl.fl[j + 1] || tl.fl[j + 1].k !== 'tool') return;
      var bj = tl.acts.filter(function (a) { return a.a === 'block jump' && a.t <= f.t0 + f.T + 1e-6; }).pop(), bp = bj && A[bj.s] && A[bj.s][bj.i];
      cue(f.t0 + f.T, function () { sfx('block', 0.7); if (bp) sayPlay(pName(bp) + ' · off the hands'); play.tlr.bs = 'normal'; arena.trail = []; });
    });
    return q.sort(function (x, y) { return x.t - y.t; });
  }
  // the replay's contact effects (Eli, Dec 8, 3A), by normal playback's own rules and helpers (src/21): a topspin serve's pop, a
  // dig's burst, a block's stuff. Looks only, on the replay's cosmetic dice
  function tlrTouchFx(a, e, pl) {
    if (!e || !arena.ball) return;
    if (a.a === 'serve' && e.type === 'topspin') { var nw = performance.now(); arena.pops.push({ x: arena.ball.x, d: arena.ball.d, z: arena.ball.z, t0: nw, big: powOf(pl) > 0.6 }); arena.hitstop = nw + FX.stopServe; }
    else if (a.a === 'dig' && e.a === 'dig' && !e.touch && !e.free) digFx(pl, e);
    else if (a.a === 'block' && e.a === 'block' && !e.cover) { var R = play.tlr, at = R && R.atk; stuffFx(at ? stuffTier(pl, at.e, at.pl) : 1); }
  }
  // when a passer or setter shows her platform or hands before a contact: `early` seconds before it, but not while she is
  // still running to the ball (Dec 8: the pose slid across the sand); at the latest 0.1 s before the touch
  function tlrPrep(tl, a, early) {
    var arr = a.t - early; tl.segs[a.s][a.i].forEach(function (g) { if (g.t0 < a.t - 1e-6 && g.t1 > arr && Math.abs(g.x1 - g.x0) + Math.abs(g.y1 - g.y0) > 0.05) arr = Math.min(g.t1, a.t); });
    return Math.min(arr, a.t - 0.1);
  }
  function tlrStart(r) {
    var tl = r.tl, a0 = tl.acts[0].t;
    KRV.hold = null; krOverOff();
    var lead = 0.05, t0 = a0 - TLR.toss - lead;   // S4a (Eli, Dec 7): everyone starts on their spot and the replay opens on the toss
    arena.sides.forEach(function (sd, s) { sd.forEach(function (pl, i) { var q = tlrPt(tl, spPosAt(tl, s, i, a0 - TLR.toss)); pl.x = pl.tx = q.x; pl.d = pl.td = q.d; pl.vx = pl.vd = 0; }); });
    arena.fade = performance.now();   // a cut, not a teleport: the replay fades in on everyone's starting spot (Dec 8)
    fxRnd = srng(hashN('krfx:' + r.set + ':' + (r.spotScore || r.score || []).join('-')));
    play.segs = []; play.si = 0; play.seg = null; play.from = play.to = null;
    var motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    play.tlr = { r: r, tl: tl, t: t0, t0: t0, a0: a0, lead: lead, end: tl.end + FX.tailReplay, motion: motion, bs: 'normal', landed: false, ci: 0, cam: null,
      from: arena.sides.map(function (sd) { return sd.map(function (pl) { return { x: pl.x, d: pl.d, ox: 0, od: 0 }; }); }), action: { text: 'Replay', motion: motion } };
    play.tlr.cues = tlrCues(r, tl); play.tlr.lg = true;   // Legend in every key rally replay, whatever the Hype setting (Eli, Dec 7)
    play.tlr.heroes = play.tlr.cues.filter(function (c) { return c.hero; }).map(function (c) { return c.hero; });
    kcPlan(play.tlr);   // K7: slow motion, pick tags, the turning point and the line call
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.apr = null; pl.ritual = null; pl.jump = 0; pl.pose = 'ready'; }); });
    arena.trail = []; arena.path = []; arena.msg = '';
    play.keyAction = play.tlr.action;
    var b = $('krSkip'); if (b) b.hidden = false;
    sayPlay('Key rally · replay');
  }
  function tlrBall(R) {
    var tl = R.tl, a = tl.acts[0], b = R.t >= R.a0 ? spBallAt(tl, R.t) : null;
    if (b) return tlrPt(tl, b);
    if (R.t < R.a0) {   // in the server's hand while she walks to her spot, then the toss up to the contact
      var sv = arena.sides[a.s][a.i], c = tlrPt(tl, a), hx = sv.x + (a.s === 0 ? 3 : -3), u = clamp((R.t - (R.a0 - TLR.toss)) / TLR.toss, 0, 1);
      return { x: hx + (c.x - hx) * u, d: sv.d + (c.d - sv.d) * u, z: 13 + (c.z - 13) * Math.sin(u * Math.PI / 2) };
    }
    return R.last;   // after the last flight: where it came down
  }
  function tlrStep(dt) {
    var R = play.tlr, tl = R.tl;
    R.t += dt / 1000;
    if (R.step) R.t = Math.min(R.t, R.end);   // a step's last frame is exactly the moment of the decision
    tlrPlace(R, dt);
    if (R.form) { if (R.t >= R.end) tlrEnd(); return; }
    var b = tlrBall(R);
    if (b) {
      arena.ball = { x: b.x, d: b.d, z: b.z }; R.last = arena.ball; arena.bs = R.bs;
      if (R.bs === 'hard') { arena.trail.push({ x: b.x, d: b.d, z: b.z }); if (arena.trail.length > 10) arena.trail.shift(); } else if (arena.trail.length) arena.trail.shift();
      if (R.bs !== 'hard' && R.bs !== 'normal' && R.t - (R.lastDot || 0) >= 0.03) { R.lastDot = R.t; arena.path.push({ x: b.x, d: b.d, z: b.z, t0: performance.now(), bs: R.bs }); }   // as normal play: dots behind a placed, floated or lobbed ball
      var k = 1 - Math.exp(-dt / (R.step ? TLR.cam : FX.camEase)), cg = R.step ? b : kcLead(R, b);   // K7 (2C): the replay's camera leans toward the next touch
      if (!R.cam) R.cam = { x: cg.x, d: cg.d, z: cg.z }; else { R.cam.x += (cg.x - R.cam.x) * k; R.cam.d += (cg.d - R.cam.d) * k; R.cam.z += (cg.z - R.cam.z) * k; }
    }
    while (R.ci < R.cues.length && R.cues[R.ci].t <= R.t) R.cues[R.ci++].fn();
    var lf = tl.fl[tl.fl.length - 1];
    if (!R.landed && lf && R.t >= lf.t0 + lf.T && b) {
      R.landed = true;
      if (b.z < 3) {   // the ball comes down: normal play's landing (src/21 landFx), with the shake and the boom of a hard-driven kill
        var lastE = R.r.ev[R.r.ev.length - 1] || {}, at = R.atk, hardK = !!(at && at.bs === 'hard' && !R.step && (lastE.a === 'kill' || lastE.a === 'aerr') && !lastE.ant && !lastE.tch);
        var bigK = hardK && lastE.a === 'kill' && !lastE.tool && !lastE.close && !at.e.soft && (powOf(at.pl) >= 0.62 || abM(at.pl.p, 'heavy') > 0);
        arena.ball = { x: b.x, d: b.d, z: Math.min(b.z, 1.9) }; landFx({ dust: true, bs: R.bs, impact: hardK, boom: bigK, boomA: at ? 0.8 + 0.5 * powOf(at.pl) : 1 });
      }
      if (R.r.win === 0) arena.cheer = performance.now();
      if (R.bs === 'hard' && b.z < 3) R.bnc = kcBounce(lf);   // a hard swing's ball bounces off the sand (Eli, Dec 7)
    }
    if (R.bnc) { var bq = kcBounceAt(R.bnc, R.t - (lf.t0 + lf.T)); if (bq) { var bp = tlrPt(tl, bq); arena.ball = { x: bp.x, d: bp.d, z: bp.z }; R.last = arena.ball; } }
    if (!play.keyAction) play.keyAction = R.action;
    if (R.t >= R.end) tlrEnd();
  }
  // everyone during the replay: the recorded spot, eased in from where they stood (placed after the clock moves, so
  // players and ball always show the same moment). Where they stood is an offset from the recording that fades out
  // (Dec 8: a straight blend toward a moving spot left them standing, then sprinting at up to 12 m/s to catch up)
  function tlrPlace(R, dt) {
    var tl = R.tl, dts = dt / 1000, at = function (t) {   // everyone's spot (metres) at clip time t: the recording plus the fading offset
      var u = clamp((t - R.t0) / R.lead, 0, 1), e = u * u * (3 - 2 * u);
      return [0, 1].map(function (s) { return [0, 1].map(function (i) {
        var q = R.form ? tlrPt({ cs: R.cs }, R.form[s][i]) : tlrPt(tl, spPosAt(tl, s, i, Math.max(t, R.a0 - TLR.toss))), f = R.from[s][i];
        return { x: (q.x + f.ox * (1 - e)) / TLR.px, y: (q.d + f.od * (1 - e)) / TLR.d };
      }); });
    };
    // teammates parted (tlrSpots' rule) on the eased spots, so a walk-on or the fading offset can't cross them either; once
    // the offset is gone this is exactly tlrSpots
    var G = tlrSep(at, R.t, R.t0, R.end, tl), A = at(R.t), ramp = clamp((R.t - R.t0) / Math.min(R.lead, 0.4), 0, 1);   // arena units / scale, so the gap is in metres here too
    ramp = ramp * ramp * (3 - 2 * ramp);   // the parting eases in, so nobody jumps on the clip's first frame
    arena.sides.forEach(function (sd, s) { sd.forEach(function (pl, i) {
      var x = (A[s][i].x + (G[s][i].x - A[s][i].x) * ramp) * TLR.px, d = (A[s][i].y + (G[s][i].y - A[s][i].y) * ramp) * TLR.d, ox = pl.x, od = pl.d;
      pl.x = pl.tx = x; pl.d = pl.td = d;
      if (dts > 0) { pl.vx = (x - ox) / dts; pl.vd = (d - od) / dts; }
      pl.stride = (pl.stride || 0) + Math.sqrt(Math.pow(x - ox, 2) + Math.pow((d - od) * 138, 2));
    }); });
  }

  // a player's own frame during the replay: jumps and landings as usual, and footprints; the replay places them
  function tlrActor(pl, dt, n, h) {
    for (var k = 0; k < n; k++) if (pl.air) { pl.jh += pl.vz * h; pl.vz -= GRAV * h; if (pl.jh <= 0) { pl.jh = 0; pl.vz = 0; pl.air = false; pl.jump = 0; pl.landT = arena.clock; } }
    sandFx(pl, dt);
  }
  function tlrEnd() {
    var R = play.tlr; if (!R) return;
    if (R.step) return krClipEnd(R);
    // everyone stays where the last frame showed them (Dec 8: snapping to the rally's end pulled a server still running in back 3 m)
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) {
      pl.tx = pl.x; pl.td = pl.d; pl.vx = 0; pl.vd = 0; pl.jump = 0; pl.air = false; pl.jh = 0; pl.vz = 0; if (pl.pose === 'block' || pl.pose === 'serve' || pl.pose === 'set') pl.pose = 'ready';
    }); });
    if (!R.landed && R.last) arena.ball = R.last;
    play.tlr = null; play.keyAction = null; arena.trailC = null;
    var b = $('krSkip'); if (b) b.hidden = true;
    endRally();
  }
  function tlrSkip() { if (play && play.tlr) { play.keyContact = null; arena.hitstop = 0; tlrEnd(); } }
  function krHide() {
    KRV.hold = null; krOverOff();
    var b = $('krPanel'); KRV.drag = false; if (!b || b.hidden) return;
    if (b.contains(document.activeElement)) $('pauseBtn').focus({ preventScroll: true });
    b.hidden = true; if (ST.on) stFit();
  }
  function krShow(d) {
    var K = play.kr, pt = K.drv.point(), sc = pt.spotScore || [0, 0], we = d.ev.length ? d.ev[0].s === 0 : d.kind === 'serve';
    K.d = d; K.n++; K.at = performance.now(); K.pv = null; K.wr = -1;
    KRV.blk = null;
    K.sel = { tech: d.options.length === 1 ? d.options[0].id : null, aim: null, spot: null, ri: null, zone: null, weak: false, seam: null, hes: false };
    if (d.kind === 'adjust') { K.sel.tech = d.info.dir; if (K.lastTech === d.info.dir && K.lastAim) K.sel.aim = K.lastAim; }
    $('krTitle').textContent = KR_KIND[d.kind] + ' · ' + ((d.player && d.player.name) || 'Bare').split(' ')[0];
    var fbl = $('krLast'); if (fbl) { fbl.textContent = KRV.fb && KRV.fb.txt ? KRV.fb.txt : ''; fbl.hidden = !(KRV.fb && KRV.fb.txt); }
    var big = pt.mp ? 'match point' : pt.sp >= 0 ? 'set point' : '';
    $('krCtx').textContent = ST.on ? big : 'Set ' + (pt.set + 1) + ' · ' + sc[0] + '-' + sc[1] + ' · ' + (we ? 'we serve' : 'they serve') + (big ? ' · ' + big : '');   // Stadium's scoreboard already shows the score and the serve (Dec 8)
    var wasHidden = $('krPanel').hidden; $('krPanel').hidden = false;
    if (ST.on && ST.dr) stDrawer(ST.dr); else if (ST.on && wasHidden) stFit();
    if (!ST.on && wasHidden) (LAY() === 'desk' ? $('krPanel') : $('court')).scrollIntoView({ block: LAY() === 'desk' ? 'nearest' : 'start', behavior: krScrollB() });   // phone: the match view first, the panel under it (review fix)
    KRV.barH = -1; krRender(); krSettle(K);   // a new decision fits the court to its own bar once
    var f = $('krPanel').querySelector('[data-krt]') || $('krCommit');
    if ($('menu').hidden) f.focus({ preventScroll: true });
  }
  function krScrollB() { return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'; }
  // a press in the first moment of a decision is a double click's second half: Commit shows it is off until then (review fix)
  function krSettle(K) {
    var n = K.n; $('krCommit').disabled = true; $('krBack').disabled = true;
    setTimeout(function () { if (play && play.kr === K && K.n === n && K.d) { $('krCommit').disabled = !krReady(); $('krBack').disabled = false; } }, KR_SETTLE);
  }
  function krChip(h, th, t) { return '<span class="kc"' + (th ? tipA(th, t) : '') + '>' + h + '</span>'; }
  function krNm(p) { var n = (p && p.name) || 'Bare'; return esc(/^Opp\b/.test(n) ? n : n.split(' ')[0]); }
  // what she perceives: facts she can see, and her read of the other side (blurred, drawn once)
  function krReadHtml(d) {
    var f = d.info || {}, s = d.see, o = [];
    var rd = s && s.sigma != null ? krChip('Read: ' + (s.sigma <= 0.35 ? 'clear' : s.sigma <= 0.6 ? 'fair' : 'foggy'), 'Your read', 'How clearly she reads the other side: sharper with better Reading, blurrier against disguise. Her read, not the real numbers.') : '';
    // her read's shares and passing numbers are What if's to show (Eli, Dec 8 playtest: More showed them for free)
    if (d.kind === 'receive') o.push(krChip('Server: <b>' + krNm(d.opponent) + '</b>'), rd);
    else if (d.kind === 'serve') { o.push(rd); if (s) s.recv.forEach(function (r, i) { if (r.weak.length || r.side !== 'none') o.push(krChip('<b>' + krNm(play.M.them[i]) + '</b>' + (r.weak.length ? ' struggles with ' + r.weak.map(function (t) { return esc(SVL[t] || t); }).join(', ') : '') + (r.side !== 'none' ? (r.weak.length ? ',' : '') + ' weak side ' + esc(r.side) : ''))); }); }
    else if (d.kind === 'set') { o.push(krChip('Pass: ' + (['poor', 'good', 'perfect'][f.q] || 'good'))); if (f.tight) o.push(krChip('tight to the net')); if (f.wet) o.push(krChip('wet ball')); }
    else if (d.kind === 'attack') o.push(krChip('Set: ' + (KR_SQ[f.sq] || f.sq)), rd);
    else if (d.kind === 'adjust') o.push(krChip('You see: block ' + (KR_SIDE[f.block] || f.block) + ', defender ' + (KR_SIDE[f.def] || f.def)));
    else if (d.kind === 'defend') { o.push(krChip(f.role === 'block' ? 'You block' : 'You defend')); if (f.role === 'defend') o.push(krChip('Call: ' + esc(String(CALLL[f.call] || f.call).replace(/^\d · /, '')))); o.push(rd); }
    return o.filter(Boolean).join('');
  }
  function krLab(d, id) { var o = d.options.filter(function (x) { return x.id === id; })[0]; return o ? o.label : id; }
  // where her marker stands when she hasn't moved it: the team's system spot on receive and for a blocker's call; as a
  // defender, where she stands now (Eli, Dec 8, 6A: no textbook start, and she stays there unless moved; krStays)
  function krStays(d) { return d.kind === 'defend' && (d.info || {}).role === 'defend' && !!d.area; }
  function krBase(d) {
    var K = play.kr, f = d.info || {};
    if (d.kind === 'receive') return f.base;
    if (d.kind === 'defend' && f.role === 'block' && K.sel.tech && f.bases && f.bases[K.sel.tech]) return f.bases[K.sel.tech];
    var p = krPos(d, d.now ? d.now.t : 0)[0][K.ci];
    return spLoc(K.cs[0], p);
  }
  // K6 (choice 4C): short names on the technique bar; the full name stays in the tooltip
  var KR_SHORT = { fake3: 'Fake › line', fake4: 'Fake › angle' };
  // K6 (choice 4D): the rally so far as a track of touches, hers in bold, and the decision in front of her lit
  var KR_TK = { serve: 'Serve', pass: 'Pass', shank: 'Shank', set: 'Set', attack: 'Attack', dig: 'Dig', block: 'Block', over: 'Over', joust: 'Joust' };
  function krTrackHtml(d) {
    var K = play.kr, M = play.M, it = [];
    d.ev.forEach(function (e) {
      if (!KR_TK[e.a]) return;
      var her = e.s === 0 && e.i === K.ci, who = (e.s === 0 ? M.us : M.them)[e.i], tk = e.a === 'attack' && e.dir ? krSay(e, e).replace(/^./, function (c) { return c.toUpperCase(); }) : KR_TK[e.a];
      it.push('<span class="krTk ' + (e.s === 0 ? 'us' : 'them') + (her ? ' her' : '') + '" aria-label="' + esc(tk + ': ' + krNm(who) + (e.s === 0 ? ' (your team)' : ' (them)')) + '">' + tk + '</span>');   // colour says whose touch; no tip (Eli, Dec 8: 5A)
    });
    var more = it.length > 6 ? '<span class="krTk">…</span>' : '';
    return more + it.slice(-6).join('') + '<span class="krTk now" aria-current="step">' + esc(KR_KIND[d.kind]) + '</span>';
  }
  function krReady() { var K = play.kr, d = K.d, s = K.sel; return !!d && !(d.options.length > 1 && !s.tech) && !(d.kind === 'serve' && s.zone && s.ri == null); }
  function krSum() {
    var K = play.kr, d = K.d, s = K.sel, o = [];
    if (s.tech && d.options.length > 1) o.push(esc(String(krLab(d, s.tech)).replace(/^\d · /, '')));
    if (d.kind === 'serve') o.push(s.zone ? (s.ri != null ? krNm(play.M.them[s.ri]) : 'who?') + ' · ' + KR_ZONE[s.zone] + (s.weak ? ', weak side' : '') : 'her own aim');
    else if (d.aims && s.tech) o.push(s.aim ? 'aim: yours' : 'aim: her usual');
    if (d.area) { var b = krBase(d); o.push(s.spot ? 'spot: move ' + Math.sqrt(Math.pow(s.spot.u - b.u, 2) + Math.pow(s.spot.v - b.v, 2)).toFixed(1) + ' m' : 'spot: stay'); }
    if (s.seam) o.push('seam ' + s.seam);
    if (s.hes) o.push('hesitate');
    // what the picks do, under the line, instead of tooltips on the buttons (Eli, Dec 8: 5C); mastery with More, like the pips
    var why = [], op = s.tech && d.options.length > 1 ? d.options.filter(function (x) { return x.id === s.tech; })[0] : null;
    if (op) { if (krTip(d, op.id)) why.push(krTip(d, op.id)); if (KRV.trails) why.push('Mastery ' + Math.round(clamp(op.m || 0, 0, 1) * 100) + '%.'); }
    if (s.seam) why.push(KR_TIPS.seam);
    if (s.hes) why.push(KR_TIPS.hes);
    return o.join(' · ') + (why.length ? '<span class="krWhy">' + esc(why.join(' ')) + '</span>' : '');
  }
  function krRender() {
    var K = play.kr, d = K.d, s = K.sel, h = '';
    $('krRead').innerHTML = krReadHtml(d);
    $('krOpts').hidden = d.options.length < 2;
    $('krOpts').innerHTML = d.options.map(function (o, j) {
      var m = clamp(o.m || 0, 0, 1), pip = m >= 0.95 ? '●●●' : m >= 0.75 ? '●●○' : '●○○';
      return '<button type="button" class="btn ghost" data-krt="' + esc(o.id) + '" aria-pressed="' + (s.tech === o.id) + '">' + (j < 9 ? '<b class="kn" aria-hidden="true">' + (j + 1) + '</b>' : '') + esc(KR_SHORT[o.id] || String(o.label).replace(/^\d · /, '')) + '<i aria-hidden="true">' + pip + '</i></button>';
    }).join('');
    if (d.kind === 'serve') {
      var rs = [], hasW = function (r) { return d.aims.some(function (a) { return a.ri === r && a.weak; }); };
      d.aims.forEach(function (a) { if (rs.indexOf(a.ri) < 0) rs.push(a.ri); });
      h = rs.map(function (r) { return '<button type="button" class="btn ghost" data-krr="' + r + '" aria-pressed="' + (s.ri === r) + '">' + krNm(play.M.them[r]) + '</button>'; }).join('') +
        Object.keys(KR_ZONE).map(function (z) { return '<button type="button" class="btn ghost" data-krz="' + z + '" aria-pressed="' + (s.zone === z) + '">' + KR_ZONE[z] + '</button>'; }).join('') +
        (s.ri != null && hasW(s.ri) ? '<button type="button" class="btn ghost" data-krw="1" aria-pressed="' + s.weak + '">Weak side</button>' : '');
    }
    if (d.seam) {   // K4b (Eli, Dec 7, choice 7A): who takes a ball between the two, called before the attack
      h += ['mine', 'yours'].map(function (k) { return '<button type="button" class="btn ghost" data-krs="' + k + '" aria-pressed="' + (s.seam === k) + '">' + (k === 'mine' ? 'Seam: mine' : 'Seam: yours') + '</button>'; }).join('');
    }
    var BR = krBlkRead(d);
    if (BR) h += ['line', 'angle', 'both'].map(function (z) { return '<button type="button" class="btn ghost" data-krb="' + z + '" aria-pressed="' + (BR.z === z) + '">' + (z === 'both' ? 'Both blocks' : 'Their block: ' + z) + '</button>'; }).join('');   // Eli, Dec 8 (both: Eli, Dec 8 evening)
    if (d.hes) h += '<button type="button" class="btn ghost" data-krh="1" aria-pressed="' + !!s.hes + '">Hesitate</button>';   // K4b (choices 4A, 5A)
    $('krAims').hidden = !h; $('krAims').innerHTML = h;
    if (K.pv && K.pv.key !== krPvKey(K, d)) K.pv = null;   // a ghost is for the pick it was asked about
    if (!K.pv && K.wr === K.n) krGhostSoon(K, d);   // What if is open for this decision: the ghost follows her pick
    var wh = krWhatHtml(K, d); $('krWhat').hidden = !wh; $('krWhat').innerHTML = wh; krWhatBtn();
    $('krSum').innerHTML = krSum();
    $('krTrack').innerHTML = krTrackHtml(d);
    $('krPanel').classList.toggle('lite', !KRV.trails);   // B1 (Eli, Dec 7): your choices first; her read, the odds and the mastery pips behind More
    var vb = $('krView'); vb.hidden = LAY() === 'desk'; vb.setAttribute('aria-pressed', String(KRV.view === 'match')); $('krTrail').setAttribute('aria-pressed', String(KRV.trails));
    $('krCommit').disabled = !krReady() || performance.now() - (K.at || 0) <= KR_SETTLE;
    $('krReset').disabled = !(s.spot || s.aim || s.zone || s.seam || s.hes || s.ri != null || (s.tech && d.options.length > 1 && d.kind !== 'adjust'));
    krDraw();
    $('krKey').innerHTML = krKeyHtml(d);
    var bh = $('krPanel').offsetHeight; if (ST.on && bh !== KRV.barH) { KRV.barH = bh; stFit(); }   // the bar's rows changed: keep the court clear of it
  }
  // the block the screen shows: her team's call when she defends, the block she sees when she adjusts, and when she
  // attacks, her read of their block (the darker, the more likely). Each: zone, strength, defending side, hit point.
  // her read of their block when she attacks: the court shows one block, the likelier of line and angle (cross) unless she
  // toggles to the other (Eli, Dec 8: "your read should just show the top option on the court"; KRV.blk, a view only), or to
  // both at once, each as dark as it is likely (Eli, Dec 8: "an option to have both blocks showing"; z 'both')
  function krBlkRead(d) {
    if (d.kind !== 'attack' || !d.see || !d.see.calls) return null;
    var pz = { line: 0, angle: 0 };
    Object.keys(d.see.calls).forEach(function (c2) { var z2 = CALLSET[c2] && CALLSET[c2][0]; if (pz[z2] != null) pz[z2] += d.see.calls[c2]; });
    return { pz: pz, z: KRV.blk || (pz.angle > pz.line ? 'angle' : 'line') };
  }
  // the shots drawn as ball arcs on defense: as the blocker with her block picked, the ones it takes away; otherwise only her
  // read's likeliest shot (Eli, Dec 8: the top option only)
  function krArcShots(d) {
    var cov = krCover(d), ks = Object.keys(cov), pr = d.see && d.see.shots;
    if (krConesOff(d)) return ks.filter(function (t) { return cov[t] === 'block'; });
    if (!pr || !ks.length) return ks;
    return [ks.reduce(function (b, t) { return (pr[t] || 0) > (pr[b] || 0) ? t : b; }, ks[0])];
  }
  function krShades(d) {
    var K = play.kr, f = d.info || {}, s = K.sel, ct = krContact(d), o = [];
    if (!ct) return o;
    if (d.kind === 'defend') {
      var c = f.role === 'block' ? s.tech : f.call, z = c && CALLSET[c] ? CALLSET[c][0] : null;
      if (z && z !== 'none') o.push({ z: z, a: 1, dcs: K.cs[0], hp: ct.p });
    } else if (d.kind === 'adjust') { if (f.block === 'line' || f.block === 'angle') o.push({ z: f.block, a: 1, dcs: K.cs[1], hp: ct.p }); }
    else { var R = krBlkRead(d); if (R) (R.z === 'both' ? ['line', 'angle'] : [R.z]).forEach(function (z) { if (R.z !== 'both' || R.pz[z] > 0) o.push({ z: z, a: clamp(R.pz[z] * 1.25, 0.4, 1), dcs: K.cs[1], hp: ct.p, fog: 1 - krClear(d) }); }); }   // her read: the block shown (or both), blurrier and fainter the foggier (1B)
    return o;
  }
  // Coverage: for each shot the hitter has, where it lands and what it meets there. The block takes it away (block), a defender
  // is there (cover), nobody is (open), or in between (part). From the same tables the rally uses: BLK, DIG and, in defense, her spot.
  // Defense: their shots against your call and spot. Her attack: her read of their call. Adjust: the block and defense she sees.
  var KR_COV = { block: ['#1b2340', '#fffaf0', 'Blocked'], cover: ['#2e9e5b', '#fffaf0', 'Covered'], part: ['#efe3c4', '#8a7650', 'Partly covered'], open: ['rgba(226,87,74,0.2)', '#c0392b', 'Open'] };
  var KR_ARC = { block: '#1b2340', cover: '#2e9e5b', part: '#a8894f', open: '#e2574a' };   // the arcs' colours (KR_COV's light fills don't read as a line)
  // a ball mark in the sand where a shot lands (Eli, Dec 8, pick 5): a dent, its lit rim and a puff of sand; a: how strong
  function krBallMark(g, P, u, x, y, a) {
    var c = P(x, y), e = P(x + 0.32, y), f = P(x, y + 0.32), rx = Math.max(3 * u, Math.abs(e[0] - c[0]) + Math.abs(e[1] - c[1])), ry = Math.max(2 * u, Math.abs(f[1] - c[1]) + Math.abs(f[0] - c[0]) * 0.3);
    ry = Math.min(ry, rx);
    g.save(); g.globalAlpha = Math.min(1, 0.35 + 0.65 * a);
    g.fillStyle = 'rgba(255,244,214,0.9)'; g.beginPath(); g.ellipse(c[0], c[1] + ry * 0.25, rx * 1.25, ry * 1.25, 0, 0, Math.PI * 2); g.fill();   // the kicked-up rim
    g.fillStyle = 'rgba(120,88,44,0.85)'; g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0, Math.PI * 2); g.fill();   // the dent
    g.fillStyle = 'rgba(70,50,24,0.9)'; g.beginPath(); g.ellipse(c[0], c[1] - ry * 0.25, rx * 0.6, ry * 0.5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,244,214,0.85)'; [[-1.7, -0.9], [1.8, -0.6], [-1.1, -1.6], [1.2, -1.5]].forEach(function (o) { g.fillRect(c[0] + o[0] * rx - u, c[1] + o[1] * ry - u, 2 * u, 2 * u); });   // the puff
    g.restore();
  }
  function krCovK(v) { return v.b >= 2 ? 'block' : v.d - v.a >= 3 ? 'cover' : v.d - v.a <= -3 ? 'open' : 'part'; }
  function krCover(d) {
    var K = play.kr, f = d.info || {}, s = K.sel, ct = krContact(d), val = {}, o = {};
    if (!ct) return o;
    var tb = function (bz, dz, t, w) { var v = val[t] = val[t] || { b: 0, d: 0, a: 0 }; if (!BLK[bz] || !DIG[dz]) return; v.b += w * BLK[bz][t]; v.d += w * DIG[dz][t]; v.a += w * (bz === 'none' && SWINGS.indexOf(t) >= 0 ? 3 : 0); };
    if (d.kind === 'defend') { var c = f.role === 'block' ? s.tech : f.call; if (c && d.cover) val = d.cover(c, d.area ? s.spot || (krStays(d) ? krBase(d) : null) : null); }   // a blocker with no spot yet: the call's spot, as the rally plays it; a defender: where she stands (6A)
    else if (d.kind === 'adjust' && d.aims) Object.keys(d.aims).forEach(function (t) { tb(f.block === 'line' || f.block === 'angle' ? f.block : 'none', f.def || 'split', t, 1); });
    else if (d.kind === 'attack' && d.aims && d.see && d.see.calls) {   // her read, against the block the court shows (krBlkRead)
      var R = krBlkRead(d), cs2 = R.z === 'both' ? [] : Object.keys(d.see.calls).filter(function (c2) { return CALLSET[c2] && CALLSET[c2][0] === R.z && d.see.calls[c2] > 0; });   // both: every call she reads, weighted
      if (!cs2.length) cs2 = Object.keys(d.see.calls);
      Object.keys(d.aims).forEach(function (t) { cs2.forEach(function (c2) { var z = CALLSET[c2]; if (z) tb(z[0], z[1], t, d.see.calls[c2]); }); });
    }
    Object.keys(val).forEach(function (t) { o[t] = krCovK(val[t]); });
    return o;
  }
  // where the attack will be hit from: hers (attack, adjust) or their hitter's (defend), with the hitter's side and index
  function krContact(d) {
    var K = play.kr, f = d.info || {};
    if (f.hitter == null || f.over) return null;
    if (d.kind === 'defend') return { s: 1, i: f.hitter, p: spHitPt(K.cs[1], f.hitter, f.sq === 'option' ? 'tight' : f.sq) };
    if (d.kind === 'attack' || d.kind === 'adjust') return { s: 0, i: f.hitter, p: spHitPt(K.cs[0], f.hitter, f.sq === 'over' ? 'off' : f.sq) };
    return null;
  }
  // a small key for what the court shows right now; each entry explains itself in its tooltip
  function krKeyHtml(d) {
    var K = play.kr, f = d.info || {}, tl = d.now && d.now.tl, t = (d.now && d.now.t) || 0, o = [];
    var it = function (svg, lab, tip) { o.push('<span data-tipo="kr-' + esc(lab) + '"' + tipA(lab, tip) + '><svg viewBox="0 0 16 10" width="16" height="10" aria-hidden="true"><rect width="16" height="10" rx="2" fill="#e3c98f"/>' + svg + '</svg>' + lab + '</span>'); };
    if (tl && KRV.trails && tl.fl.some(function (fl) { return fl.t0 < t; })) it('<path d="M1 7 L12 3" stroke="#fff" stroke-width="1.6" stroke-dasharray="2 2"/><path d="M15 2 L10 2 L13 6 Z" fill="#fff"/>', 'Ball so far', 'The ball\'s path this rally up to now: serve, pass, set. The newest flight is brightest, with an arrow where it was heading. It shows what already happened, not where the next ball will go.');
    if (tl && KRV.trails) it('<path d="M1 3 H15" stroke="#1f8fc4" stroke-width="1.6"/><path d="M1 7 H15" stroke="#e2574a" stroke-width="1.6"/>', 'Paths', 'Where each player has run so far this rally: blue for your team, red for theirs.');
    if (K.hist.length && KRV.trails) it('<circle cx="8" cy="5" r="3.2" fill="none" stroke="#1f8fc4" stroke-width="1.4"/>', 'Last decision', 'Where everyone stood at your previous decision.');
    var ghostTip = 'A see-through copy of you stands where you will be. The dashed line runs from where you are now.';
    if (d.kind === 'receive' && krCoverZone(d)) {
      it('<rect width="4" height="10" fill="rgba(99,199,77,0.6)"/><rect x="4" width="4" height="10" fill="rgba(254,231,97,0.6)"/><rect x="8" width="4" height="10" fill="rgba(247,118,34,0.6)"/><rect x="12" width="4" height="10" fill="rgba(228,59,68,0.6)"/>', 'Coverage', 'The sand shows how early a serve landing there gets passed, by whoever\'s half it is: green with plenty of time to spare, yellow with a little, clear when it is close, orange where it nearly beats the passer, red where it beats her. It is as clear as your read of the server\'s serves. A late spot costs your pass, a smart one helps it, and good zone servers aim at the sand you leave open.');
      it('<circle cx="8" cy="5" r="3.5" fill="rgba(31,143,196,0.5)" stroke="#f2c25b" stroke-width="1.4" stroke-dasharray="1.5 1"/>', 'Your spot', ghostTip);
    } else if (d.area && krCoverZone(d)) {
      it('<rect width="4" height="10" fill="rgba(99,199,77,0.6)"/><rect x="4" width="4" height="10" fill="rgba(254,231,97,0.6)"/><rect x="8" width="4" height="10" fill="rgba(247,118,34,0.6)"/><rect x="12" width="4" height="10" fill="rgba(228,59,68,0.6)"/>', 'Coverage', 'The sand shows who gets to a placed shot there in time, the quicker of you and your partner: green with plenty of time to spare, yellow with a little, clear when it is close, orange where nobody quite gets there, red where nobody is close. Reset shows everywhere you can reach again.');
      it('<circle cx="8" cy="5" r="3.5" fill="rgba(31,143,196,0.5)" stroke="#f2c25b" stroke-width="1.4" stroke-dasharray="1.5 1"/>', 'Your spot', ghostTip);
    } else if (d.area) {
      it('<rect x="2" y="1.5" width="12" height="7" fill="rgba(46,158,91,0.3)" stroke="#1e6e3c" stroke-dasharray="2 1"/>', 'You can reach', 'Where you can get to before the ball does. Tap or drag your marker anywhere inside it.');
      it('<circle cx="8" cy="5" r="3.5" fill="rgba(31,143,196,0.5)" stroke="#f2c25b" stroke-width="1.4" stroke-dasharray="1.5 1"/>', 'Your spot', ghostTip);
    }
    if (d.aims && !Array.isArray(d.aims)) it('<circle cx="8" cy="5" r="3.8" fill="rgba(226,87,74,0.3)" stroke="#fffaf0" stroke-width="1.4"/>', 'Shot area', 'Where each shot can land. Tap inside one to aim; tapping a circle also picks that shot.');
    if (d.kind === 'serve') it('<ellipse cx="4.5" cy="5" rx="3.6" ry="2.6" fill="#78582c" stroke="#fffaf0" stroke-width="1.2"/><ellipse cx="11.5" cy="5" rx="3.6" ry="2.6" fill="#78582c" stroke="#e2574a" stroke-width="1.6"/>', 'Serve targets', 'Tap a mark to choose who you serve and where. The red ring is your choice; dotted rings are the other receiver\'s.');
    if (krContact(d)) it('<path d="M2 8 L9 4" stroke="#1b2340" stroke-width="1" stroke-dasharray="1.5 1.5"/><circle cx="11" cy="4" r="3" fill="none" stroke="#1b2340" stroke-width="1.4"/><circle cx="11" cy="4" r="0.9" fill="#1b2340"/>', 'Contact', d.kind === 'defend' ? 'Where their hitter will hit the ball from (she gets there while the set is up). The block is drawn from this point.' : 'Where you will hit the ball from (you get there while the set is up). The shot areas and the block are drawn from this point.');
    var sh = krShades(d), away = d.kind === 'defend' && f.role === 'block' && K.sel.spot && K.sel.spot.u > 1.2;
    if (away && sh.length) it('<path d="M2 5 H14" stroke="#1b2340" stroke-width="1.4" stroke-dasharray="2 2"/>', 'No block', 'Your spot is away from the net: you can\'t block from there, so you defend.');
    else if (sh.length) it('<defs><linearGradient id="krBlkG"><stop offset="0" stop-color="#1b2340" stop-opacity="0.75"/><stop offset="1" stop-color="#1b2340" stop-opacity="0"/></linearGradient></defs><path d="M3 3.5 L15 0.5 L15 9.5 L3 6.5 Z" fill="url(#krBlkG)"/><path d="M3 1.5 V8.5" stroke="#1b2340" stroke-width="2.4" stroke-linecap="round"/>', 'Block', (d.kind === 'defend' ? 'Where the blocker\'s hands will be for this call.' : d.kind === 'adjust' ? 'The block you see in the air.' : 'Your read of their block: the likelier one, line or angle, unless you switch to the other or to both. The darker, the more likely.') + ' The shadow behind the hands is where a hard swing gets stopped: darkest straight behind them, fading where the hands only get a touch.');
    else if (d.kind === 'defend' && (f.role === 'block' ? K.sel.tech : f.call) === 'pull') it('<path d="M2 5 H14" stroke="#1b2340" stroke-width="1.4" stroke-dasharray="2 2"/>', 'No block', 'Pull: the blocker drops off the net, and both of you defend.');
    var cv = krCover(d), seen = {};
    (d.kind === 'defend' ? krArcShots(d) : Object.keys(cv)).forEach(function (t) { if (d.kind === 'defend' || !K.sel.tech || K.sel.tech === t) seen[cv[t]] = 1; });   // only what is on the court
    var cvTip = d.kind === 'defend' ? { block: 'A hard swing there runs into the block.', cover: 'A defender gets there in time.', part: 'A defender can get there, but not easily.', open: 'Nobody gets there in time: the hitter\'s best chance.' }
      : { block: 'As you read it, their block takes this shot away.', cover: 'As you read it, a defender is there.', part: 'As you read it, a defender can get there, but not easily.', open: 'As you read it, nobody is there: your best chance.' };
    ['block', 'cover', 'part', 'open'].forEach(function (k) {
      if (!seen[k]) return; var C = KR_COV[k];
      it(d.kind === 'defend' ? '<path d="M1 3 Q7 0 13 7" fill="none" stroke="' + KR_ARC[k] + '" stroke-width="1.8"/><ellipse cx="13.5" cy="7.6" rx="1.8" ry="1.1" fill="#78582c"/>' : '<circle cx="8" cy="5" r="3.4" fill="' + C[0] + '" stroke="' + C[1] + '" stroke-width="1.3"/>', C[2], cvTip[k] + (d.kind === 'defend' ? ' The ball path of the shot you read as likeliest, from the hitter to the mark where it lands (as the blocker, the shots your block takes away).' : ' Shown as a badge on each shot area.'));
    });
    return o.join('');
  }
  // positions (global frame) of everyone at time t of the rally so far
  function krPos(d, t) {
    var now = d.now || {}, tl = now.tl, o = [[], []];
    for (var s = 0; s < 2; s++) for (var i = 0; i < 2; i++) o[s][i] = tl ? spPosAt(tl, s, i, t) : now.form ? now.form[s][i] : { x: 0, y: 0 };
    return o;
  }
  // Where a decision is drawn (Eli, Dec 7, choice 1C): on the computer, right on the match view, in its own perspective
  // (#krOver, a canvas laid over #court); on the phone, on the overhead court (#krCourt) as before.
  function krOnCourt() { return LAY() === 'desk' || KRV.view === 'match'; }   // the phone can switch to the match view too (K6, choice 5A)
  function krDraw() {
    var K = play && play.kr, d = K && K.d, on = !!d && krOnCourt(), V;
    $('krPanel').classList.toggle('onCourt', on);
    if (!d) { krOverOff(); return; }
    if (on) V = krMainView(); else { krOverOff(); V = krTopView(); }
    if (V) krPaint(V, K, d);
  }
  // after the last stretch of a key rally: what her last pick led to stays on the match view while the point settles
  function krHoldDraw() {
    var H = KRV.hold, V;
    if (!H || performance.now() > H.until || !play || play.kr || play.tlr || !krOnCourt() || !(V = krMainView(H.cs))) { KRV.hold = null; krOverOff(); return; }
    V.g.setTransform(1, 0, 0, 1, 0, 0); V.g.clearRect(0, 0, V.W, V.H); krPixelLayer(V, function (g2, px) { krFbPaint(V, H.fb, g2, px); });
  }
  function krOverOff() { var o = $('krOver'); if (o && !o.hidden) { o.hidden = true; KRV.mv = null; KRV.drag = false; } }
  // the overhead court, drawn at the size it shows on screen (sharp on any phone); u = device pixels per CSS pixel
  function krTopView() {
    var c = $('krCourt'); if (!c) return null;
    var u = Math.min(3, window.devicePixelRatio || 1), W = Math.round(Math.max(200, c.clientWidth || 380) * u), H = Math.round(W * 10 / 19);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    var S = KRV.s = W / 19;
    return { top: true, g: c.getContext('2d'), u: u, W: W, H: H, S: S, P: function (x, y) { return [W / 2 + x * S, H / 2 - y * S]; } };
  }
  // the match view: metres -> arena units (tlrPt) -> the court's projection (proj) and its camera this frame (arena.vm,
  // backing pixels of #court) -> overlay pixels. inv() takes an overlay pixel back to a point on the sand, in metres.
  function krMainView(csIn) {
    var cv0 = $('court'), o = $('krOver'); if (!cv0 || !o || !cv0.clientWidth) return null;
    var u = Math.min(3, window.devicePixelRatio || 1), cw = cv0.clientWidth, ch = cv0.clientHeight;
    o.hidden = false;
    o.style.left = (cv0.offsetLeft + cv0.clientLeft) + 'px'; o.style.top = (cv0.offsetTop + cv0.clientTop) + 'px'; o.style.width = cw + 'px'; o.style.height = ch + 'px';
    var W = Math.round(cw * u), H = Math.round(ch * u); if (o.width !== W || o.height !== H) { o.width = W; o.height = H; }
    var m = arena.vm || [2, 0, 0, 2, 0, 0], k = W / cv0.width, cs = csIn || play.kr.cs, s0 = spS(cs[0]), AW = NETX * 2;
    var P = function (x, y, z) { var a = tlrPt({ cs: cs }, { x: x, y: y, z: z || 0 }), q = proj(a.x, a.d, a.z); return [(m[0] * q.x + m[2] * q.y + m[4]) * k, (m[1] * q.x + m[3] * q.y + m[5]) * k]; };
    var inv = function (px, py) {
      var lx = (px / k - m[4]) / m[0], ly = (py / k - m[5]) / m[3];
      var dd = ((ly - CZY) / CZ + GDEP / 2) / GDEP, kk = 0.8 + 0.2 * dd, ax = ((lx - AW / 2) / CZ - (dd - 0.5) * 40) / kk + AW / 2;
      if (arena.flip) ax = AW - ax;
      return { x: (NETX - ax) / (s0 * TLR.px), y: (dd - 0.5) / (s0 * TLR.d) };
    };
    return (KRV.mv = { top: false, c: o, g: o.getContext('2d'), u: u, W: W, H: H, P: P, inv: inv, cs: cs, tf: [m[0] * k, m[1] * k, m[2] * k, m[3] * k, m[4] * k, m[5] * k] });
  }
  // Defense coverage as tinted sand (Eli, Dec 8, pick 4): once she picks her spot (or, as the blocker, her block), each patch
  // of her court is tinted by how much time the quicker of the two defenders has to spare on a shot landing there: green
  // to yellow with time to spare, clear when it is close, orange to red when nobody gets there (krCovCol). The shot is a roll shot over the block (spShotT's
  // arc), the reach 1.6 m and a blocker who jumped lands first (SP_LAND), as spDigWho counts it. Drawing only.
  // the coverage tint's colour (Eli, Dec 8): green with plenty of time to spare, yellow with a little, orange when nobody
  // quite gets there, red when nobody is close (palette #63c74d, #fee761, #f77622, #e43b44); tz from -1 to 1, fa: her read
  var KR_COVC = [[228, 59, 68], [247, 118, 34], [254, 231, 97], [99, 199, 77]];
  function krCovCol(tz, fa) {
    var t = clamp(tz > 0 ? tz / 0.6 : -tz / 0.6, 0, 1), A = tz > 0 ? KR_COVC[2] : KR_COVC[1], B = tz > 0 ? KR_COVC[3] : KR_COVC[0];
    var c = [0, 1, 2].map(function (j) { return Math.round(A[j] + (B[j] - A[j]) * t); });
    return 'rgba(' + c.join(',') + ',' + ((tz > 0 ? 0.16 + 0.3 * tz : 0.14 - 0.3 * tz) * fa).toFixed(3) + ')';
  }
  function krCoverZone(d) {
    var K = play.kr, s = K.sel, f = d.info || {}, ct = krContact(d), cs0 = K.cs[0];
    if (d.kind === 'receive') return krRecvZone(d);
    var blk = f.role === 'block' && s.tech;   // Eli, Dec 7: as the blocker, picking the block is enough
    if (d.kind !== 'defend' || !(s.spot || blk) || !ct || !d.player) return null;
    var pl = (K.src && K.src.plan) || {}, hB = d.opponent ? spBody(d.opponent, pl) : spBody(d.player, pl), net = (pl.net || NETS.f) / 100;
    var hp = { x: ct.p.x, y: ct.p.y, z: hB.touch * 0.97 }, mate = play.M.us[1 - K.ci], call = f.role === 'block' ? s.tech : f.call, cs = CALLSET[call];
    if (!cs || !mate) return null;
    var base = krBase(d), mine = s.spot || base, atNet = f.role === 'block' && mine.u <= 1.2 && cs[0] !== 'none';
    var ds = [{ p: d.player, q: spP(cs0, mine.u, mine.v), land: atNet ? SP_LAND : 0 }];   // her
    if (f.role === 'block') ds.push({ p: mate, q: spDefPt(cs0, hp.y, cs[0] === 'none' ? 'split' : cs[1], false), land: 0 });   // her partner defends where the call puts them
    else ds.push({ p: mate, q: cs[0] === 'none' ? spDefPt(cs0, hp.y, 'split', true) : spBlockPt(cs0, hp, cs[0]), land: cs[0] === 'none' ? 0 : SP_LAND });   // her partner blocks
    ds.forEach(function (o) { o.B = spBody(o.p, pl); });
    return { who: f.role === 'block' && atNet ? 'partner' : 'both', ds: ds, cs: cs0,
      slack: function (x, y) {
        var tp = { x: x, y: y, z: 0 }, T = spShotT(hp, tp, 'roll', false, net, hB), best = -9;
        ds.forEach(function (o) { best = Math.max(best, spSlack(o.B, o.q, tp, T, 1.6) - o.land); });
        return best;
      } };
  }
  // Serve receive coverage (Eli, Dec 8, choice 5B): each patch of her court is tinted by how much time to spare the receiver
  // whose half it is has on a serve landing there: her from her spot, her partner from theirs (a serve to one passer is hers
  // to pass: the engine's spRecvAdj). The serve's flight is her read of the server's serve types (the fog: krClear).
  function krRecvZone(d) {
    var K = play.kr, cs0 = K.cs[0], mate = play.M.us[1 - K.ci], base = krBase(d); if (!mate || !d.player || !base) return null;
    var pl = (K.src && K.src.plan) || {}, mine = K.sel.spot || base, ty = (d.see && d.see.types) || {}, tot = 0;
    Object.keys(ty).forEach(function (t) { tot += ty[t] || 0; });
    var ds = [{ p: d.player, q: spP(cs0, mine.u, mine.v) }, { p: mate, q: spRecvPt(cs0, 1 - K.ci) }], side = spS(cs0) * (base.v < 0 ? -1 : 1);
    ds.forEach(function (o) { o.B = spBody(o.p, pl); });
    return { who: 'receive', ds: ds, cs: cs0,
      slack: function (x, y) {
        var o = (y * side >= 0) ? ds[0] : ds[1], tp = { x: x, y: y, z: 0 }, sl = 0;
        if (!tot) return spSlack(o.B, o.q, tp, spServeT('float'), 0.9);
        Object.keys(ty).forEach(function (t) { if (ty[t] > 0) sl += ty[t] / tot * spSlack(o.B, o.q, tp, spServeT(t), 0.9); });
        return sl;
      } };
  }
  // Eli, Dec 7: once she picks her block, the court shows her block, the shots it takes away and her partner's coverage, not the other shot cones
  function krConesOff(d) { return d.kind === 'defend' && (d.info || {}).role === 'block' && !!play.kr.sel.tech; }
  function krPaint(V, K, d) {
    var g = V.g, u = V.u, W = V.W, H = V.H, S = V.S, P = V.P, s = K.sel, now = d.now || {}, tl = now.tl, t = now.t || 0;
    var G = function (cs, u, v) { var q = spP(cs, u, v); return P(q.x, q.y); };
    var line = function (a, b) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
    var dot = function (p, r, fill, stroke, lw) { g.beginPath(); g.arc(p[0], p[1], r * u, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = (lw || 2) * u; g.stroke(); } };
    // a circle on the sand, r in metres (a flat ellipse in the match view's perspective)
    var circ = function (x, y, r, fill, stroke, lw) {
      if (V.top) return dot(P(x, y), r * S / u, fill, stroke, lw);
      g.beginPath(); for (var k = 0; k < 24; k++) { var an = k / 24 * Math.PI * 2, q = P(x + r * Math.cos(an), y + r * Math.sin(an)); if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = (lw || 2) * u; g.stroke(); }
    };
    var gdot = function (x, y, r, fill, stroke, lw) { if (V.top) dot(P(x, y), r, fill, stroke, lw); else circ(x, y, r / 20, fill, stroke, lw); };   // a marker on the sand (r in overhead pixels, about 20 a metre)
    g.setTransform(1, 0, 0, 1, 0, 0); g.setLineDash([]); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
    // pixel style (Eli, Dec 8, pick 7 and the follow-up 1-5): the court and its markings are drawn on a small canvas, one
    // pixel per game pixel, their fades in solid steps, then scaled up sharp; ghosts and labels drawn after stay as they are
    var Vg = g, pxs = krPxs(V), ow = Math.ceil(W / pxs), oh = Math.ceil(H / pxs), pc = KRV.pxc || (KRV.pxc = document.createElement('canvas'));
    if (pc.width !== ow || pc.height !== oh) { pc.width = ow; pc.height = oh; }
    g = pc.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ow, oh); g.setTransform(1 / pxs, 0, 0, 1 / pxs, 0, 0); g.setLineDash([]); g.globalAlpha = 1;
    if (V.top) {   // the overhead court (phone), in pixels: sand with a grain, the court, its lines and the net
      g.fillStyle = '#c4a466'; g.fillRect(0, 0, W, H);
      var a0 = P(-8, 4); g.fillStyle = '#e3c98f'; g.fillRect(a0[0], a0[1], 16 * S, 8 * S);
      var gr0 = 1234567; for (var gi = 0; gi < ow * oh / 14; gi++) { gr0 = (gr0 * 69069 + 1) % 4294967296; var gx = Math.floor(gr0 / 65536) % ow; gr0 = (gr0 * 69069 + 1) % 4294967296; var gy = Math.floor(gr0 / 65536) % oh; g.fillStyle = gi % 3 ? 'rgba(150,118,62,0.35)' : 'rgba(255,240,200,0.45)'; g.fillRect(gx * pxs, gy * pxs, pxs, pxs); }   // the same grain every frame (kept exact: a bigger multiplier lost its low bits and drew the grain in rows)
      g.strokeStyle = '#fffaf0'; g.lineWidth = Math.max(pxs, 2 * u); g.strokeRect(a0[0], a0[1], 16 * S, 8 * S);
      g.strokeStyle = '#1b2340'; g.lineWidth = Math.max(pxs, 3 * u); line(P(0, 4.5), P(0, -4.5));
    }
    // the area she can reach (receive: anywhere on her court; defend: what her legs allow before the hit)
    var A = d.area, c0 = K.cs[0], c1 = K.cs[1], CZ = krCoverZone(d), cl = krClear(d);   // cl: how clearly she reads them (Eli, Dec 8, 1B and 7C: what she reads is drawn as clear as her read)
    if (CZ) {   // the sand tinted by coverage, in 0.5 m patches (the pixel pass makes them chunky)
      // fogged by her read (Eli, Dec 8, 7C): each patch blurred with its neighbours, wider and fainter the foggier her read
      var sg0 = spS(c0), st = 0.5, NZ = 16, SL = [], fr = Math.round((1 - cl) * 3.5), fa = 0.45 + 0.55 * cl;
      for (var ix = 0; ix < NZ; ix++) { SL[ix] = []; for (var iy = 0; iy < NZ; iy++) SL[ix][iy] = CZ.slack(sg0 * (ix * st + st / 2), -4 + iy * st + st / 2); }
      for (var cx = 0; cx < 8; cx += st) for (var cy = -4; cy < 4; cy += st) {
        var jx = Math.round(cx / st), jy = Math.round((cy + 4) / st), sl = 0, sn = 0;
        for (var bx = Math.max(0, jx - fr); bx <= Math.min(NZ - 1, jx + fr); bx++) for (var by = Math.max(0, jy - fr); by <= Math.min(NZ - 1, jy + fr); by++) { sl += SL[bx][by]; sn++; }
        sl /= sn || 1;
        var tz = sl > 0 ? Math.min(1, sl / 0.4) : Math.max(-1, (sl + 0.15) / 0.5);
        if (tz > -0.05 && tz < 0.08) continue;   // a close call: the sand as it is
        var sn = function (p) { return [Math.round(p[0] / pxs) * pxs, Math.round(p[1] / pxs) * pxs]; };   // corners on whole pixels, so neighbouring patches meet without a faint seam
        var q0 = sn(P(sg0 * cx, cy)), q1 = sn(P(sg0 * (cx + st), cy)), q2 = sn(P(sg0 * (cx + st), cy + st)), q3 = sn(P(sg0 * cx, cy + st));
        g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.lineTo(q3[0], q3[1]); g.closePath();
        g.fillStyle = krCovCol(tz, fa); g.fill();
      }
    } else if (A) {
      g.beginPath();
      if (A.kind === 'reach') for (var k = 0; k < 32; k++) { var an = k / 32 * Math.PI * 2, q = G(c0, clamp(A.u + A.r[k] * Math.cos(an), 0.3, 9.5), clamp(A.v + A.r[k] * Math.sin(an), -4.6, 4.6)); if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }
      else [[A.u0, A.v0], [A.u1, A.v0], [A.u1, A.v1], [A.u0, A.v1]].forEach(function (uv, k2) { var q2 = G(c0, uv[0], uv[1]); if (k2) g.lineTo(q2[0], q2[1]); else g.moveTo(q2[0], q2[1]); });
      g.closePath(); g.fillStyle = 'rgba(46,158,91,0.2)'; g.fill(); g.setLineDash([5 * u, 3 * u]); g.strokeStyle = 'rgba(30,110,60,0.9)'; g.lineWidth = 1.5 * u; g.stroke(); g.setLineDash([]);
    }
    // the block: the hands at the net and the shadow they cast on the sand behind them (Eli, Dec 7: bigger, darkest where
    // the block is surest, fading as it widens). The shadow runs through the hands out to 0.8 m each side, as far as spShadow
    // gives them a touch, a little narrower when her hands are off the net, spread as a lane (below), one gradient from dark
    // at the hands to clear. A read: the darker, the more likely.
    krShades(d).forEach(function (B) {
      var bp = spBlockPt(B.dcs, B.hp, B.z), mine = d.kind === 'defend' && (d.info || {}).role === 'block' && s.spot;
      if (mine) { if (s.spot.u > 1.2) return; bp = spP(c0, s.spot.u, s.spot.v); }   // her hands go where she stands; away from the net, no block
      var hp = B.hp, sd = spS(B.dcs), pen = Math.max(0, Math.abs(bp.x) - 0.6), x0 = sd * 0.15, x1 = sd * 8;
      // the lane the block takes away, as coaches draw it (Eli, Dec 7, from a block-coverage diagram): aimed from the hitter
      // through the hands, but spreading as if seen from 4 m back, not the contact point. From a contact right at the net the
      // true lines fan across the whole court, yet a hard swing that steep lands short, so the block doesn't own that much
      // sand. Which shots the block takes away is still the cones' job (the rally's own tables).
      var dx0 = 0 - hp.x, dy0 = bp.y - hp.y, L0 = Math.sqrt(dx0 * dx0 + dy0 * dy0) || 1, De = Math.max(L0, 4), ax = -dx0 / L0 * De, ay = bp.y - dy0 / L0 * De;
      var yAt = function (yn, x) { return ay + (yn - ay) * (x - ax) / ((0 - ax) || 1e-6); };   // the lane's edge through yn at the net
      var hc = P(x0, bp.y), hf = P(x1, clamp(yAt(bp.y, x1), -4, 4)), hr = Math.sqrt((hf[0] - hc[0]) * (hf[0] - hc[0]) + (hf[1] - hc[1]) * (hf[1] - hc[1])) || 1;   // fades out from the hands
      // a hatched lane, as coaches draw it (Eli, Dec 8, coach's view 2B): diagonal stripes, darkest at the hands and fading
      // along the lane (Dec 7: one gradient), with a one-pixel edge. A read: wider and fainter the foggier her read
      var fog = B.fog || 0, wd = (0.8 - pen) * (1 + 0.9 * fog), fA = (0.35 + 0.65 * B.a) * (1 - 0.6 * fog);
      if (wd > 0) {
        var q = [], n = 12, k2;   // each edge in steps, kept on the court (from a hitter close to the net the lines fan out wide)
        for (k2 = 0; k2 <= n; k2++) { var xa = x0 + (x1 - x0) * k2 / n; q.push(P(xa, clamp(yAt(bp.y - wd, xa), -4, 4))); }
        for (k2 = n; k2 >= 0; k2--) { var xb = x0 + (x1 - x0) * k2 / n; q.push(P(xb, clamp(yAt(bp.y + wd, xb), -4, 4))); }
        var lane = function () { g.beginPath(); q.forEach(function (p2, k3) { if (k3) g.lineTo(p2[0], p2[1]); else g.moveTo(p2[0], p2[1]); }); g.closePath(); };
        var gr = g.createRadialGradient(hc[0], hc[1], 0, hc[0], hc[1], hr);
        gr.addColorStop(0, 'rgba(27,35,64,' + (0.75 * fA).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(27,35,64,' + (0.2 * fA).toFixed(3) + ')');
        g.save(); lane(); g.clip(); g.strokeStyle = gr; g.lineWidth = pxs;
        for (var hx = -H; hx < W; hx += 4 * pxs) { g.beginPath(); g.moveTo(hx, 0); g.lineTo(hx + H, H); g.stroke(); }
        g.restore(); lane(); g.strokeStyle = 'rgba(27,35,64,' + (0.7 * fA).toFixed(3) + ')'; g.lineWidth = pxs; g.stroke();
      }
      var h0 = P(bp.x, bp.y - 0.45, 2.35), h1 = P(bp.x, bp.y + 0.45, 2.35); g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,250,240,' + ((0.35 + 0.4 * B.a) * (1 - 0.6 * fog)).toFixed(3) + ')'; g.lineWidth = 7 * u; line(h0, h1);   // a light rim, so the hands read on any sprite
      g.strokeStyle = 'rgba(27,35,64,' + (Math.min(1, 0.3 + 0.7 * B.a) * (1 - 0.6 * fog)).toFixed(3) + ')'; g.lineWidth = 4 * u; line(h0, h1); g.lineCap = 'butt';
    });
    // their shots (defense; Eli, Dec 8, picks 5 and 6: cones are for the block, the ball gets arcs): a ball path from the
    // contact to where each shot lands, coloured by what meets it there, thicker the likelier as she reads the hitter, and a
    // ball mark in the sand where it lands. The least likely are drawn first.
    var cov = krCover(d), ctC = krContact(d);
    if (d.kind === 'defend' && ctC) krArcShots(d).map(function (t) { return { t: t, pr: d.see && d.see.shots ? d.see.shots[t] || 0 : 0.15 }; }).sort(function (a, b) { return a.pr - b.pr; }).forEach(function (o) {
      var t = o.t, q = spShotPt(K.cs[0], ctC.p.y, t), nx = cov.line && cov.highline ? (t === 'line' ? -0.35 : t === 'highline' ? 0.35 : 0) : 0, C = KR_COV[cov[t]];
      var ex = q.x + spS(K.cs[0]) * nx, ey = q.y, dx = ex - ctC.p.x, dy = ey - ctC.p.y, L = Math.sqrt(dx * dx + dy * dy) || 1, hw = SWINGS.indexOf(t) >= 0 ? 0.8 : 0.6, px = -dy / L * hw, py = dx / L * hw;
      var z0 = ctC.p.z || 2.9, bump = SWINGS.indexOf(t) >= 0 ? 0.25 : t === 'roll' || t === 'highline' ? 2.2 : 1.1;   // hard swings fly flat, placed shots loop over the block
      var arcAt = function (off) { var o2 = [], ux = -dy / L * off, uy = dx / L * off; for (var j = 0; j <= 16; j++) { var fj = j / 16, sw = fj; o2.push(P(ctC.p.x + dx * fj + ux * sw, ctC.p.y + dy * fj + uy * sw, z0 * (1 - fj) + bump * 4 * fj * (1 - fj))); } return o2; };
      var path = function (pts) { g.beginPath(); pts.forEach(function (pa, k3) { if (k3) g.lineTo(pa[0], pa[1]); else g.moveTo(pa[0], pa[1]); }); g.stroke(); };
      var al = (0.55 + 0.45 * Math.sqrt(o.pr)) * (0.35 + 0.65 * cl), lw = pxs, arc = arcAt(0), sprd = (1 - cl) * 0.7;   // one game pixel wide (Eli, Dec 8: they were too thick); fainter and smeared sideways the foggier her read (Eli, Dec 8, 1B)
      if (sprd > 0.05) { g.globalAlpha = al * 0.3; g.strokeStyle = KR_ARC[cov[t]]; g.lineWidth = lw; [-1, -0.5, 0.5, 1].forEach(function (k4) { path(arcAt(k4 * sprd)); }); g.globalAlpha = 1; }
      g.strokeStyle = 'rgba(255,250,240,' + (0.45 * al).toFixed(3) + ')'; g.lineWidth = lw + 2 * pxs; path(arc);   // a one-pixel light edge so it reads on sand and shadow
      g.globalAlpha = al; g.strokeStyle = KR_ARC[cov[t]]; g.lineWidth = lw; path(arc); g.globalAlpha = 1; g.lineCap = 'butt';
      krBallMark(g, P, pxs, ex, ey, al);
    });
    // where her shots can go (attack), or the serve targets
    if (d.aims && !Array.isArray(d.aims)) Object.keys(d.aims).forEach(function (id) {
      var Ar = d.aims[id], cm = spP(c1, Ar.u, Ar.v), on = s.tech === id;
      if (s.tech && !on) return;
            circ(cm.x, cm.y, Ar.r, on ? 'rgba(226,87,74,0.3)' : 'rgba(226,87,74,0.16)', 'rgba(255,250,240,0.9)', Math.max(pxs, 3 * u) / u);   // Eli, Dec 8 (6B): a flat tint with a light rim, where she can tap
      var Cv = cov[id] && KR_COV[cov[id]], rr = Ar.r * 0.7071;   // her coverage read, as a badge on the circle's rim
      if (Cv) { g.globalAlpha = 0.4 + 0.6 * cl; dot(P(cm.x + rr, cm.y + rr), 4.5, cov[id] === 'open' ? '#fbe3dc' : Cv[0], Cv[1], 1.5); g.globalAlpha = 1; }   // a read: fainter the foggier
    });
    if (d.kind === 'serve') d.aims.forEach(function (a) {
      if (a.weak && a.zone !== 'line') return;
      var on = s.zone === a.zone && s.ri === a.ri && (a.zone !== 'line' || !!a.weak === !!s.weak), mine = s.ri == null || s.ri === a.ri;
      // Eli, Dec 8 (6B): crisp targets: her receiver's as full ball marks with a light ring, her pick with a red ring, the
      // other receiver's as dotted rings
      var am = spP(c1, a.u, a.v), ac = P(am.x, am.y); if (mine || on) krBallMark(g, P, pxs, am.x, am.y, 1);
      g.lineWidth = on ? 2 * pxs : pxs; g.strokeStyle = on ? '#e2574a' : mine ? 'rgba(255,250,240,0.95)' : 'rgba(255,250,240,0.7)'; if (!mine && !on) g.setLineDash([pxs, pxs]);
      g.beginPath(); g.ellipse(ac[0], ac[1], 6 * pxs, 4 * pxs, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    });
    // trails: everyone's path and the ball's flights so far; earlier decisions as faded rings
    if (tl && KRV.trails) {   // pixel dotted (Eli, Dec 8): footprint-like dots for the players, a dotted streak for the ball
      g.lineWidth = 2 * pxs; g.setLineDash([pxs, 3 * pxs]);
      for (var sd = 0; sd < 2; sd++) for (var pi = 0; pi < 2; pi++) {
        g.strokeStyle = sd === 0 ? 'rgba(31,143,196,0.55)' : 'rgba(226,87,74,0.55)';
        var st0 = tl.start[sd][pi], pp = P(st0.x, st0.y); g.beginPath(); g.moveTo(pp[0], pp[1]);
        tl.segs[sd][pi].forEach(function (sg) { if (sg.t0 >= t) return; var q3 = spPosAt(tl, sd, pi, Math.min(t, sg.t1)), p3 = P(q3.x, q3.y); g.lineTo(p3[0], p3[1]); });
        g.stroke();
      }
      g.setLineDash([pxs, pxs]); g.lineWidth = pxs;
      var lastF = -1; tl.fl.forEach(function (f, j0) { if (f.t0 < t) lastF = j0; });
      tl.fl.forEach(function (f, j0) {
        if (f.t0 >= t) return; var Tt = Math.min(f.T, t - f.t0), pa = null, pz = null; g.beginPath();
        g.strokeStyle = j0 === lastF ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.45)';
        for (var j = 0; j <= 14; j++) { var b = spAt(f, Tt * j / 14), pb = P(b.x, b.y, b.z); if (j) g.lineTo(pb[0], pb[1]); else g.moveTo(pb[0], pb[1]); if (j === 13) pa = pb; if (j === 14) pz = pb; }
        g.stroke();
        if (j0 === lastF && pa && pz) {   // an arrowhead where the newest flight was heading
          var an = Math.atan2(pz[1] - pa[1], pz[0] - pa[0]), L = 7 * u;
          if (Math.abs(pz[0] - pa[0]) + Math.abs(pz[1] - pa[1]) > 0.5) { g.setLineDash([]); L = Math.max(L, 4 * pxs); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.moveTo(pz[0], pz[1]); g.lineTo(pz[0] - L * Math.cos(an - 0.45), pz[1] - L * Math.sin(an - 0.45)); g.lineTo(pz[0] - L * Math.cos(an + 0.45), pz[1] - L * Math.sin(an + 0.45)); g.closePath(); g.fill(); g.setLineDash([pxs, pxs]); }
        }
      });
      g.setLineDash([]);
    }
    if (KRV.trails) K.hist.slice(-1).forEach(function (h) {   // where everyone was at her previous decision (behind More, K6 choice 4A)
      var ps = tl ? krPos(d, h.t) : h.form; if (!ps) return;
      for (var s2 = 0; s2 < 2; s2++) for (var i2 = 0; i2 < 2; i2++) gdot(ps[s2][i2].x, ps[s2][i2].y, 7, null, s2 === 0 ? 'rgba(31,143,196,0.6)' : 'rgba(226,87,74,0.6)', 2);
    });
    if (KRV.fb && KRV.fb.n === K.n) krFbPaint(V, KRV.fb, g, pxs);   // what her last pick led to
    // her marker: where she will stand
    var ps0 = krPos(d, t), ct = krContact(d);
    if (ct) {   // the attack's contact point, with a dashed line from the hitter
      var cp0 = P(ct.p.x, ct.p.y, ct.p.z || 0), hp0 = P(ps0[ct.s][ct.i].x, ps0[ct.s][ct.i].y);
      g.strokeStyle = 'rgba(27,35,64,0.8)'; g.lineWidth = 1.2 * u; g.setLineDash([2 * u, 2 * u]); line(hp0, cp0); g.setLineDash([]);
      dot(cp0, 6, null, '#1b2340', 2); dot(cp0, 1.6, '#1b2340');
    }
    var sp = A ? s.spot || krBase(d) : null, mm = sp ? spP(c0, sp.u, sp.v) : null;
    if (A) { var mp = G(c0, sp.u, sp.v), me = P(ps0[0][K.ci].x, ps0[0][K.ci].y); g.strokeStyle = 'rgba(27,35,64,0.8)'; g.lineWidth = 1.5 * u; g.setLineDash([3 * u, 3 * u]); line(me, mp); g.setLineDash([]); }   // from where she is to her spot
    if (s.aim && d.aims && !Array.isArray(d.aims)) { var am3 = spP(c1, s.aim.u, s.aim.v); krBallMark(g, P, pxs, am3.x, am3.y, 1); }   // where she aims: a ball mark
    var seamTag = d.seam && s.seam ? krSeamLane(g, P, d, K, mm, ps0, ct, c0) : null;   // Eli, Dec 8 (4A): who takes the seam
    krPixelOut(g, ow, oh); g = Vg; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(pc, 0, 0, ow * pxs, oh * pxs); g.restore();
    if (!V.top) krUnderPlayers(V);   // Eli, Dec 8 (5B): the markings are painted on the sand, the players stand on top
    if (seamTag) krSeamTag(V, seamTag);
    if (mm && !(K.pv && K.pv.tl)) krGhostMe(V, K, mm, ps0[0][K.ci], d);   // Eli, Dec 8, pick 2: a ghost of her where she will stand (the What if's ghost has her in it)
    if (K.pv) krGhostPaint(V, K, d);   // K5: the what-if's ghost
    if (!V.top) { var hq = ps0[0][K.ci]; circ(hq.x, hq.y, 0.5, null, '#f2c25b', 2.5); return; }   // the sprites are the players; her ring at her feet
    // players now, and the ball (Eli, Dec 8): the dots and the ball in pixels, their letters sharp on top
    var bl = tl ? spBallAt(tl, t) : null;
    if (!bl && tl && tl.acts.length) { var la = tl.acts[tl.acts.length - 1]; bl = { x: la.x, y: la.y, z: la.z || 0 }; }
    if (!bl && now.form) { var sv = d.kind === 'serve' ? [0, K.ci] : [1, d.info.server], fp = now.form[sv[0]][sv[1]]; bl = { x: fp.x + (fp.x < 0 ? 0.35 : -0.35), y: fp.y, z: 1 }; }
    krPixelLayer(V, function (g2) {
      g = g2;
      [play.M.us, play.M.them].forEach(function (ps, s3) { ps.forEach(function (p, i3) {
        var q4 = P(ps0[s3][i3].x, ps0[s3][i3].y), her = s3 === 0 && i3 === K.ci;
        dot([q4[0] + 1.5 * u, q4[1] + 2 * u], her ? 11 : 9, 'rgba(0,0,0,0.22)');   // a shadow on the sand
        dot(q4, her ? 11 : 9, s3 === 0 ? '#1f8fc4' : '#e2574a', her ? '#f2c25b' : '#1b2340', her ? 3 : 1.5);
      }); });
      if (bl) { var bp = P(bl.x, bl.y), br = 4.5 + Math.min(3, (bl.z || 0) * 0.6); dot([bp[0] + 2 * u, bp[1] + 2 * u], br, 'rgba(0,0,0,0.25)'); dot(bp, br, '#fffaf0', '#1b2340', 1.5); }
      g = Vg;
    });
    g.font = 'bold ' + Math.round(11 * u) + 'px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    [play.M.us, play.M.them].forEach(function (ps, s3) { ps.forEach(function (p, i3) { var q4 = P(ps0[s3][i3].x, ps0[s3][i3].y); g.fillText(((p.name || 'Bare').charAt(0) || '?').toUpperCase(), q4[0], q4[1] + 1); }); });
  }
  // a tap or drag on the court at global point q
  function krPoint(q, drag) {
    var K = play && play.kr, d = K && K.d; if (!d) return;
    var s = K.sel, mine = spS(K.cs[0]) * q.x > 0, L;
    if (d.area && mine) {
      L = krClamp(d.area, spLoc(K.cs[0], q)); var b = krBase(d);
      s.spot = L && Math.abs(L.u - b.u) + Math.abs(L.v - b.v) > 0.05 ? L : null;
    } else if (d.aims && !Array.isArray(d.aims) && !mine) {
      L = spLoc(K.cs[1], q);
      if (!s.tech && !drag) {   // a tap inside a shot's area picks that shot
        var best = null, bd = 1e9; Object.keys(d.aims).forEach(function (id) { var Ar = d.aims[id], dd = Math.sqrt(Math.pow(L.u - Ar.u, 2) + Math.pow(L.v - Ar.v, 2)) / Ar.r; if (dd <= 1 && dd < bd) { bd = dd; best = id; } });
        if (best) s.tech = best;
      }
      if (s.tech && d.aims[s.tech]) s.aim = krAimClamp(d.aims[s.tech], L);
    } else if (d.kind === 'serve' && !mine && !drag) {
      L = spLoc(K.cs[1], q); var pick = null, pd = 0.9;
      d.aims.forEach(function (a) { if (a.weak && a.zone !== 'line') return; var dd = Math.sqrt(Math.pow(L.u - a.u, 2) + Math.pow(L.v - a.v, 2)) - (s.ri === a.ri ? 0.01 : 0); if (dd < pd) { pd = dd; pick = a; } });
      if (pick) { s.ri = pick.ri; s.zone = pick.zone; if (pick.zone === 'line') s.weak = !!pick.weak; }
    } else return;
    krRender();
  }
  function krEvPt(e) {
    var c = $('krCourt'), r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width * c.width - c.width / 2) / KRV.s, y: -((e.clientY - r.top) / r.height * c.height - c.height / 2) / KRV.s };
  }
  $('krCourt').addEventListener('pointerdown', function (e) {
    if (!play || !play.kr || !play.kr.d) return;
    e.preventDefault(); KRV.drag = true; try { this.setPointerCapture(e.pointerId); } catch (x) {}
    krPoint(krEvPt(e), false);
  });
  $('krCourt').addEventListener('pointermove', function (e) { if (KRV.drag && play && play.kr && play.kr.d) krPoint(krEvPt(e), true); });
  ['pointerup', 'pointercancel'].forEach(function (n) { $('krCourt').addEventListener(n, function () { KRV.drag = false; }); });
  // the same on the match view (computer): the overlay takes taps and drags while a decision is up
  function krOverPt(e) { var V = KRV.mv, o = $('krOver'), r = o.getBoundingClientRect(); return V.inv((e.clientX - r.left) / r.width * o.width, (e.clientY - r.top) / r.height * o.height); }
  $('krOver').addEventListener('pointerdown', function (e) {
    if (!play || !play.kr || !play.kr.d || !KRV.mv) return;
    e.preventDefault(); KRV.drag = true; try { this.setPointerCapture(e.pointerId); } catch (x) {}
    krPoint(krOverPt(e), false);
  });
  $('krOver').addEventListener('pointermove', function (e) { if (KRV.drag && KRV.mv && play && play.kr && play.kr.d) krPoint(krOverPt(e), true); });
  ['pointerup', 'pointercancel'].forEach(function (n) { $('krOver').addEventListener(n, function () { KRV.drag = false; }); });
  document.addEventListener('keydown', function (e) {   // K6 (choice 4C): 1 to 9 pick a technique on the key rally panel
    var K = play && play.kr, d = K && K.d; if (!d || e.altKey || e.ctrlKey || e.metaKey || !/^[1-9]$/.test(e.key) || $('krPanel').hidden) return;
    var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA') return;
    var o = d.options[+e.key - 1]; if (!o || d.options.length < 2) return;
    e.preventDefault(); if (K.sel.tech !== o.id) { K.sel.tech = o.id; K.sel.aim = null; } krRender();
  });
  $('krOver').addEventListener('keydown', krKeys);
  $('krCourt').addEventListener('keydown', krKeys);
  function krKeys(e) {
    var K = play && play.kr, d = K && K.d, D = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.25], ArrowDown: [0, -0.25] }[e.key]; if (!d || !D) return;
    var at = d.area ? (K.sel.spot || krBase(d)) : K.sel.aim, cs = d.area ? K.cs[0] : K.cs[1]; if (!at) return;
    e.preventDefault(); var q = spP(cs, at.u, at.v), V = e.currentTarget.id === 'krOver' && KRV.mv;
    if (V) {   // the match view's perspective: the arrows move on screen, so read which way metres run there
      var o = V.P(q.x, q.y), ex = V.P(q.x + 1, q.y), ey = V.P(q.x, q.y + 1);
      D = [D[0] * (ex[0] >= o[0] ? 1 : -1), D[1] * (ey[1] <= o[1] ? 1 : -1)];
    }
    krPoint({ x: q.x + D[0], y: q.y + D[1] }, true);
  }
  $('krPanel').addEventListener('click', function (e) {
    var K = play && play.kr, d = K && K.d, b = e.target.closest('button'); if (!d || !b) return;
    var s = K.sel;
    if (b.id === 'krTrail') { KRV.trails = !KRV.trails; b.setAttribute('aria-pressed', String(KRV.trails)); krRender(); return; }
    if (b.id === 'krView') { KRV.view = KRV.view === 'match' ? 'top' : 'match'; krRender(); if (KRV.view === 'match') $('court').scrollIntoView({ block: 'nearest' }); return; }
    var settled = performance.now() - (K.at || 0) > KR_SETTLE;   // a double click doesn't also answer the next decision
    if (b.id === 'krCommit') { if (settled) krCommit(); return; }
    if (b.id === 'krBack') { if (settled) krHandBack(); return; }
    if (b.id === 'krReset') { var t0 = d.options.length === 1 || d.kind === 'adjust' ? s.tech : null; K.sel = { tech: t0, aim: null, spot: null, ri: null, zone: null, weak: false, seam: null, hes: false }; krRender(); return; }
    if (b.dataset.krt) { if (s.tech !== b.dataset.krt) { s.tech = b.dataset.krt; s.aim = null; } krRender(); return; }
    if (b.dataset.krr != null) { s.ri = +b.dataset.krr; if (!d.aims.some(function (a) { return a.ri === s.ri && a.weak; })) s.weak = false; krRender(); return; }
    if (b.dataset.krz) { s.zone = s.zone === b.dataset.krz ? null : b.dataset.krz; krRender(); return; }
    if (b.dataset.krw) { s.weak = !s.weak; krRender(); }
    if (b.dataset.krb) { KRV.blk = b.dataset.krb; krRender(); return; }
    if (b.dataset.krs) { s.seam = s.seam === b.dataset.krs ? null : b.dataset.krs; krRender(); }
    if (b.dataset.krh) { s.hes = !s.hes; krRender(); }
    if (b.id === 'krWhatBtn') { krWhat(); return; }
  });
  addEventListener('resize', function () { if (play && play.kr && play.kr.d) krDraw(); });
  // her choice as the decision takes it, from what is selected on the screen
  function krChoice(d, s) {
    var ch = {};
    if (s.tech) ch.tech = s.tech;
    if (d.kind === 'serve') { if (s.zone && s.ri != null) ch.aim = s.ri + ':' + s.zone + (s.weak ? ':w' : ''); }
    else if (s.aim) ch.aim = { u: s.aim.u, v: s.aim.v };
    if (s.spot) ch.spot = { u: s.spot.u, v: s.spot.v };
    else if (krStays(d)) { var b = krClamp(d.area, krBase(d)); ch.spot = { u: b.u, v: b.v }; }   // 6A: an unmoved defender stays where she is (no Volleyball IQ move)
    if (s.seam) ch.seam = s.seam;
    if (d.hes) ch.hes = !!s.hes;
    return ch;
  }
  /* ---------- What if (Key Rallies K5, Dec 7; redesigned by Eli, Dec 8: choices 1B, 2D, 3A, 4B, 5C) ---------- */
  // What if shows what she reads they will do at this decision, as ranges as wide as her read is foggy (1B), and a ghost
  // of the single most likely way her pick plays out as she pictures it, to the end of the point (krLikely, 3A), as clear
  // as her read. No won or lost shares, no list of outcomes, no "what if they..." answers (4B): facts, no grading (rule 15).
  // Each press uses one What if from the match's pool, 2 at low Volleyball IQ up to 6 at the top (2D). The pool is kept here
  // for the match being watched, never in the save. Nothing in the real rally changes.
  var KR_PN = 24, KR_POOL = { M: null, max: 0, left: 0 };
  function krPoolMax(p, plan) { return 2 + Math.round(4 * iqW(p || {}, plan || {})); }
  function krPool() {
    var K = play.kr, M = play.M;
    if (KR_POOL.M !== M) { var mx = krPoolMax(M.us[K.ci], current && current.plan); KR_POOL = { M: M, max: mx, left: mx }; }
    return KR_POOL;
  }
  // how foggy her read is at this decision (krSigma: 0.15 sharp to about 1.25), and how clearly things she reads are drawn
  function krSig(d) { var s = d && d.see; return s && s.sigma != null ? s.sigma : krSigma(((d && d.player) || {})._rd || 50, 0); }
  function krClear(d) { return clamp(1 - (krSig(d) - 0.15) * 0.75, 0.2, 1); }
  // a read share as a range: her read is the real tendency times exp(sigma x noise), so one sigma either way, in 5% steps
  function krRange(p, sg) { var r5 = function (x) { return Math.round(clamp(x, 0, 1) * 20) * 5; }; return [r5(p * Math.exp(-sg)), r5(p * Math.exp(sg))]; }
  function krCallLab(c) { var z = CALLSET[c]; return String(CALLL[c] || c).replace(/^\d · /, '') + (z ? z[0] === 'none' ? ', both defend' : ', defender ' + (KR_SIDE[z[1]] || z[1]) : ''); }
  function krReadRows(d) {
    var s = d.see || {}, sg = krSig(d), o = [];
    var mix = function (title, m, L) {
      if (!m) return;
      var ks = Object.keys(m).filter(function (k) { return m[k] >= 0.03; }).sort(function (a, b) { return m[b] - m[a]; });
      if (ks.length) o.push({ title: title, rows: ks.map(function (k) { var r = krRange(m[k], sg); return { lab: L(k), lo: r[0], hi: r[1], mid: Math.round(m[k] * 100), txt: r[0] + '–' + r[1] + '%' }; }) });
    };
    if (d.kind === 'defend') mix('Their shot', s.shots, function (k) { return KR_DIR[k] || k; });
    else if (d.kind === 'attack') mix('Their block and defense', s.calls, krCallLab);
    else if (d.kind === 'receive') { mix('Their serve', s.types, function (k) { return SVL[k] || k; }); mix('Where it goes', s.zones, function (k) { return KR_ZONE[k] || k; }); }
    else if (d.kind === 'serve' && s.recv) o.push({ title: 'Their passing', rows: s.recv.map(function (r, i) {   // her read of each passer: within 10 x sigma either way (as the read is drawn)
      var w = Math.round(10 * sg), lo = clamp(r.pass - w, 0, 100), hi = clamp(r.pass + w, 0, 100);
      return { lab: krNm(play.M.them[i]), lo: lo, hi: hi, mid: r.pass, txt: lo + '–' + hi };
    }) });
    return o;
  }
  function krPvKey(K, d) { return JSON.stringify([K.n, krChoice(d, K.sel)]); }
  // one use opens What if for the whole decision (Eli, Dec 8 playtest: the ghost should play for the shot she picks): her
  // read stays up, and the ghost plays again for each pick she makes until she commits
  function krWhat() {
    var K = play && play.kr, d = K && K.d; if (!d || !K.src) return;
    var pool = krPool(); if (pool.left <= 0 || K.wr === K.n) return;
    pool.left--; K.wr = K.n;
    krGhostRun(K, d);
    var pv = $('krWhat').querySelector('.krPv'); if (pv) pv.scrollIntoView({ block: 'nearest', behavior: krScrollB() });   // above the Commit bar (review fix)
  }
  function krGhostRun(K, d) {
    var ch = krChoice(d, K.sel), pick = krPickPt(d, K.sel), L = krLikely(K.src, K.drv.kr.log, d, ch, { n: KR_PN }), run = L.run;
    var tl = run ? run.r ? run.r.tl : run.d.now && run.d.now.tl : null, o = run ? krOutcome(K, { kind: d.kind, ev: d.ev.length, t: d.now ? d.now.t || 0 : 0, pt: pick }, run.r ? run.r.ev : run.d.ev, tl, 0) || {} : {};
    K.pv = { key: krPvKey(K, d), ok: L.ok, top: L.top, cl: krClear(d), tl: tl, ball: o.ball, good: run ? run.end === 'won' ? true : run.end === 'lost' ? false : o.good : null, t0: performance.now() };
    krRender();
  }
  // a new pick while What if is open: its ghost, once she stops dragging (a short wait, so a drag doesn't replay it every move)
  var KR_GT = null;
  function krGhostSoon(K, d) {
    clearTimeout(KR_GT);
    KR_GT = setTimeout(function () { if (play && play.kr === K && K.d === d && K.wr === K.n && !(K.pv && K.pv.key === krPvKey(K, d))) krGhostRun(K, d); }, 160);
  }
  function krTopLab(d, top) {
    if (!top) return '';
    if (top.key === 'shots') return 'they hit ' + (KR_DIR[top.id] || top.id);
    if (top.key === 'calls') return 'they call ' + krCallLab(top.id).charAt(0).toLowerCase() + krCallLab(top.id).slice(1);
    if (top.key === 'types') return 'they serve ' + String(SVL[top.id] || top.id).toLowerCase();
    return '';
  }
  function krWhatHtml(K, d) {
    var P = K.pv, rows = K.wr === K.n ? krReadRows(d) : [], h = '';
    if (!rows.length && !P) return '';
    var sg = krSig(d), rd = sg <= 0.35 ? 'clear' : sg <= 0.6 ? 'fair' : 'foggy';
    h += '<div class="krPv" aria-live="polite"><div class="mini"' + tipA('What if', 'What she reads they will do here, as ranges: the foggier her read (Reading, and their disguise), the wider. Her read, not what they really have planned. The ghost on the court plays the likeliest way your pick goes as she pictures it, clearer the clearer her read. Nothing here changes the real rally.') + '><b>What if</b> · her read: ' + rd +
      (P && P.top ? ' · ghost: ' + esc(krTopLab(d, P.top)) : '') + '</div>';
    rows.forEach(function (gp) {
      h += '<div class="krRgT mini">' + esc(gp.title) + '</div>' + gp.rows.map(function (r) {
        return '<div class="krRg"><span class="krRgL">' + esc(r.lab) + '</span><span class="krRgB" aria-hidden="true"><i style="left:' + r.lo + '%;width:' + Math.max(2, r.hi - r.lo) + '%"></i><b style="left:' + clamp(r.mid, 0, 100) + '%"></b></span><span class="num">' + r.txt + '</span></div>';
      }).join('');
    });
    return h + '</div>';
  }
  function krWhatBtn() {
    var K = play.kr, d = K.d, b = $('krWhatBtn'); if (!b || !d) return;
    var pool = krPool();
    b.textContent = 'What if · ' + pool.left + ' left';
    b.disabled = pool.left <= 0 || K.wr === K.n;   // open for this decision already
    // no tooltip: buttons in the match explain nothing (Eli, Dec 8: 3D)
  }
  // the ghost: the copy's players (rings) and ball, looping from her decision to the end of the point, as clear as her read
  // her ghost at the spot she picked: her own sprite, see-through, on the match view; a see-through dot on the overhead court
  // the seam call (Eli, Dec 8, 4A): the lane between the two defenders, from in front of them back to the baseline, tinted in the
  // taker's colour (gold her, blue her partner) with a dotted centre line; drawn on the pixel layer, so its fill is a solid step.
  // Returns where its tag goes. Looks only: the call itself is what the rally uses
  function krSeamLane(g, P, d, K, mm, ps0, ct, c0) {
    var mate = ps0[0][1 - K.ci], me = mm || ps0[0][K.ci], CZ = krCoverZone(d); if (CZ && CZ.ds[1]) mate = CZ.ds[1].q;
    if (!me || !mate) return null;
    var sg0 = spS(c0), M = { x: (me.x + mate.x) / 2, y: (me.y + mate.y) / 2 }, S0 = ct ? { x: ct.p.x, y: ct.p.y } : { x: 0, y: M.y };
    var dx = M.x - S0.x, dy = M.y - S0.y, L = Math.sqrt(dx * dx + dy * dy) || 1; dx /= L; dy /= L;
    if (dx * sg0 < 0.25) { dx = 0.25 * sg0; var n0 = Math.sqrt(dx * dx + dy * dy); dx /= n0; dy /= n0; }   // it always runs back into her court
    var a = { x: M.x - dx * 1.6, y: M.y - dy * 1.6 }; if (a.x * sg0 < 0.4) a = { x: 0.4 * sg0, y: a.y };
    var k = (8 * sg0 - M.x) / dx, b = { x: 8 * sg0, y: clamp(M.y + dy * k, -4, 4) }, nx = -dy, ny = dx, w = 0.6;
    var mine = K.sel.seam === 'mine', fill = mine ? 'rgba(242,194,91,0.42)' : 'rgba(31,143,196,0.38)', ink = mine ? '#f2c25b' : '#5fc3f0';
    var q = [P(a.x + nx * w * 0.7, a.y + ny * w * 0.7), P(b.x + nx * w, b.y + ny * w), P(b.x - nx * w, b.y - ny * w), P(a.x - nx * w * 0.7, a.y - ny * w * 0.7)];
    g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (var i = 1; i < 4; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); g.fillStyle = fill; g.fill();
    for (var j = 0; j <= 12; j++) { var f = j / 12, pt = P(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); g.fillStyle = ink; g.fillRect(Math.round(pt[0]) - 2, Math.round(pt[1]) - 2, 4, 4); }
    return { at: P(M.x + dx * 1.2, M.y + dy * 1.2), txt: mine ? 'SEAM: YOU' : 'SEAM: PARTNER', ink: ink };
  }
  function krSeamTag(V, tg) {
    var g = V.g, u = V.u || 1, fs = Math.max(8, Math.round(8 * u)); g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.font = fs + 'px "Press Start 2P", monospace'; var w = Math.ceil(g.measureText(tg.txt).width) + fs, h = fs + 8, x = Math.round(tg.at[0] - w / 2), y = Math.round(tg.at[1] - h / 2);
    x = clamp(x, 2, V.W - w - 2); y = clamp(y, 2, V.H - h - 2);
    g.fillStyle = 'rgba(16,32,46,0.9)'; g.fillRect(x, y, w, h); g.fillStyle = tg.ink; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(tg.txt, x + w / 2, y + h / 2 + 1); g.restore();
  }
  // Dec 8 (Eli: "the ghost of your player should still move"): she runs there as she really would, from where she stands now:
  // her reaction, then her own speed and acceleration (spBody, the same numbers the rally moves her with), in the run pose;
  // she holds the spot a moment, and the run starts over. A new spot starts a new run. Still with reduced motion
  var KR_GHOLD = 1.2;
  function krGhostAt(K, d, q, from) {
    var dx = q.x - from.x, dy = q.y - from.y, L = Math.sqrt(dx * dx + dy * dy), key = q.x.toFixed(2) + ',' + q.y.toFixed(2);
    if (L < 1e-3) return { x: q.x, y: q.y, run: false };
    if (!K.gm || K.gm.key !== key || K.gm.n !== K.n) K.gm = { key: key, n: K.n, t0: performance.now() };
    var B = spBody(d.player || play.M.us[K.ci] || {}, current && current.plan), cyc = B.react + spMoveT(B, L) + KR_GHOLD;
    var a = matchMedia('(prefers-reduced-motion: reduce)').matches ? cyc : ((performance.now() - K.gm.t0) / 1000) % cyc, m = Math.min(L, spCovered(B, a - B.react));
    return { x: from.x + dx * m / L, y: from.y + dy * m / L, run: a > B.react && m < L - 1e-3 };
  }
  function krGhostMe(V, K, q, from, d) {
    var g = V.g, u = V.u, pl = arena && arena.sides[0] && arena.sides[0][K.ci], at = from && d ? krGhostAt(K, d, q, from) : { x: q.x, y: q.y, run: false };
    if (!V.top && V.tf && mqOn()) {
      var A = tlrPt({ cs: V.cs }, { x: at.x, y: at.y, z: 0 }), pr = proj(A.x, A.d, 0), F = V.tf;
      g.save(); g.setTransform(F[0], F[1], F[2], F[3], F[4], F[5]); g.globalAlpha = 0.5;
      mqDraw(g, Math.round(pr.x), Math.round(pr.y), pl ? mqSlot(pl) : K.ci, at.run ? 'run' : 'ready', arena.flip ? -1 : 1, performance.now(), null, true);
      g.restore(); return;
    }
    var c = V.P(at.x, at.y), nm = (play.M.us[K.ci] && play.M.us[K.ci].name) || 'Bare';
    g.save(); g.globalAlpha = 0.55; g.beginPath(); g.arc(c[0], c[1], 11 * u, 0, Math.PI * 2); g.fillStyle = '#1f8fc4'; g.fill();
    g.setLineDash([3 * u, 2 * u]); g.strokeStyle = '#f2c25b'; g.lineWidth = 2.5 * u; g.stroke(); g.setLineDash([]);
    g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(11 * u) + 'px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm.charAt(0).toUpperCase(), c[0], c[1] + 1);
    g.restore();
  }
  // the pixel pass's fades (Eli, Dec 8, coach's view 1B: solid steps, no checker dither): each see-through pixel snaps to
  // one of a few flat strengths, so a fade is a few flat bands with hard pixel edges; the faintest go clear
  var KR_STEPS = [0.25, 0.45, 0.7, 1];
  function krPixelOut(c, w, h) {
    var im = c.getImageData(0, 0, w, h), a = im.data;
    for (var i = 3; i < a.length; i += 4) { var v = a[i] / 255; if (v && v < 1) a[i] = v < 0.08 ? 0 : Math.round(KR_STEPS[v < 0.34 ? 0 : v < 0.57 ? 1 : v < 0.85 ? 2 : 3] * 255); }
    c.putImageData(im, 0, 0);
  }
  function krGhostPaint(V, K, d) {
    var P = K.pv, run = P, tl = P && P.tl; if (!tl || !tl.acts.length) return;
    var g = V.g, u = V.u, t0 = d.now && d.now.tl ? d.now.t || 0 : 0, la = tl.acts[tl.acts.length - 1], fz = tl.fl[tl.fl.length - 1];
    var t1 = Math.max(la.t, fz ? fz.t0 + fz.T : 0) + 0.2, span = Math.max(0.5, t1 - t0), cyc = span + 0.9;
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches, a = still ? span : ((performance.now() - P.t0) / 1000) % cyc, t = t0 + Math.min(span, a);
    var dot = function (p, r, fill, stroke, lw) { g.beginPath(); g.arc(p[0], p[1], r * u, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = (lw || 2) * u; g.stroke(); } };
    g.save(); g.setLineDash([3 * u, 2 * u]); g.globalAlpha = P.cl || 1;   // Eli, Dec 8 (3A): as clear as her read
    if (!V.top && V.tf && mqOn()) krGhostFigs(V, K, tl, t, P.cl || 1);   // G1a, G4b, G5a (Eli, Dec 7): the players themselves, see-through, on the match view
    else for (var s2 = 0; s2 < 2; s2++) for (var i2 = 0; i2 < 2; i2++) {
      var q = spPosAt(tl, s2, i2, t), her = s2 === 0 && i2 === K.ci;
      dot(V.P(q.x, q.y), her ? 11 : 9, s2 === 0 ? 'rgba(31,143,196,0.3)' : 'rgba(226,87,74,0.3)', her ? '#f2c25b' : s2 === 0 ? '#1f8fc4' : '#e2574a', 2.5);
    }
    g.setLineDash([]);
    krGhostBall(V, tl, t, P.cl || 1, fz);   // Eli, Dec 8 (ghost ball 1B): a comet
    if (a >= span && run.ball) dot(V.P(run.ball.x, run.ball.y), 9, null, run.good === true ? '#2e9e5b' : run.good === false ? '#e2574a' : '#fffaf0', 3);   // where it went, as in the feedback
    g.restore();
  }
  // the ghost's ball as a comet (Eli, Dec 8, ghost ball 1B): the game's own ball, six fading echoes behind it (spread out
  // when it is fast, bunched when slow) and its shadow on the sand, so its height reads; in game pixels, as clear as her read
  function krGhostBall(V, tl, t, cl, fz) {
    var g = V.g, px = V.tf ? Math.max(2, Math.round(1.5 * V.tf[0])) : Math.max(2, Math.round(2 * V.u)), BB = ballPal();
    var at = function (tt) { return spBallAt(tl, tt); }, b = at(t) || (fz ? spAt(fz, fz.T) : null); if (!b) return;
    var sq = function (p, n, c) { var w = Math.round(n * px); g.fillStyle = c; g.fillRect(Math.round(p[0] - w / 2), Math.round(p[1] - w / 2), w, w); };
    var bp = V.P(b.x, b.y, b.z || 0), sh = V.P(b.x, b.y, 0);
    g.globalAlpha = 0.35 * cl; g.fillStyle = '#1b2340'; g.beginPath(); g.ellipse(sh[0], sh[1], 2.2 * px, 1.1 * px, 0, 0, Math.PI * 2); g.fill();
    for (var k = 6; k >= 1; k--) { var e = at(t - k * 0.035); if (!e) continue; g.globalAlpha = 0.75 * (1 - k / 7) * cl; sq(V.P(e.x, e.y, e.z || 0), 4 - k * 0.4, BB.m); }
    g.globalAlpha = cl; sq(bp, 4, BB.m);
    g.fillStyle = BB.a; g.fillRect(Math.round(bp[0] - 2 * px), Math.round(bp[1] - 2 * px), 4 * px, px);
    g.fillStyle = BB.b; g.fillRect(Math.round(bp[0]), Math.round(bp[1] + px), 2 * px, px);
  }
  // the ghost players: each one's own atlas sprite at about half strength, where the copy has her at time t, in the pose of
  // what she is doing then (a contact, a jump, running or ready), facing the net. Looks only; drawn on the overlay.
  var KR_GPOSE = { serve: 'contact', pass: 'pass', dig: 'pass', set: 'set', attack: 'contact', block: 'block', 'block jump': 'block', joust: 'block' };
  function krGhostFigs(V, K, tl, t, cl) {
    var g = V.g, F = V.tf, now = performance.now(), figs = [];
    for (var s = 0; s < 2; s++) for (var i = 0; i < 2; i++) {
      var q = spPosAt(tl, s, i, t), q2 = spPosAt(tl, s, i, t + 0.05), sp = Math.sqrt(Math.pow(q2.x - q.x, 2) + Math.pow(q2.y - q.y, 2)) / 0.05;
      var ac = null; tl.acts.forEach(function (a) { if (a.s === s && a.i === i && Math.abs(a.t - t) < 0.22 && (!ac || Math.abs(a.t - t) < Math.abs(ac.t - t))) ac = a; });
      var pose = ac ? KR_GPOSE[ac.a] || 'ready' : sp > 1.5 ? 'run' : 'ready', jz = 0;
      if (ac && (ac.a === 'attack' || ac.a === 'block' || ac.a === 'block jump') && ac.z > 2) jz = Math.max(0, 0.55 * (1 - Math.pow((t - ac.t) / 0.3, 2)));   // in the air at the net
      var A = tlrPt({ cs: V.cs }, { x: q.x, y: q.y, z: 0 }), pr = proj(A.x, A.d, 0), pl = arena.sides[s] && arena.sides[s][i];
      figs.push({ d: A.d, X: Math.round(pr.x), Y: Math.round(pr.y - jz * TLR.z), ci: pl ? mqSlot(pl) : s * 2 + i, f: (s === 0) !== !!arena.flip ? 1 : -1, pose: pose, her: s === 0 && i === K.ci });
    }
    figs.sort(function (a, b) { return a.d - b.d; });   // back to front
    g.save(); g.setTransform(F[0], F[1], F[2], F[3], F[4], F[5]);
    figs.forEach(function (o) { g.globalAlpha = (o.her ? 0.6 : 0.45) * (cl || 1); mqDraw(g, o.X, o.Y, o.ci, o.pose, o.f, now, null, o.her); });
    g.restore();
  }
  function krCommit() {
    var K = play && play.kr, d = K && K.d; if (!d || !krReady()) return;
    var s = K.sel, ch = krChoice(d, s);
    if (d.kind === 'attack' || d.kind === 'adjust') { K.lastTech = ch.tech; K.lastAim = ch.aim || null; }
    K.hist.push({ t: d.now ? d.now.t || 0 : 0, form: d.now && !d.now.tl ? d.now.form : null, kind: d.kind, ev: d.ev.length, pt: krPickPt(d, s), lbl: kcPickLbl(d, ch), sk: krSkillOf(d) });
    KRV.fb = null;
    K.d = null; krOverOff();
    if (!ST.on && LAY() !== 'desk') { var cr = $('court').getBoundingClientRect(); if (cr.top < 0 || cr.bottom > innerHeight) $('court').scrollIntoView({ block: 'start', behavior: krScrollB() }); }   // phone: watch the step it leads to (review fix)
    if (K.drv.commit(d, ch)) { mresKr(); krNext(); }   // a watched career match: her pick is saved the moment it is committed (src/30c)
  }
