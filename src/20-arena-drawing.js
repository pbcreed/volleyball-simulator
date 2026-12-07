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
      var d = x.getImageData(0, 0, c.width, c.height), p = d.data, map = {}, to = oc ? null : MQC[ci % MQC.length].c, oca = oc ? palRgb.apply(null, rgbOf(oc)) : null;
      if (to) MQK.forEach(function (h, i) { map[rgbOf(h).join(',')] = palRgb.apply(null, rgbOf(to[i])); });
      for (var i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        var m = oca || map[p[i] + ',' + p[i + 1] + ',' + p[i + 2]] || palRgb(p[i], p[i + 1], p[i + 2]); p[i] = m[0]; p[i + 1] = m[1]; p[i + 2] = m[2];   // anything not recolored (the body outline) snaps to the palette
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
    if (isEli) { var mk = Y - MQ_H - 4; g.fillStyle = pal(tok('--sand')); g.fillRect(X - 1, Math.round(mk), 3, 1); g.fillRect(X, Math.round(mk) + 1, 1, 1); }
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
    net: 520, netPx: 2, netReach: 0.22     // net ripple: how long, how far the mesh moves, how far along the net it spreads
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
    var zoom = 1, focusBall = null, lgz = null;
    if (key && key.motion) {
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
      if (rnd() < (EV.str === 2 ? 0.45 : 0.1)) arena.blow.push({ x: EV.wind > 0 ? -6 : W + 6, y: GTOP + 2 + rnd() * (H - GTOP - 6), v: (70 + rnd() * 60) * EV.str, l: 2 + Math.floor(rnd() * 4) });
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
    if (C.fans.show && !arena.cm) items.push({ d: 1.1, draw: function () {
      var now = performance.now(), cheer = arena.cheerAll || (arena.cheer && now - arena.cheer < 900);
      var fp = proj(arena.flip ? W - 34 : 34, 1.1, 0); cx.globalAlpha = 0.22; px(cx, Math.round(fp.x) - 5, Math.round(fp.y), 11, 1, tok('--line')); cx.globalAlpha = 1;
      drawFan(cx, Math.round(fp.x), Math.round(fp.y), !!cheer, now);
    } });
    arena.sides.forEach(function (sd, s) { sd.forEach(function (pl) { items.push({ d: pl.d, draw: function () {
      var outlined = s === 1 && play && play.seg && play.seg.serveFocus;   // a serve she aimed: the receivers are outlined
      drawPerson(pl, tok(s === 0 ? '--leg' : '--opp'), outlined ? tok('--sand') : null);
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
    if (lgShow()) legendItems(items);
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

