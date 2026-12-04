const { chromium } = require('playwright'); const fs = require('fs'); const { HEX } = require('./kit'); const B = require('./frames.js').batches;
(async () => { const b = await chromium.launch(), p = await b.newPage();
  for (const n in B) { const u = await p.evaluate(([F, HEX]) => { const c = document.createElement('canvas'); c.width = 192; c.height = 96; const g = c.getContext('2d');
      F.forEach((f, k) => f.forEach((r, y) => r.forEach((ch, x) => { if (ch === '.') return; g.fillStyle = HEX[ch]; g.fillRect((k % 4) * 48 + x, Math.floor(k / 4) * 48 + y, 1, 1); }))); return c.toDataURL(); }, [B[n], HEX]);
    fs.writeFileSync(process.argv[2] + '/poses-batch' + n + '-claude.png', Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); })();
