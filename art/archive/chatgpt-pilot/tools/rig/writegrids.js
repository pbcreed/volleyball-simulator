// node writegrids.js module.js out.png cols : writes a 1x sheet of grids
const { chromium } = require('playwright'); const fs = require('fs'); const { HEX } = require('./kit');
const F = require(require('path').resolve(process.argv[2])), cols = +process.argv[4] || 4;
(async () => { const b = await chromium.launch(), p = await b.newPage();
  const u = await p.evaluate(([F, HEX, cols]) => { const c = document.createElement('canvas'); c.width = cols * 48; c.height = Math.ceil(F.length / cols) * 48; const g = c.getContext('2d');
    F.forEach((f, k) => f.forEach((r, y) => r.forEach((ch, x) => { if (ch === '.') return; g.fillStyle = HEX[ch]; g.fillRect((k % cols) * 48 + x, Math.floor(k / cols) * 48 + y, 1, 1); }))); return c.toDataURL(); }, [F, HEX, cols]);
  fs.writeFileSync(process.argv[3], Buffer.from(u.split(',')[1], 'base64')); await b.close(); })();
