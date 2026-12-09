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

