// Lily's partner rules on their own (src/30a-partner.js), in plain Node: no browser, no page.
//  1. The part loads and runs with only the world (src/17) and the shared helpers it names in PT_NEEDS.
//  2. One home (docs/partners.md, Stage 0): an older save's partner moves onto her world player once. Who she is
//     (name, look, archetype, skill sheet and its XP, body) lives there; the career keeps only the partnership.
//     Reading her gives exactly what the old save held, and a second repair changes nothing.
//  3. A partner with no world player keeps everything where it was (only her personality is saved).
//  4. Reading her never changes the save, except through her own skill sheet and look (training, the Wardrobe).
//  5. Leaving Lily: her sheet, XP and body go; her name and look stay with the world player.
//  6. The weekly rules are unchanged: chemistry +0.4 a week (not while Lily is hurt) and +3 a match, up to 100;
//     her training follows the same XP rule as before Stage 0, dice for dice.
//  7. No other part of the game reads who she is straight from c.partner (it would miss the world player).
//  8. Stage 1: the partnership's record and former partners, the season goal, and her requests (when they come, what they cost).
// 11. Stage 4 part: asking her to work on a skill (odds, waiting after a no, twice the XP there, a little less elsewhere).
// 10. Stage 4 part: the team coach (share of prize money, faster chemistry gains only, help after a talk).
// 12. Stage 4 part: training days with her partner (the cap, auto days, the player's days, faster together-skills, the rest unchanged).
//  9. Stage 2: she may leave only after a warning 4 to 8 weeks before the pick, for a real reason; asking odds are sensible.
// Run: node tests/partners.js   (under 1 s)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const fails = [];
const check = (ok, msg) => { if (ok) console.log('  ok   ' + msg); else { fails.push(msg); console.log('  FAIL ' + msg); } };
const src = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');

// the shared helpers the part may use (PT_NEEDS), as the game defines them (src/10, src/30); dice are seeded here
const HELPERS = `
  var SK = ['serve', 'pass', 'set', 'hit', 'block', 'def', 'mental'];
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var __a = 12345; function rnd() { __a |= 0; __a = __a + 0x6D2B79F5 | 0; var t = Math.imul(__a ^ __a >>> 15, 1 | __a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function reseed(s) { __a = s; }
  function oneOf(a) { return a[Math.floor(rnd() * a.length)]; }
  ${src('10-core-abilities-tooltips.js').match(/function hashN\(t\) \{[^\n]*\}/)[0]}
  ${src('30-lily-career.js').match(/function cmOvr\(s\) \{[^\n]*\}/)[0]}
  ${src('30-lily-career.js').match(/function cmNeed\(v\) \{[^\n]*\}/)[0]}
  ${src('30-lily-career.js').match(/function cmAgeMult\(a\) \{[^\n]*\}/)[0]}
`;
function load() {
  const ctx = vm.createContext({});
  const names = ['ptHome', 'ptView', 'ptSheet', 'ptFirst', 'ptMove', 'ptDrop', 'ptHomeFix', 'ptChem', 'ptMatch', 'ptWeek', 'ptGrow', 'ptKeep', 'ptAge', 'ptOverFix', 'ptSplit', 'ptXpm', 'cmTraitOf', 'cmFit', 'ptStartHist', 'ptHistFix', 'ptEndHist', 'ptEx', 'ptExIn', 'ptEvent', 'ptGoalSet', 'ptGoalNow', 'ptGoalEnd', 'ptRqDue', 'ptRqAsked', 'ptRqYes', 'PT_RQ', 'PT_GOALS', 'ptLeaveWhy', 'ptLeaveDue', 'ptLeaveRoll', 'ptLeaving', 'ptLeaveStay', 'ptNewSeason', 'ptAskOdds', 'PT_LEAVE', 'PT_ASK', 'ptCoach', 'ptCoachSet', 'ptCoachFee', 'PT_COACH', 'ptFocus', 'ptFocusLeft', 'ptFocusOdds', 'ptFocusWait', 'ptFocusCan', 'ptFocusAsk', 'PT_FOCUS', 'PT_SH', 'ptShareCap', 'ptShareDays', 'ptShareX', 'PT_NEEDS', 'PT_CHEM', 'CM_PGROW', 'wdNew', 'wdById', 'wdAdd', 'wdLilyPair', 'wdLilyRelease', 'reseed', 'rnd', 'oneOf', 'SK', 'clamp', 'cmOvr', 'cmNeed', 'cmAgeMult'];
  vm.runInContext('(function () {' + HELPERS + src('17-world.js') + '\n' + src('30a-partner.js') + '\nthis.api = {' + names.map((n) => n + ': ' + n).join(', ') + '};\n}).call(this);', ctx, { filename: 'partners' });
  return ctx.api;
}
let A;
try { A = load(); check(true, 'src/30a-partner.js loads in plain Node with the world and its named helpers'); } catch (e) { check(false, 'loads in plain Node: ' + e.message); process.exit(1); }
check(JSON.stringify(A.PT_NEEDS) === JSON.stringify(['SK', 'clamp', 'rnd', 'oneOf', 'hashN', 'cmOvr', 'cmNeed', 'cmAgeMult']), 'PT_NEEDS names exactly the helpers this check provides');

