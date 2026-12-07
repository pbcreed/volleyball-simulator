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
  var MQS = { img: null, ok: false, sheets: {}, wait: [], src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAYAAAAGACAYAAACkx7W/AABa+ElEQVR42u29f2hbWZbv+7Xb+SEH3w7Jk1Vty3FABmG7JyTTYMpNVV2D81SVNKanylU3vjA0gxgM+eOVuNcBN9TQdat5gTHEt1APTIG5aJrwHjgkqp6HIZkSNqS7Q7sQ9E0I2EZgQVT+0SWry/i2n61KZZ71/jhe2/scnSPL1pHOPvb6gIgty87ae6+9fu0fB2AYhmEYhmEYhmEYhmEYhmGYo0droK/QGugrHOc+aGA1YBjmOBr/5dgAAMAfhnACK+nHdewAGIZhjgGrqUUAgOwMjpMTsNUBGNOplfTjOrMU67h5WeZ4RJTl6D7rvxpjQAa/Z2yhyBlwBnCIjo+GTuvem8usYwJ9heRoZ1FHvx7oLizByxOBORJGx0r3oyEPeq9c1Ol+G3JAoK/Aul+bMTCzP1bRf8/YApeADtv5c5l18d6j1Bbaz9ZjJtCAnrEFDAe3MRzc+53u9jYxQKp1OGcxjF26358AhjN/dI3uuzGTOaj9mUg1mv6d4xj9A0B9pX+AOn8+m0d3+zk8Sm0BAD4534T+9EkMB7eLfud+cgXd7ecQDZ2GKqvwrYG+woOb7xSiodOg13Bwe1fBPKBIQs5ijvsOguPOUdH9g+j/cmxARMwqyH+YMTAr/xxXGipRmJX047r7yRV0+Tzo8nkwl1nHEryYCXyH/vRJLd3FGcxn8/igpxX3kyv4oKcV3e3aROjyeRANnUMk4Ww0dJQiOc5gatPHR0X3y9V/JBaE4aRoeTi4jQloulXrNhxmDCKJb6XF3ilW5EoyADIsTzbO65RG5lrwDACgy+cRSn8nsYS5zDoyGzuYz+Z1SseRHGcwbsBu3Xd6HPbTfzlqXk0tomdsAW+c/Ubov1vGwMgbZ7/Rtek4BkV1lRgcGnxSnicb59GGHJbgRRtyaD9bj8zGjhgIeYBmY2H0hmMAAKcWhCmKuPGjvyp0+Tzi/YlUoy6KuBYsjuTICXT5POhuP4dI4lvHFKhUBGflxLrbz2kZTKoRqq/DlDICTva3XbrvVFvK0X+5bBKfnEYkkRdG30n9P+gYTKQahROjdtBnj3NGXNEiMHU8KY+Wcu1BnT+fzSOzsSMUngbiVugC7iS+UiCSA7p829JEbdw3krsWPLPbpjyAdd3vOBnBfdDTijuJpbIymA96WhFthxJlCOOklnVsItUI1XaTHVb3oyHt8/HRtzA49jtFMhlr/TcazeHgNu4kckro/0HGQJYvksjrHJqqZUazsbI7EKqoBDSRahTKndnYQfvZvT+3BC9mY2HIn5mNhXV/I5LIw8ntoGRwyOjMZ/MieqDofz6bF9Fbl88jvn6U2sJsLIzMxk5R6llrJaH0Vq6D/jrwfakOCpHe07+Uzcxl1pUoY8lZDL3uJJYwn81jJvAdesYW8D/+9Y+7Ozq0161Qmyhz1dpwHkb3yfjLn1Mhk7HSfzPjX0r/azkOhxkDKvfI9ke16P+gpdw25Crq9/pKB4GUmNItoyemr2XjT4NgnBBOMJdZ19UHS0URpOhL8CI++pZuErulDsrrMPb1/UF1v/fKRfGzlmCHEgbHTP/lLJ2M/xtnv9HpP7XpVuiCLluotRMoZwzk9sw+fSHpnAcqsV8QFEnkbQ+C6u0SvsvnEcaGBoXqnLLxX44NCOWXJ4RTBrTSLIY+51QN180ZzFHJYmTdJ4NopvstwQ4MDl3VBUFORp9m+i8by9XUooiS98vinaaU/THKS+1z2v6oEATVVzp5h4PbuzW24ujzVugCluA1HYj45LQSK++HieSiIY9wYsaUjDOY45HFWOk+GUxZ942HjFTRfaP+G41/z5i29VPVLL5c+2OGSmPgZBBUZ5fwVB+Uo+HWgHYU25juUlqpSu2NFEk2QKQ4ZsovT4LZpy/w/mePHD3DQDuVaOcPRXKUcfnDU7p2+MNToHGh/dBHZUdNrXeilNL9aMiDwaGrQk/kBUejnPS3nMokSVdk47+f/hsdBaDtr1dpDOR2kXzRkEcp+2Nsh2yDaDeWbJ9o4ftRaks377t8HnHSudy2VVwCkv8jswlIxn81tYjV1KKyxt8qiliC1zSLIcV3eheB2zOYSrIYao9TWcx+uh9J5LF170tR+qFTtNGQR9xFry36XStEQx5EQx48uHmtpuczjMGPWXlzvyx+OTaA1dSiI4er9hsDGX94CsuxAVGGU8n4O1XKratmowAg9bYXy4urCH70HgDg08gDjG+eUtb7ytE/XebVEuwQKS8tInEG43wWYzzVqdJ4AMBM4JV4j/TfbAzkDNmJQ0myw5Gj5fjktNB/2YjKkPFX7SAVtWmk6SWGf+zHmRuvFzkDFYPQLp+naOsw6b3VtmJyaL3h2IF3ltVXozEPbl4ryIoEAKnbn2Pr3pe43lyPkaaXSt2DYowiiK9mN/D9Z3/WZTKRRJ4zGAWyGBkVshgzYwoAD9d20J8+gfjkNOKT00XrAcbyqBO7g0iXh4PbwsD7w1M6/Seo5k/ZjOrG/3pzPZYXV5U1/tT/h91WLM/fw2wrrsoDYaxSLBqI6831GN9UKgvDSvpx3cfpYuUh5wUA/o4WzAReoT99Qim5tftYGsVhHqsMhiJ+1TIYGe1eF30WY7WbjJC39qkCRf83f/8bXB8cxMPZlxjfPAUkFgAsFBlV2pHi1AVlpP+agURB1n+Z3isXgcSCLhPge6VscsKBvgKwXRQEWWXzvVcuIooXOj06aEBn+wNh5F0B0ZAHwS9yGGnaEcrUHo8jMzio5CCYLVr7w1NC/u+N/ROgoOzyKUFjBvNO3Z+BYIdwAqoefpFTYDmL0VJcreTTG44V7UShxVWVdnPIpZ9S2SYRSfQVNMegnjFdXlxFsMx2qDgfyOakBgcty3BuDYJagh0YlNZYDzMPbHUAcj1KNjbCmHa0FE0YlUopRuMfn5ze9arAzd9PIjM4qFT0fxQymFJZzEjTS7xT58XWvS8BaNv64pPTkuHMK2+Mygl2VJafjGd/+gSMZV23QbvfVA0+rYIg0v1IIo/ecAzx0beK7NRhg6AGOxsgH6wwS8uXF1fx8M13Mb55StQPZ596CqqWI8jAjDS9FBOZMpxIwrlte0ctgzHLYmYCr+Dv8GN5cRXt8TjwxZBpequi3qgaJFRa0qItlG6D5u5M4JWyzwAoVcoFgB+m/4Ll2HvC4GOfbcWOZAAyg0NXEUlMYfHZPfSGPsRdqvl7AGxmRQrTC4DSX6fpGVtAcnRvIY4ink8jD8Skjga02tvyUMeugYUyF6kdNIMp/Ha8oNqC2ESqESNNLwFoi3dy1ihfT2B81KIK/U+6Xhp3PQ7SmMGoGqyZcfP3/2oyHlll5TUr5VI50d/Rgq17X+LMjdf3dv1ckdf09gJSs4vkrP5PW3cByVG/nKpbpWOqdT45gVKyq3p7oJWskUS+KIOhfeiqpcDG0hVljR2Xh3Tlh8Ghq7vOulPsp1epLc2v+dD8mg8AkFvLWraVqT3eZp/yY0CHuXTbiL/I4d8K/6/uc3S+RD5jQoGg8cxJ1R3ASvpxXSSRhz88BX94CpFEHlYREQ2CPzyl3BYySnH94Slc+XkSV36exF3PBSG3t9knnMR+Ts6JDEbeZig/vq8/fUJE/71XLorrcFUw/PnNbMGsjEJbKGk8jG0jJ6DShCbDv/Z1tqQBUhXKZO56LmBo0y9e/ekTQv9Vd2D7yafqGMhyy8a/PR7HTOAVvprdEPbVau7Kd63RXC9FXbUViRwARULU+fS9ig8jMZPbTHbV5CcFkhfjqYQ1vnlKfJ8c7VTqHhTq19nEr0S/N7/mw9zz50X9brbGkRztdHw30EGNoqplFLNSlnHuqjx/S81jleUvVUIs1f/GwJWMPs2R/RaIG6o5GTou37BsjBugaM7MEajaDjmDEQrjuQBs7k2An/zLujLyaoqpOYHe0IeYTfwKP/3ZbQBA96VLmHv+XExeyr6M6zTkBJJXgJ6x2q/JWK2/ULnQuDvOLQ8jb37Nh7Wvs0rr+0Hsj6pt2G/9yCxjkYMirfoiBSCGsyal5kNdtRpkPFJOk0HV04NHJZKTlYkmsFsioP0+Y8zAjNsSndIro76TA5YvJXPqsrTjmMm4wf7I/Vwq8i9VrrJjDjdUo2FyOiIfUHBD7bCcSM4ND5GWsxczhVIxqit1c6xZBBefnNaVulQ5EWxl5I3XQLD+V6cNqtsf6mdAW7czq5SUm7VUOgZVvwrCTFFagh2Ihl4o8yxaK+WXLxmTzzmoePUAyV+pQqnS98ZSifxzMkqaYdK2hDq1BiBP5v3Q5Fez/ON2/XeL/TH283Kso6ws1ni1tV3PM26o5mSQIx6jZ9YGaVoJJ0CyWSm/8fOqbQWV5SeFMsovK55Kt2ea9b1xEhgjN9nQO3mNgpnsxt0ZRr3X1iyg1CFCt+u/W+yP1fNR5JuGSwUxZoFGpbcp2H4bqNy4lmCH2Ku9n6d2GuN2KbmGaJwgtL2y1ne3HzX5aUIY9UCOMM2MU3K0U8i+kn5cRy8V+n1w6GrR3muzsVHtLIbb9V91+2NVXqOt8HQzbyk9ln+X9v5Xqke2OwC6ddKMSCKvbB10v7SWZGf5qy+32d5lWXZVHqhO8pNcVv1bzmdYf46+/TH2Mel5uUFMNfrf1qjpsJ5IhRJQKdn2axfLXx19Ub3v3S7/UdF/N9if/frYDl0DwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzAMwzBKUNUHwlg9TIIfXsAw6iLP2TbksAQvz1t2AKUVJho6rXtvLrOOiVSjeJBxz9gCjErFCsUwahp+ABgObqO7/RzmMuvobj+HSOJbnrMuGb9yx6nOjv80GjqNucy6eO9RagvtZ+vxyfkm9KdPYji4rfsdUqqJVCMrFMMoYvABIDnaif/xr38U389n8/igpxX3kyvo8nlc4wiobXIGU8o4HsZ4qtjeaMgDAPs+YN42B/Dg5juFucy6UJQ7iSUAwK8D3zc1/rJSaYKqpUzlPlc0GvLg/c8esfNiXG38KXi78e8N6E+fFJG/HKwBwJ3EEtrP1qPL58FEqrHo76k6hymLISKJb4vkpc8vxwbgD08p0x4zJ0ZldaN8rYG+wnJsQHzvD09V1wGQEDd+9FeFLp9HvD+RasRM4Dv0p0+iDTlcC57RRRFk+FWLKEqVsahjSTnkQVExWuC1GGa/oE3WccrYn2ycx3BwWzdfMxs7uBY8g0epLfH7ZIyMBscpnTLq9nJsAL8cu1cUcMpVCrn6cFjjWav2GJ2YMXCWHRgAxCeny84AGg4rJBmVJxtAl29blH6AvejgWvAMAKDL5xEG/05iCdeCZ5DZ2AGQB7Cu+x0njb9ZGWsm0AB/eArDwW0MB+UyVpvmIFDsjZVzYthTcNmJvR7oLvBazPF0vqTrZNg/Od+Ev9vIATijm6+ZjS3xmdlYWKc/ZuWjnjHUbD4YsxjKTMyMvzynNdvTaDpepdpX7baQrkRDHgwOXdW1435yRdhSzSkAE9iT3Ti/yx2DBjuMzVxGixqW4EUbcuhPa//OZ+tFBNHl8whFepTawmwsjN5wDJmNLccdACmQsYxltYZBA/JBTyui7UAk4bwTOCpOzM2G3w3Olwwe6bqcsQNeANvC0Pxi9AZ+sSs3beYwGhxqVzTkQUuwA8BCTeetbOjfOJvHk43zOsM/n10RQSfZHMrgYYicnchiZAf0yfWewkRKq9/PZe7pynDd7fpsTXZi8lgcVP76SqMI8kyiUyXI+M9n88L4L8GL2VgYAHArdEGJaE32rpHEt1iCV6xhUJvms3l0t58T/1KKPJdZRzR0uuy1g1o4se72c7rIrpQT624/p4T8pcZIfpm9J//MaedLrzuJJcxn85gJfAd/eAq/HLu364C1161QG4aD2zXvd5Kzy+fBXGZ9N2A7iZnAd7tBmzZX57N5WEWXZqWfwaGrNYueWwN9BVp7pFdmYwefnG8S81XOYuRMZzYWxhK8RWWs1dSiI5mZ7FjJGdNcpbl8P7kigtLZWHjX+Gv2ttLS1aEdwEr6cd1EqlEIk9nYQfvZel2dcDYWhvwZMvx7day8o3X0vTLWeUsnZlXGIqWbz+Z1UbcKTmwus+5KJ2Y2yaOh06AXGczkaGdR1NOGnGPyu8X5tgb6Cu9/9m91snGnvqMFYAra5DkBaNu4l2MDRQYnOdqJ5Gin+LrWc/nv/+ZHmEg1Cl2n+SqXS8geGZHb0jO2UJTlVJPCb8cLrYG+glm/yust5TixSkpXDZUaUC2N2pbSEv2qNRkf2fivphbREuxANORBJJFXIm0vp4w1+d//DgDwi93f/4X0tyYcqh0epbWYcstZPWMLGA7+0fFyFtVtqU9l5ytvhACKN0J0t+9N7mjoXE3KiEZdkfVdnrN//zedeDT2OxEVk5Ey1sqNZ3xahz+rSb/LNf+JXdnIAE6kGvHG2W9EQJrZ2CkKPI3Q79ZKfvo/jX0KYFdnih2YmRMzK8vV/cfHB5Kj3q4Gdfk8wtCQoFRvkwdgOTawWysEeq9cdNzYHKSMZeZt/eEpxxaOZGNJjkzvxE7q0noaJ+NaTGZjRxd1OI1bImqzDNLYjypmkNHQacxn8+jyefDG2W90mbvM7NMXlsaf9puT8a9l5P/+Z/9WR7vzSDb6tw25oiyG7JBZ9O903d9oU2YC32EJXl0pjuapmcOQf7fuP44cuA31lTaEto2ZKf+t0AUswWs6APHJafSMLTi6G6KcMlZ89C1dGatkNuQCJyavxdAajFl6rEo5S+U1Gbc6X9nhZDZ2dJm7bNQjibyp8ZfLJk4YT+O2zfjktJCLSiN//zc/Mq0+UOZC2Y1Tc9dsHYUyAADCeRlLcWYBaCVtqLgEpG1FahTlB7mmH0lo9dqW4ECR8S93n2otnEC5ZSyzwZPTT8ecGPoKbdhClw+61JfGQ9uet4A2WG/nU2E7qFk5y3iSU7VyFmUqlK6Xcr7ymJAOkcNwQl+ebDTqymhme/3lhV+zsk+tdcZqW2005EHvlYtCLk3f90rO9B5lLtQ2p3Q+PjmNwaGrRfbEytBTG2afvtBlaJWOgW13AQ0Ht4uudpA9tdwAVYy/UX55IpRawzBLh50+FSxnY3K2Qg5gcOx3+7ZDpcN4ZFifbJwXTqANOeHcrgXP4BejN3QThEqLtWxPa6CvQAce5S16pD97zjenc75OliDM9F7ODLVSxCv4O1qwvLiK/vQJ8TvUnuRoZ01r5maZopXhJHrDMaE38dG3hH6QI3OqAiE7sP3aQO2Ij74FALbreF21G5l624vlxVUEP3oPAPBp5AHGN09BpcNT2km78yUXpI1KtJpadCwKOqwTk+VXzfgbnViXz1MUNVM7KKKmRXnjPvVaj4tbne8n13sK1NdmDoB4uKa1aXzzlBL6flADKvfzcmxAzF2VTvtSBkOIdVLJiRn1x47goa4aDaOTbP7wlHAAAERE8XBtRzknsJ8yWZV5VDScxsls5cRUMv6HiahpQpADaAl2OFJerDSDdFKPSPcpgweAkaaXuN68txbWHo+j4/KQMvpuZUSNem40pqnbn6M/fcLR6N+samJ2YZ2ZU6DAxs5rK+qr0TiqbRkhRyArlxuMP0VEI00vdYZflclAi9nygpGZQt0KXUDP2ILYuaSa8Zdln0g1Fq3JyBNcp1fSzjInna9cSpHbQhsh5IVHyiKdNqr0f3/8MOm6k+Ak+3BwG2+c/QbDwW1hTHvGFkSNXO73mcArbD54roTs1OdL8OoOCdK23Egir2vHSNNLzAReIXX7c6Ruf763fbWCDQ8Ndk8GeZElGvIg+EUOI007wui3x+PIDA4qbfzlaJ8iSwAY/rEf+MMyxjdP4cHNawWq+6t2laxs/KmWe+bG6wCASEI9o29UYONCoxwhUTlFjvBkan2uxGojRHF7Ok0zSVU2QtAYUJDzcE2bsw/XdoA33wVwSuk7o55snEeXb1tsZmgN9BUiiTxGZp/tBp3PlbI9xvGfQF/hjbPfiM0Exs00UbzQlePInla6CcVWB0ClH/K6xsno72gpmvhOK5XVdiyaDPf++RmuN2sRw/fG/gnjl4cw0vQSkURxLdIfnnKkTSQHGc6/3zWeVH5bXlwFbn++++kTRb/n5CK2UXYzzBZOB8d+hyUsKHEjpWxA5SsGtu59CQAISg9DUqH8sJ8DJsNvrP2rmgXQpWjyJhQak/HNU7rMHYBuUVuV/tfKQedFEGFsYyTRVwBOYfHZJD57892iLNJxB9Aa6CvI9Sp5u5JcAnr45rsY3zwlFmNmn3oKKu0KMnpUs3LV+OYpU4Pl5JZQOfPqGVvQKX1/+gQWn02K6KfV4hIsFYy//OQ443ZbIvW2F98bm0TH5SFlImrZEInDSbslz5mAFrn9l+j7YsLKGaQqyOt1IvpXKFPZL4ouxV4mo6b8H6e1+TCR0rbmfvxQ3ybj9ld5bCoJphuq1ajBoauIJKaw+OweekMf4u7m7g88ADazALTFmV4ASCw4PghkSOKT0zCmwjQhaCHMDHlXkBMKFEn0FYz9OPGHZVMHdpCdE7VyXLQ92KokJy9M7qXyJ5TbSEDObDW1iKb3L4l68/jmKVw3LEKqxEjTS2H8zQyM2zDuQjS2R0WHJtZj0tbt+ezNd8U8GN+s/P+01QHMPn2Bwd16ORnSUgbXaUNEl1jJZRAt1dqL/GnHEnU2eWKrCeyUYi3HBnDl50nk1rJFafxI00t0XB7CTEC9iRpJ5EUAYKYPRuMPAJnBQfSnTyg3iWXjT9kM9fniMy1jGWl6qZzxJwd18/dasAYAuc1sUenEbcjyGzMat2L3BhrbHABFoZHEXkpO0b8Rb7MPubWs81vgpIMs73+m/9nQpl9kLKkfa4oT/CKnbPRA94C0BvoK1O+Tzcu6aI5qn8ayiXao57FjEY/xaL9s+GcC9bDarKbCGhLJIW8WKJUNUj1dKxdC6ecw3PXsXte+m7G7jbueC7j7FAD8mGxadr3xl0t0yjkAo2E0LixRZOpt9imbiuU3s4WOy9rp0tnEr4Tzeu9PPwAAdF/6AQC45uEp5MQomiPjY1z0dcL4l8oI/WGtdNhx+YbIvIx6423WdEoVJyDTEuxA6u0/i6BhJvAKmcFBpN5uQfCLHKIhD1ZTi+IJWiqcJLcK1mjeuqXko6tISHN4aNOP3GZW0yOFHZrVlk5vsw9v7DqzPbL4yb9UdpFgXS0boVLJpJTcZHyMRqf5NR/mnj9XNgsgB2aUO7eWFe/RhFZ5K+jis3v46c9uAwDWvs4WtaH5NZ/4mQrtoe3PvVcuFp1H2LvlUduOS1mkKs+gpYzxpz+7bdrXubWs8o8MpQzs3H/+b/jpz27j/7n7ka49ZvqT+M2vlH2W93JsAN/+9d+KOUBYtaeSMaraiSy6qnU5NqDbobIcGxC1UlUU68HNawWaCN5mH3pDH4oyFb1oALovXVJyArQG+godl29g8dm9kpEb9f2Dm9cKKk/qta+zOoWX20TvN7/mK3J2TqCVP/OYffoCq6lF3da81NvattD+9AkEv8gJ/feHp/ZdJ6uVwem4fANzz5/rdN0tUBtkxysbTmObcmvFeqUSVuuiVjJX6qAbqjEgssGn8wBOP/yllPKQXFT+Kfd3Vak/y8rjN7TBbEKrMhblZorGCaxiaULeiSVva33jab1piQhYQCSRh7xm5lS0SfMU2Hsylkr3XJVjNLVMy7ov5UDh2ew9ZaN/APj2r//WshxHgSn9WylV2QYqXwVBCiWfC9CeBvZCiYepm+3nNyp/a6CvYGZ4VHECZvvl/eEpQ3TQV6BJ0HvlohJbb83a4A9PifKb3NfG9SV50dXJ67iNE3ivlp7U6Qu1x2yB2MmdY/KclC/VU3Gr6n5tKbX47obMhtaGzv21tbxG41+p7th+FYRsUOVUmLIAvZOYdswJGGWVDb+xY2nrp9mpUyedgNnuGVk2o1ya0pyTsgDNaNVa/sJvxwtmDxiXo7lyFZx0zOlxsMrArIIL1aJrFZyoHfKXCuhUz2giiTySV/avRNi5LmN7BiDX4lqCHUiOwtIr02ExFThoyuv0KdpSE8FsV4nxJOHg0FUMDsGR6yvk2zutjFA58pDx3xsL53ZokeExCxIo8/I2+/D0H3vEz5zOIFU4i1Mt52Vmc1Q/zVz47XiB1oXMTsdrz/wdsbUNti8CGxfBjB6u0rsr7EQuSyVHOxENeUrWpZ1etCtHpuXYQMn6vnxDIm1FdKrvzXSh3FtWqR1O3QJaSpeMTsFscdVpw2vVx9QOt5R/jPoij0M05BE/d8NahmzcjeOwkn5cZ7fxB2zeBnrYa0mdfipPufJY/Y7TpYdyZTpMm1XpexXbUaneOx2VGuU2e9yiW868GNvkNrmtxsXN7WAYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEOBN8zwTAM4zLsurOpgbuSYRjGXcZfvk1WexDO4a5CZwdgoyfmm/sYhnETbLBKGPY25LAEL4aD2+huP4dI4ludoZcfTRifnEYkkWcnwDCMrYGlWYBJtmf26Qvx/I/D2B42ViU6nww/MZdZ1zkC41Ot/OEpdgAMw1Rs7OlhQvSsZjMHID+VkNcAqmD8ZaN/P7my+4l1AI1icAiVnnTGMIw7bE00dFr33lxmHROpRmFb5Mddvh7oLizBC2DviXKV2p2GWjTS7H2VImVZRjL8BGUAmY0dzMbC6A3HADSaPvuVo3+GYQ5i/Ocy6+K9R6kttJ+tx0ygAf7wFIaD2xgOyraoTTgIomdsoSK702Bng8zeT4526p4v2oYcrgXPYALOP7rNGO3f+PcG9KcadaWfucw6HqW2xO/ER9/S/Q3ywE4b/4M8llBVR1XOIwpVbwPDlAMZ//lsHh/0tOJOYgkA8Mn5JvSnTxYFogBwP7mCD3paEW3Xgk47nuddZ8ekNUtjbvx7g2lD5Jq6cVG11jy4+U4BAO4kltB+th5PNs6LLGA+mxeRPwAswSucmTH6d9qJWaWRpCBGB7wEr3IZmFUboiEPeq9cVL4NR8kZlys/O+HD9e1K+nHdjR/9VaHL5xHvT6QaMRP4Dv3pkyJIJudAhp+cQJfPY7oppeYOoFQa82TjvKkXIydgbEitlYmMP8n+KLWFJXhF58vQzyijofqctv92wdGHwlv1v1Uk0d1+ThhXFSbwUWhDuc5YXtBT0ZG5XX43OQG58kD2hRyArO/z2Ty6fB48Sm3hWvCMmBtdPo8t+l9RCUj7zzVDSt7qUWpLRM0ktNGTzWXWdz+Th7yoWusBoAXeO4kl/DrwfQDfoT/txXz2G2Q2dtB+tl60haJ/eeF39ukLV6eRkURfwenJexTasJ8jmwk0oGdsAcPBP5rXdOF8G9wuv1uyL9nJzmW0SgMFnv1p7d/5rGZ3rgXPCONP40HrkJmNLVvsZn2lf4B2x3T5PJjLrGMJ3l1jChFJd/k8IuK/k1gSDcls7Ojq67VmPpvHXGYd14Jn0J8+KaIaglK02VgYs09f6Eo/Wgkr75gSlep7SiOpjd3t58S/5IjnMuuIhk4faMJwG8pzZN3t54Re7+fIutvPKdEGt8vfGugrPLj5TiEaOg16kczJ0c6iuduGnGMyz2XWpV2FepsDQBj/+WxejMMSvJiNhYU9sov6Sjq8NdBXeLJxHhOpRvGSGyU3QPZkIoK2sSEHz1z2DDzJ9Xfp/4UleMWOH2pPbziG3isXdX8jPjntmLLT4iitWchtIKycL2Vf5PzksazlhLC7DU5HnG51ZEclmCAHRq87iSXMZ/OYCXyHnrEF/HLs3u6uGu11K9SG4eB2zWVeST+um0g1isoCVRoIMvTyZ8w2nthVequv1IiSdyUPq6UyJ0t6sluhC7qGOMH95Iow8PIAkIz+8JRo063QBV3px8noX1Z4SiX1aeTJks7XLPtKjnYiOdqJaMhTswlhdxuOijNm+Y9+9rKSflxHdk8uM8uZAH1N1Qeyl3afN6qvbAJ7igyjbNCNnmw2FkZytFNE0/S7tTakRoUHgDfOfoP2s/VoQ050fm84hluhC+KoNSEvhDnFYdPI+OhbiE9OCydM49AS7MDg0FVXtIFkdyqDPEqOzM3yH4XspcvnEQ6WbKd21kjT7/jkNAaHrmI5NoCesQXxctwBABAGYzW1WGQUqTGyJ5ONjdNRGyk9rbJnNnaEo5LbQMbfH56CPzylxL7/w6SRt0IXQA57cOgqBoeuYgneotqoym2gAMKYCrvVGdOcMKb4bgomnJTfrdlLa6CvIG81N8q8BC+W4EVvOIZIIi9s63JsQOi/XfbHloNgLcEOLMf01yL0jC3oPJkZTkbSkcS3GA5u7xr+vd1KxrWKmcCrPXk7WhC00ftWqvwI9BWA7aI0kkpYNJHjo2+ZOt3l2IC4xE7FNlgFEIO7bdHatOC8M0ZfoQ1b6PKhaPcYOVltPLZEW2Tdn336wrHtlIeVX14Dc0p+1XbUHLTPgUZ0+bZFP8uXTI40vcT4plfYn9TtzwEA/ekTapSAShlwzSEMaPWrXWXvDcdEDUvOGJyavCvpx3UfP0zWfZmeE/U4+WAGAIw0vdQbzMXVovdUwCyNJMO5BC96xhaKxio+OQ1/eEqsZcgvFVNhM1S5f+mgNV0Aukym1qU3O+QfHLoqggon5a80e5FLoTUPfqSIX/5+Jf24bnzzFEaaXuLh2k5V5ah4EdgfnkJ8crrkZCRn0BLswOzTF6KGpcreYSpHUEpmRXs8rozR3y+N/E9N/0FEQ3IWY2b4VW2DnAobiU9OO3oIr5QjI2NaypHJGZmTO8rscMROyX/YMqJM75WLjmZfHz9MlpyD15vrq2p3bDgIph3GQWIBwF55xOyqZHIGg0NqLKQaDdFE6jyebADDQWAiZf35kaaXGA84e5eRVRpJ8l1vrsf15lcAzor3VLu0rlQbACD1thfBL3Ki5GAsVal0+IgcGdWj46Nv6a4NoSzYaIBUeI6ELL+xBKq6/IcpI8rrXlRGVBV/R0vRe9GQR7O5NsyBOvuNaKPuEi85+pSRa1mqHecn+cmQyjxc28H45inID2NQYfLKZzCMfd4ej6Pj8pDSd+fs14bgR+8pYzCt2mA0mqYT2iTwUeUkM6BdTyBffWJsi4ryk/4QsvxG4281Hirqk5n9Ibtpl/2pt0tgYzpD/5aqYdV67/lBa3OloN00TstP/Q4XI7chGvKYfoYWwQaHriI52olaH1wrF5J/696XSN3+HKnbn1saTadLcFZ6r91L80oYSFl+2SGoIL8cPNCL6vrJ0U7cCl0wLSOqsA5ZCXbZn7pqD44czbXH48gMDgpPpuqd+lbel1Ky4Bc5XWrstNzUz3RfkTF6pqxFdWWnpxz5w1OiDRRA3Pz9b3D6f/7fpuUHVaJQo848XNvBzd//Bv/f6P8hdObTyAOMb55SOoOhvg9+9B5WU4umO8hUma+y7u+3vVzlMmK59ocyALvsT321G2O2a4YmtbxwTHtcVYzqjHIbIyMVlGg/40/joGr/klyy8Qe0RbCbv/8NOi4P4dPIA93vUDbgdBZmNWGNxl91jDKmbn8unndtXOhVoT005suxgbLOFpG+qGz8zQJOmsfVsD9VfyKYPCkyg4O6RvSMLSAaeiG2kam0IHPXcwF3N7WvJ5uWTUtZKinQT/5lHd5mH4BlU+N/vbke45vqRv6yEzPy2ZvvYqRpT/HlaG/vXMC0MjeD0sT97M13Mb55yhXG34rU7c/xk901JGBat+VTGy84shmCbiIwbkElRxVJ5HcXS/NFi77R0Ivdzzj/UKr97E/zn3xY26wHdiujXg+QW8uqdRDsME5hfFOe8NPovXLR8euVZWYTv0Jv6EMAwIdnfoS5zefwNvtw96ma0QPJO7TpF+/lNrOuMTTRkKcogyGnO755CjOBV/B3tGD8i9yuzugfzDM4dBWRxJTjE1bwFMjtlt1kLvSeBRw6eLev0zJkX8DeBgItg/SIqwnImC7HOnZLK7V3vrLxp8OnZFNGml7ih+lXmAnoD1HRA4Zagh3ovbK4u5Ba/CQ6Vebz2tfVncNVKwFRWlwK2scdSeTRM7agxO4OlUtQpei4fAOziV/p3vM2++Bt9mF88xSGNv27GYKaRBJ5LD67p3Ngwz/2i7WLh2s7mPjDsm6CyouTTu+lN/Y99b9RNqcPfR2Uz958VzjhSCKvu5rA6TbJJWTacktBpFx5kPfRRxJ5ffa4e8+OfKGlqvYnt2a/M6irlvDlGBs7Uxm7ZF98dg8//dltnefNrWVFe1SS2Ux2ylqI5td8mHv+XMmylbENZjrzs/xXwgAZ5Td7hrBTspv1vTxpZeOi8lbWUlufqY/l2rucPdSyPaUMZeptL5YXV/XZze7mDbl8ZbW47eQzPkiPml/zYe3rbJHtsVvPbT0HQDW5b//6by0NkYqGtJyoX3W5jQaIFIf63Q3Pz7Uyoqo63oM4AbODkaqdfwH2DhEaHQA5Yfm+GirdqbQTC0DJMtb45imdzNQGyg6caIesO2T4jQFEteyPrWsApVLBta/1Bkk1xbdK/yjdrYb3tVXu//l/VSVFrGXWZYR0pfvSJWXbZpZ9GaO2aMiD2acvxCV2qtxhZNUGs80P44b1DN0tAFB7R01mcBAjTTsGO7WXhclrAE4Yf0Ar4ZYq81TL/tTZ1QiKcMyi/2p7sUplNxp/StGdjgzK7XMZWgwzRjmq7nemff9mmZaqOlNO5mhslxGV9H/x2T0AsMza6UoO1Q19qTKWXMpajg2IeaJC1mK0P/Icrrb9qcouIOPk9Tb7kFvLKhdFW0X80ZBHpOwqnxY0XihGTov2OkfxQslas5mxlBXfyhmoLLsRs0VpFR1YqbIblWzfUHTnmxXjm6d278HSEBsLPNo2yis/T+IfLv9FObkpM5x9+qJm9scWB7CSflzXM4ZCNPQCESnqMU5cVRUoPqltQyWvS6UsmsRuUPxIIi+URjakqssubyucffpCt01PjqDdMAZyv5MjpvtaVIVKD0aHSzvIVM2+rBwalZmHDNsn5bKcHFWrZH9oDtTS/ti+C0g2oG4xRPKCllF2lRdPSV75cJSbjL9cygKguz1T9f6XZW+RavuzT18IB6bqbh8r+a1KcW7RI7NsxliNML6v0kV8Ttgf288BkCejCe0GQ0Tymcmussy0J1t+NrObjP9e9rigq3m6of9lOSl17xlbcI3xN+vnaMiDaMiD5diAKNm6xfjL35udyaD2yKVoVa6eMdofYym0mti+BkC7HdxUPpEnQ3IU4jCJGxxXa6CvEEnkxalGt/W5m9tBctPJZNL/XsVKDPvJL0f+0ZBHuV1K5ULlLLmsRch3ALUouhvLCftj+38ge1S3GSK3yu7mPi8VybmxLW4fCzfKX2kUr+K5HjfPY4ZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGIZhGOZQ8H0TjJJY3YvC96UwjH00cBfYY5gY+/uYng3gD6Mg97XV+6xTDMMZQFUnqvwIQH94ytU3nqpocPbrY6NzcOs4mLXXDQ/BYTgDOJShsTI2qhikcq+U9YenhPHRHvyNghsiN6PhlB864fQYyP+/0bCb6RDdYW8cB7caztXUou75zgzjOgdgNCL0AAbjs11LRXtOpPXaoxVP696by6xjItVY9GBmAGhDTvdZzfhMoTXQV3DLw9dLjYHmGGo3BtT/1Oey8Z8JfIf+9ElL5yw7AbdDj5NkGFc5ACsDKj/fVf5sG3L4Mj1XZ2b8nYiKyfgQj1JbaD9bj5lAA3rGFjAc/COGg3u/093ehl+O3cNEqhHLsQHEJ6eFE1CxvCO/RzImRztFqcHJR+IZjb+ZPgwHt3f7/RzmMuvobj8HAIgkvjVxxO7KAozlH6cfIbmf/jidpTOKOYD9DKg/PIXh4HaRAZ3LnClMpGCIOmv/LFuSfT6bxwc9rbiTWAIAfHK+Cf3pk8L4yNxPruCDnlZE2/ciUKcfLWeZxUD/wHVicOx3ALymUWitatCy7sxn8wAaiz5zr+HfAWD35+s6J/DG2W/wZOM8R/8O6M/rge7CErzsCI67A7DDgFI0WkvjT+Wa+8kVdPk86PJ5MJdZxxK8ouyglXrOiLaR3N3tWhu6fB5EQ+eUiCL3z2LMnLA2weW/VesFSFlmM6gd5ATmsyu77y+5IroHtJLh0q6zVdFgVqo/7ASOoQOw04A6seuBUtsnG0CXb1sovRyFXgueAQB0+TxC3juJJVwLnkFmYweAFpVGdp2YU1TqhKmU4lQWo0X35szGwkXvyXV/ueym0k4guWxyK9Qm/eSdgly+UiF7rFx/1HIC5ZY0oyEP3v/s0bF3XodyAHYaULPUv5Yp71xmG/PZPJbgRRty6E9r/85n65HZ2MG14Bl0+Ty77dPaORsLozccQ2ZDa7MTTszuLKbWbVhJP66bQF9hOFjsBIyGXTb4tN5ifE8l47McG8Avx+7p9AuAKFkNB7d1C96aU6ht/d9O/VHBCZTazGEWMNxJfKXkxo1aO7AGFQyoE1DU0+XzgFJ1GZJ9PpvfdVjAErxCmagNTqX2dmcxTkL9K1PKqOu3f04pMWE1o669R8ZfK5ecQ3c7MDj0vwsjZBwnJ+r/bg/iDlLGsl6LVKeM5ZQDq6/EgN5ProjvSxlQMv5L8Iq0Pj76lmOdvZJ+XDeRahSGJ7OxI2rNspzyZ2TjTyUTJxfCSGFIafRO+OSuE97rezMnnNnYEe855cSMWz9lVlOLuj63cgpOOQF5DOazecwEvhMlk/lsXixaG3cs0Tg5Wf6xW39UKWN1t58TMu1XxupuP4do6DSc3AlndGD0upNYEjrlD0/hl2P3dp2Y9roVasNwcLti2eudMKC028RJA7qSflxHi3PtZ+uFnLIjo6+Nzsrpum2lTpjabVZjd2IcvkzP1RmveiCjXqqv5fJPrfXowc13dJOW9Ec2iDQ2ydFO0R6SV4zB0xeObf+sNIi7FbqgRPZFbZDLWL8OfF8qY+05ZPqXSlpzmXXHnYCTDqy+FgaUFGU1taib0KrU37p8HpHuknJTeWc2FhYpuiy/00f2D+OEzQz+ksl2UCfbJEfzdDqW+l1+yU7AqXGIJL7FRKpR1PP70yd1OkXlReMpX3ICTp7+tUN/Iom840GcVsY6ryv9yFiVschpz2fz++5GO8oOrMEuA9rl0zr/VugCIom8MKC3QhcwOHQVg0NQ4rCU3PnDwW2xDkCKQ1tTW4JaFNobjmE2FlZOfuFAA30FYLvICZNhJwWyivblbbiqQP3st9hhpclb+3Mjsu5EEt+aXluxBC/ms98Ig5rZ2MEvACVPLB9Wf+jqimjIg0gi73jpRMtm3LcWqcI6TJ3dBtQYUZIyqXjhlbyA9yi1VTIaVvXCLhoHOQIq1/irfPnYfhGN0ydmjQY9PjmNSCKvy4DJGBn7n0pX9DtOt8Wt+mO0QcYNGyR/qc0c/vCUsFFO7OTbc2BaCejJxnkhTxtywjGTI5AzHHkjymHlr6gENJFq1J3GlIUYaXoJAPh14CxmAq+Quv05Urc/VyralDuMZDfKPxN4paz88gQwS39vhS5gCV6hJGaRtMoHeZZjA0UvFZFLUrTGYrXJwe/wuZHD6o8x+41PTruiDBoffausMqhT7ah0HabSEm59pQNg1okr6cd145unMNL0Eg/XdqAyK+nHdR8/TOoWId0ifyknvJJ+XBdJ5DHS9BLTb3eVNFqqkrr9uWlpSIXMZDW1iPjkNPzhKREUyIa9Z2wBydFOncHZKy92KBH9l6M/y7EBzMbCuoV5FWSX21DuWiSNRTk7y46LA6ur5kQZaXqJ6831aI/HkRkcBAD0p084nsIfNfkpkptINQq5SP7hH/uxvLiKh2s7GN88VbSnWNVxaA30FWYCr4rep3aocGnaYbalRkMe8bUqRtRMf0qVu6yu6XZjGcsfnnL8VLCciclnYpbgRXK0c/furtJtOGz/V/2JYP6OFtNJEEn0ueIefTfIv5J+XPdx2qKMsrgKABj+sR/XF1fxaeSB4wa0XANLkAP2d7RgPJ1TRzcsTiGXiipl46nKGFjpDwURVo5scOgq4pPTu87MmWdKkPHsbj8vLUg36owooO3qi4++pdtZRpmbKldCyJtpSO5yjL/mwA73f9YkA5ChCDo52unoHuijLL9RdjKgTe9fEuUJ1R2AHP3LDiD4RU7JO39k2pDTrQHMPn2BH6b/AgAIfvSea578JesR9b18FYfZg2xkw1orR7BfRmYmlypO2NyBWeuUmQOrpA2OPRO4JdiBwWAHgGnlLpQ6ivL3p08Aim33LBcqv6mGXG574+w3YjfcErzoGVtANORB75WLGBy6iq17X2J5cVVa1zjhqjFYXlzFTECf9dBaxuDQVd28WI51iOi02vftlGP85axLfhaGKjo0gb4CUvmSJUXSKdr+bJcDq6/WoJhFz2Y4uY/4qMq/kn5c91+fzdb1p0/g4doOMoODYjeTWV1d5fKPWTnL6aP7RuT6M23XI93YfPBcGP32eBxuxUr2waGrRYfz5FLYcmygauNlZfz94SnxWk0t7u3ke9srouYHN68V5L9DL6f0vZQDI/lHml6KjQbyjsVKqMkaAC1CWnlllaNnt8vvRlR3UkY+fpgUB3qGg9u6zIA+M/GHZdyUszEXYrUjrtSJ5mrv3Cr1DGnjdlstgDiBkaaXiCSKn0Vd60e7lnJgZm0Y/rEfE//8DMAp/PfLvYX/+my2SM8OKnvVHMBdzwXc3QSa/+TD2mY9sLv5wesBcmtZ5Y2m2+V3M0Obft33k03LystM+mBcTH24toPhH/uBtWV89ua7rh2TzOAgrjfXY3xTv521ZPDkwE4zebvqvX9+psvi2+Nx4PKQtYNw4HbZUg5spOmlrg3fG/snjF8ewkjTS4xvnrLFgVXNAcwmfoXe0IdY+zrrSoV3u/xuhvrezCF0X/Jh7vlzJe9yN4vurMqIbg0gKDszq0c72Ub5jAIZTzlrufn736Bj1/iPb54qMv5Wi8S1xuiESpWh7XBgDdVSfDNya1l4m31KK7jb5T9sGq9q3ze/phl86ve1r7PovnQJc8+fK9/XmhGqFxNZ9UORxrEotQ5GUaiTRl++ZZX28tN2VJKbzo2M7xp/un/Hytg75Zj3c2DXm+uFAzPjsA6szu7Ju/jsHnpDH6L5NR/Wvs7qjGZuLats9ON2+a3aZOawVC1htQb6CtT/cn8DKHK8qo+F3PfNr/nwq60/isms+jkMs7HYj9xaVkSgKhzSk9eR6CyPSluIAWBl4qZwROTAjPKTA5MdVKkg9aDtq7NbWchwGieqbERV3DfvZvnLNf6qO7P9dmHI7fmHy39R6gyGmexGA0r97wYdojnx05/dFpmXmUOmDE0+Ye7Y9dCSQZV15cmVvcxLNSewXyBKffz5D/5UFdnr7RK44/IN5NaymHv+HLm1rHjJyq+q8Xez/KUmrzGKlpGvJFBpHMwufqM+l8el98pFpWRPjnZi8dk9dF+6JP41M/5uhIw/bT1cST+uo3GgUhyVMJKjnY5t0yXjv/jsHnJrWcwmfgUAeONpPd54Wo/3/vSDsgINp8hvZi3leu9PP0D3pUu2y27LGoBxGxPVo8jI0F55VY2n2+U3o+PyDdOSCaFi9Gx2S6bxSWHyGKkke0uwA/TgR4qazfrdyiGrHP2bySyPC90X5NSYPLh5rRBJ5EXU3Bv6EN5mn5gDblk/kuXtuHxDJzdlAtTfds1dWxeBSQFmn74Q28RUv3TsKMlPykH3tFBkRtFba6CvoKoBMm4rpMUwK7TPqnGyeW/3xVRZ5Ss36JIxgFC5XBJJ5EtesW2Wfam0i4wcGEG74Izl52o4MFscQHxyWqTks09fCONDk1h1hXe7/Ebko/lWUbR2pa+6WynNTljL1xDs5yCccAKldmK4IfKXy1myMy63rt8S7Kh5FkCGv2dsARi7Yar3FPh4m306I+q0E6C+BoDklWLnuyeb5uhk+QHYchllxQ5Auze8r4DEAuTIczW1qOxFb0dJfiuFMpZJKDPQOwm1nYDxGQ2q1m7JSFqVsWp9OVo5UXOpUo5ZVqy6rhsfbWqmO+SEZWfslBMwyl9KT2T57c5kGuyaqK2BvgJF0aocqjgu8heXRva+To4CPWMoWGUKkcSUEv3fM4aCfImYmVJrD41HQbUng5kdvjHqjyr3/suPNtXkRMGYHR6WvdtBF2puWMu5GdOsfao857tc+amkK3/veAlIbkRyVCujuLF04nb55Yltdkw/ksij98rivkf4nXIC/jAK+z0uUXYCqjgv2cDOPn0hyomq6o8xwNnvwTbltoP0am9LKKr6zAy5r/euZ7d2PMabS53mMPLbHfzYOjCVXEqkSlp5VOS3ynL2M2Ju6H+Vx4lkU/mAmpnjqkQv9ivNVaMvDnMYSiX9d7v8DMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMANj8SkmEYd2N87KDVo0RVf+SlW+V3vQPY7/mgRDTkwfufPeJBYBhFDGc0dFr33lxmHROpRkRDHvReuah7kHwbcliCV6nnSbtZftc7gFIDQE+y94enXDEAHEVw/x9H4z+XWRfvPUptof1sPT4534T+9EkMB7d1v9Pdfk7Mb6fHwe3yO6n7dTwAR8+JudWAHqUgwk08uPlOYS6zjvlsHh/0tOJOYgkA8OvA903nLgDxWQCIJL51dAzcLr+TGUwdD8DRcWJuNqBHKYpzU+S/kn5cd+NHf1Xo8nnE+xOpRswEvkN/+iTakMO14BkxX+8nV8S8vZ9cQZfPg+72c47MYbfLr4Lu19sRad5PrgAAunwezGXWsQSvMP5tyAmD391+TvxLgzGXWUc0dLrstYNqQQNA8j1KbQGA5QBQu7vbzykhv6xE9LqTWMJ8No+ZwHfwh6fwy7F7GA5ui9etUBuGg9uOy34U+t+NUGb4ZOO8zvDIXAueEXObDOadxBLmMuvIbOxgPpvXGS6W3126X3/cB+CoODG3GtCjFES4MQOIhk6Dssb5bB5L8KINOdHv89m80KUun0d8/Si1hdlYGJmNnaI5z/K7R/cb7Co5zGW2DQPg3R2AemQ2dnAteMZ0AHrDMWQ2tgA0OhxFAF2+bcmJNe7rxK4FzyCzsQMgD2DdkTZQGkxyyUokp8FAcRrc3b6XBkdD5xBJaH+L+7+2BsCsT2olAwUNVEIhg0PQ3J3P5nf7GliCF8nRTvG18XdqiZvlV0H3G5waAKpJO61AbndiR8GBuT2IOKzBp8U9mdmnL2rmiFfSj+sm0Fdowxa6fNpcbT9bXzRP/eEptEHr89lYWLeORJ9zon7udvlV0P2KS0ATqUbR4TQAcsfGR9+C/JnZWLjo7zi9EDmXWRdp2H5OjAZgCV7cCl0QX3Mafzz7v9wxenDzHTHZoyEPhoPbiCTyaAl2oCXYgZ6xBfSMLSCSyKMNuZqVs1bSj+uo/2TjKY8BfU1zNxryoCXYAQAiknYKt8t/WN2Pj75li+7XOzEAFP0bv3ZKgdzuxNxsQI9KELGfg57LrCOS+BbRkAd3El8puTjf5fOIbJF0ojccK+rzwaGrAIDV1CJmn75Qpt/dJn85uj8bC1dV9+urPQCDY7+zFBzQtiVGQx7XRRHLsQGhSE46saNgQN3c//shL84DwJ3EVwDUWZxvDfQVhoPbQj5jJrgEL5bgFYaUWE0tiozFaQfrZvmdzmDq7BqA7vbzJTuT9pzTZKUBoE5QIVKTJ+Oj1JZwYjQA8dG3RMcbnZgK5xhoIpAS0QRIjnaW5YidbIPb+9+sPfIe9YlUI5KjnegZW1Bujzo5meHgtq7faY2iJdiB1dSipj9PXwAAIom8Ugc43S7/frpvNm8pg6nkSp06OwegVCT2aeQBxjdPmXpAVQaAFrPlMonRiRmNkCrGx80GtFT/jzS9xPCP/Qh+kVO6//czTPKYkAOQx0tu+7XgGXEQiJxHtdtIYzCR2ltMpL4/c+N1JYO2oyD/QWyP7ATsakudXUq+Xxqeuv05Hq5pken45illr08wRhH6dN5TlOWwA6tu/6fe1v6d+MOysgGEVXv2dnhoJaAnG+dFJtyGnEj5rwXP4BejNxCfnNbKprulLXm3Sq3aSeMw0vQS15vr4e9owfLiqibP7tf96RPKO103ye9kBtNgh+BG4y8rbnK0Uxicm7//DT57811diiz/HVUmtGw4ZwKv4O9oEVFEJKFexEnb4YBGsRXUaEDP3Hgd8cnp3ahhQWkDKvf/8uIq/B0tuN5cj+vNr5Q2PkYOskWaiCTyGBxyzhDJ8xUA4pPT+GptB9eb6/G9sX8CBgeV7W+3yi/f1SXr/lezG3in7s/w70b6ydFOEYDaNQcqPgcgG3/j/trkaCfu/fMzXG9+Lt6TozjZ8NN+Xdkx1NoD04LK3wPoGVtA6m0vlhdXtQji9ue7nz5R9HuqXW1tZkBTtz/HD3flVzX7KtX/7fE4MobJq2r/y075IHvUe69cRBQvijLOWoyXlfF0C26XfyX9uO7jdHEGQ0EoAHz/2Z8xE9CCILtosLshpNQAdo3/3o4UbQKfgDzZrX631sg7kXrGFjDS9FJ8358+gcVnk8IAGTMfp2Q+SgbU2P8y/ekTWJQysn6o1f+lJjUCfQVgu2iHh3F9BgBagh0Y3DVgq6lFYfydvMk1kshjpEmev3rdUT0bc5P8TmQwtjkAmoTkdcmAUt3/enN9Sc8lL2o4MVEjib4CEvr/f+IPyzoHZpb1qAIZUOrDIgdWonTntAE16/+RppeidgsAn735rtAhlbd9WqFd06FfnKetifHRtyzHoDXQVzBrrz8M2zPlnrEFJEchDNAP03/BTAB4uKZ3xrKRqoYcx1H+w2Qwhd+OFypdw6voHEBytBP+8JTYy69N5Lww+GQ8xzdPFRl/Ovkov5z0yMZJRrI/XNvBSNNLdFweUta4UL8bHejEH5YN2ddeW1UzosuxAZHByOkvRf3jm6dEMOGmsoS8R30i1Yj/1PQfxM9nY2EswSu26BrHx2qcaEHQ9mxld16S4Ql+9J6rSihulr9UBkO6T3N48dmkbedD6qql+N5mn/i++TUfPv/BnxD8IoeRppdiHUDVk5tUOiEeru2Y7kCRHWHr8GeOtiX07oeFta+zyK1lhdGUDSbJbx5NTim1La770iWsfZ0t+hm1TcX+3688Jzs1f0eLZqC+yB0oq5QNf8/Ygu1jpu1c8gjDY8wkKQOTy3Wq7ad3q/xyGde4VfvTyAMhu6xHFFQ7ug3UqjGLz+6hN/ShcAAAMPf8OWTHkFvLKrkgKcs+2bQsOp6MqMrPMzaT3w0OzEz+3FoWxkBi7vlzZYKH/aIwo/EhaD1mv3KWMdKXM7xqtZ+MqFY7f1lUAqUSisrnAdwqv7wmR1uBzZwALQQ7vg20UrSBUKeGmN/MFjou3xDGEwCGNv0AsrjruQBsZnXRhRsY2vQjt6kZUoqgjQ6sdfixK9qy9nUW3ZcuYe7585rvFjMz9vIayuKze7qfdVy+UWT4y8EY5ZuVOWpRdlh8dg8//dlt3N3NxMgZe5uBn/zLuumZGJXKJm6Vn7ITWhOSgwjK7O2k6g4gt6aVJbovXdINBLB3qEEVw99x+Qbk6NkIyZ1by+LBzWsF1bIAMwdmlD+3llV24hqjfwB4Nnuv7nLvDVPjW4sFvHIPOlr1uRmZwUFRnnMiyt8PMp5mc1nOyFTFrfKLzRBSG2QHdtejyf6z/FdCNyvVkYZqTRiKgMwaCejXCJw2OiRr96VLQnFIWczqzqpFD3KfW5VPjE5ARQdmriv6iSuvDVTbCVjtwCkHb7MP2J2oVHowM+o9Yyg4EeWXynCMc9fswGbvlYsw7ppTaR6UCuAoS1D1PIxxLj+bvbcrp/bzu80X4PUA/3D5LxU/O6LB7gbQTo6esQVdiky1W9kJRBJq1OCstkPq1yj2nJZKyi8bKX94Sqf8VvLLNVC3TF6jI6axclJ/9tuNM755CuObpY27qlsQrfqXxmH26V+UDBqs2mHUIdX3/9NcNspptxOzPQOYffqi6ClHZgZWFcU3ezZBOcZFywKcPUzidvnNJi8FD7JMdBjKeOq8FjdkrqYWdXexmJVqzByUiobeqp3y9cL76Q8ZKtUO35Vqh1vlNuv/UpUJxx2AfKBnJf24zh+GiYEaKKh8gyOdaTCWRyhr0b47h8GhqxgcgmPXVxxF+Sl42G9zQDX2wVs5JOPdSbIDNaJiWaEczAI2M0MpGyqa1/FJT0GVdlu1w61ym/X/4NBV8bPl2EDF7bA9AzAKEp+cLtrSVKsFvHIwyrffdRQ08ckIOV1Ocbv8pY3vno5QQFHLiHr26QskRzuLNitEEnnTNSC3GX+z6LNUdvX+Z4/qWhN5UeZtCXbs6t50zZ5jvN94DZpcdx5J5NF7ZVHIfFT6H0DF/V+THRSqpsWl5DOT7aCfZ/krb4vTzylwUzmn2vqjsg4d9mSsqjK7rf8ZhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYhmEYU/j+aAnjXdv0KELj51R+vJ+b5WcYhh2AI4YzGjqte28us46JVKPuObVEG3JYglcZQ+p2+dmBMaw/5bXJbvnrWGk04zmXWRfvPUptof1sPT4534T+9EkMB7d1v9Pdfk4YWBWepOVm+Y+SA2NYf+w2+PLjHwlqSzlP/duvjcd+Aj24+U5hLrOO+WweH/S04k5iCQDw68D3TY0nAPFZAIgkvnVUkdwu/1FwYAwHQNV0YvQge/lZ32ZOrDXQV6DPAtpzv3vGFkq2sf64p4v3kysAgC6fB3OZdSzBK4xnG3LCYHa3nxP/ftDTivvJFcxl1hENnT7080iPs/wETV6S7VFqCwAsJy+1ubv9nOOyM85zFPRHdmL0upNYwnw2j5nAd/CHp/DLsXsYDm6L161QG4aD20L+wxj/qjiA1kBfQX6ZvadCp1N98MnGeV3kIHMteEYY1/vJFXT5PLiTWMJcZh2ZjR3MZ/O6yIPlP34OjDk6AZxTeiQ7sYlUY8VOrFzjb6sDaA30FR7cfKcQDZ0GvchDRUOeolrW64FuRx0BeV1Ku+azeSzBizbkhPLMZ/NiMLp8HvH1o9QWZmNhZDZ2iowuy388HBhztAI4iqBraZOMTuzJxnksxwYO5cRkyjX+ANBQ7TrcTKAB/QlgOPNHDAflOlybVuNCX8GpOhx53S6fR9TVZDIbO7gWPIP5bB6ZjR0AwBK8oiZ3K3QBdxJfOTYJ3Cy/XPOcy2wbHJh314HVizaYObDecAyZjS0AjWwRj2EGYKf+0JxYjg3AH0ZNbNKeEwO6fFpppzccA+Dd14ldC57ZndN5AOtiDqymFg8kgy0ZgBvrcCvpx3UTqUZhGDMbO2g/u9cdS/BiNhaG/JnZWFj3NyKJvGO7CdwuPzkwin72c2CkU9QucmDM8aVa+pMc7ayJTao0i78VulCUxR8k+q/YAbi9jruSfly3tOtt28/WC0MpKxJ9LRtP8rLRkMfxNNit8h8FB8bAlfpDu2lIf+Q5cZD6udNOLJLI6+aEPzx1YLnrKx2Eo1LH7fJ5hKykFFo6pjc8y7EBtAQ7tJ9fuajMhHCj/IdxYMuxAWUcMANX6Y8/PIXl2ACSo53wh6d0+kNzwg1OjOSXP2d2XqAmGYDbF1KHg1r90Mx53QpdwBK8wpDKxCenaxopHEX5D+PA5MmqkgNm1NcfqvO3BDuwHBtQQn8OEwSR/lN7kqOdh57LFa8BHDaFiY++pRssJ9NIOYOhksJK+nFdJJFHcrSzyADFJ6cRSeQdN55ul/8oOTDGnfojG1I3BUGyzPIp55o6ADvquLLRcsqIlpKDvO1qahGrqUVljOdRkN/tDow5evpT66BiPycWH33L0okBe3X/w8rcYIsBCvQVgO2iFIa8mDGFiYY8wjBR+uK0In2cLh4Y2cuSvIPBDkQSU8pNBKP8bprEtAFgPwcGALNPX7DxZ2zRH1UOpE6grwA0osu3rXNirYG+glau6hAB3OzTFxgcuqprUyXYMonIixGPUluWxl+GGvT+Z4+Umcx0cG1w6Cr84Smk3vZieXEVwY/eAwB8GnmA8c1TRdG3iukxAEv5VTegbpefUUN/ZgKvhO7IC6dmpZ9a7wAys6F0P5GVcyKZ7ZK1wS7B6UCSMYWRa1nGrYhOR/5WkIeVSd3+HP6OFlxvrgfwUjgBFRVfdmCW8gecO4B3lOVn1NAh7UDXlM7wq1LrL5XFy1flzARemdqhh2s7tgVBtpSAzFIYKvX0XrmIlqA+hQGgZBpPxseK5cVVAMD15nqMb6o7AcwcGMvPHCfI6PenT+xbZrajlGInsqP6NPJAfH3z97/BZ2++a2vwactJYONCJPHV7Aa+/+zP8IenRC0uksgrW8OlyFNWiuAXOTxc2xGfaY/Hi9JMVR1YNOQpKb+q0b9b5WfUmsvyvzSnjS9/eAo9Ywvi5fzV6Hvyxienxdfjm6fQcXnI9vJzg13CyykMAIw0vdxN17VUhlL4mcAr9KdPKGl85H3BlKnoooqOFt33ydFOzD71FFRxaEYHFknkS8rfqlgZxe3yM+qUUyIJzQ5FEnmMzD4DcMo0C1BNf4r1/xRGml5iJvAK7fG47RlAg53Ctwb6CsnRTt2puvjkNL5a28H15np8b+yfgMFBVyjR4NDVot0+y4ureLg7AJSm9QJAwvm1jHIcmFF+rSSnhgNzu/yMek5AztCNgaeK5Wf5NK+Z/meqYDvr7W6AbPw/jTzAV7Mblr9T+O14QaUyitzplH4tPruHu54LGNr0Y2jTj7ueC0XpmaoOrJT8gLZFTtXTtG6Xn1EDuRKx+GwSI00vXROAGuWvBlV9ItiF3rMY3zyF8c1TeLi2o/Ngbn+Ih7E8oaoDs8K4JY7lZ44iRuNZTWNqp/6TfldbftvSIDLoxixAzgauN9eLVfmWYIdyJzqNTmnx2T30hj40/WxuLatcOsnyM4xen7zNPlPdccMD4c1kt1t+WxeBWwN9hZ6xBURDe6fV/OEp0zTmMFeXVhvjA5bNDI5xUFRqA8vPMHv6YwwgcmtZeJt9uzqk6ZfK+j+b+FXV5W+wuxHeZh/+z2dAJDG1u3pdD6o0UfRvtsChoifuuHyjZOTJ8rP8jHuMv5vlN7OzdrTJVgegeSNt8nqbffi313y4+3VW571+8i/rePqPVwFMI5JQdxuffBiDSlX0vpNHxll+d8jPqI+b9Mdo7O0qA1VlRWTx2T00v+ZzbfRpPDzipm2GLD9z3KN/yh5za1nxIv2h792WvVRL/xuq1flmKQuhYv1fRr6KwCzSbAl2IBp6oWwGw/Izxxk5ezTaGvqZllWqqT9G+ynLKDsvOw5C2uYA5Eu85M53W/QvH8aQ7wgxRqZaO9VSIpafOe7R/1HQf/kKazq9bGZf7XBitpaAjIdyyNtGQx4sxwZ0rwc3rxVUPAsgb2FtCXYgOdppeWbB6tIylv/4ys+w/rhJflsdgNXunkgiLy5fUp1SclI7WH6Wn2H9OQry234Q7KColL67vQ0sP3OcKaU/pR6y4gb9d4P8DMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMMwDMNo8IMEGGUwPvDC6iEY/AAM7n+GHQBzhAxPNHRa995cZh0TqUbQQ77p4dgA0IYcluBlQ8T9z7ADYI6C8ZnLrIv3HqW20H62Hp+cb0J/+iSGg9u63+luPycMFBsh7n/m8NRzFzBOQsZnPptHd/s5PEptAYCl8QGA+8kVdLefQzR0+tDPEWa4/5kqOIDWQF9Bfpm9x0rDkA7cT64AALp8Hsxl1rEEL34d+D760yfRhhwACONE/37Q04r7yRXMZdbZCHH/MxXQYHcqKTOXWccE+grRkAe9Vy7q6oivB7oLXEc8vtAC45MNoMu3LUoPQKP4zLXgGWGc7idX0OXz4E5iCdeCZ5DZ2AGQB7Cu+x2G+58pH1uML9cRmUoCBipBPNk4LxYY25BD+9l6ZDZ2hCGi8gQAzMbC6A3HAIAXJLn/GSdLQFxHZA7DXGZdlCAAiJIDQcZnPpsXOrUEL2ZjYQDArdAF7kTuf8YpB8B1RKaSEsREqnG3lKAZm/aze+pIhkb+DBkeIpLIc/TJ/c845QD26ojndaUfGas64lxmHZmNHcxn87rSEXO8jNASvAAgyg3GSJS+lo3PampxN/P0cCdy/zMVUJHn5joiUymtgb6CXCJ8lNoCGSUz4yOzmlpEz9gC6w33P+NEBkCG/zB1xPjoW+Jr5ngbn/ls3jR7vBW6gCV4RZAgE5+cZuPD/c9USEXbQFfSj+sm0Fdowxa6fHt1REoll+DFcmwA/vAU2rAlogl/eEr3dzj6P74liAn0FYBGsRVR1oVIoq+QHO1ES3CgyPhEEnnWGe5/xukM4DB1xGjIg5ZgBwCIu0aY42uESgUCpCerqUWsphbZ+HD/MzZi2zmAw9QRuYbIlNIpyh4BYDm2F4X6w1OsM1Xue7udC3NEHYBcR+zyeXR1fhlaGGZFYQ5igMjw+8NT4msOHGrT/zOBVwCA4Efv6fq/XNhRq0/FV0FY1REBrdQTSeQ5emMOHX3K60VGI9Qa6CuwLlW3/x+u7aBpd9vnQUmOdqJnDDxGR9kBkBMgxSHjP9L0Ej9Mv8JMANi69yXO3Hide5vZ1/CYRZmp25/j4doOxjdPCYewd089CpxF2jcG8v3//ekTGGl6KX6+ekBHwFnaMXEANAE/TmtKpKWO9WiPx9FxeQjJ9/83nJFSen+YowJGb3isygufRh4AAMY3T2Em8Eo4AjnKJEfAOmU/45uncEPM26kD2wTuwWPiAGgiaxFDfVEkkBzd21HAToApBUWa2u2xmrGfCbxCezwOvPmupFOa8Z99+oI7zebof6TppXC09/75Ga43P8dy7D18GnmA8c1TbNyPCPV2KpDxvczgIFJv80EvpjyjT4a/JdiBlmCHWISkf2XY+NeGkaaXuN6smYnU7c+5Q9gBHIzlxVURVcg1xOXYAF8Ax4hSQc/YQpGOBD96D8uxAfSnTyD40XvIDA4KYyQbf96XXj3k/jb7nmEHUFYUoe0IWDjwQhJzfJwAOQI5G6Bo3x+ewsO1HZ3xjyTybPxt5tx//m/wNvtw16Nd9Ty06cfQph8AdP3PsAMomsClooiesYWiHR6cBTD7ZQO051+uSVPUv5/eMQdDLqfl1rLwNvvE90ObfoxvnsLQph/eZh/40a7sAEy567mAoU0/+tMndBEDbSeTHwvJMFYsPrsHcgTLsQFdROpt9umME2OP4yWnajT+ZnD/Hw0a7FYiQIsKvM0+/NtrPtz9Oqsp1WYWd3+eBKAt+LUEO7gcxJRlZK78PIncWlb3s9xalqP/KjiBjss3CsZ+NoP7nzOAktFb82u+IiWSlYmNP2NGa6CvsPjsHnpDHwqdYWNTe6jf9cEdc9Sos3PiloosWgN9BW+zD0//sUd3oIQVi9lPj0hHSIc4Cq1u/1td3VJqbBh30mCX0kRDHgwOXdUpjlFBcmtZNv5MST3S7p/fu4KY1ozI+MhRqXbXFN8HZHf/m2XpZnNcuxqa+//YOwAA6L1yUfe9fHTcTHk0J8H3uDB6yPjT18nRvft+zHQokpjiTqtR/xsZHLrK/e9ybFsD2O9EZiSRL9rfzQ+VZowYdcRMhxjuf8YebHsgjNXPStUPjZ9huARRSkesfs76w/3PMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAzDMAbqavUftQb6CvL3K+nHdcb35J/x0DAMw7jcAbQG+grR0Gnde3OZdUykGhENedB75SJ6xhbEz9qQwxK87AQYhmHc7ADI+M9l1sV7j1JbaD9bj0/ON6E/fRLDwW3d73S3nxMOgp0AwzBM9aiv5h8n4z+fzaO7/RwepbYAwNL4A8D95Aq6288hGjoNqxIRwzAMo6gDIMN9P7kCAOjyeTCXWccSvPh14PvoT59EG3IAIJwD/ftBTyvuJ1cwl1lnJ8AwDOM2B0ALvE82zov3KPonrgXPCOdwP7mCLp8HdxJLmMusI7Oxg/lsXpSO2AkwDMPYT1Vq7PLCL5WAnmycFwu8bcih/Ww9Mhs7uBY8g1+M3rD8W/HJaUQSeV4PYBiGsZmGav1hMvxdPg8AiJIPQcZ/Ppu3/Bv+8BSPEMMwTJWoWgloItWIzMaOMPbtZ/f+qyV4MRsLQ/4MGXwzo8/RP8MwjEscABntJXgBQJR7jJmAMStYjg1gOTYgvo+GPDxCDMMwbnMAMl0+j1j0JafQG44BAGZjYdPfWU0tcu2fYRimilTNuLYG+grDwW2xDkC7gMgBREMeRBJ5tCGH+OhbutPAchbBQ8QwDOMyB0BOAACGg9t4lNoSxh+ArtTjD0+xsWcYhlHNAdi5B38m8AoA0J8+IRwAL/oyDMMo6ABaA30FOVI34g9PYfHZPd17vaEPkVvL6oy9bPwJet/s75ez/ZOdBMMwTGVUfA6gN/Sh5c/60ycw0vRy97v6omyAnICRUk5nz0mgwE6AYRimig5gNbWIlmDHof+D8c1Tu/9a/32i3P9H/h2GYRjGZgcg1/5LGdzcWhbeZl/R+w/XdjDS9BLXm+vRnz6B5GgnesYWiko3PWOQ1hgWkBzt5FFhGIapAXWlHABt1bSCjHq5lFOyKXfRmcs/DMMwVXYAVpBjICchZwG5tazuFC8f6GIYhnGRA9gvGieDXk7EzsafYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRiGYRimHP5/Bud/84Ii0A0AAAAASUVORK5CYII=' }; /* mannequin sheet: built by art/mannequin/build-game-sheet.py */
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
      var sTop = HOR + 16, sb = 6;
      for (var j = 0; j < sb; j++) {
        var ya = Math.round(sTop + j * (H - sTop) / sb), yb = Math.round(sTop + (j + 1) * (H - sTop) / sb);
        P(0, ya, W, yb - ya + 1, mixC(back, front, j / (sb - 1)), null, 'sand');
        if (j < sb - 1) { var nc2 = mixC(back, front, (j + 1) / (sb - 1)); for (var x2 = j % 2; x2 < W; x2 += 2) P(x2, yb - 1, 1, 1, nc2, null, 'sand'); }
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
    var shkBig = arena.shakeBig && performance.now() - arena.shakeBig < 300, shk = shkBig ? (Math.floor(performance.now() / 28) % 2 ? 3 : -3) : arena.shake && performance.now() - arena.shake < 160 ? (Math.floor(performance.now() / 30) % 2 ? 2 : -2) : 0;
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
    arena.sides.forEach(function (sd) { sd.forEach(function (pl) { drawShadow(pl.x, pl.d, 9); }); });
    if (arena.ball) drawShadow(arena.ball.x, clamp(arena.ball.d, 0, 1.1), 4);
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

