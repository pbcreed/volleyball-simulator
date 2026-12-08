// Shared helpers for tests that drive Lily's career quickly inside the page (no screenshots, no waiting).
// instrument(html, extra): the game's text with a small test hook (window.RT) added; serve(file, port) serves it.
// The hook can seed the game's dice and run code inside the game's scope; the game itself is unchanged.
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

// The one place that adds test code to the game: `extra` (optional) is extra code appended inside the game's
// own scope, after window.RT, so it can read and change the game's private variables.
function instrument(html, extra) {
  const end = html.lastIndexOf('\n})();');
  if (end < 0) throw new Error('game script end not found');
  return html.slice(0, end) + `
  window.RT = {
    ev: function (x) { return eval(x); },
    seed: function (s) { s = s >>> 0; rnd = function () { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; }
  };
` + (extra || '') + html.slice(end);
}
function serve(file, port) {
  const html = instrument(fs.readFileSync(file, 'utf8'));
  const srv = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(html); });
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok(srv)));
}
// Runs inside the page: presses the career's own buttons until Lily reaches `untilAge` (or retires).
// Picks are fixed (first option), so with seeded dice two runs of the same game file give the same career.
const DRIVE = function (untilAge, maxSteps) {
  var vis = function (b) { return b && b.offsetParent !== null && !b.disabled; };
  var log = [], steps = 0;
  var first = function (sel) { var L = document.querySelectorAll(sel); for (var i = 0; i < L.length; i++) if (vis(L[i])) return L[i]; return null; };
  var order = ['#cmStory [data-act="choice"]', '#cmStory [data-act="storyok"]', '#cmStory [data-act="recapok"]', '[data-act="choice"]', '[data-act="storyok"]', '[data-act="recapok"]', '[data-act="partner"]', '[data-act="recruit"]', '[data-act="specpick"]', '[data-act="speclater"]', '[data-act="enter"]', '[data-act="simall"]', '[data-act="sim"]', '[data-act="cont"]'];
  while (steps++ < maxSteps) {
    var c = C.cm; if (!c || c.retired || c.age >= untilAge) break;
    var sk = document.getElementById('askSkip'); if (vis(sk)) { sk.click(); continue; }
    var b = null; for (var i = 0; i < order.length && !b; i++) b = first(order[i]);
    if (!b) { log.push('stuck at age ' + c.age + ' week ' + c.week); break; }
    b.click();
  }
  return { steps: steps, age: C.cm && C.cm.age, stage: C.cm && C.cm.stage, rec: C.cm && C.cm.rec, log: log };
}.toString();
// Inside the page: a new career with seeded dice, played week by week (first choice everywhere) up to its first match, then Watch.
// With FROM_SAVE set first, the career is an old save instead (a pro with a full set of abilities in the player world).
const TO_MATCH = `(function () {
  RT.seed(11); localStorage.setItem('volley-guide', '1');
  mmClose(); setTab('cm'); if (!window.FROM_SAVE) cmStart('setter');
  var vis = function (b) { return b && b.offsetParent !== null && !b.disabled; };
  var order = ['#askSkip', '[data-act="watch"]', '#cmStory [data-act="choice"]', '#cmStory [data-act="storyok"]', '#cmStory [data-act="recapok"]', '[data-act="choice"]', '[data-act="storyok"]', '[data-act="recapok"]', '[data-act="partner"]', '[data-act="specpick"]', '[data-act="speclater"]', '[data-act="enter"]', '[data-act="cont"]', '[data-act="week"]', '[data-act="toevent"]'];
  var first = function (sel) { var L = document.querySelectorAll(sel); for (var i = 0; i < L.length; i++) if (vis(L[i])) return L[i]; return null; };
  for (var s = 0; s < 300; s++) { var b = null; for (var i = 0; i < order.length && !b; i++) b = first(order[i]); if (!b) return 'stuck'; if (b.dataset.act === 'watch' && window.FROM_SAVE) Object.keys(C.cm.ab).forEach(function (k) { C.cm.ab[k] = Math.min(C.cm.ab[k], 0.55); });   // abilities still being learned, so the match learns into them
    b.click(); if (b.dataset.act === 'watch') return 'watching'; }
  return 'no match';
})()`;

module.exports = { serve, instrument, DRIVE, TO_MATCH };
