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

