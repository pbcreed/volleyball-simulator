// Wardrobe for the match players (Eli, 2026-12-09): the Wardrobe dresses Lily and her partner as they play (hair, top, bottom,
// colors), the picks land in the look fields old saves already have and survive a reload, the pro top and pro bottom are
// locked and never shown under 18, every look stacks from the sheet's layers, and Characters on classic brings the classic
// Wardrobe back. Computer and phone.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./lib-career');
const PORT = 8797, GAME = path.join(__dirname, '..', 'game', 'index.html');
const fails = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) fails.push(msg); };

async function run(browser, lay) {
  const ctx = await browser.newContext(lay.ctx);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript(() => { try { localStorage.setItem('volley-guide', '1'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'load' });
  await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  const ev = (x) => page.evaluate((s) => window.RT.ev(s), x), L = lay.name + ': ';
  const tabs = () => page.evaluate(() => [...document.querySelectorAll('#wardrobe .wtab')].map((t) => t.textContent).join(','));
  const chip = (k, v) => page.evaluate(([k, v]) => { const b = document.querySelector('#wardrobe [data-wk="' + k + '"][data-wv="' + v + '"]'); return b ? (b.classList.contains('lock') ? 'lock' : b.classList.contains('on') ? 'on' : 'open') : 'none'; }, [k, v]);
  const press = async (sel) => { await page.evaluate((s) => document.querySelector(s).click(), sel); await page.waitForTimeout(60); };
  const pick = (k, v) => press('#wardrobe [data-wk="' + k + '"][data-wv="' + v + '"]');

  // a new career: Lily is 12
  await ev("cmStart('setter')"); await page.waitForTimeout(300);
  await page.waitForFunction(() => window.RT.ev('mqSheet(mqLook(CM.look, tok("--leg"))) ? 1 : 0'), null, { timeout: 10000 });
  await ev("openWardrobe('clover')");
  check(await tabs() === 'Hair,Skin,Top,Bottom,Gear', L + 'the Wardrobe shows the match player\'s five tabs (' + await tabs() + ')');
  check(await chip('hair', 'ponytail') === 'on' && await chip('hair', 'short') === 'open' && await chip('hair', 'long') === 'open', L + 'her ponytail lit, short and long open');
  check(await page.evaluate(() => document.querySelectorAll('#wardrobe [data-wk="hair"]').length) === 10, L + 'ten hair shapes (Eli, Dec 17)');
  await pick('hair', 'afro');
  check(await ev('mqLook(CM.look, tok("--leg")).hair') === 'afro' && await chip('hair', 'afro') === 'on', L + 'picking the afro sets what she plays in');
  check(await ev('["bun", "high ponytail", "braids", "bob", "curly", "afro", "locs", "top knot", "pigtails"].map(function (h) { return mqLook(Object.assign({}, CM.look, { hair: h }), tok("--leg")).hair; }).join()') === 'bun,high,braid,bob,curly,afro,locs,bun,braid', L + 'each saved hair draws as its own shape');
  await pick('hair', 'long');
  check(await ev('CM.look.hair') === 'long' && await ev('mqLook(CM.look, tok("--leg")).hair') === 'long', L + 'picking long hair sets her look and what she plays in');
  await press('#wardrobe [data-wtab="top"]');
  check(await chip('top', 'sports bra') === 'lock', L + 'under 18 the pro top is locked');
  await pick('top', 'sports bra');
  check(await ev('CM.look.top') === 'tank', L + 'a locked pro top can\'t be picked');
  check(await chip('top', 'crop top') === 'open', L + 'under 18 the crop top is open');
  check(await chip('top', 'long sleeve') === 'open', L + 'under 18 the sun shirt is open');
  check(!(await page.$('#wardrobe [data-wk="topc"]')), L + 'no separate top color: the top is the team color');
  await ev("CM.look.topc = 'white'; 1"); await pick('team', 'teal');
  check(await ev('CM.look.topc') === 'team' && await ev('mqLook(CM.look, tok("--leg")).c.slice(8, 11).join()') === await ev('MQ_CLOTH.teal.join()'), L + 'picking a team color puts an older top color back to the team color she plays in');
  await press('#wardrobe [data-wtab="bottom"]');
  check(await chip('slen', 'brief') === 'lock', L + 'under 18 the pro bottom is locked');
  await pick('shorts', 'red');
  check(await ev('mqLook(CM.look, tok("--leg")).c.slice(12, 14).join()') === await ev('MQ_CLOTH.red.slice(1).join()'), L + 'the bottom color she picks is the one she plays in');
  check(await ev('(function () { var l = Object.assign({}, CM.look, { top: "sports bra", slen: "brief" }), s = mqLook(l, tok("--leg")); return s.top + "/" + s.bottom; })()') === 'tank/short', L + 'under 18 a pro top or bottom in a look is still drawn as tank and shorts');
  check(await ev('(function () { var l = Object.assign({}, BASE_LOOK, { hair: "bob", top: "crop top", slen: "short" }), s = mqLook(l, tok("--opp")); return s.hair + "/" + s.top + "/" + s.bottom; })()') === 'bob/crop/short', L + 'a young opponent\'s saved look keeps its crop top but not the pro bottom');
  check(await chip('slen', 'leggings') === 'open' && await chip('slen', 'compression') === 'open', L + 'under 18 leggings and bike shorts are open');
  check(await ev('(function () { var a = mqLook(Object.assign({}, CM.look, { top: "crop top", slen: "leggings" }), tok("--leg")), b = mqLook(Object.assign({}, CM.look, { slen: "compression" }), tok("--leg")); return a.top + "/" + a.bottom + "/" + b.bottom; })()') === 'crop/legging/bike', L + 'under 18 she plays in the crop top, leggings and bike shorts');
  check(await ev('(function () { var s = mqLook(Object.assign({}, CM.look, { top: "long sleeve" }), tok("--leg")), c = mqSheet(s), t = mqSheet(mqLook(Object.assign({}, CM.look, { top: "tank" }), tok("--leg"))), a = c.getContext("2d").getImageData(0, 0, 384, 384).data, b = t.getContext("2d").getImageData(0, 0, 384, 384).data, n = 0, i; for (i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return s.top + "/" + (n > 200); })()') === 'sleeve/true', L + 'the sun shirt covers her arms');
  // gear (Eli, Dec 17, 4B): the visor and sunglasses she picks are drawn on her
  await press('#wardrobe [data-wtab="gear"]');
  check(await chip('head', 'visor') === 'on' && await chip('glasses', 'none') === 'on', L + 'gear: her visor lit, no sunglasses');
  await pick('glasses', 'sunglasses');
  check(await ev('mqLook(CM.look, tok("--leg")).gear') === 'visor shades', L + 'picking sunglasses: she plays in the visor and sunglasses');
  check(await ev('(function () { var s = mqLook(CM.look, tok("--leg")), c = mqSheet(s), t = mqSheet(mqLook(Object.assign({}, CM.look, { head: "none", glasses: "none" }), tok("--leg"))), a = c.getContext("2d").getImageData(0, 0, 48, 48).data, b = t.getContext("2d").getImageData(0, 0, 48, 48).data, n = 0, i; for (i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 3] !== b[i + 3]) n++; return n > 20; })()') === true, L + 'the visor and sunglasses show on her standing frame');
  await pick('head', 'none');
  check(await ev('mqLook(CM.look, tok("--leg")).gear') === ' shades', L + 'taking the visor off leaves the sunglasses');
  await press('#wardrobe [data-wdx].btn');

  // the same career at 20: the pro kit is a free choice
  await ev("C.cm.age = 20; 1"); await ev("openWardrobe('clover')");
  await press('#wardrobe [data-wtab="top"]');
  check(await chip('top', 'sports bra') === 'open', L + 'from 18 the pro top can be picked');
  await pick('top', 'sports bra'); await press('#wardrobe [data-wtab="bottom"]'); await pick('slen', 'brief');
  check(await chip('slen', 'brief') === 'on' && await ev('(function () { var s = mqLook(CM.look, tok("--leg")); return s.hair + "/" + s.top + "/" + s.bottom; })()') === 'long/pro/pro', L + 'she plays in long hair, the pro top and the pro bottom');
  check(await ev('(function () { var l = Object.assign({}, BASE_LOOK, { hair: "bun", top: "crop top", slen: "compression" }), s = mqLook(l, tok("--opp")); return s.hair + "/" + s.top + "/" + s.bottom; })()') === 'bun/crop/bike', L + 'an adult opponent\'s saved look maps onto the pieces');
  // every look stacks from the layers into a full sheet
  check(await ev('(function () { var n = 0; ["ponytail", "short", "long"].forEach(function (h) { ["tank", "crop top", "long sleeve", "sports bra"].forEach(function (t) { ["regular", "compression", "leggings", "brief"].forEach(function (b) { var c = mqSheet(mqLook(Object.assign({}, BASE_LOOK, { hair: h, top: t, slen: b }), "#e43b44")); if (c && c.width === 384 && c.getContext("2d").getImageData(24, 20, 1, 1).data[3]) n++; }); }); }); return n; })()') === 48, L + 'all 48 looks stack from the sheet\'s layers');
  await press('#wardrobe [data-wdx].btn');
  // the picks are ordinary look fields: they survive the save and a reload
  await ev('save()'); await page.reload(); await page.waitForFunction(() => window.RT, null, { timeout: 15000 }); await page.waitForTimeout(300);
  check(await ev('C.cm.look.hair + "/" + C.cm.look.top + "/" + C.cm.look.slen + "/" + C.cm.look.shorts + "/" + C.cm.look.team') === 'long/sports bra/brief/red/teal', L + 'her picks survive a reload');
  // classic characters: the classic Wardrobe, without the mannequin-only brief
  await ev('CM = C.cm; C.scene = Object.assign({}, C.scene, { chars: "classic" }); 1'); await ev("openWardrobe('clover')");
  check(/^Body,Hair,Face,Top/.test(await tabs()), L + 'with Characters on classic the classic Wardrobe is back');
  await press('#wardrobe [data-wtab="bottom"]');
  check(await chip('slen', 'brief') === 'none' && await chip('slen', 'board shorts') === 'open', L + 'the classic Wardrobe lists the classic bottoms only');
  await press('#wardrobe [data-wdx].btn');
  check(!errs.length, L + 'no page errors ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
}
(async () => {
  const srv = await serve(GAME, PORT), browser = await chromium.launch();
  try {
    await run(browser, { name: 'computer', ctx: { viewport: { width: 1366, height: 860 } } });
    await run(browser, { name: 'phone', ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } });
  } finally { await browser.close(); srv.close(); }
  if (fails.length) { console.log('\n' + fails.length + ' failed'); process.exit(1); }
  console.log('\nwardrobe: ok');
})();
