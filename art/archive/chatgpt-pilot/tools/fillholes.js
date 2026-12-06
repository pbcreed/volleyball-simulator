// Fills pinholes (empty pixel with 3-4 filled neighbours) with the most common neighbour colour. node fillholes.js in.png out.png
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(), p = await b.newPage();
  const u = await p.evaluate(async (src) => { const im = new Image(); im.src = src; await im.decode(); const W = im.width, H = im.height; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const id = g.getImageData(0, 0, W, H), d = id.data;
    let filled = 0; for (let pass = 0; pass < 2; pass++) { const src2 = new Uint8ClampedArray(d);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { if (Math.floor(x / 48) !== Math.floor((x + 1) / 48) || x % 48 === 0) continue; const i = (y * W + x) * 4; if (src2[i + 3] >= 128) continue;
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b2]) => ((y + b2) * W + x + a) * 4).filter(j => src2[j + 3] >= 128); if (nb.length < 3) continue;
        const cnt = {}; nb.forEach(j => { const k = src2[j] + ',' + src2[j + 1] + ',' + src2[j + 2]; cnt[k] = (cnt[k] || 0) + 1; });
        const best = Object.keys(cnt).filter(k => +k.split(',')[0] > 60).sort((a, b2) => cnt[b2] - cnt[a])[0] || Object.keys(cnt)[0]; const v = best.split(',').map(Number); d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255; filled++; } }
    g.putImageData(id, 0, 0); return [c.toDataURL(), filled]; }, 'data:image/png;base64,' + fs.readFileSync(process.argv[2]).toString('base64'));
  fs.writeFileSync(process.argv[3], Buffer.from(u[0].split(',')[1], 'base64')); console.log('filled', u[1]); await b.close(); })();
