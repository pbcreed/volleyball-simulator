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
    MQ_WORN = {};   // nobody is dressed yet: each slot is dressed when the match view first draws it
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
  /* What each player wears (Eli, 2026-12-09). The sheet is eight layers in the atlas layout, 4 across and 2 down
     (art/mannequin/build-game-sheet.py): the body, two bottoms, two tops, three hair styles. A player's own look picks one of
     each and the colors, so the Wardrobe and the match show the same player. Nothing here draws a body. */
  var MQ_LAYER = { body: 0, 'bottom:short': 1, 'bottom:pro': 2, 'top:tank': 3, 'top:pro': 4, 'hair:ponytail': 5, 'hair:short': 6, 'hair:long': 7 };
  // a look's hair (LOOKS.hair, 22 classic styles) as one of the three the sheet has: tied up unless listed here
  var MQ_HAIRSTYLE = { short: 'short', buzz: 'short', bob: 'short', pixie: 'short', fade: 'short', bald: 'short', mohawk: 'short', spiky: 'short', cornrows: 'short', afro: 'short', long: 'long', wavy: 'long', curly: 'long', mullet: 'long', locs: 'long' };
  var MQ_PROTOP = { 'sports bra': 1, 'crop top': 1 }, MQ_PROBOTTOM = { brief: 1, 'short': 1, compression: 1 };
  // Palette ramps (docs/art-style.md; tests/art-palette.js keeps every color on the palette).
  var MQ_SKIN = { 1: ['#ead4aa', '#e8b796', '#c28569'], 2: ['#e8b796', '#e4a672', '#c28569'], 3: ['#e4a672', '#c28569', '#b86f50'], 4: ['#c28569', '#b86f50', '#733e39'], 5: ['#b86f50', '#733e39', '#3e2731'], 6: ['#733e39', '#3e2731', '#262b44'] };   // light, mid, dark
  var MQ_HAIR = {   // four shades, light to dark
    dark: ['#3e2731', '#262b44', '#181425', '#181425'], black: ['#3a4466', '#262b44', '#181425', '#181425'], brown: ['#b86f50', '#733e39', '#3e2731', '#181425'], blonde: ['#fee761', '#feae34', '#b86f50', '#733e39'],
    red: ['#f77622', '#be4a2f', '#733e39', '#3e2731'], gray: ['#c0cbdc', '#8b9bb4', '#5a6988', '#3a4466'], platinum: ['#ffffff', '#ead4aa', '#c0cbdc', '#8b9bb4'], auburn: ['#d77643', '#be4a2f', '#733e39', '#3e2731'],
    pink: ['#f6757a', '#b55088', '#68386c', '#3e2731'], blue: ['#2ce8f5', '#0099db', '#124e89', '#262b44'], green: ['#63c74d', '#3e8948', '#265c42', '#193c3e'], purple: ['#b55088', '#68386c', '#3a4466', '#262b44'], teal: ['#2ce8f5', '#3e8948', '#265c42', '#193c3e']
  };
  var MQ_CLOTH = {   // light, mid, dark; a top uses all three, a bottom the mid and dark
    red: ['#f6757a', '#e43b44', '#a22633'], orange: ['#feae34', '#f77622', '#be4a2f'], gold: ['#fee761', '#feae34', '#d77643'], yellow: ['#ffffff', '#fee761', '#feae34'], green: ['#63c74d', '#3e8948', '#265c42'],
    teal: ['#ffffff', '#2ce8f5', '#0099db'], blue: ['#0099db', '#124e89', '#262b44'], navy: ['#8b9bb4', '#5a6988', '#3a4466'], purple: ['#f6757a', '#b55088', '#68386c'], pink: ['#ffffff', '#f6757a', '#b55088'],
    white: ['#ffffff', '#c0cbdc', '#8b9bb4'], gray: ['#c0cbdc', '#8b9bb4', '#5a6988'], black: ['#5a6988', '#3a4466', '#262b44']
  };
  var MQ_NEAR = {}, MQ_SPEC = {}, MQ_WORN = {};
  // the cloth ramp for a color name (LCOL) or any color (a team color): the named color nearest to it
  function mqCloth(c) {
    if (MQ_CLOTH[c]) return MQ_CLOTH[c];
    var k = MQ_NEAR[c];
    if (!k) { var q = rgbOf(c), bd = 1e9; Object.keys(MQ_CLOTH).forEach(function (n) { var r = rgbOf(LPAL[n]), d = (r[0] - q[0]) * (r[0] - q[0]) * 0.3 + (r[1] - q[1]) * (r[1] - q[1]) * 0.59 + (r[2] - q[2]) * (r[2] - q[2]) * 0.11; if (d < bd) { bd = d; k = n; } }); MQ_NEAR[c] = k; }
    return MQ_CLOTH[k];
  }
  // Under 18, nobody is offered or shown the pro top or pro bottom (youth players wear tanks and shorts): a match on screen goes
  // by its own age (a highlight by the age it was played at), every other screen by Lily's age.
  function mqYouth() {
    var A = $('arena'), c = C && C.cm;
    if (!A || A.hidden || !current) return !!(c && c.age < 18);
    if (current.hlView) return !!(typeof HLR !== 'undefined' && HLR && HLR.src && (HLR.src.era === 'youth' || HLR.src.age < 18));
    return !!(current.plan && current.plan.age != null && current.plan.age < 18);
  }
  // a side's color: the team color its first player chose in the Wardrobe (so her partner wears it too), else the side's own
  function teamJ(lead, def) { return lead && lead.team && lead.team !== 'auto' && LPAL[lead.team] ? LPAL[lead.team] : def; }
  // what a look wears on the mannequin: { hair, top, bottom, c: the 15 colors in MQK's order, key }
  function mqLook(look, J) {
    var L = look || BASE_LOOK, young = mqYouth(), sig = [L.hair, L.top, L.slen, L.sk, L.hc, L.topc, L.team, L.shorts, J, young ? 1 : 0].join('|'), sp = MQ_SPEC[sig]; if (sp) return sp;
    var team = L.team && L.team !== 'auto' && LPAL[L.team] ? L.team : J || tok('--leg');
    var tc = mqCloth(L.topc && L.topc !== 'team' && LPAL[L.topc] ? L.topc : team), bc = mqCloth(LPAL[L.shorts] ? L.shorts : 'navy'), sk = MQ_SKIN[L.sk] || MQ_SKIN[2], hc = MQ_HAIR[L.hc] || MQ_HAIR.brown;
    var stripe = function (r) { return r[0] === '#ffffff' || r[1] === '#ffffff' ? '#3a4466' : '#ffffff'; };
    sp = { hair: MQ_HAIRSTYLE[L.hair] || 'ponytail', top: !young && MQ_PROTOP[L.top] ? 'pro' : 'tank', bottom: !young && MQ_PROBOTTOM[L.slen] ? 'pro' : 'short', c: sk.concat(hc, [tc[1]], tc, [stripe(tc), bc[1], bc[2], stripe(bc)]) };
    sp.key = sp.hair + sp.top + sp.bottom + sp.c.join('');
    return (MQ_SPEC[sig] = sp);
  }
  function mqSlotLook(ci) { return { hair: 'ponytail', top: 'tank', bottom: 'short', c: MQC[ci % MQC.length].c, key: 'slot' + (ci % MQC.length) }; }   // no look given and none seen yet: the slot's fixed colors
  // the sheet stacked and recolored for one look (or, with oc, every pixel in that one color: the coaching outline); null until the image has loaded
  function mqSheet(sp, oc) {
    if (!MQS.img) { MQS.img = new Image(); MQS.img.onload = function () { MQS.ok = true; var w = MQS.wait; MQS.wait = []; w.forEach(sprDraw); }; MQS.img.src = MQS.src; }
    if (!MQS.ok) return null;
    var key = oc ? 'o' + oc + sp.hair + sp.top + sp.bottom : sp.key, c = MQS.sheets[key]; if (c) return c;
    if (MQS.n > 48) { MQS.sheets = {}; MQS.n = 0; }   // a long session meets many opponents: start over rather than keep every sheet
    c = document.createElement('canvas'); c.width = 384; c.height = 384;
    var x = c.getContext('2d');
    ['body', 'top:' + sp.top, 'bottom:' + sp.bottom, 'hair:' + sp.hair].forEach(function (L) { var i = MQ_LAYER[L]; x.drawImage(MQS.img, i % 4 * 384, Math.floor(i / 4) * 384, 384, 384, 0, 0, 384, 384); });
    try {
      var d = x.getImageData(0, 0, c.width, c.height), p = d.data, map = {}, to = oc ? null : sp.c, oca = oc ? palRgb.apply(null, rgbOf(oc)) : null;
      if (to) MQK.forEach(function (h, i) { map[rgbOf(h).join(',')] = palRgb.apply(null, rgbOf(to[i])); });
      for (var i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        var m = oca || map[p[i] + ',' + p[i + 1] + ',' + p[i + 2]] || palRgb(p[i], p[i + 1], p[i + 2]); p[i] = m[0]; p[i + 1] = m[1]; p[i + 2] = m[2];   // anything not recolored (the body outline) snaps to the palette
      }
      x.putImageData(d, 0, 0);
    } catch (e) { return null; }
    MQS.n = (MQS.n || 0) + 1;
    return (MQS.sheets[key] = c);
  }
  // draws court slot ci's frame for this pose with its feet at world (X, Y), dressed as look (team color J) says; without a look,
  // as that slot was last dressed on the match view. False when the setting is classic or the sheet isn't ready.
  // MQ_LAST: where each court slot's sprite was last drawn on the match view, so the Key Rallies overlay can keep players on top (krUnderPlayers)
  var MQ_LAST = {};
  function mqDraw(g, X, Y, ci, pose, f, t, outline, isEli, look, J) {
    if (ci == null || !mqOn()) return false;
    var sp = look ? mqLook(look, J) : MQ_WORN[ci] || mqSlotLook(ci), sh = mqSheet(sp), so = outline ? mqSheet(sp, outline) : null; if (!sh) return false;
    var P = MQP[pose] || MQP.idle, cells = P[1].split(' '), k = P[0] ? Math.floor(Math.max(0, t || 0) / P[0]) % cells.length : 0, cr = cells[k].split(','), sx = +cr[0] * 48, sy = +cr[1] * 48;
    var m = g.getTransform(), q = Math.abs(m.a) * MQ_H / 32, ox = m.a * X + m.e, oy = m.d * Y + m.f;
    if (g === cx) { MQ_LAST[ci] = { X: X, Y: Y, ci: ci, pose: pose, f: f, t: t, m: [m.a, m.b, m.c, m.d, m.e, m.f], at: performance.now() }; if (look) MQ_WORN[ci] = sp; }
    g.save(); g.imageSmoothingEnabled = false;
    g.setTransform(q * (f > 0 ? 1 : -1), 0, 0, q * (m.d < 0 ? -1 : 1), ox, oy);
    if (so) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (o) { g.drawImage(so, sx, sy, 48, 48, -25 + o[0], -38 + o[1], 48, 48); });   // coached-player highlight, one sheet pixel wide
    g.drawImage(sh, sx, sy, 48, 48, -25, -38, 48, 48); g.restore();
    if (isEli) { var mk = Y - MQ_H - 4; g.fillStyle = pal(tok('--sand')); g.fillRect(X - 1, Math.round(mk), 3, 1); g.fillRect(X, Math.round(mk) + 1, 1, 1); }
    return true;
  }
  // a player figure: the mannequin for court slot ci when it's on, else the classic sprite (same arguments as sprite())
  function player(ci, g, X, Y, look, J, SOx, pose, f, isEli, t, outline) {
    if (!mqDraw(g, X, Y, ci, pose, f, t, outline, isEli, look, J)) sprite(g, X, Y, look, J, SOx, pose, f, isEli, t, outline);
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
      drawPerson(pl, mqEli() ? tok(s === 0 ? '--leg' : '--opp') : teamJ(arena.sides[s][0].p.look, tok(s === 0 ? '--leg' : '--opp')), outlined ? tok('--sand') : null);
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

