// Seeded engine checks and desktop/phone coverage of the Simulator coaching controls.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const game = 'http://127.0.0.1:3982/index.html';
const html = fs.readFileSync(path.join(__dirname, '..', 'game', 'index.html'), 'utf8');
const scriptEnd = html.lastIndexOf('\n})();');
const instrumented = html.slice(0, scriptEnd) + `
  window.volleyTest = {
    seeded: function (seed) {
      return function () { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
    },
    automatic: function (seed, us, them, plan) {
      var original = rnd;
      rnd = this.seeded(seed);
      try { return simMatch(us, them, 2, plan, 'best3'); }
      finally { rnd = original; }
    },
    manual: function (seed, us, them, plan) {
      return coachedMatch(us, them, 2, plan, 'best3', this.seeded(seed));
    },
    live: function () { return play; },
    seedScene: function (seed) { rnd = this.seeded(seed); },
    clock: function () { return arena.clock; },
    read: blockRead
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

async function engine(page) {
  const result = await page.evaluate(() => {
    const test = window.volleyTest;
    const base = { serve: 54, pass: 65, set: 66, hit: 68, block: 64, def: 64, mental: 60 };
    const player = (name, ab, rest) => ({ ...base, name, ab, ...rest });
    const us = () => [player('Blocker', { pull: 0.6 }, { isEli: true }), player('Defender', { fake3: 0.7, fake4: 0.5 })];
    const them = () => ['Hitter A', 'Hitter B'].map((name) => player(name, { line: 1 }, {
      atk: { can: ['line'], pri: ['line'], fav: 'line', style: 'power' },
    }));
    const plan = () => ({ serve: 'safe', off: 'balanced', blocker: 'p0', calls: ['read'], venue: 'beach' });
    const parity = [];
    const simulation = (match) => JSON.stringify(match, (key, value) => key === 'spotScore' ? undefined : value);
    let sawMultiple = false;
    let sawLocked = false;
    let sawNewBlocker = false;
    let firstOutcome;
    for (let seed = 1; seed <= 64; seed++) {
      const expected = test.automatic(seed, us(), them(), plan());
      const driver = test.manual(seed, us(), them(), plan());
      let prompts = 0;
      while (!driver.M.res) {
        const pending = driver.pending();
        if (pending) {
          prompts++;
          sawMultiple ||= prompts > 1;
          sawLocked ||= JSON.stringify(pending.options) === JSON.stringify(['line', 'angle', 'pull']);
        }
        const completed = driver.M.rallies.length;
        driver.next('delegate');
        if (driver.M.rallies.length !== completed) prompts = 0;
      }
      if (simulation(expected) !== simulation(driver.M)) parity.push(seed);
      if (!firstOutcome) {
        const outcome = (choice) => {
          const trial = test.manual(seed, us(), them(), plan());
          while (!trial.pending() && !trial.M.res) trial.next();
          const point = trial.M.rallies.length;
          const attack = trial.pending().ev.length;
          trial.next(choice);
          while (trial.M.rallies.length === point) trial.next('delegate');
          const rally = trial.M.rallies[point];
          const before = point ? trial.M.rallies[point - 1].box : null;
          const serveAttempts = (box) => box.flat().reduce((sum, p) => sum + p.sva, 0);
          return {
            call: rally.ev[attack].call,
            dir: rally.ev[attack].dir,
            contact: rally.ev[attack + 1].a,
            win: rally.win,
            score: rally.score,
            serves: serveAttempts(rally.box) - (before ? serveAttempts(before) : 0),
          };
        };
        const line = outcome('line'), angle = outcome('angle');
        if (line.win !== angle.win && line.dir === 'line' && angle.dir === 'line' && (line.contact === 'block' || angle.contact === 'block')) {
          firstOutcome = { seed, line, angle };
        }
      }
      if (!sawNewBlocker) {
        const tactics = plan();
        const match = test.manual(seed, us(), them(), tactics);
        while (!match.pending()) match.next();
        tactics.blocker = 'p1';
        const activePoint = match.M.rallies.length;
        while (match.M.rallies.length === activePoint) {
          if (match.pending().player.name !== 'Blocker') throw new Error('Blocker changed inside a rally');
          match.next('delegate');
        }
        while (!match.pending() && !match.M.res) match.next();
        sawNewBlocker = !!match.pending() && match.pending().player.name === 'Defender' &&
          match.pending().options.includes('fake3') && !match.pending().options.includes('pull');
      }
    }
    const shot = (dir) => ({ a: 'attack', s: 1, i: 0, dir });
    const oldSet = [{ set: 0, ev: Array.from({ length: 9 }, () => shot('cross')) }];
    const early = { set: 1, ev: [shot('line'), shot('line')] };
    const late = { set: 1, ev: Array.from({ length: 7 }, () => shot('line')) };
    return {
      parity, sawMultiple, sawLocked, sawNewBlocker, firstOutcome,
      reads: [
        test.read({ block: 95 }, 0, oldSet, { set: 1, ev: [] }),
        test.read({ block: 95 }, 0, oldSet, early),
        test.read({ block: 20 }, 0, oldSet, early),
        test.read({ block: 20 }, 0, oldSet, late),
        test.read({ block: 95 }, 0, oldSet, { set: 1, ev: [shot('line'), shot('cross'), shot('line'), shot('cross')] }),
      ],
    };
  });
  assert.deepEqual(result.parity, [], 'Delegate should reproduce the complete Automatic match under the same seed');
  assert(result.sawMultiple, 'A single rally should support repeated coaching decisions');
  assert(result.sawLocked && result.sawNewBlocker, 'The active blocker determines unlocks at the point boundary');
  assert.deepEqual(result.reads, ['', 'Leaning line', '', 'Leaning line', '']);
  const outcome = result.firstOutcome;
  assert(outcome, 'The same line attack and random stream should yield a block and a different rally winner');
  assert.equal(outcome.line.call, 'line');
  assert.equal(outcome.angle.call, 'angle');
  assert.equal(outcome.line.serves, 1);
  assert.equal(outcome.angle.serves, 1);
  assert.notDeepEqual(outcome.line.score, outcome.angle.score);
  console.log('Seeded call changes rally:', outcome);
}

async function controls(browser, options, stadium) {
  const { context, page, errors } = await open(browser, options);
  try {
    await page.locator('.mmList [data-mm="sim"]').click();
    const coaching = page.locator('#planCoach');
    const position = await coaching.boundingBox();
    assert(position.y >= 0 && position.y + position.height <= page.viewportSize().height,
      'Block coaching should be in view when the Simulator opens');
    assert.equal(await coaching.getByRole('button', { name: 'Automatic' }).getAttribute('aria-pressed'), 'true');
    await page.locator('#fmtSeg [data-f="4"]').click();
    assert(await page.locator('#coachSetup').isHidden());
    await page.locator('#fmtSeg [data-f="2"]').click();
    await coaching.getByRole('button', { name: 'Manual' }).click();
    assert.equal(await coaching.getByRole('button', { name: 'Manual' }).getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => window.volleyTest.seedScene(107));
    await page.locator('[data-u="rand"]').click();
    await page.locator('#play').click();
    await page.locator('#spdSeg [data-s="8"]').click();
    if (stadium) await page.locator('#stBtn').click();
    const panel = page.locator('#coachPanel');
    await panel.waitFor({ timeout: 25000 });
    await page.waitForFunction(() => !window.volleyTest.live().seg);
    const pending = await page.evaluate(() => {
      const play = window.volleyTest.live();
      return { n: play.M.rallies.length, ev: play.driver.pending().ev.length, clock: window.volleyTest.clock() };
    });
    const call = panel.locator('[data-coach="line"]');
    assert(await call.isVisible());
    if (stadium) {
      const box = await panel.boundingBox();
      const { height } = page.viewportSize();
      assert(box.y >= 0 && box.y + box.height <= height, 'The phone Stadium prompt fits inside the viewport');
    }
    await page.waitForTimeout(250);
    assert.deepEqual(await page.evaluate(() => {
      const play = window.volleyTest.live();
      return { n: play.M.rallies.length, ev: play.driver.pending().ev.length, clock: window.volleyTest.clock() };
    }), pending, 'Holding for a call must leave the attack unresolved and the court clock frozen');
    await call.evaluate((button) => { button.click(); button.click(); });
    await page.waitForFunction(({ n, ev }) => {
      const play = window.volleyTest.live();
      const record = play.M.rallies[n] || play.driver.pending();
      return record && record.ev[ev]?.call === 'line';
    }, pending);
    if (stadium) await page.locator('#stBtn').click();
    await page.locator('#skip').click();
    await page.locator('#result').waitFor();
    const completed = await page.evaluate(() => {
      const play = window.volleyTest.live();
      const serves = [...play.M.us, ...play.M.them].reduce((sum, player) => sum + player.st.sva, 0);
      return { serves, points: play.M.rallies.length, done: play.done };
    });
    assert.equal(completed.serves, completed.points);
    assert(completed.done && await panel.isHidden());
    await page.locator('#feed.done [data-ri="' + pending.n + '"]').click();
    await page.locator('#feed .ptbox [data-rp="' + pending.n + '"]').click();
    assert(await page.evaluate(() => !!window.volleyTest.live().replay));
    await page.locator('#spdSeg [data-s="8"]').click();
    await page.waitForFunction(() => window.volleyTest.live().done);
    assert(await panel.isHidden());
    assert.deepEqual(errors, []);
    console.log(stadium ? 'Phone Stadium controls passed' : 'Desktop coaching controls passed');
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    const { context, page, errors } = await open(browser);
    try {
      await engine(page);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
    await controls(browser, { viewport: { width: 1366, height: 860 } }, false);
    await controls(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, true);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
