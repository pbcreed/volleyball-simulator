// Plays Lily's career from age 12 to retirement through the real game screen, the way a
// player would: it only clicks buttons that are visible. Any assistant (Claude, ChatGPT/Codex,
// others) or a person can run it to check that a whole career still plays start to finish.
//
// Run:   npm run play                      (full career, computer layout, seed 1)
//        npm run play -- --until-age 15    (quick check: stop at 15)
//        npm run play -- --layout phone --seed 7 --retire-age 33 --watch key --shots out/play
// Needs: npm install, then once: npx playwright install chromium
//
// Options
//   --seed N         Seeds this script's own picks (her background, story answers, specializations).
//                    The game's dice stay random, so two runs never play out exactly alike (default 1).
//   --layout L       computer (1366x860, default) or phone (390x844, touch).
//   --retire-age N   Retires her as a pro at this age (default 34; the game forces it at 40).
//   --until-age N    Stops early once she reaches this age (no retirement). Good for quick checks.
//   --watch W        none | first (default: watch the first match at 8x, then skip to the result) |
//                    key (watch the first match at each new level at 8x, up to 90 s each).
//   --shots DIR      Saves a screenshot each birthday and at the end.
//   --no-reload      Keeps one page open the whole career (normally it reloads at each birthday to
//                    check the save). For measuring memory over many in-game years.
//   --save FILE      Starts from a saved career (a save file exported from Options) instead of new.
//   --strategy S     How she's managed (default balanced):
//                      balanced  Balanced preset, re-planned when the hours budget grows, Taper when tired.
//                      skill     Skill-focus preset (most hours on her weakest role skill), same upkeep.
//                      athletic  Athletic preset (strength, jump, sand speed), picks the "rising" partner.
//                      setonce   A casual player: Balanced once at 12, never opens Train again, takes the
//                                first partner and offer, never learns abilities by hand.
//                      grinder   Fills every training hours row to its max (well over budget), never tapers.
//   --json FILE      Also writes a summary (birthdays, injuries, problems, result) as JSON.
//
// Exit code 0 = played through cleanly. 1 = page errors, a lost save, or the game got stuck.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : d; };
const SEED = +arg('seed', 1);
const LAYOUT = arg('layout', 'computer');
const RETIRE_AGE = +arg('retire-age', 34);
const UNTIL_AGE = +arg('until-age', 0);
const WATCH = arg('watch', 'first');
const SHOTS = arg('shots', '');
const NO_RELOAD = process.argv.includes('--no-reload');
const SAVE = arg('save', '');
const STRATEGY = arg('strategy', 'balanced');
const JSON_OUT = arg('json', '');
const STRATS = ['balanced', 'skill', 'athletic', 'setonce', 'grinder'];
if (STRATS.indexOf(STRATEGY) < 0) { console.error('Unknown --strategy ' + STRATEGY + '. Use one of: ' + STRATS.join(', ')); process.exit(2); }
const PRESET = { balanced: 'bal', skill: 'skill', athletic: 'athl', setonce: 'bal', grinder: 'bal' }[STRATEGY];
const casual = STRATEGY === 'setonce';
const GAME = 'file://' + path.resolve(__dirname, '..', 'game', 'index.html');

// The old training presets (game's trPreset in src/11), so the bot keeps its strategies after the preset buttons went (Dec 15).
const TRS = ['serve', 'pass', 'set', 'hit', 'block', 'def', 'mental'], TRK = TRS.concat(['str', 'plyo', 'cond', 'sand', 'rec']);
function presetHours(kind, B, weak) {
  const o = {}, sk = (share, w) => TRS.forEach((k) => { o[k] = B * share / 7 * (w && w[k] != null ? w[k] : 1); });
  const load = () => TRK.reduce((a, k) => a + (k === 'rec' ? 0 : o[k] || 0), 0), round = () => TRK.forEach((k) => { o[k] = Math.round((o[k] || 0) * 2) / 2; });
  if (kind === 'rest') { TRK.forEach((k) => { o[k] = 0; }); o.rec = 2; round(); return o; }
  if (kind === 'skill') { const w = {}; TRS.forEach((k) => { w[k] = k === weak ? 2.8 : k === 'mental' ? 0.5 : 0.75; }); sk(0.78, w); o.str = B * 0.08; o.plyo = B * 0.04; o.cond = B * 0.05; o.sand = B * 0.05; o.rec = 1; }
  else if (kind === 'athl') { sk(0.4); o.str = B * 0.22; o.plyo = B * 0.14; o.cond = B * 0.12; o.sand = B * 0.12; o.rec = 1.5; }
  else if (kind === 'taper') { sk(0.5); o.str = 0; o.plyo = 0; o.cond = B * 0.05; o.sand = B * 0.05; o.rec = 2; }
  else { sk(0.6); o.str = B * 0.12; o.plyo = B * 0.07; o.cond = B * 0.08; o.sand = B * 0.08; o.rec = 1; }
  if (kind !== 'skill') o.mental = Math.min(o.mental, B * 0.05);
  const L = load(); if (L > B && L > 0) TRK.forEach((k) => { if (k !== 'rec') o[k] *= B / L; });
  round();
  while (load() > B) { let big = null; TRK.forEach((k) => { if (k !== 'rec' && (big === null || o[k] > o[big])) big = k; }); if (!(o[big] > 0)) break; o[big] -= 0.5; }
  return o;
}

