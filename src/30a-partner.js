  /* ---------- Lily's partner (docs/partners.md; Stage 0: one home for the partner) ----------
     Who her partner is and how good she is live on her world player (src/17, C.cm.world.P, paired with Lily: m 'L'):
       n name, lk look, a archetype (WD_ARCH index), s skill sheet, xp skill XP in progress, bd body, g gender.
     The career keeps only the partnership in c.partner:
       wid world player id, role, growth, xpm, rel, split, chem (and sub on very old saves; trait, a retired mood, on older ones).
     A partner with no world player (a career without a world, such as some retired ones) keeps everything in c.partner.
     Read her with ptView(c): a fresh object each time, so writing to it changes nothing except her skill sheet and look,
     which are her own objects. Change her with the pt* functions below.
     These rules use only plain JavaScript, the world (src/17) and the shared helpers in PT_NEEDS: tests/partners.js runs
     them in Node with nothing else. */
  var PT_NEEDS = ['SK', 'clamp', 'rnd', 'oneOf', 'hashN', 'cmOvr', 'cmNeed', 'cmAgeMult', 'fpDrop', 'psOf', 'psFit', 'psType', 'PS_FIT', 'PS_TYPES'];   // fpDrop: src/18; ps*: src/18a
  var PT_SELF = { n: 'name', n0: 'n0', lk: 'look', s: 's', xp: 'xp', bd: 'bd', g: 'g' };   // world player field: old c.partner field (a = arch, below); n0: the name she was made with, once renamed (src/30b)
  var PT_CHEM = { match: 3, week: 0.4, max: 100 };   // chemistry: per match together, per training week together, top
  var CM_PGROW = { rising: 6.6, steady: 4.6, peaked: 0 };   // weekly XP base by growth (see ptGrow)
  // The five moods are retired (Round 2, Stage 5): nothing reads them in play. They stay so an older save's mood (its trait field) keeps a name.
  var CM_TRAITS = {
    fiery: { n: 'Fiery', d: 'Gets louder when they fall behind and can fire the team up.' },
    steady: { n: 'Steady', d: 'Calm voice. Errors bother Lily less.' },
    nervous: { n: 'Nervous', d: 'Plays tight on set and match points.' },
    hype: { n: 'Hype', d: 'Celebrates everything: runs snowball, but so do losing streaks.' },
    critic: { n: 'Critic', d: 'Demanding. Lily\'s errors sting more, but she trains harder (+8% XP).' }
  };
  function cmTraitOf(p) { if (!p.trait) { var ks = Object.keys(CM_TRAITS); p.trait = ks[hashN(p.name || 'x') % ks.length]; } return p.trait; }
  function cmFit(a, b) { if (a === b && a !== 'allround') return 'poor'; if ((a === 'defender' && b === 'blocker') || (a === 'blocker' && b === 'defender')) return 'great'; return 'good'; }

  // her world player, when she lives there (has a skill sheet on it); otherwise null
  function ptHome(c) {
    var r = c && c.partner; if (!r || !r.wid || !c.world) return null;
    var p = wdById(c.world, r.wid); return p && p.s ? p : null;
  }
  // the partner as one object (partnership plus who she is), or null
  function ptView(c) {
    var r = c && c.partner; if (!r) return null;
    var p = ptHome(c), v = {}, k; for (k in r) if (Object.prototype.hasOwnProperty.call(r, k)) v[k] = r[k];
    if (p) { for (k in PT_SELF) if (p[k] != null) v[PT_SELF[k]] = p[k]; v.arch = WD_ARCH[p.a] || 'allround'; }
    return v;
  }
  function ptSheet(c) { var p = ptHome(c); return p ? p.s : c && c.partner ? c.partner.s : null; }
  function ptFirst(c) { var v = ptView(c); return v && v.name ? String(v.name).split(' ')[0] : 'Partner'; }
  // move who she is from a whole partner (an offer, or an older save's c.partner) onto her world player p;
  // what stays is the partnership. Returns that partnership object (r itself, emptied of the moved fields).
  function ptMove(r, p) {
    for (var k in PT_SELF) { if (r[PT_SELF[k]] != null) p[k] = r[PT_SELF[k]]; delete r[PT_SELF[k]]; }
    if (r.arch) p.a = Math.max(0, WD_ARCH.indexOf(r.arch)); delete r.arch;
    return r;
  }
  // she leaves Lily: back in the pool with her rating; her sheet, XP and body go (a new partnership makes a new sheet), name and look stay
  function ptDrop(p) { fpDrop(p); }
  // an older save, once: everything moves onto her world player. True if anything changed.
  function ptHomeFix(c) {
    var r = c && c.partner; if (!r) return false;
    var p = r.s && r.wid && c.world ? wdById(c.world, r.wid) : null;
    if (p) { ptMove(r, p); return true; }
    return false;   // no world player: she keeps everything where it was
  }
  /* ---- Stage 3 (docs/partners.md, 1C): chemistry in three parts, each 0 to 100 and each able to fall.
       com  Communication: block calls and seam calls (the match's plan.chem), and serve-receive calls (+pass)
       tru  Trust: morale (+mental), how wins, losses, requests and the season goal are handled
       rhy  Rhythm: the set and the hit connecting (+set), built on training days together (7B)
     c.partner.cp = {com, tru, rhy}; c.partner.chem stays as their average, which is what the rest of the game reads
     (leaving, asking odds, the record). A save from before Stage 3 starts all three parts at its one chemistry number,
     and a pair with all three parts equal plays exactly as one chemistry number did (ptMatchFx). ---- */
  var PT_CP = { k: ['com', 'tru', 'rhy'], match: { com: 3, rhy: 2, win: 3, loss: 1 }, week: { com: 0.2, tru: 0.2 }, day: 0.2, apart: -0.5,
    run: 3, runFall: -2, rust: 6, rustFall: -0.5, goalMiss: -4 };
  var PT_CPN = { com: 'Communication', tru: 'Trust', rhy: 'Rhythm' };
  // the three parts (read only: a partnership from before Stage 3 reads as its one chemistry number three times)
  function ptCp(c) {
    var r = c && c.partner; if (!r) return null;
    var b = clamp(+r.chem || 0, 0, PT_CHEM.max), P = r.cp && typeof r.cp === 'object' ? r.cp : {}, o = {};
    PT_CP.k.forEach(function (k) { o[k] = typeof P[k] === 'number' && P[k] === P[k] ? P[k] : b; });
    return o;
  }
  // saved once (migrate, and the first change): the parts, and Lily's preferred side
  function ptCpFix(c) {
    var ch = false, r = c && c.partner;
    if (r && !r.sub && JSON.stringify(r.cp) !== JSON.stringify(ptCp(c))) { r.cp = ptCp(c); ch = true; }
    if (c && !c.retired && c.sideP !== 'L' && c.sideP !== 'R') { c.sideP = ptLilySide0(c); ch = true; }
    return ch;
  }
  function ptCpSync(r) { r.chem = Math.round((r.cp.com + r.cp.tru + r.cp.rhy) / 3 * 100) / 100; }
  // change one part (k) or all three (k null) by d; a team coach speeds up gains (Stage 4)
  function ptChemP(c, k, d) {
    var r = c && c.partner; if (!r || !d) return; var P = r.cp = ptCp(c), F = PS_FIT[ptFit(c)];
    d *= d > 0 ? F.up : F.dn;   // the match-up paces it (Stage 5, below): a pair that clicks gains faster and loses slower
    (k ? [k] : PT_CP.k).forEach(function (q) { ptCpAdd(P, q, d > 0 && r.tc ? d * PT_COACH.chem : d); });
    ptCpSync(r);
  }
  // what a change of d to a part will really be for this pair (the match-up's pace, and a team coach on gains), to one decimal:
  // what a button or a line shows, so it says what happens
  function ptChemShown(c, d) {
    var r = c && c.partner; if (!r || !d) return d || 0; var F = PS_FIT[ptFit(c)];
    return Math.round(d * (d > 0 ? F.up : F.dn) * (d > 0 && r.tc ? PT_COACH.chem : 1) * 10) / 10;
  }
  // story choices and her requests: a yes builds Trust (a no that costs her something is the request's own text)
  function ptChem(c, d) { ptChemP(c, 'tru', d); }
  // a training week (not while Lily is hurt): Communication and Trust a little; Rhythm from the days they train together
  // (sh, from ptShareDays), and it fades in a training week spent apart. sh null: not a training week (an event week).
  // Communication rusts after PT_CP.rust weeks with no match together. Then her own training.
  function ptWeek(c, sh) {
    var r = c.partner;
    if (r && !c.inj) {
      ptChemP(c, 'com', PT_CP.week.com); ptChemP(c, 'tru', PT_CP.week.tru);
      if (sh != null && !r.sub) ptChemP(c, 'rhy', sh > 0 ? PT_CP.day * sh : PT_CP.apart);
      if (r.lm != null && ptAbsW(c) - r.lm >= PT_CP.rust) ptChemP(c, 'com', PT_CP.rustFall);
    }
    ptGrow(c);
  }
  // what chemistry, fit and court side do to the two players for a match: [lily, partner] changes to mental, set, pass and hit,
  // and com for the match plan (block and seam calls). fit: the archetype fit bonus (+4 great, -4 poor). A stand-in (sub): none.
  // With all three parts at one number x this is exactly the rule before Stage 3: mental +fb, set +round(fb*0.75),
  // pass +round(fb*0.5) for fb = fit + floor(x/25), and plan.chem x.
  function ptMatchFx(c, fit, sub) {
    var Z = { com: 0, tru: 0, rhy: 0 };
    return ptFxOf(sub ? Z : ptCp(c) || Z, sub ? 0 : fit || 0, sub ? null : ptSideFx(c));
  }
  // the formula itself, for any pair: P the three parts, f the fit bonus, S what each player's court side costs her (or null).
  // Lily's team comes here through ptMatchFx, a coach's pair through src/36a: one chemistry rule.
  // Each part counts by its step (ptStepV, Stage 5 below): below the first step it gives nothing, and from the last step
  // it gives what 100 gave before steps.
  function ptFxOf(P, f, S) {
    var tru = ptStepV(P.tru), rhy = ptStepV(P.rhy), com = ptStepV(P.com);
    var fm = f + Math.floor(tru / 25), fs = f + Math.floor(rhy / 25), fp = f + Math.floor(com / 25);
    return { com: com, p: [0, 1].map(function (i) {
      var o = { mental: fm, set: Math.round(fs * 0.75), pass: Math.round(fp * 0.5), hit: 0 };
      if (S && S[i]) { o.pass -= S[i]; o.hit -= S[i]; }
      return o;
    }) };
  }
  // put it on the two match players
  function ptFxApply(us, MF) { us.forEach(function (p, i) { var o = MF.p[i]; ['mental', 'set', 'pass', 'hit'].forEach(function (k) { if (o[k]) p[k] = clamp(p[k] + o[k], 1, 99); }); }); }
  // one part of a chemistry moved by d, kept between 0 and the top
  function ptCpAdd(P, k, d) { P[k] = clamp(P[k] + d, 0, PT_CHEM.max); }
  // partners train on the same XP rules Lily does: a skill point costs the same, younger is faster, higher is slower.
  // A rising partner trains like Lily on a normal Balanced week; a steady one a bit less; a peaked one doesn't improve
  // (now and then she slips a point). They coast once they're clearly better than Lily.
  function ptGrow(c) {
    var v = ptView(c); if (!v) return; var s = v.s, g = v.growth || 'steady', base = CM_PGROW[g] != null ? CM_PGROW[g] : 4.6;
    var p = ptHome(c), own = p || c.partner; if (!own.xp) own.xp = {}; var xp = own.xp;
    if (!base) { if (rnd() < 0.08) { var kd = oneOf(SK); s[kd] = Math.max(5, s[kd] - 1); } return; }
    if (cmOvr(s) - cmOvr(c.s) >= (g === 'rising' ? 5 : 3)) return;
    var sch = c.stage === 'college' && c.school ? c.school.tb : 1, fk = ptFocus(c);   // fk: the skill Lily asked her to work on (7C, below)
    SK.forEach(function (k) {
      xp[k] = (xp[k] || 0) + base * cmAgeMult(c.age) * clamp((86 - s[k]) / 18, 0.08, 1) * sch * (fk ? (k === fk ? PT_FOCUS.on : PT_FOCUS.off) : 1);
      while (xp[k] >= cmNeed(s[k]) && s[k] < 95) { xp[k] -= cmNeed(s[k]); s[k]++; }
    });
  }
  // staying together for another season: a partner behind Lily puts in offseason work (60% of the gap). Returns the gain.
  function ptKeep(c) {
    var s = ptSheet(c); if (!s) return 0;
    var gap = cmOvr(c.s) - cmOvr(s), up = gap > 0 ? Math.round(gap * 0.6) : 0;
    if (up) SK.forEach(function (k) { s[k] = clamp(s[k] + up, 1, 95); });
    return up;
  }
  // from Lily's 31st birthday on, her partner ages too
  function ptAge(c) { var s = ptSheet(c); if (c.age >= 31 && s) ['hit', 'block', 'def'].forEach(function (k) { s[k] = Math.max(1, s[k] - (1 + Math.floor(rnd() * 2))); }); }
  // older saves: rising partners used to gain ~10 OVR a year. Returns the cut (0 if none).
  function ptOverFix(c) {
    var s = ptSheet(c); if (!s) return 0;
    var gap = cmOvr(s) - cmOvr(c.s); if (gap <= 12) return 0;
    var cut = Math.round(gap - 8); SK.forEach(function (k) { s[k] = clamp(s[k] - cut, 5, 95); });
    return cut;
  }
  // Lily's share of a prize, and her match XP factor, from the partnership
  function ptSplit(c) { return (c.partner && c.partner.split) || 0.5; }
  function ptXpm(c) { return (c.partner && c.partner.xpm) || 1; }

  /* ---- Stage 1 (docs/partners.md): the partnership's history, former partners, requests and the season goal ----
     c.partner.h   this partnership: { y0, w0 (when it began), w, l (matches together), t (titles), best (best finish),
                   fw (first win together: event and year), late (1: begun on a save made before the history existed) }
     c.exes        former partners, newest first (at most 12): { wid, n, y0, y1, w, l, t, best, gm (goals met), gn (goals set) }
     c.partner.goal  this season's goal: { k (PT_GOALS key), y, o0 (team OVR then), r0 (rank then), t0 (career titles then) }
     c.partner.gl  goals so far: [{ y, k, ok }]
     c.partner.rq  her requests: { at (absolute week of the last), n (asked), yes (said yes) } */
  var PT_GOALS = {
    dev: { n: 'Develop together', d: 'Get better as a pair: the team\'s average OVR up by 3 by the next partner pick (2 in college, 1 as a pro).' },
    climb: { n: 'Climb the ranking', d: 'Be ranked at least a fifth higher at the next partner pick than now.' },
    titles: { n: 'Chase titles', d: 'Win at least one title together before the next partner pick.' }
  };
  // her requests take the place of some of the weekly story questions (about 1 week in 8), so the career gets no extra questions:
  // at least 6 weeks apart, then about half of those questions are hers
  var PT_RQ = { gap: 6, share: 0.5 };
  function ptAbsW(c) { return c.year * 52 + c.week; }
  function ptStartHist(c, late) { var r = c.partner; if (r && !r.h) r.h = { y0: c.year, w0: c.week, w: 0, l: 0, t: 0, best: null, fw: null, late: late ? 1 : 0 }; }
  // an older save, once: the current partnership's history starts now
  function ptHistFix(c) { if (!c.partner || c.partner.sub || c.partner.h) return false; ptStartHist(c, true); return true; }
  // a new season together (a kept partner at the pick): its record starts again (sw/sl, used by ptLeaveWhy)
  function ptNewSeason(c) { var h = c.partner && c.partner.h; if (h) { h.sw = 0; h.sl = 0; } }
  // the partnership ends: it joins the former partners
  function ptEndHist(c) {
    var r = c.partner; if (!r || !r.h) return;
    var v = ptView(c), h = r.h, gl = r.gl || [];
    c.exes = [{ wid: r.wid || 0, n: v.name, y0: h.y0, y1: c.year, w: h.w, l: h.l, t: h.t, best: h.best, gm: gl.filter(function (g) { return g.ok; }).length, gn: gl.length }].concat(c.exes || []).slice(0, 12);
  }
  function ptEx(c, wid) { var L = c.exes || []; for (var i = 0; i < L.length; i++) if (wid && L[i].wid === wid) return L[i]; return null; }
  // a world team ("id-id") with one of her former partners in it: that former partner's entry, or null
  function ptExIn(c, tid) { if (!tid) return null; var ids = String(tid).split('-'); for (var i = 0; i < ids.length; i++) { var e = ptEx(c, +ids[i]); if (e) return e; } return null; }
  // a match together: chemistry and the record (first win too); an event together: titles and best finish
  function ptMatch(c, win, evName) {
    var r = c.partner; if (!r) return;
    ptChemP(c, 'com', PT_CP.match.com); ptChemP(c, 'rhy', PT_CP.match.rhy);
    ptChemP(c, 'tru', win === false ? PT_CP.match.loss : PT_CP.match.win);
    r.ls = win === false ? (r.ls || 0) + 1 : 0; if (r.ls >= PT_CP.run) ptChemP(c, 'tru', PT_CP.runFall);   // a losing run wears on Trust
    r.lm = ptAbsW(c); ptSideMatch(c);
    var h = r.h; if (!h || win == null) return;
    h[win ? 'w' : 'l']++; h[win ? 'sw' : 'sl'] = (h[win ? 'sw' : 'sl'] || 0) + 1; if (win && !h.fw) h.fw = (evName || 'a match') + ', ' + c.year;
  }
  function ptEvent(c, champ, best) { var h = c.partner && c.partner.h; if (!h) return; if (champ) h.t++; h.best = best(h.best); }
  // the season goal
  function ptTeamOvr(c) { var s = ptSheet(c); return s ? (cmOvr(c.s) + cmOvr(s)) / 2 : cmOvr(c.s); }
  var PT_DEV = { youth: 3, college: 2, pro: 1 };   // 'develop together': OVR the pair should gain in a season (young players grow faster)
  function ptGoalSet(c, k, rank) { if (!c.partner || !PT_GOALS[k]) return; c.partner.goal = { k: k, y: c.year, o0: Math.round(ptTeamOvr(c) * 10) / 10, r0: rank, t0: (c.titles || []).length, dn: PT_DEV[c.stage] || 1 }; }
  // where the goal stands now: { k, ok, now, need } (numbers to show)
  function ptGoalNow(c, rank) {
    var g = c.partner && c.partner.goal; if (!g || !PT_GOALS[g.k]) return null;
    if (g.k === 'dev') { var d = Math.round((ptTeamOvr(c) - g.o0) * 10) / 10; return { k: g.k, ok: d >= (g.dn || 3), now: d, need: g.dn || 3 }; }
    if (g.k === 'climb') { var tg = Math.max(1, Math.floor(g.r0 * 0.8)); return { k: g.k, ok: rank <= tg, now: rank, need: tg }; }
    var tt = (c.titles || []).length - g.t0; return { k: g.k, ok: tt >= 1, now: tt, need: 1 };
  }
  // the season is over (the next partner pick): the goal is met or missed. Returns the result, or null if none was set.
  function ptGoalEnd(c, rank) {
    var G = ptGoalNow(c, rank); if (!G) return null;
    var r = c.partner; r.gl = (r.gl || []).concat([{ y: r.goal.y, k: G.k, ok: G.ok }]).slice(-12); r.goal = null;
    ptChemP(c, 'tru', G.ok ? 6 : PT_CP.goalMiss);   // met: +6 Trust; missed: a little less
    return G;
  }
  // her requests: on a story-question week, due when she has been with Lily for a while and hasn't asked lately (draws one die when due)
  function ptRqDue(c) {
    var r = c.partner; if (!r || r.sub || !r.h || c.pending || c.retired || c.inj || (c.ev && !c.ev.done)) return false;
    var at = r.rq ? r.rq.at : ptAbsW({ year: r.h.y0, week: r.h.w0 });
    if (ptAbsW(c) - at < PT_RQ.gap) return false;
    return rnd() < PT_RQ.share;
  }
  function ptRqAsked(c) { var r = c.partner; r.rq = { at: ptAbsW(c), n: ((r.rq && r.rq.n) || 0) + 1, yes: (r.rq && r.rq.yes) || 0 }; }
  function ptRqYes(c) { var r = c.partner; if (r && r.rq) r.rq.yes++; }

  /* ---- Round 2, Stage 5 (docs/rivals.md, 6B and 7B): Lily's type, click and clash, named steps ----
     c.pty           Lily's personality type (a PS_TYPES key). Chosen on the start screen, or once on Team; it cannot be
                     changed. Until it is chosen her match-up with everyone is neutral.
     Her partner's type is who she is in the world (psOf, src/18a), as for every player; a partner with no world player
     gets one from her name. The match-up of the two (psFit: they click, neutral, they clash) sets where a new
     partnership's chemistry starts and how fast it rises and falls: PS_FIT, the numbers Coach Mode's pairs use.
     Named steps: each part of chemistry has a step at each level in PT_LV (30, 60, 90). The match effect of a part is
     what the smooth rule gave at the step's value (PT_STEP.v), so steps add nothing on top: a part under 30 counts as 0
     did, and one at 90 or more as 100 did.
     c.partner.sn    the highest step reached in each part with this partner ({ com, tru, rhy }), so each is told once ---- */
  var PT_STEP = { v: [0, 33, 67, 100],
    n: { com: ['Calls heard', 'Seam sorted', 'One voice'], tru: ['Shake it off', 'Got your back', 'Unshakable'], rhy: ['In tempo', 'Second nature', 'No look'] } };
  function ptStepN(v) { var n = 0; PT_LV.forEach(function (L) { if (v >= L) n++; }); return n; }
  function ptStepV(v) { return PT_STEP.v[ptStepN(+v || 0)]; }
  // the steps a pair stands on now: { com, tru, rhy }, each 0 to 3
  function ptSteps(c) { var P = ptCp(c), o = {}; PT_CP.k.forEach(function (k) { o[k] = P ? ptStepN(P[k]) : 0; }); return o; }
  // what step n of part k is worth on its own: { mental, set, pass, com } for each player (no fit bonus)
  function ptStepFx(k, n) { var P = { com: 0, tru: 0, rhy: 0 }; P[k] = PT_STEP.v[n]; var F = ptFxOf(P, 0, null); return { mental: F.p[0].mental, set: F.p[0].set, pass: F.p[0].pass, com: F.com }; }
  // steps reached for the first time with this partner, since last asked: [{ k, n, name }]. Remembers them (c.partner.sn).
  function ptStepUp(c) {
    var r = ptReal(c); if (!r) return [];
    var S = ptSteps(c), sn = r.sn && typeof r.sn === 'object' ? r.sn : null, out = [];
    PT_CP.k.forEach(function (k) { var a = sn ? sn[k] || 0 : 0; if (S[k] > a) { if (!sn) sn = r.sn = { com: 0, tru: 0, rhy: 0 }; sn[k] = S[k]; out.push({ k: k, n: S[k], name: PT_STEP.n[k][S[k] - 1] }); } });
    return out;
  }
  // Lily's type key, or null while it is not chosen
  function ptLilyPs(c) { return c && typeof c.pty === 'string' && psType(c.pty) ? c.pty : null; }
  // the type key of a player Lily is offered or has (o: an offer or a partner view): her world player's, or from her name
  // while she has none (a draft card). The pick puts that on the world player she becomes (p.pk, cmWorldPartner).
  function ptPsOf(c, o) {
    var p = o && o.wid && c && c.world ? wdById(c.world, o.wid) : null; if (p) return psOf(c.world, p).k;
    return PS_TYPES[hashN((o && o.name) || 'x') % PS_TYPES.length].k;
  }
  // her partner's type key
  function ptPsK(c) { return c && c.partner ? ptPsOf(c, ptView(c)) : null; }
  // an older save, once: the steps this partnership already stands on are not news
  function ptStepFix(c) { var r = ptReal(c); if (!r || r.sn) return false; r.sn = ptSteps(c); return true; }
  // what her type sounds like between points (the watched match's chatter only; no rule reads it)
  var PT_SAY = { fb: 'fiery', cp: 'fiery', ic: 'steady', wh: 'steady', gl: 'steady', fs: 'hype', pf: 'nervous' };
  // Lily with a player of type k: 1 they click, 0 neutral, -1 they clash (0 until Lily's type is chosen)
  function ptFitK(c, k) { var a = ptLilyPs(c); return a && k ? psFit(a, k) : 0; }
  // Lily and her partner (a stand-in is always neutral)
  function ptFit(c) { var r = c && c.partner; return r && !r.sub && ptLilyPs(c) ? ptFitK(c, ptPsK(c)) : 0; }
  // a new partnership: chemistry starts where the match-up puts it
  function ptStartChem(c) {
    var r = c && c.partner; if (!r || r.sub) return;
    var S = PS_FIT[ptFit(c)].cp; r.cp = { com: S.com, tru: S.tru, rhy: S.rhy }; ptCpSync(r); r.sn = ptSteps(c);
  }
  // Lily's type is chosen (once). True if it was set.
  function ptLilyPsSet(c, k) { if (!c || ptLilyPs(c) || !psType(k)) return false; c.pty = k; return true; }

  /* ---- Round 2, Stage 2 (docs/rivals.md, 6C and 7C): the partner as a person ----
     c.partner.sc    scenes reached with this partner (0 to PT_LV.length): one at each chemistry level, in order
     c.scn           the scenes Lily has had in her career, as type and level ('fb1'): each is told once
     c.partner.sat   absolute week of the last scene or story question of hers (they keep PT_OWN.gap weeks apart)
     c.partner.own   her own story this season: { y, k (a PT_OWN.k kind), at (absolute week asked), a (Lily's answer, 0 or 1), done (1: its ending was told) }
     c.ownY, c.ownK  the year and kind of the last such story in Lily's career: one a year whoever the partner is, and the next is another kind
     Both take the place of a weekly story question, as her requests do (cmChoiceMaybe, src/31), so a career gets no
     extra questions. Neither draws dice. Lily's answers move Trust, which the leaving rule above already reads. */
  var PT_LV = [30, 60, 90];   // the chemistry levels
  var PT_OWN = { k: ['slump', 'scare', 'offer', 'goal'], gap: 4, end: 4, slumpN: 6, slumpW: 0.4 };
  function ptReal(c) { var r = c && c.partner; return r && !r.sub && r.h ? r : null; }
  function ptQuiet(c, r) { var at = Math.max(r.sat || 0, ptAbsW({ year: r.h.y0, week: r.h.w0 })); return ptAbsW(c) - at >= PT_OWN.gap; }
  // the scene that is due (1 to PT_LV.length), or 0: chemistry has reached the next level she hasn't had a scene for
  function ptSceneDue(c) {
    var r = ptReal(c); if (!r || c.pending || c.retired) return 0;
    var n = r.sc || 0; return n < PT_LV.length && (r.chem || 0) >= PT_LV[n] && (!r.sat || ptQuiet(c, r)) ? n + 1 : 0;
  }
  // the scene is reached: true when it is shown (key: her type and the level, as 'fb1'). A scene Lily has already had with
  // an earlier partner of the same type is passed over without a question, so no scene is ever told twice in a career.
  function ptSceneSeen(c, key) {
    var r = c.partner; r.sc = (r.sc || 0) + 1;
    if (key) { var S = c.scn || (c.scn = []); if (S.indexOf(key) >= 0) return false; S.push(key); }
    r.sat = ptAbsW(c); return true;
  }
  // her own story: which kinds fit now. A slump needs a real one (their record since the last pick).
  function ptOwnKinds(c) {
    var r = ptReal(c); if (!r) return [];
    var w = r.h.sw || 0, n = w + (r.h.sl || 0), L = n >= PT_OWN.slumpN && w / n < PT_OWN.slumpW ? ['slump'] : [];
    return L.concat(['scare', 'offer', 'goal']).filter(function (k) { return k !== c.ownK; });
  }
  // the kind that is due, or null: one a season, not while she is thinking of leaving, a real slump first, otherwise
  // fixed by who she is and the year
  function ptOwnDue(c) {
    var r = ptReal(c); if (!r || c.pending || c.retired || r.lv || c.ownY === c.year || !ptQuiet(c, r)) return null;
    var K = ptOwnKinds(c); if (!K.length) return null;
    return K[0] === 'slump' ? 'slump' : K[hashN((c.world ? c.world.seed : 0) + ':own:' + (r.wid || 0) + ':' + c.year) % K.length];
  }
  function ptOwnAsked(c, k) { var r = c.partner; r.own = { y: c.year, k: k, at: ptAbsW(c) }; c.ownY = c.year; c.ownK = k; r.sat = ptAbsW(c); }
  function ptOwnAnswer(c, i) { var o = c.partner && c.partner.own; if (o && o.a == null) o.a = i ? 1 : 0; }
  // her story's ending, once, PT_OWN.end weeks after Lily answered: returns the story, or null
  function ptOwnEnds(c) {
    var r = ptReal(c), o = r && r.own; if (!o || o.done || o.a == null || ptAbsW(c) - o.at < PT_OWN.end) return null;
    o.done = 1; return o;
  }

  /* ---- Stage 2 (docs/partners.md, 3B and 4C): she can leave at season end, and in college and the pros Lily asks anyone ---- */
  // Leaving: at most once a season, 4 to 8 weeks before the next partner pick, when she is well ahead of Lily, the season
  // is going badly or chemistry is low. Each reason adds to the chance she raises it; the warning always comes first.
  // After 'Talk it through' she stays if her reason is gone by the pick, and otherwise still might: talk0 + chemistry / talkC.
  var PT_LEAVE = { ahead: 6, winp: 0.3, minM: 10, chem: 25, each: 0.35, cap: 0.8, wMin: 4, wMax: 8, talk0: 0.25, talkC: 200 };
  // her reasons now, most important first ('ahead', 'results', 'chem'); results = their record together since the last pick
  function ptLeaveWhy(c, lilyOvr) {
    var r = c.partner, s = ptSheet(c), L = []; if (!r || r.sub || !r.h) return L;
    if (s && cmOvr(s) - lilyOvr >= PT_LEAVE.ahead) L.push('ahead');
    var w = r.h.sw || 0, n = w + (r.h.sl || 0); if (n >= PT_LEAVE.minM && w / n < PT_LEAVE.winp) L.push('results');
    if ((r.chem || 0) < PT_LEAVE.chem) L.push('chem');
    return L;
  }
  // the weekly check: true once per pick when it's time to look (wk = weeks to the next pick). Marks the pick as checked.
  function ptLeaveDue(c, wk) {
    var r = c.partner; if (!r || r.sub || !r.h || r.lv || c.pending || wk < PT_LEAVE.wMin || wk > PT_LEAVE.wMax) return false;
    var at = ptAbsW(c) + wk; if (r.lvAt === at) return false; r.lvAt = at; return true;
  }
  // she raises it (draws one die when she has a reason): the warning, saved on the partnership until the pick
  function ptLeaveRoll(c, why) { if (!why.length || rnd() >= Math.min(PT_LEAVE.cap, PT_LEAVE.each * why.length)) return false; c.partner.lv = { why: why[0], st: 'warn', y: c.year }; return true; }
  // at the pick: does she go? 'go' = Lily wished her well; otherwise she stays if her reason is gone, and after a talk
  // she may stay anyway (draws one die then)
  function ptLeaveStay(c) { return PT_LEAVE.talk0 + (c.partner.chem || 0) / PT_LEAVE.talkC + (c.partner.tc ? PT_COACH.talk : 0); }   // a team coach helps settle it
  function ptLeaving(c, lilyOvr) {
    var r = c.partner, lv = r && r.lv; if (!lv) return false; if (lv.st === 'go') return true;
    if (ptLeaveWhy(c, lilyOvr).indexOf(lv.why) < 0) return false;
    return !(lv.st === 'talk' && rnd() < ptLeaveStay(c));
  }
  // Asking: how likely a player is to say yes. d = her OVR minus Lily's, fr = Lily's ranking (0 top, 1 bottom),
  // fit from cmFit, mate = their own partnership (0 none, 1 new, 2+ settled), st = Lily's stage. A player 4 or more below
  // Lily always says yes, so Lily is never left without a partner.
  // Each OVR point above Lily costs PT_ASK.gap, by stage (Eli, Dec 13, re-tune 3B): less in college, where a slightly better
  // teammate says yes more often, and more as a pro, where a much better player rarely teams up with a weaker one.
  var PT_ASK = { base: 0.65, rank: 0.5, gap: 0.06, gapBy: { college: 0.045, pro: 0.1 }, fit: 0.1, mate: 0.06, mateMax: 0.18, sure: -4, lo: 0.05, hi: 0.97 };
  function ptAskOdds(d, fr, fit, mate, st) {
    if (d <= PT_ASK.sure) return { p: 1, why: ['She is rated below Lily: she always says yes'] };
    var p = PT_ASK.base, why = [], rk = PT_ASK.rank * (0.5 - fr), mt = Math.min(PT_ASK.mateMax, PT_ASK.mate * (mate || 0)), fa = fit === 'great' ? PT_ASK.fit : fit === 'poor' ? -PT_ASK.fit : 0;
    var gp = d > 0 && PT_ASK.gapBy[st] != null ? PT_ASK.gapBy[st] : PT_ASK.gap;
    p += rk; why.push((rk >= 0 ? '+' : '') + Math.round(rk * 100) + '% Lily\'s ranking');
    p -= gp * d; if (d) why.push((d > 0 ? '-' : '+') + Math.round(Math.abs(gp * d) * 100) + '% she is ' + Math.abs(Math.round(d)) + ' OVR ' + (d > 0 ? 'above' : 'below') + ' Lily');
    p += fa; if (fa) why.push((fa > 0 ? '+' : '') + Math.round(fa * 100) + '% ' + fit + ' fit');
    p -= mt; if (mt) why.push('-' + Math.round(mt * 100) + '% she has a partner');
    return { p: Math.round(Math.max(PT_ASK.lo, Math.min(PT_ASK.hi, p)) * 100) / 100, why: why };
  }

  /* ---- Stage 4 part (docs/partners.md, 8C): a shared team coach, pros only. She takes a share of Lily's prize money;
     chemistry grows faster, she writes a scouting note before each match, and she helps settle a talk about leaving. ---- */
  var PT_COACH = { fee: 0.1, chem: 1.5, talk: 0.15 };
  function ptCoach(c) { return !!(c && c.partner && !c.partner.sub && c.partner.tc); }
  // a coach who scouts the next opponent (Eli, Dec 16, 7B: "Scouting report should only be available with a coach"): her
  // college's head coach while she is in college, or the team coach she and her partner hire as pros; juniors have none
  function cmHasCoach(c) { return !!(c && ((c.stage === 'college' && c.school) || ptCoach(c))); }
  function ptCoachSet(c, on) { var r = c.partner; if (!r || r.sub) return; r.tc = on ? { y: c.year, w: c.week } : null; }
  // the coach's share of a prize (Lily's share, after the partner split)
  function ptCoachFee(c, prize) { return ptCoach(c) && prize > 0 ? Math.round(prize * PT_COACH.fee) : 0; }

  /* ---- Stage 4 part (docs/partners.md, 7C): Lily asks her partner to work on one skill for a block of weeks. She may say no
     (more likely yes with better chemistry or a team coach). A yes doubles her XP in that skill and trims the others a little,
     so she improves where Lily asked rather than faster overall. A peaked partner no longer improves, so there is nothing to ask. ---- */
  var PT_FOCUS = { wk: 8, on: 2, off: 0.8, wait: 4, p0: 0.45, pc: 200, coach: 0.15, lo: 0.1, hi: 0.95 };
  function ptFocus(c) { var f = c.partner && c.partner.fo; return f && f.until > ptAbsW(c) ? f.k : null; }
  function ptFocusLeft(c) { var f = c.partner && c.partner.fo; return f ? Math.max(0, f.until - ptAbsW(c)) : 0; }
  function ptFocusOdds(c) { var r = c.partner; return r ? Math.max(PT_FOCUS.lo, Math.min(PT_FOCUS.hi, PT_FOCUS.p0 + (r.chem || 0) / PT_FOCUS.pc + (r.tc ? PT_FOCUS.coach : 0))) : 0; }
  // weeks until Lily can ask again after a no (0 = she can ask)
  function ptFocusWait(c) { var r = c.partner; return r && r.foNo != null ? Math.max(0, PT_FOCUS.wait - (ptAbsW(c) - r.foNo)) : 0; }
  function ptFocusCan(c) { var v = ptView(c); return !!(v && !c.partner.sub && v.growth !== 'peaked' && !ptFocus(c) && !ptFocusWait(c)); }
  // ask (draws one die): true = yes
  function ptFocusAsk(c, k) {
    if (!ptFocusCan(c) || SK.indexOf(k) < 0) return false;
    var r = c.partner, yes = rnd() < ptFocusOdds(c);
    if (yes) { r.fo = { k: k, until: ptAbsW(c) + PT_FOCUS.wk }; r.foNo = null; } else r.foNo = ptAbsW(c);
    return yes;
  }

  /* ---- Stage 4 part (docs/partners.md, 7B), reworked Dec 15 2026 (Eli's picks 5A, 6A): training with her partner, by skill.
     Skills that need a second player (pass, set, hit, defense, block) grow faster when Lily trains them with her partner and
     slower alone; serving, the mental side and body work are the same either way. The partner's own schedule caps how many of
     those skills they work on together (youth 2, college 3, pro 4). c.ptK holds the skills the player checked on Train > Hours;
     null means auto: the together-skills with the most hours, up to the cap. A day counts as a day together (Rhythm, the Home
     strip) when it trains a checked skill. ---- */
  var PT_SH = { solo: 0.85, on: 1.1, cap: { youth: 2, college: 3, pro: 4 }, sk: ['pass', 'set', 'hit', 'def', 'block'] };
  function ptShareCap(c) { var r = c.partner; return r && !r.sub ? PT_SH.cap[c.stage] || 0 : 0; }
  // the checked skills this week, as { skill: true }
  function ptShareSk(c) {
    var cap = ptShareCap(c), o = {}, t = c.tr || {}, K;
    if (!cap) return o;
    if (Array.isArray(c.ptK)) K = PT_SH.sk.filter(function (k) { return c.ptK.indexOf(k) >= 0; });
    else K = PT_SH.sk.filter(function (k) { return (t[k] || 0) > 0; }).sort(function (a, b) { return (t[b] || 0) - (t[a] || 0) || PT_SH.sk.indexOf(a) - PT_SH.sk.indexOf(b); });
    K.slice(0, cap).forEach(function (k) { o[k] = true; });
    return o;
  }
  // check or uncheck a skill (false when it can't: not a together-skill, no partner, or the cap is full)
  function ptShareSet(c, k) {
    var cap = ptShareCap(c); if (!cap || PT_SH.sk.indexOf(k) < 0) return false;
    var on = ptShareSk(c), L = PT_SH.sk.filter(function (x) { return on[x]; });
    if (on[k]) L.splice(L.indexOf(k), 1); else if (L.length < cap) L.push(k); else return false;
    c.ptK = PT_SH.sk.filter(function (x) { return L.indexOf(x) >= 0; }); return true;
  }
  // the days she trains with her partner (true/false for each of the 7), given the week's day plan D (cmDayPlan)
  function ptShareDays(c, D) {
    var K = ptShareSk(c), out = [false, false, false, false, false, false, false], i;
    if (!D) return out;
    for (i = 0; i < 7; i++) out[i] = !!(D[i] && !D[i].ev && D[i].a.some(function (x) { return K[x[0]] && x[1] > 0; }));
    return out;
  }
  // XP multipliers for the week (only the together-skills appear): the shared rate on a checked skill, solo on the others
  function ptShareX(c) {
    var o = {}; if (!ptShareCap(c)) return o;   // no partner (or a stand-in): nothing changes
    var K = ptShareSk(c); PT_SH.sk.forEach(function (k) { o[k] = K[k] ? PT_SH.on : PT_SH.solo; });
    return o;
  }

  /* ---- Stage 3 (docs/partners.md, 5B): court side. Each player prefers the left or the right side. Lily's preference is
     saved on the career (c.sideP); a partner's comes from her world player (or her name, without one). The pair chooses
     where Lily plays (c.partner.sd, default her own side). A player on her off side passes and hits a little worse
     (PT_SIDE.max points) until comfort builds there: c.partner.cf = {l, p}, 0 to 100, +PT_SIDE.cf a match on that side. ---- */
  var PT_SIDE = { max: 3, cf: 4 };
  function ptPrefOf(key) { return hashN(String(key) + ':side') % 2 ? 'R' : 'L'; }
  function ptLilySide0(c) { return c.sideP === 'L' || c.sideP === 'R' ? c.sideP : ptPrefOf('lily:' + (c.bd ? c.bd.adultH + ':' + c.bd.mpH : '') + ':' + (c.past ? c.past.bg + ':' + c.past.kid : '')); }
  function ptPartSide0(c) { var r = c.partner, v = ptView(c); return v ? ptPrefOf(r.wid ? 'w' + r.wid : v.name || 'x') : 'L'; }
  // where each plays now: { l: Lily's side, p: her partner's, lo/po: off side? }
  function ptSides(c) {
    var r = c.partner; if (!r || r.sub) return null;
    var l = r.sd === 'L' || r.sd === 'R' ? r.sd : ptLilySide0(c), p = l === 'L' ? 'R' : 'L';
    return { l: l, p: p, lo: l !== ptLilySide0(c), po: p !== ptPartSide0(c) };
  }
  function ptSideSet(c, side) { var r = c.partner; if (r && !r.sub && (side === 'L' || side === 'R')) r.sd = side; }
  // pass and hit points each loses on her off side: [lily, partner]
  function ptSideFx(c) {
    var S = ptSides(c); if (!S) return [0, 0]; var cf = c.partner.cf || {};
    return [S.lo ? Math.round(PT_SIDE.max * (1 - clamp(cf.l || 0, 0, 100) / 100)) : 0, S.po ? Math.round(PT_SIDE.max * (1 - clamp(cf.p || 0, 0, 100) / 100)) : 0];
  }
  // a match played: comfort grows for whoever is on her off side
  function ptSideMatch(c) {
    var S = ptSides(c); if (!S) return; var r = c.partner; r.cf = r.cf || {};
    if (S.lo) r.cf.l = Math.min(100, (r.cf.l || 0) + PT_SIDE.cf);
    if (S.po) r.cf.p = Math.min(100, (r.cf.p || 0) + PT_SIDE.cf);
  }
