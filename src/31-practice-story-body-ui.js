  // what the last training week actually gave: XP per skill, level-ups, the practice multiplier, ability progress, energy
  function cmEarnedHtml() {
    var c = CM, L = c.lastWk; if (!L || L.y !== c.year || L.w !== c.week - 1) return '';
    var tot = 0, rows = SK.map(function (k) {
      var g = L.xp[k] || 0; tot += g; var up = c.s[k] > L.s0[k], pr = Math.min(100, Math.round(c.xp[k] / cmNeed(c.s[k]) * 100));
      return '<div class="erow' + (up ? ' up' : '') + '"><span>' + SKL[k] + '</span><b>+' + (Math.round(g * 10) / 10) + '</b><span class="xpt2"><i style="width:' + pr + '%"></i></span>' + (up ? '<span class="eup px">' + L.s0[k] + '→' + c.s[k] + '</span>' : '<span class="mini">' + c.s[k] + '</span>') + '</div>';
    }).join('');
    var pj = L.pj && ABIL[L.pj] ? '<div class="erow ab"><span>' + esc(ABIL[L.pj].n) + '</span>' + (L.learned ? '<b class="eup px">LEARNED</b>' : '<b>' + Math.round(L.pa / ABIL[L.pj].wk * 100) + '% → ' + Math.round(L.pb / ABIL[L.pj].wk * 100) + '%</b>') + '</div>' : '';
    var de = Math.round(L.e1 - L.e0);
    return '<section class="panel earned"><div class="ptitle px">' + icon('star', 12) + " WHAT LAST WEEK'S TRAINING EARNED</div>" +
      '<div class="echips"><span class="echip">' + Math.round(tot) + ' XP total</span><span class="echip">' + (L.g ? 'Practice ' + L.g + ': ' + (L.mult >= 1 ? '+' : '') + Math.round((L.mult - 1) * 100) + '% XP' : 'Energy ' + Math.round(L.e0) + ' → ' + Math.round(L.e1)) + '</span><span class="echip">Energy ' + Math.round(L.e0) + ' → ' + Math.round(L.e1) + ' (' + (de >= 0 ? '+' : '') + de + ')</span><span class="echip">' + (L.hrs != null ? L.hrs + ' / ' + L.B + ' h' + (L.taper ? ', tapered' : '') + (L.focus && L.focus !== 'balanced' ? ', mostly ' + SKL[L.focus] : '') : (L.focus === 'balanced' ? 'Balanced' : SKL[L.focus] + ' focus') + ', ' + L.int) + '</span>' + (L.bd && (Math.abs(L.bd.vj) >= 0.05 || Math.abs(L.bd.str) >= 0.05) ? '<span class="echip"' + tipA('Body this week', 'Vertical ' + fDlt('vj', L.bd.vj) + ', strength ' + fDlt('str', L.bd.str) + ', conditioning ' + fDlt('cond', L.bd.cond) + ', sand speed ' + fDlt('spd', L.bd.spd) + '.') + '>Body: vertical ' + fDlt('vj', L.bd.vj) + '</span>' : '') + '</div>' +
      '<div class="erows">' + rows + pj + '</div><div class="mini">XP gained per skill. The bar is progress toward the next point.</div></section>';
  }
  /* ---- coach choices: small story moments with a real tradeoff ---- */
  var CM_CHOICES = [
    { s: 'all', w: 'Coach', t: 'Want to stay late for extra serving reps?', o: [['Stay late', { x: { serve: 16 }, e: -12 }, 'Stayed late. The toss is getting more consistent.'], ['Rest up', { e: 8 }, 'Went home and recovered.']] },
    { s: 'all', w: 'Partner', t: 'Want to watch film of our last match together?', o: [['Watch film', { x: { mental: 10 }, ch: 4 }, 'Film night. They spotted a few patterns.'], ['Not tonight', { e: 5 }, 'Skipped film and got some sleep.']] },
    { s: 'all', w: 'Coach', t: 'Rain all week. Indoor gym or a day off?', o: [['Indoor gym', { x: { block: 8, pass: 6 }, e: -8 }, 'Gym day: blocking footwork and passing lines.'], ['Day off', { e: 14 }, 'A rainy day off. Fresh legs.']] },
    { s: 'all', w: 'Partner', t: 'Pepper challenge: first to 100 touches without a drop?', o: [["You're on", { x: { pass: 6, set: 6 }, ch: 5, e: -6 }, 'They got to 100. High fives all around.'], ['Maybe later', { e: 4 }, 'Saved the legs.']] },
    { s: 'all', w: 'Coach', t: 'Want to try a new serve in practice this week?', o: [['Try it', { x: { serve: 12, mental: 4 }, e: -6 }, 'Lots of misses at first, then it started dropping.'], ['Stick with what works', { x: { mental: 4 }, e: 4 }, 'Kept it simple and confident.']] },
    { s: 'all', w: 'Coach', t: 'Your partner looks rattled lately. Want to talk to them?', o: [['Pep talk', { ch: 8, x: { mental: 4 } }, 'A good talk. They looked lighter at practice.'], ['Focus on myself', { x: { mental: 8 } }, 'Kept her head down and worked.']] },
    { s: 'youth', w: 'Mom', t: 'Family beach trip this weekend. Coming with us?', o: [['Go on the trip', { e: 20, x: { mental: 6 } }, 'Sun, waves, ice cream. Came back recharged.'], ['Stay and train', { x: { all: 3 }, e: -6 }, 'Stayed home and got extra touches in.']] },
    { s: 'youth', w: 'Dad', t: 'Want to do sand sprints with me before school?', o: [["Let's go", { x: { def: 12 }, e: -10 }, 'Dawn sprints with Dad. Legs burning, quicker in the sand.'], ['Sleep in', { e: 10 }, 'Slept in. No regrets.']] },
    { s: 'youth', w: 'Friend', t: 'Sleepover Friday? Everyone is going.', o: [['Go', { e: -6, x: { mental: 6 } }, 'Not much sleep, lots of laughing.'], ['Stay home', { e: 10 }, 'A quiet night and a full night of sleep.']] },
    { s: 'youth', w: 'Mom', t: "The school talent show is the same night as practice.", o: [['Talent show', { x: { mental: 8 }, e: 5 }, 'Nailed it on stage. Nerves of steel now.'], ['Practice', { x: { focus: 10 }, e: -8 }, 'Chose practice. Coach noticed.']] },
    { s: 'college', w: 'Coach', t: 'Exam week. Study, or squeeze in extra practice?', o: [['Study', { e: 6, x: { mental: 4 } }, 'Grades are safe. Mind is clear.'], ['Extra practice', { x: { all: 4 }, e: -12 }, 'Late nights at the courts.']] },
    { s: 'college', w: 'Coach', t: 'The strength coach wants to add a lifting block.', o: [['Add it', { x: { hit: 10, block: 10 }, e: -15 }, 'Sore for a week, but the jump is better.'], ['Not now', { e: 5 }, 'Kept the legs fresh.']] },
    { s: 'pro', w: 'Coach', t: 'A sponsor wants a photo shoot on your off day.', o: [['Do it', { m: 5000, e: -8 }, 'Photo shoot done. +$5,000.'], ['Decline', { e: 6, x: { mental: 3 } }, 'Protected the off day.']] },
    { s: 'pro', w: 'Coach', t: 'A rival team invites you to scrimmage this week.', o: [['Accept', { x: { all: 5 }, e: -14 }, 'Tough scrimmage. Learned a lot about them, too.'], ['Decline', { e: 8 }, 'Kept their secrets for the tournament.']] },
    { s: 'pro', w: 'Coach', t: 'Your shoulder is sore. Rest it, or keep swinging?', o: [['Rest it', { e: 15 }, 'Two easy days. It feels better.'], ['Swing through it', { x: { hit: 8 }, inj: [0.25, 2] }, 'Kept swinging.']] },
    { s: 'pro', w: 'Coach', t: 'A youth clinic wants you as a guest coach.', o: [['Coach the kids', { x: { mental: 6 }, m: 1500, e: -4 }, 'The kids were thrilled. Teaching sharpened her too.'], ['Pass', { e: 6 }, 'Rested instead.']] }
  ];
  // a choice's question: a fixed one from CM_CHOICES, or one made for the moment (her partner's requests, the season goal)
  function cmChoiceQ(X) { return X ? X.q || CM_CHOICES[X.id] : null; }
  // her partner's requests (docs/partners.md, 2B): from the team's real state, each with a fair yes and a fair no
  function cmRequestQ(c) {
    var v = ptView(c); if (!v || !v.s) return null;
    var nm = ptFirst(c), L = [], off = cmOffRole(c), weak = ['pass', 'set', 'hit', 'def', 'block'].filter(function (k) { return k !== off; }).sort(function (a2, b2) { return c.s[a2] - c.s[b2]; })[0], P = cmPS(c), role = cmRole(c), myBl = role === 'blocker';
    var lastL = (c.news || []).slice(0, 6).filter(function (n) { return /^Lost /.test(n.t || ''); }).length;
    L.push({ k: 1, t: 'Teams keep going after your ' + SKL[weak].toLowerCase() + '. Extra reps after practice this week? I\'ll feed you balls.', o: [['Extra reps', { x: (function () { var x = {}; x[weak] = 12; return x; })(), e: -8, ch: 4, rq: 1 }, nm + ' fed ball after ball. It is starting to click.'], ['Not this week', { e: 6, ch: -2 }, 'Saved the legs for the weekend.']] });
    if (c.energy < 50) L.push({ k: 2, t: 'I\'m cooked and you look it too. Easy week?', o: [['Take it easy', { e: 14, ch: 3, rq: 1 }, 'An easy week. Both of you feel human again.'], ['Push through', { ch: -2, x: { all: 3 }, e: -6 }, 'Pushed through. Tired, but a little sharper.']] });
    if (P.blk === 'auto' || P.blk === (myBl ? 'clover' : 'partner')) {
      var mine = myBl ? v.s.block - c.s.block : c.s.block - v.s.block;
      if (mine > 2) L.push({ k: 3, t: myBl ? 'Let me take the net for a while. I think I can slow their big hitter down.' : 'Can you take the net for a while? You read their hitters better than I do.', o: [[myBl ? 'Swap: you block' : 'Swap: I block', { blk: myBl ? 'partner' : 'clover', ch: 5, rq: 1 }, 'They swap jobs. Who takes the net is on the Team page.'], ['Keep our jobs', { ch: -2, x: { mental: 4 } }, 'They kept their jobs. Lily explained why.']] });
    }
    if (lastL >= 2) L.push({ k: 4, t: 'Those losses are bugging me. Film session tonight?', o: [['Watch film', { x: { mental: 10 }, ch: 4, e: -4, rq: 1 }, 'Film night. They found two patterns to fix.'], ['Let it go', { e: 5, ch: -2 }, 'Let it go and got some sleep.']] });
    var q = L[Math.floor(rnd() * L.length)];
    return { w: 'Partner', t: q.t, o: q.o, k: q.k };
  }
  // the season goal (docs/partners.md, 2C): asked right after each partner pick
  function cmGoalQ(c) {
    var o = Object.keys(PT_GOALS).map(function (k) { return [PT_GOALS[k].n, { goal: k }, 'Goal for the season: ' + PT_GOALS[k].n.toLowerCase() + '.']; });
    return { w: 'Partner', t: 'New season together. What are we going for?', o: o, k: 9 };
  }
  // the season's goal is settled at the next partner pick (met: +6 chemistry, src/30a)
  function cmGoalDone(c) { var G = ptGoalEnd(c, cmRank()); if (G) cmNews('Season goal ' + (G.ok ? 'met' : 'missed') + ': ' + PT_GOALS[G.k].n.toLowerCase() + '.', G.ok); }
  // she wants to move on (docs/partners.md, 3B): the warning, weeks before the pick, and Lily's answer
  var PT_LEAVE_T = {
    ahead: ['I want to test myself against the very best next season, and I\'m not sure we\'re on the same level right now.', 'she is well ahead of Lily'],
    results: ['This season isn\'t working. I wonder if we\'d both do better with someone else next year.', 'the season is going badly'],
    chem: ['Honestly? We\'re not clicking. I\'m thinking about trying someone new next season.', 'their chemistry is low']
  };
  function cmLeaveAsk(c) {
    var T = PT_LEAVE_T[c.partner.lv.why] || PT_LEAVE_T.chem;
    cmNews(ptFirst(c) + ' is thinking about leaving at the next partner pick: ' + T[1] + '.', true);
    c.pending = { type: 'choice', id: 920, q: { w: 'Partner', k: 20, t: T[0], o: [['Talk it through', { ch: 6, lv: 'talk' }, 'They talk it out. She decides at the next partner pick.'], ['Wish her well', { lv: 'go' }, 'No hard feelings. She plays out the season, then moves on.']] } };
  }
  function cmGoalAsk(c) { if (c.partner && !c.partner.sub && !c.retired) c.pending = { type: 'choice', id: 909, q: cmGoalQ(c) }; }
  function cmChoiceMaybe() {
    var c = CM; if (c.pending || c.retired || c.inj || (c.ev && !c.ev.done) || rnd() > 0.13) return;
    if (ptRqDue(c)) { var rq = cmRequestQ(c); if (rq) { ptRqAsked(c); c.pending = { type: 'choice', id: 900 + rq.k, q: rq }; return; } }   // her request instead (src/30a)
    var pool = CM_CHOICES.map(function (q, i) { return i; }).filter(function (i) { var q = CM_CHOICES[i]; return q.s === 'all' || q.s === c.stage; });
    if (c.lastChoice != null) pool = pool.filter(function (i) { return i !== c.lastChoice; });
    if (!pool.length) return;
    var id = oneOf(pool); c.lastChoice = id; c.pending = { type: 'choice', id: id };
  }
  function cmApplyFx(fx) {
    var c = CM, out = [];
    if (fx.e) c.energy = clamp(c.energy + fx.e, 0, 100);
    if (fx.x) {
      var x = {}, weak = SK.slice().sort(function (a, b) { return c.s[a] - c.s[b]; })[0];
      Object.keys(fx.x).forEach(function (k) {
        if (k === 'all') SK.forEach(function (s2) { x[s2] = (x[s2] || 0) + fx.x.all; });
        else if (k === 'focus') { var f = c.plan.focus === 'balanced' ? weak : c.plan.focus; x[f] = (x[f] || 0) + fx.x.focus; }
        else x[k] = (x[k] || 0) + fx.x[k];
      });
      var ups = cmGain(x, 1); if (ups.length) out.push('+' + ups.join(', +'));
    }
    if (fx.ch && c.partner) ptChem(c, fx.ch);
    if (fx.rq) ptRqYes(c);
    if (fx.blk) cmPS(c).blk = fx.blk;
    if (fx.goal) ptGoalSet(c, fx.goal, cmRank());
    if (fx.lv && c.partner && c.partner.lv) c.partner.lv.st = fx.lv;
    if (fx.m) c.money = Math.max(0, (c.money || 0) + fx.m);
    if (fx.inj && rnd() < fx.inj[0]) { c.inj = fx.inj[1]; out.push('It got worse: out ' + c.inj + ' weeks.'); }
    return out;
  }
  /* ---------- story scenes: an event pulls you into a little two-person conversation ---------- */
  var ST_GREET = { Coach: ['Hey, got a minute?', 'Quick one before you head out.', 'Good work today. One thing.'], Mom: ['Hey sweetie.', 'Hon, come here a sec.'], Dad: ['Hey kiddo.', 'Got a second, champ?'], Partner: ['Yo! Quick question.', 'Hey, so I was thinking...'], Friend: ['Lily!!', 'Okay, hear me out.'], Prez: ['Hey babe.', 'Hey, so...', 'Can I ask you something?'], Tavren: ["What's up, man?", 'Yo, Bare.'], League: ["Hey Bare, it's the league desk."], Work: ['Have a moment?', 'Quick heads-up from the office.'], Body: ['(Ugh.)', '(That last session hurt.)'] };
  var ST_PLACE = { Coach: 'court', Partner: 'court', Tavren: 'court', League: 'court', Mom: 'home', Dad: 'home', Friend: 'home', Prez: 'home', Body: 'home', Work: 'office' };
  var ST_NAME = { Work: 'Manager', League: 'League director', Body: 'Bare (thinking)' };
  var stRAF = 0, stTW = 0;
  function stLook(w, mode) {
    var B = function (o) { return Object.assign({}, BASE_LOOK, o); };
    if (w === 'Coach') return B({ hair: 'short', hc: 'gray', sk: 3, top: 'tee', topc: 'navy', head: 'cap', headc: 'navy', glasses: 'sport shades', lens: 'black', shorts: 'black', feet: 'shoes', footc: 'white' });
    if (w === 'Mom' || w === 'Prez') return C.fans.lori;
    if (w === 'Dad') return C.eliLook;
    if (w === 'Partner') return CM && CM.partner ? ptView(CM).look : B({ hair: 'long' });
    if (w === 'Tavren') { var ry = C.roster.filter(function (m) { return m.id === 'tavren'; })[0] || C.roster[0]; return ry ? ry.look : B({}); }
    if (w === 'Friend') return B({ hair: 'braids', hc: 'black', sk: 4, top: 'tee', topc: 'purple', shorts: 'teal', ears: 'hoops' });
    if (w === 'Work') return B({ hair: 'bob', hc: 'auburn', sk: 1, top: 'long sleeve', topc: 'navy', glasses: 'round shades', lens: 'black', shorts: 'black', feet: 'shoes', footc: 'black' });
    if (w === 'League') return B({ hair: 'buzz', hc: 'black', sk: 5, top: 'jersey', topc: 'gold', head: 'visor', headc: 'gold' });
    return null;
  }
  function stBackdrop(g, place, t) {
    var P = function (x, y, w, h, c, a) { g.globalAlpha = a == null ? 1 : a; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
    g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
    if (place === 'court') { var b0 = BGV; BGV = { venue: 'beach', tod: 'sunset' }; g.drawImage(bgCanvas(false), 0, -6); drawCrowd(g, t, true); BGV = b0; P(0, 0, 320, 160, '#1B2340', 0.12); return; }
    if (place === 'office') {
      P(0, 0, 320, 110, '#DCE6E0'); P(0, 104, 320, 6, '#B9C7BF'); P(0, 110, 320, 50, '#C9B08A'); for (var fx = 0; fx < 320; fx += 20) P(fx, 110, 1, 50, '#B49A74');
      P(40, 20, 120, 54, '#F7F7F2'); P(38, 18, 124, 2, '#7A8A84'); P(38, 74, 124, 3, '#7A8A84'); P(52, 32, 60, 2, '#3E7CC4'); P(52, 40, 80, 2, '#3E7CC4'); P(52, 48, 44, 2, '#D8463B');
      P(200, 24, 40, 30, '#9CC9E6'); P(198, 22, 44, 2, '#7A8A84'); P(219, 24, 2, 30, '#7A8A84'); P(250, 30, 24, 18, '#E2A93B'); P(252, 32, 20, 14, '#F2D24B');
      return;
    }
    // home: warm living room, a window, a couch, a picture of the family on the wall, a volleyball on the floor
    P(0, 0, 320, 112, '#E9D8B8'); P(0, 0, 320, 6, '#D8C39C'); P(0, 106, 320, 6, '#C4A97E'); P(0, 112, 320, 48, '#A9774F'); for (var hx = 0; hx < 320; hx += 26) P(hx, 112, 1, 48, '#8F6140');
    P(206, 18, 70, 46, '#8EC5E8'); P(206, 50, 70, 14, '#E7C27D'); P(204, 16, 74, 3, '#FFFFFF'); P(204, 63, 74, 3, '#FFFFFF'); P(240, 16, 2, 50, '#FFFFFF');
    P(30, 26, 34, 26, '#6E4A2E'); P(33, 29, 28, 20, '#CFE3EE'); P(38, 38, 6, 11, '#D8463B'); P(46, 36, 6, 13, '#1F8FC4'); P(54, 42, 4, 7, '#E58FB0');
    P(110, 76, 92, 30, '#5C7FA6'); P(106, 70, 100, 12, '#4D6C90'); P(106, 82, 10, 26, '#4D6C90'); P(196, 82, 10, 26, '#4D6C90'); P(122, 84, 22, 12, '#E2A93B');
    P(268, 132, 10, 10, '#F7F3E8'); P(270, 134, 6, 2, '#1F8FC4'); P(270, 138, 6, 2, '#E2A93B');
  }
  // scene: who talks, the question, the answers (with what they do), then the outcome
  function stHtml(o) {
    var lines = o.after ? '' : '';
    return '<div class="story" role="dialog" aria-modal="true" aria-label="Conversation with ' + esc(o.name) + '"><div class="stIn"><canvas class="stCv" width="640" height="300" aria-hidden="true"></canvas>' +
      '<div class="stBox"><div class="stName px">' + esc(o.name.toUpperCase()) + '</div><p class="stTxt" data-full="' + esc(o.text) + '"></p>' +
      (o.note ? '<div class="stNote">' + esc(o.note) + '</div>' : '') + (o.fx && o.fx.length ? '<div class="stFx">' + o.fx.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="stOpts">' + o.opts + '</div></div></div></div>';
  }
  function stStart(root, who, me, speaking, mode) {
    cancelAnimationFrame(stRAF); clearInterval(stTW);
    var el = root.querySelector('.story'); if (!el) return;
    var tx = el.querySelector('.stTxt'), full = tx.dataset.full, n = 0;
    // the untyped rest stays in place, invisible, so the answers below don't slide down while the text types
    var typeTo = function (k) { tx.innerHTML = esc(full.slice(0, k)) + (k < full.length ? '<span class="stGhost" aria-hidden="true">' + esc(full.slice(k)) + '</span>' : ''); };
    tx.setAttribute('aria-label', full);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) tx.textContent = full;
    else { typeTo(0); stTW = setInterval(function () { n += 2; typeTo(Math.min(n, full.length)); if (n >= full.length) clearInterval(stTW); }, 22); }
    tx.addEventListener('click', function () { clearInterval(stTW); tx.textContent = full; });
    var cv2 = el.querySelector('.stCv'), g = cv2.getContext('2d'), place = ST_PLACE[who] || 'home', L1 = stLook(who, mode), L2 = me;
    var loop = function () {
      if (!document.body.contains(cv2)) return;
      var t = performance.now(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 640, 300); stBackdrop(g, place, t);
      g.setTransform(5, 0, 0, 5, 0, 0); g.imageSmoothingEnabled = false;
      var talkA = speaking === 0 && Math.floor(t / 170) % 2, talkB = speaking === 1 && Math.floor(t / 170) % 2;
      g.globalAlpha = 0.25; g.fillStyle = '#1B2340'; g.fillRect(34, 57, 13, 1); g.fillRect(82, 57, 13, 1); g.globalAlpha = 1;
      if (L1) player(mode === 'cm' && who === 'Partner' ? 1 : null, g, 40, 57 - (talkA ? 1 : 0), L1, who === 'Partner' || who === 'Tavren' ? tok('--up') : tok('--opp'), null, talkA && Math.floor(t / 700) % 3 === 0 ? 'point' : 'idle', 1, false, t);
      player(mode === 'cm' ? 0 : null, g, 88, 57 - (talkB ? 1 : 0), L2, mode === 'cm' ? tok('--leg') : tok('--up'), null, talkB && Math.floor(t / 600) % 2 ? 'hips' : 'idle', L1 ? -1 : 1, false, t);
      stRAF = requestAnimationFrame(loop);
    };
    loop();
    var first = el.querySelector('.stOpts button'); if (first) first.focus({ preventScroll: true });
  }
  function cmStoryHtml() {
    var c = CM, P = c.pending, A = c.storyAfter;
    if (A) { var q2 = cmChoiceQ(A), o2 = q2 && q2.o[A.i]; if (!o2) return ''; return stHtml({ name: 'Lily', text: o2[0] + '.', note: o2[2], fx: cmFxList(o2[1]).concat(A.res), opts: '<button type="button" class="btn big gobtn" data-act="storyok">Continue</button>' }); }
    if (!P || P.type !== 'choice') return '';
    var q = cmChoiceQ(P); if (!q) return '';
    var gr = ST_GREET[q.w] || ['Hey.'];
    return stHtml({ name: ST_NAME[q.w] || q.w, text: gr[P.id % gr.length] + ' ' + q.t, opts: q.o.map(function (o, i) { return '<button type="button" class="btn big ' + (i === 0 ? 'gobtn' : 'ghost') + ' stOpt" data-act="choice" data-i="' + i + '"><span>' + esc(o[0]) + '</span><small>' + esc(cmFxTxt(o[1])) + '</small></button>'; }).join('') });
  }
  function cmChoiceHtml(P) {
    var q = cmChoiceQ(P); if (!q) return '';
    var col = ({ Coach: '#2E9E5B', Mom: '#D9568A', Dad: '#3E7CC4', Partner: 'var(--up)', Friend: '#8C6BC8' })[q.w] || 'var(--up)';
    return '<section class="panel choicep"><div class="ptitle px">' + icon('chat', 12) + ' QUICK DECISION</div><div class="msg big"><span class="mav px" style="background:' + col + '">' + q.w.charAt(0) + '</span><div class="mbody"><div class="mwho"><b>' + q.w + '</b></div>' + esc(q.t) + '</div></div>' +
      '<div class="row2">' + q.o.map(function (o, i) { return '<button type="button" class="btn big ' + (i === 0 ? 'gobtn' : 'ghost') + '" data-act="choice" data-i="' + i + '">' + esc(o[0]) + '</button>'; }).join('') + '</div><div class="mini">' + q.o.map(function (o) { return '<b>' + esc(o[0]) + ':</b> ' + cmFxTxt(o[1]); }).join(' · ') + '</div></section>';
  }
  function cmFxTxt(fx) { return cmFxList(fx).join(', ') || 'nothing much'; }
  function cmFxList(fx) {   // one entry per effect (a goal's text can hold commas, so never split the joined text)
    var t = [];
    if (fx.x) Object.keys(fx.x).forEach(function (k) { t.push((k === 'all' ? 'every skill' : k === 'focus' ? 'focus skill' : SKL[k]) + ' +' + fx.x[k] + ' XP'); });
    if (fx.e) t.push((fx.e > 0 ? '+' : '') + fx.e + ' energy'); if (fx.ch) t.push((fx.ch > 0 ? '+' : '') + fx.ch + ' Trust'); if (fx.m) t.push('+' + money(fx.m)); if (fx.inj) t.push('injury risk'); if (fx.blk) t.push(fx.blk === 'partner' ? 'partner blocks' : 'Lily blocks'); if (fx.goal) t.push(PT_GOALS[fx.goal].d); if (fx.lv) t.push(fx.lv === 'go' ? 'she leaves at the next partner pick' : 'she stays if things change by then, and might anyway (better chemistry helps)');
    return t;
  }

  function cmUntil() {
    var c = CM, wasInj = c.inj, n = 0;
    while (n++ < 60) { cmWeek(true, null, true); if (c.pending || c.retired || (!wasInj && c.inj) || (wasInj && !c.inj) || cmEventNow()) break; }
  }
  // ---- rivals: named pairs that keep showing up at this level, with a head-to-head record
  function cmRandLook() { var rp = function (k) { return LOOKS[k][Math.floor(rnd() * LOOKS[k].length)]; }; return Object.assign({}, BASE_LOOK, { hair: rp('hair'), hc: LOOKS.hc[1 + Math.floor(rnd() * 5)], sk: rp('sk'), top: oneOf(['tank', 'tee', 'jersey']), shorts: rp('shorts'), head: rnd() < 0.4 ? rp('head') : 'none', headc: rp('headc'), glasses: rnd() < 0.3 ? 'sunglasses' : 'none' }); }
  function cmRivals() {
    var c = CM; c.rivals = c.rivals || [];
    var old = c.rivals.filter(function (r) { return r.stage !== c.stage && r.w + r.l > 0; }).sort(function (a2, b2) { return (b2.w + b2.l) - (a2.w + a2.l); })[0];
    var n = 2;
    if (c.world) {   // rivals are real teams in the player world; old rivals who moved up to her level keep the rivalry
      var W = c.world, keep = old && rnd() < 0.6 && old.pa && cmTeamOf(W, [old.pa, old.pb]);
      W.P.forEach(function (p) { delete p.rv; });   // last stage's rivalries are over
      if (keep && keep.p[0].m === keep.p[1].i && wdLvl(keep.p[0], W.y) === cmLvl(c)) { keep.p.forEach(function (p) { p.rv = 1; }); var mw = JSON.parse(JSON.stringify(old)); mw.id = 'r' + cmAbsW(c).toString(36) + 'm'; mw.stage = c.stage; c.rivals.push(mw); n = 1; cmNews('Old rivals ' + mw.a + ' and ' + mw.b + ' have moved up too. The rivalry continues.', true); }
      for (var wi = 0; wi < n; wi++) { var R = cmWorldRival(c); if (R) { R.id += wi; c.rivals.push(R); } }
      return;
    }
    if (old && rnd() < 0.6) { var mv = JSON.parse(JSON.stringify(old)); mv.id = 'r' + cmAbsW(c).toString(36) + 'm'; mv.stage = c.stage; mv.w = old.w; mv.l = old.l; c.rivals.push(mv); n = 1; cmNews('Old rivals ' + mv.a + ' and ' + mv.b + ' have moved up too. The rivalry continues.', true); }
    for (var i = 0; i < n; i++) { var a = oneOf(CM_LAST), b = oneOf(CM_LAST.filter(function (x) { return x !== a; })); c.rivals.push({ id: 'r' + cmAbsW(c).toString(36) + i, a: a, b: b, la: cmRandLook(), lb: cmRandLook(), edge: 2 + Math.floor(rnd() * 4), w: 0, l: 0, stage: c.stage }); }
  }
  // ---- season goals
  function cmNewGoals() {
    var c = CM, o = cmOvr(c.s), r = cmRank();
    if (c.goals) c.goals.list.forEach(function (g) { if (!g.done) cmNews('Missed season goal: ' + g.t + '.'); });
    var lbl = c.stage === 'youth' ? cmDiv(c.age) + ' season' : c.stage === 'college' ? c.year + ' college season' : c.year + ' pro season';
    var weak = cmRoleWeak(c), step = c.stage === 'youth' ? 6 : c.stage === 'college' ? 4 : 3;
    var winsN = c.stage === 'youth' ? 10 : c.stage === 'college' ? 14 : 12, rankT = Math.max(1, Math.floor(r * 0.6));
    var pool = [
      { k: 'final', t: 'Reach a final' }, { k: 'title', t: 'Win a tournament' },
      { k: 'rank', n: rankT, t: 'Climb to #' + rankT + ' in the rankings' },
      { k: 'skill', sk: weak, n: Math.min(99, c.s[weak] + step), t: 'Get ' + SKL[weak] + ' (her weakest for her role) to ' + Math.min(99, c.s[weak] + step) }
    ];
    if (c.stage === 'youth' && c.age >= 13) { var JN = CM_CAL.youth.events.filter(function (e) { return e.tier === 'nationals'; })[0], jn = c.world ? JN.need.rank : 60; pool.push({ k: 'rank', n: jn, t: 'Qualify for Junior Nationals (top ' + jn + ')' }); }
    if (c.stage === 'pro') pool.push({ k: 'rank', n: 10, t: 'Qualify for the Tour Finals (top 10)' });
    var pick = [{ k: 'wins', n: winsN, t: 'Win ' + winsN + ' matches' }];
    while (pick.length < 3) { var g = oneOf(pool); pool.splice(pool.indexOf(g), 1); if (g.k === 'rank' && pick.some(function (x) { return x.k === 'rank'; })) continue; pick.push(g); }
    pick.forEach(function (g) { g.base = g.k === 'wins' ? c.rec.w : g.k === 'final' ? (c.finals || 0) : g.k === 'title' ? c.titles.length : 0; g.rew = c.stage === 'pro' && rnd() < 0.4 ? 'money' : 'xp'; });
    c.goals = { label: lbl, list: pick };
  }
  function cmGoalProg(g) {
    var c = CM;
    if (g.k === 'wins') return { v: c.rec.w - g.base, n: g.n, txt: (c.rec.w - g.base) + ' / ' + g.n };
    if (g.k === 'final') return { v: (c.finals || 0) - g.base, n: 1, txt: '' };
    if (g.k === 'title') return { v: c.titles.length - g.base, n: 1, txt: '' };
    if (g.k === 'rank') { var r = cmRank(); return { v: r <= g.n ? 1 : 0, n: 1, txt: 'now #' + r }; }
    return { v: c.s[g.sk], n: g.n, txt: SKL[g.sk] + ' ' + c.s[g.sk] + ' / ' + g.n };
  }
  function cmGoals() {
    var c = CM; if (!c || !c.goals) return;
    c.goals.list.forEach(function (g) {
      if (g.done) return; var pr = cmGoalProg(g); if (pr.v < pr.n) return;
      g.done = true;
      if (g.rew === 'money') { c.money += 15000; cmNews('Goal complete: ' + g.t + '! Bonus: $15,000 from her sponsor.', true); }
      else { var x = {}; SK.forEach(function (k) { x[k] = 30; }); var ups = cmGain(x, 1); cmNews('Goal complete: ' + g.t + '! Bonus training: +30 XP to every skill' + (ups.length ? ' (+' + ups.join(', +') + ')' : '') + '.', true); }
    });
  }
  var cmFold = {};
  function cmRetire() { var c = CM; c.retired = true; c.pending = null; cmNews('Lily retires after ' + (c.year - CM_Y0 + 1) + ' seasons, ' + c.rec.w + ' wins and ' + c.titles.length + ' titles.', true); }

  /* ================= v106 UI: body card, weekly hours, specializations, the once-only measurement sheet ================= */
  var NETTXT = { 243: "7'11⅝\"", 224: "7'4⅛\"", 213: "7'0\"" };
  function netTxt(cm) { return UNITS === 'met' ? (cm / 100).toFixed(2) + ' m' : NETTXT[cm] || fLen(cm); }
  function fDlt(k, v) { if (Math.abs(v) < 0.005) return '±0'; if (k === 'vj') return (v >= 0 ? '+' : '-') + (UNITS === 'met' ? Math.abs(v).toFixed(1) + ' cm' : (Math.abs(v) / 2.54).toFixed(2) + '"'); return (v >= 0 ? '+' : '') + v.toFixed(2); }
  function unitsBtn() { return '<button type="button" class="btn ghost unitb" data-units="1"' + tipA('Units', 'Switch between feet and inches and metric. Everything in the game follows it.') + '>' + (UNITS === 'met' ? 'Metric' : 'Feet + inches') + '</button>'; }
  document.addEventListener('click', function (e) { var u = e.target.closest && e.target.closest('[data-units]'); if (!u) return; UNITS = UNITS === 'met' ? 'imp' : 'met'; try { localStorage.setItem('eli-units', UNITS); } catch (x) {} if ($('askSheet') && !$('askSheet').hidden) askRender(); try { renderEliBody(); } catch (x) {} if (tab === 'cm') renderCM(); else if (tab === 'co') renderCO(); });
  // the body card: what the game knows about a body, and what it means at the net
  function bodyHtml(b, o) {
    o = o || {}; if (!b) return '';
    var S = bodyStats(b), net = o.net || NETS[b.g], up = S.touch - net, upH = S.touchHard - net, bar = function (v) { return '<span class="xpt2"><i style="width:' + clamp(Math.round(v), 0, 100) + '%"></i></span>'; };
    var cap = b.cap || {}, R = o.ref ? refBody(b.g, o.ref.tv, o.ref.age) : null, rs = R ? bodyStats(R) : null;
    var cmp = function (v, rv, sm) { if (rv == null) return ''; var d = v - rv; return Math.abs(d) < (sm || 2) ? 'typical for the level' : (d > 0 ? 'above' : 'below') + ' typical for the level'; };
    var t = function (lbl, val, sub, tip, extra) { return '<div class="bt"' + tipA(lbl, tip) + ' tabindex="0"><span class="label">' + lbl + '</span><b>' + val + '</b>' + (extra || '') + '<span class="mini">' + sub + '</span></div>'; };
    var htSub = o.proj ? 'Adult: ' + fLen(o.proj.lo) + '–' + fLen(o.proj.hi) : BUILDL[b.build] + ' build';
    var tiles = [
      t('Height', fLen(b.h), htSub, (o.proj ? 'Still growing. Her adult height starts as a range around her parents (average of the two, minus about 2.5 inches for a girl) and narrows as she grows. Most of the growth comes in the first couple of seasons.\n\n' : '') + 'Height sets standing reach, which decides how far above the net you can attack and block.' + (rs ? '\n\nTypical at this level: ' + fLen(R.h) + '.' : '')),
      t('Standing reach', fLen(b.reach) + (b.est && b.est.reach ? '<small class="est">est.</small>' : ''), b.est && b.est.reach ? 'From height x 1.33' : b.adultH ? 'Grows with her' : 'Measured', 'Standing reach: one arm straight up, flat-footed. ' + (b.est && b.est.reach ? 'This one is an estimate (height x 1.33); a real measurement can be an inch or two either way.' : '') + (rs ? '\n\nTypical at this level: ' + fLen(R.reach) + '.' : '')),
      t('Vertical', fLen(b.vj, true), 'Sand ≈ ' + fLen(b.vj * sandK(b), true), 'Hard-court vertical jump. On sand it is lower, about ' + Math.round(sandK(b) * 100) + '% of it for this body; sand speed work narrows the gap.' + (cap.vj ? '\n\nCeiling right now: about ' + fLen(cap.vj * ageCapF(o.age || 25) * matF(o.age || 25) * (0.86 + 0.28 * clamp(S.relS, 0, 100) / 100), true) + '. Strength raises it; plyos turn strength into jump.' : '') + (b.legF ? '\n\nHeavy leg work this week: about ' + Math.round(b.legF * 100) + '% of the jump is missing until the legs come back.' : '')),
      t('Touch on sand', fLen(S.touch), 'Hard court ' + fLen(S.touchHard), 'How high your hand gets at the top of an approach jump: reach plus jump. Sand: ' + fLen(S.touch) + '. Hard court: ' + fLen(S.touchHard) + '.'),
      t('Above the net', fSgn(up), 'Hard court ' + fSgn(upH) + ' · net ' + netTxt(net), 'How far your touch clears the tape on sand (' + netTxt(net) + (net === NETS.m ? ", the men's net; coed uses it too" : net === NETS.f ? ", the women's net" : ', a youth net') + '). More room means steeper swings and bigger blocks.' + (rs ? '\n\nTypical at this level: ' + fSgn(rs.touch - net) + '. ' + (up - (rs.touch - net) >= 0 ? 'You have ' + fLen(up - (rs.touch - net), true) + ' more than that.' : 'You give up ' + fLen((rs.touch - net) - up, true) + ' to that, so win with shots, reads and defense.') : '')),
      t('Strength', Math.round(b.str), cmp(b.str, R && R.str, 4) || 'of 100', 'Raises the ceiling for power and vertical. Slow to build, slow to fade: about one session a week holds it.' + (cap.str ? '\n\nGenetic ceiling about ' + Math.round(cap.str) + '.' : '') + '\nStrength relative to body weight is what jumps: ' + Math.round(S.relS) + '.', bar(b.str)),
      t('Sand speed', Math.round(b.spd), cmp(b.spd, R && R.spd, 4) || 'of 100', 'Agility and first steps in the sand: defensive range and chasing. Extra weight slows it unless strength keeps up (effective now: ' + Math.round(S.spdE) + ').' + (cap.spd ? '\n\nCeiling about ' + Math.round(cap.spd) + '.' : ''), bar(b.spd)),
      t('Conditioning', Math.round(b.cond), cmp(b.cond, R && R.cond, 4) || 'of 100', 'How much the legs fade late in sets and on long tournament days. Fast to gain, fast to lose: it fades first when training stops.', bar(b.cond)),
      t('Weight', fWt(b.wt), BUILDL[b.build] + ' build', BUILDD[b.build] + '\n\nThe frame\'s usual weight: ' + fWt(S.wi) + '. More weight adds power, but costs sand speed unless strength keeps up.' + (o.wtNote ? '\n\n' + o.wtNote : ''))
    ];
    return '<div class="bgrid">' + tiles.join('') + '</div>';
  }

  /* ---- weekly hours ---- */
  function cmAsp(c) { var A = CM_ARCH[c.arch]; return c.arch === 'allround' ? { asp: SK.slice(), aspF: 1.03 } : { asp: A ? A.plus : [], aspF: 1.1 }; }
  function trBudgetCM(c) { return c.stage === 'pro' ? 25 : c.stage === 'college' ? 20 : c.age >= 14 ? 12 : 8; }
  function trStageTxt(c) { return c.stage === 'pro' ? 'Pro: about 25 hours a week' : c.stage === 'college' ? 'College: 20 hours a week (the college in-season limit)' : c.age >= 14 ? 'High school club: about 12 hours a week' : 'Youth club: about 8 hours a week'; }
  function trCtx(w) {
    if (w === 'cm') {
      var c = C.cm, B = trBudgetCM(c), A = cmAsp(c), sch = c.stage === 'college' && c.school ? c.school.tb : 1;
      var em = clamp(c.energy / 70, 0.45, 1.1) * (cmPerk('coach') ? 1.1 : 1) * (c.partner && c.partner.trait === 'critic' ? 1.08 : 1);
      return { o: c, t: c.tr, ctx: { B: B, age: c.age, energy: c.energy, asp: A.asp, aspF: A.aspF, spx: cmXpM(c), riskM: cmPerk('physio') ? 0.4 : 1, base: 20 }, xpOf: function (k, x) { return x * em * cmAgeMult(c.age) * clamp((c.cap[k] - c.s[k]) / 18, 0.08, 1) * sch; } };
    }
  }
  function trRowsData(w) {
    var T = trCtx(w), o = T.o, t = T.t, R = trCalc(o, t, T.ctx), out = { R: R, T: T, g: {} };
    TRS.forEach(function (k) { out.g[k] = T.xpOf(k, R.x[k]); });
    if (o.bd) { var b = JSON.parse(JSON.stringify(o.bd)), d = bodyWeek(b, t, o.age, { wtFixed: true }); out.g.str = d.str; out.g.plyo = d.vj; out.g.cond = d.cond; out.g.sand = d.spd; }
    var R0 = trCalc(o, Object.assign({}, t, { rec: 0 }), T.ctx); out.g.rec = { e: R.dE - R0.dE, r: R0.risk ? 1 - R.risk / R0.risk : 0 };
    return out;
  }
  function trGainTxt(k, v) { if (TRS.indexOf(k) >= 0) return v >= 0.5 ? '+' + Math.round(v) + ' XP' : '-'; if (k === 'rec') return v && (v.e || v.r) ? '+' + Math.round(v.e) + ' energy' : '-'; if (v == null) return '-'; return k === 'plyo' ? fDlt('vj', v) : fDlt(k, v); }
  function trMax(B) { return Math.max(8, Math.round(B * 0.5)); }
  /* ---- body losses on Lily's Train: amber, with the cause bodyWeek() actually applies ---- */
  // bodyWeek moves each trait toward a level the week's work supports: ceiling x age factor x (base + share from the work).
  // A trait falls when it sits above that level: either the work is short of what holds it, or even full work can't hold it
  // (her age past 28, a body still growing, or for the jump, too little strength for her weight).
  function trHeInv(e, div) { var x = e * div / 2.4; return x >= 0.999 ? 99 : -2.4 * Math.log(1 - x); }   // hours whose trHe()/div equals e
  function hUp(h) { return Math.max(0.5, Math.ceil(h * 2 - 1e-6) / 2); }
  function bodyWhy(o, t, k) {
    var b = o.bd, age = o.age, cF = ageCapF(age), mF = matF(age), hs = function (x) { return x + ' h'; }, bk = ({ str: 'str', plyo: 'vj', cond: 'cond' })[k] || 'spd', K2 = BODY_K[bk];
    var ageTxt = cF < 1 ? ' Past 28 her ceiling slowly drops with age.' : '', growTxt = mF < 1 ? ' Her body is still growing, so she can only hold so much at ' + age + '.' : '';
    var lim = function (what, full, fmt) { return 'Even full ' + what + ' can\'t hold this level right now: it settles near ' + fmt(full) + '.' + ageTxt + growTxt; };
    var rnd = function (v) { return Math.round(v); }, cap = bodyCeil(b, age, bk), cur = b[bk];
    // hours of the trait's own work that put the target at today's level (the same formula bodyWeek uses, run backwards)
    var need = hUp(Math.max(0, trHeInv(clamp((cur / cap - K2.lo) / K2.span, 0, 1), K2.div) - bodyHrs(t, bk, true)));
    if (k === 'str') {
      if (cur > cap) return lim('strength work', cap, rnd);
      return 'Not enough strength work to hold it: ' + hs(t.str || 0) + ' this week. About ' + hs(need) + ' a week holds ' + Math.round(cur) + '. Strength fades slowly.';
    }
    if (k === 'plyo') {
      if (cur > cap) return 'Her jump is above what her strength for her body weight supports right now (about ' + fLen(cap, true) + '). More [[str|strength]] raises that ceiling.' + ageTxt + growTxt;
      return 'Not enough jump work to hold it: ' + hs(t.plyo || 0) + ' of plyos this week (hitting and blocking count a little). About ' + hs(need) + ' of plyos holds ' + fLen(cur, true) + '.';
    }
    if (k === 'cond') {
      if (cur > cap) return lim('conditioning', cap, rnd);
      return 'Not enough conditioning to hold it: ' + hs(t.cond || 0) + ' this week (skill and sand hours count a little). About ' + hs(need) + ' holds ' + Math.round(cur) + '. Conditioning is the first thing to fade.';
    }
    if (cur > cap) return lim('sand speed work', cap, rnd);
    return 'Not enough sand speed work to hold it: ' + hs(t.sand || 0) + ' this week (defense and passing count a little). About ' + hs(need) + ' holds ' + Math.round(cur) + '.';
  }
  function trGainHtml(w, k, v, o, t) {
    var txt = trGainTxt(k, v);
    if (w !== 'cm' || TRB.indexOf(k) < 0 || k === 'rec' || v == null || v > -0.005 || !o.bd) return esc(txt);
    var nm = TRL[k] || k;
    return '<span class="loss tt" tabindex="0"' + tipA(nm + ': losing ' + txt.replace(/^-/, ''), bodyWhy(o, t, k)) + '>&minus;' + esc(txt.replace(/^-/, '')) + '</span>';
  }

  function trLive(w) {
    var D = trRowsData(w), t = D.T.t; var s = $('trs-' + w); if (s) s.innerHTML = trSumHtml(D);
    TRK.forEach(function (k) { var h = $('trh-' + w + '-' + k), g = $('trg-' + w + '-' + k); if (h) h.textContent = (t[k] || 0) + ' h'; if (g) g.innerHTML = trGainHtml(w, k, D.g[k], D.T.o, t); });
    hbSync(w); if (w === 'cm') stripLive('cm', t);
    if (w === 'cm' && C.cm && !Array.isArray(C.cm.ptK)) {   // auto partner skills follow the hours (src/30a): keep the checks in step
      var on = ptShareSk(C.cm), cap = ptShareCap(C.cm), n = Object.keys(on).length, pk = document.querySelectorAll('#trp-' + w + ' .ptk');
      for (var j = 0; j < pk.length; j++) { var kk = pk[j].dataset.k; pk[j].classList.toggle('on', !!on[kk]); pk[j].setAttribute('aria-pressed', String(!!on[kk])); pk[j].innerHTML = on[kk] ? '&#10003;' : ''; if (!on[kk] && n >= cap) pk[j].setAttribute('aria-disabled', 'true'); else pk[j].removeAttribute('aria-disabled'); }
    }
    var pb = document.querySelectorAll('#trp-' + w + ' .trpre [data-v]'); for (var i = 0; i < pb.length; i++) pb[i].setAttribute('aria-pressed', String(trPresetOn(w, pb[i].dataset.v)));
  }
  function trSet(w, k, v) {
    var o = C.cm; if (!o) return; if (!o.tr) o.tr = trPreset('bal', trBudgetCM(o));
    o.tr[k] = clamp(Math.round((+v || 0) * 2) / 2, 0, 15);
    if (w === 'cm') { CM = o; o.plan.focus = trTop(o.tr); o.plan.int = trInt(o.tr, trBudgetCM(o)); }
  }
  function trApplyPreset(w, kind) {
    var o = C.cm, B = trBudgetCM(o), weak = cmRoleWeak(o);
    o.tr = kind === 'real' ? (realAvgHours() || trPreset('bal', B)) : trPreset(kind, B, weak);
    if (w === 'cm') { o.plan.focus = trTop(o.tr); o.plan.int = trInt(o.tr, B); }
  }
  document.addEventListener('input', function (e) { var el = e.target; if (!el.dataset || el.dataset.tr == null) return; trSet(el.dataset.trw, el.dataset.tr, el.value); trLive(el.dataset.trw); });
  document.addEventListener('change', function (e) { var el = e.target; if (!el.dataset || el.dataset.tr == null) return; save(); });

  /* ---- specializations: the pick, and the panel ---- */
  function specSlotIdx(c) { return clamp(specCount(c), 0, 2); }
  function specPickHtml(c) {
    var slot = specSlotIdx(c), when = ['at 16', 'in college', 'as a pro'][slot];
    var cards = SPK.filter(specOpen).map(function (k) {
      var S = SPEC[k], have = (c.spec && c.spec[k]) || 0, v = specVal(c, k), need = specNeed(k, slot), ok = v >= need && have < 3;
      var boost = (S.sk || []).map(function (s) { return SKL[s]; }).concat(S.bd ? [{ spd: 'Sand speed', str: 'Strength', cond: 'Conditioning', vj: 'Vertical' }[S.bd]] : []).join(' + ');
      return { ok: ok, v: v - need, h: '<div class="dcard spc' + (ok ? '' : ' lockd') + '"><div class="px spn">' + esc(S.n.toUpperCase()) + (have ? ' · ' + ROMAN[have] + ' → ' + ROMAN[have + 1] : '') + '</div><span class="rchip px">' + esc(S.ab.toUpperCase()) + '</span><div class="mini">' + esc(S.d) + '</div><div class="mini"><b>Boosts:</b> ' + esc(boost) + ' (+20% XP, +4 ceiling)' + (S.pas ? ' · always on' : '') + '</div><div class="mini ' + (ok ? 'okc' : 'noc') + '">' + (ok ? 'Qualifies: ' : 'Needs ') + esc(String(specFmt(k, need))) + (ok ? '' : ', she has ' + esc(String(specFmt(k, v)))) + '</div><button type="button" class="btn big ' + (ok ? 'gobtn' : 'ghost') + '" data-act="specpick" data-k="' + k + '"' + (ok ? '' : ' disabled') + '>' + (have ? 'Upgrade to ' + ROMAN[have + 1] : 'Specialize') + '</button></div>' };
    }).sort(function (a, b) { return (b.ok - a.ok) || (b.v - a.v); });
    return '<section class="panel draftp"><div class="ptitle px">' + icon('star', 12) + ' SPECIALIZATION ' + (slot + 1) + ' OF 3' + infoChip('Specializations', 'Lily picks one ' + when + '. Each gives more XP in its skills, a higher ceiling on them, and a unique ability nobody else has unless it is their specialization too. A later pick can be a new one or the same one again (tier II, then III). Permanent: no respec.') + '</div><div class="mini">Pick who Lily becomes. The ones she qualifies for are first. Swipe for more.</div><div class="draft">' + cards.map(function (x) { return x.h; }).join('') + '</div><button type="button" class="btn ghost wide" data-act="speclater">Decide later (8 weeks)</button></section>';
  }
  function specPanelHtml(c) {
    var sp = c.spec || {}, ks = Object.keys(sp).filter(function (k) { return SPEC[k]; }), owed = specOwed(c), nx = specSlots(c) >= 3 ? '' : c.age < 16 ? 'First one at 16' : c.stage === 'youth' ? 'Next one in college' : c.stage === 'college' ? 'Next one as a first-year pro' : '';
    var manualAny = ks.some(function (k) { return !SPEC[k].pas; });
    return '<section class="panel"><div class="ptitle px">' + icon('star', 12) + ' SPECIALIZATIONS' + infoChip('Specializations', 'Unlock at 16, in college and in the first pro season. More XP in the boosted skills, a higher ceiling, and a unique ability.\n\nAuto: the ability works on its own whenever its conditions come up. Manual: it stays off until you fire it in a match, then runs 2.5 times as strong for 8 rallies, once a set. Simmed matches fire it on a 3-point run against her or late in the set. Auto is steadier; Manual pays off when you pick the big moments.') + '</div>' +
      (ks.length ? ks.map(function (k) { return '<div class="spown"><b>' + esc(SPEC[k].n) + ' ' + ROMAN[sp[k]] + '</b><span class="mini tt" tabindex="0"' + tipA(SPEC[k].ab, SPEC[k].d) + '>' + esc(SPEC[k].ab) + (SPEC[k].pas ? ' · always on' : '') + '</span></div>'; }).join('') : '<div class="mini">None yet. ' + esc(nx) + '.</div>') +
      (owed && !(c.pending && c.pending.type === 'spec') ? '<button type="button" class="btn big gobtn wide" data-act="specnow">Pick a specialization now</button>' : '') +
      (manualAny ? '<div class="mates" role="group" aria-label="Ability mode">' + ['auto', 'manual'].map(function (m) { return '<button type="button" class="btn ghost" data-act="specmode" data-v="' + m + '" aria-pressed="' + ((c.specMode || 'auto') === m) + '">' + (m === 'auto' ? 'Auto' : 'Manual') + '</button>'; }).join('') + '</div>' : '') + (ks.length && nx ? '<div class="mini">' + esc(nx) + '.</div>' : '') + '</section>';
  }

  /* ---- once per career: confirm the body numbers of a career saved before they existed ----
     New careers set them on their start screens, so this never opens on launch or for a new career.
     It opens once, the first time an older career is opened, and only after the account save has loaded. */
  var ASK = { open: false, eli: null, cl: null }, ASK_DB = !!(window.claude && window.claude.use);
  function htOpts(cm, lo, hi) {
    var out = '', i;
    if (UNITS === 'met') { for (i = lo; i <= hi; i++) out += '<option value="' + i + '"' + (Math.round(cm) === i ? ' selected' : '') + '>' + i + ' cm</option>'; return out; }
    var ci = Math.round(cm / 2.54); for (i = Math.round(lo / 2.54); i <= Math.round(hi / 2.54); i++) out += '<option value="' + (i * 2.54).toFixed(2) + '"' + (ci === i ? ' selected' : '') + '>' + Math.floor(i / 12) + "'" + (i % 12) + '"</option>'; return out;
  }
  function vjOpts(cm) { var out = '', i; if (UNITS === 'met') { for (i = 15; i <= 115; i++) out += '<option value="' + i + '"' + (Math.round(cm) === i ? ' selected' : '') + '>' + i + ' cm</option>'; return out; } var ci = Math.round(cm / 2.54); for (i = 6; i <= 45; i++) out += '<option value="' + (i * 2.54).toFixed(2) + '"' + (ci === i ? ' selected' : '') + '>' + i + '"</option>'; return out; }
  function buildOpts(v) { return Object.keys(BUILDL).map(function (k) { return '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + BUILDL[k] + '</option>'; }).join(''); }
  function askNeeded(t) { var c = C.cm; if (c && !c.retired) cmBodyFix(c); C.asked = C.asked || {}; return { eli: false, cl: t === 'cm' && !!(c && !c.retired && c.bdEst && !C.asked.clover) }; }
  function askMaybe() {
    if (ASK_DB) return;   // wait for the account save; it may already hold the answers
    var t = typeof tab === 'undefined' ? '' : tab;
    if (ASK.open) { var M = askNeeded(t); if ((ASK.eli && !M.eli && !ASK.edit) || (ASK.cl && !M.cl)) askClose(); return; }
    if (!$('menu').hidden || cmBusy) return;   // a late save snapshot must not interrupt a career match
    var N = askNeeded(t); if (!N.eli && !N.cl) return; ASK.edit = false; ASK.eli = N.eli ? eliBodyDefault() : null; ASK.cl = N.cl ? { young: C.cm.age < 17, h: C.cm.bd.adultH, mom: 165, dad: 180, build: C.cm.bd.build } : null; ASK.open = true; askRender(); }
  function askEdit() { ASK.eli = JSON.parse(JSON.stringify(C.eliBody || eliBodyDefault())); ASK.cl = null; ASK.edit = true; ASK.open = true; askRender(); }
  function askRender() {
    var box = $('askSheet'); if (!box) { box = document.createElement('div'); box.id = 'askSheet'; document.body.appendChild(box); }
    var E = ASK.eli, L = ASK.cl, wtv = E ? (UNITS === 'met' ? Math.round(E.wt) : Math.round(E.wt * 2.20462 * 10) / 10) : 0;
    var eH = E ? '<div class="askg"><b class="px">BARE</b><div class="mini">Used in the Simulator and the Rec Career. Fill in what you know; the rest stays an estimate.</div><div class="srgrid">' +
      '<label class="lk"><span>Height</span><select id="askEH">' + htOpts(E.h, 150, 215) + '</select></label>' +
      '<label class="lk"><span>Standing reach</span><select id="askER">' + htOpts(E.reach, 190, 290) + '</select></label>' +
      '<label class="lk"><span>Vertical (hard court)</span><select id="askEV">' + vjOpts(E.vj) + '</select></label>' +
      '<label class="lk"><span>Build</span><select id="askEB">' + buildOpts(E.build) + '</select></label>' +
      '<label class="lk"><span>Weight (' + (UNITS === 'met' ? 'kg' : 'lb') + ')</span><input type="number" id="askEW" min="30" max="400" step="0.1" value="' + wtv + '" inputmode="decimal"></label></div>' +
      '<div class="mini">Reach is ' + (E.est && E.est.reach ? 'estimated as height x 1.33. A real measurement (one arm up, flat-footed) beats it.' : 'yours.') + (REAL && REAL.wt ? ' Weight comes from your latest Quest Log weigh-in (' + esc(REAL.wtD) + ').' : '') + '</div></div>' : '';
    var cH = L ? '<div class="askg"><b class="px">LILY</b><div class="mini">' + (L.young ? 'She is still growing. Her adult height is drawn from her parents\' heights.' : 'She is done growing.') + '</div><div class="srgrid">' +
      (L.young ? '<label class="lk"><span>Mom\'s height</span><select id="askCM">' + htOpts(L.mom, 145, 195) + '</select></label><label class="lk"><span>Dad\'s height</span><select id="askCD">' + htOpts(L.dad, 155, 210) + '</select></label>' : '<label class="lk"><span>Lily\'s height</span><select id="askCH">' + htOpts(L.h, 145, 200) + '</select></label>') +
      '<label class="lk"><span>Build</span><select id="askCB">' + buildOpts(L.build) + '</select></label></div></div>' : '';
    box.innerHTML = '<div class="sheetbg"></div><div class="sheet anim" role="dialog" aria-modal="true" aria-label="Body measurements"><div class="sheeth"><span class="px">BODY MEASUREMENTS</span>' + unitsBtn() + '</div><div class="sheetb">' + (ASK.edit ? '' : '<div class="mini">This career was saved before height, reach, jump, strength, speed and conditioning were real stats. Check them once; you can change them later. Reach is measured above the net.</div>') + eH + cH +
      '<div class="row2"><button type="button" class="btn big gobtn" id="askSave">Save</button><button type="button" class="btn big ghost" id="askSkip">' + (E && !C.eliBody || L ? 'Keep the estimates' : 'Cancel') + '</button></div></div></div>';
    box.hidden = false;
  }
  function askClose() { var b = $('askSheet'); if (b) { b.hidden = true; b.innerHTML = ''; } ASK.open = false; }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest || !t.closest('#askSheet')) return;
    if (t.id === 'askSkip') { C.asked = C.asked || {}; if (ASK.eli && !C.eliBody) { C.eliBody = cleanBody(ASK.eli, 'm'); C.asked.eli = 1; } if (ASK.cl) { C.asked.clover = 1; C.cm.bdEst = 0; } askClose(); try { renderEliBody(); } catch (x) {} if (tab === 'cm') renderCM(); save(); return; }
    if (t.id !== 'askSave') return;
    C.asked = C.asked || {};
    if (ASK.eli) {
      var E = ASK.eli, h = +$('askEH').value, r = +$('askER').value, wIn = +$('askEW').value;
      E.est = { reach: Math.abs(r - h * 1.33) < 1.4 && (!C.eliBody || (C.eliBody.est && C.eliBody.est.reach)) };
      E.h = h; E.reach = r; E.vj = +$('askEV').value; E.build = $('askEB').value; if (wIn > 0) E.wt = UNITS === 'met' ? wIn : wIn / 2.20462;
      E.cap = E.cap || {}; E.cap.vj = Math.round(E.vj / 0.85 + 4); E.cap.str = E.cap.str || 72; E.cap.spd = E.cap.spd || 68;
      C.eliBody = cleanBody(E, 'm'); C.asked.eli = 1;
    }
    if (ASK.cl && C.cm) {
      var c = C.cm, b = c.bd, bl = $('askCB').value;
      if (ASK.cl.young) { var mp = (+$('askCM').value + +$('askCD').value) / 2 - 6.5; b.mpH = Math.round(mp * 10) / 10; b.adultH = Math.round((mp + gauss(4.3)) * 10) / 10; }
      else { var hh = +$('askCH').value; b.adultH = b.mpH = Math.round(hh * 10) / 10; }
      b.h = Math.round(b.adultH * growF(c.age + ((c.week - CM_BDAY + 52) % 52) / 52, 'f') * 10) / 10; b.reach = Math.round(b.h * (b.rr || 1.33) * 10) / 10;
      if (b.build !== bl) { b.build = bl; b.wt = Math.round(wtIdeal(b.h, 'f', bl) * 10) / 10; }
      c.bdEst = 0; C.asked.clover = 1;
    }
    askClose(); try { renderEliBody(); } catch (x) {} if (tab === 'cm') renderCM(); save();
  });
  function renderEliBody() {
    var el = $('eliBodyGrid'); if (!el) return; var b = C.eliBody || eliBodyDefault();
    el.innerHTML = bodyHtml(b, { net: NETS.m, ref: { tv: tvOf(ovrOf(eli)) }, wtNote: REAL && REAL.wt ? 'From your Quest Log weigh-in on ' + REAL.wtD + '.' : '' }) + '<div class="row">' + '<button type="button" class="btn ghost" id="eliBodyEdit">Edit measurements</button>' + unitsBtn() + '</div>' + (REAL ? '<div class="mini">Real-life sync: ' + esc(REAL.at || '') + '. ' + realSumTxt() + '</div>' : '');
  }
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'eliBodyEdit') askEdit(); });
  function realSumTxt() { if (!REAL) return ''; var n = REAL.n; return (n.full || 0) + ' full-body sessions, ' + (n.court || 0) + ' court days, ' + (n.mob || 0) + ' stretching days, ' + REAL.games.length + ' rated games logged.'; }

  /* ---- Lily v106: her past, her body, her weekly hours ---- */
  var PAST = { mom: 167.6, dad: 182.9, bg: 'none', kid: 'none', build: 'average', asp: 'allround', inj: 'real', opp: 'real', gro: 'real' };
  // her look on the start screen (Wardrobe before the career starts); cmNew dresses her in it
  function pastLook() { if (!PAST.look) PAST.look = Object.assign({}, BASE_LOOK, { hair: 'ponytail', hc: 'brown', sk: 2, top: 'tank', shorts: 'black', head: 'visor', headc: 'gold' }); PAST.look.body = PAST.build; return PAST.look; }
  function cmBodyFix(c) {
    if (!c) return; c.g = 'f';
    if (!c.bd || !c.bd.h) { c.bd = cmBodyGuess(c); c.bdEst = 1; }
    if (!c.spec || typeof c.spec !== 'object') c.spec = {};
    if (!c.tr) c.tr = trFromOld(c.plan && c.plan.focus, c.plan && c.plan.int, trBudgetCM(c));
  }
  function cmLevelTV(c) { var ev = cmEvents(); return ev.length ? ev[Math.floor(ev.length / 2)].base * TVK : tvOf(cmOvr(c.s)); }
  function cmBodyHtml(c) {
    var a = c.age + ((c.week - CM_BDAY + 52) % 52) / 52;
    return bodyHtml(c.bd, { net: netOf('f', c.age), ref: { tv: cmLevelTV(c), age: c.stage === 'youth' ? c.age : null }, age: c.age, proj: c.bd.adultH && a < 17 ? cmHtProj(c.bd, a) : null });
  }
  /* ---- Train > Body: her body beside the net and a typical player's, and what it adds in a match (Eli, Dec 15 2026: 1D).
     The figures are her own match sprite (the atlas body, never drawn here), scaled to each height; the typical player is the same sprite as a shadow. ---- */
  function cmBodyRef(c) { var R = refBody('f', cmLevelTV(c), c.stage === 'youth' ? c.age : null); return { R: R, net: netOf('f', c.age) }; }
  function cmBodyPicHtml(c) {
    var b = c.bd; if (!b || !b.h) return '';
    var X = cmBodyRef(c), R = X.R, net = X.net, M = bodyMods(b, net, R, net, false), MR = bodyMods(R, net, R, net, false), S = bodyStats(b), RS = bodyStats(R);
    var id = 'bpic' + (++SPRN), n1 = function (v) { var r = Math.round(v * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(1); };
    SPRQ.push({ id: id, ci: 0, fn: function () { bodyPicDraw(id, c); } });
    var dT = S.touch - RS.touch, dS = S.spdE - RS.spdE, dP = S.pow - RS.pow, fade = MR.fr ? Math.round((M.fr / MR.fr - 1) * 100) : 0;
    var why = function (d, more, less) { return Math.abs(d) < 0.5 ? 'about typical' : d > 0 ? more : less; };
    var L = [
      ['Block', M.block, dT, 'touch ' + (Math.abs(dT) < 1 ? 'the same as' : fLen(Math.abs(dT), true) + (dT > 0 ? ' higher than' : ' lower than')) + ' typical', 'Blocking: every 7 cm (about 3") of extra touch over the net is about +1. Capped at 5.5 either way.'],
      ['Hit', M.hit, dT, 'touch and power: ' + why(dT + dP / 2, 'more room over the net', 'less room over the net'), 'Hitting: every 9 cm (about 3.5") of extra touch is about +1, plus up to 2.5 from power (strength, weight and jump).'],
      ['Serve', M.serve, dP, 'power ' + why(dP, 'above', 'below') + (Math.abs(dP) < 0.5 ? '' : ' typical'), 'Serving: a little from power and from reach.'],
      ['Pass', M.pass, dS, 'sand speed ' + (Math.abs(dS) < 0.5 ? 'about typical' : (dS > 0 ? '+' : '−') + Math.round(Math.abs(dS)) + ' vs typical'), 'Passing and setting: quicker first steps in the sand get her to more balls. Every 24 points of speed is about +1 to passing (36 for setting).'],
      ['Set', M.set, dS, 'from sand speed too', 'Setting: every 36 points of sand speed over typical is about +1.']
    ];
    var row = function (r) { var cl = r[1] >= 0.05 ? 'up' : r[1] <= -0.05 ? 'dn' : ''; return '<li tabindex="0"' + tipA(r[0] + ' ' + n1(r[1]), r[4] + '\n\nThese are rating points added to her ' + r[0].toLowerCase() + ' in every match, before tiredness.') + '><b class="' + cl + '">' + r[0] + ' ' + n1(r[1]) + '</b><span>' + esc(r[3]) + '</span></li>'; };
    var fl = '<li tabindex="0"' + tipA('Late in sets', 'Conditioning sets how fast the legs fade during a match and a long tournament day. Typical for the level is 0%.') + '><b class="' + (fade <= -3 ? 'up' : fade >= 3 ? 'dn' : '') + '">Fade ' + (fade > 0 ? '+' : fade < 0 ? '−' : '') + Math.abs(fade) + '%</b><span>' + (Math.abs(fade) < 3 ? 'tires like a typical player' : fade < 0 ? 'tires slower than typical' : 'tires faster than typical') + '</span></li>';
    var wx = b.wt - S.wi, wl = wx > 1.5 ? '<li tabindex="0"' + tipA('Weight', 'Each kilogram over her frame\'s usual weight costs about 0.9 sand speed, unless strength above 50 covers it.') + '><b class="' + (S.spdE < b.spd - 0.5 ? 'dn' : '') + '">Speed ' + n1(S.spdE - b.spd) + '</b><span>' + fWt(wx) + ' over her frame\'s usual weight</span></li>' : '';
    var aria = 'Lily, ' + fLen(b.h) + ', touches ' + fLen(S.touch) + ' on sand; a typical player at her level is ' + fLen(R.h) + ' and touches ' + fLen(RS.touch) + '; the net is ' + fLen(net) + '.';
    return '<div class="bpic"><canvas id="' + id + '" width="240" height="210" role="img" aria-label="' + esc(aria) + '"></canvas><div><div class="mini">In a match, compared with a typical player at her level' + infoChip('Body in a match', 'Her body adds to or takes from her skill ratings in every match, measured against a typical player at the level she plays. Height and jump decide how high her hand gets over the net; strength and weight decide power; sand speed decides range.') + '</div><ul class="beff">' + L.map(row).join('') + fl + wl + '</ul></div></div>';
  }
  function bodyPicDraw(id, c) {
    var el = $(id); if (!el || !c || !c.bd) return;
    var b = c.bd, X = cmBodyRef(c), R = X.R, net = X.net, S = bodyStats(b), RS = bodyStats(R), cs = getComputedStyle(el), ink = cs.color || '#222';
    var dpr = Math.min(3, window.devicePixelRatio || 1), W = 240, H = 210; el.width = W * dpr; el.height = H * dpr;
    var g = el.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
    var top = Math.max(S.touch, RS.touch, net) + 18, y0 = H - 14, k = (y0 - 6) / top, yOf = function (cm) { return Math.round(y0 - cm * k) + 0.5; };
    // her sprite, drawn once off screen and cropped to the figure, so either height scales the same body
    var oc = document.createElement('canvas'); oc.width = 32; oc.height = 56; var og = oc.getContext('2d'); og.setTransform(2, 0, 0, 2, 0, 0); og.imageSmoothingEnabled = false;
    player(0, og, 8, 27, c.look, tok('--leg'), null, 'idle', 1, false, 0);
    var bx = [0, 0, 32, 56]; try { var d = og.getImageData(0, 0, 32, 56).data, x0 = 32, x1 = -1, t0 = 56, t1 = -1; for (var yy = 0; yy < 56; yy++) for (var xx = 0; xx < 32; xx++) if (d[(yy * 32 + xx) * 4 + 3] > 20) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < t0) t0 = yy; if (yy > t1) t1 = yy; } if (x1 >= x0) bx = [x0, t0, x1 - x0 + 1, t1 - t0 + 1]; } catch (e) {}
    var sh = document.createElement('canvas'); sh.width = 32; sh.height = 56; var sg = sh.getContext('2d'); sg.drawImage(oc, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = ink; sg.fillRect(0, 0, 32, 56);
    var fig = function (src, cx0, hcm, a) { var hp = hcm * k, wp = hp * bx[2] / bx[3]; g.globalAlpha = a; g.drawImage(src, bx[0], bx[1], bx[2], bx[3], Math.round(cx0 - wp / 2), Math.round(y0 - hp), Math.round(wp), Math.round(hp)); g.globalAlpha = 1; };
    var xR = 58, xL = 132, xN = 196;
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1;
    g.beginPath(); g.moveTo(4, y0 + 0.5); g.lineTo(W - 4, y0 + 0.5); g.stroke();   // sand
    g.fillRect(xN, yOf(net) - 1, 3, y0 - yOf(net) + 1);   // the post; from the side the net is a band one meter deep under the tape
    g.globalAlpha = 0.35; g.fillRect(xN - 3, yOf(net), 3, yOf(net - 100) - yOf(net)); g.globalAlpha = 1;
    g.fillRect(xN - 4, yOf(net) - 1, 11, 3);   // the tape
    fig(sh, xR, R.h, 0.22); fig(oc, xL, b.h, 1);
    var mark = function (cm, x, lbl, a, dash) { var y = yOf(cm); g.globalAlpha = a; g.setLineDash(dash ? [3, 3] : []); g.beginPath(); g.moveTo(x - 16, y); g.lineTo(xN + 2, y); g.stroke(); g.setLineDash([]); g.font = '10px sans-serif'; g.textBaseline = 'bottom'; g.fillText(lbl, x - 16, y - 2); g.globalAlpha = 1; };
    mark(RS.touch, xR, 'Typical touch ' + fLen(RS.touch), 0.55, true);
    mark(S.touch, xL, 'Lily ' + fLen(S.touch), 1, false);
    g.font = '10px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Net', xN + 8, yOf(net) + 8); g.fillText(fLen(net), xN + 8, yOf(net) + 20);
    g.textAlign = 'center'; g.textBaseline = 'bottom'; g.globalAlpha = 0.7; g.fillText(fLen(R.h), xR, H - 1); g.globalAlpha = 1; g.fillText(fLen(b.h), xL, H - 1); g.textAlign = 'left';
  }
  function cmIdTxt(c) { var s = specTxt(c.spec); return s || (c.stage === 'youth' ? 'Aspiring ' : '') + (CM_ARCH[c.arch] ? CM_ARCH[c.arch].l : 'All-around'); }
  function pastTip(fx) { var t = []; if (fx.vj) t.push('jump ceiling +' + fx.vj + ' cm'); if (fx.str) t.push('strength ceiling +' + fx.str); if (fx.spd) t.push('speed +' + fx.spd); if (fx.cond) t.push('conditioning +' + fx.cond); if (fx.ski) Object.keys(fx.ski).forEach(function (k) { t.push(SKL[k] + ' +' + fx.ski[k]); }); return t.length ? t.join(', ') + '.' : 'No head start.'; }
  function cmPastProj() { var mp = (PAST.mom + PAST.dad) / 2 - 6.5; return 'Projected adult height: about ' + fLen(mp - 8.5) + ' to ' + fLen(mp + 8.5) + '. It narrows as she grows.'; }
  /* ---- save repairs (audit R4): everything an older save needs is fixed here, once, right after a save is loaded,
     synced or imported (and after a new career starts). Screens never repair the save. ---- */
  var SAVE_V = 2;   // C.sv: 1 (or missing) = saved before Dec 6, 2026, when these repairs ran while drawing the career screens
  /* ---- names of real organizations were replaced by invented ones (Dec 8, 2026; the full list is in docs/brand-names.md).
     Older saves still hold the old words in event names, titles and news lines, so migrate() rewrites them once. ---- */
  var BRAND_OLD = [['Olympic Games', 'Summit Games'], ['Olympic gold', 'Summit gold'], ['Olympian', 'Summiteer'], ['Olympics', 'Summit Games'], ['Olympic', 'Summit'],
    ['NCAA Pairs Championship', 'Collegiate Pairs Championship'], ['NCAA champion', 'Collegiate champion'], ['NCAA', 'Collegiate'], ['TruVolley', 'CourtRating']];
  function brandFix(v) {
    var i, k, s, o;
    if (typeof v === 'string') { s = v; for (i = 0; i < BRAND_OLD.length; i++) if (s.indexOf(BRAND_OLD[i][0]) >= 0) s = s.split(BRAND_OLD[i][0]).join(BRAND_OLD[i][1]); return s; }
    if (v && typeof v === 'object') { o = Array.isArray(v) ? v.map(function (x, j) { return j; }) : Object.keys(v); for (k = 0; k < o.length; k++) { var x = v[o[k]], y = brandFix(x); if (y !== x) v[o[k]] = y; } }
    return v;
  }
  function migrate() {
    var c = C.cm;   // a retired Bare career (C.ec) is kept exactly as saved
    if (c) brandFix(c);
    if (c) {
      CM = c;
      if (!c.retired) cmBodyFix(c);
      if (!c.yr0) c.yr0 = { s: Object.assign({}, c.s), ab: Object.keys(c.ab || {}), rank: cmRank(), ovr: cmOvr(c.s) };
      abCareerFix(c, 'Lily');
      if (!c.pfix) cmPartnerFix(c);
      if (c.pending && c.pending.type === 'partner' && c.pending.opts && c.pending.opts[0] && !c.pending.opts[0].role && !c.pending.opts[0].keep) c.pending.opts = cmPartnerChoice();   // older offers had no trade-offs
      if (!c.retired && !c.world) cmWorldInit(c);   // older saves get their player world once (rivals and partner join it)
      if (!c.notes || typeof c.notes !== 'object' || Array.isArray(c.notes)) c.notes = {};
      if (!c.retired && typeof c.rep !== 'number') c.rep = cmRepGuess(c);   // reputation (src/30e, Dec 11): older saves start from their ranking and recent titles   // her scouting notes (src/30b, Dec 10): older saves start with none
      ptHomeFix(c);   // and her partner moves onto her world player (src/30a)
      ptHistFix(c);   // and her partnership's history starts (src/30a, Stage 1)
      ptCpFix(c);   // and her chemistry splits into its three parts, and Lily gets a preferred court side (src/30a, Stage 3)
      if (!c.retired && c.world && !c.world.rk) cmRankInit(c);   // and start the world ranking at their old rank
      if (!c.retired && !c.rivals) { cmRivals(); cmNewGoals(); }
      cmWoFix(c);   // saved workouts (src/30): the old taper checkbox becomes the week-before-an-event choice
      if (c.wk7 || c.wkP) { c.wk7 = null; c.wkP = null; }   // the week plan and partner days were removed (Eli, Dec 15 2026: 7A, 5A): every week is Steady
      if (c.coach) coSeatOut(c);   // a coach seat saved inside her career (Dec 13 builds) ends: Coach Mode is its own mode now (src/36c)
      if (!LOOK_N[c.lk] || (c.stage === 'pro' && c.lk !== 'pro')) c.lk = cmLookGuess(c);   // a pro wears the pro look (older saves kept varsity until season end)
    }
    C.sv = SAVE_V;
  }
  // after loading or replacing C: repair it, and save at once if anything changed (so a repair that rolls dice isn't rolled again on the next load)
  function migrateAndSave() { var before = JSON.stringify(C); migrate(); if (JSON.stringify(C) !== before) save(); }
  function cmStart(P) {
    hlReset();
    if (typeof P === 'string') P = Object.assign({}, PAST, { asp: P });
    var c = cmNew(P.asp, P); C.cm = c; CM = c;
    c.world = cmWorldMake(c, Math.floor(rnd() * 4294967296)); c.world.rk = 1;   // the player world: its seed is the career's only draw for it
    if (c.diff) cmNews('Challenge for this career: ' + cmDiffTxt(c) + '.');
    cmNews('Happy 12th birthday, Lily! Mom and Dad signed her up for her first beach club season.', true);
    c.pending = { type: 'partner', opts: cmPartnerChoice() };
    cmRivals(); cmNewGoals(); migrate();
    save(); renderCM();
    try { guideMaybe(); } catch (x) {}   // first-five-minutes guide, once per device
  }