const clone = (o) => JSON.parse(JSON.stringify(o));
const SELF = ['name', 'look', 's', 'xp', 'bd', 'g', 'arch'];
const DEAL = ['role', 'growth', 'xpm', 'rel', 'split', 'trait', 'chem', 'wid'];
// a career with a world and an older-shape partner, as saves before Stage 0 hold it
function oldCareer(seed) {
  A.reseed(seed);
  const W = A.wdNew(seed, 2044), p = A.wdAdd(W, 2044 - 26, 60, 'p', null); p.n = 'Ava Carter';
  A.wdLilyPair(W, p.i);
  const s = {}; A.SK.forEach((k, i) => { s[k] = 55 + i; });
  return { age: 26, stage: 'pro', s: { serve: 60, pass: 60, set: 60, hit: 60, block: 60, def: 60, mental: 60 }, world: W,
    partner: { name: 'Ava Carter', arch: 'setter', s, g: 'f', bd: { h: 180, build: 'athletic' }, look: { hair: 'bun', hc: '#331100', body: 'athletic' }, xp: { serve: 3.5 },
      role: 'star', growth: 'rising', xpm: 0.8, rel: 0.12, split: 0.4, trait: 'critic', chem: 41.2, wid: p.i } };
}

// 2. one home
{
  const c = oldCareer(1), before = clone(c.partner);
  check(A.ptHomeFix(c) === true, 'an older save\'s partner is repaired once');
  const wp = A.wdById(c.world, before.wid);
  check(Object.keys(c.partner).sort().join() === DEAL.filter((k) => before[k] != null).sort().join(), 'the career keeps only the partnership (' + Object.keys(c.partner).sort().join(', ') + ')');
  check(wp.n === before.name && JSON.stringify(wp.lk) === JSON.stringify(before.look) && wp.s && wp.xp && wp.bd && wp.g === 'f', 'her world player holds her name, look, skill sheet, XP and body');
  const v = A.ptView(c), same = SELF.concat(DEAL).every((k) => JSON.stringify(v[k]) === JSON.stringify(before[k]));
  check(same, 'reading her gives exactly what the old save held');
  const snap = JSON.stringify(c);
  check(A.ptHomeFix(c) === false && JSON.stringify(c) === snap, 'a second repair changes nothing');
  check(A.ptFirst(c) === 'Ava' && A.ptSheet(c) === wp.s, 'her first name and skill sheet are read from the world player');
}
// 3. no world player
{
  const c = oldCareer(2); delete c.world; delete c.partner.trait; const before = clone(c.partner);
  check(A.ptHomeFix(c) === true && c.partner.trait === A.cmTraitOf({ name: before.name }), 'with no world, only her personality is saved');
  delete c.partner.trait; check(JSON.stringify(c.partner) === JSON.stringify(before), 'with no world, everything else stays in c.partner');
  c.partner.trait = 'steady';
  check(A.ptHomeFix(c) === false, 'and a second repair changes nothing');
  const v = A.ptView(c); check(SELF.every((k) => JSON.stringify(v[k]) === JSON.stringify(before[k])), 'reading her gives what c.partner holds');
}
// 4. reading never changes the save
{
  const c = oldCareer(3); A.ptHomeFix(c); const snap = JSON.stringify(c);
  const v = A.ptView(c); v.chem = 99; v.name = 'Someone Else'; v.role = 'grinder';
  check(JSON.stringify(c) === snap, 'changing what ptView returned changes nothing saved');
  v.s.serve += 1; v.look.hair = 'curly';
  check(A.wdById(c.world, c.partner.wid).s.serve === v.s.serve && A.wdById(c.world, c.partner.wid).lk.hair === 'curly', 'her skill sheet and look are her own objects (training and the Wardrobe reach her)');
}
// 5. leaving Lily
{
  const c = oldCareer(4); A.ptHomeFix(c); const wp = A.ptHome(c), n = wp.n, lk = clone(wp.lk);
  A.wdLilyRelease(c.world, wp.i, A.cmOvr(wp.s)); A.ptDrop(wp);
  check(!wp.s && !wp.xp && !wp.bd && !wp.g && wp.n === n && JSON.stringify(wp.lk) === JSON.stringify(lk) && wp.m !== 'L', 'leaving: sheet, XP and body go, name and look stay, she is back in the pool');
  check(A.ptHome(c) === null && A.ptSheet(c) === undefined, 'a partnership whose player left has no home to read');
}
// 6. weekly rules, dice for dice against the rule as it was before Stage 0 (src/30 cmPartnerGrow, Dec 9)
function oldGrow(CM, p) {
  const g = p.growth || 'steady', base = A.CM_PGROW[g] != null ? A.CM_PGROW[g] : 4.6;
  if (!p.xp) p.xp = {};
  if (!base) { if (A.rnd() < 0.08) { const kd = A.oneOf(A.SK); p.s[kd] = Math.max(5, p.s[kd] - 1); } return; }
  if (A.cmOvr(p.s) - A.cmOvr(CM.s) >= (g === 'rising' ? 5 : 3)) return;
  const sch = CM.stage === 'college' && CM.school ? CM.school.tb : 1;
  A.SK.forEach((k) => { p.xp[k] = (p.xp[k] || 0) + base * A.cmAgeMult(CM.age) * A.clamp((86 - p.s[k]) / 18, 0.08, 1) * sch; while (p.xp[k] >= A.cmNeed(p.s[k]) && p.s[k] < 95) { p.xp[k] -= A.cmNeed(p.s[k]); p.s[k]++; } });
}
for (const growth of ['rising', 'steady', 'peaked']) {
  const o = oldCareer(5); o.partner.growth = growth; o.age = 15; o.stage = 'youth'; o.s = Object.fromEntries(A.SK.map((k) => [k, 70]));
  const n = clone(o); n.world = o.world; A.ptHomeFix(n);
  A.reseed(77); const ref = clone(o.partner); for (let w = 0; w < 60; w++) { oldGrow(o, ref); ref.chem = Math.min(100, (ref.chem || 0) + 0.4); }
  A.reseed(77); for (let w = 0; w < 60; w++) A.ptWeek(n);
  const v = A.ptView(n);
  check(JSON.stringify(v.s) === JSON.stringify(ref.s) && JSON.stringify(v.xp) === JSON.stringify(ref.xp) && Math.abs(v.chem - ref.chem) < 1e-9, growth + ' partner: 60 weeks of training and chemistry match the rule before Stage 0');
}
{
  const c = oldCareer(6); A.ptHomeFix(c); c.partner.chem = 99; c.inj = 2; A.ptWeek(c);
  check(c.partner.chem === 99, 'no chemistry from a week while Lily is hurt');
  c.inj = 0; A.ptMatch(c); check(c.partner.chem === 100, 'a match together adds 3, up to 100');
  check(A.ptSplit(c) === 0.4 && A.ptXpm(c) === 0.8 && A.ptSplit({}) === 0.5 && A.ptXpm({}) === 1, 'prize split and match XP come from the partnership (defaults 50% and 1)');
}
// 8. Stage 1: history, former partners, the season goal, her requests
{
  const c = oldCareer(8); c.year = 2040; c.week = 10; c.titles = []; A.ptHomeFix(c);
  check(A.ptHistFix(c) === true && c.partner.h.late === 1 && A.ptHistFix(c) === false, 'an older save starts the record once, marked as counted from now');
  A.ptMatch(c, true, 'Open A'); A.ptMatch(c, false, 'Open A'); A.ptMatch(c, true, 'Open B');
  A.ptEvent(c, true, (b) => b || 'Champion'); c.titles.push({ y: 2040, n: 'Open B' });
  const h = c.partner.h;
  check(h.w === 2 && h.l === 1 && h.t === 1 && h.fw === 'Open A, 2040' && h.best === 'Champion', 'matches and events together fill the record: wins, losses, titles, first win, best finish');
  const chem0 = c.partner.chem; A.ptMatch(c); check(c.partner.chem === Math.min(100, chem0 + 3) && h.w === 2, 'a match with no result (older callers) still adds chemistry only');
  c.stage = 'college'; A.ptGoalSet(c, 'dev', 40); check(c.partner.goal.dn === 2 && A.ptGoalNow(c, 40).need === 2, 'develop together: the pair should gain 2 OVR in college (3 in youth, 1 as a pro)');
  A.ptGoalSet(c, 'titles', 40); c.titles.push({ y: 2040, n: 'Open C' });
  const G = A.ptGoalNow(c, 40); check(G.ok && G.now === 1, 'the titles goal counts titles won since it was set');
  A.ptGoalSet(c, 'climb', 40); check(A.ptGoalNow(c, 33).need === 32 && !A.ptGoalNow(c, 33).ok && A.ptGoalNow(c, 32).ok, 'climb: ranked at least a fifth higher (40 needs 32)');
  const ch1 = c.partner.chem; const E = A.ptGoalEnd(c, 30);
  check(E.ok && c.partner.goal === null && c.partner.gl.length === 1 && c.partner.chem === Math.min(100, ch1 + 6) && A.ptGoalEnd(c, 30) === null, 'a goal is settled once at the next pick; a met goal adds 6 chemistry');
  A.ptEndHist(c); const ex = c.exes[0];
  check(ex.wid === c.partner.wid && ex.w === 2 && ex.t === 1 && ex.gm === 1 && ex.gn === 1, 'when the partnership ends it joins the former partners with its record and goals');
  check(A.ptExIn(c, '999-' + ex.wid) === ex && A.ptExIn(c, '998-999') === null && A.ptExIn(c, null) === null, 'a world team holding a former partner is found by its team id');
}
{
  const c = oldCareer(9); c.year = 2040; c.week = 10; A.ptHomeFix(c); A.ptStartHist(c);
  let asked = 0; c.week = 15; A.reseed(3); for (let i = 0; i < 50; i++) asked += A.ptRqDue(c) ? 1 : 0;
  check(asked === 0, 'no request in her first ' + A.PT_RQ.gap + ' weeks together');
  c.week = 16; A.reseed(3); let n = 0; for (let i = 0; i < 2000; i++) n += A.ptRqDue(c) ? 1 : 0;
  check(Math.abs(n / 2000 - A.PT_RQ.share) < 0.03, 'once due, about ' + Math.round(A.PT_RQ.share * 100) + '% of story questions are hers (measured ' + Math.round(n / 20) + '%)');
  A.ptRqAsked(c); A.ptRqYes(c); check(c.partner.rq.n === 1 && c.partner.rq.yes === 1 && !A.ptRqDue(c), 'after a request she waits again');
  c.week = 30; c.pending = { type: 'choice' }; check(!A.ptRqDue(c), 'never while another question is waiting');
  c.pending = null; c.ev = { done: false }; check(!A.ptRqDue(c), 'never during an event');
}
// 9. Stage 2: leaving and asking
{
  const c = oldCareer(10); c.year = 2040; c.week = 10; A.ptHomeFix(c); A.ptStartHist(c); c.partner.chem = 60;
  const lo = A.cmOvr(A.ptSheet(c));
  check(A.ptLeaveWhy(c, lo).length === 0, 'no reason to leave: level, results and chemistry all fine');
  check(A.ptLeaveWhy(c, lo - 6)[0] === 'ahead', 'she is ' + A.PT_LEAVE.ahead + ' OVR ahead of Lily: a reason');
  c.partner.h.sw = 2; c.partner.h.sl = 7; check(A.ptLeaveWhy(c, lo).length === 0, 'too few matches to judge results');
  c.partner.h.sl = 8; check(A.ptLeaveWhy(c, lo)[0] === 'results', 'under ' + Math.round(A.PT_LEAVE.winp * 100) + '% wins over ' + A.PT_LEAVE.minM + '+ matches since the pick: a reason');
  A.ptNewSeason(c); check(A.ptLeaveWhy(c, lo).length === 0, 'a kept partner starts the new season with a clean record');
  c.partner.chem = 20; check(A.ptLeaveWhy(c, lo)[0] === 'chem', 'low chemistry: a reason');
  check(!A.ptLeaveDue(c, 3) && !A.ptLeaveDue(c, 9), 'never checked with fewer than ' + A.PT_LEAVE.wMin + ' or more than ' + A.PT_LEAVE.wMax + ' weeks to the pick (the warning always comes 4+ weeks ahead)');
  check(A.ptLeaveDue(c, 6) && (c.week++, !A.ptLeaveDue(c, 5)), 'checked once per pick (a week later the same pick is not checked again)');
  check(A.ptLeaving(c, lo) === false, 'without a warning she never leaves');
  A.reseed(4); let warned = 0; for (let i = 0; i < 4000; i++) { c.partner.lv = null; if (A.ptLeaveRoll(c, ['chem'])) warned++; }
  check(Math.abs(warned / 4000 - A.PT_LEAVE.each) < 0.03, 'one reason: she raises it about ' + Math.round(A.PT_LEAVE.each * 100) + '% of the time (measured ' + Math.round(warned / 40) + '%)');
  check(!A.ptLeaveRoll(c, []), 'no reason: no warning');
  c.partner.lv = { why: 'chem', st: 'go' }; c.partner.chem = 90; check(A.ptLeaving(c, lo), 'Wish her well: she leaves even if things got better');
  c.partner.lv = { why: 'chem', st: 'warn' }; check(!A.ptLeaving(c, lo), 'her reason is gone by the pick: she stays');
  c.partner.chem = 20; c.partner.lv = { why: 'chem', st: 'warn' }; check(A.ptLeaving(c, lo), 'no answer and her reason holds: she leaves');
  A.reseed(5); let stay = 0; for (let i = 0; i < 4000; i++) { c.partner.lv = { why: 'chem', st: 'talk' }; if (!A.ptLeaving(c, lo)) stay++; }
  check(Math.abs(stay / 4000 - A.ptLeaveStay(c)) < 0.03, 'after a talk she may stay anyway: ' + Math.round(A.ptLeaveStay(c) * 100) + '% at chemistry 20 (measured ' + Math.round(stay / 40) + '%)');
}
{
  const o = (d, fr, fit, mate) => A.ptAskOdds(d, fr, fit, mate).p;
  check(o(-4, 0.9, 'poor', 3) === 1 && o(-6, 1, 'good', 0) === 1, 'a player 4+ below Lily always says yes (Lily is never left without a partner)');
  check(o(8, 0.5, 'good', 0) < o(2, 0.5, 'good', 0) && o(2, 0.5, 'good', 0) < o(0, 0.5, 'good', 0), 'the further above Lily, the less likely');
  check(o(3, 0.05, 'good', 0) > o(3, 0.6, 'good', 0), 'a higher ranking helps');
  check(o(3, 0.5, 'great', 0) > o(3, 0.5, 'good', 0) && o(3, 0.5, 'good', 0) > o(3, 0.5, 'poor', 0), 'a better fit helps');
  check(o(3, 0.5, 'good', 3) < o(3, 0.5, 'good', 0), 'a settled partner of her own makes her less likely');
  const all = []; for (let d = -3; d <= 12; d++) for (const fr of [0, 0.5, 1]) all.push(o(d, fr, 'poor', 5), o(d, fr, 'great', 0));
  check(all.every((p) => p >= A.PT_ASK.lo && p <= A.PT_ASK.hi), 'odds always between ' + A.PT_ASK.lo + ' and ' + A.PT_ASK.hi + ' above that');
}
// 10. the team coach
{
  const c = oldCareer(11); c.year = 2050; c.week = 20; A.ptHomeFix(c); c.partner.chem = 40;
  check(!A.ptCoach(c) && A.ptCoachFee(c, 10000) === 0, 'no coach: no fee');
  A.ptCoachSet(c, true); check(A.ptCoach(c) && c.partner.tc.y === 2050, 'hired: saved on the partnership (she goes when the partnership ends)');
  check(A.ptCoachFee(c, 10000) === 10000 * A.PT_COACH.fee && A.ptCoachFee(c, 0) === 0, 'her fee is ' + Math.round(A.PT_COACH.fee * 100) + '% of Lily\'s prize, nothing when there is none');
  A.ptChem(c, 2); check(Math.abs(c.partner.chem - (40 + 2 * A.PT_COACH.chem)) < 1e-9, 'chemistry gains are ' + A.PT_COACH.chem + 'x');
  A.ptChem(c, -4); check(Math.abs(c.partner.chem - (40 + 2 * A.PT_COACH.chem - 4)) < 1e-9, 'chemistry losses are not changed');
  c.partner.chem = 50; const s1 = A.ptLeaveStay(c); A.ptCoachSet(c, false); const s0 = A.ptLeaveStay(c);
  check(Math.abs(s1 - s0 - A.PT_COACH.talk) < 1e-9 && !A.ptCoach(c), 'after a talk about leaving she stays ' + Math.round(A.PT_COACH.talk * 100) + ' points more often with a coach; letting the coach go ends it');
}
// 11. asking her to work on a skill
{
  const mk0 = () => { const c = oldCareer(12); c.year = 2050; c.week = 20; c.age = 20; c.stage = 'college'; A.ptHomeFix(c); c.partner.growth = 'rising'; c.partner.chem = 40; c.s = Object.fromEntries(A.SK.map((k) => [k, 70])); A.ptView(c).s && Object.keys(A.ptView(c).s).forEach((k) => { A.ptSheet(c)[k] = 50; }); return c; };
  const base = mk0(), mk = () => clone(base);   // one world, copied (making a world is the slow part)
  const c = mk();
  check(A.ptFocusCan(c) && Math.abs(A.ptFocusOdds(c) - (A.PT_FOCUS.p0 + 40 / A.PT_FOCUS.pc)) < 1e-9, 'she can be asked; odds ' + Math.round(A.ptFocusOdds(c) * 100) + '% at chemistry 40');
  c.partner.tc = { y: 2050 }; check(Math.abs(A.ptFocusOdds(c) - (A.PT_FOCUS.p0 + 40 / A.PT_FOCUS.pc + A.PT_FOCUS.coach)) < 1e-9, 'a team coach makes a yes more likely'); c.partner.tc = null;
  let yes = 0, n = 1000; const C3 = []; for (let i = 0; i < n; i++) C3.push(mk()); A.reseed(21); C3.forEach((d) => { if (A.ptFocusAsk(d, 'pass')) yes++; });   // oldCareer reseeds, so make them all first
  check(Math.abs(yes / n - A.ptFocusOdds(c)) < 0.045, 'she says yes at those odds (measured ' + Math.round(yes / n * 100) + '%)');
  // a no: wait, then ask again
  const E3 = []; for (let i = 0; i < 20; i++) { const e = mk(); e.partner.chem = 0; E3.push(e); } A.reseed(1); let said = true; for (let i = 0; i < 20 && said; i++) { const e = E3[i]; said = A.ptFocusAsk(e, 'pass'); if (!said) { check(!A.ptFocusCan(e) && A.ptFocusWait(e) === A.PT_FOCUS.wait, 'after a no Lily waits ' + A.PT_FOCUS.wait + ' weeks'); e.week += A.PT_FOCUS.wait; check(A.ptFocusCan(e), 'then she can ask again'); } }
  // a yes: twice the XP in that skill, less in the others, for PT_FOCUS.wk weeks
  const a = mk(), b = mk(); a.partner.fo = { k: 'set', until: 2050 * 52 + 20 + A.PT_FOCUS.wk };
  A.reseed(9); A.ptWeek(a); A.reseed(9); A.ptWeek(b);
  const xa = A.ptView(a).xp, xb = A.ptView(b).xp;
  check(Math.abs(xa.set - xb.set * A.PT_FOCUS.on) < 1e-9 && Math.abs(xa.pass - xb.pass * A.PT_FOCUS.off) < 1e-9, 'a focus week: ' + A.PT_FOCUS.on + 'x XP in that skill, ' + A.PT_FOCUS.off + 'x in the others');
  check(!A.ptFocusCan(a) && A.ptFocusLeft(a) === A.PT_FOCUS.wk, 'while she works on it, Lily can\'t ask for another');
  a.week += A.PT_FOCUS.wk; check(A.ptFocus(a) === null && A.ptFocusCan(a), 'after ' + A.PT_FOCUS.wk + ' weeks it ends');
  const p = mk(); p.partner.growth = 'peaked'; check(!A.ptFocusCan(p) && !A.ptFocusAsk(p, 'set'), 'a peaked partner no longer improves: nothing to ask');
}
// 12. training days with her partner
{
  const c = oldCareer(12); c.stage = 'pro'; A.ptHomeFix(c);
  // a week plan in cmDayPlan's shape: six training days, Saturday an event, Sunday off
  const day = (a) => ({ a: a, ev: '', h: a.reduce((s, x) => s + x[1], 0) });
  const D = [day([['pass', 2], ['serve', 1]]), day([['hit', 3]]), day([['set', 1], ['str', 1]]), day([['serve', 2]]), day([['def', 2.5]]), { a: [], ev: 'Open', h: 0 }, day([['rec', 1]])];
  const cap = A.PT_SH.cap.pro, S = A.ptShareDays(c, D), on = S.map((v, i) => v ? i : -1).filter((i) => i >= 0);
  check(on.length === cap && on.join() === [1, 4, 0].slice(0, cap).sort().join(), 'auto: her ' + cap + ' days are the ones with the most together-skill hours (' + on.join(',') + ')');
  c.wkP = [false, false, true, true, false, true, true];
  check(A.ptShareDays(c, D).map((v, i) => v ? i : -1).filter((i) => i >= 0).join() === '2', 'the player\'s days count only when there is passing, setting, hitting, defense or blocking (not serving, the event or rest)');
  c.wkP = [true, true, true, false, true, false, false];
  check(A.ptShareDays(c, D).filter(Boolean).length === cap, 'never more days than her schedule allows (' + cap + ')');
  c.wkP = [true, true, false, false, true, false, false]; const X = A.ptShareX(c, D);
  const solo = A.PT_SH.solo, both = A.PT_SH.on;
  check(Math.abs(X.pass - both) < 1e-9 && Math.abs(X.hit - both) < 1e-9 && Math.abs(X.set - solo) < 1e-9, 'together-skills: ' + both + 'x on her days, ' + solo + 'x alone');
  check(X.serve == null && X.mental == null && X.str == null, 'serving, mental and body work are not changed');
  c.wkP = null; const X2 = A.ptShareX(c, [day([['pass', 2]]), day([['pass', 2]]), day([]), day([]), day([]), day([]), day([])]);
  check(Math.abs(X2.pass - both) < 1e-9, 'when all her days fit in her schedule, auto takes them all');
  const n = clone(c); n.partner = null; check(Object.keys(A.ptShareX(n, D)).length === 0, 'with no partner nothing changes');
  const sub = clone(c); sub.partner.sub = true; check(Object.keys(A.ptShareX(sub, D)).length === 0 && A.ptShareCap(sub) === 0, 'a stand-in partner changes nothing');
  check(A.ptShareCap(Object.assign(clone(c), { stage: 'youth' })) === A.PT_SH.cap.youth && A.ptShareCap(Object.assign(clone(c), { stage: 'college' })) === A.PT_SH.cap.college, 'her schedule: ' + A.PT_SH.cap.youth + ' days in youth, ' + A.PT_SH.cap.college + ' in college, ' + cap + ' as a pro');
}
// 7. who she is is read only through src/30a
{
  const allowed = { '30a-partner.js': 1, '37-bare-career-match-xp.js': 1 };   // Bare's frozen career has its own partners
  const bad = [];
  fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js') && !allowed[f]).forEach((f) => {
    src(f).split('\n').forEach((line, i) => {
      if (/\bpartner\.(name|look|s|arch|xp|bd)\b/.test(line) && !/before Stage 0/.test(line)) bad.push(f + ':' + (i + 1));
    });
  });
  check(bad.length === 0, 'no other part reads her name, look, sheet, archetype, XP or body from c.partner' + (bad.length ? ': ' + bad.join(', ') : ''));
}

console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\nAll partner checks passed.');
process.exit(fails.length ? 1 : 0);
