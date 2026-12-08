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
  var MQS = { img: null, ok: false, sheets: {}, wait: [], src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAYAAAAGACAYAAACkx7W/AABbHElEQVR42u29f0hcabrv+7XGxJTB2yG5ZfVoGQNVUERnh2QPSDt05wjmVncyyOxuu0+8cBg2xSDkwOk6HANu6Mvp28MNbC/xNs7ABGRTM4RzQEkqe4OQTBcRMnvC2BTMTgioFFiQan9Ml06Le+pqdTpzrfvH8nl916q1yl+rar1Lnw+IWpb6vO/7vM+v98cCGIZhGIZhGIZhGIZhGIZhGObw0RzsKjYHu4pHuQ9qWQ0YhjmKxn8h3gMACEQhnMBi5kkNOwCGYZgjwFJ6DgAgO4Oj5ARsdQDGdGox86TGLMU6al6WORoR5W50n/VfjTEgg98xNFviDDgD2EfHj0RO6F6bzq5iFF3F1OD5ko5+K9henIePJwJzKIyOle6PRLzovHROp/stWAGCXUXW/eqMgZn9sYr+O4ZmuQS0386fzq6K1x6l19F6yoPJYC06hmbRH95Af3j7d9pbW8QAqdbhnMUwdul+dxLoz/7RNbrvxkxmr/ZnNF1v+neOYvQPAJ6D/gHq/JlcAe2tp/EovQ4A+OxMA7ozx9Ef3ij5nXupRbS3nsZI5ARUWYVvDnYV7994rzgSOQH66A9vbCmYFxRJyFnMUd9BcNQ5LLq/F/1fiPeIiFkF+fczBmbln6NK7UEUZjHzpOZeahFtfi/a/F5MZ1cxDx8mg9+hO3NcS3dxEjO5Aj7qaMa91CI+6mhGe6s2Edr8XoxETiOWdDYaOkyRHGcw1enjw6L7u9V/JGeF4aRouT+8gVFoulXtNuxnDGLJb6XF3glW5INkAGRYnq6d0SmNzNXwSQBAm98rlP52ch7T2VVk1zYxkyvolI4jOc5g3IDduu/0OOyk/3LUvJSeQ8fQLN4+9Y3Qf7eMgZG3T32ja9NRDIpqDmJwaPBJeZ6unUELVjAPH1qwgtZTHmTXNsVAyAM0FY+iMxoHADi1IExRxPUf/k2xze8Vr4+m63VRxNVwaSRHTqDN70V762nEkt86pkDlIjgrJ9beelrLYNL1UH0dppwRcLK/7dJ9p9qyG/2XyyaJsceIJQvC6Dup/3sdg9F0vXBi1A5671HOiA+0CEwdT8qjpVzbUOfP5ArIrm0KhaeBuBk5i9vJrxSI5IA2/4Y0Uet3jOSuhk9utakAYFX3O05GcB91NON2cn5XGcxHHc0YaYUSZQjjpJZ1bDRdD9V2k+1X90ci2vsTg5fRO/SvimQy1vpvNJr94Q3cTq4oof97GQNZvliyoHNoqpYZzcbK7kDoQCWg0XS9UO7s2iZaT23/uXn4MBWPQn7PVDyq+xuxZAFObgclg0NGZyZXENEDRf8zuYKI3tr8XvH1o/Q6puJRZNc2S1LPaisJpbdyHfQ3wTekOihEek+fKZuZzq4qUcaSsxj6uJ2cx0yugMngd+gYmsU//csft3Z0aB83Iy2izFVtw7kf3SfjL79PhUzGSv/NjH85/a/mOOxnDKjcI9sf1aL/vZZyW7ByoH73HHQQSIkp3TJ6YvpaNv40CMYJ4QTT2VVdfbBcFEGKPg8fEoOXdZPYLXVQXoexr+/3qvudl86JnzWFQ0oYHDP9l7N0Mv5vn/pGp//UppuRs7psodpOYDdjILdn6tlLSee8UImdgqBYsmB7EOSxS/g2v1cYGxoUqnPKxn8h3iOUX54QThnQg2Yx9D6narhuzmAOSxYj6z4ZRDPdbwqH0Nt3RRcEORl9mum/bCyX0nMiSt4pi3eacvbHKC+1z2n7o0IQ5Dno5O0Pb2zV2Eqjz5uRs5iHz3QgEmOPlVh5308kNxLxCidmTMk4gzkaWYyV7pPBlHXfeMhIFd036r/R+HcMaVs/Vc3id2t/zFBpDJwMgmrsEp7qg3I03BzUjmIb011KK1WpvZEiyQaIFMdM+eVJMPXsJT6888jRMwy0U4l2/lAkRxlXIDqha0cgOgEaF9oPfVh21FR7J0o53R+JeNHbd0XoibzgaJST/pZTmSTpimz8d9J/o6MAtP31Ko2B3C6SbyTiVcr+GNsh2yDajSXbJ1r4fpRe1837Nr9XnHTebdsOXAKS/5HZBCTjv5Sew1J6TlnjbxVFzMNnmsWQ4ju9i8DtGcxBshhqj1NZzE66H0sWsD7+pSj90CnakYhX3EWvLfpdLY5EvBiJeHH/xtWqns8wBj9m5c2dsviFeA+W0nOOHK7aaQxkAtEJLMR7RBlOJePvVCm3ppKNAoD0uz4szC0h/MkHAIDPY/cxnK9T1vvK0T9d5tUUDomUlxaROINxPosxnupUaTwAYDL4WrxG+m82BnKG7MShJNnhyNFyYuyx0H/ZiMqQ8VftIBW1aaDhFfp/FMDJ62+VOAMVg9A2v7dk6zDpvdW2YnJondH4nneWeSrRmPs3rhZlRQKA9K0HWB//EtcaPRhoeKXUPSjGKIL4amoNbzz/sy6TiSULnMEokMXIqJDFmBlTAHi4vInuzDEkxh4jMfa4ZD3AWB51YncQ6XJ/eEMY+EB0Qqf/BNX8KZtR3fhfa/RgYW5JWeNP/b/fbcXy/N3PtuKKPBDGKsWigbjW6MFwXqksDIuZJzWfZkqVh5wXAARCTZgMvkZ35phScmv3sdSLwzxWGQxF/KplMDLavS76LMZqNxkhb+1TBYr+b/z+n3GttxcPp15hOF8HJGcBzJYYVdqR4tQFZaT/moFEUdZ/mc5L54DkrC4T4HulbHLCwa4isFESBFll852XzmEEL3V6tNeAzvYHwsi7AkYiXoS/WMFAw6ZQptZEAtneXiUHwWzROhCdEPJ/b+iXgIKyy6cEjRnMezV/BsIh4QRUPfwip8ByFqOluFrJpzMaL9mJQourKu3mkEs/5bJNIpbsKmqOQT1jujC3hPAu26HifCCbk+7ttSzDuTUIagqH0Cutse5nHtjqAOR6lGxshDENNZVMGJVKKUbjnxh7vOVVgRu/H0O2t1ep6P8wZDDlspiBhld4r8aH9fEvAWjb+hJjjyXDWVDeGO0m2FFZfjKe3ZljMJZ13QbtflM1+LQKgkj3Y8kCOqNxJAYvl9ip/QZBtXY2QD5YYZaWL8wt4eE772M4Xyfqh1PPvEVVyxFkYAYaXomJTBlOLOnctr3DlsGYZTGTwdcIhAJYmFtCayIBfNFnmt6qqDeqBgkHLWnRFkq3QXN3Mvha2WcAlCvlAsAPMn/BQvwDYfCxw7ZiRzIAmd6+K4glJzD3fBydkY9xl2r+XgD5nEhhOgFQ+us0HUOzSA1uL8RRxPN57L6Y1CNBrfa20BfaMrBQ5iK1vWYwxd8NF1VbEBtN12Og4RUAbfFOzhrl6wmMj1pUof9J18vjrsdBGjMYVYM1M278/l9MxiOnrLxmpVwqJwZCTVgf/xInr7+1vevnkrymtx2Qml0kZ/U/bd0FJEf9cqpulY6p1vnkBMrJrurtgVayxpKFkgyG9qGrlgIbS1eUNYYu9unKD719V7ac9Xmxn16ltjS+6Ufjm34AwMpyzrKtTPXxNfqVHwM6zKXbRvzFCn5b/H9176PzJfIZEwoEjWdOKu4AFjNPamLJAgLRCQSiE4glC7CKiGgQAtEJ5baQUYobiE7g0j+kcOkfUrjrPSvk9jX6hZPYyck5kcHI2wzlx/d1Z46J6L/z0jlxHa4Khr+QzxXNyii0hZLGw9g2cgIqTWgy/Mtf58oaIFWhTOau9yz68gHx0Z05JvRfdQe2k3yqjoEst2z8WxMJTAZf46upNWFfreaufNcazfVy1FRakcgBUCREnU/fq/gwEjO5zWRXTX5SIHkxnkpYw/k68X1q8LxS96BQv04lfyH6vfFNP6ZfvCjpd7M1jtTgecd3A+3VKKpaRjErZRnnrsrzt9w8Vln+ciXEcv1vDFzJ6NMc2WmBuLaSkyF08bplY9wARXNmjkDVdsgZjFAY71kgvz0BfvzrVWXk1RRTcwKdkY8xlfwFfvLTWwCA9gsXMP3ihZi8lH0Z12nICaQuAR1D1V+TsVp/oXKhcXecWx5G3vimH8tf55TW973YH1XbsNP6kVnGIgdFWvVFCkAMZ03KzYeaSjXIeKScJoOqpwcPSyQnKxNNYLdEQDu9x5iBGbclOqVXRn0nByxfSubUZWlHMZNxg/2R+7lc5F+uXGXHHK6tRMPkdEQ+oOCG2uFuIjk3PERazl7MFErFqK7czbFmEVxi7LGu1KXKiWArI2+8BoL1vzJtUN3+UD8D2rqdWaVkt1nLQceg4ldBmClKUziEkchLZZ5Fa6X88iVj8jkHFa8eIPkPqlCq9L2xVCL/nIySZpi0LaFOrQHIk3knNPnVLP+4Xf/dYn+M/bwQD+0qizVebW3X84xrKzkZ5IjH6Jm1QXqshBMg2ayU3/h+1baCyvKTQhnllxVPpdszzfreOAmMkZts6J28RsFMduPuDKPea2sWUOoQodv13y32x+r5KPJNw+WCGLNA46C3Kdh+G6jcuKZwSOzV3slTO41xu5RcQzROENpeWe272w+b/DQhjHogR5hmxik1eF7Ivph5UkMfKvR7b9+Vkr3XZmOj2lkMt+u/6vbHqrxGW+HpZt5yeiz/Lu39P6ge2e4A6NZJM2LJgrJ10J3SWpKd5a+83GZ7l2XZVXmgOslPcln1727ew/pz+O2PsY9Jz3cbxFSi/22NmvbriVQoAZWTbad2sfyV0RfV+97t8h8W/XeD/dmpj+3QNTAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMowQVfSCM1cMk+OEFDKMu8pxtwQrm4eN5yw6gvMKMRE7oXpvOrmI0XS8eZNwxNAujUrFCMYyahh8A+sMbaG89jensKtpbTyOW/JbnrEvGb7fjVGPHPx2JnMB0dlW89ii9jtZTHnx2pgHdmePoD2/ofoeUajRdzwrFMIoYfABIDZ7HP/3LH8X3M7kCPupoxr3UItr8Xtc4AmqbnMGUM477MZ4qtnck4gWAHR8wb5sDuH/jveJ0dlUoyu3kPADgN8E3TI2/rFSaoGop026fKzoS8eLDO4/YeTGuNv4UvF3/ay26M8dF5C8HawBwOzmP1lMetPm9GE3Xl/w9VecwZTFELPltibz0/oV4DwLRCWXaY+bEqKxulK852FVciPeI7wPRico6ABLi+g//ptjm94rXR9P1mAx+h+7McbRgBVfDJ3VRBBl+1SKKcmUs6lhSDnlQVIwWeC2G2Slok3WcMvana2fQH97Qzdfs2iauhk/iUXpd/D4ZI6PBcUqnjLq9EO/Bz4fGSwJOuUohVx/2azyr1R6jEzMGzrIDA4DE2ONdZwC1+xWSjMrTNaDNvyFKP8B2dHA1fBIA0Ob3CoN/OzmPq+GTyK5tAigAWNX9jpPG36yMNRmsRSA6gf7wBvrDchmrRXMQKPXGyjkxbCu47MTeCrYXVV+LMXNmbiqrqOp8SdfJsH92pgF/v7YC4KRuvmbX1sV7puJRnf6YlY86hlC1+WDMYigzMTP+8pzWbE+96XiVa1+l20K6MhLxorfviq4d91KLwpZqTgEYxbbsxvm92zGotcPYTGe1qGEePrRgBd0Z7fNMziMiiDa/VyjSo/Q6puJRdEbjyK6tO+4ASIGMZSyrNQwakI86mjHSCsSSzjuBw+LEduPMjJEPZWRfZqZrVJRXJedLfUa6LmfsgA/Ahs7QUMRPmzmMBofaNRLxoikcAjBb1XkrG/q3TxXwdO2MzvDP5BZF0Ek2h/QFhsjZiSxG1uHPrnUUR9Na/X46O64rw7W36rM12YnJY7FX+Q9UAqJ0sc3vxUyusCUUhCOgLMD4MzlVuZ38yrFSymEqYx2mtZj9bCwYTdejP7zhyMYCN22EID2R5ZyHD5PB7/D3mX8XxoU+T8WjAICl9JzYyWdW+qlm/dyqv38TfAN/n/l3UXkg2yRnMEZHTG2h9lVbdxZHbxTlHZKTwe8wXvtX3fyUS3H/ffC6cGJym/ZbuvIcpAQ0mq4Xhp2URo4apuJRyO+RhdWMTsHROvp2GeuMTpFkrMpY09lVZNc2MZMr6BTRqZKDnCJOZ1cxD58w/uSMZ3IFtLeeFp9JuaazqxiJnNj1Ang1M7L21tO6MoWVM3v71Ddobz3tSDv2I++91GLV5W0OdhU/vPPbmplcQfe6lrUfF/P4avgknq6d0c3XjqFZLMR7Sox/avA8UoPnxdfVnss/+7sfYjRdL3Sd5qtZFmNEbkvH0GxJllNJir8bLjYHu4pm/SrbILI58utT8Sjm4dO1ab+lK89BDSgJsZ2WQBgc+WtZmZbSc1sTx6tEpEmppL6MdXyrjFUQHW9WxsqubZY4DXZiR8OZuU1eo66QvtM8JaPys7/7IVqwgqX0HJbScwhEJ0rKDGTwyXgCQHP/naoYf7nmTwaUHNhoul7MWfo8FY+WyG9sSzXlp/9pNPwARDtIn8o5sXJluao4AJk2v1cYGhKUUhXZ+C/Ee7ZqhUDnpXOOG53p7KqYwEbnJUdEsiOg7MYqsmAndjScmVud70jkhCiPvH3qG13mLjP17KUwsEbjRcEbGf9qRv4f3vltDe3OI9nocwtWdFmMbIfMjKXTdX+jE5oMfod5+PbkxOh3a/7DwJ7b4DloQ2gdwEz5b0bOYh4+0wFIjD12pOa21zJWYvBy2TIWvc/JduzXid2MnFXCibnVmbnV+coOJ7u2WZK5k1GPJQumxl8umzhhPI3bNhNjj4VcxizGOGcpc6EqRLXlN4vW5T6lDICclxxcmL3/oA6s9sAGFF1FoF5sBZWNYSzZVUwNnkdTuKfE+O92n2o1nIC2G2CjpIwlp8eyIsmDJy9+OebE0FVswTra/NAt4NF4aNvzZtEC6+18qmwHpVo6pb7lnJnZxgJ5p4cb5JU3TFRbX56u1et2hZnt9Tcu8hrLPlVfNLXYVjsS8aLz0jkhl6bv+pJzx9Csruzs5H7/xNhj9PZdKVu6kecotWHq2UtdhnbQMfDYYkDLGBEq91A9USXjv5syVu/Qv1pG/sZ02EknsNe1mIV4z44K6JaMbCHeo4voqpXRuDWDXMw8qTFumTVmIZPB10i/68Nk8LVp5O/Egq+Vceztu4LevitoCodEWUh2sDSHSeflXTdOEUsWdgwczdYIevuuiNftsKMVG0Dy0ul3fViYW0L4kw8AAJ/H7mM4X6fUlkPtpN0ZxJIFy/e1YAWJwcs6h+ZUFFSuHfKENmYwsvzGyaTaUX4qLZLhlLMZo1OWI1MnotO9yqtK/392raNo3CpJOkOGHwAeLmttGs7XKaHvcgawl+CFFl6d2vJp1QY5gzEGzp3RuMgSjfpjx/pFTSUaRifZAtEJ4QAAIBBqwsLcEh4ubyrnBHZSJitvrZLxt5rMVk5MReNv5cxuRs4iliyYOjNyAE3hkCMZ5m6cbznj76Qeke7TGQoAGGh4hWuN25lMayKB0MU+ZfTdyoga9dxoTNO3HqA7c0yURJ12ANTnZhfWmTkFq3MYjpaAzKDSQklKs+UIZOVyg/GniGig4ZXO8KsyGagUIS8YmSnUzchZdAzNIhCdEB8qGn8AwhiRM4slCxiJeJEYvKxL62nszDKbajtfs1IKLUp2RuO6MhVlkU4bVfrfnz5Mue5eKJK9P7yBt099g/7whjCmHUOzokYu9/tk8DXy918oITv1+Tx8W6f0N0QbWrCCWLKga8dAwyutNHfrAdK3HmxvXz3AFuJauyeDXA8fiXgR/mIFAw2bwui3JhLI9vYqbfzlaJ8iSwDo/1EA+MMChvN1uH/japFuA1XtKlnZ+E8GXyMQasLJ629tGVJ1jb7c59sRz/Y1IV9NreG9mj9v/dz80E65Ml7FnK/JRghZrzQDdN40k1RlIwSNAQU5D5e1OftweRN4530AdUrfw/R07Qza/BtiPaU52FWMJQsYmHq+FXS+UMr2GMd/FF3Ft099IzYTGDfTjOClrhxH9vSgm1BsdQBU+iGlN07GQKipZOI7rVRW27FoMoz/6jmuNWoRw/eGfonhi30YaHiFWLK0FhmITjjSJpKDDOfPtownld8W5paAWw+23n2s5PecvNraKPtOYwQAC7ceIBBqQsCwR92pcopsQMn4p9/1YX38SwBAfivzDX/yAVKDcLz8sJMDJsNvrP2rmgXQpWjytRo0JsP5Ol3mDgDdmWNKtWG7HHRGBBHGNsaSXUWgDnPPx3DnnfdLskjHHUBzsKso16vk7UpyCejhO+9jOF8nFmOmnnmLKu0KMnpUs3LVcL7O1GA5uSVUzrw6hmZ1St+dOYa552Mi+mm2uARLBeMv79Cw3B4XasL3hn4JfNGnTEQtG6L0uz6h71bIGaQqyOt1IvpXKFPZKYoux3Ymo6b8n2a0+aDdaQV8+lDfJuP2V3lsDhJM11aqUb19VxBLTmDu+Tg6Ix/jbn7rB14A+RwAbXGmEwCSzm/LIkOSGHsMYypME4IWwsyQdwU5oUCxZFfR2I+jf1gwdWCqbPuUHdfUs5ciYzQryckLk9up/DHlNhLQ7hnZ+NMi6gK2t1CqsBXRmO3KMhsNjNsw7kI0tkdFhybWYzLW7bnzzvtiHgznD/4/bXUAU89eonerXk6GtJzBddoQ0SVWchlES7W2I3/asUSdTZ7YagI7pVgL8R5c+ocUVpZzJWn8QMMrhC72YTKo3kSNJQsiADDTB6PxB4Bsby+6M8eUm8RG49+dOaa16d/+p8gOnbg2eTcM5+tw4/dasAYAK/lcSenEbcjyGzMat2L3BhrbHABFobHkdkpO0b8RX6MfK8s557fASZc/fXhH/7O+fEBkLOkfaYoT/mJF2eiB7gFpDnYVqd/HGhd00RzVPo1lk9TgeTT3P3Es4jEe7ZcN/2TQA6vNaiqsIZEcvkY/Pj7pBwAsf50TjtjM4fX2UbkQRZVLK3e92lUhlLG7jbves7j7DAACGGtYcL3xl0t0yjkAo2E0LizRhPA1+pVNxQr5XDF08bqWzSR/IZzXB3/6PgCg/cL3Aag9ac2cGEVztJhnXPR1wviXywgDUa10GLp4XWReRr3xNWo6pYoTkGl804/GN/344r+26tpFWUBi7DE6L50TT9BS4fnSVsGalSNTteSjq0hIc7gvH8BKPqfpkcIOzWpLp6/Rj7e3nNk2Ofz41we7SNBTyUaELl7HyrI+GjJ+rxJk/Mn4EMtf57D8dW7HQVLBgQEwnch3vWeFEa32VsndBg50NmHu+Th+8tNbaL9wAb5Gv8gYjQaW2qPCeEwlf6HTEaNzI0YiXsSSBTSFQ+LqAifHgzLGn/z0lm6Oyg7XDY/hTA2ex9zzcbRfuCA+y/NAblP7hQtKG/+FeI9oA300vukvccx2jFHFTmTJd3LIO1QW4j1i14cqinX/xtUiTQRfox+dkY+F0ZEd1vLXOSWVh25IDF28jrnn42UjN+r7+zeuFlWe1EanK7eJXpedgNMOjAIGkvuL/9oq9F12Ar19V8Ta007rZNUyOKGL1zH94oXSwdlObZAPAhqdmTEAtXLUKmC1Lmol88py7kB2tLYSAyIbfDoPQJGPispDcslR/25+V5X6s6w8AUMbzCa0KmOx28jdOIFVLE1ourDzmYZtYzWLWLIAec3MqWiT5ilQukvJDeXO7e3X1n0pBwrPp8aVa5M8F7792/9kWY6jwNSYFSvjACjKIUih5HMBTeEQRiIvlXiYutlkNSp/c7CraGZ4VHECxuupKeLURwfaQiWw9SCe5Kxyk5jkDl28XqLgxvUl+YS2k9dxWxlUY/lHfmyicQeZkzvH5DkpX6qn4lbVndpSbiu2GzKbkYgXS+k5nP5ba3mNxv+gumP7VRCyQZVPqVEWoHcSjx1zAkZZZcNv7Fja+ml26tRJJ2C2e0aWzSiXpjSnpSxAM1rVlr/4u+GifM+8WTS3WwUnHXN6HMoZ/93omNOo4ETtkL9cQKd6RhNLFpC6tHMl4qBln4pmAHItrikcEkffrTIFp1LgnaL+vUSsqk0Es10lxpOE2h3qcOT6Cvn2TisjtBt5yPhvj4VzO7TKlX3kqFrOWpzOIFU4i1Mp52Vmc1Q/zVz83XCR1oXMTscvxHv29djHcti+CEwPfrHycAe9u8JO5LJUavA8RiLesnVppxftdiPTTrtK5BsSl9JzO9arK9n3Zrqw21tWqR1O3QJaTpeMht/0WhSHDa9VH5Osbin/GPVF7uuRiFf83A1rGbJxN47DYuZJjd3GH7D5eQD73Y7nVAlor/JY/Y7TpYfdyrSfNqvS9yq246B673RUapTb7HGLbjnzYmyT2+S2Ghc3t4NhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIbZE3zPBMMwjMuw686mWu5KhmEYdxl/+TZZ7UE4+7sKnR2AjZ6Yb+5jGMZNsMEqY9hbsIJ5+NAf3kB762nEkt/qDL38aMLE2GPEkgV2AgzD2BpYmgWYZHumnr0Uz//Yj+1hY1Wm88nwE9PZVZ0jMD7VKhCdYAfAMMyBjT09TIie1WzmAOSnEvIaQAWMv2z076UWt96xCqBeDA6h0pPOGIZxh60ZiZzQvTadXcVoul736FDirWB7cR4+ANtPlDuo3amtRiPNXlcpUpZlJMNPUAaQXdvEVDyKzmgcQD3MHhDP0T/DMHsx/tPZVfHao/Q6Wk95MBmsRSA6gf7wBvrDsi1qEQ6C6BiaPZDdqbWzQWavpwbP654v2oIVXA2fxCicf3SbMdq//tdadKfrdaWf6ewqHqXXxe8kBi/r/gZ5YKeN/14eS6iqo9rNIwpVbwPD7AYy/jO5Aj7qaMbt5DwA4LMzDejOHC8JRAHgXmoRH3U0Y6RVCzrteJ53jR2T1iyNuf7XWtOGyDV146Jqtbl/470iANxOzqP1lAdP186ILGAmVxCRPwDMwyecmTH6d9qJWaWRpCBGBzwPn3IZmFUbRiJedF46p3wbDpMz3q387IT317eLmSc113/4N8U2v1e8Ppqux2TwO3RnjosgmZwDGX5yAm1+r+mmlKo7gHJpzNO1M6ZejJyAsSHVViYy/iT7o/Q65uETnS9DP6OMhupz2v7bWUcfCm/V/1aRRHvraWFcVZjAh6ENu3XG8oKeio7M7fK7yQnIlQeyL+QAZH2fyRXQ5vfiUXodV8Mnxdxo83tt0f8DlYC0f64ZUvJWj9LrImomoY2ebDq7uvWeAuRF1WoPAC3w3k7O4zfBNwB8h+6MDzO5b5Bd20TrKY9oC0X/8sLv1LOXrk4jY8muotOT9zC0YSdHNhmsRcfQLPrDfzSv6cL5Nrhd/r2WEZ0O2jT7o1UaKPDszmifZ3Ka3bkaPimMP40HrUNm19ZtsZueg/4B2h3T5vdiOruKefi2jClEJN3m94qI/3ZyXjQku7apq69Xm5lcAdPZVVwNn0R35riIaghK0abiUUw9e6kr/WglLGf2/ZNCW/U9pZHUxvbW0+IzOeLp7CpGIif2VK7gNuzOkbW3nhZ6vZMja289rUQb3C5/c7CreP/Ge8WRyAnQR394Q2yXNM7dt4LtRadkns6uSrsK9TYHgDD+M7mCGId5+DAVjwp7ZBeeg3R4c7Cr+HTtDEbT9eJDbpTcANmTiQjaxobsPXPZNvAk199n/h3z8IkdP9SezmgcnZfO6f5GYuyxY8pOUQ2tWchtIKycL2Vf5PzksazmhLC7DU5HnG51ZIclmCAHRh+3k/OYyRUwGfwOgegEfj40vrWrRvu4GWkRDqLac3c0XS8qC1RpIMjQy+8x23hiV+nNc1Ajmho8D9nDaqnM8bKe7GbkrK4hTnAvtSgMvDwAJGMgOiHadDNyVlf6cTL6lxWeUkl9Gnm8rPM1y75Sg+eRGjyPkYi3ahPC7jYcFmfM8h/+7GUx86SG7J5cZpYzAfqaqg9kL+0+b+Q52AT2lhhG2aAbPdlUPIrU4HkRTdPvVtuQGhUeAN4+9Q1aT3nQghXR+Z3ROG5Gzoqj1oS8EOYU+00jE4OXkRh7LJwwjUNTOITeviuuaAPJ7lQGeZgcmZvlPwzZS5vfKxws2U7trJGm34mxx+jtu4KFeA86hmbFh+MOAIAwGEvpuRKjSI2RPZlsbJyO2kjpaZU9u7YpHJXcBjL+gegEAtEJJfb97yeNvBk5C3LYvX1X0Nt3BfPwldRGVW4DBRDGVNitzpjmhDHFd1Mw4aT8bs1emoNdRXmruVHmefgwDx86o3HEkgVhWxfiPUL/7bI/thwEawqHsBDXX4vQMTSr82RmOBlJx5Lfoj+8sWX4t3crGdcqJoOvt+UNNSFso/c9qPIj2FUENkrSSCph0URODF42dboL8R5xiZ2KbbAKIHq32qK1adZ5Z4yuYgvW0eZHye4xcrLaeKyLtsi6P/XspWPbKfcrv7wG5pT8qu2o2WufA/Vo82+IfpYvmRxoeIXhvE/Yn/StBwCA7swxW2U5kAOQ6+TlHAIZIzlSoDTGqcm7mHlS82lGTiU3IB/MAICBhle6JGlhbgkDDZsYztdBJdr8XrT59ecVyHDOw7fV1/oDbLLhV2ELn1kbdgogVLl/aT+OTM5kevuuIJaccJX8crnQSfmp9k9zt1z2YnRq9LXxd6qZvRiNP/1seMsJPFwGrjV6KibHgReBA9EJJMYel52MC/EeTMWjaAqHMPXspePG36ocQSmZFa2JhDJGf6c08j82/C9CueUsJjH2GIHohFjEdvoU825TYSOJsceOHsIr58jIaJZzZHJG5uSOMjP5y9WkzXBK/t2UERODl0vKiEaczL4+fZgqOwevNXoqandsOAimHcZBUosyCbOrkskZ9PapsZBqNESj6TN4ugb0h4HRtPX7BxpeYTjo7F1GVmkkyXet0YNrja8BnBKvqXZpXbk2AED6XR/CX6yIkoOxVKXS4SNyZFSPTgxe1l0bEohOoDMaLzFAKjxHQpbfWAJVXf79ZC9yJkzlLVUJhJpKXhuJeDWba8McqLHfiNbr0hs5+pSRa1mqHecn+cmQyjxc1kpA8sMYVJi88hkMY5+3JhIIXexT+u6cndoQ/uQDZQymVRuMRtN0QpsYG1VOMgPa9QRyGc7YFhXlJ/0hzEqhO61DqqhPZvaH7KZd9se24pIxnaHPD5c3LX+n2nvP95LV7ATtpnFafup3uBi5DSMRr+l7aBGst+8KUoPnUe2Da7uF5F8f/xLpWw+QvvXA0mg6XYKz0nvtXprXwkDK8ssOQQX591JGNJapVbnJdz/YZX88lRZUXjA11rKoEQvxHqUmtJX3BYD+HwV03zu1g8YserO6HvbOO++XRKmqYjyL8HB5Ew+XN3W6o20y6BHKr0q7Bhpe4QeZvyB96wEW5paE3Ol3fcKIahsL1MzCALqV8rUw9nTQU4a+V6HfaR1A3goqZy/UBtqAQg4tEJ1Qcg1pJ/tj5KD2x1ONSWGEsgLZI9NAqWyk5GxGjoxUUCK6rM5YOqGSFY2Dqv1LcgWiE7o2XGv04Mbv/xmhi334PHa/xFmokEVaTdgbv/9n/H+D/wXhL1YcO2+xF4wypm89EM+7Ni70qtQeY/YCaOtH6+NfYn38S+Tvv0D+/gs0hUO6ffRuiPxpDYACIbvtT8UdgDwpsr29ukZ0DM3qFMvpA2Iyd71n0ZcPoC8fgFUpSyUl+vGvV+Fr9Fsa/0puJatGBkMOTD6MZ2cqXImJe+ed911j/K1I33qAH//fv0YsWShxAiqV4igTIOMPaNu2F+aWTN9//8ZVpbNhsj8f/On76MsHcNd7Fne9Z8Uct6uE6IhVIGOUGjwvFGspPafUdrip5C/E1x+f/CGG83W46z2Lt595lIn6zeQlp9WXDyh3XqEcIxFvSQZDUc9wvg7XGj2i/NYxNFtSV6/2NRblAoa+fABvP/OY9v/ZzlPqRpuG7AvY3kBADtgYsMmlOBWCCFG+kgx/ayIhFk87hmaF3VEZms/LX+cq+n88lRyQneqdVIOLJQvoGJpVYneHG+rkZoQuXtc5LQDwNfrha/RjOF+HvnygJENQiViygLnn4yLjArT1FjKiD5c3MfqHBZ3zlZ2A08GDse+p/42yOe2o9gqtHw3n6xBLFnRXE6jWJqPx784cQ/iTD3Di3/6n2O5pdn+ZitmwGSvL9juDmkoJvxtjs7Kcg2oPkph7Po6f/PSWzvOuLOdEe1SS2Uz2zsjHup81vunH9IsXulRZVcU305mfFr4SBsgov9nDP5yS3azv5UlrdgrbLVsPKQujPqZ+V+XRqKQ7jW/6RdRs1u/yWSSnZd5pDje+6RftkG2P3XrusbMBIxEvFuI9mHs+XvLzxjf9Og+movGnSHr6xQusLOfEh8rRgpXxN8qt6qKX3AazKJpqn2aKL9dBnb4PyCwDkwMhed1CxSxgp8xXzuaNtwCodpCq8U0/2i9cKDnkRYafSs60huH0egAFEL5GP37y01slpR+ay5XI4Gvt/GPlFHv5a82TGSNSVRTfaqGOFKgS3tdWuf/tfyjtrHaTdZlN5OkXL9B+4YKybTNzwMaobSTixdSzl+ISO1XuMLJqw9289vpYw4LY/GBcz9DdAqDAvJhK/kJEzmZzmOaJdoq2gIW+0JZTCDnqwKjvQxevly3zVMr+1NjVCLr64du//U8lqbDRg6kW/RuNP6XodKhHpUvTzPpchm5iJUVXufRDfS9PQGO664bSmxk7XTGgkv5Txm5VPqQrOVTVI7kMRDz7xw7L0o88R3r7rjhevjLaH1m+Stuf2ko0yjh5fY1+XTlF5f23tFBExlXVo+JA6YVi5LRoO+UIXipZazYzlrLiWzkDlWU3YrYoraIDs1q7AIDpFy/ga/Tj7WdQft5qspXfTqyfN7Nbi9rqlK8oM5x69rJq9qfWrs7vGEJxJPISMSnqMatDq6g8ibHH6Lx0ThcVyJPYDQdGYsmCUBrZkKouOz3xiBR/JOJF56VzOuV3yxjI/U6OmO5rURUqPRgdLu0gUzX7ssrGrO4uSg2eRyA6IQ5MqmSXyP7QHKim/bF9F5BsQN1iiEh5zGRXOeWVU1g3Gn+5lAVAd3um6v0vy94k1fannr0UDkzV3T5W8luV4txu/MkBqGb4VbA/tp8DIE9GE9oNhojkM5NdZZlpT7a8t9lNxn87e5zV1Tzd0P+ynJS6dwzNusb4m/XzSMQL2slHJVu36FG5sg/9jO41UukuIzP7YyyFusoB0BPs3VQ+MU5mt8i+vROj4Cq5D0s7SD75ZPLUs5dYSs8pf9JUlp/ulSGZVdultBe7Y2b4zX6m4vUcZH9I3mrov+3/QPaqbjNEbpXdzX1u1Q63tsXtY+FG+Q8Syau2s+8wzGOGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYXYPXzi0R/jCJoZ1ijks1HIX7G2iytfIBqIo8oRV05C6xZjKOqXdA886xRwCB2B2RauZYqsyaXd7pWwgOiHuEtce/I0iR25qGf7tRzF2Fd3yKEn5+c4M4zoHYDYJAZQ827VcRO1EVK09WvGE7rXp7CpG0/UlD2YGgBas6N6rOYEJNAe7OHJTICujpynJTxdzA/KDQBjGNQ7AyoDKz3eV39uCFXyZma4xM/5OGI+RyAlMZ1fFa4/S62g95cFksBYdQ7PoD/8R/eHt32lvbcHPh8Yxmq7HQrwHibHHwgm4JUpuwQrm4VOuTGKWDZplZvR813Kyu+FxjMbyjxtkZtgB7NqABqIT6A9vlBjQ6ezJ4mgaJVFbtQ0SyT6TK+CjjmbcTs4DAD4704DuzHH0hzdKfudeahEfdTRjpHW7HKTyI/SMBrQ/vLE1Bqtobz2tRJnEMguD/oHxRO/QvwJbDswYRbvtmcgc/TOudQB2GFCK5qo5aalccy+1iDa/F21+L6azq5iHD5PB79CdOb5V6jkp2kZyt7dqbWjzezESOa28waeI+Z/+5Y8lY3AvtYj+sBftkfeKseS3jhjN3WVhZkGE5iDkv0WlHxWex0vjoGq2xTD7dgB2GtCdUvlKQKWFp2tAm39DGB2gXrznavgkAKDN7xXy3k7O42r4JLJrmwAKAFYR23JiKhl/MqjX/1qL7szxLSO6/b6POpoBQNcOoN6RBfmDBhGx5Lciilal9CP3481Ii/ST94qajJrMqmePbmS3mzlGIl58eOfRkXfI+3IAdhpQ+XecKDlMZzcwkytgHj60YAXdGe3zTM6D7NomroZPos3v3Wqf1s6peBSd0Tiya1qbnXBiRu7feK8ol08epdcxc8oD4Az6wxs6R/woPS/GJ7u2KdpBRomo5A4nu7MwFaJ/Mj4L8R78fGhcp18A8HTtjCjDjab1eq+a45Lnudn8V9HwW23mIJ2W1+luJ79ScuNGtR1YrQoG1Ako6mzza7tFjLt7SPaZXGHLYQHz8AllojaoNCGojEJ9/dmZBvz9mmZEZUecXVsX75mKR8suYGslOvt3ZtmdhTllRGnCakZde42Mv1auOo32VqC3738TRsjYTqfr/3tdg3kr2F6ch08Zvd//WqTWRhXa4ZQDq3XKgCYGL28t5lWfxcyTmlF0FVuwjja/JmvrKU+JnIHoBFqwXiI7lRxUmQRkhChSHk3XiyhaWyzdEIaUmIevpHSlj/4nMBLxbu1Pn1U+C3Mi+pfbcC/1DSaDtRiv/SvksaBJ3NsHXd+3YEWJ8s9B12BU0P+DlxGdbYeTDsyzbwOarhcGkwyorOBT8Sjk98gGlHZrOGlAFzNPamhxTjb+siOjrxODl3W/q1rdlpSHyiiaET2OyeB3W4a0oJWEtj5PxaMlUYXR+ANAb9+Vim5vnc6u4l5qsaS/zYIIMv7z8IlF1al41NGSG/X7dHZV6A/JSUaGsihjP4s2PHvpaPlHNp7trad12WM549neehojkRO7LllUMvChfpbLiL8JviGVESHaR5+ppDidXXW8HU6OgacaBvRm5KwwnLLxVCWFbPN7RbmBjAqVd6biUZGiy/KrUPenSfDhnd/WUJ1Z7nstA9g2pE/XzuiMJp3VMBr/1OB5YbRSg+cr0s79BBFmBn/eZDtotYglv8Voul7U86m/Saco4zKe8qX+dvL072EwnttlxDO6yFnGqoxITnsmV9BF3kdtDGrtMqBtfq3zb0bOIpYsCAN6M3IWvX1X0NsHpQ5LNQe7irQ4KpcXyOg1hbUSUGc0jql4VDn5SyeBVkuXSynyFsSf/d15PBr6V50DKz2Fvb2jiWq+zf13aiopO4JdRWCjJIgguWkCWEX7tI24mlF0c7CrGEt+a5o1zcOHmdw3urLifzdkWCrqzbbxdMdGjkqUEY/iGHjsMKCy56U6LKXqt5Nf6dJfMjBOR88UgcrRAxmdjqFZ3YRWUX6zNJKc2dunvtFF0zJTz15aGn+6PsGJw1RyFkbjIGdhcvRsLCUuZp7UVHs8jP1HfdeCFeHIZN0y9jWdIneq/EPGkwyo3nge15UOaXyMxjO7tlkScVeb/ZYRSaeczCBVGAOP3QaUlHmg4RUA4DfBU5gMvkb61gOkbz3Q7SZQIQoyym6UfzL4Wln5jRNBVnpjSY7kjiULpsZfLgtVy/hbBRHEzchZzMMnHIERVcpwclmTAh/jupFZlqWCzhzEeFJp1+kgrlwZMTF4eVdlRKf0yGkH5jnoAJh14mLmSc1wvg4DDa/wcHkTKrOYeVLz6cOULoJ0k/zGiTCarsfV8EnxYVR0MkJk9OWaP2Vv1ZoM5YKIxcyTmliygIGGV3j8bltZo+tE3XYpPYfE2GMEohPCacqGvWNoVruVVDI42+XFkKPR/26N505rMLFkwfGdcHtZiyT55QDIydKcCg7MUwkDKnOt0YPWRAJuxS3yL2ae1HyZmdaNgTGingy+RvpdHyaDr00j/0ot+O4niGgOdhUHGl6h/0cBLMwt4fPYfdNMxamssWNoFr19V0RJqrfvCprCIZ1BoVKi7HCnnr1EYuyxMjqzV+MpO1/Vblw1KyPSVnOrNSS59HkUHVjFHwgTCDWVvKbt2e5yxT36bpNfXtg2Y2FuCXKJazhfJ0opzf1PnMvCMigrb/+PAri25QiG83VK9Lv8bAidzGUmpezEVNIdeSPHTmswROelc0DS2ZIolRHbW89I50DqS7LezmgcicHLYueVfHGgKldCmI3Bbh3Yh3f29z9rKjkwAw2vcK1Rn2R0Z46JdNnpPdCHVX796dR6YfDltrQmEghd7FPOEJn1fWsigWxvLxo+vCAia5UO4BlpwYpuDWDq2Uv8IPMXAED4kw90i9cqGE/jTjgyPnS4rgUrJQbI6RKW2TiUc7yywbfKQNVxYNY6ZebADtIGxx4J2RQOoTccAvDYNU9ucov8tL3s04epGicPuNhJd+YYoNgCvFyuevvUN8KIzsMn7ibqvHQOvX1XsD7+JRbmlpC+9WDrt48pIb92o2q92IYol+FiSe0qiKZwj6uNv5x17eZZEo6MQbpg2YZAdELolPFUvmNXQewnejZDhat7D5v8shOQyz0PlzdxrdGjLWy/8z6AOiWzr8XMk5r/BmCYxqG3F5PB0ixMrbKb9vXV8ElxJ1AsWcBk5gXSeIFAqElkMqrqidliohxxUjajuvE3Gnyx5hVqQngriLh/42qRSj9ykOTUXVLlHBjJ/3B5E9f/80VbHVhV1gAW5pZKdtOoWgs9LPIbI38y/NSO4XwdGHugTOvpmuYM5MyA3jP6hwXcUNSBma3BkOyUuYQ/+QAA8NWvngNQR3fMDuPJxl/33rklAMcw0PAKsaR+fJx4tOtuHZgINH4UwOhW//8/FzuL/+351IEdWMUcwF3vWdzNA41/8mM57wG21iR9XmBlOaf84q/b5SfS7/rEQqqI/l3geN0G9aXRkD5c3kT/jwLA8gLuvPO+8u3QDid5S+6BSt96gECoaSsrfoVhRZ+BLT+edfxXz0vWvXCxz9pBOPBo13IObKDhla4N3xv6JYYv9mGg4RWG83W2ODBPpRo2lfwFAGD565wrJ7Tb5ScFIuNPxoipbgZmVUZU2fn29l0xN1ZSIKFcpr5lPGmLrVz2fLi8qdv0MJyvKzH+S+k5Ja56MWYD5fqazu9QW/azJdRTKcU3Y2U555qJ61b5ZYbzdWhNPEBfPoC+fOBQlH3c5MTICKlqNK2if2Ik4kX4ixVdn6t0JoYuLKStkHR4kPqb+nw4X1ey461jaLbkw0nHvJMDAyDaYMZ+HVitncoDAHPPx9EZ+Rg/+ektYTR9jX6dEVW5Zu5W+XfLXe/W8f18zjXy3s1LL3jdJ3vjn/z4BZaUl5dKP2RQjBscjGdinH6ilnxRodU++GuNHvT/SNvWGv5iRansS74mnJ7wReeLyHk9XN7EcL4Ow/ntzHF4y1bZsa3Vlo5oDnYVyXA2vunXlU0oaiYjqqIBdbv8O7XJqh0qlyKag11F2fEanbFq8ptljnL/y/KrOgfomgqKRMkByDviyCDR84xV2hW0OHqjSEZR1p2nl7YzmPAXK0rPX2MgCgCNb/rx4Pt/qojsHrsEDl28jpXlHKZfvMDKck58yMqvquK7Wf7dtMmsHW5wXrKhN4tWVTOec8/H0X7hgvhsZvzdAmUCc8/Hcdd7VpQRKYOs+Q8DNU3hEHr7riA1eB4qnDch4z/3fBwryzmxjvf2Mw/efubBB3/6vqWzVoFCPmcp1wd/+j7aL1ywXXZbSkDGxQc6pUaTtNqXjB01+XdqkxzNUeSm0mEYM0IXr5dE/zKq7UVvCofw7dZrVD40k1tl5zv17OXW4UbseF9Rc7CrmBh7bLlgXE3u37hajCULImrujHwMX6Nf6BA53uWvc2i/cAHTL14orfMkuyw3ZQJ2l95s3QYqHxahdJJqXG4wnm6Xn5RDjo6plisf+HGD/GRYAtEJkXk1B7uKKhrQ7e2D1otwcvSv6uG7WLKrGEtOWJaw5LasLOcq/sjQ3TrfWLJQ9opts+yrWaFtrOTAhCNO/gKdkY9LyraVcGC2OIDE2GPtYiiKIrYmL0URqhtPt8tvlb5TWmx2unMk8lLZKziMUaUsI2U2WlajjvxyZmVlhFR2uju9x2iMyDk7fbWC7gl2Q9dN9YYCB1+jX2dEHV/E3iodAkDqUmkmsC2bNj6y/ABsuYzywA6AIgckZ013EahuPN0uv5VCyRmNWWagtVMtI+pm+SkSNotEZaeg4hqY2f7xpfQcTvzb/8Czf+yQHG4Bz6fGa+TfcfK5DHJfkyMy62dj9ig7Y6ecgFH+cnoiy293JmNLBkACUhRdLhJS1Qm4WX5jdC9/nRoEOoZQtIq05ZSf5T+Y8beazG7MIuVxkNeQjE5Ce9+s49H0bvbxmzk6VZ7zvVv5qSQqf38QPHY3graGuVHp3S4/TUqrqCyWLDgWsR1W+enpZaQrpDtmP1O5z2XkBWA5E7a6KI4eitMc7CpWc51J7uvU4HmMRLxly1mqPIjnIPJTX9v1JDNbFdPJW/VY/v1vb1N5L70xS1NZfrkNbisd7kU/9vp+J3RlL7/jVAnIzfIzDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDAPY/EhIhmHcjfGxg1aP4lT1MYRul9/1DmC3z6UdiXjx4Z1HPAgMo4jhHImc0L02nV3FaLoeIxEvOi+dQ8fQrPhZC1YwD59Sz5N2s/yudwDlBoCeYB+ITrhiADiK4P4/isZ/OrsqXnuUXkfrKQ8+O9OA7sxx9Ic3dL/T3npazG+nx8Ht8jup+zU8AIfPibnVgB6mIMJN3L/xXnE6u4qZXAEfdTTjdnIeAPCb4BumcxeAeC8AxJLfOjoGbpffyQymhgfg8DgxNxvQwxTFuSnyX8w8qbn+w78ptvm94vXRdD0mg9+hO3McLVjB1fBJMV/vpRbFvL2XWkSb34v21tOOzGG3y6+C7nvsiDTvpRYBAG1+L6azq5iHTxj/FqwIg9/eelp8psGYzq5iJHJi12sHlYIGgOR7lF4HAMsBoHa3t55WQn5ZiejjdnIeM7kCJoPfIRCdwM+HxtEf3hAfNyMt6A9vOC77Yeh/N0KZ4dO1MzrDI3M1fFLMbTKYt5PzmM6uIru2iZlcQWe4WH536b7nqA/AYXFibjWghymI2E1b5Q9Vsi7KGmdyBczDhxasiH6fyRWELrX5veLrR+l1TMWjyK5tlsx5lt89ul9rV8lhOrthGADf1gB4kF3bxNXwSdMB6IzGkV1bB1DvcBQBtPk3JCdWv6MTuxo+iezaJoACgFVH2kBpMMklK5GcBgOlaXB763YaPBI5jVhS+1vc/1UqzcF80rZgBV9mpqsyDhQ0UAmFDA5Bc3cmV9jqa2AePqQGz4uvjb9TTdwsvwq677FjAMiD7TQAZPzn4cNUPCq+5ijo6GZhbu///ZTmYslvxeIeAF1Zrj+8gXn48Nm1jopnCYuZJzWj6XphGLNrm2g9tW0SaJ7K76F5K+PUOpLb5VdB9z2VHoDE4GVlB+CgTuxm5KzjTuwwGFA39/9eS3Nk+CeD3yGWLJiW5t4+9U3VSnOLmSc11H+tpzxinspjQF/T3B2JeNEUDgGAiKSdwu3y71f3E4OXbdF9jxMDQDtSjF87pUBud2JuNqCHJYjYTX03lvwWIxEvfpD5dyXXNtr8XpEtkk50RuMlfd7bdwUAsJSew9Szl8r0u9vkVyGD8VR6AHqH/tVScEDblkipsJuiiIV4j1AkJ53YYTCgbu7/vZTmACCWLChVmmsOdhX7w9r6nVn5cB4+zMMnDCmxlJ5Dx9Csrj1OOVo3y+90BlNj1wC0t54p25m055wmKw0AdYIKEZucjj9KrwsnRgOQGLwsOt7oxFQ4x0ATgZSIJkBq8PyuHLGTbXB7/1uV5ihDG03Xi3GgEh1NeHIEsvGiDRLVcM6UYfSHN3T9TgeQmsIhLKXnNLmevRSOTKUDnG6XfyfdN5u3lMEc5EqdGjsHoFwk9nnsPobzdaYeUJUBoN0EcpnE6MSMRkgV4+NmA1qu/wcaXqH/RwGEv1hRuv93apNxFwqNidkOFXkedUbjVcnOSN7R9PZuEur7k9ffUjJoOwzy78X2yE7ArrbYkgHsJg1P33qAh8uakg/n65S9PsEYRciMRLwlWQ47sMr2f/pd7fPoHxaUDSDKtYlOotLJzuzapmjbQrwHgeiEcAa0JkOlLfnUdrXaSeMw0PAK1xo9CISasDC3pMmz9XV35pjyt4G6SX4nM5haOwQ3Gn9ZcVOD54XBufH7f8add94Xv0sNkBe5VBgY2XBOBl8jEGoSUUQsqV7EuZh5UqPtKa8X+4mNBvTk9beQGHu8FTXMKm1A5f5fmFtCINSEa40eXGt8rbTxMXVOwa4isFFS3zVL8RNjjxFLFtDb54yTaw52FeX5CgCJscf4ankT1xo9+N7QL4HeXmX7263yy3d1ybr/1dQa3qv5MwJbkX5q8LwIQO3SiQMvAsvGPxCdKDH+4796jvStB+I1OYqTT0TS33HihCT9z9Tgefzs734oFlbIeC7MLSF964GuHbL8929cVeoEqtGAUgb2g8xfhPLQh0oRULn+b00kTH9Pxf43Q94gQVv4jDtUOi+d022IqObmCCvj6RbcLv9i5knNpw9TNXL56lqjRwShk8HXeOP5nzEZfG3r/621uyGU1gLA+K+ei0YAQLa3F8Ax4RzK/W61kSdbx9AsBhpeie+7M8cw93xsS/7SzMcpmc0MKAD8bKsN6Xd9WJhbEgY0a4h+6PdUeDaDsf9lujPHMCdlZN1Qq//3WprrGJrFSMSL3r4oAtEJdEbjmIpH0RQOoXfLgC2l50Sa7+RNrrFkAQMN8vzV647q2Zib5Hcig7HNAdAkJK9LBpTq/tcaPejOHLP8fXlRwwnvG0t2FZHU///RPyzoHJhZ1qMKZECpD0scWJnSndMG1Kz/BxpeiewFAO68877QIRX7f6+lOVmXltJzlmPQHOwqmrU3EIXt13Z0DM0iNQhhgH6Q+Qsmg8DDZb0zlo1UJeQ4ivLvJ4Mp/m64eNA1vAOVgFKD50XZZyTi3ZrIBWHwyXgO5+tKjH/H0GzJh5Me2TjJSPaHy5sYaHiF0MU+pQ1NLFkocaCjf1gwZF/bbVXNiC7Ee0QGI6e/FPUP5+tEMOEmZH2mXU3pd326zQTGcaPxsRonWhCshJwdQ7PC8IQ/+cB1/exW+ctlMKT7NIfnno/ZViqviLFtDnYVfY1+8X3jm348+P6fEP5iBQMNr8Q6gKrb96h0Qjxc3jTdgSI7wub+O462JfL+x8Xlr3NYWc4JoykbTJLfPJqcUGpbXPuFC1j+OlfyM2qbiv2/U5tkpxYINWkG6ouVPWWVsuHvGJq1fcy0swteYXiMmSRlYHK5TrX99G6VXy7jGrdqfx67L2SX9YiCake3gVo1Zu75ODojHwsHAADTL15Adgwryzklt4PKso81LIiOJyOq8vOMzeR3gwMzk39lOQdjIDH94oUywcNOUZjR+BC0HrNTOcsY6cuZQqXaT0ZUq52/KimBUglF5fMAbpVfXpOjrcBmTmAyaN9uuFonG6wNhDo1xEI+VwxdvC6MJwD05QMAcrjrPQvkc7rowg305QNYyWuGlCJoowNr7n/iirYsf51D+4ULmH7xQreN2CljL6+hzD0f1/0sdPF6ieHfDcYo36qcVOmyw9zzcfzkp7dwdysTI2fsawR+/OtV0zMxKpVN3Co/ZSe0JiQHEZTZ20nFHcDKslaWaL9wQTcQwPahBlUMf+jidcjRsxGSe2U5h/s3rhZVywLMHJhR/pXlnLIT1xj9A8DzqfGai53XTY1vNRbwdnvQ0arPzcj29orynBNR/k6Q8TSby3JGpipulV9shpDaIDuwu15N9p8WvhK6eVAdqa3UhKEIyKyRgH6NwGmjQ7K2X7ggFIeUxazurFr0IPe5VfnE6ARUdGDmuqKfuPLaQKWdgNUOnN3ga/QDWxOVSg9mRr1jCEUnovxyGY5x7pod2Oy8dA7GXXMqzYNyARxlCareRmCcy8+nxrfk1H5+t/EsfF7g/7j4lwM/xKnW7gbQTo6OoVldiky1W9kJxJJq1OCstkPq1yi2nZZKyi8bqUB0Qqf8VvLLNVC3TF6jI6axclJ/dtqNM5yvw3C+vHFXdQuiVf/SOEw9+4uSQYNVO4w6pPr+f5rLRjntdmK2ZwBTz15qBnIHA6uK4ps9m2A3xkXLApw9TOJ2+c0mLwUPskx0GMp46rwaN2Quped0d7GYlWrMHJSKht6qnfL1wjvpDxkq1Q7flWuHW+U26/9ylQnHHYB8oGcx86QmEIWJgeopqnqDI3W+2S4fylq0706jt+8Kevu091d7QfKwyk/Bw06bAyqxD97KIRnvTpIdqBEVywq7wSxgMzOUsqGieZ0Y8xZVabdVO9wqt1n/9/ZdET9biPccuB22ZwBGQRJjj0u2NFVrAW83GOXb6ToKmvhkhJwup7hd/vLGd1tHKKCoZkQ99ewlUoPnSzYrxJIF0zUgtxl/s+izXHb14Z1HNc3JgijzNoVDW7r3+MC1aLvGq9fkuvNYsoDOS3NC5sPS/wAO3P9V2UGhalpcTj4z2fb6fpb/4G1x+jkFbirnVFp/VNah/Z6MVVVmt/U/wzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMYwrfHy1hvGubHkVofJ/Kj/dzs/wMw7ADcMRwjkRO6F6bzq5iNF2ve04t0YIVzMOnjCF1u/zswBjWn921yW75a1hpNOM5nV0Vrz1Kr6P1lAefnWlAd+Y4+sMbut9pbz0tDKwKT9Jys/yHyYExrD92G3z58Y8EtWU3T/3bqY1HfgLdv/FecTq7iplcAR91NON2ch4A8JvgG6bGE4B4LwDEkt86qkhul/8wODCGA6BKOjF6kL38rG8zJ9Yc7CrSewHtud8dQ7Nl2+g56univdQiAKDN78V0dhXz8Anj2YIVYTDbW0+Lzx91NONeahHT2VWMRE7s+3mkR1l+giYvyfYovQ4AlpOX2tzeetpx2RnnOQz6Izsx+ridnMdMroDJ4HcIRCfw86Fx9Ic3xMfNSAv6wxtC/v0Y/4o4gOZgV1H+MHtNhU6n+uDTtTO6yEHmavikMK73Uoto83txOzmP6ewqsmubmMkVdJEHy3/0HBhzeAI4p/RIdmKj6foDO7HdGn9bHUBzsKt4/8Z7xZHICdAHeaiRiLeklvVWsN1RR0Bel9KumVwB8/ChBStCeWZyBTEYbX6v+PpReh1T8Siya5slRpflPxoOjDlcARxF0NW0SUYn9nTtDBbiPftyYjK7Nf4AUFvpOtxksBbdSaA/+0f0h+U6XItW40JX0ak6HHndNr9X1NVksmubuBo+iZlcAdm1TQDAPHyiJnczcha3k185NgncLL9c85zObhgcmG/LgXlEG8wcWGc0juzaOoB6tohHMAOwU39oTizEexCIoio2aduJAW1+rbTTGY0D8O3oxK6GT27N6QKAVTEHltJze5LBlgzAjXW4xcyTmtF0vTCM2bVNtJ7a7o55+DAVj0J+z1Q8qvsbsWTBsd0EbpefHBhFPzs5MNIpahc5MOboUin9SQ2er4pNOmgWfzNytiSL30v0f2AH4PY67mLmSc38lrdtPeURhlJWJPpaNp7kZUciXsfTYLfKfxgcGANX6g/tpiH9kefEXurnTjuxWLKgmxOB6MSe5fYcdBAOSx23ze8VspJSaOmY3vAsxHvQFA5pP790TpkJ4Ub59+PAFuI9yjhgBq7Sn0B0AgvxHqQGzyMQndDpD80JNzgxkl9+n9l5gapkAG5fSO0Pa/VDM+d1M3IW8/AJQyqTGHtc1UjhMMq/HwcmT1aVHDCjvv5Qnb8pHMJCvEcJ/dlPEET6T+1JDZ7f91w+8BrAflOYxOBl3WA5mUbKGQyVFBYzT2piyQJSg+dLDFBi7DFiyYLjxtPt8h8mB8a4U39kQ+qmIEiWWT7lXFUHYEcdVzZaThnRcnKQt11Kz2EpPaeM8TwM8rvdgTGHT3+qHVTs5MQSg5ctnRiwXfffr8y1thigYFcR2ChJYciLGVOYkYhXGCZKX5xWpE8zpQMje1mStzccQiw5odxEMMrvpklMGwB2cmAAMPXsJRt/xhb9UeVA6ii6ikA92vwbOifWHOwqauWqkAjgpp69RG/fFV2bDoItk4i8GPEovW5p/GWoQR/eeaTMZKaDa719VxCITiD9rg8Lc0sIf/IBAODz2H0M5+tKom8V02MAlvKrbkDdLj+jhv5MBl8L3ZEXTs1KP9XeAWRmQ+l+IivnRDLbJWutXYLTgSRjCiPXsoxbEZ2O/K0gDyuTvvUAgVATrjV6ALwSTkBFxZcdmKX8QecO4B1m+Rk1dEg70DWhM/yq1PrLZfHyVTmTwdemdujh8qZtQZAtJSCzFIZKPZ2XzqEprE9hACiZxpPxsWJhbgkAcK3Rg+G8uhPAzIGx/MxRgox+d+bYjmVmO0opdiI7qs9j98XXN37/z7jzzvu2Bp+2nAQ2LkQSX02t4Y3nf0YgOiFqcbFkQdkaLkWeslKEv1jBw+VN8Z7WRKIkzVTVgY1EvGXlVzX6d6v8jFpzWf5Mc9r4EYhOoGNoVnw4fzX6tryJscfi6+F8HUIX+2wvP9faJbycwgDAQMOrrXRdS2UohZ8MvkZ35piSxkfeF0yZii6qCDXpvk8NnsfUM29RFYdmdGCxZKGs/M2KlVHcLj+jTjklltTsUCxZwMDUcwB1plmAavpTqv91GGh4hcnga7QmErZnALV2Ct8c7CqmBs/rTtUlxh7jq+VNXGv04HtDvwR6e12hRL19V0p2+yzMLeHh1gBQmtYJAEnn1zJ248CM8mslOTUcmNvlZ9RzAnKGbgw8VSw/y6d5zfQ/WwHb6bG7AbLx/zx2H19NrVn+TvF3w0WVyihyp1P6Nfd8HHe9Z9GXD6AvH8Bd79mS9ExVB1ZOfkDbIqfqaVq3y8+ogVyJmHs+hoGGV64JQI3yV4KKPhHsbOcpDOfrMJyvw8PlTZ0Hc/tDPIzlCVUdmBXGLXEsP3MYMRrPShpTO/Wf9LvS8tuWBpFBN2YBcjZwrdEjVuWbwiHlTnQandLc83F0Rj42fe/Kck65dJLlZxi9Pvka/aa644YHwpvJbrf8ti4CNwe7ih1DsxiJbJ9WC0QnTNOY/VxdWmmMD1g2MzjGQVGpDSw/w2zrjzGAWFnOwdfo39IhTb9U1v+p5C8qLn+t3Y3wNfrxfz0HYsmJrdVrD6jSRNG/2QKHip44dPF62ciT5Wf5GfcYfzfLb2Zn7WiTrQ5A80ba5PU1+vHbN/24+3VO571+/OtVPPvHKwAeI5ZUdxuffBiDSlX0upNHxll+d8jPqI+b9Mdo7O0qA1VkRWTu+Tga3/S7Nvo0Hh5x0zZDlp856tE/ZY8ryznxQfpD37ste6mU/tdWqvPNUhZCxfq/jHwVgVmk2RQOYSTyUtkMhuVnjjJy9mi0NfQzLatUU3+M9lOWUXZedhyEtM0ByJd4yZ3vtuhfPowh3xFijEy1dqqlRCw/c9Sj/8Og//IV1nR62cy+2uHEbC0BGQ/lkLcdiXixEO/Rfdy/cbWo4lkAeQtrUziE1OB5yzMLVpeWsfxHV36G9cdN8tvqAKx298SSBXH5kuqUk5PawfKz/Azrz2GQ3/aDYHtFpfTd7W1g+ZmjTDn9KfeQFTfovxvkZxiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRhGgx8kwCiD8YEXVg/B4AdgcP8z7ACYQ2R4RiIndK9NZ1cxmq4HPeSbHo4NAC1YwTx8bIi4/xl2AMxhMD7T2VXx2qP0OlpPefDZmQZ0Z46jP7yh+5321tPCQLER4v5n9o+Hu4BxEjI+M7kC2ltP41F6HQAsjQ8A3Estor31NEYiJ/b9HGGG+5+pgANoDnYV5Q+z11hpGNKBe6lFAECb34vp7Crm4cNvgm+gO3McLVgBAGGc6PNHHc24l1rEdHaVjRD3P3MAau1OJWWms6sYRVdxJOJF56VzujriW8H2ItcRjy60wPh0DWjzb4jSA1Av3nM1fFIYp3upRbT5vbidnMfV8Elk1zYBFACs6n6H4f5ndo8txpfriMxBAgYqQTxdOyMWGFuwgtZTHmTXNoUhovIEAEzFo+iMxgGAFyS5/xknS0BcR2T2w3R2VZQgAIiSA0HGZyZXEDo1Dx+m4lEAwM3IWe5E7n/GKQfAdUTmICWI0XT9VilBMzatp7bVkQyN/B4yPEQsWeDok/ufccoBbNcRz+hKPzJWdcTp7Cqya5uYyRV0pSPmaBmhefgAQJQbjJEofS0bn6X03Fbm6eVO5P5nDsCBPDfXEZmD0hzsKsolwkfpdZBRMjM+MkvpOXQMzbLecP8zTmQAZPj3U0dMDF4WXzNH2/jM5Aqm2ePNyFnMwyeCBJnE2GM2Ptz/zAE50DbQxcyTmlF0FVuwjjb/dh2RUsl5+LAQ70EgOoEWrItoIhCd0P0djv6PbgliFF1FoF5sRZR1IZbsKqYGz6Mp3FNifGLJAusM9z/jdAawnzriSMSLpnAIAMRdI8zRNULlAgHSk6X0HJbSc2x8uP8ZG7HtHMB+6ohcQ2TK6RRljwCwEN+OQgPRCdaZCve93c6FOaQOQK4jtvm9ujq/DC0Ms6IwezFAZPgD0QnxNQcO1en/yeBrAED4kw90/b9b2FGrz4GvgrCqIwJaqSeWLHD0xuw7+pTXi4xGqDnYVWRdqmz/P1zeRMPWts+9kho8j44h8BgdZgdAToAUh4z/QMMr/CDzGpNBYH38S5y8/hb3NrOj4TGLMtO3HuDh8iaG83XCIWzfU48iZ5H2jYF8/3935hgGGl6Jny/t0RFwlnZEHABNwE8zmhJpqaMHrYkEQhf7kPrwf8VJKaUPRDkqYPSGx6q88HnsPgBgOF+HyeBr4QjkKJMcAeuU/Qzn63BdzNuJPdsE7sEj4gBoImsRg6ckEkgNbu8oYCfAlIMiTe32WM3YTwZfozWRAN55X9IpzfhPPXvJnWZz9D/Q8Eo42vFfPce1xhdYiH+Az2P3MZyvY+N+SPDYqUDG17K9vUi/ywe9mN0ZfTL8TeEQmsIhsQhJn2XY+FeHgYZXuNaomYn0rQfcIewA9sbC3JKIKuQa4kK8hy+AY0SpoGNotkRHwp98gIV4D7ozxxD+5ANke3uFMZKNP+9Lrxxyf5t9z7AD2FUUoe0ImN3zQhJzdJwAOQI5G6BoPxCdwMPlTZ3xjyULbPxt5vT//n/C1+jHXa921XNfPoC+fAAAdP3PsAMomcDlooiOodmSHR6cBTA7ZQO051+uSVPUv5PeMXtDLqetLOfga/SL7/vyAQzn69CXD8DX6Ac/2pUdgCl3vWfRlw+gO3NMFzHQdjL5sZAMY8Xc83GQI1iI9+giUl+jX2ecGHscLzlVo/E3g/v/cFBrtxIBWlTga/Tjt2/6cffrnKZU+Rzu/kMKgLbg1xQOcTmI2ZWRufQPKaws53Q/W1nOcfRfAScQuni9aOxnM7j/OQMoG701vukvUSJZmdj4M2Y0B7uKc8/H0Rn5WOgMG5vqQ/2uD+6Yw0aNnRO3XGTRHOwq+hr9ePaPHboDJaxYzE56RDpCOsRRaGX73+rqlnJjw7iTWruUZiTiRW/fFZ3iGBVkZTnHxp8pq0fa/fPbVxDTmhEZHzkq1e6a4vuA7O5/syzdbI5rV0Nz/x95BwAAnZfO6b6Xj46bKY/mJPgeF0YPGX/6OjW4fd+PmQ7FkhPcaVXqfyO9fVe4/12ObWsAO53IjCULJfu7+aHSjBGjjpjpEMP9z9iDbQ+EsfpZufqh8T0MlyDK6YjVz1l/uP8ZhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYxkBNtf5Rc7CrKH+/mHlSY3xN/hkPDcMwjMsdQHOwqzgSOaF7bTq7itF0PUYiXnReOoeOoVnxsxasYB4+dgIMwzBudgBk/Kezq+K1R+l1tJ7y4LMzDejOHEd/eEP3O+2tp4WDYCfAMAxTOTyV/ONk/GdyBbS3nsaj9DoAWBp/ALiXWkR762mMRE7AqkTEMAzDKOoAyHDfSy0CANr8XkxnVzEPH34TfAPdmeNowQoACOdAnz/qaMa91CKms6vsBBiGYdzmAGiB9+naGfEaRf/E1fBJ4RzupRbR5vfidnIe09lVZNc2MZMriNIROwGGYRj7qUiNXV74pRLQ07UzYoG3BStoPeVBdm1TOALZQUzFo+iMxgEA8/AJp8LDxTAMo3gGQIafSkAARMmHIOM/kysI4z8PH6biUeEEGIZhGJc5gMXMk5rRdD2ya5vC2Lee2v5XZOjpPVPxqDD4geiE7n0c/TMMw7gsA1jMPKkhA07lHmMmYMwKFuI9WIj3iO9HIl4eIYZhGLc5AJk2v1fU+skpUI3fqtSzlJ5DLFng6J9hGKZCVMy4Nge7iv3hDczkCmjze3V1foruY8kCWrCCxOBl3WlgOYvgIWIYhnGZAyAnAAD94Q08Sq8L4w9AV+oJRCfY2DMMw6jmAOzcgz8ZfA0A6M4cEw5AXvTlyJ9hGEYRB9Ac7CrKkbqRQHQCc8/Hda91Rj7GynJOZ+xl40/Q62Z/38wpsJNgGIaxl9qD/oHOyMeWP+vOHMNAw6ut7zwl2QA5ASPlnM62k0CRnQDDMEwFHcBSeg5N4dC+/8Fwvm7rs/XfJ3b7f+TfYRiGYWx2AHLtv5zBXVnOwdfoL3n94fImBhpe4VqjB92ZY0gNnkfH0GxJ6aZjCNIawyxSg+d5VBiGYapATTkHQFs1rSCjvlt2U7LZ7aIzl38YhmEq7ACsIMdATkLOAlaWc7pTvHygi2EYxkUOYKdonAz6biJ2Nv4MwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzC74f8HU3yE554/g/sAAAAASUVORK5CYII=' }; /* mannequin sheet: built by art/mannequin/build-game-sheet.py */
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
  // where each court slot's sprite was last drawn on the match view, so the Key Rallies overlay can keep players on top (krUnderPlayers)
  var MQ_LAST = {};
  function mqDraw(g, X, Y, ci, pose, f, t, outline, isEli) {
    if (ci == null || !mqOn()) return false;
    var sh = mqSheet(ci), so = outline ? mqSheet(ci, outline) : null; if (!sh) return false;
    var P = MQP[pose] || MQP.idle, cells = P[1].split(' '), k = P[0] ? Math.floor(Math.max(0, t || 0) / P[0]) % cells.length : 0, cr = cells[k].split(','), sx = +cr[0] * 48, sy = +cr[1] * 48;
    var m = g.getTransform(), q = Math.abs(m.a) * MQ_H / 32, ox = m.a * X + m.e, oy = m.d * Y + m.f;
    if (g === cx) MQ_LAST[ci] = { X: X, Y: Y, ci: ci, pose: pose, f: f, t: t, m: [m.a, m.b, m.c, m.d, m.e, m.f], at: performance.now() };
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