// Small seeded generator for this script's own choices.
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const myRnd = mulberry(SEED * 7919 + 13);

const problems = [];
const log = (...a) => console.log(a.join(' '));
const problem = (m) => { problems.push(m); log('  PROBLEM: ' + m); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(LAYOUT === 'phone'
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
    : { viewport: { width: 1366, height: 860 } });
  if (SAVE) await ctx.addInitScript((save) => { if (!sessionStorage.getItem('play-seeded')) { localStorage.setItem('eli-career', save); sessionStorage.setItem('play-seeded', '1'); } }, fs.readFileSync(SAVE, 'utf8'));
  // web fonts are optional; don't wait on them
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage();
  // memory: the page's JavaScript heap after a garbage collection (Chromium only), and the size of the saved game
  const cdp = await ctx.newCDPSession(page).catch(() => null);
  const heapMB = async () => { if (!cdp) return null; try { await cdp.send('HeapProfiler.collectGarbage'); const u = await cdp.send('Runtime.getHeapUsage'); return Math.round(u.usedSize / 1048576); } catch (e) { return null; } };
  const domNodes = async () => { if (!cdp) return null; try { await cdp.send('Performance.enable'); const m = (await cdp.send('Performance.getMetrics')).metrics.find((x) => x.name === 'Nodes'); return m ? m.value : null; } catch (e) { return null; } };
  const saveKB = () => page.evaluate(() => { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } return Math.round(n / 1024); });
  page.on('pageerror', (e) => problem('page error: ' + String(e && e.message || e)));
  page.on('dialog', (d) => d.accept());
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const shot = (n) => SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null;

  // a phone gets real taps (a mouse "click" on a phone-sized screen would also hover and pop tooltip sheets)
  const press = (loc, o) => LAYOUT === 'phone' ? loc.tap(o) : loc.click(o);
  const vis = async (s) => { const l = page.locator(s).filter({ visible: true }); return (await l.count()) ? l.first() : null; };
  // dismiss the one-time body-numbers sheet ("Keep the estimates") and any open tooltip sheet
  const clearSheets = async () => { for (let i = 0; i < 3; i++) { const b = (await vis('#askSkip')) || (await vis('#tipSheet [data-ts=close]')); if (b) { await press(b); await page.waitForTimeout(200); } else break; } };
  // the one-time "confirm body numbers" sheet can pop up a moment after a screen opens; dismiss it and retry
  const click = async (s) => {
    let last = null;
    for (let tries = 0; tries < 3; tries++) {
      await clearSheets(); const b = await vis(s); if (!b) return false;
      try { await press(b, { timeout: 4000 }); await page.waitForTimeout(120); return true; } catch (e) { last = e; await page.waitForTimeout(300); }
    }
    await shot('click-failed');
    const why = String(last && last.message || '').split('\n').filter((l) => /intercepts|not visible|outside/.test(l)).pop() || '';
    throw new Error('could not click ' + s + (why ? ' (' + why.trim() + ')' : ''));
  };
  const tab = async (v) => { await clearSheets(); const t = await vis('#cmRoot [data-act=tab][data-v=' + v + ']'); if (!t) return false; await press(t); await page.waitForTimeout(150); return true; };
  // Train > Hours: set every half-hour row to the plan with its - and + buttons (budget read off the page, weakest skill off the save)
  const setHours = async (kind) => {
    const info = await page.evaluate(() => { const m = ((document.querySelector('#cmRoot') || {}).innerText || '').match(/(\d+(?:\.\d)?) \/ (\d+) h/); let s = null; try { s = JSON.parse(localStorage.getItem('eli-career')).cm.s; } catch (e) {} return { B: m ? +m[2] : 0, s }; });
    if (!info.B || !info.s) return false;
    const off = info.s.block < info.s.def ? 'block' : 'def', weak = TRS.filter((k) => k !== off).sort((a, b) => info.s[a] - info.s[b])[0];
    const want = presetHours(kind, info.B, weak);
    return page.evaluate((W) => { let n = 0; [].filter.call(document.querySelectorAll('#cmRoot .hb[data-hbk]'), (e) => e.offsetParent).forEach((r) => { const k = r.dataset.hbk; if (!(k in W)) return; for (let i = 0; i < 80; i++) { const v = +r.querySelector('[role=slider]').getAttribute('aria-valuenow'), d = W[k] > v ? '1' : W[k] < v ? '-1' : ''; if (!d) break; const b = r.querySelector('[data-hb="' + d + '"]'); if (!b || b.getAttribute('aria-disabled') === 'true') break; b.click(); } n++; }); return n > 0; }, want);
  };
  const arenaOn = () => page.evaluate(() => { const a = document.getElementById('arena'); return !!(a && !a.hidden && a.getClientRects().length); });   // offsetParent is null for the full-screen Stadium view (position: fixed)
  // career state, read from the top bar (computer) or the stat strip (phone)
  const hud = () => page.evaluate(() => {
    const t = (document.querySelector('#cmRoot .bbar') || document.querySelector('#cmRoot .pstrip') || {}).innerText || '';
    const tip = (document.querySelector('#cmRoot .pstrip') || {}).getAttribute ? document.querySelector('#cmRoot .pstrip').getAttribute('data-tip') || '' : '';
    return (t + ' ' + tip).replace(/\s+/g, ' ');
  });
  const ageOf = (h) => { const m = h.match(/Age (\d+)/); return m ? +m[1] : null; };
  const open = async () => {
    await page.goto(GAME, { waitUntil: 'load' });
    await page.waitForTimeout(1200); await clearSheets();
    await page.evaluate(() => { if (document.getElementById('menu').hidden) document.getElementById('menuBtn').click(); });
    await clearSheets(); await press(page.locator('.mmList [data-mm=cm]')); await page.waitForTimeout(500); await clearSheets();
  };
  const ageNow = async () => {
    let a = ageOf(await hud());
    if (a === null) a = await page.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('eli-career')); return s && s.cm ? s.cm.age : null; } catch (e) { return null; } });
    return a;
  };

  const watchMatch = async (why, skipAfterMs) => {
    log('  watching a match (' + why + ')');
    await click('[data-act=watch]'); await page.waitForTimeout(600);
    const fast = page.locator('#arena button').filter({ hasText: /^8x$/ });
    if (await fast.count()) await press(fast.first());
    const t0 = Date.now(); let skipped = false;
    while (Date.now() - t0 < 6 * 60000) {
      await page.waitForTimeout(1000);
      if (!(await arenaOn())) return;
      // results screen: Continue goes back to the career
      const done = page.locator('#arena button').filter({ visible: true, hasText: /^Continue$/ });
      if (await done.count()) { await press(done.first()); await page.waitForTimeout(400); return; }
      if (!skipped && Date.now() - t0 > skipAfterMs) { const s = await vis('#skip'); if (s) { await press(s); skipped = true; } }
    }
    problem('a watched match never finished');
  };

  // ---- new career (or a loaded save) ----
  await open();
  if (await vis('[data-act=new]')) {
    log('New career, seed ' + SEED + ', ' + LAYOUT + ' layout, strategy ' + STRATEGY);
    const pick = async (k, vals) => click('[data-act=past][data-k=' + k + '][data-v=' + vals[Math.floor(myRnd() * vals.length)] + ']');
    await pick('bg', ['none', 'run', 'jump', 'lift', 'vb']); await pick('kid', ['none', 'gym', 'soccer', 'hoops', 'swim', 'dance']);
    await pick('build', ['lean', 'average', 'athletic', 'sturdy']); await pick('asp', ['defender', 'blocker', 'allround', 'setter']);
    await click('[data-act=new]'); await page.waitForTimeout(600);
  }

  let lastAge = null, lastStage = null, stuck = 0, lastSig = '', plan = '', watchedFirst = false, steps = 0, conts = 0, abCheckedAt = -1;
  const learned = [];
  let lastBudget = '', injuries = 0, wasInjured = false, maxedAt = '';
  const birthdays = [];
  const stagesWatched = new Set();
  const t0 = Date.now();
  while (steps++ < 20000) {
    await clearSheets();
    if (await arenaOn()) { await watchMatch('already playing', 0); continue; }
    // a story popup can open on top of other cards: answer it first
    if (await vis('#cmStory button')) {
      const ch = page.locator('#cmStory [data-act=choice]').filter({ visible: true }), n = await ch.count();
      await press(n ? ch.nth(Math.floor(myRnd() * n)) : page.locator('#cmStory button').filter({ visible: true }).first(), { timeout: 5000 });
      await page.waitForTimeout(150); continue;
    }
    for (const s of ['[data-act=splashok]', '[data-act=storyok]', '[data-act=recapok]']) await click(s);

    const h = await hud();
    const age = await ageNow();
    let stage = (h.match(/Age \d+ · (.+?) (Rank|$|#)/) || [])[1] || '';
    // the phone's stat strip has no stage line: read the stage (and specializations, which the computer HUD lists) from the save
    if (!stage) stage = await page.evaluate(() => { try { const c = JSON.parse(localStorage.getItem('eli-career')).cm, sp = Object.keys(c.spec || {}).filter((k) => c.spec[k] > 0).map((k) => k + ' ' + ['', 'I', 'II', 'III'][c.spec[k]]); return (c.stage || '') + (sp.length ? ' · ' + sp.join(', ') : ''); } catch (e) { return ''; } });
    const energy = +((h.match(/Energy (\d+)/) || [])[1] || 100);
    // injuries: the game's own count in the save (c.injN). The computer's top bar doesn't always say "Injured", so
    // reading the screen alone missed every injury on the computer layout (nightly Dec 10-12: 0 on computer, 6-9 on phone).
    const injured = /Injured|injured, out/.test(h);
    const injN = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('eli-career')).cm.injN || 0; } catch (e) { return 0; } });
    if (injN > injuries || (injured && !wasInjured && injN === 0)) { injuries = Math.max(injN, injuries + 1); log('  injured (age ' + age + ', energy ' + energy + ')'); }
    wasInjured = injured;
    if (age !== null && age !== lastAge) {
      const rec = (h.match(/Record (\d+-\d+)/) || [])[1] || await page.evaluate(() => { try { const c = JSON.parse(localStorage.getItem('eli-career')).cm; return c.rec.w + '-' + c.rec.l; } catch (e) { return ''; } });   // the computer's bar has no record since Dec 16
      const ovr = (h.match(/Lily (\d+)/) || [])[1] || '';
      let hrs = '';   // weekly training hours vs. the budget, from Train > Hours
      if (await tab('train')) { await click('[data-act=sub][data-v=hours]'); hrs = await page.evaluate(() => { const m = ((document.querySelector('#cmRoot') || {}).innerText || '').match(/(\d+(?:\.\d)?) \/ (\d+) h/); return m ? m[1] + '/' + m[2] + ' h' : ''; }); await tab('home'); }
      // the hours budget grows with each level (8, 12, 20, 25 h), but a saved plan keeps its old hours: re-plan like a person would
      const bud = (hrs.match(/\/(\d+)/) || [])[1];
      if (bud && bud !== lastBudget) { if (lastBudget && !casual) { plan = ''; maxedAt = ''; } lastBudget = bud; }
      // heap: after a year of play in one page (the page reloads at each birthday), then right after that reload
      const heap = await heapMB(), save = await saveKB(), nodes = await domNodes();
      const bd = { age: age, stage: stage, ovr: +ovr || null, record: rec, training: hrs, energy: energy, injuries: injuries, heapMB: heap, heapAfterReloadMB: null, domNodes: nodes, saveKB: save, secs: Math.round((Date.now() - t0) / 1000) };
      birthdays.push(bd);
      log('Age ' + age + ' · ' + stage + ' · OVR ' + ovr + ' · career record ' + rec + (hrs ? ' · training ' + hrs : '') + (heap !== null ? ' · heap ' + heap + ' MB, ' + nodes + ' nodes' : '') + ' · save ' + save + ' KB · ' + Math.round((Date.now() - t0) / 1000) + 's');
      await shot('age-' + age);
      if (lastAge !== null && !NO_RELOAD) {   // birthday: reload the page and make sure the save comes back
        await open();
        const a2 = await ageNow();
        if (a2 !== age) problem('save lost on reload: age ' + age + ' came back as ' + a2);
        bd.heapAfterReloadMB = await heapMB();
      }
      lastAge = age;
      if (UNTIL_AGE && age >= UNTIL_AGE) { log('Reached age ' + age + ', stopping (--until-age).'); break; }
    }
    if (stage && stage !== lastStage) { lastStage = stage; }

    // decisions
    if (await vis('[data-act=partner]')) {
      const opts = await page.$$eval('[data-act=partner]', (bs) => bs.map((b) => { let p = b; for (let i = 0; i < 4 && p.parentElement && !/OVR/.test(p.innerText); i++) p = p.parentElement; const t = p.innerText; return { i: +b.dataset.i, off: b.disabled, rising: /Rising/.test(t), ovr: +((t.match(/(\d+)\s*OVR/) || [])[1] || 0) - (/Peaked/.test(t) ? 3 : 0), name: t.trim().split('\n')[0] }; }).filter((o) => !o.off));   // asking (college, pros): a player who said no can't be asked again
      opts.sort((a, b) => b.ovr - a.ovr);
      if (casual) opts.sort((a, b) => a.i - b.i);   // casual: the first card
      if (STRATEGY === 'athletic') { const r = opts.filter((o) => o.rising); if (r.length) opts.unshift(r[0]); }
      log('  partner: ' + opts[0].name);
      await click('[data-act=partner][data-i="' + opts[0].i + '"]'); continue;
    }
    if (await vis('[data-act=choice]')) {   // story choices: the popup's buttons sit over a copy on Home
      const sel = (await vis('#cmStory [data-act=choice]')) ? '#cmStory [data-act=choice]' : '[data-act=choice]';
      const L = page.locator(sel).filter({ visible: true }), n = await L.count();
      await clearSheets(); await press(L.nth(Math.floor(myRnd() * n)), { timeout: 5000 }); await page.waitForTimeout(150); continue;
    }
    if (await vis('[data-act=recruit]')) {
      const first = await page.$eval('[data-act=recruit]', (b) => { let p = b; for (let i = 0; i < 3 && p.parentElement; i++) p = p.parentElement; return p.innerText.replace(/\s+/g, ' ').slice(0, 80); });
      log('  recruiting: takes the first offer: ' + first);
      await click('[data-act=recruit]'); continue;
    }
    if (await vis('[data-act=specpick]') || await vis('[data-act=speclater]')) {
      const ok = await page.$$eval('[data-act=specpick]', (bs) => bs.filter((b) => b.offsetParent && !b.disabled).map((b) => b.dataset.k));
      if (ok.length) { const k = ok[Math.floor(myRnd() * ok.length)]; log('  specialization: ' + k); await click('[data-act=specpick][data-k="' + k + '"]'); }
      else await click('[data-act=speclater]');
      continue;
    }
    // the Retire button lives on the Career screen (pros from 28); at 40 the game asks on Home
    if (age >= RETIRE_AGE && !(await vis('[data-act=retire]')) && (await vis('#cmRoot [data-act=tab][data-v=career]'))) {
      await tab('career'); if (!(await vis('[data-act=retire]'))) await tab('home');
    }
    if (await vis('[data-act=retire]') && age >= RETIRE_AGE) {
      log('Retiring at ' + age + '.'); await click('[data-act=retire]'); await page.waitForTimeout(600);
      await click('[data-act=splashok]'); break;
    }

    // event weeks
    if (await click('[data-act=enter]')) continue;
    if (await vis('[data-act=watch]')) {
      if (WATCH === 'first' && !watchedFirst) { watchedFirst = true; await watchMatch('first match', 8000); continue; }
      if (WATCH === 'key' && !stagesWatched.has(stage)) { stagesWatched.add(stage); await watchMatch('first match at ' + stage, 90000); continue; }
      if (await click('[data-act=simall]')) continue;
      await click('[data-act=sim]'); continue;
    }
    if (await click('[data-act=next]')) continue;

    // training: the strategy's preset; most strategies ease off to Taper when tired
    if (STRATEGY === 'grinder') {
      if (maxedAt !== lastBudget && await tab('train')) {   // drag every slider to its max, like a player going all in
        await click('[data-act=sub][data-v=hours]');
        // Lily's hours are half-hour block rows (since the day-by-day week plan, #142): press each row's + until it stops
        const n = await page.evaluate(() => { const rows = [].filter.call(document.querySelectorAll('#cmRoot .hb[data-hbk]'), (e) => e.offsetParent); rows.forEach((r) => { for (let i = 0; i < 80; i++) { const p = r.querySelector('[data-hb="1"]'); if (!p || p.getAttribute('aria-disabled') === 'true') break; p.click(); } }); return rows.length; });
        log('  grinder: maxed ' + n + ' sliders'); maxedAt = lastBudget; plan = 'max'; await tab('home');
      }
    } else {
      const want = casual ? (plan || PRESET) : energy < 40 ? 'taper' : energy > 70 || !plan ? PRESET : plan;
      if (want !== plan && await tab('train')) {
        await click('[data-act=sub][data-v=hours]');
        // the preset buttons gave way to saved workouts (Dec 15): the bot types in the old preset's hours row by row, as a player would by hand
        if (await setHours(want)) plan = want;
        await tab('home');
      }
    }
    // new abilities: Train > Abilities gets a dot when one is ready. Its Learn buttons sit inside folded
    // categories, so open the category first. Checked on "Ability ready" or every few Continues.
    const ready = await page.evaluate(() => /Ability ready/.test((document.querySelector('#cmRoot') || {}).innerText || ''));
    if (!casual && (ready || conts % 6 === 0) && conts !== abCheckedAt && await tab('train')) {
      abCheckedAt = conts; let did = false;
      if (await vis('[data-act=sub][data-v=abil] .sdot')) {
        await click('[data-act=sub][data-v=abil]');
        const fold = page.locator('details.abcat:not([open])').filter({ has: page.locator('.abgo') });
        if (await fold.count()) { await press(fold.first().locator('summary')); await page.waitForTimeout(150); }
        const go = page.locator('.abgo[data-act=abl]').filter({ visible: true });
        if (await go.count()) { const k = await go.first().getAttribute('data-k'); await press(go.first()); did = true; learned.push(k); log('  ability: ' + k); }
      }
      await tab('home'); if (did) continue;
    }

    // otherwise: Continue
    const sig = h + '|' + (await page.evaluate(() => ((document.querySelector('#cmRoot') || {}).innerText || '').length));
    if (sig === lastSig) { if (++stuck > 15) { await shot('stuck'); const bs = await page.evaluate(() => [].map.call(document.querySelectorAll('#cmRoot button'), (b) => b.offsetParent ? (b.dataset.act || '?') + ':' + b.innerText.trim().slice(0, 24) : null).filter(Boolean).join(' ; ')); problem('stuck at age ' + age + '. Buttons on screen: ' + bs); break; } } else stuck = 0;
    lastSig = sig;
    if (await click('[data-act=cont]')) { conts++; continue; }
    if (await tab('home')) continue;
    if (/retire/i.test(await page.evaluate(() => document.querySelector('#cmRoot').innerText))) break;
    await shot('no-continue'); problem('no Continue button and nothing to do at age ' + age); break;
  }

  // final report from the Career screen
  await clearSheets(); await click('[data-act=splashok]');
  if (await tab('career')) await page.waitForTimeout(300);
  await shot('final');
  const save = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('eli-career')); } catch (e) { return null; } });
  const c = save && save.cm;
  if (!c) problem('no career in the save at the end');
  else {
    log('\nResult: age ' + c.age + (c.retired ? ', retired' : ', still playing') + ' · record ' + c.rec.w + '-' + c.rec.l + ' · titles ' + (c.titles || []).length + ' · abilities ' + Object.keys(c.ab || {}).filter((k) => c.ab[k] > 0).length + ' · injuries ' + injuries + ' · ' + Math.round((Date.now() - t0) / 1000) + 's');
    if (!UNTIL_AGE && !c.retired) problem('the career did not reach retirement');
  }
  if (JSON_OUT) {
    fs.mkdirSync(path.dirname(path.resolve(JSON_OUT)), { recursive: true });
    fs.writeFileSync(JSON_OUT, JSON.stringify({ strategy: STRATEGY, layout: LAYOUT, seed: SEED, retireAge: RETIRE_AGE, untilAge: UNTIL_AGE,
      result: c ? { age: c.age, retired: !!c.retired, wins: c.rec.w, losses: c.rec.l, titles: (c.titles || []).length, abilities: Object.keys(c.ab || {}).filter((k) => c.ab[k] > 0).length, specs: c.spec || {} } : null,
      injuries: injuries, birthdays: birthdays, problems: problems, secs: Math.round((Date.now() - t0) / 1000) }, null, 2));
  }
  await browser.close();
  log(problems.length ? '\n' + problems.length + ' problem(s):\n- ' + problems.join('\n- ') : '\nPlayed through cleanly.');
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
