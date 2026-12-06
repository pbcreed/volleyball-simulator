// Turns the harness's raw counts into rates, a Markdown report, and run-to-run comparisons.
'use strict';

const both = (raw, f) => f(raw.side[0]) + f(raw.side[1]);
const atk = (s, ph) => (ph === 'all' ? { att: s.fb.att + s.tr.att, k: s.fb.k + s.tr.k, e: s.fb.e + s.tr.e, b: s.fb.b + s.tr.b } : s[ph]);

// Proportions: [key, label, numerator, denominator]. Both teams together unless the key ends in "Us" / "Them".
const PROPS = [
  ['win', 'Match win % (us)', (r) => r.wins, (r) => r.matches],
  ['setWin', 'Set win % (us)', (r) => r.setsWon, (r) => r.sets],
  ['three', 'Matches going to 3 sets', (r) => r.three, (r) => r.matches],
  ['sideout', 'Side-out % (receiving team wins the rally)', (r) => both(r, (s) => s.so) + both(r, (s) => s.serr), (r) => both(r, (s) => s.serves)],
  ['fbSideout', 'First-ball side-out % (kill on the first attack)', (r) => both(r, (s) => s.fbKill), (r) => both(r, (s) => s.recv)],
  ['ace', 'Ace % of serves', (r) => both(r, (s) => s.aces), (r) => both(r, (s) => s.serves)],
  ['serr', 'Service error %', (r) => both(r, (s) => s.serr), (r) => both(r, (s) => s.serves)],
  ['pass2', 'Perfect passes (of passes kept in play)', (r) => both(r, (s) => s.pq[2]), (r) => both(r, (s) => s.pq[0] + s.pq[1] + s.pq[2])],
  ['pass0', 'Poor passes (of passes kept in play)', (r) => both(r, (s) => s.pq[0]), (r) => both(r, (s) => s.pq[0] + s.pq[1] + s.pq[2])],
  ['fbKill', 'First-ball kill %', (r) => both(r, (s) => s.fb.k), (r) => both(r, (s) => s.fb.att)],
  ['fbErr', 'First-ball error %', (r) => both(r, (s) => s.fb.e), (r) => both(r, (s) => s.fb.att)],
  ['fbBlk', 'First-ball blocked %', (r) => both(r, (s) => s.fb.b), (r) => both(r, (s) => s.fb.att)],
  ['trKill', 'Transition kill %', (r) => both(r, (s) => s.tr.k), (r) => both(r, (s) => s.tr.att)],
  ['trErr', 'Transition error %', (r) => both(r, (s) => s.tr.e), (r) => both(r, (s) => s.tr.att)],
  ['trBlk', 'Transition blocked %', (r) => both(r, (s) => s.tr.b), (r) => both(r, (s) => s.tr.att)],
  ['kill', 'Kill % (all attacks)', (r) => both(r, (s) => atk(s, 'all').k), (r) => both(r, (s) => atk(s, 'all').att)],
  ['aerr', 'Attack error % (all)', (r) => both(r, (s) => atk(s, 'all').e), (r) => both(r, (s) => atk(s, 'all').att)],
  ['blocked', 'Blocked % (all)', (r) => both(r, (s) => atk(s, 'all').b), (r) => both(r, (s) => atk(s, 'all').att)],
  ['oneAttack', 'Rallies over within 6 contacts', (r) => r.len[0] + r.len[1], (r) => r.rallies],
  ['long', 'Rallies of 13+ contacts', (r) => r.len[3], (r) => r.rallies],
  ['sideoutUs', 'Side-out % (us)', (r) => r.side[0].so + r.side[1].serr, (r) => r.side[1].serves],
  ['sideoutThem', 'Side-out % (them)', (r) => r.side[1].so + r.side[0].serr, (r) => r.side[0].serves],
  ['meKill', 'Player 1 kill %', (r) => r.me.k, (r) => r.me.att],
];
const PER = [
  ['ralliesPerSet', 'Rallies per set', (r) => r.rallies / r.sets],
  ['margin', 'Average set margin', (r) => r.margin / r.sets],
  ['contacts', 'Contacts per rally', (r) => r.contacts / r.rallies],
  ['eff', 'Attack efficiency (kill - error - blocked) / attempts', (r) => { const a = [0, 1].map((i) => atk(r.side[i], 'all')); const att = a[0].att + a[1].att; return (a[0].k + a[1].k - a[0].e - a[1].e - a[0].b - a[1].b) / att; }],
  ['stuffsPerSet', 'Stuff blocks per set (per team)', (r) => both(r, (s) => s.stuffs) / r.sets / 2],
  ['digsPerSet', 'Digs per set (per team)', (r) => both(r, (s) => s.digs) / r.sets / 2],
  ['freePerSet', 'Free balls sent per set (per team)', (r) => both(r, (s) => s.free) / r.sets / 2],
  ['bhePerSet', 'Ball-handling calls per set (per team)', (r) => both(r, (s) => s.bhe) / r.sets / 2],
  ['tipsPerSet', 'Open-hand tip calls per set (per team)', (r) => both(r, (s) => s.tips) / r.sets / 2],
  ['netPerSet', 'Blocker net faults per set (per team)', (r) => both(r, (s) => s.netB) / r.sets / 2],
  ['joustsPerMatch', 'Jousts per match', (r) => r.jousts / r.matches],
  ['meAttPerSet', 'Player 1 attacks per set', (r) => r.me.att / r.sets],
  ['meBlkPerSet', 'Player 1 stuff blocks per set', (r) => r.me.blk / r.sets],
  ['meDigPerSet', 'Player 1 digs per set', (r) => r.me.dig / r.sets],
  ['mePass', 'Player 1 pass average (1-3)', (r) => (r.me.prn ? r.me.pr / r.me.prn : 0)],
  ['msPerMatch', 'Milliseconds per match', (r) => r.ms / r.matches],
];

