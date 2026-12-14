// The profile grid for the match-stats harness (Key Rallies step K0).
// Each cell is one kind of match. The harness plays many seeded matches per cell and adds up what happened.
// Levels are the game's own team values (tv): 1 tv = 8 skill points; rankFor() names them (B 3.5+, BB 5+, A 6.5+, Open 8.5+).
// The typical level for each age follows Lily's career calendar (cmEvents): youth event bases 14 / 27.5 / 38.5 at ages 12 / 14 / 16,
// college duals about 50, pro tour stops 62 to 76 (base x 0.125 = tv).
'use strict';

const AGES = [
  { age: 12, tv: 1.75, label: '12U club' },
  { age: 14, tv: 3.4, label: '14U club' },
  { age: 16, tv: 4.8, label: '16U club' },
  { age: 19, tv: 6.25, label: 'college' },
  { age: 24, tv: 8.25, label: 'pro tour' },
  { age: 30, tv: 9.5, label: 'elite pro' },
];
const TIERS = { low: -1.25, typ: 0, high: 1.25 };
const OPP_STEPS = [-2, -1, 1, 2];                      // opponent level minus ours, in tv
const BODIES = ['ref', 'short', 'tall', 'slow', 'fast'];
const WEATHER = ['calm', 'wind', 'sun', 'drizzle', 'hot'];

function cell(o) {
  const c = Object.assign({ g: 'f', tier: 'typ', opp: 0, body: 'rand', wx: 'mixed', len: 'best3' }, o);
  c.tv = Math.max(0.5, Math.round((c.tvBase + TIERS[c.tier]) * 100) / 100);
  c.id = [c.g, c.age, c.tier, 'opp' + (c.opp >= 0 ? '+' : '') + c.opp, c.body, c.wx].join(' ');
  return c;
}

function grid() {
  const out = [];
  AGES.forEach((a) => {
    const base = { age: a.age, tvBase: a.tv, label: a.label };
    Object.keys(TIERS).forEach((t) => out.push(cell(Object.assign({ group: 'core', tier: t }, base))));
    // pro underdogs one level apart: tests/world.js holds the tour's results formula to these cells, and the elite one sits
    // near its limit, so four times the matches keep chance out of it (Dec 14: 300 matches read 13%, 2,400 read 9.6%)
    OPP_STEPS.forEach((d) => out.push(cell(Object.assign({ group: 'opp', opp: d }, a.age >= 24 && Math.abs(d) === 1 ? { mult: 4 } : {}, base))));
    // body cells change one player, so the effect is small: three times the matches to see it through the noise
    BODIES.forEach((b) => out.push(cell(Object.assign({ group: 'body', body: b, mult: 3 }, base))));
    WEATHER.forEach((w) => out.push(cell(Object.assign({ group: 'weather', wx: w }, base))));
  });
  // men's game, for comparison with real men's numbers (Eli's rec league and coed use the men's net)
  [{ age: 24, tv: 8.25, label: 'pro tour' }, { age: 30, tv: 9.5, label: 'elite pro' }].forEach((a) => {
    Object.keys(TIERS).forEach((t) => out.push(cell({ group: 'men', g: 'm', tier: t, age: a.age, tvBase: a.tv, label: a.label })));
  });
  return out;
}

module.exports = { grid, AGES, TIERS, OPP_STEPS, BODIES, WEATHER };
