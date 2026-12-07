  /* ---------- art palette (Eli, 2026-12-07: Endesga 32 for all game art; rules in docs/art-style.md) ---------- */
  // The one list of colors the pixel art may use. art/endesga-32.gpl is the same list for Aseprite (tests/art-palette.js keeps them equal).
  // Menus and panels (CSS) keep their own colors; everything drawn on a game canvas is snapped to this list by pal().
  var PAL = ['#be4a2f', '#d77643', '#ead4aa', '#e4a672', '#b86f50', '#733e39', '#3e2731', '#a22633', '#e43b44', '#f77622', '#feae34', '#fee761', '#63c74d', '#3e8948', '#265c42', '#193c3e',
    '#124e89', '#0099db', '#2ce8f5', '#ffffff', '#c0cbdc', '#8b9bb4', '#5a6988', '#3a4466', '#262b44', '#181425', '#ff0044', '#68386c', '#b55088', '#f6757a', '#e8b796', '#c28569'];
  var PAL_RGB = PAL.map(function (h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; });
  var PAL_MEMO = {};
  // nearest palette color, weighted for how eyes see brightness (green counts most); [r, g, b] in and out
  function palRgb(r, g, b, from) {
    var L = from || PAL_RGB, best = L[0], bd = 1e9;
    for (var i = 0; i < L.length; i++) {
      var q = L[i], dr = q[0] - r, dg = q[1] - g, db = q[2] - b, dd = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
      if (dd < bd) { bd = dd; best = q; }
    }
    return best;
  }
  // a canvas color snapped to the palette: hex or rgb() in, '#rrggbb' out; rgba() keeps its own opacity; anything else (gradients, names) passes through
  function pal(c) {
    if (typeof c !== 'string') return c;
    var k = PAL_MEMO[c]; if (k) return k;
    var s = c.trim(), m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s), r, g, b, a = null;
    if (m) { r = parseInt(m[1] + m[1], 16); g = parseInt(m[2] + m[2], 16); b = parseInt(m[3] + m[3], 16); }
    else if ((m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s))) { r = parseInt(m[1], 16); g = parseInt(m[2], 16); b = parseInt(m[3], 16); }
    else if ((m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s))) { r = +m[1]; g = +m[2]; b = +m[3]; a = m[4] == null ? null : m[4]; }
    else return (PAL_MEMO[c] = c);
    var q = palRgb(r, g, b), hx = '#' + q.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
    return (PAL_MEMO[c] = a == null ? hx : 'rgba(' + q.join(',') + ',' + a + ')');
  }
  // A ramp limits a surface to a few palette colors, so it keeps its own hue (the sand never turns yellow or pink).
  // Gradients become flat bands; the background code already checkers the seam between two bands, as pixel artists do.
  var PAL_RAMP = { sand: ['#ead4aa', '#e4a672', '#c28569', '#8b9bb4', '#5a6988'] }, PAL_RAMP_RGB = {};
  function palIn(c, ramp) {
    if (!ramp) return pal(c);
    var R = PAL_RAMP_RGB[ramp] || (PAL_RAMP_RGB[ramp] = PAL_RAMP[ramp].map(function (h) { return PAL_RGB[PAL.indexOf(h)]; }));
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(c).trim()) || /(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(String(c)), hexIn = String(c).trim().charAt(0) === '#';
    if (!m) return pal(c);
    var q = palRgb.apply(null, [1, 2, 3].map(function (i) { return hexIn ? parseInt(m[i], 16) : +m[i]; }).concat([R]));
    return '#' + q.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }
