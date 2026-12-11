// Block jump timing: does the blocker's jump peak as the ball reaches the block?
//
// Plays seeded beach-doubles Simulator matches (skipped to the end), then replays
// every rally that has an attack, frame by frame at 1x, and logs for each blocker jump:
//   - frac:  the blocker's jump height (pl.jh) when the ball reaches the block,
//            as a fraction of that jump's peak height (1.00 = at the very top)
//   - delay: blocker takeoff minus hitter takeoff, in game milliseconds
//            (positive = the blocker leaves the sand after the hitter)
// "Reaches the block" means the end of the attack flight for balls that finish
// at the block (stuffs, block touches, tools, antenna, hitter into the net), and the
// moment the ball crosses the net for everything else.
//
// The game file is not modified: probes are added to an in-memory copy.
//
// Usage:  node tests/block-timing.js [--file game/index.html] [--seeds 1-4] [--report] [--json out.json]
//   --report  print the numbers without asserting (use it to measure an old version)
//   --rally N --debug  replay only rally N of each seed and print its rows
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { instrument } = require('./lib-career');

const arg = (name, dflt) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : dflt; };
const FILE = path.resolve(arg('file', path.join(__dirname, '..', 'game', 'index.html')));
const [S0, S1] = arg('seeds', '1-4').split('-').map(Number);
const REPORT = process.argv.includes('--report');
const URL = 'http://127.0.0.1:3991/index.html';

const html = fs.readFileSync(FILE, 'utf8');
const patches = [
  ['    if (!play.done) step(dt);', '    if (!play.done) step(dt); if (window.__probe) window.__probe();'],
  ['from: bnow, to: tgt, track: blkTrack,', 'from: bnow, to: tgt, track: blkTrack, atkK: k,'],
  // playback has its own cosmetic dice (K0b), reseeded per rally: a salt lets one rally be laid out several ways
  ["fxRnd = srng(hashN('fx:' +", "fxRnd = srng(hashN((window.__fxSalt || '') + 'fx:' +"],
];
if (!REPORT) patches.push(['early = when(play.to.x, estX())', 'early = when(play.to.x, at.blockTargetX = estX())']);
let inst = html;
for (const [a, b] of patches) {
  const n = inst.split(a).length - 1;
  if (n !== 1) throw new Error('Patch target found ' + n + ' times (expected 1): ' + a);
  inst = inst.replace(a, b);
}
inst = instrument(inst);

// A fast, steady 60 fps clock: every frame advances game time by 16.7 ms, as fast as the page can draw.
const fastClock = () => {
  if (window.__fast) return;
  window.__fast = true;
  let now = performance.now();
  const ch = new MessageChannel(), queue = [];
  ch.port1.onmessage = () => { const q = queue.splice(0); now += 1000 / 60; q.forEach((cb) => cb(now)); };
  performance.now = () => now;
  window.requestAnimationFrame = (cb) => { queue.push(cb); if (queue.length === 1) ch.port2.postMessage(0); return queue.length; };
};

async function playMatch(page, seed) {
  await page.goto(URL);
  await page.locator('.mmList [data-mm="sim"]').click();
  await page.locator('#fmtSeg [data-f="2"]').click();
  await page.evaluate((s) => RT.seed(s), seed);
  await page.locator('[data-u="rand"]').click();
  await page.locator('#play').click();
  await page.locator('#skip').click();
  await page.locator('#result').waitFor({ timeout: 120000 });
}

