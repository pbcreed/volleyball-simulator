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
  var replayTrace = null, originalStep = step, originalShowContact = showKeyContact;
  step = function (dt) {
    originalStep(dt);
    if (replayTrace && play.seg && play.seg.keyFlight && !replayTrace.flight) {
      replayTrace.flight = { at: performance.now(), motion: !!(play.keyAction && play.keyAction.motion) };
    }
  };
  showKeyContact = function (result) {
    originalShowContact(result);
    if (replayTrace) replayTrace.contacts.push({ effect: play.keyContact, label: $('coachStatus').textContent });
  };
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
    manual: function (seed, us, them, plan, allTouches, delegates) {
      var keys = allTouches ? ['serve', 'set', 'attack', 'block', 'dig'] : ['block'];
      var touches = {};
      keys.forEach(function (key) { if (!delegates || delegates.indexOf(key) < 0) touches[key] = true; });
      return coachedMatch(us, them, 2, plan, 'best3', touches, this.seeded(seed));
    },
    // keyOffAfterChoice: once a Key Moment is offered, the rally carries on as if it were not a Key Moment.
    // The same seed must then give the same rally: nothing after the choice may depend on Key Moments (no manual bonus).
    moments: function (seed, us, them, plan, keyOffAfterChoice) {
      var driver = coachedMatch(us, them, 2, plan, 'best3', { key: true }, this.seeded(seed));
      if (keyOffAfterChoice) {
        var next = driver.next;
        driver.next = function (choice) {
          var original = rally;
          rally = function (T, sv, rotIdx, fmt, pl, streak, line, manual) {
            if (!manual || !manual.key) return original.apply(null, arguments);
            var view = Object.create(manual);
            var result = original(T, sv, rotIdx, fmt, pl, streak, line, view);
            if (result.decision) view.key = false;
            return result;
          };
          try { return next(choice); }
          finally { rally = original; }
        };
      }
      return driver;
    },
    replayContact: function (sample) {
      var M = { rallies: [sample.rally], sets: [sample.rally.score], us: sample.us, them: sample.them,
        env: sample.env, res: sample.rally.win === 0 ? 'W' : 'L', line: {} };
      AN.M = M;
      sceneInit(M.us, M.them, 2);
      arena.env = M.env;
      $('arena').hidden = false;
      current = { fmt: 2 };
      play = { M: M, done: true, keyMoments: !sample.manual };
      replayTrace = { flight: null, contacts: [] };
      replayRally(0);
    },
    contactEffect: function () { return play.keyContact; },
    replayTrace: function () { return replayTrace; },
    keyResult: keyContactResult,
    live: function () { return play; },
    configuredTouches: function (preset) {
      var prior = setup.coach;
      setup.coach = preset;
      try { return simCoachedTouches(); }
      finally { setup.coach = prior; }
    },
    seedScene: function (seed) { rnd = this.seeded(seed); },
    strongServeFixture: function () {
      simRollPrefA().each = false;
      setup.rollA.forEach(function (p) {
        p.serve = 92;
        p.ab = Object.assign({}, p.ab, { float: 1 });
        p.sr = { can: ['float'], pref: 'float', weak: [], side: 'none' };
      });
      $('planServe').value = 'tough';
    },
    clock: function () { return arena.clock; },
    highlightedReceivers: function () {
      return arena.sides[1].filter(function (player) {
        return coachReceiverOutline(player.side, play.coachDecision, play.seg);
      }).length;
    },
    read: blockRead,
    serveRead: serveRead,
    aimRead: serveAimRead,
    advice: coachAdvice,
    digRead: digRead,
    leadRally: coachLeadRally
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
    const prompted = new Set();
    const simulation = (match) => JSON.stringify(match, (key, value) => ['spotScore', 'keyMoment'].includes(key) ? undefined : value);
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
      if (simulation(expected) !== simulation(driver.M)) parity.push('blocks/' + seed);
      const all = test.manual(seed, us(), them(), plan(), true);
      while (!all.M.res) {
        const prompt = all.pending();
        if (prompt) {
          prompted.add(prompt.touch);
          if (!prompt.context.details || !prompt.options.length) throw new Error('Missing context or choices');
        }
        all.next('delegate');
      }
      if (simulation(expected) !== simulation(all.M)) parity.push('all/' + seed);
      const selective = test.manual(seed, us(), them(), plan(), true, ['serve']);
      while (!selective.M.res) {
        const prompt = selective.pending();
        if (prompt && (prompt.touch === 'serve' || prompt.touch === 'receive')) throw new Error('Auto-delegated touch opened a prompt');
        selective.next('delegate');
      }
      if (simulation(expected) !== simulation(selective.M)) parity.push('selective/' + seed);
      const moments = test.moments(seed, us(), them(), plan());
      const seenSkills = new Set();
      let lastPrompt = -1;
      while (!moments.M.res) {
        const prompt = moments.pending();
        if (prompt) {
          const { spotScore } = moments.point();
          if (spotScore[0] + spotScore[1] < 10) throw new Error('Prompt interrupted the scouting stretch');
          if (moments.M.rallies.length === lastPrompt) throw new Error('Repeated prompt in one key point');
          lastPrompt = moments.M.rallies.length;
          const key = moments.M.us.indexOf(prompt.player) + '/' + prompt.touch;
          if (seenSkills.has(key)) throw new Error('Repeated a Key Moment skill for the same player across the match');
          seenSkills.add(key);
        }
        moments.next('delegate');
      }
      if (simulation(expected) !== simulation(moments.M)) parity.push('moments/' + seed);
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
    function placedTouch(seed, touch, selection, team = us()) {
      const match = test.manual(seed, team, them(), plan(), true);
      while (!match.M.res && match.pending()?.touch !== touch) match.next('delegate');
      if (match.M.res) return null;
      const pointIndex = match.M.rallies.length;
      const eventIndex = match.pending().ev.length;
      match.next(selection);
      while (match.M.rallies.length === pointIndex) match.next('delegate');
      const rally = match.M.rallies[pointIndex];
      return { rally, eventIndex };
    }
    let aimedServe;
    for (let seed = 1; seed <= 128 && !aimedServe; seed++) {
      const body = placedTouch(seed, 'serve', ['basic', 'body']);
      const seam = placedTouch(seed, 'serve', ['basic', 'seam']);
      if (body && seam && body.rally.ev[1].a !== seam.rally.ev[1].a) {
        aimedServe = { seed, body: body.rally.ev[0].zone, seam: seam.rally.ev[0].zone };
      }
    }
    const shot = (dir) => ({ a: 'attack', s: 1, i: 0, dir });
    const points = (dirs) => Array.from({ length: 10 }, (_, i) => ({ ev: i < dirs.length ? [shot(dirs[i])] : [] }));
    const limited = points(['line', 'line']);
    const consistent = points(Array(7).fill('line'));
    const received = (i, q) => ({ ev: [{ a: 'serve', s: 0, ti: i }, { a: 'pass', q }] });
    const onServe = [received(0, 0), received(1, 2), received(0, 0), received(1, 2), received(0, 1), received(1, 2)];
    const aimed = (zone, contact) => ({ ev: [{ a: 'serve', s: 0, type: 'float', zone }, contact] });
    const seamInTrouble = aimed('seam', { a: 'pass', q: 0 });
    const easyBody = aimed('body', { a: 'pass', q: 2 });
    const seamMiss = aimed('seam', { a: 'serr' });
    const aimSample = [seamInTrouble, seamInTrouble, seamInTrouble, easyBody, easyBody, easyBody];
    const opponent = them();
    const decision = { touch: 'block', player: { block: 95 }, opponent: opponent[0], context: {} };
    const raw = { ev: [shot('line')] };
    const digs = [50, 60, 61].map((reading) => test.digRead(reading, 60, 'line', 0));
    const animatedDirections = digs.map((context) => test.leadRally(raw, { touch: 'dig', context }).ev[0].dir);
    const opportunityCounts = [35, 85].map((level) => {
      const counts = {};
      for (let seed = 1; seed <= 24; seed++) {
        const ourTeam = us().map((p, i) => ({ ...p, name: 'Player', serve: level + i * 2, pass: level, set: level,
          hit: level, block: level, def: level, ab: { ...p.ab, float: 1, hand: 1, line: 1 },
          atk: { can: ['cross', 'line', 'roll'], fav: 'line', style: 'power' } }));
        const opponents = them().map((p) => ({ ...p, serve: 55, pass: 55, set: 55, hit: 55, block: 55, def: 55 }));
        const match = test.moments(seed, ourTeam, opponents, { ...plan(), serve: 'tough' });
        const seen = new Set();
        while (!match.M.res) {
          const prompt = match.pending();
          if (prompt) {
            const player = match.M.us.indexOf(prompt.player), key = player + '/' + prompt.touch;
            if (seen.has(key)) throw new Error('Repeated a skill in the same match: ' + key);
            seen.add(key);
          }
          match.next('delegate');
        }
        for (const key of seen) counts[key] = (counts[key] || 0) + 1;
      }
      return counts;
    });
    return {
      configs: ['auto', 'moments', 'manual', 'all', 'unknown'].map((preset) => test.configuredTouches(preset)),
      parity, prompted: [...prompted].sort(), sawMultiple, sawLocked, sawNewBlocker, firstOutcome, aimedServe,
      opportunityCounts,
      reads: [
        test.read(95, 0, consistent.slice(0, 9)),
        test.read(95, 0, limited),
        test.read(20, 0, limited),
        test.read(20, 0, consistent),
        test.read(95, 0, points(['line', 'cross', 'line', 'cross'])),
        test.read(95, 1, consistent),
      ],
      receivers: [test.serveRead(onServe.slice(0, -1), them()), test.serveRead(onServe, them())],
      adviceKeys: [consistent.slice(0, 9), consistent, points(Array(7).fill('cross'))]
        .map((sample) => Object.keys(test.advice(decision, sample, opponent))),
      suggestedAims: [test.aimRead(aimSample), test.aimRead(aimSample.slice(1)), test.aimRead(aimSample, 'basic'),
        test.aimRead(aimSample.concat(seamMiss, seamMiss, seamMiss))],
      digs, animatedDirections, rawDirection: raw.ev[0].dir,
    };
  });
  assert.deepEqual(result.parity, [], 'Delegate should reproduce the complete Automatic match under the same seed');
  assert.deepEqual(result.configs, [null, { key: true }, { block: true },
    { serve: true, set: true, attack: true, block: true, dig: true }, null]);
  const [weak, strong] = result.opportunityCounts;
  assert(!weak['0/serve'] && !weak['1/serve'], 'Weak ace chances should stay automatic');
  for (const key of ['0/serve', '1/serve', '0/block', '0/attack', '1/attack', '1/dig']) {
    assert(strong[key] > (weak[key] || 0), 'Strong chances should open more Key Moments for ' + key);
  }
  assert(strong['0/set'] && strong['1/set'], 'Both setters should have separate opportunities even when their names match');
  console.log('Key Moments by player and skill with weaker and stronger teams:', result.opportunityCounts);
  assert.deepEqual(result.prompted, ['attack', 'block', 'dig', 'serve', 'set']);
  assert(result.sawMultiple, 'A single rally should support repeated coaching decisions');
  assert(result.sawLocked && result.sawNewBlocker, 'The active blocker determines unlocks at the point boundary');
  assert(result.aimedServe, 'Aiming the same serve differently can change the first contact');
  assert.equal(result.aimedServe.body, 'body');
  assert.equal(result.aimedServe.seam, 'seam');
  console.log('Serve aim changes reception:', result.aimedServe);
  assert.deepEqual(result.reads.map((read) => Object.keys(read)), Array(6).fill(['note']), 'Scouting reports what was seen, never a call to make');
  assert.deepEqual(result.reads.map((read) => read.note), ['', 'Has favored line this set.',
    'Seen so far: 2 line-side, 0 cross-court, 0 other.', 'Has favored line this set.',
    'Seen so far: 2 line-side, 2 cross-court, 0 other.', 'No swings from this hitter yet.']);
  assert.deepEqual(result.adviceKeys, [['note'], ['note'], ['note']], 'The coaching panel gets notes, never a suggested choice');
  assert.deepEqual(result.suggestedAims, ['seam', '', '', '']);
  assert.deepEqual(result.receivers, ['Hitter A · 2 tough in 3 / Hitter B · 0 tough in 2', 'Hitter A has struggled more with serves this set.']);
  assert.deepEqual(result.digs.map((read) => read.readDirection), [false, false, true]);
  assert.deepEqual(result.digs.map((read) => read.bestCover), [null, null, 'line']);
  assert.deepEqual(result.digs.slice(0, 2).map((read) => read.details.includes('hard to read')), [true, true]);
  assert.match(result.digs[2].details, /line/i);
  assert.deepEqual(result.animatedDirections, [null, null, 'line']);
  assert.equal(result.rawDirection, 'line');
  const outcome = result.firstOutcome;
  assert(outcome, 'The same line attack and random stream should yield a block and a different rally winner');
  assert.equal(outcome.line.call, 'line');
  assert.equal(outcome.angle.call, 'angle');
  assert.equal(outcome.line.serves, 1);
  assert.equal(outcome.angle.serves, 1);
  assert.notDeepEqual(outcome.line.score, outcome.angle.score);
  console.log('Seeded call changes rally:', outcome);
}

