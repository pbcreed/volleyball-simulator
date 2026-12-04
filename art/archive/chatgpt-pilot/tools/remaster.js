// Re-masters the 24-frame sheet on 4.png's body: every frame moves 2 px right (the best fit to 4.png),
// and the three idle cells become the mannequin traced from ChatGPT's own sprite (exact 4.png body).
const { chromium } = require('playwright'); const fs = require('fs'); const M = require(__dirname + "/mannequin.json");
(async () => { const b = await chromium.launch(), p = await b.newPage();
  const u = await p.evaluate(async ([src, M]) => { const im = new Image(); im.src = src; await im.decode();
    const c = document.createElement('canvas'); c.width = 192; c.height = 288; const g = c.getContext('2d');
    const pal = { o: '#1b2340', l: '#d4d4dc', m: '#a4a4b0', k: '#74747f', w: '#d4d4dc' };
    const info = [];
    for (let ci = 0; ci < 24; ci++) { const x0 = (ci % 4) * 48, y0 = Math.floor(ci / 4) * 48;
      if (ci % 8 === 0) { M.rows.forEach((r, y) => r.split('').forEach((ch, x) => { if (ch === '.') return; g.fillStyle = ch === 'o' && false ? pal.o : (pal[ch] || pal.m); g.fillRect(x0 + x, y0 + y, 1, 1); })); continue; }
      g.save(); g.beginPath(); g.rect(x0, y0, 48, 48); g.clip(); g.drawImage(im, x0, y0, 48, 48, x0 + 2, y0, 48, 48); g.restore(); }
    return c.toDataURL(); }, ['data:image/png;base64,' + fs.readFileSync('all.png').toString('base64'), M]);
  fs.writeFileSync('remaster.png', Buffer.from(u.split(',')[1], 'base64')); await b.close(); })();
