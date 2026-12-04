// Moves hairstyles, headwear and faces between the game's letter grids and PNG files you can edit in any pixel-art program.
//   node tools/sprite-png.js list hair
//   node tools/sprite-png.js export hair bun bun.png          32x32 PNG in the palette colors, with a faint guide head
//   node tools/sprite-png.js import hair bun bun.png          prints the code line to paste into S16HAIR in game/index.html
//   node tools/sprite-png.js import hat visor visor.png --preview check.png   also saves before / after pictures
// Parts: hair (S16HAIR), hat (S16HAT), head (S16HEAD faces: fwd, up, shut, joy). The palette is in docs/sprites.md.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
// the gallery canvas, pixel for pixel (a screenshot would cut off anything below the window)
const save = async (pg, file) => require('fs').writeFileSync(file, Buffer.from((await pg.$eval('#sgCv', c => c.toDataURL('image/png'))).split(',')[1], 'base64'));
const args = process.argv.slice(2), prev = args.indexOf('--preview'), preview = prev >= 0 ? args.splice(prev, 2)[1] : null;
const [cmd, kind, name, file] = args;
const usage = () => { console.error('Usage: node tools/sprite-png.js list|export|import hair|hat|head [name] [file.png] [--preview out.png]'); process.exit(1); };
if (!['list', 'export', 'import'].includes(cmd) || !['hair', 'hat', 'head'].includes(kind)) usage();
if (cmd !== 'list' && (!name || !file)) usage();
const game = 'file://' + path.resolve(__dirname, '..', 'game', 'index.html');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await pg.goto(game + '#sprites/png/6'); await pg.waitForFunction(() => window.spriteTools);
  const names = await pg.evaluate(k => window.spriteTools.names(k), kind);
  if (cmd === 'list') console.log(names.join('\n'));
  else if (!names.includes(name)) { console.error('No ' + kind + ' named "' + name + '". Try: ' + names.join(', ')); process.exitCode = 1; }
  else if (cmd === 'export') {
    const url = await pg.evaluate(([k, n]) => window.spriteTools.exportPng(k, n), [kind, name]);
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); console.log('saved', file);
  } else {
    const url = 'data:image/png;base64,' + fs.readFileSync(file).toString('base64');
    const r = await pg.evaluate(([k, n, u]) => window.spriteTools.importPng(k, n, u), [kind, name, url]);
    if (r.err) { console.error(r.err); process.exitCode = 1; }
    else {
      r.warn.forEach(w => console.error('Note: ' + w));
      console.log(r.code);
      if (preview) { await pg.waitForTimeout(100); await save(pg, preview); console.error('saved', preview, '(top row: now, bottom row: with your PNG)'); }
    }
  }
  await b.close();
})();
