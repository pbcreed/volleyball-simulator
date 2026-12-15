  /* ---------- Key rally panel: the choices, the court markers and how she picks (computer and phone) ---------- */
  function krHide() {
    KRV.hold = null; krOverOff();
    var b = $('krPanel'); KRV.drag = false; if (!b || b.hidden) return;
    if (b.contains(document.activeElement)) { STUI.mute = true; $('pauseBtn').focus({ preventScroll: true }); STUI.mute = false; }   // moving focus off the bar doesn't call the controls up
    b.hidden = true; if (ST.on) requestAnimationFrame(stFit);   // a frame later, so the point's last stretch (started right after) keeps the raised court (stKr)
  }
  function krShow(d) {
    var K = play.kr, pt = K.drv.point(), sc = pt.spotScore || [0, 0], we = d.ev.length ? d.ev[0].s === 0 : d.kind === 'serve';
    K.d = d; K.n++; K.at = performance.now(); K.pv = null; K.wr = -1;
    KRV.blk = null;
    K.sel = { tech: d.options.length === 1 ? d.options[0].id : null, aim: null, spot: null, ri: null, zone: null, weak: false, seam: null, hes: false, alt: null, callIt: false };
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
  // Eli, Dec 10 (1C, "make bad sets easier to visualize"): a set that is tight or off the net is a fact both sides see. It gets
  // a coloured chip and a coloured contact ring on the court; what it does to the swing is in the tooltip.
  var KR_SQ_BAD = { tight: '#f2a03d', off: '#e2574a', over: '#e2574a' };
  var KR_SQ_TIP = { tight: 'Tight to the net: the block is right on the ball, so a hard swing is risky. Hitters turn to shots (roll, cut, poke) more often.', off: 'Off the net: the hitter is too far back to hit down hard. Expect a shot or a safer, slower swing, and more errors.', over: 'The ball is coming over the net on its own.' };
  function krSqChip(sq, who) { var bad = KR_SQ_BAD[sq]; return '<span class="kc' + (bad ? ' kcBad" style="box-shadow: inset 0 0 0 2px ' + bad : '') + '"' + (bad ? tipA(who + ' set', KR_SQ_TIP[sq]) : '') + '>' + who + ' set: ' + (bad ? '<b>' : '') + esc(KR_SQ[sq] || sq) + (bad ? '</b>' : '') + '</span>'; }
  // Eli, Dec 11 (1B): what the hitter's approach and arm show (d.see.tell). Facts she sees; her read already counts them.
  var KR_TELL_AP = { line: 'line side', cross: 'cross side', mid: 'middle' }, KR_TELL_ARM = { hard: 'full swing', soft: 'soft shot' };
  var KR_TELL_TIP = {
    ap: 'Where her approach is taking her. Line side: a line swing or a high line. Cross side: a cross swing or a cut. Middle: a middle swing, a poke or a roll. Beginners show it plainly; strong hitters hide it and are wrong-footing you more often. Your read already counts it, more so with better Reading. A shot she changes after seeing the block isn\'t in it.',
    arm: 'How she is loading her arm. Full swing: a hard cross, line or middle. Soft shot: a roll, cut, poke or high line. Strong hitters disguise it. Your read already counts it.'
  };
  function krTellChips(s) { var t = s && s.tell; return t ? krChip('Approach: <b>' + KR_TELL_AP[t.ap] + '</b>', 'Her approach', KR_TELL_TIP.ap) + krChip('Arm: <b>' + KR_TELL_ARM[t.arm] + '</b>', 'Her arm', KR_TELL_TIP.arm) : ''; }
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
    else if (d.kind === 'attack') o.push(krSqChip(f.sq, 'Your'), rd);
    else if (d.kind === 'adjust') o.push(krChip('You see: block ' + (KR_SIDE[f.block] || f.block) + ', defender ' + (KR_SIDE[f.def] || f.def)));
    else if (d.kind === 'call') o.push(krChip('You see: block ' + (KR_SIDE[f.block] || f.block) + ', defender ' + (KR_SIDE[f.def] || f.def)), krChip('<b>' + krNm(play.M.us[f.hitter]) + '</b> is listening', 'Your call', 'She hasn\'t seen the block herself and has heard you: she hits the shot you call. How often she hears you comes from your Communication with her and your volleyball IQ.'));
    else if (d.kind === 'defend') { o.push(krChip(f.role === 'block' ? 'You block' : 'You defend')); if (f.role === 'defend') o.push(krChip('Call: ' + esc(String(CALLL[f.call] || f.call).replace(/^\d · /, '')))); if (f.sq && !f.over) o.push(krSqChip(f.sq === 'option' ? 'tight' : f.sq, 'Their')); o.push(krTellChips(s)); o.push(rd); }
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
  function krAltLab(d, t) { var o = d.options.filter(function (x) { return x.id === t; })[0]; return o ? String(KR_SHORT[t] || o.label).replace(/^\d · /, '').toLowerCase() : t; }
  function krSum() {
    var K = play.kr, d = K.d, s = K.sel, o = [];
    if (s.tech && d.options.length > 1) o.push(esc(String(krLab(d, s.tech)).replace(/^\d · /, '')));
    if (d.kind === 'serve') o.push(s.zone ? (s.ri != null ? krNm(play.M.them[s.ri]) : 'who?') + ' · ' + KR_ZONE[s.zone] + (s.weak ? ', weak side' : '') : 'her own aim');
    else if (d.aims && s.tech && d.kind !== 'call') o.push(s.aim ? 'aim: yours' : 'aim: her usual');
    if (d.area) { var b = krBase(d); o.push(s.spot ? 'spot: move ' + Math.sqrt(Math.pow(s.spot.u - b.u, 2) + Math.pow(s.spot.v - b.v, 2)).toFixed(1) + ' m' : 'spot: stay'); }
    if (s.seam) o.push('seam ' + s.seam);
    if (d.callOk) { var ct = s.callIt && krTopRead(d, krChoice(d, s)); o.push(ct ? 'call: ' + krDirW(ct.id) : 'call: her own'); }
    if (s.hes) o.push('hesitate');
    if (d.alt && s.alt) o.push('backup: ' + (s.alt === 'stay' ? 'stay' : esc(krAltLab(d, s.alt))));
    // what the picks do, under the line, instead of tooltips on the buttons (Eli, Dec 8: 5C); mastery with More, like the pips
    var why = [], op = s.tech && d.options.length > 1 ? d.options.filter(function (x) { return x.id === s.tech; })[0] : null;
    if (op) { if (krTip(d, op.id)) why.push(krTip(d, op.id)); if (KRV.trails) why.push('Mastery ' + Math.round(clamp(op.m || 0, 0, 1) * 100) + '%.'); }
    if (s.seam) why.push(KR_TIPS.seam);
    if (d.callOk && s.callIt) why.push(KR_TIPS.callIt);
    if (s.hes) why.push(KR_TIPS.hes);
    if (d.alt && s.alt) why.push(KR_TIPS.alt);
    return o.join(' · ') + krOddsHtml(K, d, s) + krOwnHtml(K, d, s) + (why.length ? '<span class="krWhy">' + esc(why.join(' ')) + '</span>' : '');
  }
  // Eli, Dec 11 (choices 4B and 5B): facts about her own pick, under the summary. Her own chance to miss it (the rally's
  // own formula, d.own: nothing about their answer) and, on her serve and her attack, what she has shown them so far this
  // match (they remember it: the Volleyball IQ memory). Facts only, no advice (rule 15).
  function krPct(x) { return Math.round(clamp(x, 0, 1) * 100); }
  function krShown(K, d) {
    if (d.kind !== 'attack' && d.kind !== 'serve') return null;
    var evs = [], a = {}, b = {}, me = function (e) { return e.s === 0 && e.i === K.ci; };
    play.M.rallies.slice(0, K.k).forEach(function (r) { evs = evs.concat(r.ev || []); }); evs = evs.concat(d.ev || []);
    evs.forEach(function (e) {
      if (d.kind === 'attack' && e.a === 'attack' && me(e) && e.dir) { var w = KR_DIR[e.dir] || e.dir; a[w] = (a[w] || 0) + 1; }
      else if (d.kind === 'serve' && e.a === 'serve' && me(e)) { if (e.ti != null && play.M.them[e.ti]) { var n = krNm(play.M.them[e.ti]); a[n] = (a[n] || 0) + 1; } if (e.zone) { var z = String(KR_ZONE[e.zone] || e.zone).toLowerCase(); b[z] = (b[z] || 0) + 1; } }
    });
    var list = function (m) { return Object.keys(m).sort(function (x, y) { return m[y] - m[x]; }).map(function (k) { return k + ' ' + m[k]; }).join(', '); };
    return [list(a), list(b)].filter(Boolean).join(' · ');
  }
  // Eli, Dec 14 (3B, XCOM-style odds): her chances on each ball, from the rally's own formulas (d.odds, atkOdds in src/16).
  // Defense: for the shots she reads likeliest, how often the ball is kept up if they hit it and it gets past the block,
  // for the call and spot she has picked, changing as she drags. Attack: her kill, blocked and dug chances against the
  // block the court shows. Facts, not advice (rule 15). Worked out once per pick (d._oc).
  var KR_ODDS_N = 3;   // shots listed on defense: her read's likeliest
  function krOdds(d, key, f) { if (!d._oc || d._oc.key !== key) { var v = null; try { v = f(); } catch (e) { v = null; } d._oc = { key: key, v: v }; } return d._oc.v; }
  function krKeptUp(r) { var p = r.kill + r.up; return p > 0 ? r.up / p : 1; }
  function krOddsHtml(K, d, s) {
    if (!d.odds) return '';
    var f = d.info || {};
    if (d.kind === 'defend') {
      var c = f.role === 'block' ? s.tech : f.call; if (!c) return '';
      var spot = d.area ? s.spot || (krStays(d) ? krBase(d) : null) : null, O = krOdds(d, JSON.stringify(['d', c, spot]), function () { return d.odds(c, spot); }), sr = krShots(d) || {};
      if (!O) return '';
      var ts = Object.keys(O).filter(function (t) { return (sr[t] || 0) > 0; }).sort(function (a, b) { return (sr[b] || 0) - (sr[a] || 0); }).slice(0, KR_ODDS_N);
      if (!ts.length) return '';
      return '<span class="krWhy krOdds">' + ts.map(function (t) {
        var r = O[t], w = KR_DIR[t] || t, ku = krPct(krKeptUp(r));
        return '<span' + tipA('If they hit ' + krDirW(t), 'If ' + krDirW(t) + ' comes, from where you stand and your call: they miss it ' + krPct(r.err) + '%, it is blocked ' + krPct(r.blk) + '%, your team keeps it up ' + krPct(r.up) + '%, and it beats you ' + krPct(r.kill + r.fault) + '%. "Dig" is how often a ball that gets past the block and lands in is kept up. It comes from the rally\'s own numbers: who gets there first and with how much time to spare, your Reading, Digging and Effort, and their hitter\'s power and shot. It is your chance, not a promise.') + '>' + (t === ts[0] ? 'Dig: ' : '') + esc(w) + ' ' + ku + '%</span>';
      }).join(' · ') + '</span>';
    }
    if (d.kind === 'attack' && s.tech && d.see && d.see.calls) {
      var R = krBlkRead(d), cs = {}; Object.keys(d.see.calls).forEach(function (c2) { if (CALLSET[c2] && (R.z === 'both' || CALLSET[c2][0] === R.z) && d.see.calls[c2] > 0) cs[c2] = d.see.calls[c2]; });
      if (!Object.keys(cs).length) cs = d.see.calls;
      var A = krOdds(d, JSON.stringify(['a', s.tech, !!s.hes, s.aim || null, cs]), function () { return d.odds(s.tech, !!s.hes, s.aim || null, cs); });
      if (!A) return '';
      var bz = R.z === 'both' ? 'the blocks you read' : R.z === 'angle' ? 'an angle block' : 'a line block';
      return '<span class="krWhy krOdds"><span' + tipA('Your odds', 'This shot against ' + bz + ', as the court shows it: a kill ' + krPct(A.kill) + '%, blocked ' + krPct(A.blk) + '%, dug ' + krPct(A.up) + '%, your error ' + krPct(A.err) + '%' + (A.fault > 0.005 ? ', their net fault ' + krPct(A.fault) + '%' : '') + '. From the rally\'s own numbers: your Hit and power, the set, the shot and your aim, their block, and their defender getting there from her usual spot. Switch the block on the court to see the other one. It is your chance, not a promise.') + '>Kill ' + krPct(A.kill) + '% · blocked ' + krPct(A.blk) + '% · dug ' + krPct(A.up) + '%</span></span>';
    }
    if (d.kind === 'adjust' && s.tech) {   // Eli, Dec 14 (5B): against the block she sees as she goes up
      var J = krOdds(d, JSON.stringify(['j', s.tech, s.aim || null]), function () { return d.odds(s.tech, s.aim || null); });
      if (!J) return '';
      return '<span class="krWhy krOdds"><span' + tipA('Your odds', 'This shot against the block you see going up: a kill ' + krPct(J.kill) + '%, blocked ' + krPct(J.blk) + '%, dug ' + krPct(J.up) + '%, your error ' + krPct(J.err) + '%. A shot you change to gives their defenders a late second move, and a blocker who sold a fake fools these numbers too. It is your chance, not a promise.') + '>Kill ' + krPct(J.kill) + '% · blocked ' + krPct(J.blk) + '% · dug ' + krPct(J.up) + '%</span></span>';
    }
    return '';
  }
  function krOwnHtml(K, d, s) {
    var o = [];
    if (d.own && s.tech) {
      var f = d.own(s.tech, d.kind === 'serve' ? s.zone || null : !!s.hes, d.kind === 'attack' ? s.aim || null : null);
      if (f) {
        o.push('<span' + tipA('Your error', d.kind === 'serve' ? 'Her own chance to miss this serve: out or into the net. It comes from her Serve, the serve type, how well she knows it, the wind and weather, the pressure, and how fine the target is. With no target picked, the range over the targets.' : 'Her own chance to hit this shot out or into the net off this set. It comes from her Hit, the set, the shot, how well she knows it, and where she aims: nearer a line or the net is riskier, further inside is safer. Her aim also sets how far their defender has to go. A block or a dig is their doing and isn\'t counted here.') + '>Your error ' + (f.err != null ? krPct(f.err) + '%' : krPct(f.lo) + '–' + krPct(f.hi) + '%') + '</span>');
        if (f.full != null) o.push('<span' + tipA('Full swing', 'How often she gets all of her power into a swing, from her Hit and her body. The rest are softer swings: fewer errors, easier to dig.') + '>Full swing ' + krPct(f.full) + '%</span>');
      }
    }
    var tl = d.kind === 'defend' && d.see && d.see.tell;   // 1B: what their hitter is showing, in the line everyone sees
    if (tl) o.push('<span' + tipA('Her approach', KR_TELL_TIP.ap) + '>Approach: ' + KR_TELL_AP[tl.ap] + '</span>', '<span' + tipA('Her arm', KR_TELL_TIP.arm) + '>Arm: ' + KR_TELL_ARM[tl.arm] + '</span>');
    var sh = krShown(K, d);
    if (sh != null) o.push('<span' + tipA('They\'ve seen', 'What she has shown these two so far this match. They remember it: a blocker takes away a shot she keeps seeing, and passers lean toward the serve they keep getting.') + '>They\'ve seen: ' + (sh ? esc(sh) : 'nothing yet') + '</span>');
    return o.length ? '<span class="krWhy krOwn">' + o.join(' · ') + '</span>' : '';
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
    if (d.callOk) {   // Eli, Dec 11 (9B): she stakes her head on her read's likeliest shot
      var ctB = krTopRead(d, krChoice(d, s));
      h += '<button type="button" class="btn ghost" data-krc="1" aria-pressed="' + !!s.callIt + '"' + (ctB ? '' : ' disabled') + '>Call it' + (ctB ? ': ' + esc(krDirW(ctB.id)) : '') + '</button>';
    }
    var BR = krBlkRead(d);
    if (BR) h += ['line', 'angle', 'both'].map(function (z) { return '<button type="button" class="btn ghost" data-krb="' + z + '" aria-pressed="' + (BR.z === z) + '">' + (z === 'both' ? 'Both blocks' : 'Their block: ' + z) + '</button>'; }).join('');   // Eli, Dec 8 (both: Eli, Dec 8 evening)
    if (d.hes) h += '<button type="button" class="btn ghost" data-krh="1" aria-pressed="' + !!s.hes + '">Hesitate</button>';   // K4b (choices 4A, 5A)
    // Eli, Dec 10 (8B): no pause when she sees the block move. Her call (she picks for herself), stay, or a backup shot
    if (d.alt) h += '<button type="button" class="btn ghost" data-kra="1" aria-pressed="' + !!s.alt + '">Backup: ' + (!s.alt ? 'her call' : s.alt === 'stay' ? 'stay' : esc(krAltLab(d, s.alt))) + '</button>';
    $('krAims').hidden = !h; $('krAims').innerHTML = h;
    if (K.pv && K.pv.key !== krPvKey(K, d)) K.pv = null;   // a ghost is for the pick it was asked about
    if (!K.pv && K.wr === K.n) krGhostSoon(K, d);   // What if is open for this decision: the ghost follows her pick
    var wh = krWhatHtml(K, d); $('krWhat').hidden = !wh; $('krWhat').innerHTML = wh; krWhatBtn();
    $('krSum').innerHTML = krSum();
    $('krTrack').innerHTML = krTrackHtml(d);
    $('krPanel').classList.toggle('lite', !KRV.trails);   // B1 (Eli, Dec 7): your choices first; her read, the odds and the mastery pips behind More
    var vb = $('krView'); vb.hidden = LAY() === 'desk'; vb.setAttribute('aria-pressed', String(KRV.view === 'match')); $('krTrail').setAttribute('aria-pressed', String(KRV.trails));
    $('krCommit').disabled = !krReady() || performance.now() - (K.at || 0) <= KR_SETTLE;
    $('krReset').disabled = !(s.spot || s.aim || s.zone || s.seam || s.hes || s.alt || s.callIt || s.ri != null || (s.tech && d.options.length > 1 && d.kind !== 'adjust'));
    krDraw();
    $('krKey').innerHTML = krKeyHtml(d);
    // the bar's rows changed: keep the court clear of it. The bar is as wide as the court, so a new court size can change
    // its rows again: fit until it settles (three tries at most)
    for (var fi = 0, bh; ST.on && fi < 3 && (bh = $('krPanel').offsetHeight) !== KRV.barH; fi++) { KRV.barH = bh; stFit(); }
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
    var cov = krCover(d), ks = Object.keys(cov), pr = krShots(d);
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
    } else if (d.kind === 'adjust' || d.kind === 'call') { if (f.block === 'line' || f.block === 'angle') o.push({ z: f.block, a: 1, dcs: K.cs[1], hp: ct.p }); }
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
    else if ((d.kind === 'adjust' || d.kind === 'call') && d.aims) Object.keys(d.aims).forEach(function (t) { tb(f.block === 'line' || f.block === 'angle' ? f.block : 'none', f.def || 'split', t, 1); });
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
    if (d.kind === 'attack' || d.kind === 'adjust' || d.kind === 'call') return { s: 0, i: f.hitter, p: spHitPt(K.cs[0], f.hitter, f.sq === 'over' ? 'off' : f.sq) };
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
    if (d.kind === 'defend' && d.see && d.see.tell) it('<path d="M2 8 L12 3 M12 3 L8.5 3.2 M12 3 L10.2 6" stroke="#1b2340" stroke-width="1.6" fill="none"/>', 'Approach', 'Where her approach and arm point: thick for a full swing, thin and dashed for a soft shot. Strong hitters hide it.');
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
    var gl = cv0.style.transform ? getComputedStyle(cv0).transform : ''; o.style.transformOrigin = '0 0'; o.style.transform = gl && gl !== 'none' ? gl : '';   // rides along while the court glides (stGlide)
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
    if (d.kind === 'defend' && ctC) krArcShots(d).map(function (t) { var sr = krShots(d); return { t: t, pr: sr ? sr[t] || 0 : 0.15 }; }).sort(function (a, b) { return a.pr - b.pr; }).forEach(function (o) {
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
      var sq0 = (d.info || {}).sq, sqC = KR_SQ_BAD[sq0 === 'option' ? 'tight' : sq0];   // 1C: a bad set shows on the court too
      if (sqC) dot(cp0, 9, null, sqC, 2.5);
      dot(cp0, 6, null, '#1b2340', 2); dot(cp0, 1.6, '#1b2340');
      var tl0 = d.kind === 'defend' && d.see && d.see.tell;   // 1B: her approach, as an arrow from the contact toward the side it shows
      if (tl0) {
        var tq = spShotPt(K.cs[0], ct.p.y, tl0.ap === 'mid' ? 'middle' : tl0.ap), dxT = tq.x - ct.p.x, dyT = tq.y - ct.p.y, dT = Math.sqrt(dxT * dxT + dyT * dyT) || 1, kT = Math.min(2.2, dT) / dT;
        var a0 = P(ct.p.x + dxT * kT * 0.25, ct.p.y + dyT * kT * 0.25), a1 = P(ct.p.x + dxT * kT, ct.p.y + dyT * kT), ang = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]), hd = 5 * u;
        g.strokeStyle = '#1b2340'; g.lineWidth = (tl0.arm === 'hard' ? 2.4 : 1.4) * u; if (tl0.arm === 'soft') g.setLineDash([3 * u, 2 * u]); line(a0, a1); g.setLineDash([]);
        g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(a1[0] - hd * Math.cos(ang - 0.5), a1[1] - hd * Math.sin(ang - 0.5)); g.moveTo(a1[0], a1[1]); g.lineTo(a1[0] - hd * Math.cos(ang + 0.5), a1[1] - hd * Math.sin(ang + 0.5)); g.stroke();
      }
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
      if (d.kind === 'call') { var bc = null, bdc = 1e9; Object.keys(d.aims).forEach(function (id) { var Ac = d.aims[id], dc = Math.sqrt(Math.pow(L.u - Ac.u, 2) + Math.pow(L.v - Ac.v, 2)) / Ac.r; if (dc <= 1 && dc < bdc) { bdc = dc; bc = id; } }); if (bc) s.tech = bc; }   // a call has no aim: a tap picks the shot
      else if (s.tech && d.aims[s.tech]) s.aim = krAimClamp(d.aims[s.tech], L);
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
    var K = play && play.kr, d = K && K.d, b = e.target.closest('button');
    if (b && b.id === 'krUndo2') { krTakeBack(); return; }   // 8D: while the step plays (no decision is up)
    if (!d || !b) return;
    var s = K.sel;
    if (b.id === 'krTrail') { KRV.trails = !KRV.trails; b.setAttribute('aria-pressed', String(KRV.trails)); krRender(); return; }
    if (b.id === 'krView') { KRV.view = KRV.view === 'match' ? 'top' : 'match'; krRender(); if (KRV.view === 'match') $('court').scrollIntoView({ block: 'nearest' }); return; }
    var settled = performance.now() - (K.at || 0) > KR_SETTLE;   // a double click doesn't also answer the next decision
    if (b.id === 'krCommit') { if (settled) krCommit(); return; }
    if (b.id === 'krBack') { if (settled) krHandBack(); return; }
    if (b.id === 'krReset') { var t0 = d.options.length === 1 || d.kind === 'adjust' ? s.tech : null; K.sel = { tech: t0, aim: null, spot: null, ri: null, zone: null, weak: false, seam: null, hes: false, alt: null, callIt: false }; krRender(); return; }
    if (b.dataset.krt) { if (s.tech !== b.dataset.krt) { s.tech = b.dataset.krt; s.aim = null; } krRender(); return; }
    if (b.dataset.krr != null) { s.ri = +b.dataset.krr; if (!d.aims.some(function (a) { return a.ri === s.ri && a.weak; })) s.weak = false; krRender(); return; }
    if (b.dataset.krz) { s.zone = s.zone === b.dataset.krz ? null : b.dataset.krz; krRender(); return; }
    if (b.dataset.krw) { s.weak = !s.weak; krRender(); }
    if (b.dataset.krb) { KRV.blk = b.dataset.krb; krRender(); return; }
    if (b.dataset.krc) { s.callIt = !s.callIt; krRender(); return; }
    if (b.dataset.krs) { s.seam = s.seam === b.dataset.krs ? null : b.dataset.krs; krRender(); }
    if (b.dataset.krh) { s.hes = !s.hes; krRender(); }
    if (b.dataset.kra) { var cyc = [null, 'stay'].concat(d.options.map(function (o) { return o.id; }).filter(function (t) { return t !== s.tech; })), at = cyc.indexOf(s.alt); s.alt = cyc[(at + 1) % cyc.length]; krRender(); }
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
    if (d.callOk && s.callIt) { var tc = krTopRead(d, { tech: ch.tech, spot: ch.spot }); if (tc && d.callOk.indexOf(tc.id) >= 0) ch.callIt = tc.id; }
    if (d.hes) ch.hes = !!s.hes;
    if (d.alt && s.alt && s.alt !== s.tech) ch.alt = s.alt;
    if (d.focus) ch.focus = !!d.focused;   // 12C: What if was used on this attack
    return ch;
  }
