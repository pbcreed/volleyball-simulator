const K = require('./kit'); const { rig, cell, clear, seal, limb, ground, prune, paste, shift, blank, copy } = K;
const STAND = { bl: [[-0.5, 3.5], [0, 3]], fl: [[0.5, 3.5], [0, 3]] }, DOWN = { ba: [[-1.5, 3], [0, 3]], fa: [[1.5, 3], [0, 3]] };
const X = (a, b) => Object.assign({}, a, b);
function rearm19(pts, end) { const g = cell(19); clear(g, (x, y) => (x >= 29 && y <= 14) || (x >= 27 && y <= 5)); const s = seal(g); limb(s, pts, 1.6, 'front', end || 1.9); return ground(prune(s)); }
function idleBreath(n) { const g = cell(1); if (n === 4) { g[13][28] = 'h'; g[15][28] = 'h'; return g; }
  const o = blank(); paste(o, g, 0, 0, (x, y) => y >= 27); paste(o, g, 0, -1, (x, y) => y <= 27); return o; }
function serve() { const g = cell(15); clear(g, (x, y) => x >= 30 && y <= 19); const s = seal(g); limb(s, [[29, 18], [32, 11], [34, 4]], 1.6, 'front', 1.9); return ground(prune(s)); }
function diveFlight() { const g = cell(8); const up = blank(); paste(up, g, 4, 3, (x, y) => y < 25 || (y < 30 && x >= 18)); clear(up, (x, y) => x >= 34 && y >= 28); const s = seal(up);
  const o = blank(); limb(o, [[24, 33], [16, 34.5], [8, 36]], [2.1, 1.9, 1.8], 'back'); limb(o, [[25, 32], [17, 32.5], [9, 34]], [2.1, 1.9, 1.8], 'front'); paste(o, s); limb(o, [[33, 31], [39, 29], [44, 28]], 1.6, 'front', 1.8); return ground(prune(o)); }
function diveStart() { const g = cell(8); clear(g, (x, y) => x >= 31 && y >= 25 && y <= 30); const s = seal(g); limb(s, [[29, 27], [35, 29], [41, 30]], 1.6, 'front', 1.9); return ground(prune(s)); }
function fullDive() { const g = cell(8); const up = blank(); paste(up, g, 4, 5, (x, y) => y < 25 || (y < 30 && x >= 18)); clear(up, (x, y) => x >= 34 && y >= 30); const s = seal(up);
  const o = blank(); limb(o, [[24, 35], [16, 35], [8, 35.5]], [2.1, 1.9, 1.8], 'back'); limb(o, [[25, 34], [17, 33], [9, 33.5]], [2.1, 1.9, 1.8], 'front'); paste(o, s); limb(o, [[33, 33], [39, 34], [44, 34]], 1.6, 'front', 1.8); return ground(prune(o)); }
function dropHead(g) { let top = 0; while (!g[top].some(c => c !== '.')) top++; const o = g.map(r => r.slice()); o.splice(top + 12, 1); o.unshift(Array(48).fill('.')); return o; }
function dejected1() { const g = cell(1); const head = blank(); paste(head, g, 1, 2, (x, y) => y <= 18); clear(g, (x, y) => y <= 18); paste(g, head); return ground(prune(seal(g))); }
const B4 = [cell(1), rearm19([[28, 13], [30, 8], [31, 4]], 2.2), rearm19([[28, 13], [32, 7], [35, 6]]), rearm19([[28, 13], [33, 7], [29, 4.5]]),
  rig({ bl: [[-0.5, 3.5], [0, 3.5]], fl: [[0.5, 3.5], [0.5, 3.5]], toe: { front: 1, back: 1 }, ba: [[3, -6], [3, -6], [0, -4]], fa: [[4, -6], [3, -6], [0, -4]] }),
  rig({ bl: [[0.5, 3.5], [-1.5, 3]], fl: [[1.5, 3], [-1, 3.5]], toe: { front: 0.5, back: 0.5 }, fa: [[3, -6], [1, -6], [0, -3]], ba: [[3, 2], [3, 1]] }),
  serve(),
  rig({ dy: 3, fl: [[4, 0.5], [0, 4]], bl: [[0, 4], [-4, 1]], toe: { back: -1, front: 2 }, fa: [[3, 2], [3, 1]], ba: [[3, 2], [3, 1]] })];
