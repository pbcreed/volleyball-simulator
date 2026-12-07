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

