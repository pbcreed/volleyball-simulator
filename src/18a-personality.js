  /* ---------- personalities (docs/coach-mode.md section 14, Stage 2; Eli 2026-12-14: "each and every character an
     individual with personality types that match well like pokemon") ----------
     Every world player has a personality type and five traits. Both are worked out from who she is (the world's seed and
     her id): nothing is saved, nothing changes over her career, and no dice move. One rule for every player: Coach Mode,
     and Lily's partners, rivals and friend (docs/rivals.md).
     The one exception: a partner Lily picked from a draft card was shown with a type before she had a world id, so her
     world player carries that type (p.pk). Lily's own type is c.pty (src/30a).
     Nothing here reads a career, the page or storage: tests/personality.js runs it in plain Node. */
  var PS_NEEDS = ['hashN', 'srng', 'clamp'];   // srng: her own fixed generator, never the game's dice
  // the eight types in ring order: neighbors on the ring click. k key, n name, d what she is like, b her trait leanings
  var PS_TYPES = [
    { k: 'fb', n: 'Firebrand', c: '#C8452C', d: 'Plays on emotion. Lifts a team when it is going well and boils over when it is not.', b: { drive: 3, voice: 3, comp: -4 } },
    { k: 'ic', n: 'Ice', c: '#1F8FC4', d: 'Nothing shows. Steady under pressure, quiet between points.', b: { comp: 5, voice: -3 } },
    { k: 'ge', n: 'General', c: '#5C6485', d: 'Runs the court and wants it run her way.', b: { voice: 5, drive: 1, loyal: -1 } },
    { k: 'wh', n: 'Workhorse', c: '#8A5A2B', d: 'First to practice, last to leave. Does what the plan says.', b: { work: 5, loyal: 2, voice: -2 } },
    { k: 'pf', n: 'Perfectionist', c: '#7A4FA3', d: 'Chases the perfect rep. Hard on herself, and on a partner.', b: { work: 3, drive: 2, comp: -3 } },
    { k: 'cp', n: 'Competitor', c: '#C9921C', d: 'Lives for the score. Hates losing more than she likes winning.', b: { drive: 5, loyal: -2 } },
    { k: 'fs', n: 'Free spirit', c: '#1E9E95', d: 'Plays loose and by feel. Brilliant some days, somewhere else on others.', b: { comp: 3, work: -4, voice: 1 } },
    { k: 'gl', n: 'Glue', c: '#2E9E5B', d: 'Makes a partner better. Keeps a team together when it is hard.', b: { loyal: 5, voice: 2, drive: -2 } }
  ];
  // pairs that clash (either order). Everything that neither clicks nor clashes is neutral.
  var PS_CLASH = ['fb:fb', 'fb:pf', 'ic:ic', 'ge:ge', 'ge:fs', 'ge:cp', 'wh:fs', 'pf:fs'];
  // the five traits, each 1 to 20 (10 or 11 is ordinary)
  var PS_TR = ['drive', 'comp', 'work', 'loyal', 'voice'];
  var PS_TRL = { drive: 'Drive', comp: 'Composure', work: 'Work ethic', loyal: 'Loyalty', voice: 'Voice' };
  // what a match-up does to a pair's chemistry (the partner chemistry rule, src/30a): where it starts, and how fast it rises (up) and falls (dn)
  var PS_FIT = {
    '1': { n: 'They click', cp: { com: 25, tru: 30, rhy: 20 }, up: 1.3, dn: 0.7 },
    '0': { n: 'Neutral', cp: { com: 12, tru: 12, rhy: 12 }, up: 1, dn: 1 },
    '-1': { n: 'They clash', cp: { com: 6, tru: 0, rhy: 8 }, up: 0.7, dn: 1.3 }
  };
  function psIdx(k) { for (var i = 0; i < PS_TYPES.length; i++) if (PS_TYPES[i].k === k) return i; return -1; }
  function psType(k) { return PS_TYPES[psIdx(k)] || null; }
  // who she is: { k, n, c, d, tr: { drive, comp, work, loyal, voice } }. Reads the world's seed and her id only.
  function psOf(W, p) {
    var R = srng(hashN(W.seed + ':ps:' + p.i)), T = PS_TYPES[Math.floor(R() * PS_TYPES.length)], tr = {};
    if (p.pk && psType(p.pk)) T = psType(p.pk);   // the type her draft card showed
    PS_TR.forEach(function (k) { tr[k] = clamp(3 + Math.floor(R() * 8) + Math.floor(R() * 8) + (T.b[k] || 0), 1, 20); });
    return { k: T.k, n: T.n, c: T.c, d: T.d, tr: tr };
  }
  // two types together: 1 they click (neighbors on the ring), -1 they clash, 0 neutral. The same either way round.
  function psFit(a, b) {
    var i = psIdx(a), j = psIdx(b), n = PS_TYPES.length; if (i < 0 || j < 0) return 0;
    if (PS_CLASH.indexOf(a + ':' + b) >= 0 || PS_CLASH.indexOf(b + ':' + a) >= 0) return -1;
    return i !== j && ((i + 1) % n === j || (j + 1) % n === i) ? 1 : 0;
  }
  // the names of the types that click (v 1) or clash (v -1) with type k
  function psList(k, v) { return PS_TYPES.filter(function (T) { return psFit(k, T.k) === v; }).map(function (T) { return T.n; }); }
