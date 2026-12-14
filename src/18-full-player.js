  /* ---------- full players (docs/coach-mode.md, Stage 1) ----------
     Most world players (src/17) are one rating and a playing type. A full player also has, on her world player:
       s skill sheet, xp skill XP in progress, bd body, g gender, and cp skill ceilings (only players made here have cp).
     Lily's partner is a full player (src/30a keeps the partnership); coach mode's players are too.
     One set of rules for all of them: the sheet comes from cmGenSheet, the body from genBody, growth from cmGain.
     fpMake draws from the dice in force, so the caller chooses whose dice. Nothing here reads Lily's career. */
  var FP_NEEDS = ['SK', 'clamp', 'WD_ARCH', 'cmOvr', 'cmGenSheet', 'genBody', 'refBody', 'cmGain', 'TVK', 'growF', 'bodyGrowAt', 'bodyWeek', 'trCalc', 'trInjWeeks', 'rnd', 'wdAgeF'];
  function fpIs(p) { return !!(p && p.s); }
  // make world player p a full player: a sheet at her rating and type, ceilings from her potential, a body for her age
  function fpMake(W, p) {
    if (!p || p.s) return p;
    var arch = WD_ARCH[p.a] || 'allround', age = W.y - p.by, s = cmGenSheet(p.o, arch), d = p.o - cmOvr(s), up = Math.max(1, p.pt / Math.max(1, p.o));
    p.s = {}; p.xp = {}; p.cp = {};
    SK.forEach(function (k) { p.s[k] = clamp(Math.round(s[k] + d), 5, 95); p.xp[k] = 0; p.cp[k] = clamp(Math.round(p.s[k] * up), p.s[k], 97); });
    p.g = 'f'; p.bd = genBody('f', p.o * TVK, age < 19 ? age : null);
    fpBodyCap(p, age);
    if (age < 19) { p.bd.rr = Math.round(p.bd.reach / p.bd.h * 1000) / 1000; p.bd.adultH = Math.round(p.bd.h / growF(age, 'f') * 10) / 10; }   // a junior keeps growing (bodyGrowAt)
    return p;
  }
  // back to a rating and a type: her sheet, XP, body and ceilings go; her name, look and results stay
  // her athletic ceilings (what bodyWeek trains toward): an adult body at her potential, keeping half of how far she is from
  // the typical body of her level today. Without them a body's ceiling would follow its own current numbers down.
  function fpBodyCap(p, age) {
    if (!p.bd || p.bd.cap) return;
    var rN = refBody('f', p.o * TVK, age < 19 ? age : null), rA = refBody('f', Math.max(p.pt || p.o, p.o) * TVK, null), dv = function (k) { return (p.bd[k] - rN[k]) * 0.5; };
    p.bd.cap = { vj: Math.round(rA.vj / 0.85 + dv('vj')), str: Math.round(rA.str + 10 + dv('str')), spd: Math.round(rA.spd + 5 + dv('spd')) };
  }
  function fpDrop(p) { if (!p) return; delete p.s; delete p.xp; delete p.bd; delete p.g; delete p.cp; }
  // her world rating follows her sheet
  function fpSync(p) { if (p && p.s) p.o = Math.round(cmOvr(p.s) * 10) / 10; return p; }
  // training XP into her skills by Lily's rule (cmGain), at her own age; x: XP per skill. Returns the skills that went up.
  function fpGain(p, x, mult, age, sch) {
    if (!p || !p.s) return [];
    if (!p.xp) p.xp = {};
    SK.forEach(function (k) { if (p.xp[k] == null) p.xp[k] = 0; });
    var cap = p.cp; if (!cap) { cap = {}; SK.forEach(function (k) { cap[k] = 86; }); }   // a partner made before ceilings existed: the partner rule's 86
    var ups = cmGain(x, mult == null ? 1 : mult, { s: p.s, xp: p.xp, cap: cap, age: age, sch: sch });
    fpSync(p);
    return ups;
  }
  // one week for a full player by Lily's weekly rules (trCalc, cmGain, bodyWeek, trInjWeeks): t the week's hours, B her budget,
  // st her state { e energy, inj weeks out, injN }, ev true in a week she played an event (no training, as for Lily).
  // The injury roll uses the dice in force. Returns { ups: skills that went up, hurt: weeks out if she got hurt, spurt }.
  // Talent: a world player has a curve (her potential pt at her age, the world's own yardstick, src/17). Below it she picks
  // things up faster, above it slower, so a player nobody coaches specially ends up about where the world expected her,
  // and good or bad coaching moves her a few points around that. Used for a coach's players, never for Lily or her partner.
  var FP_TAL = { k: 1.6, g: 4, lo: 0.5, hi: 4 };
  // lift (optional): rating points added to where her curve points, for a player whose coaching is better or worse than ordinary
  function fpTalent(p, age, lift) { return p.pt == null ? 1 : clamp(FP_TAL.k * Math.exp((p.pt * wdAgeF(age) + (lift || 0) - p.o) / FP_TAL.g), FP_TAL.lo, FP_TAL.hi); }
  // o (optional, a coach's doing; left out it is exactly the plain week): lift rating points on where her talent settles (fpTalent), risk times her injury risk, tire times the energy a week costs her
  function fpTrainWeek(p, st, t, age, yrFrac, B, ev, o) {
    o = o || {};
    var out = { ups: [], hurt: 0, spurt: bodyGrowAt(p.bd, age + yrFrac) ? 1 : 0 };
    if (st.inj > 0) { st.inj--; st.e = clamp(st.e + 25, 0, 100); bodyWeek(p.bd, { rec: 2 }, age); return out; }
    if (ev) { st.e = clamp(st.e + 12, 0, 100); bodyWeek(p.bd, { hit: 1, block: 0.6, def: 0.8, pass: 0.6, serve: 0.4, set: 0.5, sand: 0.5 }, age); return out; }
    var R = trCalc(p, t, { B: B, age: age, energy: st.e, base: 20 });
    out.ups = fpGain(p, R.x, clamp(st.e / 70, 0.45, 1.1) * fpTalent(p, age, o.lift), age);
    bodyWeek(p.bd, t, age);
    st.e = clamp(st.e + (R.dE < 0 ? R.dE * (o.tire || 1) : R.dE), 0, 100);
    if (rnd() < R.risk * (o.risk || 1)) { out.hurt = st.inj = trInjWeeks(R); st.injN = (st.injN || 0) + 1; }
    return out;
  }
