// The partner as a person on screen (docs/rivals.md, Stage 2), on computer and phone. The rules are checked in tests/partners.js.
//  1. A scene comes in place of a weekly story question: her line for her personality type, two answers with their effects shown.
//  2. Lily's answer builds Trust by what the button said, and the scene is not asked again.
//  3. Her own story: one a season, in place of a question; the answer is kept and its ending arrives in the inbox weeks later, once.
//  4. A week with a scene or her story asks exactly one question, and a week whose dice say "no question" asks none.
//  5. Team shows her scenes so far and this season's story; opening it changes nothing; a reload keeps all of it.
//  6. Round 2, Stage 5: Team shows three named steps under each part of chemistry, lit as the pair stands; a step reached is one
//     line in the inbox, once; Lily's personality is chosen once on Team (eight to choose from, then her badge and the match-up
//     with her partner) and kept after a reload; a button says the Trust it really gives for this pair.
//  7. A new career: the start screen offers the eight personalities, the draft cards show each player's type and match-up,
//     and the partnership starts where the match-up puts it, with the type her card showed.
// Run: node tests/partner-story.js   (about 10 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8827, GAME = path.join(__dirname, '..', 'game', 'index.html');
const SAVE = fs.readFileSync(path.join(__dirname, 'fixtures', 'v142-lily-rival-memory.json'), 'utf8');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

