  /* ================= BODY (v106): height, reach, jump, strength, speed, conditioning, weight ================= */
  // Net heights are fixed by the rules: men's 2.43 m, women's 2.24 m; youth play lower (12U 2.13 m, 14U 2.24 m). Coed uses the men's net.
  var NETS = { m: 243, f: 224 };
  function netOf(g, age) { if (age != null && age <= 12) return 213; if (age != null && age <= 14) return 224; return NETS[g === 'f' ? 'f' : 'm']; }
  var UNITS = 'imp'; try { if (localStorage.getItem('eli-units') === 'met') UNITS = 'met'; } catch (e) {}
  function fLen(cm, small) { if (cm == null || !isFinite(cm)) return '-'; if (UNITS === 'met') return small ? Math.round(cm) + ' cm' : (cm / 100).toFixed(2) + ' m'; var i = Math.round(cm / 2.54); if (small) return i + '"'; return Math.floor(i / 12) + "'" + (i % 12) + '"'; }
  function fSgn(cm) { return (cm >= 0 ? '+' : '-') + fLen(Math.abs(cm), true); }
  function fWt(kg) { return UNITS === 'met' ? Math.round(kg) + ' kg' : Math.round(kg * 2.20462) + ' lb'; }
  function bpk(a) { return a[Math.floor(rnd() * a.length)]; }
  function gauss(sd) { return (rnd() + rnd() + rnd() + rnd() - 2) * sd * 1.22; }
  // share of adult height reached at an age (girls; boys finish about two years later)
  var GROW_F = [[10, 0.84], [11, 0.885], [12, 0.93], [12.5, 0.95], [13, 0.965], [13.5, 0.977], [14, 0.986], [15, 0.995], [16, 0.999], [17, 1]];
  function growF(a, g) { if (g === 'm') a -= 2; if (a >= 17) return 1; if (a <= 10) return 0.84; for (var i = 1; i < GROW_F.length; i++) if (a < GROW_F[i][0]) { var A = GROW_F[i - 1], B = GROW_F[i]; return A[1] + (B[1] - A[1]) * (a - A[0]) / (B[0] - A[0]); } return 1; }
  function matF(a) { return a >= 19 ? 1 : a <= 12 ? 0.62 : 0.62 + (a - 12) * 0.38 / 7; }           // how much of an adult's jump and strength a growing body has
  function ageCapF(a) { return a <= 28 ? 1 : a <= 30 ? 1 - (a - 28) * 0.004 : Math.max(0.6, 0.992 - (a - 30) * 0.011); }   // athletic prime, then a slow fade
  function ageGainF(a) { return a < 14 ? 1.3 : a < 18 ? 1.2 : a < 23 ? 1.05 : a < 29 ? 1 : a < 33 ? 0.8 : a < 38 ? 0.65 : 0.5; }
  var BMI = { m: { lean: 21, average: 23, athletic: 24, sturdy: 27 }, f: { lean: 19.5, average: 21.5, athletic: 22.5, sturdy: 25 } };
  var BUILDL = { lean: 'Lean', average: 'Average', athletic: 'Athletic', sturdy: 'Sturdy' };
  var BUILDD = { lean: 'Light and quick. Handles heat best, less raw power.', average: 'In the middle on everything.', athletic: 'More muscle for the frame: power without much speed cost.', sturdy: 'Heavy and strong: the most power, but slower in sand and wilts in heat unless strength keeps up.' };
  function wtIdeal(h, g, build) { return (BMI[g === 'f' ? 'f' : 'm'][build] || 22.5) * Math.pow(h / 100, 2); }
  // a typical player of this level, gender and age: the yardstick every advantage is measured against
  function refBody(g, tv, age) {
    var f = g === 'f', t = Math.max(0, (tv == null ? 5 : tv) - 2), gf = age != null ? growF(age, g) : 1, mf = age != null ? matF(age) : 1;
    var h = (f ? 165 + 1.8 * t : 177 + 1.9 * t) * gf;
    return { g: f ? 'f' : 'm', h: h, reach: h * 1.33, vj: (f ? 40 + 2.2 * t : 54 + 2.6 * t) * mf, str: clamp((f ? 38 : 48) + 3 * t, 5, 95) * mf, spd: clamp(45 + 3.5 * t, 5, 92) * (0.75 + 0.25 * mf), cond: clamp(45 + 3 * t, 5, 92), wt: wtIdeal(h, f ? 'f' : 'm', 'average'), build: 'average' };
  }
  function sandK(b) { return 0.8 + 0.1 * clamp(b.spd || 50, 0, 100) / 100; }   // a sand jump is lower than a hard-court one; sand work narrows the gap
  function bodyStats(b) {
    var wi = wtIdeal(b.h, b.g, b.build || 'average'), w = b.wt || wi;
    var relS = b.str * Math.sqrt(wi / w), absS = b.str * Math.pow(w / wi, 0.3);
    var spdE = b.spd - Math.max(0, (w - wi) * 0.9 - Math.max(0, b.str - 50) * 0.15);
    var sj = b.vj * sandK(b) * (1 - (b.legF || 0));
    return { relS: relS, absS: absS, spdE: spdE, sj: sj, touch: b.reach + sj, touchHard: b.reach + b.vj, pow: 0.6 * absS + 0.4 * clamp((sj - 15) * 1.8, 0, 100), wi: wi };
  }
  // what a body is worth in a match, compared with a typical player at this level
  function bodyMods(b, net, ref, refNet, hot) {
    var S = bodyStats(b), R = bodyStats(ref), up = (S.touch - net) - (R.touch - refNet), dp = S.pow - R.pow, ds = S.spdE - R.spdE;
    var heat = hot ? (b.build === 'lean' ? 1.15 : b.build === 'sturdy' ? 1.55 : 1.35) : 1;
    return { hit: clamp(up / 9, -4.5, 4.5) + clamp(dp / 18, -2.5, 2.5), block: clamp(up / 7, -5.5, 5.5), _dv: clamp(ds / 12, -4, 4), pass: clamp(ds / 24, -1.8, 1.8), set: clamp(ds / 36, -1.2, 1.2), serve: clamp(dp / 36, -1.2, 1.2) + clamp(up / 36, -0.9, 0.9), pw: clamp(dp / 4.5, -11, 11), fr: 0.036 * (1.35 - clamp(b.cond, 0, 100) / 100) * heat, up: up };
  }
  function genBody(g, tv, age, build) {
    var R = refBody(g, tv, age), b = { v: 1, g: R.g, build: build || bpk(['average', 'average', 'lean', 'athletic', 'athletic', 'sturdy']) };
    b.h = Math.round(R.h + gauss(g === 'f' ? 5.5 : 6)); b.reach = Math.round(b.h * (1.33 + gauss(0.012)));
    b.vj = Math.max(12, Math.round(R.vj + gauss(7))); b.str = clamp(Math.round(R.str + gauss(10)), 5, 99); b.spd = clamp(Math.round(R.spd + gauss(9)), 5, 99); b.cond = clamp(Math.round(R.cond + gauss(10)), 5, 99);
    b.wt = Math.round(wtIdeal(b.h, b.g, b.build) * (1 + gauss(0.04)) * 10) / 10;
    return b;
  }
  function guessG(m) { if (!m) return 'm'; if (m.g === 'f' || m.g === 'm') return m.g; if (m.id === 'mirali' || m.id === 'velori') return 'f'; if (m.id === 'tavren' || m.id === 'corven') return 'm'; var h = m.look && m.look.hair; return ['long', 'ponytail', 'bun', 'braids', 'pigtails', 'high ponytail', 'space buns', 'bob', 'wavy'].indexOf(h) >= 0 ? 'f' : 'm'; }
  function cleanBody(b, g) {
    if (!b || typeof b !== 'object' || !isFinite(+b.h)) return null;
    var o = { v: 1, g: b.g === 'f' ? 'f' : b.g === 'm' ? 'm' : (g || 'm') };
    o.h = clamp(+b.h, 120, 230); o.reach = clamp(+b.reach || o.h * 1.33, 150, 310); o.vj = clamp(+b.vj || 45, 10, 110);
    ['str', 'spd', 'cond'].forEach(function (k) { o[k] = clamp(isFinite(+b[k]) ? +b[k] : 50, 1, 100); });
    o.build = BUILDL[b.build] ? b.build : 'average'; o.wt = clamp(+b.wt || wtIdeal(o.h, o.g, o.build), 25, 180);
    if (b.cap && typeof b.cap === 'object') { o.cap = {}; ['vj', 'str', 'spd'].forEach(function (k) { if (isFinite(+b.cap[k])) o.cap[k] = +b.cap[k]; }); }
    ['adultH', 'mpH', 'rr', 'legF', 'spurt'].forEach(function (k) { if (isFinite(+b[k])) o[k] = +b[k]; });
    if (b.est && typeof b.est === 'object') o.est = { reach: !!b.est.reach, vj: !!b.est.vj };
    return o;
  }
  function eliBodyDefault() {
    var h = 175, wt = REAL && REAL.wt ? REAL.wt : 75, b = { v: 1, g: 'm', h: h, reach: Math.round(h * 1.33 * 10) / 10, vj: 45, str: 48, spd: 55, cond: 55, wt: wt, build: 'lean', est: { reach: true } };
    b.cap = { vj: Math.round(b.vj / 0.85 + 4), str: 72, spd: 68 }; return b;
  }
  // a body for an old Lily save, from her wardrobe height and build (asked once to confirm)
  function cmBodyGuess(c) {
    var L = c.look || {}, adult = L.height === 'tall' ? 180 : L.height === 'short' ? 166 : 172, a = c.age || 12, gf = growF(a, 'f'), mf = matF(a);
    var b = { v: 1, g: 'f', adultH: adult, mpH: adult, rr: 1.33, h: Math.round(adult * gf * 10) / 10, build: L.body === 'lean' || L.body === 'sturdy' || L.body === 'athletic' ? L.body : 'average' };
    b.reach = Math.round(b.h * b.rr * 10) / 10; b.cap = { vj: 50, str: 60, spd: 74 };
    var hitF = clamp(((c.s && c.s.hit) || 30) / 60, 0.5, 1.2);
    b.vj = Math.round(b.cap.vj * mf * 0.85 * hitF); b.str = Math.round(clamp(30 + (a - 12) * 3, 20, 60)); b.spd = Math.round(clamp(40 + (a - 12) * 2.5 + (((c.s && c.s.def) || 40) - 45) * 0.4, 25, 80)); b.cond = 55;
    b.wt = Math.round(wtIdeal(b.h, 'f', b.build) * 10) / 10; return b;
  }
  // a new Lily: her parents, her background, her build
  var PAST_BG = { none: ['Not especially sporty', {}], run: ['Runners', { spd: 7, cond: 8 }], jump: ['Hoops and high jump', { vj: 5 }], lift: ['Strength sports', { str: 9 }], vb: ['Volleyball family', { vj: 2, ski: { pass: 2, set: 2 } }] };
  var PAST_KID = { none: ['Nothing organized', {}, 'More time for the backyard. A clean slate.'], gym: ['Gymnastics', { ski: { def: 2, mental: 2 }, spd: 3 }, 'Body control, fearless dives.'], soccer: ['Soccer', { spd: 5, cond: 6, ski: { def: 1 } }, 'Quick feet and a big engine.'], hoops: ['Basketball', { vj: 3, ski: { hit: 2, block: 1 } }, 'Jumping, timing, reading the ball off the rim.'], swim: ['Swimming', { cond: 8, ski: { serve: 1 } }, 'Shoulders and lungs.'], dance: ['Dance', { ski: { set: 2, mental: 2 }, spd: 2 }, 'Footwork, rhythm and nerves on a stage.'] };
  function cmBodyNew(P) {
    var mp = (P.mom + P.dad) / 2 - 6.5, adult = Math.round((mp + gauss(4.3)) * 10) / 10, bg = (PAST_BG[P.bg] || PAST_BG.none)[1], kd = (PAST_KID[P.kid] || PAST_KID.none)[1];
    var b = { v: 1, g: 'f', adultH: adult, mpH: Math.round(mp * 10) / 10, rr: Math.round((1.33 + gauss(0.01)) * 1000) / 1000, build: BUILDL[P.build] ? P.build : bpk(['average', 'lean', 'athletic']) };
    b.h = Math.round(adult * growF(12, 'f') * 10) / 10; b.reach = Math.round(b.h * b.rr * 10) / 10;
    b.cap = { vj: Math.round(52 + gauss(6) + (bg.vj || 0) + (kd.vj || 0) + (b.build === 'athletic' ? 2 : b.build === 'sturdy' ? -2 : 0)), str: Math.round(clamp(56 + gauss(9) + (bg.str || 0) + (b.build === 'sturdy' ? 6 : b.build === 'athletic' ? 3 : b.build === 'lean' ? -4 : 0), 30, 92)), spd: Math.round(clamp(72 + gauss(7) + (bg.spd || 0) + (kd.spd || 0) + (b.build === 'lean' ? 3 : b.build === 'sturdy' ? -5 : 0), 45, 97)) };
    b.vj = Math.round(b.cap.vj * 0.58); b.str = Math.round(clamp(20 + gauss(4) + (bg.str || 0) * 0.4, 8, 40)); b.spd = Math.round(clamp(38 + gauss(5) + (bg.spd || 0) * 0.5 + (kd.spd || 0), 20, 60)); b.cond = Math.round(clamp(40 + gauss(5) + (bg.cond || 0) + (kd.cond || 0), 25, 70));
    b.wt = Math.round(wtIdeal(b.h, 'f', b.build) * 10) / 10; return b;
  }
  function pastSki(P) { var o = {}; [(PAST_BG[P.bg] || PAST_BG.none)[1].ski, (PAST_KID[P.kid] || PAST_KID.none)[1].ski].forEach(function (x) { if (x) Object.keys(x).forEach(function (k) { o[k] = (o[k] || 0) + x[k]; }); }); return o; }
  // Lily's projected adult height: starts as a range around her parents and narrows as she grows
  function cmHtProj(b, age) { var f = growF(age, 'f'), pr = clamp((f - 0.93) / 0.07, 0, 1), mid = (b.mpH || b.adultH) + (b.adultH - (b.mpH || b.adultH)) * pr, half = 8.5 * (1 - pr); return { lo: mid - half, hi: mid + half, mid: mid, done: pr >= 0.999 }; }

  /* ---------- training: a weekly hours budget split across skills and body work ---------- */
  var TRS = SK.slice(), TRB = ['str', 'plyo', 'cond', 'sand', 'rec'], TRK = TRS.concat(TRB);
  var TRL = { str: 'Strength', plyo: 'Jump / plyo', cond: 'Conditioning', sand: 'Sand speed', rec: 'Recovery' };
  var TRD = { str: 'Lifting. Raises the ceiling for power and vertical. Slow to build, slow to fade.', plyo: 'Jumps, bounds and approach work. Turns strength into vertical. Big doses are hard on knees and heels.', cond: 'Intervals and long sand sessions. Fast to build, fast to lose. Pays off late in sets and on long tournament days.', sand: 'Footwork and sprints in the sand. More defensive range, and it narrows the gap between a hard-court and a sand jump.', rec: 'Mobility, stretching, sleep and soft tissue. Lowers injury risk and gives back energy. Up to 3 hours a week help; it does not count against the budget.' };
  var XMAX = 71, XHC = 6, TR_RECMAX = 3;   // recovery helps up to 3 hours a week; more does nothing, so the row stops there
  function trHe(h) { return 2.4 * (1 - Math.exp(-(h || 0) / 2.4)); }   // the first hours of anything count most
  function trNorm(t) { var o = {}; t = t || {}; TRK.forEach(function (k) { o[k] = clamp(Math.round((+t[k] || 0) * 2) / 2, 0, 15); }); return o; }
  function trLoad(t) { return TRK.reduce(function (a, k) { return a + (k === 'rec' ? 0 : t[k] || 0); }, 0); }
  function trSkH(t) { return TRS.reduce(function (a, k) { return a + (t[k] || 0); }, 0); }
  function trRound(o) { TRK.forEach(function (k) { o[k] = Math.round((o[k] || 0) * 2) / 2; }); return o; }
  // presets: starting points; every slider stays editable
  function trPreset(kind, B, weak) {
    var o = {}, sk = function (share, w) { TRS.forEach(function (k) { o[k] = B * share / 7 * (w && w[k] != null ? w[k] : 1); }); };
    if (kind === 'rest') { TRK.forEach(function (k) { o[k] = 0; }); o.rec = 2; return trRound(o); }
    if (kind === 'skill') { var w = {}; TRS.forEach(function (k) { w[k] = k === weak ? 2.8 : k === 'mental' ? 0.5 : 0.75; }); sk(0.78, w); o.str = B * 0.08; o.plyo = B * 0.04; o.cond = B * 0.05; o.sand = B * 0.05; o.rec = 1; }
    else if (kind === 'athl') { sk(0.4); o.str = B * 0.22; o.plyo = B * 0.14; o.cond = B * 0.12; o.sand = B * 0.12; o.rec = 1.5; }
    else if (kind === 'taper') { sk(0.5); o.str = 0; o.plyo = 0; o.cond = B * 0.05; o.sand = B * 0.05; o.rec = 2; }
    else { sk(0.6); o.str = B * 0.12; o.plyo = B * 0.07; o.cond = B * 0.08; o.sand = B * 0.08; o.rec = 1; }
    if (o.mental != null && kind !== 'skill') o.mental = Math.min(o.mental, B * 0.05);
    return trFit(o, B);
  }
  // a preset never plans more hours than the budget: scale it down, round to half hours, then trim the biggest rows
  function trFit(o, B) {
    var L = trLoad(o);
    if (L > B && L > 0) TRK.forEach(function (k) { if (k !== 'rec') o[k] = (o[k] || 0) * B / L; });
    trRound(o);
    while (trLoad(o) > B) {
      var big = null; TRK.forEach(function (k) { if (k !== 'rec' && (big === null || (o[k] || 0) > (o[big] || 0))) big = k; });
      if (!big || !(o[big] > 0)) break;
      o[big] -= 0.5;
    }
    return o;
  }
  // old saves: one focus skill and an intensity become an equivalent split
  function trFromOld(focus, intK, B) {
    if (intK === 'rest') return trPreset('rest', B);
    var o = trPreset(focus && focus !== 'balanced' ? 'skill' : 'bal', B, focus), m = ({ light: 0.6, normal: 1, hard: 1.45 })[intK] || 1;
    TRK.forEach(function (k) { if (k !== 'rec') o[k] *= m; }); return trRound(o);
  }
  // weeks out for an injury from this week's work: knees and ankles up to 4, shoulders and hands up to 3 (one draw)
  function trInjWeeks(R) { return R.knee >= R.shoulder ? 1 + Math.floor(rnd() * 4) : 1 + Math.floor(rnd() * 3); }
  function trTop(t) { var b = null, bh = 0, tot = trSkH(t); TRS.forEach(function (k) { if ((t[k] || 0) > bh) { bh = t[k]; b = k; } }); return !b || bh < tot * 0.3 ? 'balanced' : b; }
  function trInt(t, B) { var L = trLoad(t); return L <= 0.01 ? 'rest' : L < B * 0.75 ? 'light' : L > B * 1.2 ? 'hard' : 'normal'; }
  // what a week does: XP per skill, body changes, energy, injury risk. Pure: works on copies when previewing.
  function trCalc(o, t, ctx) {
    var B = Math.max(1, ctx.B), L = trLoad(t), Lr = L / B, bd = o.bd, rec = Math.min(TR_RECMAX, t.rec || 0), x = {}, sh = trSkH(t);
    // two kinds of diminishing returns: the first hours in a skill count most, and a body and brain only absorb so much in a week
    var heS = {}, sumHe = 0; TRS.forEach(function (k) { heS[k] = trHe(t[k]); sumHe += heS[k]; });
    var tot = XMAX * (1 - Math.exp(-sumHe / XHC));
    TRS.forEach(function (k) { var v = sumHe > 0 ? tot * (0.92 * heS[k] / sumHe + 0.08 / 7) : 0; if (ctx.asp && ctx.asp.indexOf(k) >= 0) v *= 1.1; if (ctx.spx && ctx.spx[k]) v *= ctx.spx[k]; if (bd && bd.spurt) v *= 0.92; x[k] = v; });
    var condV = bd ? bd.cond : 50, cost = 22 * Lr * (1.22 - condV / 300) + (Lr > 1 ? 40 * Math.pow(Lr - 1, 1.5) : 0) - 2.5 * rec;
    var wl = (t.plyo || 0) * 1.6 + (t.block || 0) * 0.9 + (t.hit || 0) * 0.9 + (t.serve || 0) * 0.6 + (t.str || 0) * 0.5 + (t.sand || 0) * 0.4 + (t.def || 0) * 0.3 + ((t.pass || 0) + (t.set || 0)) * 0.15 + (t.cond || 0) * 0.4;
    var mx = 0; TRK.forEach(function (k) { if (k !== 'rec' && (t[k] || 0) > mx) mx = t[k]; });
    var risk = 0.0085 * wl / (0.5 * B) * Math.exp(2 * Math.max(0, Lr - 1)) * ((ctx.energy != null ? ctx.energy : 70) < 25 ? 3 : 1) * (1 - 0.1 * rec) * ((ctx.age || 20) >= 30 ? 1.25 : 1) * (bd && bd.spurt ? 1.35 : 1) * (L > 3 && mx > L * 0.4 ? 1.3 : 1) * (ctx.riskM || 1);
    var knee = (t.plyo || 0) * 1.6 + (t.block || 0) * 0.9 + (t.sand || 0) * 0.4 + (t.str || 0) * 0.3, shoulder = (t.hit || 0) + (t.serve || 0) * 0.7 + (t.str || 0) * 0.2;
    return { x: x, cost: cost, dE: (ctx.base != null ? ctx.base : 20) - cost, risk: clamp(L > 0 ? risk : 0, 0, 0.6), L: L, B: B, over: Math.max(0, L - B), knee: knee, shoulder: shoulder, sh: sh };
  }
  // The one source for the body maths. bodyWeek() applies it; the Train screen's bodyWhy() reads the same numbers.
  // Each trait drifts toward ceiling x (lo + span x work), where work = clamp(trHe(hours) / div, 0, 1).
  var BODY_K = { str: { lo: 0.58, span: 0.42, div: 2.2, main: 'str' }, vj: { lo: 0.8, span: 0.2, div: 2.2, main: 'plyo' }, cond: { lo: 0.42, span: 0.58, div: 2.3, main: 'cond' }, spd: { lo: 0.74, span: 0.26, div: 2.2, main: 'sand' } };
  // the level this trait can reach at this age and body (vj depends on the strength b.str has right now)
  function bodyCeil(b, age, k) {
    var cF = ageCapF(age), mF = matF(age), cap = b.cap || { vj: b.vj + 6, str: b.str + 15, spd: b.spd + 10 };
    if (k === 'str') return cap.str * cF * (0.55 + 0.45 * mF);
    if (k === 'vj') return cap.vj * cF * mF * (0.76 + 0.48 * clamp(bodyStats(b).relS, 0, 100) / 100);
    if (k === 'cond') return 95 * cF;
    return cap.spd * cF * (0.8 + 0.2 * mF);
  }
  // hours that count toward a trait; noMain leaves out its own hours and keeps the small help from other work
  function bodyHrs(t, k, noMain) {
    if (k === 'str') return noMain ? 0 : t.str || 0;
    if (k === 'vj') return (noMain ? 0 : t.plyo || 0) + 0.2 * ((t.hit || 0) + (t.block || 0));
    if (k === 'cond') return (noMain ? 0 : t.cond || 0) + 0.1 * trSkH(t) + 0.4 * (t.sand || 0);
    return (noMain ? 0 : t.sand || 0) + 0.2 * ((t.def || 0) + (t.pass || 0));
  }
  function bodyWork(t, k) { return clamp(trHe(bodyHrs(t, k)) / BODY_K[k].div, 0, 1); }
  function bodyTgt(b, t, age, k) { var K = BODY_K[k]; return bodyCeil(b, age, k) * (K.lo + K.span * bodyWork(t, k)); }
  // body changes for one week of training (mutates b)
  // fr (optional, Lily's days): the part of a week this step covers, 1/7 for one day; the target is still set by the week's hours
  function bodyWeek(b, t, age, info, fr) {
    if (!b) return {};
    var d0 = { str: b.str, vj: b.vj, spd: b.spd, cond: b.cond, wt: b.wt, h: b.h }, gA = ageGainF(age), F = fr == null ? 1 : fr;
    // each trait drifts toward the level this week's work supports: no work still leaves a base, the right work reaches the ceiling
    var toward = function (k, tgt, up, down) { var d = tgt - b[k]; b[k] += d * (d > 0 ? up : down) * F; };
    toward('str', bodyTgt(b, t, age, 'str'), 0.018 * gA, 0.008);          // slow to build, slow to fade
    toward('vj', bodyTgt(b, t, age, 'vj'), 0.03 * gA, 0.015);             // strength raises the ceiling, plyos turn it into height
    toward('cond', bodyTgt(b, t, age, 'cond'), 0.08, 0.06);               // fast to build, fast to lose
    toward('spd', bodyTgt(b, t, age, 'spd'), 0.025 * gA, 0.01);           // sand speed and agility
    b.str = clamp(b.str, 3, 99); b.vj = clamp(b.vj, 10, 110); b.cond = clamp(b.cond, 5, 99); b.spd = clamp(b.spd, 5, 99);
    // heavy leg work right before an event takes the pop out of this week's jump
    var legs = (t.str || 0) * 0.6 + (t.plyo || 0); b.legF = Math.round(clamp((legs - 2.5) * 0.03, 0, 0.12) * 1000) / 1000;
    // weight drifts toward the frame plus the muscle the strength work has built (Bare's comes from his real weigh-ins once synced)
    if (!(info && info.wtFixed)) { var tgt = wtIdeal(b.h, b.g, b.build) + (b.str - 50) * 0.06; var wr = F < 1 ? 100 : 10; b.wt = Math.round((b.wt + (tgt - b.wt) * 0.06 * F) * wr) / wr; }   // a day's drift is small: kept to 0.01 kg so it adds up
    var out = {}; Object.keys(d0).forEach(function (k) { out[k] = b[k] - d0[k]; }); return out;
  }
  // Lily grows: height from her (hidden) adult target, growth spurts bring a clumsy patch and sore knees
  // height follows the growth curve toward her adult height at age a (years, with fractions); sets the growth-spurt flag.
  // Returns the growth rate in cm a year when a spurt starts, else 0. For any body with an adult height (Lily, a coach's juniors).
  function bodyGrowAt(b, a) {
    if (!b || !b.adultH) return 0;
    var h0 = b.h, h1 = b.adultH * growF(a, 'f');
    if (h1 > h0) { b.h = Math.round(h1 * 10) / 10; b.reach = Math.round(b.h * (b.rr || 1.33) * 10) / 10; }
    var rate = (h1 - h0) * 52;   // cm per year right now
    var sp = rate >= 3.5, start = sp && !b.spurt;
    b.spurt = sp ? 1 : 0;
    return start ? rate : 0;
  }
  function cmGrow(c) {
    var rate = bodyGrowAt(c.bd, c.age + ((c.week - CM_BDAY + 52) % 52) / 52);
    if (rate) cmNews('Growth spurt! Lily is shooting up (about ' + fLen(Math.max(1, rate), true) + ' a year right now). Expect a clumsy patch and some sore knees; recovery hours help.', true);
  }

  /* ---------- specializations (Lily): a picked identity with more XP, a higher cap and a unique ability ---------- */
  var SPEC = {
    eraser: { n: 'Eraser', sk: ['block'], ab: 'Read & Erase', d: 'After a hitter repeats a shot twice, her next block on that shot has a big stuff chance.' },
    hound: { n: 'Sand Hound', sk: ['def'], bd: 'spd', ab: 'Lost Cause', d: 'Chases down shanked passes and overpasses that would normally be unplayable.' },
    bruiser: { n: 'Bruiser', sk: ['hit'], bd: 'str', ab: 'Trouble Ball', d: 'Full-power swings even off bad sets: no power penalty for sets off the net, and her hard swings come in heavier.' },
    magician: { n: 'Magician', sk: ['hit', 'mental'], ab: 'No-Look', d: "Disguised shots: defenders' reading is sharply reduced against her shots." },
    sniper: { n: 'Sniper', sk: ['serve'], ab: 'Target Lock', d: 'Serving the same passer builds pressure that compounds their pass errors.' },
    wind: { n: 'Wind Whisperer', sk: ['serve', 'pass'], ab: 'Wind Whisperer', d: 'Wind boosts her serves and barely affects her passing.' },
    qb: { n: 'Quarterback', sk: ['set'], ab: 'Perfect Feed', d: "Her sets boost her partner's hitting and cut their errors." },
    bedrock: { n: 'Bedrock', sk: ['pass'], ab: 'Lockdown', d: 'Serves at her lose bite, so opponents start serving her partner instead.' },
    thief: { n: 'Momentum Thief', sk: ['mental'], ab: 'Steal', d: 'After the other team scores three straight, she gets a boost and their momentum resets.' },
    lungs: { n: 'Iron Lungs', bd: 'cond', ab: 'Third-Set Legs', d: 'No fatigue penalty late in matches or on long tournament days.', pas: true },
    pogo: { n: 'Pogo', bd: 'vj', ab: 'Double Up', d: 'No reach penalty on a quick second jump (block, then transition attack).', pas: true }
  };
  var SPK = Object.keys(SPEC), TIERM = [0, 1, 1.5, 1.9], ROMAN = ['', 'I', 'II', 'III'];
  var SPEC_T = [41, 51, 63];   // skill needed for a pick at 16, in college, as a first-year pro
  var SPEC_TB = { cond: [74, 82, 89], vj: [34, 44, 51] };
  function specVal(c, k) {
    var S = SPEC[k], b = c.bd || {};
    if (k === 'lungs') return b.cond || 0; if (k === 'pogo') return b.vj || 0;
    if (k === 'hound') return (abSkOf(c, 'ef') + abSkOf(c, 'rd') + (b.spd || 50)) / 3;
    if (k === 'bruiser') return (c.s.hit * 2 + (b.str || 40)) / 3;
    return S.sk.reduce(function (a, s) { return a + c.s[s]; }, 0) / S.sk.length;
  }
  function specNeed(k, slot) { var i = clamp(slot, 0, 2); return k === 'lungs' ? SPEC_TB.cond[i] : k === 'pogo' ? SPEC_TB.vj[i] : k === 'hound' ? SPEC_T[i] + 3 : SPEC_T[i]; }
  function specFmt(k, v) { return k === 'pogo' ? fLen(v, true) + ' vertical' : k === 'lungs' ? 'Conditioning ' + Math.round(v) : Math.round(v); }
  function specSlots(c) { return (c.age >= 16 ? 1 : 0) + (c.stage === 'college' || c.stage === 'pro' ? 1 : 0) + (c.stage === 'pro' ? 1 : 0); }
  function specCount(c) { var s = c.spec || {}; return Object.keys(s).reduce(function (a, k) { return a + (s[k] || 0); }, 0); }
  function specOwed(c) { return Math.max(0, specSlots(c) - specCount(c) - (c.specSkip || 0)); }
  function specMaybe(c) { if (!c || c.retired || c.pending || (c.ev && !c.ev.done) || (c.specLater && cmAbsW(c) < c.specLater)) return; if (specOwed(c) > 0) c.pending = { type: 'spec' }; }
  function specXpM(c) { var o = {}; Object.keys(c.spec || {}).forEach(function (k) { (SPEC[k].sk || []).forEach(function (s) { o[s] = (o[s] || 1) * (1.2 + 0.08 * ((c.spec[k] || 1) - 1)); }); }); return o; }
  function specAdd(c, k) {
    c.spec = c.spec || {}; var t = (c.spec[k] || 0) + 1; if (t > 3) return false; c.spec[k] = t;
    (SPEC[k].sk || []).forEach(function (s) { c.cap[s] = Math.min(99, c.cap[s] + 4); });
    if (SPEC[k].bd && c.bd && c.bd.cap) { if (SPEC[k].bd === 'vj') c.bd.cap.vj += 3; else if (SPEC[k].bd === 'cond') c.bd.cond = Math.min(99, c.bd.cond + 4); else c.bd.cap[SPEC[k].bd] = (c.bd.cap[SPEC[k].bd] || 60) + 5; }
    return true;
  }
  // opponents at higher levels have specializations too (shown in scouting)
  function oppSpec(p, tv) {
    if (tv < 6.5 || rnd() > (tv - 6) / 8) return;
    var best = SK.slice().sort(function (a, b2) { return p[b2] - p[a]; })[0], keys = SPK.filter(specOpen), opts = keys.filter(function (k) { return (SPEC[k].sk || []).indexOf(best) >= 0; });
    var k = opts.length && rnd() < 0.75 ? bpk(opts) : bpk(keys); p.spec = {}; p.spec[k] = tv >= 9 && rnd() < 0.3 ? 2 : 1;
  }
  // a specialization that can be picked now: Wind Whisperer is hidden from new picks while wind is switched off (Eli, Dec 5);
  // players who already have it keep it
  function specOpen(k) { return !(k === 'wind' && WXOFF.wind); }
  function specTxt(sp) { return Object.keys(sp || {}).filter(function (k) { return SPEC[k]; }).map(function (k) { return SPEC[k].n + (sp[k] > 1 ? ' ' + ROMAN[sp[k]] : ''); }).join(', '); }

  /* ---------- real life: Bare's trackers, synced by Claude into this game's storage on request ---------- */
  // Only counts, dates, weigh-ins and 1-5 ratings come over. Written notes and chip answers never do.
  var REAL = null;
  var REAL_MAP = { full: { str: 0.75, plyo: 0.15, rec: 0.1 }, court: { serve: 0.2, pass: 0.3, set: 0.25, hit: 0.3, block: 0.15, def: 0.3, mental: 0.1, sand: 0.15 }, mob: { rec: 0.35 }, vert: { plyo: 0.5 }, rope: { cond: 0.3, plyo: 0.1 }, sleep: { rec: 0.25 } };
  var REAL_ML = { full: 'Full-body session (about 1 h): 0.75 h strength, 0.15 h jump work, 0.1 h recovery', court: 'Court day (about 1.75 h): spread across serve, pass, set, hit, block, defense, mental and sand speed', mob: 'Stretching: 0.35 h recovery', vert: 'Vertical workout: 0.5 h jump work', rope: 'Jump rope: 0.3 h conditioning, 0.1 h jump work', sleep: 'Good-sleep day: 0.25 h recovery' };
  var REAL_RT = { passq: 'pass', setq: 'set', serveq: 'serve', blockq: 'block', power: 'hit', conf: 'mental' };
  function wkOf(ds) { var p = String(ds).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2], 12), j = new Date(+p[0], 0, 1); return { y: +p[0], w: Math.min(52, Math.max(1, Math.ceil(((d - j) / 864e5 + 1) / 7))) }; }
  function realBuild(d) {
    if (!d || typeof d !== 'object') return null;
    var R = { at: String(d.syncedAt || '').slice(0, 10), weeks: {}, games: [], wt: null, wtD: '', goal: +d.goal || null, start: +d.start || null, n: {} };
    var logs = d.logs && typeof d.logs === 'object' ? d.logs : {};
    Object.keys(REAL_MAP).concat(['fuel', 'fuel3']).forEach(function (k) {
      var L = Array.isArray(logs[k]) ? logs[k] : []; R.n[k] = L.length;
      L.forEach(function (ds) { if (!/^\d{4}-\d\d-\d\d$/.test(ds)) return; var W = wkOf(ds), key = W.y + '-' + W.w, wk = R.weeks[key] = R.weeks[key] || { y: W.y, w: W.w, n: {}, tr: {} }; wk.n[k] = (wk.n[k] || 0) + 1; var M = REAL_MAP[k]; if (M) Object.keys(M).forEach(function (q) { wk.tr[q] = (wk.tr[q] || 0) + M[q]; }); });
    });
    Object.keys(R.weeks).forEach(function (k) { R.weeks[k].tr = trRound(trNorm(R.weeks[k].tr)); });
    var ws = Array.isArray(d.weights) ? d.weights.filter(function (x) { return x && /^\d{4}-\d\d-\d\d$/.test(x.d) && isFinite(+x.w); }) : [];
    ws.sort(function (a, b) { return a.d < b.d ? -1 : 1; }); R.weights = ws.map(function (x) { return { d: x.d, lb: +x.w }; });
    if (ws.length) { R.wt = Math.round(+ws[ws.length - 1].w / 2.20462 * 10) / 10; R.wtD = ws[ws.length - 1].d; }
    (Array.isArray(d.games) ? d.games : []).forEach(function (g) { if (!g || !/^\d{4}-\d\d-\d\d$/.test(g.d)) return; var o = { d: g.d }; Object.keys(REAL_RT).concat(['energy']).forEach(function (k) { var v = +g[k]; if (v >= 1 && v <= 5) o[k] = v; }); R.games.push(o); });
    R.games.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    return R;
  }
  function realWeek(y, w) { return REAL && REAL.weeks[y + '-' + w] || null; }
  // recent real hours (average of the last four logged weeks)
  function realAvgHours() { if (!REAL) return null; var ks = Object.keys(REAL.weeks).map(function (k) { return REAL.weeks[k]; }).sort(function (a, b) { return (a.y * 60 + a.w) - (b.y * 60 + b.w); }).slice(-4); if (!ks.length) return null; var o = {}; TRK.forEach(function (k) { o[k] = ks.reduce(function (a, W) { return a + (W.tr[k] || 0); }, 0) / ks.length; }); return trRound(o); }
  // real form: the last few weeks of 1-5 game ratings nudge Rec Bare's current form (never his permanent ratings)
  function realForm(y, w) {
    if (!REAL || !REAL.games.length) return null;
    var now = y * 52 + w, out = {}, wsum = {}, n = 0;
    REAL.games.forEach(function (g) { var W = wkOf(g.d), age = now - (W.y * 52 + W.w); if (age < 0 || age > 5) return; var wt = Math.pow(0.7, age); n++; Object.keys(REAL_RT).forEach(function (k) { if (g[k]) { var s = REAL_RT[k]; out[s] = (out[s] || 0) + (g[k] - 3) * wt; wsum[s] = (wsum[s] || 0) + wt; } }); if (g.energy) { out._e = (out._e || 0) + (g.energy - 3) * wt; wsum._e = (wsum._e || 0) + wt; } });
    if (!n) return null; var F = { n: n };
    Object.keys(out).forEach(function (k) { F[k] = clamp(out[k] / wsum[k] * 1.6, -3, 3); }); return F;
  }

