// Key Rallies K3: the first playable slice. A watched Simulator doubles match, "Take rally", her decisions on the
// overhead court (techniques, aims, dragging her spot inside the reachable area), Commit, Hand back, then the normal
// playback and the end of the match. Computer and phone layouts, no page errors.
// KR_SHOTS=<dir> saves screenshots of each decision for a person to look at.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const game = 'http://127.0.0.1:3994/index.html';
const html = fs.readFileSync(path.join(__dirname, '..', 'game', 'index.html'), 'utf8');
const scriptEnd = html.lastIndexOf('\n})();');
const instrumented = html.slice(0, scriptEnd) + `
  window.krTest = {
    seeded: function (seed) { return function () { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; }; },
    seedScene: function (seed) { rnd = this.seeded(seed); },
    live: function () { return play; },
    state: function () {
      var K = play && play.kr, d = K && K.d;
      return { kr: !!K, req: !!(play && play.krReq), can: krCan(), held: krHeld(), to: toLeft(), ri: play ? play.ri : -1, n: play ? play.M.rallies.length : 0, res: play ? play.M.res : null, done: !!(play && play.done),
        d: d ? { kind: d.kind, n: d.n, options: d.options.map(function (o) { return o.id; }), area: d.area ? d.area.kind : null, aims: d.aims ? (Array.isArray(d.aims) ? 'list' : Object.keys(d.aims)) : null,
          role: d.info && d.info.role, sel: JSON.parse(JSON.stringify(K.sel)), committed: K.n, age: performance.now() - (K.at || 0) } : null };
    },
    // the marker is inside the reachable area, and the area is on her side of the net
    spotOk: function () { var K = play.kr, d = K.d; return !K.sel.spot || krInArea(d.area, K.sel.spot); },
    // a canvas point (CSS pixels from the court's top-left) for a spot in a team's own frame
    toScreen: function (side, u, v) {
      var K = play.kr, c = $('krCourt'), r = c.getBoundingClientRect(), q = spP(K.cs[side], u, v);
      return { x: r.left + (c.width / 2 + q.x * KRV.s) / c.width * r.width, y: r.top + (c.height / 2 - q.y * KRV.s) / c.height * r.height };
    },
    aimOf: function (id) { var A = play.kr.d.aims[id]; return { u: A.u, v: A.v, r: A.r }; },
    // nothing on the decision tells the screen what the AI would choose
    noLeak: function () { var t = $('krPanel').textContent; return !/recommend|\bbest\b|suggest/i.test(t) && !/\bAI\b/.test(t); },
    key: function (k) { var r = play.M.rallies[k]; return r ? { kr: r.kr, ev: r.ev.length, tl: !!r.tl } : null; },
    stale: function () { return play.M.rallies.filter(function (r) { return r.kr != null; }).length; },
    // what the court's key lists, and whether the block and the contact point are drawn
    legend: function () { return Array.prototype.map.call(document.querySelectorAll('#krKey span'), function (e) { return e.textContent; }); },
    drawn: function () { var d = play.kr.d, f = d.info || {}, sp = play.kr.sel.spot, c = d.kind === 'defend' ? (f.role === 'block' ? play.kr.sel.tech : f.call) : null; return { shades: krShades(d).length, contact: !!krContact(d), call: c, over: !!f.over, away: f.role === 'block' && !!sp && sp.u > 1.2, cover: Object.keys(krCover(d)).length }; },
    // the coverage view uses the rally's own tables: with her at the AI's spot, each shot meets exactly BLK and DIG for the call
    coverOk: function () {
      var d = play.kr.d, f = d.info || {}, c = f.role === 'block' ? play.kr.sel.tech : f.call; if (!c || !d.cover) return true;
      var v = d.cover(c, null), z = CALLSET[c];
      return Object.keys(v).length === Object.keys(d.see.shots).length && Object.keys(v).every(function (t) { return v[t].b === BLK[z[0]][t] && v[t].d === DIG[z[1]][t]; });
    }
  };
` + html.slice(scriptEnd);

