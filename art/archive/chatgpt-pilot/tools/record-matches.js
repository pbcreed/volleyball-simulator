// Records real matches from the game's own match engine (simMatch in game/index.html) for the rally simulation page.
//   node art/chatgpt-pilot/tools/record-matches.js   -> art/chatgpt-pilot/engine-matches.json
// The game is not changed: a temporary copy gets one line that exposes makeOpp and simMatch, and runs in a headless browser.
// Then run tools/build-atlas.js to put the matches into rally-sim.html.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..'), GAME = path.join(ROOT, 'game', 'index.html'), OUT = path.join(__dirname, '..', 'engine-matches.json');
const MARK = '  function simMatch(us, them, fmt, plan, len, from) {';
// TruVolley levels as the game's Simulator labels them: beginners 2-4, rec 4-6, competitive 6-8, pro 8-10.5
const CARDS = [
  { label: 'Rec men', g: 'm', tv: [5, 5] },
  { label: 'Competitive women', g: 'f', tv: [7, 7] },
  { label: 'Pro men', g: 'm', tv: [9.5, 9.5] },
  { label: 'Pro women', g: 'f', tv: [9, 9] },
  { label: 'Beginner men', g: 'm', tv: [3, 3] },
  { label: 'Mismatch: competitive vs pro', g: 'm', tv: [6.5, 9] }];

(async () => {
  const src = fs.readFileSync(GAME, 'utf8');
  if (src.split(MARK).length !== 2) throw new Error('simMatch not found in game/index.html: update MARK in record-matches.js');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'eng-')), 'game.html');
  fs.writeFileSync(tmp, src.replace(MARK, '  window.__eng = { makeOpp: function () { return makeOpp.apply(null, arguments); }, simMatch: function () { return simMatch.apply(null, arguments); } };\n' + MARK));
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + tmp); await p.waitForFunction(() => window.__eng);
  const matches = await p.evaluate(CARDS => CARDS.map(c => {
    const E = window.__eng, plan = { venue: 'auto', serve: 'weak', tgs: ['pass', 'mental'], calls: ['read'], off: 'balanced', blocker: 'best', setStyle: 'auto', opt: 'sometimes', to: 'auto' };
    const A = E.makeOpp(c.tv[0], 2, 'Coral 1 / Coral 2', { g: c.g }), B = E.makeOpp(c.tv[1], 2, 'Lagoon 1 / Lagoon 2', { g: c.g });
    A.forEach(q => { q.tv = c.tv[0]; }); B.forEach(q => { q.tv = c.tv[1]; });
    const M = E.simMatch(A, B, 2, plan, 'best3');
    const slim = e => { const o = {}; for (const k in e) if (k !== 'who' && e[k] !== false && e[k] !== undefined) o[k] = e[k]; return o; };
    return { label: c.label, g: c.g, tv: c.tv, sets: M.sets, env: M.env,
      rallies: M.rallies.map(r => ({ set: r.set, sc: r.score, w: r.win, t: r.text, sw: r.sw || undefined, e: r.ev.map(slim) })) };
  }), CARDS);
  await b.close(); fs.rmSync(path.dirname(tmp), { recursive: true });
  if (errs.length) throw new Error('game errors: ' + errs.join('; '));
  let commit = ''; try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch (x) { /* not a git checkout */ }
  const ver = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
  fs.writeFileSync(OUT, JSON.stringify({ engine: 'game/index.html simMatch', version: ver, commit, recorded: new Date().toISOString().slice(0, 10), matches }) + '\n');
  console.log('Saved ' + path.relative(ROOT, OUT) + ': ' + matches.map(m => m.label + ' ' + m.sets.map(s => s.join('-')).join(', ')).join(' | '));
})();
