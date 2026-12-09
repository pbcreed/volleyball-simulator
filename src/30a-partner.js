  /* ---------- Lily's partner (docs/partners.md; Stage 0: one home for the partner) ----------
     Who her partner is and how good she is live on her world player (src/17, C.cm.world.P, paired with Lily: m 'L'):
       n name, lk look, a archetype (WD_ARCH index), s skill sheet, xp skill XP in progress, bd body, g gender.
     The career keeps only the partnership in c.partner:
       wid world player id, role, growth, xpm, rel, split, trait, chem (and sub on very old saves).
     A partner with no world player (a career without a world, such as some retired ones) keeps everything in c.partner.
     Read her with ptView(c): a fresh object each time, so writing to it changes nothing except her skill sheet and look,
     which are her own objects. Change her with the pt* functions below.
     These rules use only plain JavaScript, the world (src/17) and the shared helpers in PT_NEEDS: tests/partners.js runs
     them in Node with nothing else. */
  var PT_NEEDS = ['SK', 'clamp', 'rnd', 'oneOf', 'hashN', 'cmOvr', 'cmNeed', 'cmAgeMult'];
  var PT_SELF = { n: 'name', lk: 'look', s: 's', xp: 'xp', bd: 'bd', g: 'g' };   // world player field: old c.partner field (a = arch, below)
  var PT_CHEM = { match: 3, week: 0.4, max: 100 };   // chemistry: per match together, per training week together, top
  var CM_PGROW = { rising: 6.6, steady: 4.6, peaked: 0 };   // weekly XP base by growth (see ptGrow)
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
    if (!r.trait) r.trait = cmTraitOf({ name: p.n });   // her personality comes from her name, as before
    return r;
  }
  // she leaves Lily: back in the pool with her rating; her sheet, XP and body go (a new partnership makes a new sheet), name and look stay
  function ptDrop(p) { if (!p) return; delete p.s; delete p.xp; delete p.bd; delete p.g; }
  // an older save, once: everything moves onto her world player. True if anything changed.
  function ptHomeFix(c) {
    var r = c && c.partner; if (!r) return false;
    var p = r.s && r.wid && c.world ? wdById(c.world, r.wid) : null;
    if (p) { ptMove(r, p); return true; }
    if (!r.trait && r.name) { cmTraitOf(r); return true; }   // no world player: she keeps everything, and her personality is saved now
    return false;
  }
  function ptChem(c, d) { var r = c && c.partner; if (r) r.chem = clamp((r.chem || 0) + d, 0, PT_CHEM.max); }
  // a match together: chemistry; a training week: chemistry (not while Lily is hurt) and her own training
  function ptMatch(c) { ptChem(c, PT_CHEM.match); }
  function ptWeek(c) { if (c.partner && !c.inj) ptChem(c, PT_CHEM.week); ptGrow(c); }
  // partners train on the same XP rules Lily does: a skill point costs the same, younger is faster, higher is slower.
  // A rising partner trains like Lily on a normal Balanced week; a steady one a bit less; a peaked one doesn't improve
  // (now and then she slips a point). They coast once they're clearly better than Lily.
  function ptGrow(c) {
    var v = ptView(c); if (!v) return; var s = v.s, g = v.growth || 'steady', base = CM_PGROW[g] != null ? CM_PGROW[g] : 4.6;
    var p = ptHome(c), own = p || c.partner; if (!own.xp) own.xp = {}; var xp = own.xp;
    if (!base) { if (rnd() < 0.08) { var kd = oneOf(SK); s[kd] = Math.max(5, s[kd] - 1); } return; }
    if (cmOvr(s) - cmOvr(c.s) >= (g === 'rising' ? 5 : 3)) return;
    var sch = c.stage === 'college' && c.school ? c.school.tb : 1;
    SK.forEach(function (k) {
      xp[k] = (xp[k] || 0) + base * cmAgeMult(c.age) * clamp((86 - s[k]) / 18, 0.08, 1) * sch;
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