// Replays one rally and returns one row per attack that should draw a blocker jump.
function replayAndProbe(ri) {
  return new Promise((resolve) => {
    const ev = RT.ev, NETX = ev('NETX'), rows = [], jumps = new Map();
    let cur = null;
    const sides = () => ev('arena').sides;
    window.__probe = function () {
      const play = ev('play'), arena = ev('arena'), clock = arena.clock;
      sides().forEach((sd) => sd.forEach((pl) => {
        let j = jumps.get(pl);
        if (!j) { j = { live: null, list: [] }; jumps.set(pl, j); }
        if (pl.air && !j.live) { j.live = { t0: clock, max: 0 }; j.list.push(j.live); }
        if (j.live) { j.live.max = Math.max(j.live.max, pl.jh); if (!pl.air) { j.live.t1 = clock; j.live = null; } }
      }));
      const seg = play && play.seg;
      if (seg && 'atkK' in seg && (!cur || cur.seg !== seg)) {
        const r = play.M.rallies[0], e = r.ev[seg.atkK], res = r.ev[seg.atkK + 1];
        cur = null;
        if (e && res && e.shot !== 'free' && !(e.call === 'pull' && !e.miss)) {
          const def = sides()[1 - e.s];
          const bi = e.bi != null ? e.bi : def.reduce((b, pl, i, a) => (pl.p.block > a[b].p.block ? i : b), 0);
          if (!(res.a === 'dig' && res.i === bi && !res.touch)) {
            const atNet = res.a === 'block' || !!res.touch || (res.a === 'kill' && res.tool) || (res.a === 'aerr' && res.ant) || (res.a === 'net' && res.hitter);
            cur = { seg, e, res, atNet, blocker: def[bi], hitter: sides()[e.s][e.i], contact: clock - play.t, dir: e.s === 0 ? 1 : -1, targetX: play.to.x, done: false };
          }
        }
      }
      if (cur && !cur.done) {
        // the attack segment ends on the frame the ball gets to its target (step() has already cleared it)
        const b = arena.ball, endNow = play.seg !== cur.seg || play.t >= cur.seg.dur;
        const crossed = b && (b.x - NETX) * cur.dir >= 0;
        if ((cur.atNet && endNow) || (!cur.atNet && (crossed || endNow))) {
          cur.done = true; cur.arrive = clock; cur.jh = cur.blocker.jh; cur.air = cur.blocker.air;
          rows.push(cur);
        }
      }
      if (play && play.done) {
        window.__probe = null;
        resolve(rows.map((c) => {
          // the blocker's jump that is nearest the ball's arrival
          const bj = (jumps.get(c.blocker) || { list: [] }).list.filter((x) => x.t0 > c.arrive - 900 && x.t0 < c.arrive + 400)
            .sort((a, b2) => Math.abs(a.t0 - c.arrive) - Math.abs(b2.t0 - c.arrive))[0];
          const hj = (jumps.get(c.hitter) || { list: [] }).list.filter((x) => x.t0 <= c.contact + 1).pop();
          const kind = c.res.a === 'block' ? 'stuff' : c.res.touch ? 'touch' : c.res.a === 'kill' && c.res.tool ? 'tool' : 'past';
          const frac = bj && bj.max > 0 && c.arrive >= bj.t0 && (bj.t1 === undefined || c.arrive <= bj.t1) ? +(c.jh / bj.max).toFixed(3) : 0;
          return {
            ri, kind, res: c.res.a, dir: c.e.dir || '', soft: !!c.e.soft, call: c.e.call || '',
            frac,
            airAtArrival: !!c.air,
            targetX: c.targetX,
            blockTargetX: c.seg.blockTargetX,
            delay: bj && hj ? Math.round(bj.t0 - hj.t0) : null,
            flight: Math.round(c.arrive - c.contact),
            phase: !bj ? 'no jump' : c.arrive < bj.t0 ? 'not up yet' : bj.t1 !== undefined && c.arrive > bj.t1 ? 'landed' : frac >= 0.9 ? 'near the top' : (c.arrive - bj.t0 < (bj.t1 - bj.t0) / 2 ? 'still rising' : 'coming down'),
          };
        }));
      }
    };
    ev('replayRally(' + ri + ')');
    ev('speed = 1');
  });
}

