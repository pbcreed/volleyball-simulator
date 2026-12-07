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
    net: 520, netPx: 2, netReach: 0.22,    // net ripple: how long, how far the mesh moves, how far along the net it spreads
    // the key rally replay (K7, Eli 2026-12-07; times in seconds of replay time)
    camZoom: 0.30, camLead: 0.4, camEase: 220,      // action camera: how far in, how far it leans toward the next touch, how slowly it follows (ms)
    slowHer: 0.5, slowTurn: 0.4, slowCall: 0.12,     // replay speed on her touches, on the turning point, and as a close ball lands
    speedRun: 170                                    // a player running faster than this (world px/s) trails speed lines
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
      zoom += (arena.camZ = FX.camZoom * clamp((R7.t - R7.t0) / R7.lead, 0, 1)); focusBall = R7.cam;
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

