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
  }
  // Permanent sand: every step, landing, dive and ball impact gets pressed into a layer that stays for the whole match.
  function drawMark(g, x, d, k, s) {
    var p = proj(x, d, 0), X = Math.round(p.x), Y = Math.round(p.y), fl = tok('--floor'), dk = shade(fl, 0.74), dk2 = shade(fl, 0.6), lt = mixC(fl, '#FFFFFF', 0.32);
    var P = function (a, b, w, h, col, al) { g.globalAlpha = al; g.fillStyle = col; g.fillRect(X + a, Y + b, w, h); };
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
    var R = function (x, y, w, h, col) { var dx = LN && y < LB ? (y < LT ? LN : Math.trunc(LN / 2)) : 0; b.fillStyle = col; b.fillRect(OX + x + dx, OY + y, w, h); };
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
    o.globalCompositeOperation = 'source-in'; o.fillStyle = outline || L; o.fillRect(0, 0, 36, 40);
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
  // The body outline (#1b2340) is never recolored.
  var MQK = ['#ffc18d', '#e59a69', '#ac6949', '#ac6948', '#814a36', '#57332d', '#38232b', '#d8463a', '#f46a55', '#d8463b', '#8e3039', '#f7f3e8', '#46516e', '#303957', '#f7f3e9'];
  // the four characters, by court slot: 0 Lily, 1 her partner (the same team's colors, swapped), 2 and 3 the opponents (their own team colors)
  var MQC = [
    { name: 'Lily', c: ['#ffc18d', '#e59a69', '#ac6949', '#ac6949', '#814a36', '#57332d', '#38232b', '#d8463b', '#f46a55', '#d8463b', '#8e3039', '#f7f3e8', '#46516e', '#303957', '#f7f3e8'] },
    { name: 'Partner', c: ['#b97a52', '#8c5636', '#5e3823', '#4a3c44', '#33282f', '#231b21', '#140f13', '#e58fb0', '#5b6890', '#3f4a6e', '#272f4a', '#f7f3e8', '#e0574a', '#a83530', '#f7f3e8'] },
    { name: 'Opponent 1', c: ['#ffdcc6', '#efb595', '#c58467', '#f4d37a', '#d9ab4e', '#a87a32', '#6e4c22', '#2a9d8f', '#4cc7b5', '#2a9d8f', '#1c6b62', '#f7f3e8', '#f2efe6', '#c9c4b5', '#2a9d8f'] },
    { name: 'Opponent 2', c: ['#e2a970', '#bd834f', '#8a5a36', '#d0683e', '#a8492b', '#76301f', '#4a1f17', '#f2c94c', '#f7f3e8', '#d9d4c6', '#a9a496', '#2a9d8f', '#2a9d8f', '#1c6b62', '#f7f3e8'] }
  ];
  var MQ_H = 24;   // height in world pixels the 32-pixel-tall idle frame is drawn at (the classic sprites stand about 24 tall)
  var MQS = { img: null, ok: false, sheets: {}, wait: [], src: 'data:image/png;base64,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' }; /* mannequin sheet: built by art/mannequin/build-game-sheet.py */
  function mqOn() { return scene().chars === 'mannequin'; }
  // the sheet recolored for one character (or, with oc, every pixel in that one color: the coaching outline); null until the image has loaded
  function mqSheet(ci, oc) {
    if (!MQS.img) { MQS.img = new Image(); MQS.img.onload = function () { MQS.ok = true; var w = MQS.wait; MQS.wait = []; w.forEach(sprDraw); }; MQS.img.src = MQS.src; }
    if (!MQS.ok) return null;
    var key = oc ? 'o' + oc : 'c' + ci, c = MQS.sheets[key]; if (c) return c;
    c = document.createElement('canvas'); c.width = MQS.img.width; c.height = MQS.img.height;
    var x = c.getContext('2d'); x.drawImage(MQS.img, 0, 0);
    try {
      var d = x.getImageData(0, 0, c.width, c.height), p = d.data, map = {}, to = oc ? null : MQC[ci % MQC.length].c, oca = oc ? rgbOf(oc) : null;
      if (to) MQK.forEach(function (h, i) { map[rgbOf(h).join(',')] = rgbOf(to[i]); });
      for (var i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        var m = oca || map[p[i] + ',' + p[i + 1] + ',' + p[i + 2]]; if (m) { p[i] = m[0]; p[i + 1] = m[1]; p[i + 2] = m[2]; }
      }
      x.putImageData(d, 0, 0);
    } catch (e) { return null; }
    return (MQS.sheets[key] = c);
  }
  // draws character ci's frame for this pose with its feet at world (X, Y); false when the setting is classic or the sheet isn't ready
  function mqDraw(g, X, Y, ci, pose, f, t, outline, isEli) {
    if (ci == null || !mqOn()) return false;
    var sh = mqSheet(ci), so = outline ? mqSheet(ci, outline) : null; if (!sh) return false;
    var P = MQP[pose] || MQP.idle, cells = P[1].split(' '), k = P[0] ? Math.floor(Math.max(0, t || 0) / P[0]) % cells.length : 0, cr = cells[k].split(','), sx = +cr[0] * 48, sy = +cr[1] * 48;
    var m = g.getTransform(), q = Math.abs(m.a) * MQ_H / 32, ox = m.a * X + m.e, oy = m.d * Y + m.f;
    g.save(); g.imageSmoothingEnabled = false;
    g.setTransform(q * (f > 0 ? 1 : -1), 0, 0, q * (m.d < 0 ? -1 : 1), ox, oy);
    if (so) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (o) { g.drawImage(so, sx, sy, 48, 48, -25 + o[0], -38 + o[1], 48, 48); });   // coached-player highlight, one sheet pixel wide
    g.drawImage(sh, sx, sy, 48, 48, -25, -38, 48, 48); g.restore();
    if (isEli) { var mk = Y - MQ_H - 4; g.fillStyle = tok('--sand'); g.fillRect(X - 1, Math.round(mk), 3, 1); g.fillRect(X, Math.round(mk) + 1, 1, 1); }
    return true;
  }
  // a player figure: the mannequin for court slot ci when it's on, else the classic sprite (same arguments as sprite())
  function player(ci, g, X, Y, look, J, SOx, pose, f, isEli, t, outline) {
    if (!mqDraw(g, X, Y, ci, pose, f, t, outline, isEli)) sprite(g, X, Y, look, J, SOx, pose, f, isEli, t, outline);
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
      var swEnd = swk === 'poke' ? 260 : swk === 'roll' ? 280 : swk === 'cut' ? 280 : swk === 'soft' ? 340 : pl.big ? 360 : 300;
      if (pl.drawT != null && ck - pl.drawT >= 0 && ck - pl.drawT < 700 && !(pl.swingT >= pl.drawT) && pose !== 'block') pose = air && pl.big ? 'bow' : 'cock';   // serve: arm drawn back, waiting on the toss
      else if (sinceSw >= 0 && sinceSw < swEnd && pose !== 'block' && swk !== 'none') {
        if (swk === 'poke') pose = 'poke';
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
      else if (!air && pl.bumpPrepT != null && ck - pl.bumpPrepT >= 0 && ck - pl.bumpPrepT < 600 && !(pl.bumpT >= pl.bumpPrepT)) { pose = 'pass'; Y += 1; }   // platform out early, low under the ball
      else if (pl.setPrepT != null && ck - pl.setPrepT >= 0 && ck - pl.setPrepT < 700 && !(pl.setT >= pl.setPrepT)) pose = 'set';   // hands up early, under the ball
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
  function drawShadow(x, d, w) {
    var g = proj(x, d, 0); cx.globalAlpha = 0.25; px(cx, Math.round(g.x - w / 2), Math.round(g.y), w, 2, tok('--line')); cx.globalAlpha = 1;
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
    var ooh = A && A.crowdOoh && now - A.crowdOoh < 1300, win = A && A.cheerAll, P = function (x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); };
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
    var g = c.getContext('2d'), P = function (x, y, w, h, col, al) { g.globalAlpha = al == null ? 1 : al; g.fillStyle = col; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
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
      var sTop = HOR + 16, sb = 6;
      for (var j = 0; j < sb; j++) {
        var ya = Math.round(sTop + j * (H - sTop) / sb), yb = Math.round(sTop + (j + 1) * (H - sTop) / sb);
        P(0, ya, W, yb - ya + 1, mixC(back, front, j / (sb - 1)));
        if (j < sb - 1) { var nc2 = mixC(back, front, (j + 1) / (sb - 1)); for (var x2 = j % 2; x2 < W; x2 += 2) P(x2, yb - 1, 1, 1, nc2); }
      }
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
  var REF_LOOK = { hair: 'buzz', hc: 'dark', sk: 3, head: 'cap', headc: 'navy', glasses: 'sunglasses', shorts: 'navy', feet: 'shoes', footc: 'white' };
  function drawRef(t) {
    if (CROWD_NOW != null && CROWD_NOW >= 0.6) return;   // small local youth events: no stand, the players keep score
    var b = proj(NETX, -0.17, 0), X = Math.round(b.x), Y = Math.round(b.y), L = tok('--line');
    px(cx, X - 4, Y - 14, 1, 14, L); px(cx, X + 4, Y - 14, 1, 14, L); px(cx, X - 3, Y - 7, 7, 1, L); px(cx, X - 6, Y - 15, 13, 2, L);
    var R = arena.ref || {}, ck = arena.clock || 0, pose = R.until && ck < R.until ? R.pose : 'idle';
    sprite(cx, X, Y - 15, REF_LOOK, '#F4F4F0', null, pose, R.f || 1, false, t);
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
  function coachReceiverOutline(side, decision, segment) {
    return side === 1 && ((decision && decision.touch === 'serve') || (segment && segment.serveFocus));
  }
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
    $('coachStatus').textContent = (play.keyMoments ? 'Key Moment. ' : 'Manual play. ') + result[0];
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
    var head = play.tlr ? 'KEY RALLY' : play.keyMoments ? 'KEY MOMENT' : 'MANUAL PLAY', label = String(key ? key.text : action.text).toUpperCase();
    cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'center';
    var width = Math.max(105, Math.ceil(cx.measureText(label).width) + 16);
    var left = Math.round((W - width) / 2), y0 = 5;
    px(cx, left, y0, width, 25, ink);
    px(cx, left + 1, y0 + 12, width - 2, 12, color);
    cx.font = '6px "Press Start 2P", monospace'; cx.fillStyle = color; cx.fillText(head, W / 2, y0 + 9);
    cx.font = '8px "Press Start 2P", monospace'; cx.fillStyle = '#0D1427'; cx.fillText(label, W / 2, y0 + 21);
  }
  function drawScene() {
    if (!arena) return; var nowW0 = performance.now();
    var indoor = arena.fmt === 6, L = tok('--line'), lineCol = indoor ? tok('--ball') : (LINEC[scene().lines] || tok('--up'));
    var shkBig = arena.shakeBig && performance.now() - arena.shakeBig < 300, shk = shkBig ? (Math.floor(performance.now() / 28) % 2 ? 3 : -3) : arena.shake && performance.now() - arena.shake < 160 ? (Math.floor(performance.now() / 30) % 2 ? 2 : -2) : 0;
    var key = play && !play.done && play.keyContact, keyAge = key ? nowW0 - key.at : Infinity;
    if (keyAge >= KEY_HOLD) key = null;
    var action = play && !play.done && play.keyAction;
    var inFlight = action && play.seg && play.seg.keyFlight && arena.ball;
    var zoom = 1, focusBall = null;
    if (key && key.motion) {
      zoom += KEY_LOOK[key.tone].zoom * Math.pow(Math.max(0, 1 - keyAge / 680), 1.4);
      focusBall = key.ball;
    } else if (inFlight && action.motion) {
      zoom += 0.10 * Math.sin(Math.min(1, play.t / play.seg.dur) * Math.PI / 2);
      focusBall = arena.ball;
    } else if (play && play.tlr && play.tlr.cam && play.tlr.motion) {   // Key Rallies K3R: the camera follows the ball
      zoom += TLR.zoom * clamp((play.tlr.t - play.tlr.t0) / play.tlr.lead, 0, 1);
      focusBall = play.tlr.cam;
    }
    cx.setTransform(2, 0, 0, 2, 0, 0); cx.imageSmoothingEnabled = false; px(cx, 0, 0, W, H, indoor ? tok('--panel2') : tok('--sky'));
    if (zoom > 1) {
      var focus = proj(focusBall.x, focusBall.d, focusBall.z);
      var zx = clamp(focus.x, 24, W - 24), zy = clamp(focus.y, 16, H - 16);
      cx.setTransform(2 * zoom, 0, 0, 2 * zoom, Math.round((shk - zx * (zoom - 1)) * 2), Math.round((shk / 2 - zy * (zoom - 1)) * 2));
    } else if (shk) cx.setTransform(2, 0, 0, 2, shk * 2, Math.round(shk / 2) * 2);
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
      if (rnd() < (EV.str === 2 ? 0.45 : 0.1)) arena.blow.push({ x: EV.wind > 0 ? -6 : W + 6, y: GTOP + 2 + rnd() * (H - GTOP - 6), v: (70 + rnd() * 60) * EV.str, l: 2 + Math.floor(rnd() * 4) });
      arena.blow = arena.blow.filter(function (q) { q.x += EV.wind * q.v * dtw; return q.x > -12 && q.x < W + 12; });
      cx.globalAlpha = 0.45; var bc = mixC(tok('--sand'), '#FFFFFF', 0.45); arena.blow.forEach(function (q) { px(cx, Math.round(q.x), Math.round(q.y), q.l, 1, bc); }); cx.globalAlpha = 1;
    }
    // court lines
    var a = proj(22, 0.06), b = proj(298, 0.06), c2 = proj(298, 0.94), e = proj(22, 0.94);
    line(a.x, a.y, b.x, b.y, lineCol); line(b.x, b.y, c2.x, c2.y, lineCol); line(c2.x, c2.y, e.x, e.y, lineCol); line(e.x, e.y, a.x, a.y, lineCol);
    if (indoor) { var l1 = proj(107, 0.06), l2 = proj(107, 0.94), r1 = proj(213, 0.06), r2 = proj(213, 0.94); line(l1.x, l1.y, l2.x, l2.y, lineCol); line(r1.x, r1.y, r2.x, r2.y, lineCol); }
    // shadows
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) { drawShadow(pl.x, pl.d, 9); }); });
    if (arena.ball) drawShadow(arena.ball.x, clamp(arena.ball.d, 0, 1.1), 4);
    // far post + net
    var nf = proj(NETX, -0.04, 0), nn = proj(NETX, 1.04, 0), nft = proj(NETX, -0.04, NETH), nnt = proj(NETX, 1.04, NETH);
    px(cx, Math.round(nf.x) - 1, Math.round(nft.y), 2, Math.round(nf.y - nft.y), L);
    if (!indoor) drawFlag(Math.round(nf.x), Math.round(nft.y), nowW, EV);
    var items = [];
    if (C.fans.show) items.push({ d: 1.1, draw: function () {
      var now = performance.now(), cheer = arena.cheerAll || (arena.cheer && now - arena.cheer < 900);
      var fp = proj(arena.flip ? W - 34 : 34, 1.1, 0); cx.globalAlpha = 0.22; px(cx, Math.round(fp.x) - 5, Math.round(fp.y), 11, 1, tok('--line')); cx.globalAlpha = 1;
      if (arena.cm) drawParents(cx, Math.round(fp.x), Math.round(fp.y), !!cheer, now); else drawFan(cx, Math.round(fp.x), Math.round(fp.y), !!cheer, now);
    } });
    var coachedTouch = play && play.coachDecision;
    arena.sides.forEach(function (sd, s) { sd.forEach(function (pl) { items.push({ d: pl.d, draw: function () {
      var jersey = tok(s === 0 ? '--leg' : '--opp');
      var outlined = coachReceiverOutline(s, coachedTouch, play && play.seg);
      if (!coachedTouch) { drawPerson(pl, jersey, outlined ? tok('--sand') : null); return; }
      cx.save();
      if (!outlined && pl.p !== coachedTouch.player && pl.p !== coachedTouch.opponent) cx.globalAlpha = 0.32;
      if (coachedTouch && pl.p === coachedTouch.player) {
        var focus = proj(pl.x, pl.d, 0);
        cx.strokeStyle = tok('--sand'); cx.lineWidth = 2;
        cx.beginPath(); cx.ellipse(focus.x, focus.y + 1, 9, 4, 0, 0, 2 * Math.PI); cx.stroke();
      }
      drawPerson(pl, jersey, outlined ? tok('--sand') : null);
      cx.restore();
    } }); }); });
    if (!indoor) items.push({ d: 1.045, draw: function () { drawFlag(Math.round(nn.x), Math.round(nnt.y), nowW, EV); } });
    items.push({ d: -0.17, draw: function () { drawRef(nowW); } });
    items.push({ d: 0.5, draw: function () {
      cx.globalAlpha = 0.35;
      for (var k = 0; k <= 60; k++) { var t = k / 60, xx = nft.x + (nnt.x - nft.x) * t, yy = nft.y + (nnt.y - nft.y) * t; if (k % 3 === 0) px(cx, Math.round(xx), Math.round(yy), 1, 14, L); else { px(cx, Math.round(xx), Math.round(yy) + 4, 1, 1, L); px(cx, Math.round(xx), Math.round(yy) + 9, 1, 1, L); } }
      cx.globalAlpha = 1;
      var tapeC = TAPEC[scene().tape] || tok('--ball'); line(nft.x, nft.y, nnt.x, nnt.y, tapeC); line(nft.x, nft.y + 1, nnt.x, nnt.y + 1, tapeC);
      line(nft.x, nft.y + 14, nnt.x, nnt.y + 14, L);
    } });
    if (arena.ball && arena.trail && arena.trail.length > 1) items.push({ d: clamp(arena.ball.d, 0, 1), draw: function () {
      var tr = arena.trail, last = proj(tr[tr.length - 1].x, tr[tr.length - 1].d, tr[tr.length - 1].z);
      var hc = tok('--fx-hard'), nT = tr.length;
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
        cx.fillStyle = L; cx.fillText(tg.txt, tx, ty);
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
        cx.fillStyle = L; cx.fillText(bb.txt, bx, by); cx.globalAlpha = 1;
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
    if (action || key) drawKeyBeat(action, key, keyAge, L);
    if (play && play.replay && !play.done) { cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'left'; px(cx, 4, 4, 70, 14, L); cx.fillStyle = tok('--sand'); cx.fillText('REPLAY', 9, 14); cx.textAlign = 'center'; }
    if (paused && play && !play.done) {
      cx.globalAlpha = 0.35; px(cx, 0, 0, W, 160, '#000'); cx.globalAlpha = 1;
      cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'center';
      px(cx, W / 2 - 50, 66, 100, 22, L); px(cx, W / 2 - 48, 68, 96, 18, tok('--ink')); cx.fillStyle = tok('--sand'); cx.fillText('PAUSED', W / 2, 81);
    }
    if (arena.cut) {   // Legend: a cut-in banner with speed lines for the play that ended the point (looks only)
      var ca = performance.now() - arena.cut.t0, CD = 1400;
      if (ca > CD) arena.cut = null;
      else {
        var cin = arena.cut.still ? 1 : Math.min(1, ca / 160), cout = ca > CD - 220 ? (CD - ca) / 220 : 1, cdir = (arena.cut.side === 0) !== !!arena.flip ? -1 : 1, cy0 = 54, ch = 34;
        var off = Math.round((1 - cin) * W * cdir);
        cx.globalAlpha = 0.95 * cout; px(cx, off - 3, cy0, W + 6, ch, tok('--ink'));
        cx.globalAlpha = cout; px(cx, off - 3, cy0, W + 6, 2, tok('--ball')); px(cx, off - 3, cy0 + ch - 2, W + 6, 2, tok('--ball'));
        for (var cl = 0; cl < 14; cl++) { var ly = cy0 + 4 + (cl * 7) % (ch - 8), lx = ((cl * 53 + (arena.cut.still ? 0 : ca * 0.9) * -cdir) % (W + 60) + W + 60) % (W + 60) - 30; px(cx, Math.round(lx) + off, ly, 18 + (cl % 3) * 8, 1, tok('--sand')); }
        cx.textAlign = 'center'; cx.font = '16px "Press Start 2P", monospace'; cx.fillStyle = tok('--ball');
        cx.fillText(arena.cut.big, W / 2 + off, cy0 + 20);
        cx.font = '8px "Press Start 2P", monospace'; cx.fillStyle = tok('--sand');
        cx.fillText((arena.cut.sub ? arena.cut.sub.toUpperCase() : '') + (arena.cut.sub && arena.cut.tag ? '  ·  ' : '') + (arena.cut.tag || ''), W / 2 + off, cy0 + 30);
        cx.globalAlpha = 1;
      }
    }
    if (arena.msg) {
      cx.font = '8px "Press Start 2P", monospace'; cx.textAlign = 'center';
      var mw = Math.max(128, Math.ceil(cx.measureText(arena.msg).width) + 16), my = action || key ? 32 : 24;
      px(cx, W / 2 - mw / 2, my, mw, 16, L); cx.fillStyle = tok('--sand'); cx.fillText(arena.msg, W / 2, my + 12);
    }
    cx.setTransform(2, 0, 0, 2, 0, 0);
  }

