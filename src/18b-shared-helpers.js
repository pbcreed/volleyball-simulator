  /* ================= Shared helpers: used by Lily's career and Coach Mode alike =================
     A change here changes both modes (Eli's health pick 5B, Dec 16). Plain helpers only: dates, months,
     a player's overall rating, a world player's look and surname. */
  var CM_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function cmMon(w) { return CM_MON[Math.min(11, Math.floor((w - 1) * 12 / 52))]; }
  function cmOvr(s) { return SK.reduce(function (a, k) { return a + s[k]; }, 0) / SK.length; }
  function cmDay(c) { var d = c ? +c.day : 0; return d >= 0 && d <= 6 ? Math.floor(d) : 0; }
  // a world player's look: kept from an older save, or made from their look seed (never the game's dice)
  function cmWdLook(p) {
    if (p.lk) return p.lk;
    var R = srng(p.ls >>> 0), pk = function (a) { return a[Math.floor(R() * a.length)]; };
    return Object.assign({}, BASE_LOOK, { hair: pk(['long', 'ponytail', 'ponytail', 'braids', 'bun', 'curly', 'high ponytail', 'wavy', 'bob', 'short', 'afro', 'locs']), hc: hcPick(R()), sk: pk(LOOKS.sk), top: pk(['tank', 'sports bra', 'crop top']), slen: pk(['short', 'regular', 'compression']), shorts: pk(LOOKS.shorts), head: pk(['none', 'visor', 'headband', 'none']), headc: pk(LOOKS.headc), glasses: R() < 0.25 ? 'sunglasses' : 'none' });
  }
  function cmSurname(p) { return String(p.n).split(' ').pop(); }