function rates(raw) {
  const o = {};
  PROPS.forEach(([k, , num, den]) => { const d = den(raw); o[k] = d ? num(raw) / d : null; });
  PER.forEach(([k, , f]) => { o[k] = raw.ms == null && k === 'msPerMatch' ? null : f(raw); });
  return o;
}

const pct = (v) => (v == null ? '-' : (100 * v).toFixed(1));
const num = (v, d) => (v == null ? '-' : v.toFixed(d == null ? 2 : d));

function table(head, rows) {
  return '| ' + head.join(' | ') + ' |\n|' + head.map((h, i) => (i ? '---:' : '---')).join('|') + '|\n' + rows.map((r) => '| ' + r.join(' | ') + ' |').join('\n') + '\n';
}

function markdown(out) {
  const C = out.cells, by = (f) => C.filter((x) => f(x.cell));
  const core = by((c) => c.group === 'core' && c.tier === 'typ');
  const L = [];
  L.push('# Match-stats baseline (Key Rallies K0)\n');
  L.push('Made by `node tools/match-stats/run.js --write` from `' + out.game + '`, ' + out.matchesPerCell + ' seeded matches per cell. ' +
    'Both teams are generated players at the stated level (`makeOpp`), each with a random team identity, best of 3, doubles. ' +
    'Today\'s engine is the regression benchmark for Key Rallies; real volleyball is the reference (see `docs/key-rallies.md`). ' +
    'Percentages are of the stated base. "Player 1" is the first player of our team (the one whose body changes in the body cells).\n');
  L.push('Noise: with ' + out.matchesPerCell + ' matches a cell has about ' + Math.round(C[0].raw.rallies / out.matchesPerCell) * out.matchesPerCell + ' rallies, so a rate near 50% is good to about ±' + (100 * 1.96 * Math.sqrt(0.25 / C[0].raw.rallies)).toFixed(1) + ' points; match win % is good to about ±' + (100 * 1.96 * Math.sqrt(0.25 / out.matchesPerCell)).toFixed(0) + ' points.\n');

  L.push('## 1. By age (typical level for the age, even teams, mixed weather)\n');
  L.push(table(['Age (level)', 'tv', 'Side-out', '1st-ball SO', 'Ace', 'Serve err', 'Perfect pass', '1st-ball kill', '1st-ball err', '1st-ball blk', 'Trans. kill', 'Eff.', 'Stuffs/set', 'Digs/set', 'Contacts', 'Rallies/set', '3 sets'],
    core.map((x) => { const r = x.rates, c = x.cell; return [c.age + ' (' + c.label + ')', num(c.tv), pct(r.sideout), pct(r.fbSideout), pct(r.ace), pct(r.serr), pct(r.pass2), pct(r.fbKill), pct(r.fbErr), pct(r.fbBlk), pct(r.trKill), num(r.eff, 3), num(r.stuffsPerSet), num(r.digsPerSet), num(r.contacts), num(r.ralliesPerSet, 1), pct(r.three)]; })));

  L.push('\n## 2. Skill tiers (even teams; low and high are 1.25 tv either side of typical)\n');
  L.push(table(['Age', 'Tier', 'tv', 'Side-out', 'Ace', 'Serve err', 'Kill', 'Att. err', 'Blocked', 'Eff.', 'Ball-handling calls/set', 'Rallies 13+'],
    by((c) => c.group === 'core' || c.group === 'men').map((x) => { const r = x.rates, c = x.cell; return [(c.g === 'm' ? 'men ' : '') + c.age, c.tier, num(c.tv), pct(r.sideout), pct(r.ace), pct(r.serr), pct(r.kill), pct(r.aerr), pct(r.blocked), num(r.eff, 3), num(r.bhePerSet), pct(r.long)]; })));

  L.push('\n## 3. Opponent strength (our team at the typical level)\n');
  const ages = core.map((x) => x.cell.age);
  const oppRow = (age) => [-2, -1, 0, 1, 2].map((d) => { const x = C.find((y) => y.cell.age === age && y.cell.g === 'f' && y.cell.tier === 'typ' && y.cell.opp === d && y.cell.body === 'rand' && y.cell.wx === 'mixed'); return x ? pct(x.rates.win) + ' (' + pct(x.rates.setWin) + ')' : '-'; });
  L.push('Match win % for us, with set win % in brackets. Opponent level minus ours, in tv (8 skill points each).\n');
  L.push(table(['Age', '-2', '-1', 'even', '+1', '+2'], ages.map((a) => [String(a)].concat(oppRow(a)))));

  L.push('\n## 4. Bodies (player 1 only; "ref" is the typical body for the age and level; short/tall ±10 cm, slow/fast ±15 speed; ' + 3 * out.matchesPerCell +
    ' matches per cell, so win % is good to about ±' + (100 * 1.96 * Math.sqrt(0.25 / (3 * out.matchesPerCell))).toFixed(0) + ' points)\n');
  L.push(table(['Age', 'Body', 'Win %', 'P1 kill %', 'P1 attacks/set', 'P1 stuffs/set', 'P1 digs/set', 'P1 pass avg'],
    by((c) => c.group === 'body').map((x) => { const r = x.rates, c = x.cell; return [String(c.age), c.body, pct(r.win), pct(r.meKill), num(r.meAttPerSet, 1), num(r.meBlkPerSet), num(r.meDigPerSet, 1), num(r.mePass)]; })));

  L.push('\n## 5. Weather (calm = indoor sand gym; wind = strong; drizzle = light wind and wet ball)\n');
  L.push(table(['Age', 'Weather', 'Side-out', 'Ace', 'Serve err', 'Poor pass', 'Kill', 'Ball-handling calls/set'],
    by((c) => c.group === 'weather' || (c.group === 'core' && c.tier === 'typ')).sort((a, b) => a.cell.age - b.cell.age).map((x) => { const r = x.rates, c = x.cell; return [String(c.age), c.wx, pct(r.sideout), pct(r.ace), pct(r.serr), pct(r.pass0), pct(r.kill), num(r.bhePerSet)]; })));

  L.push('\n## 6. Every cell\n');
  L.push('All rates for every cell are in `baseline.json` next to this file (raw counts too).\n');
  const all = C.reduce((a, x) => a + x.raw.ms, 0) / C.reduce((a, x) => a + x.raw.matches, 0);
  L.push('\nSpeed: ' + all.toFixed(2) + ' ms per match on the machine that made this report.\n');
  return L.join('\n');
}

