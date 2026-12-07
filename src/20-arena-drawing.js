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

