// Pilot checker + assembler.  node asm.js <sheet.png> <out-prefix>
// Sheet: 4x2 cells of 48x48 (any whole-number upscale is fine), order as layout-guide.png.
const { chromium } = require('playwright'); const fs = require('fs');
const M = require(__dirname + '/mannequin.json');
const OL = '#1b2340';
const PAL = { // template colours allowed in each cell (besides the outline)
  base: ['#ffc18d', '#e59a69', '#ac6949', '#f7f3e8', '#46516e', '#303957'],
  top: ['#f46a55', '#d8463b', '#8e3039', '#f7f3e8'],
  shorts: ['#46516e', '#303957', '#f7f3e8'],
  hair: ['#ac6949', '#814a36', '#57332d', '#38232b', '#d8463b']
};
const CELLS = [null, ['base', 'base body'], ['top', 'jersey'], ['top', 'tee'], ['shorts', 'regular'], ['shorts', 'board shorts'], ['hair', 'ponytail'], ['hair', 'short']];
// recolour ramps: template ramp -> target ramp (same length)
const RAMP = {
  skin: { from: ['#ffc18d', '#e59a69', '#ac6949'], to: { light: ['#ffd9b5', '#f0b58c', '#c98a63'], medium: ['#ffc18d', '#e59a69', '#ac6949'], tan: ['#d99a6c', '#b4744d', '#7e4c33'], deep: ['#9a613f', '#744429', '#4a2a1c'] } },
  team: { from: ['#f46a55', '#d8463b', '#8e3039'], to: { red: ['#f46a55', '#d8463b', '#8e3039'], blue: ['#5fa3f2', '#3a74d0', '#24448a'], teal: ['#4fd1c0', '#22a093', '#14655f'], gold: ['#ffd76a', '#e5ac33', '#9a6a1c'] } },
  shorts: { from: ['#46516e', '#303957'], to: { navy: ['#46516e', '#303957'], black: ['#3a3a44', '#24242c'], white: ['#f7f3e8', '#c9c6d6'], red: ['#d8463b', '#8e3039'] } },
  hair: { from: ['#ac6949', '#814a36', '#57332d', '#38232b'], to: { brown: ['#ac6949', '#814a36', '#57332d', '#38232b'], blonde: ['#fbe3a0', '#e2b65e', '#b0803a', '#7a522a'], black: ['#4a4658', '#302d3c', '#211f2c', '#16141e'], red: ['#e87a4a', '#c0502c', '#8a3220', '#5a2016'] } }
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const res = await p.evaluate(async ({ src, M, OL, PAL, CELLS, RAMP }) => {
    const im = new Image(); im.src = src; await im.decode();
    const W = im.width, H = im.height, sc = W / 192; const c0 = document.createElement('canvas'); c0.width = W; c0.height = H; const g0 = c0.getContext('2d'); g0.drawImage(im, 0, 0);
    const D = g0.getImageData(0, 0, W, H).data; const rep = { size: W + 'x' + H, scale: sc, ratioOK: Math.abs(H / W - 0.5) < 0.02, cells: [] };
    const h2 = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
    // background: transparent, or whatever colour fills the cell corners
    const man = M.rows.map(r => r.split('').map(ch => ch !== '.'));
    const near = (x, y, n) => { for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const yy = y + j, xx = x + i; if (yy >= 0 && yy < 48 && xx >= 0 && xx < 48 && man[yy][xx]) return true; } return false; };
    const layers = {};
    for (let ci = 1; ci < 8; ci++) {
      const [kind, name] = CELLS[ci], cx = (ci % 4) * 48, cy = Math.floor(ci / 4) * 48; const allow = [OL].concat(PAL[kind]);
      const smp = (x, y) => { const X = Math.floor((cx + x + 0.5) * sc), Y = Math.floor((cy + y + 0.5) * sc), i = (Y * W + X) * 4; return [D[i], D[i + 1], D[i + 2], D[i + 3]]; };
      const bg = smp(1, 1); const cell = { kind, name, px: 0, off: 0, offAt: [], outside: 0, semi: 0, bbox: null };
      const grid = [];
      for (let y = 0; y < 48; y++) { grid.push([]); for (let x = 0; x < 48; x++) {
        const v = smp(x, y); let empty = v[3] < 128 || (bg[3] > 200 && dist(v, bg) < 30);
        if (empty) { grid[y].push(null); continue; }
        if (v[3] < 255) cell.semi++;
        let best = null, bd = 1e9; allow.forEach(h => { const dd = dist(v, h2(h)); if (dd < bd) { bd = dd; best = h; } });
        cell.px++; if (bd > 28) { cell.off++; if (cell.offAt.length < 6) cell.offAt.push(x + ',' + y); }
        if (!near(x, y, kind === 'hair' ? 7 : 2)) cell.outside++;
        if (!cell.bbox) cell.bbox = [x, y, x, y]; else { cell.bbox[0] = Math.min(cell.bbox[0], x); cell.bbox[1] = Math.min(cell.bbox[1], y); cell.bbox[2] = Math.max(cell.bbox[2], x); cell.bbox[3] = Math.max(cell.bbox[3], y); }
        grid[y].push(best);
      } }
      layers[ci] = grid; rep.cells.push(cell);
    }
    // ---- compose
    function recol(grid, maps) { return grid.map(r => r.map(h => { if (!h) return h; for (const m of maps) { const k = m.from.indexOf(h); if (k >= 0) return m.to[k]; } return h; })); }
    function stack(list, ctx, ox, oy, s) { list.forEach(gr => gr.forEach((r, y) => r.forEach((h, x) => { if (!h) return; ctx.fillStyle = h; ctx.fillRect(ox + x * s, oy + y * s, s, s); }))); }
    const S = 4, FW = 30 * S, FH = 40 * S, X0 = 9, Y0 = 2; // crop 30x40 around the figure
    const combos = []; [2, 3].forEach(t => [4, 5].forEach(sh => [6, 7].forEach(hr => combos.push({ t, sh, hr, sk: 'medium', tm: 'red', sc: 'navy', hc: 'brown' }))));
    const looks = [['light', 'blue', 'white', 'blonde'], ['tan', 'teal', 'black', 'black'], ['deep', 'gold', 'navy', 'black'], ['medium', 'blue', 'red', 'red'], ['light', 'teal', 'navy', 'red'], ['deep', 'red', 'black', 'brown'], ['tan', 'gold', 'white', 'brown'], ['medium', 'teal', 'black', 'blonde']];
    looks.forEach((l, i) => combos.push({ t: 2 + (i % 2), sh: 4 + ((i >> 1) % 2), hr: 6 + ((i >> 2) % 2), sk: l[0], tm: l[1], sc: l[2], hc: l[3] }));
    const cv = document.createElement('canvas'); cv.width = FW * 8 + 20; cv.height = FH * 2 + 70; const g = cv.getContext('2d');
    g.fillStyle = '#262a40'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif';
    g.fillText('Top row: every combination in template colours.  Bottom row: same pieces recoloured by code.', 10, 20);
    combos.forEach((k, i) => {
      const sk = { from: RAMP.skin.from, to: RAMP.skin.to[k.sk] }, tm = { from: RAMP.team.from, to: RAMP.team.to[k.tm] }, sc2 = { from: RAMP.shorts.from, to: RAMP.shorts.to[k.sc] }, hc = { from: RAMP.hair.from, to: RAMP.hair.to[k.hc] };
      const list = [recol(layers[1], [sk]), recol(layers[k.sh], [sc2]), recol(layers[k.t], [tm]), recol(layers[k.hr], [hc])];
      const ox = 10 + (i % 8) * FW, oy = 34 + Math.floor(i / 8) * FH;
      g.save(); g.beginPath(); g.rect(ox, oy, FW, FH); g.clip(); stack(list, g, ox - X0 * S, oy - Y0 * S, S); g.restore();
    });
    rep.sheet = cv.toDataURL(); return rep;
  }, { src: 'data:image/png;base64,' + fs.readFileSync(process.argv[2]).toString('base64'), M, OL, PAL, CELLS, RAMP });
  fs.writeFileSync(process.argv[3] + '-combos.png', Buffer.from(res.sheet.split(',')[1], 'base64')); delete res.sheet;
  console.log('Sheet ' + res.size + ', scale x' + res.scale + (Number.isInteger(res.scale) ? '' : '  (NOT a whole-number scale)') + (res.ratioOK ? '' : '  (wrong shape: should be 2:1)'));
  res.cells.forEach(c => console.log(c.name.padEnd(13), 'pixels', String(c.px).padStart(4), '| off-palette', c.off + (c.offAt.length ? ' at ' + c.offAt.join(' ') : ''), '| outside the body', c.outside, '| see-through', c.semi, '| box', JSON.stringify(c.bbox)));
  await b.close();
})();
