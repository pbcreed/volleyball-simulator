  /* ---- career UI ---- */
  function cmSteps(E) {
    var out = (E.log || []).map(function (lg, i) { return '<span class="tstep ' + lg.res + '">' + esc(lg.rd || E.rounds[i] || 'Match') + ' · ' + lg.res + ' ' + esc(lg.sets) + '</span>'; });
    if (!E.done) { out.push('<span class="tstep now">' + esc(evRd(E)) + '</span>'); for (var i = E.ri + 1; i < E.rounds.length; i++) out.push('<span class="tstep">' + E.rounds[i] + '</span>'); }
    return '<div class="tsteps">' + out.join('') + '</div>';
  }
  function cmFinTxt(E) { return function (fin) { return (fin === 'dualW' ? 'Won the dual' : fin === 'dualL' ? 'Lost the dual' : FINL[fin]) + ' · +' + wdPtsOf(E.tier, fin) + ' pts'; }; }
  var CM_PSOPT = {
    style: ['Attacking style', [['power', 'Power: swings hard most of the time'], ['balanced', 'Balanced: a mix of swings and shots'], ['placement', 'Placement: shots and placed balls']]],
    smode: ['Serve risk', [['weak', 'Normal'], ['tough', 'Go tough (more aces, more misses)'], ['safe', 'Just get it in']]],
    tg1: ['Serve target: 1st priority (about 55%)', [['pass', 'Weakest passer'], ['mental', 'Shakiest head (lowest Mental)'], ['rattled', 'Whoever is rattled right now'], ['weakhit', 'Make their weakest hitter attack'], ['spread', 'Spread it around']]],
    tg2: ['Serve target: 2nd priority (about 25%)', [['none', 'None (1st priority gets 70%)']].concat([['pass', 'Weakest passer'], ['mental', 'Shakiest head (lowest Mental)'], ['rattled', 'Whoever is rattled right now'], ['weakhit', 'Make their weakest hitter attack'], ['spread', 'Spread it around']])],
    off: ['Team offense', [['balanced', 'Balanced'], ['power', 'Swing hard'], ['place', 'Place shots']]],
    def: ['Block calls', [['read', 'Read the hitter (mostly 1 and 2)'], ['line', 'Mostly 1: block line'], ['angle', 'Mostly 2: block angle'], ['fake3', 'Mostly 3: fake cross, block line'], ['fake4', 'Mostly 4: fake line, block cross'], ['pull', 'Mostly 5: pull']]],
    blk: ['Who takes the net', [['auto', 'By role: a defender stays back, otherwise the better blocker blocks'], ['clover', 'Lily blocks'], ['partner', 'Partner blocks, Lily defends'], ['none', 'No one blocks: both defend']]],
    set: ['Setting', [['auto', 'Hand set good passes, bump the rest'], ['hand', 'Hand set everything'], ['bump', 'Bump set everything']]],
    opt: ['Attack on two', [['sometimes', 'When the pass is tight'], ['often', 'Look for it often'], ['never', 'Never']]],
    to: ['Timeouts', [['auto', 'Stop a 3-point run'], ['early', 'Stop a 2-point run'], ['late', 'Save it for a 4-point run'], ['never', 'Only when I call it']]]
  };
  function cmPlayHtml() {
    var c = CM, ps = cmPS(c), D = CM_PSOPT.blk;
    abCareerFix(c, 'Lily');
    return '<section class="panel"><details class="fold"' + (cmFold.play ? ' open' : '') + ' data-fold="play"><summary><span class="ptitle px">' + icon('gear', 12) + ' ROLES</span></summary><div class="mini">The game picks her shots, serves and calls from what she knows. You choose who blocks.</div>' +
      '<div class="srgrid"><label class="lk"><span>' + D[0] + '</span><select data-cm="ps-blk">' + D[1].map(function (o) { return '<option value="' + o[0] + '"' + (ps.blk === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div></details></section>';
  }
  /* ---- career UI: a game-style hub (HUD, one screen at a time, bottom nav, toasts, story splashes) ---- */
  var cmTab = 'home', cmCalSel = 0, cmSplashQ = [], heroRAF = 0, SPRQ = [];
  try { cmTab = localStorage.getItem('eli-cm-tab') || 'home'; } catch (e) {}
  // little pixel icons (8x8), drawn as SVG so they stay crisp at any size
  var PIX = {
    lock: ['..XXXX..', '.X....X.', '.X....X.', 'XXXXXXXX', 'XXX..XXX', 'XXX..XXX', 'XXXXXXXX', '........'],
    home: ['...XX...', '..XXXX..', '.XXXXXX.', 'XXXXXXXX', '.X....X.', '.X.XX.X.', '.X.XX.X.', '.XXXXXX.'],
    train: ['........', 'XX....XX', 'XX....XX', 'XXXXXXXX', 'XXXXXXXX', 'XX....XX', 'XX....XX', '........'],
    cal: ['.X....X.', 'XXXXXXXX', 'X......X', 'XXXXXXXX', 'X.X.X.XX', 'X......X', 'X.X.X.XX', 'XXXXXXXX'],
    team: ['.XX..XX.', '.XX..XX.', '........', 'XXX..XXX', 'XXXXXXXX', 'XXXXXXXX', 'XX.XX.XX', 'XX.XX.XX'],
    trophy: ['XXXXXXXX', 'X.XXXX.X', 'X.XXXX.X', '.XXXXXX.', '..XXXX..', '...XX...', '..XXXX..', '.XXXXXX.'],
    cup: ['XXXXXXXX', 'X.XXXX.X', 'X.XXXX.X', '.XXXXXX.', '..XXXX..', '...XX...', '..XXXX..', '.XXXXXX.'],
    coin: ['...XX...', '.XXXXXX.', 'XX.XX...', '.XXXXX..', '...XX.XX', 'XXXXXXX.', '...XX...', '........'],
    bolt: ['....XX..', '...XX...', '..XX....', '.XXXXXX.', '....XX..', '...XX...', '..XX....', '.X......'],
    star: ['...XX...', '...XX...', 'XXXXXXXX', '.XXXXXX.', '..XXXX..', '.XX..XX.', 'XX....XX', '........'],
    heart: ['.XX..XX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..XXXX..', '...XX...', '........'],
    ball: ['..XXXX..', '.X.XX.X.', 'X..XX..X', 'XXXXXXXX', 'X..XX..X', 'X..XX..X', '.X.XX.X.', '..XXXX..'],
    medal: ['XX....XX', '.XX..XX.', '..XXXX..', '.XXXXXX.', 'XX.XX.XX', 'XXX..XXX', 'XX.XX.XX', '.XXXXXX.'],
    flag: ['XXXXXX..', 'XXXXXXX.', 'XXXXXX..', 'X.......', 'X.......', 'X.......', 'X.......', 'X.......'],
    swords: ['X......X', '.X....X.', '..X..X..', '...XX...', '...XX...', '..X..X..', 'XX....XX', 'XX....XX'],
    gear: ['...XX...', '.XXXXXX.', '.XX..XX.', 'XX....XX', 'XX....XX', '.XX..XX.', '.XXXXXX.', '...XX...'],
    chat: ['XXXXXXXX', 'X......X', 'X.XXXX.X', 'X......X', 'XXXXXXXX', '.XX.....', 'XX......', '........'],
    plus: ['...XX...', '...XX...', '...XX...', 'XXXXXXXX', 'XXXXXXXX', '...XX...', '...XX...', '...XX...']
  };
  // Eli's hand-drawn 16x16 icons (art/items/, 2026-12-05): one letter per palette color, '.' clear
  var PIXC = {
    trophy: { p: { a: '#222034', b: '#E2A93B', c: '#FFE9BE' }, r: ['................', '................', '.....aaaaaa.....', '....abbbccca....', '....abbbbbca....', '....abbbbcba....', '....abbbbbca....', '.....abbbca.....', '......abba......', '......abba......', '......abba......', '......abba......', '.....abbbca.....', '....aaaaaaaa....', '....aabbbbaa....', '....aaaaaaaa....'] },
    trophy2: { p: { a: '#222034', b: '#E2A93B', c: '#FFE9BE' }, r: ['.....aaaaaa.....', '....aabbccaa....', '....abbbccca....', '..a.abbbbbca.a..', '.abaabbbbcbaaba.', 'aabbbbbbbbcbb.ba', 'ab..abbbbcca..ba', 'ab...abbbba...ba', 'aabbbbbbbbbbbbaa', '..aaaaabbaaaaa..', '......abba......', '.....abbbca.....', '....aaaaaaaa....', '....aabbbcaa....', '...aaabbbbaaa...', '...aaaaaaaaaa...'] },
    medal: { p: { a: '#042E4B', b: '#8A6F30', c: '#222034', d: '#E2A93B', e: '#FFE9BE' }, r: ['......aaaa......', '.....aa..aa.....', '....aa....aa....', '...aa......aa...', '...a........a...', '...aa......aa...', '....aa....aa....', '.....aa..aa.....', '......aaaa......', '.......bb.......', '......cccc......', '.....cddeec.....', '.....cdddec.....', '.....cddddc.....', '.....cddddc.....', '......cccc......'] }
  };
  function icon(n, s) {
    var pc = PIXC[n];
    if (pc) { var q = ''; pc.r.forEach(function (row, y) { for (var x = 0; x < 16; x++) if (row[x] !== '.') q += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + pc.p[row[x]] + '"/>'; });
      return '<svg class="pi" viewBox="0 0 16 16" width="' + (s || 14) + '" height="' + (s || 14) + '" shape-rendering="crispEdges" aria-hidden="true">' + q + '</svg>'; }
    var r = ''; (PIX[n] || PIX.star).forEach(function (row, y) { for (var x = 0; x < 8; x++) if (row[x] === 'X') r += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>'; });
    return '<svg class="pi" viewBox="0 0 8 8" width="' + (s || 14) + '" height="' + (s || 14) + '" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">' + r + '</svg>';
  }
  // sprite portraits: queued while building HTML, drawn right after it lands in the page
  var SPRN = 0;
  function sprC(look, J, pose, cls, f, ci) { var id = 'spc' + SPRQ.length + '_' + (++SPRN); SPRQ.push({ id: id, look: look, J: J, pose: pose || 'idle', f: f || 1, ci: ci }); return '<canvas id="' + id + '" class="sprc ' + (cls || '') + '" width="32" height="56" aria-hidden="true"></canvas>'; }
  function sprDraw(q) { if (q.fn) { q.fn(); return; } if (q.wd) { if (WD.tgt) wdRender(); return; } var el = $(q.id); if (!el) return; var g = el.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 32, 56); g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; player(q.ci, g, 8, 27, q.look, q.J || tok('--leg'), null, q.pose, q.f, false, 0); }
  function sprFlush() { SPRQ.forEach(function (q) { sprDraw(q); if (q.ci != null && !MQS.ok && mqOn()) MQS.wait.push(q); }); SPRQ = []; }   // portraits drawn before the mannequin sheet loaded get redrawn once it has
  function money(n) { return n >= 1e6 ? '$' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + n; }
  function segBar(v, n, col) { var on = Math.round(clamp(v, 0, 100) / 100 * n), h = ''; for (var i = 0; i < n; i++) h += '<i' + (i < on ? ' style="background:' + col + '"' : '') + '></i>'; return '<span class="seg8">' + h + '</span>'; }
  function stageBanner() { var c = CM; return c.stage === 'pro' ? 'PRO TOUR' : c.stage === 'college' ? c.school.n.toUpperCase() : cmDiv(c.age) + ' CLUB'; }
  var CM_TIERC = { local: '--sand', regional: '--up', nationals: '--leg', dual: '--good', conference: '--up', ncaa: '--leg', open: '--sand', pro: '--sand', finals: '--leg', olympics: '--opp', futures: '--sand', challenge: '--up', elite: '--leg', worlds: '--opp' };
  var CM_TIERL = { local: 'Local', regional: 'Regional', nationals: 'National', dual: 'Dual', conference: 'Conference', ncaa: 'Collegiate', open: 'Open', pro: 'Tour stop', finals: 'Tour Finals', olympics: 'Summit Games', futures: 'Futures', challenge: 'Challenge', elite: 'Elite16', worlds: 'Worlds' };
  // who a news item is "from", so the feed reads like messages
  function cmWho(t) {
    var c = CM, pn = c && c.partner ? ptFirst(c) : 'Partner';
    if (/^Drill|^Training/.test(t)) return ['Coach', '#2E9E5B'];
    if (/goal/i.test(t)) return ['Coach', '#2E9E5B'];
    if (/birthday|signed her up/i.test(t)) return ['Mom', '#E58FB0'];
    if (/Dad/.test(t)) return ['Dad', '#E2574A'];
    if (/Mom/.test(t)) return ['Mom', '#E58FB0'];
    if (/^Fans: /.test(t)) return ['Fans', '#E2574A'];
    if (/^Sponsor: /.test(t)) return ['Sponsor', '#C9921C'];
    if (/^\w+ \(rival\): /.test(t)) return [t.split(' (rival)')[0] + ' (rival)', '#6A4FB3'];
    if (/^\w+ \(former partner\): /.test(t)) return [t.split(' (former partner)')[0] + ' (former partner)', '#6A4FB3'];
    if (t.indexOf(pn + ': "') === 0) return [pn, '#1E9E95'];
    if (/Rival|rivals/.test(t)) return ['Rival watch', '#6A4FB3'];
    if (/Injury|Cleared/.test(t)) return ['Trainer', '#E8862E'];
    if (/Achievement/.test(t)) return ['Trophy room', '#C9921C'];
    if (/^(Won|Lost) /.test(t)) return ['Scoreboard', '#1F8FC4'];
    if (/partners with|stay together|subs in|can't make it/.test(t)) return [pn, '#1E9E95'];
    if (/commits|offers|turn pro|graduates|Freshman|pro tour|skips college/i.test(t)) return [c && c.stage === 'pro' ? 'Agent' : 'Recruiter', '#7A7F99'];
    if (/Entered|: (Champion|Runner-up|Semifinalist|Quarterfinalist|3rd place|4th place|Out early|Out in pool|Won the dual|Lost the dual)/.test(t)) return ['Tournament desk', '#1F8FC4'];
    return ['News', '#5C6485'];
  }
  function bubble(n) { var w = cmWho(n.t); return '<div class="msg' + (n.big ? ' big' : '') + '"><span class="mav px" aria-hidden="true" style="background:' + w[1] + '">' + esc(w[0].charAt(0)) + '</span><div class="mbody"><div class="mwho"><b>' + esc(w[0]) + '</b><span>' + cmMon(n.w) + ' ' + n.y + '</span></div><div>' + esc(n.t) + '</div></div></div>'; }

  /* ---- HUD ---- */

  /* ---- hero scene: Lily peppering on the beach ---- */
  var HERO_ID = 'hero';
  function heroLoop() {
    cancelAnimationFrame(heroRAF);
    var el = $(HERO_ID); if (!el) return;
    var Z = 4, X0 = 80, Y0 = 24;
    if (el.dataset.fit) {   // the full-bleed court behind Home (Eli, Dec 15, layout picks 1B and 5B): whole pixels, cover the box, keep the pair in view
      var W = el.clientWidth, H = el.clientHeight; if (!W || !H) { heroRAF = requestAnimationFrame(heroLoop); return; }
      if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
      Z = Math.max(Math.ceil(W / 320), Math.ceil(H / 160), 1);
      X0 = Math.round(clamp(160 - W / Z / 2, 0, Math.max(0, 320 - W / Z))); Y0 = Math.round(Math.max(0, 90 - 0.4 * H / Z));   // her feet 40% down, so this week's panel never covers the pair
    }
    var g = el.getContext('2d'), t = performance.now(), c = C.cm;
    g.setTransform(Z, 0, 0, Z, -X0 * Z, -Y0 * Z); g.imageSmoothingEnabled = false;
    if (el.dataset.fit) g.drawImage(bgCanvas(false), 0, 159, 320, 1, 0, 160, 320, 200);   // more sand below the court's last row
    g.drawImage(bgCanvas(false), 0, 0); drawCrowd(g, performance.now(), true);
    var me = c ? c.look : Object.assign({}, BASE_LOOK, { hair: 'ponytail', hc: 'brown', top: 'tank', shorts: 'black', head: 'visor', headc: 'gold' });
    var mate = c && c.partner ? ptView(c).look : C.eliLook;
    if (HERO_ID === 'coHero') { var hl = coHeroLooks(); if (!hl) return; me = hl[0]; mate = hl[1]; }   // Coach Mode's Home: the coach's pair (src/36c)
    // Dec 9 (Eli: 4B): nobody stands with her arms down. Each waits in a ready stance, takes a small step in under the ball with
    // her hands up, sets it, follows through, and steps back. Existing poses only.
    var A = { x: 126, y: 90 }, B = { x: 194, y: 88 }, per = 1300, ph = (t % (per * 2)) / per, toB = ph < 1, k = toB ? ph : ph - 1, STEP = 2;
    var act = function (c) {   // c: her own clock, 0 when she touches the ball, 2 when it is back
      var since = c, until = 2 - c, off = until < 0.5 ? 1 - until / 0.5 : since < 0.4 ? 1 - since / 0.4 : 0;
      return { pose: since < 0.14 ? 'setx' : until < 0.22 ? 'set' : 'ready', off: Math.round(STEP * off), dip: since < 0.07 || until < 0.05 ? 1 : 0 };
    };
    var aA = act(ph), aB = act((ph + 1) % 2), ax = A.x + aA.off, bx2 = B.x - aB.off;
    var fx0 = toB ? A.x + STEP : B.x - STEP, fx1 = toB ? B.x - STEP : A.x + STEP, fy0 = toB ? A.y : B.y, bx = fx0 + (fx1 - fx0) * k, by = fy0 - 14 - 100 * k * (1 - k);
    var sh = function (x, y, w) { g.globalAlpha = 0.22; px(g, x - w / 2, y, w, 2, tok('--line')); g.globalAlpha = 1; };
    sh(ax, A.y, 10); sh(bx2, B.y, 10); sh(bx, A.y + (B.y - A.y) * (toB ? k : 1 - k) + 1, 4);
    player(0, g, ax, A.y + aA.dip, me, tok('--leg'), null, aA.pose, 1, false, t);
    player(1, g, bx2, B.y + aB.dip, mate, teamJ(me, tok('--leg')), null, aB.pose, -1, false, t);   // Lily's partner wears the team's color, as in their matches
    // (Eli, Dec 9: no parents watching in Lily's home scene)
    var BB = ballPal(); px(g, Math.round(bx) - 2, Math.round(by) - 2, 4, 4, BB.m); px(g, Math.round(bx) - 2, Math.round(by) - 2, 2, 1, BB.a); px(g, Math.round(bx), Math.round(by) + 1, 2, 1, BB.b);
    g.setTransform(1, 0, 0, 1, 0, 0);
    heroRAF = requestAnimationFrame(heroLoop);
  }
  function heroHtml(tl, tr) { return '<div class="herobox"><canvas id="hero" width="640" height="288" role="img" aria-label="Lily passing a ball on the beach"></canvas>' + (tl ? '<div class="htag px">' + tl + '</div>' : '') + (tr ? '<div class="htag r">' + tr + '</div>' : '') + '</div>'; }
  // game hub stage: the beach scene with a jumbotron that says what this week is about
  function hubJumbo(top, head, sub) { return '<div class="jumbo"><span class="jt">' + top + '</span><b class="px">' + head + '</b>' + (sub ? '<span class="js">' + sub + '</span>' : '') + '</div>'; }
  function hubWd(wd) { return wd ? '<button type="button" class="stagebtn" data-wd="' + wd + '">' + icon('gear', 10) + ' Wardrobe</button>' : ''; }
  function hubStage(id, lbl, top, head, sub, wd) { return '<div class="herobox hubstage"><canvas id="' + id + '" width="640" height="288" role="img" aria-label="' + esc(lbl) + '"></canvas>' + hubWd(wd) + hubJumbo(top, head, sub) + '</div>'; }
  var lastSheet = {};
  function hubSheet(body, attr, key, title) { var an = body && lastSheet[attr] !== key ? ' anim' : ''; lastSheet[attr] = body ? key : null; if (!body) return ''; return '<div class="sheetbg' + an + '" data-' + attr + '="hub" data-v="' + key + '"></div><div class="sheet' + an + '" role="dialog" aria-label="' + esc(title) + '"><div class="sheeth"><span class="px">' + esc(title.toUpperCase()) + '</span><button type="button" class="btn ghost" data-' + attr + '="hub" data-v="' + key + '">Close</button></div><div class="sheetb">' + body + '</div></div>'; }
  function hubTiles(T, open, attr) { return '<div class="tiles">' + T.map(function (t) { return '<button type="button" class="tile' + (open === t[0] ? ' on' : '') + '" data-' + attr + '="hub" data-v="' + t[0] + '" aria-expanded="' + (open === t[0]) + '"><span class="tl px">' + icon(t[1], 10) + ' ' + t[2] + '</span><b>' + t[3] + '</b><span class="tsub">' + t[4] + '</span></button>'; }).join('') + '</div>'; }

  /* ---- this week: the one big thing to do ---- */
  function cmVersus(N) {
    var c = CM, me = tvOf(cmOvr(c.s)), op = N.base * TVK, mx = Math.max(me, op, 1);
    return '<div class="vs"><div><span>Lily + ' + esc(c.partner ? ptFirst(c) : 'partner') + '</span><b class="px">' + me.toFixed(1) + '</b><i style="width:' + Math.round(me / mx * 100) + '%;background:var(--leg)"></i></div><div><span>Field average</span><b class="px">' + op.toFixed(1) + '</b><i style="width:' + Math.round(op / mx * 100) + '%;background:var(--opp)"></i></div></div>';
  }
  // offer letters (stage 3 adds the scholarship, the coach, the teammate and a campus visit: src/30 cmOfferX)
  var cmVisit = null;   // the visit open on screen: { i: offer, q: questions asked } (never saved)
  function cmOfferCol(o) { return o.pro ? 'var(--sand)' : o.tier === 'Elite' ? 'var(--leg)' : o.tier === 'Strong' ? 'var(--up)' : 'var(--good)'; }
  function cmOffersHtml(c, P) {
    var V = cmVisit && P.opts[cmVisit.i] && !P.opts[cmVisit.i].pro ? cmVisit : null;
    if (V) return cmVisitHtml(c, P.opts[V.i], V);
    return '<section class="panel"><div class="ptitle px">OFFER LETTERS</div><div class="mini">Better programs train her faster and bring stronger partners, but the schedule is tougher. Her pick starts next January.</div><div class="draft">' + P.opts.map(function (o, i) {
      var ini = o.n.split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2), CS = CM_COACH[o.cs];
      return '<div class="dcard letter"><div class="crest px" style="background:' + cmOfferCol(o) + '">' + (o.pro ? icon('star', 22) : esc(ini)) + '</div><div class="dname">' + esc(o.n) + '</div><span class="rchip px">' + (o.pro ? 'GO PRO' : esc(o.tier.toUpperCase())) + '</span><div class="mini">' + (o.pro ? 'Skip college and go straight to the pro tour.' : 'Training x' + o.tb.toFixed(2) + ' · schedule around ' + (o.base * TVK).toFixed(1) + ' CourtRating') + '</div>' +
        (o.sch ? '<ul class="pc"><li' + tipA('Scholarship', 'Beach volleyball splits its scholarship money into partial awards. Each college year, the share the family doesn\'t spend on school adds ' + money(CM_SCHOLAR) + ' × the share to her NIL budget.') + '>' + Math.round(o.sch * 100) + '% scholarship</li>' +
          (CS ? '<li class="tt" tabindex="0"' + tipA('Coach: ' + CS.n, SKL[CS.sk[0]] + ' and ' + SKL[CS.sk[1]] + ' train ' + Math.round((CM_COACHX - 1) * 100) + '% faster while she plays here.') + '>Coach: ' + esc(CS.n) + '</li>' : '') +
          (o.tm ? '<li class="tt" tabindex="0"' + tipA('Teammate', o.tm.n + ' plays there now. If Lily commits, she asks first and says yes.') + '>Teammate: ' + esc(o.tm.n) + ' (' + o.tm.o + ')</li>' : '') + '</ul>' : '') +
        '<div class="row2">' + (o.sch ? '<button type="button" class="btn ghost" data-act="visit" data-i="' + i + '">Visit</button>' : '') + '<button type="button" class="btn big gobtn" data-act="recruit" data-i="' + i + '">' + (o.pro ? 'Turn pro' : 'Commit') + '</button></div></div>';
    }).join('') + '</div></section>';
  }
  // the campus visit: the coach's pitch, then up to two questions; nothing here changes the career
  function cmVisitHtml(c, o, V) {
    var CS = CM_COACH[o.cs], i = cmVisit.i, me = cmOvr(c.s), A = {
      grow: CS ? 'Coach: "' + SKL[CS.sk[0]] + ' and ' + SKL[CS.sk[1]].toLowerCase() + '. You\'ll get ' + Math.round((CM_COACHX - 1) * 100) + '% more out of every hour on those here."' : '',
      money: 'Coach: "We can offer ' + Math.round(o.sch * 100) + '% of a scholarship. ' + (o.sch >= 0.75 ? 'That\'s close to everything we give one player.' : o.sch >= 0.5 ? 'That\'s a real commitment for an equivalency sport.' : 'Our budget is split across a deep roster.') + '"',
      mate: o.tm ? o.tm.n.split(' ')[0] + ': "I\'m a ' + (CM_ARCH[o.tm.a] ? CM_ARCH[o.tm.a].l.toLowerCase() : 'player') + (o.tm.o >= me + 3 ? '. I\'ll push you every day.' : o.tm.o <= me - 3 ? '. You\'d make me better fast.' : ', about your level. We\'d grow together.') + ' Come here and we play together."' : ''
    };
    var Q = [['grow', 'How will I get better here?'], ['money', 'What about the money?']].concat(o.tm ? [['mate', 'Talk with ' + o.tm.n.split(' ')[0]]] : []);
    return '<section class="panel visit"><div class="ptitle px"><span class="crest px" style="background:' + cmOfferCol(o) + '">' + esc(o.n.split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2)) + '</span> CAMPUS VISIT · ' + esc(o.n.toUpperCase()) + '</div>' +
      '<div class="vline">' + (CS ? 'Coach: "' + esc(CS.q) + '"' : 'Coach: "We\'d love to have you."') + '</div>' +
      V.q.map(function (k) { return '<div class="vline">' + esc(A[k]) + '</div>'; }).join('') +
      '<div class="row">' + Q.filter(function (q) { return V.q.indexOf(q[0]) < 0 && A[q[0]]; }).map(function (q) { return '<button type="button" class="btn ghost" data-act="vq" data-v="' + q[0] + '">' + esc(q[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="row2"><button type="button" class="btn ghost" data-act="vback">Back to the letters</button><button type="button" class="btn big gobtn" data-act="recruit" data-i="' + i + '">Commit to ' + esc(o.n) + '</button></div></section>';
  }
  function cmWeekPanel() {
    var c = CM, P = c.pending, E = c.ev;
    if (P && P.type === 'spec') return specPickHtml(c);
    if (P && P.type === 'choice') return cmChoiceHtml(P);
    var ask = P && P.type === 'partner' && P.opts.some(function (o) { return o.ask || o.no; });
    if (P && P.type === 'partner') return '<section class="panel draftp"><div class="ptitle px">' + (ask ? 'FIND A PARTNER' : 'PARTNER DRAFT') + '</div><div class="mini">Lily is OVR ' + Math.round(cmOvr(c.s)) + '. ' + (ask ? 'Ask any of these players. Each answers from Lily\'s ranking, the fit and her own partner; a no means ask someone else.' : 'Partners come from her level and up, so even the project can be ahead of her. Pick who Lily plays with this season. Every option has a catch.') + ' Swipe for more.</div><div class="draft">' + P.opts.map(function (o, i) {
      var p = o.keep ? ptView(c) : o, role = o.keep ? 'Stay together' : CM_ROLEL[o.role] || 'Partner';
      return '<div class="dcard' + (o.role === 'star' ? ' star' : '') + '"><div class="dtop">' + sprC(p.look, tok('--up'), 'idle', 'big', 1, 1) + '<div><div class="dname">' + esc(p.name) + '</div><span class="rchip px">' + esc(role.toUpperCase()) + '</span><div class="mini">' + CM_ARCH[p.arch].l + '</div><div class="ovrbig px">' + Math.round(cmOvr(p.s)) + '<small>OVR</small></div><div class="mini">' + (function () { var dd = Math.round(cmOvr(p.s) - cmOvr(c.s)); return dd > 0 ? dd + ' above Lily' : dd < 0 ? -dd + ' below Lily' : 'Same as Lily'; })() + '</div></div></div>' +
        '<div class="sk7">' + SK.map(function (k) { return '<span>' + SKL[k].slice(0, 3) + '<b>' + p.s[k] + '</b></span>'; }).join('') + '</div>' +
        (o.keep ? '<ul class="pc"><li class="pro">+ Keeps their chemistry (' + Math.round(p.chem || 0) + '/100)</li>' + (cmOvr(c.s) > cmOvr(p.s) ? '<li class="pro">+ Trains up over the offseason</li>' : '') + '</ul>' : '') + cmPartnerPros(p) +
        (o.ask ? '<div class="mini askp tt" tabindex="0"' + tipA('Will she say yes?', o.ask.why.join('\n')) + '>Says yes: <b>' + Math.round(o.ask.p * 100) + '%</b></div>' : '') +
        '<button type="button" class="btn big ' + (o.no ? 'ghost' : 'gobtn') + '" data-act="partner" data-i="' + i + '"' + (o.no ? ' disabled' : '') + '>' + (o.keep ? 'Stay together' : o.no ? 'Said no' : o.ask ? 'Ask her' : 'Partner up') + '</button></div>';
    }).join('') + '</div></section>';
    if (P && P.type === 'recruit') return cmOffersHtml(c, P);
    if (P && P.type === 'retire') return '<section class="panel"><div class="ptitle px">END OF THE ROAD</div><div>Lily is 40. Her body says it\'s time.</div><button type="button" class="btn big gobtn" data-act="retire">Retire</button></section>';
    if (E && !E.done) {
      var rd = evRd(E);
      return '<section class="panel matchday"><div class="mdtop"><span class="px">' + icon('ball', 12) + ' MATCH DAY</span><span class="tchip" style="background:var(' + (CM_TIERC[E.tier] || '--sand') + ')">' + (CM_TIERL[E.tier] || '') + '</span></div><div class="mdname px">' + esc(E.name.toUpperCase()) + '</div>' + (E.kind === 'dual' ? '' : cmSteps(E)) +
        '<div class="mini">Next: <b>' + rd + '</b> · ' + LENS[evLen(E)].l + (E.sub ? ' · ' + esc(E.sub.name) + (E.fmt === 'kotb' ? ' is her partner this game' : ' is subbing in') : '') + '</div>' +
        (function () { var O0 = cmNextOpp(), I0 = O0 && O0.idn && OPP_ID[O0.idn]; return stakesHtml(evStakes(E), cmFinTxt(E)) + cmIntroHtml(c, E, O0, rd) + dlHtml(dlPre(dlFacts(c))) + '<div class="scoutmini"><span class="px">NEXT</span><b>' + esc(O0.oppN) + '</b><span>' + (I0 ? esc(I0.n) + '. ' + esc(I0.d) : 'No clear team identity.') + '</span>' + (cmHasCoach(C.cm) ? '<div class="row"><button type="button" class="btn ghost" data-act="hub" data-v="scout">Scouting report</button></div>' : '') + '</div>'; })() +
        (function () { var wb = '<button type="button" class="btn big ' + (gsWatch(c, E) ? 'gobtn' : 'ghost') + '" data-act="watch">' + icon('ball', 14) + (BOX ? ' Watch from here' : ' Watch') + '</button>', sb = '<button type="button" class="btn big ' + (gsWatch(c, E) ? 'ghost' : 'gobtn') + '" data-act="sim">' + (BOX ? 'Skip to result' : 'Sim match') + '</button>'; return '<div class="row2">' + (gsWatch(c, E) ? wb + sb : sb + wb) + '</div>'; })() + (E.kind === 'dual' ? '' : '<button type="button" class="btn ghost wide" data-act="simall">Sim the rest of the event</button>') + '</section>';
    }
    if (E && E.done) {
      var good = E.finish === 'Champion' || E.finish === 'Won the dual';
      return '<section class="panel result-' + (good ? 'w' : 'l') + '"><div class="resicon">' + icon(E.finish === 'Champion' ? (/nationals|ncaa|finals|olympics/.test(E.tier) ? 'trophy2' : 'trophy') : good ? 'star' : 'flag', 44) + '</div><div class="px resbig">' + esc(E.finish.toUpperCase()) + '</div><div class="mini">' + esc(E.name) + ' · +' + E.pts + ' ranking pts' + (E.prize ? ' · ' + money(E.prize) : '') + '</div>' + (E.kind === 'dual' ? '' : cmSteps(E)) + dlAfter(dlFacts(c)).map(dlHtml).join('') + '<button type="button" class="btn big gobtn" data-act="next">Next week ' + icon('plus', 10) + '</button></section>';
    }
    var N = cmEventNow();
    if (N && N.q && !c.inj) {
      var rv = rvViews(c);
      return '<section class="panel matchday"><div class="mdtop"><span class="px">' + icon('flag', 12) + (cmDay(c) < CM_EVDAY ? ' EVENT ON SATURDAY' : ' EVENT TODAY') + '</span><span class="tchip" style="background:var(' + (CM_TIERC[N.tier] || '--sand') + ')">' + (CM_TIERL[N.tier] || '') + '</span></div><div class="mdname px">' + esc(N.name.toUpperCase()) + '</div>' +
        '<div class="mini">' + (N.kind === 'dual' ? 'One match, 2 of 3 sets.' : EV_FMT[N.fmt || 'pool'].d(N.rounds.length, N)) + '</div>' + cmVersus(N) +
        (rv.length ? '<div class="rivwatch">' + icon('swords', 12) + ' Rivals in the field: ' + rv.map(function (r) { return esc(r.a + ' / ' + r.b); }).join(', ') + '</div>' : '') + dlHtml(dlEvent(dlFacts(c))) +
        '<div class="row2"><button type="button" class="btn big gobtn" data-act="enter"' + (cmDay(c) < CM_EVDAY ? tipA('Enter', 'The event is on Saturday. Entering now skips the days before it.') : '') + '>Enter</button><button type="button" class="btn big ghost" data-act="skip">Skip, train</button></div></section>';
    }
    var nx = cmNextEvent(), I = CM_INT[c.plan.int];
    return '<section class="panel"><div class="ptitle px">' + (c.inj ? 'RECOVERY WEEK' : 'TRAINING WEEK') + '</div>' + (c.retired ? '' : dlHtml(dlWeek(dlFacts(c)))) +
      (N ? '<div class="hint">' + esc(N.name) + ' is this week, but ' + (c.inj ? 'Lily is injured.' : 'she didn\'t qualify (' + esc(cmNeedTxt(N)) + ').') + '</div>' : '') +
      '<div class="plan"><div><span class="mini">Hours</span><b>' + (c.tr ? Math.round(trLoad(c.tr) * 2) / 2 : '-') + ' / ' + trBudgetCM(c) + '</b></div><div><span class="mini">Most time</span><b>' + (c.plan.focus === 'balanced' ? 'Spread out' : SKL[c.plan.focus]) + '</b></div><div><span class="mini">Next event</span><b>' + (nx ? nx.inW + ' wk' + (nx.inW > 1 ? 's' : '') : 'Off-season') + '</b></div></div>' +
      '<div class="row2"><button type="button" class="btn big gobtn" data-act="week">' + (c.inj ? 'Rest 1 week' : 'Train 1 week') + '</button><button type="button" class="btn big ghost" data-act="toevent">' + (c.inj ? 'Until healthy' : 'Until next event') + '</button></div>' +
      '<button type="button" class="btn ghost wide" data-act="tab" data-v="train">Change weekly hours</button>' + xcHtml(c) + '</section>';   // optional coed 4s or a contest (src/30d)
  }
  /* ---- the week, day by day (career clock steps 3 and 4, Eli's picks 5B and 5C): a marker on today, what Lily does each
     day, and the player's plan of hard, easy and rest days (c.wk7). The plan only decides WHEN the week's hours happen: every
     hour from Train > Hours is still trained; each day's energy, injury risk and gains follow its hours (step 5, src/30). ---- */
  var CM_DK = { hard: [1.6, 'Hard', 'A long, demanding day: more of the week\'s hours go here. It tires her more, and a second hard day in a row raises the injury risk.'], normal: [1, 'Normal', 'An ordinary training day.'], easy: [0.5, 'Easy', 'A short, light day: fewer of the week\'s hours go here.'], rest: [0, 'Rest', 'No training. [[recovery|Recovery]] hours go on rest days.'] };
  var CM_DKO = ['hard', 'normal', 'easy', 'rest'];
  var CM_WKP = [
    ['steady', 'Steady', 'The same load Monday to Saturday, Sunday off.', ['normal', 'normal', 'normal', 'normal', 'normal', 'normal', 'rest']],
    ['peaks', 'Hard and easy', 'Two hard days, each followed by an easier one, Sunday off.', ['normal', 'hard', 'easy', 'hard', 'easy', 'normal', 'rest']],
    ['event', 'Event week', 'Load early in the week and light days before Saturday, the usual shape of a tournament week.', ['hard', 'hard', 'normal', 'easy', 'easy', 'normal', 'rest']]
  ];
  function cmWk7(c) {
    var w = c && c.wk7, ok = w && w.length === 7 && w.every(function (k) { return k in CM_DK; });
    return ok ? w : CM_WKP[0][3];
  }
  function cmDayPlan(c) {
    var D = [], i, t = c.tr || {}, N = c.ev && !c.ev.done ? c.ev : cmEvWaits(c), W = cmWk7(c), on = [], tot = 0, S = [];
    for (i = 0; i < 7; i++) D.push({ l: CM_DK[W[i]][1], k: W[i], a: [], ev: '', h: 0 });
    if (c.inj) { for (i = 0; i < 6; i++) { D[i].l = 'Rehab'; D[i].k = 'rehab'; } D[6].k = 'rest'; D[6].l = 'Rest'; return D; }
    if (N) { D[5].l = 'Event'; D[5].ev = N.name; D[5].k = 'event'; }
    for (i = 0; i < 7; i++) if (!D[i].ev && CM_DK[W[i]][0] > 0) on.push(i);
    if (!on.length) for (i = 0; i < 7; i++) if (!D[i].ev) on.push(i);   // a plan of only rest days still trains the hours
    // the week's hours, cut into sessions of about 1.5 h, biggest first
    TRK.forEach(function (k) { var h = t[k] || 0; if (k === 'rec' || h <= 0) return; var n = Math.ceil(h / 1.5), j; for (j = 0; j < n; j++) S.push([k, h / n]); tot += h; });
    S.sort(function (x, y) { return y[1] - x[1]; });
    var wsum = on.reduce(function (a2, d) { return a2 + (CM_DK[D[d].k] ? CM_DK[D[d].k][0] : 1) || 1; }, 0);
    // each session goes on the training day furthest below its share of the week (hard days take more), never the same work twice in a day if another day can take it
    S.forEach(function (s) {
      var best = -1, bv = -1e9;
      on.forEach(function (d) {
        var share = tot * ((CM_DK[D[d].k] ? CM_DK[D[d].k][0] : 1) || 1) / wsum, v = share - D[d].h - (D[d].a.some(function (x) { return x[0] === s[0]; }) ? tot : 0);
        if (v > bv + 1e-9) { bv = v; best = d; }
      });
      var hit = D[best].a.filter(function (x) { return x[0] === s[0]; })[0];
      if (hit) hit[1] += s[1]; else D[best].a.push([s[0], s[1]]);
      D[best].h += s[1];
    });
    var rd = []; for (i = 0; i < 7; i++) if (!D[i].ev && on.indexOf(i) < 0) rd.push(i);
    if (t.rec > 0) { if (!rd.length) rd = [6]; rd.forEach(function (d) { D[d].a.push(['rec', t.rec / rd.length]); }); }
    D.forEach(function (d) { d.a.sort(function (x, y) { return y[1] - x[1]; }); });
    return D;
  }
  function cmDayTxt(d) { return d.ev ? d.ev : d.a.length ? d.a.map(function (x) { return (SKL[x[0]] || TRL[x[0]]) + ' ' + Math.round(x[1] * 10) / 10 + ' h'; }).join(' · ') : d.l; }
  function cmDaysHtml(c) {
    var D = cmDayPlan(c), now = cmDay(c), SP = ptShareDays(c, D), pn = ptFirst(c);
    return '<div class="dstrip">' + D.map(function (d, i) {
      var top = d.ev ? 'Event' : d.a.length && d.k !== 'rest' ? SKL[d.a[0][0]] || TRL[d.a[0][0]] : d.l;
      return '<span class="dcell k-' + d.k + (i === now ? ' now' : i < now ? ' past' : '') + (d.ev ? ' ev' : '') + (SP[i] ? ' pt' : '') + '" tabindex="0"' + (i === now ? ' aria-current="date"' : '') + tipA(CM_DAYL[i] + (d.ev || !CM_DK[d.k] ? '' : ' · ' + CM_DK[d.k][1]) + (SP[i] ? ' · with ' + pn : ''), cmDayTxt(d) + '\nThe week\'s [[budget|hours]], laid out by the week plan (Train > Week). Each day costs [[energy]] for its hours and gives its skill and body gains that day, more when she starts it fresh.') + '><b>' + CM_DAYN[i] + '</b><i>' + esc(top) + '</i></span>';
    }).join('') + '</div><div class="dnow"><b>' + CM_DAYL[now] + '</b><span>' + esc(cmDayTxt(D[now])) + '</span></div>';
  }
  // a day ticked by on the clock: move the marker without rebuilding the screen
  function cmDaysDraw() { var c = C.cm, el = document.querySelector('#cmScreen [data-dweek]'); if (c && el) el.innerHTML = cmDaysHtml(c); }
  function cmGoalsMini() {
    var c = CM; if (!c.goals) return '';
    return '<section class="panel"><div class="ptitle px">' + icon('flag', 12) + ' SEASON GOALS</div>' + c.goals.list.map(function (g) {
      var pr = cmGoalProg(g), pct = g.done ? 100 : Math.round(clamp(g.k === 'skill' ? 1 - (g.n - pr.v) / 6 : pr.v / pr.n, 0, 1) * 100);
      return '<div class="goal' + (g.done ? ' done' : '') + '"><div class="gtop"><b>' + (g.done ? icon('star', 12) + ' ' : '') + esc(g.t) + '</b><span class="mini">' + (g.done ? 'done' : esc(pr.txt)) + '</span></div>' + segBar(pct, 12, g.done ? 'var(--good)' : 'var(--up)') + '<div class="mini">Reward: ' + (g.rew === 'money' ? '$15,000' : '+30 XP to every skill') + '</div></div>';
    }).join('') + '</section>';
  }
  var cmHub = null;
  function cmHomeBg() { return LAY() !== 'phone' && !!CM && !CM.retired && !cmBusy; }
  function cmHomeHtml() {
    var c = CM, nx = cmNextEvent(), N = cmEventNow(), E = c.ev, P = c.pending, hd;
    hd = P && P.type === 'spec' ? ['SPECIALIZATION', 'Who does Lily become?'] : P && P.type === 'partner' ? ['PARTNER DRAFT', 'Pick who Lily plays with this season'] : P && P.type === 'recruit' ? ['OFFER LETTERS', 'Choose where she plays next'] : P && P.type === 'choice' ? ['DECISION', 'Something needs an answer'] : P && P.type === 'retire' ? ['LAST DANCE', 'The end of the road'] :
      E && !E.done ? ['MATCH DAY', esc(E.name) + ' · ' + esc(evRd(E))] : E && E.done ? [esc(E.finish.toUpperCase()), esc(E.name)] : N && N.q && !c.inj ? ['EVENT WEEK', esc(N.name) + (N.fmt && N.fmt !== 'pool' ? ' · ' + EV_FMT[N.fmt].l : '')] :
      c.inj ? ['RECOVERY', 'Out ' + c.inj + ' week' + (c.inj > 1 ? 's' : '')] : ['TRAINING WEEK', nx ? esc(nx.name) + ' in ' + nx.inW + ' wk' + (nx.inW > 1 ? 's' : '') : 'Off-season'];
    var g = c.goals ? c.goals.list : [], gd = g.filter(function (x) { return x.done; }).length, rv = rvViews(c);
    var T = [['goals', 'flag', 'Goals', gd + ' / ' + g.length, g.filter(function (x) { return !x.done; }).map(function (x) { return esc(x.t); })[0] || 'All done this season'],
      ['rivals', 'swords', 'Rivals', rv.length ? rv.reduce(function (a, r) { return a + r.w; }, 0) + '-' + rv.reduce(function (a, r) { return a + r.l; }, 0) : '-', rv.length ? esc(rv.map(function (r) { return r.a.split(' ')[0]; }).join(', ')) + cmRivalAway(c, rv) : 'None yet'],
      ['season', 'trophy', 'Season', c.season.w + '-' + c.season.l, esc(cmRankLbl()) + (c.season.best ? ' · best: ' + esc(c.season.best) : '')],
      ['msgs', 'chat', 'Inbox', c.news.length ? cmWho(c.news[0].t)[0] : '-', c.news.length ? esc(c.news[0].t.slice(0, 54)) + (c.news[0].t.length > 54 ? '…' : '') : 'Nothing yet']];
    if ((cmHub === 'scout' && !(E && !E.done && cmHasCoach(c))) || cmHub === 'plan') cmHub = null;   // the plan is set ahead on Team, not on match day (Eli, Dec 16)
    var dr = cmHub === 'scout' ? cmScoutHtml(cmNextOpp()) : cmHub === 'goals' ? cmGoalsMini() : cmHub === 'msgs' ? '<section class="panel"><div class="ptitle px">' + icon('chat', 12) + ' MESSAGES</div><div class="msgs">' + c.news.slice(0, 6).map(bubble).join('') + '</div><button type="button" class="btn ghost wide" data-act="tab" data-v="career">All messages</button></section>' :
      cmHub === 'rivals' ? '<section class="panel"><div class="ptitle px">' + icon('swords', 12) + ' RIVALS</div>' + (rv.length ? rv.map(function (r) { var I = r.idn && OPP_ID[r.idn]; return '<div class="rvrow"><b>' + esc(r.a + ' / ' + r.b) + '</b><span>Head-to-head <b>' + r.w + '-' + r.l + '</b>' + (I ? ' · ' + esc(I.n) : '') + '</span>' + (r.last ? '<span class="mini">Last: ' + (r.last.res === 'W' ? 'won ' : 'lost ') + esc(r.last.sets) + ' at ' + esc(r.last.ev) + '</span>' : '<span class="mini">Not met yet</span>') + '</div>'; }).join('') : '<div class="mini">Rivals show up as Lily climbs.</div>') + '</section>' :
      cmHub === 'season' ? '<section class="panel"><div class="ptitle px">' + icon('trophy', 12) + ' THIS SEASON</div><div class="plan"><div><span class="mini">Record</span><b>' + c.season.w + '-' + c.season.l + '</b></div><div><span class="mini">Ranking</span><b>' + esc(cmRankLbl()) + '</b></div><div><span class="mini">Titles</span><b>' + (c.season.titles || 0) + '</b></div><div><span class="mini">Best finish</span><b>' + esc(c.season.best || '-') + '</b></div></div>' + cmRankHtml(c) + '<button type="button" class="btn ghost wide" data-act="tab" data-v="cal">Full calendar</button></section>' : '';
    var top = stageBanner() + ' · ' + cmMon(c.week) + ' ' + c.year, wd = '', act = '<div class="hubact">' + (c.retired ? '' : '<div class="dweek" data-dweek>' + cmDaysHtml(c) + '</div>') + cmWeekPanel() + '</div>',
      sh = hubSheet(dr, 'act', cmHub, ({ scout: 'Scouting report', goals: 'Season goals', rivals: 'Rivals', season: 'This season', msgs: 'Messages' })[cmHub] || '');
    // Court-first Home (Eli, Dec 15: layout picks 1B, 5B, 7B). Computer: the court fills the screen behind everything (#cmBg, renderCM)
    // and this week sits over it. Phone: the court on top, then cards that swipe sideways.
    if (cmHomeBg()) return '<div class="hubhud">' + hubJumbo(top, hd[0], hd[1]) + hubWd(wd) + '</div><div class="hubbot">' + act + hubTiles(T, cmHub, 'act') + '</div>' + sh;
    if (LAY() === 'phone') return '<div class="hub">' + hubStage('hero', 'Lily and her partner passing on the beach', top, hd[0], hd[1], wd) + '</div><div class="swipe" aria-label="This week and season">' + '<div class="swc">' + act + '</div><div class="swc">' + hubTiles(T, cmHub, 'act') + '</div></div>' + sh;
    return '<div class="hub">' + hubStage('hero', 'Lily and her partner passing on the beach', top, hd[0], hd[1], wd) + act + '</div>' + hubTiles(T, cmHub, 'act') + sh;
  }

  /* ---- train ---- */
  // anything happening this week that training would get in the way of
  function cmAlertHtml(where) {
    var c = CM, E = c.ev && !c.ev.done ? c.ev : null, N = !E && !c.pending ? cmEventNow() : null;
    if (c.pending && !E) return where === 'train' ? '<section class="panel alertp"><div class="px">' + icon('chat', 12) + ' DECISION WAITING</div><div>Something needs an answer before the week can move on.</div><button type="button" class="btn big wide" data-act="tab" data-v="home">Go to Home</button></section>' : '';
    if (E) { var rd = evRd(E); return '<section class="panel alertp"><div class="px">' + icon('ball', 12) + ' MATCH DAY</div><div><b>' + esc(E.name) + '</b> · ' + rd + ' is next. Training is on hold until the event is over.</div>' + (where === 'train' ? '<button type="button" class="btn big wide" data-act="tab" data-v="home">Go to the match</button>' : '') + '</section>'; }
    if (N) return '<section class="panel alertp"><div class="px">' + icon('flag', 12) + ' EVENT THIS WEEK</div><div><b>' + esc(N.name) + '</b> is this week. ' + (N.q ? 'Enter it or skip it on Home.' : 'She has not qualified.') + '</div>' + (where === 'train' ? '<button type="button" class="btn big wide" data-act="tab" data-v="home">Go to the event</button>' : '') + '</section>';
    return '';
  }
  // what one training week will actually give each skill, before the practice grade (+15% / -5%)
  function cmXpWeek(k, focus, intK) {
    var c = CM, I = CM_INT[intK], f = focus, base = f === 'balanced' ? I.b : k === f ? I.f : I.o, sch = c.stage === 'college' && c.school ? c.school.tb : 1;
    return base * clamp(c.energy / 70, 0.45, 1.1) * cmAgeMult(c.age) * clamp((c.cap[k] - c.s[k]) / 18, 0.08, 1) * sch;
  }
  // who takes the net decides which of block/defense actually matters for her
  function cmRole(c) {
    var P = cmPS(c), pp = ptView(c), pb = pp && pp.s ? pp.s.block : 0;
    if (P.blk === 'clover') return 'blocker'; if (P.blk === 'partner') return 'defender';
    // auto: a defender next to a non-defender stays back; a defender partner means Lily takes the net; otherwise the better blocker blocks
    if (c.arch === 'defender' && (!pp || pp.arch !== 'defender')) return 'defender';
    if (pp && pp.arch === 'defender' && c.arch !== 'defender') return 'blocker';
    return c.s.block >= pb ? 'blocker' : 'defender';
  }
  function cmOffRole(c) { return cmRole(c) === 'defender' ? 'block' : 'def'; }
  function cmRoleWeak(c) { var off = cmOffRole(c); return SK.filter(function (k) { return k !== off; }).sort(function (a2, b2) { return c.s[a2] - c.s[b2]; })[0]; }

  /* ---- calendar ---- */
  function cmCalScreen() {
    var c = CM, evs = cmEvents(), byW = {}; evs.forEach(function (e) { byW[e.w] = e; });
    var sel = cmCalSel || c.week, months = '';
    for (var m = 0; m < 12; m++) {
      var cells = '';
      for (var w = 1; w <= 52; w++) if (cmMon(w) === CM_MON[m]) {
        var e = byW[w], done = c.evDone[c.year + '-' + w], cls = 'cday';
        if (w === CM_BDAY) cls += ' bday';
        if (e) cls += ['nationals', 'ncaa', 'finals', 'olympics', 'worlds'].indexOf(e.tier) >= 0 ? ' big' : ' ev';
        if (done === 'Champion' || done === 'Won the dual') cls += ' win';
        if (w < c.week) cls += ' past'; if (w === c.week) cls += ' now'; if (w === sel) cls += ' sel';
        cells += '<button type="button" class="' + cls + '" data-act="calsel" data-w="' + w + '" aria-label="Week ' + w + (e ? ', ' + esc(e.name) : '') + '">' + (done === 'Champion' ? icon('trophy', 12) : e ? icon(e.kind === 'dual' ? 'swords' : 'ball', 12) : w === CM_BDAY ? icon('heart', 12) : '<span>' + w + '</span>') + '</button>';
      }
      months += '<div class="mrow"><span class="px mlab">' + CM_MON[m].toUpperCase() + '</span><div class="mcells">' + cells + '</div></div>';
    }
    var se = byW[sel], sd = c.evDone[c.year + '-' + sel];
    var detail = '<div class="calsel"><b class="px">WEEK ' + sel + ' · ' + cmMon(sel).toUpperCase() + '</b><div>' + (se ? esc(se.name) + ' <span class="tchip" style="background:var(' + (CM_TIERC[se.tier] || '--sand') + ')">' + (CM_TIERL[se.tier] || '') + '</span>' + (se.need ? '<div class="mini">' + esc(cmNeedTxt(se)) + '</div>' : '') + (sd ? '<div class="mini">Result: ' + esc(sd) + '</div>' : '') : sel === CM_BDAY ? 'Lily\'s birthday' : 'Training week') + (sel === c.week ? ' <span class="mini">(this week)</span>' : '') + '</div></div>';
    var up = evs.filter(function (e) { return e.w >= c.week; }).slice(0, 6).map(function (e) { var inW = e.w - c.week; return '<div class="evrow"><span class="evd px"><b>' + (inW ? inW : 'NOW') + '</b>' + (inW ? 'WK' + (inW > 1 ? 'S' : '') : '') + '</span><div><b>' + esc(e.name) + '</b><div class="mini">' + cmMon(e.w) + ' · ' + (CM_TIERL[e.tier] || '') + (e.need ? ' · ' + esc(cmNeedTxt(e)) : '') + '</div></div><span class="tdot" style="background:var(' + (CM_TIERC[e.tier] || '--sand') + ')"></span></div>'; }).join('');
    return '<section class="panel calp"><div class="ptitle px">' + icon('cal', 12) + ' ' + c.year + ' SEASON</div><div class="months">' + months + '</div>' + detail +
      '<div class="fxkey"><span>' + icon('ball', 11) + ' Tournament</span><span>' + icon('swords', 11) + ' Dual</span><span><i style="background:var(--leg)"></i>Big event</span><span>' + icon('heart', 11) + ' Birthday</span><span>' + icon('trophy', 11) + ' Won</span></div>' +
      '<div class="calup"><div class="ptitle px">' + icon('flag', 12) + ' COMING UP</div>' + (up || '<div class="mini">Nothing left this year. Train up for next season.</div>') + '</div></section>';
  }

  /* ---- team: partner, game plan, rivals ---- */
  // the partnership's story (docs/partners.md, 9C and 2C): together since, record, titles, the season goal, former partners
  function cmPartnerHist(c) {
    var r = c.partner, h = r && r.h, o = '', yrs = function (a, b) { return a === b ? '' + a : a + '-' + b; };
    if (h) o += '<div class="mini">' + (h.late ? 'Counted since ' : 'Together since ') + h.y0 + ' · ' + h.w + '-' + h.l + ' · ' + h.t + ' title' + (h.t === 1 ? '' : 's') + (h.best ? ' · best: ' + esc(h.best) : '') + (h.fw ? ' · first win: ' + esc(h.fw) : '') + '</div>';
    if (r && r.lv) { var lt = PT_LEAVE_T[r.lv.why] || PT_LEAVE_T.chem, wk = cmPickIn(c); o += '<div class="mini warnl">' + icon('plus', 10) + ' ' + (r.lv.st === 'go' ? 'Leaving at the next partner pick' : 'Thinking about leaving: ' + lt[1]) + ' · ' + wk + ' week' + (wk === 1 ? '' : 's') + ' to go</div>'; }
    if (r && !r.sub && c.stage === 'pro') o += '<div class="mini tcoach"><span class="tt" tabindex="0"' + tipA('Team coach', 'A coach for both of them, paid with ' + Math.round(PT_COACH.fee * 100) + '% of Lily\'s prize money. [[chem|Chemistry]] grows ' + Math.round((PT_COACH.chem - 1) * 100) + '% faster, the Scouting report before every match (with no coach, no report), and a better chance she stays after a talk about leaving.') + '>' + icon('team', 10) + ' Team coach: ' + (r.tc ? 'since ' + r.tc.y : 'none') + '</span> <button type="button" class="btn ' + (r.tc ? 'ghost' : '') + '" data-act="tcoach">' + (r.tc ? 'Let her go' : 'Hire (' + Math.round(PT_COACH.fee * 100) + '% of prize money)') + '</button></div>';
    if (r && !r.sub && ptView(c).growth !== 'peaked') {   // ask her to work on a skill (7C)
      var fk = ptFocus(c), fw = ptFocusWait(c), fod = Math.round(ptFocusOdds(c) * 100);
      o += '<div class="mini pfocus">' + (fk ? icon('star', 10) + ' Working on ' + SKL[fk] + ' · ' + ptFocusLeft(c) + ' week' + (ptFocusLeft(c) === 1 ? '' : 's') + ' left' : fw ? 'She said no. Ask again in ' + fw + ' week' + (fw === 1 ? '' : 's') + '.' : '<span class="tt" tabindex="0"' + tipA('Ask her to work on a skill', 'For ' + PT_FOCUS.wk + ' weeks she trains that skill twice as fast and the others a little slower. She says yes about ' + fod + '% of the time (better [[chem|chemistry]] and a team coach help). After a no, Lily waits ' + PT_FOCUS.wait + ' weeks to ask again.') + '>Ask her to work on:</span> ' + SK.map(function (k) { return '<button type="button" class="chip" data-act="pfocus" data-k="' + k + '">' + SKL[k].slice(0, 3) + '</button>'; }).join('')) + '</div>';
    }
    var G = ptGoalNow(c, cmRank());
    if (G) { var gd = PT_GOALS[G.k], nw = G.k === 'dev' ? (G.now >= 0 ? '+' : '') + G.now + ' of +' + G.need + ' OVR' : G.k === 'climb' ? 'rank ' + G.now + ', need ' + G.need : G.now + ' of ' + G.need + ' title'; o += '<div class="mini"><span class="tt" tabindex="0"' + tipA(gd.n, gd.d + ' Met: +6 [[chem|chemistry]].') + '>' + icon(G.ok ? 'star' : 'plus', 10) + ' Goal: ' + gd.n + ' · ' + nw + (G.ok ? ' · met' : '') + '</span></div>'; }
    var X = c.exes || [];
    if (X.length) o += '<details class="fold"' + (cmFold.exes ? ' open' : '') + ' data-fold="exes"><summary><span class="mini">Former partners (' + X.length + ')</span></summary><div class="box"><table><thead><tr><th>Partner</th><th>Years</th><th>W-L</th><th>Titles</th><th>Best</th><th>Goals</th></tr></thead><tbody>' + X.map(function (e) { return '<tr><td>' + esc(e.n) + '</td><td>' + yrs(e.y0, e.y1) + '</td><td>' + e.w + '-' + e.l + '</td><td>' + e.t + '</td><td>' + esc(e.best || '-') + '</td><td>' + (e.gn ? e.gm + '/' + e.gn : '-') + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
    return o ? '<div class="phist">' + o + '</div>' : '';
  }
  // chemistry's three parts and the court sides (docs/partners.md Stage 3; rules in src/30a)
  // the three named steps of one part of chemistry (rule: PT_STEP, src/30a): reached ones are lit, each says what it is worth
  function cmStepsHtml(k, v) {
    var n = ptStepN(v);
    return '<span class="steps" role="list" aria-label="' + PT_CPN[k] + ' steps">' + PT_STEP.n[k].map(function (nm, i) {
      return '<span role="listitem" class="step tt' + (i < n ? ' on' : '') + '" tabindex="0"' + tipA(nm + ' (' + PT_CPN[k] + ' ' + PT_LV[i] + ')', (i < n ? 'Reached. ' : 'Not reached yet. ') + 'From here: ' + cmStepTxt(k, i + 1) + '. A step is lost again if ' + PT_CPN[k] + ' falls back under ' + PT_LV[i] + '. See [[steps|named steps]].') + '>' + esc(nm) + '</span>';
    }).join('') + '</span>';
  }
  // Lily's own type on Team: her badge once chosen; until then the eight to choose from, once (rule: ptLilyPsSet, src/30a)
  function cmLilyPsHtml(c) {
    var k = ptLilyPs(c), pk = c.partner ? ptPsK(c) : null;
    if (k) { var ft = c.partner && !c.partner.sub ? ptFit(c) : null; return '<div class="mini lilyps">Lily: ' + coPsBadge(psType(k)) + (ft == null ? '' : ' <b class="tt ' + (ft > 0 ? 'up' : ft < 0 ? 'dn' : '') + '" tabindex="0"' + tipA(PS_FIT[ft].n, 'Lily and ' + esc(ptFirst(c)) + '. See [[fit|click and clash]].') + '>' + PS_FIT[ft].n + '</b>') + '</div>'; }
    return '<div class="field lilyps"><span class="label tt" tabindex="0"' + tipA('Lily\'s personality', 'Chosen once and kept for her career. Until then every match-up is neutral. See [[fit|click and clash]].') + '>Lily\'s personality: choose once</span><div class="mates" role="group" aria-label="Lily\'s personality">' + PS_TYPES.map(function (T) { var f = pk ? psFit(T.k, pk) : 0; return '<button type="button" class="btn ghost" data-act="pty" data-v="' + T.k + '"' + tipA(T.n, cmPsTip(T) + (pk && f ? ' With ' + esc(ptFirst(c)) + ' now: ' + PS_FIT[f].n.toLowerCase() + '.' : '')) + '>' + esc(T.n) + '</button>'; }).join('') + '</div></div>';
  }
  function cmPsTip(T) { var a = psList(T.k, 1), b = psList(T.k, -1); return T.d + ' Clicks with: ' + a.join(', ') + '. Clashes with: ' + (b.length ? b.join(', ') : 'nobody') + '.'; }
  function cmChemHtml(c, p) {
    var P = ptCp(c) || { com: 0, tru: 0, rhy: 0 }, bar = function (k, gk, col) { return '<div class="ebar cpb"><span class="mini tt" tabindex="0"' + tipA(PT_CPN[k], 'See [[' + gk + '|' + PT_CPN[k] + ']].') + '>' + PT_CPN[k] + '</span>' + segBar(P[k], 10, col) + '<b>' + Math.round(P[k]) + '</b>' + cmStepsHtml(k, P[k]) + '</div>'; };
    var o = '<div class="ebar"><span class="mini tt" tabindex="0"' + tipA('Chemistry', 'See [[chem|chemistry]].') + '>' + icon('heart', 11) + ' Chemistry</span>' + segBar(p.chem || 0, 10, 'var(--pink)') + '<b>' + Math.round(p.chem || 0) + '</b></div>' +
      '<div class="cparts">' + bar('com', 'com', 'var(--up)') + bar('tru', 'tru', 'var(--good)') + bar('rhy', 'rhy', 'var(--sand)') + '</div>';
    o = '<div class="chemw">' + o + '</div>';
    var S = ptSides(c); if (!S) return o;
    var cf = c.partner.cf || {}, F = ptSideFx(c), nm = ptFirst(c), sl = function (x) { return x === 'L' ? 'left' : 'right'; };
    var who = function (n, side, off, pen) { return esc(n) + ' ' + sl(side) + (off ? ' <span class="offs">(off side' + (pen ? ', -' + pen : '') + ')</span>' : ''); };
    return o + '<div class="mini cside"><span class="tt" tabindex="0"' + tipA('Court side', 'Lily prefers the ' + sl(ptLilySide0(c)) + ' side, ' + esc(nm) + ' the ' + sl(ptPartSide0(c)) + '. ' + (S.lo ? 'Lily is ' + Math.round(cf.l || 0) + '% comfortable on her off side. ' : '') + (S.po ? esc(nm) + ' is ' + Math.round(cf.p || 0) + '% comfortable on her off side. ' : '') + 'See [[cside|court side]].') + '>Sides: ' + who('Lily', S.l, S.lo, F[0]) + ' · ' + who(nm, S.p, S.po, F[1]) + '</span> <button type="button" class="btn ghost" data-act="pside">Switch sides</button></div>';
  }
  // renaming a player on Team (rule: cmRename, src/30b): k is her world id, or 'pt' for a partner with none
  var CM_RN = null;
  function cmRnHtml(k, nm, show) {
    if (CM_RN === String(k)) return '<span class="rnbox"><input id="cmRn" type="text" maxlength="' + CM_RN_MAX + '" value="' + esc(nm) + '" aria-label="New name" autocomplete="off" spellcheck="false"><button type="button" class="btn" data-act="rnok" data-k="' + k + '">Save</button><button type="button" class="btn ghost" data-act="rnx">Cancel</button></span>';
    return esc(show == null ? nm : show) + '<button type="button" class="rnbtn" data-act="rn" data-k="' + k + '" aria-label="Rename ' + esc(nm) + '" title="Rename">\u270E</button>';
  }
  function cmTeamScreen() {
    var c = CM, p = ptView(c), rv = rvViews(c);
    var partner = p ? '<section class="panel"><div class="ptitle px">' + icon('team', 12) + ' PARTNER</div><div class="pcard">' + sprC(p.look, tok('--up'), 'idle', 'big', 1, 1) + '<div class="pinfo"><div class="dname">' + cmRnHtml(ptHome(c) ? c.partner.wid : 'pt', p.name) + '</div><span class="rchip px">' + esc((CM_ROLEL[p.role] || 'Partner').toUpperCase()) + '</span>' + cmPsHtml(c, ptHome(c) ? c.partner.wid : 0) + '<div class="mini">' + CM_ARCH[p.arch].l + ' · fit with Lily: ' + cmFit(c.arch, p.arch) + '</div><div class="ovrbig px">' + Math.round(cmOvr(p.s)) + '<small>OVR</small></div><div class="mini">' + (function () { var dd = Math.round(cmOvr(p.s) - cmOvr(c.s)); return dd > 0 ? dd + ' above Lily' : dd < 0 ? -dd + ' below Lily' : 'Same as Lily'; })() + '</div></div></div>' +
      '<div class="sk7">' + SK.map(function (k) { return '<span>' + SKL[k].slice(0, 3) + '<b>' + p.s[k] + '</b></span>'; }).join('') + '</div>' +
      cmLilyPsHtml(c) + cmChemHtml(c, p) + cmPtStoryHtml(c) + cmPartnerPros(p, true) + cmPartnerHist(c) + '</section>' : '';
    var exr = rvExHard(c).filter(function (e) { return c.world && wdById(c.world, e.wid); }).slice(0, RV_EX.show);
    var rivals = rv.length || exr.length ? '<section class="panel"><div class="ptitle px">' + icon('swords', 12) + ' RIVALS</div>' + rv.map(function (r) {
      var lead = r.w > r.l ? 'Lily leads' : r.w < r.l ? 'They lead' : r.w + r.l ? 'Dead even' : 'Haven\'t met yet', run = rvRun(r.r);
      return '<div class="rival"><div class="rsprs">' + sprC(r.la, tok('--opp'), 'idle', 'mid', -1, 2) + (r.lb ? sprC(r.lb, tok('--opp'), 'idle', 'mid', -1, 3) : '') + '</div><div class="rinfo"><b>' + cmRivalNm(c, r, 'a') + (r.k ? '' : ' / ' + cmRivalNm(c, r, 'b')) + '</b>' + cmRivalKind(c, r) + (r.k && r.pb ? '<div class="mini">with ' + cmRivalNm(c, r, 'b') + '</div>' : '') + '<div class="mini">' + lead + (Math.abs(run) >= 2 ? ' · ' + (run > 0 ? 'Lily has won ' : 'they have won ') + Math.abs(run) + ' in a row' : '') + (r.k ? '' : ' · they play up about ' + r.edge + ' against her') + '</div>' + cmRivalStand(c, r) + cmRivalHeat(c, r) + '<div class="rps">' + cmPsHtml(c, r.pa) + cmPsHtml(c, r.pb) + '</div></div><div class="h2h px"><b>' + r.w + '-' + r.l + '</b><span>H2H</span></div>' + cmRivalPage(c, r) + '</div>';
    }).join('') + exr.map(function (e) {
      return '<div class="rival"><div class="rsprs">' + sprC(cmWdLook(wdById(c.world, e.wid)), tok('--opp'), 'idle', 'mid', -1, 2) + '</div><div class="rinfo"><b>' + esc(wdById(c.world, e.wid).n) + '</b><div class="mini">Former partner (' + (e.y0 === e.y1 ? e.y0 : e.y0 + '-' + e.y1) + ', ' + e.w + '-' + e.l + ' together) · the split was hard</div><div class="rps">' + cmPsHtml(c, e.wid) + '</div></div><div class="h2h px"><b>' + (e.vw || 0) + '-' + (e.vl || 0) + '</b><span>SINCE</span></div></div>';
    }).join('') + '</section>' : '';
    return partner + cmPlayHtml() + cmFriendHtml(c) + rivals;
  }
  // her friend on tour (rules: src/30g): who she is, when they next train together, and the record across the net
  var FR_SAY = { fb: 'Friends after. Not before.', ic: 'See you at the net.', ge: 'I know your plan. I helped write it.', wh: 'We did the work together. Now we find out.', pf: 'Play your best. I want to beat your best.', cp: 'No favors today.', fs: 'Loser buys dinner.', gl: 'Whatever happens, dinner after.' };
  function cmFriendWhere(c, p) { return p.st === 'p' ? 'on the pro tour' : p.st === 'c' ? 'in college' : 'in ' + wdDiv(c.world.y - p.by); }
  function cmFriendHtml(c) {
    var V = frView(c); if (!V) return '';
    var nx = frNext(c), r = V.r;
    var st = !V.together ? 'She is ' + cmFriendWhere(c, V.p) + ' now: no weeks together until they share a level'
      : V.on ? 'Training together this week' + (V.skill ? ': ' + SKL[V.skill] + ' counts as trained together' : '') : c.inj && nx === 0 ? 'Lily is hurt: no session this week' : 'Next week together: ' + (nx <= 0 ? 'in ' + FR.every + ' weeks' : nx === 1 ? 'next week' : 'in ' + nx + ' weeks');
    return '<section class="panel frpanel"><div class="ptitle px">' + icon('heart', 12) + ' <span class="tt" tabindex="0"' + tipA('Friend on tour', 'See [[friend|friend on tour]].') + '>FRIEND ON TOUR</span></div>' +
      '<div class="frow"><div class="rsprs">' + sprC(cmWdLook(V.p), tok('--opp'), 'idle', 'mid', -1, 2) + '</div><div class="rinfo"><b>' + cmRnHtml(V.p.i, V.n) + '</b>' + (V.mate ? '<div class="mini">plays with ' + esc(V.mate) + '</div>' : '') +
      '<div class="mini frst">' + st + '</div><div class="mini">Weeks together <b>' + r.tw + '</b> · scouting notes from her <b>' + r.sc + '</b> · friends since ' + r.y0 + '</div>' +
      '<div class="rps">' + cmPsHtml(c, V.p.i) + (ptLilyPs(c) ? ' <b class="mini tt' + (V.fit > 0 ? ' up' : '') + '" tabindex="0"' + tipA(PS_FIT[V.fit].n, 'Lily and ' + esc(V.first) + '. See [[fit|click and clash]].') + '>' + PS_FIT[V.fit].n + '</b>' : '') + '</div></div>' +
      '<div class="h2h px tt" tabindex="0"' + tipA('Across the net', 'Lily\'s matches against ' + esc(V.first) + '\'s team since they became friends. She is an opponent like any other there.') + '><b>' + r.w + '-' + r.l + '</b><span>SINCE</span></div></div></section>';
  }
  function cmRivalNm(c, r, f) {   // a rival's name (r: her view, src/30f), with Rename when she is a world player
    var p = c.world && r['p' + f] ? wdById(c.world, r['p' + f]) : null;
    return p ? cmRnHtml(p.i, p.n) : esc(r[f] || '');
  }
  // Home: one line on the lifelong rival when she is at another level
  function cmRivalAway(c, rv) {
    var r = rv.filter(function (x) { return x.k === 'life'; })[0], W = c.world, p = r && W ? wdById(W, r.pa) : null; if (!p || wdLvl(p, W.y) === cmLvl(c)) return '';
    return ' · ' + esc(rvFirst(p.n)) + ' is ' + (p.st === 'p' ? 'on the pro tour' : p.st === 'c' ? 'in college' : p.st === 'y' ? 'in ' + wdDiv(W.y - p.by) : 'not playing');
  }
  // what kind of rivalry it is (Stage 3), as a chip with its tooltip
  function cmRivalKind(c, r) {
    if (!r.k) return '';
    var v = vsOf(c, r.pa), life = r.k === 'life';
    return ' <span class="rchip px tt" tabindex="0"' + tipA(life ? 'Lifelong rival' : 'Earned rival', life ? 'Born the same year as Lily, with a ceiling like hers. This rivalry lasts her whole career, whoever either of them plays with.' : 'Earned from results: ' + (v ? v.w + v.l + ' meetings, ' + v.cl + ' close, ' + v.lt + ' in semifinals or finals' : 'their meetings') + '. It follows her if she changes partner, and cools after ' + RV_EARN.cool + ' years without a meeting.') + '>' + (life ? 'LIFELONG' : 'EARNED') + '</span>';
  }
  // heat (docs/rivals.md, section 10): how much the next meeting is worth, with the numbers in the tooltip
  function cmHeatTip(c, r) {
    var S = rvStakes(c, r.r || r);
    return 'Heat rises with every meeting, more for a close match, a semifinal or final, or a loss that puts Lily out. It cools by the week. At ' + S.h + ', a win is worth reputation +' + S.w.rep + (S.w.tru ? ' and Trust +' + ptChemShown(c, S.w.tru) : '') + '; a loss costs reputation −' + S.l.rep + (S.l.tru ? ' and Trust −' + Math.abs(ptChemShown(c, -S.l.tru)) : '') + '. Both teams feel the pressure: strong heads rise, shaky ones tighten.';
  }
  function cmRivalHeat(c, r) {
    if (!r.k) return '';
    var h = rvHeat(c, r.r);
    return '<div class="ebar cpb rvheat tt" tabindex="0"' + tipA('Heat ' + h, cmHeatTip(c, r)) + '><span class="mini">Heat</span>' + segBar(h, 10, 'var(--leg)') + '<span class="mini"><b>' + h + '</b></span></div>';
  }
  // where a rival stands when she is not at Lily's level: her level and her last result (docs/rivals.md, section 4)
  function cmRivalStand(c, r) {
    var W = c.world, p = W && r.k ? wdById(W, r.pa) : null; if (!p || wdLvl(p, W.y) === cmLvl(c)) return '';
    var lv = p.st === 'p' ? 'on the pro tour' : p.st === 'c' ? 'in college' + (CM_SCHOOLS[p.sc] ? ' at ' + CM_SCHOOLS[p.sc].n : '') : p.st === 'y' ? 'in ' + wdDiv(W.y - p.by) : 'not playing';
    var L = (p.res || []).map(wdDec).sort(function (a, b) { return b.wk - a.wk; })[0];
    return '<div class="mini rvstand">Now ' + esc(lv) + (L && FINL[L.fin] ? ' · last result: ' + esc(FINL[L.fin]) : '') + '</div>';
  }
  // a player's personality type as a badge with its tooltip (the types are Coach Mode's, src/18a); nothing without a world player
  function cmPsHtml(c, wid) { var T = rvPs(c, wid); return T ? coPsBadge(T) : ''; }
  // a rival's page (docs/rivals.md, 9B), folded under her row: every meeting, what Lily has scouted, their season
  function cmRivalPage(c, r) {
    var M = rvMeets(r.r), k = 'rv' + r.id, W = c.world, o = '';
    o += M.length ? '<table><thead><tr><th>Year</th><th>Event</th><th>Result</th></tr></thead><tbody>' + M.map(function (m) { return '<tr><td>' + m.y + '</td><td>' + esc(m.ev) + (m.rd && m.rd !== 'Match' ? '<div class="mini">' + esc(m.rd) + '</div>' : '') + '</td><td><b class="' + (m.res === 'W' ? 'up' : 'dn') + '">' + (m.res === 'W' ? 'Won' : 'Lost') + '</b><div class="mini">' + esc(m.sets) + '</div></td></tr>'; }).join('') + '</tbody></table>' + (r.w + r.l > M.length ? '<div class="mini">Older meetings are in the head-to-head only.</div>' : '') : '<div class="mini">No meetings yet.</div>';
    var N = r.pa && r.pb ? cmNotesOf(c, r.pa + '-' + r.pb) : null, dots = function (v) { return segBar(Math.min(1, v / CM_NOTES.cap) * 100, CM_NOTES.cap, 'var(--leg)'); };
    o += '<div class="mini rvh"><span class="tt" tabindex="0"' + tipA('Scouted', 'What Lily has learned of each player from playing her: her favourite shots, her block calls and where she serves. It fades a little each year. It sharpens her reads in a key rally; no result changes.') + '>Scouted</span></div>' + (N ? [r.a, r.b].map(function (nm, i) { return '<div class="ebar cpb"><span class="mini">' + esc(rvFirst(nm)) + '</span><span class="mini">shots</span>' + dots(N[i].s) + '<span class="mini">calls</span>' + dots(N[i].c) + '<span class="mini">serves</span>' + dots(N[i].z) + '</div>'; }).join('') : '<div class="mini">Nothing yet. Notes come from playing them.</div>');
    var adT = rvAdaptTxt(r.r); if (adT) o += '<div class="mini rvad">' + esc(adT) + '</div>';
    if (W) { var S = [r.pa, r.pb].map(function (id) { return wdById(W, id); }).filter(Boolean), res = S.length ? S[0].res.map(wdDec).filter(function (x) { return S.length < 2 || S[1].res.indexOf(wdEnc(x.wk, x.tier, x.fin)) >= 0; }) : [];
      var ord = cmBestFin(res), t = res.filter(function (x) { return x.fin === 'champ'; }).length;
      o += '<div class="mini rvh">' + (S.length < 2 ? 'Her' : 'Their') + ' last 12 months</div><div class="mini">' + (res.length ? res.length + ' event' + (res.length === 1 ? '' : 's') + (S.length < 2 ? '' : ' together') + ' · ' + t + ' title' + (t === 1 ? '' : 's') + (ord ? ' · best: ' + esc(FINL[ord] || ord) : '') : 'No results together yet.') + '</div>'; }
    return '<details class="fold rvpage"' + (cmFold[k] ? ' open' : '') + ' data-fold="' + k + '"><summary><span class="mini">History and scouting</span></summary><div class="box">' + o + '</div></details>';
  }
  // the best finish in a list of results (the order of FINL's keys, best first)
  function cmBestFin(res) { var O = ['champ', 'final', 'kob2', 'third', 'semi', 'kob3', 'fourth', 'kob4', 'qf', 'r9', 'r13', 'r17', 'r19', 'r21', 'r25', 'r33', 'pool', 'early'], b = -1; res.forEach(function (x) { var i = O.indexOf(x.fin); if (i >= 0 && (b < 0 || i < b)) b = i; }); return b < 0 ? '' : O[b]; }
  // before a rival, a former partner after a hard split, or a final: the story so far, on the match-day card (9C). Display only.
  function cmIntroHtml(c, E, O, rd) {
    if (!O) return '';
    var RVv = rvView(c, rvById(c, O.riv)), ex = !RVv && O.tid ? ptExIn(c, O.tid) : null, q, h;
    if (RVv) { q = rvPre(c, RVv); var L = RVv.last;
      h = '<span class="px rvt">RIVALS</span> Head-to-head <b>' + RVv.w + '-' + RVv.l + '</b>' + (L ? '. Last time: ' + (L.res === 'W' ? 'Lily won' : 'they won') + ' ' + esc(L.sets) + ' at ' + esc(L.ev) + (L.rd && L.rd !== 'Match' ? ' (' + esc(/^KOB /.test(L.rd) ? 'game ' + L.rd.slice(4) : L.rd.toLowerCase()) + ')' : '') + ' in ' + L.y + '.' : '. First meeting.'); }
    else if (ex && ex.end === 'hard') { q = rvExPre(c, ex);
      h = '<span class="px rvt">FORMER PARTNER</span> ' + esc(ex.n) + ' and Lily played together ' + (ex.y0 === ex.y1 ? 'in ' + ex.y0 : ex.y0 + ' to ' + ex.y1) + ' (' + ex.w + '-' + ex.l + '). Since the split: <b>' + (ex.vw || 0) + '-' + (ex.vl || 0) + '</b>.'; }
    else if (frIn(c, O.tid)) { var FV = frView(c); q = { who: FV.first, t: FR_SAY[FV.k] || FR_SAY.gl };
      h = '<span class="px rvt">FRIEND</span> ' + esc(FV.n) + ' is across the net' + (rd === 'Final' ? ', in the final' : '') + '. <b>' + FV.r.w + '-' + FV.r.l + '</b> against her since they started training together.'; }
    else if (rd === 'Final') { var ids = cmNoteIds(O.tid), V = ids ? ids.map(function (id) { return vsOf(c, id); }).filter(Boolean) : [], w = 0, l = 0; V.forEach(function (v) { w = Math.max(w, v.w); l = Math.max(l, v.l); });
      h = '<span class="px rvt">FINAL</span> ' + esc(O.oppN) + '. ' + (w + l ? 'Lily is <b>' + w + '-' + l + '</b> against them.' : 'First time against this team.'); }
    else return '';
    var ht = RVv && RVv.k ? '<div class="mini rvstk"><span class="tt" tabindex="0"' + tipA('Heat ' + rvHeat(c, RVv.r), cmHeatTip(c, RVv)) + '>Heat <b>' + rvHeat(c, RVv.r) + '</b></span>' + (rvAdaptTxt(RVv.r) ? ' · ' + esc(rvAdaptTxt(RVv.r)) : '') + '</div>' : '';
    return '<div class="rvbox intro">' + h + ht + (q ? '<div class="rvq">' + esc(q.who) + ': "' + esc(q.t) + '"</div>' : '') + '</div>';
  }

  /* ---- career: profile, trophies, achievements, seasons, messages, settings ---- */
  function cmCareerScreen() {
    var c = CM, o = cmOvr(c.s), capAvg = SK.reduce(function (a, k) { return a + c.cap[k]; }, 0) / SK.length, pot = capAvg >= 86 ? 'A+' : capAvg >= 82 ? 'A' : capAvg >= 78 ? 'B' : 'C';
    var tier = function (v) { return v >= 80 ? 't4' : v >= 60 ? 't3' : v >= 40 ? 't2' : 't1'; };
    var bars = '<div class="attr ah"><span>Skill</span><b>Now</b><span>Progress to ceiling</span><b>Cap</b><span>Next</span></div>' + SK.map(function (k) { var pr = Math.min(100, Math.round(c.xp[k] / cmNeed(c.s[k]) * 100)); return '<div class="attr"><span class="an">' + SKL[k] + '</span><b class="av ' + tier(c.s[k]) + '">' + c.s[k] + '</b><span class="cbar"><i style="width:' + c.s[k] + '%"></i><s style="left:' + c.cap[k] + '%"></s></span><b class="ac">' + c.cap[k] + '</b><span class="ax"><i style="width:' + pr + '%"></i></span></div>'; }).join('');
    var shelf = c.titles.length ? '<div class="shelf">' + c.titles.slice().reverse().map(function (t) { var oly = /Summit/.test(t.n), fin = /Finals|Collegiate|Nationals/.test(t.n); return '<div class="tro' + (oly ? ' oly' : fin ? ' maj' : '') + '">' + icon(oly ? 'medal' : fin ? 'trophy2' : 'trophy', 26) + '<span>' + t.y + '</span><small>' + esc(t.n.replace(/^(12U|14U|16U|18U) /, '').replace('Pro Tour: ', '')) + '</small></div>'; }).join('') + '</div>' : '<div class="mini">No titles yet. The shelf is waiting.</div>';
    var achv = '<div class="achs">' + CM_ACH.map(function (a) { var on = c.ach['a_' + a[0]], rw = Object.keys(LOCKS).filter(function (q) { return LOCKS[q] === 'cm_' + a[0]; }).map(function (q) { var kv = q.split(':'); return lookName(kv[0], kv[1]); });
      return '<div class="ach' + (on ? ' on' : '') + '"' + tipA(a[1], a[2] + (rw.length ? '\n\nUnlocks in the wardrobe: ' + rw.join(', ') + '.' : '')) + '>' + icon(on ? 'star' : 'plus', 14) + '<b>' + esc(a[1]) + '</b><small>' + (on ? on : esc(a[2])) + '</small>' + (rw.length ? '<small class="achrw">' + icon(on ? 'gear' : 'lock', 9) + ' ' + esc(rw.join(', ')) + '</small>' : '') + '</div>'; }).join('') + '</div>';
    var rows = c.seasons.concat(c.retired ? [] : [{ y: c.year, age: c.age, st: cmStageLbl(), w: c.season.w, l: c.season.l, t: c.season.titles, best: c.season.best || '-', rank: cmRank(), cur: true }]);
    var tbl = '<div class="box"><table><thead><tr><th>Year</th><th>Age</th><th>Level</th><th>W-L</th><th>Titles</th><th>Best</th><th>Rank</th></tr></thead><tbody>' + rows.slice().reverse().map(function (r) { return '<tr' + (r.cur ? ' class="me"' : '') + '><td>' + r.y + '</td><td>' + r.age + '</td><td>' + esc(r.st) + '</td><td>' + r.w + '-' + r.l + '</td><td>' + r.t + '</td><td>' + esc(r.best) + '</td><td>#' + r.rank + '</td></tr>'; }).join('') + '</tbody></table></div>';
    return '<section class="panel profile"><div class="ptitle px">' + icon('star', 12) + ' PLAYER CARD</div><div class="pcard">' + sprC(c.look, tok('--leg'), 'idle', 'big', 1, 0) + '<div class="pinfo"><div class="dname">Lily</div><span class="rchip px">' + esc(cmIdTxt(c).toUpperCase()) + '</span><div class="mini">Potential ' + pot + ', est. CourtRating ' + tvOf(o).toFixed(1) + '</div><div class="mini tt" tabindex="0"' + tipA('Reputation', cmRepTip(c)) + '>Reputation <b>' + Math.round(cmRep(c)) + '</b></div><div class="ovrbig px">' + Math.round(o) + '<small>OVR</small></div></div></div><div class="sgrid attrs">' + bars + '</div>' + (c.stage === 'youth' && !c.retired ? '<label class="lk"><span>Aspiration (dream role)' + infoChip('Aspiration', '+10% XP in its skills (All-around: +3% in everything). No stat jump and no higher ceiling. It can change any time before college.') + '</span><select data-cm="asp">' + Object.keys(CM_ARCH).map(function (k) { return '<option value="' + k + '"' + (c.arch === k ? ' selected' : '') + '>' + CM_ARCH[k].l + '</option>'; }).join('') + '</select></label>' : '') + '</section>' +
      (c.retired ? '' : specPanelHtml(c)) +
      '<section class="panel"><div class="ptitle px">' + icon('trophy', 12) + ' TROPHY SHELF</div>' + shelf + '<div class="tstats"><div><b class="px">' + c.rec.w + '</b><span>wins</span></div><div><b class="px">' + c.titles.length + '</b><span>titles</span></div><div><b class="px">' + money(c.money) + '</b><span>prize money</span></div></div></section>' + hlCareerHtml() +
      '<section class="panel"><details class="fold"' + (cmFold.ach ? ' open' : '') + ' data-fold="ach"><summary><span class="ptitle px">' + icon('medal', 12) + ' ACHIEVEMENTS ' + Object.keys(c.ach).filter(function (k) { return k.indexOf('a_') === 0; }).length + '/' + CM_ACH.length + '</span></summary>' + achv + '</details></section>' +
      '<section class="panel"><details class="fold"' + (cmFold.seasons ? ' open' : '') + ' data-fold="seasons"><summary><span class="ptitle px">' + icon('cal', 12) + ' SEASON HISTORY</span></summary>' + tbl + '</details></section>' +
      (c.retired ? '' : '<section class="panel"><div class="ptitle px">' + icon('gear', 12) + ' LILY\'S LOOK</div><div class="wdentry">' + sprC(c.look, tok('--leg'), 'idle', 'big', 1, 0) + '<div><div class="mini">Build, hair, clothes and gear. Emblems and rarer gear unlock with achievements.</div><button type="button" class="btn" data-wd="clover">' + icon('gear', 12) + ' Open wardrobe</button></div></div>' +
      '<div class="row2">' + (c.stage === 'pro' && c.age >= 28 ? '<button type="button" class="btn ghost" data-act="retire">Retire</button>' : '') + '<button type="button" class="btn ghost" data-act="reset">' + (cmResetArm ? 'Tap again to erase this career' : 'Start over') + '</button></div></section>');
  }
  function cmStartHtml() {
    var chips = function (key, M, lab, tipF) { return '<div class="field"><span class="label">' + lab + '</span><div class="mates" role="group" aria-label="' + esc(lab) + '">' + Object.keys(M).map(function (k) { var v = M[k]; return '<button type="button" class="btn ghost" data-act="past" data-k="' + key + '" data-v="' + k + '" aria-pressed="' + (PAST[key] === k) + '"' + tipA(Array.isArray(v) ? v[0] : v, tipF(k)) + '>' + esc(Array.isArray(v) ? v[0] : v) + '</button>'; }).join('') + '</div></div>'; };
    var dTip = {   // the numbers are one seeded test career to age 14 (docs/handoff.md, "Challenge settings")
      inj: { off: 'No injuries at all. A test career to age 14 had 0 (2 on Real).', few: 'Each day\'s and week\'s injury chance is halved (x0.5). A test career to 14 has 2 on Real.', real: 'Injury chance follows her training load, rest and energy, as in real sport, and climbs steeply past her hours budget. A test career had 2 injuries by age 14.' },
      opp: { easy: 'Her own opponents play 3 OVR below their level. A test career to 14 went 22-16 (12-21 on Real).', real: 'Opponents play at their real level. A test career to 14 went 12-21.', hard: 'Her own opponents play 3 OVR above their level. A test career to 14 went 8-18 (12-21 on Real).' },
      gro: { slow: 'Skill XP x0.75. A test career was OVR 23 at 14 (27 on Real).', real: 'Skills grow at the realistic rate. A test career was OVR 27 at 14.', fast: 'Skill XP x1.33. A test career was OVR 29 at 14 (27 on Real).' } };
    var lk = pastLook();
    return heroHtml('LILY\'S CAREER', 'April 2038') + '<section class="panel"><div class="ptitle px">CHOOSE HER PAST' + infoChip('Her past', 'These set her body: adult height (drawn from her parents), ceilings for jump, strength and speed, and a small head start in a skill or two. Volleyball skill itself she has to earn.') + '</div><div>Lily just turned 12, and Mom and Dad signed her up for her first beach club season. Club, recruiting, college, the pro tour. She has to earn every step.</div>' +
      '<div class="srgrid"><label class="lk"><span>Mom\'s height</span><select data-past="mom">' + htOpts(PAST.mom, 145, 195) + '</select></label><label class="lk"><span>Dad\'s height</span><select data-past="dad">' + htOpts(PAST.dad, 155, 210) + '</select></label></div><div class="mini">' + cmPastProj() + '</div>' +
      chips('bg', PAST_BG, 'Her parents\' sports', function (k) { return pastTip(PAST_BG[k][1]); }) + chips('kid', PAST_KID, 'Before volleyball', function (k) { return PAST_KID[k][2] + ' ' + pastTip(PAST_KID[k][1]); }) + chips('build', BUILDL, 'Build', function (k) { return BUILDD[k]; }) + chips('pty', (function () { var M = {}; PS_TYPES.forEach(function (T) { M[T.k] = T.n; }); return M; })(), 'Personality', function (k) { return cmPsTip(psType(k)) + ' Kept for her career. Leave it for now and she can choose once on Team.'; }) + '<div class="row">' + unitsBtn() + '<button type="button" class="btn ghost" data-wd="start">' + icon('gear', 10) + ' Her look</button></div></section>' +
      '<section class="panel"><div class="ptitle px">CHALLENGE' + infoChip('Challenge', 'Real is the realistic game. These are set for the whole career and can\'t be changed later. Other teams\' results and the world ranking stay real.') + '</div><div style="display:flex;flex-wrap:wrap;gap:0 28px">' + Object.keys(CM_DIFF).map(function (k) { return chips(k, CM_DIFF[k], CM_DIFFL[k], function (v) { return dTip[k][v]; }); }).join('') + '</div></section>' +
      '<section class="panel"><div class="ptitle px">HER DREAM ROLE' + infoChip('Aspiration', 'At 12 it is about basics, so this is a dream, not an archetype: no stat jump and no higher ceiling, just +10% XP in those skills (All-around: +3% in everything). She can change it any time before college. Real identities come later as specializations, at 16, in college and as a pro.') + '</div><div class="archs">' + Object.keys(CM_ARCH).map(function (k) {
        var A = CM_ARCH[k], pose = k === 'blocker' ? 'block' : k === 'defender' ? 'ready' : k === 'setter' ? 'set' : 'idle';
        return '<button type="button" class="acard' + (PAST.asp === k ? ' on' : '') + '" data-act="past" data-k="asp" data-v="' + k + '" aria-pressed="' + (PAST.asp === k) + '">' + sprC(lk, tok('--leg'), pose, 'big', 1, 0) + '<span class="px">' + A.l.toUpperCase() + '</span><span class="mini">' + A.d + '</span><span class="boost">' + (A.plus.length ? '+10% XP: ' + A.plus.map(function (s) { return SKL[s]; }).join(' + ') : '+3% XP in everything') + '</span></button>';
      }).join('') + '</div><button type="button" class="btn big gobtn wide" data-act="new">Start her career</button></section>';
  }
  function cmRetiredHtml() {
    var c = CM;
    return heroHtml('HALL OF FAME', '') + '<section class="panel plaque"><div class="px resbig">CAREER COMPLETE</div><div class="tstats"><div><b class="px">' + (c.year - CM_Y0 + 1) + '</b><span>seasons</span></div><div><b class="px">' + c.rec.w + '-' + c.rec.l + '</b><span>record</span></div><div><b class="px">' + c.titles.length + '</b><span>titles</span></div><div><b class="px">' + money(c.money) + '</b><span>prize money</span></div></div><button type="button" class="btn big gobtn" data-act="newcareer">Start a new career</button></section>' + cmCareerScreen();
  }

  function drawCMAv() { sprFlush(); }

  /* ---- toasts and story splashes: level-ups, goals, titles, birthdays ---- */
  function cmSnap() { var c = C.cm; return c ? { s: Object.assign({}, c.s), top: c.news[0] } : { s: null, top: null }; }
  function cmPost(pre) {
    var c = C.cm; if (!pre || !c) return;
    var ups = pre.s ? SK.filter(function (k) { return c.s[k] > pre.s[k]; }) : [];
    if (ups.length) cmToast('<span class="px tl">LEVEL UP</span>' + ups.map(function (k) { return '<span class="up">' + SKL[k] + ' <b>' + pre.s[k] + ' → ' + c.s[k] + '</b></span>'; }).join(''), 'lvl');
    var fresh = []; for (var i = 0; i < c.news.length && c.news[i] !== pre.top; i++) fresh.push(c.news[i]);
    var splashed = false;
    fresh.reverse().forEach(function (n) {
      if (!n.big) return;
      if (!splashed && /birthday|: Champion|turns pro|joins the pro|commits|graduates|Freshman|Summit|Lily retires/.test(n.t)) { cmSplashQ.push(n); splashed = true; }
      else cmToast('<span class="px tl">' + esc(cmWho(n.t)[0].toUpperCase()) + '</span><span>' + esc(n.t) + '</span>', /Goal complete|Achievement/.test(n.t) ? 'gold' : '');
    });
    cmSplashNext();
  }
  function cmSplashNext() {
    var ov = $('cmOverlay'); if (!ov.hidden || !cmSplashQ.length) return;
    sfx('fanfare');
    var n = cmSplashQ.shift(), t = n.t, big = /birthday/.test(t) ? 'HAPPY BIRTHDAY!' : /: Champion/.test(t) ? 'CHAMPIONS!' : /Summit/.test(t) ? 'SUMMIT GAMES' : /retires/.test(t) ? 'THANK YOU, LILY' : /commits|Freshman/.test(t) ? 'COLLEGE BOUND' : 'TURNING PRO';
    var ic = /birthday/.test(t) ? 'heart' : /Champion|Summit/.test(t) ? 'trophy' : 'star', conf = '';
    for (var i = 0; i < 24; i++) conf += '<i style="left:' + Math.round(fxR() * 100) + '%;animation-delay:' + (fxR() * 0.8).toFixed(2) + 's;background:' + ['var(--sand)', 'var(--leg)', 'var(--up)', 'var(--good)', 'var(--pink)'][i % 5] + '"></i>';
    ov.innerHTML = '<div class="splash" data-act="splashok"><div class="conf">' + conf + '</div><div class="spi">' + icon(ic, 56) + '</div><div class="px spbig">' + big + '</div><div class="sptxt">' + esc(t) + '</div><button type="button" class="btn big gobtn" data-act="splashok">Continue</button></div>';
    ov.hidden = false;
  }
  $('cmOverlay').addEventListener('click', function (e) { if (!e.target.closest('[data-act="splashok"]')) return; $('cmOverlay').hidden = true; $('cmOverlay').innerHTML = ''; cmSplashNext();
    if ($('cmOverlay').hidden && GUIDE.wait) guideMaybe(); });   // the first-five-minutes guide waits for the birthday splash (src/37a)
  function cmClick(e) { return cmDice(C.cm, function () { return cmClickRun(e); }); }   // a press draws the career's fixed dice (src/30)
  function cmClickRun(e) {
    var b = e.target.closest('[data-act]'); if (!b || b.closest('#arena')) return;
    var a = b.dataset.act, c = CM = C.cm;
    if (a === 'splashok') return;
    if (a === 'hub') {
      sfx('blip', 0.8);
      // closing: the pop-up slides back down before the screen redraws (Eli, Dec 9: 6B); any other redraw just removes it sooner
      var shEl = cmHub === b.dataset.v && $('cmScreen').querySelector('.sheet');
      if (shEl && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cmHub = null; shEl.classList.remove('anim'); shEl.classList.add('out'); var shBg = $('cmScreen').querySelector('.sheetbg'); if (shBg) { shBg.classList.remove('anim'); shBg.classList.add('out'); }
        setTimeout(function () { if (!cmHub && shEl.isConnected) renderCM(); }, 150); return;
      }
      cmHub = cmHub === b.dataset.v ? null : b.dataset.v; renderCM(); return;
    }
    if (a === 'tab') { sfx('blip', 0.8); cmTab = b.dataset.v; try { localStorage.setItem('eli-cm-tab', cmTab); } catch (x) {} renderCM(); var top = $('cmRoot').getBoundingClientRect().top; if (top < 0) window.scrollBy(0, top - 60); return; }
    if (a === 'calsel') { cmCalSel = +b.dataset.w; renderCM(); return; }
    if (a === 'new') { cmStart(b.dataset.a ? Object.assign({}, PAST, { asp: b.dataset.a }) : Object.assign({}, PAST)); return; }
    if (a === 'past') { var pv = b.dataset.v; PAST[b.dataset.k] = pv; sfx('blip', 0.8); renderCM(); return; }
    if (!c) return;
    if (a === 'reset') { if (!cmResetArm) { cmResetArm = true; renderCM(); return; } cmResetArm = false; C.cm = null; save(); renderCM(); return; }
    if (a === 'newcareer') { C.cm = null; save(); renderCM(); return; }
    if (a === 'rn') { CM_RN = b.dataset.k; renderCM(); var ri = $('cmRn'); if (ri) { ri.focus(); ri.select(); } return; }
    if (a === 'rnx') { CM_RN = null; renderCM(); return; }
    if (a === 'rnok') { var rk = b.dataset.k, rin = $('cmRn'); CM_RN = null; if (rin && cmRename(c, rk === 'pt' ? 'pt' : +rk, rin.value)) { sfx('blip', 0.8); save(); } renderCM(); return; }
    if (cmBusy) return;
    if (a.slice(0, 3) === 'clk') { clkAct(a, b); return; }   // the clock's own buttons (src/34a): no week passes, nothing to save
    if ((a === 'week' || a === 'toevent') && cmWeekHeld(c)) return;   // an event or a decision holds the week (N2)
    if (a === 'trp') trApplyPreset('cm', b.dataset.v);
    else if (a === 'wo') cmWoLoad(c, b.dataset.v);   // saved workouts (src/30)
    else if (a === 'wodel') cmWoDel(c, b.dataset.v);
    else if (a === 'wosave') { var wn = $('woName'); if (!cmWoSave(c, wn ? wn.value : '')) cmToast('Six workouts is the most. Type a saved name to save over it.'); }
    else if (a === 'specpick') { var sk2 = b.dataset.k; if (SPEC[sk2] && specOpen(sk2) && specVal(c, sk2) >= specNeed(sk2, specSlotIdx(c)) && specAdd(c, sk2)) { c.pending = null; c.specLater = 0; cmNews('Lily specializes: ' + SPEC[sk2].n + (c.spec[sk2] > 1 ? ' ' + ROMAN[c.spec[sk2]] : '') + '. New ability: ' + SPEC[sk2].ab + '.', true); try { cmToast('<span class="px tl">SPECIALIZATION</span><span class="up">' + esc(SPEC[sk2].n) + ' · ' + esc(SPEC[sk2].ab) + '</span>', 'gold'); } catch (x) {} } }
    else if (a === 'speclater') { c.pending = null; c.specLater = cmAbsW(c) + 8; }
    else if (a === 'specnow') { if (specOwed(c) && !c.pending && !(c.ev && !c.ev.done)) { c.specLater = 0; c.pending = { type: 'spec' }; cmTab = 'home'; } }
    else if (a === 'specmode') c.specMode = b.dataset.v === 'manual' ? 'manual' : 'auto';
    else if (a === 'int') c.plan.int = b.dataset.v;
    else if (a === 'focus') c.plan.focus = b.dataset.v;
    else if (a === 'week') cmWeek(true);
    else if (a === 'choice') {
      var P2 = c.pending, q = cmChoiceQ(P2), o = q && q.o[+b.dataset.i]; if (!o) return;
      c.pending = null; var res = cmApplyFx(o[1]); cmNews(q.w + ': ' + o[2] + (res.length ? ' ' + res.join(' ') : ''));
      c.storyAfter = { id: P2.id, i: +b.dataset.i, res: res }; if (P2.q) c.storyAfter.q = P2.q;
    }
    else if (a === 'storyok') c.storyAfter = null;
    else if (a === 'recapok') c.recap = null;
    else if (a === 'pfocus') { var fk2 = b.dataset.k, fnm = ptFirst(c); if (ptFocusCan(c)) { if (ptFocusAsk(c, fk2)) cmNews(fnm + ': "Sure, ' + SKL[fk2].toLowerCase() + ' it is." She works on it for ' + PT_FOCUS.wk + ' weeks.'); else cmNews(fnm + ': "Not right now. I want to work on my own game."'); } }
    else if (a === 'tcoach') { var tcn = ptFirst(c); if (ptCoach(c)) { ptCoachSet(c, false); cmNews('Lily and ' + tcn + ' let their team coach go.'); } else if (c.stage === 'pro') { ptCoachSet(c, true); cmNews('Lily and ' + tcn + ' hire a team coach. She takes ' + Math.round(PT_COACH.fee * 100) + '% of Lily\'s prize money.', true); } }
    else if (a === 'buy') { var SC2 = cmShopCfg(c), SK2 = SC2.items[b.dataset.k]; if (SK2 && SC2.bal >= SK2.cost && !cmPerk(b.dataset.k)) { c[SC2.key] = (c[SC2.key] || 0) - SK2.cost; if (SK2.wk) { c.perk = c.perk || {}; c.perk[b.dataset.k] = cmAbsW(c) + SK2.wk; cmNews('Hired: ' + SK2.n + ' for ' + SK2.wk + ' weeks (' + money(SK2.cost) + ').', true); } else { var xa = {}; SK.forEach(function (k2) { xa[k2] = 25; }); var u2 = cmGain(xa, 1); c.energy = clamp(c.energy - 15, 0, 100); cmNews(SK2.n + ': +25 XP to every skill' + (u2.length ? ' (+' + u2.join(', +') + ')' : '') + '.', true); } } }
    else if (a === 'toevent') cmUntil();
    else if (a === 'enter') { var N = cmEventNow(); if (N) { if (cmDay(c) < CM_EVDAY) c.day = CM_EVDAY;   // entering early skips to Saturday
      c.ev = Object.assign({}, N, { ri: 0, pw: 0, pl: 0, log: [], done: false }); delete c.ev.q; if (c.ev.wc) { cmWcUse(c); cmNews('Wildcard: the organizers invite Lily to ' + N.name + '.', true); } cmWorldEnter(c, c.ev); cmNews('Entered ' + N.name + (c.ev.cost ? ' (travel ' + money(c.ev.cost) + ')' : '') + '.');
      if (c.partner && c.partner.rel && rnd() < c.partner.rel) { c.ev.sub = cmGenPartner(cmOvr(ptSheet(c)) - 8); cmNews(ptFirst(c) + ' can\'t make it this week, so ' + c.ev.sub.name + ' subs in.', true); } } }
    else if (a === 'skip') c.evDone[c.year + '-' + c.week] = 'Skipped';
    else if (a === 'xplay') xcPlay(c);   // career extras: coed 4s or a skills contest (src/30d)
    else if (a === 'xwatch') { xcWatch(+b.dataset.i); return; }
    else if (a === 'watch') { if (BOX) cmBoxWatch(); else cmPlay(true); return; }   // with the live box on, Watch joins its match (src/34a)
    else if (a === 'sim') { if (BOX) cmBoxEnd(); else cmPlay(false); return; }
    else if (a === 'simall') { if (BOX) cmBoxEnd(); var g = 0; while (c.ev && !c.ev.done && g++ < 12) cmPlay(false); return; }
    else if (a === 'cont') cmContinue();
    else if (a === 'pty') { if (ptLilyPsSet(c, b.dataset.v)) cmNews('Lily is a ' + psType(c.pty).n + '. ' + psType(c.pty).d); }
    else if (a === 'pside') { var SS = ptSides(c); if (SS) ptSideSet(c, SS.l === 'L' ? 'R' : 'L'); }
    else if (a === 'ptk') ptShareSet(c, b.dataset.k);   // Train > Hours: a skill with her partner (src/30a)
    else if (a === 'sub') { cmSubV = b.dataset.v; try { localStorage.setItem('eli-cm-sub', cmSubV); } catch (x) {} }
    else if (a === 'next') cmWeek(false);
    else if (a === 'partner') { var po = c.pending.opts[+b.dataset.i]; if (!po || po.no) return;
      if (po.ask) { if (rnd() >= po.ask.p) { po.no = 1; cmNews(po.name + ' said no' + (po.ask.p < 0.35 ? ': she was a long shot.' : '. Lily can ask someone else.')); save(); renderCM(); return; } cmNews(po.name + ' said yes!', true); delete po.ask; }
      c.pending = null; cmGoalDone(c); if (po.keep) { var up = ptKeep(c), pv = ptView(c); ptNewSeason(c); cmNews('Lily and ' + pv.name + ' stay together for another season' + (up ? '. ' + ptFirst(c) + ' put in the work this offseason (+' + up + ' to every skill).' : '.')); } else { po.chem = 0; var pnm = po.name, pa = po.arch; if (ptCoach(c)) cmNews('The team coach stays with ' + ptFirst(c) + '.'); var how = rvExEnd(c), wid0 = c.partner && c.partner.wid, nm0 = c.partner ? ptFirst(c) : ''; ptEndHist(c); if (how && wid0 && c.exes && c.exes[0] && c.exes[0].wid === wid0) { c.exes[0].end = how; if (how === 'hard') cmNews(nm0 + ' did not take the split well. She will be looking for Lily across the net.'); } c.partner = cmWorldPartner(c, po); ptStartHist(c); ptStartChem(c); cmNews('Lily partners with ' + pnm + ' (' + CM_ARCH[pa].l.toLowerCase() + ').' + (ptFit(c) ? ' ' + PS_FIT[ptFit(c)].n + '.' : '')); } cmGoalAsk(c); }
    else if (a === 'visit') { cmVisit = { i: +b.dataset.i, q: [] }; renderCM(); return; }
    else if (a === 'vq') { if (cmVisit && cmVisit.q.indexOf(b.dataset.v) < 0) cmVisit.q.push(b.dataset.v); renderCM(); return; }
    else if (a === 'vback') { cmVisit = null; renderCM(); return; }
    else if (a === 'recruit') { cmVisit = null; var o = c.pending.opts[+b.dataset.i]; c.pending = null; c.committed = o; cmNews(o.pro ? 'Lily will turn pro in January.' : 'Lily commits to ' + o.n + '!', true); }
    else if (a === 'retire') cmRetire();
    else if (a === 'abl') { var ak = b.dataset.k; if (abCanLearn(c, ak)) { c.proj = ak; cmNews('Started learning ' + ABIL[ak].n + '.'); } }
    else if (a === 'demph') c.demph = b.dataset.v;
    else if (a === 'ps-shot') {
      var ps = cmPS(c), unl = ATT.filter(function (t) { return abHas(c, t); }), on = ps.shots.length ? unl.filter(function (t) { return ps.shots.indexOf(t) >= 0; }) : unl.slice(), v = b.dataset.v, i = on.indexOf(v);
      if (i >= 0) { if (on.length > 1) on.splice(i, 1); } else on.push(v);
      ps.shots = on.length === unl.length ? [] : on;   // empty = everything she has unlocked (new shots join automatically)
    }
    if (C.cm && !C.cm.pending) specMaybe(C.cm);
    cmAch(); save(); renderCM();
  }
  function cmBusyNow() { var c = C.cm; return !!(c && (c.pending || (c.ev && !c.ev.done) || cmEventNow())); }
  $('cmRoot').addEventListener('click', function (e) { if (e.target.closest('#arena') || e.target.closest('#cmOverlay')) return; var pre = cmSnap(), had = cmBusyNow(); cmClick(e); cmPost(pre); if (!had && cmBusyNow() && !cmBusy) window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('cmRoot').addEventListener('keydown', function (e) {   // the rename box: Enter saves, Escape cancels
    if (!e.target || e.target.id !== 'cmRn') return;
    if (e.key === 'Enter') { e.preventDefault(); var ok = $('cmRoot').querySelector('[data-act="rnok"]'); if (ok) ok.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); CM_RN = null; renderCM(); }
  });
  $('cmRoot').addEventListener('toggle', function (e) { var d = e.target; if (d.dataset && d.dataset.fold) cmFold[d.dataset.fold] = d.open; }, true);
  $('cmRoot').addEventListener('change', function (e) {
    var c = C.cm, t = e.target; if (t.dataset && t.dataset.past) { PAST[t.dataset.past] = +t.value; renderCM(); return; } if (!c || t.closest('#arena')) return;
    if (t.dataset.cm === 'woev') { c.woEv = t.value === 'taper' || cmWoById(c, t.value) ? t.value : ''; save(); return; }
    if (t.dataset.cm === 'asp') { if (CM_ARCH[t.value] && c.stage === 'youth') { c.arch = t.value; cmNews('Lily\'s dream role is now ' + CM_ARCH[t.value].l.toLowerCase() + '.'); } save(); renderCM(); return; }
    if (t.dataset.cm === 'focus') c.plan.focus = t.value;
    else if (t.dataset.cm && t.dataset.cm.indexOf('ps-') === 0) cmPS(c)[t.dataset.cm.slice(3)] = t.value;
    else if (t.dataset.look) { c.look[t.dataset.look] = t.dataset.look === 'sk' ? +t.value : t.value; save(); renderCM(); return; }
    else return;
    save();
  });

