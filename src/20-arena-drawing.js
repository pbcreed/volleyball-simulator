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

