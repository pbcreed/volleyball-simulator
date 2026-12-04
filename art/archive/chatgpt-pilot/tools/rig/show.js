// node show.js frames.js out.png : renders frames (array of grids) at 6x with a grid
const { chromium } = require('playwright'); const fs = require('fs'); const { HEX } = require('./kit');
const F = require(require('path').resolve(process.argv[2]));
(async () => { const b = await chromium.launch(), p = await b.newPage();
  const u = await p.evaluate(([F, HEX]) => { const s = 6, per = 8, c = document.createElement('canvas'); c.width = per * 48 * s; c.height = Math.ceil(F.length / per) * 48 * s; const g = c.getContext('2d');
    g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, c.width, c.height);
    F.forEach((f, k) => { const ox = (k % per) * 48 * s, oy = Math.floor(k / per) * 48 * s; g.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 48; i += 4) { g.fillRect(ox + i * s, oy, 1, 48 * s); g.fillRect(ox, oy + i * s, 48 * s, 1); }
      g.fillStyle = 'rgba(200,0,0,.3)'; g.fillRect(ox, oy + 38 * s, 48 * s, 1);
      f.forEach((r, y) => r.forEach((ch, x) => { if (ch === '.') return; g.fillStyle = HEX[ch]; g.fillRect(ox + x * s, oy + y * s, s, s); })); g.strokeStyle = '#999'; g.strokeRect(ox, oy, 48 * s, 48 * s); g.fillStyle = '#c00'; g.font = 'bold 20px sans-serif'; g.fillText(k + 1, ox + 6, oy + 22); });
    return c.toDataURL(); }, [F, HEX]);
  fs.writeFileSync(process.argv[3], Buffer.from(u.split(',')[1], 'base64')); await b.close(); })();
