// Saves sprite-gallery pictures (the game's #sprites screen) as PNG files, so a change to the characters can be checked by eye.
//   node tools/sprite-sheet.js                  every section into sprite-sheets/
//   node tools/sprite-sheet.js all my-folder    every section into my-folder/
//   node tools/sprite-sheet.js hair             one section into sprite-sheets/hair.png
//   node tools/sprite-sheet.js poses out.png --zoom 4 --look '{"top":"jersey"}' --classic
// Sections: poses, bodies, png, and every wardrobe option (hair, hc, head, top, pattern, slen, feet, glasses, ...).
const path = require('path');
const { chromium } = require('playwright');
// the gallery canvas, pixel for pixel (a screenshot would cut off anything below the window)
const save = async (pg, file) => require('fs').writeFileSync(file, Buffer.from((await pg.$eval('#sgCv', c => c.toDataURL('image/png'))).split(',')[1], 'base64'));
const args = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) { const k = args[i].slice(2); opt[k] = (args[i + 1] && !args[i + 1].startsWith('--')) ? args[++i] : true; } else pos.push(args[i]); }
const game = 'file://' + path.resolve(__dirname, '..', 'game', 'index.html');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: +(opt.width || 1400), height: 900 } }), errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const zoom = Math.round(+(opt.zoom || 3)) * 2, look = opt.look ? '/' + encodeURIComponent(opt.look) : '';
  await pg.goto(game + '#sprites/poses/' + zoom + look); await pg.waitForSelector('#sgCv');
  const all = await pg.$$eval('#sgSec option', o => o.map(x => x.value));
  const want = !pos[0] || pos[0] === 'all' ? all.filter(s => s !== 'png') : [pos[0]];
  for (const s of want) if (!all.includes(s)) { console.error('Unknown section "' + s + '". Sections: ' + all.join(', ')); process.exit(1); }
  if (opt.classic) await pg.check('#sgCl');
  const out = pos[1] && want.length === 1 ? pos[1] : null, dir = pos[1] && !out ? pos[1] : 'sprite-sheets';
  if (!out) require('fs').mkdirSync(dir, { recursive: true });
  for (const s of want) {
    await pg.selectOption('#sgSec', s); await pg.waitForTimeout(100);
    const file = out || path.join(dir, s + '.png'); await save(pg, file); console.log('saved', file);
  }
  if (errs.length) { console.error('Page errors:\n' + errs.join('\n')); process.exitCode = 1; }
  await b.close();
})();
