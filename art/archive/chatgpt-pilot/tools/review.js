const { chromium } = require('playwright'); const fs = require('fs');
const [src, out, labels] = [process.argv[2], process.argv[3], JSON.parse(fs.readFileSync(process.argv[4], 'utf8'))];
(async () => { const b = await chromium.launch(), p = await b.newPage();
  const u = await p.evaluate(async ({ src, labels }) => { const im = new Image(); im.src = src; await im.decode();
    const Z = 6, CW = 48 * Z, LH = 64; const c = document.createElement('canvas'); c.width = CW * 4; c.height = (CW + LH) * 2; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, c.width, c.height);
    labels.forEach((L, i) => { const x = (i % 4) * CW, y = Math.floor(i / 4) * (CW + LH);
      g.strokeStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k <= 48; k += 4) { g.beginPath(); g.moveTo(x, y + k * Z + .5); g.lineTo(x + CW, y + k * Z + .5); g.stroke(); }
      g.fillStyle = 'rgba(220,40,40,.5)'; g.fillRect(x, y + 38 * Z, CW, 1);
      g.drawImage(im, (i % 4) * 48, Math.floor(i / 4) * 48, 48, 48, x, y, CW, CW);
      g.fillStyle = L[1] === 'PASS' ? '#1f8a4c' : L[1] === 'FIX' ? '#c2412d' : L[1] === 'ALMOST' ? '#2b6cb0' : '#b7791f'; g.fillRect(x + 4, y + CW + 4, 70, 22); g.fillStyle = '#fff'; g.font = 'bold 14px sans-serif'; g.fillText(L[1], x + 10, y + CW + 20);
      g.fillStyle = '#222'; g.font = 'bold 15px sans-serif'; g.fillText(L[0], x + 82, y + CW + 20); g.font = '13px sans-serif'; g.fillText(L[2], x + 6, y + CW + 46);
      g.strokeStyle = '#ccc'; g.strokeRect(x + .5, y + .5, CW - 1, CW + LH - 1); });
    return c.toDataURL(); }, { src: 'data:image/png;base64,' + fs.readFileSync(src).toString('base64'), labels });
  fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64')); await b.close(); })();
