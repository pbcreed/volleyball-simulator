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

