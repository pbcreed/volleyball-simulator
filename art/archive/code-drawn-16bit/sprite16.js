// ARCHIVED, NOT LOADED BY THE GAME. Code-drawn 16-bit characters and the first atlas test, cut from game/index.html on branch
// claude/upbeat-johnson-y143zo (commit 3b71494). It never reached main. Kept for reference only: AGENTS.md forbids code-drawn bodies.
// Lines 3405-3905 (16-bit renderer, poses, sprite gallery) and 3911-3940 (atlas test) of that file; the embedded atlas image is cut out.
// It leans on helpers from the rest of that game file (scene, tok, shade, mixC, cleanLook, sprite...), so it does not run on its own.

  /* ---------- 16-bit characters ----------
     Port of the volley-character pack's renderer (docs/handoff.md, "16-bit characters"). A jointed skeleton (angles in degrees:
     0 = straight down, 90 = forward, 180 = straight up, negative = back), limbs filled as capsules, a hand-drawn 12 px head with
     hair and headwear stamps, auto shading lit from the upper front, and a 1 px outline. Every look, body and pose is drawn on
     demand into a 96x80 frame (one sprite pixel = half a world pixel) and cached. Height and build come from the real body. */
  var S16 = { W: 96, H: 80, G: 78, PX: 48, cache: {}, n: 0 };
  var S16M = { skin: 1, hair: 2, top: 3, topA: 4, sho: 5, shoA: 6, gear: 7, acc: 8, foot: 9, white: 10, line: 11, knee: 12, slv: 13, gold: 14, eye: 15, lens: 16, zone: 17, mesh: 18, topD: 19, dyn: 20 };
  function s16on() { return scene().chars !== 'classic'; }
  function s16V(a) { var r = a * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; }
  function s16A(p, v, k) { if (k == null) k = 1; return [p[0] + v[0] * k, p[1] + v[1] * k]; }
  function s16L(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function s16I(c) { var a = rgbOf(c); return (a[0] << 16) | (a[1] << 8) | a[2]; }
  function s16R(c, flat) { return flat ? [s16I(c), s16I(c), s16I(mixC(c, '#000000', 0.18))] : [s16I(mixC(c, '#FFFAEB', 0.32)), s16I(c), s16I(mixC(c, '#000000', 0.28))]; }
  function s16fx(mat, tone) { return mat * 4 + tone + 1; }

  // the canvas: a part id per pixel (later parts are in front), a material override (patterns) and a fixed color (stamps)
  function s16Cv() { var n = S16.W * S16.H; return { mat: new Int16Array(n), alt: new Uint8Array(n), col: new Int16Array(n), pm: [0], pa: [0], pf: [0] }; }
  function s16P(cv, m, far, auto) { cv.pm.push(m); cv.pf.push(far ? 1 : 0); cv.pa.push(auto === false ? 0 : 1); return cv.pm.length - 1; }
  function s16put(cv, pid, x, y, fixed, alt) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= S16.W || y >= S16.H) return; var i = y * S16.W + x; cv.mat[i] = pid; cv.col[i] = fixed || 0; cv.alt[i] = alt || 0; }
  function s16seg(cv, pid, a, b, r, altf) {
    var x0 = a[0], y0 = a[1], x1 = b[0], y1 = b[1], dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9, L = Math.sqrt(L2);
    for (var y = Math.floor(Math.min(y0, y1) - r - 1); y <= Math.ceil(Math.max(y0, y1) + r + 1); y++) for (var x = Math.floor(Math.min(x0, x1) - r - 1); x <= Math.ceil(Math.max(x0, x1) + r + 1); x++) {
      var px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L2)), qx = x0 + t * dx, qy = y0 + t * dy;
      if ((px - qx) * (px - qx) + (py - qy) * (py - qy) <= r * r) s16put(cv, pid, x, y, 0, altf ? altf(t, ((px - x0) * dy - (py - y0) * dx) / L, x, y) : 0);
    }
  }
  function s16poly(cv, pid, pts, altf) {
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }), n = pts.length;
    for (var y = Math.floor(Math.min.apply(null, ys)) - 1; y <= Math.floor(Math.max.apply(null, ys)) + 1; y++) for (var x = Math.floor(Math.min.apply(null, xs)) - 1; x <= Math.floor(Math.max.apply(null, xs)) + 1; x++) {
      var px = x + 0.5, py = y + 0.5, ins = false;
      for (var i = 0; i < n; i++) { var A = pts[i], B = pts[(i + 1) % n]; if ((A[1] > py) !== (B[1] > py) && px < A[0] + (py - A[1]) * (B[0] - A[0]) / (B[1] - A[1])) ins = !ins; }
      if (ins) s16put(cv, pid, x, y, 0, altf ? altf(px, py) : 0);
    }
  }
  // paste a hand-drawn bitmap: each character maps to [part id, fixed color]; clip(x, y) can veto a pixel (hair under a hat)
  function s16stamp(cv, map, rows, ox, oy, clip) {
    for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) { var m = map[rows[j].charAt(i)]; if (m && !(clip && clip(ox + i, oy + j))) s16put(cv, m[0], ox + i, oy + j, m[1]); }
  }

  // shading and outline (same rules as the pack): shadow on the back and bottom edge of each part, a highlight on top edges,
  // darker far limbs, an outline where a part overlaps one of its own kind, then a 1 px outline around the whole figure
  function s16finish(cv, M, OL) {
    var W = S16.W, H = S16.H, m = cv.mat, out = new Int32Array(W * H), x, y, i;
    for (i = 0; i < out.length; i++) out[i] = -1;
    var same = function (x, y, pid) { return x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] === pid; };
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; var pid = m[i]; if (!pid) continue;
      var mt = cv.pm[pid], R = M[cv.alt[i] || mt] || M[mt], c;
      if (cv.pa[pid]) {
        var tn = 1;
        if (!same(x - 1, y, pid) || !same(x, y + 1, pid)) tn = 2;
        else if (!same(x, y - 1, pid) && same(x, y + 1, pid) && same(x + 1, y + 1, pid)) tn = 0;
        if (cv.pf[pid]) tn = tn !== 0 ? 2 : 1;
        c = R[tn];
        var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var k = 0; k < 4; k++) {
          var xx = x + nb[k][0], yy = y + nb[k][1]; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          var q = m[yy * W + xx]; if (q <= pid) continue;
          if ((cv.pm[q] === mt || cv.pf[pid]) && cv.pa[q]) { c = OL; break; }
          if (cv.pm[q] !== mt) c = R[2];
        }
      } else { var fx = cv.col[i]; c = fx ? (M[(fx - 1) >> 2] || M[mt])[(fx - 1) & 3] : R[1]; }
      out[i] = c;
    }
    var cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H;
    var g = cvs.getContext('2d'), img = g.createImageData(W, H), d = img.data;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; var c2 = out[i];
      if (c2 < 0 && ((x > 0 && out[i - 1] >= 0) || (x < W - 1 && out[i + 1] >= 0) || (y > 0 && out[i - W] >= 0) || (y < H - 1 && out[i + W] >= 0))) c2 = OL;
      if (c2 < 0) continue;
      d[i * 4] = (c2 >> 16) & 255; d[i * 4 + 1] = (c2 >> 8) & 255; d[i * 4 + 2] = c2 & 255; d[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0); return cvs;
  }

  /* hand-drawn parts, facing right. The head is a 12x12 box; (0,0) is its top-left. s skin, S skin light, d skin shadow, m mouth,
     e eye, w white, b brow. Hair: h hair, H light, D shadow, g tie (headwear color), z shaved (hair over skin), Z shaved shadow, S scalp shine.
     Headwear: g color, G shadow, L light, w white, k gold, m mesh, n mesh shadow. */
  var S16HEAD = {
    fwd: ['............', '...ssssss...', '..ssssssss..', '.ssssssssss.', '.ssssssssss.', '.sssssssbbs.', '.ssddssseSs.', '.ssdsssseSss', '.ssssssssss.', '..sssssssm..', '..dsssssss..', '...dddsss...'],
    up: ['............', '...ssssss...', '..ssssssss..', '.ssssssssss.', '.sssssssbbs.', '.ssssssseSs.', '.ssddssseSs.', '.ssdsssssSss', '.ssssssssss.', '..sssssssm..', '..dsssssss..', '...dddsss...'],
    shut: ['............', '...ssssss...', '..ssssssss..', '.ssssssssss.', '.ssssssssss.', '.sssssssbbs.', '.ssddsssssS.', '.ssdssseeSss', '.ssssssssss.', '..sssssmmm..', '..dsssssss..', '...dddsss...'],
    joy: ['............', '...ssssss...', '..ssssssss..', '.ssssssssss.', '.ssssssssss.', '.sssssssbbs.', '.ssddssseSs.', '.ssdssssSsss', '.ssssssmmms.', '..ssssswws..', '..dssssmms..', '...dddsss...']
  };
  var S16CAP = [0, -1, ['...hhhhhh....', '..hHHHHhhh...', '.hHhhhhhhhh..', 'hhhhhhhhhhh..', 'Dhhhhhhhh....', 'DDhhh.h......', 'DDhh.........', '.DD..........']];
  // each style is a list of [x, y, rows] pieces drawn in order
  var S16HAIR = {
    short: [S16CAP],
    buzz: [[0, 0, ['...DDDDDD...', '..DhhhhhhD..', '.Dhhhhhhhh..', '.DDhhhh.....', '.DD.........']]],
    ponytail: [[-4, -1, ['.......hhhhhh....', '......hHHHHhhh...', '.....hHhhhhhhhh..', '...ggDhhhhhhhhh..', '..hhgDhhhhhh.....', '.hHhhDDhhh.......', '.hhhhDDh.........', '.Dhhh.DD.........', '..Dhh............', '..DDh............', '...D.............']]],
    long: [[-1, -1, ['....hhhhhh....', '...hHHHHhhh...', '..hHhhhhhhhh..', '.hhhhhhhhhhh..', '.hhhhhhhhh....', 'hhhhhh.h......', 'hhhhh.........', 'Dhhhh.........', 'DDhhh.........', 'DDhhh.........', '.DDhh.........', '..DD..........', '..D...........']]],
    curly: [[-1, -3, ['....h.hh.h....', '..hhhHhHhhh...', '.hHHhhhhhHhh..', '.hhhhhhhhhhhh.', 'hhhDhhhDhhhhh.', 'hhhhhhhhhhhh..', 'Dhhhhhhhhh....', 'DhhDhh.hh.....', 'DDhhh.........', '.DDhD.........', '..D...........']]],
    bun: [[-1, -3, ['..hhh.........', '.hHhhh........', '.hhhhD........', '..DhhhhhhD....', '...hHHHHhhh...', '..hHhhhhhhhh..', '.hhhhhhhhhhh..', '.Dhhhhhhhh....', '.DDhhh.h......', '.DDhh.........', '..DD..........']]],
    braids: [S16CAP, [-1, 4, ['hDh', 'Dhh', 'hDh', 'Dhh', 'hDh', 'Dh.', 'hD.', 'Dh.', 'gg.']]],
    afro: [[-3, -4, ['.....hhhhhhh....', '...hhHHhhhhhhh..', '..hHHhhhhDhhhhh.', '.hhhhhhhhhhhhhhh', '.hhDhhhhhhhhhhhh', 'hhhhhhhhDhhhhhhh', 'hhhhhhhhhhhhhh..', 'DhhhhhhDhhhhh...', 'DhhhDhhhhh......', 'DDhhhhhh........', '.DDhhhh.........', '..DDD...........']]],
    mohawk: [[0, -3, ['....hhhh....', '...hHHhhh...', '...hHhhhhh..', '..zDhhhhhhz.', '..zzzzzzzzz.', '.zzzzzzzzz..', '.zzzzzz.....', '.ZZ.........', '.ZZ.........']]],
    spiky: [[1, -3, ['..h..h..h..', '.hh.hh.hhh.']], S16CAP],
    bob: [[-1, -1, ['....hhhhhh....', '...hHHHHhhhh..', '..hHhhhhhhhhh.', '.hhhhhhhhhhhhh', '.hhhhhhhhhhhh.', '.Dhhhhhhhh....', '.DDhhhh.......', '.DDhhh........', '.DDhhh........', '..DDhh........', '..DDD.........']]],
    pigtails: [S16CAP, [-5, 2, ['...gg', '.hhhg', 'hHhhD', 'hhhD.', 'hhD..', '.hD..', '.D...']], [-3, 5, ['.g', 'hh', 'hD', 'D.']]],
    mullet: [S16CAP, [-1, 4, ['Dhh.', 'DDhh', 'DDhh', 'DDhh', '.DDh', '..D.']]],
    'high ponytail': [S16CAP, [-5, -3, ['.hhh....', 'hHhhhgg.', 'hhhh....', 'Dhhh....', 'DDhh....', '.Dhh....', '.DDh....', '..Dh....', '..D.....']]],
    'top knot': [S16CAP, [3, -4, ['.hhh.', 'hHhhh', 'hhhhD', '.ggg.']]],
    'space buns': [S16CAP, [1, -4, ['.hh.', 'hHhh', 'hhhD', '.gg.']], [6, -4, ['.hh.', 'hHhh', 'hhhD', '.gg.']]],
    locs: [S16CAP, [-2, 3, ['.hDh', 'hDhD', 'DhDh', 'hDhD', 'DhDh', 'hDhD', 'Dh.h', 'h..D', 'D...']]],
    cornrows: [[0, -1, ['...DDDDDD....', '..hhhhhhhh...', '.DDDDDDDDDD..', 'hhhhhhhhhhh..', 'DDDDDDDDD....', 'hhhhh.h......', 'DDh..........', '.hD..........', '.D...........']]],
    pixie: [[0, -1, ['...hhhhhh....', '..hHHHHhhhh..', '.hHhhhhhhhhh.', 'hhhhhhhhhhhhh', 'Dhhhhhhhh.hh.', 'DDhh.........', '.D...........']]],
    wavy: [[-2, -1, ['.....hhhhhh....', '....hHHHHhhh...', '...hHhhhhhhhh..', '..hhhhhhhhhhh..', '..hhhhhhhhh....', '.hhhhhh.h......', 'hhhhhD.........', 'hhhhD..........', '.hhhhh.........', '..hhhh.........', '.hhhD..........', 'hhhD...........', '.hD............']]],
    fade: [[0, -1, ['...hhhhhh....', '..hHHHHhhh...', '.hHhhhhhhhh..', 'zzzhhhhhhhh..', 'zzzzzzzz.....', 'ZZzz.........', '.ZZ..........']]],
    bald: [[4, 1, ['SS', '.S']]]
  };
  // crown hats hide the hair above this head row (styles with tails keep them)
  var S16HAT = {
    headband: [0, [-2, 3, ['...gggggggggg.', '..gGGGGGGGGGG.', '.gG...........', 'gG............']]],
    sweatband: [0, [0, 2, ['..gLggLggg..', '.gLggLgggggg', '.GGGGGGGGGGG']]],
    visor: [0, [0, 2, ['.ggggggggg.....', '.GGGGGGGGGgggg.', '..........GGG..']]],
    cap: [4, [0, -1, ['...gggggg.....', '..gggLgggg....', '.ggggggggggg..', '.gggggggggggg.', '.GGGGGGGGGGGGgg', '..........GGGG.']]],
    'backwards cap': [4, [-3, -1, ['......gggggg..', '.....gggLgggg.', '....ggggggggggg', '...gggggggggggg', 'GGGGGGGGGGGGGG.', '.GGG...........']]],
    'trucker cap': [4, [0, -1, ['...mmmggg.....', '..mnmmLggg....', '.mmmnmmggggg..', '.mnmmmmgggggg.', '.GGGGGGGGGGGGgg', '..........GGGG.']]],
    'flat brim': [4, [0, -2, ['...gggggg.....', '..gggggggg....', '.gggggLgggg...', '.ggggggggggg..', '.gggggggggggg..', '.GGGGGGGGGGGGkGG']]],
    'bucket hat': [4, [-1, -2, ['....gggggg....', '...gggLggggg..', '..gggggggggg..', '..gggggggggg..', '..GGGGGGGGGG..', 'GGGGGGGGGGGGGG', 'G............G']]],
    'sun hat': [4, [-5, -2, ['.......gggggg.......', '......gggLgggg......', '.....gggggggggg.....', '.....GGGGGGGGGG.....', 'LggggggggggggggggggL', 'G..................G']]],
    beanie: [5, [0, -4, ['....LL......', '...gLLggg...', '..gLgggggg..', '.gLggggggggg', '.gggggggggg.', '.gggggggggg.', '.GLGGLGGLGG.', '.GGGGGGGGGG.', '.GGGGG......']]],
    bandana: [4, [-3, 0, ['......gggggg..', '.....gggLggggg', '....ggggggLgggg', 'gg..gggggggggg.', '.gGGGGGGGGGGG..', '..G............']]],
    flower: [0, [1, 3, ['.gg.', 'gkgg', '.gg.']]],
    'sport hijab': [99, [0, 0, ['...gggggg...', '..gLgggggg..', '.gLggggggggg', 'gggggggggggg', 'gggggggG....', 'ggggggG.....', 'ggggggG.....', 'ggggggG.....', 'gggggggG....', 'Gggggggggg..', 'GGgggggggg..', '.GGggggggg..', '.GGGgggggg..', '..GGGGGGG...']]]
  };

  // body proportions from the real body: height sets limb length (the 12 px head stays, so kids read as kids), build sets width
  // whose body a look belongs to, for calls that only pass a look (cards, hubs, the wardrobe)
  function s16Who(look) {
    try {
      if (look === C.eliLook) return { g: 'm', bd: (C.ec && C.ec.bd) || C.eliBody || eliBodyDefault() };
      var c = C.cm; if (c && look === c.look) return { g: 'f', bd: c.bd };
      if (c && c.partner && look === c.partner.look) return c.partner;
      for (var i = 0; i < C.roster.length; i++) if (C.roster[i].look === look) return C.roster[i];
      if (C.fans && look === C.fans.lori) return { g: 'f' };
    } catch (e) {}
    return null;
  }
  function s16Body(look, who) {
    var bd = who && who.bd, g = (who && who.g) || (bd && bd.g);
    if (g !== 'f' && g !== 'm') g = guessG({ look: look });
    var h = bd && +bd.h ? +bd.h : (g === 'f' ? 170 : 182) + (look.height === 'tall' ? 9 : look.height === 'short' ? -9 : 0);
    var build = look.body && look.body !== 'average' ? look.body : (bd && bd.build) || 'average';
    var k = clamp((h * 43 / 185 - 13.5) / 29.5, 0.55, 1.3);
    var w = build === 'lean' ? -0.8 : build === 'athletic' ? 0.7 : build === 'sturdy' ? 1.7 : 0, r = build === 'lean' ? -0.15 : build === 'athletic' ? 0.15 : build === 'sturdy' ? 0.35 : 0;
    if (k < 0.85) { r -= 0.1; w -= 0.3; }
    return { k: k, w: w, r: r, g: g, key: Math.round(k * 40) + build + g };
  }
  function s16Skel(p, B) {
    var k = B.k, T = 11 * k, TH = 9 * k, SH = 9 * k, UA = 8 * k, FA = 7 * k, lean = p.lean || 0, lr = lean * Math.PI / 180;
    var u = [Math.sin(lr), -Math.cos(lr)], f = [Math.cos(lr), Math.sin(lr)];
    var leg = function (a, hx) { var h = [hx, 0], kn = s16A(h, s16V(a[0]), TH); return [h, kn, s16A(kn, s16V(a[1]), SH)]; };
    var nl = p.nl || [0, 0], fl = p.fl || [0, 0], N = leg(nl, 0.6), F = leg(fl, -0.6);
    var hipy = p.hip != null ? S16.G - p.hip : S16.G - 1 - Math.max(N[2][1] + (p.npt ? 1 : 0), F[2][1] + (p.fpt ? 1 : 0));
    var ox = S16.PX + (p.dx || 0) - 0.5, T_ = function (q) { return [q[0] + ox, q[1] + hipy]; };
    var hip = T_([0, 0]), S = { hip: hip, neck: s16A(hip, u, T), u: u, f: f, T: T, lean: lean, nH: T_(N[0]), nK: T_(N[1]), nA: T_(N[2]), fH: T_(F[0]), fK: T_(F[1]), fA: T_(F[2]) };
    var sh = s16A(hip, u, T - 1.6), na = p.na || [0, 0], fa = p.fa || [0, 0];
    S.nS = s16A(sh, [-0.4, 0.4]); S.nE = s16A(S.nS, s16V(na[0]), UA); S.nW = s16A(S.nE, s16V(na[1]), FA);
    S.fS = s16A(sh, [-1.6, -0.3]); S.fE = s16A(S.fS, s16V(fa[0]), UA); S.fW = s16A(S.fE, s16V(fa[1]), FA);
    return S;
  }
  function s16Pal(look, J) {
    var TJ = look.team !== 'auto' && LPAL[look.team] ? LPAL[look.team] : J; J = TJ;
    var S = tok('--sk' + (look.sk || 2)), L = tok('--line'), W2 = '#F7F3E8', H = look.hc === 'dark' ? tok('--hair') : (HAIRC[look.hc] || tok('--hair'));
    if (look.topc !== 'team' && LPAL[look.topc]) J = LPAL[look.topc];
    var SO = LPAL[look.shorts] || L, HC = LPAL[look.headc] || tok('--sand'), FC = LPAL[look.footc] || W2;
    if (look.tcw === 'shorts') SO = TJ; if (look.tcw === 'headband') HC = TJ;
    var GC = look.gearc === 'match headwear' ? HC : (LPAL[look.gearc] || HC), KC = look.gearc === 'match headwear' ? W2 : GC; if (look.tcw === 'wristbands') GC = TJ;
    var SLC = look.gearc === 'match headwear' ? '#1E1B22' : GC, hr = rgbOf(H), M = [];
    M[S16M.skin] = [s16I(mixC(S, '#FFFAEB', 0.32)), s16I(S), s16I(mixC(mixC(S, '#000000', 0.22), '#963C3C', 0.12))];
    M[S16M.hair] = [s16I(hr[0] + hr[1] + hr[2] < 200 ? mixC(H, '#FFFFFF', 0.22) : mixC(H, '#FFFAEB', 0.32)), s16I(H), s16I(mixC(H, '#000000', 0.28))];
    M[S16M.top] = s16R(J); M[S16M.topA] = s16R(lumOf(J) > 0.6 ? L : W2); M[S16M.topD] = s16R(mixC(J, '#000000', 0.22));
    M[S16M.sho] = s16R(SO); M[S16M.shoA] = s16R(lumOf(SO) > 0.6 ? L : W2);
    M[S16M.gear] = s16R(HC); M[S16M.acc] = s16R(GC); M[S16M.foot] = s16R(FC); M[S16M.knee] = s16R(KC); M[S16M.slv] = s16R(SLC);
    M[S16M.white] = s16R(W2, 1); M[S16M.line] = [s16I(L), s16I(L), s16I(L)]; M[S16M.gold] = [s16I('#F6DE8A'), s16I('#E8C95A'), s16I('#B8962E')];
    M[S16M.eye] = s16R(EYEC[look.eyes] || L, 1); M[S16M.lens] = LENSC[look.lens] ? [s16I(mixC(LENSC[look.lens], '#FFFFFF', 0.45)), s16I(LENSC[look.lens]), s16I(mixC(LENSC[look.lens], '#000000', 0.3))] : [s16I('#5A5A6A'), s16I(L), s16I(L)];
    M[S16M.zone] = s16R(mixC(H, S, 0.45)); M[S16M.mesh] = [s16I('#FFFFFF'), s16I('#EDE7D8'), s16I('#CFC8B8')];
    return { M: M, OL: s16I(L), sk: S, J: J };
  }

  // draw one frame of one look
  function s16Draw(look, J, p, B) {
    var P = s16Pal(look, J), M = P.M, cv = s16Cv(), Sk = s16Skel(p, B), u = Sk.u, f = Sk.f, T = Sk.T, k = B.k, r = B.r, MS = S16M;
    var top = look.top, SHL = top === 'shirtless', longArm = top === 'long sleeve' || top === 'rash guard' || top === 'hoodie', LEG = look.slen === 'leggings';
    var hood = top === 'hoodie' ? 0.45 : 0, hatTop = HATTOP.indexOf(look.head) >= 0, WRAP = look.head === 'sport hijab', hs = look.hair;
    var dyn = MS.dyn, addC = function (c) { M[dyn] = s16R(c, 1); return dyn++; };
    // torso-local coordinates for designs on the top: uu up the spine from the hips, ff toward the chest
    var loc = function (x, y) { var dx = x - Sk.hip[0], dy = y - Sk.hip[1]; return [dx * u[0] + dy * u[1], dx * f[0] + dy * f[1]]; };
    var armMat = longArm ? MS.top : MS.skin, armR = r + (longArm ? 0.12 + hood : 0);
    var sleeveTo = top === 'tee' ? 0.45 : top === 'jersey' ? 0.6 : 0;
    var arm = function (s, far) {
      var S0 = Sk[s + 'S'], E = Sk[s + 'E'], Wr = Sk[s + 'W'], pid = s16P(cv, armMat, far);
      s16seg(cv, pid, S0, E, (far ? 1.45 : 1.5) + armR); s16seg(cv, pid, E, Wr, (far ? 1.3 : 1.35) + armR * 0.8);
      if (top === 'rash guard') s16seg(cv, pid, s16L(E, Wr, 0.82), Wr, 1.4 + armR * 0.8, function () { return MS.topA; });
      if (sleeveTo) s16seg(cv, s16P(cv, MS.top, far), S0, s16L(S0, E, sleeveTo), 1.85 + r + (top === 'jersey' ? 0.15 : 0));
      var both = look.sleeve === 'both arms', mine = look.sleeve !== 'none' && (s === 'n' || both);
      if (mine) { var sp = s16P(cv, MS.slv, far); s16seg(cv, sp, s16L(S0, E, 0.45), E, 1.6 + r); s16seg(cv, sp, E, s16L(E, Wr, 0.92), 1.45 + r * 0.8); }
      var wb = look.wrist, wbOn = s === 'n' ? (wb === 'wristbands' || wb === 'right only' || wb === 'watch') : (wb === 'wristbands' || wb === 'left only');
      if (wbOn) { var wp = s16L(E, Wr, 0.78), wq = s16L(E, Wr, wb === 'watch' ? 0.86 : 0.98); s16seg(cv, s16P(cv, wb === 'watch' ? MS.gold : MS.acc, far), wp, wq, 1.6 + r * 0.8); }
      var hp = s16P(cv, MS.skin, far); s16seg(cv, hp, Wr, Wr, (far ? 1.6 : 1.65) + r * 0.5);
      if (look.fingers === 'taped') s16put(cv, hp, Wr[0], Wr[1] - 1, 0, MS.white);
    };
    var foot = function (pid, A, pt, rr) { if (pt) s16seg(cv, pid, [A[0] + 0.3, A[1]], [A[0] + 1.8, A[1] + 1.6], rr || 1.05); else s16seg(cv, pid, [A[0], A[1] + 0.5], [A[0] + 2.6, A[1] + 0.9], rr || 1.0); };
    var shoLen = { regular: 4.4, short: 2.8, 'board shorts': 8.2, compression: 6.2, skort: 2.8, leggings: 4.4 }[look.slen] || 4.4;
    var shoR = look.slen === 'compression' ? 2.05 + r : 2.6 + r * 0.6, sp = look.spat;
    var shoAlt = function (near) { return function (t, d, x, y) { if (sp === 'side stripe' && Math.abs(d) < 0.6) return MS.shoA; if (sp === 'trim' && t > 1 - 1.1 / (shoLen * k)) return MS.shoA; if (sp === 'two-tone' && near) return MS.shoA; if (sp === 'print' && (x + 2 * y) % 5 === 0) return MS.shoA; return 0; }; };
    var legOf = function (s, far) {
      var Hh = Sk[s + 'H'], K = Sk[s + 'K'], A = Sk[s + 'A'], ang = (s === 'n' ? p.nl : p.fl) || [0, 0], pt = s === 'n' ? p.npt : p.fpt;
      var pid = s16P(cv, LEG ? MS.sho : MS.skin, far); s16seg(cv, pid, Hh, K, 1.9 + r); s16seg(cv, pid, K, A, 1.5 + r * 0.8, LEG ? shoAlt(s === 'n') : null);
      var bare = look.feet === 'barefoot', fp = bare ? (LEG ? s16P(cv, MS.skin, far) : pid) : s16P(cv, MS.foot, far);
      if (look.feet === 'sand socks') s16seg(cv, fp, A, s16L(A, K, 0.18), 1.55 + r * 0.8);
      foot(fp, A, pt, look.feet === 'shoes' ? 1.25 : 0);
      if (look.feet === 'shoes') s16seg(cv, s16P(cv, MS.white, far), [A[0] - 0.4, A[1] + (pt ? 2.2 : 1.9)], [A[0] + (pt ? 1.4 : 3.2), A[1] + (pt ? 2.6 : 1.9)], 0.5);
      var pad = look.knee === 'knee pads' || (look.knee === 'one knee pad' && s === 'n');
      if (pad) s16seg(cv, s16P(cv, MS.knee, far), s16L(Hh, K, 0.85), s16L(K, A, 0.2), 2.05 + r);
      if (look.ankle === 'ankle brace' && s === 'n') s16seg(cv, s16P(cv, MS.white, far), s16L(K, A, 0.78), A, 1.75 + r * 0.8);
      if (!LEG) s16seg(cv, s16P(cv, MS.sho, far), Hh, s16A(Hh, s16V(ang[0]), shoLen * k), (far ? shoR - 0.1 : shoR), shoAlt(s === 'n'));
      else s16seg(cv, pid, Hh, K, 1.9 + r, shoAlt(s === 'n'));
    };
    // far arm, legs, shorts
    arm('f', true);
    legOf('f', true); legOf('n', false);
    var pel = s16P(cv, MS.sho), pa = s16A(Sk.hip, [-0.3, -1.2]), pb = s16A(Sk.hip, [0.3, 0.3]);
    s16seg(cv, pel, pa, pb, 3.4 + B.w * 0.3, function (t, d, x, y) { if (sp === 'print' && (x + 2 * y) % 5 === 0) return MS.shoA; if (sp === 'side stripe' && Math.abs(loc(x + 0.5, y + 0.5)[1]) < 0.6) return MS.shoA; return 0; });
    if (look.slen === 'skort') { var sw = 4.3 + B.w * 0.3, sk0 = s16A(Sk.hip, u, 0.6), sk1 = s16A(Sk.hip, u, -3.6); s16poly(cv, s16P(cv, MS.sho), [s16A(sk0, f, 3.4 + B.w * 0.3), s16A(sk1, f, sw), s16A(sk1, f, -sw), s16A(sk0, f, -3.3 - B.w * 0.3)], function (x, y) { if (sp === 'trim' && loc(x, y)[0] < -2.4) return MS.shoA; return 0; }); }
    if (sp === 'waistband') { for (var x = 0; x < S16.W; x++) for (var y = 0; y < S16.H; y++) { var ii = y * S16.W + x; if (cv.mat[ii] === pel) { cv.alt[ii] = MS.shoA; break; } } }
    // torso: the top, with its design, number and emblem
    var a = B.w * 0.5, fem = B.g === 'f', tc = s16A(Sk.hip, u, T - 1), mid = s16A(Sk.hip, u, 5 * k), low = s16A(Sk.hip, u, -0.4);
    var ta = a + hood, pts = [s16A(tc, f, 3.6 + ta), s16A(s16A(mid, f, 4.9 + ta + (fem ? 0.3 : 0)), u, 1.5), s16A(low, f, 3.6 + ta * 0.6 - (fem ? 0.3 : 0)), s16A(low, f, -3.4 - ta * 0.6 + (fem ? 0.3 : 0)), s16A(mid, f, -4.1 - ta), s16A(tc, f, -3.8 - ta)];
    var Jc = MS.topA, pat = SHL ? 'none' : look.pattern;
    var bare = function (uu, ff) {
      if (SHL) return true;
      if (top === 'crop top') return uu < 4.2 * k;
      if (top === 'sports bra') return uu < T - 5.6 || (uu > T - 2.4 && !(ff > -1.4 && ff < -0.2));
      if (top === 'muscle tank') return uu > T - 4.2 && ff > -1.8 && ff < 1.4;
      return false;
    };
    var torso = s16P(cv, SHL ? MS.skin : MS.top);
    s16poly(cv, torso, pts, function (x, y) {
      var L2 = loc(x, y), uu = L2[0], ff = L2[1];
      if (!SHL && bare(uu, ff)) return MS.skin;
      if (top === 'jersey' && uu > T - 2.4 && ff > 1.4 && ff < 3.6) return Jc;
      if (top === 'hoodie' && uu > 1.4 * k && uu < 3.8 * k && ff > 0.6) return MS.topD;
      if (pat === 'stripe' && uu > 4.2 * k && uu < 6.2 * k) return Jc;
      if (pat === 'side panels' && (ff < -3.0 - a || ff > 3.4 + a)) return Jc;
      if (pat === 'chest band' && uu > T - 4.6 && uu < T - 3.2) return Jc;
      if (pat === 'yoke' && uu > T - 4.1) return Jc;
      if (pat === 'sash' && Math.abs(uu - (ff * 0.9 + 5.6 * k)) < 0.75) return Jc;
      if (pat === 'hem' && uu < (top === 'crop top' ? 5.6 * k : top === 'sports bra' ? T - 4.4 : 1.3)) return Jc;
      if (pat === 'dots' && (Math.floor(x) * 2 + Math.floor(y) * 3) % 7 === 0) return Jc;
      return 0;
    });
    var onTorso = function (x, y, m) { x = Math.floor(x); y = Math.floor(y); var i = y * S16.W + x; if (x >= 0 && y >= 0 && x < S16.W && y < S16.H && cv.mat[i] === torso && cv.alt[i] !== MS.skin) cv.alt[i] = m; };
    if (look.num !== 'none' && !SHL && top !== 'sports bra') { var dg = DIG10[+look.num] || DIG10[0], nc = s16A(s16A(Sk.hip, u, T * 0.56), f, -2.7); for (var dj = 0; dj < 5; dj++) for (var di = 0; di < 3; di++) if (dg[dj].charAt(di) === '1') onTorso(nc[0] - 1 + di, nc[1] - 2 + dj, Jc); }
    var EMB = SHL ? null : EMBLEMS[look.emblem];
    if (EMB) { var ec = s16A(s16A(Sk.hip, u, T - 3.6), f, 2.2), em = addC(EMB.c), extra = {}; EMB.px.forEach(function (q) { var mm = em; if (q[2]) { if (!extra[q[2]]) extra[q[2]] = addC(q[2]); mm = extra[q[2]]; } onTorso(ec[0] + q[0], ec[1] + q[1], mm); }); }
    if (top === 'hoodie') { var hb = s16A(Sk.neck, f, -2.6); s16seg(cv, s16P(cv, MS.top), s16A(hb, u, -2.2), s16A(hb, u, 0.4), 2.2); }   // hood bunched behind the neck
    var neck = s16P(cv, MS.skin), nk = look.neck;
    s16seg(cv, neck, s16A(Sk.neck, u, -0.6), s16A(Sk.neck, u, 1.2), 1.6, nk !== 'none' ? function (t) { return t < 0.3 ? (nk === 'chain' ? MS.gold : MS.white) : 0; } : null);
    // head, face, hair, headwear
    var hx = Math.round(Sk.neck[0] + (p.hdx || 0) - 5.5), hy = Math.round(Sk.neck[1] + (p.hdy || 0) - 11.5), hp = p.head || 'fwd';
    var sk = s16P(cv, MS.skin, false, false), FX = function (m, t) { return [sk, s16fx(m, t)]; };
    s16stamp(cv, { s: FX(MS.skin, 1), S: FX(MS.skin, 0), d: FX(MS.skin, 2), m: FX(MS.skin, 2), e: FX(MS.line, 1), w: FX(MS.white, 1), b: FX(MS.hair, 2) }, S16HEAD[hp] || S16HEAD.fwd, hx, hy);
    var ed = hp === 'up' ? -1 : 0, HP = function (x, y, m, t) { s16put(cv, sk, hx + x, hy + y, s16fx(m, t == null ? 1 : t)); };
    if (EYEC[look.eyes] && hp !== 'shut') HP(8, 7 + ed, MS.eye);
    var fc = look.face;
    if (fc === 'freckles') { HP(7, 8, MS.skin, 2); HP(9, 8, MS.skin, 2); HP(6, 7 + ed, MS.skin, 2); }
    else if (fc === 'eye black') { HP(8, 8 + ed, MS.line); HP(9, 8 + ed, MS.line); }
    else if (fc === 'zinc nose') { HP(10, 6 + ed, MS.white); HP(10, 7, MS.white); HP(11, 7, MS.white); }
    else if (fc === 'stubble') { for (var sx = 3; sx <= 8; sx++) HP(sx, 10, MS.zone); for (sx = 3; sx <= 7; sx++) HP(sx, 11, MS.zone, 2); HP(2, 9, MS.zone); HP(8, 9, MS.zone); }
    else if (fc === 'mustache') { HP(9, 8, MS.hair); HP(10, 8, MS.hair); }
    else if (fc === 'beard') { HP(2, 8, MS.hair, 2); HP(2, 9, MS.hair, 2); for (sx = 3; sx <= 8; sx++) HP(sx, 9, MS.hair); for (sx = 2; sx <= 9; sx++) HP(sx, 10, MS.hair); for (sx = 3; sx <= 8; sx++) HP(sx, 11, MS.hair, 2); HP(9, 8, MS.hair); HP(10, 8, MS.hair); HP(9, 9, MS.skin, 2); }
    else if (fc === 'goatee') { HP(8, 10, MS.hair); HP(9, 10, MS.hair); HP(8, 11, MS.hair, 2); }
    if (look.ears === 'studs') HP(3, 8, MS.gold); else if (look.ears === 'hoops') { HP(3, 8, MS.gold); HP(2, 9, MS.gold); HP(3, 10, MS.gold, 2); }
    var gl = look.glasses;
    if (gl === 'sunglasses') { for (sx = 4; sx <= 7; sx++) HP(sx, 6 + ed, MS.line); HP(8, 6 + ed, MS.lens, 0); HP(9, 6 + ed, MS.lens); HP(10, 6 + ed, MS.lens); HP(8, 7 + ed, MS.lens); HP(9, 7 + ed, MS.lens, 2); }
    else if (gl === 'sport shades') { for (sx = 3; sx <= 6; sx++) HP(sx, 6 + ed, MS.line); for (sx = 7; sx <= 10; sx++) { HP(sx, 6 + ed, MS.lens, sx === 7 ? 0 : 1); HP(sx, 7 + ed, MS.lens, 2); } HP(11, 6 + ed, MS.line); }
    else if (gl === 'round shades') { for (sx = 4; sx <= 7; sx++) HP(sx, 6 + ed, MS.line); HP(8, 6 + ed, MS.lens, 0); HP(9, 6 + ed, MS.lens); HP(8, 7 + ed, MS.lens); HP(9, 7 + ed, MS.lens, 2); HP(10, 6 + ed, MS.line); HP(10, 7 + ed, MS.line); }
    var hat = S16HAT[look.head], clipRow = hat ? hat[0] : 0;
    if (!WRAP && S16HAIR[hs]) {
      var hpid = s16P(cv, MS.hair, false, false), hm = { h: [hpid, s16fx(MS.hair, 1)], H: [hpid, s16fx(MS.hair, 0)], D: [hpid, s16fx(MS.hair, 2)], g: [hpid, s16fx(MS.gear, 1)], z: [hpid, s16fx(MS.zone, 1)], Z: [hpid, s16fx(MS.zone, 2)], S: [hpid, s16fx(MS.skin, 0)] };
      var clip = hatTop ? function (x, y) { return y - hy < clipRow && x - hx >= 0 && x - hx <= 11; } : null;
      S16HAIR[hs].forEach(function (pc) { s16stamp(cv, hm, pc[2], hx + pc[0], hy + pc[1], clip); });
    }
    if (hat) { var gp = s16P(cv, MS.gear, false, false); s16stamp(cv, { g: [gp, s16fx(MS.gear, 1)], G: [gp, s16fx(MS.gear, 2)], L: [gp, s16fx(MS.gear, 0)], w: [gp, s16fx(MS.white, 1)], k: [gp, s16fx(MS.gold, 1)], m: [gp, s16fx(MS.mesh, 1)], n: [gp, s16fx(MS.mesh, 2)] }, hat[1][2], hx + hat[1][0], hy + hat[1][1]); }
    // near arm on top of everything
    arm('n', false);
    var c = s16finish(cv, M, P.OL); c.headTop = hy - 1; c.headX = hx + 6; c.hipX = Sk.hip[0]; c.hipY = Sk.hip[1]; return c;
  }
  // every pose the game asks for, as joint angles. lean = torso tilt forward; nl / fl = near / far leg (thigh, shin); na / fa = near / far
  // arm (upper, fore); npt / fpt = pointed toes; head = fwd / up / shut / joy; hip = hips this high off the sand (lying poses).
  // A list is an animation: d = ms per frame. Airborne height comes from the match, so jump poses keep the lowest foot on the pivot.
  var S16POSE = {
    idle: { d: 160, f: [{ lean: 4, nl: [8, -2], fl: [-8, -12], na: [-6, 8], fa: [8, 18] }, { lean: 5, nl: [12, -6], fl: [-4, -16], na: [-4, 10], fa: [10, 20] }, { lean: 5, nl: [14, -8], fl: [-2, -18], na: [-3, 12], fa: [11, 22] }, { lean: 5, nl: [12, -6], fl: [-4, -16], na: [-4, 10], fa: [10, 20] }] },
    ready: { d: 220, f: [{ lean: 22, nl: [32, -12], fl: [-12, -34], na: [28, 58], fa: [34, 62] }, { lean: 23, nl: [35, -15], fl: [-9, -37], na: [30, 62], fa: [36, 66] }] },
    run: { d: 60, f: [{ lean: 14, nl: [42, 8], fl: [-28, -75], na: [-42, 30], fa: [48, 105] }, { lean: 16, nl: [26, -12], fl: [-12, -85], na: [-22, 50], fa: [28, 95] }, { lean: 14, nl: [4, -8], fl: [22, -55], na: [5, 65], fa: [-5, 60] }, { lean: 14, nl: [-28, -75], fl: [42, 8], na: [48, 105], fa: [-42, 30] }, { lean: 16, nl: [-12, -85], fl: [26, -12], na: [28, 95], fa: [-22, 50] }, { lean: 14, nl: [22, -55], fl: [4, -8], na: [-5, 60], fa: [5, 65] }] },
    shuffle: { d: 110, f: [{ lean: 20, nl: [34, -8], fl: [-22, -36], na: [30, 60], fa: [36, 64] }, { lean: 21, nl: [18, -18], fl: [-4, -30], na: [30, 62], fa: [36, 66] }, { lean: 20, nl: [30, -12], fl: [-18, -40], na: [30, 60], fa: [36, 64] }, { lean: 21, nl: [14, -20], fl: [-2, -28], na: [30, 62], fa: [36, 66] }] },
    pass: { lean: 24, nl: [34, -10], fl: [-12, -32], na: [62, 62], fa: [62, 62] },                 // platform locked out, low under the ball
    passx: { lean: 10, nl: [14, 0], fl: [-8, -12], na: [86, 86], fa: [86, 86] },                  // legs push, platform lifts to the target
    set: { lean: 2, nl: [22, -12], fl: [-12, -30], na: [108, 178], fa: [100, 172], head: 'up', hdx: -1 },   // hands cupped above the forehead
    setx: { lean: -2, nl: [5, 0], fl: [-5, -6], na: [160, 168], fa: [154, 164], head: 'up', hdx: -1 },     // arms push up through the ball
    block: { lean: 6, nl: [6, -8], fl: [-2, -12], na: [158, 158], fa: [152, 152], npt: 1, fpt: 1 },
    jump: { lean: 2, nl: [4, -10], fl: [-6, -16], na: [168, 172], fa: [40, 20], npt: 1, fpt: 1, head: 'up', hdx: -1 },
    astepA: { lean: 18, nl: [38, 2], fl: [-30, -65], na: [-35, 20], fa: [40, 85] },               // approach: arms pump opposite the legs
    astepB: { lean: 18, nl: [-24, -70], fl: [34, 0], na: [40, 85], fa: [-35, 20] },
    load: { lean: 32, nl: [46, 12], fl: [8, -30], na: [-70, -55], fa: [-62, -48] },               // penultimate step: arms flung back, chest down
    plant: { lean: 22, nl: [40, -26], fl: [30, -30], na: [-25, -10], fa: [-20, -6] },              // close step: arms whip down past the hips
    rise: { lean: 6, nl: [6, -4], fl: [-4, -14], na: [168, 174], fa: [162, 170], npt: 1, fpt: 1, head: 'up', hdx: -1 },
    cock: { lean: -10, nl: [-8, -62], fl: [12, -42], na: [205, 285], fa: [150, 152], npt: 1, fpt: 1, head: 'up', hdx: -1 },   // bow and arrow
    bow: { lean: -18, nl: [-14, -82], fl: [6, -60], na: [215, 300], fa: [158, 160], npt: 1, fpt: 1, head: 'up', hdx: -1 },   // big wind-up
    whip: { lean: -2, nl: [-4, -48], fl: [10, -34], na: [176, 220], fa: [60, 30], npt: 1, fpt: 1, head: 'up', hdx: -1 },    // elbow leads
    contact: { lean: 4, nl: [2, -30], fl: [10, -24], na: [166, 164], fa: [40, 20], npt: 1, fpt: 1, head: 'up', hdx: -1 },   // full reach
    swing1: { lean: 10, nl: [8, -40], fl: [-6, -48], na: [128, 108], fa: [30, 10], npt: 1, fpt: 1, head: 'shut' },
    swing1b: { lean: 16, nl: [14, -36], fl: [-4, -44], na: [84, 62], fa: [20, 0], npt: 1, fpt: 1 },
    swing2: { lean: 22, nl: [22, -22], fl: [-4, -36], na: [30, 8], fa: [20, 10], npt: 1, fpt: 1 },   // follow through past the hip
    swing: { lean: 14, nl: [14, -30], fl: [-4, -40], na: [104, 80], fa: [24, 6], npt: 1, fpt: 1 },
    poke: { lean: 6, nl: [4, -36], fl: [8, -28], na: [140, 134], fa: [30, 14], npt: 1, fpt: 1, head: 'up', hdx: -1 },   // knuckles, stiff arm
    rollh: { lean: 2, nl: [2, -34], fl: [10, -26], na: [170, 128], fa: [36, 16], npt: 1, fpt: 1, head: 'up', hdx: -1 },  // wrist rolls over
    cutp: { lean: 8, nl: [6, -34], fl: [10, -28], na: [138, 216], fa: [34, 14], npt: 1, fpt: 1 },   // arm brushes across the face
    lunge: { lean: 45, nl: [62, 8], fl: [-42, -70], na: [82, 86], fa: [76, 80] },
    diveF: { lean: 84, nl: [-82, -86], fl: [-76, -96], na: [94, 94], fa: [90, 90], hip: 12, hdx: 4, hdy: 5, head: 'up' },
    dive: { lean: 88, nl: [-88, -94], fl: [-84, -100], na: [90, 90], fa: [87, 87], hip: 3, hdx: 4, hdy: 6, head: 'shut' },
    kneel: { lean: 40, nl: [78, 2], fl: [-15, -95], na: [30, 10], fa: [20, 5] },
    flex: { lean: 2, nl: [14, -6], fl: [-8, -18], na: [112, 178], fa: [118, 182], head: 'joy' },   // both fists up
    five: { lean: 2, nl: [10, -4], fl: [-6, -14], na: [170, 174], fa: [8, 16], head: 'joy' },
    knees: { lean: 50, nl: [26, -12], fl: [10, -22], na: [40, 18], fa: [34, 14], hdy: 1 },           // hands on knees
    brush: { d: 150, f: [{ lean: 12, nl: [10, -4], fl: [-6, -14], na: [36, 92], fa: [-10, 6] }, { lean: 12, nl: [10, -4], fl: [-6, -14], na: [26, 64], fa: [-10, 6] }] },
    hips: { lean: 3, nl: [10, -4], fl: [-8, -14], na: [-38, 64], fa: [40, -56] },
    hold: { lean: 2, nl: [8, -2], fl: [-8, -12], na: [58, 122], fa: [52, 116] },                   // holding a sign at the chest
    point: { lean: 4, nl: [10, -4], fl: [-8, -12], na: [92, 90], fa: [6, 14] },
    serve: { lean: 2, nl: [14, -2], fl: [-14, -18], na: [-60, -25], fa: [162, 172], head: 'up', hdx: -1 },   // toss arm up, hitting arm back
    land: { lean: 16, nl: [36, -24], fl: [26, -30], na: [70, 96], fa: [-50, -24] },                // two-foot landing, arms out
    celebrate: { d: 130, f: [{ lean: 14, nl: [30, -22], fl: [20, -28], na: [-20, 70], fa: [20, 40], head: 'joy' }, { lean: 0, nl: [4, -2], fl: [-6, -14], na: [158, 168], fa: [196, 190], npt: 1, fpt: 1, head: 'joy' }] },
    dejected: { d: 300, f: [{ lean: 52, nl: [16, -6], fl: [-6, -16], na: [28, 16], fa: [22, 12] }, { lean: 54, nl: [16, -6], fl: [-6, -16], na: [28, 16], fa: [22, 12], hdy: 1 }] }
  };
  function s16Frame(pose, t) { var P = S16POSE[pose] || S16POSE.idle; if (!P.f) return [P, 0]; var i = Math.floor(Math.max(0, t || 0) / P.d) % P.f.length; return [P.f[i], i]; }
  function s16Get(look, J, pose, t, who) {
    var L = cleanLook(look, BASE_LOOK); if (!who) who = s16Who(look);
    if (L.tcw === 'headband' && L.head === 'none') L.head = 'headband'; if (L.tcw === 'wristbands' && L.wrist === 'none') L.wrist = 'wristbands';
    var B = s16Body(L, who), fr = s16Frame(pose, t), key = JSON.stringify(L) + '|' + J + '|' + tok('--line') + tok('--hair') + tok('--sk' + L.sk) + '|' + B.key + '|' + (S16POSE[pose] ? pose : 'idle') + fr[1];
    var c = S16.cache[key]; if (c) return c;
    if (++S16.n > 500) { S16.cache = {}; S16.n = 1; }
    return (S16.cache[key] = s16Draw(L, J, fr[0], B));
  }
  // place a frame with its feet centre at world (X, Y). One sprite pixel is half a world pixel; odd zooms round up so pixels stay square.
  function spr16(g, X, Y, look, J, pose, f, isEli, t, who) {
    var c = s16Get(look, J, pose, t, who), m = g.getTransform(), q = Math.abs(m.a) / 2;
    if (q > 1 && Math.abs(q - Math.round(q)) > 0.01) q = Math.ceil(q);
    g.save(); g.setTransform(q * (f > 0 ? 1 : -1), 0, 0, q * (m.d < 0 ? -1 : 1), m.a * X + m.e, m.d * Y + m.f); g.imageSmoothingEnabled = false;
    g.drawImage(c, -S16.PX, -S16.G - 1); g.restore();
    if (isEli) { var mk = Y - (S16.G + 1 - c.headTop) * q / Math.abs(m.a) - 4; g.fillStyle = tok('--sand'); g.fillRect(X - 1, Math.round(mk), 3, 1); g.fillRect(X, Math.round(mk) + 1, 1, 1); }
  }
  // wardrobe close-ups: a 16x16 sprite-pixel window around the head, the torso or the hips
  function s16Crop(cv, look, J, f, part, who) {
    var c = s16Get(look, J, part === 't' ? 'setx' : part === 'l' ? 'ready' : 'idle', 0, who), g = cv.getContext('2d'), n = 16, sc = cv.width / n;   // arms up to show the top, legs apart to show the bottoms
    var cx = part === 'h' ? c.headX : c.hipX, cy = part === 'h' ? c.headTop + 5 : part === 't' ? c.headTop + 18 : c.hipY + 5;
    g.save(); g.setTransform(f < 0 ? -1 : 1, 0, 0, 1, f < 0 ? cv.width : 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(c, Math.round(cx - n / 2), Math.round(cy - n / 2), n, n, 0, 0, n * sc, n * sc); g.restore();
  }
  // ---- Sprite gallery: open game/index.html#sprites (or Options > Sprite gallery). Every pose and wardrobe option drawn at once,
  // plus PNG export / import for hairstyles, headwear and faces. tools/sprite-sheet.js and tools/sprite-png.js drive it from the command line.
  // The address keeps the view: #sprites/<section>/<zoom>/<look JSON>, e.g. #sprites/hair/8/{"top":"jersey"}
  var SG = { sec: 'poses', z: 6, J: '#E2574A', anim: false, classic: false, look: {}, kind: 'hair', name: 'short', imp: null, t0: 0 };
  var SG_SECS = ['poses', 'bodies'].concat(Object.keys(LOOKS)).concat(['png']);
  var SG_NEED = { lens: { glasses: 'sunglasses' }, footc: { feet: 'shoes' }, headc: { head: 'cap' }, gearc: { head: 'headband', wrist: 'wristbands', knee: 'knee pads' } };
  var SG_J = { red: '#E2574A', blue: '#3A7BD5', green: '#3FA34D', gold: '#E8B33A', purple: '#8A5CC7', black: '#2B2B2B', white: '#F4F4F4' };
  // PNG colors for each letter. Draw with exactly these colors; anything else is matched to the nearest one.
  var SG_PAL = {
    hair: { h: ['#8B5A2B', 'hair'], H: ['#C8945A', 'hair light'], D: ['#55311A', 'hair shadow'], g: ['#E2574A', 'hair tie (headwear color)'], z: ['#C9A27E', 'shaved'], Z: ['#9A7556', 'shaved shadow'], S: ['#FFE9CF', 'scalp shine'] },
    hat: { g: ['#3A7BD5', 'headwear color'], G: ['#22508F', 'shadow'], L: ['#86B6F2', 'light'], w: ['#FFFFFF', 'white'], k: ['#F2C14E', 'gold'], m: ['#D0D0D0', 'mesh'], n: ['#8C8C8C', 'mesh shadow'] },
    head: { s: ['#E3B089', 'skin'], S: ['#F4D2B0', 'skin light'], d: ['#B98259', 'skin shadow'], m: ['#8C4636', 'mouth'], e: ['#241A14', 'eye'], w: ['#FFFFFF', 'eye white'], b: ['#4A2C17', 'brow'] }
  };
  var SG_O = 10, SG_N = 32;   // template: 32x32 PNG, the 12x12 head box starts at (10, 10)
  function sgStore(kind) { return kind === 'hat' ? S16HAT : kind === 'head' ? S16HEAD : S16HAIR; }
  function sgPieces(kind, v) { return kind === 'hat' ? [v[1]] : kind === 'head' ? [[0, 0, v]] : v; }
  function sgTemplate(kind, name) {
    var cv = document.createElement('canvas'); cv.width = cv.height = SG_N; var g = cv.getContext('2d');
    var dot = function (rows, ox, oy, pal) { rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) { var p = pal[r.charAt(x)]; if (p) { g.fillStyle = p[0]; g.fillRect(SG_O + ox + x, SG_O + oy + y, 1, 1); } } }); };
    if (kind !== 'head') { g.globalAlpha = 0.3; dot(S16HEAD.fwd, 0, 0, SG_PAL.head); g.globalAlpha = 1; }   // faint guide head; ignored on import
    var v = sgStore(kind)[name]; if (v) sgPieces(kind, v).forEach(function (pc) { dot(pc[2], pc[0], pc[1], SG_PAL[kind]); });
    return cv;
  }
  function sgQ(s) { return /^[a-z]+$/.test(s) ? s : "'" + s + "'"; }
  // read a PNG back into letter rows. Pixels under half opacity are empty.
  function sgRead(kind, name, img) {
    var cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; var g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    var d = g.getImageData(0, 0, cv.width, cv.height).data, P = SG_PAL[kind], keys = Object.keys(P), rgb = keys.map(function (k) { return rgbOf(P[k][0]); });
    var grid = [], off = 0, offAt = [], x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, x, y, warn = [];
    for (y = 0; y < cv.height; y++) { var row = ''; for (x = 0; x < cv.width; x++) {
      var i = (y * cv.width + x) * 4; if (d[i + 3] < 128) { row += '.'; continue; }
      var best = 0, bd = 1e9; rgb.forEach(function (c, j) { var e = (c[0] - d[i]) * (c[0] - d[i]) + (c[1] - d[i + 1]) * (c[1] - d[i + 1]) + (c[2] - d[i + 2]) * (c[2] - d[i + 2]); if (e < bd) { bd = e; best = j; } });
      if (bd > 1600) { off++; if (offAt.length < 4) offAt.push('(' + x + ', ' + y + ')'); } row += keys[best]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    } grid.push(row); }
    if (cv.width !== SG_N || cv.height !== SG_N) warn.push('The image is ' + cv.width + 'x' + cv.height + '; the template is ' + SG_N + 'x' + SG_N + ', with the head box at (' + SG_O + ', ' + SG_O + '). Positions assume the template.');
    if (off) warn.push(off + ' pixel' + (off > 1 ? 's were' : ' was') + ' not one of the palette colors and got the nearest one: ' + offAt.join(' ') + (off > offAt.length ? ' ...' : '') + '.');
    if (x1 < 0) return { err: 'The image has no opaque pixels.' };
    var rows, val, code;
    if (kind === 'head') {
      if (x0 < SG_O || y0 < SG_O || x1 > SG_O + 11 || y1 > SG_O + 11) warn.push('Some pixels fall outside the 12x12 head box and were dropped.');
      rows = []; for (y = SG_O; y < SG_O + 12; y++) rows.push((grid[y] || '').substr(SG_O, 12).replace(/^$/, '............'));
      val = rows; code = '    ' + sgQ(name) + ": ['" + rows.join("', '") + "'],";
    } else {
      rows = []; for (y = y0; y <= y1; y++) rows.push(grid[y].substring(x0, x1 + 1).replace(/\.+$/, '') || '.');
      var pc = [x0 - SG_O, y0 - SG_O, rows], old = sgStore(kind)[name];
      val = kind === 'hat' ? [old ? old[0] : 4, pc] : [pc];
      code = '    ' + sgQ(name) + ': ' + (kind === 'hat' ? '[' + val[0] + ', ' : '[') + '[' + pc[0] + ', ' + pc[1] + ", ['" + rows.join("', '") + "']]],";
    }
    return { code: code, val: val, warn: warn };
  }
  function sgItems() {
    var base = Object.assign({}, BASE_LOOK, SG_NEED[SG.sec] || {}, SG.look), out = [];
    if (SG.sec === 'poses') Object.keys(S16POSE).forEach(function (p) { out.push({ l: p, look: base, pose: p }); });
    else if (SG.sec === 'bodies') ['m', 'f'].forEach(function (g) { ['lean', 'average', 'athletic', 'sturdy'].forEach(function (b) { [150, 165, 180, 195, 210].forEach(function (h) { out.push({ l: g + ' ' + h + ' ' + b, look: base, pose: 'idle', who: { g: g, bd: { h: h, build: b } } }); }); }); });
    else if (SG.sec === 'png') {
      var L = Object.assign({}, base); if (SG.kind === 'hair') L.hair = SG.name; else if (SG.kind === 'hat') L.head = SG.name;
      var ps = SG.kind === 'head' ? ({ fwd: ['idle', 'ready', 'point'], up: ['set', 'jump', 'serve'], shut: ['swing1', 'dive'], joy: ['flex', 'five', 'celebrate'] })[SG.name] || ['idle'] : ['idle', 'ready', 'set', 'run', 'dive', 'celebrate'];
      [false, true].forEach(function (sw) { if (sw && !SG.imp) return; ps.forEach(function (p) { out.push({ l: (sw ? 'new ' : 'now ') + p, look: L, pose: p, swap: sw }); }); });
    } else if (LOOKS[SG.sec]) LOOKS[SG.sec].forEach(function (v) { var L2 = Object.assign({}, base); L2[SG.sec] = v; out.push({ l: String(v), look: L2, pose: SG.look.pose || 'idle' }); });
    return out;
  }
  function sgDraw() {
    var cv = $('sgCv'); if (!cv) return;
    clearTimeout(SG.tm); if (SG.anim) SG.tm = setTimeout(sgDraw, 60);
    var items = sgItems(), Z = SG.z, CW = 38, CH = 38, per = SG.classic ? 2 : 1, LH = 16, cw = CW * per * Z, ch = CH * Z + LH;
    var cols = Math.max(1, Math.floor((Math.max(320, document.documentElement.clientWidth) - 24) / cw)), rows;
    if (SG.sec === 'png') { var nNow = items.filter(function (it) { return !it.swap; }).length; cols = Math.min(cols, nNow); }   // before and after on their own rows
    rows = Math.max(1, Math.ceil(items.length / cols));
    if (cv.width !== cols * cw || cv.height !== rows * ch) { cv.width = cols * cw; cv.height = rows * ch; }
    var g = cv.getContext('2d'), t = SG.anim ? Date.now() - SG.t0 : 0, keep = C.scene, st = sgStore(SG.kind), orig = st[SG.name];
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#E7C27D'; g.fillRect(0, 0, cv.width, cv.height);
    if (SG.sec === 'png') S16.cache = {};
    items.forEach(function (it, i) {
      var ox = (i % cols) * cw, oy = Math.floor(i / cols) * ch;
      if (it.swap) { st[SG.name] = SG.imp.val; S16.cache = {}; }
      g.setTransform(Z, 0, 0, Z, ox, oy); g.imageSmoothingEnabled = false;
      spr16(g, CW / 2, CH - 3, it.look, SG.J, it.pose, 1, false, t, it.who || null);
      if (SG.classic) { C.scene = Object.assign({}, keep, { chars: 'classic' }); try { sprite(g, CW * 1.5, CH - 3, it.look, SG.J, null, it.pose, 1, false, t, it.who || null); } catch (e) {} C.scene = keep; }
      if (it.swap) { st[SG.name] = orig; S16.cache = {}; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(58,42,16,.25)'; g.fillRect(ox, oy + CH * Z - 1, cw, 1);
      g.fillStyle = '#3A2A10'; g.font = '12px monospace'; g.fillText(it.l, ox + 4, oy + CH * Z + 12);
    });
  }
  function sgHash() { try { history.replaceState(null, '', '#sprites/' + SG.sec + '/' + SG.z + (Object.keys(SG.look).length ? '/' + encodeURIComponent(JSON.stringify(SG.look)) : '')); } catch (e) {} }
  function sgSel(id, opts, cur, lbl) { return '<label class="field"><span class="label">' + lbl + '</span><select id="' + id + '">' + opts.map(function (o) { var v = o[0] != null && typeof o === 'object' ? o : [o, o]; return '<option value="' + esc(String(v[0])) + '"' + (String(v[0]) === String(cur) ? ' selected' : '') + '>' + esc(String(v[1])) + '</option>'; }).join('') + '</select></label>'; }
  function sgPngHtml() {
    if (SG.sec !== 'png') return '';
    var P = SG_PAL[SG.kind];
    return '<div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap;margin:8px 0">' +
      sgSel('sgKind', [['hair', 'Hairstyle'], ['hat', 'Headwear'], ['head', 'Face']], SG.kind, 'Part') + sgSel('sgName', Object.keys(sgStore(SG.kind)), SG.name, 'Style') +
      '<button type="button" class="btn ghost" id="sgExp">Download PNG</button><label class="btn ghost" style="cursor:pointer">Load PNG<input type="file" accept="image/png" id="sgFile" hidden></label></div>' +
      '<div class="row" style="gap:10px;flex-wrap:wrap;margin:4px 0">' + Object.keys(P).map(function (k) { return '<span class="mini" style="display:inline-flex;gap:4px;align-items:center"><i style="display:inline-block;width:14px;height:14px;border:1px solid #0006;background:' + P[k][0] + '"></i><b>' + k + '</b> ' + P[k][1] + ' ' + P[k][0] + '</span>'; }).join('') + '</div>' +
      (SG.imp ? (SG.imp.err ? '<div class="mini">' + esc(SG.imp.err) + '</div>' : (SG.imp.warn.length ? '<div class="mini">' + esc(SG.imp.warn.join(' ')) + '</div>' : '') +
        '<textarea id="sgCode" readonly rows="3" style="width:100%;font:12px monospace">' + esc(SG.imp.code) + '</textarea><button type="button" class="btn ghost" id="sgCopy">Copy code</button>') : '');
  }
  function sgUi() {
    var secs = SG_SECS.map(function (k) { return [k, k === 'poses' ? 'Poses' : k === 'bodies' ? 'Height and build' : k === 'png' ? 'PNG export / import' : LOOKL[k] || k]; });
    $('sgBar').innerHTML = '<button type="button" class="btn ghost" id="sgBack">&#9664; Game</button>' + sgSel('sgSec', secs, SG.sec, 'Show') +
      sgSel('sgZ', [[2, '1x'], [4, '2x'], [6, '3x'], [8, '4x'], [12, '6x']], SG.z, 'Zoom') + sgSel('sgJ', Object.keys(SG_J).map(function (k) { return [SG_J[k], k]; }), SG.J, 'Team color') +
      '<label class="field"><span class="label">Look (JSON)</span><input id="sgLook" style="width:16em;font:12px monospace" value="' + esc(Object.keys(SG.look).length ? JSON.stringify(SG.look) : '') + '" placeholder=\'{"hair":"bun","pose":"set"}\'></label>' +
      '<label class="row" style="gap:4px"><input type="checkbox" id="sgAnim"' + (SG.anim ? ' checked' : '') + '>Animate</label><label class="row" style="gap:4px"><input type="checkbox" id="sgCl"' + (SG.classic ? ' checked' : '') + '>Classic beside</label>';
    $('sgPng').innerHTML = sgPngHtml();
  }
  function sgImport(dataUrl) {
    return new Promise(function (ok) {
      var im = new Image(); im.onload = function () { SG.imp = sgRead(SG.kind, SG.name, im); if (SG.imp.err) SG.imp.val = null; sgUi(); sgDraw(); ok(SG.imp); };
      im.onerror = function () { SG.imp = { err: 'That file is not a readable PNG.', warn: [] }; sgUi(); sgDraw(); ok(SG.imp); }; im.src = dataUrl;
    });
  }
  function spriteGallery() {
    var m = /^#sprites(?:\/([^\/]*))?(?:\/(\d+))?(?:\/(.*))?$/.exec(location.hash) || [];
    if (SG_SECS.indexOf(m[1]) >= 0) SG.sec = m[1]; if (m[2]) SG.z = clamp(Math.round(+m[2] / 2) * 2, 2, 12);
    if (m[3]) try { SG.look = JSON.parse(decodeURIComponent(m[3])) || {}; } catch (e) {}
    SG.t0 = Date.now(); document.body.style.overflow = 'hidden';
    var d = document.createElement('div'); d.id = 'sgRoot'; d.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto;padding:10px;background:var(--bg,#FFF8E7)';
    d.innerHTML = '<div class="row" id="sgBar" style="gap:8px;align-items:flex-end;flex-wrap:wrap"></div><div id="sgPng"></div><canvas id="sgCv" style="display:block;margin-top:8px;image-rendering:pixelated"></canvas>';
    document.body.appendChild(d); sgUi(); sgDraw();
    d.addEventListener('change', function (e) {
      var id = e.target.id, v = e.target.value;
      if (id === 'sgSec') { SG.sec = v; SG.imp = null; } else if (id === 'sgZ') SG.z = +v; else if (id === 'sgJ') SG.J = v;
      else if (id === 'sgAnim') { SG.anim = e.target.checked; SG.t0 = Date.now(); } else if (id === 'sgCl') SG.classic = e.target.checked;
      else if (id === 'sgLook') { try { SG.look = v.trim() ? JSON.parse(v) : {}; e.target.style.outline = ''; } catch (x) { e.target.style.outline = '2px solid #E2574A'; return; } }
      else if (id === 'sgKind') { SG.kind = v; SG.name = Object.keys(sgStore(v))[0]; SG.imp = null; } else if (id === 'sgName') { SG.name = v; SG.imp = null; }
      else if (id === 'sgFile') { var f = e.target.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { sgImport(r.result); }; r.readAsDataURL(f); return; }
      else return;
      sgHash(); if (id !== 'sgLook') sgUi(); sgDraw();
    });
    d.addEventListener('click', function (e) {
      var id = e.target.id;
      if (id === 'sgBack') { try { history.replaceState(null, '', location.pathname + location.search); } catch (x) {} location.reload(); }
      else if (id === 'sgExp') { var a = document.createElement('a'); a.href = sgTemplate(SG.kind, SG.name).toDataURL('image/png'); a.download = SG.kind + '-' + SG.name.replace(/ /g, '-') + '.png'; document.body.appendChild(a); a.click(); a.remove(); }
      else if (id === 'sgCopy') { var ta = $('sgCode'); ta.select(); try { navigator.clipboard.writeText(ta.value); } catch (x) { document.execCommand('copy'); } }
    });
    window.addEventListener('resize', sgDraw);
    // for tools/sprite-png.js
    window.spriteTools = {
      exportPng: function (kind, name) { return sgStore(kind)[name] ? sgTemplate(kind, name).toDataURL('image/png') : null; },
      importPng: function (kind, name, dataUrl) { SG.sec = 'png'; SG.kind = kind; SG.name = name; SG.imp = null; return sgImport(dataUrl); },
      names: function (kind) { return Object.keys(sgStore(kind)); }
    };
  }

  // ---------- atlas test (Visuals > Characters > atlas (test)): the approved master-body frames from art/chatgpt-pilot/master-atlas.png ----------
  // Match view players only. One gray body in 48x48 cells (feet on row 37), recolored to the team color; no clothes, hair or body sizes yet.
  // ATLP maps each game pose to [ms per frame, "col,row ..."] cells; built from master-atlas.json.
  var ATLP = { idle: [300, '0,0 1,5 2,5 3,5'], ready: [220, '1,0 2,0'], run: [60, '6,3 7,3 0,4 1,4 2,4 3,4'], shuffle: [110, '5,4 6,4 7,4 0,5'], pass: [0, '3,0'], passx: [0, '4,0'], set: [0, '5,0'], setx: [0, '6,0'], block: [0, '2,3'], jump: [0, '3,3'], astepA: [0, '1,1'], astepB: [0, '2,1'], load: [0, '3,1'], plant: [0, '4,1'], rise: [0, '5,1'], cock: [0, '6,1'], bow: [0, '7,1'], whip: [0, '0,2'], contact: [0, '1,2'], swing1: [0, '2,2'], swing1b: [0, '3,2'], swing2: [0, '4,2'], swing: [0, '3,2'], poke: [0, '7,2'], rollh: [0, '0,3'], cutp: [0, '1,3'], lunge: [0, '7,0'], diveF: [0, '4,4'], dive: [0, '0,7'], kneel: [0, '5,3'], flex: [0, '6,5'], five: [0, '7,5'], knees: [0, '0,6'], hips: [0, '3,6'], point: [0, '5,6'], serve: [0, '4,3'], land: [0, '6,2'], celebrate: [0, '3,3'] };   // the jumping celebration is the turned jump; brushing sand, dejected, holding a sign and the other celebration are retired
  var ATS = { img: null, ok: false, sheets: {}, n: 0, src: 'data:image/png;base64,...(cut)...' };
  function atlOn() { return scene().chars === 'atlas (test)'; }
  function atlSheet(J) {
    if (!ATS.img) { ATS.img = new Image(); ATS.img.onload = function () { ATS.ok = true; }; ATS.img.src = ATS.src; }
    if (!ATS.ok) return null;
    var key = J + '|' + tok('--line'), c = ATS.sheets[key]; if (c) return c;
    if (++ATS.n > 40) { ATS.sheets = {}; ATS.n = 1; }
    c = document.createElement('canvas'); c.width = ATS.img.width; c.height = ATS.img.height;
    var x = c.getContext('2d'); x.drawImage(ATS.img, 0, 0);
    var d = x.getImageData(0, 0, c.width, c.height), p = d.data, map = {};
    var to = [tok('--line'), shade(J, 0.55), shade(J, 0.74), J, mixC(J, '#FFFFFF', 0.45)];
    ['#1b2340', '#535363', '#74747f', '#a4a4b0', '#d4d4dc'].forEach(function (h, i) { map[rgbOf(h).join(',')] = rgbOf(to[i]); });
    for (var i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; var m = map[p[i] + ',' + p[i + 1] + ',' + p[i + 2]]; if (m) { p[i] = m[0]; p[i + 1] = m[1]; p[i + 2] = m[2]; } }
    x.putImageData(d, 0, 0); return (ATS.sheets[key] = c);
  }
  // draws the frame with its feet centre at world (X, Y), as tall as this player's 16-bit sprite; false until the image has loaded
  function sprAtlas(g, X, Y, J, pose, f, isEli, t, look, who) {
    var sh = atlSheet(J); if (!sh) return false;
    var h16 = S16.G + 1 - s16Get(look, J, 'idle', 0, who).headTop;   // this player's 16-bit height in sprite pixels; the atlas idle is 32 tall
    var P = ATLP[pose] || ATLP.idle, cells = P[1].split(' '), k = P[0] ? Math.floor(Math.max(0, t || 0) / P[0]) % cells.length : 0, cr = cells[k].split(',');
    var m = g.getTransform(), q = Math.abs(m.a) / 2 * h16 / 32;   // canvas pixels per atlas pixel: the player's real 16-bit height (not a whole number, so a few pixels come out a canvas pixel wider)
    g.save(); g.setTransform(q * (f > 0 ? 1 : -1), 0, 0, q * (m.d < 0 ? -1 : 1), m.a * X + m.e, m.d * Y + m.f); g.imageSmoothingEnabled = false;
    g.drawImage(sh, +cr[0] * 48, +cr[1] * 48, 48, 48, -25, -38, 48, 48); g.restore();
    if (isEli) { var mk = Y - 32 * q / Math.abs(m.a) - 4; g.fillStyle = tok('--sand'); g.fillRect(X - 1, Math.round(mk), 3, 1); g.fillRect(X, Math.round(mk) + 1, 1, 1); }
    return true;
  }
