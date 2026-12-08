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
    serve: { basic: 'A plain serve: safe, rarely an ace.' }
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
  function krTake() { return !!(play && !play.replay && current && !current.cm && current.fmt === 2 && play.M && play.M.us.length === 2 && play.M.them.length === 2); }
  // a decided key rally can't be played again or simulated over before it has been seen (commitment)
  function krHeld() { return !!(play && play.krLast != null && play.ri <= play.krLast && !play.segs); }
  function krCan() { var nx = play ? play.ri + (play.segs ? 1 : 0) : 0; return krTake() && !play.done && !play.kr && nx < play.M.rallies.length && !(play.krLast != null && nx <= play.krLast); }
  function krBtnUpd() {
    var b = $('krBtn'); if (!b) return;
    var req = !!(play && (play.krReq || play.kr));
    b.hidden = !krTake(); b.disabled = !!(play && play.kr) || (!req && !krCan()); b.setAttribute('aria-pressed', String(req));
  }
  function krStart() {
    var M = play.M, k = play.ri, ci = Math.max(0, M.us.findIndex(function (p) { return p.isEli; })), st = k ? M.rallies[k - 1].state : null, c0 = st && st.flip ? 1 : 0;
    // a timeout already called before this rally (ours always comes first) is kept
    var from = k ? { r: M.rallies[k - 1], rallies: M.rallies.slice(0, k), forceTO: !!(M.rallies[k] && M.rallies[k].to === 0) } : null;
    var seed = k ? resimSeed(M, k, 'kr') : M.seed;
    // K5: the rally as it starts, for "what if" copies (krPredict), taken before the real rally moves any player
    var src = { us: krSnap(M.us), them: krSnap(M.them), fmt: current.fmt, plan: JSON.parse(JSON.stringify(current.plan)), len: current.len, seed: seed, from: from && { r: from.r, rallies: from.rallies.slice(), forceTO: from.forceTO }, k: k, ci: ci };
    var drv = krMatch(M.us, M.them, current.fmt, current.plan, current.len, seed, from, ci, function (n) { return n === k; });
    play.kr = { k: k, drv: drv, src: src, ci: ci, cs: [c0, 1 - c0], hist: [], n: 0, d: null, pv: null, ans: null };
    play.krCi = ci;
    drv.next();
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
  function krShotW(e) { if (!e || e.shot === 'free') return 'free ball'; var w = KR_DIR[e.dir] || 'shot'; return e.shot === 'swing' && !e.soft && /^(cross|line|seam)$/.test(w) ? w + ' swing' : w; }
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
        w.push(nm(0, o.i) + "'s " + krShotW(o) + (r2 ? ': ' + (r2.a === 'kill' ? 'kill!' : r2.a === 'block' ? 'blocked.' : r2.a === 'aerr' ? 'out.' : 'dug.') : '.'));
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
  // which is dithered and scaled up sharp onto V's canvas
  function krPxs(V) { return Math.max(2, Math.round(V.top ? 2 * V.u : 1.5 * V.tf[0])); }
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
    var lead = walk ? clamp(far / TLR.walk, form ? 0.6 : TLR.lead, 2.2) : clamp(1.5 * far / TLR.px / 3, 0.3, 1.2);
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
    if (M2.rallies[K.k]) M2.rallies[K.k].kr = K.n;
    play.krLast = K.k; play.krCi = K.ci; play.krHist = K.hist;   // K7: her picks, for the replay's tags
    M.rallies = M2.rallies; M.sets = M2.sets; M.res = M2.res; M.line = M2.line;
    current.res = M.res; current.sets = M.sets; current.line = M.line;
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
  var TLR = { px: 276 / 16, d: 0.88 / 8, z: 13, lead: 0.8, toss: 0.6, tail: 1.1, zoom: 0.16, cam: 160, walk: 55, gap: 0.7 };
  var TLR_SND = { serve: 'serve', pass: 'bump', dig: 'dig', block: 'block' }, TLR_SAY = { serve: 'serve', pass: 'pass', set: 'set', attack: 'attack', dig: 'dig', block: 'block touch', joust: 'joust at the net' };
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
    // Legend in the replay (Eli, Dec 7): the hit that ends the point and great digs are hero shots
    var lgOf = function (a, e) {
      if (!e) return null; var j = r.ev.indexOf(e), nx = r.ev[j + 1];
      if (a.a === 'serve' && nx && nx.a === 'ace' && !nx.let) return { k: 'ace', big: true, tier: 2 };
      if (a.a === 'attack' && nx && nx.a === 'kill' && !nx.tool && !nx.tch) return { k: 'kill', big: true, tier: 2, fooled: /^(roll|cut|highline)$/.test(e.dir || '') ? nx : null };
      if (a.a === 'block' && !e.cover && j === r.ev.length - 1) return { k: 'stuff', big: true, tier: 2 };
      if ((a.a === 'dig' || a.a === 'pass') && e.great) return { k: e.pancake ? 'pancake' : 'dig', big: true, tier: 2 };
      return null;
    };
    var cue = function (t, fn) { q.push({ t: t, fn: fn }); };
    tl.acts.forEach(function (a, ai) {
      var pl = A[a.s] && A[a.s][a.i]; if (!pl) return;
      var e = EV[ai], mine = a.s === 0 && a.i === me, lg = lgOf(a, e);
      if (lg) { var LT = { t: a.t, lg: lg }; q.push({ t: a.t, hero: LT, fn: function () {} }); }
      if (lg && lg.fooled) {   // the defender the shot beat: a red ?! as it lands
        var lf = null; tl.fl.forEach(function (f) { if (!lf && f.t0 >= a.t - 1e-6) lf = f; });
        var dv = A[1 - a.s] && A[1 - a.s][lg.fooled.ti != null ? lg.fooled.ti : 0];
        if (lf && dv) cue(lf.t0 + lf.T * 0.8, function () { legendHuh(dv); });
      }
      var touch = function (snd, amt, bs) { return function () {
        if (snd) sfx(snd, amt);
        if (a.a !== 'block jump') sayPlay(pName(pl) + ' · ' + (TLR_SAY[a.a] || a.a));
        play.tlr.bs = bs || 'normal'; arena.trail = []; arena.trailC = null; play.tlr.trail = false;
        if (!play.tlr.step && a.a === 'attack' && bs && bs !== 'normal') { play.tlr.trail = true; arena.trailC = FXC[bs]; }   // K7 (5C): every attack's trail in its shot color
        if (lg && !play.tlr.step) { legendHit({ lg: lg }); return; }   // the replay's hero shot (Legend)
        if (mine && a.a !== 'block jump' && !play.tlr.step) showKeyContact([(TLR_SAY[a.a] || a.a).replace(/^./, function (c) { return c.toUpperCase(); }), 'live']);   // steps play straight through (Eli, Dec 7)
      }; };
      if (a.a === 'serve') {
        var ty = (e && e.type) || 'float', sj = { float: 4, jumpfloat: 10, topspin: 14 }[ty] || 0, dr = { topspin: 420, jumpfloat: 300, float: 250 }[ty];
        cue(a.t - TLR.toss, function () { pl.pose = 'ready'; });
        if (dr) cue(a.t - dr / 1000, function () { pl.drawT = arena.clock; pl.big = ty === 'topspin'; });
        if (sj) cue(a.t - lead(sj) / 1000, function () { pl.jump = sj; pl.pose = 'serve'; });
        cue(a.t, function () { pl.swingT = arena.clock; touch('serve', 1, ({ basic: 'lob', sky: 'lob', topspin: 'hard' })[ty] || 'float')(); });
        cue(a.t + 0.5, function () { if (pl.pose === 'serve') pl.pose = 'ready'; });   // landed: she runs in as herself, not in the serve pose (Dec 8)
      } else if (a.a === 'pass' || a.a === 'dig') {
        cue(tlrPrep(tl, a, 0.4), function () { pl.bumpPrepT = arena.clock; });
        cue(a.t, function () { pl.bumpT = arena.clock; touch(e && e.a === 'dig' && !e.free ? 'dig' : 'bump')(); });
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
    return q.sort(function (x, y) { return x.t - y.t; });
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
      if (R.bs === 'hard' || R.trail) { arena.trail.push({ x: b.x, d: b.d, z: b.z }); if (arena.trail.length > 10) arena.trail.shift(); } else if (arena.trail.length) arena.trail.shift();
      var k = 1 - Math.exp(-dt / (R.step ? TLR.cam : FX.camEase)), cg = R.step ? b : kcLead(R, b);   // K7 (2C): the replay's camera leans toward the next touch
      if (!R.cam) R.cam = { x: cg.x, d: cg.d, z: cg.z }; else { R.cam.x += (cg.x - R.cam.x) * k; R.cam.d += (cg.d - R.cam.d) * k; R.cam.z += (cg.z - R.cam.z) * k; }
    }
    while (R.ci < R.cues.length && R.cues[R.ci].t <= R.t) R.cues[R.ci++].fn();
    var lf = tl.fl[tl.fl.length - 1];
    if (!R.landed && lf && R.t >= lf.t0 + lf.T && b) {
      R.landed = true;
      if (b.z < 3) { pressSand(b.x, b.d, 'ball', fxR()); emitSand(b.x, b.d, R.bs === 'hard' ? 40 : 22, R.bs === 'hard' ? 1.45 : 0.95); arena.dust = { x: b.x, d: b.d, t: 0, big: R.bs === 'hard' }; sfx('sand'); }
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
    K.d = d; K.n++; K.at = performance.now(); K.pv = null; K.ans = null;
    K.sel = { tech: d.options.length === 1 ? d.options[0].id : null, aim: null, spot: null, ri: null, zone: null, weak: false, seam: null, hes: false };
    if (d.kind === 'adjust') { K.sel.tech = d.info.dir; if (K.lastTech === d.info.dir && K.lastAim) K.sel.aim = K.lastAim; }
    $('krTitle').textContent = KR_KIND[d.kind] + ' · ' + ((d.player && d.player.name) || 'Bare').split(' ')[0];
    var fbl = $('krLast'); if (fbl) { fbl.textContent = KRV.fb && KRV.fb.txt ? KRV.fb.txt : ''; fbl.hidden = !(KRV.fb && KRV.fb.txt); }
    $('krCtx').textContent = 'Set ' + (pt.set + 1) + ' · ' + sc[0] + '-' + sc[1] + ' · ' + (we ? 'we serve' : 'they serve') + (pt.mp ? ' · match point' : pt.sp >= 0 ? ' · set point' : '');
    var wasHidden = $('krPanel').hidden; $('krPanel').hidden = false;
    if (ST.on && ST.dr) stDrawer(ST.dr); else if (ST.on && wasHidden) stFit();
    if (!ST.on && wasHidden) (LAY() === 'desk' ? $('krPanel') : $('court')).scrollIntoView({ block: LAY() === 'desk' ? 'nearest' : 'start', behavior: krScrollB() });   // phone: the match view first, the panel under it (review fix)
    krRender(); krSettle(K);
    var f = $('krPanel').querySelector('[data-krt]') || $('krCommit');
    if ($('menu').hidden) f.focus({ preventScroll: true });
  }
  function krScrollB() { return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'; }
  // a press in the first moment of a decision is a double click's second half: Commit shows it is off until then (review fix)
  function krSettle(K) {
    var n = K.n; $('krCommit').disabled = true; $('krBack').disabled = true;
    setTimeout(function () { if (play && play.kr === K && K.n === n && K.d) { $('krCommit').disabled = !krReady(); $('krBack').disabled = false; } }, KR_SETTLE);
  }
  function krPct(o, L, cv) {
    return Object.keys(o || {}).filter(function (k) { return o[k] >= 0.05; }).sort(function (a, b) { return o[b] - o[a]; })
      .map(function (k) { var C = cv && cv[k] && KR_COV[cv[k]]; return (C ? '<i class="krcv" style="background:' + C[0] + ';border-color:' + C[1] + '"' + tipA('Coverage', C[2]) + '></i>' : '') + esc(String(L[k] || k).replace(/^\d · /, '')) + ' ' + Math.round(o[k] * 100) + '%'; }).join(' · ');
  }
  function krChip(h, th, t) { return '<span class="kc"' + (th ? tipA(th, t) : '') + '>' + h + '</span>'; }
  function krNm(p) { var n = (p && p.name) || 'Bare'; return esc(/^Opp\b/.test(n) ? n : n.split(' ')[0]); }
  // what she perceives: facts she can see, and her read of the other side (blurred, drawn once)
  function krReadHtml(d) {
    var f = d.info || {}, s = d.see, o = [];
    var rd = s && s.sigma != null ? krChip('Read: ' + (s.sigma <= 0.35 ? 'clear' : s.sigma <= 0.6 ? 'fair' : 'foggy'), 'Your read', 'How clearly she reads the other side: sharper with better Reading, blurrier against disguise. Her read, not the real numbers.') : '';
    if (d.kind === 'receive') { o.push(krChip('Server: <b>' + krNm(d.opponent) + '</b>'), rd); if (s) o.push(krChip('Serves: ' + krPct(s.types, SVL)), krChip('Aims: ' + krPct(s.zones, KR_ZONE))); }
    else if (d.kind === 'serve') { o.push(rd); if (s) s.recv.forEach(function (r, i) { o.push(krChip('<b>' + krNm(play.M.them[i]) + '</b> passes ~' + r.pass + (r.weak.length ? ', struggles with ' + r.weak.map(function (t) { return esc(SVL[t] || t); }).join(', ') : '') + (r.side !== 'none' ? ', weak side ' + esc(r.side) : ''))); }); }
    else if (d.kind === 'set') { o.push(krChip('Pass: ' + (['poor', 'good', 'perfect'][f.q] || 'good'))); if (f.tight) o.push(krChip('tight to the net')); if (f.wet) o.push(krChip('wet ball')); }
    else if (d.kind === 'attack') { o.push(krChip('Set: ' + (KR_SQ[f.sq] || f.sq)), rd); if (s) o.push(krChip('Block: ' + krPct(s.calls, CALLL))); }
    else if (d.kind === 'adjust') o.push(krChip('You see: block ' + (KR_SIDE[f.block] || f.block) + ', defender ' + (KR_SIDE[f.def] || f.def)));
    else if (d.kind === 'defend') { o.push(krChip(f.role === 'block' ? 'You block' : 'You defend')); if (f.role === 'defend') o.push(krChip('Call: ' + esc(String(CALLL[f.call] || f.call).replace(/^\d · /, '')))); o.push(rd); if (s) o.push(krChip('Shots: ' + krPct(s.shots, ATL, krCover(d)))); }
    return o.filter(Boolean).join('');
  }
  function krLab(d, id) { var o = d.options.filter(function (x) { return x.id === id; })[0]; return o ? o.label : id; }
  // where her marker stands when she hasn't moved it: the team's system spot (receive; defend once the call is known)
  function krBase(d) {
    var K = play.kr, f = d.info || {};
    if (d.kind === 'receive') return f.base;
    if (d.kind === 'defend') { var c = f.role === 'defend' ? f.call : K.sel.tech; if (c && f.bases && f.bases[c]) return f.bases[c]; }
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
      var her = e.s === 0 && e.i === K.ci, who = (e.s === 0 ? M.us : M.them)[e.i];
      it.push('<span class="krTk ' + (e.s === 0 ? 'us' : 'them') + (her ? ' her' : '') + '"' + tipA(KR_TK[e.a], krNm(who) + (e.s === 0 ? ' (your team)' : ' (them)')) + '>' + KR_TK[e.a] + '</span>');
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
    return o.join(' · ');
  }
  function krRender() {
    var K = play.kr, d = K.d, s = K.sel, h = '';
    $('krRead').innerHTML = krReadHtml(d);
    $('krOpts').hidden = d.options.length < 2;
    $('krOpts').innerHTML = d.options.map(function (o, j) {
      var m = clamp(o.m || 0, 0, 1), pip = m >= 0.95 ? '●●●' : m >= 0.75 ? '●●○' : '●○○';
      return '<button type="button" class="btn ghost" data-krt="' + esc(o.id) + '" aria-pressed="' + (s.tech === o.id) + '"' + tipA(String(o.label).replace(/^\d · /, ''), (krTip(d, o.id) ? krTip(d, o.id) + '\n\n' : '') + 'Mastery ' + Math.round(m * 100) + '%') + '>' + (j < 9 ? '<b class="kn" aria-hidden="true">' + (j + 1) + '</b>' : '') + esc(KR_SHORT[o.id] || String(o.label).replace(/^\d · /, '')) + '<i aria-hidden="true">' + pip + '</i></button>';
    }).join('');
    if (d.kind === 'serve') {
      var rs = [], hasW = function (r) { return d.aims.some(function (a) { return a.ri === r && a.weak; }); };
      d.aims.forEach(function (a) { if (rs.indexOf(a.ri) < 0) rs.push(a.ri); });
      h = rs.map(function (r) { return '<button type="button" class="btn ghost" data-krr="' + r + '" aria-pressed="' + (s.ri === r) + '">' + krNm(play.M.them[r]) + '</button>'; }).join('') +
        Object.keys(KR_ZONE).map(function (z) { return '<button type="button" class="btn ghost" data-krz="' + z + '" aria-pressed="' + (s.zone === z) + '">' + KR_ZONE[z] + '</button>'; }).join('') +
        (s.ri != null && hasW(s.ri) ? '<button type="button" class="btn ghost" data-krw="1" aria-pressed="' + s.weak + '">Weak side</button>' : '');
    }
    if (d.seam) {   // K4b (Eli, Dec 7, choice 7A): who takes a ball between the two, called before the attack
      var stip = tipA('Seam balls', 'A ball between you and your partner. Mine: you take it. Yours: she does. No call: whoever is closer goes. A call she misses can mean you both go for it, or neither does.');
      h += ['mine', 'yours'].map(function (k) { return '<button type="button" class="btn ghost" data-krs="' + k + '" aria-pressed="' + (s.seam === k) + '"' + stip + '>' + (k === 'mine' ? 'Seam: mine' : 'Seam: yours') + '</button>'; }).join('');
    }
    if (d.hes) h += '<button type="button" class="btn ghost" data-krh="1" aria-pressed="' + !!s.hes + '"' + tipA('Hesitate', 'Hold your swing a beat to watch the defenders commit. They can\'t read you early and you see the court longer, but the swing is a little weaker and a little riskier.') + '>Hesitate</button>';   // K4b (choices 4A, 5A)
    $('krAims').hidden = !h; $('krAims').innerHTML = h;
    if (K.pv && K.pv.key !== krPvKey(K, d)) K.pv = null;   // a what-if is for the pick it was asked about
    var wh = krWhatHtml(K, d); $('krWhat').hidden = !wh; $('krWhat').innerHTML = wh;
    $('krSum').innerHTML = krSum();
    $('krTrack').innerHTML = krTrackHtml(d);
    $('krPanel').classList.toggle('lite', !KRV.trails);   // B1 (Eli, Dec 7): your choices first; her read, the odds and the mastery pips behind More
    var vb = $('krView'); vb.hidden = LAY() === 'desk'; vb.setAttribute('aria-pressed', String(KRV.view === 'match')); $('krTrail').setAttribute('aria-pressed', String(KRV.trails));
    $('krCommit').disabled = !krReady() || performance.now() - (K.at || 0) <= KR_SETTLE;
    $('krReset').disabled = !(s.spot || s.aim || s.zone || s.seam || s.hes || s.ri != null || (s.tech && d.options.length > 1 && d.kind !== 'adjust'));
    krDraw();
    $('krKey').innerHTML = krKeyHtml(d);
  }
  // the block the screen shows: her team's call when she defends, the block she sees when she adjusts, and when she
  // attacks, her read of their block (the darker, the more likely). Each: zone, strength, defending side, hit point.
  function krShades(d) {
    var K = play.kr, f = d.info || {}, s = K.sel, ct = krContact(d), o = [];
    if (!ct) return o;
    if (d.kind === 'defend') {
      var c = f.role === 'block' ? s.tech : f.call, z = c && CALLSET[c] ? CALLSET[c][0] : null;
      if (z && z !== 'none') o.push({ z: z, a: 1, dcs: K.cs[0], hp: ct.p });
    } else if (d.kind === 'adjust') { if (f.block === 'line' || f.block === 'angle') o.push({ z: f.block, a: 1, dcs: K.cs[1], hp: ct.p }); }
    else if (d.see && d.see.calls) {
      var pz = { line: 0, angle: 0 };
      Object.keys(d.see.calls).forEach(function (c2) { var z2 = CALLSET[c2] && CALLSET[c2][0]; if (pz[z2] != null) pz[z2] += d.see.calls[c2]; });
      Object.keys(pz).forEach(function (z3) { if (pz[z3] >= 0.1) o.push({ z: z3, a: Math.min(1, pz[z3] * 1.25), dcs: K.cs[1], hp: ct.p }); });
    }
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
    if (d.kind === 'defend') { var c = f.role === 'block' ? s.tech : f.call; if (c && d.cover) val = d.cover(c, d.area ? s.spot : null); }   // no spot yet: the AI's spot for the call, as the rally plays it
    else if (d.kind === 'adjust' && d.aims) Object.keys(d.aims).forEach(function (t) { tb(f.block === 'line' || f.block === 'angle' ? f.block : 'none', f.def || 'split', t, 1); });
    else if (d.kind === 'attack' && d.aims && d.see && d.see.calls) Object.keys(d.aims).forEach(function (t) { Object.keys(d.see.calls).forEach(function (c2) { var z = CALLSET[c2]; if (z) tb(z[0], z[1], t, d.see.calls[c2]); }); });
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
    var it = function (svg, lab, tip) { o.push('<span' + tipA(lab, tip) + '><svg viewBox="0 0 16 10" width="16" height="10" aria-hidden="true"><rect width="16" height="10" rx="2" fill="#e3c98f"/>' + svg + '</svg>' + lab + '</span>'); };
    if (tl && KRV.trails && tl.fl.some(function (fl) { return fl.t0 < t; })) it('<path d="M1 7 L12 3" stroke="#fff" stroke-width="1.6" stroke-dasharray="2 2"/><path d="M15 2 L10 2 L13 6 Z" fill="#fff"/>', 'Ball so far', 'The ball\'s path this rally up to now: serve, pass, set. The newest flight is brightest, with an arrow where it was heading. It shows what already happened, not where the next ball will go.');
    if (tl && KRV.trails) it('<path d="M1 3 H15" stroke="#1f8fc4" stroke-width="1.6"/><path d="M1 7 H15" stroke="#e2574a" stroke-width="1.6"/>', 'Paths', 'Where each player has run so far this rally: blue for your team, red for theirs.');
    if (K.hist.length && KRV.trails) it('<circle cx="8" cy="5" r="3.2" fill="none" stroke="#1f8fc4" stroke-width="1.4"/>', 'Last decision', 'Where everyone stood at your previous decision.');
    var ghostTip = 'A see-through copy of you stands where you will be. The dashed line runs from where you are now.';
    if (d.area && krCoverZone(d)) {
      it('<rect width="5" height="10" fill="rgba(46,158,91,0.5)"/><rect x="5.5" width="5" height="10" fill="rgba(226,96,60,0.12)"/><rect x="11" width="5" height="10" fill="rgba(226,96,60,0.4)"/>', 'Coverage', 'The sand shows who gets to a placed shot there in time, the quicker of you and your partner: green with time to spare, clear when it is close, red where nobody gets there. Reset shows everywhere you can reach again.');
      it('<circle cx="8" cy="5" r="3.5" fill="rgba(31,143,196,0.5)" stroke="#f2c25b" stroke-width="1.4" stroke-dasharray="1.5 1"/>', 'Your spot', ghostTip);
    } else if (d.area) {
      it('<rect x="2" y="1.5" width="12" height="7" fill="rgba(46,158,91,0.3)" stroke="#1e6e3c" stroke-dasharray="2 1"/>', 'You can reach', 'Where you can get to before the ball does. Tap or drag your marker anywhere inside it.');
      it('<circle cx="8" cy="5" r="3.5" fill="rgba(31,143,196,0.5)" stroke="#f2c25b" stroke-width="1.4" stroke-dasharray="1.5 1"/>', 'Your spot', ghostTip);
    }
    if (d.aims && !Array.isArray(d.aims)) it('<circle cx="8" cy="5" r="3.8" fill="rgba(226,87,74,0.22)" stroke="#a83a22" stroke-width="1.4"/>', 'Shot area', 'Where each shot can land. Tap inside one to aim; tapping a circle also picks that shot.');
    if (d.kind === 'serve') it('<circle cx="5" cy="5" r="2.2" fill="#fffaf0" stroke="#a83a22"/><circle cx="11" cy="5" r="2.2" fill="#e2574a" stroke="#a83a22"/>', 'Serve targets', 'Tap a dot to choose who you serve and where. The red one is your choice.');
    if (krContact(d)) it('<path d="M2 8 L9 4" stroke="#1b2340" stroke-width="1" stroke-dasharray="1.5 1.5"/><circle cx="11" cy="4" r="3" fill="none" stroke="#1b2340" stroke-width="1.4"/><circle cx="11" cy="4" r="0.9" fill="#1b2340"/>', 'Contact', d.kind === 'defend' ? 'Where their hitter will hit the ball from (she gets there while the set is up). The block is drawn from this point.' : 'Where you will hit the ball from (you get there while the set is up). The shot areas and the block are drawn from this point.');
    var sh = krShades(d), away = d.kind === 'defend' && f.role === 'block' && K.sel.spot && K.sel.spot.u > 1.2;
    if (away && sh.length) it('<path d="M2 5 H14" stroke="#1b2340" stroke-width="1.4" stroke-dasharray="2 2"/>', 'No block', 'Your spot is away from the net: you can\'t block from there, so you defend.');
    else if (sh.length) it('<defs><linearGradient id="krBlkG"><stop offset="0" stop-color="#1b2340" stop-opacity="0.75"/><stop offset="1" stop-color="#1b2340" stop-opacity="0"/></linearGradient></defs><path d="M3 3.5 L15 0.5 L15 9.5 L3 6.5 Z" fill="url(#krBlkG)"/><path d="M3 1.5 V8.5" stroke="#1b2340" stroke-width="2.4" stroke-linecap="round"/>', 'Block', (d.kind === 'defend' ? 'Where the blocker\'s hands will be for this call.' : d.kind === 'adjust' ? 'The block you see in the air.' : 'Your read of their block: the darker, the more likely.') + ' The shadow behind the hands is where a hard swing gets stopped: darkest straight behind them, fading where the hands only get a touch.');
    else if (d.kind === 'defend' && (f.role === 'block' ? K.sel.tech : f.call) === 'pull') it('<path d="M2 5 H14" stroke="#1b2340" stroke-width="1.4" stroke-dasharray="2 2"/>', 'No block', 'Pull: the blocker drops off the net, and both of you defend.');
    var cv = krCover(d), seen = {};
    Object.keys(cv).forEach(function (t) { if (krConesOff(d) && cv[t] !== 'block') return; if (d.kind === 'defend' || !K.sel.tech || K.sel.tech === t) seen[cv[t]] = 1; });   // only the shot areas on the court
    var cvTip = d.kind === 'defend' ? { block: 'A hard swing there runs into the block.', cover: 'A defender gets there in time.', part: 'A defender can get there, but not easily.', open: 'Nobody gets there in time: the hitter\'s best chance.' }
      : { block: 'As you read it, their block takes this shot away.', cover: 'As you read it, a defender is there.', part: 'As you read it, a defender can get there, but not easily.', open: 'As you read it, nobody is there: your best chance.' };
    ['block', 'cover', 'part', 'open'].forEach(function (k) {
      if (!seen[k]) return; var C = KR_COV[k];
      it(d.kind === 'defend' ? '<path d="M1 3 Q7 0 13 7" fill="none" stroke="' + KR_ARC[k] + '" stroke-width="1.8"/><ellipse cx="13.5" cy="7.6" rx="1.8" ry="1.1" fill="#78582c"/>' : '<circle cx="8" cy="5" r="3.4" fill="' + C[0] + '" stroke="' + C[1] + '" stroke-width="1.3"/>', C[2], cvTip[k] + (d.kind === 'defend' ? ' One ball path for each of their shots, from the hitter to the mark where it lands; the thicker, the more likely, as you read the hitter.' : ' Shown as a badge on each shot area.'));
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
  // with time to spare, clear when it is close, warm red when nobody gets there. The shot is a roll shot over the block (spShotT's
  // arc), the reach 1.6 m and a blocker who jumped lands first (SP_LAND), as spDigWho counts it. Drawing only.
  function krCoverZone(d) {
    var K = play.kr, s = K.sel, f = d.info || {}, ct = krContact(d), cs0 = K.cs[0];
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
    // pixel per game pixel, their fades dithered, then scaled up sharp; ghosts and labels drawn after stay as they are
    var Vg = g, pxs = krPxs(V), ow = Math.ceil(W / pxs), oh = Math.ceil(H / pxs), pc = KRV.pxc || (KRV.pxc = document.createElement('canvas'));
    if (pc.width !== ow || pc.height !== oh) { pc.width = ow; pc.height = oh; }
    g = pc.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ow, oh); g.setTransform(1 / pxs, 0, 0, 1 / pxs, 0, 0); g.setLineDash([]); g.globalAlpha = 1;
    if (V.top) {   // the overhead court (phone), in pixels: sand with a grain, the court, its lines and the net
      g.fillStyle = '#c4a466'; g.fillRect(0, 0, W, H);
      var a0 = P(-8, 4); g.fillStyle = '#e3c98f'; g.fillRect(a0[0], a0[1], 16 * S, 8 * S);
      var gr0 = 1234567; for (var gi = 0; gi < ow * oh / 14; gi++) { gr0 = (gr0 * 1103515245 + 12345) & 0x7fffffff; var gx = gr0 % ow; gr0 = (gr0 * 1103515245 + 12345) & 0x7fffffff; var gy = gr0 % oh; g.fillStyle = gi % 3 ? 'rgba(150,118,62,0.35)' : 'rgba(255,240,200,0.45)'; g.fillRect(gx * pxs, gy * pxs, pxs, pxs); }   // the same grain every frame
      g.strokeStyle = '#fffaf0'; g.lineWidth = Math.max(pxs, 2 * u); g.strokeRect(a0[0], a0[1], 16 * S, 8 * S);
      g.strokeStyle = '#1b2340'; g.lineWidth = Math.max(pxs, 3 * u); line(P(0, 4.5), P(0, -4.5));
    }
    // the area she can reach (receive: anywhere on her court; defend: what her legs allow before the hit)
    var A = d.area, c0 = K.cs[0], c1 = K.cs[1], CZ = krCoverZone(d);
    if (CZ) {   // the sand tinted by coverage, in 0.5 m patches (the pixel pass makes them chunky)
      var sg0 = spS(c0), st = 0.5;
      for (var cx = 0; cx < 8; cx += st) for (var cy = -4; cy < 4; cy += st) {
        var sl = CZ.slack(sg0 * (cx + st / 2), cy + st / 2), tz = sl > 0 ? Math.min(1, sl / 0.4) : Math.max(-1, (sl + 0.15) / 0.5);
        if (tz > -0.05 && tz < 0.08) continue;   // a close call: the sand as it is
        var q0 = P(sg0 * cx, cy), q1 = P(sg0 * (cx + st), cy), q2 = P(sg0 * (cx + st), cy + st), q3 = P(sg0 * cx, cy + st);
        g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.lineTo(q2[0], q2[1]); g.lineTo(q3[0], q3[1]); g.closePath();
        g.fillStyle = tz > 0 ? 'rgba(46,158,91,' + (0.1 + 0.32 * tz).toFixed(3) + ')' : 'rgba(226,96,60,' + (0.06 - 0.2 * tz).toFixed(3) + ')'; g.fill();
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
      // one shape, one fade (Eli, Dec 7: "one solid gradient"), feathered: ten lanes stacked, narrowest on top, so it
      // darkens toward the middle and the edges melt into the sand
      [0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.94, 1].map(function (f2) { return [(0.8 - pen) * f2, 0.12]; }).forEach(function (w) {
        if (w[0] <= 0) return;
        var q = [], n = 12, k2;   // each edge in steps, kept on the court (from a hitter close to the net the lines fan out wide)
        for (k2 = 0; k2 <= n; k2++) { var xa = x0 + (x1 - x0) * k2 / n; q.push(P(xa, clamp(yAt(bp.y - w[0], xa), -4, 4))); }
        for (k2 = n; k2 >= 0; k2--) { var xb = x0 + (x1 - x0) * k2 / n; q.push(P(xb, clamp(yAt(bp.y + w[0], xb), -4, 4))); }
        var gr = g.createRadialGradient(hc[0], hc[1], 0, hc[0], hc[1], hr), al = w[1] * (0.35 + 0.65 * B.a);
        gr.addColorStop(0, 'rgba(27,35,64,' + al.toFixed(3) + ')'); gr.addColorStop(0.4, 'rgba(27,35,64,' + (al * 0.45).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(27,35,64,0)');
        g.beginPath(); q.forEach(function (p2, k2) { if (k2) g.lineTo(p2[0], p2[1]); else g.moveTo(p2[0], p2[1]); }); g.closePath(); g.fillStyle = gr; g.fill();
      });
      var h0 = P(bp.x, bp.y - 0.45, 2.35), h1 = P(bp.x, bp.y + 0.45, 2.35); g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,250,240,' + (0.35 + 0.4 * B.a).toFixed(3) + ')'; g.lineWidth = 7 * u; line(h0, h1);   // a light rim, so the hands read on any sprite
      g.strokeStyle = 'rgba(27,35,64,' + Math.min(1, 0.3 + 0.7 * B.a).toFixed(3) + ')'; g.lineWidth = 4 * u; line(h0, h1); g.lineCap = 'butt';
    });
    // their shots (defense; Eli, Dec 8, picks 5 and 6: cones are for the block, the ball gets arcs): a ball path from the
    // contact to where each shot lands, coloured by what meets it there, thicker the likelier as she reads the hitter, and a
    // ball mark in the sand where it lands. The least likely are drawn first.
    var cov = krCover(d), ctC = krContact(d);
    if (d.kind === 'defend' && ctC) Object.keys(cov).filter(function (t) { return !krConesOff(d) || cov[t] === 'block'; }).map(function (t) { return { t: t, pr: d.see && d.see.shots ? d.see.shots[t] || 0 : 0.15 }; }).sort(function (a, b) { return a.pr - b.pr; }).forEach(function (o) {
      var t = o.t, q = spShotPt(K.cs[0], ctC.p.y, t), nx = cov.line && cov.highline ? (t === 'line' ? -0.35 : t === 'highline' ? 0.35 : 0) : 0, C = KR_COV[cov[t]];
      var ex = q.x + spS(K.cs[0]) * nx, ey = q.y, dx = ex - ctC.p.x, dy = ey - ctC.p.y, L = Math.sqrt(dx * dx + dy * dy) || 1, hw = SWINGS.indexOf(t) >= 0 ? 0.8 : 0.6, px = -dy / L * hw, py = dx / L * hw;
      var z0 = ctC.p.z || 2.9, bump = SWINGS.indexOf(t) >= 0 ? 0.25 : t === 'roll' || t === 'highline' ? 2.2 : 1.1, arc = [];   // hard swings fly flat, placed shots loop over the block
      for (var j = 0; j <= 16; j++) { var fj = j / 16; arc.push(P(ctC.p.x + dx * fj, ctC.p.y + dy * fj, z0 * (1 - fj) + bump * 4 * fj * (1 - fj))); }
      var path = function () { g.beginPath(); arc.forEach(function (pa, k3) { if (k3) g.lineTo(pa[0], pa[1]); else g.moveTo(pa[0], pa[1]); }); g.stroke(); };
      var al = 0.55 + 0.45 * Math.sqrt(o.pr), lw = Math.max(2 * pxs, (2 + 4 * Math.sqrt(o.pr)) * u * pxs / 2);   // at least two game pixels wide g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,250,240,' + (0.6 * al).toFixed(3) + ')'; g.lineWidth = lw + 2 * pxs; path();   // a light edge so it reads on sand and shadow
      g.globalAlpha = al; g.strokeStyle = KR_ARC[cov[t]]; g.lineWidth = lw; path(); g.globalAlpha = 1; g.lineCap = 'butt';
      krBallMark(g, P, pxs, ex, ey, al);
    });
    // where her shots can go (attack), or the serve targets
    if (d.aims && !Array.isArray(d.aims)) Object.keys(d.aims).forEach(function (id) {
      var Ar = d.aims[id], cm = spP(c1, Ar.u, Ar.v), on = s.tech === id;
      if (s.tech && !on) return;
      var c3 = P(cm.x, cm.y), e3 = P(cm.x + Ar.r, cm.y), f3 = P(cm.x, cm.y + Ar.r), r3 = Math.max(Math.abs(e3[0] - c3[0]) + Math.abs(e3[1] - c3[1]), Math.abs(f3[0] - c3[0]) + Math.abs(f3[1] - c3[1])) || 1;
      var gt = g.createRadialGradient(c3[0], c3[1], 0, c3[0], c3[1], r3); gt.addColorStop(0, on ? 'rgba(226,87,74,0.5)' : 'rgba(226,87,74,0.3)'); gt.addColorStop(1, on ? 'rgba(226,87,74,0.12)' : 'rgba(226,87,74,0.04)');   // tinted sand, warm in the middle
      g.setLineDash([pxs, pxs]); circ(cm.x, cm.y, Ar.r, gt, on ? 'rgba(168,58,34,0.95)' : 'rgba(168,58,34,0.6)', Math.max(pxs, on ? 2 * u : 1.5 * u) / u); g.setLineDash([]);   // a dotted rim: where she can tap
      var Cv = cov[id] && KR_COV[cov[id]], rr = Ar.r * 0.7071;   // her coverage read, as a badge on the circle's rim
      if (Cv) dot(P(cm.x + rr, cm.y + rr), 4.5, cov[id] === 'open' ? '#fbe3dc' : Cv[0], Cv[1], 1.5);
    });
    if (d.kind === 'serve') d.aims.forEach(function (a) {
      if (a.weak && a.zone !== 'line') return;
      var on = s.zone === a.zone && s.ri === a.ri && (a.zone !== 'line' || !!a.weak === !!s.weak), mine = s.ri == null || s.ri === a.ri;
      var am = spP(c1, a.u, a.v); krBallMark(g, P, pxs, am.x, am.y, on ? 1 : mine ? 0.45 : 0.15);   // a ball mark, hers darkest (Eli, Dec 8)
      if (on) { var ac = P(am.x, am.y); g.fillStyle = '#e2574a'; [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(function (o) { g.fillRect(ac[0] + o[0] * pxs - pxs / 2, ac[1] + o[1] * pxs * 0.7 - pxs / 2, pxs, pxs); }); }   // and four red corner pixels round her pick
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
    krPixelOut(g, ow, oh); g = Vg; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(pc, 0, 0, ow * pxs, oh * pxs); g.restore();
    if (mm) krGhostMe(V, K, mm);   // Eli, Dec 8, pick 2: a ghost of her where she will stand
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
  $('krPanel').addEventListener('mouseover', function (e) {   // G2c (Eli, Dec 7): point at an outcome to play it as the ghost
    var K = play && play.kr, b = e.target.closest && e.target.closest('[data-krg]'); if (!K || !K.pv || !b || K.pv.g === +b.dataset.krg) return;
    K.pv.g = +b.dataset.krg; K.pv.t0 = performance.now();
    Array.prototype.forEach.call($('krWhat').querySelectorAll('[data-krg]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  });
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
    if (b.dataset.krs) { s.seam = s.seam === b.dataset.krs ? null : b.dataset.krs; krRender(); }
    if (b.dataset.krh) { s.hes = !s.hes; krRender(); }
    if (b.id === 'krWhatBtn') { krWhat(); return; }
    if (b.dataset.kra != null) { K.ans = b.dataset.kra || null; if (K.pv) krWhat(); else krRender(); return; }
    if (b.dataset.krg != null && K.pv) { K.pv.g = +b.dataset.krg; K.pv.t0 = performance.now(); krRender(); }
  });
  addEventListener('resize', function () { if (play && play.kr && play.kr.d) krDraw(); });
  // her choice as the decision takes it, from what is selected on the screen
  function krChoice(d, s) {
    var ch = {};
    if (s.tech) ch.tech = s.tech;
    if (d.kind === 'serve') { if (s.zone && s.ri != null) ch.aim = s.ri + ':' + s.zone + (s.weak ? ':w' : ''); }
    else if (s.aim) ch.aim = { u: s.aim.u, v: s.aim.v };
    if (s.spot) ch.spot = { u: s.spot.u, v: s.spot.v };
    if (s.seam) ch.seam = s.seam;
    if (d.hes) ch.hes = !!s.hes;
    return ch;
  }
  /* ---------- Key Rallies K5 (Eli, Dec 7, choices 2B, 2C and 3B): "what if" ---------- */
  // Before she commits she can try her pick, and say what she thinks they will do (their shot, their block, a fake, their
  // serve). The engine plays 24 copies of the rally from here (krPredict), from her read, and the screen shows how they went
  // (facts only, rule 15) and a ghost of the most common one on the court. Nothing in the real rally changes.
  var KR_PN = 24;
  function krAnsOf(d) {
    var s = d.see || {}, srt = function (o) { return Object.keys(o || {}).filter(function (k) { return o[k] > 0; }).sort(function (a, b) { return o[b] - o[a]; }); };
    var nm = function (L) { return function (k) { return { id: k, label: String(L[k] || k).replace(/^\d · /, '') }; }; };
    if (d.kind === 'defend' && s.shots) return { key: 'shots', lab: 'Their shot', opts: srt(s.shots).map(function (k) { return { id: k, label: KR_DIR[k] || k }; }) };
    if (d.kind === 'attack' && s.calls) return { key: 'calls', lab: 'Their block', opts: srt(s.calls).map(nm(CALLL)) };
    if (d.kind === 'receive' && s.types) return { key: 'types', lab: 'Their serve', opts: srt(s.types).map(nm(SVL)) };
    if (d.kind === 'adjust') return { key: 'fake', lab: 'Their block', opts: [{ id: 'seen', label: 'as you see it' }, { id: 'fake', label: 'a fake' }] };
    return null;
  }
  function krPvKey(K, d) { return JSON.stringify([K.n, krChoice(d, K.sel), K.ans]); }
  function krWhat() {
    var K = play && play.kr, d = K && K.d; if (!d || !K.src) return;
    var A = krAnsOf(d), f = null; if (A && K.ans) { f = {}; f[A.key] = K.ans; }
    var pick = krPickPt(d, K.sel), res = krPredict(K.src, K.drv.kr.log, d, krChoice(d, K.sel), { n: KR_PN, force: f });
    var G = {}, order = [], won = 0, lost = 0;
    res.runs.forEach(function (run, j) {
      var all = run.r ? run.r.ev : run.d.ev, tl = run.r ? run.r.tl : run.d.now && run.d.now.tl;
      var o = krOutcome(K, { kind: d.kind, ev: d.ev.length, t: d.now ? d.now.t || 0 : 0, pt: pick }, all, tl, 0) || { txt: '' };
      var txt = (o.txt || '').replace(/ [\d.]+ m from your [a-z]+\./g, '.').replace(/ It (came|went|landed)\./g, '').trim() || 'The rally went on.';   // distances differ in every copy
      txt += run.end === 'won' ? ' Point won.' : run.end === 'lost' ? ' Point lost.' : '';
      if (run.end === 'won') won++; else if (run.end === 'lost') lost++;
      if (!G[txt]) { G[txt] = { txt: txt, n: 0, runs: [], good: o.good }; order.push(txt); }
      G[txt].n++; G[txt].runs.push({ tl: tl, ball: o.ball, good: run.end === 'won' ? true : run.end === 'lost' ? false : o.good });
    });
    var groups = order.map(function (t) { return G[t]; }).sort(function (a, b) { return b.n - a.n; });
    K.pv = { key: krPvKey(K, d), ok: res.ok, n: res.runs.length, won: won, lost: lost, groups: groups, g: 0, pick: pick, t0: performance.now() };
    krRender();
    var pv = $('krWhat').querySelector('.krPv'); if (pv) pv.scrollIntoView({ block: 'nearest', behavior: krScrollB() });   // above the Commit bar (review fix)
  }
  function krWhatHtml(K, d) {
    var A = krAnsOf(d), h = '';
    if (A) h += '<div class="krAns" role="group" aria-label="' + esc(A.lab) + '"><span class="mini"' + tipA('What if they...', 'Say what you think they will do, and the what-if plays it that way. Your read: what she reads of them decides it.') + '>What if · ' + esc(A.lab.toLowerCase()) + ':</span>' +
      '<button type="button" class="btn ghost" data-kra="" aria-pressed="' + !K.ans + '">your read</button>' +
      A.opts.map(function (o) { return '<button type="button" class="btn ghost" data-kra="' + esc(o.id) + '" aria-pressed="' + (K.ans === o.id) + '">' + esc(o.label) + '</button>'; }).join('') + '</div>';
    var P = K.pv;
    if (P) {
      var on = P.n - P.won - P.lost, pc = function (x) { return Math.round(x / Math.max(1, P.n) * 100) + '%'; };
      h += '<div class="krPv" aria-live="polite"><div class="mini"' + tipA('What if', P.n + ' tries of this pick from here, played from her read of them, not from what they really have planned. Nothing here changes the real rally.') + '><b>What if</b> · ' + (on >= P.n * 0.8 ? 'goes on ' + pc(on) + ' · won ' + pc(P.won) + ' · lost ' + pc(P.lost) : 'won ' + pc(P.won) + ' · lost ' + pc(P.lost) + (on ? ' · goes on ' + pc(on) : '')) + '</div>' +
        P.groups.slice(0, 4).map(function (gr, j) { return '<button type="button" class="btn ghost krPg ' + (gr.good === true ? 'up' : gr.good === false ? 'dn' : '') + '" data-krg="' + j + '" aria-pressed="' + (P.g === j) + '"' + tipA('Ghost', 'Show this one as a ghost on the court.') + '>' + esc(gr.txt) + ' <b class="num">' + gr.n + '</b></button>'; }).join('') +
        (P.groups.length > 4 ? '<span class="mini">+' + (P.groups.length - 4) + ' more</span>' : '') + '</div>';
    }
    return h;
  }
  // the ghost: the copy's players (rings) and ball, looping from her decision to the end of that copy
  // her ghost at the spot she picked: her own sprite, see-through, on the match view; a see-through dot on the overhead court
  function krGhostMe(V, K, q) {
    var g = V.g, u = V.u, pl = arena && arena.sides[0] && arena.sides[0][K.ci];
    if (!V.top && V.tf && mqOn()) {
      var A = tlrPt({ cs: V.cs }, { x: q.x, y: q.y, z: 0 }), pr = proj(A.x, A.d, 0), F = V.tf;
      g.save(); g.setTransform(F[0], F[1], F[2], F[3], F[4], F[5]); g.globalAlpha = 0.5;
      mqDraw(g, Math.round(pr.x), Math.round(pr.y), pl ? mqSlot(pl) : K.ci, 'ready', arena.flip ? -1 : 1, performance.now(), null, true);
      g.restore(); return;
    }
    var c = V.P(q.x, q.y), nm = (play.M.us[K.ci] && play.M.us[K.ci].name) || 'Bare';
    g.save(); g.globalAlpha = 0.55; g.beginPath(); g.arc(c[0], c[1], 11 * u, 0, Math.PI * 2); g.fillStyle = '#1f8fc4'; g.fill();
    g.setLineDash([3 * u, 2 * u]); g.strokeStyle = '#f2c25b'; g.lineWidth = 2.5 * u; g.stroke(); g.setLineDash([]);
    g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(11 * u) + 'px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm.charAt(0).toUpperCase(), c[0], c[1] + 1);
    g.restore();
  }
  // the pixel pass's dither: each see-through pixel's strength rounded to quarters along a 4x4 ordered (Bayer) pattern
  var KR_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function krPixelOut(c, w, h) {
    var im = c.getImageData(0, 0, w, h), a = im.data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var i = (y * w + x) * 4 + 3, v = a[i]; if (v && v < 255) a[i] = Math.min(255, Math.round(Math.floor(v / 255 * 4 + KR_BAYER[(y & 3) * 4 + (x & 3)] / 16) / 4 * 255)); }
    c.putImageData(im, 0, 0);
  }
  function krGhostPaint(V, K, d) {
    var P = K.pv, gr = P && P.groups[P.g], run = gr && gr.runs[0], tl = run && run.tl; if (!tl || !tl.acts.length) return;
    var g = V.g, u = V.u, t0 = d.now && d.now.tl ? d.now.t || 0 : 0, la = tl.acts[tl.acts.length - 1], fz = tl.fl[tl.fl.length - 1];
    var t1 = Math.max(la.t, fz ? fz.t0 + fz.T : 0) + 0.2, span = Math.max(0.5, t1 - t0), cyc = span + 0.9;
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches, a = still ? span : ((performance.now() - P.t0) / 1000) % cyc, t = t0 + Math.min(span, a);
    var dot = function (p, r, fill, stroke, lw) { g.beginPath(); g.arc(p[0], p[1], r * u, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = (lw || 2) * u; g.stroke(); } };
    g.save(); g.setLineDash([3 * u, 2 * u]);
    if (!V.top && V.tf && mqOn()) krGhostFigs(V, K, tl, t);   // G1a, G4b, G5a (Eli, Dec 7): the players themselves, see-through, on the match view
    else for (var s2 = 0; s2 < 2; s2++) for (var i2 = 0; i2 < 2; i2++) {
      var q = spPosAt(tl, s2, i2, t), her = s2 === 0 && i2 === K.ci;
      dot(V.P(q.x, q.y), her ? 11 : 9, s2 === 0 ? 'rgba(31,143,196,0.3)' : 'rgba(226,87,74,0.3)', her ? '#f2c25b' : s2 === 0 ? '#1f8fc4' : '#e2574a', 2.5);
    }
    g.setLineDash([2 * u, 3 * u]); g.lineWidth = 1.5 * u; g.strokeStyle = 'rgba(255,255,255,0.8)';
    tl.fl.forEach(function (f) {   // the ball's flights so far in the ghost
      if (f.t0 + f.T < t0 || f.t0 > t) return; var a0 = Math.max(0, t0 - f.t0), Tt = Math.min(f.T, t - f.t0); g.beginPath();
      for (var j = 0; j <= 12; j++) { var b = spAt(f, a0 + (Tt - a0) * j / 12), pb = V.P(b.x, b.y, b.z); if (j) g.lineTo(pb[0], pb[1]); else g.moveTo(pb[0], pb[1]); }
      g.stroke();
    });
    g.setLineDash([]);
    var bl = spBallAt(tl, t) || (fz ? spAt(fz, fz.T) : null);
    if (bl) { var gb = V.P(bl.x, bl.y, bl.z || 0); dot(gb, 6, 'rgba(255,250,240,0.7)', '#1b2340', 2); }
    if (a >= span && run.ball) dot(V.P(run.ball.x, run.ball.y), 9, null, run.good === true ? '#2e9e5b' : run.good === false ? '#e2574a' : '#fffaf0', 3);   // where it went, as in the feedback
    g.restore();
  }
  // the ghost players: each one's own atlas sprite at about half strength, where the copy has her at time t, in the pose of
  // what she is doing then (a contact, a jump, running or ready), facing the net. Looks only; drawn on the overlay.
  var KR_GPOSE = { serve: 'contact', pass: 'pass', dig: 'pass', set: 'set', attack: 'contact', block: 'block', 'block jump': 'block', joust: 'block' };
  function krGhostFigs(V, K, tl, t) {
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
    figs.forEach(function (o) { g.globalAlpha = o.her ? 0.6 : 0.45; mqDraw(g, o.X, o.Y, o.ci, o.pose, o.f, now, null, o.her); });
    g.restore();
  }
  function krCommit() {
    var K = play && play.kr, d = K && K.d; if (!d || !krReady()) return;
    var s = K.sel, ch = krChoice(d, s);
    if (d.kind === 'attack' || d.kind === 'adjust') { K.lastTech = ch.tech; K.lastAim = ch.aim || null; }
    K.hist.push({ t: d.now ? d.now.t || 0 : 0, form: d.now && !d.now.tl ? d.now.form : null, kind: d.kind, ev: d.ev.length, pt: krPickPt(d, s), lbl: kcPickLbl(d, ch) });
    KRV.fb = null;
    K.d = null; krOverOff();
    if (!ST.on && LAY() !== 'desk') { var cr = $('court').getBoundingClientRect(); if (cr.top < 0 || cr.bottom > innerHeight) $('court').scrollIntoView({ block: 'start', behavior: krScrollB() }); }   // phone: watch the step it leads to (review fix)
    if (K.drv.commit(d, ch)) krNext();
  }
  function startPlayback(M) {
    try { boardFaces(M); } catch (e) {}
    paused = false; if ($('pauseBtn')) { $('pauseBtn').setAttribute('aria-pressed', 'false'); $('pauseBtn').textContent = 'Pause'; }
    krHide(); $('krSkip').hidden = true; musPlay('match'); $('gpPanel').hidden = true; $('gpBtn').setAttribute('aria-expanded', 'false');
    loopId++; lastTs = 0; ambStop(); ambStart(M.env && M.env.beach, M.env && M.env.str);
    play = { M: M, ri: 0, segs: null, si: 0, t: 0, seg: null, from: null, to: null, wait: 0, done: false, lastSet: -1, legend: scene().hype === 'legend' };   // Legend: Visuals > Hype (Eli, Dec 7: in career too)
    arena.cut = null; legendReset();
    $('coachStatus').textContent = '';
    $('live').open = window.innerWidth > 560;
    arena.flip = false; arena.env = M.env; BGV = { venue: (M.env && M.env.venue) || 'beach', tod: (M.env && M.env.tod) || null }; $('envTxt').textContent = envText(M.env); updTO();
    $('feed').innerHTML = ''; $('feed2').innerHTML = ''; $('feed').classList.remove('done'); xpInit();
    var OPI = current && current.plan && current.plan.opp && OPP_ID[current.plan.opp.id];
    if (OPI) addFeed('<div class="setline idnline"' + tipA('Scouting: ' + OPI.n, OPI.d + ' Counter: ' + OPI.tip) + '>Scouting: <b>' + esc(OPI.n) + '</b> <span class="mini">(hover or tap for the counter)</span></div>');
    $('result').hidden = true; $('live').hidden = false; renderLive(M, -1); boardUpd(M, -1); setMorale([0, 0]); sayPlay(' '); sayCall('');
    var myId = loopId;
    requestAnimationFrame(function (ts) { tick(ts, myId); });
  }
  var lastTs = 0;
  function tick(ts, id) {
    if (!play || id !== loopId) return;
    var playSpeed = speed;
    if (play.tlr && !play.tlr.step) playSpeed = Math.min(playSpeed, 1);   // a key rally replay plays at normal speed at most; its steps at the match's speed (Eli, Dec 7)
    var flight = play.seg || (play.segs && play.segs[play.si]);
    if (flight && flight.keyFlight && play.keyAction && play.keyAction.motion) {
      var approach = play.seg === flight ? play.t / flight.dur : 0;
      playSpeed = Math.max(playSpeed, 1.25);   // key rally live play: no slow motion (Eli, Dec 8); cinema is for the replay
    }
    if (play.tlr && play.tlr.step) playSpeed = Math.max(playSpeed, 1.25);   // a step runs at full speed or a bit faster
    if (play.legend && !play.tlr && speed < 8 && play.segs && play.si >= play.segs.length - 2) { var rSP = play.M.rallies[play.ri]; if (rSP && rSP.sp >= 0) playSpeed = Math.min(playSpeed, 0.45); }   // Legend: the last touches of a set or match point in slow motion
    playSpeed = kcPace(playSpeed);   // K7: slow motion on her touches, the turning point and a close line call
    playSpeed = legendPace(playSpeed);   // Legend: bullet time before a hero shot
    var noStop = (play.tlr && play.tlr.step) || (flight && flight.keyFlight);   // no freeze-frames while a key rally plays live
    var dt = paused || (!noStop && arena.hitstop && ts < arena.hitstop) ? 0 : Math.min(64, lastTs ? ts - lastTs : 16) * playSpeed; lastTs = ts;
    var held = !!(play.kr && play.kr.d && !play.tlr);   // a key rally decision is up: the players' clock stops, so the moment holds (Dec 8)
    arena.clock = (arena.clock || 0) + (held ? 0 : dt);
    var dts = dt / 1000, n = Math.max(1, Math.ceil(dts / 0.016)), h = dts / n;
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) {
      pl.vx = pl.vx || 0; pl.vd = pl.vd || 0; pl.jh = pl.jh || 0; pl.vz = pl.vz || 0;
      if (pl.jump > 0 && !pl.air) { pl.air = true; pl.vz = Math.sqrt(2 * GRAV * pl.jump); }
      if (pl.pose === 'dive' && !pl.diveOn) { pl.diveOn = true; pl.diveT0 = arena.clock; pl.diveLanded = false; pl.divePush = false; var ddx = pl.tx - pl.x; pl.diveDir = Math.abs(ddx) > 5 ? Math.sign(ddx) * (arena.flip ? -1 : 1) : 0; }
      var de = pl.diveOn ? arena.clock - pl.diveT0 : 1e9;
      if (pl.diveOn && de > 950 && pl.pose !== 'dive') pl.diveOn = false;
      if (held) return;
      if (play && play.tlr) { tlrActor(pl, dt, n, h); return; }   // Key Rallies K3R: the replay places everyone
      // movement: accelerate smoothly toward the spot, cruise, then ease in to a stop (one 2D vector, so diagonals stay even)
      if (!play || !play.swAt) { if (pl.side === 0 && pl.tx > NETX - 3) pl.tx = NETX - 3; else if (pl.side === 1 && pl.tx < NETX + 3) pl.tx = NETX + 3; }
      var DS = 138, vmx = de < 460 ? 300 : 165, acc = de < 460 ? 2200 : 950;
      if (de >= 460 && pl.sprint && arena.clock < pl.sprint) { vmx = 230; acc = 1500; }   // all-out chase on a scramble
      // read, then move: a new spot means a beat of reaction first, then a run paced to get there just before the ball,
      // instead of sprinting the instant the ball leaves the hand and waiting at the spot
      var sg0 = play && play.seg, mvd = pl._ltx == null ? 99 : Math.abs(pl.tx - pl._ltx) + Math.abs(pl.td - pl._ltd) * DS;
      if (sg0 && !(play && play.swAt) && mvd > 10) {
        var rem = Math.max(120, sg0.dur - play.t), quick = pl.diveOn || pl.pose === 'dive' || pl.apr || pl.air || pl.pose === 'serve';
        if (!(pl.reactUntil && arena.clock < pl.reactUntil)) { var rd0 = pl.p ? clamp(290 - ((pl.p.def || 50) - 50) * 2.2 - ((pl.p.mental || 50) - 50) * 0.6, 150, 360) : 240; pl.reactUntil = quick || pl._ltx == null ? 0 : arena.clock + Math.min(rd0, rem * 0.35); pl._otx = pl._ltx; pl._otd = pl._ltd; }
        pl.arrBy = quick ? 0 : arena.clock + rem - Math.min(170, rem * 0.2);
      }
      if (!sg0) { pl.reactUntil = 0; pl.arrBy = 0; }
      pl._ltx = pl.tx; pl._ltd = pl.td;
      var reacting = pl.reactUntil && arena.clock < pl.reactUntil && pl._otx != null, ptx = reacting ? pl._otx : pl.tx, ptd = reacting ? pl._otd : pl.td;
      var sandy = arena.fmt !== 6, spd0 = Math.sqrt(pl.vx * pl.vx + pl.vd * pl.vd * DS * DS), gap0 = Math.sqrt(Math.pow(pl.tx - pl.x, 2) + Math.pow((pl.td - pl.d) * DS, 2));
      // sand: the first step is heavy (feet sink before they push), so a standing player gets going slowly and kicks sand back
      if (sandy && spd0 < 12 && gap0 > 6 && !pl.air && !pl.diveOn && (pl.startT == null || arena.clock - pl.startT > 420)) { pl.startT = arena.clock; emitSand(pl.x, pl.d, 5, 0.65, -Math.sign(pl.tx - pl.x)); pressSand(pl.x, pl.d, 'step', fxR()); }
      // legs get heavy deep in a long rally, and a little over a long match
      if (sandy && de >= 460 && play && play.segs) vmx *= (1 - clamp((play.si - 10) * 0.012, 0, 0.16)) * (1 - clamp(play.ri / 420, 0, 0.06));
      if (pl.ritual && pl.ritual.jump && !pl.ritual.jumped && arena.clock >= pl.ritual.from) { pl.ritual.jumped = true; pl.jump = pl.ritual.jump; }
      // everyone shades a little toward the ball's side of the court, so nobody stands frozen between contacts
      var free = arena.ball && pl.pose !== 'set' && pl.pose !== 'serve' && !pl.diveOn;
      var shd = free ? clamp((arena.ball.d - ptd) * 0.24, -0.08, 0.08) : 0;   // a dive is a fast lunge, then the sand slows you down
      // track the ball's flight on your own side: drift under it a little instead of waiting for your cue
      var own = arena.ball && ((pl.side === 0 && arena.ball.x < NETX) || (pl.side === 1 && arena.ball.x > NETX));
      var shx = free && own && arena.ball.z > 18 && !reacting ? clamp((arena.ball.x - ptx) * 0.1, -7, 7) : 0;
      // live feet: in a rally nobody stands flat-footed. Little shuffles around the spot, re-picked every half second or so
      // live feet: in a rally nobody stands flat-footed. A smooth, never-repeating sway around the spot (no stop-start)
      var live = play && play.segs && free && !pl.air && pl.pose !== 'block', ph = (pl.hx || 0) * 0.37 + pl.side * 2.1, tt = arena.clock / 1000;
      pl.liveA = clamp((pl.liveA || 0) + (live ? 1 : -1) * dts * 2.5, 0, 1);   // eases in and out so nothing snaps
      var jx = pl.liveA * (6 * Math.sin(tt * 2.3 + ph) + 3 * Math.sin(tt * 4.1 + ph * 1.7)), jd = pl.liveA * (0.03 * Math.sin(tt * 1.9 + ph * 2.3) + 0.015 * Math.sin(tt * 3.7 + ph)), tgx = ptx + shx + jx;
      if (pl.side === 0 && tgx > NETX - 3 && !(play && play.swAt)) tgx = NETX - 3; else if (pl.side === 1 && tgx < NETX + 3 && !(play && play.swAt)) tgx = NETX + 3;
      var AP = pl.apr;
      if (AP && (pl.air || pl.diveOn || arena.clock > AP.t1 + 60)) AP = pl.apr = null;
      if (AP && arena.clock >= AP.t0 && dts > 0) {
        var au = clamp((arena.clock - AP.t0) / Math.max(1, AP.t1 - AP.t0), 0, 1), ae2 = au < 0.8 ? 0.86 * Math.pow(au / 0.8, 1.5) : 0.86 + 0.14 * (1 - Math.pow(1 - (au - 0.8) / 0.2, 2)), ox2 = pl.x, od2 = pl.d;   // accelerate, then brake on the last two steps
        pl.x = AP.x0 + (AP.x1 - AP.x0) * ae2; pl.d = AP.d0 + (AP.d1 - AP.d0) * ae2; pl.vx = (pl.x - ox2) / dts; pl.vd = (pl.d - od2) / dts; AP.e = ae2;
        pl.stride = (pl.stride || 0) + Math.abs(pl.x - ox2);
        var stN = Math.min(AP.n, Math.floor(ae2 * AP.n + 1e-4));
        if (stN > AP.last) { AP.last = stN; if (sandy && stN > 0) { pressSand(pl.x, pl.d, 'step', fxR()); emitSand(pl.x, pl.d, stN >= AP.n - 1 ? 5 : 2, stN >= AP.n - 1 ? 0.7 : 0.45, -Math.sign(AP.x1 - AP.x0)); } }
      }
      else for (var i = 0; i < n; i++) {
        var mdx = tgx - pl.x, mdd = (ptd + shd + jd - pl.d) * DS, dist = Math.sqrt(mdx * mdx + mdd * mdd);
        var vcap = vmx; if (pl.arrBy && arena.clock < pl.arrBy && !reacting && dist > 4) vcap = clamp(dist / Math.max(0.08, (pl.arrBy - arena.clock) / 1000) * 1.12 + 18, 45, vmx);   // paced run
        var spd = Math.min(vcap, Math.sqrt(2 * acc * dist) * 0.85), wx = dist > 0.05 ? mdx / dist * spd : 0, wd = dist > 0.05 ? mdd / dist * spd : 0;
        var ax = wx - pl.vx, ad = wd - pl.vd * DS, am = Math.sqrt(ax * ax + ad * ad), lim = acc * h;
        if (am > lim) { ax *= lim / am; ad *= lim / am; }
        pl.vx += ax; pl.vd += ad / DS;
        pl.x += pl.vx * h; pl.d += pl.vd * h;
        pl.stride = (pl.stride || 0) + Math.sqrt(pl.vx * pl.vx + pl.vd * pl.vd * DS * DS) * h;
        if (pl.air) { pl.jh += pl.vz * h; pl.vz -= GRAV * h; if (pl.jh <= 0) { pl.jh = 0; pl.vz = 0; pl.air = false; pl.jump = 0; pl.landT = arena.clock; } }
      }
      // braking hard in sand: the feet slide and spray sand forward
      var spd1 = Math.sqrt(pl.vx * pl.vx + pl.vd * pl.vd * DS * DS);
      if (sandy && !pl.air && !pl.diveOn && (pl.prevSpd || 0) > 70 && (pl.prevSpd - spd1) / Math.max(dts, 0.001) > 520 && (pl.skidT == null || arena.clock - pl.skidT > 260)) { pl.skidT = arena.clock; emitSand(pl.x, pl.d, 9, 0.85, Math.sign(pl.vx || 0)); pressSand(pl.x, pl.d, 'skid', fxR()); }
      pl.prevSpd = spd1;
      sandFx(pl, dt);
    }); });
    stepParts(dts); stepSparks(dts);
    if (arena.dust) { arena.dust.t += dt / 80; if (arena.dust.t > 6) arena.dust = null; }
    if (!play.done) step(dt);
    drawScene();
    if (play && play.kr && play.kr.d && (KRV.mv || play.kr.pv)) krDraw();   // the overlay follows the match view's camera every frame
    else if (KRV.hold) krHoldDraw();
    if (play && !(play.done && !arena.dust)) requestAnimationFrame(function (t) { tick(t, id); }); else lastTs = 0;
  }
  function step(dt) {
    if (play.keyContact && performance.now() < play.keyContact.stopUntil) return;
    if (play.kr) { if (play.tlr && play.tlr.step) tlrStep(dt); return; }   // a key rally is being planned: only its step clips move
    var M = play.M;
    if (play.wait > 0) {
      if (play.swAt && (arena.clock || 0) >= play.swAt) { play.swAt = 0; arena.flip = !arena.flip; arena.fade = performance.now(); arena.sides.forEach(function (sd) { sd.forEach(function (pl) { pl.tx = pl.hx; pl.td = pl.hd; }); }); }
      play.wait -= dt; return;
    }
    if (play.tlr) { tlrStep(dt); return; }
    if (!play.segs) {
      if (play.krReq) { play.krReq = false; if (krCan()) { krStart(); return; } krBtnUpd(); }
      var r = M.rallies[play.ri];
      if (!r) { if (play.replay) replayDone(); else finish(); return; }
      if (r.set !== play.lastSet) { play.lastSet = r.set; arena.msg = 'SET ' + (r.set + 1); play.wait = 900; addFeed('<div class="setline">Set ' + (r.set + 1) + '</div>'); updTO(); return; }
      if (r.to >= 0 && !r.toShown) {
        r.toShown = true; arena.msg = 'TIMEOUT'; play.wait = 2200; addFeed('<div class="setline">Timeout: ' + esc(r.to === 0 ? $('usName').textContent : $('themName').textContent) + '</div>');
        if (r.to === 0 && !play.replay && seenShow(M, play.ri)) play.wait += 1500;
        var ckT = arena.clock || 0;
        arena.sides.forEach(function (sd, si) { sd.forEach(function (pl, j) {
          pl.tx = NETX + (si === 0 ? -1 : 1) * (52 + j * 10); pl.td = 1.09 + (j % 2) * 0.03; pl.pose = 'idle';
          pl.ritual = si === r.to ? { pose: j === 0 ? 'point' : 'hips', from: ckT + 900, until: ckT + 2100, f: j === 0 ? 1 : -1 } : { pose: 'knees', from: ckT + 1000, until: ckT + 1900 };
        }); });
        if (arena.sides[r.to] && arena.sides[r.to][0]) setTimeout(function () { say(arena.sides[r.to][0], fxOne(['Reset.', 'Breathe.', 'Next ball.', 'Serve the seam.', 'Line is open.'])); }, 450);
        return;
      }
      arena.msg = '';
      if (tlrOk(r) && r.kr > 0 && !kcWorth(r)) { endRally(); krBtnUpd(); return; }   // a ball that just went out isn't replayed (Eli, Dec 7): the last step showed it
      if (tlrOk(r)) { tlrStart(r); krBtnUpd(); return; }   // the replay runs from the next frame; its end calls endRally once (tlrEnd)
      setRallySegments(r);
      krBtnUpd();
    }
    if (!play.seg) {
      if (play.si >= play.segs.length) { endRally(); return; }
      var s = play.segs[play.si++]; play.seg = s; play.t = 0;
      if (s.pre) s.pre();
      if (s.keyStart && !play.keyAction) showKeyAction(s.keyStart);
      play.from = s.from ? s.from() : null; play.to = s.to ? s.to() : null;
      if (play.from) arena.ball = { x: play.from.x, d: play.from.d, z: play.from.z };
      if (!arena.trail) arena.trail = [];
      arena.bs = s.bs || 'normal'; if (arena.bs !== 'hard') arena.trail = []; play.lastDot = -999;
      if (s.lg && play.legend) legendHit(s);
      if (s.say) sayPlay(s.say);
      if (s.snd && speed < 8) { sfx(s.snd, s.sndA); if (s.snd === 'spike' || s.snd === 'shot') { play.nAtk = (play.nAtk || 0) + 1; if (play.nAtk >= 3) sfx('build', Math.min(1.6, 0.6 + 0.25 * (play.nAtk - 3)) * (SND.crowd || 1)); } }
    }
    var sg = play.seg; play.t += dt;
    if (sg.track && sg.to && play.to) { var nt = sg.to(); play.to = nt; }   // the ball meets the blocker's hands wherever they end up
    var k = Math.min(1, play.t / sg.dur);
    if (play.from && play.to) {
      var to = play.to;
      arena.ball = { x: play.from.x + (to.x - play.from.x) * k, d: play.from.d + (to.d - play.from.d) * k, z: Math.max(0, play.from.z + (to.z - play.from.z) * k + (sg.h || 0) * 4 * k * (1 - k)) };
      if (sg.wob && k < 0.97) { var wb = Math.sin(k * Math.PI); arena.ball.x += Math.sin(play.t / 52) * 2.4 * wb; arena.ball.d += Math.cos(play.t / 75) * 0.025 * wb; }   // shanked ball knuckles
      arena.ball.x += windX(sg, k);
      if (sg.bs === 'float' && k < 0.95) { var wa = Math.sin(k * Math.PI); arena.ball.d += Math.sin(play.t / 34) * 0.04 * wa; arena.ball.z += Math.sin(play.t / 50) * 3.2 * wa; }
      if (sg.bs === 'hard') { arena.trail.push({ x: arena.ball.x, d: arena.ball.d, z: arena.ball.z }); if (arena.trail.length > 10) arena.trail.shift(); }
      else if (sg.bs && sg.bs !== 'normal' && play.t - (play.lastDot || 0) >= 30) { play.lastDot = play.t; arena.path.push({ x: arena.ball.x, d: arena.ball.d, z: arena.ball.z, t0: performance.now(), bs: sg.bs }); }
    } else if (arena.trail.length) arena.trail.shift();
    if (sg.cues) sg.cues.forEach(function (c) { if (c.done) return; var ca = typeof c.at === 'function' ? c.at() : c.at; if (play.t >= (ca < 0 ? sg.dur + ca : ca)) { c.done = true; c.fn(); } });
    if (k >= 1) {
      if (sg.post) sg.post();
      if (sg.keyResult) showKeyContact(sg.keyResult);
      if (sg.dust && arena.ball && arena.ball.z < 2) { pressSand(arena.ball.x, arena.ball.d, 'ball', fxR()); emitSand(arena.ball.x, arena.ball.d, sg.small ? 12 : sg.bs === 'hard' ? 40 : 22, sg.small ? 0.7 : sg.bs === 'hard' ? 1.45 : 0.95); if (speed < 8) sfx('sand', sg.small ? 0.6 : 1); }
      if (sg.sndEnd && speed < 8) sfx(sg.sndEnd);
      if (sg.dust && arena.ball) arena.dust = { x: arena.ball.x, d: arena.ball.d, t: 0, big: !!sg.impact };
      if (sg.impact) arena.shake = performance.now();
      if (sg.boom && arena.ball) { var nB2 = performance.now(); arena.shakeBig = nB2; arena.hitstop = nB2 + FX.stopBoom; (arena.rings = arena.rings || []).push({ x: arena.ball.x, d: arena.ball.d, t0: nB2, big: true }); emitSand(arena.ball.x, arena.ball.d, 46, 2.1); emitSand(arena.ball.x, arena.ball.d, 20, 0.7); pressSand(arena.ball.x, arena.ball.d, 'dive', fxR()); if (speed < 8) sfx('boom', sg.boomA || 1); }
      arena.bs = 'normal';
      play.seg = null;
    }
  }
  function setRallySegments(r) {
    play.segs = buildSegs(r, null, r.ev.length);
    play.si = 0; play.seg = null;
  }
  function setMorale(tm) {
    [['morUs', tm[0]], ['morThem', tm[1]]].forEach(function (m) {
      var el = $(m[0]); el.style.width = Math.round((m[1] + 1) / 2 * 100) + '%';
      el.style.backgroundColor = m[1] > 0.15 ? 'var(--good)' : m[1] < -0.15 ? 'var(--leg)' : 'var(--sand)';
      var ve = $(m[0] + 'V'); if (ve) ve.textContent = (m[1] > 0.15 ? 'High ' : m[1] < -0.15 ? 'Low ' : 'Even ') + Math.round((m[1] + 1) / 2 * 100);
    });
  }
  /* ---- scoreboard extras: serve, timeouts, point ladder, score bug on the court, player tips. Read-only: nothing here changes a result ---- */
  function boardUpd(M, idx, ended) {
    var r = idx >= 0 ? M.rallies[idx] : null, sv = -1;
    if (ended) sv = -1; else if (r) sv = r.win; else if (!ended) { var f0 = M.rallies[0] && M.rallies[0].ev.filter(function (e) { return e.a === 'serve'; })[0]; if (f0) sv = f0.s; }
    var to = r && r.state && r.state.to ? r.state.to : [0, 0];
    [['usMeta', 0], ['themMeta', 1]].forEach(function (q) {
      var el = $(q[0]); if (!el) return;
      el.innerHTML = (sv === q[1] ? '<span class="sv"' + tipA('Serving', 'This team has the serve. Beach volleyball is rally scoring: whoever wins the point serves next.') + '>&#9679; Serving</span>' : '') +
        '<span class="tos"' + tipA('Timeout', 'One timeout per team per set. A full dot is still available, an empty one is used.') + '>TO ' + (to[q[1]] ? '&#9675;' : '&#9679;') + '</span>';
    });
    var sc = r ? r.score : [0, 0], nm = function (id, d) { var t = $(id) ? $(id).textContent.trim() : d; return esc((t || d).slice(0, 3).toUpperCase()); };
    var bug = $('sbug'); if (bug) bug.innerHTML = '<b>' + nm('usName', 'US') + '</b><span class="num">' + sc[0] + ' - ' + sc[1] + '</span><b>' + nm('themName', 'OPP') + '</b><i>S' + ((r ? r.set : 0) + 1) + '</i>';
    var tk = $('ticker'); if (tk) tk.dataset.sv = sv;
    var lad = $('pointStrip');
    if (lad) {
      var h = '', ls = -1;
      for (var i = 0; i <= idx; i++) { var q = M.rallies[i]; if (q.set !== ls) { if (ls >= 0) h += '<span class="gap"></span>'; ls = q.set; } h += '<i class="lw' + q.win + '"' + tipA('Rally', 'Set ' + (q.set + 1) + ', ' + q.score[0] + '-' + q.score[1]) + '></i>'; }
      lad.innerHTML = h; lad.hidden = idx < 0;
    }
    if (r) [['usFaces', 0], ['themFaces', 1]].forEach(function (q) {
      var fs = $(q[0]) ? $(q[0]).querySelectorAll('.face') : [];
      Array.prototype.forEach.call(fs, function (c, i) {
        var E = r.box[q[1]][i], p = (q[1] ? M.them : M.us)[i]; if (!E || !p) return;
        c.removeAttribute('title'); c.setAttribute('data-tiph', (p.name || 'Bare')); c.setAttribute('data-tip', E.k + ' kills, hitting ' + hitPct(E) + ', ' + E.dig + ' digs, ' + E.blk + ' blocks, ' + E.ace + ' aces, ' + (E.ae + E.se) + ' errors so far.');
      });
    });
  }
  function roofPw(r, x) { var bl = arena.sides[x.s] && arena.sides[x.s][x.i], at = r.ev[r.ev.indexOf(x) - 1]; return bl ? clamp((((bl.p && bl.p.block) || 40) - 22) / 50, 0, 1) * (at && at.soft ? 0.55 : 1) : 0; }
  // Key Rallies K4c follow-up (Eli, Dec 6): "What we've seen", the player's scouting note at her own timeouts and at side
  // switches in doubles. Only what her team could see on court this match (the same events the players' memory keeps,
  // iqMemAdd), never the other side's plan or ratings. Read-only: draws no dice and changes nothing.
  var SEEN_N = 3, SEEN_CALL = { line: 'took line', fake3: 'took line', angle: 'took angle', fake4: 'took angle', pull: 'pulled off the net' };
  function seenNote(M, upto) {
    if ((current && current.hlView) || !M || !M.us || M.us.length !== 2 || !M.them || M.them.length !== 2 || !(upto > 0)) return '';
    var mem = {}, out = [], nm = function (s, i) { var T = s ? M.them : M.us; return anNm(M, s, 0) === anNm(M, s, 1) ? T[i].name || 'Bare' : anNm(M, s, i); };   // full names when first names match
    iqMemAdd(mem, [].concat.apply([], M.rallies.slice(0, upto).map(function (r) { return r.ev || []; })));
    var get = function (kind, s, i) { return (mem[kind] && mem[kind][s + ':' + i]) || null; };
    var top = function (o, lab) {   // "5 of 8 cross swing, 2 cut shot": the two most common, with the total
      var ks = Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }), n = 0; ks.forEach(function (k) { n += o[k]; });
      return n < SEEN_N ? null : { n: n, txt: o[ks[0]] + ' of ' + n + ' ' + lab(ks[0]) + (ks[1] ? ', ' + o[ks[1]] + ' ' + lab(ks[1]) : '') };
    };
    [0, 1].forEach(function (i) {   // their hitters
      var t = top(get('shot', 1, i) || {}, function (k) { return (ATL[k] || k).toLowerCase(); });
      if (t) out.push('<b>' + esc(nm(1, i)) + '</b> attacks: ' + t.txt);
    });
    [0, 1].forEach(function (i) {   // their blockers, by where the block ended up (a fake shows one side, then takes the other)
      var c = get('call', 1, i); if (!c) return;
      var o = {}, fk = (c.fake3 || 0) + (c.fake4 || 0);
      Object.keys(c).forEach(function (k) { var w = SEEN_CALL[k] || k; o[w] = (o[w] || 0) + c[k]; });
      var t = top(o, function (k) { return k; }); if (t) out.push('<b>' + esc(nm(1, i)) + '</b> blocking our swings: ' + t.txt + (fk ? ' (' + fk + (fk === 1 ? ' fake' : ' fakes') + ')' : ''));
    });
    var rc = [0, 1].map(function (i) { var p = get('pass', 0, i); return p ? p.n : 0; });   // who they serve
    if (rc[0] + rc[1] >= SEEN_N + 1) out.push('Their serves: ' + rc[0] + ' at ' + esc(nm(0, 0)) + ', ' + rc[1] + ' at ' + esc(nm(0, 1)));
    var pr = [0, 1].map(function (i) { var p = get('pass', 1, i); return p && p.n >= SEEN_N ? { n: p.n, v: p.sum / p.n + 1 } : null; });   // their passing, on the 0 to 3 scale of the PR column
    if (pr[0] && pr[1]) out.push('Their passing: ' + esc(nm(1, 0)) + ' ' + pr[0].v.toFixed(1) + ' (' + pr[0].n + '), ' + esc(nm(1, 1)) + ' ' + pr[1].v.toFixed(1) + ' (' + pr[1].n + ')');
    if (!out.length) return '';
    return '<div class="setline seennote"><span' + tipA("What we've seen", 'What your team has seen the other side do this match, counted from the rallies so far. It is not their plan, and they can change. Passing uses the 0 to 3 scale of the PR column.') + ">What we've seen</span>" +
      out.map(function (x) { return '<span class="mini">' + x + '</span>'; }).join('') + '</div>';
  }
  function seenShow(M, upto) { var h = seenNote(M, upto); if (h) addFeed(h); return !!h; }
  // Legend (the Hype test, Eli Dec 6: choices A and B): a cut-in for the play that ended the point, read from the rally's
  // events. Looks only: nothing here draws match dice or changes a result.
  function legendCut(r, run) {
    var ev = r.ev, last = null, k, P = function (s, i) { return arena.sides[s] && arena.sides[s][i]; };
    for (k = ev.length - 1; k >= 0 && !last; k--) if (ev[k].a === 'ace' || ev[k].a === 'kill' || (ev[k].a === 'block' && !ev[k].cover) || ev[k].a === 'serr' || ev[k].a === 'aerr') last = ev[k];
    var big = '', who = null, tag = '', atk = null, tech = false;
    if (last && last.a === 'ace') { big = 'ACE!'; who = P(ev[0].s, ev[0].i); }
    else if (last && last.a === 'kill') { for (k = ev.indexOf(last) - 1; k >= 0 && !atk; k--) if (ev[k].a === 'attack') atk = ev[k]; if (atk && atk.shot !== 'free') { who = P(atk.s, atk.i); big = atk.shot === 'swing' && !atk.soft ? 'KILL!' : 'PUT AWAY'; } }
    else if (last && last.a === 'block') { who = P(last.s, last.i); big = 'STUFF!'; }
    var nA = ev.filter(function (x) { return x.a === 'attack'; }).length;
    if (!big && nA >= 4) big = 'WHAT A RALLY';
    var p = who && who.p, press = r.sp >= 0 || r.mp;
    if (p && last.a === 'block' && spk(p, 'eraser')) { tag = SPEC.eraser.n.toUpperCase() + ' · ' + SPEC.eraser.ab; tech = true; }
    else if (p && atk && (atk.shot === 'shot' || atk.soft) && spk(p, 'magician')) { tag = SPEC.magician.n.toUpperCase() + ' · ' + SPEC.magician.ab; tech = true; }
    else if (/Lost Cause/.test(r.text || '')) { tag = SPEC.hound.n.toUpperCase() + ' · ' + SPEC.hound.ab; tech = true; }
    else if (/steals the momentum back/.test(r.text || '')) { tag = SPEC.thief.n.toUpperCase() + ' · ' + SPEC.thief.ab; tech = true; }
    else if (p && press && abM(p, 'clutch') > 0) tag = 'CLUTCH';
    else if (press && last && (last.a === 'serr' || last.a === 'aerr')) { var er = last.a === 'serr' ? P(ev[0].s, ev[0].i) : null; if (!er) for (k = ev.indexOf(last) - 1; k >= 0 && !er; k--) if (ev[k].a === 'attack') er = P(ev[k].s, ev[k].i); if (er && er.p && er.p.trait === 'nervous') { tag = 'NERVES'; who = er; } }
    var gdg = ev.filter(function (x) { return x.a === 'dig' && x.great && x.s === r.win; }).pop(), gdp = gdg && P(gdg.s, gdg.i);
    if (!tag && gdp) { tag = (gdg.pancake ? 'PANCAKE' : 'GREAT DIG') + (gdp === who ? '' : ' · ' + pName(gdp).toUpperCase()); if (!big) big = 'DEFENSE!'; }   // Legend: the dig that kept the point alive (Eli, Dec 7)
    if (!tag && run >= 3) tag = 'ON FIRE · ' + run + ' STRAIGHT';
    if (!big && !tag) return false;
    arena.cut = { t0: performance.now(), big: big || (r.mp ? 'MATCH POINT WON' : r.sp >= 0 ? 'SET POINT WON' : 'POINT'), sub: who ? pName(who) : '', tag: tag, side: r.win, press: !!press, still: LEGEND.still, tech: tech,
      p: who && who.p, pside: who ? who.side : r.win,
      react: (press || performance.now() - LEGEND.heroT < 4000) ? (arena.sides[1 - r.win] || []).slice(0, 2).map(function (pl) { return { p: pl.p, side: pl.side }; }) : [] };
    return true;
  }
  function endRally() {
    var M = play.M, r = M.rallies[play.ri], run = 0, cutOn = false;   // cutOn: Legend's card is up, so it's the only banner (review fix)
    if (play.krFeed) { play.krFeed.forEach(addFeed); play.krFeed = null; }
    for (var rj = play.ri; rj >= 0 && M.rallies[rj].win === r.win && M.rallies[rj].set === r.set; rj--) run++;   // current scoring run
    if (play.replay) run = 0;
    var lgR = play.legend || (r.kr != null && !play.replay);   // a key rally ends with Legend's card too (Eli, Dec 7)
    if (lgR) legendEnd(r, run);
    if (r.mor) {
      setMorale(r.mor.tm);
      arena.sides.forEach(function (sd, si) { sd.forEach(function (pl, i) { pl.mor = r.mor.ps[si][i]; }); });
      (r.lifts || []).forEach(function (l) { var pl = arena.sides[l.s][l.i]; pl.liftAt = performance.now(); sayCall(pName(pl) + ' fires the team up'); });
      (r.drags || []).forEach(function (l) { arena.sides[l.s][l.i].dragAt = performance.now(); });
    }
    $('score').textContent = r.score[0] + ' - ' + r.score[1];
    var done = M.sets.filter(function (s, i) { return i < r.set; }).map(function (s) { return s[0] + '-' + s[1]; });
    $('setsTxt').textContent = 'Set ' + (r.set + 1) + (done.length ? ' · ' + done.join(', ') : '');
    boardUpd(M, play.ri);
    if (!play.replay) addRallyLogs(r, play.ri, M); else if (play.replay.hl) hlLog(r, play.ri, M);
    if (r.win === 0) arena.cheer = performance.now();
    if (!play.replay) renderLive(M, play.ri);
    play.ri++; play.segs = null; play.nAtk = 0; play.wait = play.replay ? 700 : 950;
    if (play.keyContact) play.wait = Math.max(play.wait, (play.keyContact.at + KEY_HOLD - performance.now()) * speed);
    play.keyAction = null;
    arena.ref = { pose: 'point', f: ((r.win === 0) !== !!arena.flip) ? -1 : 1, until: (arena.clock || 0) + 1000 };
    if (speed < 8) {
      var bigS = r.ev.filter(function (x) { return x.a === 'attack'; }).length >= 3 || r.ev.some(function (x) { return x.a === 'ace' || x.a === 'joust' || (x.a === 'block' && !x.cover && roofPw(r, x) >= 0.5) || (x.a === 'kill' && x.tool); }), nearS = r.ev.some(function (x) { return (x.a === 'aerr' && (x.close || x.ant)); });
      setTimeout(function () { sfx('whistle', 0.6); }, 120);
      if (nearS) { sfx('ooh', 0.8); arena.crowdOoh = performance.now(); }
      arena.crowdPt = { t: performance.now(), side: r.win, big: !!bigS || run >= 4 };
      var runA = run >= 3 ? 1 + Math.min(0.8, (run - 2) * 0.2) : 1;   // the crowd gets louder with every point of a run
      if (lgR && legendCut(r, run)) { cutOn = true; play.wait = Math.max(play.wait, 1500); sfx('cheer', 0.5 * (SND.crowd || 1)); if (arena.cut.tag) setTimeout(function () { sfx('clap', 0.9 * (SND.crowd || 1)); }, 300); }   // Legend: the crowd gets louder too
      sfx('cheer', (r.win === 0 ? 0.8 : 0.45) * (bigS ? 1.6 : 1) * runA * (SND.crowd || 1)); if (bigS || run >= 4) sfx('clap', 0.8 * runA * (SND.crowd || 1)); if (run >= 5) setTimeout(function () { sfx('chant', 0.9 * (SND.crowd || 1)); }, 700);
    }
    if (arena.fmt !== 6 && !r.sw) {
      var ck2 = arena.clock || 0, wS = arena.sides[r.win], lS = arena.sides[1 - r.win];
      var nAtk = r.ev.filter(function (x) { return x.a === 'attack'; }).length, bigP = nAtk >= 3 || r.ev.some(function (x) { return x.a === 'ace' || x.a === 'joust' || (x.a === 'block' && !x.cover && roofPw(r, x) >= 0.5) || (x.a === 'dig' && x.great); });
      if (wS.length === 2) {
        var a5 = wS[0], b5 = wS[1], mx5 = (a5.x + b5.x) / 2, md5 = (a5.d + b5.d) / 2, sg5 = a5.side === 0 ? -1 : 1;
        mx5 = NETX + sg5 * clamp(Math.abs(mx5 - NETX), 30, 110);
        a5.tx = mx5; a5.td = clamp(md5 - 0.06, 0.1, 0.9); b5.tx = mx5; b5.td = clamp(md5 + 0.06, 0.1, 0.9);
        var rit = bigP ? 'block' : 'five', fr5 = ck2 + 380;
        a5.ritual = { pose: rit, from: fr5, until: fr5 + 520, jump: bigP ? 6 : 0 }; b5.ritual = { pose: rit, from: fr5, until: fr5 + 520, jump: bigP ? 6 : 0 };
        if (bigP && !cutOn) say(fxR() < 0.5 ? a5 : b5, fxOne(['Yes!', "Let's go!", 'Come on!']));
        // a stuff gets its moment: the blocker stays at the net flexing, the partner runs up for the leaping high five
        var stE = r.ev.filter(function (x) { return x.a === 'block' && !x.cover; })[0], stAtk = stE ? r.ev[r.ev.indexOf(stE) - 1] : null;
        var stBl = stE && arena.sides[stE.s] && arena.sides[stE.s][stE.i], stPw = stBl ? clamp((((stBl.p && stBl.p.block) || 40) - 22) / 50, 0, 1) * (stAtk && stAtk.soft ? 0.55 : 1) : 0;
        if (stE && stBl && stPw >= 0.5) {
          var bp5 = arena.sides[stE.s][stE.i], op5 = bp5 === a5 ? b5 : a5;
          bp5.tx = bp5.x; bp5.td = bp5.d; bp5.ritual = { pose: 'flex', from: ck2, until: ck2 + 1000 };
          op5.tx = bp5.x + sg5 * 9; op5.td = clamp(bp5.d + (op5.d < bp5.d ? -0.07 : 0.07), 0.08, 0.92); op5.sprint = ck2 + 700; op5.ritual = { pose: 'block', from: ck2 + 1050, until: ck2 + 1600, jump: 7 };
          play.wait = Math.max(play.wait, 1750);
        }
      }
      lS.forEach(function (pl) { if (pl.dove) pl.ritual = { pose: 'brush', from: ck2 + 250, until: ck2 + 1150 }; else if (nAtk >= 3) pl.ritual = { pose: 'knees', from: ck2 + 200, until: ck2 + 1200 }; else if (fxR() < 0.35) pl.ritual = { pose: 'hips', from: ck2 + 200, until: ck2 + 900 }; });
      if (nAtk >= 4) wS.forEach(function (pl) { if (pl.ritual) pl.ritual.until += 0; });
      // the partner's personality shows up between points
      var pt = arena.sides[0].filter(function (pl) { return !pl.p.isEli && pl.p.trait; })[0];
      if (pt && !cutOn && fxR() < 0.3) { var TR = pt.p.trait, lost = r.win !== 0, Lx = null;
        if (TR === 'fiery') Lx = lost ? (run >= 2 ? ['LET\'S GO! Wake up!', 'Come ON!', 'Our ball. Next one!'] : null) : ['YES!', 'That\'s us!'];
        else if (TR === 'steady') Lx = lost ? ['Next ball.', 'All good. Reset.', 'Breathe.'] : ['Nice.', 'Good, keep it simple.'];
        else if (TR === 'nervous') Lx = lost ? ['Sorry...', 'My bad.', 'Ugh.'] : (r.sp >= 0 ? ['Okay okay okay...'] : null);
        else if (TR === 'hype') Lx = lost ? (run >= 2 ? ['Noooo!', 'Come on, ref!'] : null) : ['YEAAAH!', 'Let\'s GOOO!', 'Too easy!'];
        else if (TR === 'critic') Lx = lost ? ['Come on, Lily.', 'Talk to me!', 'That has to go.'] : ['Better.', 'That\'s what we drilled.'];
        if (Lx) say(pt, fxOne(Lx)); }
      // a run: the team that's bleeding points huddles up and slaps hands; the crowd gets into it
      if (run >= 3 && lS.length === 2) {
        var h1 = lS[0], h2 = lS[1], hx5 = (h1.x + h2.x) / 2, hd5 = (h1.d + h2.d) / 2;
        h1.tx = hx5 - (h1.side === 0 ? -3 : 3); h1.td = clamp(hd5 - 0.05, 0.1, 0.9); h2.tx = hx5 - (h2.side === 0 ? -3 : 3); h2.td = clamp(hd5 + 0.05, 0.1, 0.9);
        h1.ritual = { pose: 'five', from: ck2 + 550, until: ck2 + 950 }; h2.ritual = { pose: 'five', from: ck2 + 550, until: ck2 + 950 };
        if (!cutOn) say(h1, fxOne(['Shake it off.', 'Next one.', 'Reset. We got this.', 'One at a time.', 'Breathe.']));
        if (!(r.sp >= 0) && !cutOn) arena.msg = run + '-0 RUN';
        play.wait = Math.max(play.wait, 1300);
      }
    }
    if (r.sw) { arena.msg = r.tto ? 'TECHNICAL TIMEOUT' : 'SWITCH SIDES'; play.swAt = (arena.clock || 0) + (r.tto ? 1300 : 850); play.wait = r.tto ? 2900 : 2100; arena.sides.forEach(function (sd, si) { sd.forEach(function (pl, j) { pl.tx = NETX + (si === 0 ? -1 : 1) * (7 + j * 8); pl.td = 1.1 + j * 0.05; pl.ritual = null; pl.pose = 'idle'; }); }); addFeed('<div class="setline">' + (r.tto ? 'Technical timeout at 21 points, then switch sides' : 'Switch sides') + '</div>'); if (!play.replay && seenShow(M, play.ri + 1)) play.wait += 1500; }
    if (play.planReq && play.ri) { play.planReq = false; liveReplan(); }
    if (play.toReq) { play.toReq = false; liveTimeout(); }
    if (play.fireReq) { play.fireReq = false; liveFire(); }
    updTO();
    if (arena.ball) arena.ball.z = 0;
    arena.trail = [];
  }
  function renderLive(M, idx) {
    var zero = function (ps) { return ps.map(function () { return { k: 0, ae: 0, att: 0, ace: 0, se: 0, blk: 0, dig: 0, ast: 0, sre: 0, rec: 0, sa: 0, sg: 0, bhe: 0, sva: 0, pr: 0, prn: 0, nf: 0, oht: 0, gd: 0 }; }); };
    var b = idx >= 0 ? M.rallies[idx].box : [zero(M.us), zero(M.them)];
    var ei = Math.max(0, M.us.findIndex(function (p) { return p.isEli; })), E = b[0][ei];
    var done = M.rallies.slice(0, idx + 1), uw = done.filter(function (r) { return r.win === 0; }).length;
    var D = { Kills: STD.K, 'Hit%': STD['Hit%'], Aces: STD.Ace, Blocks: STD.Blk, Digs: STD.Dig, Assists: STD.Ast, 'Good sets': STD['Set%'], 'Handling calls': STD.BHE, 'Serve misses': STD.SE, 'Serves in': STD['Srv%'], 'Hit errors': STD.E, 'SR errors': STD.SRE, 'Pass rating': STD.PR, 'Net faults': STD.NF },
      tile = function (x) { var d = D[x[0]]; return '<div' + (d ? tipA(x[0], d) : '') + '><b class="num">' + x[1] + '</b>' + x[0] + '</div>'; },
      key = [['Kills', E.k], ['Hit%', hitPct(E)], ['Digs', E.dig], ['Hit errors', E.ae]],
      rest = [['Aces', E.ace], ['Blocks', E.blk], ['Assists', E.ast], ['Good sets', setPct(E)], ['Handling calls', E.bhe], ['Serve misses', E.se], ['Serves in', servePct(E)], ['SR errors', E.sre], ['Pass rating', passRt(E)], ['Net faults', E.nf || 0]],
      head = '<span class="label">' + esc(M.us[ei].name || 'Bare') + "'s line · " + done.length + ' rallies played, you won ' + uw + '</span>',
      full = '<div class="line">' + key.concat(rest).map(tile).join('') + '</div><span class="label">' + esc($('usName').textContent) + '</span>' + boxTable(M.us, b[0]) +
        '<span class="label">' + esc($('themName').textContent) + '</span>' + boxTable(M.them, b[1]);
    $('liveBody').innerHTML = head + '<div class="line key">' + key.map(tile).join('') + '</div><details class="lmore"><summary>All numbers and the box score</summary>' + full + '</details>';
    if ($('feed3')) $('feed3').innerHTML = head + full;
  }
  function addRallyLogs(r, i, M) {
    if (r.kr != null || r.ev.some(function (e) { return !!e.coached; })) {
      addFeed('<div class="' + (r.win === 0 ? 'us' : 'them') + ' hl" data-ri="' + i + '">' + r.score[0] + '-' + r.score[1] + ' · ' + esc(r.text) + '</div>');
    }
    addFeed2(pbpHtml(r, i, M)); xpShow(i);
  }
  function addFeed2(h) { var f = $('feed2'); f.insertAdjacentHTML('beforeend', h); if (!f.hidden) f.scrollTop = f.scrollHeight; }
