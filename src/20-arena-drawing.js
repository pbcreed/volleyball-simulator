  /* ---------- arena drawing ---------- */
  var cv = $('court'), cx = cv.getContext('2d'), W = 320, H = 160, NETX = 160;
  // 3/4 view: x runs along the court, d (0 far sideline .. 1 near sideline) is depth, z is height.
  var GTOP = 58, GDEP = 86, NETH = 30;
  // CZ zooms the camera out on the court floor only (Eli, 2026-12-05): ground positions shrink toward the court's center, heights don't,
  // so players (24 tall, about 1.85 m) and the net (30, about 2.3 m) keep real proportions against a 16 m court.
  var CZ = 0.75, CZY = GTOP + GDEP / 2;
  function proj(x, d, z) { if (arena && arena.flip) x = W - x; var k = 0.8 + 0.2 * d; return { x: W / 2 + ((x - W / 2) * k + (d - 0.5) * 40) * CZ, y: CZY + (d * GDEP - GDEP / 2) * CZ - (z || 0) * (0.9 + 0.1 * d) }; }
  var HOME = {
    2: [[100, 0.3], [100, 0.72]],
    4: [[128, 0.3], [128, 0.72], [72, 0.24], [72, 0.78]],
    6: [[130, 0.2], [130, 0.5], [130, 0.8], [72, 0.22], [72, 0.52], [72, 0.82]]
  };
  var arena = null;
  function sceneInit(us, them, fmt) {
    var mk = function (side, ps) { return ps.map(function (p, i) { var h = HOME[fmt][i], x = side === 0 ? h[0] : W - h[0]; return { p: p, x: x, d: h[1], hx: x, hd: h[1], tx: x, td: h[1], jump: 0, side: side, pose: 'idle' }; }); };
    arena = { fmt: fmt, sides: [mk(0, us), mk(1, them)], ball: null, dust: null, msg: '', tags: [], trail: [], path: [], bs: 'normal', shake: 0, parts: [], prints: [], marks: [], sandC: null, sandKey: '', pops: [], clock: 0, sparks: [], impact: null, hitstop: 0 };
    MQ_WORN = {};   // nobody is dressed yet: each slot is dressed when the match view first draws it
  }
  // Permanent sand: every step, landing, dive and ball impact gets pressed into a layer that stays for the whole match.
  function drawMark(g, x, d, k, s) {
    var p = proj(x, d, 0), X = Math.round(p.x), Y = Math.round(p.y), fl = tok('--floor'), dk = shade(fl, 0.74), dk2 = shade(fl, 0.6), lt = mixC(fl, '#FFFFFF', 0.32);
    var P = function (a, b, w, h, col, al) { g.globalAlpha = al; g.fillStyle = pal(col); g.fillRect(X + a, Y + b, w, h); };
    var j = Math.floor(s * 3) - 1;
    if (k === 'step') { P(j, 0, 2, 1, dk, 0.3); P(j, -1, 2, 1, lt, 0.2); }
    else if (k === 'skid') { P(-2, 0, 4, 1, dk, 0.28); P(-2, -1, 4, 1, lt, 0.15); }
    else if (k === 'land') { P(-3, 0, 6, 1, dk, 0.35); P(-2, 1, 4, 1, dk2, 0.3); P(-4, -1, 2, 1, lt, 0.32); P(2, -1, 2, 1, lt, 0.32); }
    else if (k === 'dive') { var n = 8 + (Math.round(s * 10) % 3), r = s >= 0.5, x0 = r ? 0 : -n; P(x0, 0, n, 2, dk, 0.42); P(x0 + 1, 1, n - 2, 1, dk2, 0.36); P(x0, -1, n, 1, lt, 0.3); P(r ? n : -n - 2, -1, 2, 3, lt, 0.38); }
    else if (k === 'ball') { P(-1, 0, 3, 1, dk2, 0.5); P(0, 1, 1, 1, dk, 0.4); P(-2, -1, 1, 1, lt, 0.4); P(2, -1, 1, 1, lt, 0.4); }
    g.globalAlpha = 1;
  }
  function sandLayer() {
    if (!arena || arena.fmt === 6) return null;
    var key = tok('--floor');
    if (!arena.sandC || arena.sandKey !== key) {
      arena.sandC = document.createElement('canvas'); arena.sandC.width = W; arena.sandC.height = H; arena.sandKey = key;
      var g = arena.sandC.getContext('2d');
      arena.marks.forEach(function (m) { drawMark(g, m.x, m.d, m.k, m.s); });   // repaint after a theme change
    }
    return arena.sandC;
  }
  function pressSand(x, d, k, s) {
    var c = sandLayer(); if (!c) return;
    drawMark(c.getContext('2d'), x, d, k, s);
    arena.marks.push({ x: x, d: d, k: k, s: s }); if (arena.marks.length > 8000) arena.marks.shift();
  }
  function shade(col, f) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(col.trim()); if (!m) return col;
    var ch = function (h) { return clamp(Math.round(parseInt(h, 16) * f), 0, 255); };
    return 'rgb(' + ch(m[1]) + ',' + ch(m[2]) + ',' + ch(m[3]) + ')';
  }
  // Draws one player. (X, Y) = feet center on the floor. f = facing (1 right, -1 left).
  // Draws one player. (X, Y) = feet center on the floor. f = facing (1 right, -1 left).
  var LPAL = { red: '#D8463B', orange: '#E8862E', gold: '#E2A93B', yellow: '#F2D24B', green: '#2E9E5B', teal: '#1E9E95', blue: '#1F8FC4', navy: '#1B2340', purple: '#6A4FB3', pink: '#E58FB0', white: '#F7F3E8', gray: '#9A9AA6', black: '#1E1B22' };
  var HAIRC = { black: '#1E1B22', brown: '#5E3B22', blonde: '#D9B45C', red: '#A6492C', gray: '#A3A3AE', platinum: '#EDE6CF', auburn: '#7A2E1E', pink: '#E58FB0', blue: '#3D7BD9', green: '#2E9E5B', purple: '#7B4FC4', teal: '#1FA39A' };
  var EMBLEMS = {
    clover: { c: '#2E9E5B', px: [[0, 0], [-1, 1], [1, 1], [0, 1, '#1F6E3F'], [0, 2, '#1F6E3F']] },
    heart: { c: '#E5527A', px: [[-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 2]] },
    star: { c: '#F2C23B', px: [[0, 0], [-1, 1], [0, 1], [1, 1], [-1, 2], [1, 2]] },
    trophy: { c: '#E2A93B', px: [[-1, 0], [0, 0], [1, 0], [0, 1], [-1, 2], [0, 2], [1, 2]] },
    crown: { c: '#F2C23B', px: [[-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 0, '#E5527A']] },
    shield: { c: '#1F8FC4', px: [[-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1, '#F7F3E8'], [1, 1], [0, 2]] },
    wings: { c: '#F7F3E8', px: [[-1, 0], [1, 0], [-1, 1], [0, 1, '#E2A93B'], [1, 1]] },
    bolt: { c: '#F2D24B', px: [[1, 0], [0, 1], [1, 1], [0, 2], [-1, 2]] },
    flame: { c: '#E8862E', px: [[0, 0, '#F2D24B'], [-1, 1], [0, 1], [1, 1], [0, 2, '#D8463B']] },
    laurel: { c: '#2E9E5B', px: [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 2]] },
    sun: { c: '#F2C23B', px: [[0, 0], [-1, 1], [0, 1, '#E8862E'], [1, 1], [0, 2]] },
    wave: { c: '#1F8FC4', px: [[0, 0], [1, 0], [-1, 1], [1, 1, '#F7F3E8'], [-1, 2], [0, 2], [1, 2]] },
    palm: { c: '#2E9E5B', px: [[-1, 0], [0, 0], [1, 0], [0, 1, '#8A5A3C'], [0, 2, '#8A5A3C']] },
    paw: { c: '#8A5A3C', px: [[-1, 0], [1, 0], [0, 1], [-1, 2], [0, 2], [1, 2]] },
    anchor: { c: '#1B2340', px: [[0, 0], [0, 1], [-1, 2], [0, 2], [1, 2], [-1, 1, '#F7F3E8'], [1, 1, '#F7F3E8']] },
    medal: { c: '#E2A93B', px: [[-1, 0, '#D8463B'], [1, 0, '#1F8FC4'], [0, 1], [-1, 2], [0, 2], [1, 2]] },
    diamond: { c: '#7FE0E8', px: [[0, 0], [-1, 1], [0, 1, '#F7F3E8'], [1, 1], [0, 2]] }
  };
  var EYEC = { brown: '#7A4A26', blue: '#2F7FD0', green: '#2E8F55' }, LENSC = { 'blue mirror': '#3DA5E0', 'gold mirror': '#E8B53A', 'red mirror': '#E0503A', 'purple mirror': '#9B6BE0' };
  var DIG10 = [['111', '101', '101', '101', '111'], ['010', '110', '010', '010', '111'], ['111', '001', '111', '100', '111'], ['111', '001', '111', '001', '111'], ['101', '101', '111', '001', '001'], ['111', '100', '111', '001', '111'], ['111', '100', '111', '101', '111'], ['111', '001', '010', '010', '010'], ['111', '101', '111', '101', '111'], ['111', '101', '111', '001', '111']];
  var HATTOP = ['cap', 'backwards cap', 'trucker cap', 'flat brim', 'bucket hat', 'sun hat', 'beanie', 'bandana', 'sport hijab'];
  // Detailed player: drawn at double resolution into a buffer, outlined like hand-made pixel art, then placed.
  // (X, Y) = feet center on the floor in world units. f = facing (1 right, -1 left). Buffer units are half a world unit.
  // Tiny round style: big round head, small body, dot eyes, stubby legs, chunky 1px outline at world-pixel size.
  var TSB = null;
  // attack body mechanics: feet [back x, back lift, front x, front lift] and lean for each pose
  var SPR_LEG = { astepA: [-2, 1, 1, 0], astepB: [-1, 0, 2, 1], load: [-2, 0, 2, 0], plant: [0, 0, 1, 0], land: [-1, 0, 1, 0], rise: [0, 1, 0, 1], cock: [-2, 2, -1, 1], bow: [-3, 2, -2, 2],
    whip: [-1, 1, 0, 1], contact: [-1, 1, 0, 0], swing1: [0, 1, 0, 1], swing1b: [0, 0, 1, 1], swing2: [1, 1, 2, 2], jump: [-1, 1, 0, 1], poke: [-1, 1, 0, 1], rollh: [-1, 1, 0, 1], cutp: [-1, 1, 0, 1] };
  var SPR_LEAN = { astepA: 1, astepB: 1, load: 2, plant: 1, land: 1, cock: -1, bow: -2, swing1: 1, swing1b: 1, swing2: 2, poke: 1 };
  function sprite(g, X, Y, look, J, SOx, pose, f, isEli, t, outline) {
    if (!TSB) { var ca = document.createElement('canvas'), cb = document.createElement('canvas'); ca.width = cb.width = 36; ca.height = cb.height = 40; TSB = { a: ca, b: cb }; }
    var b = TSB.a.getContext('2d'), o = TSB.b.getContext('2d'), OX = 18, OY = 38;
    b.clearRect(0, 0, 36, 40);
    var LN = 0, LT = -99, LB = -99;   // lean: the head moves LN px, the chest half that (forward is +)
    var R = function (x, y, w, h, col) { var dx = LN && y < LB ? (y < LT ? LN : Math.trunc(LN / 2)) : 0; b.fillStyle = pal(col); b.fillRect(OX + x + dx, OY + y, w, h); };
    look = cleanLook(look, BASE_LOOK);
    var TJ = look.team !== 'auto' && LPAL[look.team] ? LPAL[look.team] : J; J = TJ;   // the team color, and where else it shows (so a shirtless player still carries it)
    if (look.tcw === 'headband' && look.head === 'none') look.head = 'headband'; if (look.tcw === 'wristbands' && look.wrist === 'none') look.wrist = 'wristbands';
    var S = tok('--sk' + (look.sk || 2)), Sd = shade(S, 0.84), L = tok('--line'), W2 = '#F7F3E8', GLD = '#E8C95A', BL = mixC(S, '#F07A8A', 0.5);
    var H = look.hc === 'dark' ? tok('--hair') : (HAIRC[look.hc] || tok('--hair')), Hd = shade(H, 0.72), Hl = mixC(H, '#FFFFFF', 0.28);
    if (look.topc !== 'team' && LPAL[look.topc]) J = LPAL[look.topc];
    var SHL = look.top === 'shirtless'; if (SHL) J = S;   // bare chest: the torso is skin and the top's designs are skipped
    var Jd = shade(J, 0.8), Jc = lumOf(J) > 0.6 ? L : W2;
    var SO = LPAL[look.shorts] || L, SOd = shade(SO, 0.75), HC = LPAL[look.headc] || tok('--sand'), HCd = shade(HC, 0.78), HCl = mixC(HC, '#FFFFFF', 0.3), FC = LPAL[look.footc] || W2;
    if (look.tcw === 'shorts') { SO = TJ; SOd = shade(SO, 0.75); } if (look.tcw === 'headband') { HC = TJ; HCd = shade(HC, 0.78); HCl = mixC(HC, '#FFFFFF', 0.3); }
    var GC = look.gearc === 'match headwear' ? HC : (LPAL[look.gearc] || HC), KC = look.gearc === 'match headwear' ? W2 : GC; if (look.tcw === 'wristbands') GC = TJ;
    var longArm = look.top === 'long sleeve' || look.top === 'rash guard' || look.top === 'hoodie', LEG = look.slen === 'leggings', WRAP = look.head === 'sport hijab', aF = longArm ? J : S, aB = longArm ? Jd : Sd;
    var hatTop = HATTOP.indexOf(look.head) >= 0, hs = look.hair, EC = EYEC[look.eyes] || null, LZ = LENSC[look.lens];
    var bare = look.feet === 'barefoot', footF = bare ? S : FC, footB = bare ? Sd : shade(FC, 0.8);
    if (pose === 'dive' || pose === 'diveF') {
      var fl = pose === 'diveF';   // flying: legs kick up behind, arms reach out ahead; sliding: flat on the sand, arms plowing forward
      if (fl) { R(-12, -8, 2, 2, footB); R(-10, -7, 2, 2, LEG ? SOd : SO === L ? footB : S); R(-8, -5, 3, 3, SO); }
      else { if (LEG) R(-9, -3, 2, 1, SOd); R(-10, -3, 2, 2, footB); R(-8, -4, 3, 3, SO); }
      R(-5, -4, 6, 3, J); R(-5, -4, 6, 1, Jd);
      R(2, -8, 6, 1, S); R(1, -7, 8, 5, S); R(2, -2, 6, 1, Sd);
      R(1, -9, 7, 2, hatTop ? HC : hs === 'bald' ? S : H); R(1, -7, 2, 3, hatTop ? HCd : hs === 'bald' ? S : H);
      if (!WRAP && ['long', 'ponytail', 'braids', 'pigtails', 'bob', 'high ponytail', 'locs', 'wavy'].indexOf(hs) >= 0) R(fl ? -2 : -1, fl ? -9 : -8, 2, 3, H);
      R(7, -3, 1, 1, BL);
      if (fl) { R(6, -6, 1, 2, L); R(8, -6, 6, 1, aF); R(8, -5, 6, 1, aB); R(14, -7, 2, 3, S); R(14, -5, 2, 1, Sd); }   // both arms locked out, hands together
      else { R(5, -5, 2, 1, L); R(8, -3, 6, 1, aF); R(8, -2, 6, 1, aB); R(14, -4, 2, 2, S); R(-1, -1, 4, 1, Jd); }
    } else {
      var shf = pose === 'shuffle', run = pose === 'run', f4 = run ? Math.floor(t / 90) % 4 : 0, fr = run ? (f4 === 1 ? 1 : 0) : 0, sh2 = shf ? Math.floor(t / 110) % 2 : 0, kneel = pose === 'kneel', dy = kneel ? 3 : (pose === 'knees' || pose === 'plant' || pose === 'land') ? 2 : (shf || pose === 'ready' || pose === 'pass' || pose === 'lunge' || pose === 'load') ? 1 : 0;
      var HTO = look.height === 'tall' ? 2 : look.height === 'short' ? -1 : 0;   // longer or shorter legs, drawn in
      LN = SPR_LEAN[pose] || 0;
      // stubby legs, feet apart; running lifts one foot at a time. Attack poses set their own feet (offset, lift) for back and front foot
      var RF = [[-2, 0, 2, 0], [0, 1, 0, 0], [1, 0, -1, 0], [0, 0, 0, 1]][f4], SF4 = sh2 ? [1, 0, -1, 0] : [-2, 0, 2, 0];
      var LG = SPR_LEG[pose] || (run ? RF : shf ? SF4 : null), bxo = LG ? LG[0] : 0, lb = LG ? LG[1] : 0, fxo = LG ? LG[2] : 0, lf = LG ? LG[3] : 0;
      if (HTO > 0 && !kneel) { var lgTop = -3 + dy - HTO + 1, lgH = -2 - lgTop + 1; if (lgH > 0) { R(-3 + Math.round(bxo / 2), lgTop - lb, 2, lgH, LEG ? SOd : Sd); R(1 + Math.round(fxo / 2), lgTop - lf, 2, lgH, LEG ? SO : S); } }   // the extra leg a tall player shows between shorts and feet
      if (!dy) { R(-3 + Math.round(bxo / 2), -2 - lb, 2, 1, look.knee === 'knee pads' ? shade(KC, 0.85) : (LEG ? SOd : bare || look.feet === 'shoes' ? Sd : footB)); R(1 + Math.round(fxo / 2), -2 - lf, 2, 1, look.knee !== 'none' ? KC : (look.ankle === 'ankle brace' ? W2 : LEG ? SO : bare || look.feet === 'shoes' ? S : FC)); }
      if (kneel) { R(-6, -1, 5, 1, LEG ? SOd : Sd); R(-7, -1, 1, 1, footB); R(1, -1, 3, 1, LEG ? SO : S); R(1, -2, 1, 1, look.knee !== 'none' ? KC : LEG ? SO : S); }   // one knee down, pushing back up
      else { R(-4 + bxo, -1 - lb, 3, 1, footB); R(1 + fxo, -1 - lf, 3, 1, footF); }
      if (look.feet === 'shoes' && !kneel) { R(-2 + bxo, -1 - lb, 1, 1, shade(FC, 0.6)); R(3 + fxo, -1 - lf, 1, 1, FC === W2 ? '#CFC8B8' : W2); }
      // shorts and shirt
      var sB = -3 + dy - HTO; LB = sB - 1;
      var BODN = look.body || 'average', NAT = BODN !== 'average';   // every standing/airborne pose is drawn at the real build
      var tX = NAT && BODN === 'sturdy' ? -4 : -3, tW = NAT ? (BODN === 'sturdy' ? 8 : BODN === 'lean' ? 5 : 6) : 6, shX = NAT && BODN === 'athletic' ? -4 : tX, shW = NAT && BODN === 'athletic' ? 8 : tW;
      var aL = NAT && (BODN === 'sturdy' || BODN === 'athletic') ? -1 : 0, aR = NAT ? (BODN === 'sturdy' || BODN === 'athletic' ? 1 : BODN === 'lean' ? -1 : 0) : 0;
      if (look.slen === 'compression') { R(tX, sB - 1, tW, 2, shade(SO, 0.75)); }
      else if (look.slen === 'short') { R(tX, sB - 1, tW, 1, SO); R(tX, sB, tW, 1, S); R(tX, sB, 1, 1, Sd); }
      else if (look.slen === 'skort') { R(tX, sB - 1, tW, 1, SO); R(tX - 1, sB, tW + 2, 1, SO); R(tX, sB - 1, 1, 1, SOd); R(tX - 1, sB, 1, 1, SOd); }   // flared skirt over shorts
      else { R(tX, sB - 1, tW, 2, SO); R(tX, sB - 1, 1, 2, SOd); if (look.slen === 'board shorts' && !dy) R(tX, sB + 1, 2, 1, SO), R(tX + tW - 2, sB + 1, 2, 1, SO); }
      if (look.slen !== 'skort') b.clearRect(OX - 1, OY + sB, 2, 1);
      var sRows = look.slen === 'short' ? 1 : 2, SCc = lumOf(SO) > 0.6 ? L : W2, SP = look.spat;
      if (SP === 'side stripe') R(-1, sB - 1, 1, sRows, SCc);
      else if (SP === 'two-tone') R(0, sB - 1, tX + tW, sRows, mixC(SO, '#FFFFFF', 0.4));
      else if (SP === 'waistband') R(tX, sB - 1, tW, 1, SCc);
      else if (SP === 'trim') R(look.slen === 'skort' ? tX - 1 : tX, sB + sRows - 2, look.slen === 'skort' ? tW + 2 : tW, 1, SCc);
      else if (SP === 'print') { R(tX + 1, sB - 1, 1, 1, '#F2A1C0'); R(tX + 4, sB - 1, 1, 1, GLD); if (sRows > 1) { R(tX + 2, sB, 1, 1, GLD); R(tX + tW - 1, sB, 1, 1, '#F2A1C0'); } }
      R(tX, sB - 3, tW, 2, J); R(tX, sB - 3, 1, 2, Jd); R(shX, sB - 5, shW, 2, J); R(shX, sB - 5, 1, 2, Jd);   // chest/shoulders can be broader than the waist
      var TP = look.top;
      if (TP === 'crop top' || TP === 'sports bra') { R(tX, sB - 2, tW, 1, S); R(tX, sB - 2, 1, 1, Sd); }   // bare midriff
      if (SHL) { R(-1, sB - 4, 3, 1, Sd); R(0, sB - 2, 1, 1, Sd); }   // a hint of chest and belly button
      else {
      if (look.pattern === 'stripe') R(tX, sB - 3, tW, 1, Jc);
      else if (look.pattern === 'side panels') { R(tX, sB - 4, 1, 3, Jc); R(tX + tW - 1, sB - 4, 1, 3, Jc); }
      else if (look.pattern === 'chest band') R(shX, sB - 4, shW, 1, Jc);
      else if (look.pattern === 'yoke') R(shX, sB - 5, shW, 1, Jc);
      else if (look.pattern === 'sash') { R(-2, sB - 5, 1, 1, Jc); R(-1, sB - 4, 1, 1, Jc); R(0, sB - 3, 1, 1, Jc); if (TP !== 'crop top' && TP !== 'sports bra') R(1, sB - 2, 1, 1, Jc); }
      else if (look.pattern === 'hem') R(tX, TP === 'crop top' || TP === 'sports bra' ? sB - 3 : sB - 2, tW, 1, Jc);
      else if (look.pattern === 'dots') { R(-2, sB - 4, 1, 1, Jc); R(1, sB - 5, 1, 1, Jc); R(0, sB - 3, 1, 1, Jc); R(tX + tW - 2, sB - 4, 1, 1, Jc); }
      if (look.num !== 'none') R(0, sB - 4, 1, 2, Jc);
      }
      if (TP === 'sports bra') { R(shX, sB - 5, shW, 1, S); R(shX, sB - 5, 1, 1, Sd); R(shX + 1, sB - 5, 1, 1, J); R(shX + shW - 2, sB - 5, 1, 1, J); }   // straps over bare shoulders
      else if (TP === 'muscle tank') { R(shX, sB - 5, 1, 2, Sd); R(shX + shW - 1, sB - 5, 1, 2, S); }   // deep-cut arm holes
      else if (TP === 'hoodie') { R(tX, sB - 1, tW, 1, Jd); R(1, sB - 4, 1, 2, W2); R(tX + 1, sB - 3, tW - 3, 1, Jd); }   // hem over the waistband, drawstring, front pocket
      var EMB = SHL ? null : EMBLEMS[look.emblem]; if (EMB) EMB.px.forEach(function (q) { R(q[0], sB - 5 + q[1], 1, 1, q[2] || EMB.c); });   // a 3x3 patch on the chest
      if (look.top === 'tank') { R(shX, sB - 5, 1, 1, Sd); R(shX + shW - 1, sB - 5, 1, 1, S); }
      if (look.top === 'jersey') R(-1, sB - 5, 2, 1, Jc);
      if (look.top === 'hoodie') { R(-6, sB - 7, 2, 3, J); R(-6, sB - 7, 1, 3, Jd); }   // hood bunched behind the neck
      if (look.neck === 'chain') R(-1, sB - 5, 3, 1, GLD); else if (look.neck === 'puka shells') R(-1, sB - 5, 3, 1, W2);
      // big round head
      var top = sB - 14; LT = top + 9;
      R(-3, top, 6, 1, S); R(-4, top + 1, 8, 1, S); R(-5, top + 2, 10, 5, S); R(-4, top + 7, 8, 1, S); R(-3, top + 8, 6, 1, Sd); R(-5, top + 5, 1, 2, Sd);
      var cap = function () { R(-3, top - 1, 6, 1, H); R(-4, top, 8, 1, H); R(-5, top + 1, 10, 2, H); R(-5, top + 3, 3, 2, H); R(0, top + 3, 2, 1, H); R(3, top + 3, 1, 1, H); R(-2, top, 2, 1, Hl); };
      if (WRAP) {}
      else if (!hatTop) {
        if (hs === 'buzz') { var BZ = mixC(H, S, 0.3); R(-4, top, 8, 1, BZ); R(-5, top + 1, 10, 1, BZ); R(-5, top + 2, 2, 2, BZ); }
        else if (hs === 'curly') { R(-6, top - 2, 12, 4, H); R(-6, top + 2, 3, 3, H); R(-4, top - 3, 3, 1, H); R(1, top - 3, 3, 1, H); R(0, top + 2, 4, 1, H); R(-4, top - 1, 1, 1, Hd); R(-1, top, 1, 1, Hd); R(2, top - 1, 1, 1, Hd); R(-2, top - 2, 1, 1, Hl); }
        else if (hs === 'afro') { R(-6, top - 5, 12, 1, H); R(-7, top - 4, 14, 6, H); R(-7, top + 2, 3, 4, H); R(4, top + 2, 2, 2, H); R(-5, top - 2, 1, 1, Hd); R(-1, top - 3, 1, 1, Hd); R(3, top - 1, 1, 1, Hd); R(-3, top - 4, 2, 1, Hl); }
        else if (hs === 'mohawk') { R(-5, top + 1, 10, 2, mixC(S, H, 0.35)); R(-2, top - 3, 4, 4, H); R(-2, top - 3, 1, 4, Hd); }
        else if (hs === 'spiky') { cap(); R(-4, top - 2, 1, 2, H); R(-2, top - 3, 1, 3, H); R(0, top - 3, 1, 3, H); R(2, top - 2, 1, 2, H); }
        else if (hs === 'bald') R(-1, top + 1, 2, 1, mixC(S, '#FFFFFF', 0.35));
        else if (hs === 'cornrows') { R(-3, top - 1, 6, 1, H); R(-4, top, 8, 1, H); R(-5, top + 1, 10, 2, H); R(-5, top + 3, 2, 2, H); R(-4, top, 7, 1, Hd); R(-5, top + 2, 9, 1, Hd); }   // tight rows front to back
        else if (hs === 'fade') { var FD = mixC(H, S, 0.5); R(-3, top - 1, 6, 1, H); R(-4, top, 8, 1, H); R(-5, top + 1, 10, 1, H); R(-5, top + 2, 3, 2, FD); R(-2, top - 1, 2, 1, Hl); }
        else if (hs === 'pixie') { R(-3, top - 1, 6, 1, H); R(-4, top, 8, 1, H); R(-5, top + 1, 10, 1, H); R(-5, top + 2, 2, 1, H); R(1, top + 2, 4, 1, H); R(3, top + 3, 1, 1, Hd); R(-2, top, 2, 1, Hl); }   // cropped, bangs swept forward
        else if (hs === 'locs') { cap(); R(-3, top, 1, 1, Hd); R(1, top - 1, 1, 1, Hd); R(4, top + 2, 1, 2, H); }
        else cap();
        if (hs === 'bun') { R(-4, top - 4, 4, 3, H); R(-3, top - 4, 2, 1, Hl); }
        else if (hs === 'top knot') { R(-1, top - 4, 3, 3, H); R(0, top - 4, 1, 1, Hl); R(-1, top - 1, 3, 1, Hd); }
        else if (hs === 'space buns') { R(-5, top - 3, 3, 3, H); R(1, top - 3, 3, 3, H); R(-4, top - 3, 1, 1, Hl); R(2, top - 3, 1, 1, Hl); }
      } else if (hs !== 'bald' && hs !== 'buzz') R(-5, top + 2, 3, 2, hs === 'fade' ? mixC(H, S, 0.5) : H);
      if (WRAP) {}
      else if (hs === 'long') R(-6, top + 2, 2, 9, H);
      else if (hs === 'ponytail') { R(-7, top + 2, 2, 2, H); R(-8, top + 4, 2, 4, H); R(-6, top + 2, 1, 1, HC); }
      else if (hs === 'braids') { R(-6, top + 3, 1, 8, H); R(-6, top + 5, 1, 1, Hd); R(-6, top + 8, 1, 1, Hd); R(-6, top + 10, 1, 1, HC); }
      else if (hs === 'bob') { R(-6, top + 1, 2, 7, H); R(5, top + 3, 1, 4, H); }
      else if (hs === 'pigtails') { R(-8, top + 2, 3, 3, H); R(-8, top + 5, 2, 2, H); R(5, top + 2, 2, 3, H); R(-6, top + 2, 1, 1, HC); R(5, top + 2, 1, 1, HC); }
      else if (hs === 'mullet') R(-6, top + 3, 2, 6, H);
      else if (hs === 'high ponytail') { R(-5, top - 1, 2, 1, HC); R(-7, top - 2, 3, 2, H); R(-8, top, 2, 4, H); R(-8, top + 4, 1, 2, Hd); }   // tied high at the crown
      else if (hs === 'locs') { R(-7, top + 2, 1, 8, H); R(-6, top + 1, 1, 10, Hd); R(-5, top + 3, 1, 7, H); R(-7, top + 9, 1, 1, Hd); }
      else if (hs === 'wavy') { R(-6, top + 2, 2, 3, H); R(-7, top + 5, 2, 3, H); R(-6, top + 8, 2, 2, H); R(-6, top + 4, 1, 1, Hd); R(-7, top + 7, 1, 1, Hd); }
      else if (hs === 'cornrows') { R(-6, top + 3, 1, 4, H); R(-6, top + 5, 1, 1, Hd); }
      else if (hs === 'afro' && hatTop) { R(-7, top + 2, 3, 4, H); R(4, top + 2, 2, 2, H); }
      // headwear
      if (look.head === 'headband') R(-5, top + 2, 10, 1, HC);
      else if (look.head === 'sweatband') { R(-5, top + 1, 10, 2, HC); R(-3, top + 1, 1, 2, HCl); R(1, top + 1, 1, 2, HCl); }
      else if (look.head === 'visor') { R(-5, top + 2, 10, 1, HC); R(5, top + 2, 2, 1, HCd); }
      else if (look.head === 'cap') { R(-4, top - 2, 8, 1, HC); R(-5, top - 1, 10, 3, HC); R(-5, top - 1, 2, 3, HCd); R(5, top + 1, 3, 1, HCd); }
      else if (look.head === 'backwards cap') { R(-4, top - 2, 8, 1, HC); R(-5, top - 1, 10, 3, HC); R(-5, top - 1, 2, 3, HCd); R(-8, top + 1, 3, 1, HCd); }
      else if (look.head === 'trucker cap') { var MS = '#EDE7D8'; R(-4, top - 2, 8, 1, HC); R(-5, top - 1, 10, 3, HC); R(-5, top - 1, 5, 3, MS); R(-4, top - 2, 4, 1, MS); R(-4, top, 1, 1, '#CFC8B8'); R(-2, top + 1, 1, 1, '#CFC8B8'); R(5, top + 1, 3, 1, HCd); }   // foam front, mesh back
      else if (look.head === 'flat brim') { R(-4, top - 3, 8, 1, HC); R(-5, top - 2, 10, 4, HC); R(-5, top - 2, 2, 4, HCd); R(5, top + 1, 4, 1, HCd); R(6, top + 1, 1, 1, GLD); }   // tall crown, dead-flat brim, sticker still on
      else if (look.head === 'sun hat') { R(-4, top - 3, 8, 1, HC); R(-5, top - 2, 10, 3, HC); R(-5, top, 10, 1, HCd); R(-9, top + 1, 18, 1, HC); R(-10, top + 2, 2, 1, HCd); R(8, top + 2, 2, 1, HCd); }   // wide floppy brim
      else if (look.head === 'flower') { R(-5, top + 3, 3, 2, HC); R(-4, top + 2, 1, 1, HC); R(-4, top + 5, 1, 1, HC); R(-4, top + 3, 1, 1, GLD); }   // hibiscus tucked behind the ear
      else if (WRAP) { R(-3, top - 1, 6, 1, HC); R(-4, top, 8, 1, HC); R(-5, top + 1, 10, 2, HC); R(-6, top + 2, 3, 7, HC); R(-5, top + 3, 2, 5, HC); R(-6, top + 2, 1, 7, HCd); R(-3, top + 8, 6, 1, HCd); R(-4, top + 7, 1, 1, HC); R(-2, top, 2, 1, HCl); }   // sport hijab: hair and neck covered, face open
      else if (look.head === 'bucket hat') { R(-4, top - 3, 8, 1, HC); R(-5, top - 2, 10, 4, HC); R(-5, top - 2, 2, 4, HCd); R(-7, top + 2, 14, 1, HCd); }
      else if (look.head === 'beanie') { R(-4, top - 2, 8, 1, HC); R(-5, top - 1, 10, 3, HC); R(-5, top + 2, 10, 1, HCd); R(-1, top - 4, 2, 2, HCl); }
      else if (look.head === 'bandana') { R(-5, top - 1, 10, 3, HC); R(-5, top - 1, 2, 3, HCd); R(-7, top + 1, 2, 1, HC); R(-8, top + 2, 1, 2, HCd); R(1, top, 1, 1, W2); }
      // face: dot eyes, rosy cheeks
      if (look.face === 'freckles') { var FK = shade(S, 0.7); R(-1, top + 6, 1, 1, FK); R(1, top + 6, 1, 1, FK); R(4, top + 6, 1, 1, FK); }
      else if (look.face === 'eye black') { R(0, top + 6, 1, 1, L); R(3, top + 6, 1, 1, L); }
      else if (look.face === 'zinc nose') { R(2, top + 5, 3, 1, '#F4F1EA'); R(3, top + 6, 2, 1, '#F4F1EA'); }
      else { R(-1, top + 6, 1, 1, BL); R(4, top + 6, 1, 1, BL); }
      if (look.face === 'stubble') R(-3, top + 7, 7, 1, mixC(S, H, 0.45));
      else if (look.face === 'mustache') R(1, top + 6, 3, 1, H);
      else if (look.face === 'beard') { R(-4, top + 5, 1, 3, H); R(-3, top + 7, 7, 2, H); }
      else if (look.face === 'goatee') R(1, top + 7, 2, 2, H);
      if (WRAP) {}
      else if (look.ears === 'studs') R(-3, top + 6, 1, 1, GLD); else if (look.ears === 'hoops') R(-3, top + 6, 1, 2, GLD);
      if (look.glasses === 'sunglasses') { R(-1, top + 4, 6, 1, L); R(0, top + 4, 1, 2, L); R(3, top + 4, 1, 2, L); if (LZ) { R(0, top + 4, 1, 1, LZ); R(3, top + 4, 1, 1, LZ); } }
      else if (look.glasses === 'sport shades') { R(-2, top + 4, 8, 2, L); R(-1, top + 4, 6, 1, LZ || '#3A3A48'); }
      else if (look.glasses === 'round shades') { R(-1, top + 4, 2, 2, L); R(2, top + 4, 2, 2, L); if (LZ) { R(0, top + 4, 1, 1, LZ); R(3, top + 4, 1, 1, LZ); } }
      else { R(0, top + 4, 1, 2, L); R(3, top + 4, 1, 2, L); if (EC) { R(0, top + 5, 1, 1, EC); R(3, top + 5, 1, 1, EC); } }
      // little arms (moved out to the shoulders on broad builds, in on lean ones)
      var R0 = R, aT = aR < 0 ? 3 : 2; if (aL || aR) R = function (x, y, w, h, c) { R0(x <= -4 ? x + aL : x >= aT ? x + aR : x, y, w, h, c); };
      var SLC = look.gearc === 'match headwear' ? '#1E1B22' : GC, SF = look.sleeve !== 'none' ? SLC : null, SBk = look.sleeve === 'both arms' ? SLC : null;
      var WF = look.wrist === 'wristbands' || look.wrist === 'right only' ? GC : look.wrist === 'watch' ? GLD : null, WBk = look.wrist === 'wristbands' || look.wrist === 'left only' ? GC : null;
      var cuff = !longArm && ['tank', 'muscle tank', 'sports bra', 'shirtless'].indexOf(look.top) < 0, armL = sB - 5 - top;
      if (pose === 'ready') { R(-4, sB - 4, 1, 2, SBk || aB); R(3, sB - 3, 2, 1, SF || aF); R(5, sB - 2, 2, 1, S); if (WF) R(4, sB - 3, 1, 1, WF); }
      else if (pose === 'pass') { R(1, sB - 4, 2, 1, SBk || aB); R(3, sB - 3, 2, 1, SBk || aB); R(1, sB - 5, 2, 1, SF || aF); R(3, sB - 4, 2, 1, SF || aF); R(5, sB - 3, 2, 1, SF || aF); R(7, sB - 3, 1, 2, S); R(5, sB - 2, 2, 1, Sd); if (WF) R(4, sB - 4, 1, 1, WF); }   // straight arms locked into one platform, angled down at the ball
      else if (pose === 'passx') { R(1, sB - 4, 3, 1, SBk || aB); R(1, sB - 5, 3, 1, SF || aF); R(4, sB - 5, 3, 1, SF || aF); R(7, sB - 5, 1, 1, S); R(7, sB - 4, 1, 1, Sd); if (WF) R(4, sB - 5, 1, 1, WF); }   // platform lifts toward the target, legs push up
      else if (pose === 'lunge') { R(-4, sB - 4, 1, 2, SBk || aB); R(3, sB - 4, 3, 1, SF || aF); R(6, sB - 4, 2, 1, S); R(4, sB - 2, 2, 1, aB); R(6, sB - 2, 1, 1, Sd); }   // pushing off, both arms reaching
      else if (pose === 'kneel') { R(-4, sB - 4, 1, 2, SBk || aB); R(3, sB - 4, 1, 3, SF || aF); R(3, sB - 1, 2, 1, S); }   // hand planted in the sand
      else if (pose === 'astepA') { R(3, sB - 5, 1, 2, SF || aF); R(4, sB - 3, 1, 1, aF); R(5, sB - 3, 1, 1, S); R(-4, sB - 5, 1, 1, SBk || aB); R(-5, sB - 4, 1, 1, aB); R(-6, sB - 3, 1, 1, Sd); }   // approach: arms pumping opposite the legs
      else if (pose === 'astepB') { R(-4, sB - 5, 1, 2, SBk || aB); R(-3, sB - 3, 1, 1, aB); R(-2, sB - 3, 1, 1, Sd); R(3, sB - 5, 1, 2, SF || aF); R(3, sB - 3, 1, 1, aF); R(2, sB - 2, 1, 1, S); }
      else if (pose === 'plant') { R(-4, sB - 5, 1, 3, SBk || aB); R(-3, sB - 2, 1, 1, Sd); R(3, sB - 5, 1, 3, SF || aF); R(4, sB - 2, 1, 1, S); }   // closing step: both arms whip down past the hips on the way up
      else if (pose === 'whip') { R(-3, top - 5, 1, 7, SF || aF); R(-3, top - 7, 2, 2, S); if (WF) R(-3, top - 3, 1, 1, WF); R(3, sB - 5, 1, 2, SBk || aB); R(4, sB - 3, 1, 1, Sd); }   // elbow leads through, off arm yanks down
      else if (pose === 'swing1b') { R(3, sB - 5, 1, 1, SF || aF); R(4, sB - 5, 1, 1, aF); R(5, sB - 4, 1, 1, aF); R(6, sB - 3, 1, 1, aF); R(7, sB - 2, 1, 1, S); if (WF) R(5, sB - 4, 1, 1, WF); R(-4, sB - 5, 1, 2, SBk || aB); R(-5, sB - 3, 1, 1, Sd); }   // arm keeps going, down through the ball
      else if (pose === 'land') { R(3, sB - 5, 1, 1, SF || aF); R(4, sB - 4, 1, 1, aF); R(5, sB - 4, 1, 1, S); R(-4, sB - 5, 1, 1, SBk || aB); R(-5, sB - 4, 1, 1, aB); R(-6, sB - 4, 1, 1, Sd); }   // two-foot landing, arms out for balance
      else if (pose === 'load') { R(-5, sB - 6, 2, 1, SBk || aB); R(-7, sB - 7, 2, 1, aB); R(-8, sB - 7, 1, 1, Sd); R(-4, sB - 5, 1, 1, SF || aF); R(-6, sB - 4, 2, 1, aF); R(-7, sB - 4, 1, 1, S); }   // penultimate step: both arms flung back and up, chest down over the knee
      else if (pose === 'rise') { R(-4, top - 3, 1, 12, SBk || aB); R(-4, top - 4, 1, 1, Sd); R(3, top - 4, 1, 13, SF || aF); R(3, top - 5, 1, 1, S); if (WF) R(3, top - 1, 1, 1, WF); }   // both arms drive up together
      else if (pose === 'cock') { R(4, top + 7, 1, 2, SBk || aB); R(5, top + 4, 1, 3, SBk || aB); R(6, top + 1, 1, 3, SBk || aB); R(6, top, 1, 1, Sd); R(-6, top + 1, 1, 8, SF || aF); R(-5, top - 1, 2, 2, S); if (WF) R(-6, top + 2, 1, 1, WF); }   // bow and arrow: off hand points at the ball, hitting elbow high behind the head
      else if (pose === 'bow') { R(5, top + 6, 1, 3, SBk || aB); R(6, top + 3, 1, 3, SBk || aB); R(7, top, 1, 3, SBk || aB); R(7, top - 1, 1, 1, Sd); R(-7, top, 1, 9, SF || aF); R(-6, top - 2, 2, 2, S); if (WF) R(-7, top + 2, 1, 1, WF); }   // big wind-up: chest open, elbow way back
      else if (pose === 'poke') { R(-4, sB - 5, 1, 3, SBk || aB); R(3, top + 7, 1, 2, SF || aF); R(4, top + 5, 1, 2, aF); R(5, top + 3, 1, 2, aF); R(6, top + 1, 1, 2, aF); R(6, top - 1, 2, 2, S); R(7, top - 1, 1, 1, Sd); if (WF) R(4, top + 5, 1, 1, WF); }   // stiff arm jabbing forward, knuckles first
      else if (pose === 'rollh') { R(-4, sB - 5, 1, 3, SBk || aB); R(2, top - 3, 1, 12, SF || aF); R(3, top - 4, 2, 1, aF); R(4, top - 3, 2, 2, S); if (WF) R(2, top - 1, 1, 1, WF); }   // high hand, wrist rolling over the top of the ball
      else if (pose === 'cutp') { R(-4, sB - 5, 1, 3, SBk || aB); R(2, top + 1, 1, 8, SF || aF); R(1, top - 1, 1, 2, aF); R(-1, top - 2, 2, 2, S); if (WF) R(2, top + 2, 1, 1, WF); }   // arm brushing across the face: a sharp cut
      else if (pose === 'flex') { R(-5, top + 3, 1, 5, SBk || aB); R(-6, top + 1, 1, 2, SBk || aB); R(-7, top - 1, 2, 2, Sd); R(4, top + 3, 1, 5, SF || aF); R(5, top + 1, 1, 2, SF || aF); R(5, top - 1, 2, 2, S); }   // both fists up: that was a roof
      else if (pose === 'contact') { R(-4, sB - 5, 1, 3, SBk || aB); R(-4, sB - 2, 1, 1, Sd); R(4, top + 7, 1, 2, SF || aF); R(5, top - 4, 1, 11, SF || aF); R(5, top - 6, 2, 2, S); if (WF) R(5, top - 3, 1, 1, WF); }   // full reach, hand high and a touch in front of the head
      else if (pose === 'swing1') { R(-5, sB - 5, 1, 2, SBk || aB); R(4, top + 8, 1, 1, SF || aF); R(5, top + 6, 1, 2, aF); R(6, top + 4, 1, 2, aF); R(7, top + 3, 1, 1, aF); R(8, top + 2, 1, 1, S); if (WF) R(6, top + 5, 1, 1, WF); }   // wrist snaps over: arm whips forward past the face
      else if (pose === 'swing2') { R(-5, sB - 5, 1, 2, SBk || aB); R(-5, sB - 3, 1, 1, Sd); R(3, sB - 5, 1, 2, SF || aF); R(4, sB - 3, 1, 2, aF); R(3, sB - 1, 2, 1, S); if (WF) R(4, sB - 3, 1, 1, WF); }   // follow through across the hip
      else if (pose === 'swing') { R(-5, sB - 5, 1, 2, SBk || aB); R(-6, sB - 3, 1, 1, Sd); R(3, top + 2, 1, 2, SF || aF); R(4, top + 4, 1, 2, aF); R(5, top + 6, 1, 1, S); R(5, top + 7, 1, 1, S); if (WF) R(4, top + 4, 1, 1, WF); }   // follow-through: hitting arm snaps forward and down
      else if (pose === 'set') { R(4, top + 7, 1, 2, SF || aF); R(5, top + 4, 1, 3, SF || aF); R(6, top + 2, 1, 2, SF || aF); R(5, top, 1, 2, SF || aF); R(2, top - 2, 4, 1, S); R(3, top - 1, 3, 1, Sd); if (WF) R(6, top + 2, 1, 1, WF); }   // hands cupped above the forehead, elbows out
      else if (pose === 'setx') { R(4, top + 7, 1, 2, SF || aF); R(5, top - 3, 1, 10, SF || aF); R(4, top - 5, 2, 2, S); R(3, top - 4, 1, 1, Sd); if (WF) R(5, top, 1, 1, WF); }   // release: arms push straight up through the ball
      else if (pose === 'block') { R(-4, top - 6, 2, 6, SBk || aB); R(-4, top - 6, 2, 1, Sd); R(2, top - 6, 2, 6, SF || aF); R(2, top - 6, 2, 1, S); if (WF) R(2, top - 5, 2, 1, WF); }
      else if (pose === 'jump') { R(-6, top - 4, 1, armL + 4, SF || aB); R(-6, top - 5, 2, 1, S); R(3, sB - 5, 1, 2, aF); R(4, sB - 6, 1, 1, S); }
      else if (pose === 'point') { R(-4, sB - 5, 1, 3, SBk || aB); R(-4, sB - 2, 1, 1, Sd); R(3, sB - 5, 4, 1, SF || aF); R(7, sB - 5, 1, 1, S); }   // arm straight out
      else if (pose === 'knees') { R(-4, sB - 4, 1, 3, SBk || aB); R(-4, sB - 1, 1, 1, Sd); R(3, sB - 4, 1, 3, SF || aF); R(3, sB - 1, 2, 1, S); }   // hands on knees, catching a breath
      else if (pose === 'five') { R(-4, sB - 5, 1, 3, SBk || aB); R(-4, sB - 2, 1, 1, Sd); R(3, top - 3, 1, armL + 3, SF || aF); R(3, top - 5, 2, 2, S); if (WF) R(3, top, 1, 1, WF); }   // hand up for the high five
      else if (pose === 'brush') { var bf = Math.floor(t / 150) % 2; R(-4, sB - 5, 1, 2, SBk || aB); R(-3, sB - 3 + bf, 5, 1, SF || aF); R(2, sB - 2 + bf, 2, 1, S); }   // brushing the sand off after a dive
      else if (pose === 'hips') { R(-5, sB - 5, 1, 2, SBk || aB); R(-4, sB - 3, 1, 1, Sd); R(4, sB - 5, 1, 2, SF || aF); R(3, sB - 3, 1, 1, S); }
      else if (pose === 'hold') { R(-4, sB - 5, 1, 2, aB); R(-3, sB - 3, 3, 1, aB); R(3, sB - 5, 1, 2, aF); R(0, sB - 3, 3, 1, aF); }
      else if (pose === 'serve') { R(-5, top + 2, 1, armL - 2, SF || aB); R(-5, top + 1, 1, 1, S); R(3, top - 2, 1, armL + 3, aF); R(3, top - 3, 1, 1, S); }
      else if (shf) { R(-4, sB - 4, 1, 2, SBk || aB); R(-4, sB - 2, 1, 1, Sd); R(3, sB - 4, 2, 1, SF || aF); R(5, sB - 3, 1, 1, S); if (WF) R(4, sB - 4, 1, 1, WF); }   // shuffling: low, hands out front
      else if (run && (f4 === 0 || f4 === 2)) { var fw2 = f4 === 0; R(-4, sB - 5, 1, 2, SBk || aB); R(fw2 ? -5 : -3, sB - 3, 1, 1, Sd); R(3, sB - 5, 1, 2, SF || aF); R(fw2 ? 4 : 2, sB - 3 - (fw2 ? 1 : 0), 1, 1, S); if (cuff) { R(-4, sB - 5, 1, 1, Jd); R(3, sB - 5, 1, 1, J); } }   // arms pump: one hand forward and up, the other back
      else {
        var sw = run ? (fr ? 1 : -1) : 0;
        R(-4, sB - 5 + (sw > 0 ? 1 : 0), 1, 3, SBk || aB); R(-4, sB - 2 + (sw > 0 ? 1 : 0), 1, 1, Sd);
        R(3, sB - 5 + (sw < 0 ? 1 : 0), 1, 3, SF || aF); R(3, sB - 2 + (sw < 0 ? 1 : 0), 1, 1, S);
        if (cuff) { R(-4, sB - 5, 1, 1, Jd); R(3, sB - 5, 1, 1, J); }
        if (WBk) R(-4, sB - 3 + (sw > 0 ? 1 : 0), 1, 1, WBk); if (WF) R(3, sB - 3 + (sw < 0 ? 1 : 0), 1, 1, WF);
      }
      R = R0;
      if (isEli) { var mk = top - 9 - ((!hatTop && ['afro', 'bun', 'top knot', 'space buns'].indexOf(hs) >= 0 || ['beanie', 'bucket hat', 'sun hat', 'flat brim'].indexOf(look.head) >= 0) ? 3 : 0); R(-1, mk, 3, 1, tok('--sand')); R(0, mk + 1, 1, 1, tok('--sand')); }
    }
    // chunky outline, then place at world-pixel size (mirrored when facing left)
    o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, 36, 40);
    var edge = outline ? 2 : 1;
    o.drawImage(TSB.a, -edge, 0); o.drawImage(TSB.a, edge, 0); o.drawImage(TSB.a, 0, -edge); o.drawImage(TSB.a, 0, edge);
    o.globalCompositeOperation = 'source-in'; o.fillStyle = pal(outline || L); o.fillRect(0, 0, 36, 40);
    o.globalCompositeOperation = 'source-over'; o.drawImage(TSB.a, 0, 0);
    var m = g.getTransform();
    g.save(); g.setTransform(m.a * (f > 0 ? 1 : -1), 0, 0, m.d, m.a * X + m.e, m.d * Y + m.f); g.imageSmoothingEnabled = false;
    g.drawImage(TSB.b, -OX, -OY); g.restore();
  }
  /* ---------- mannequin placeholder characters ----------
     Placeholder art until the final human-made art arrives: Lily's approved gray mannequin body with ChatGPT's ponytail, tank and
     shorts layers, stacked into one sheet by art/mannequin/build-game-sheet.py. The four characters are that one sheet recolored
     (skin, hair, top, shorts): same body and ponytail for all four. The classic sprites stay as the "classic" Characters setting and
     as the fallback while the sheet loads. Nothing here draws a body. */
  // MQP maps each game pose to [ms per frame, "col,row ..."] cells of the sheet (frame names: art/mannequin/master-atlas.json).
  // brush and hold were retired from the atlas (Eli, 2026-12-04), so they borrow hands-on-knees and hands-on-hips.
  var MQP = { idle: [300, '0,0 1,5 2,5 3,5'], ready: [220, '1,0 2,0'], run: [60, '6,3 7,3 0,4 1,4 2,4 3,4'], shuffle: [110, '5,4 6,4 7,4 0,5'], pass: [0, '3,0'], passx: [0, '4,0'], set: [0, '5,0'], setx: [0, '6,0'], block: [0, '2,3'], jump: [0, '3,3'], astepA: [0, '1,1'], astepB: [0, '2,1'], load: [0, '3,1'], plant: [0, '4,1'], rise: [0, '5,1'], cock: [0, '6,1'], bow: [0, '7,1'], whip: [0, '0,2'], contact: [0, '1,2'], swing1: [0, '2,2'], swing1b: [0, '3,2'], swing2: [0, '4,2'], swing: [0, '3,2'], poke: [0, '7,2'], rollh: [0, '0,3'], cutp: [0, '1,3'], lunge: [0, '7,0'], diveF: [0, '4,4'], dive: [0, '0,7'], kneel: [0, '5,3'], flex: [0, '6,5'], five: [0, '7,5'], knees: [0, '0,6'], hips: [0, '3,6'], point: [0, '5,6'], serve: [0, '4,3'], land: [0, '6,2'], celebrate: [0, '3,3'], brush: [0, '0,6'], hold: [0, '3,6'] };
  // the sheet's key colors, in role order: skin (light, mid, dark), hair (4 shades, light to dark), scrunchie, top (light, mid, dark, stripe), shorts (light, dark, stripe).
  // The body outline (#1b2340) keeps its shape; mqSheet snaps its color to the palette like every other pixel.
  var MQK = ['#ffc18d', '#e59a69', '#ac6949', '#ac6948', '#814a36', '#57332d', '#38232b', '#d8463a', '#f46a55', '#d8463b', '#8e3039', '#f7f3e8', '#46516e', '#303957', '#f7f3e9'];
  // the four characters, by court slot: 0 Lily, 1 her partner (the same team's colors, swapped), 2 and 3 the opponents (their own team colors).
  // Every color is from the art palette (PAL, src/12a); docs/art-style.md lists them by role.
  var MQC = [
    { name: 'Lily', c: ['#e8b796', '#e4a672', '#c28569', '#b86f50', '#733e39', '#3e2731', '#181425', '#e43b44', '#f6757a', '#e43b44', '#a22633', '#ffffff', '#5a6988', '#3a4466', '#ffffff'] },
    { name: 'Partner', c: ['#b86f50', '#733e39', '#3e2731', '#3a4466', '#262b44', '#181425', '#181425', '#f6757a', '#8b9bb4', '#5a6988', '#3a4466', '#ffffff', '#e43b44', '#a22633', '#ffffff'] },
    { name: 'Opponent 1', c: ['#ead4aa', '#e8b796', '#c28569', '#fee761', '#feae34', '#b86f50', '#733e39', '#3e8948', '#63c74d', '#3e8948', '#265c42', '#ffffff', '#ffffff', '#c0cbdc', '#3e8948'] },
    { name: 'Opponent 2', c: ['#e4a672', '#c28569', '#b86f50', '#d77643', '#be4a2f', '#733e39', '#3e2731', '#feae34', '#ffffff', '#c0cbdc', '#8b9bb4', '#3e8948', '#3e8948', '#265c42', '#ffffff'] }
  ];
  var MQ_H = 24;   // height in world pixels the 32-pixel-tall idle frame is drawn at (the classic sprites stand about 24 tall)
  var MQS = { img: null, ok: false, sheets: {}, wait: [], src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABgAAAASACAYAAAA5wYaaAAEAAElEQVR42uz9X2hc1934+39GderKqX5PSJAUNDIOzMBENinyCYgqfsIzYDOt/cOUoATr4kd50IXBhW8EdkEHzkUInF4I6oBaqMEXPg/nyiYW5SCwm8EGlSZVEBSbFEUWaEDCkogkavzFjVU//h7v38Xos7Vmae/RSJ4/a43eLzCxJdlZe++1P7P3Z631WSIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUB/JVDZIprIBZwIAAAAAAADN6gCnAMB+k0xlg6VrZ0VEpHtIwkGA5cJkgrMDAAAAAACAZsEAAIB9a2VuXkREzMEABgEAAAAAAADQLGo+ABBVYoMEG/aDuPIy9P/GXwNN+PeNzoZf08EAAAAAAAAAoFnUbABAE2/TIz3bvtc3Wiy5QSIUzUj7/liuVfqPv1Xyval7CzKczzLLvE7XIDr+FJP+9uz/vtFZYhIAAAAAAACaSk0GAJKpbKDJz65Metv3p0f8SoSyigF76fsisq3/D2TS0n98XvpG/Sk149tKhnLxp3toIvLvMPsfAAAAAAAAzajqAwCafBsYPBX7M12ZtAxk0iJyx+lBgHIzuVnFgLi+HzfwZfb/6RFxfhDA7v99o7NGrfwJSabcu3criT9R5X8AAAAAAACAZlSTFQDlkm/2zw3nJ5w8Mc20ioEVDPWzU/JfFX9m1skkelT/7x6aCBPnOlt+LNcqw/mscwNhcfHHPIa4lQAAAAAAAABAM6naAIAmmTXBVqnpkR7nZkJXMpPbh1UMrGCo77meHumpKPmvlq6dlfHr7vWfnZL/5kqAYv/fcKav7yb+LBcmE8lUNtBj4l4AAAAAAABAsznAKYhW6UxuV1cxNPsKBhEGL+rR/82Z8sXBio2SJLvLq3hM5iDG+PU7Jd8j+Q8AAAAAAIBmVfcBADsR58LsYdNeZnK7toqh2VYw6Dm2+baKQRPPA4Onwpn0Lp5z7f9R92rUDHsXV/GUo8cxfr01GM5vCJsxAwAAAAAAoFm1VOsf0iSUXVtb64VH0eS/7wmsqXsLzrVpNysYXKTJzumRHtGEtP1reqRHxnKtsYnRRvSDcv19p3vHJZUm/6OuWSNUGn/MP7s2+FjuvOqgnt4P+sul/g8AAAAAAAD3tFTzH4tKZEYloc1NRH3UPTQRHkP30IRTicS9rmBwKYloJjs12R+lK5OWgcFTTiRBlwuTieH8RtnBIHMfht1cn3oza/xHJf/tskC6kmHp2lknBgHsPmIOZpjXx4f4Y94LOqhn/hoYPOXc/QsAAAAAAAB3tNTiH7Vn4ZqWrp0Nk5/2xrQuWC5MJvpGZ3c9k9vnVQwurmAQqTxJ7toqhri+owlb82dc7Dfmhr87zfx3cRZ9ufhjHo+L8cdkl/IqNxDGIAAAAAAAAACiVH0AwCzFYW+2adKZw64mzsslxcdyrWEyLqo2vet8WMGw26S+CwlQXQXQNzor49fvhOfYHhBwte8nU9nATP6bKwFsrq7iaZb4oyot5dWVSVMOCAAAAAAAANvUZBNgTaoN57OBSHQSzuXNN4uJ3GLboxLR5izuqXsLTh1HcQWDBNMjuyszw0ai1e/7Y7IgogNJ9xZKBlrs862J20Zdh6jkf1xy3xwU6D/+lkh+dsf9ARp1DYbzEzKWay0ZDNCyRi73+b2U8irGJXc39QYAAAAAAED9Haj1/8AueTK1mQh1PUGlgwCaQIzi8iaiU/cWZCAmeWivYNAa7j4x67qXK/nSSPbg0cBg8b/FBPTWTO3S/nU6cOX+GM5vyHB+QuIS0eb+ADpo4PJ1MPvMcH5CAAAAAAAAXlYylQ3mftYuP/7D50zGg5MStez8cbOCu4cmnB8AsOtvmwMYIuLFDOKxXGvZUjq6guHDK7edK0Wz0+znqAEAV65HJefevAbmcWoivRHHYt+zUSV07EEvM/nv0v1QLv74EIPs+BNFr485wKFYAQAAAACg3u8wcz9rl6X5FXk7/1VCROSz3v7g8pODvJ+g6fv+3dTz8M/a/1Hfa3Cp7Zmcf69bluZXSr7H9Sg6UIuTvlPyszjrXJwtUxGVgNZBAE2AsoKhtsqtYIjuT7PO9B2R0pUvZjkdO6FrJ3eLf55tWJ/pHpIwcR59D98p2UjX1eR/ub05fBiA1Pt3TMrfB8P5jXBlifl3+WgDAAAA0CgPcieC7nTXZiLumVxOuV2m1EweMoMbe3Vr7YVcfnLQu3bHJc9vrb2Qi/enEr60/0xHC8n/MmpSAshMHI5fv1PxRpaudJy42efFjTYXnE6cm8fh6woGe/AiKhFtzu4ut2Fzo3Vl0rJ0LR2Wy5H8rNgJfr1OItLwgQx7EMCmNf+ZbV4/9ioR81qMyUJJP/IhNgEAAABofpqIO9PRIpefuNtOM3koUhy8EBHRAYyThVd450XZ/qOz/y/85Y9yZmBAbrX5s/LF7v+mMx0tcpFL3DQOVLvjmLPNo0qIiIiztcKjkv++DWDEHYdvKxgqoSWMXBnM0Nn/5UrPRLVzOJ8NigMD/lwXl9u5142wXTwO7RtjuYVtA2FdmXS4OkDvbR5MAQAAADTq/SXzRTa41PYiTCYeGR+XxYEB59t9UUQuikiysNX+H4z+XsTxtpu5CFYwNOa8m6V/fGfPnveRDzGnUao6AGDO1jaTzdPHt35GZ6K7VgYoLvlvMo/J5QDk+woGu4xU3EBSswxmuNj+uFnnvtP441Pf0IGluGujq0tI/gMAAABwRXe6y8t388upbHDhL9dlcWDAi9n/zbCCwRzAEBHJfLHu5fut74lnkufN7UA1b1gtYyKyc1mWrkxapkdEpu61Bi4nr7Rsy1iueDy6wmE4X0zKuVj73OcVDFHHYM58NkvPuHb+zf7RrFwutxQVY3ymiX/tUyUDYfdKB/JI/gMAAABwydL8itx6/wPxqRSKiMiltmdhEtSHdvu8gmFr8OK5dKeL9eePjI+LfDEoSQ/2jRAROVl4Jfa6+H4P31p74V2bfR7A0D51N/W8JnsXHKhVwwcGT4nWcI9LxHVl0tIvIlr+pNH6RmfFLBsyMHgq3GBTZ9lqvfalweLPdA+5sYphLysYgj9fDlzaEDXuGMwBgKVrZ8NBDZdKScVtfq2ztQcGT0n/8XmnN7+2700bZWbqG/TLlZISEek/Pm/s6bE1IGmvGGjU9UqmssH8/RvSn/u45Ovra6ve9SHXHz7R+P4R1ddtPvb9ZroenH+uAfEfxH9iD2rPTEb72HYREentD3zdONTHFQxqaX6lZNWI6+1uxrhiJ8992ADY97ijn18ixcS/SHH1zj/THwXVLufVUs1/zJwdrMnnqLrV5vddu3n7Rmdj2+bjJpvD+Y3wmKbuLchYrlXGcq1iJwld6PBRpYsGBk9tm/U/MHhqc7CmR5KpbODKsZgrYLSPRw1SuHbu95PiyqMeZ69BXPJ/ZW5+W1zSgaWBwVOydO2sLF07G95H+mcX73Vf7wHuW1Si481O6XizM0w40I/c0d7RyfknlhL/UZP3R+I/8R9w5fNKZ9T7sIIhavPZpfkVSfcOMmiHffdsbO4lkflivSZ7eVRtBYBuWDmc30rWTo/0lPyMzuZeunZWuocmRH/WpZtby210D02UtH84vyHTIz0yfXxzoMPBUii7XcHgwiBMVMJzZW4+TPDroJJeDz027UPFvSRmvZihpWWvXN0EW6+HXcZIr0cxqZx2ZtXLTn0qqlb+wOAp6cqkZblwJeHqubcHkrTvyL2FcDAsarWJfR+JbA5KNWCFVbkZce0dnZEvxq5di/aOzvDP62ur0t7RKe0d5wJmsFa/n6R7z5WcU19n3GriZ+271dgEhMt9v9zMSb0ffJ9FWTwOZnTX2nJhMtHa1im9/ecC4j/xv9njf2tbZyL6Pij+t7f/XED8b5z7UzeI99g1X2Y9R33+bgYe71YwvJ3/KvFZb3/gS7moZntu83n2vM+ikv9Hxsfl7sCA3Gqr/v1woNodxzyQqI0qNSGts+ldurl1EGMs1xqWmrFn/GvZIk3iutJ+Lf3RN1rcryAqOajnfPp4MaHuStvthHNXJi1L19LbBi3sAQ5zEGDq3oIM5xv30lCu1JWv7P6vCXXdwNul/h91L5SLPzcvnHZy75GoElJTm/X+x3Kt4aDklDEYYN9D5p4fruzZoC+9ZlLFhxfguJd1HxMUrra5P/extHd0yvz91UDP+2YiPTD7jOuJh3TvuZhnIr9nHNr3gI8JdDOB5UPc2Sl2+pSE8ynxRvyv/7Naf+7joBnifzPdB3Hx36djiBuQIf4D7rETz74OvAAvcw+IiLxdML7Y9mbN/n812QNAy1D4ShOF5gx6M9nWlUnLWG7ByXJAFa9gcKjDD+ezQf/x+fDcqq26+bOyNLg1ez5uEGD6uDSkxr69AbZIafLc3seA/l/76+FT/ClX9mfq3kLJniPhvZFJi8idcBBV9wAQkc0Z/7PbPlTqzU6I+pYM1dnc9kuw7zNYXXqB1D7R3tEp/bmPZSr/O/nFL38jIiLHfvITmfnmG6Pt7iaey7XJ1xf1jjc7Ze27VS/6e1Q8tePP/akbJfujuJIQ3al+eNTAhc+z0V1/AWtt64z5nh+zuH2K/3pfioi0tt0Iv5b74OPAp/jfjDre7JT8H3+XMPu/b4kUX+OOuWqK+I+XQSIdQJSabQIcNftWub6ZqJ2I01I5xTIo7s7yNhOB2zcQnQ2vy1by0I2H6eXCZEJnlJvJfdPK3Hx4bbqHJkpWOeix6s80gt1ms38P57OBJtL7Rmedf2Dztf/7FH/MRFTc5tFaBkv/rAN3UYNJLs7s8/XFTBOHZpLHl8ELM5moCdxyP+vSIIB57qO+byaBfHzJ94XP/X+nfuFan9lp5me5VQskf+rP9RnQPsb/KGbiuYj4X6/YGTcAhsbEGbuEGvEfAPCyqj4AYNcQN5Ntrm++EzVz2Ewe6nExgFEbUZsAa9LTTIZq3X+R0pn1rqxsiCuv1MgBiv3S/32IP/Z5tvu8Jv+139v3iHldeAGo/gvwXr7nGnP1gvnCqAlF12axVnJutyekQf/3X9Sgl55ve9YtG1hip/u33AoGn4/L5/YDe2UPOvIZAAB4WTVZAWAmZaNmPG+VEHFnBoom5cxknJY90eShlnmZcnAD4Era72ryMKrtZhJUpHRwQM9/MTF9R/qPvxXWSW9E+Z9Ky80U2+/mBsC+939f4k/UeTZpv7fbpQ/9zbbPBKovbhZ9MpUNfCrlYrefK4tms9t+zX0AAHxmAACwV1UdALCToeaMZ3tmbjFJ50YZGm1bXPLT/nnXap/73P6otttJUHvGg11ep1jzXBqS/Lfbrqst4vp9sYSRWxvo+t7/fYk/ccl/bedOg1hRA00+bkaIxrwc0k8AAAAAANifWqr9D5rJra5MWqZHemKXrLm0Maq9iatZRsdOkC5dOytL187KzQunA1eW4/nYfk2I2v3AnGEelZyeHukJ215cGlz85cJ5Hxg8JWO51pI+H3Vt7J+h/zR3/IlK/o9fvyPdQxPSNzorfaOzO65gsTfIdrEfAQAAAAAAwC1VHwBYmZuPrXU+nN9wtg76TmVNtO20v/bttpPRdr9yqQzK1L2FsF1x57eSn6H/NH/8sc+x9vNKB7F8OP8AAAAAAABwS1VnTe91JqoLJYDKtW2n46L9tekvrp9739vfLP3fh/iz0zmuRl/j4wwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgMokav0/SKaygf215cJkglMPuIl7FgAAAAAAAGgOB2r1D2sScXqkZ9v3+kYlECGpCLjETPwvXTtb8r3uIe5Zn64f1wkAAAAAAAAiNVoBkExlg7Fcq/Qff0u6Mult31+Zm5epewsynN8gUQU4wBywi7pnRUS6hyZExI/k8m5XMfiePNf2j+VaRUSIrQAAAAAAABCRGgwAaPJ/YPDUjj87fv2O84mqqESiSDHR9uGV2yTY4L2bF04Hw/mNbbP+o3QPTchyYTJh3xcu3cPaNvN4yg1emD/v0iDHbs5xMpUN7ONlAAAAAAAAAAA1KQFUSfJff244P+HsyYlKJKruoQlJprKBL0k26rojznB+Q6ZHemRlbj5y9n/30ETJPRCdYG98iaBy96sm9+PuWf075iCAC/dqJefYvrfHr9+hUwMAAAAAAEBEqjgAUC75Vs70SI/0jYpzifRkKhuUK4eix9k9JIEPKxiiBzGo617Pa2By5ZzHrXCxxQ0OuHIvl9tzxLxn7UEA+/hdSP7HraCKijn2/e1TmSYAAAAAAADU3gFOwXaa/K9EMano5iCAXRYkqu0i7g9i+NyPzPNscmnwxezrlST67WPqHpqQsVzr5t+bbdh51vr328/1ROQ1cC15vtOgo3m9zIEW+9i4lwEAAAAAAKBa6v0/NGfYjl+/I32js06dkEpnRFfr79XyOCodxJge6XGu/TsdW9QvF89/3ADM0rWzsnTtrJPnfWVuXlbm5kvaat67UbX1BwZPNXT2vG46Hte/7bbbyX893nonz5evXtjWf+3zr+dZj0FjJnX/AQAAAAAAsJOqDQBo4slOAtqJLNNwfqPk77rCnhG9k92WPao1O5m4k6l7CzKWa3V+EEATpZpYN3/Zx93odlYy+LIyN+/c4Evc7PO+0dmSc633+vRIT5hgnx7paUgCPeq8mv1+pzJeenyVDphVQ/Dny0EylQ2izmtUm83vx+1JAgAAAAAAANiqugIgKvkXlXzT5FxcyQ68vN0kMwcGT1W8cXOjmDO2o/qUKzPqoxLScczjaFS7lwuTib7RWZm6t1Byb+rvV+bmI0voaMJfxJiRfv5Kot59QhPow/mNbauJolYxRNHkeT3br+c0rl1RqwDsn7XvcdcGIgEAAAAAANB4NSkBVG42qpnAjSvZ0WiaDFVR5TjM37s4+9Y8hrhVAOPX73jRSXVGfSWDGo0eBLBnku+0AqMrk3YicasJdLPfTN1bCGf+2/1fB+806V7vmf9a/kbbtttz2Mi6/1H9U9uxU+wpF28T/3GJ8j8AAAAAAAAoUfUBALMUULkEs9b/d638z3JhMqGliVQlm6K6dhz2Mfg4iCGyt5nxPpQzcq3Pm/2mb3RW+kZnZTi/ESbKx6/fkfHrd0r6SaOT/2YsqTSBrisXzK834t6N2kfBPv/2scTduy7GHwAAAAAA4DZyZ/vHgVr8o5qMGs5nA5HoQYDh/IbTSaupewvhCoWVufmSQQC7HrdryfPlwmQimcoG5jH4OIihzFJR9rWIMjB4SobzE070nShmSR1X+o557c0Euw7i6Sa/dtkfV/qMbgLcNzorkt8qBWQm+/tGZ0v6UiM3zR2/ficsuxW3eqF7aEIkPyvTI6V9y/49yX8AAAAAALAX9iAAOYbmlKh1J9Lklibhpu4tOJ/8N28ATSzGJZ21HMqHV267tZLh6oVAE55mMrrccbh4TZKpbGAfQ9Rx2AMDjTyeqDbbbWtkCZpK+r2ZlF6Zmw8T/tMjPWGZo3rX/C/Xxij27H9NmA/nN8LjaGQfqeQY7ONwpY8DAAAAAAB/aV7ibuq5dKe7ZGl+RU4WXiHP0KQStexI5Wa2utahbl44Hdhlc1TcZsX6867eHPYghkj0AIDLiUQ9hqj6/3os5sx0kcbPTo8673Hn3rXzHzcA4MJ53amdccxVDHo8LpQfM0fZ4/qKObBlllTTFRkuxx8AAAAA+0cylQ3mftYuS/Mr8nb+q4SIyGe9/cHlJwd5ZwEcvWdFigMA6tbaCxER8f2+TaayAXGnVKIWJ3ks1xom26K4koCzO325ZKI5C9rk3B4GmzP/beUGMXxYjVFuFYAOAHRl0jJ+/Y4Tx7SbFSSu9CPtO3ouXW2nfY6j+nq5gRfX4k/csZjHoWWloq4LH2oAAAAAXHin0QEAEQlnFN9ae+FdMlHfz3xrM++G2G0fv9T2TM50bG0Pe2R8XNK9g+Jb/7c9yJ0IfF7NUIsYVJM9AMzk//j1O2UToK6c1J1mEndl0mEtbhc3L9Zj0QSuttPeLNVe5eDacZiJUG1bcWPmbDAm0bX1K5kFXm+6D8NwfkOmj2/NojfvA/2aK9cgauDIZVHnTc+55LfKX9nloYq/n3X2WHQgxj4OHvQAAAAA+EIHAs50tMjlJ361/W7qeXHgwrN3rah8CrBf3U09F0mdCHRFkk/CgZnUiUBEqlKaqaoDADpTW5klK0yuJBrjkv/mxqzmbOiuTDpM2t68cDrQuv8uBFm7VE7UOdbNcV1O+pceg5R8XROiUeWASn7GkePRe8HcuHXYui6urYLRc6tJc7P+vA8PENpGHQiIGzRy+qHN2lvBHPyyB5Jc3IQcAAAAwP6zXJhMZL7IBpfaXoQzio+Mj8viwICXx3P+vW6Rvy55MwiwXJhMPMidCLrTXfLjP3zudfI/mcoGl9qeyfn3ur0/FpddansmIsWyP2c6Worlf97/QET8XLGjx3Omo6Uk9vg6aVLLMZkrNF5GVQcAzNI/K3PzYTJ2+vjWz2gCq7gJpzT8IpjJfzuRFpVo1hn2faOzJYlrTcQ1omPF1cnfaWa8mahu1CbG5Wr8xx2HriqJ2vhXP/gaHXjsNmtb+4+7W35m6drZksS/Xfvft4dPcwWG7w/Sw/lsEDX4ZW90DAAAAAAu6E53edNWTTiLbCXbfjD6e7ncOyiX2p55MQjwz199FCzNr8jS/Io8yFVv1nCj3oEvisjF+8VSLt3pLsl8se7ssfzzVx9t5QY3V774MutcE/9m7X8f+0sylQ0uPzkYDgIoH++B4rGIzN+/Llfe/6Bq/+6BajbQnGlrznqOoiV1pu61Bi7Vobdn1MaVLopKWDdyNq658sIsAyRSTIxrQnos1yrD+dIkdaPaHJX8N5PNUQMYuqpk6t7C5gCTOzPqd7MxrbmCxAV6DaJWuzT6vFaDeSw+D2joXgB24p8yQAAAAABcsjS/Irfe/8D5+v/mxM6ombY+7F/wWW9/eAwnC6/I/P3r3q68sHWnu+QHo78X+WLQyfZp8l8T/z6w9+sIZ/8b+Qef+8zWSgY/af6n5Hiq4ECtGqzlZsZyrbFJ9K5MWvpFRPKNT8hpElwTzGYpFG2r/owm4UxxmwTXq3PoDGG7Tfa5Hxg8JQMOxU2zTI6uGCmXQC857/lZp0voaL8R0f0Y0iUrSFzm+8xyezDGPh4fR4DNuOnDNUqmssH8/RvSn/u45Ovra6vUowQcuk+5H0H8B4j/QDVzExdF5KJn7TZLoYgUE6K6Eaof74rP5Opfl6pWKqTRx2NuTPuD0d9vDma84lxbdaWFmfw/Mj4urW1vJlzv72abq5Vgbuw9IKKDGs1yPFfe/yC8D6qxj0pVo4M5618T6eaGwCJbyau4/QHqaXqkR7qHJqR7qDhQUUykb4TtNJO3ZnmZ4fyG9I3Obvul32/EsSxdO1syk95MEupxukjP5XB+Q5aunY0snaPXqHtoIuxjLm7EbCf/7dUM2s9c3BDbHpDwcZa8zVwV4+om5Ltlx1PfP9BQPb395wLOK/Z6P248WQ16+88F9CMQ/4n/IP4D+9GZjhYj0XZQThaKyWZfBsq07bfWXsiltmfeDF5ExSUz+S8isjgw4GQZFzv5/3b+q8Tb+a8Srif/RUQu3p9KaHvfzn+VuHh/yvsBYbP0TzMMhNXiOKq2AkBnoQ/nSzfQNY1fvyMDg6fCZKj+bMM2zjU22/zwSvTPdGXSsnStmDx0ocZ8nMR/XAo3P9Ukuj1TOG4QYHqkR5LnJ+veZnPD1nIbMYsUk7n9x98qJqY3Vzq4MnMlmcoG5mbR5VaDDOc3ZGBQBwSEmTc1ZCfLo1bu+MS+R+xSX649uEXN/hQRae/olPW1VWfbrW1U96dueHGP3p+6kdAX+f7cx960uxn09p8LOt4s9pm171ab4tz39p8LRPycsZ1MZQMf7+FmslyYTLS2dYb9iPhP/Cf+E/+J/3D9c+vtwtaftaRL5ov1kryF6+3XhLTOfvap9vlW4v+5VHmecs34UuO/Uj4PAph7Rohs3Qs+M0s0VcuBap908wY2Z92OX78TJj9FtBb9hlMBafnqhUATtzpYYfI1aWsmCvtGZ7dt+tuI5L/N3Kege2hCzIR6cbBoQ+xNUHUjZteuhz1opMelA1+6ibFuhN3ITZjNvh3Xd3x5YNjpZ3zYEDjuOKZHeiJLevlCEz7mS5lrNp6sBunecyIiMpX/XTh4kfvg4/CazHzzjTcP0b6+wOvgUWtbZyLqZd7sUy4eV8ebnZL74OMg/8ffeXPO4wbrXE3UVhI/zXu4t/9csL62GiafXb8f7M+BuP7f3tHpfHLLl+Qb8Z/4/zJ9XPuJb/Ffz2F/7uPA9/hvxk7iP6rhx3/43MvzayakP+vtD3zazHW5MJm4vLnxKZMkUc17wUfLhcnEj/9Q/X+3JnsA6Ixo32iyc6tG+53Ikhuu1kw0BzDK0TJHLnXuZCob6Kx/M/kvUlo+R2mSvXtowonrMXVvQfolutTM9k2YN2RpML15bOmGlmeKuld1AMZ+QXD5YdnuM1HXYHqkR6buLcjStbOS+I9JZx/6K9lE2odrpMmU0ja6u7Rc2zt//4ake8+FL11r3xVfgnWGn6vxXxNYUYlcTQa5/rKoyZ9f/PI3kvvg40DPvb7smtehyI1rocmG0rb5kSzR820nFnyJ/2b//8UvfyP/z//9f8gvfvmbkvvAPKZjP/mJLBcmnT4W+5qYcSjqGuHlacJ587Mg8C3+670alcj1Jf7rMbS2dXoV/0VE8n/8XcIcLPKN2TfMVTu+JeCiBjR8i/96DGZ/Iv5jr3yczU3iH6itmm0CHDX7X63MzTs1+//mhdPBcH4jLDMjsjUIMJyfKEnIaTLaqUC5mfjX2f3l6HHdvHA6aPSs86h22X1H+4tIceBiTErLuLhwPbT81ZgUBwHMY9D26SDAwOAp6T8+Hw5oNLKmuyaczfPt2+a/UcdQznB+Q/qPu3uMlST/lW6c7eRgZEybXH6o01nQ/bmPt5WpaO/olLXvVuXYT34iM9984+Q9kO49Fx6Dby+I9ow382XXfuld+25VOt7sNBJBjU8CtbZ1Jnr7z4UJK19m5S0XJhPp3nNNVe/ZHsyw+5CPou4Hn4/Hh/ti2SgDofe2i/HfFpfI9Y05gz6ZygYux/+oNvusGWaV6zGYzxa+xUvtT3H3MfEfALAXVR8ASKaygZmE1mS/znx2MekwnN8oW0s7KlnrUv15TZxHJQ81OW7WP3flWpgPZlqmKCqRa65q2CoF5NbGrjoIYJcpilJsd3HjY3PPjEace+0z5sbFZrkoH0bhd0qa27Plzb0/XItFZtyM698aj1yLpz5LprKBvWJhp5935d4w22Enc315QdRVYHEvuVvHmA1cPS5fkybR/bh4nn2qGVvu/vWpHrTWcI+6D3Rg0uU6+s3I13tb220OZvgco5YLW4MBwG76TnuHP6tg4u5ju5QRAAB7UZMVAGaiXBOKU/cWwq91ZdIylluQ4XzjkyhRyVpNOJub1Jr7F+isbleSQOUS/9q+4Xw20Prn/cffCjfSdUVcEjdq4+VK6r03IgERdRxmWSNNRNtlmhrVh8y2dmXS2xLlvim3+bLOlnfZWK61ZCBGZDb25/RYWCZZ3ZfEuHtbX7Zcf+kqPQ7z8ym6jrJrbddEbtwLLv298feDz/evL+Laayd/uB9AbAJ21kyrGnQgjHsBALAXVR0AsOuJm+VEdBWAKg4S3GnYIEBU7XMzeWi2qdzsxEZ+CCdT2aCS5L/avgqgMbP8gj9fDuv97ybxH0X7WKOvQ9SxRJUmiutjjeZaWau9tj9uQM+HhLluUmyuwojqO66W/SHh4Ha7fUiC6mctCU7s1/t3p5VIvm3qCgDguRQA4IaqrwAwy1Z0ZdIyPSKxs3IHBk81rASKzZ71vxNN9rqWONXyIHZ9fy1Ro6sABgZPycCgNGQlg840t0ucmOeykvZo8n/rWkjDBgHKzZzX75nH7MIKEnNzYp/tNNDiwwPzcmEyEfz5cjB+/U7ssRQ3L77EQz+a+mWRF1twrwIAAABAdbVU+x9cmZuP3Uh0OL/h1CajZlmi6ZEeGcu1li0vE5WcazS7TUvXzpYtdaLHrNepUSVfpu4tRPaF4uZrO78A63G4sg+A2ZfMPhX3vUYn3uPOsbY1btDONXZ/Mc/1WK41/L4PSRUzuW9fh+XCZILkPwAAAAAAAHarqgmlvdZmb1QJoN22J+7vNLr0TKVt2ssxu3LuXTyOl+33jew7Ue2OKnXl22xEbb/PsyjNa8BsUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8BISnAIA8EsylQ3MPy8XJonlAAAAAAAA2OYApwAA/JFMZYOla2fDP6/MzUvfqAQMAgAAAAAAAMDGAMBLMmfikoADAAAAAAAAALiChHUMu8SGMpP8yVQ2mB7pka5MWsav35Hh/AaDAABqEn+iYs/UvQUZzm9s+z4AAAAAAAAgwgBApGQqG4zlWqX/+FslX+8bnRWRYqLNTP6r7qEJknAAXjr+TI/0iIhIVyYt3UMTYdwxf0bLABF3AAAAAAAAEIcSQJaoxL5aupYO622LSMnPrMzNc/IAVD3+bCX6JbC/RtwBAAAAAABAOTUfAKiklI4rdOZ/VPJfFb83K+YmnFEzdAGgmvFn6dpZ6R6aKIk9faOzxB0AAAAAAADEqtkAgCb+o2bTdw9NhN93JXmlybeBwVNlf25lbl60PIf+2aXjsM9/FJ8Shj4NIAG1jj92LAIAAAAAAADKqckAgCZtzZmqJrN2dTKVDRqdzNX22jX/TePX70j/8bekb3TW+Rm45uCLSHHVgiYL+0ZnnTjnlR5D3F4MPhyDfSxRfDgGBmHciD/D+Y3YmAoAAAAAAABEqfoAQNwGulG0pIUL4ur+m/pGZyNn/7skbg8D/bO5j4GrCdydZkMvXSseS/eQOD0IYCbOzWvi02BM3Eoecy8MBgJqH3/6j78lkp/dFo849wAAAAAAACinqgMA5kzWnZLpaizXKsN592dzawLOPK6pewtOtbGSPQxEioMB0yPi5CDAbgaQpkd6nB3IKLcKxpfBmGQqG8TNOO/KpL0YTDKvhcm3xLnuPaIo/wMAAAAAAIBKtFT7H6xkJr1pNzWva2mnZP7UvYVtydzh/IZTexjs5nx2ZdIylmstW56mUcdQ6QCSi8dgHoe5WqTcMUyP9Dh3HXQliY/tt49j6dpZsX/p91xp607xx978FwAAAAAAAKjESw8AaCKt0mTayty8c7NXlwuTieH8Rmy7Vubmt81IH79+x7mLWS5B2D00IePX75Qcow4W7PYa1pKvA0jm/SBSXNlS6XG4OpDhc/t1AKPcPiQ6EOBD/LH/TPkfAAAAAAAAVOKlBgDMJFuls1On7i2Es11X5uad2QNA2xb3dU2GauLfpdn/lVi6dnZbslyPZXqkR6ZHepxMQvuo3P4FcSopeVTv/uJr+ytdvbAyN+/U6oVy8UfbS+kfAAAAAAAA7MaeBwDi6s33jc6WTVL1H38rTBbq33Uhka6zcO1Z8uPX74TJXE2YuzRoYao0OTh+/U54XEvXzkpXJi1dmbQTs+l3KoWyMjdfsvrCxZUY1bxW2OV9fPVCxcl8M3Y1ehBgp/izdO2s9I3Ohr8AAAAAAACASrzUJsCaMNaSFKpvdFamR6JLiOymvEu9FZNw2UDyszKWWxCRrZnNmohbmZsXybtZfqNvdFaWrkWfX02UDwyekgFHr4Ge//7j8xX1k5W5eRnOb3h545nXamVu3rkNpVfmyl+D8et3wr0aXGp/Mfb0VHwcupmxC4N65eKPSHFVBuV/AAAAAKC64iaE8d4FoFnizoFq/COaRFNhQvDeQtkNXV2cSb9cmEzoRRjOb8jSYLHtOtjh6uxbbbe5WagmC6dHemJn949fv+NcEn2nASQdwCh+361kaJjElTsVr6iYurfgXEmpcoNJPrTfV3b8GZNiHFW+DngBAAAAgOvupp6Hv+9Od0nmi2zgw3tuMuVHOwFs0fzPpbZncvnJwa34kzoRiIicLLxS1Tzbnv8hTVLtpla4WdpCE+muBiktcRRVN9/lZKe5Ca2IVJT4d+1Y9Bh22hDY1dnQ5jWIGwCzZ6Z3D004dRxx/T+OK+3Xdpsz5+3zbw6SmYOQLp5/u/+4Hn8AAAAAwDeahDvTUVol+9baC7n85KDT719mAtHEOyPgV/wRkZIYVO0BgD3vAaCN6B6a2Fa3Osr49TvhBsCuJ/99pue0//hbkcnb8et3pHtoIkwiunwN+kZnw/0Koo7D9VIow/kNmbq3ENl+O6nravu7hyake2ii7P3tUvu1lr5ZkqiS/RZc7Ucul0wDAAAAgGZ1ZHzcq/beTT0Pf/komcoGjd6bD2ikMx0tNY07L1UCSJNmWrdaZKs8jj1720xGDwy6u5FuJcZyrcVjFjdnz4/lWsMSTCZXZ/zb7ddzbIoqVeTicVS6esE+Ltdn/+vmy76siNHyOboSwFxxYa5aWrp21rtY5HL8AQAAAAB9L26G95VLbc/ksqMlduJWLmibfbkGyVQ2mPtZu2S+WOfmwb7Vne6q6b9flT0AogJK36gEIrOxJYJ8TmIN5zdkeqRns/a5Ox8EcWVbfNs4NK7PDAy6XQIlriyWOUM+qoa768l/s/1RyXLXroXWUTMHAXzah8TX+AMAAABgf9J34a3Z57WtZV0PiwMDIiLOlwCyk/9Hxsflcu+gN+c7mcoGd1PPZWl+Re6min3m7fxX3rT9UtszOf9et/z4D58nfL9/yS001tL8ishm3KmFllr9w9pxypUHmR7pkbFcq7i6zMesI27ryqRlYPCUM+3XNlRas93VoGPP/LcNDJ6S6ZEe55aHxa1c0DbrL/P+cK0EU9wAktl+c3DD5RJSW6uTigMuK3Pz20oB6Z9dPQaf4g8AAACA/UvfqW6tveBk4KU9yJ1w/h3XTP5rmx/kTnhXxkgHYPT35BeaV0ut/wdRM55FJJyVq0lFlzqaJkKjZg3bydG446t3e0WKAypRtB66Dzdy1OoFO3HblUnL0rWzYfLTleOKKpsTVX/e5dULUeffpoMArvYn7RNjuVbRclj6S/c06B6acHZVjG/xBwAAAABEpGQjWl9q6MeV0RGRMLnrkyvvf+D0+3o5t9ZeyK21F873HbPPLM2vyNL8StjuuZ+1h+f+s95+pxPqZvLfxUmq+0G5+FNtNf8/RM2IXpmbl6l7CyXJxaVrZ8OZ3S5chKjZt2Z7NYmoN0qj2xtXc35lbr5YD33zOrictI36elcmHSZu7dUkuhqg0bOgy62+mLL2YXBZVOmlrkw6ciPmuDJNrvSjpWtnS1Yu6KbYOkjm+gebHX/swSTX4g8AAAAAXGp7tu1rvq4KcL3dZvLWbPPlJwfD6+D6IIB9DGc6WuTCX/4o6d5B+ay339ncVVTC9sJf/ij/78j/kMwX616+o/uw6iLOP3/1UaC/dCWGj8ehewDoQFi1Haj1AcTNKB7Ob4jkZ2UstxD+TDGBPevkhRi/fmdbUs6lmzou+d83OhsODri6+fJOKxj0ezoQYA52dGXSMpBJi8idhtZDjxro6sqkZXh0VgYGtx+vTx8I/cffkr7RWREp3QR4eqRnc68PN+6FuD0Yoty8cDr48Mptb66BDiQNbPZ7kv617UftHZ3hn+9P3XD+XPf2nwt8aSuAyuJPx5udsvbdasn319dWif/Ef+I/QPx3mpkUXRwY8CL5v1yYTFwUkYubf36QOxH40m7dY0GkNPl/pqNFLj/x873xyvsfyKW2rXvDh2PoTnfJlfc/kIv3p7z+PH6QOxEcGR+X1rY3vTmOf/7qo2IeaH7Fy3NeEn/ytf1/Haj3wU3dW9isXb1QkljsP/6WU7Ol7YT6cH5Dpo+7Wzd8ZW6+pM2a/PdFVMkTnXU+nN+QpcFion84P7F5XKUbTA8MnpLhvFuDG1GDLcXNr90s22L3Ib0G5qaz49fvlAzYLV1Lb/5MYz+Y7UEkvU/1ePpGZ2XpWjocEHP93rDvZR18jCrJhBp8TuV/J/25j0VEJPfBx8HMN9+IvpS5+AKm7dVEkG8vis3ywu7rizrcjD928gfEf+I/8R/Ef19pMtoX5ga0F+/701bzvdiXOGrO/tdBl8tPDsrd1HPpTnfJ5S/WnWu3PWAkIrGJW5cHBKJWkBwZHw9XX/gwmKEz/c3kv28DGPXUUsvOtNOGrlqDezi/IX2jszKc32j4A1O5gKnlaFxkJzS7MmnRGuh9o7ORZVxcEpUULyb1i1832699xEywN/rYhvMb25Kzmow22+byJs3lkuJ6fw7nN7YNbLhyTHby3zyepWtnpXtoQuJq67v0IRz5QnBvQfpGZ70qKeXry7yPbU73npOp/O9Kvt7e0Sm9/eeCZCob9PafC8zkkIvHsPFk1ek27vTCbmvv6GSDblQt/qyvMRhQrxd639pM/Cf+g/jv0nFElf9B/T/LLt6fSryd/8r5Wu7LhcmEOYBx/r3ucA+JW2sv5Opfl7igdab7R1x+ctD5zzI7+f92/qvE2/mvEiT/41X1xJgdxN4QVaR0Vq7OLHYlKGnb49o9dW9rxYJrgTSu9InO1jYTtq5+COiAkX3utfSSJnPN9tsByYUZ6PY10HNvft21vm8eQ9ReEtpePcdRx9o9NNGw47Hbba5+sdtofq2Rbd5N/Cl3D7h6L0fNiIt6oXHpWJKpbDB//4b84pe/KZl5tb626vTsT+078/dvhLNWVcebnTLzzTdexP+oPuNDSQvtN/a5d7W/NKPe/nNBx5vF/rP23ap3pVDse1hLP9ixh/jf2D7mQ5vNJDrxvzHnnfhP/K/VZwT9CfuF1v3XgQD6fm3jS9ReBlpKivPffFqq2XnGcq2ydO1suAGnrW90Vroy6XBjWpeSb9r2uHa7VqJI2222vRxXNz3VYxCJ3njZPoaoY3J5Q1ddBWOuDnBxFcBOo7vmah5zBcb49TvO7StRLE10Npz1r/QeGb9+R1bm5sNNx29eOB24HH908GWnFVWumL9/Y9vXOt7sLJnB5GLyX6Q4k3Lmm29kfW01/OXDS6GdgLbb7UP8j5pF6frMVT23UTNwRfyZBWpeB991vNkpuQ8+9upY5u/fkPaOTvnFL38jIrJtAFL7EvG/ce5P3Uj40Ob7UzcS+sv1+G+2z9f4X+68E//rd+59jv+V3iMk4LCfXLw/ldDSM/T92seXuO+xmqc5VXUPgHKJzfHrd8IElkv1t/WhJ67tWjZk6t6CkysW4hL/UZsWu/jQWe4YRLbq/7u6OXS5mdvafu0/A8YMdRePIW72f9Tgl94Hw3k3ZqVM3VuQfoneDLt7aCLsY7oHQ7FPiSxdSzd0AMPX+LNba98VZ7LaMxJ9ePhJprKBq7NvtT2tbf6WG9BVFzbtK8d+8hOnN/+yVwC4vmIkLgZtHkMQlVRxndZM1lmgvkn3ngv7SxRfZv9vxqKwjZq8dT3+N6v8H3/nzT1s9xtf4n8Un2JnM8R/7evNmPgH9juS//Vx8f5UImrz68tPDnINmlBVLmhU6RAtmyOylQQdGDzlZOmfqNI52mZtv2tBKK5ci5Y/cfV873Tu7ePQuu4+lV6KOgZ70Mu11S/lEtDmTHrXS0jpoJd5X9ilf+x7pNHli+z+Y7bP1fgTZ+PJamCXQrFnsLIsvr7xyfW+Y7bTLnfiQ5+JGngxS6W5Hjd1xnZc+Shf7lVzpnAzloDwnV4f4j/oM+4/t/kW/wEA1fXPX30UZL5Y53OgCR2oxT+qCTdNYE2P9MjUvQXnk4ja9rFcazgb2uU2m0lOc9DC3HzWp1nDOmikCU8z+e+qciswhvMb4TG42IfKJf/N9tubL7uouJl4NpD8bMk5j79vdFPjCaf6v0hxNYMP8SeOnbxt7+gsKafDg0T97gn/2hk/GMB5rn78j9u7QERk5ptvpL2jU9o7/Kh9TtLfbVwf7LXPsJlubenqC3MQ1bf4DwCorh//4XPifpOqygDAcmEy0TcqwVhuoWS2v0jphpyuPkCYm2yabfch8ak0Wat7LPiyYahuVCwi4YoRPQ5781nXr4F53nUgxhzQcJFdJsoeSPKl9MxOmzBPj/RI99CEk6sxzHJdU/cWvIw/SktZiETXoecjFzs9S2z9yY8VDJUdi5vtS/eeixxwKSZ+WLEDgFi6X+iAS2//uYD4DwBAc6rqh7o9o9iXRHRUHXdtu+slT7SEiY/Jfz0Oc6a/XabF9X5jlmHSFQz9x98qGcBwuQ/ZZaTMvuTLCpKdkv8i4nwZJt/iD4DmEleKiRgEAAAAAP5rqfY/aM4o9iURre2LarvLbR7Ob4QlizSJ61PyX9vZNzpbUvPch/NvtlNLt/SNznqT/I86z7pRtw4k+VQ+qlzZH/3e9EiPLF07Gw4UuLKs3I4/5iAeANQrDukvLdlF8h8AAAAAmkPVBwC0jIuP5Ss0metL27V9w/kNr9rdLMeh7esbnQ1nm0/dWwiT576c9+6hCekemgjb7GMCWuOOSRP/Ud+L27vBhfij7SX5BqBRnw3EHwAAAABoHlV/wTNn1fr2Aulr230+53HH4eux+H4tfGz/y8zkd+kYm+U+BgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAtZPgFOxOMpUN9PfLhUnOH+hTAAAAAAAAAJx0gFNQuWQqGyxdOxv+uXtIAhK2bl0f888+XBuzT63MzUvfKH0KAAAAAAAAQHXUbADATsaKRCdkXU3aRrVfRKR7aEI0Ybt07ax0D0ngUrv3I/taTY/0yNS9BRnOZ71Ipq/MzUtXJs2FBAAAAAAAAFBVNRkASKaywfRIj4iIdGXS0j00Eftz5ox6ETdm1ce1326rfq17aEKSqSwztxt0rczrUpxFPytjuVavjmNlbl6m7i1wQQEAAAAAAABUTdUHADR5bs5o1gStOVs+KvnvgvLt3z4QMH79TjgI4LJKV2T40O7pkR7pG50t2/7h/Ibzx2eX//GhzQAAAAAAAAD8UdUBgGQqG4zlWmPLmZiz5aNmbYs0NildafvNgYCBwVOyMjfv7AU2E+hRqy0afc53areuxDBpX7G50o92i9n/AAAAAAAAAGqhagMAmjwfGDy1q7/nWvJ/t+13mZlEjxrUcLV8kV6L/uNvRbZ7ekTCGv/m17X0z3B+w5lzb2J2PwAAAAAAAIB6qsoAgCY7+4+/Ffsz49fvbEvMavLfhZr/u22/i+WLTDcvnA6G8xs7ttMsX+TChsyVDMR0ZdIyvDloZJbQEXGj9I+eR/Pc2wMtugrG5dUjzSBuM++xXKt8eOU2AzIAAAAAAABoalVbARA3y1z1H39LJF+atHXJXtvvyiCGbTi/IdMjPbIyNx95XN1DEyXHEZ20bkyJoEpXYZhtdWH2f9Q5NNtabrWFq/X/fV7JUO56+LJxNwMYAAAAAAAAeBkH6vU/KiahZ52fOb+b9rua/I9LGtriBgdMxQ13pS6J0r1uDO3C7P9yexYocxDA/LqL9f/L78Hg7t4RZvvLDeqZG5O7ehzNMIABAAAAAACAxmqp1j+0UxLTnnHuWvLc9/bbzMRtpWVm7JI15TZEbiTzWuh1GMu1Nqw9mqiNa4OWWLKvj6vlf7QMkybQ7V/TIz0ylmuteKCpEe0vNxBj93kXj0OPIW5AbOnaWWfbDgAAAAAAAHdUZQBguTCZGM5vxCY07a+7ljzfS/t9szI3X9LurRnQEyV/Nr82MHgqMnndSK61R+mmxVGmR3oiz7OIbmbsTvkfcw+GuMGfrkxaBgZPOTkIsNf2uHQczTCAAQAAAAAAADe0VPMfi5tFr1+3k9Cu2U37XZ79b4tL5PaNzoYziVX30IRMj/SESevpkZ66Hqed4He5vyRT2SAq+Wr3c/v8L107K32js06urhCpfA+GSn+u3na7+sWlsmTNMIABAAAAAAAAd1RtD4DiLPpsIHJH+o+/FSY3x6/fkYHBUzIw6O7s7WZov30sfaMS6Kx0MwlqDmDYiU9N+Ov3RUSS568k6tluO5FZaZK83rPo7f0KuocmRPKz25LP2n7X974oV2++nHruEbFfxPWhOLq3BAAAAAAAAGCr6ibAYRI9PytjuQURkZKyKEvXzjpdO9/39tuG8xtSPJat8jRaciYq+a817DX536hjtPdbMLmwD0PUZsVjudbi+d7F8Y1fv+NU+Z9mMXVvoeS+tZPoZv8icQ4AAAAAe383jvq6L++4vrcfACp1oNr/oDmLezi/IWOyIGKU1qk0Sdoovrc/7jgkPxt+T5Of49fvbDumRif/td06IFGuzIwrAzHmCotKks+V1nd3kZk81wEM1/r9cD4bTB/f+lolq0hcesBjAAMAAACAT3mHS23P5PKTg3I39bz4jdSJQETkZOEVp5Ppvrc/TjKVZZU+gBIHavGPahJOZ56XJuDueDEI4HP7zeMwPwDsxL9u8muX/Wn0B4X+/4fz2aD/eHQJlEbvDbAyNx+uphAprgAolsOZDQdbpkd6IpP/XZm0c7P/zYEXe5VFXAJdj93FBwsziW4fg3l8rpXPaYYBDAAAAAD7x3JhMnF5M4l+a03kTEcL7XeAvbrB9XdGHYg5/163/PgPn/N+C1TZgVr/D1zd6HS/tD8q8A8MnpKVufmSxGffaLF+fT1r/lfS5ql7CyUrMFSjB2F0D4WBwdKvL11Lh+e1OKAyW/L9uONx5cGnkj0YNKG+m7JH9T6OrVJerSWz6W260uTDK24dg68DGAAAAAD2rzMdLXJkfFwWBwZof4PoO/3d1HPpTnfJ0vyKnCy84nybNfm/NL8in/X2B5efHGSiG1BFBxrxPy0mDotByccb2vf2K52xrqV0kucnnWpf1D4ALuzBEDdbvly7lZmsdbXvVLoHQ//xt0pKSzXSzQung6jBiKgyXub3REQ+vHLbqevQDAMYAAAAAPaf7nQX7XfI0vyKiIhcansm4kFSXdt7/r1uOTO/IrfaGAgAqqUhAwDD+Q2ZHunZLKHiX20yn9q/fPVCoLP7TV2ZrZnqrrU/apPdRpf82XZejUEAm520nbq3EO5lYG4k7WR/qXAPBpdKGCVT2SBqY2u7/0Sdc1f6fjMNYAAAAADYn5bmV0Q8nj3ve/t19v+ltmcislXK6MJf/ijp3kFn23yp7VlYeklXYLyd/8rb99wHueIeEj4fAxpzL9QyR1XTAYByM1e7MmkZyKSlWFPfzSS67+0XEWcTzTvRWejj1+9I//G3nDyOqGuuyWhz9radRC+Wc3H3uph7MIjcifwZl5L/IuVXXeg5nx7Zuidcul+bYQADAAAAAIBqcL1k0U609BIDAfVnlrX2LV8SVZa7msdwoFYnfCzXGlk/fGDwlAznt2ZNu1hD3Pf22x1fZ/9rLXFzNr2LN4S2qXtIgrFcq4iUJnhdrnmubQ+TuoN+7yGhgxfaZ3TjY5eT/2b/MDdiNvv+zQunA50538gPiGYYwAAAAACwf9kzuGl/YxVn/4vcWnshZzpa5NbaC5H3PxCRg87mfy6KiG7EfGZgQO6mRCRVTJ6fLLzixQbGIsV9F5S5l0StZ3Zji16D7nSXZL7w77xr+2+tvZCL96eq2vaaRTh79vzK3HxJ4rl7aMLZEjTN0H47sahJUD0GX1YG2AMsrpUCKvch5mO7zf5jJqW7MuniqpeYkkCNYg8M2cl/m5bDGs5vSDKVDez7xB5trec9ah9H99BESb8xByRvXjgdmP+OeSwAAAAA0AhaQ//W2oti4pn2N4QOZugxXH5ykM5ZQ3b+5+pfl8Lf+zCAIVLMK/zzVx8FumpBROSz3n5v8wy6n8Rnvf1etv/8e93h+a/WMdRtD4CpzRrWA5tJLN9GYXxsvyZAo2ZA+3gNfKSrLvT3Im4Pvujql3KJ/uLm0eLkSOrStbMlgwBRq3jMe6Pc361Xe8OHTev/XW4Ao290tmSwQtvuwsyCZCobtHd0iohIx5udsvbdasn319dWnY49vrcfAIif+zf+J1PZwFz9aD6P6nMEn2EAqk1ncF8UEcnT/kZ+Bsz9rD1MfIaz/43jpLfW1q21F3L+vW6RtSW58v4H3h7Hg9yJQMsYiTyTyx6sYPistz8wV/EcGR8X2dz3IulJ+80//2D093K5d1AutT2r2gBezVYAmA+eK3Pz0n/8Lek//pY3M6F9b38UH9seV4rJhw9fux/ZDxmutt1M/o9fv+NFv9Hk+fj14p4FZtkrbb/+zFTEhrorc/NOlJayVwOUG8Awf0X93Uaayv9ORGRb8sQXvref1SAAiJ/7s/0ixST/v/63/58c/9+n5fj/Pu106cy4z7CbF04HwZ8vh7+Wr15gpSMA7OBS27Mw+S8iXq9g8PX9q1nKSIlIyUCS6zR5rit3joyPh5teX35y0JsSUrU+1wdq1fBtD9SbtcO1prvrJ97X9tsvAEvX0iV/jppV7DLfNtA1mX3FXn3hat8326zJ9Kh+5YLpkZ7wpXYs1yofXrmdKG5cXFryqtjeYpuXC5PFn8lHH0OjPhjKDWDo8ZgDGFElyly4LuVeztfXVkVnVvoW/31pv30s8/dvSH/u47D9Ps36oU4m4OeLL/G/sYy4WXI8/9//65FX/en/vP//kf/z/jQ3FgDswsX7U4mL1td8Kn+yXJhMiNVenwYxinsvFBO49uoLX85/5otscKntRZiINvcxcPkZ7kzHVt38y08OyuXN5H/Uproutt/ct0P7jw5gVNOBajZapJiIs5O2YcIqP+vMBqLN1v79YPz6Hedq0JcT248cZfb9lbn5cP+F6eNbP6MJaRfKACXPXwn/3x9eif6Zrkw6HARzbc+OZhrA0PipCedf/PI3kUkTV5PQvre/Ur395wKfjkPba/KlBIdZRiT/x9/xzICK45CvMUbb3drWGXlsrt+7vrff1trWmbD7lq98GoAh/mM/xn+4rdqbiNajvRc9fQ4yy0iZdfR9pfth+ORMR4ucf69dREQyX6w3NEeym75zZrO/hAMYT7a+V83yS1UZANipbvhwfkOmjxeTXPamrq586Prc/jhmSRCdWayJxbHcggzn3Z1haW9CO379jgznN2RgUOudi1MPSpW8XGk/cvV8m4MTUWVyTF2ZtEyPiEzdaw1cGRRbvnoh0FnwUYNF2m+c6TOeD2CY7MS5WTpBX9zbOzplfc3Nkgq+t7/cMekx+PYibCd7zOuwXHD7BV6kWEakP/exrH23Kr395wJtP3tI1P78m33n/tQN7871xpPVQO/dZkkg+t7nm6H9Gjd9mAWnsbK9ozO8h12N+1ExiPhP/Cf+A3g7/5X39+/S/Ircev8D50voLBcmE28bzwn/TH8UiIjM/axdMl/4sarc7i///NVHQS0GMF56AEA/cOOS591DEzKWaw1L6Lh28n1vf9wx+VbqZ7ftd2kwJm7DNaWzuKdHenZMrLtiYPCUDOcnYvdgSPzHpUTw58vBQCYt/cfnndgUWJP/ukmuSPSKEVdLi/g2gGFK954TkfhEs37d1fjpe/vLHZP5YCTi/ixQs3SRT7M+N56sBr/45W/k//m//w/5xS9/Ew6+aP/xqXyUfR3se8H1VTzp3nPhAJiuIul4s1NmvvnG2ft448lqYN+zKvfBx4GIyMw335A8RFVekl1vnyb7fUj6R53b/tzHAfGf+E/8B+Drc0K4ksFTP/7D597Hy1odQ1VWANibT2rCcyzXWpKodfWDy/f2RzGTtjp73jw+1wczfGn/Tpv92lxeQTJ1b0EGNo9DV4zE7cEQ/Ply4EpJppsXTge6P4euYtBBgOH8RMn9XUyiu7kZns8DGMzu9ON4fDlO+0XYpxUMuookqt2+rcQo97nnWl/ShE9/7mNp7+gM+5Am3ta+W5VjP/lJmARytc9r2812ixQTWK6eewCldOa5udqC+F/7Z57+3MeBj/G/ta0zoStfiP8AgFqq6ibAWh986t6C6Ixol8tWNFv79eHA3MjVTJb7UAPUx/bbA0g2e/NlJ2efb9aWH85vJcftVRia8NfjHRg81dBkuvaH4fxG2c2tdRWPmUx36SG6WQYwgGq+yOt9qjMO9fcuvgQnU9nY2XtmEsKXZ4m42Z96LD4lsqJm37rYf/T3WjpEz7EvCSwA8Z9n7R3nvKrvvlyYTLS2dW7bh8f1+G+X/FkubN9LyNlVwDusfMl98HFA/AcAvKyqDACMX78TJq6m7i2EiTadRez6A4/v7beZic6+0dlt7e/KpJ3eA8DX9m9t2LqdlpByUdzAStQqjIHB0j9rorpR1yEq8a/XQNuUTGUDs+2aRG/0S4BZ6srcG8Juv+53oQMBLu6BAdQyeeJ6Xy/XNnPgwld2MtrFz7Dokldb57+9o9PZJLrZf9K9dqJwq661tl9EmAUKeMTHWvQ+t7vZjkFE2AsAAFAVLz0AoDOHJT9bMsvWhzIzzdB++yXYTIjqigb9njmzvnicd5xKovvcfp2VHZeQdrWMlL3ZctS5NyX+41JC/87AYPzP1buv6Hk272vz93GDHI0aBPC9/QAqf8bwsc2tbZ0RX/fvHNurR1wfjLGPxWy/b3XEAQAAALijKisA9AVFZ9GXmwnt6guXz+03mbO2uzJpmR4R6RuVyOShbvRK+19OVEkWu//4lgQqtweDWpmbD/cEaHQi2p41vxMd9HClnI7v7QcAl5/xmqP9/q8mAQAAANAYLdX8x/pGZ2Vlbl6m7i14+dLle/tFiknZuFnZw/mNhs3Ybtb2F2s2Fn+JSNh3or7n8jk3aekr/Z6uhIkqxSRSTEYvXTsryVQ2qOc+Dea5nh7pkbFcq5T7/5vH5QLf2w8AaNzzBgAAAABUqqovEWbyyscXlGZq/25fKl1vf7kyKC5u5udb6ajd9I/d/nwj+spu/k6jSgD53H4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGorwSkAUE4ylQ3sry0XJhO0HwAAAAAAAHDbgVr/D6KSbyIiY7lW+fDKbZJwgKP03h3LtUr/8bdKvtc3KoGI24l039sPAAAAAAAAvKyaJr80Abd07ey273UPTYiIPwk4ZhFz/vfb+dbEeVcmve37K3PzMnVvQYbzG05eB9/bT98HAAAAAABANdQsiZRMZYPpkZ7I5Jupe2jCi1nEvg9i+JpEbKZBJF/slDw3jV+/41wS3ff2230/egXDLH0fAAAAAAAAO6pJ8kiT/yKyYwJOxN1BgGQqG0Qlnn1pvx6DiJ8J9GY4/z6qdPDO1fPve/v1GJplBQMAAAAAAAAap6Xa/2Bczf9a/b1aMQcxdjI90uNc+/UYlq6dlbgkun7P1bb7fv59tNvkuWvn3/f26zHstIKhK5OWgcFTMpZrpe8DAAAAAAAgVkst/lEzcbsyN7/jz1cyy7uezIRaJe2furfgXCLO5wR6M5z//WTq3gLtr7JKyheJiAwMnqIDAgAAAAAAIFYLpyBapclzkWISzqVEXDMk0H0+/7u5TlG/XG9399BE2K+6hyZkOL/h1Xl3uf3NsIIBAAAAAAAA7qjJAIA9o9ZOQmvtef29+WdXmMcQl0Qfv37H2QvrewLd9/Nfjib6x3KtMj3SU/Kr0QMxy4XJRN/obEUDR/bfc+Hc+t7+asRbAAAAAAAAQFV9AGC5MJmwZ9RWMpvVtQScfQy+DWL4nkD3/fzHMRP/WubF/DUweMqJGd3lkspjudbwnt7NQBPtrw7fV2AAAAAAAACgfmpWAqhcAtqs+e9a/X+RrcEI8xh8G8TwOYHeDOc/ir25a7kNXhs5CKCDeHEDRLpaZGVuXqbuLTh33n1u/35cwQAAAAAAAIDaqVnSSJOXZsIzSvfQhIzlWuXDK7fdSiJevRD0jc6G7VfljsOlJJyZbI5qt573gcFTYfLfqUSo5+c/7prspr77+PU7MpzfaNhxmfdwFB1kcvW8+9p+vXfjynKNX79TMojRNzrLAAAAAAAAAAAiVS1pdPPC6SCuFEUzJBDjEukibiafmyGB7vP5jzqW3W7uKtK4QQB7tYLOSNdVGY0cmNhP7S+3N4euYHBt8BQAAADA/hK3ep2JSgDghqoEYw325cr56ExV1z8QNHFuKzeIwQAG57+Sa+HLAEBcW8172PXkuc/tj7p/4/o+D9UAAAAAXPNZb39w+clB3lewq/ffS23P5Px73fLjP3xOn+Hc03eqLFGNEy1SWS1/nYXraskKPRbdGLRvdLbkuDQZa2IAg/Nf6bHtVA5La9brrG9zX4Z6HedOAxWNLkvU7O2P6y++rWAAAAAAsH89yJ0Ibq29EBGRy08OevXe7luuoVnan0xlg7mftYuIyNW/LnnVb3ymyfMzHS3Sne6SpfkVEZHw9ycLrzg/AdTn9tdTSzWCi538101lu4cmSjazNJNyNy+cDsx/R381OlCayWebJmaXC5MJ/eVax+8bnZXpkZ7wOJaunZWla2fDtg/nN0p+uZz89+38l6Mb05obG0eJKqPVyOT/+PU7u96QtpF9yOf228cxMHgqPBb9r2v3LQAAAABEufCXP25733f9Pexu6rnM/azd2+T/3M/avW2/iITJ2zMdLXI39dyLfuO75cJk4uL9qcTb+a8SP/7D5wkduPvB6O9pfx3v3c96+4N//uqjmubGW176BjWS/5r0V5rMNWmCeji/IeaB6b/TiBvcTj5HHVvc30umsoE5mNHIDmMeg08J9GY4/7sRl5DuP/5WyUqNuFUbtboGUclzu91x+3y40Id8bn+541BdmXRd+wQAAAAA7MZnvf3Bg9yJ8P3cpzJAOvt8aX5FHuROBA9yJwLfEtCaQPet/ebs/6X5FTkyPs7NhH3BXMEgInI39Vzupp7LP3/1UdXv4QNVDzjXzpYMAsSV4ogaHLD/bj2ZiTUdpFDdQxNhMnos1yrD+dJBi0a12ewwUee0kgS6HlOjNxL1+fxXqrgKIBtIflbGcgvbNnjtyqRlYPN+0WT1cmEyEXXD1+sBaji/Idpe8zrpNXD9Qc6n9scNYpQrGwUAAAAALrzLmEksEZHFgQERecWL9n/W2x++c58svCLz969vtt+f8z/3s3ZZml8JE+g+td90svCK6JTJu6nnclKyASvg68/X/uNb+5cLk4mLInJRRCRfjEVnOlqKKxiqfAxVGwDQJKzOutUErs527sqkw5+ZurcQbkqr4jYJrtcJ18Ss3SY78TYweEoGBt3rND4n0Jvh/O/mWO2Efrm+n0xlg6iBnO4hqfqHYLHfbA3amedaa+drXfqlwXTN2rEf27+XFQzBny8HLm3gDQAAAGD/0eS/iIiW3zjT0SInC6940fbi757J1b8ulQxg+HLuRUT0/IuUJtB9ar+uXhARufL+B2Ef4n23PnTljt7D2pd8Of++t78eXmoAYHqkJ0we6yxyTS53GTOZi8nNrQSnzsqN0qiLs3TtbEkiVjfeXJmbD4+zko2OG6EZEug+n//dfrjZx2En/3c6zlrUtNeBib7R6NUJeo8P5zdk+rib94DP7Y+z0woGAAAAAGg0TZzfWnshl58clMtP/Hk/1/bfWnsht9ZeyKW2Z5LuHZS7KX/aLyIlAxg+zd62V47cTT2Xk4WDIvLM63tCB8bOv9ctmS/WnU9Ev53/KmGW7/KN7+1XF+9PJaS3PzizeQ/P378u6d7BqkxcTdSqo0fPWp6Q6ZGeMOHp4g0Q1fadVidMj/RI8vyVhh5L8OfLgdlOTairvtHZ2MSyS7OIfT3/lXwwx90Tcd+z2dez2tcsmcoGWwnmjZJVJOaqEnMjY9c2kva1/WYZr6hyP/YKhq5MOvyai5uRt3d0hn/ueLNT8n/8HaPuNZT74ONg7btVuT91w+vznExlg2M/+Ymsfbe67Xvra6vM3gA8uIeJ/8R/4j8AEZF//uqjIPPFulxqeyaXnxx09j42S+coHcQQcb/krb5H3k09L5n57NPeC834PGQOanSnu0REnB8EMFfyiIh3KzB8b7/SEkAnC6+UDI5V41gaMgCgapHErEXbzXYXZxg3vmb+btrvUwJdS6HouY7rRy4lbSsRd03KJf7tmf7mNazV8WsSfWDwVJhgNvuJrsxwdRDP5/abe3LYKxi0HJAObLgYO83jmL9/Q/pzH4cJIBGRmW++ETMx5GKywm67bwmVZmr/+tqq2InEmW++cTLm2F/jRQv7+YWX+E/790v8j/ocIP4D/nuQOxFo4s3lgYty7fdpAKOZnoHs5LPS/RhcTkZH7eEh4k8JHd/bbzMHAYorYqpzHAcaeVDFRJY7NcSXr14IKtmHwEwq+sCc/Rw1gJE8P+nV8RQ3i65vv4lK8uw0a797aCKcsW0rzvLe3tfsWf4l/bOOG/8ODJaWi7I39h7LLTh7H/jcfl3BYA+WauJ/+njpCgZUz8aT1SDdey5MnoiI9PafCzQR4ePsSt/bb1r7blWO/eQnIiLObQI2f/9GyZ9b2zq9fXHR4/nFL38TzsS1k3Gu9iXf2w/iP/Hfv/hvfwYQ/2k//Pd2/quESHFDzt1M+HOt/eJp+33n2x4SqmQjWtrfsM8ycxBJpLiyp5rqPgAQV4qjoZ1lM/GvyfFydPbtzQunA9dWAfg+gGHP/hcRSfzHpUTUqoZ6DQKUK99Tia39LqKvSyNm+e/EPladfV5csZB2PnD62v5wL4/I/ra1N8ZAJi0id2Q4nw1cH81eX1uV9bXwxX3bi5gLNPGT7j0n5uzJqGSKyy+PUQksu/0ul1GwZ3/qudbz7rK4c+4jTZ5E3cuu3bvN1v5KEliuJ6+WC5OJuATocsHd8+57/Ndz35/7OPAx/kf1HVf7SzN/BhD/if+Ijk20Hy9rcWCgpDwTEHe/mgMY+vvPevur9j5c9QGAnUYZlwuTib5RCczZrY3+wDXr5tt05vDUvYVwJrduJupMR2mSAYxyH1hRmwDXehAgrpRVpcy/q2Vn7Lb2jUrgwoe0Dr6Y9eftGvPJVDYYv35HBgZPFe+F/KxT/cUcQLKPQe9bvRau1s6PGrzQ+7TYV4plo4olgtwbBND4n+49V+aeLq0R3ej2aluP/eQn4YujvnBpItqHl0YzgRX3stve0elNUkX7tXksUbWhXdTbfy7w6UXdfG6z710z/vtyH0TxIXllXgO9l7f6UfH4fEhE+5ociRu4aO84583syah+oe33Kf77xhys9i3+m/dBudULrvcd39tP/Aea5HnCSNT6WnoG7rl4f6pq/aiqAwBmAi4qYWveHJr4dOGmKJf41/YN57PB9PHi91xKfiZT2aArk942s9luvznoYm7E7NLLe9yg0HJhMhGVfGj0XgD27P1y4mq2u7KXgZ38t/uP0kEwX8rQaPJfj8/FjXN3c/71HnF1A+Co9iRT2WDmm2+sn3EjmWi1t6RNpbMl3Rm0iDsGczDDp/bbL75R7IGYZMr91S/evbBUwOUBsbjY40Pbo44h3XtuWx/3aRCjmfiebCNZCPj1OWwPZOj3GMAD3Hf5yUG5/ITzAHdVfQWAOVO+Gi+ctVRus+KoNm5fBZBt6CCG7+2PU8kGp7VO/mviYGVuPtw41m7jyyYnXKCb5laSfDa5Vkaq3HH42m6fzv9u+76L9wNLfN1sv+vHFTeg1WyDFD4ei8/nP6rtPq1MAvYb875kkBoA9idiP1x3oNodfjifDSRfTOB2D0lJgrr4+7NBo2dul6Mbt9rlcfTYdBWAbjDaPTTh1IOez+3XAYqdNofezcz7l7G1UmJ7sj+q1JKLM7IrYQ/YFUsrTUQesyaq9b4ev94auHLcccfha7t9O//N/zDn7yZavrefh33QxyZLSkEA4HMAAABgN2q+gepYrnWzXnUpFwYB4toX1zb9eTthV8mMddpf2bGYbbPbZS7nr8fmv9oeu9xN3Oxr3x7+d9t/9O9oGRpNRrtQjqbcsYhslc7xpc2+nX8AAAAAAAC4qeZJ1HLfdyHpvJu27fbnaf/LH0ujE7QunqtG9R+X+9BeN6h0tc2+nX8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJpYglNQXjKVDeyvLRcmE7QfAAAAAAAAAOCyA5yCaJo4nx7p2fa9vlEJRNxOpPvefvs4TAxgYL/0H/o/AAAAAAAAXgaJpAjJVDYYy7VK//G3pCuT3vb9lbl5mbq3IMP5DSeTcb63X49BJG4AY1ZESISiefvPXttvDxhwjwAAAAAAAOxvJIcsmjwfGDy148+OX7/jXBLd9/abx+DzAAboP/VufzKVDZaunS35ub7RWe4RAAAAAACAfYzEkMVOou2ke2jCuQEA39vv+wAG6D/1bj/JfwAAAAAAAERpqcf/JJnKBvYv106Etms3yXORYokOF47H9/abKkl+7ubnsL/stf+4ch+8bP8n+Q8AAAAAAABV002ANaGm5SxMPm1Ei9rTvrKXAYy+UQnoR9jrAJjGoqVrZ6V7qHF96WXbvxVbSf4DAAAAAACgqGYrALSUxfRIjwwMnpKuTLrk1/RIj4zlWsXF1QDldA9NhL8fv34n3JCT9gP+0sT70rWzXsUkvX+1/Stz81xMAAAAAAAAhGoyALDTJpYiIl2ZtAwMnnJmEEBnzJoJcpHyCbXh/EbJ36X99cUABqrRf+xZ9y6WxYprv0jpqhlm/wMAAAAAAMBUsxUA5ZL/JpfquEclzqKOQZPqY7lWpy6mz+2vdADD/L7vAxiovkr6j/6M9p/uoYnw5xpdP3+37Tdn/ru2oTcAAAAAAAAar+oDAMlUNpge6ako+a9cm3FrJ+FMS9fOhsdm72tA+19OJQMYS9fOOjsAA7f7T/fQhCxdOyvTIz3SPTRR0n92E69caT8AAAAAAACwkxYXGjF1b8GZE2LORNcSG1G0fIhrM259b7+2vRzXB2DgZv/R2fJdmbQsXTvr3QCe2X7zz41etQAAAAAAAAB3VT1hVMkKgO6hCdGfMZNdriWwdC+DKMP5DecTbr62X1eDjOVaY0tEjV+/48U1gNv9R6S0hr4LyfRK2m/HUxfjJwAAAAAAABrvQLX/weXCZKJvVILpkd2V1XA1eaUJOC07M3VvwavEs4/t17YN57OBSPQqBpL/qEb/sUuPuTCT3mx///H5HQdTuQ8AAAAAAAAQ50Ct/uGpewsyEJO4Gsu1hkmt6ZEe6Rudde7EJFPZwJwZrO0dyKRlOE/97XrxfQAG7vYfl/YdKRdHJaJE2sDgqW0bBAMAAAAAAAC2miVRtfxMuRIWK3PzMnVvQT68ctuZZG6l7Xa95rY9gGHyYdaw7+2He/3Hrq1vf9+l+7pc//clBgEAAACAT++Qcz9rl6X5FXk7/1VCROSz3v7g8pODXrx30X7s9/v3bup52Hd8a3vU16vd72u2AmC5MJkYzmeD4fyElKtD7yIz+T9+/Y70H39rV+WMGt1xdhrAKK66kMDFIOp7++FGH4pK/pdLqLsW+En+AwAAAEBjPMidCLrTXbI0vyIiz+RyKutV/oH2Y79KetpX7qaeb/9i6kRwa+2FVGsQrKWWJ30s1yrTIz0yMHhK+o+/Jf3H3wq/r2U4XLow9qa549ej64e7WLLIZA9g+FYqxPf2o/F0tn8l/Wdlbt6pPmYm/7X95i/X4w8AAAAA+K6YfBY509FC+2k/PHCy8IqXEyWXC5OJt/NfJW6tvRD9dWR8XDT5Xy01WQGQTGWD6ZGeklnzXZm0rMzNh7P+Xbwo5sxzs63Tx7d+RhOFLs5C930Ao1kGYODGvdw9VLr6KCrJb/elRt7P5fq/S+0EAAAAAPtd5lLbMzn/Xrdkvlj3NgmX+SIbXGp7ESadj4yPy+LAAO2n/fCkDzXDcVx+clAu9w6KyMGqHlfVBwCikv+qK5OWsdyCk6V/kqlsYK5QmIrYeNM+lukRkal7rYErm9L6PoDhe/vhTtAfzhdL6QznN2T6eHFWvb0HgIsfEHH9X1cFsAIAAAAAgEs0+a9J27up5yKprRIuvs7K7U53eX1daD/2ayzydd+Iy08OyqW2Z3I39VyOjI/Llfc/qOoKgJZqn2w7+e9rCRdNxI3lWmPr/3dl0iVljRrd0Xc/gNEjNy+cDuI2nKD98FVUsF+6dlamR3rC77u2ekfbVkn/BwAAAABX3r0u3p9KvJ3/KvHjP3yeuLX2QkREfjD6e6+Pa2l+Ra68/4G3Axi0H/vV3dRzSaayXucKa7HypWorAOKS/yZzVquISPDny0H30IQzN/PUvQUZ2Gy/tt3ejLZ4fLMyfv1O2Y1qG21g8JToBsxlBzBERPKztB9NqVz/cVkl/R+1lUxlg/n7N6Q/93HJ19fXVr14AKX9AED8pP0A6umz3n7vJ+YtFyYTF0XkIu2n/fCOuRJp/v714gx6jzYFNttfCzXfTWM4vyF9o8WE+dS9BRnLtcpYrlWYtV195qzh8gMY8fX1aT+aSVz/8f3+ReOTE7Sf9gMg/tN+2g9gy8X7U4nLTw7K5ScH5dbaC2q3A6grO3nuywbSulqh1u1PVLPBIsXa7FFJqvHrd2Q4vyFjuVbpP/6WdGXS4ddcGY2xHyqjVjRoQs6sJ077aT/cDKJaO9/sPy6tOtpL/3e1/c3Wd6JmHyrXZyHSfnAPZ4P2jk4v+76ISFTb6fv119t/LvD5GtB+EP+J/430WW9/cKajhfItAOCIqpUAWi5MJpKpbNA3OitjuYXI8jhjudZwU04Xk1hme5KpbGAn34bzGzIwWHosLh0D7Qe2+o+d/Nf+U9wQWAK7z/nS/11tfzNbX1uVci9ltJ/2w634bw8gra+tSntH52YfcncZsD5LT+V/V7b9xP/6uD91I0H7aT+I/8T/3V+HWpexAADs3oFq/4NjuVYRKSb4zU0th/MbMj3SI9PH3d/g0t6Q08eHH9qP/fzwv1P/0QEk2l/ddmuCthlm6KV7z217MdMXL9pP++Fu/I9K/vjcflt7R6dzx9Rs8R8A8Z/4vzfFWf/PRStNM/sfANxR1QGA5cJkYjhffEE3Z98WFTdq7cqkNzfavSPDeXdH4aNm3yrdzNjlDzPaj/2M/l9/ZoK2vaNTjv3k42Dtu9XwBUyTQz7M6Is7t77EHNoPNA872eNigr2Z4j8APy0XJhOtbZ0x32uO9ic92Mjy4v2pBJu3AoCbarIuy07+64aWfaOzzp+QZCob6CoGEf+SzbQf+xn9v/Hm79+Qjjeja68CQK2le8/J+tpq+Evjp/7Z5fgfNXvVp4G75cJk4v7UjUT+j79LEP8BoPpxlrMAANirqq4AiCpdoZu16oaWrm38G8Xcv6BvdHZbW7syaRnLLTi7goH2Yz+j/zeGbl5ml24RoXY7gPrwffVIdOmrIjOJ7sMsUHu2vw8zcAEAAIBmVbUBAJ25apau0OS/ydW623oM5gDGytz8tuNTxSSdW2WMaD/2M/p/Y9nt0AEBEWZ/AsBuY2il3wMAAACAnVS1BFD/8bdK/qylgMyBgaVrZ2Xp2lm5eeF0YCaIXGEOYHRl0jI90iNx7TRn6tJ+2g/6D/1/i5aDsH/RSwEAAAAAAOqnqgMAU/cWIr8+nN+Qlbn5khmtrirXTj0O2k/7Qf+h/QAAAAAAAHBd1WZj7nU2v4s1rH09BtqP/axc/1kuTCbivu9D//eh/QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+CLBKYDLkqlsYH9tuTBJv+X8AwAAAAAAANjBAU4BXKSJ5+mRnm3f6xuVQIRENOcfAAAAAAAAQDkk8OCcZCobjOVapf/4W9KVSW/7/srcvEzdW5Dh/AZJaM4/AAAAAAAAgBgk7+AUTT4PDJ7a8WfHr98hCc35BwAAAAAAABCjLok76ohjN31l6drZin++e2iCvsT5BwAAAAAAABChpok7TfxrORFT3+isiDAQgNL+spvks0ixHE3f6Cz9iPMPAAAAAAAAwFKzTYB3qiM+PSKbdcSzAclDAAAAAAAAAACqq6UW/+hOyX8Rka5MWgYGT8lYrjWyRBAQpXtoIvz9+PU74UoScP4BAAAAAAAAlGqp1T9cLvlvqmSzUewfZoJZpFhiJs5wfkNEKCPF+QcAAAAAAAAQpeoDAMlUNpge6ako+a+mR3pYBYDIRHJUP9Kk9FiulZPG+QcAAAAAAAAQo8WFRkzdW+BKIGTPQjctXTsbJqXtjaXB+QcAAAAAAACwpSEDAN1DE+Es4u6hibCUCKCz0LuHJmT8+p3Yn9P685Sf4fwDAAAAAAAAiHag2v/gcmEy0TcqwfSI7KoMEIlE2H1hOJ8NRKKT0MP5DfoM5x8AAAAAAABAGQdq9Q9P3VuQgZgBgLFcazg4MD3SI32js1wJRNJNonXFyNS9BZLPnH8AAAAAAAAAFahZEi+ZygZjudYwgRhlZW6eMiKI7T9L186G9eiXrp0Nv9c9NEGfqfG5t8+5nvfd4BoBAAAAAAC4S3NANnI6zSXRiE5Ep0Kl/UaT0N1DE+HvGTiq/fmPSv7bX9sJAzUAAAAAAADuSqaywd3UcxEReTv/FTmcJnWglh1oLNcqw/kNGcu1hl+nfAh26jci22ef62oA8+vJVDagL9Xm/Ou5Hr9+R/qPv7Wnf6tY3ku4RgAAAAAAIBIz0N1wa+0FJ6GJHajVzTs90iNdmbQM5ydKygAN5yc464gN+HGzzLUGvYhI3+isTI/0bP5eAj4Yqnvfqu6hiZLBO/MaVIJVGgAAAADQ/O+Rl9qeyZmOluJ7ZLpLfvyHz3kPRMXMvMGD3Ing1toLufzkIJM+6+hk4RW51PaME9HEqj4AYCb/1crcfPjn4kxuZgWjtM/slPjvG52VpWtntyWhzYEA+lT1TN1bEJHiip3p41srMPb6IQ4AAAAAaL53+WLpkBY5Mj4urW1vJiTPecHefNbbHyb/76aey621F3KZQYC6ufzkICehiVV1ACAq+T+Wa92csS0MAqAiZtJflas/r8lqvPy9W44OwDCzHwAAAAB4hyzOGG4p+RrvitgrTUDfTT2XI+PjIu9/QL+q032s5/6z3v7gTEeLvJ3/KvFZb39w+clB8j9NoqWancZO/o9fv8MZRkVW5ubDxH9XJi1dmXSY9Cf53zhjudaSexoAAAAAANviwIDM/aydE4E9eZA7EYgUk/82EtD1YZby0uuB5tFS6//BcH5DRIqzuc3yLUvXzsZu9IH9Zbkwmegbnd3WR7SfmKVnzGS0WaaGD4TaMPfvsM8/AAAAAADh+/v8CicBe/J2/qvEcmEy8Xb+q8Tb+a8SiwMDYTIa9WGfb85/c6nq1bQTuAODp8LZ29MjPZEJXkCkOAigAwHmagDtO91DEyUrSqbuLchwfoPkf430H39r29dY0QMAzWvjyWrQ238u6O0/FyRT2fD3nBkAIP4Du/FZbz/9By/t1toLTkIdLBcmExfvT5UMvnD+m1NVE6c6o38s17pt5nD30ERYQ9ycRdw9NEECF5H9aGuD31kZy7XKcH4jHFDSVQH0neqd87Fca5j4102X1fj1O5x/AGhiG09Wg/7cx7K+tirtHZ0l3zO/tr62SuwHAOI/ENYOj5olfLLwCv0Fe6a15++mntOXgCo5UO1/cCzXKiLFBGHUpqLFxCJlRFCerhgRKZYBsmef64AAqmO5MJkYzmeDMSmurNhpQ2DOP6JeAHhBRDX60fz9G5LuPRfGpt7+c4GdlLg/dYP+VeXzrveunfyxtXd0ynKBcwbiP4j/zaK1rTOxFePjZ/4T/xH1DnlRRC5u/lk3DxUp1hK/yCnCHl28P5UQEXmbmANUTVUHADSJKBK1cetW+R9dBUA5IMQpbgJcHCjS2edqZW6e0j81eoDT+9fezJvzj0r6j0ix/7R3dMqxn3wcrH23KiJbSUVe2lEpTfa0dxSTPyb7z6jO/ZvuLU36xJ1nzj+I/yD+N6+oe5WkPyp18f5UgqQ/ALjpQC3+UTv5r+V/zM1cSf4jipaiMfuJJpvZNLo+OP94GfP3b8gvfvmbbS/rvLSjkvg/f/+G9Oc+LukzxJ/6su9Vzj92G//zf/xdorQPcW6ws+XCZKK1LXoFUrlZ6QAAANhZ1QYA9OXQTP6bdcK7hySYHumRrky6ZCCAWcSwmftH9I3ObusjXZm0jOUWZDifDeg/nH80npkc1KX7ZozX8hAkgbCTqP5j/wx9qTZ2iucM4mGn/hOXvAVeFitIAAAAXk5VBgB01raZOKxkk1CSh7D7kVl73lwlYq8MKPa1OyShOf9wQFQfSKZK+8b62uq2rwGVPBOY9enh1rUBAAAAALivaisA+o+/VfJns+SPJg+1rriuEugekoAXS5jM2vNdmbRMj4j0jUrkst+BwVMynJ/gpHH+4SAzrhPjUa2+BAAAAAAAdqelWv/Q1L2Fst8fzm/Iytx8yaxic0YxICLb+khUHwLnHwAAAAAAAMDOqjKrrtzmcDpzr5Kfwf62Ux+J+z79h/MPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAECFEo38nydT2SDq68uFyQSXBgAAAAAAAACAvWtIol0T/2O5Vuk//lbJ96buLchwfoNBAAAAAAAAAAAAXkLdk+zJVDYwE/9dmfS2n1mZm5e+0VkGAQAAAAAAAAAA2KO6JtjN5H9U4t/EIAAAAAAAAAAAAHvXUu//YSXJf5HiyoCxXGvsPgEAAAAAAAAAACBe3QYAkqlsMD3SU1HyXw0MnmIQAAAAAAAAAACAPWjhFAAAAAAAAAAA0HwO1PN/NnVvQfpFKl4F0D00wRUCAAAAAAAAAGAP6rYCYLkwmRjOb8jUvYXYn+kemohM+rMRMAAAAAAAAAAAu9OQEkArc/ORX1+6dlaWrp0N/zyWa+UKAQAAAAAAAACwB3WfWa8b+o7lWmVg8FTsz63MzUvf6Cyz/wEAAAAAAAAA2IMD9f4fLhcmEzoIoDTZH/WzXCIAAAAAAAAAAHavrgl2TfybZX5EirX/SfYDAAAAAAD4z5z4Sb4HABprxyBsz9Z/GXbiX0TY9BcAPH+gj0MsB4D9+VlA/AcAPhfupp6LiMjJwit8LgBAgyV2Ct5RSfvd0AS//e9o2Z9KBwV4sQAAtx7u5+/fKPlaf+5juT91g9gMAPvExpPVgPgPALwXmMl+ka3kv2IQAAAaq6Z7AHQPTchYrlX6j7+17XtdmbSIzEb+vUoGHbqHJOADBAAapz/3MScBAPgcAABAThZekUttzzb/1FLyvbup53JSsuRwAKBBdhwAWJmb30zW781wfkMkPytxyf6Vufnw95X+f8y/AwAAAAAAgMa6/OTg5n85FwDgktgBALN2W1zCvW+0mNSfHumJ/P70SE+Y1NeSP/aIb9+oGLVDZ2P/LQCAW9bXVqW9o5MTAQAAAOxjt9ZeyKW2Z3Kmo4VyPwDgoLIrAMZyrWGSP4om68v9jCb1o5L/IrLDgEA8PlAAoHGWC5OJZCobrK+tcjIAYJ/iMwAAIMLMfwBwXWwSPZnKBmO51ti/OJzfEJHiIMFOhvMbJOwBoAklU9nAXAWwvrZKvAeAfaS3/1xA/AcAAADcFbsCYLkwmRjOZ4Ny3xcRKfcz9s8CAJoPM0ABgM8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAnyQ4BQCAl5VMZQPzz8uFST5fQN8H12AfXgfOP+j74Bpw/gH6PrgGbjnAKQAAvMwH7ljuRyVfm1l8JJ8Utn8oi4gclnX5ujDDhzPo+6j7NeDFoPbXgvMP+v72vk//J/5w/jn/IP6D+NNonAgAwEt/4Krbc9/Lkdda5NM32uRk4YdyPvO05O8cO/J68QP61nTCxePhYQ37se/72P93ew1cPe/Ncj+czzwNz//Rzla5OnfIu3vAvA+I/9hvfd/X/l/JNSD+cw8Q/0HfJ/5DpIVTAADYC02+fbu6IceOvC63574XEYlNgIqIfD69LMeOvC43L/w8cOnh4eaFnwdjuR+J/rLbnkxlA/3109SxgKtP32+Gvl9p/2+Wa4Da0fMf9wLs8j1g3gs7xX+uNJqx75fr/81yDcA9QPwHfZ/4v98xAAAA2PVDgj7Q6AfuzOIj+bowk/iv1L/JycIP5bCsi4iEyTn970d9Sfl8ellmFh/JzQs/b/gDtTmLWH/9Nv9Qvl3dkAe594JkKht8eqYvOJ95Kvrr17nD8umZvsDF68KLij9936UH/nL9P+rvNbL/7+UaMPun9r4uzCROZ16Vq3OHvIn/dr86n3ka9v9Pz/RFxv+bF34euBj/7c8BeqTbfd/FfhPV/12L/3u5BsR/4j/xH8R/4j+KGAAAAOzKcmEykUxlgy8fvxF+7fbc9yUlRE5nXhWRYnLu8+llOdrZKr/NP5SZxUey+PiFfLu6ITOLjxq+zLAZZnKzgsHPvu/CS9pO/T/q/jz37jtBI/v/Xq5B1DHQm6vnsKx7Gf9tvs/kYwarP33fxWth938X4/9ergHxn/hP/Cf+E/+J/8T/IkZEAAB7esgUkTB5eONvf0/8NHUseCjtcljW5chrLbL4+EX4QawPFiLFkXpNQjdqU9RkKhssFyYT5959Jzja2Rp+/ZNb04kHufcCnUV8OvOqfLu6Ec7e+KgvGb4EHO1slWNHXpfh/L8a9iLDPgz+9v2H0t7QfrNT/49qmz70N7L/7/YaRPXzn6aOBWzIXF0+xf9y98SnZ/oCnUXmevy3208dbn/6fiPjfyX939X4v9trQPwn/hP/if/Ef+I/8X/LAT6yAAC7pYk3TR7as8r1w/fb1Q1ZfPxC7Id980GoEbZmEYsc7XwaPqgVHzz/W0TiZ3Kczry6eUwbIvJIlguNe5A2Z3B/1JeU3+YfisjOKxg+6kvKzQs/Dz688icnHoLMpK7Zxz4pbH8pECnO+GjUA9xe+r75sK99v5EPzTv1/6i2fXqmL3Cl/+/mGkTRvqMvPS6+/JrXyocXYJ/if5TDsi6SygYiT72J/7ZKZ7C6Fv+jPgvKxX+X7gkf4/9O/d/1+L+ba+Bb/Lf7O/Gf+E/8J/4T/4n/1cToNwBgTx9OOkNGZ5wsPn4hD6U9fEDTn7Ef/l16yBTxcxVDs6xgsB/4zRcZV1cx+N73d+r/Ue399Exf4Fr/r/Qa+DLTJ3YQzOjjrgyCxb2E+XQPlDsGH2ex+j6DVY/Bx1mszdD39Th8iP+7uQY+zvQsSYLGxP9aJod2085/f+0fcrSzVW7PfS/Ef+L/fon/zdb3fYz/lVwD4n80VgAAAHZtuTCZ0NkC+qCsSSn9EHb9AcjnVQzNsoJBxL9VDM3Q9+P6f1R7z737Tvjw71L/r+Qa+Jb8jxoE0wG94n3w1HgJPiwzi68GLiRBi3Fn3bt7wH759SX+R2mGGazLhcnEbSmeU19msTZD3/ct/ld6DXxN/hQ34ywmoTWhuz3+vy4zi32BS6VciP/E//0W/5uh7/se/+OuAfE/HpsAAwBeytHO1vBhUz9wXazxaT9oXp07FD7YLz5+IUde2/pIfCjt8nVhpuRnoo6lkXsY6Ia/IiLfrm7I14WZxGFZF539/+3qRsmSYP397bnv5evCTGLx8YuSWU2NeWmXcJOmo52tMrP4SB5Ku/xX6t/C49DjO3bk9fC/OqNpZvGR3Lzw84ZtbuZj34/r/1HtTaaygYv9v9Jr4Itm2IzcPP96P/r0AqYvjj7E/7hzf1jWRWd/uh7/y12H05lXw+NwOf43S9+Pa68P8b/cNfCVr5vR+ngPJFPZ4Ny77wT6DEH8J/7vp/iv/Z/4v7/iPwMAAIA9PTSczzwNa+yZD5LLhcnE14WZxENpdzoRt1yYTGjSx55FrFyeyTGz+ChMnouUn8FkzuDQY2n0MW2tYnhj24OPipvFNLP4SBYfv5BvVzdkZvFR3Teh9b3v2/0/ri+4XMKrkmvgQxzVh3nt5zOLj+Trwkxit4NgLry46/nXvuXji5gv8d/mW/yv5BhcjP/N3Pd9if+VXgNffV2YSew2CdroNv86d5j4T/zfl/Hf975/429/9+r5v9JrQPyPRwkgAMCuLRcmE1clG4gcCkvQ2B+4y4XJxLInx3O0s1WOdm7NjkmmsoHLM7n1/B+W7+Vo59YKBnvTqYebPxN3HI2u37hVh76YzNX6qycL7ZuzmLbqsEbNYpLUsWDx8ff0/ZcQtYTU9RqmlV4DH+JotUp5NXJDs6j/rw/nP+7lK5nKBlpWxJeZfBo7fYn/5Y7h6py78b+Z+74Z/4u/86P/N9M12Gspl0ZvaGmWryP+1/deNeugE//p+y8bO32L/80Uf+oV/1kBANTwQ/mfv/oo4EygWZkfNvrA6ds9GjWLWD9IXZ/J7fsKBn1oM1cxmG0XcXcWk+993+z/ccfnQ/9vhmvgeymvZqIz93yexerrDFaf4v9+eLZrppUMPvGllIsmntWxI697f+5/nTtM/Cf+78u+71v8b9ZrUK/4n6j1xZn7Wbssza/I2/mvEiIin/X2B5efHPR+dgSwU9+/m3oe/ln7P+p7DS61PZPz73XL0vxKyfe4HjD7iYjI+cxTuT33vXeJRDuJa65g8OHhX9t5OvNquOnp4uMXJcv5fTkWn/s/z2SNvX91M2Zzw0FzRre9GaEdp+I2cMP+6ku68Z3e1z5uhPfT1LGA+I/9SgfcXY//5sxzEZGrc4e8HYQ3j8OlTZV3237z+d+n+G8fg+vxv1n6vh5LM9y3Pl+DRsT/uq0AeJA7EfzzVx8FZzpa5FLbM+dHVJOpbPBZbz8zuPFSbq29kJOFV7z8QND+/yB3Ivz1WW9/4Ev7L7U9kzMdLST/UZbPs4h9X8Gg59/3VQzN0P8/PdPHs06Dzv9eNiO34xT3BrS/+D6DlfiP/X4P+xj/fU4iKt9nETfDCgbif/37/7l33+H534FrUelm5NWI/3UtAaSJuDMdLc5fBE0eihQHL3QA40HuRMBySOzUf3T2/4W//FHupp7LZ7393vQbu/+bXL93gb2+uHxyazrh2wuMJg/NTXTtQQwdCPDheI52tob1DrXNLu/D0Gz9nzPRuPPPIBiq0Y/0l/01n56fzX5u/xnYL3yJ/zoBxWc6i/jDK3/yOs7YG+L6Fv+VL/G/Gfq+9n9fJwE1yzWod/yv6SbAy4XJxI//UPq1jSffBYsDA84/RF8UkYsikixkg0ttL+RMR4v8YPT3Io633XyI1vInP/7D5zw417n/vF3Y/EPbm9tebHxiz5730ZHxcWlte5N7AE0bbzS2+L4Pg1nfMHx52fwZSpxgP7A3IxdhEAz7i/bz8LNsc0NOypRhP94Hrm5Gu1yYTHxpzKBvhnvUt2NoxjroPsR/u+/z2dT4a0D83x06bBMyZ3B3p7vCJK7+/mThFeeDlTmAISKS+WKdANuA/nNkfFzMATtfyufwsgj4FXNEtvZhINGJ/db/owbBzAE9s747ZwwAmvt5SERK4r/5Z5fb6tu51gTi0c5W7+qI+75/gX0cN/7298TNC6eDD6/cTvh4n/re/33c/8L3axB1Lx878roM5/9V0/h/QNB0fF7BsJV8fi7d6eLmrUfGx0W+GCSp2wC+zpxvln6iQf9u6jl7F6CpP7PMVQzAfuv/VyUbiBySo53FDb3tRL+uhgEANPfngS/vNL6/ay0XJhM3RJqmBrqPeRIz+b989ULQlUmLXLlNnqFOx+DzLPpmzQnapchqcZwklOCcz3r7A601353ukh+M/l7SvYOsAMC+YSb+9T4QEcp5AUATx/3zmafCfgwAANT389fX5LmInysYzPMeJv9FJPEfl3gGquP519+TZ2vsfXzjb39PiIgEf74c1Poe4EIDgKMe5E4EIuJF2S4AAAAAQH2ce/edwNcBABERM/kvwgAA9hdz8DH48+WgHvcANxgAeOCz3v7g8pODDAQAAAAAALwtk6wJTxGRlbl5SZ6/wjsu9p2bF04H/cffknqtguEmAwAAAAAAAFAX5iCACCsAsL8kU9lg6dpZqec90MJpBwAAAAAAAFAPK3Pz4e9J/mO/sVfumPdDrXCTAQAAAAAAAABQB7oKhjJYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8EQylQ3MX5wRwG8/TR0L9N7mbGA3nwOcCaB57mnOAoj/APEfzeEApwAA8DIPB2O5H5V8bWbxkXxSiH6AOCzr8nVhJsGZA9y9p89nnsqxI6/LzOKrwbEjP5IPr3BeUNlnQbn4v1yYJPYD3sT/R0L8B/EfIP6jeRCIAQAv/cCvbs99L0dea5FP32iTk4UfyvnM05K/ow8Vn9ya5vMHaOC9G/VS/umZvvDr365uyEd9Sfl8elmOdrbKsSOvy3D+X968xP80dSzQwUY9XhIQtX1p1Ph/tLNVrs4dIv4Djn8GNGv83+lYQfwHiP/E//2IFQAAgD3R5L8+KPw2/7D4EBGT/BcR+Xx6WT7qS8rNCz8PPrzyJ6c+jO2ljjwsoJkf/PX+PZd6LzhZ+OHmd7fu2Y/6kiIisvj4hYhsiMgjETnkzTGezjyVX+d+Ht7Tw/l/STKVDXy6r3UQQ9vtcvtvz30vIhKb/HE9/vOyiP34/CaZvuDq3KGmi/86i9Xn+G8eD/Gf+A8Q/4n/1fg3CW4AgD19GJ17953gaGdr+PVPbk0nHuSKycTDsi6nM6+WzCLQBwrXZhTEljEyZin5UsaIQQyUc/PCVkJ8ZvFROGPvy8dvyPnM05L7dfHxCzmdeTV8sRcR5/p9pbOYzFVKV+cOeXFfRL3E6IuMa+3Xz4RPzxRfJn2K/1GfBeXivy99h/iPcj490xcQ/4n/xH/iP4j/xP/9Ff9ZAQAA2BUdif7yscjRzuKMgdtz329+GP+3iIiczrwqIsXZQPrA/9v8QzmdebVkRsFyYdqJ5H9UGSMdzCjOZNqaGXHsyGGZWXw1cGkZczPuxeDbYIYv7dW+rg/2n77RJv/5eF1EXi25Xxcffx/+jKsP/mbNYX1gth/+zXu6GHsOOddv7L5SfIl5GiZMNJaKiJzPiFwVt2YyHZZ1kVQ2bLMv8T/qheu3+fViGbvNZNa2+J/7eeByGYtmq8XtWzLLh/YmU9ng9tx6eI8uehb/FfGf+E/8J/7TXuI/8X93GAAAAOzpAVNEZGaxOGvg68JM4qepY8HJQrsclnX5drUlnEFwtLM1fJC4Pfd98WEidSxYfPy9Mw8QPpcxapZBjKj+pWYWH5U89Lg0mOHL4Iu2Qfu6uWJHpD3sH+aqHpcf/M0H/XPvvhN8+bj0wf/b1eUw6aAxR8//skMvivrAr8uwzZhz7MjrcuxI6WoNF19iNP5fnfMr/tt8L2PRLEmsqM+2uPjvUrLFp+Tb14WZxFbcOeRV/Lc/z3yM/3bCh/hP/Cf+E/+J/8T/esR/lgYBAPb0kPnt6oYc7WyVb1c3Nj+URB5K8QVARMIlwPo9+2HC3KSzEcdQrTJGjX4JuHmh+DBvD2L8V+rfYgcxzNkRLr3E7LSx9Nv5vybMJZ56zfQBqt4P1z5thK39xGznQ2mXu6n/lv8s/M/w4VL/6+LDf9z5/q/Uv8l/Fv5nOPNQY5PrM5hMD3LvBTcO/K+S+9Nciv3JrenETzdfYlw7Jm2XL/G/kpcxX+K/fX+Y5z8uieVq/I96zjA3FtVY70r836m9Lm+E+tPUseChtIvZZtfjf9z51lIVPsf/uA04if/Ef+I/8Z/4T/yvZvxvIZUFANiN5cJk4urcofDBXh8a1ENpl68LMyU/E/Vh1cgP5a0yRm+EX9sqYyThA7TI9mXMM4uPZPHxC/l2daMkEdmIByB9GdF2ziw+kq8LMwlN/uvLwLerG3LsyOvhf/XhYmbxUUld+EYzV2QcO/J6SZmaqOS/iMi5d98Jjh15XcZyP9o2M6iR7S23guTYkdfret6TqWzw4ZU/Jb5d3Sj5+mFZF90AWB80v3z8hhcPzJ/cmk58cms67Ot6v+q94GKiZCdmvVWNOebXvy7MJPSXS+022+ND/I97IfYp/sd9rn1dmElo8se3+B93P8Qlfxod/8u1t9wM4nrH/ziHZV105qFv8X+5MJn45NZ02NeJ/415Bj337juBee6J/8R/4j/xn/jvdvxnAAAAsKcP34fSLiJiLEuT8IHT/L3LM4m1lIiWMdKEaHEZ80bJA529jHnx8YuSD+xGXAPfBzHM66EPPdremcVH8lDa5b9S/yZv5/8azn4o9zJTr5cA3wZf7L7y7eqG6P17WNblobTLQ2mXT25NJ8x72DVRG/S9nf9rQgcl9Z7V//r08K8DMdqfzJcYvVau0vvBl/gfReO/Jk5cj//NmsQyPZT2bbPfXIj/5fqQL8k3H+N/lE9uTTdF/NdEnI/x3475xH/iP/Gf+E/8dzf+MwAAAHgpRztbwwdN/cDVhzWXP4BnFh+FCVyzzUpnRJgvAuboe6OPrRkGMVTcYIZZ89OllxlfB1/Gcj8Kl8f++2v/CFfu+LLB2odX/pSIWzp9WNZLZjFF3dMuu5v6b3ko7ZEvMb5cH42Jeh/49ALmW/yPO/++J7HM+9nV+B/XXp+Sbzpb2Kf4v9P59zn+n888Jf4T/4n/xP+6xX9tI/F//8V/9gAAUCJqR3Igqp+Y+wBE1drTepSuvgRo+7R+oK5k0NF2TfK6OpOpGfZiMI9la2PpYkmdG3/7e0LrVB6W9fD66EOr+eKim9DV6zr51t5y96z98u5qbd6dPpv05Wu5MJnwYQByp2SE9iMfjsE89+W+5vox6Gw4H+J/XL/xMf5Xch+4Fk+bob2+9e9KYxDxv37n/N9f+0dkPXxf4r95DLovEvGf+N/M7bX7PPF//8X/A6SxAMQFUsWAAGzLhcnEVckGIofkaGexzqG9TG25MJlYdvwYJJUNRJ5uK2NkLo909UFCr8Fh+V6OdkrJBk56PYqlmoo/E3ccrhybJtJ16WO5GVn2MdoP1a621zzX9W6v2V++fHxIzme2vqerF8xZoU7ery/xfZ/oNTjsyQymqHPv6/XwJf5HMRM/vsX/qJdgl+P/XtrbyPhf7hlIZ6/6HEOJ/41/fiP+N+6d3U7oEv+J/+Vi5ZepbCDyj3ACHPF/f8V/SgABKHmIEBG5m3oucz9rl7up55wUVPSBaz6I+cguY+TLLALf92Iwj2MvG0vbfa5etXJ93Qg7KsGvL4zNNtD7UNqdWwLc6E3qUNnLl87+dD1uxvG5FndUbHQt/sfFG9fjf7m2N1P815rWxNvafpb9+2v/CP987MjrxH/if1X6VaUbS7sQ/5thI+xf5w4T//eZA7W+KeZ+1i5L8yvydv6rhIjIZ739weUnB5lRDDhuaX5FREQutT0TaYL7ltJGtbFcmEx8UvC3T5zPPJW4muJfF2YSyVQ2cHmJrKm4cZCUbH7k01LIaqzIqOc97vMKErMUUDPG8bC2tYN9vNJj0GXAvsSfZvgsW464v318diitxb3u9fJ+V+N/NdrrzOduE97Lvh9DMpUNHnrw7qLPEMP5f3nbV26Ueb4j/hP/mzn+i4jTG0ET/2sTf+q2AuBB7kTwz199FJzpaJFLbc+8G5VJbn4I+NZmXumw2/5yqe1Zydcv/OWPcvnJQe+P727qudf3hI8xyIeHhLjkv/kzrtdg1WSuiETWdXdxJnQlL5U+bSzt2wqST25NJ758/IZcnTskpzOvevOCuNODsC/9/NMzfYEOLpZ7iXc9/uyHzwifXibt/qIrxHx8drBn4PoyI7cZZhD7/h7TTLHHl/jTrANJvh3Xr3OHpRnivxlPif+16dtfPn5Dvl3dkJ3eg31x88LPif8VqmsJIJ1RfKbDv8pDd1PPvR64IHEIFO/jB7kTXt4Ll9qehe1/kDvBPY3wIeHq3CG58be/l5RLsH/GpwSvPoyagxl6DC4NZsQNvpgP/i4PvuiDpa8P/8lUNvj0TF9w7t13gk/P9HmzUsfs4w+lXT490xfor5+mjgW+DdbBjxdJH9tubsjpQzLLbF8zJN987Ou+tt3Xd3V9/oEb/T5qLwbfBrH19zqY4Uv8/3XusDfx39w3wmdagunTM32BjysZzPZ/eqYvqNcgxoFa38Q//kPp1zaefBcsDgx42cnOv9ct8tcluezJcrDlwmTiQe5E0J3ukh//4XPvd/e+1PZMzr/X7f2xOP+h29sf3Fp7IWc6WuTW2guR9z8QEb/K/9irGc50tMiR8XHR2ONrOaBbay/C4wGiHpibpZZvXFLapY2lozbCthPQXmyE7bkvH78hRzufNrT+98uc+6tS+iLm23EA9YpNLserZtoIG3wWV9LeL419ACiz2jjn3n0nTBo2w14M5oQmn+6RmcVHslyYTvjS3i8fvyE3/tY896yPfd/ckPloZ2vdyjERqGNowllkK9l2ZHxc0r2DcqntmfhQD/2fv/oo0FUX6mThFe8fSHVQI/PFurPH8s9ffRR+GOs10H0wfKJ7dvj6IqP3sTkA4OM9oAMa8/evy5X3P5AzHS1NcS8DzfK8UG4vCdQ+Nvr8GXU+81Suzh2S85mncnvu+6bbkBMAwOcvauPcu+8EOoGA59D69n8dADva2SrHjrwuH175E+e/zn1fz7+IyNW5Q17meMxJQPXoRwfoOtGWC5OJiyKR5UJ8SP5/1tsftvtk4RWZv39dfF15YetOd8kPRn8v8sWg0+20B198dPH+VKIZ7mPp7Q+KKxn8PY7N3wYiWysBALhxf/q6EXYznPtm6DvJVDYoDgKIfHKLRAoAgM/fevn0TF/gY/I8uTl72PwzgzH15ftG2D778vEbooMwXsfRd98Jvl3dkKOdrXXpRwwA7KBk1nbbm0awddvF+1OJi/fF23rnts96+wNdifGD0d9vDma84mx7f/yHzxN67o+Mj0tr25t8GDf4ftB+5PNxmP2IurIA0BzC/RgYSAIAAJU+OxjJQ2A/0r1Izmf8e45OGiWAisfwVK5KbQfySEruM80wMvwgdyKg/AkAAAAAANgtc9NWn49BS4j4WALF9/MuIpx7h66Dryt56tmX6KQAAAAAAACAJ3RyJ+V/GnPuGXxx4zqI+DuQZw4AiNR+IINOCgAAAAAAAAA7YCNsAAAAAAAAAAAAlBX8+TL7OwIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADO+2nqWCAi8umZvuDmhZ8HIiLJVDbgzADA/kD8BwDiP/EfQLNIcAoAANiSTGWD85mncuzI6+HXZhYfybEjr8tw/l+yXJjksxNAVWKN+WdiC/EfwP78HCC2EP8BEP9r7QCnHQCA0od/86H/8+nlze8+kuXCNA//AF46zozlflTytZnFR3JVsoG+BJiDA4dlXb4uzBB7iP8AmvCzoFz8J+lM/AdA/K8WBgAAAPv6w1c/YD890xeIPA2/pzOAFh+/kK8LMwktCwQA1XjgV7fnvpcjr7XI3dQBOSmahDBj0WGZWXw1uDp3iGQQ8R9Ak8Sf85mn8tv8uhx5rUXOZ0SuRsX/3M+DmcVHQvwn/gMg/r8sPkQAAFV5iFbmB5Q9i/V05lX55FbjZ9Fou3S2z7n/dUBOFn4o5tLfmcVHcnvuexERp2ffNkMZEUqhYL+4eaH4MP/t6oZ81JeU3+YfiojIf6X+LYxBNv1ZEXG2DEHUMmb7vj6feepE/DdfvtTVuUNexv9y59/XzwHiP/bLs/NhWRcRkdOZV8MYRPwn/hP/AeJ/reI/NxgAYM8fXlFlLMxkusmsqfnhlT819PNHN/b6bf6hHHmtRb58/Eb4gvLt6oaIFGf+iIg8lHZnX7iizr/5guV6GZFmOIaoFxjl24sMAzG1PbfLhcnEuXffCY52toZf/+TWdOJB7r3gZOGH4SCpPvB/Pr0cPvh/Pr0sRztbnaxFbK9qiHqRcSn+my9fvsb/uPMfFzs5hvrHUV/jJ4m4+vr0TF9wde4Q8Z/4T/wn/tN+4n/N4z8XFgDw0g/8IltlLL58/EbkKLa+BDT6RUaT/9r223Pfy0NpDz98Tfo91x6Eyp3/T99oix2AsR+uOYbqHovJp4GMZhuIcf3FSvu1xpe7qf/e1t+/Xd2Qo52tcnvuezmdeTW8N452tjrV/3UmpS/x33zp8jX+lzv/RztbYxNwLsbOZjmGqM81HxNZzZSIc91PU8eCh9Iu5zNPt/V34j/xn/hP/Kf9xP9axH8uIABgT+JKWZgP0/ZIti6rbdSLjPlwc+zI6/Lb/EP5r9S/iYjIycIP5d9f+4csPn4hR15rCWcAuZjofNkyIi7MwGqGY7D7lPni6MtARrMMxLi+esEcZNF+f+Nvf0/oS4DORlx8/CJMRGgJAo1DWofYxZikbXM5/tvXw0z6XJ075E38jzoOkcqXkbsSO5vpGJohkdUsyUSfklTEf+I/8Z/4T/uJ//WM/y2ksAAAe/H59LKIiBztbJWZxUfyUNrDZLp+gB3tbA1n/Pw2/1Buz30vXxdmEouPX5R8uNXbt6sbMrP4SE5nXpWThR+KSHFWs9ISHS6WzIk6918XZhKaONfj+HZ1Q44deT38r76IzSw+CldBcAwvT5Pn2kbt13HJcz32Y0ded+IYfG9/MpUNbl74eTCW+5HoL7vNyVQ20F+N3MxvZvFR2O/NpInSh/9vVzdK6g9rHHI5GfFQ2sO473r81xfErwsziatzh7yJ/+WOQxMnPsXOZjoGPQ7t13HJE9fiZzO1XwdZy8V/15I/xH/iP/Gf+E/7if/1jP8MAAAAdv0hm0xlgxt/+3vik1vT4S/9/mFZL/kA02VspkY9WOusAH3Avz33vSwXJhP/Wfif8lDaZfHxCzFfChqZLIxrfzKVDbRmqR6D+WAT9/I1s/hIFh+/CAc/OIaXvw/0YVjbag6EuT6Q0SyDSTqAob9+m38o365uyIPce0EylQ0+PdMXnM88Ff3169zhcPl/vfv91blD4cxCnWloJlA09pSbfeh6UsLl+B/1AqYvvT7E/7hj8C12NuMxmPexz4ksXxNxOntV4/+nZ/oi4//NCz8PGhH/4/oK8Z/4T/wn/hP/90/8T6aywbl33wnMkmP1jv8MAAAAdp3Iilped1jWw9n0USPZ+gHX6JeAz6eXRR/wzQSctlE363TxZUsTnlpK5NvVDfm6MJPQc1/u5cuV2VfNcAx6H0QNZJhcfpFphoEY31YvLBcmE5r0McsMmLMP9fe+7bFwWNbDuOpy/C/3MuV6/I87Bj33vsTOZjwGTWT5Ev/j2u9zIs7X2avEf+I/8Z/4T/wn/tcr/jMAAACo+sN01Ei2CzX57ISniMi5d98JjrzWIodlPfzw/WnqWPB1YSbh2pJBkb2VETFfvvS/jTy2ah1Do/uSPZChtRx9GMjweSCmGVYvHO1sDV+wtD+7XOO5GeL/TgkI7TPJVNbZ+L9T0sGH+F+tY3CNxn9fE1m+J+J8nb1q35PE//o6nXlViP/Ef+I/8X+/xP8DpKzKv1za2PkaAHEn3nJhMiGbx+HiTKblwmRCP/Q/n/5H5PLk5cJkYtnRc79cmExclWxwWL6Xo52ybcOyh9K+Ocu4+DNx519/zudjcKFf6exzLSllzuSwX2SilnWaGzu50P5yL2L29Wlk+7dWL4gc7XwavpQUY+h/hy/1+uJizl46nXl181g2RKS+s5d0mbKec409Outw2Xgh9jEJ5Hr8L//Zu74t5vvw2Wvegz7E/3KJE9/iv823+G/zJf7HnvtUNhB56mz8j+v75qzzZY/fYXyM/+fefSeIe99yOf4nU9ng318rfYfxLf6/zDEQ/4n/zRD/f507LMP59rrHf1YA7OBu6nn4a+5n7eLDaPDWywwA7x6eReRS27OS+PMgdyJ4kDsR+HRfuzyTdTj/r3AJ4+257+V05lU58lqLmPX4XO8nL1tGpNEP/81QCsX3mu57bb/ddxrRfl9XL+g5N1chRb2M+5j8j3oG9eU4zHjk67n2Kf5XkkDxsRSK2VYfa7pX0n5XY5WPs1e1nGazTS70Kf5/+fgN+XZ1w5vn/2rETuJ/9ft7o2u616v9xP/qmll81JD7kRUAZRSTcFsvw0vzK3Kp7YVcNkbqXQ1El9qeyWUrWcjqBcCPRMTlzXv41prImY4WL49h2YhHh2XduVUAnxTMF5Wn4Qxo3xztbJWjnVsPNSL+lRHx+Ri2Zrw93TaQoQlFl19kfG7/XlYvuDD7Slcv6EtWsz2bmTOZ9Dh9OEZz9qqPSpeRr3tdRsTnY/Ap/ke9P8pmKRTf2u9L/N8P7zA+xn8dBPi6QPznGPZn/Pe5/b7Ef131oo4deb0h54sVALtwZHzcq/aaqxd8lExlA1YyYD8709HiXdyJehlw+cFBZ+R+u7rhVWzUMiIiUlJGRB9sHkq7uPxyG3cM5sOZby/oRztbt9Uo9Wkwxq5Jv1yYTLja/mZYffHJrelEs0/M8G12q6/XQ8uI6DGYf/bpGOznBl/fAXyv6W7P9PSh/Wb/8XH1BfG/cW209wW7eeG0V3Hn17nD3sf/X+cOex//P7k1nSD+1/9d0sfVFzpxaTj/r4b8/1vqeYGaJZl7qe2Zs4FVZ//bs4a1zT6VMJr7WbsA+1l3uouTUIdYcz7zVL58/IZcnTvkxTLgSsqI+DLwYh6Djy/o5kCG+fCvNX1dH4zxeTCpGcpIAdW4D+xEm48DL1Ht9XFAxqzp7lsyLqq9viUTif/YS7/XUkA+ssuI+FhWambxkfgc/2/87e/bnv99i/+f3JreNvBC/G9ONSsBpJ1la/b55n9TJwIRkZOFV5y+sZcLk4mLInImdyLs9IsDAyIicvnJQafbbif/j4yPy+XeQW8CaTKVDe6mnsvS/IrcTRX7zNv5r7xp+6W2Z3L+vW758R8+9zbg+LRss1kfRi+KyMX7Ig/mVwIf+sv5zFO5OnfIuz5jlwPSJK4P7fa9jIh9DL7eq1clGywXiv0m+PPlQEQk8R+XSl/GHG+/yKFwM137Ydnl9qtmKIUFoDme38r9mfbXVrOUEfHlXVHLWRztbJVjR16XD6/8KeHrcZilQIM/Xw7M5zhXz7tI48qIVPMYfHn3Khcz457/fTgGHcCw+z3xvzbM8qWN0FLrm+HW2guvP9zezn+VMH9dvD/l/FI2X5Llu/HAGIhx+cNMk//aZt82btXj0IE7yjC5FYNc/SBulnIWXg5eeH7em+UYRLaWjbv60liu/XoMPiVLmqEUFgCgOpqhFJaPGl3OohrPQOYKgP7jb4nIVkLX9fPu46CLeQw+J/+Vb2WjzOdoewDDVz6UwooqOdYINd8E+PKTg3Kmo5hMPDI+Hs6i95kPiQpzEOCz9z8IRA6W3OS+0AGkC3/5o0jbm873izO5E8HS/ErY9gt/+aPMjfwPyXxRPPef9fYHLq8gMZP/zP4HgMp9eOV2Qq7c9rb9vr2ENcvqBQBA9d/NeY/Bbtz4298TNy+cDroyaRHxZzKHj/mdZnLzwulgYPCU13HT9+S/iJbCmvZi9cKXj9+QLx83ro0H6tGptOyP8n1VgG/MVQs+fEgsFyYTbxeKM+h1E9R076B81tsfuL4Cwxx42XjyXfD/jvwPyXyx7uVD6IOcP6WXbP/81UdhzNEBmWZcGQMA+5lZRopSDwAA1Fejy1lU61lCZGv2P+e9PnTiicsll8pJprLeJv9952spLBdyggfq8T8JE29tb8pnvf0sxdvnnW63/eaz9z8ILrVt3ey+HENr25veJyMe5E4ER8bHvTwWTfwDAJr7uUb38QAAAPX57L0hWnbvH3I+I1LcE8nf2ejJ81cSriejlwuTiS+t5Kevfcd3Y7lWAkGD+V6CrBGYLQVv/PNXHwW+zqb3hb3Xgq6+uNT2TFxffRF3LL4OYAAAAACAq8w627yj1++c6wpI38+5r7P/zfabf/ZuH7CrF8KyVz613968++rcIeJPhThJALbR5PmttRdy+clB4cEOAAAAAACgNIHu60CGDmL41H6zBNDRzlYGAHaBkwSgLN24WIQBAAAAAAAAADSGuQqAAQAAqEGQ5SwAAAAAAACgEZKpbKC/OBsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUKkEpwAAsJ8lU9nA/PNyYZLPRgDYh58DxH8AIP4DQDMiyAEAqvLg7NvDczKVDcZyPyr52sziI7k6d2jbcSRT2eCwrMvXhRk+NwEgIp76mjzRz4Jy8d+3zzcAIP4T/wHARCADALzUQ7PJfoA2H5x/mjoWuJJANx/41e257+XIay3y6RttcrLwQzmfeVryd44deT32BcEXeg1ce1ljFQbg/2dBufjvctvPZ56G8f9oZ6tcnTvUlPHfPGYXj4FEG0D8J/4T/7mrgNrhBgMAvNQDv/IpgX7zws+DmcVH8u3qhnzUl5Tf5h+KiMh/pf4tsu0iEv6siMhw/l/erXY4n3kaXoNjR16XD6/8KeFKPzLNLD6ST25NJ+yXAhERVmEAbsYWXxMourpLROR05tXIthP/6/tMERf/SQwBxH/iP/EfwN5xIwEAds3XBLrOfDn37jvB0c7W8OtX5w7J3dR/y8nCD+WwrMvpzKthez+fXg7b/fn0shztbHX2ATrqQfnTM32BfQ3M42jktdjrIJL5guAql1a8ALXu6z4nUDRBcnXukLfx3/wM8CH+R53/SpOIPsR/gPhP/Cf+E/8B1xzgFAAAdvOgtlyYTOgD5NHOVplZfCQPpb0kgS6y/QH62JGtB+ix3Ovy4ZX6t3+5MJlIprLBl49FjnYWHy5vz30vIofCnzmdeVVERI52tobt/W3+oZzOvCqLj1+IyIaIPHJqGa0++GtC/VzqveBk4Yeb3916iNYXGfM4zGOvJ22rPYgUl/zXF7CP+pJy88LPA5dnYSVT2eDXuR+JyOGS0ka+zRzzLTbZ9zpnpT4eSruYCRRX43+Un6aOBQ+NP/sY/+2YKpm+4OrcIafjv634OSyxyR/f4r+9so34X9/PAc4z8Z/4T/wn/hP/sR0DAACAilUzgd7oB7OZxafy7eqGPJR2OSzrcrJQ/O+3qy2y+PiFnM68Kkc7W8MH09tz3xfLz6SOBYuPv3fmwfnmhZ+Hic+ZxUdye+57+fa1FhF5Q85nnpa8iN2eexhen8XHL2Tx8feyXKjvbJq4QaSvCzOJB7niwIVvL5Gm4oyrp2H/EhG58be/J/R7nxTcfWg273OfHvgjy0gVoo/P1TJSvl6DvSZQXKHx/+qcn/Hf7vc6i1LkkJPxP87XhZnEp2eKiSviP8mTl/ksKBf/XT82364B8Z/4T/wn/hP//boGDAAAAHb9AVt82HzZBHrjHpK/Xd0QLQGk9T+Vtv3b1Y3NFxYpSRh+XZhJ/DR1zKnZP1pGR8/1p2+0yX8+Lj5Emy9ii4+/D3+mUUnQuEGk4oPPf+/qJbKRs7D0Qe185ql8cms6ocuY1bEjr8uxI1KyVFzPvYv3s9mXfEmelysjpYNJxWtiXpfDMrP4auDKMnLfr8HeEyhuaIb4r33k9tx6GDcXHY3/sdcglQ30PiX+kzzZS/vPZ57Kb/PrxTKCm8nEbfE/Vyxf6WIZER+vAfGf+E/8J/4T//26BiyPAADs+kNWE+jmQ7K+COgDnP0984OrOGuovWG157XOpyYLFx+/kIfSHn7AmhuDuVzHXR8YdIbMh1f+FM6i14dTU/gS5kCbRbYGY2787e8J7ROHZT28JvoiYD446wtYI6+NeQyfTy/Lp2+0yY0D/0tEtuqsxj1kurI3QDPswfCye5E0uo5vM1wDvRd9if9xnwc+xn/7OJYLk+EsSlfjf7l+5Ev8tz97zf2EfIn/Uc91Ptfg3stmri7Vcff1Gvga/5OpbPDvr/0jHKQg/hP/if/E//1yDVpIZwEAKrVcmExcnTsUPtgvPn6xudxUwgf9rwszJT/zdWEmYT/oN/Lhf7kwmdCHfX3QFCmdCeTLw78mD7WMzk9Tx4KThR/K3dR/b87G2iiWBNr8ryvHM7P4SD6fXt72EqnMWVjmjCVtfyOP4+aFn4dJ25nFR2H/MV9SzGOzad9zpe98u7ohx468XrJ6pNweDMeOvF5SdqpRD8vmeTbLSGnyX+9hPT79ry4pn1l81PDj8PkamC/kPsX/qM8DX+O/fRw/TR0LZ725HP+jkiK+xH91PvPU6/hvq7QGt0uxx+7/XxdmEpr88SH++3wNkqlscO7ddwJN0voa/+2YT/wn/hP/if/Nfg0YAAAA7PqD9mUT6K48/B/tbA1nmWhbXZhdUukL2IdX/pTQOpPmudcVAPog/eXjN5w5nr0OIrn0IP3hlT8lPrk1ndBZGFsbLku4r0G54290vzFfUl4meW7Xra9nHyqWkXqj5OHZbE/cMnJ9aft2daNk5r2v18DHBIqLS8m1rXptfEr+2NdBZ4C6GP/LnXtf4r+IiBn/tzbcdD/+l7sGu02eNCr+R/lp6ljgS/xvxgQW8Z/4v5fnoEoHkYj/xH/if/XiPwMAAIA98zGBbpYxEtkaddcltF8XZhIPpX3brBTX2ElQ3Y9BXwIeSrs8lHb55NZ0wq5z6kLbfRxE0kEX+8FZj8eeceVDv9F7YC8Pz42svzqW+5FoGaZvVzfk68JMQge/zNlvehx2LeLFxy8ado18H8Cwr4XPCZRkKht8XZhJaPzXe9mll9tK+RL/4/qQj0lE3+J/lMOy7lX8j7sOmvx0Pf43YwLL5wT6r3OHhfjvRhwi/hP/if+1j/9V3wQ4LmD6sqO07+0HgHrESXMfAPNDdLkwmVg2PtBcfAlYLkwmrko2EDkUbkJrL0k2j8N1xTqU/9icdfIPESkm1DXJ6Hr7izNmth7Mkqls4OogUrlngcOyLouPi7//8vEb4upLV9RG3lpX1ZeNvIttL93Mu9wy8nKb+XENqpd40PvDl9hZ0mYr/vv42ayfW7pJpW9JLI3/xXave5VE9CX+x533YvkQPzdy9S3+N9s1+HXusHx4ZcbL+K/PEsuF6aaI/+fP9AW3574X4j/xn/hP/I/TUovgIyJyqe2ZiIjcTT2Xu6nn8iB3IniQOxG4Hox8b3+5l00BgCrFyatzh8ScvRq1HNPlhzfzAd/FeqS7fXkxH3r0YUeTQK5+JkWtwtBr48sqDJPOuPLhpcXnPRjMGPSyZaQaeRy+XwPzWjBJxr3nfTP++xCTzEEkH2fh+hT/d5M8cTn2RPUfX+J/M10Dl1YiVBoj//21f4R/Pnbk9aaI++fefScw+5NP8f/XucPEf2LPnvv9XspI7ef4n6jlBdEk+pmOrZeyk4VXvEi0+N7+uBcC+6XNh2tw/r1u+fEfPuflEnDwHj2feSpX5w6xSqrB10GX/JqbBt2e+97pwQ39XDqfeep8W7W9zdLPtc+czrwqt+e+D8swmUk4/RmXXyDNgSR90NcXAN0Uz9X2N8s1gNufCXw2o9IEhM+xx2yvD/G/3D3r+jUwE+hHO1vl2JHXxS6N6Pq5/vfX/hGuHmyWdxjzuHx5pjavg9bUR+P6i2/x3z4G3+J/o65BzfcAONPRIkfGx729OXxvv5lkuZt6LnM/a5e7qedetFmT/0vzK/JZb3/AKgbALcuFycQnt6aZ/enAdbAfDvRByOVr49sqjGbq59XYg8El9l4kPjz8N9s1gFtI/mO374nNEHs0/vu6matP10ATt8P5f3ETOebXucNeJP9VM6zC8B3xf/9cgwO1PpDudJfXN4Pv7bctza+IyGaJo97+4PKTg05/QGh7z7/XLWfmV+RWm/ttBoBGMPdl8MVyYTLxScGfc9xMqwDMl3hf9mCwr8X5zNPYWWPmsbj+EmBfAxH3N1OH23GVs4Dd8rkGt71v03JhMiGbx+LT/VC6me468b+GfHte3g1fyjIxiET8f9m4fyPuGYj4H6suJ+RB7kQ4c9vHEjo+t19HwC61PSspZXRkfFzSvYNOvijo7H9t75HxcVkcGJC38195+xCkfcjnY0Bj7gVe5LGXmF8uMYra8SHZrP0kaiNvs+26/JQERG2vQbn7lGsA8MxWr+cGs+1RX0Pjr4sr7TJLAPlYQscsvdFMZUz1uG787e8JX86/SHOUYbp54eeBr6Ww7DJexP/mjv8H6nEAvic9Sdo23snCK163vzvdJUvzKwwENDCA+vhBZi5j8/UY0Jg+Q/K//g/Q5uxtH/rJVckGIofkaGdx3wh7I297RiWqfw12Wv3CNQD8uqebpd08a9KfyrXrS6uEi4++fPyGfPlYmi7579OqBt9XYZjn3LfNsE1224n/zR3/Wzi9zd95tAPdWivWl7219kKuvP+Bszf4cmEycfH+VOJk4RW5tfZCFgcG5G7qeclKDB8+EJKpbPAgdyLQdpt7SbCfQf3cTT0P97/w8bxr+y+1Pfv/t3dHoVVdeaPA/8exn+OMckuHJMWk+HACSmUkMFAm9RsICOmML4N4xXmaR6HC9YM4cB/uw9CHeRj4FKYDDvh0uU+fOFLui70NCIEZtRQGQj9SDOQ8hCbSJHyloK3XT677PqTruHM8iVFzkr3O+f0gNDnRuvbaa//3Xv+19lpuyHR1EiJH5U2Xf3Xox1nFmNz2YAAAquHv3/wk25nbKT/Sbc89f//mJ1m8/bvYmKr9/ZufdE29f7H0MCJW3wLIobz2YOhtOns96NL3a/+3JgDYein5f2P5Sbz/t49i/tSpbJaRGqyPFbPv9cXC3L3mGwuXRvLbg6F1Ca8L+x/FxPSd7Mo/NHwgrtxeiIv392R3DNDNLLsEAAAv9uwckXc+6szPflpE5LUcVjcuwcTm7VYFvUficPuUE+fprYsc3R0/VqRljCIexcUM1jm9NDJatO57Ed/vezGYSfnLP//gj3+OiyO/iQv7H0UawAN2XoolOW1mDAAAO/nsnLPVQYynM+nPHvouy75A7ufigxPvWPr2BVgCCLbBxPSdWvrK9RhWk/+xZjPpqtf5jeUncWP5yZpNr3N5gyH39gIAAADdJveljNLSReysD068Y2lwoJoe3v+quDt+rMh5DwP7LwAAAAAva7A+Vpz52U+bX7kkc1O5PzjxTrZ5nbTnZu5tyAAAAAAAAECFpUR0LgnplDw3MXLnz4GaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIBKqKkCAIDeNlgfK8o/LzamasoP0Hv3gVzjZ+7lBxA/xf9O2q0KANjKG2/iBgx5XLd/Gv/hms9m5r+O3zfaX9tvxUp82pipKT86YNB994KN4meVr+vcyy/+A+Kn+N9pKgGALbnpls3Mfx2/v/FZrd0NuMoJOIMY6r9XH/iTj2e/jYOv74oPfrI/jjf+Kc4e+m7N3zly8I1nrm/l1/af6YCtE/9zOC5JLPXfi3V+9tB3zfj59sDeuDL7o6ziZ87l74a2L/6j/sV/5a9+23dhAbAlD/xJjgm4bhnEyDWJ2E2DSDn56/u/LGbmv44vlh7G6XcG418nv4yIiP9Z/y9tr92IaP7ZiIj/+pf/U1N+bb/bOmC5J7EkEXmZen8rViIi4leHftz22q1i/OyW8ufe9sV/8V/9i//Kn0fbdwEB8NK6KQGX8yBGzknEbprFndPD/mJjqnbmZz8t3h7Y2/z89zc+q90df7c43vineCtW4leHfty8Xq99tti8bq99thhvD+yNIwffiH+Z/L/b3iHLvfzd2Pa7pQOWexJLEpFXiakfnHinuDL7oyziZ7eVP/cZuOK/+C/+i//KX/22v0uTB+BlblbpRhoR8fbA3piZ/zo+bczUUvI/dQa+WHoYRw6+0fxvuhnPzH8df33/l8VOH0t6WE7l+3j224iIdRNw6biPHHyjEuUvP/Cnr3+d/DK+WHoYd8ffLQbrY8UHJ94pzh76LtLX78bfig9OvFNUoS3lXv85WmxM1QbrY8Xfv/lJ87OPZ79d00n81aEfN6/t9MD8r5Nfxsz81zH/zZP4YulhzMx/vSMPz7mXvxvb/mJjqvZpY6aWkj+5xP9W6Rys1wGr8jlIncgU/z848U7b+P/X939ZVCX+d1P95+ytWMkufnZT+XNv++K/+C/+i//Kn0fbNwAAwEs97G9VAm4nH5bTDTWVM8dBjFyTiN00iLSZYy1/VaE8fxr/YaS3Rr5YehifNmZqb8VKs96/WHq45oE0ff/x7LfxaWOmNv/Nk+Znyr9zbb8K7Ski4uf1I0VO8b9bk1iSiNW/D1SxbCl+pnqvcvzsxvKnY3jRti/+iz/iv/gv/ov/L8IAAAAv9SCTcwIuPWzmPIiRewK9GwaRNnOO/vr+L5vXyp/Gf9i2Q1buRG9X2Wbmv262nXb/9vw3T5qv0Kbr9NPGTC0tHbXTS0jlXP5ueYOh2zpguSexck+gdEMS8XnPTBvF/51MDuUW/7ut/LnPYBX/xX/xX/xX/jziv7WzAHiph5mzh76LL5YextsDe+OLpYcx/82TiIj4MvqivBZo+XetN92f148UO3UjLq+bn2bQX/3Hv9d+Xj9SpGM4+Pqu5oNE6ryUOzzpoWMnjyEimg+VH89+G19GX9ys/+czs//Tufp49tv41aEfr1lrcCfW0uyG+t/M8ZU7KK1rsrZ2Bn5/47PmGpad7tinNXvLbWH+myfxZfQ1O5PldX2rVsc5l78b234qTy7xf6PjyPkcfBl9cfbQd8/M/qxa/O/G+n/e81KV4v968TSX+N9t5e+G2CP+i//if17xf7A+Vvzz6//RbBu5xc/cy79Tbd8bAAC8sMXGVO3K7I+aD/bz3zyJg68/vaV8GX3xaWNmzZ9pd6Myi/jVHnxyfwsj91noG2ldmik9/Kd9GdrNBDrzs58WRw6+EX8a/2HHZwMtNqZq6WE5PWxGRLPzXv6+ivWce/m7re2nc5FT/F8viZXrOch9Fm43xf9WKf6ndbl3Ov6vJ5f42W3lz7XtD9bHijM/+2mRElXiv/gv/ov/4n+1274BAABeSjckEHMfxMh9GZRuGERq1yGOWLs003/9y/9pJv83uzTTdnYC3h7Y25xpkuozl9lVOZa/W9t+7h3I3AcxDCJV91kpJX82uzTHTiWBUn2mfzun5E/O5e+Wtp9j/O+WQQyDSOK/+J9X+Xeq7RsAAOCVtSbgFhtTWbyemfMgRjckEXMfRFrvmFrXdy8/kEZUY23T8jJeEU9fMR2sjxVpLdkvo29b9yXopfJ3Y9svx/9cO5A5nwNJxGp39KsU/9drPyl+pvhU1U0ru7H84r9z8LKxpZsS6OL/zsT/342/lXX8zL3829n2d29HQ2/t8AQA2Wu3rmG7B8sqrvPZztsDe+Ptgaevx6ayV/nhc7ExVYv6WBHx3TNJxJQMyuUBOsf6X++6eLq++9PrY3Vppr7vX81+ur5ju1ezo36kmP/m21hsdG5t1sXGVO1KjBURP4q3B75rdhrLz2mLjanaYkXrOffyb9T2B+tjRW5tv7Wuc6n7je5dq32ZleySDznG/26q//XOyZXZ6sT/zfTPc+qz517+ctsfrI8VubT9xcZU7eom7gfiv/gv/lc3/q/2V75e82/mFj9zL/92xv+OvQGQRl/S14X9j+LpxQybS6JcGhktHpw7rc2oe22nog/+m9k8quozZ9rNIi6XvcqziMtyfAujm+q/9UE0LQF05mc/LTbzanaasbWd56v8gNyaPM8lBuVa/tzfYOjWe1r52st1Flmus3C7pf5bVTX+Uy3d8AZD7n43/laI/+q/F+J/2kA3OXLwjazqNffyt2v72xX/ty0g3B0/VtxYXp2ZePH+nmw6aeWKz3EkKefyD9bHitn3Vkewr9xeyKrd5GywPlZc2P8oTvTviqHhA7Ewdy8iovn98cZrlT4PuZefnWkzi42p2gcn3ik+nv02q0RiOYlYnknS+gBZ5bcwcq7/jY7prViJXx36cXw8+23z7Yw0Kyt1zrrl9WZe7Rnt7KHvolvaPtWNsWpiZ+8H4j9U05mf/bR4e2BvRERsZmJT1eLLP7/+H/H2wN44cvCN5p5TOcX/nOt/M+clPd9VKf6Xy5d7u8+13ezUMWzrHgDv/+2jZzo9VT8pN+uPY/a9vmyT/7Pv9WVb/ohoJm9P9O+Km/XHZkJsg8XGVG1i+k7t8OSt2r7L12pp4O4Hf/yz8m/jtZveYHj6KhidbDPp+9wScGkfgKv/+Pc1x9Cq6vsw5Fr/Gx1TN67vjrZP3u2Mnat/8R+q58zPftrsY+U4i7gc39utHZ9D8j/n+t+sqsf/3HMNuZV/J99g6PgAwKWR0eLu+LHmCbl4f082D6Np9vnC3L24O36suDt+LLtEXEqg51b+8uz/hbl7cfD6dU8o9ITyGwwRETfrj+Nm/XE8OHc6yxiUk9/f+KyWY6KkW5KIudb/87QuzRSR594GdO767da2Dzy1dm1r8R+q9JwWEc/Mns9BNyTQc67/3ON/WoYyV7mXfyfafscGANIM1pTEioiYP3WquTdA1U/GpZHRZjA93ngtuwR07gn0xcZUbd/la7XDk7dqhydvNduLtwB2zvypU8q/TW0/9zcY2BmSiNW6B6+3t4H13QF6636Qkj3Wd6cbfXDinWz3jNvo51zkmkDvlvp/nrS3QZXi/2JjqlZ+ezw3uZf/eddCJ+3u5EmZiIiJjE/EldsLUR7AyO2iiFjdAPV447WYy/yi2Lv/TUmtHTIxfac2ofwAL3QPvhJjRcSP4u2B7yLi2aWZFhtTtUVVBdD194PNfAbswLX5s58WaR+t3KwmDf9jzc+5LWOac/1vVuvSTFU6R1f/8e+1nPcJyr38O9H2dwdtTUzfqUU8HcDYu//N7I5h3+VrzQshld9sk529SV/Y/yjOvjsUhz5Z8fDP5mPRyGhx4vs3GOam/y2GR35jQz/IoGNjqQcAoFv7thERv7+Rb5/k79/8JMprcef2nJl7Aj3n+t/oukjHlMPmtLnnFHJdvvdqrF3CC+giaS+Mu+PHigfnTjc3d1UzAAAAsL1SfzzXfvlgfaw487OfFh+ceCfL3ELu9b/RMYH2Aj0sDQA8vP+VzVwBAACAl9KNCXSgc3apAgAAAADIQ1r+xNKwwGYYAIBtNn/qVNxYfqIiAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgOqoqQIAet1gfawo/7zYmKopP0Dv3QdyjZ+5lx9A/BT/gc7ZrQoA6OUH/j+N/3DNZzPzX8fvG88+VEdEvBUr8Wljpqb8nem4JDowaD/sRCzdKH5WuV3lXv5yWV2/aD+In+I/aD9bTwUB0PMP/MnHs9/Gwdd3xQc/2R/HG/8UZw99t+bvHDn4xuoD9o3Pasq/dcdQ1lq+HAYw0H50XvJuR2cPfdeMn28P7I0rsz+qfPzslvK33s/Wu35dG2g/iJ/iP2g/L09FANCT/vr+L4uZ+a/ji6WHcfqdwfjXyS8jIuJ/1v9L2+R5RDT/bETEf/3L/6kp/9Y8sCW5DWCg/WzVcZTNzH8dV2Z/1OywGATr/Dl4K1YiIuJXh37cNnlStfjZbeXPPYGF9rOVz3Xrxf8IiSzxU/zXahH/X94uzQaAXntYiIi49tliRES8PbA3Zua/jk8bM7WUPE8P018sPYwjB99o/vf0O4Nx7bPFmJn/Ov76/i+L1huz8m9eSt6msn08+21ExLrJ23TMRw6+EX99/5eFltzbuqH9lAcx0te/Tn4ZXyw9jJv1/4zB+ljxwYl3irOHvov09bvxt+KDE+9o/1vs08ZMLSVPcoif3Vb+dP2u13kX/+n29vPBiXeKFP/PHvqubfz/0/gPxX/xU/wH8f+lGQAAYEsM1seK8ldVy7nYmKoN1seKv3/zkzUPD+Uy/+rQj5sPE9c+W4y3B/bGv05+GTPzX8f8N0/ii6WHMTP/9Y7MxMq9/N0ygMHOxZluaT/lQYzf3/is9qKDGFVs/1WP/+28FSvZxM9uLH9E/gkstJ9X9aJJLPFf/BT/Qfx/UQYAAHjlB/6/vv/L4k/jP4z01XrjKg8M/Lx+pNjp8qZypoeETxsztbdipZk8/GLp4Zqbcfr+49lv49PGTG3+myfNz5T/xeQ+gMHO6ob20zqIcfUf/16LiPgy+uJFBjFalw6qwr3gefG/qp3Ht2Kl2XmscvzsxvJ3QwIL7edVfRl98SJJLPFf/BT/Ef/F/xflwgHglR/4c1qHO60X+MXSw3h7YG98sfQw5r950rwBl9fSLP+udd3tn9ePFDuxFnc3lD89uKTZz1f/8e+1n9ePFKn8B1/fFfPfPGk+yJU7K582ZmppEMla6L0bc3JvP6nDkuLjx7PfxpfRFzfr//lM3EzX+sez38avDv34mbVOq9CRyXkd1tQecoif3Vj+VB7xn15tP6n8Zw9990zcFP/FT/Ff/Ef836r478IB4KXluhFt2jSrfDOd/+ZJfBl9EfF0lnF6mK7ag2bO5X/ZAYwvo2/Ng07VOjDk135aP9vOY2gdxPj7Nz+Jt2IlXrQTs1PHsF5MSnWf20aEqT3kEP+7rfybSWCJ/2x1+6lK7CzHT/F/e8v8z6//RzO5llv8zL384j/i/87Ef0sAAfBSN6uIfNfhXmxM1dLDcrrRRkSzzOXvq/iQmXP5FxtTtSuzP2qWef6bJ3Hw9aePI19GX3zamFnzZz5tzNRaH3I8/PemrWw/O/nwPzP/dTN+tl676bhSJyY9/H/amKmldl/F9p/rOqypDLnE/24rf7mM4j/b1X6qtASE+F+tc5BT/My1/IP1seLMz35apCSn+M92tp9ejv8GAAB4Yd20jvvbA3ubZU031ZxeMc2x/LkPwKD9vGr5X2YQo/X/U6UZTN2yEWHqWOYYe3Itf+4DGGg/W3Xtiv/iZ6+WX/yn19rPiwxibGX8NwAAwEvdtHLfSDctI5LKlCw2pmqfNmZqX0Zf7PSGxd1a/rLcB2DQfl7GVgxiVC15kvNGhOXlE9K5qeqmld1Y/nI7zzWBhfbzqsT/nfG78beyjp+5l1/8R/vZvvhvAACAl9K6hEVrsrnKrzCnGbjlNxhSAqX8Z6o8gz7n8nfTAAbaz6vqhkGwnOJ/u3ja2plq91lV5V7+8v0r5wQW2s+r3NPKcTG3JFbO8T/1Z3KOn7mXvxsGMNB+XtV2xf/dmgwAL5NwuBJjxVvxbbw98HQJi9YNd778/s+sdyPb6UGAdJOt0qvUvVD+1H4ifhRvD3y3pgO/pgPjUqNL20/rZsYpSTJYHytS2QfrY0Uum92VN2DLIf5Tret5M59BN7eflLRqlr0+Vqz5uaL3sfJGtLnE/1Tu5MjBN7JqK7mXv1W7AQyRjV5qP78bfyv+ZbJvW+K/AQAAXr7TVR8rIr57ZgmLlIyr+jp8i42p2u8beZ+DXMuf+wAM2s+rlr/dIEb5OHIcBMsp/gNU5nl6E5+J/1vr7YG9ERHxL5P/N8t2k2v5u20AA+3nVa3uifJZbTvivyWAntO4Hpw7XdwdP9Z8heTSyGiRyyslyk+vX7/ltpNb2dt9Vf0h1DruvEyn9/c3PqtJ/tOL7adc7m4ZBLOOL0BvyjX+ewbdub5jRL4DMGg/L2snBzG8AbBJd8ePFUPDB2Jh7l5EPIqLFX8lT/nhaYDNsa3crD9+9sP6seLG8pO4eH9PJR5Wu20JC4CdSDzk/BZSWY5LWADw6rZzCYutkvovuUrlz/0e6xmBXvX2wN74/Y3PtrX9ewPgBawmnyNO9O9SfuUnA8cbr2X5ULHYmKodnrxVu7H8JNLXwevXIyX/q1TOdhvRti5hIfkP0N3S5mvPLGGkYw/Q9VaXsMgj/i82pmrlvktuqwu0lj9XXyw9dOGg/Wyzjr0BMFgfKy7sfxRn3x2KQ5+sZJuE23d57WcP739VzJ86pfzKTyZtqBuO4+L9PXFx5DcRsadyx2UddwAA6B3dsA7337/5Sfz9m3z7i3//5idx9R955tj+Xmo/3hTkVdpPzrZ79n9EREf+wZT8P9G/K54u2xLN73OdlQvk9WAaEXFh/6PKLJnzKrH04PXr8ZdfnMz2WAAAgO7oZ/3z6//RXEJnJxJZ5N9Pj7AEEL3ZfnZq4Gtb/sFLI6NFSmDNnzplAADYthtDSqAfb7zmIQMAAOAV+1nlAYArsz/SxwKouI5uAnxpZLRQxcBOSA+hE99/AQAAsDVy30gXgA66O36syG2jFQAAAABWnfnZT4sPTrwjvwMAAAAAAN1G8h8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAdNVUAAOykwfpYUf55sTHl+UT9Az0Yh8Qf9Q+IP6h/tt5uVQAA7NQD55/Gf7jms5n5r+P3jWcfSiMi3oqV+LQx4+FU/QNdGIs2ij8SE+ofEH9Q/7w8JxIA2NEHzuTj2W/j4Ou74oOf7I/jjX+Ks4e+W/N3jhx8Y/UB9cZnnl/UP9Alsejsoe+a8eftgb1xZfZH4o/6B8Qf8Uf9s4V2qQIAYLul5PMXSw/jyME34uPZbyMi1k0+R0Rc+2wxjhx8I/76/i8LNaj+ge6Q4s96yQfxR/0D4o/4o/55NQYAANgSg/WxovylRlivnaSHyfTAOTP/dXzamKn9z/p/ieONf4q3YiUiopmcTv89/c5gXPtsMWbmv46/vv9L7Uz9U9H7gJrgRXzamKn96tCP48rsj8Qf9Y/4j/gj/qh/OsAeAAC88gO/dcTZrMXGVG2wPlb8/ZuItwdWZ5l8PPvt923kPyMi4leHfhwRq8npa58txtsDe+NfJ7+MXx36ccx/8yQiHkbE17HY8Cqq+qdq9wLryPIi3oqViPpYEfGd+KP+Ef8Rf8Qf9U+HOHEAbMkDf2IdcTbTZiKiuQTN1X/8e+3n9SPFl9EXb8VKHHx9V8x/86T5IJpeT41Ynany8/qRIn2vRtU/1WhX1pHlZYk/6h/xH/FH/FH/dJYlgAB4adYR52XMzH/dXIImPXyWf58ePr9YethsU582ZmrpgdODp/qneqwjy8smH8Qf9Y/4j/gj/qh/OssAAAAvzDrivKzFxlTtyuyPvn+VdPVh8+DrTx9Hvoy++LQxs+bPtHvg9BCq/qkW68jysu1G/FH/iP/0Vj/yzM9+WqSZ5uKP+md7GAAA4IU9XUf8J83Pnq4jvmq9dQRn5r+O+W+exBdLD2Nm/mtrgvZo+/ky+iIimq+bRkSz01j+3oOm+qf63ooV8Z+XTkSIP+of8Z/ebkPij/qn8wwAAPBSHcY/jf8w0lriXyw9jE8bM7W3YqU5+7/8+uDbA3ub3388+2182pipzX/zZM3agvSmtwf2NjuL6WHTGpPqn7yk+J9mf4r/vEwbSs8X4o/6R/xH/EH9s7UMAADwUqwjzstKG8Z9sfSw2SlMFhtTtU8bM7Uvo++ZNoX6p5rEf15FeiNpsTFVS28oWR5E/SP+0/1+N/6W+KP+2SaCLwAvZbA+VrwVK/GrQz+Oj2e/bS4lUu5Ipj/jgZ927Sci4uyh7+Lj2W/jy+jzOrj6J/P7gfgP0Dtx/59f/4/mLH/xn5dpOxERv7/xmTai/tkG3gAA4KVYR5xXbT/pe8ln9U93EP8BxH/xn/Wk5HNy5OAbKkX9s012qwKg3Y2h3ecSRKzn7YG98fbA0/U9B+tjhXXEeZ7FxlTt9w31oP7pFin+rz5HrIj/AOI/tO07RkT8y+T/VRnqn21iAABo62b9cUREHJ685eGNtsrriJc3+RqsjxWLjala2h3g5/UjhU4AQHdL68amyQKLqgSgJ/xu/K34l8k+8R+gwgwAUElmoFfDjeUnKoF1LTamaldirIj4Ubw98F1EtF9KRPIfoPvvB2oBoDfNzH8diw3riLN5aQKZ5wf1z/bpyB4Ag/Wx4tLIaHF3/Fhxd/xY8eDcabtI88IdyfR1s/44Lux/1Gxbamd7HG+8phLY1LWavreOOAAAdDfriPMqfce/f/OTuPqPf6/ZfHbn6r98LauV3rHlF9xgfaxIS4ccvH499u5/00XNS7s0MlpERFy8vydu1h/HjeUncfH+HknGbXioK98k1AgAAABpACCtI35l9kf6jJDR9Rshz9OLdm11Q0oztVsbF7yMi/f3NJP/B69f16626YZQvo7T2zzpe3UPAAAAkJe00oaa6D0d3QNg/tSpmH3vQOy7rKJ5+eCUks+tn6udztX5ROnnie+/7o4fK+wJAAAAQFpHHIDq6/gmwPsuX5Oo5ZUcnry12ob2v6kyqnAeAAAA6EmLjana1Yg487OfejMcAAAAAAC6keVhAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgvZoqAKCTButjRfnnxcaUew9AD94HxH8A8R+A7bdbFQDQqQf+P43/cM1nM/Nfx+8bz3YKIiLeipX4tDGjcwDQhfeCjeJ/hOQQgPgPQKcItAB09IE/+Xj22zj4+q744Cf743jjn+Lsoe/W/J0jB99Y7SDc+My9CaBL7gVnD33XjP9vD+yNK7M/Ev8BxH/xH2Ab7VIFAGy1lPz/YulhHDn4Rnw8+21ExLrJ/4iIa58txpGDb8Rf3/9loQYBukOK/+slf8R/APFf/AfoLAMAAGyZ9Ervtc8Wmw/8M/Nfx6eNmdr/rP+XON74p3grViIimoMD6b+n3xmMa58txsz81zoBAF3i08ZM7VeHfhxXZn8k/gOI/+I/wA4wAADAlllsTNUG62PF37/5SfOzj2e/XbPW568O/TgiVgcHrn22GG8P7I1/nfwyZua/jvlvnsQXSw9jZv7rZ9YHBSAvb8WK+A8g/ov/ADvMOmsAbJnyxr9pCaCr//j32s/rR4ovoy/eipU4+PqumP/mSbMjkF4PjlidKfTz+pEiIuLL6LMpGEDmxH8A8V/8B9hZ3gAAYEvNzH/dXAIoPfyXf58e/r9Yeth8+P8y+uLTxkwtdQIiwsM/QObEfwDxX/wH2HmCKwBbarA+VrwVK/GrQz+Oj2e/bc74+TL6Ij3Ypz+THvYB6N77gfgP0Dtx/59f/494e2BvfDz7rfgPUBHeAABgSy02pmrpYT8l/yOiuflX6/cAdDfxH0D8F/8Bds5uVQBAp7w9sDfeHlhd5zPN9kmvBJv9A9AbUrxf3dzR7E8A8R+A7eQNAAC21GB9rDh76Lv4YulhRDzd5Gv1wX+1I/Bl9D2zNigA3efL6GvG//SGWPoZgO71u/G3xH+AitjW0ddysLe5C0D3SvH+7KHv1sz+BwAAurcPkPYA+P2Nzzz/A1TEtgTklAi6WX8cERHHG68ZAAAAAAAAgA7atiT83fFja171MggAAAAAAACds2N7ANysP7b+GwAAAAAAdMju7fqHjjdeU9sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVMuDc6cLtRCxSxUAAAAAANBt7o4fKyJ6ezDAAAAAAAAAAF0tDQb0GgMAAAAAAAB0jTTj//DkrVqv14UBAAAAAAAAukJK/u+7fK2mNgwAAAAAAAD0vAfnThfdulb+wty9nn0bwAAAAAAAAABx5fZC1uVPAxitx9HLSwHt1qwBAAAAAHpTOWk+MX2nKxLlE9N3ag/OnS666ZheljcAAAAAAAB6UDcm/xfm7jW/7/Xkf4QBAAAAAACAntNtyf90PDeWnzQ/uzQyWvT6eTYAAAAAAADQQ1KyfGHuXtfNkk/L/0REnOiX/lYDAAAAAAA9opz87+bNca/cXujpzX8TmwADAAAAAPSAbk3+XxoZLa7cXmj+bPPfp7wBAB0yWB8rUlAFAAAAoPusl/9pXXs+97XoH5w7XdwdP1bZYzj77lCcfXeoufzP2XeHNM7v1Tp9Acy+17dmROnSyGhx8f6eWGxMGYGhq4P/zfrj5s9eN9qZc3Bh/6M4++7Qmt3fnQ8AAICt73/J/9Crbb+c/xkaPtD2zy3M3Yuh4QOx7/K1SlwP5QGLzcyUf3DudFHVNwbK+Z9WVanvnbZtSwDdHT9WDA0f+D4R9ygu1seKKt8Eyo1HY+Fl3Vh+Ehfv78nyBtYueX5j+UkWr0+l8p/o3yX5DwAA0CGXRkaLs+8OxaFPVpqfyf/Qi1L+58Ly6hI0J/p3rRkMWG9gYKfsu3yt9uDc6eLQJytxYf/TBH/5eFL+J4fkf8r/lOvZ9fzUtu4BkBrSif5dcfF+dSul3HjSzStdrAtz9+J44zUj2GzYftLo7/t/+yhOnDoVN/bnM/Ohtf2XnejfFRNOMQAAABGx3hIb8j/0grb5n+WIi/f3xMT0VC0m1/75qi0BtJr8f9r+U/J8Ye7emvyPRHr+OroHwGJjqnbok5W4sfyk+dnB69crXymLjanaxPSd2uHJW2vK/4M//jmrIHRpZNQa9DsY/LtB6+z5HOUQcwAAAHJTTmZe2P8ocsv/3B0/Vsy+1xdn3x2KoeEDIf/Di9b7i+Z/qryiQrfkf7rhODqh428ALDamahMRceL7V8Bys9iYql2sjxXv/+3fYv7UqSxGf7thBLt1/a5Dn6xkMeq+2JiqHW6UPtj/ZlR5g5TNBM/5U6e6IthZ+gcAAGDrpP76wty9mJi+UxusjzX7vjnkf8plvHJ7IS7sX525Lf+zM8eQW/6nVe65k27K/xgEeNa2LQF0ePLW6qsvl69lV0mLjana3v1vZlXeiYiYiIjBxlhxYf+TONG/a3UEu+IX89Ob1+MYGl5df/7g9esRn/wmBiu+buCGbb9LlGdzVN3E9J3aRERERtduu+shIuJm/bEBDAAAoFLSGuLt+okLc/fixi9OxsX7e2L2vb7Yd7m65Y+I5t59F/Y/aiZBL+x/FDEyWlR11vbqXgt9zZ9Xl3OR/9nOvvrxxmttf98Ny0bllP9Jch7A6HT+R0KpBwzWx4q56TxGsFtHr4eGD8QP/vjnGB75jXX3dugcSDzvbOBP10F6QM0r7lyN0fHzaz5fWV7K7lrOdfCRnW3rrXJs+910PtS/cyD+I/6LPXTOg3Oni5zXCC8vnXPl9kJzmZZLI6PFif5dle0Tt5Y7YnUgoxvyP7Pv9TWPq8rnoBti53p7QKrz7TsHEZvL/1x6hQHJ3aq6++X0BkNr4FmYuxfHJf+3vb2kN0jY+eAfke8rkBsdoyQQ3aj/zYGIiFj+ailWlpeir39AO6qI1XOh/sVS8R/xX/ynE3LfIDSVv3UN/eZb5RUu9/PeYKhq+dslnlP+JyX/I1aXmbIBLd38bBzxbP7nwv5Hsd6eHmffXf183+Vrtbvjx4rNDtQYAKBSqn6DhU5rdk7qq2s3Hrx+PW6eOhU39o8WF+/vyWIgYKMZcX39A7GyvFT58pc77qkj39d/pjCDdevbyfDImTV1mmuSpJz8WS8BUeW2v9HMyXQ95D6LUhJI/Bf/xX/xX/wXqdlIjonmNAhQnjGf28ztw5O3apdGnvZ3911OyxutzoTO/Q2TqucfTADduftvxNrkfzP/s/x0IuilkdEi7Y9R1hwgmNzcv2cAAKCiD0ERkfUeBuUO5NPOV7VvwOUO8HqddTNYt87o+Pno6x+IuemlItX794mUotxmqp54GB450/ZhOmKs6IZrN8kxgdJuJm6V487zYmduSTjxX/wX/8V/8b834z/ba703GKqsNfHcuqzJ4clbtbvx7CDAi8x4hqpfAxERhxulD9vkfyam79Qmpp/+fGlktHmdt1u6aT0GAADoeIc4t85wms3X2gnOfQZrlTqQqU309Q/E6Pj5uDP5Yfz6t3+IiIgjR4/GzOefl8pe3cRDX//Amvay/NVSTN+5Wmv9XfnzHNr/8ldLWbT31rbfLv5M37laS79Lf64Kbel564e3S1zlMBtd/Bf/xX/xX/zvzfjPzuu2WfLrDQI40/Sy8mDZi7y5YQAAgC115OjRtp3hI0ePVr4TnDqO5U5vLsmrcmcydeA3+rNVSgK167SXf19OAj39vBrKyZ+UbCh/P37yfNH6ufbfufaU6rvq8ed5Mz83mrVa5eSP+C/+i//iv/jfm/EfOuXw5K1aTOb1dgNUkQEAALbMyOiZtp2vHGxmJl8Ox9SakGjtUFZtVt9iY6o2MnqmaC338ldLsdiIdRIS1TT50Ydty7ZRMk777634k8q4srzUNumZ2vhiY+1n5RmsORD/xf9eiP/rxfzN/l7776340yvxHzrlyu2FZ5YJAjbPAAAAHUk+tOt89b85ECOjZ4qqdcxaExC5dNrL5V+vQ7nYmKoN1seKqr7K31r3rR331mUUWjvGVejMv8h1kcM5yK395xJ/yvXcLuG5UblymfG5XtupepsS/6tR9znF/259dss1/ucQf9JbId0a/6HTJP/h1RgAAGBLtM6+Xe93VRsEeJHkZ1VnlPW/+TRJ0q78KYlStY7985L/Va7/dmXf6JoYP3m+qGJiJff2n0v8WW+Wcw512wtybfepTecY/zdT9zmdB+2fzdb1+MnzhfgPAABATxk/eb4YP3m+2GhGffr9Zmfd74TNlK1q5R8ZPVOU101e7/cb/ZkqtaGXOcbtLmeV2zAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsK0enDtdvOjf2aXaAAAAAACgul4m+R9hAAAAAAAAgBYPzp0uXjbp7Fi2vvwv+3cNAAAAAAAA0NQtif/ysSzM3cv+XOy7fK32on9/t+YMAAAAAEBr4v9lEs5VPZ7Dk7eyPpaXPRfeAAAAAAAA6HHdlvyv2rG8zFsVd8ePvfKbGAYAAAAAAAB6WLvk/6WR0WIrEtCdKuNmVWUg41XK8Sp/1wAAsMZgfaxQCwAAAADdq5z/SYn1K7cX4srthTXJ5qosm3NpZLTopjcSXsSrHndNcwfWuwEki40psQIAAACgS7TL/8y+11fZZX8ujYwWEREn+ndluZb/em8vPK++L42MFhPTdwwAAFsb/G/WH8fQ8IFYmLsXxxuvGQAAAAAA6BK55X82Wvonl7cCnrd8USePY1enG9ODc6fXrBV1aWS0sMQIVN/C3L2IiLiw/1FXXLfiDgAAQOf6W/I/kKfc8z+tifWqln/f5Wu1K7cXYmHuXvOr/LtO/tsd/Z8P1seK2ff6mgeURpRuLD+Ji/f3ZDWrODWe3Mps5jYv2sYv7H8UJ/qfjg0evH49hkd+E7m1/1Z3x48VOb/NkGMMAgAAutulkdHi7LtDceiTlcgp/9NuJm5KwMn/0O26Jf9zaWS0KJc/LQsk//Osbd0EON0IyicnFzfrj+PC/kfZzSIerI8V6UuIo9fdrD+OKu1e/yIu7H/ULP/d8WOuaQAAYMedfXeo7edVzv88bxmOnPI/qX8YIf9D75mYvlM7PHmrdmP5SfN6SNe3/M9aHY3Ei42p2qFPViKdiIjV0aScb2w5DQIsNqZqN+uPY/a9vuxnDQ/Wx4pLI6PF827UvHqQiYjmNXtj+Un85Rcnm+0pp/aS2sylkdHi7vixohx7cn0gurH8ZE08BQAA2ClpQ87Ul8wx/7Pv8rVa+ip/nlP+5/DkrVqu+Z/yAEa5vy7/03ndlP+5eH9PM1+yMHcvujH/86rXw+5OF3ixMVWbiIgT48eKoeEDkVMDShdDGrH+wR//HBdHfhMX9j+Kixm8XvXg3OkirSmVAmqur8CkdjQxvXqDGBo+EIc+Wclic5I086HqO5SnOr47fqwoB5qL9/dEju0l3QTSdZzkeA2sHkvE3PS/NW/IAAAAOynN/l+YuxcT03dq5URblfM/rcl++Z/tt97M7NYkp/xPZ53o3xXyP9WyXv6nvF/Ay9i9XQdwePJWLSYj4vK1LCq7fDG0ymH/gvJI/PHGazE3/W8xf+pUVzxkDA0fiB/88c8Rn/ymsjferbg4d0r5RpXaUe5vkNxYfhKRceI83dDWHA8AAMAO2nf5Wu3BudNFu/7Jwty9uPGLk3Hx/p6Yfa8v9l2u5jFsJv9zs/44or6asK5aYvfw5K1arvmfcl22m9185fZCnH13SP6nA22+vF9HGgQo5x9yjkvyP+3tDtpWdkREjIw2b2Qn+nc1N8LI4WKOeBRXbi9kud9Cu+Mpb0zygz/++fub2WuVLXM5+B+8fj327n8zywA6MX2nlvt1fOL7Nxq6IS795RcnmxvcXLxf/et2bvpqjI6fX/P5yvKSjYyhQtep6xHxH8R/eBVpEGBiuvTm/jN/ptrH0LoUynr5nyrO6n5e/ufBudNF6xsPVZDqsjXxf+iTlebGtCf6d1U6/5PeYtgo/3N3/FhRtXZzYf+jNWXOPV+SkuVpUKNbjucvvzgZ5fzPq7YjAwAbKCc/J0oPSlVfPyrddCMiYmS0uLD/UQyP/CZu1vM8D627ks+fOlXp13ieubnuf9PFVIEHi4i1b8bkGpMmIrLdyEans3NGRs8Ukmu87PVYTtZqR4j/4j/iP7xyHzgzKd9wY/lJXLy/pznZKuV/qr6cS3kZl9b8T07nppz8T6qa/2lN/h+evFV7cO508f/++39rDrpcGhldXQp9spp5hbLccyXlpX9a32jIPS5tFTd4na6s5L6XAfRih7JVVTuYaXC3r3+g+dn0nau1HOs9p3LnbmT0TNH/5mqbWf5qKbs2ExHRmgBK10COyaDB+liR6zUs/ov/4r/4L/6L/+y8NCO9ymvOt5NyJWkQIyKPpVwenDtdtEv8l+WS/ym/zZAGXtJnuQ+S5eRuaRWIHJZwb3c/Ky/RtFXXgDcAekg3JMxz2UgFeGpleSki1iZWqubh/aVieORMRETcmfyw2RkeP3m++RA38/nn2cTRkdEzRY4d+JTE2rt/oNauM19uU1U8rv43B5ptZvKjD7Oo9/WStem6zantpO/L13CaHd3XP5DF9dD6lul67b+vfyCL5Jb4L/73WvzPJfaL/+I/68s1Udv65nsum7mm+r74/canOeet0nJYEU+XXuqWpblzvRZytNiYqnVi2TStEIAtNzxyJlaWl5qdyMXGVK38cxXLmzrD6fuI1Rl9y18trds5q4qH95eKiGjbkR8ZPVOkhFDVO75z01fj17/9Q4yfPF+MjJ4pUqc96X9zIPrfHIi+/oHKnIs7kx+uaSO5KNd3a2Kh/PCZw7E8vL9UHDl6NOamr8aRo0fXXAflYzpy9Gilj2P85PkiHUP6SrOL1ztH4r/4L/6L/+J//vE/xaDc4z/VMTF9p5ZbIn2xMVXrhkmr5QGkSyOjxcT0nZqJrFSBAQAAtlS589LXP9DsRLb+XLVOV1//QIyOn2/OFCsnrJa/Wqpk53GwPlYM1seK4ZEzMTd9tdlBbKeqSaB0DOnn1qRb+ZjS51VKAqXZqq3lLs8ermona3jkTMx8/nlUOTn7IlqTWeVjWlleqnSibr32sl6Zq3q+xP9qxv+q6sb4X/XYL/6L/0Dn7bt8rbbv8rVaeV9R2GmWAAJgy5STzLmsh5sSKC/y56uSxErlGD95/pljaNdBHBk9U1TtnKTN1dbr5D6t67Giqh3fVKc5zLRtTTikBMP0nau1tFxCuW1V/RhmPv88Nrp+c1oP+n//r/+x7nIcKTHdOiu6qsT/asX/Ksb+bo3/OSwBJP5Xz8P7S0W3xH8AqsloFABb3qls1wkudzir0BFrl6xtLdd6iYmqdI7bzRqb/OjDWjlJVfVN8dIxzHz+ebPDXu7g5vIqcOu5qHISqF1Zy9dDbmsLr5fcbL1+q96WymvRt1O+NrrhFfmq3QNyi//r3XfF/507lpzW/2/dryZdD+K/+A9VdHf8WDE0fCAi8tij4e74scKyP1SNBgnAlnXC0nqlrUn+8u/a/X4nylr++Xll2WhgY6c772XtypY6wVVLArUrf0oC5dbBzSn5v157znkAoFtsZkkTiZ+tvxfkGP/blXEz8b+K13brIIB2Xu3rAfEfdkIaAFiYu5fFBq8GAAAAMjd+8nxRpTV+X7Q8VSl/KkcO6yX30vHktIxRN3MeAMR/ANgqRqQAALZA1Za5AgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAbnR3/Fjxqv+PXaoRAAAAAACqZWj4QDw4d/qVBgEMAAAAAADAOh6cO128agIO4GViT0TEwty9V/r/GAAAAAAAgDYk/oGdjj2HJ2/VXuX/tVt1AgAAAMBTretuv+oMXICXsRWxxxsAAAAAAFByePJWbWj4wJqf1QqwHbb6zSMDAAAAAABQUn4DwOx/YKdsxeCjAQAAAAAAKCnP/r+x/ESFANtuqwYfDQAAAAAAwPdal9+YmL5j+R9gR+LPVjAAAAAAAADx7Oa/V24vqBRg2y3M3bP3CAAAAAB0Sidm4gJs5O74sSJ9qQ0AAAAAtpWkOEBevEawjsH6WNsb2mJjSp0B4g4AAIB+WDbSwM2+y9f0L6HH4o6L/jkn4mb9cfOzoeEDceiTlSxuAoP1sULSEPKMPRf2P4qL9/esiT8REccbrxkMAAAAdkzr7P9uWKO6V/I/l0ZGC5sZQ7Wu3e3K/7jwn3MSTvSv3Sf5xvKTuHh/T6VvAuUGVCZxCHnFn4hYE4MMAAAAADtpo+V/cp1ZLv8D7PQ1HNHZ/M8uVb15B69fz6q8N+uPm1+5XgTrvRIDveBE/67s4g4AANC9rtxeiIW5e8983m3Lysj/bC/5H3pdp/M/u1zML+7C/kdR1WNZb+Q6lTmXczBYHytm3+sTAehpQ8MHVAIAAFAZE9N3aocnb9X2Xb7W/FqYu7fmzQD5n+0h/wPdo9P5n92dvIAjymuoff/f+rEiIs+lLOZPnYqIqPwrYK3B/+D163Fx5DfZ1Pdgfay4WX8cC3P34mZ9tc3ksqZgugGffXco6xkQ6fr12uDOWpi7F/F93AEAAKii443XIhorcXf82PcJZ/mf7SL/s7Nll/9hq3Q6/9OxNwBSw7mx/CTLitfwq+Xpg0QewT+V+e74sexmPqQbcPrea3g7E39szgQAAOTSf4nYOP9zd/xYcWlkVN+S57o7fqx4cO508eDc6aKquSD5H3LT8SWAyhuR5LaGWnq1LX1FRPPirvqNt+wvvzjZvJhza6A3lp/EjeUnlW875VfvFubuxcLcvWa5Z9/ra9b9pZHRSgfUcvBfbEzV0pdQuTPK8efw5C3nAgAAqKyN8j9Dwwfi7LtDG24ivNN9+VZVz/+00235n6HhA/Hg3OlKDR5tJv+TypxL/mf2vb64WX8cs+/1RRp8SV8i287En63W8X8h7WTcelHnKK1zV/UkXDlhmHatT+eh6jeBcgCKWH2d7f2/fRTDI7+JKs8WWGxM1Vov2Pf/9lH8v//+3+LQJytZvlGSw1sX6ynfrNJIvFsLAABA52yU/2m3cXCVVT1v1Zo7SWXulvzPldsLa/7s2XeHKpGjWC9hW87/5LifwcLcvRgaPhBXbi88U/dVHwTolvxP2gMgDYRttd2dLPxiY6o2EREnvq/8+VOnsk3+5yotIzLxfaCqeiJ6sTFVO9xYm3z+yy9OxoX9T4NtVY+hvE7dg3Oni7/84mTkvozL3fFjxcHr12Pv/jezOY50c8rtAZPqPIT29Q80f56+c7XybX9k9EyRS1mBzcWf/jcHYvmrpTW/X1leskSl+C/+g/hfaeWkaGv+5/Dkrdql5dGian3klLeaKPWBc8hbLTamammPhYi1yf8T/bvi4v08l7Yu538OfbISN+uPm4nRoeEDEZPVK/PQ8IFI+Z+cZ8wvzN2L9//20ff5n9Gi/AbM3fFq7s2Qe/5nTfzpcNve9pN3aWS0ONG/K8tNYNh+l0ZGi4v39zSDfq6z6XN58GydQXDw+vUYHvlNXNj/KJvBjAfnThfl4J/bAAY7fx3MTV+N0fHzzU7YzOefR+qUVbED9vD+UpHKm2NHsVs67OqfrY4/2pX4L/6L/4j/ObWr9Waky/9s7zlIAwBVr/PW9pIGXdbL/zw4d7rIYaPd8gDAldsLlc2jPC//k6RBgCrW/d3xY8XQ8IHYKP9T1YGLnbBru//BtK6+4M9m28tiY6p2Y/nJM68h0Xlp/cCL9/dks4bgvsvX1qybL/nPizwE5Vjm4ZEzcWfywzWf9/UPxMjomWKwPlaMjJ4p0izRqh7Dw/tLlS7jRlrrPtW/DbTYqvizsrykgsR/8V/8R/yv/HG0W/6H7bXYmKrlknNbbEzVyonZs+8ONfeQaJf/ySH5HxFryp3bHhLl/M/F+3tiYvpOrar1nlYNScn/w5O3akPDB+L//ff/1hyEuTQyWqS3R+jwEkCwVXJfSieXh4XDjbXBdPUVzkdrNnOC5z38t5sR165DU6WH0jTz6te//cOa2VdVn/25kf43B2JleSmLzmOq83ISyJIWbMbI6Jmi/83Va3T5q6Xs2k1K/KSZn7/+7R+a8aYcS3OIP+K/+C/+I/73ZvxPfcnyMjpr+vKaKxtoDgJMRnPfx5R/yHHi8MT0ndrZd1cT0FUftEhv6CTr5X+qeBybmdWfzkUub4902q4AaBNMywHVbA420wkbP3m+mJu+um4ioqodmdQBGx45EzOff95MmlQ9cdLacSzXb2uHrIoPz4P1sSIdQ7tZlFWfuZrqtt0M3Ih8ZoGWz0Pu+t8ciPGT54vxk+ezOZ656avR1z/QTPyU131O1/JmkupVORbxX/wX/8X/nYz/OZW5m+I/bJWJ6Tu1NPkz51VD9l2+Vqt6wnmj+s01/1Ou8/QWwJXbC/aH/J43AIB1WSuNF+l4rWf5q9WZTGk95ao5cvRo288nP/qwNlgfK1InrGoPoancv/7tH7JdIiTNum3XnmY+/zyOHD1a6c3fW9fsLc/ay2XGdjoPo+Pns5x9e2fywxgdP79hDKqy4ZEzzfbSTlXjT9n4yfPF5Ecf1sR/8V/8F//F/96K/9Ap2v32mJi+U2u3+fXF+3uyPQf7Ll+rlZcAKh9jr3NRAfBK0ivY//t//Y9otxlhRFS2U9w6Wyy9Qp5mHla1I1x+7b1d2cudyao+vI2fPF+UE4LlNlLlNlPWbubkkaNH1yQ6q568iohnrtuUgMvlwb88U7h8XayXlBZ/xP9256Bc/1Wv+43ajvgv/vd6/K967O+W+A90pwfnThflzZfpHk4oAFvi4f2lIs1mal27tKqd4XIHbPKjD5sdr/43ByrdgVwvaVX+MzklsJa/WrvkRmsyqIoPoOstNdB6LFVdfqN16ZCy3GayJq0DY7kMAJSXfcgh/nRL/O8madAil+Sh+C/+dyr+5xQ7x0+eL8rxf/rO1dpGb1QBwKtwcwFgyzqV6/2uqh3IcrIkp83k2g1c9L85kOUmeK0d4NalQqo8gzV9X673XDayLF+v5WRPjhsPtp6PdF1Uvcytg3bdsJllTvEf8X8rYo74X53zIXEOQMTqckaWs36WCgFgS+SUQO/GsueYNGztvOdY/+kcpO9zPBfrJYMk/8WfXjoGxP+tuhbEfwDYOQYAAGAbO/LQi1pnded27Q7Wx4qNZnNXuezpSysU/4Heif8AwPMZEQEAIHvdNIsYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYFs8OHe6UAtstbvjx7QrAAAAAKC7PDh3usgxqZ5rubu5HeV+DRgEYCfsUgUAAAAAdEI5aZtb8nPf5Wu1fZev1QwEVLM95WZh7l7cWH7iJLLtDAAAAAAA0FELc/fi8OStWs7HYPY2kCMDAAAAAAB0TM7JfzP/q9eWcmxDOZab7mEAAAAAAIAtl3vyvFz+bniDoRvkfg4mpu9oQ2w7AwAAAAAAbCnJf7bavsvXsj4H1v9npxgAAAAAAGDL5J487/bkv02Nt8/d8WOW/2HHGQAAAAAAYMvlnjzvxsStxP/OuLH8xPI/7JjdqgAAAACArZJ74rxc/m6Z/d+a+M99OZ1cHJ68VXtw7nQRywsqgx1jAAAAAACALZN70rwbl/wp/yz5D71lyy/4wfpY21eJFhtTWQSX3MsPAAAA0GnyP3lol/y/NDJanOjfZWPjl6jLK7cXXmgpn5f5O7DVtnwPgBQoL+x/FBERN+uP42b9cdwdP1bcHT9WrBdgqyL38r/ojQ0AAADgRcn/VFO53Cn5f+X2Qly5vbBm5r/k/4t70aWt7o4fk4ujEjp2sQ/Wx4oURE/0Px1nON54LYvR1NzLv9ENoPVmV/VzcPbdIa+nAQAAQIX77hHyP1U5ntbPZt/rq3ReJaf8z2bfnrg7fqwYGj4QZv9TBbs6/Q+c6N8VB69fz7aCci9/OfjfrD+O2ff64mb9cTYPEGffHYqFuXtxaWS08BYDAAAAVJP8z85bL/+TS/K/yvmfB+dOFw/OnS7OvjsUQ8MHnllaqdWN5Sdx5baNf6mGjm8CPDR8IOsKyr38rdLrShf2P4oYGS0u3t9T6RHtVN6z7w7Fibl7cWN/9csMAAAAvUb+p1rkfzpvo0EAK1lQJbu35QI+dSrvgJlx+dOo6errbE9f+Hj/bx/F8MhvKlvmC/sfNV+9O3j9esyfOpX1+nRp3Tdr7PGi14LBLgAAIAfyPzvff4yQ/+mUdgn9tBxQcmP5yZplpOiMdgMvuQ+4dDr/07EBgMXGVG0iIk5kuuFF7uXvNscbr2Vd/qHhA7Ewd89AwA4+BKXrOrc41PrqowEBAAAAulVO+Z+J6Tu1iXg6EHD23aGICPmfHZJL/me9N0cOfdK5/I9G2AONP21mE7G6pt2N5ScREVH1V6laR4LLN4McNjCOiOZ6e0PDB+IHf/xzzH8/myDXzYRylG66Q8MH4tAnK9nVeyr/jeUnNg4CAACy6Lfn1HfPufztjiWR/9m+skfI/2ynlEBvnfWfQ/5no2Wj0jJYncj/eC+ly6XGnoJoOfjT+XpPyhu/5BL8B+tjxYNzp4u7pbdgct6MOQXSSyOjWZb/7LtDzfrP9RgAAIDuldbQv7H8pJl7UP7tJ/+zveR/tt++y9dqGy35k0v+Jx3HvsvXaqnMEZ3J/+x2qXa/9EpS+SJuF6SqGEQnImIi45vAjf2jxdl3hyKWF+IvvziZbRu6O36sSMsYRTyKixmsTd+6Ft/B69cjvl/3cDCT8pd//sEf/xwXR34TF/Y/qvQD3GB9rOjrH4iIiP43B2L5q6U1v19ZXqr8zJOcyw8gfor/ADvWb59U/p28j82+19dMfJZn/6fj1Fo768byk8gt/3NpZDVndeiTleZn3Zj/SW9nVGU5ptbBi0sjo0V5/4hO5H+8AdCDJqbv1AT/7avrbtn5vfwgkcNNLN2Abyw/iYPXrzc3Par6q4/pBpVLXbdzZ/LDiIhnkifKv73tB0D8FP8B6A0X9j+K8gzinN9gyPX+m2P/Pe1Z0Kqb8j8p+V8VrTnCzbSfu+PH1ryd8TIMAMA2mJi+U8tt/fbFxlTt0Ccrax4cDl6/nkXZT/TvagbPi/f3NIN/LgNfi42p2sT0nVr51dN0DLkmHlaWl5R/m4/l4f2lYmT0TDEyeia7pbsksSDPjq/4L/6L/wA7l3M4PHmr+ZVj/qH1s5wGMVr3XshBedWBC/sfRY75n8H6WPG8/E/5uqhi+VPbeV7+51XLbxY48FzpFbC0kY1NbGjXWZ+bvhqj4+ebSyesLC9FWk4hJVCq2G5yL//zjieVv3wsObwFk8pbllvZ+98ciMmPPhQr2fR1m9u9VfwX/8V/8Z/ejP/AxvmTHDZfTpvRLszdi8OTt2rljZhzyf+Ul/eJeLqPR1U3AF6vvUSsDgCUl/tZbEzVtnL5ajcZAF7Jw/tLRTlxUu6sR0TlEw+5l7/dQ1Br8ien42iX/CknsKbvXK3sw2f6vlz/5fJbQ7zz9V9uO1VtKxuVv9x2ckggiv/iv/gv/ov/vRn/ge7w4Nzp4srthZiYvrNmACDiaUI67S1RxRn07Y4nfZ/TIEDrMXSi7G4qAGxZx3cjVZ41kHP5N3M8afZADucidYBbZ61WOQH08P5S8evf/iH+9//6H/Hr3/7hmURi7knE8rFUfRb38MiZZxJw/W8OxMznn1e27T+8v1QMj5yJdAzlBFAy8/nnla578V/8F//Ff/G/t+I/0D0enDtddMvelaxvtyoA4GWNnzy/Jtmw/NVSTN+5WhsZPVNUtbPeTeVv58jRo88cT/q8/HNVpY5wOemQi1//9g/rlju3dcTXs5WvoW6VlDQZHT8fff0DzTaUEm/LXy3FkaNHm0mgqrb5VPZyuSOeJoKqVvfiv/gv/ov/4n9vxn+gu0j+9wabAAPwypa/Wmp2VkZGzxT9bw5klTzJvfxJSlylY8rtGPr6B+LI0aPNJFZ5xuHK8uq63FXaIHL85PlisD5WDI+ciZnPP29+lZM95SUJcp792XosOWiXdKtS+2ndoPXO5IfNpULKZU8JrKpJy1OU42fEasIqh9iTe/mfd08T/8V/8V/8B4DEGwAAvFKSoSzNVGr9XPm3R/mV8XbJn/43B2Jk9ExR1cRQufzlZMliY6qWZusuf7UUi41qlDclENer08H6WJH7zM/WNcSTnW5HabBrZXnpmVnDqe2k+u/rH6jcLNBU/nK9puN42vafrmtdSgJVahZouzWqc1q3Ovfyb7bsORyT+J9P/K9K/Mw1/ie5x38A8uIGAsCWdMbKyfPcZh7mXv7nHUP5d1U9xtzLn6PWJVBS3W5U1+VE3E6dg/KbLhEbL9Wy3proO93WX7T8ff0DzbWsJYDo5VhlY9TO1fFm438VzsFmluqqYvxvPQbxH4Dt4gYCAF3WiW/Xca9iB57qtp+N2lA3HF9u7T+HTVwB8V/8F/8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID81Tr1Px6sjxXtPl9sTNVUOwAAAED+5H8Aqm3bgvGlkdHi4v09bgK80EPEhf2P4uy7Q7Hv8jVtRt1rOwAAABXw4NzpYr3fXbm9EPI/6MOre+Wvjt3b9Q+d6N8VEY8iIuJifazI5SZQHsnO8caVe/nPvjsUEU8HkDw8bF/wXL1mI+6OHysiIoaGD8TC3L043nit0uch9/IDAABU2UbJ/4i88j+pv3h48lZN/mfn6v94Q/5np9qM/E9v2LWd/9j7f/uobWCqckO6WX8cs+/1ZRv8Z9/ry7b8ERELc/eaDxA364+zaDe5W2xM1Sam79QOT96q7bt8rXZj+UlERPzgj39W/m28di+NjBYPzp0uButjhXYPAABU0b7L12rpK/XfI/LK/6Tkf475n7vjx4q748eKHPM/5cGXCPmfnaj/2ff64uy7QzE0fCCu3F6InPInuZe/HB+3I//T8QGASyOjRbqoIyKr18Bm3+uLFITKQTWnCzoF0NzKn25e6RgOXr8uOtMTWkewb9Yfx83643hw7nSWMQgAAOg+Kelf/uzG8pMoDwLI/2yP1gR6LuVP5Zb/2dn6j1hdtkv5t9925n92dfIgLo2MFukgIiLmT53K5iRcGhltVvLxxmvZBaBuCqDHG681vzcKvHNyun5zLn83vMEAAAB0r9bE//PyPykhXZ4cWhWHJ2/V5H92tv7LP8v/7JyJ6Tu1dtev8nfOdr7B0JEBgDSCEbE6ApwOoHwhVzlwpgCT4whSKn+q/1zqvdViY2rN64N/+cXJ5rFYv2t7tHtAy6n+cy8/AABA1b1I/qc12VuFsj8v//O8/Q52uvzHG69Frvmfcv5qvfxPGtjoFQ/OnS62s82lwbwT/buiXf7kZv1xpesr9/In25F/lghrE4AiVkca040rYvXVtZv1x9kkENMI9on+XWsavQTozj8YnX13KA59suI88ELXc5pNc/D69Rge+Y32AwAAVKKfm/INN5afNJf9Kati36U8s3yj/M/se33PvPFQtfKnAYB2+Z+qlj8dQ3n5kyQNauS8EfBm8z/rJfu3+5w9OHe6WJi7FzeWnzTPR075w1zLn87/ldsLzTcYOpX/kUDqsRuzpOHO39SGhg9ERBgEYFNS8E8PQVW/mQ3Wx4q+/oHmz/1vDsTkRx9q5x00fvJ8sfzVUkzfuZp1PQ/Wx4ojR4/G8ldLz/xuZXlJvIQMrmHxX/wX/4GI1aTWoU9WKp/ETUvnlGeflwcxqh5/NprAGhGVTv538/PQ8/I/m5nhv93nrXUlkZSDyOUenHP5y+3hyu2F6FT+RyCADmtdC/Hg9esxf+qUtzHo2geeuemrMTp+PiJWE0ARETOffx7lxFAVkxWtZc8todJN5V9ZXorWROLM559XLma2W5NUXEf8F/+VX/wH8nR3/FiR8+zzu+PHipwGMLrpGag1+ZyU8z8bLWdUHoSK2N7lsjZ6EyOHNpR7+SPWHwTYypVodrtUobMmpu/UTlRwsyPYSSOjZ4oqJSge3l8qhkfONJMnqYwpEZHj7Mrcy1+2/NVSHDl6NCKiEm+yjZ88X0SsJjbnpq+u+d3e/QPZdlwiIuamr8avf/uH5kzc1mRcRHUTuJspf+7Xgvgv/ov/4r/4Kf7TOSnpOhGR5eaz5aSxzXO3X2sC+nnKSf+d3B9jsTFVm/i+3eco9/JHrL4hUh5Eiogt37/AAABss/lTp9a8ngfdamV5KVaWmx33NR2xqnTCUuJneORMlGdPthoZPVNUufPYLoHVWv4qL6PQOvsz1XWq952Ukj3rWa/Oc5SSJ+2u5dZBAOXf+mugfAztElg5Ja/Ef/G/G+L/8/Ra/K/a4J34T6flPnve7P9qKOd/dnKWP9W/XssDGOn7tL/rVjAAANvAcj/0gtSBGR45s8FD6No1one6vKmsR44ebXYcU4crJSLKqtb5Ldf5essnJH39A7HYyKvDUj6WdmtDV1GVEyQbtaF21246D+U/U+XZ/+vFnhwGL8rnIF3LT+t69fiqnIjuhfhf5ToX/8V/8V/8B3b43lVK1K6X/zncUFe8mLQx8FYwAADAlnbaI9a+Ij/z+ectf6Yar6MuNqZq5XKWrZ0tWZ2kVas0u3bm88/XdH7XK3+VkxPrdd5bE3FV2NA+l2TUZvT1DzTXao+IdTdtrXJCdLExVRsZPVOUj6N8TeeQzC236eGRM8+08aonsXoh/lctfor/4r/4L/4D1XHx/p64eF89UF0GAGCbH+ygl6QERblTWZXroby0S7tyrqcqSZTcy9+uc9tariq0ldZkz7N192xCswpJqs1oTZqs137KCZbFxlRWx5F+t5lro8rPDDnNTM8h/j+vnDnFT/F/e60tZ77xPyKiG+L/Rsch/gM7ff0CAJCRwfpYUeWNtJ63Tn1r+Z/35wFxiO6M/4A4BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQM4enDtdPDh3uniRv7NLtQEAAAAAQB7ujh/b9CCAAQAAAAAAAMjE4clbtc3+WQMAAAAAAACQgYW5ey/05w0AAAAAAADQtV503fwqe5HZ/wAAAAAA0PVeZN38buINAAAAAAAAutrQ8IGuehNgswwAAAAAAADQE3rtTQADAAAAAAAAdK1enPmfGAAAAAAAAKAn9NomurudcgAAAABYO0t43+VrNTUC5M4AwAYG62PF7Ht9sTB3rzkydGlktLh4f08sNqZqyq/8VLv93Kw/znJUd7A+1va1NO0eAABg61waGS3OvjsUhz5ZiZR/SK7cXojB+liRY/7kwbnTxZXbCyH/Qy94Xv6ndemf8nVehbK3+3yr270BgE26O36sGBo+8H0jeRQXM7kJKD9uBHm2lZv1x89+WD9W3Fh+Eh6CAAAAXt3Zd4ee+Wxh7l4MDR+IE/27our5h/IARpI2N825/PI/vIyU/8ltrf/tyP/YA+AFpBGi1SCq/MpP1R1vvJZlonyxMVU7PHmrdmP5SaSvg9evRwr+AAAAvJpLI6PrJglzyT+0G8BQfnrRZvI/C3P3KjX7/8G508Xse30xNHwgOp3/6diVNFgfKy6NjBYPzp0u1nudoeoWG1O1Q5+sxI3lJ83PDl6/rvzKT0ZtqBuO4+L9PTE88ptm8Df7AQAAqIpc8z8p+bwwdy/L/EN5AOPC/keh/PSycp4kJfrLX/suX6sdnrzV/KpS+79ye6H5eafyPx0ZABisjxUX9j9qjtTdrD+Ou+PHigfnThd3x49ldUNYbEzVJqbv1CIihoYPZHkBKD+9/iCa6yBkCvg3649jbvrf4sL+R04qAABQqT5X7vmfctI5ac0/pGV1qqQ8gJHyJuuVv4pyLz/Vi0Up/1NO9Fcl4f+89t/p/E9HBgBS0vbw5K3avsvXaimY/uCPf862IaVj2bv/zdrhyVu13GbgKj+97Gb9cQzWx7IdCIiImD91yokEAAAqZfa9vjj77lAMDR+IK7cXIqf8z77L12oR6+8D8JdfnIzjjddi9r2+qGICMZW/3QBGa/mrXP+5lp9qyiX/s1H770T+p6MBrPw6w4n+XXHw+vWYP3Uq23W5gXy0zkQ5eP16/OUXJ22gy6bbz9z01RgdP7/m85XlpSzaj/IDiJ/KD2yXB+dOF+UlLNrlfx6cO12khFfVXBoZLVpnoOdW/1Wt214oXGQREgAACeZJREFUP9V4fsg1/5Pa/6WR0aK858VWbgAcEbG7kwcxMX2n9nTE5VGcMIMV2CaLjanaRERMpA/2v6lS2LKHi5yTEMoPIH4qP9AJTzeszCv/k3PyP+LpTGLlp5e1bhh9on9XXLxf/XIf+mQlButjxYn+xx0t/+5OH0jzIe37twHM/geg6gmGdrMPIyL6+gdiZXlJ+ZWfirehvv6BZz6v+gziNGmmXdlzKL/4r/ziP+J/78b/lMB9cO50EfF0Q8vjjdfiZv1xDL239g0BgK202JiqHW6UPshoAmiK72vK3wG7tuuA0p4AOi4A5GRleSnrpIPy00tSArG1DUWsJlaqvBZoeka+M/nhhuXPeT8b8Uf5xX/E/+6O/4c+WYkrtxeemYm77/K1Wu6z7AFytlsVALAVna40a6kbZqkOj5xp0zHLJ+mm/PRqHGqdPZxT8nCj2c9JFWdBi//Kr/yI/70Z/1utrl/9ONI80zT7v4qb5wL0GgMAALyycge9r38gjhw9Xyx/tdTsgKXk0PSdq5XvABw5erT5/fJXS80yHzl6dM3Pyq/80GmtyZ4qJtjFf+VXfujN+N9qYvpObaLls04vaQHA5uxSBQBslbnpq9H/5sBzOzFVNTJ6pjnLMMdkg/LT64ZHzjSXDSknS6q+lMh6s1dzmk2fe/wvyz3+KD/iv/gPAGVuKgBsSedlvd+VNzSreod+/OT55nFMfvRhrd3vqpyYUH56Wc7tp10MTcmfjX4n/gOI/wDwPJYAAuCV9fUPrJn5OfP5583vc539v97v+t8ciJHRM0XVOpHKTy/Lvf2UY2hrkqo1vi5/tRSLjWqWPdf4D3SH1vhf1u4NJfEfAADgJYyfPF+UZ2K1/q6cjAOgd+K/GgIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACotpoqAFoN1seKdp8vNqbEDAAAAIAuIP/TG3arAqCdm/XHERFxePKWoA8AAADQhVrzPw/OnS4iThfP+3v7Ll+TL8qEAQAqyQhkNdxYfqISAAAA2JRLI6PNvvzE9B39d55L/qca5H+62+5OXbwX9j+KE/27IiJiaPiAUSFeSDnQ3x0/VtxYfhIX7++JwfpY4SawPY43XosL+x+pCAAAANpql/9JJqbVD+tbnWW+1sLcvWjN/9wdP1ZEWJ1gq6V6Pd54Nv+zMHdPBXWZLb94ButjRXp15OD167F3/5suUF5amj1w8f6euFl/3LwRGATo/ENc+l5dAwAA0K7f2Jr/uTt+rCgPApgMykbKgwBXbi9ExLP5H8sTd8bTAYDXmp/J/3SvXVsd/FtnDK/3Kg9sxsX7e5oB/+D169rVNj3Ela/jSyOjRboxXBoZLdQ9AACAfmO7/M/hyVu18uzhdrO8IVmYuxcLc/di3+VrtfXyP8cbr0n+d0jrzH/5n+61q5P/8/lTp2L2vT61zEtJQSeN9pYZldwe5Vc50/kAAACAMvkfXsbQ8IEYGj6wYf6n3WdsPfmf7ralSdTWtd8SI3VshfLrSQYAtr/eE/UPAADQ256X/7EUEJtVfksktRP5n+29jstLLZWp/+6xezv+kUsjo4Xd33lVBpLUOwCd8fD+UjE6fj4iIlaWl6KvfyAiIqbvXHUPABD/YdNS/ufw5K3a3Vg7CADt7Lt8rZYGAe6OHysOT96q3Vh+8szgEltvsTFVm/j++8ON1f/eHT9WqP/us7sTDWdCvQIAZKec/ImIGBk9U5Q/W1leMgsIQPyHdZ3o3xUX62PF7Ht9Ud4LADay7/K1Wkr+XxoZLS7e3xMn+i39sxPSJFC53e6yWxUA8KoG62OFDiJb0Y7mpq/G8MiZiFidWNCagIgwK7ET9Z6u3XI9t9PXPxCLDXWG+I/4L/7T61ongF4aGS3SjOG0qejhyVu1B8OnC8v/sBnNxPP3K4gcFnNgyxgAAGBLOgARq53Ivv6BOHL0fLH81VKUO5U67WxWSkL09a8mf8paf2Zrrt/hkTPFZupZ/SP+I/6L/9DOxPSd2sSan1f/K/kPsPMs6ATAlpmbvhr9bw4801nUaeR50uzP8jrEZhNvv1TvifpH/Ef8F/8BgLx5AwCAV+64p+/Tq/vlzmNaHsJr4zxPu/bT+me0pc5YbEzVxk+eb17Lkx99uKbuJXER/xH/xX8AIE8GAAB4JX39A2tmfU5+9GFtsD5WlDvvK8tL0foZrNeOlr9aai4ZUl6fOBkZPVNYUmRrjYw+XQIiLd+y3jXe1z+g/hH/Ef+7kPgPAADAM8qJw/V+X55ZBoD4DwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPSY2nb+Y4P1sSJ9v9iYqql+AAAAgO4i/wNQHbu3M+jfrD+OiIjjjdfUPECXPNCvx4M+gPgPQG/eI+R/AKqj4w/n6QaQgn9yvPGazgFABsZPnn8m2TPz+ecxN311zWej4+dj+s5VcR2gi+8F4j8AZYP1saI12b9e/ufBudPP9Cv2Xb7m/gHQYR1/A2CxMVW7NDJaROxa8/nN+uM4HmOFQQCAPI2On1cJAOI/AMTxxmtxYf+j739qn/9p9/faDQpEGBgA2Eq7t+MfuXh/T1y8r7IBAAAAutHF+3u+/2/73y/M3Wt+PzR8QIUBbJPd2/UPmekPkKflr5bafr6yvBR9/QMqCKDH7gXiPwBlN5afxIX9j+JE/64Nl3s+3Cj9MBlxd/xYofYAOm9bkvKDdUv9AHSbdhtBivUA4j8A7glqBqA6BGUAXumBvzwLdGV5yQM/gPgPAABUxG5VAMCrWFleUgkA4j8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAANn7/y64WmQEGIDOAAAAAElFTkSuQmCC' }; /* mannequin sheet: built by art/mannequin/build-game-sheet.py */
  function mqOn() { return scene().chars === 'mannequin'; }
  /* What each player wears (Eli, 2026-12-09). The sheet is twelve layers in the atlas layout, 4 across and 3 down
     (art/mannequin/build-game-sheet.py): the body, two bottoms, two tops, three hair styles. A player's own look picks one of
     each and the colors, so the Wardrobe and the match show the same player. Nothing here draws a body. */
  var MQ_LAYER = { body: 0, 'bottom:short': 1, 'bottom:pro': 2, 'top:tank': 3, 'top:pro': 4, 'hair:ponytail': 5, 'hair:short': 6, 'hair:long': 7, 'top:crop': 8, 'bottom:legging': 9, 'bottom:bike': 10, 'top:sleeve': 11 };
  // a look's hair (LOOKS.hair, 22 classic styles) as one of the three the sheet has: tied up unless listed here
  var MQ_HAIRSTYLE = { short: 'short', buzz: 'short', bob: 'short', pixie: 'short', fade: 'short', bald: 'short', mohawk: 'short', spiky: 'short', cornrows: 'short', afro: 'short', long: 'long', wavy: 'long', curly: 'long', mullet: 'long', locs: 'long' };
  var MQ_PROTOP = { 'sports bra': 1 }, MQ_PROBOTTOM = { brief: 1, 'short': 1 };   // the pro kit: 18 and over only
  var MQ_TOP = { 'crop top': 'crop', 'long sleeve': 'sleeve' }, MQ_BOTTOM = { compression: 'bike', leggings: 'legging' };   // other pieces, for every age (Eli, 2026-12-09)
  // Palette ramps (docs/art-style.md; tests/art-palette.js keeps every color on the palette).
  var MQ_SKIN = { 1: ['#ead4aa', '#e8b796', '#c28569'], 2: ['#e8b796', '#e4a672', '#c28569'], 3: ['#e4a672', '#c28569', '#b86f50'], 4: ['#c28569', '#b86f50', '#733e39'], 5: ['#b86f50', '#733e39', '#3e2731'], 6: ['#733e39', '#3e2731', '#262b44'] };   // light, mid, dark
  var MQ_HAIR = {   // four shades, light to dark
    dark: ['#3e2731', '#262b44', '#181425', '#181425'], black: ['#3a4466', '#262b44', '#181425', '#181425'], brown: ['#b86f50', '#733e39', '#3e2731', '#181425'], blonde: ['#fee761', '#feae34', '#b86f50', '#733e39'],
    red: ['#f77622', '#be4a2f', '#733e39', '#3e2731'], gray: ['#c0cbdc', '#8b9bb4', '#5a6988', '#3a4466'], platinum: ['#ffffff', '#ead4aa', '#c0cbdc', '#8b9bb4'], auburn: ['#d77643', '#be4a2f', '#733e39', '#3e2731'],
    pink: ['#f6757a', '#b55088', '#68386c', '#3e2731'], blue: ['#2ce8f5', '#0099db', '#124e89', '#262b44'], green: ['#63c74d', '#3e8948', '#265c42', '#193c3e'], purple: ['#b55088', '#68386c', '#3a4466', '#262b44'], teal: ['#2ce8f5', '#3e8948', '#265c42', '#193c3e']
  };
  var MQ_CLOTH = {   // light, mid, dark; a top uses all three, a bottom the mid and dark
    red: ['#f6757a', '#e43b44', '#a22633'], orange: ['#feae34', '#f77622', '#be4a2f'], gold: ['#fee761', '#feae34', '#d77643'], yellow: ['#ffffff', '#fee761', '#feae34'], green: ['#63c74d', '#3e8948', '#265c42'],
    teal: ['#ffffff', '#2ce8f5', '#0099db'], blue: ['#0099db', '#124e89', '#262b44'], navy: ['#8b9bb4', '#5a6988', '#3a4466'], purple: ['#f6757a', '#b55088', '#68386c'], pink: ['#ffffff', '#f6757a', '#b55088'],
    white: ['#ffffff', '#c0cbdc', '#8b9bb4'], gray: ['#c0cbdc', '#8b9bb4', '#5a6988'], black: ['#5a6988', '#3a4466', '#262b44']
  };
  var MQ_NEAR = {}, MQ_SPEC = {}, MQ_WORN = {};
  // the cloth ramp for a color name (LCOL) or any color (a team color): the named color nearest to it
  function mqCloth(c) {
    if (MQ_CLOTH[c]) return MQ_CLOTH[c];
    var k = MQ_NEAR[c];
    if (!k) { var q = rgbOf(c), bd = 1e9; Object.keys(MQ_CLOTH).forEach(function (n) { var r = rgbOf(LPAL[n]), d = (r[0] - q[0]) * (r[0] - q[0]) * 0.3 + (r[1] - q[1]) * (r[1] - q[1]) * 0.59 + (r[2] - q[2]) * (r[2] - q[2]) * 0.11; if (d < bd) { bd = d; k = n; } }); MQ_NEAR[c] = k; }
    return MQ_CLOTH[k];
  }
  // Under 18, nobody is offered or shown the pro top or pro bottom (youth players wear tanks and shorts): a match on screen goes
  // by its own age (a highlight by the age it was played at), every other screen by Lily's age.
  function mqYouth() {
    var A = $('arena'), c = C && C.cm;
    if (!A || A.hidden || !current) return !!(c && c.age < 18);
    if (current.hlView) return !!(typeof HLR !== 'undefined' && HLR && HLR.src && (HLR.src.era === 'youth' || HLR.src.age < 18));
    return !!(current.plan && current.plan.age != null && current.plan.age < 18);
  }
  // a side's color: the team color its first player chose in the Wardrobe (so her partner wears it too), else the side's own
  function teamJ(lead, def) { return lead && lead.team && lead.team !== 'auto' && LPAL[lead.team] ? LPAL[lead.team] : def; }
  // what a look wears on the mannequin: { hair, top, bottom, c: the 15 colors in MQK's order, key }
  function mqLook(look, J) {
    var L = look || BASE_LOOK, young = mqYouth(), sig = [L.hair, L.top, L.slen, L.sk, L.hc, L.topc, L.team, L.shorts, J, young ? 1 : 0].join('|'), sp = MQ_SPEC[sig]; if (sp) return sp;
    var team = L.team && L.team !== 'auto' && LPAL[L.team] ? L.team : J || tok('--leg');
    var tc = mqCloth(L.topc && L.topc !== 'team' && LPAL[L.topc] ? L.topc : team), bc = mqCloth(LPAL[L.shorts] ? L.shorts : 'navy'), sk = MQ_SKIN[L.sk] || MQ_SKIN[2], hc = MQ_HAIR[L.hc] || MQ_HAIR.brown;
    var stripe = function (r) { return r[0] === '#ffffff' || r[1] === '#ffffff' ? '#3a4466' : '#ffffff'; };
    sp = { hair: MQ_HAIRSTYLE[L.hair] || 'ponytail', top: !young && MQ_PROTOP[L.top] ? 'pro' : MQ_TOP[L.top] || 'tank', bottom: !young && MQ_PROBOTTOM[L.slen] ? 'pro' : MQ_BOTTOM[L.slen] || 'short', c: sk.concat(hc, [tc[1]], tc, [stripe(tc), bc[1], bc[2], stripe(bc)]) };
    sp.key = sp.hair + sp.top + sp.bottom + sp.c.join('');
    return (MQ_SPEC[sig] = sp);
  }
  function mqSlotLook(ci) { return { hair: 'ponytail', top: 'tank', bottom: 'short', c: MQC[ci % MQC.length].c, key: 'slot' + (ci % MQC.length) }; }   // no look given and none seen yet: the slot's fixed colors
  // the sheet stacked and recolored for one look (or, with oc, every pixel in that one color: the coaching outline); null until the image has loaded
  function mqSheet(sp, oc) {
    if (!MQS.img) { MQS.img = new Image(); MQS.img.onload = function () { MQS.ok = true; var w = MQS.wait; MQS.wait = []; w.forEach(sprDraw); }; MQS.img.src = MQS.src; }
    if (!MQS.ok) return null;
    var key = oc ? 'o' + oc + sp.hair + sp.top + sp.bottom : sp.key, c = MQS.sheets[key]; if (c) return c;
    if (MQS.n > 48) { MQS.sheets = {}; MQS.n = 0; }   // a long session meets many opponents: start over rather than keep every sheet
    c = document.createElement('canvas'); c.width = 384; c.height = 384;
    var x = c.getContext('2d');
    ['body', 'top:' + sp.top, 'bottom:' + sp.bottom, 'hair:' + sp.hair].forEach(function (L) { var i = MQ_LAYER[L]; x.drawImage(MQS.img, i % 4 * 384, Math.floor(i / 4) * 384, 384, 384, 0, 0, 384, 384); });
    try {
      var d = x.getImageData(0, 0, c.width, c.height), p = d.data, map = {}, to = oc ? null : sp.c, oca = oc ? palRgb.apply(null, rgbOf(oc)) : null;
      if (to) MQK.forEach(function (h, i) { map[rgbOf(h).join(',')] = palRgb.apply(null, rgbOf(to[i])); });
      for (var i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        var m = oca || map[p[i] + ',' + p[i + 1] + ',' + p[i + 2]] || palRgb(p[i], p[i + 1], p[i + 2]); p[i] = m[0]; p[i + 1] = m[1]; p[i + 2] = m[2];   // anything not recolored (the body outline) snaps to the palette
      }
      x.putImageData(d, 0, 0);
    } catch (e) { return null; }
    MQS.n = (MQS.n || 0) + 1;
    return (MQS.sheets[key] = c);
  }
  // draws court slot ci's frame for this pose with its feet at world (X, Y), dressed as look (team color J) says; without a look,
  // as that slot was last dressed on the match view. False when the setting is classic or the sheet isn't ready.
  // MQ_LAST: where each court slot's sprite was last drawn on the match view, so the Key Rallies overlay can keep players on top (krUnderPlayers)
  var MQ_LAST = {};
  function mqDraw(g, X, Y, ci, pose, f, t, outline, isEli, look, J) {
    if (ci == null || !mqOn()) return false;
    var sp = look ? mqLook(look, J) : MQ_WORN[ci] || mqSlotLook(ci), sh = mqSheet(sp), so = outline ? mqSheet(sp, outline) : null; if (!sh) return false;
    var P = MQP[pose] || MQP.idle, cells = P[1].split(' '), k = P[0] ? Math.floor(Math.max(0, t || 0) / P[0]) % cells.length : 0, cr = cells[k].split(','), sx = +cr[0] * 48, sy = +cr[1] * 48;
    var m = g.getTransform(), q = Math.abs(m.a) * MQ_H / 32, ox = m.a * X + m.e, oy = m.d * Y + m.f;
    if (g === cx) { MQ_LAST[ci] = { X: X, Y: Y, ci: ci, pose: pose, f: f, t: t, m: [m.a, m.b, m.c, m.d, m.e, m.f], at: performance.now() }; if (look) MQ_WORN[ci] = sp; }
    g.save(); g.imageSmoothingEnabled = false;
    g.setTransform(q * (f > 0 ? 1 : -1), 0, 0, q * (m.d < 0 ? -1 : 1), ox, oy);
    if (so) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (o) { g.drawImage(so, sx, sy, 48, 48, -25 + o[0], -38 + o[1], 48, 48); });   // coached-player highlight, one sheet pixel wide
    g.drawImage(sh, sx, sy, 48, 48, -25, -38, 48, 48); g.restore();
    if (isEli) { var mk = Y - MQ_H - 4; g.fillStyle = pal(tok('--sand')); g.fillRect(X - 1, Math.round(mk), 3, 1); g.fillRect(X, Math.round(mk) + 1, 1, 1); }
    return true;
  }
  // a player figure: the mannequin for court slot ci when it's on, else the classic sprite (same arguments as sprite())
  function player(ci, g, X, Y, look, J, SOx, pose, f, isEli, t, outline) {
    if (!mqDraw(g, X, Y, ci, pose, f, t, outline, isEli, look, J)) sprite(g, X, Y, look, J, SOx, pose, f, isEli, t, outline);
  }
  // court slot of a match player: our side 0 (the career player) and 1, their side 2 and 3; bigger formats repeat the pairs; null (classic) in any match with Bare
  function mqEli() { return !!arena && arena.sides.some(function (sd) { return sd.some(function (q) { return q.p && q.p.isEli && q.p.name !== 'Lily'; }); }); }   // matches with Bare in them stay classic (Eli, 2026-12-04); Lily's career matches mark her isEli too ("you"), so she doesn't count
  function mqSlot(pl) { if (!arena || !pl || mqEli()) return null; var i = arena.sides[pl.side].indexOf(pl); return pl.side * 2 + (i < 0 ? 0 : i % 2); }
  function mqSlotOfP(p) { if (!arena || mqEli()) return null; for (var s = 0; s < 2; s++) for (var i = 0; i < arena.sides[s].length; i++) if (arena.sides[s][i].p === p) return s * 2 + i % 2; return null; }
  function line(x0, y0, x1, y1, col) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
    for (var i = 0; i <= n; i++) px(cx, Math.round(x0 + (x1 - x0) * i / (n || 1)), Math.round(y0 + (y1 - y0) * i / (n || 1)), 1, 1, col);
  }
  var DIGITS = { 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'] };
  function drawPerson(pl, J, outline) {
    var t = performance.now(), f = (pl.side === 0) !== !!arena.flip ? 1 : -1;
    var g = proj(pl.x, pl.d, 0), X = Math.round(g.x), Y = Math.round(g.y) - Math.round(pl.jh || 0);
    var spd2 = Math.sqrt((pl.vx || 0) * (pl.vx || 0) + (pl.vd || 0) * (pl.vd || 0) * 19044);
    pl.running = pl.running ? spd2 > 10 : spd2 > 24;   // hysteresis so the run/idle pose doesn't flicker
    // Dec 9: her real speed over the sand, picture to picture (17.25 px and 0.11 of the depth are a metre): pl.vx trails it a little,
    // so a platform or set held near 3 m/s could slide for longer than it reads. fastN counts the pictures in a row over 3 m/s.
    var ck0 = arena.clock || 0;
    if (pl._mc != null && ck0 > pl._mc) { var mv = Math.sqrt(Math.pow((pl.x - pl._mx) / 17.25, 2) + Math.pow((pl.d - pl._md) / 0.11, 2)) * 1000 / (ck0 - pl._mc); pl._fastN = mv > 3 ? (pl._fastN || 0) + 1 : 0; }
    else if (pl._mc == null || ck0 < pl._mc) pl._fastN = 0;
    pl._mx = pl.x; pl._md = pl.d; pl._mc = ck0;
    var moving = pl.running;
    var air = (pl.jh || 0) > 2.5;
    var shuf = moving && Math.abs((pl.vd || 0) * 138) > Math.abs(pl.vx || 0) * 1.4 && Math.hypot(pl.vx || 0, (pl.vd || 0) * 138) < 140 && !pl.sprint;   // short sideways moves are a shuffle, not a sprint
    var pose = air ? (['block', 'set', 'serve'].indexOf(pl.pose) >= 0 ? pl.pose : 'jump') : (pl.pose === 'dive' ? 'dive' : moving && pl.pose !== 'set' ? (shuf ? 'shuffle' : 'run') : (pl.pose && pl.pose !== 'idle' ? pl.pose : 'idle'));
    // dive in phases: crouch and push off, fly low, slide in the sand, pop back up
    var ck = arena.clock || 0;
    if (pl.awayT != null && ck - pl.awayT >= 0 && ck - pl.awayT < 450) f = -f;   // back to the net, bumping it over the shoulder
    if (pl.diveOn) {
      var de2 = ck - pl.diveT0;
      if (pl.diveDir && de2 < 900) f = pl.diveDir;   // lay out toward the ball, not just toward the net
      if (de2 < 90) { pose = 'lunge'; Y += 1; }
      else if (de2 < 430) { pose = 'diveF'; Y -= Math.round(7 * Math.sin(Math.PI * (de2 - 90) / 340)); }
      else if (de2 < 780) { pose = 'dive'; if (de2 < 470) Y += 1; }   // belly hits the sand, then slides
      else if (de2 < 940) pose = 'kneel';
      else pose = 'ready';
    } else {
      if (pose === 'dive') pose = 'ready';
      var sinceSw = ck - (pl.swingT == null ? -1e9 : pl.swingT), sinceB = ck - (pl.bumpT == null ? -1e9 : pl.bumpT), sinceS = ck - (pl.setT == null ? -1e9 : pl.setT), sinceL = ck - (pl.landT == null ? -1e9 : pl.landT);
      var sinceA = ck - (pl.atkT == null ? -1e9 : pl.atkT), sinceLd = ck - (pl.loadT == null ? -1e9 : pl.loadT), hitNow = lead(pl.atkJ || 16) + 10, swk = pl.swK || 'hard';
      // every attack has its own body: the full whip, the lazy kid swing, the knuckle jab, the wrist roll, the cut across the body
      var swEnd = swk === 'under' ? 340 : swk === 'poke' ? 260 : swk === 'roll' ? 280 : swk === 'cut' ? 280 : swk === 'soft' ? 340 : pl.big ? 360 : 300;
      if (pl.drawT != null && ck - pl.drawT >= 0 && ck - pl.drawT < 700 && !(pl.swingT >= pl.drawT) && pose !== 'block') pose = air && pl.big ? 'bow' : 'cock';   // serve: arm drawn back, waiting on the toss
      else if (sinceSw >= 0 && sinceSw < swEnd && pose !== 'block' && swk !== 'none') {
        if (swk === 'under') pose = sinceSw < 90 ? 'pass' : 'passx';   // underhand serve (basic, skyball): arms swing through low, then follow up toward the target; no run-up, no jump (Dec 9)
        else if (swk === 'poke') pose = 'poke';
        else if (swk === 'roll') pose = sinceSw < 70 ? 'contact' : 'rollh';
        else if (swk === 'cut') pose = sinceSw < 50 ? 'contact' : 'cutp';
        else if (swk === 'soft') pose = sinceSw < 100 ? 'contact' : sinceSw < 220 ? 'swing1' : 'swing2';
        else pose = sinceSw < (pl.big ? 60 : 55) ? 'contact' : sinceSw < (pl.big ? 120 : 110) ? 'swing1' : sinceSw < (pl.big ? 200 : 180) ? 'swing1b' : 'swing2';
      }
      else if (air && sinceA >= 0 && sinceA < 700 && pose !== 'block' && pose !== 'set') pose = sinceA < 90 ? 'rise' : sinceA < hitNow - 50 ? (pl.big ? 'bow' : swk === 'soft' ? 'rise' : 'cock') : swk === 'poke' ? 'rise' : swk === 'hard' ? 'whip' : 'contact';
      else if (!air && sinceLd >= 0 && sinceLd < (pl.loadDur || 170) && (pl.atkT == null || pl.atkT < pl.loadT)) { var lu = sinceLd / (pl.loadDur || 170); pose = lu < 0.62 ? 'load' : 'plant'; if (pl.big && lu > 0.3) Y += 1; }   // penultimate step: arms flung back, chest down; then the close step drives them through
      else if (pl.apr && !air && pl.apr.e != null && ck < pl.apr.t1 + 30) { var aph = pl.apr.e * pl.apr.n, ast = Math.floor(aph), afr = aph - ast; pose = ast % 2 ? 'astepB' : 'astepA'; if (afr > 0.25 && afr < 0.7) Y -= 1; }   // approach: real steps, accelerating
      else if (sinceB >= 0 && sinceB < 120 && !air) { pose = 'pass'; Y += 1; }              // platform locked out at contact
      else if (sinceB >= 120 && sinceB < 300 && !air) pose = 'passx';                     // then lifts toward the target
      else if (pl.lungeT != null && ck - pl.lungeT >= 0 && ck - pl.lungeT < 420 && !air) { pose = 'lunge'; Y += 1; }   // desperate reach on a scramble
      else if (sinceS >= 0 && sinceS < 70) pose = 'set';                                 // ball lands in the hands
      else if (sinceS >= 70 && sinceS < 280) pose = 'setx';                              // and gets pushed out
      else if (!air && (spd2 < 52 || (pl._ph && pl._ph.p === 'pass' && spd2 < 70)) && (pl._fastN || 0) < 5 && pl.bumpPrepT != null && ck - pl.bumpPrepT >= 0 && ck - pl.bumpPrepT < 600 && !(pl.bumpT >= pl.bumpPrepT)) { pose = 'pass'; Y += 1; }   // (not while still running over 3 m/s: the platform comes out once she is there; Dec 9: a held platform drops if she speeds up past 4 m/s, or stays over 3 m/s for 5 pictures)   // platform out early, low under the ball
      else if ((spd2 < 52 || (pl._ph && pl._ph.p === 'set' && spd2 < 70)) && (pl._fastN || 0) < 5 && pl.setPrepT != null && ck - pl.setPrepT >= 0 && ck - pl.setPrepT < 700 && !(pl.setT >= pl.setPrepT)) pose = 'set';   // hands up early, under the ball (Dec 9: like the platform, not while still running over 3 m/s)
      else if (!air && sinceL >= 0 && sinceL < 190 && sinceA >= 0 && sinceA < 1600) { pose = 'land'; if (sinceL < 90 && pl.big) Y += 1; }   // two-foot landing after an attack, knees soaking it up
      else if (!air && sinceL >= 0 && sinceL < 130) { Y += 1; if (pose === 'idle' || pose === 'run') pose = 'ready'; }   // soak up the landing
      if (pose === 'run' && Math.floor((pl.stride || 0) * 12 / 90) % 2 === 1) Y -= 1;    // bob on the passing steps
    }
    if (pl.ritual && !pl.diveOn && ck >= pl.ritual.from && ck < pl.ritual.until && !moving && (pose === 'idle' || pose === 'ready' || pose === 'jump' || pose === 'block')) {
      pose = air && pl.ritual.pose === 'five' ? 'block' : pl.ritual.pose; if (pl.ritual.f) f = pl.ritual.f;
      if (pose === 'knees' && Math.sin(t / 210) > 0) Y += 1;   // heavy breathing
    }
    if (!air && !moving && play && play.segs && !play.done && (pose === 'idle' || pose === 'ready') && !pl.diveOn) { pose = 'ready'; if (Math.sin(t / 105 + pl.hx * 3) > 0.25) Y -= 1; }
    if (pose === 'idle' && Math.sin(t / 380 + pl.hx) > 0.75) Y -= 1;
    // Dec 9: no pose flashes. Run, shuffle, ready and idle follow her speed, which sways across their limits, so one of them
    // holds a tenth of a second before another may take over; and an action pose lingers three pictures before falling back to
    // one of them, so the next action (plant, then rise) follows without a standing pose flashing in between. Rally time.
    var softP = pose === 'run' || pose === 'shuffle' || pose === 'ready' || pose === 'idle', ph0 = pl._ph;
    if (!ph0 || ck < ph0.t) pl._ph = { p: pose, t: ck, seen: ck, soft: softP };
    else if (ph0.p === pose) ph0.seen = ck;
    else if (softP && ph0.soft && ck - ph0.t < 110) pose = ph0.p;
    else if (!ph0.soft && (softP || (ph0.p === 'setx' && pose === 'set')) && !air && !pl.diveOn && ck - ph0.seen < 50) pose = ph0.p;
    else pl._ph = { p: pose, t: ck, seen: ck, soft: softP };
    var tArg = pose === 'run' || pose === 'shuffle' ? (pl.stride || 0) * 12 : t;
    if (arena.fmt === 6) { cx.save(); cx.globalAlpha = 0.2; cx.transform(1, 0, 0, -1, 0, 2 * Y); player(mqSlot(pl), cx, X, Y, pl.p.look, J, null, pose, f, false, tArg); cx.restore(); }   // glossy indoor floor reflection
    player(mqSlot(pl), cx, X, Y, pl.p.look, J, pl.p.isEli ? tok('--up') : tok('--line'), pose, f, !!pl.p.isEli, tArg, outline);   // legs step with distance covered, not the clock
    moodFx(pl, X, Y - (pose === 'dive' || pose === 'diveF' ? 11 : pose === 'kneel' ? 20 : 23), t);
    // swing smear: a hard arm whips through a fast arc over the top of the ball
    if (!pl.diveOn && pl.swingT != null && (pl.swK === 'hard') && ck - pl.swingT >= 0 && ck - pl.swingT < 150) {
      var sm = ck - pl.swingT, ph1 = -12 + 160 * Math.min(1, sm / 120), ph0 = Math.max(-12, ph1 - (pl.big ? 95 : 70)), rr2 = pl.big ? 15 : 13, shX = X + f * 3, shY = Y - 8, fade = sm < 120 ? 1 : 1 - (sm - 120) / 30;
      cx.save();
      for (var aa = ph0; aa <= ph1; aa += 7) { var fr3 = (aa - ph0) / Math.max(1, ph1 - ph0), rad = aa * Math.PI / 180; cx.globalAlpha = (0.12 + 0.6 * fr3) * fade; px(cx, Math.round(shX + f * rr2 * Math.sin(rad)), Math.round(shY - rr2 * Math.cos(rad)), 1, 1, '#FFFFFF'); if (pl.big && fr3 > 0.5) px(cx, Math.round(shX + f * (rr2 - 1) * Math.sin(rad)), Math.round(shY - (rr2 - 1) * Math.cos(rad)), 1, 1, '#FFFFFF'); }
      cx.restore();
    }
    // block call behind the back: a small number card
    if (pl.sig && t - pl.sig.t0 < 1900 && !air) {
      var hx2 = X - f * 6, hy = Y - 9, G3 = DIGITS[pl.sig.n] || DIGITS[1];
      px(cx, hx2 - 3, hy - 1, 7, 9, tok('--line')); px(cx, hx2 - 2, hy, 5, 7, tok('--sand'));
      G3.forEach(function (row, ri) { for (var ci = 0; ci < 3; ci++) if (row[ci] === '1') px(cx, hx2 - 1 + ci, hy + 1 + ri, 1, 1, tok('--line')); });
    }
    // tiny question mark on a mix-up
    if (pl.qAt && t > pl.qAt && t - pl.qAt < 1300) {
      var qx = X - 1, qy = Y - 34, Q2 = ['111', '001', '011', '000', '010'], qc = tok('--sand');
      Q2.forEach(function (row, ri) { for (var ci = 0; ci < 3; ci++) if (row[ci] === '1') { px(cx, qx + ci - 1, qy + ri - 1, 3, 3, tok('--line')); } });
      Q2.forEach(function (row, ri) { for (var ci = 0; ci < 3; ci++) if (row[ci] === '1') px(cx, qx + ci, qy + ri, 1, 1, qc); });
    }
  }
  // weak heads get the scribble, then a rain cloud; hot players sparkle; leaders flash a cheer
  function moodFx(pl, X, Y, t) {
    var m = pl.mor || 0, L = tok('--line');
    // reward: gold stars circle a player after a great diving save
    if (pl.starAt && t - pl.starAt < 1700) {
      var e2 = (t - pl.starAt) / 1700, gs = tok('--sand');
      for (var s3 = 0; s3 < 5; s3++) {
        var an2 = e2 * 8 + s3 * 1.2566, rx2 = Math.round(X + Math.cos(an2) * 9), ry2 = Math.round(Y + 2 + Math.sin(an2) * 4 - e2 * 6);
        px(cx, rx2 - 1, ry2 - 2, 3, 5, L); px(cx, rx2 - 2, ry2 - 1, 5, 3, L); px(cx, rx2, ry2 - 1, 1, 3, gs); px(cx, rx2 - 1, ry2, 3, 1, gs);
      }
      return;
    }
    // a defensive specialist flashes a quick green sparkle on a clean dig
    if (pl.glowAt && t - pl.glowAt < 900) {
      var up2 = Math.round((t - pl.glowAt) / 110);
      [[-6, 1], [6, 0], [0, -3]].forEach(function (o, i) { var yy = Y + o[1] - (up2 + i) % 4; px(cx, X + o[0], yy - 1, 1, 3, tok('--good')); px(cx, X + o[0] - 1, yy, 3, 1, tok('--good')); });
      return;
    }
    if (pl.liftAt && t - pl.liftAt < 1400) {
      var up = Math.round((t - pl.liftAt) / 140);
      px(cx, X - 6, Y - 2 - up % 3, 2, 2, tok('--good')); px(cx, X + 5, Y - 3 - (up + 1) % 3, 2, 2, tok('--good')); px(cx, X - 1, Y - 5 - (up + 2) % 3, 2, 2, tok('--sand'));
      return;
    }
    if (m <= -0.55) {
      var cc = mixC(tok('--mute'), L, 0.35), jig = Math.floor(t / 300) % 2;
      px(cx, X - 6 + jig, Y - 3, 12, 3, cc); px(cx, X - 4 + jig, Y - 5, 8, 2, cc); px(cx, X - 5 + jig, Y, 10, 1, cc);
      for (var dr = 0; dr < 3; dr++) { var ph = (t / 90 + dr * 3.3) % 7; px(cx, X - 4 + dr * 4 + jig, Y + 1 + Math.floor(ph), 1, 2, tok('--up')); }
    } else if (m <= -0.25 || (pl.dragAt && t - pl.dragAt < 1200)) {
      var sc = mixC(tok('--mute'), L, 0.5), k = Math.floor(t / 120);
      for (var q = 0; q < 9; q++) {
        var ang = q * 0.9 + k * 0.7, rr2 = 3 + (q % 3);
        px(cx, Math.round(X + Math.cos(ang) * rr2), Math.round(Y - 1 + Math.sin(ang) * rr2 * 0.6), 1, 1, sc);
        px(cx, Math.round(X + Math.cos(ang + 0.45) * (rr2 - 1)), Math.round(Y - 1 + Math.sin(ang + 0.45) * (rr2 - 1) * 0.6), 1, 1, sc);
      }
    } else if (m >= 0.45) {
      var tw = Math.floor(t / 160) % 3, sp = tok('--sand');
      [[-6, 0], [5, -2], [0, -5]].forEach(function (o, i) { if ((i + tw) % 3 === 0) { px(cx, X + o[0], Y + o[1] - 1, 1, 3, sp); px(cx, X + o[0] - 1, Y + o[1], 3, 1, sp); } else px(cx, X + o[0], Y + o[1], 1, 1, sp); });
    }
  }
  /* ---------- juice: one timing table (Eli, 2026-12-07, J9; docs/art-style.md "Juice") ---------- */
  // Every freeze, shake, dust and wobble number the match view uses. Drawing only: none of these reads the match dice
  // or changes a result. Times in ms of real time, sizes in world pixels, dust in grains.
  var FX = {
    stopHit: 55, stopHitPow: 30,          // freeze on a big swing's contact: base + up to this much more for the strongest hitters
    stopBlockBig: 110, stopBlock: 70,     // freeze when a block stuffs the ball (big block / other)
    stopServe: 45,                         // freeze on a topspin serve's contact
    stopKill: 150, stopKillMid: 60,        // the Legend-style kill (level 3) and a hard kill (level 2)
    stopBoom: 70,                          // replayed big kill
    shake: 160, shakePx: 2, shakeBig: 300, shakeBigPx: 3,
    sandStep: 3, sandStepFast: 6, sandSprint: 9, sprint: 170,   // grains per step; a sprint is faster than this (world px/s)
    sandTakeoff: 11, sandLand: 16, sandLandBig: 24, bigJump: 14, // a big jump rises higher than this (world px)
    shadowFade: 70, shadowMin: 0.45,       // shadows shrink and fade until this height, down to this share of their size
    net: 520, netPx: 2, netReach: 0.22,    // net ripple: how long, how far the mesh moves, how far along the net it spreads
    // the key rally replay (K7, Eli 2026-12-07; times in seconds of replay time)
    camZoom: 0.30, camLead: 0.4, camEase: 220,      // action camera: how far in, how far it leans toward the next touch, how slowly it follows (ms)
    slowCall: 0.12,                                  // replay speed as a close ball lands (her touches and the turning point play at full speed since Dec 7)
    speedRun: 170,                                   // a player running faster than this (world px/s) trails speed lines
    // after a key rally (Eli, 2026-12-07: less dead time, and a hard swing's ball bounces)
    tailLast: 0.5, tailReplay: 0.8, holdLast: 1200,  // seconds the last step and the replay run on after the ball lands; ms the result line holds
    bounceUp: 0.35, bounceFwd: 0.16, bounceLoss: 0.4, bounceMax: 2.6, bounceN: 2   // a hard swing's bounce: share of the landing speed kept up and forward, kept per bounce, top speed up (m/s), bounces. Sand soaks up a spike: about 1.7 m of hop and roll (Dec 8: 0.55 forward carried the ball ~7 m, out of the court, after a kill that landed in)
  };
  function fxMotion() { return !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // A shadow on the sand under something z world px up: smaller and fainter the higher it is, so the ball's height reads (J1).
  function drawShadow(x, d, w, z) {
    var u = Math.min(1, Math.max(0, z || 0) / FX.shadowFade), k = 1 - (1 - FX.shadowMin) * u, ww = Math.max(2, Math.round(w * k));
    var g = proj(x, d, 0); cx.globalAlpha = 0.25 * (1 - 0.5 * u); px(cx, Math.round(g.x - ww / 2), Math.round(g.y), ww, 2, tok('--line')); cx.globalAlpha = 1;
  }
  // The net ripples where the ball or a player hits it (J7): watches the ball cross the net plane below the tape.
  function netWatch(now) {
    var b = arena.ball, p = arena.netPrev; arena.netPrev = b ? { x: b.x, z: b.z } : null;
    if (!b || !p || (p.x - NETX) * (b.x - NETX) > 0 && Math.abs(b.x - NETX) > 1.5) return;
    if (Math.min(p.z, b.z) <= NETH + 1.5 && Math.max(p.z, b.z) > 0 && !(arena.netHit && now - arena.netHit.t0 < FX.net * 0.6)) arena.netHit = { t0: now, d: clamp(b.d, 0, 1) };
  }
  // sideways mesh offset at position t (0 far post, 1 near post) along the net
  function netDx(t, now) {
    var h = arena.netHit; if (!h || !fxMotion()) return 0;
    var age = now - h.t0; if (age < 0 || age > FX.net) return 0;
    var near = Math.max(0, 1 - Math.abs(t - h.d) / FX.netReach);
    return Math.round(FX.netPx * near * Math.sin(age / 45) * (1 - age / FX.net));
  }

  /* ---------- background (painted once per theme, then reused) ---------- */
  function rgbOf(c) {
    c = String(c).trim(); var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c);
    if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
    m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/i.exec(c); return m ? [+m[1], +m[2], +m[3]] : [128, 128, 128];
  }
  function mixC(a, b, t) { var A = rgbOf(a), B = rgbOf(b); return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(',') + ')'; }
  function lumOf(c) { var A = rgbOf(c); return (0.299 * A[0] + 0.587 * A[1] + 0.114 * A[2]) / 255; }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  var BGV = { venue: 'beach', tod: null };   // set from the match being shown
  var bgCache = { key: '', c: null }, CRWD = { list: [], walk: [], hor: 0 };
  // the crowd lives: they shift in their seats, a few chat or stretch, they jump up on points (mostly for their team),
  // stand and roar on big plays, grab their heads on a near miss, and a few people walk along the front of the stand
  function drawCrowd(g, t, quiet) {
    var A = !quiet && typeof arena !== 'undefined' && arena ? arena : null, now = performance.now(), Pt = A && A.crowdPt && now - A.crowdPt.t < 1400 ? A.crowdPt : null, el = Pt ? now - Pt.t : 0;
    var ooh = A && A.crowdOoh && now - A.crowdOoh < 1300, win = A && A.cheerAll, P = function (x, y, w, h, c) { g.fillStyle = pal(c); g.fillRect(x, y, w, h); };
    var hand = function (c) { return c.skin; };
    CRWD.list.forEach(function (c) {
      var dy = 0, arms = 0, stand = 0, ph = t / 1000 + c.ph;
      if (Math.sin(ph * 0.7) > 0.93) dy = -1;                                          // shifting in the seat
      if (win) { stand = 1; arms = Math.floor(now / 180 + c.ph) % 2 ? 2 : 1; }
      else if (Pt) {
        var mine = c.team === Pt.side, go = Pt.big ? (c.team !== 1 - Pt.side) || c.hype > 0.6 : mine && c.hype > 0.25;
        var dl = (c.hype * 220) % 260;                                                 // not everybody reacts at the same instant
        if (go && el > dl && el < 900 + dl) { stand = Pt.big ? 1 : 0; arms = Pt.big || c.hype > 0.7 ? (Math.floor((el + c.ph * 100) / 160) % 2 ? 2 : 1) : 1; dy = Math.floor((el + c.ph * 90) / 200) % 2 ? -1 : 0; }
        else if (!Pt.big && c.team === 1 - Pt.side && c.hype > 0.7 && el > 200 && el < 900) arms = 3;   // the other team's fans: head in hands
      }
      else if (ooh && c.hype > 0.35) arms = 3;
      else if (Math.sin(ph * 0.31 + c.x) > 0.985) arms = 1;                            // someone stretches
      var y = c.y + dy - stand;
      P(c.x, y + 2, 3, 2 + stand, c.sh); P(c.x + 1, y, 2, 2, c.skin);
      if (arms === 1) { P(c.x - 1, y - 1, 1, 2, hand(c)); P(c.x + 3, y - 1, 1, 2, hand(c)); }
      else if (arms === 2) { P(c.x - 1, y - 2, 1, 3, hand(c)); P(c.x + 3, y - 2, 1, 3, hand(c)); }
      else if (arms === 3) { P(c.x, y - 1, 1, 1, hand(c)); P(c.x + 2, y - 1, 1, 1, hand(c)); }
    });
    var fy = CRWD.hor + 13;
    CRWD.walk.forEach(function (w, i) {
      var cyc = (t / 1000 + w.pause) % 40, x = ((w.x0 + w.v * Math.min(cyc, 30)) % (W + 20) + W + 20) % (W + 20) - 10, step = Math.floor(t / 220 + i) % 2;
      if (cyc > 30) step = 0;   // stops to look at the court
      P(x, fy - 3, 3, 3, w.sh); P(x + 1, fy - 5, 2, 2, w.skin); P(x + (step ? 0 : 2), fy, 1, 1, w.sh);
    });
  }
  function bgCanvas(indoor) {
    var key = [indoor, BGV.venue, BGV.tod, tok('--sky'), tok('--floor'), tok('--wood'), tok('--panel2'), tok('--hc-gray'), JSON.stringify(scene()), CROWD_NOW].join('|');
    if (bgCache.key === key && bgCache.c) return bgCache.c;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'), P = function (x, y, w, h, col, al, ramp) { g.globalAlpha = al == null ? 1 : al; g.fillStyle = palIn(col, ramp); g.fillRect(x, y, w, h); g.globalAlpha = 1; };   // ramp: keep a surface to its own palette colors
    var SCN = scene(), GYM = BGV.venue === 'gym'; if (SCN.sky === 'auto' && BGV.tod) SCN.sky = BGV.tod;
    var sky = GYM ? '#3A4157' : (SKYC[SCN.sky] || tok('--sky')), night = SCN.sky === 'night' || (SCN.sky === 'auto' && lumOf(tok('--sky')) < 0.35), sunset = SCN.sky === 'sunset', HOR = GTOP - 24;
    if (!indoor) {
      if (GYM) {
        // indoor sand gym: steel trusses, hanging lights, banners, a scoreboard, bleachers on the far side
        var wl1 = '#262C3F', wl2 = '#3B4460', hor = '#4A536F';
        for (var gi = 0; gi < 8; gi++) P(0, Math.round(gi * HOR / 8), W, Math.ceil(HOR / 8) + 1, mixC(wl1, wl2, gi / 7));
        for (var gx = 0; gx < W; gx += 16) P(gx, 0, 1, HOR, mixC(wl2, '#000000', 0.25), 0.5);                  // wall panels
        P(0, 6, W, 2, '#596381'); for (var tx2 = 0; tx2 < W; tx2 += 20) { for (var tk = 0; tk < 10; tk++) { P(tx2 + tk, 8 + tk * 0.6, 1, 1, '#596381'); P(tx2 + 19 - tk, 8 + tk * 0.6, 1, 1, '#596381'); } }   // roof truss
        [[60, '#D8463B'], [150, '#1F8FC4'], [240, '#E2A93B']].forEach(function (bn) { P(bn[0], 16, 26, 12, mixC(bn[1], wl2, 0.2)); P(bn[0] + 3, 19, 20, 2, '#F7F3E8', 0.8); P(bn[0] + 3, 23, 14, 1, '#F7F3E8', 0.6); P(bn[0] + 11, 28, 4, 3, mixC(bn[1], wl2, 0.2)); });   // team banners
        P(112, 14, 30, 14, '#11141F'); P(113, 15, 28, 12, '#1B2030'); P(116, 18, 8, 5, '#E2574A'); P(130, 18, 8, 5, '#E2574A');   // scoreboard
        [40, 100, 160, 220, 280].forEach(function (lx2) { P(lx2 - 1, 0, 1, 9, '#596381'); P(lx2 - 5, 9, 10, 3, '#9AA3BD'); P(lx2 - 4, 12, 8, 1, '#FFF6D0'); P(lx2 - 14, 13, 28, 20, '#FFF6D0', 0.05); });   // hanging lights
        var night = true, sunset = false;
      } else {
      // sky: soft banded gradient with dithered seams
      var top = night ? mixC(sky, '#04061a', 0.45) : mixC(sky, '#4E97C9', 0.45), hor = night ? mixC(sky, '#4a3f78', 0.45) : mixC(sky, '#FFF4DC', 0.55);
      if (sunset) { top = '#3E3A7E'; hor = '#F59A5B'; }
      var nb = 8;
      for (var i = 0; i < nb; i++) {
        var y0 = Math.round(i * HOR / nb), y1 = Math.round((i + 1) * HOR / nb), cA = mixC(top, hor, i / (nb - 1));
        P(0, y0, W, y1 - y0 + 1, cA);
        if (i < nb - 1) { var cB = mixC(top, hor, (i + 1) / (nb - 1)); for (var x = i % 2; x < W; x += 2) P(x, y1 - 1, 1, 1, cB); }
      }
      if (night) { for (var st = 0; st < 34; st++) P(Math.floor(hash(st) * W), Math.floor(hash(st + 99) * (HOR - 6)), 1, 1, '#F5ECD6', 0.35 + hash(st + 7) * 0.5); }
      // sun (moon at night) with a soft halo
      var sx = 258, sy = sunset ? HOR - 7 : 13, sc = night ? '#E9E4CF' : sunset ? '#FFB257' : '#FFE7A3';
      P(sx - 9, sy - 5, 18, 10, sc, 0.18); P(sx - 6, sy - 8, 12, 16, sc, 0.18);
      P(sx - 5, sy - 3, 10, 6, sc); P(sx - 3, sy - 5, 6, 10, sc); P(sx - 4, sy - 4, 8, 8, sc);
      if (night) { P(sx - 2, sy - 2, 2, 2, mixC(sc, top, 0.25)); P(sx + 1, sy + 1, 2, 1, mixC(sc, top, 0.25)); }
      // distant hills, two layers
      var far = night ? mixC(sky, '#0a0f2c', 0.35) : mixC(hor, '#7FA9B4', 0.55), near = night ? mixC(sky, '#070a1f', 0.6) : mixC(hor, '#6E9C86', 0.7);
      for (var hx = 0; hx < W; hx++) {
        var h1 = 7 + 3 * Math.sin(hx / 27) + 2 * Math.sin(hx / 11 + 1.3), h2 = 4 + 2.5 * Math.sin(hx / 19 + 2) + 1.5 * Math.sin(hx / 7);
        P(hx, Math.round(HOR - h1), 1, Math.round(h1) + 1, far); P(hx, Math.round(HOR - h2 + 2), 1, Math.round(h2) + 1, near);
      }
      // a couple of palms
      (SCN.palms === 'off' ? [] : [[38, 0], [292, 1]]).forEach(function (pt) {
        var px0 = pt[0], tr = night ? '#05081A' : mixC(near, '#3E5C4A', 0.6);
        for (var k = 0; k < 14; k++) P(px0 + Math.round(Math.sin(k / 5 + pt[1]) * 1.5), HOR - k, 1, 1, tr);
        var tx = px0 + Math.round(Math.sin(13 / 5 + pt[1]) * 1.5), ty = HOR - 14;
        [[-6, 2], [-4, 0], [-2, -1], [0, -1], [2, -1], [4, 0], [6, 2], [-5, 1], [5, 1]].forEach(function (f) { P(tx + f[0], ty + f[1], 2, 1, tr); });
      });
      }
      // bleachers with a calm, muted crowd
      var stand = mixC(tok('--hc-gray'), sky, night ? 0.5 : 0.25), slat = mixC(stand, '#1B2340', 0.25);
      P(0, HOR, W, 16, stand);
      for (var r2 = 0; r2 < 3; r2++) P(0, HOR + 4 + r2 * 4, W, 1, slat);
      var skins = [tok('--sk1'), tok('--sk2'), tok('--sk3'), tok('--sk4')], shirts = [tok('--up'), tok('--leg'), tok('--good'), tok('--sand'), tok('--ball'), tok('--opp')];
      CRWD = { list: [], walk: [], stand: stand, hor: HOR };   // the people are drawn live every frame (drawCrowd) so they can move
      for (var cxp = 3; cxp < W - 3; cxp += 5) for (var row = 0; row < 3; row++) {
        var hv = hash(cxp * 3 + row * 101); if (hv < (CROWD_NOW != null && SCN.crowd !== 'empty' ? CROWD_NOW : (CROWD[SCN.crowd] || 0.35))) continue;
        CRWD.list.push({ x: cxp, y: HOR + 1 + row * 4, row: row, sh: mixC(shirts[Math.floor(hash(cxp + row) * shirts.length)], stand, 0.32), skin: mixC(skins[Math.floor(hv * 4) % 4], stand, 0.18), ph: hash(cxp * 7 + row) * 6.28, team: hash(cxp * 13 + row * 7) < 0.4 ? 0 : hash(cxp * 13 + row * 7) < 0.8 ? 1 : 2, hype: hash(cxp + row * 31) });
      }
      var nW = CROWD_NOW != null && CROWD_NOW >= 0.9 ? 0 : CROWD_NOW != null && CROWD_NOW >= 0.6 ? 1 : 3;
      for (var wk = 0; wk < nW; wk++) CRWD.walk.push({ x0: hash(wk + 41) * W, v: (hash(wk + 71) < 0.5 ? -1 : 1) * (6 + hash(wk + 91) * 8), sh: mixC(shirts[wk % shirts.length], stand, 0.3), skin: mixC(skins[wk % 4], stand, 0.2), pause: hash(wk + 3) * 20 });
      P(0, HOR + 15, W, 1, mixC(stand, '#1B2340', 0.4));
      var LITE = night && SCN.sky === 'night' && !GYM;
      // sand: hazier toward the back, light ripples and speckles
      var fl = tok('--floor'), back = mixC(fl, hor, night ? 0.2 : 0.18), front = night ? shade(fl, 0.95) : mixC(fl, '#FFF1D0', 0.08);
      var sTop = HOR + 16;
      P(0, sTop, W, H - sTop, mixC(back, front, 0.5), null, 'sand');   // one sand color (Eli, Dec 7: bands read as two shades); depth comes from the speckles
      for (var sp = 0; sp < 260; sp++) {
        var sxp = Math.floor(hash(sp + 500) * W), syp = sTop + 2 + Math.floor(hash(sp + 900) * (H - sTop - 2)), dk = hash(sp + 1300) < 0.5;
        P(sxp, syp, hash(sp + 1700) < 0.3 ? 3 : 1, 1, dk ? shade(fl, 0.9) : mixC(fl, '#FFFFFF', 0.25), 0.55);
      }
      if (GYM) { P(0, sTop, W, 2, '#2A2F3C'); P(0, sTop + 2, W, 1, '#3B4153'); for (var gl = 0; gl < 5; gl++) { var gcx = 40 + gl * 60; for (var gr2 = 0; gr2 < 6; gr2++) P(gcx - 18 - gr2 * 4, sTop + 3 + gr2 * 10, 36 + gr2 * 8, 10, '#FFF3D0', 0.035); } }   // pit edge + light pools from the ceiling lamps
      if (LITE) {
        [[8, 1], [W - 9, -1]].forEach(function (tw) { var bx2 = tw[0]; P(bx2, 4, 2, sTop - 2, '#2A3150'); P(bx2 - 4 * (tw[1] > 0 ? 0 : 1), 2, 6, 4, '#9AA3BD'); P(bx2 - 4 * (tw[1] > 0 ? 0 : 1) + 1, 3, 4, 2, '#FFF6D0'); });   // light towers
        for (var lp = 0; lp < 7; lp++) { var w2 = 60 + lp * 26; P(W / 2 - w2 / 2, sTop + lp * 9, w2, 9, '#FFF1C8', 0.045); }   // a pool of light on the court
      }
    } else {
      var wall = tok('--panel2'), wallTop = mixC(wall, '#1B2340', 0.12);
      for (var w = 0; w < 6; w++) P(0, Math.round(w * (GTOP - 6) / 6), W, Math.ceil((GTOP - 6) / 6) + 1, mixC(wallTop, wall, w / 5));
      for (var lj = 0; lj < 8; lj++) { P(14 + lj * 40, 8, 20, 5, mixC(wall, '#FFFFFF', 0.5)); P(14 + lj * 40, 13, 20, 1, mixC(wall, '#1B2340', 0.2)); }
      [[40, tok('--leg')], [140, tok('--up')], [240, tok('--sand')]].forEach(function (bn) { P(bn[0], 20, 34, 10, mixC(bn[1], wall, 0.35)); P(bn[0], 30, 34, 1, mixC(bn[1], '#1B2340', 0.3)); });
      P(0, GTOP - 8, W, 2, mixC(wall, '#1B2340', 0.35));
      var wd = tok('--wood');
      P(0, GTOP - 6, W, H - GTOP + 6, wd);
      for (var yy = GTOP - 6, pk = 0; yy < H; yy += 7, pk++) {
        P(0, yy, W, 1, shade(wd, 0.86));
        for (var xx = (pk % 2) * 23; xx < W; xx += 46) P(xx, yy, 1, 7, shade(wd, 0.9));
      }
      for (var gl = 0; gl < 40; gl++) P(Math.floor(hash(gl + 50) * W), GTOP + Math.floor(hash(gl + 80) * (H - GTOP)), 6, 1, mixC(wd, '#FFFFFF', 0.18), 0.5);
    }
    bgCache = { key: key, c: c };
    return c;
  }
  // pennant on top of a post: hangs limp when calm, stands out and flaps when it's windy
  function drawFlag(x, y, t, env) {
    var L = tok('--line'), str = env && env.beach ? env.str : 0, dir = env && env.wind ? env.wind : 1, col = tok('--leg'), col2 = shade(col, 0.72);
    px(cx, x, y - 9, 1, 9, L);
    if (!str) { px(cx, x + 1, y - 9, 2, 5, col); px(cx, x + 3, y - 8, 1, 3, col2); return; }
    var len = str === 1 ? 7 : 10, ph = t / (str === 1 ? 170 : 75);
    for (var i = 0; i < len; i++) {
      var hgt = Math.max(1, Math.round(4 - i * 3 / len)), wv = Math.round(Math.sin(ph - i * 0.8) * (str === 1 ? 0.8 : 1.1) + (str === 1 ? i * 0.3 : 0));
      px(cx, x + dir * (1 + i), y - 9 + Math.round((4 - hgt) / 2) + wv, 1, hgt, i % 4 < 2 ? col : col2);
    }
  }
  function drawClouds() {
    var SCN = scene(); if (SCN.clouds === 'off') return;
    var sky = SKYC[SCN.sky] || tok('--sky'), night = SCN.sky === 'night' || (SCN.sky === 'auto' && lumOf(tok('--sky')) < 0.35), t = performance.now() / 1000;
    var col = night ? mixC(sky, '#9AA3D6', 0.25) : mixC(sky, '#FFFFFF', 0.75);
    cx.globalAlpha = night ? 0.45 : 0.9;
    [[20, 8, 1, 3.2], [120, 16, 0.8, 2.1], [210, 6, 1.2, 2.7], [300, 20, 0.7, 1.6]].forEach(function (cl) {
      var wv = arena && arena.env && arena.env.beach ? arena.env.wind * (0.4 + arena.env.str * 0.9) : 1, x = ((((cl[0] + t * cl[3] * wv) % (W + 60)) + W + 60) % (W + 60)) - 30, y = cl[1], k = cl[2];
      px(cx, Math.round(x), y + 3, Math.round(30 * k), 4, col); px(cx, Math.round(x + 5 * k), y, Math.round(14 * k), 4, col); px(cx, Math.round(x + 14 * k), y + 1, Math.round(10 * k), 3, col);
    });
    cx.globalAlpha = 1;
  }
  var FXC = { call: '--hc-gray', good: '--good', hard: '--fx-hard', roll: '--fx-roll', float: '--fx-float', cut: '--fx-cut', tip: '--fx-cut', lob: '--fx-lob' };
  var KEY_HOLD = 1350;
  var KEY_LOOK = {
    point: { color: '--sand', zoom: 0.21, stop: 160, rays: 16, reach: 35 },
    edge: { color: '--good', zoom: 0.15, stop: 115, rays: 10, reach: 27 },
    live: { color: '--up', zoom: 0.11, stop: 85, rays: 6, reach: 19 },
    miss: { color: '--leg', zoom: 0.15, stop: 120 }
  };
  function keyChoiceLabel(touch, choice) {
    if (touch === 'serve') return 'Serve · ' + SERVE_AIMS[choice];
    if (touch === 'attack') return 'Attack · ' + ATL[choice];
    if (touch === 'set' || touch === 'dig') return COACH_NAMES[touch][1][choice];
    var call = CALLS2[choice];
    return call.charAt(0).toUpperCase() + call.slice(1);
  }
  function keyPlayLabel(e) {
    if (e.a === 'serve') return keyChoiceLabel('serve', e.zone);
    return keyChoiceLabel(e.coached, e.choice || e.call);
  }
  function keyContactResult(contact, result) {
    if (!contact || !contact.coached) return null;
    if (contact.coached === 'set' && contact.a !== 'attack') {
      if (contact.a === 'joust') return ['Joust at the net', 'live'];
      return ({ perfect: ['Perfect set!', 'point'], good: ['Good set', 'edge'], tight: ['Tight set', 'live'],
        off: ['Off-net set', 'live'], overset: ['Overset', 'miss'], bhe: ['Handling fault', 'miss'] })[contact.sq];
    }
    if (!result) return null;
    if (contact.a === 'serve') {
      if (result.a === 'ace') return ['Ace!', 'point'];
      if (result.a === 'shank') return ['Forced shank', 'point'];
      if (result.a === 'serr') return ['Serve missed', 'miss'];
      return result.q === 0 ? ['Tough pass', 'edge'] : ['Passed in play', 'live'];
    }
    if (contact.s === 0) {
      if (result.a === 'kill' || (result.a === 'dig' && result.lost)) return [result.tool ? 'Off the block!' : 'Kill!', 'point'];
      if (result.a === 'block') return result.cover ? ['Covered the block', 'live'] : ['Blocked', 'miss'];
      if (result.a === 'dig') return ['The defense dug it', 'live'];
      if (result.a === 'net' && !result.hitter) return ['Block fault', 'live'];
      return ['Attack missed', 'miss'];
    }
    if (result.a === 'block') return result.cover ? ['Block touch', 'edge'] : ['Stuff block!', 'point'];
    if (result.a === 'dig') {
      if (result.lost) return ['Dig lost', 'miss'];
      if (result.pancake) return ['Pancake save!', 'edge'];
      return [result.touch ? 'Block touch' : result.great ? 'Great dig!' : 'Dug it up', 'edge'];
    }
    if (result.a === 'kill') return [result.tool ? 'Tooled off hands' : 'Shot got through', 'miss'];
    if (result.a === 'net' && !result.hitter) return ['Block fault', 'miss'];
    return ['Hitter error', 'live'];
  }
  function showKeyAction(text) {
    play.keyContact = null;
    play.keyAction = { text: text, motion: !matchMedia('(prefers-reduced-motion: reduce)').matches };
    $('coachStatus').textContent = 'Locked in. ' + text;
    sfx('key-call');
  }
  function showKeyContact(result) {
    var now = performance.now(), b = arena.ball;
    var motion = !!b && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    play.keyAction = null;
    var until = motion ? now + KEY_LOOK[result[1]].stop : now;
    play.keyContact = { text: result[0], tone: result[1], at: now, ball: b, motion: motion, stopUntil: until };
    $('coachStatus').textContent = (play.tlr ? 'Key rally. ' : '') + result[0];
    sfx('key-' + result[1]);
    if (motion) arena.hitstop = Math.max(arena.hitstop || 0, until);
  }
  function drawKeyBeat(action, key, age, ink) {
    var look = key && KEY_LOOK[key.tone], color = tok(look ? look.color : '--sand');
    if (key && key.motion && age < 470) {
      var at = proj(key.ball.x, key.ball.d, key.ball.z), fade = 1 - age / 470;
      var x = clamp(Math.round(at.x), 8, W - 8), y = clamp(Math.round(at.y), 8, H - 8);
      cx.globalAlpha = 0.8 * fade + 0.15;
      if (key.tone === 'miss') {
        var yy = y + Math.round(age / 63);
        line(x - 8, yy - 8, x + 8, yy + 8, ink); line(x + 8, yy - 8, x - 8, yy + 8, ink);
        line(x - 7, yy - 8, x + 9, yy + 8, color); line(x + 9, yy - 8, x - 7, yy + 8, color);
      } else {
        for (var i = 0; i < look.rays; i++) {
          var angle = i * 2 * Math.PI / look.rays, dx = Math.cos(angle), dy = Math.sin(angle) * 0.72;
          var start = 6 + age * 0.035, end = start + look.reach * fade * (i % 2 ? 0.66 : 1);
          line(x + dx * start, y + dy * start, x + dx * end, y + dy * end, i % 2 ? tok('--ball') : color);
        }
        if (age < 160) px(cx, x - 2, y - 2, 5, 5, tok('--ball'));
      }
      cx.globalAlpha = 1;
    }
    // Keep the scoreboard-sized label and frame steady while the court moves underneath.
    cx.setTransform(2, 0, 0, 2, 0, 0);
    var inset = 3, bar = key ? 25 : 16;
    [inset, W - inset - bar].forEach(function (x) {
      px(cx, x, inset, bar, 2, color); px(cx, x, H - inset - 2, bar, 2, color);
    });
    var head = 'KEY RALLY', label = String(key ? key.text : action.text).toUpperCase();
    cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'center';
    var width = Math.max(105, Math.ceil(cx.measureText(label).width) + 16);
    var left = Math.round((W - width) / 2), y0 = 5;
    px(cx, left, y0, width, 25, ink);
    px(cx, left + 1, y0 + 12, width - 2, 12, color);
    cx.font = '6px "Press Start 2P", monospace'; cx.fillStyle = pal(color); cx.fillText(head, W / 2, y0 + 9);
    cx.font = '8px "Press Start 2P", monospace'; cx.fillStyle = pal('#0D1427'); cx.fillText(label, W / 2, y0 + 21);
  }
  function drawScene() {
    if (!arena) return; var nowW0 = performance.now();
    var indoor = arena.fmt === 6, L = tok('--line'), lineCol = indoor ? tok('--ball') : (LINEC[scene().lines] || tok('--up'));
    var mo = fxMotion(), shkBig = mo && arena.shakeBig && performance.now() - arena.shakeBig < FX.shakeBig, shk = shkBig ? (Math.floor(performance.now() / 28) % 2 ? FX.shakeBigPx : -FX.shakeBigPx) : mo && arena.shake && performance.now() - arena.shake < FX.shake ? (Math.floor(performance.now() / 30) % 2 ? FX.shakePx : -FX.shakePx) : 0;
    var key = play && !play.done && play.keyContact, keyAge = key ? nowW0 - key.at : Infinity;
    if (keyAge >= KEY_HOLD) key = null;
    var action = play && !play.done && play.keyAction;
    var inFlight = action && play.seg && play.seg.keyFlight && arena.ball;
    var zoom = 1, focusBall = null, lgz = null, R7 = play && play.tlr && !play.tlr.step && play.tlr.motion && play.tlr.cam ? play.tlr : null;
    arena.camZ = 0;
    if (R7) {   // K7 (2C): the replay's action camera, with her contact punch and Legend's punch-in on top
      zoom += (arena.camZ = FX.camZoom * clamp((R7.t - R7.t0) / Math.max(R7.lead, 0.6), 0, 1)); focusBall = R7.cam;
      if (key && key.motion) zoom += KEY_LOOK[key.tone].zoom * Math.pow(Math.max(0, 1 - keyAge / 680), 1.4);
      if (lgShow() && (lgz = legendZoom())) { zoom += lgz.z; focusBall = lgz.f; }
    } else if (key && key.motion) {
      zoom += KEY_LOOK[key.tone].zoom * Math.pow(Math.max(0, 1 - keyAge / 680), 1.4);
      focusBall = key.ball;
    } else if (inFlight && action.motion) {
      zoom += 0.10 * Math.sin(Math.min(1, play.t / play.seg.dur) * Math.PI / 2);
      focusBall = arena.ball;
    } else if (play && play.tlr && lgShow() && (lgz = legendZoom())) { zoom += lgz.z; focusBall = lgz.f;   // Legend's punch-in in a key rally replay
    } else if (play && play.tlr && play.tlr.cam && play.tlr.motion) {   // Key Rallies K3R: the camera follows the ball
      zoom += TLR.zoom * clamp((play.tlr.t - play.tlr.t0) / play.tlr.lead, 0, 1);
      focusBall = play.tlr.cam;
    } else if (play && play.legend && !play.tlr && (lgz = legendZoom())) { zoom += lgz.z; focusBall = lgz.f; }   // Legend: the punch-in on a hero shot
    // the camera never snaps back to the full court (Dec 8: it did at the end of a key rally step and of its replay): once
    // nothing holds it in, it eases out from where it was over about half a second
    if (zoom > 1 && focusBall) arena.camOut = { z: zoom, f: { x: focusBall.x, d: focusBall.d, z: focusBall.z }, t: nowW0 };
    else if (arena.camOut && mo) { var zo = 1 + (arena.camOut.z - 1) * Math.exp(-(nowW0 - arena.camOut.t) / 160); if (zo > 1.002) { zoom = zo; focusBall = arena.camOut.f; } else arena.camOut = null; }
    else arena.camOut = null;
    cx.setTransform(2, 0, 0, 2, 0, 0); cx.imageSmoothingEnabled = false; px(cx, 0, 0, W, H, indoor ? tok('--panel2') : tok('--sky'));
    if (zoom > 1) {
      var focus = proj(focusBall.x, focusBall.d, focusBall.z);
      var zx = clamp(focus.x, 24, W - 24), zy = clamp(focus.y, 16, H - 16);
      cx.setTransform(2 * zoom, 0, 0, 2 * zoom, Math.round((shk - zx * (zoom - 1)) * 2), Math.round((shk / 2 - zy * (zoom - 1)) * 2));
    } else if (shk) cx.setTransform(2, 0, 0, 2, shk * 2, Math.round(shk / 2) * 2);
    var VM = cx.getTransform(); arena.vm = [VM.a, VM.b, VM.c, VM.d, VM.e, VM.f];   // this frame's camera, for the key rally overlay (#krOver)
    px(cx, -3, -3, W + 6, H + 6, indoor ? tok('--panel2') : tok('--sky'));
    cx.drawImage(bgCanvas(indoor), 0, 0);
    var GYMV = arena.env && arena.env.venue === 'gym';
    if (!indoor) { if (!GYMV) drawClouds(); drawCrowd(cx, nowW0); }
    var EV = arena.env || {}, nowW = performance.now();
    if (!indoor && (EV.wx === 'overcast' || EV.wx === 'drizzle')) { cx.globalAlpha = EV.wx === 'drizzle' ? 0.62 : 0.5; px(cx, -3, -3, W + 6, GTOP - 6, '#A3AAB3'); cx.globalAlpha = 1; }   // grey sky hides the sun
    var sl = sandLayer(); if (sl) cx.drawImage(sl, 0, 0);
    if (!indoor && EV.wx === 'drizzle') { cx.globalAlpha = 0.12; px(cx, -3, GTOP - 8, W + 6, H, '#2E3D4E'); cx.globalAlpha = 1; }   // damp, darker sand
    // wind you can see: sand blowing low across the court
    if (!indoor && EV.beach && EV.str >= 1) {
      var dtw = Math.min(0.05, (nowW - (arena.blowT || nowW)) / 1000); arena.blowT = nowW; arena.blow = arena.blow || [];
      if (fxR() < (EV.str === 2 ? 0.45 : 0.1)) arena.blow.push({ x: EV.wind > 0 ? -6 : W + 6, y: GTOP + 2 + fxR() * (H - GTOP - 6), v: (70 + fxR() * 60) * EV.str, l: 2 + Math.floor(fxR() * 4) });
      arena.blow = arena.blow.filter(function (q) { q.x += EV.wind * q.v * dtw; return q.x > -12 && q.x < W + 12; });
      cx.globalAlpha = 0.45; var bc = mixC(tok('--sand'), '#FFFFFF', 0.45); arena.blow.forEach(function (q) { px(cx, Math.round(q.x), Math.round(q.y), q.l, 1, bc); }); cx.globalAlpha = 1;
    }
    // court lines
    var a = proj(22, 0.06), b = proj(298, 0.06), c2 = proj(298, 0.94), e = proj(22, 0.94);
    line(a.x, a.y, b.x, b.y, lineCol); line(b.x, b.y, c2.x, c2.y, lineCol); line(c2.x, c2.y, e.x, e.y, lineCol); line(e.x, e.y, a.x, a.y, lineCol);
    if (indoor) { var l1 = proj(107, 0.06), l2 = proj(107, 0.94), r1 = proj(213, 0.06), r2 = proj(213, 0.94); line(l1.x, l1.y, l2.x, l2.y, lineCol); line(r1.x, r1.y, r2.x, r2.y, lineCol); }
    // shadows
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) { drawShadow(pl.x, pl.d, 9, pl.jh); }); });
    if (arena.ball) drawShadow(arena.ball.x, clamp(arena.ball.d, 0, 1.1), 4, arena.ball.z);
    netWatch(nowW0);
    // far post + net
    var nf = proj(NETX, -0.04, 0), nn = proj(NETX, 1.04, 0), nft = proj(NETX, -0.04, NETH), nnt = proj(NETX, 1.04, NETH);
    px(cx, Math.round(nf.x) - 1, Math.round(nft.y), 2, Math.round(nf.y - nft.y), L);
    if (!indoor) drawFlag(Math.round(nf.x), Math.round(nft.y), nowW, EV);
    var items = [];
    arena.sides.forEach(function (sd, s) { sd.forEach(function (pl) { items.push({ d: pl.d, draw: function () {
      var outlined = s === 1 && play && play.seg && play.seg.serveFocus;   // a serve she aimed: the receivers are outlined
      drawPerson(pl, mqEli() ? tok(s === 0 ? '--leg' : '--opp') : teamJ(arena.sides[s][0].p.look, tok(s === 0 ? '--leg' : '--opp')), outlined ? tok('--sand') : null);
    } }); }); });
    if (!indoor) items.push({ d: 1.045, draw: function () { drawFlag(Math.round(nn.x), Math.round(nnt.y), nowW, EV); } });
    items.push({ d: 0.5, draw: function () {
      cx.globalAlpha = 0.35;
      var nowN = performance.now(); for (var k = 0; k <= 60; k++) { var t = k / 60, xx = nft.x + (nnt.x - nft.x) * t + netDx(t, nowN), yy = nft.y + (nnt.y - nft.y) * t; if (k % 3 === 0) px(cx, Math.round(xx), Math.round(yy), 1, 14, L); else { px(cx, Math.round(xx), Math.round(yy) + 4, 1, 1, L); px(cx, Math.round(xx), Math.round(yy) + 9, 1, 1, L); } }
      cx.globalAlpha = 1;
      var tapeC = TAPEC[scene().tape] || tok('--ball'); line(nft.x, nft.y, nnt.x, nnt.y, tapeC); line(nft.x, nft.y + 1, nnt.x, nnt.y + 1, tapeC);
      line(nft.x, nft.y + 14, nnt.x, nnt.y + 14, L);
    } });
    if (arena.ball && arena.trail && arena.trail.length > 1) items.push({ d: clamp(arena.ball.d, 0, 1), draw: function () {
      var tr = arena.trail, last = proj(tr[tr.length - 1].x, tr[tr.length - 1].d, tr[tr.length - 1].z);
      var hc = tok(arena.trailC || '--fx-hard'), nT = tr.length;
      tr.slice(0, -1).forEach(function (q, i) { var g2 = proj(q.x, q.d, q.z), sz = i > nT - 4 ? 3 : 2; cx.globalAlpha = 0.25 + (i / nT) * 0.6; px(cx, Math.round(g2.x) - 1, Math.round(g2.y) - 2, sz, sz, hc); });
      for (var u = 1; u < nT; u++) { var a1 = proj(tr[u - 1].x, tr[u - 1].d, tr[u - 1].z), b1 = proj(tr[u].x, tr[u].d, tr[u].z); cx.globalAlpha = 0.5 * u / nT; line(a1.x, a1.y - 1, b1.x, b1.y - 1, hc); }
      cx.globalAlpha = 1;
    } });
    if (arena.path && arena.path.length) {
      var nowP = performance.now();
      arena.path = arena.path.filter(function (q) { return nowP - q.t0 < 1100; });
      items.push({ d: 0.502, draw: function () {
        arena.path.forEach(function (q) { var g3 = proj(q.x, q.d, q.z), age = (nowP - q.t0) / 1100; cx.globalAlpha = 0.85 * (1 - age); px(cx, Math.round(g3.x) - 1, Math.round(g3.y) - 2, 2, 2, tok(FXC[q.bs] || '--ball')); });
        cx.globalAlpha = 1;
      } });
    }
    if (arena.ball) items.push({ d: clamp(arena.ball.d, 0, 1) + 0.001, draw: function () {
      var bp = proj(arena.ball.x, arena.ball.d, arena.ball.z), bx = Math.round(bp.x * 2) / 2, by = Math.round(bp.y * 2) / 2, fx = FXC[arena.bs];
      if (fx) { cx.globalAlpha = 0.9; px(cx, bx - 3, by - 4, 6, 6, tok(fx)); cx.globalAlpha = 1; }
      var BB = ballPal(); px(cx, bx - 2, by - 3, 4, 4, BB.m); px(cx, bx - 2, by + 1, 4, 1, L);
      // panels show spin: fast for hard hits, slow for rolls and lobs, none for floats
      var per = { hard: 35, roll: 80, cut: 60, tip: 120, lob: 150, normal: 110 }[arena.bs], ph = per ? Math.floor(performance.now() / per) % 4 : 0;
      if (scene().ball === 'hand-drawn') {   // Bare's 4x4 ball (art/items/ball.png), turned a quarter per spin step
        for (var by2 = 0; by2 < 4; by2++) for (var bx2 = 0; bx2 < 4; bx2++) { var sx3 = ph === 0 ? bx2 : ph === 1 ? by2 : ph === 2 ? 3 - bx2 : 3 - by2, sy3 = ph === 0 ? by2 : ph === 1 ? 3 - bx2 : ph === 2 ? 3 - by2 : bx2; px(cx, bx - 2 + bx2, by - 3 + by2, 1, 1, ELI_BALL[ELI_BALL_PX[sy3].charAt(sx3)]); }
        return;
      }
      var P1 = [[0, 0], [2, 0], [2, 2], [0, 2]][ph], P2 = [[2, 2], [0, 2], [0, 0], [2, 0]][ph];
      px(cx, bx - 2 + P1[0], by - 3 + P1[1], 2, 1, BB.a); px(cx, bx - 2 + P2[0], by - 3 + P2[1], 2, 1, BB.b);
    } });
    if (lgShow()) legendItems(items);
    if (play && play.tlr && !play.tlr.step) kcItems(items);   // K7: speed lines (src/22a)
    items.sort(function (p, q2) { return p.d - q2.d; }).forEach(function (it) { it.draw(); });
    if (arena.sparks && arena.sparks.length) {
      arena.sparks.forEach(function (q) { var g7 = proj(q.x, clamp(q.d, -0.1, 1.1), q.z), sc7 = tok(q.col); cx.globalAlpha = clamp(q.life / q.max, 0, 1); px(cx, Math.round(g7.x), Math.round(g7.y) - 1, 2, 2, sc7); px(cx, Math.round(g7.x - q.vx * 0.03), Math.round(g7.y) - 1 + Math.round(q.vz * 0.02), 1, 1, sc7); });
      cx.globalAlpha = 1;
    }
    // dig pops: a white flash and a burst ring where a hard-driven ball gets dug
    if (arena.pops && arena.pops.length) {
      var nowP2 = performance.now();
      arena.pops = arena.pops.filter(function (q) { return nowP2 - q.t0 < 540; });
      arena.pops.forEach(function (q) {
        var a3 = (nowP2 - q.t0) / 540, g6 = proj(q.x, clamp(q.d, 0, 1.1), q.z), cxp = Math.round(g6.x), cyp = Math.round(g6.y) - 1, r3 = 3 + a3 * (q.big ? 17 : 11), n3 = q.big ? 12 : 8, W3 = tok('--ball');
        cx.globalAlpha = 1 - a3;
        if (a3 < 0.22) { px(cx, cxp - 3, cyp - 3, 7, 7, W3); px(cx, cxp - 1, cyp - 6, 3, 13, W3); px(cx, cxp - 6, cyp - 1, 13, 3, W3); }
        for (var i3 = 0; i3 < n3; i3++) {
          var an3 = i3 / n3 * Math.PI * 2;
          px(cx, Math.round(cxp + Math.cos(an3) * r3) - 1, Math.round(cyp + Math.sin(an3) * r3 * 0.75) - 1, 2, 2, i3 % 2 ? tok('--sand') : tok('--fx-hard'));
          px(cx, Math.round(cxp + Math.cos(an3 + 0.4) * r3 * 0.6), Math.round(cyp + Math.sin(an3 + 0.4) * r3 * 0.45), 1, 1, W3);
        }
        cx.globalAlpha = 1;
      });
    }
    // shockwave: a ring racing out across the sand where a big swing lands (or a stuff gets slammed)
    if (arena.rings && arena.rings.length) {
      var nR = performance.now();
      arena.rings = arena.rings.filter(function (q) { return nR - q.t0 < 420; });
      arena.rings.forEach(function (q) {
        var ar = (nR - q.t0) / 420, gR = proj(q.x, clamp(q.d, 0, 1.1), 0), rx = 4 + ar * (q.big ? 30 : 18), ry = rx * 0.32, nP = q.big ? 28 : 18;
        cx.globalAlpha = (1 - ar) * 0.9;
        for (var iR = 0; iR < nP; iR++) { var aR = iR / nP * Math.PI * 2; px(cx, Math.round(gR.x + Math.cos(aR) * rx), Math.round(gR.y + Math.sin(aR) * ry), 2, 1, iR % 3 ? tok('--ball') : tok('--sand')); }
        cx.globalAlpha = 1;
      });
    }
    if (arena.parts && arena.parts.length) {
      var lc = mixC(tok('--floor'), '#FFFFFF', 0.55), dc2 = shade(tok('--floor'), 0.6);   // grains need contrast against the court to read
      arena.parts.forEach(function (q) { var g5 = proj(q.x, q.d, q.z); cx.globalAlpha = Math.min(1, clamp(q.life / q.max, 0, 1) * 1.4); px(cx, Math.round(g5.x), Math.round(g5.y) - 1, q.big || q.z > 3 ? 2 : 1, q.big && q.z > 1 ? 2 : 1, q.dark ? dc2 : lc); });
      cx.globalAlpha = 1;
    }
    px(cx, Math.round(nn.x) - 1, Math.round(nnt.y), 2, Math.round(nn.y - nnt.y), L);
    if (arena.dust) {
      var dd = proj(arena.dust.x, arena.dust.d, 0), nB = arena.dust.big ? 9 : 5, sp2 = arena.dust.big ? 1.6 : 1;
      for (var m = 0; m < nB; m++) { var off2 = (m - (nB - 1) / 2) * 3 * (1 + arena.dust.t * 0.12 * sp2); px(cx, Math.round(dd.x + off2) - 1, Math.round(dd.y) - 2 - (m % 2) * 2 - Math.round(arena.dust.t * sp2), 2, 2, indoor ? tok('--ball') : tok('--sand')); }
      if (arena.dust.big && arena.dust.t < 3) { cx.globalAlpha = 0.6 - arena.dust.t * 0.2; var rw = 8 + Math.round(arena.dust.t * 6); px(cx, Math.round(dd.x - rw / 2), Math.round(dd.y), rw, 1, tok('--line')); cx.globalAlpha = 1; }
    }
    if (arena.tags && arena.tags.length) {
      var nowT = performance.now();
      arena.tags = arena.tags.filter(function (tg) { return nowT - tg.t0 < 900; });
      cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'center';
      arena.tags.forEach(function (tg) {
        var age = (nowT - tg.t0) / 900, gp = proj(tg.x, clamp(tg.d, 0, 1), tg.z), w2 = cx.measureText(tg.txt).width;
        var tx = clamp(Math.round(gp.x), Math.ceil(w2 / 2) + 2, W - Math.ceil(w2 / 2) - 2), ty = Math.max(10, Math.round(gp.y) - 10 - Math.round(age * 8));
        cx.globalAlpha = age < 0.7 ? 1 : (1 - age) / 0.3;
        px(cx, Math.round(tx - w2 / 2) - 4, ty - 10, Math.ceil(w2) + 8, 14, L);
        px(cx, Math.round(tx - w2 / 2) - 3, ty - 9, Math.ceil(w2) + 6, 12, tok(FXC[tg.bs] || '--sand'));
        cx.fillStyle = pal(L); cx.fillText(tg.txt, tx, ty);
        cx.globalAlpha = 1;
      });
    }
    if (arena.bubbles && arena.bubbles.length) {
      var nowB = performance.now();
      arena.bubbles = arena.bubbles.filter(function (bb) { return nowB - bb.t0 < 1000; });
      cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'center';
      arena.bubbles.forEach(function (bb) {
        var pb = proj(bb.pl.x, bb.pl.d, 0), w3 = Math.ceil(cx.measureText(bb.txt).width), bx = clamp(Math.round(pb.x), Math.ceil(w3 / 2) + 4, W - Math.ceil(w3 / 2) - 4), by = Math.max(14, Math.round(pb.y) - Math.round(bb.pl.jh || 0) - 32);
        cx.globalAlpha = nowB - bb.t0 > 800 ? (1000 - (nowB - bb.t0)) / 200 : 1;
        px(cx, bx - w3 / 2 - 4, by - 10, w3 + 8, 13, L); px(cx, bx - w3 / 2 - 3, by - 9, w3 + 6, 11, tok('--ball'));
        px(cx, Math.round(pb.x) - 1, by + 3, 3, 2, L); px(cx, Math.round(pb.x), by + 2, 1, 2, tok('--ball'));
        cx.fillStyle = pal(L); cx.fillText(bb.txt, bx, by); cx.globalAlpha = 1;
      });
    }
    if (arena.fade && performance.now() - arena.fade < 450) { cx.globalAlpha = 1 - (performance.now() - arena.fade) / 450; px(cx, -3, -3, W + 6, H + 6, tok('--line')); cx.globalAlpha = 1; }
    // impact frame: a split-second darkened frame with speed lines bursting from the dig
    if (arena.impact) {
      var ia = performance.now() - arena.impact.t0, idur = arena.impact.big ? 150 : 100;
      if (ia > idur) arena.impact = null;
      else {
        var gi = proj(arena.impact.x, clamp(arena.impact.d, 0, 1.1), arena.impact.z), icx = Math.round(gi.x), icy = Math.round(gi.y) - 1, W4 = tok('--ball');
        if (ia < idur * 0.55) { cx.globalAlpha = 0.4; px(cx, -3, -3, W + 6, H + 6, tok('--line')); cx.globalAlpha = 1; }
        var nL = arena.impact.big ? 16 : 11;
        for (var li = 0; li < nL; li++) {
          var an4 = li / nL * Math.PI * 2 + 0.2, r0 = 6 + (li % 3) * 2, r1 = 22 + (li % 4) * 7 + ia * 0.08;
          line(icx + Math.cos(an4) * r0, icy + Math.sin(an4) * r0 * 0.75, icx + Math.cos(an4) * r1, icy + Math.sin(an4) * r1 * 0.75, li % 2 ? W4 : tok('--sand'));
        }
        px(cx, icx - 2, icy - 2, 5, 5, W4);
      }
    }
    if (!indoor && EV.wx === 'hot') {   // heat shimmer over the sand
      cx.globalAlpha = 0.07; px(cx, 0, 0, W, H, '#FFB347'); cx.globalAlpha = 0.18; for (var hs = 0; hs < 14; hs++) { var hy = GTOP - 8 + hs * 3, ho = Math.round(Math.sin(nowW / 220 + hs * 1.7) * 3); for (var hx3 = ho; hx3 < W; hx3 += 12) px(cx, hx3, hy, 7, 1, hs % 2 ? '#FFF6D8' : '#E8C07A'); } cx.globalAlpha = 1;
    }
    if (!indoor && EV.beach && EV.venue !== 'gym' && EV.str >= 2) {   // a real wind: sand skims across the court
      cx.globalAlpha = 0.7; var wdir = (arena.flip ? -1 : 1) * (EV.wind || 1);
      for (var sw = 0; sw < 26; sw++) { var sy2 = GTOP + 4 + hash(sw + 11) * (H - GTOP - 8), sx2 = ((hash(sw + 3) * W + wdir * nowW * (0.09 + hash(sw + 5) * 0.08)) % (W + 20) + W + 20) % (W + 20) - 10; px(cx, Math.round(sx2), Math.round(sy2), 6, 1, mixC(tok('--floor'), '#FFFFFF', 0.55)); px(cx, Math.round(sx2 - wdir * 5), Math.round(sy2), 4, 1, mixC(tok('--floor'), '#FFFFFF', 0.3)); }
      cx.globalAlpha = 1;
    }
    if (!indoor && EV.wx === 'drizzle') {
      cx.globalAlpha = 0.4; var rc = '#D3DEE9', sl2 = (EV.wind || 1) * (0.4 + (EV.str || 0) * 0.35);
      for (var ri = 0; ri < 70; ri++) { var ry = ((nowW * 0.16 * (1 + hash(ri + 7) * 0.5) + hash(ri + 50) * (H + 30)) % (H + 30)) - 15, rx = ((hash(ri) * (W + 40) + ry * sl2 * 0.5) % (W + 40)) - 20; line(rx, ry, rx - sl2 * 3, ry - 6, rc); }
      cx.globalAlpha = 1;
    }
    // sun glare: a high ball over the left side, where the sun is in the players' eyes
    if (!indoor && EV.sun && arena.ball && arena.ball.z > 30) {
      var gb = proj(arena.ball.x, arena.ball.d, arena.ball.z);
      if (gb.x < NETX - 8) {
        var ga = clamp((arena.ball.z - 30) / 25, 0, 1) * 0.5, sxp = 258, syp = 13;
        cx.globalAlpha = ga;
        [0.3, 0.55, 0.8].forEach(function (f3, i) { var r4 = [7, 3, 10][i]; px(cx, Math.round(sxp + (gb.x - sxp) * f3 - r4 / 2), Math.round(syp + (gb.y - syp) * f3 - r4 / 2), r4, r4, i === 1 ? '#FFFFFF' : '#FFE7A3'); });
        px(cx, Math.round(gb.x) - 6, Math.round(gb.y) - 1, 13, 2, '#FFF6D0'); px(cx, Math.round(gb.x) - 1, Math.round(gb.y) - 6, 2, 13, '#FFF6D0');
        cx.globalAlpha = 1;
      }
    }
    if (lgShow()) legendDraw('court');   // Legend: hero shots, set point color drain (src/24)
    if (play && play.tlr && !play.tlr.step) kcDraw();   // K7: her pick tags, the turning point, the line call (src/22a)
    if (action || key) drawKeyBeat(action, key, keyAge, L);
    if (play && play.replay && !play.done) { cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'left'; px(cx, 4, 4, 70, 14, L); cx.fillStyle = pal(tok('--sand')); cx.fillText('REPLAY', 9, 14); cx.textAlign = 'center'; }
    if (paused && play && !play.done) {
      cx.globalAlpha = 0.35; px(cx, 0, 0, W, 160, '#000'); cx.globalAlpha = 1;
      cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'center';
      px(cx, W / 2 - 50, 66, 100, 22, L); px(cx, W / 2 - 48, 68, 96, 18, tok('--ink')); cx.fillStyle = pal(tok('--sand')); cx.fillText('PAUSED', W / 2, 81);
    }
    if (arena.cut) legendCutDraw();   // Legend: the point card (src/24)
    if (arena.msg) {
      cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'center';
      var mw = Math.max(128, Math.ceil(cx.measureText(arena.msg).width) + 16), my = action || key ? 32 : 24;
      px(cx, W / 2 - mw / 2, my, mw, 16, L); cx.fillStyle = pal(tok('--sand')); cx.fillText(arena.msg, W / 2, my + 12);
    }
    if (lgShow()) legendDraw('top');
    cx.setTransform(2, 0, 0, 2, 0, 0);
  }

