// dump a PNG to JSON {W,H,px:[[r,g,b,a]...]} via playwright
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(), p = await b.newPage();
  const r = await p.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { W: im.width, H: im.height, d: Array.from(g.getImageData(0, 0, im.width, im.height).data) }; }, 'data:image/png;base64,' + fs.readFileSync(process.argv[2]).toString('base64'));
  fs.writeFileSync(process.argv[3], JSON.stringify(r)); await b.close(); })();
