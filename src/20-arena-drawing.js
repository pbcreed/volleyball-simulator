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
      else if (!air && (spd2 < 52 || (pl._ph && pl._ph.p === 'pass' && spd2 < 70)) && pl.bumpPrepT != null && ck - pl.bumpPrepT >= 0 && ck - pl.bumpPrepT < 600 && !(pl.bumpT >= pl.bumpPrepT)) { pose = 'pass'; Y += 1; }   // (not while still running over 3 m/s: the platform comes out once she is there; Dec 9: a held platform drops if she speeds up past 4 m/s)   // platform out early, low under the ball
      else if ((spd2 < 52 || (pl._ph && pl._ph.p === 'set' && spd2 < 70)) && pl.setPrepT != null && ck - pl.setPrepT >= 0 && ck - pl.setPrepT < 700 && !(pl.setT >= pl.setPrepT)) pose = 'set';   // hands up early, under the ball (Dec 9: like the platform, not while still running over 3 m/s)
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

