(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var tokC = {};   // theme colors are cached; reset when the theme or scene changes
  var tok = function (n) { var v = tokC[n]; if (v === undefined) v = tokC[n] = getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; return v; };
  var tokReset = function () { tokC = {}; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var sig = function (x) { return 1 / (1 + Math.exp(-x)); };
  var rnd = Math.random;

  var SK = ['serve', 'pass', 'set', 'hit', 'block', 'def', 'mental'];
  var SKL = { serve: 'Serve', pass: 'Pass', set: 'Set', hit: 'Hit', block: 'Block', def: 'Defense', mental: 'Mental' };
  var DEFAULT_ELI = { serve: 50, pass: 32, set: 51, hit: 30, block: 40, def: 52, mental: 34 };
  /* ---- playtest build (Dec 8, 2026): version, tester view, feedback. One place for all three. ---- */
  /* GAME_BUILD, GAME_VERSION and PATCH_NOTES are in src/10a-patch-notes.js, generated from docs/patch-notes.md. */
  var FEEDBACK_URL = '';   // a page testers can open to leave feedback (an itch.io page, a form). Empty: testers copy a report instead.
  var TESTER_BUILD = false;   // `npm run build:tester` makes a copy of the game with this true: personal features gone, no switch
  var TESTER_KEY = 'volley-tester';   // this device only (never in a save): '1' = tester view on
  function testerOn() { if (TESTER_BUILD) return true; try { return localStorage.getItem(TESTER_KEY) === '1'; } catch (e) { return false; } }
  var ERR_LOG = [];   // the last few page errors, copied into the feedback report
  var SVT = ['basic', 'sky', 'float', 'jumpfloat', 'topspin'];
  var SVL = { basic: 'Basic', sky: 'Skyball', float: 'Float', jumpfloat: 'Jump float', topspin: 'Jump topspin' };
  /* ---------- abilities: skill level says when you CAN learn it; learning it and match reps make it reliable ----------
     Techniques (Eli, Dec 9, picks 1B 2C 3B 3C 4C 5C 6C 7B 8A) can be tried early: tl = the try level, lv = the steady level.
     Below lv a technique learns slower (abRate) and stops at a ceiling (abCap) that rises with the skill. ag / sj = age and sand-jump gates. */
  var DSUB = ['rd', 'dg', 'ef'], DSL = { rd: 'Reading', dg: 'Digging', ef: 'Effort' };
  var ABC = { hit: 'Hitting', serve: 'Serving', set: 'Setting', block: 'Blocking', mental: 'Mental', def: 'Defense' };
  var ABIL = {
    cross: { c: 'hit', sk: 'hit', lv: 0, base: 1, n: 'Cross swing' },
    roll: { c: 'hit', sk: 'hit', lv: 0, base: 1, n: 'Roll shot' },
    middle: { c: 'hit', sk: 'hit', lv: 14, wk: 1, n: 'Seam swing', d: 'Swing between the two defenders.' },
    line: { c: 'hit', sk: 'hit', lv: 28, tl: 18, wk: 2, n: 'Line swing', d: 'Straight down the sideline. Scores more, misses more.' },
    poke: { c: 'hit', sk: 'hit', lv: 40, tl: 30, wk: 3, n: 'Pokey / cobra', d: 'Knuckles or rigid fingers over the block. Sloppy ones get whistled as an open-hand tip.' },
    highline: { c: 'hit', sk: 'hit', lv: 46, tl: 34, wk: 3, n: 'High line shot', d: 'Loft it deep down the line over the defender.' },
    vision: { c: 'hit', sk: 'hit', lv: 50, wk: 3, n: 'Read the block', d: 'See the block (or the fake) in the air and hit around it.' },
    tool: { c: 'hit', sk: 'hit', lv: 54, wk: 3, n: 'Tool the block', d: "Wipe it off the blocker's hands on purpose." },
    cut: { c: 'hit', sk: 'hit', lv: 58, tl: 44, wk: 4, n: 'Cut shot', d: 'Sharp angle just over the net. A weapon, but easy to miss.' },
    heavy: { c: 'hit', sk: 'hit', lv: 70, wk: 5, n: 'Heavy arm', d: 'Pro power. Balls come off the arm too hard for weak diggers to control.' },
    float: { c: 'serve', sk: 'serve', lv: 20, tl: 12, wk: 2, n: 'Float serve', d: 'No spin, so it dances. The bread-and-butter beach serve.' },
    sky: { c: 'serve', sk: 'serve', lv: 34, tl: 24, wk: 2, n: 'Skyball', d: 'Straight up into the sun and wind. Ugly to pass, risky to serve.' },
    zone: { c: 'serve', sk: 'serve', lv: 42, tl: 30, wk: 3, n: 'Zone serving', d: 'Hit the seam, the line or the deep corner on purpose.' },
    jumpfloat: { c: 'serve', sk: 'serve', lv: 52, tl: 38, ag: 14, wk: 4, n: 'Jump float', d: 'A float from higher and faster.' },
    topspin: { c: 'serve', sk: 'serve', lv: 68, tl: 50, ag: 14, sj: 30, wk: 5, n: 'Jump topspin', d: 'The heater. Aces and misses both go up.' },
    hand: { c: 'set', sk: 'set', lv: 32, tl: 18, wk: 3, n: 'Hand setting', d: 'Cleaner sets, but sand refs whistle doubles and lifts.' },
    opt: { c: 'set', sk: 'set', lv: 44, wk: 3, n: 'Option on two', d: 'Attack a tight pass on the second contact.' },
    jset: { c: 'set', sk: 'set', lv: 54, tl: 42, ag: 14, wk: 3, n: 'Jump set', d: 'Save passes that drift tight to the net.' },
    bset: { c: 'set', sk: 'set', lv: 62, wk: 4, n: 'Set out of trouble', d: 'Turn a shanked pass into something hittable.' },
    line1: { c: 'block', sk: 'block', lv: 0, base: 1, n: 'Block 1 (line)' },
    angle2: { c: 'block', sk: 'block', lv: 0, base: 1, n: 'Block 2 (angle)' },
    pull: { c: 'block', sk: 'block', lv: 20, wk: 2, n: 'Pull (5)', d: 'Drop off the net and defend instead of blocking.' },
    fake3: { c: 'block', sk: 'block', lv: 42, tl: 32, wk: 3, n: 'Block 3 (fake cross)', d: 'Show angle, then slide and take line.' },
    fake4: { c: 'block', sk: 'block', lv: 50, tl: 38, wk: 3, n: 'Block 4 (fake line)', d: 'Show line, then take the angle.' },
    seal: { c: 'block', sk: 'block', lv: 64, wk: 4, n: 'Seal the net', d: 'Big hands over the tape. More stuffs.' },
    reset: { c: 'mental', sk: 'mental', lv: 35, wk: 2, n: 'Short memory', d: 'Errors sting less. Next ball.' },
    leader: { c: 'mental', sk: 'mental', lv: 50, wk: 3, n: 'Floor general', d: 'Picks the team up and keeps the calls clean.' },
    clutch: { c: 'mental', sk: 'mental', lv: 58, wk: 3, n: 'Clutch', d: 'Plays better on set and match point.' },
    ice: { c: 'mental', sk: 'mental', lv: 70, wk: 4, n: 'Ice in the veins', d: 'Serves tough when it matters most.' },
    tomahawk: { c: 'def', sk: 'dg', lv: 34, wk: 2, n: 'Tomahawk', d: 'Overhead dig on hard balls at the head. Fewer shanks.' },
    pancake: { c: 'def', sk: 'ef', lv: 46, wk: 3, n: 'Pancake', d: 'Hand flat on the sand under a ball that was already down.' },
    sniff: { c: 'def', sk: 'rd', lv: 54, wk: 3, n: 'Shot reader', d: 'Smells rolls, pokes and cuts before they leave the hand.' }
  };
  var ABK = Object.keys(ABIL), CALLAB = { line: 'line1', angle: 'angle2', pull: 'pull', fake3: 'fake3', fake4: 'fake4' };
  function hashN(t) { var h = 7; t = String(t || ''); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h >>> 0; }
  // seeded dice: the engine, playback and replays all use it, so it lives here with hashN
  function srng(seed) { var a = seed >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // defense is three things: reading the hitter, controlling hard balls, and refusing to let anything drop. Without saved
  // splits they come from her name: hn, the name she was made with, when she has been renamed (so a rename plays the same)
  function dsubOf(p, k) {
    if (p[k] != null) return p[k];
    var d = p.def != null ? p.def : 50;
    if (p.ds) return clamp(Math.round(d + (p.ds[k] || 0)), 1, 99);
    var h = hashN(p.hn || p.name || p.id), o = { rd: (h & 15) - 7.5, dg: ((h >> 4) & 15) - 7.5, ef: ((h >> 8) & 15) - 7.5 }, m = (o.rd + o.dg + o.ef) / 3;
    return clamp(Math.round(d + (o[k] - m) * 0.8), 1, 99);
  }
  function abSk(p, sk) { return DSL[sk] ? dsubOf(p, sk) : (p[sk] || 0); }
  function abTry(A) { return A.tl != null ? A.tl : A.lv; }
  function abFrac(A, v) { return A.tl == null || v >= A.lv ? 1 : clamp((v - A.tl) / (A.lv - A.tl), 0, 1); }   // 0 at the try level, 1 at the steady level
  function abCap(A, v) { return 0.4 + 0.6 * abFrac(A, v); }    // the most reliable it can get at this skill
  function abRate(A, v) { return 0.25 + 0.75 * abFrac(A, v); }  // how much each rep counts
  function abGate(A, age, bd) { if (A.ag && age != null && age < A.ag) return 'age'; if (A.sj && bd && bodyStats(bd).sj < A.sj) return 'jump'; return ''; }
  // players the game makes up: steady techniques 60-100% reliable; tried-early ones 30-60%, by how close the skill is to steady
  function autoAb(p) { var o = {}; ABK.forEach(function (k) { var A = ABIL[k]; if (A.base) { o[k] = 1; return; } if (abGate(A, p.age, p.bd)) return; var v = abSk(p, A.sk); if (v >= A.lv) o[k] = clamp(0.6 + (v - A.lv) / 20, 0.6, 1); else if (v >= abTry(A)) o[k] = Math.round((0.3 + 0.3 * abFrac(A, v)) * 100) / 100; }); return o; }
  function abFull(p) { if (!p.ab) return autoAb(p); var o = {}; ABK.forEach(function (k) { if (ABIL[k].base) o[k] = 1; else if (p.ab[k] > 0) o[k] = p.ab[k]; }); return o; }
  function abM(p, k) { return p._ab ? (p._ab[k] || 0) : 1; }
  function abU(p, k) { if (p._use) p._use[k] = (p._use[k] || 0) + 1; }
  function abPrep(p) {
    DSUB.forEach(function (k) { p['_' + k] = dsubOf(p, k); });
    p._ab = abFull(p); if (!p._use) p._use = {};
    var A = p.atk || DEF_ATK, can = A.can.filter(function (t) { return p._ab[t] > 0; });
    if (!can.length) can = ['cross', 'roll'];
    var apri = (A.pri || []).filter(function (t) { return can.indexOf(t) >= 0; });
    var made = !p.ab, steady = function (t) { return !made || t === 'basic' || p._ab[t] >= 0.6; };   // made-up players lead with what they do reliably and try the rest now and then
    var fav0 = can.indexOf(A.fav) >= 0 ? A.fav : can[0]; if (!steady(fav0)) fav0 = can.filter(steady)[0] || fav0;
    p._atk = { can: can, fav: apri[0] || fav0, style: A.style, pri: apri };
    var S2 = p.sr || DEF_SR, sc = S2.can.filter(function (t) { return t === 'basic' || p._ab[t] > 0; });
    if (!sc.length) sc = ['basic'];
    var spr = (S2.pri || []).filter(function (t) { return sc.indexOf(t) >= 0; });
    var pref0 = sc.indexOf(S2.pref) >= 0 ? S2.pref : sc[sc.length - 1]; if (!steady(pref0)) { var ss = sc.filter(steady); pref0 = ss.length ? ss[ss.length - 1] : pref0; }
    p._sr = { can: sc, pref: spr[0] || pref0, weak: S2.weak || [], side: S2.side || 'none', pri: spr };
  }
  // 3C (Eli, Dec 9): a technique below its steady level has good and bad days. One draw per player per such technique, at match start
  function abDayDraw(ps) {
    var d = {}; ps.forEach(function (p, i) { Object.keys(p._ab || {}).sort().forEach(function (k) { var A = ABIL[k], m = p._ab[k]; if (A && A.tl != null && m > 0 && m < 1 && abSk(p, A.sk) < A.lv) { (d[i] = d[i] || {})[k] = Math.round((rnd() * 2 - 1) * 100) / 100; } }); }); return d;
  }
  function abDayApply(ps, d) {
    if (!d) return; ps.forEach(function (p, i) { var o = d[i]; if (!o || !p._ab) return; Object.keys(o).forEach(function (k) { var m = p._ab[k]; if (m > 0 && m < 1) p._ab[k] = clamp(m + o[k] * 0.35 * (1 - m), 0.05, 1); }); });
  }
  // reps in matches make a new ability reliable (practice counts half)
  function abLearn(ps, plan) {
    ps.forEach(function (p) {
      if (!p.abRef || p._learned) return; p._learned = true; p._gain = []; p._prog = []; p._abBase = {}; p._noted = p._noted || {};
      Object.keys(p._use || {}).forEach(function (k) {
        var m = p.abRef[k]; if (!(m > 0) || m >= 1) return;
        var A = ABIL[k], v = A ? abSk(p, A.sk) : 99, cap = A ? abCap(A, v) : 1; if (m >= cap) return;   // below the steady level: slower, and only up to the ceiling (an older, higher value is kept)
        var n = Math.min(8, p._use[k]), m2 = Math.min(cap, m + n * 0.02 * (1.1 - m) * (plan && plan.drill ? 0.5 : 1) * (A ? abRate(A, v) : 1));
        if (m2 - m >= 0.005) p._prog.push({ k: k, a: m, b: m2, n: p._use[k] });
        [0.5, 0.75, 1].forEach(function (th) { if (m < th && m2 >= th) p._gain.push({ k: k, th: th }); });
        p._abBase[k] = m; p.abRef[k] = Math.round(m2 * 1000) / 1000;
      });
      // a resumed match can cross the same threshold again: announce each one once per match
      if (p.abNote) p._gain.forEach(function (g) { var id = g.k + ':' + g.th; if (!p._noted[id]) { p._noted[id] = 1; p.abNote(g.k, g.th); } });
    });
  }
  /* ---- abilities inside the careers: c.ab (reliability 0..1), c.proj (what's being learned), c.prog (weeks put in), c.ds (defense mix) ---- */
  var abFold = {};
  function abCareerFix(c, name, src) {
    if (!c.ds) {
      if (src && src.rd != null && src.def != null) c.ds = { rd: src.rd - src.def, dg: (src.dg || src.def) - src.def, ef: (src.ef || src.def) - src.def };
      else { var h = hashN(name + (c.arch || '') + (c.year || '')); c.ds = { rd: (h % 7) - 3, dg: ((h >> 3) % 7) - 3, ef: 0 }; c.ds.ef = -(c.ds.rd + c.ds.dg); }
      if (c.arch === 'defender') { c.ds.rd += 2; c.ds.ef += 2; c.ds.dg -= 4; } else if (c.arch === 'blocker') { c.ds.dg += 3; c.ds.ef -= 3; }
    }
    if (!c.ab) { var pp = Object.assign({ name: name, ds: c.ds }, c.s), a = autoAb(pp); c.ab = {}; ABK.forEach(function (k) { if (!ABIL[k].base && a[k]) c.ab[k] = Math.round(a[k] * 100) / 100; }); }
    if (!c.prog) c.prog = {};
    if (c.proj === undefined) c.proj = null;
    if (!c.demph) c.demph = 'bal';
  }
  // the one rule for "can start learning it now" (the Learn buttons, the ready list and the news all use it)
  function abCanLearn(c, k) { var A = ABIL[k]; return !!A && !A.base && !(c.ab[k] > 0) && abSkOf(c, A.sk) >= abTry(A) && !abGate(A, c.age, c.bd); }
  function abReady(c) { return ABK.filter(function (k) { return c.proj !== k && abCanLearn(c, k); }); }
  // tell the player once when a skill crosses an ability's threshold
  function abAnnounce(c, who, news, toast) {
    if (!c.abSeen) { c.abSeen = {}; abReady(c).forEach(function (k) { c.abSeen[k] = 1; }); return; }
    var nw = abReady(c).filter(function (k) { return !c.abSeen[k]; });
    nw.forEach(function (k) { c.abSeen[k] = 1; news('New ability ready to learn: ' + ABIL[k].n + ', unlocked at ' + (DSL[ABIL[k].sk] || SKL[ABIL[k].sk]) + ' ' + abTry(ABIL[k]) + (abTry(ABIL[k]) < ABIL[k].lv ? ' (shaky until ' + ABIL[k].lv + ')' : '') + '. Pick it on the ' + (who === 'Bare' ? 'Week' : 'Train') + ' screen.', true); });
    if (nw.length && toast) toast(nw);
  }
  function abSkOf(c, sk) { return DSL[sk] ? clamp(Math.round(c.s.def + (c.ds[sk] || 0)), 1, 99) : c.s[sk]; }
  function abHas(c, t) { return !!(ABIL[t] && (ABIL[t].base || (c.ab && c.ab[t] > 0))); }
  // one training week: defense emphasis reshapes the mix, and the current project gets closer
  // hrs (Lily): this week's training hours by skill. Hours on a skill are reps for the abilities she has in it (5C: less than match reps)
  function abWeek(c, focus, intF, who, news, toast, hrs) {
    if (hrs && intF > 0) Object.keys(c.ab).forEach(function (k) {
      var A = ABIL[k], m = c.ab[k]; if (!A || A.base || !(m > 0) || m >= 1) return;
      var h = hrs[DSL[A.sk] ? 'def' : A.sk] || 0, v = abSkOf(c, A.sk), cap = abCap(A, v); if (!(h > 0) || m >= cap) return;
      c.ab[k] = Math.round(Math.min(cap, m + Math.min(3, h) * 0.5 * 0.02 * (1.1 - m) * abRate(A, v) * Math.min(1.3, intF)) * 1000) / 1000;
    });
    if (c.demph && c.demph !== 'bal' && (focus === 'def' || focus === 'balanced') && intF > 0) {
      var sh = (focus === 'def' ? 0.8 : 0.3) * Math.min(1.3, intF);
      DSUB.forEach(function (k) { c.ds[k] = clamp(c.ds[k] + (k === c.demph ? sh : -sh / 2), -20, 20); });
      var mm = (c.ds.rd + c.ds.dg + c.ds.ef) / 3; DSUB.forEach(function (k) { c.ds[k] = Math.round((c.ds[k] - mm) * 10) / 10; });
    }
    var k = c.proj; if (!k || !ABIL[k] || !(intF > 0)) return;
    c.prog[k] = Math.round(((c.prog[k] || 0) + intF) * 100) / 100;
    if (c.prog[k] >= ABIL[k].wk) { c.ab[k] = 0.3; c.proj = null; delete c.prog[k]; news(who + ' learned ' + ABIL[k].n + '! It will be shaky until it gets some match reps.', true); if (toast) toast(k); }
  }
  function abPanelHtml(c, who, attr) {
    var cur = c.proj && ABIL[c.proj], pg = cur ? (c.prog[c.proj] || 0) : 0;
    var head = cur ? '<div class="abproj"><span class="mini">Learning now</span><b>' + cur.n + '</b><span class="xpt2"><i style="width:' + Math.min(100, Math.round(pg / cur.wk * 100)) + '%"></i></span><span class="mini">' + Math.round(pg / cur.wk * 100) + '% learned' + infoChip(cur.n, cur.d + '\n\nA normal training week adds about ' + Math.round(70 / cur.wk) + '%. Rest weeks and injuries pause it; hard weeks speed it up.') + '</span></div>'
      : '<div class="abproj idle"><b>Nothing in the works.</b><span class="mini">' + (abReady(c).length ? abReady(c).length + ' ready to learn now: ' + abReady(c).map(function (k) { return ABIL[k].n; }).join(', ') + '. ' : 'Nothing is unlocked yet; raise a skill to open one up. ') + infoChip('Abilities', 'Training weeks teach an ability; match reps make it reliable, and training hours on its skill help a little. A new one misses a lot at first.\n\nTechniques can be tried before the skill is steady. Until then they learn slower, can\'t get past a ceiling set by the skill, and come and go from match to match.') + '</span></div>';
    var cats = Object.keys(ABC).map(function (cat) {
      var ks = ABK.filter(function (k) { return ABIL[k].c === cat && !ABIL[k].base; }), have = ks.filter(function (k) { return c.ab[k] > 0; }).length;
      var rows = ks.map(function (k) {
        var A = ABIL[k], m = c.ab[k] || 0, sv = abSkOf(c, A.sk), skn = DSL[A.sk] || SKL[A.sk], st, tl = abTry(A), gt = abGate(A, c.age, c.bd), cap = abCap(A, sv);
        if (m > 0) st = '<span class="abst ok">' + (m >= 1 ? 'Mastered' : Math.round(m * 100) + '% reliable') + '</span><span class="xpt2"><i style="width:' + Math.round(m * 100) + '%"></i></span>' + (m < 1 && cap < 1 ? '<span class="mini">max ' + Math.round(cap * 100) + '% until ' + skn + ' ' + A.lv + '</span>' : '');
        else if (c.proj === k) st = '<span class="abst on">Learning</span>';
        else if (sv >= tl && !gt) st = '<button type="button" class="btn ghost abgo" ' + attr + '="abl" data-k="' + k + '">' + ((c.prog[k] || 0) > 0 ? 'Resume' : 'Learn') + ' · ' + Math.ceil(A.wk / 0.7) + ' wk</button>' + (sv < A.lv ? '<span class="mini">shaky until ' + skn + ' ' + A.lv + '</span>' : '');
        else if (sv >= tl) st = '<span class="abst lock">' + (gt === 'age' ? 'Needs age ' + A.ag : 'Needs a higher jump') + '</span>';
        else st = '<span class="abst lock">Needs ' + skn + ' ' + tl + '</span><span class="mini">now ' + sv + '</span>';
        return '<div class="abrow' + (m > 0 ? ' have' : sv < tl || gt ? ' lock' : '') + '"><div><b class="tt" tabindex="0"' + tipA(A.n, A.d + (A.tl != null ? '\n\nTry it at ' + skn + ' ' + A.tl + '; steady at ' + A.lv + '.' + (A.ag ? ' Age ' + A.ag + ' or older' + (A.sj ? ', with enough jump.' : '.') : '') : '')) + '>' + A.n + '</b></div><div class="abr">' + st + '</div></div>';
      }).join('');
      return '<details class="abcat" data-abfold="' + cat + '"' + (abFold[cat] ? ' open' : '') + '><summary><span>' + ABC[cat] + '</span><span class="mini">' + have + ' of ' + ks.length + '</span></summary>' + rows + '</details>';
    }).join('');
    return '<section class="panel abp"><div class="ptitle px">' + icon('star', 12) + ' ABILITIES' + infoChip('Abilities', 'Special moves unlocked by skill levels. Hover a name to see what it does.') + '</div>' + head + cats + '</section>';
  }

  /* ---------- tooltips: any element with data-tip (and an optional data-tiph title) ---------- */
  var SKD = {
    serve: 'How tough and accurate the serve is. Higher means more aces and fewer misses, and it opens up tougher serves (float, jump float, topspin).',
    pass: 'Serve receive: getting the serve up to the setting spot. Good passes give the setter options and set up the option on two; low Pass means shanks and aces against.',
    set: 'The second ball, by hand or bump. Better sets mean better swings for the partner and fewer handling calls.',
    hit: 'Attacking: power, placement and range of shots. Higher means more kills, fewer errors, and more shots to choose from (line, high line, cut).',
    block: 'Work at the net: stuff blocks, touches, and taking away line or angle. Matters most for whoever takes the net; a full-time defender rarely uses it.',
    def: 'Defense: Reading, Digging and Effort combined. Matters most for whoever stays back while the partner blocks.',
    mental: 'Composure. How much errors and runs rattle her, how she plays on big points, and whether she lifts or drags her partner.'
  };
  var DSD = { rd: 'Reading the hitter early to get to the right spot.', dg: 'Controlling hard-driven balls. Low Digging means shanks your partner has to chase.', ef: 'Chasing down rolls, pokes and tips, and getting a hand on everything.' };
  var STD = { K: 'Kills: attacks that scored.', E: 'Attack errors: hit out, into the net, blocked down or called.', TA: 'Total attacks.', 'Hit%': 'Hitting percentage: (kills - errors) / attacks. Around .300 is good on sand.', Ace: 'Serves that scored outright.', SE: 'Serve errors.', 'Srv%': 'Share of serves that went in.', Blk: 'Stuff blocks.', Dig: 'Digs: attacks kept off the sand.', GD: 'Great digs: hard-driven balls or diving saves.', Ast: 'Assists: sets that led to a kill.', SA: 'Set attempts.', 'Set%': 'Share of sets that were good.', BHE: 'Ball-handling errors: doubles and lifts called on a set.', NF: 'Net faults.', Rec: 'Serve receptions.', SRE: 'Serve receive errors: aces and shanks given up.', PR: 'Pass rating, 1 to 3. 2.2 or better is solid.' };
  var TIPS = { el: null, tgt: null, timer: 0, lp: 0, ate: false };
  // phone layout and touch screens explain on tap or press-and-hold; hover and focus never pop the full-screen sheet
  // (a tap also fires a mouseover, which used to open it over the button just tapped)
  // a calm pause before the first tip, a shorter one between neighbours (Eli, Dec 7: never at once); in the match a longer
  // one, with a sand line filling under what the pointer rests on (Eli, Dec 8: 1B), and only where tipOk allows (src/34)
  document.addEventListener('mouseover', function (e) {
    if (tipSheetMode()) return; var t = e.target.closest && e.target.closest('[data-tip]'); if (t && (t === TIPS.tgt || t === TIPS.pend)) return;   // (a null t must still cancel a waiting tip: null === null had kept it going)
    clearTimeout(TIPS.timer); TIPS.pend = null; tipCharge(null); if (!t || !tipOk(t, 'hover')) { tipHide(); return; }
    var nx = TIPS.tgt || Date.now() - (TIPS.lastHide || 0) < 400, z = tipZone(t), w = z ? (nx ? TIPM.next : TIPM.wait) : (nx ? TIP_NEXT : TIP_WAIT);
    if (z) tipCharge(t, w);
    TIPS.pend = t; TIPS.timer = setTimeout(function () { TIPS.pend = null; tipCharge(null); if (t.isConnected && t.matches(':hover')) tipShow(t); }, w);   // only if the pointer is still on it
  });
  document.addEventListener('focusin', function (e) { if (tipSheetMode()) return; var t = e.target.closest && e.target.closest('[data-tip]'); if (t && e.target.matches(':focus-visible')) tipShow(t); });
  document.addEventListener('focusout', tipHide);
  document.addEventListener('scroll', tipHide, true);
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') { clearTimeout(TIPS.timer); TIPS.pend = null; tipCharge(null); if (TIPS.tgt && !e.target.closest('.tipbox')) { tipCloseFrom(0); TIPS.tgt = null; TIPS.lastHide = Date.now(); } return; }   // pressing anything closes the tip so it never covers the click
    var t = e.target.closest('[data-tip]'); tipHide(); TIPS.ate = false; if (!t) return;
    TIPS.lp = setTimeout(function () { TIPS.ate = true; tipShow(t); }, 450);   // press and hold to read a tooltip on a phone
  });
  ['pointerup', 'pointercancel', 'pointermove'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.pointerType === 'touch' && (ev !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6)) clearTimeout(TIPS.lp); }); });
  document.addEventListener('click', function (e) { if (TIPS.ate) { TIPS.ate = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', function (e) { if (TIPS.ate || (e.target.closest && e.target.closest('[data-tip]') && e.pointerType === 'touch')) e.preventDefault(); });
  function tipA(h, s) { return ' data-tiph="' + esc(h) + '" data-tip="' + esc(s) + '"'; }
  function infoChip(h, s) { return '<span class="infoc" tabindex="0"' + tipA(h, s) + '>?</span>'; }
  function dsubHtml(c, attr) {
    var rows = DSUB.map(function (k) { var v = abSkOf(c, k); return '<div class="srow"><span class="tt" tabindex="0"' + tipA(DSL[k], DSD[k]) + '>' + DSL[k] + '</span><span class="xpt2"><i style="width:' + v + '%"></i></span><b class="px">' + v + '</b></div>'; }).join('');
    var em = [['bal', 'Even'], ['rd', 'Reading'], ['dg', 'Digging'], ['ef', 'Effort']].map(function (o) { return '<button type="button" class="btn ghost" ' + attr + '="demph" data-v="' + o[0] + '" aria-pressed="' + (c.demph === o[0]) + '">' + o[1] + '</button>'; }).join('');
    return '<div class="dsub"><span class="label">Defense is three skills</span><div class="sgrid">' + rows + '</div><span class="label">Defense emphasis</span><div class="mates" role="group">' + em + infoChip('Defense emphasis', 'Shifts which of the three defense skills grows on Defense weeks, and a little on Balanced weeks.') + '</div></div>';
  }
  document.addEventListener('toggle', function (e) { var d = e.target; if (d && d.dataset && d.dataset.abfold) abFold[d.dataset.abfold] = d.open; }, true);
  var SVQ = { basic: { err: 0.55, ace: 0.45, pr: -9, g: 0 }, sky: { err: 1.3, ace: 1.1, pr: -3, g: 0 }, float: { err: 1, ace: 1, pr: 0, g: 0 }, jumpfloat: { err: 1.25, ace: 1.2, pr: 4, g: 50 }, topspin: { err: 1.9, ace: 1.4, pr: 7, g: 58 } };
  var SZQ = { body: { e: 0.85, a: 0.8, p: 0 }, deep: { e: 1.3, a: 1.1, p: 2 }, short: { e: 1.25, a: 0.7, p: 1 }, seam: { e: 1, a: 1.35, p: 2 }, line: { e: 1.35, a: 1.15, p: 2 } };   // a serve zone's error, ace and passing-difficulty factors
  var DEF_SR = { can: ['basic', 'float'], pref: 'float', weak: [], side: 'none' };
  var ELI_SR = { can: ['basic', 'float'], pref: 'float', weak: [], side: 'right' };
  function cleanSR(r, def) {
    r = r || {}; def = def || DEF_SR;
    var can = Array.isArray(r.can) ? SVT.filter(function (t) { return r.can.indexOf(t) >= 0; }) : def.can.slice();
    if (!can.length) can = def.can.slice();
    var pref = can.indexOf(r.pref) >= 0 ? r.pref : can.indexOf(def.pref) >= 0 ? def.pref : can[can.length - 1];
    var weak = Array.isArray(r.weak) ? SVT.filter(function (t) { return r.weak.indexOf(t) >= 0; }) : def.weak.slice();
    var side = ['none', 'left', 'right'].indexOf(r.side) >= 0 ? r.side : def.side;
    var o = { can: can, pref: pref, weak: weak, side: side };
    if (Array.isArray(r.pri)) { o.pri = r.pri.filter(function (t, i, a) { return can.indexOf(t) >= 0 && a.indexOf(t) === i; }); if (o.pri.length) o.pref = o.pri[0]; else delete o.pri; }
    return o;
  }
  var ATT = ['cross', 'line', 'middle', 'roll', 'cut', 'poke', 'highline'], SWINGS = ['cross', 'line', 'middle'];
  var ATL = { cross: 'Cross swing', line: 'Line swing', middle: 'Seam / middle swing', roll: 'Roll shot', cut: 'Cut shot', poke: 'Poke / cobra', highline: 'High line shot' };
  var STYLES = { power: 'Power', balanced: 'Balanced', placement: 'Placement' };
  // how each choice changes the swing: k = attack bonus, e = error multiplier, b = block multiplier
  var DIRQ = { cross: { k: 0, e: 1, b: 1 }, line: { k: 3, e: 1.25, b: 1.1 }, middle: { k: -2, e: 0.85, b: 1 }, roll: { k: -3, e: 0.6, b: 0.4 }, cut: { k: 4, e: 1.4, b: 0.3 }, poke: { k: -4, e: 0.5, b: 0.5 }, highline: { k: 1, e: 0.9, b: 0.3 } };
  var DEF_ATK = { can: ['cross', 'middle', 'roll', 'poke'], fav: 'cross', style: 'balanced' };
  function cleanATK(r, def) {
    r = r || {}; def = def || DEF_ATK;
    var can = Array.isArray(r.can) ? ATT.filter(function (t) { return r.can.indexOf(t) >= 0; }) : def.can.slice();
    if (!can.length) can = def.can.slice();
    var o = { can: can, fav: can.indexOf(r.fav) >= 0 ? r.fav : can.indexOf(def.fav) >= 0 ? def.fav : can[0], style: STYLES[r.style] ? r.style : def.style };
    if (Array.isArray(r.pri)) { o.pri = r.pri.filter(function (t, i, a) { return can.indexOf(t) >= 0 && a.indexOf(t) === i; }); if (o.pri.length) o.fav = o.pri[0]; else delete o.pri; }
    return o;
  }
  var DEFAULT_ROSTER = [
    { id: 'tavren', name: 'Tavren', serve: 62, pass: 52, set: 46, hit: 66, block: 56, def: 55, mental: 45, look: { hair: 'short', hc: 'brown', sk: 2 } },
    { id: 'mirali', name: 'Mirali', serve: 45, pass: 55, set: 55, hit: 40, block: 35, def: 60, mental: 55, look: { hair: 'ponytail', hc: 'brown', sk: 2 } },
    { id: 'corven', name: 'Corven', serve: 48, pass: 48, set: 52, hit: 52, block: 45, def: 48, mental: 55, look: { hair: 'curly', hc: 'black', sk: 3 } },
    { id: 'velori', name: 'Velori', serve: 50, pass: 50, set: 48, hit: 50, block: 40, def: 50, mental: 50, look: { hair: 'long', hc: 'blonde', sk: 1 } }
  ];
  var LCOL = ['gold', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'navy', 'purple', 'pink', 'white', 'gray', 'black'];
  var LOOKS = {
    hair: ['short', 'buzz', 'curly', 'long', 'ponytail', 'bun', 'braids', 'afro', 'mohawk', 'spiky', 'bob', 'pigtails', 'mullet', 'high ponytail', 'top knot', 'space buns', 'locs', 'cornrows', 'pixie', 'wavy', 'fade', 'bald'],
    hc: ['dark', 'black', 'brown', 'blonde', 'red', 'gray', 'platinum', 'auburn', 'pink', 'blue', 'green', 'purple', 'teal'], sk: [1, 2, 3, 4, 5, 6],
    eyes: ['dark', 'brown', 'blue', 'green'], face: ['none', 'freckles', 'eye black', 'zinc nose', 'stubble', 'mustache', 'beard', 'goatee'],
    body: ['average', 'lean', 'athletic', 'sturdy'], height: ['average', 'tall', 'short'],
    emblem: ['none', 'clover', 'heart', 'star', 'trophy', 'sun', 'wave', 'palm', 'paw', 'anchor', 'crown', 'shield', 'wings', 'bolt', 'flame', 'laurel', 'medal', 'diamond'],
    top: ['tee', 'tank', 'muscle tank', 'crop top', 'sports bra', 'long sleeve', 'jersey', 'rash guard', 'hoodie', 'shirtless'], topc: ['team'].concat(LCOL), pattern: ['none', 'stripe', 'side panels', 'chest band', 'yoke', 'sash', 'hem', 'dots'], num: ['none', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
    shorts: ['navy', 'black', 'blue', 'white', 'gold', 'red', 'orange', 'yellow', 'green', 'teal', 'purple', 'pink', 'gray'], slen: ['regular', 'short', 'board shorts', 'compression', 'skort', 'leggings', 'brief'], spat: ['none', 'side stripe', 'two-tone', 'waistband', 'trim', 'print'],
    feet: ['barefoot', 'sand socks', 'shoes'], footc: ['white', 'black', 'gray', 'blue', 'red', 'pink', 'gold', 'green', 'teal', 'purple'],
    head: ['none', 'headband', 'sweatband', 'visor', 'cap', 'backwards cap', 'trucker cap', 'flat brim', 'bucket hat', 'sun hat', 'beanie', 'bandana', 'flower', 'sport hijab'], headc: LCOL.slice(),
    glasses: ['none', 'sunglasses', 'sport shades', 'round shades'], lens: ['black', 'blue mirror', 'gold mirror', 'red mirror', 'purple mirror'],
    wrist: ['none', 'wristbands', 'left only', 'right only', 'watch'], knee: ['none', 'knee pads', 'one knee pad'], sleeve: ['none', 'arm sleeve', 'both arms'],
    ankle: ['none', 'ankle brace'], fingers: ['none', 'taped'], neck: ['none', 'chain', 'puka shells'], ears: ['none', 'studs', 'hoops'], gearc: ['match headwear'].concat(LCOL),
    team: ['auto'].concat(LCOL), tcw: ['top', 'shorts', 'headband', 'wristbands']
  };
  var LOOKL = { body: 'Build', height: 'Height', emblem: 'Chest emblem', hair: 'Hair', hc: 'Hair color', sk: 'Skin', eyes: 'Eyes', face: 'Face', top: 'Top', topc: 'Top color', pattern: 'Top design', num: 'Number', shorts: 'Bottoms color', slen: 'Bottoms style', spat: 'Bottoms design', feet: 'Feet', footc: 'Sock / shoe color', head: 'Headwear', headc: 'Headwear color', glasses: 'Eyewear', lens: 'Lens', wrist: 'Wrists', knee: 'Knees', sleeve: 'Sleeves', ankle: 'Ankles', fingers: 'Fingers', neck: 'Neck', ears: 'Ears', gearc: 'Gear color', team: 'Team color', tcw: 'Team color shows on' };
  var GEARK = ['team', 'tcw', 'eyes', 'face', 'top', 'topc', 'pattern', 'emblem', 'num', 'shorts', 'slen', 'spat', 'feet', 'footc', 'head', 'headc', 'glasses', 'lens', 'wrist', 'knee', 'sleeve', 'ankle', 'fingers', 'neck', 'ears', 'gearc'];
  // a hair color from one roll of the dice (u in 0..1), mixed like real players (Eli, Dec 17, 3C): mostly brown and black,
  // then blonde, a few auburn, red and platinum, and about one in twenty dyed
  var HC_MIX = [['brown', 34], ['black', 30], ['blonde', 18], ['auburn', 7], ['red', 3], ['platinum', 3], ['pink', 1], ['blue', 1], ['purple', 1], ['teal', 1], ['green', 1]];
  function hcPick(u) { var n = u * 100; for (var i = 0; i < HC_MIX.length; i++) { n -= HC_MIX[i][1]; if (n < 0) return HC_MIX[i][0]; } return 'brown'; }
  var BASE_LOOK = { body: 'average', height: 'average', emblem: 'none', hair: 'short', hc: 'brown', sk: 2, eyes: 'dark', face: 'none', top: 'tee', topc: 'team', pattern: 'none', num: 'none', shorts: 'navy', slen: 'regular', spat: 'none', feet: 'barefoot', footc: 'white', head: 'none', headc: 'gold', glasses: 'none', lens: 'black', wrist: 'none', knee: 'none', sleeve: 'none', ankle: 'none', fingers: 'none', neck: 'none', ears: 'none', gearc: 'match headwear', team: 'auto', tcw: 'top' };
  var ELI_LOOK = Object.assign({}, BASE_LOOK, { hc: 'dark', shorts: 'blue', head: 'headband', headc: 'gold', top: 'tank' });
  function cleanLook(l, def) {
    l = l || {}; def = def || BASE_LOOK;
    var o = {};
    Object.keys(LOOKS).forEach(function (k) {
      var v = k === 'sk' ? +l[k] : l[k];
      if (k === 'hc' && v === 'eli') v = 'dark';
      o[k] = LOOKS[k].indexOf(v) >= 0 ? v : def[k];
    });
    return o;
  }
  var SHIRTS = { green: '--good', blue: '--up', gold: '--sand', white: '--ball', purple: '--opp', coral: '--leg' };
  var BLANKETS = { pink: '--pink', blue: '--up', gold: '--sand', white: '--ball', green: '--good' };
  var LORI_LOOK = Object.assign({}, BASE_LOOK, { hair: 'long', hc: 'brown', sk: 2, shorts: 'black' });
  function cleanFans(f) {
    f = f || {};
    var lori = cleanLook(f.lori, LORI_LOOK);
    lori.shirt = SHIRTS[f.lori && f.lori.shirt] ? f.lori.shirt : 'green';
    return { show: f.show !== false, lori: lori, clover: { blanket: BLANKETS[f.clover && f.clover.blanket] ? f.clover.blanket : 'pink' } };
  }
  function lookSelects(prefix, look, keys) {
    return keys.map(function (k) {
      return '<label class="lk"><span>' + LOOKL[k] + '</span><select id="' + prefix + '-' + k + '" data-look="' + k + '">' + LOOKS[k].map(function (v) {
        return '<option value="' + v + '"' + (String(look[k]) === String(v) ? ' selected' : '') + '>' + (k === 'sk' ? 'Skin ' + v : v) + '</option>';
      }).join('') + '</select></label>';
    }).join('');
  }
  var TVK = 0.125;
  var tvOf = function (ovr) { return ovr * TVK; };
  var ovrOf = function (p) { var s = 0; SK.forEach(function (k) { s += p[k]; }); return s / SK.length; };
  var LENS = { best3: { n: 3, p: 0, dec: 15, l: '2 of 3 sets' }, one21: { n: 1, p: 21, l: '1 set to 21' }, one28: { n: 1, p: 28, l: '1 set to 28' }, one15: { n: 1, p: 15, l: '1 set to 15' }, one11: { n: 1, p: 11, l: '1 game to 11' }, cap3: { n: 3, p: 21, dec: 15, cap: 23, dcap: 17, l: '2 of 3 sets, capped at 23 (17 in set 3)' }, one21c: { n: 1, p: 21, cap: 23, l: '1 set to 21, capped at 23' }, best3s15: { n: 3, p: 15, dec: 11, l: '2 of 3 sets to 15' }, best3s11: { n: 3, p: 11, dec: 8, l: '2 of 3 sets to 11' } };
  var TSTAGES = [{ k: 'pool1', l: 'Pool match 1', len: 'one21', bump: -0.3 }, { k: 'pool2', l: 'Pool match 2', len: 'one21', bump: 0 }, { k: 'semi', l: 'Semifinal', len: 'best3', bump: 0.3 }, { k: 'final', l: 'Final', len: 'best3', bump: 0.6 }];
  function newRun() { return { stage: 0, poolW: 0, poolL: 0, log: [], done: false, finish: '' }; }
  function rankFor(tv) { return tv >= 8.5 ? 'Open' : tv >= 6.5 ? 'A' : tv >= 5 ? 'BB' : tv >= 3.5 ? 'B' : 'Social'; }