async function run(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage(), errs = [], L = lay.name + ': ';
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.evaluate((s) => { localStorage.setItem('eli-career', s); localStorage.setItem('volley-guide', '1'); localStorage.setItem('eli-cm-tab', 'home'); }, SAVE);
  const ev = (x) => page.evaluate((s) => window.RT.ev(s), x);
  const open = async (tab) => {
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.RT, null, { timeout: 15000 });
    await ev("mmClose(); setTab('cm'); cmTab = '" + tab + "'; renderCM()");
    for (let i = 0; i < 3; i++) await page.evaluate(() => { const x = document.getElementById('askSkip'); if (x && x.offsetParent) x.click(); });
    await ev("cmTab = '" + tab + "'; renderCM()");
  };
  await open('home');
  const tap = (l) => lay.phone ? l.tap() : l.click();
  const qcard = async () => { await page.locator('[data-act="choice"]:visible').first().waitFor({ timeout: 5000 }); return (await page.locator('#cmStory [data-act="choice"]:visible').count()) ? page.locator('#cmStory .stIn').first() : page.locator('.choicep:visible').first(); };
  // the weekly story question with the dice saying yes (0.01) or no (0.99); nothing else is touched
  const GATE = (v) => `(function () { var c = C.cm, r0 = rnd; CM = c; rnd = function () { return ${v}; }; try { cmChoiceMaybe(); } finally { rnd = r0; } renderCM(); return JSON.stringify(c.pending || null); })()`;

  // 1. a scene in place of a question
  const st0 = JSON.parse(await ev(`(function () { var c = C.cm, r = c.partner; c.pending = null; c.ev = null; c.inj = 0; r.lv = null; delete r.sc; delete r.sat; delete r.own; delete c.ownK; delete c.ownY; delete c.scn; r.tc = null;
    r.cp = { com: 40, tru: 40, rhy: 40 }; r.chem = 40; r.h.y0 = c.year - 1; return JSON.stringify({ k: cmPtPsK(c), nm: ptFirst(c), tru: ptCp(c).tru }); })()`));
  check(JSON.parse(await ev(GATE(0.99))) === null, L + 'a week whose dice say no question asks none, scene due or not');
  const P1 = JSON.parse(await ev(GATE(0.01)));
  const want = JSON.parse(await ev(`JSON.stringify(PT_SCENE['${st0.k}'][0])`));
  check(P1 && P1.type === 'choice' && P1.id === 931 && P1.q.t === want, L + 'at chemistry 40 her first scene takes the place of the question, in her type\'s words (' + st0.k + ')');
  const card = await qcard();
  const full = card.locator('.stTxt'), txt = ((await full.count()) ? await full.first().getAttribute('data-full') : '') + ' ' + await card.textContent(), btns = card.locator('[data-act="choice"]');
  check(txt.indexOf(want) >= 0 && await btns.count() === 2 && /\+4 Trust/.test(txt) && /\+2 Trust/.test(txt), L + 'the scene shows her line and two answers with what each does');
  const bb = await card.boundingBox(); check(bb && bb.x >= 0 && bb.x + bb.width <= lay.ctx.viewport.width + 1, L + 'it fits the screen');
  // 2. the answer
  await tap(btns.first());
  const a1 = JSON.parse(await ev('JSON.stringify({ tru: ptCp(C.cm).tru, sc: C.cm.partner.sc, pend: !!C.cm.pending })'));
  check(Math.abs(a1.tru - (st0.tru + 4)) < 1e-6 && a1.sc === 1 && !a1.pend, L + 'her answer builds Trust by what the button said (' + st0.tru + ' to ' + a1.tru + ')');
  for (let i = 0; i < 3; i++) { const ok = page.locator('[data-act="storyok"]:visible').first(); if (await ok.count()) await tap(ok); }
  // 3. her own story, once a season, with an ending
  const P2 = JSON.parse(await ev(GATE(0.01)));
  check(P2 && P2.type === 'choice' && P2.id < 930, L + 'right after a scene the next question is an ordinary one or her request (her story waits 4 weeks)');
  await ev('C.cm.pending = null; C.cm.week += 4; renderCM()');
  const P3 = JSON.parse(await ev(GATE(0.01)));
  const kind = JSON.parse(await ev('JSON.stringify(C.cm.partner.own)'));
  check(P3 && P3.id >= 940 && P3.id <= 943 && kind && kind.y != null && kind.a == null && P3.q.t === JSON.parse(await ev(`JSON.stringify(PT_OWN_T['${kind.k}'].t)`)), L + 'then her own story takes a question\'s place (' + kind.k + ')');
  const card2 = await qcard();
  const news0 = JSON.parse(await ev('JSON.stringify(C.cm.news.length ? C.cm.news[0].id : 0)'));
  await tap(card2.locator('[data-act="choice"]').nth(1));
  for (let i = 0; i < 3; i++) { const ok = page.locator('[data-act="storyok"]:visible').first(); if (await ok.count()) await tap(ok); }
  const own1 = JSON.parse(await ev('JSON.stringify(C.cm.partner.own)'));
  check(own1.a === 1 && !own1.done, L + 'Lily\'s answer is kept with her story');
  const P4 = JSON.parse(await ev('C.cm.week += 5; 0') || 'null') || JSON.parse(await ev(GATE(0.01)));
  check(P4 && P4.id < 930, L + 'one story of her own a season: the next question is not another');
  await ev('C.cm.pending = null; save()');
  // 5. Team and a reload
  await open('team');
  const snap = await ev('JSON.stringify(C.cm)');
  const line = page.locator('.ptstory').first(), lt = await line.textContent();
  check(await line.locator('.ptdots i.on').count() === 1 && await line.locator('.ptdots i').count() === 3 && /Her season: /.test(lt), L + 'Team shows one scene of three and this season\'s story, kept after a reload (' + lt.trim() + ')');
  check(await ev('JSON.stringify(C.cm)') === snap, L + 'opening Team changes nothing in the save');
  // the ending, told once, as a line in the inbox and no question
  const end = JSON.parse(await ev(`(function () { var c = C.cm; CM = c; var o = ptOwnEnds(c); if (o) cmNews(cmOwnEndT(c, o)); var again = ptOwnEnds(c); return JSON.stringify({ t: c.news[0].t, done: c.partner.own.done, again: again, pend: c.pending || null, nm: ptFirst(c) }); })()`));
  check(end.done === 1 && end.again === null && end.pend === null && end.t.indexOf(end.nm) === 0, L + 'weeks later her story ends with a line in the inbox, once, and no question ("' + end.t + '")');
  // 6. named steps and Lily's personality on Team
  await ev('C.cm.pending = null; delete C.cm.pty; C.cm.partner.cp = { com: 59.5, tru: 95, rhy: 10 }; C.cm.partner.chem = 54.83; C.cm.partner.sn = { com: 1, tru: 3, rhy: 0 }; C.cm.partner.tc = null; save()');
  await open('team');
  const snap6 = await ev('JSON.stringify(C.cm)');
  const steps = page.locator('.cparts .step'), lit = await page.locator('.cparts .step.on').allTextContents();
  const names = JSON.parse(await ev('JSON.stringify(PT_STEP.n)'));
  check(await steps.count() === 9 && lit.join('|') === [names.com[0]].concat(names.tru).join('|'), L + 'Team shows three named steps under each part, lit as the pair stands (' + lit.join(', ') + ')');
  const tip = await steps.nth(1).getAttribute('data-tip') || await steps.nth(1).getAttribute('aria-label') || await steps.nth(1).evaluate((e) => e.outerHTML);
  check(/Not reached yet/.test(tip) && /Communication 60|Pass \+/.test(tip), L + 'a step says whether it is reached and what it is worth');
  const choose = page.locator('[data-act="pty"]:visible');
  check(await choose.count() === 8 && await ev('JSON.stringify(C.cm)') === snap6, L + 'until Lily has a personality Team offers the eight, and showing them changes nothing');
  const pk = await ev('ptPsK(C.cm)'), pick = JSON.parse(await ev(`JSON.stringify(PS_TYPES.map(function (T) { return T.k; }).filter(function (k) { return psFit(k, '${pk}') === 1; })[0])`));
  const btn = page.locator('[data-act="pty"][data-v="' + pick + '"]:visible').first(); await btn.scrollIntoViewIfNeeded(); await tap(btn);
  const a6 = JSON.parse(await ev('JSON.stringify({ pty: C.cm.pty, fit: ptFit(C.cm), news: C.cm.news[0].t, left: document.querySelectorAll(\'[data-act="pty"]\').length, line: (document.querySelector(".lilyps") || {}).textContent || "", saved: JSON.parse(localStorage.getItem("eli-career")).cm.pty })'));
  check(a6.pty === pick && a6.saved === pick && a6.fit === 1 && a6.left === 0 && /^Lily is a /.test(a6.news) && /They click/.test(a6.line), L + 'choosing one sets it for good: her badge, the match-up with her partner and a line in the inbox (' + a6.line.trim() + ')');
  await open('team');
  check(await ev('C.cm.pty') === pick && await page.locator('[data-act="pty"]').count() === 0 && /They click/.test(await page.locator('.lilyps').first().textContent()), L + 'kept after a reload, and it cannot be chosen again');
  const fxT = JSON.parse(await ev('(function () { CM = C.cm; return JSON.stringify([cmFxList({ ch: 4 }), cmFxList({ ch: -2 }), PS_FIT["1"].up, PS_FIT["1"].dn]); })()'));
  check(fxT[0][0] === '+' + Math.round(4 * fxT[2] * 10) / 10 + ' Trust' && fxT[1][0] === Math.round(-2 * fxT[3] * 10) / 10 + ' Trust', L + 'a button says the Trust it really gives this pair (' + fxT[0][0] + ', ' + fxT[1][0] + ')');
  const n6 = JSON.parse(await ev('(function () { var c = C.cm; CM = c; var n0 = c.nid || 0; ptChemP(c, "com", 1); cmStepNews(c); var t = c.news[0].t, n1 = c.nid; ptChemP(c, "com", 1); cmStepNews(c); return JSON.stringify({ t: t, add: n1 - n0, again: c.nid - n1, sn: c.partner.sn, com: ptCp(c).com }); })()'));
  check(n6.add === 1 && n6.again === 0 && n6.sn.com === 2 && n6.t.indexOf('Communication step 2, "' + names.com[1] + '"') > 0, L + 'a step reached is one line in the inbox, once ("' + n6.t + '")');
  // 7. a new career from the start screen
  await ev('C.cm = null; CM = null; save(); mmClose(); setTab("cm"); cmTab = "home"; renderCM()');
  const chips = page.locator('[data-act="past"][data-k="pty"]:visible');
  check(await chips.count() === 8 && await page.locator('[data-act="past"][data-k="pty"][aria-pressed="true"]').count() === 0, L + 'the start screen offers the eight personalities, none chosen for her');
  const ic = page.locator('[data-act="past"][data-k="pty"][data-v="ic"]:visible').first(); await ic.scrollIntoViewIfNeeded(); await tap(ic);
  check(await page.locator('[data-act="past"][data-k="pty"][data-v="ic"][aria-pressed="true"]').count() >= 1, L + 'a tap chooses one');
  const go = page.locator('[data-act="new"]:visible').first(); await go.scrollIntoViewIfNeeded(); await tap(go);
  for (let i = 0; i < 6; i++) { const sp = page.locator('#cmOverlay [data-act="splashok"]:visible').first(); if (!(await sp.count())) break; await tap(sp); await page.waitForTimeout(120); }   // her 12th birthday
  await page.locator('.dcard:visible').first().waitFor({ timeout: 8000 });
  const cards = JSON.parse(await ev('(function () { var c = C.cm; return JSON.stringify({ pty: c.pty, o: c.pending.opts.map(function (o) { var k = ptPsOf(c, o); return { k: k, n: psType(k).n, fit: ptFitK(c, k) }; }), txt: [].map.call(document.querySelectorAll(".dcard"), function (e) { return e.textContent; }) }); })()'));
  const word = { '1': 'They click', '0': 'Neutral match-up', '-1': 'They clash' };
  check(cards.pty === 'ic' && cards.o.length === 3 && cards.o.every((o, i) => cards.txt[i].indexOf(o.n + '. ' + word[o.fit]) >= 0), L + 'the career starts with her personality, and each draft card shows the player\'s type and the match-up (' + cards.o.map((o) => o.n + ' ' + o.fit).join(', ') + ')');
  const pb = page.locator('.dcard [data-act="partner"]:visible').first(); await pb.scrollIntoViewIfNeeded(); await tap(pb);
  const st7 = JSON.parse(await ev('(function () { var c = C.cm, p = wdById(c.world, c.partner.wid); return JSON.stringify({ cp: c.partner.cp, want: PS_FIT[ptFit(c)].cp, pk: p.pk, k: ptPsK(c), mood: c.partner.trait === undefined }); })()'));
  check(JSON.stringify(st7.cp) === JSON.stringify(st7.want) && (st7.pk === undefined || st7.pk === cards.o[0].k) && st7.k === cards.o[0].k && st7.mood, L + 'the partnership starts where the match-up puts it, she keeps the type her card showed, and no mood is saved');
  check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}
(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    await run(browser, { name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } });
    await run(browser, { name: 'phone', phone: true, ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\npartner-story: ok');
})();