async function open(browser, options) {
  const context = await browser.newContext({ reducedMotion: 'reduce', ...options });
  await context.route(game, (route) => route.fulfill({ contentType: 'text/html', body: instrumented }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(game);
  return { context, page, errors };
}

const shots = process.env.KR_SHOTS;
const state = (page) => page.evaluate(() => window.krTest.state());
const seen = new Set();

async function tap(page, pt, touch) {
  if (touch) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
}

// one decision: pick a technique, an aim or a spot as the screen allows, check the marker stays reachable, then Commit
async function decide(page, touch, label, step) {
  const t0 = Date.now();
  const s = await state(page);
  assert(s.d, 'a decision is on screen');
  await page.locator('#krCourt').scrollIntoViewIfNeeded();
  seen.add(s.d.kind);
  assert(await page.locator('#krPanel').isVisible(), 'the key rally panel is visible');
  assert(await page.evaluate(() => window.krTest.noLeak()), 'the panel shows no recommendation');
  const commit = page.locator('#krCommit');
  if (s.d.options.length > 1) {
    assert(await commit.isDisabled(), 'Commit waits for a technique when there is a choice');
    await page.locator('#krOpts [data-krt]').nth(step % s.d.options.length).click();
  }
  if (s.d.kind === 'serve') {
    await page.locator('#krAims [data-krr]').first().click();
    await page.locator('#krAims [data-krz]').nth(step % 5).click();
  }
  if (Array.isArray(s.d.aims) && s.d.aims.length) {
    const sel = (await state(page)).d.sel.tech;
    const A = await page.evaluate((id) => window.krTest.aimOf(id), sel);
    // aim beyond the area's edge (toward the net): the aim stays inside the area
    const pt = await page.evaluate((a) => window.krTest.toScreen(1, a.u - a.r * 1.8, a.v), A);
    await tap(page, pt, touch);
    const aim = (await state(page)).d.sel.aim;
    assert(aim, 'a tap on the opponents\' court sets the aim');
    assert(Math.hypot(aim.u - A.u, aim.v - A.v) <= A.r + 0.02, 'the aim is clamped into the shot\'s area');
  }
  if (s.d.area) {
    // tap far away (the far corner of her court), then drag: the marker is clamped into what she can reach
    const far = await page.evaluate(() => window.krTest.toScreen(0, 9.2, -4.3));
    await tap(page, far, touch);
    assert(await page.evaluate(() => window.krTest.spotOk()), 'her spot stays inside the reachable area');
    if (!touch) {
      const a = await page.evaluate(() => window.krTest.toScreen(0, 4, 0));
      const b = await page.evaluate(() => window.krTest.toScreen(0, 1, 3));
      await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 5 }); await page.mouse.up();
      assert(await page.evaluate(() => window.krTest.spotOk()), 'a dragged spot stays inside the reachable area');
    }
  }
  // the key explains what's drawn; the block's hands, the coverage dots and the hit's contact point show when a call is in play
  const legend = await page.evaluate(() => window.krTest.legend());
  assert(legend.length > 0, 'the court has a key');
  if (s.d.area) assert(legend.includes('You can reach') && legend.includes('Your spot'), 'the key names the reachable area and her spot');
  const dr = await page.evaluate(() => window.krTest.drawn());
  if (s.d.kind === 'defend') {
    assert(dr.contact && legend.includes('Contact'), 'their hitter\'s contact point is drawn when she defends');
    if (dr.call && dr.call !== 'pull') assert(dr.shades === 1 && legend.includes(dr.away ? 'No block' : 'Block'), 'the block call\'s hands are drawn (none when she blocks from away from the net)');
    if (dr.call === 'pull') assert(dr.shades === 0 && legend.includes('No block'), 'a pull draws no block');
    if (dr.call) {
      assert(dr.cover > 0 && ['Blocked', 'Covered', 'Partly covered', 'Open'].some((k) => legend.includes(k)), 'coverage: a dot for each of their shots, named in the key');
      assert(await page.evaluate(() => window.krTest.coverOk()), 'coverage uses the rally\'s block and dig tables');
    }
  }
  if (s.d.kind === 'attack' && !dr.over) assert(dr.contact && legend.includes('Contact') && legend.includes('Shot area'), 'her contact point and shot areas are drawn when she attacks');
  if (shots) await page.screenshot({ path: path.join(shots, label + '-' + step + '-' + s.d.kind + '.png') });
  assert(await commit.isEnabled(), 'Commit is ready');
  const before = s.d.committed;
  await page.waitForTimeout(Math.max(0, 330 - (Date.now() - t0)));   // a click right after a decision appears is ignored
  await commit.click();
  const after = await state(page);
  assert(!after.d || after.d.n !== s.d.n, 'the decision is gone once committed');
  if (after.d) {   // a fast second click (a double click) doesn't answer the next decision
    await commit.click({ force: true, timeout: 1000 }).catch(() => {});
    const again = await state(page);
    assert(again.d && again.d.n === after.d.n, 'a double click does not answer the next decision');
  }
  // a second click on the same Commit can't commit again (the next decision, if any, still waits for its own choice)
  if (after.d && after.d.options.length > 1) assert.equal(after.d.committed, before + 1, 'one commit per decision');
}

