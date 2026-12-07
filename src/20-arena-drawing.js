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
    slowCall: 0.12,                                  // replay speed as a close ball lands (her touches and the turning point play at full speed since Dec 7)
    speedRun: 170,                                   // a player running faster than this (world px/s) trails speed lines
    // after a key rally (Eli, 2026-12-07: less dead time, and a hard swing's ball bounces)
    tailLast: 0.5, tailReplay: 0.8, holdLast: 1200,  // seconds the last step and the replay run on after the ball lands; ms the result line holds
    bounceUp: 0.42, bounceFwd: 0.55, bounceLoss: 0.4, bounceMax: 4.2, bounceN: 2   // a hard swing's bounce: share of the landing speed kept up and forward, kept per bounce, top speed up (m/s), bounces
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