function stats(rows, key) {
  const v = rows.map((r) => r[key]).filter((x) => x != null).sort((a, b) => a - b);
  if (!v.length) return 'n=0';
  const q = (p) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  return `n=${v.length} min=${v[0]} p10=${q(0.1)} median=${q(0.5)} mean=${mean.toFixed(key === 'frac' ? 3 : 0)} max=${v[v.length - 1]}`;
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await context.route(URL, (route) => route.fulfill({ contentType: 'text/html', body: inst }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const all = [];
  let pokeDone = false;
  for (let seed = S0; seed <= S1; seed++) {
    await playMatch(page, seed);
    const only = arg('rally');
    const ris = only != null ? [+only] : await page.evaluate(() => RT.ev('AN.M').rallies.map((r, i) => (r.ev.some((e) => e.a === 'attack' && e.shot !== 'free') ? i : -1)).filter((i) => i >= 0));
    await page.evaluate(fastClock);
    for (const ri of ris) {
      const rows = await page.evaluate(replayAndProbe, ri);
      if (process.argv.includes('--debug')) console.log(JSON.stringify(rows));
      rows.forEach((r) => all.push({ seed, ...r }));
    }
    if (!pokeDone && !REPORT && all.some((r) => r.seed === seed && r.dir === 'poke' && r.res === 'kill')) {
      pokeDone = true;
      // A poke kill against a jumping blocker once took the blocker down early on one of the GitHub runners.
      // Replay the first such rally (in the first seed that has one) with three different cosmetic layouts: the jump must still meet the poke.
      const pokeRow = all.find((r) => r.seed === seed && r.dir === 'poke' && r.res === 'kill');
      for (const visualSeed of [1, 2, 3]) {
        await page.evaluate((s) => { window.__fxSalt = 'v' + s + ':'; }, visualSeed);
        const rows = await page.evaluate(replayAndProbe, pokeRow.ri);
        const poke = rows.find((r) => r.dir === 'poke' && r.res === 'kill');
        assert(poke, 'Expected the poke kill from seed ' + seed + ', rally ' + pokeRow.ri);
        assert(poke.frac >= 0.8, 'The blocker should be near the top against the poke: ' + JSON.stringify(poke));
        assert.equal(poke.blockTargetX, poke.targetX, 'The jump cue and the poke flight should use the same target');
      }
      await page.evaluate(() => { window.__fxSalt = ''; });
      console.log('The poke replay (rally ' + pokeRow.ri + ') used the same target for the jump and the flight and met the block on all three layouts');
    }
    process.stdout.write(`seed ${seed}: ${ris.length} rallies, ${all.length} blocker jumps so far\n`);
  }
  await browser.close();
  if (!REPORT && arg('rally') == null) assert(pokeDone, 'Expected a poke kill against a jumping blocker in one of the seeds');

  const groups = { all, stuff: all.filter((r) => r.kind === 'stuff'), touch: all.filter((r) => r.kind === 'touch' || r.kind === 'tool'), past: all.filter((r) => r.kind === 'past') };
  console.log('\nfile: ' + path.relative(process.cwd(), FILE));
  for (const [g, rows] of Object.entries(groups)) {
    console.log(`\n${g}`);
    console.log('  height at arrival / peak: ' + stats(rows, 'frac'));
    console.log('  takeoff after hitter (ms): ' + stats(rows, 'delay'));
    console.log('  ball flight to block (ms): ' + stats(rows, 'flight'));
    const ph = {}; rows.forEach((r) => { ph[r.phase] = (ph[r.phase] || 0) + 1; });
    console.log('  blocker when the ball arrives: ' + Object.entries(ph).map(([k, n]) => `${k} ${n}`).join(', '));
  }
  const out = arg('json');
  if (out) fs.writeFileSync(out, JSON.stringify(all, null, 1));
  if (errors.length) console.log('\npage errors:\n' + errors.join('\n'));
  if (REPORT) return;

  assert.equal(errors.length, 0, 'page errors');
  assert.ok(groups.stuff.length >= 20, 'at least 20 seeded stuff blocks measured (got ' + groups.stuff.length + ')');
  const low = all.filter((r) => r.frac < 0.8);
  assert.equal(low.length, 0, 'every blocker is within 20% of the top of the jump when the ball arrives: ' + JSON.stringify(low.slice(0, 5)));
  const early = all.filter((r) => r.delay == null || r.delay < 40);
  assert.equal(early.length, 0, 'every blocker leaves the sand after the hitter: ' + JSON.stringify(early.slice(0, 5)));
  console.log('\nblock-timing: ok');
})().catch((e) => { console.error(e); process.exit(1); });