async function slice(browser, options, label) {
  const touch = !!options.hasTouch;
  const { context, page, errors } = await open(browser, options);
  try {
    await page.locator('.mmList [data-mm="sim"]').click();
    await page.evaluate(() => window.krTest.seedScene(31));
    await page.locator('[data-u="rand"]').click();
    await page.locator('#play').click();
    await page.locator('#spdSeg [data-s="8"]').click();
    const btn = page.locator('#krBtn');
    await btn.waitFor({ state: 'visible' });
    // request, cancel, request again
    await btn.click(); assert((await state(page)).req, 'Take rally queues the next rally');
    await btn.click(); assert(!(await state(page)).req, 'a second press cancels it');
    let rallies = 0, decisions = 0, handBack = false, instant = false;
    const want = ['receive', 'serve', 'set', 'attack', 'defend'], mine = new Set();
    for (let round = 0; round < 24 && (decisions < 9 || want.some((k) => !mine.has(k))); round++) {
      // right after a key rally is decided, before it plays back, it can't be taken again and no timeout can simulate over it
      if (round) {
        const held = await state(page);
        if (held.held) { assert(!held.can && !held.to, 'a decided key rally is held until it has played'); assert(await btn.isDisabled() || !(await state(page)).held, 'Take rally is disabled while it is held'); }
      }
      await page.waitForFunction(() => { const s = window.krTest.state(); return s.can && !s.req; }, null, { timeout: 60000 });
      const marked = await page.evaluate(() => window.krTest.stale());
      await btn.click();
      await page.waitForFunction((m) => window.krTest.state().kr || window.krTest.stale() > m, marked, { timeout: 60000 });
      const start = await state(page);
      const k = start.ri;
      rallies++;
      // the last round hands back after its first decision
      for (let step = 0; step < 12; step++) {
        const s = await state(page);
        if (!s.kr) break;
        if (rallies === 4 && step === 0) {
          // a press right as the decision appears is ignored (a double click from the last decision); a later one hands back
          const age = (await state(page)).d.age;
          await page.locator('#krBack').click();
          const early = await state(page);
          if (age < 200) { assert(early.kr && early.d && early.d.n === s.d.n, 'Hand back pressed right as the decision appears is ignored'); instant = true; }
          if (early.kr) {
            await page.waitForFunction(() => { const x = window.krTest.state(); return !x.kr || x.d.age > 320; });
            await page.locator('#krBack').click();
          }
          handBack = true; break;
        }
        mine.add(s.d.kind); if (process.env.KR_DEBUG) console.log("    round", round, "rally", start.ri, "step", step, s.d.kind, s.d.options.join("/"));
        await decide(page, touch, label, decisions);
        decisions++;
      }
      await page.waitForFunction(() => !window.krTest.state().kr, null, { timeout: 10000 });
      assert(!(await page.locator('#krPanel').isVisible()), 'the panel closes when the rally is decided');
      const kr = await page.evaluate((i) => window.krTest.key(i), k);
      assert(kr && kr.kr != null, 'the key rally is marked in the match');
      assert(kr.tl, 'the key rally has its recorded timeline');
    }
    assert(decisions >= 3, `she made decisions on the court (${decisions})`);
    assert.deepEqual(want.filter((k) => !mine.has(k)), [], `every common decision kind came up on the ${label} layout`);
    assert(handBack, 'Hand back was tried');
    // the match plays on to its end
    await page.locator('#skip').click();
    await page.waitForFunction(() => window.krTest.state().done, null, { timeout: 30000 });
    assert((await state(page)).res, 'the match has a result');
    assert(await page.locator('#result').isVisible(), 'the result shows');
    assert.deepEqual(errors, [], 'no page errors');
    console.log(`  ok   ${label}: ${rallies} key rallies, ${decisions} decisions made on the court (${[...mine].sort().join(', ')}), Hand back${instant ? ' (an instant press ignored)' : ''}, match finished, no page errors`);
  } finally {
    await context.close();
  }
}

async function hiddenElsewhere(browser) {
  const { context, page, errors } = await open(browser, { viewport: { width: 1280, height: 800 } });
  try {
    await page.locator('.mmList [data-mm="sim"]').click();
    await page.getByRole('button', { name: 'Key Moments', exact: true }).click();
    await page.locator('[data-u="rand"]').click();
    await page.locator('#play').click();
    await page.waitForTimeout(300);
    assert(await page.locator('#krBtn').isHidden(), 'Take rally is hidden in a coached match');
    assert.deepEqual(errors, []);
    console.log('  ok   Take rally is hidden in a coached match (Key Moments)');
  } finally {
    await context.close();
  }
}

(async () => {
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch();
  try {
    await slice(browser, { viewport: { width: 1280, height: 800 } }, 'computer');
    await slice(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, 'phone');
    await hiddenElsewhere(browser);
    const want = ['receive', 'serve', 'set', 'attack', 'defend'];
    const missing = want.filter((k) => !seen.has(k));
    console.log(`  decision kinds on screen: ${[...seen].sort().join(', ')}`);
    assert.deepEqual(missing, [], 'the common decision kinds came up on screen');
    console.log('\nAll key-rally screen checks passed');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
