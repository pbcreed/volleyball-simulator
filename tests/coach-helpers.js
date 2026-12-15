// Shared by the Coach Mode checks: making a pair by the recruiting rules (overhaul Stage 3), the same way every time.
// NEXT is game-side source (runs in the page): the next recruiting step toward a pair in an age group, cheapest pair of
// two players born the same year first. It only reads. RECRUIT plays those steps through the rules; recruitUI plays
// them through the real buttons. Both give the same pair from the same seed.
const NEXT = `(function (c, div) {
  if (c.coach.pairs.length) return null;
  var S = coSigned(c), i, j;
  for (i = 0; i < S.length; i++) for (j = i + 1; j < S.length; j++) if (coCanPair(c, S[i].i, S[j].i)) return { act: 'pair', a: S[i].i, b: S[j].i };
  var G = coPool(c, div), cost = function (p, at) {
    if (coIsSigned(c, p)) return { id: p.i, n: 0, at: at, done: 1 };
    var I = coInterest(c, p), need = I.bar - I.parts.reduce(function (s, x) { return s + x[1]; }, 0), sc = coScOf(c, p) || {}, T = coPs(c, p), best = { k: '', v: 0 };
    CO_PITCH.forEach(function (x) { var v = Math.round(clamp((T.tr[x[2]] - 10) * CO_REC.pitch, CO_REC.pitchLo, CO_REC.pitchHi)); if (v > best.v) best = { k: x[0], v: v }; });
    var s = sc.s ? 0 : CO_REC.scout, pv = sc.p ? 0 : best.v;
    if (need <= 0) return { id: p.i, n: 0, at: at };
    if (s && need <= s) return { id: p.i, n: 1, at: at, scout: 1 };
    if (pv && need <= pv) return { id: p.i, n: 1, at: at, pitch: best.k };
    if (s && pv && need <= s + pv) return { id: p.i, n: 2, at: at, scout: 1, pitch: best.k };
    return null;
  };
  var by = {}, best = null;
  G.forEach(function (p, at) { var x = cost(p, at); if (x) (by[p.by] = by[p.by] || []).push(x); });
  Object.keys(by).sort().forEach(function (y) {
    var L = by[y].sort(function (a, b) { return (a.n - b.n) || (b.at - a.at); });
    if (L.length >= 2 && (!best || L[0].n + L[1].n < best.n)) best = { n: L[0].n + L[1].n, two: [L[0], L[1]] };
  });
  if (!best) return { act: 'week' };
  var t = best.two.filter(function (x) { return !x.done; })[0];
  if (!t) return { act: 'week' };
  if (!t.n) return coSquadRoom(c) > 0 ? { act: 'sign', id: t.id } : { act: 'week' };
  if (!coApLeft(c)) return { act: 'week' };
  return t.scout ? { act: 'scout', id: t.id } : { act: 'pitch', id: t.id, k: t.pitch };
})`;

// game-side source of a function (c, div): recruit and pair by the rules; returns the weeks it took, or -1
const RECRUIT = `(function (c, div) {
  var next = ${NEXT}, n = 0, wk = 0, x;
  while ((x = next(c, div)) && n++ < 80) {
    if (x.act === 'week') { coStepWeek(c); wk++; }
    else if (x.act === 'scout') { if (!coScout(c, x.id)) return -1; }
    else if (x.act === 'pitch') { if (!coPitch(c, x.id, x.k)) return -1; }
    else if (x.act === 'sign') { if (!coSign(c, x.id)) return -1; }
    else if (x.act === 'pair') { if (!coPairUp(c, x.a, x.b)) return -1; }
  }
  return c.coach.pairs.length ? wk : -1;
})`;

// the same steps through the real screen (the coach is C.co, the Recruit tab and Squad tab are used). Returns the steps taken.
async function recruitUI(page, div) {
  const ev = (code) => page.evaluate((c) => window.RT.ev(c), code);
  const steps = [];
  const tab = async (v) => { if (await ev('coTab') !== v || await ev('coView')) { await page.locator('#coNav .nb[data-v=' + v + ']').click(); await page.waitForTimeout(80); } };
  const open = async (id) => {
    if (await ev('coView') === id && await ev('coTab') === 'recruit') return;
    await tab('recruit');
    if (await ev('coDivSel') !== div) { await page.locator('[data-co=div][data-v="' + div + '"]').click(); await page.waitForTimeout(60); }
    await page.locator('#coScreen [data-co=view][data-id="' + id + '"]').first().click(); await page.waitForTimeout(80);
  };
  for (let n = 0; n < 80; n++) {
    const x = JSON.parse(await ev('JSON.stringify(' + NEXT + '(C.co, ' + JSON.stringify(div) + '))'));
    if (!x) break;
    steps.push(x.act + (x.id ? ':' + x.id : '') + (x.k ? ':' + x.k : ''));
    if (x.act === 'week') { await ev('coStepWeek(C.co); save(true); renderCO(); 1'); continue; }
    if (x.act === 'pair') { await tab('squad'); await page.locator('#coScreen [data-co=pairup][data-a="' + x.a + '"][data-b="' + x.b + '"], #coScreen [data-co=pairup][data-a="' + x.b + '"][data-b="' + x.a + '"]').first().click(); await page.waitForTimeout(150); continue; }
    await open(x.id);
    const sel = x.act === 'pitch' ? '[data-co=pitch][data-v=' + x.k + ']' : '[data-co=' + x.act + ']';
    await page.locator('#coScreen ' + sel).first().click(); await page.waitForTimeout(80);
  }
  return steps;
}

module.exports = { NEXT, RECRUIT, recruitUI };
