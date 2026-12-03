// node rend.js : writes mannequin-1x.png, mannequin-8x.png, layout-guide.png
const { chromium } = require('playwright'); const fs = require('fs');
const M = require(__dirname + '/mannequin.json');
(async () => { const b = await chromium.launch(), p = await b.newPage();
  const out = await p.evaluate((M) => {
    function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function drawM(g, ox, oy, s, alpha) { g.globalAlpha = alpha; M.rows.forEach((r, y) => r.split('').forEach((ch, x) => { if (ch === '.') return; g.fillStyle = M.pal[ch]; g.fillRect(ox + x * s, oy + y * s, s, s); })); g.globalAlpha = 1; }
    const res = {};
    let c = cv(48, 48); drawM(c.getContext('2d'), 0, 0, 1, 1); res.m1 = c.toDataURL();
    // 8x with grid and ground/centre marks
    const S = 8; c = cv(48 * S, 48 * S); let g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    drawM(g, 0, 0, S, 1); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1;
    for (let i = 0; i <= 48; i++) { g.beginPath(); g.moveTo(i * S + .5, 0); g.lineTo(i * S + .5, 48 * S); g.stroke(); g.beginPath(); g.moveTo(0, i * S + .5); g.lineTo(48 * S, i * S + .5); g.stroke(); }
    g.strokeStyle = 'rgba(220,40,40,0.7)'; g.beginPath(); g.moveTo(0, 38 * S + .5); g.lineTo(48 * S, 38 * S + .5); g.stroke();
    res.m8 = c.toDataURL();
    // layout guide: 4x2 cells, each 48x48, at 6x, labels
    const L = ['1 MANNEQUIN (reference only)', '2 BASE BODY', '3 TOP: jersey', '4 TOP: tee', '5 SHORTS: regular', '6 SHORTS: board shorts', '7 HAIR: ponytail', '8 HAIR: short'];
    const Z = 6, CW = 48 * Z; c = cv(CW * 4, CW * 2 + 0); g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    L.forEach((t, i) => { const x = (i % 4) * CW, y = Math.floor(i / 4) * CW; drawM(g, x, y, Z, i ? 0.18 : 1); g.strokeStyle = '#e0457b'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, CW - 2, CW - 2); g.fillStyle = '#e0457b'; g.font = 'bold 15px sans-serif'; g.fillText(t, x + 8, y + 20); });
    res.lay = c.toDataURL(); return res;
  }, M);
  for (const [k, f] of [['m1', 'mannequin-1x.png'], ['m8', 'mannequin-8x.png'], ['lay', 'layout-guide.png']]) fs.writeFileSync(f, Buffer.from(out[k].split(',')[1], 'base64'));
  await b.close(); })();
