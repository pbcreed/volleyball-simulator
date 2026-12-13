  /* ---------- full players (docs/coach-mode.md, Stage 1) ----------
     Most world players (src/17) are one rating and a playing type. A full player also has, on her world player:
       s skill sheet, xp skill XP in progress, bd body, g gender, and cp skill ceilings (only players made here have cp).
     Lily's partner is a full player (src/30a keeps the partnership); coach mode's players are too.
     One set of rules for all of them: the sheet comes from cmGenSheet, the body from genBody, growth from cmGain.
     fpMake draws from the dice in force, so the caller chooses whose dice. Nothing here reads Lily's career. */
  var FP_NEEDS = ['SK', 'clamp', 'WD_ARCH', 'cmOvr', 'cmGenSheet', 'genBody', 'cmGain', 'TVK', 'growF', 'bodyGrowAt', 'bodyWeek', 'trCalc', 'trInjWeeks', 'rnd'];
  function fpIs(p) { return !!(p && p.s); }
  // make world player p a full player: a sheet at her rating and type, ceilings from her potential, a body for her age
  function fpMake(W, p) {
    if (!p || p.s) return p;
    var arch = WD_ARCH[p.a] || 'allround', age = W.y - p.by, s = cmGenSheet(p.o, arch), d = p.o - cmOvr(s), up = Math.max(1, p.pt / Math.max(1, p.o));
    p.s = {}; p.xp = {}; p.cp = {};
    SK.forEach(function (k) { p.s[k] = clamp(Math.round(s[k] + d), 5, 95); p.xp[k] = 0; p.cp[k] = clamp(Math.round(p.s[k] * up), p.s[k], 97); });
    p.g = 'f'; p.bd = genBody('f', p.o * TVK, age < 19 ? age : null);
    if (age < 19) { p.bd.rr = Math.round(p.bd.reach / p.bd.h * 1000) / 1000; p.bd.adultH = Math.round(p.bd.h / growF(age, 'f') * 10) / 10; }   // a junior keeps growing (bodyGrowAt)
    return p;
  }
  // back to a rating and a type: her sheet, XP, body and ceilings go; her name, look and results stay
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
  function fpTrainWeek(p, st, t, age, yrFrac, B, ev) {
    var out = { ups: [], hurt: 0, spurt: bodyGrowAt(p.bd, age + yrFrac) ? 1 : 0 };
    if (st.inj > 0) { st.inj--; st.e = clamp(st.e + 25, 0, 100); bodyWeek(p.bd, { rec: 2 }, age); return out; }
    if (ev) { st.e = clamp(st.e + 12, 0, 100); bodyWeek(p.bd, { hit: 1, block: 0.6, def: 0.8, pass: 0.6, serve: 0.4, set: 0.5, sand: 0.5 }, age); return out; }
    var R = trCalc(p, t, { B: B, age: age, energy: st.e, base: 20 });
    out.ups = fpGain(p, R.x, clamp(st.e / 70, 0.45, 1.1), age);
    bodyWeek(p.bd, t, age);
    st.e = clamp(st.e + R.dE, 0, 100);
    if (rnd() < R.risk) { out.hurt = st.inj = trInjWeeks(R); st.injN = (st.injN || 0) + 1; }
    return out;
  }