// Exact when every raw count matches. Otherwise flags proportions that moved more than 3 standard errors.
function compare(base, cur) {
  const lines = [];
  let exact = true, flagged = 0, checked = 0;
  const map = new Map(base.cells.map((x) => [x.cell.id, x]));
  cur.cells.forEach((x) => {
    const b = map.get(x.cell.id);
    if (!b) { lines.push('new cell: ' + x.cell.id); exact = false; return; }
    const strip = (r) => JSON.stringify(Object.assign({}, r, { ms: undefined, sp: undefined }));
    if (strip(b.raw) !== strip(x.raw)) exact = false;
    PROPS.forEach(([k, label, n, d]) => {
      const n1 = d(b.raw), n2 = d(x.raw);
      if (!n1 || !n2) return;
      const p1 = n(b.raw) / n1, p2 = n(x.raw) / n2, se = Math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2) || 1e-9;
      checked++;
      if (Math.abs(p2 - p1) > 3 * se) { flagged++; lines.push(x.cell.id + ': ' + label + ' ' + pct(p1) + ' -> ' + pct(p2)); }
    });
  });
  const head = exact ? 'exact: every count is identical to the saved run' :
    'not identical: ' + flagged + ' of ' + checked + ' rates moved by more than 3 standard errors (about ' + Math.round(checked * 0.0027) + ' would by chance)';
  return { exact, text: head + (lines.length ? '\n' + lines.join('\n') : '') };
}

module.exports = { rates, markdown, compare, PROPS, PER };