const L = 0.15;
const B5 = [cell(1),
  rig({ lean: L, fl: [[3, 3], [1, 3.5]], bl: [[-2, 3], [-3, 2]], fa: [[-3, 2], [-2, 1]], ba: [[3, 2], [3, -1]] }),
  rig({ lean: L, fl: [[1, 3], [0, 3.5]], bl: [[1, 3], [-3, 1]], fa: [[-1, 3], [0, 3]], ba: [[1, 3], [1, 1]] }),
  rig({ lean: L, fl: [[-1, 3.5], [-2, 3]], bl: [[3, 1], [0, 3]], fa: [[2, 2], [3, -1]], ba: [[-3, 2], [-2, 1]] }),
  rig({ lean: L, fl: [[-2, 3], [-3, 1.5]], bl: [[3, 2.5], [1, 3]], fa: [[3, 2], [3, -1]], ba: [[-3, 2], [-2, 1]] }),
  rig({ lean: L, bl: [[3, 3], [1, 3.5]], fl: [[-2, 3], [-3, 2]], fa: [[3, 2], [3, -1]], ba: [[-3, 2], [-2, 1]] }),
  rig({ lean: L, bl: [[1, 3], [0, 3.5]], fl: [[1, 3], [-3, 1]], fa: [[1, 3], [1, 1]], ba: [[-1, 3], [0, 3]] }),
  diveFlight()];
const RA = { fa: [[2, 3], [2, 1]], ba: [[2, 3], [2, 1]], lean: 0.08 };
const B6 = [cell(1),
  rig(X(RA, { fl: [[2.5, 2.5], [0, 2.5]], bl: [[-1.5, 2.5], [-1, 2.5]] })),
  rig(X(RA, { fl: [[3.5, 2.5], [0, 2.5]], bl: [[-2.5, 2.5], [-1, 2.5]] })),
  rig(X(RA, { fl: [[2.5, 2.5], [-1, 2.5]], bl: [[-0.5, 2.5], [0, 2.5]] })),
  rig(X(RA, { fl: [[2, 2.5], [-0.5, 2.5]], bl: [[-1, 2.5], [-0.5, 2.5]] })),
  idleBreath(2), idleBreath(3), idleBreath(4)];
const B7 = [cell(1),
  rig({ lean: 0.15, fl: [[3, 2], [-1, 3]], bl: [[2, 2.5], [-2, 3]], fa: [[2, 3], [3, -2]], ba: [[-2, 3], [3, 0]], fist: 2.1 }),
  rig({ bl: [[0, 3.5], [0, 3.5]], fl: [[0.5, 3.5], [0.5, 3.5]], toe: { front: 1, back: 1 }, fa: [[4, -5], [1, -6], [1, -3]], ba: [[1, -5], [-2, -6], [-1, -3]], fist: 2.1 }),
  rig(X(STAND, { fa: [[5, -3], [0, -6]], ba: [[-3, -3], [0, -6]], fist: 2.2 })),
  rig({ fl: [[2, 3.5], [1, 3]], bl: [[-2, 3.5], [-1, 3]], fa: [[3, -4], [2, -5]], ba: [[-1.5, 3], [0, 3]], fist: 2.1 }),
  rig({ lean: 0.22, fl: [[3, 2.5], [-1, 3]], bl: [[1.5, 2.5], [-1.5, 3]], fa: [[1, 3.5], [1, 3]], ba: [[0, 3.5], [0.5, 3]] }),
  rig(X(STAND, { fa: [[2, 3], [1, 2.5]], ba: [[-1.5, 3], [0, 3]] })),
  rig(X(STAND, { fa: [[2, 3.5], [0.5, 4]], ba: [[-1.5, 3], [0, 3]] }))];
const B8 = [cell(1),
  rig(X(STAND, { fa: [[3, 2], [-2, 2.5]], ba: [[-3, 2], [2, 2.5]] })),
  rig(X(STAND, { fa: [[3, 2], [3, -2]], ba: [[3, 2], [4, -2]] })),
  rig(X(STAND, { fa: [[4, 0], [4, 0]], ba: [[-1.5, 3], [0, 3]], fist: 1.6 })),
  rig({ lean: 0.28, fl: [[1.5, 3], [-0.5, 3.5]], bl: [[0, 3], [-1, 3.5]], fa: [[1, 4], [0.5, 3.5]], ba: [[0.5, 4], [0, 3.5]] }),
  dropHead(rig({ lean: 0.28, fl: [[1.5, 3], [-0.5, 3.5]], bl: [[0, 3], [-1, 3.5]], fa: [[1, 4], [0.5, 3.5]], ba: [[0.5, 4], [0, 3.5]] })),
  fullDive(), blank()];
module.exports = [].concat(B4, B5, B6, B7, B8);
module.exports.batches = { 4: B4, 5: B5, 6: B6, 7: B7, 8: B8 };