async function keyNoBonus(page) {
  const result = await page.evaluate(() => {
    const test = window.volleyTest;
    const base = { serve: 53, pass: 61, hit: 62, block: 65, def: 62, set: 62, mental: 59 };
    const teams = (touch) => [
      // a strong server, so serve Key Moments come up often enough (without wind an 85 server rarely gets one)
      ['Blocker', 'Defender'].map((name) => ({ ...base, name, serve: touch === 'serve' ? 95 : 53,
        hit: touch === 'attack' ? 82 : 62, def: touch === 'dig' ? 89 : 62, set: touch === 'set' ? 82 : 62,
        ab: { pull: 0.8, line: 1, hand: 1, float: 1 },
        atk: { can: ['line', 'cross'], fav: 'line', style: 'power' } })),
      [{ ...base, name: 'Hitter A', ab: { line: 1 }, atk: { can: ['line'], fav: 'line', style: 'power' } },
        { ...base, name: 'Hitter B', ab: { line: 1 }, atk: { can: ['line'], fav: 'line', style: 'power' } }],
    ];
    const plan = { serve: 'safe', off: 'balanced', blocker: 'p0', calls: ['read'], venue: 'beach' };
    function sample(seed, touch, choice, keyOff, manual) {
      const [us, them] = teams(touch);
      const tactics = touch === 'serve' ? { ...plan, serve: 'tough' } : plan;
      const driver = manual ? test.manual(seed, us, them, tactics, true) : test.moments(seed, us, them, tactics, keyOff);
      while (!driver.M.res && driver.pending()?.touch !== touch) driver.next('delegate');
      if (driver.M.res) return null;
      const point = driver.M.rallies.length;
      driver.next(choice);
      while (driver.M.rallies.length === point) driver.next('delegate');
      const rally = driver.M.rallies[point];
      const index = rally.ev.findIndex((e) => e.coached === touch);
      const [contact, outcome] = rally.ev.slice(index, index + 2);
      return { rally, contact, outcome, effect: test.keyResult(contact, outcome), us, them, env: driver.M.env, manual };
    }
    const counts = {};
    const clips = {};
    for (const [label, touch, choice, good] of [
      ['seam', 'serve', 'seam', (e) => e.a === 'ace' || e.a === 'shank'],
      ['block line', 'block', 'line', (e) => e.a === 'block'],
      ['pull', 'block', 'pull', (e) => e.a === 'dig' && !e.lost],
      ['hit line', 'attack', 'line', (e) => e.a === 'kill' || (e.a === 'dig' && !!e.lost)],
    ]) {
      const summary = counts[label] = { total: 0, good: 0 };
      const draws = touch === 'serve' ? 2600 : 1400;
      for (let seed = 1; seed <= draws; seed++) {
        const after = sample(seed, touch, choice, false), plain = sample(seed, touch, choice, true);
        if (!after || !plain) continue;
        summary.total++;
        summary.good += Number(good(after.outcome));
        if (JSON.stringify(after.rally.ev) !== JSON.stringify(plain.rally.ev) || after.rally.win !== plain.rally.win) {
          throw new Error('A Key Moment changed the rally after the choice (manual bonus) for ' + label + ', seed ' + seed);
        }
        if (touch === 'attack' && after.contact.dir !== choice) throw new Error('Key Moments changed the chosen shot');
        if (!after.contact.coached || after.rally.keyMoment !== touch) throw new Error('Manual contact lost its replay marker');
        if (touch === 'serve' && after.effect[1] === 'miss') clips.miss ||= after;
        if (touch === 'serve' && after.effect[1] === 'live') clips.live ||= after;
        if (touch === 'block' && after.effect[1] === 'point') clips.block ||= after;
        if (touch === 'attack' && after.effect[1] === 'point') clips.hit ||= after;
      }
    }
    for (let seed = 1; seed <= 180 && (!clips.dig || !clips.manual); seed++) {
      if (!clips.dig) {
        const dig = sample(seed, 'dig', 'base', false);
        if (dig?.outcome.great && !dig.outcome.lost) {
          clips.dig = dig;
          const events = dig.rally.ev.map(({ coached, ...event }) => event);
          clips.natural = { ...dig, natural: true, rally: { ...dig.rally, keyMoment: null, ev: events } };
        }
      }
      if (!clips.manual) clips.manual = sample(seed, 'set', 'bump', false, true);
    }
    return { counts, clips };
  });
  console.log('Key Moment contacts, identical with Key Moments switched off after the choice:', result.counts);
  for (const [choice, summary] of Object.entries(result.counts)) {
    assert(summary.total >= 1000, 'Enough matched contacts for ' + choice);
  }
  assert(result.clips.block && result.clips.miss && result.clips.live && result.clips.hit && result.clips.dig && result.clips.manual);
  return result.clips;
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
    await coaching.getByRole('button', { name: 'Manual (blocks)', exact: true }).click();
    assert.equal(await coaching.getByRole('button', { name: 'Manual (blocks)', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => window.volleyTest.seedScene(107));
    await page.locator('[data-u="rand"]').click();
    await page.locator('#play').click();
    await page.locator('#spdSeg [data-s="8"]').click();
    if (stadium) await page.locator('#stBtn').click();
    const panel = page.locator('#coachPanel');
    await panel.waitFor({ timeout: 25000 });
    await page.waitForFunction(() => !!window.volleyTest.live().seg?.coachLead);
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
    const advanced = await page.evaluate(() => {
      const play = window.volleyTest.live();
      return { n: play.M.rallies.length, ev: play.driver.pending().ev.length, clock: window.volleyTest.clock() };
    });
    assert.equal(advanced.n, pending.n);
    assert.equal(advanced.ev, pending.ev);
    assert(advanced.clock > pending.clock, 'Slow motion should advance the court clock before the call');
    if (stadium) await page.locator('#coachScout').tap({ force: true });
    else await page.locator('#coachScout').hover({ force: true });
    assert(await page.locator('#coachDetails').isVisible());
    assert.doesNotMatch(await page.locator('#coachRead').textContent(), /[0-9]+%/);
    assert.match(await page.locator('#coachReadNote').textContent(), /first ten points/);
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

async function allTouches(browser) {
  const { context, page, errors } = await open(browser, { viewport: { width: 1280, height: 800 } });
  try {
    await page.locator('.mmList [data-mm="sim"]').click();
    const delegates = page.getByRole('group', { name: 'Auto-delegate' });
    assert(await delegates.isHidden());
    await page.getByRole('button', { name: 'Manual (custom)', exact: true }).click();
    assert(await delegates.isVisible());
    assert.equal(await delegates.getByRole('checkbox', { name: 'Serve receive' }).count(), 0);
    await page.evaluate(() => window.volleyTest.seedScene(107));
    await page.locator('[data-u="rand"]').click();
    await page.locator('#play').click();
    await page.locator('#spdSeg [data-s="8"]').click();
    const panel = page.locator('#coachPanel');
    await panel.waitFor();
    assert.equal(await page.locator('#feed .idnline').count(), 0, 'A coached match starts without the opponent strategy briefing');
    // Wait for the slowed approach to finish, then verify the same unresolved decision still holds.
    await page.evaluate(() => { window.firstDecision = window.volleyTest.live().coachDecision; });
    await page.waitForFunction(() => {
      const play = window.volleyTest.live();
      return play.coachDecision === window.firstDecision && !play.seg && play.si === play.segs.length;
    }, null, { timeout: 35000 });
    const snapshot = () => page.evaluate(() => {
      const play = window.volleyTest.live();
      return {
        sameDecision: play.coachDecision === window.firstDecision,
        clock: window.volleyTest.clock(),
        points: play.M.rallies.length,
        events: play.driver.pending().ev.length,
      };
    });
    const holding = await snapshot();
    assert(holding.sameDecision);
    await page.waitForTimeout(750);
    assert.deepEqual(await snapshot(), holding);
    assert(await panel.isVisible());
    const seen = new Set();
    for (let i = 0; i < 60 && seen.size < 5; i++) {
      await panel.waitFor({ timeout: 10000 });
      const touch = await page.evaluate(() => window.volleyTest.live().coachDecision.touch);
      assert.notEqual(touch, 'receive');
      const first = !seen.has(touch);
      seen.add(touch);
      if (first && touch === 'serve') {
        assert.equal(await page.evaluate(() => window.volleyTest.highlightedReceivers()), 2);
        await panel.locator('[data-coach="basic"]').press('Space');
        await page.waitForFunction(() => document.getElementById('coachTitle').textContent.startsWith('Serve target'));
        assert.equal(await page.evaluate(() => window.volleyTest.highlightedReceivers()), 2);
        await panel.getByRole('button', { name: 'Back' }).press('Space');
        await panel.locator('[data-coach="basic"]').press('Space');
        await panel.getByRole('button', { name: 'Short', exact: true }).press('Space');
        const receivers = await page.waitForFunction(() => window.volleyTest.live().seg?.serveFocus &&
          { count: window.volleyTest.highlightedReceivers() });
        assert.equal((await receivers.jsonValue()).count, 2);
      } else if (first && touch === 'set') {
        assert.equal(await panel.getByRole('button', { name: /Middle|Outside/ }).count(), 0);
        await panel.locator('[data-coach="bump"]').press('Space');
      } else {
        if (first && touch === 'dig') {
          const read = await page.evaluate(() => {
            const decision = window.volleyTest.live().coachDecision;
            return { shown: document.getElementById('coachRead').textContent, strong: decision.player._rd > decision.opponent.hit };
          });
          assert.equal(read.shown.includes('hard to read'), !read.strong);
          assert.doesNotMatch(read.shown, /[0-9]+%/);
        }
        await panel.locator('[data-coach="delegate"]').press('Space');
      }
      await panel.waitFor({ state: 'hidden' });
    }
    assert.deepEqual([...seen].sort(), ['attack', 'block', 'dig', 'serve', 'set']);
    await page.locator('#skip').click();
    await page.locator('#result').waitFor();
    assert(await page.evaluate(() => window.volleyTest.live().M.rallies.some(
      (point) => point.ev[0].s === 1 && point.ev.some((event) => event.a === 'pass' && event.s === 0)
    )), 'Serve receive should still happen automatically');
    assert(await page.evaluate(() => {
      const events = window.volleyTest.live().M.rallies.flatMap((point) => point.ev);
      return events.some((e) => e.a === 'serve' && e.s === 0 && e.type === 'basic' && e.zone === 'short') &&
        events.some((e) => e.a === 'set' && e.s === 0 && !e.hand);
    }), 'Serve target and set technique should be reflected in the resulting match events');
    assert.deepEqual(errors, []);
    console.log('Watched match held an unanswered call, highlighted both receivers, and used one set wheel');
  } finally {
    await context.close();
  }
}

async function keyMoments(browser) {
  const { context, page, errors } = await open(browser, {
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'dark',
  });
  try {
    await page.locator('.mmList [data-mm="sim"]').click();
    await page.getByRole('button', { name: 'Manual (custom)', exact: true }).click();
    assert(await page.getByRole('group', { name: 'Auto-delegate' }).isVisible());
    const mode = page.getByRole('button', { name: 'Key Moments', exact: true });
    await mode.click();
    assert.equal(await mode.getAttribute('aria-pressed'), 'true');
    assert(await page.getByRole('group', { name: 'Auto-delegate' }).isHidden());
    await page.evaluate(() => window.volleyTest.seedScene(107));
    await page.locator('[data-u="rand"]').click();
    await page.evaluate(() => window.volleyTest.strongServeFixture());
    await page.locator('#play').click();
    await page.locator('#spdSeg [data-s="8"]').click();
    await page.locator('#stBtn').click();
    assert.equal(await page.locator('#matchCoach').textContent(), 'Key Moments');
    const panel = page.locator('#coachPanel');
    for (let i = 0; i < 10; i++) {
      await panel.waitFor({ timeout: 30000 });
      const position = await page.evaluate(() => {
        const play = window.volleyTest.live();
        return { point: play.M.rallies.length, touch: play.coachDecision.touch };
      });
      assert(position.point >= 10, 'Key Moments should allow ten points of scouting before the first choice');
      assert(['serve', 'block', 'attack', 'set', 'dig'].includes(position.touch), 'Serve receive should stay automatic');
      if (await panel.locator('[data-coach="short"]').isVisible()) break;
      await panel.getByRole('button', { name: 'Delegate' }).press('Space');
      await panel.waitFor({ state: 'hidden' });
    }
    assert.match(await panel.locator('#coachTitle').textContent(), /^Serve target/);
    assert.equal(await panel.locator('[data-coach="basic"], [data-coach="back"]').count(), 0);
    assert.equal(await panel.locator('[data-coach-pick], [aria-description]').count(), 0, 'No choice is marked as suggested');
    assert.doesNotMatch(await panel.textContent(), /Suggested|edge|margin/i, 'The panel neither suggests a choice nor promises a bonus');
    const point = await page.evaluate(() => window.volleyTest.live().M.rallies.length);
    await panel.locator('[data-coach="short"]').press('Space');
    await panel.waitFor({ state: 'hidden' });
    assert.match(await page.locator('#coachStatus').textContent(), /^Locked in/);
    await page.waitForFunction((index) => window.volleyTest.live().M.rallies[index]?.ev[0].zone === 'short', point);
    await page.waitForFunction(() => document.getElementById('coachStatus').textContent.startsWith('Key Moment.'));
    assert.equal(await page.evaluate(() => window.volleyTest.contactEffect().motion), false);
    const outcome = await page.evaluate(() => window.volleyTest.contactEffect().text);
    await page.locator('#skip').click();
    await page.locator('#result').waitFor();
    const review = page.getByRole('region', { name: 'Key Moments' });
    assert.equal(await review.locator('li').count(), 1, 'Only the manually played contact belongs in the review');
    assert.match(await review.textContent(), /Serve · Short/);
    assert((await review.textContent()).includes(outcome));
    const score = await page.locator('#score').textContent();
    const replay = review.getByRole('button', { name: 'Replay point ' + (point + 1) });
    await replay.click();
    assert(await page.locator('#result').isHidden(), 'The replay needs the full Stadium court');
    await page.locator('#spdSeg [data-s="3"]').click();
    await page.waitForFunction(() => window.volleyTest.live().done);
    assert(await review.isVisible());
    assert.equal(await page.locator('#score').textContent(), score);
    assert.equal(await page.locator('#spdSeg [data-s="8"]').getAttribute('aria-pressed'), 'true');
    assert(await replay.evaluate((button) => button === document.activeElement), 'Replay should return focus to its review button');
    await replay.click();
    await page.locator('#skip').click();
    assert(await review.isVisible());
    assert.equal(await page.locator('#score').textContent(), score);
    await page.locator('#stBtn').click();
    assert.equal(await page.locator('#matchCoach').textContent(), 'Key Moments');
    const highlight = page.locator('#feed.done .hl[data-ri="' + point + '"]');
    assert.equal(await highlight.count(), 1);
    assert.equal(await page.locator('#feed.done [data-ri]').count(), 1, 'Automatic and delegated rallies belong in play-by-play');
    await highlight.click();
    assert.match(await page.locator('#feed .ptbox').textContent(), /Coached serve/);
    assert.deepEqual(errors, []);
    console.log('Key Moments offered one serve wheel with accessible advice and kept that point in Highlights');
  } finally {
    await context.close();
  }
}

async function keyContactPlayback(browser, clips) {
  const { context, page, errors } = await open(browser, { viewport: { width: 1366, height: 860 }, reducedMotion: 'no-preference' });
  try {
    await page.locator('.mmList [data-mm="sim"]').click();
    for (const clip of Object.values(clips)) {
      await page.evaluate((sample) => window.volleyTest.replayContact(sample), clip);
      await page.locator('#spdSeg [data-s="8"]').click();
      await page.waitForFunction(() => window.volleyTest.live().done);
      const trace = await page.evaluate(() => window.volleyTest.replayTrace());
      if (clip.natural) {
        assert.equal(trace.contacts.length, 0, 'An automatic great dig should play without the coached highlight');
        continue;
      }
      const contact = trace.contacts.find(({ effect }) => effect.text === clip.effect[0]);
      assert(contact, 'Replay did not show ' + clip.effect[0] + ' (' + JSON.stringify(trace) + ')');
      assert.equal(contact.label, (clip.manual ? 'Manual play. ' : 'Key Moment. ') + clip.effect[0]);
      assert.equal(contact.effect.motion, true);
      if (!clip.natural) {
        assert(trace.flight?.motion, 'The authored contact should play a slowed lead-in for ' + clip.effect[0]);
        if (clip.contact.a === 'serve') assert(contact.effect.at - trace.flight.at > 300, 'A serve should get a legible lead-in at 8×');
      }
    }
    assert.deepEqual(errors, []);
    console.log('Desktop replays showed coached contact cues and played an automatic great dig at regular pace');
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    const { context, page, errors } = await open(browser);
    let clips;
    try {
      await engine(page);
      clips = await keyNoBonus(page);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
    await controls(browser, { viewport: { width: 1366, height: 860 } }, false);
    await controls(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, true);
    await allTouches(browser);
    await keyMoments(browser);
    await keyContactPlayback(browser, clips);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
