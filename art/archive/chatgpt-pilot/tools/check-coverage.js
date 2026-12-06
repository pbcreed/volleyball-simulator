// extra checks: base garment showing past tops/shorts, holes and loose pixels in hair
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(), p = await b.newPage();
  const r = await p.evaluate(async (src) => { const im = new Image(); im.src = src; await im.decode(); const W = im.width, sc = W / 192; const c = document.createElement('canvas'); c.width = W; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, W, im.height).data;
    const at = (ci, x, y) => { const X = Math.floor(((ci % 4) * 48 + x + .5) * sc), Y = Math.floor((Math.floor(ci / 4) * 48 + y + .5) * sc), i = (Y * W + X) * 4; return D[i + 3] < 128 ? null : [D[i], D[i + 1], D[i + 2]]; };
    const isG = v => v && Math.abs(v[0] - 0x46) + Math.abs(v[1] - 0x51) + Math.abs(v[2] - 0x6e) < 40 || v && Math.abs(v[0] - 0x30) + Math.abs(v[1] - 0x39) + Math.abs(v[2] - 0x57) < 40;
    const bra = [], briefs = []; for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (isG(at(1, x, y))) (y <= 26 ? bra : briefs).push([x, y]);
    const out = { braPx: bra.length, briefsPx: briefs.length };
    [[2, 'jersey', bra], [3, 'tee', bra], [4, 'regular', briefs], [5, 'board shorts', briefs]].forEach(([ci, n, L]) => { out[n + ' leaves base garment showing'] = L.filter(([x, y]) => !at(ci, x, y)).length; });
    [[6, 'ponytail'], [7, 'short']].forEach(([ci, n]) => { let holes = 0, loose = 0; for (let y = 1; y < 47; y++) for (let x = 1; x < 47; x++) { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b2]) => at(ci, x + a, y + b2)).length; if (!at(ci, x, y) && nb >= 3) holes++; if (at(ci, x, y) && nb === 0) loose++; } out[n + ' holes'] = holes; out[n + ' loose pixels'] = loose; });
    return out; }, 'data:image/png;base64,' + fs.readFileSync(process.argv[2]).toString('base64'));
  console.log(r); await b.close(); })();
