// Lily's partner rules on their own (src/30a-partner.js), in plain Node: no browser, no page.
//  1. The part loads and runs with only the world (src/17) and the shared helpers it names in PT_NEEDS.
//  2. One home (docs/partners.md, Stage 0): an older save's partner moves onto her world player once. Who she is
//     (name, look, archetype, skill sheet and its XP, body) lives there; the career keeps only the partnership.
//     Reading her gives exactly what the old save held, and a second repair changes nothing.
//  3. A partner with no world player keeps everything where it was (only her personality is saved).
//  4. Reading her never changes the save, except through her own skill sheet and look (training, the Wardrobe).
//  5. Leaving Lily: her sheet, XP and body go; her name and look stay with the world player.
//  6. Her weekly training is unchanged since Stage 0; chemistry follows the Stage 3 rules (section 13) and nothing while Lily is hurt;
//     her training follows the same XP rule as before Stage 0, dice for dice.
//  7. No other part of the game reads who she is straight from c.partner (it would miss the world player).
//  8. Stage 1: the partnership's record and former partners, the season goal, and her requests (when they come, what they cost).
// 11. Stage 4 part: asking her to work on a skill (odds, waiting after a no, twice the XP there, a little less elsewhere).
// 10. Stage 4 part: the team coach (share of prize money, faster chemistry gains only, help after a talk).
// 13. Stage 3: chemistry in three parts (old saves carry over, equal parts play as one number did, each part rises and falls) and court side.
// 12. Stage 4 part: training with her partner by skill (the cap, auto skills, the player's checks, faster together-skills, the rest unchanged).
// 15. Round 2, Stage 5 (docs/rivals.md): Lily's type (chosen once), click and clash (where chemistry starts, how fast it moves),
//     named steps (three a part, each told once), the moods retired.
// 14. Round 2, Stage 2 (docs/rivals.md): a scene at each chemistry level, her own story once a season, no dice, fair answers, no extra questions.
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
  ${src('10-core-abilities-tooltips.js').match(/function srng\(seed\) \{[^\n]*\}/)[0]}
  ${src('18b-shared-helpers.js').match(/function cmOvr\(s\) \{[^\n]*\}/)[0]}
  ${src('30-lily-career.js').match(/function cmNeed\(v\) \{[^\n]*\}/)[0]}
  ${src('30-lily-career.js').match(/function cmAgeMult\(a\) \{[^\n]*\}/)[0]}
`;
function load() {
  const ctx = vm.createContext({});
  const names = ['ptHome', 'ptView', 'ptSheet', 'ptFirst', 'ptMove', 'ptDrop', 'ptHomeFix', 'ptChem', 'ptMatch', 'ptWeek', 'ptGrow', 'ptKeep', 'ptAge', 'ptOverFix', 'ptSplit', 'ptXpm', 'cmTraitOf', 'cmFit', 'ptStartHist', 'ptHistFix', 'ptEndHist', 'ptEx', 'ptExIn', 'ptEvent', 'ptGoalSet', 'ptGoalNow', 'ptGoalEnd', 'ptRqDue', 'ptRqAsked', 'ptRqYes', 'PT_RQ', 'PT_GOALS', 'ptLeaveWhy', 'ptLeaveDue', 'ptLeaveRoll', 'ptLeaving', 'ptLeaveStay', 'ptNewSeason', 'ptAskOdds', 'PT_LEAVE', 'PT_ASK', 'ptCoach', 'ptCoachSet', 'ptCoachFee', 'PT_COACH', 'ptFocus', 'ptFocusLeft', 'ptFocusOdds', 'ptFocusWait', 'ptFocusCan', 'ptFocusAsk', 'PT_FOCUS', 'PT_SH', 'PT_CP', 'PT_SIDE', 'ptCp', 'ptCpFix', 'ptChemP', 'ptMatchFx', 'ptSides', 'ptSideSet', 'ptSideFx', 'ptSideMatch', 'ptPrefOf', 'ptLilySide0', 'ptPartSide0', 'ptAbsW', 'ptShareCap', 'ptShareSk', 'ptShareSet', 'ptShareDays', 'ptShareX', 'PT_NEEDS', 'PT_CHEM', 'CM_PGROW', 'wdNew', 'wdById', 'wdAdd', 'wdLilyPair', 'wdLilyRelease', 'reseed', 'rnd', 'oneOf', 'SK', 'clamp', 'cmOvr', 'cmNeed', 'cmAgeMult'];
  const more = ['PT_STEP', 'ptStepN', 'ptStepV', 'ptSteps', 'ptStepFx', 'ptStepUp', 'ptStepFix', 'ptLilyPs', 'ptLilyPsSet', 'ptPsOf', 'ptPsK', 'ptFitK', 'ptFit', 'ptStartChem', 'PT_SAY', 'PS_FIT', 'psOf', 'psFit', 'psType', 'ptCp', 'ptChemP', 'ptFxOf', 'PT_LV', 'PT_OWN', 'ptReal', 'ptSceneDue', 'ptSceneSeen', 'ptOwnKinds', 'ptOwnDue', 'ptOwnAsked', 'ptOwnAnswer', 'ptOwnEnds', 'PT_SCENE', 'PT_SCENE_O', 'PT_OWN_T', 'cmSceneQ', 'cmOwnQ', 'cmOwnEndT', 'PS_TYPES', 'dice'];
  const STORY = '\nfunction rvPs() { return null; }\nvar __n = 0, __r0 = rnd; rnd = function () { __n++; return __r0(); }; function dice() { return __n; }\n' + src('31a-partner-story.js');   // the words (src/31a) need only her type
  vm.runInContext('(function () {' + HELPERS + src('17-world.js') + '\n' + src('18-full-player.js') + '\n' + src('18a-personality.js') + '\n' + src('30a-partner.js') + STORY + '\nthis.api = {' + names.concat(more).map((n) => n + ': ' + n).join(', ') + '};\n}).call(this);', ctx, { filename: 'partners' });
  return ctx.api;
}
let A;
try { A = load(); check(true, 'src/30a-partner.js loads in plain Node with the world and its named helpers'); } catch (e) { check(false, 'loads in plain Node: ' + e.message); process.exit(1); }
check(JSON.stringify(A.PT_NEEDS) === JSON.stringify(['SK', 'clamp', 'rnd', 'oneOf', 'hashN', 'cmOvr', 'cmNeed', 'cmAgeMult', 'fpDrop', 'psOf', 'psFit', 'psType', 'PS_FIT', 'PS_TYPES']), 'PT_NEEDS names exactly the helpers this check provides');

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
  check(A.ptHomeFix(c) === false && c.partner.trait === undefined, 'with no world, nothing moves and no mood is saved (the moods are retired, Round 2 Stage 5)');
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
  A.reseed(77); const ref = clone(o.partner); const c0 = ref.chem || 0; for (let w = 0; w < 60; w++) oldGrow(o, ref); ref.chem = (Math.min(100, c0 + 60 * A.PT_CP.week.com) + Math.min(100, c0 + 60 * A.PT_CP.week.tru) + c0) / 3;
  A.reseed(77); for (let w = 0; w < 60; w++) A.ptWeek(n);
  const v = A.ptView(n);
  check(JSON.stringify(v.s) === JSON.stringify(ref.s) && JSON.stringify(v.xp) === JSON.stringify(ref.xp) && Math.abs(v.chem - ref.chem) < 0.01, growth + ' partner: 60 weeks of training match the rule before Stage 0; chemistry follows Stage 3 (Communication and Trust +' + A.PT_CP.week.com + ' a week, Rhythm only from days together)');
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
  const cp0 = A.ptCp(c); A.ptMatch(c); const cp1 = A.ptCp(c);
  check(Math.abs(cp1.com - Math.min(100, cp0.com + A.PT_CP.match.com)) < 1e-9 && Math.abs(cp1.rhy - Math.min(100, cp0.rhy + A.PT_CP.match.rhy)) < 1e-9 && h.w === 2, 'a match with no result (older callers) still adds chemistry only');
  c.stage = 'college'; A.ptGoalSet(c, 'dev', 40); check(c.partner.goal.dn === 2 && A.ptGoalNow(c, 40).need === 2, 'develop together: the pair should gain 2 OVR in college (3 in youth, 1 as a pro)');
  A.ptGoalSet(c, 'titles', 40); c.titles.push({ y: 2040, n: 'Open C' });
  const G = A.ptGoalNow(c, 40); check(G.ok && G.now === 1, 'the titles goal counts titles won since it was set');
  A.ptGoalSet(c, 'climb', 40); check(A.ptGoalNow(c, 33).need === 32 && !A.ptGoalNow(c, 33).ok && A.ptGoalNow(c, 32).ok, 'climb: ranked at least a fifth higher (40 needs 32)');
  const t1 = A.ptCp(c).tru; const E = A.ptGoalEnd(c, 30);
  check(E.ok && c.partner.goal === null && c.partner.gl.length === 1 && Math.abs(A.ptCp(c).tru - Math.min(100, t1 + 6)) < 1e-9 && A.ptGoalEnd(c, 30) === null, 'a goal is settled once at the next pick; a met goal adds 6 Trust');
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
  const os = (d, st) => A.ptAskOdds(d, 0.5, 'good', 0, st).p;
  check(os(4, 'college') > os(4) && os(4) > os(4, 'pro'), 'a player above Lily says yes more often in college and less often as a pro (re-tune 3B)');
  check(os(-3, 'college') === os(-3) && os(-3, 'pro') === os(-3) && os(0, 'pro') === os(0), 'the stage changes nothing for a player at or below Lily');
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
  A.ptChemP(c, null, 2); check(Math.abs(c.partner.chem - (40 + 2 * A.PT_COACH.chem)) < 1e-9, 'chemistry gains are ' + A.PT_COACH.chem + 'x');
  A.ptChemP(c, null, -4); check(Math.abs(c.partner.chem - (40 + 2 * A.PT_COACH.chem - 4)) < 1e-9, 'chemistry losses are not changed');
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
// 12. training with her partner, by skill (Eli, Dec 15: 5A, 6A)
{
  const c = oldCareer(12); c.stage = 'pro'; A.ptHomeFix(c);
  const day = (a) => ({ a: a, ev: '', h: a.reduce((s, x) => s + x[1], 0) });
  const D = [day([['pass', 2], ['serve', 1]]), day([['hit', 3]]), day([['set', 1], ['str', 1]]), day([['serve', 2]]), day([['def', 2.5]]), { a: [], ev: 'Open', h: 0 }, day([['rec', 1]])];
  c.tr = { serve: 3, pass: 2, set: 1, hit: 3, block: 0, def: 2.5, mental: 0, str: 1, plyo: 0, cond: 0, sand: 0, rec: 1 };
  const cap = A.PT_SH.cap.pro, on = () => A.PT_SH.sk.filter((k) => A.ptShareSk(c)[k]).join();
  c.ptK = null;
  check(on() === 'pass,set,hit,def', 'auto: the ' + cap + ' together-skills with the most hours (' + on() + ')');
  c.ptK = ['hit'];
  check(on() === 'hit' && A.ptShareDays(c, D).map((v, i) => v ? i : -1).filter((i) => i >= 0).join() === '1', "the player's checks; a day together is a day that trains a checked skill (not the event or rest)");
  check(A.ptShareSet(c, 'serve') === false && A.ptShareSet(c, 'str') === false, 'serving and body work have no check');
  ['pass', 'set', 'def'].forEach((k) => A.ptShareSet(c, k));
  check(Object.keys(A.ptShareSk(c)).length === cap && A.ptShareSet(c, 'block') === false, 'never more skills than her schedule allows (' + cap + ')');
  check(A.ptShareSet(c, 'pass') === true && !A.ptShareSk(c).pass, 'a check comes off again');
  c.ptK = ['pass', 'hit']; const X = A.ptShareX(c, D);
  const solo = A.PT_SH.solo, both = A.PT_SH.on;
  check(Math.abs(X.pass - both) < 1e-9 && Math.abs(X.hit - both) < 1e-9 && Math.abs(X.set - solo) < 1e-9 && Math.abs(X.block - solo) < 1e-9, 'together-skills: ' + both + 'x checked, ' + solo + 'x alone');
  check(X.serve == null && X.mental == null && X.str == null, 'serving, mental and body work are not changed');
  const n = clone(c); n.partner = null; check(Object.keys(A.ptShareX(n, D)).length === 0 && A.ptShareSet(n, 'pass') === false, 'with no partner nothing changes');
  const sub = clone(c); sub.partner.sub = true; check(Object.keys(A.ptShareX(sub, D)).length === 0 && A.ptShareCap(sub) === 0, 'a stand-in partner changes nothing');
  check(A.ptShareCap(Object.assign(clone(c), { stage: 'youth' })) === 2 && A.ptShareCap(Object.assign(clone(c), { stage: 'college' })) === 3 && cap === 4, 'her schedule: 2 skills in youth, 3 in college, 4 as a pro');
}
// 13. Stage 3: three chemistry parts and court side
{
  const c = oldCareer(13); c.year = 2050; c.week = 20; A.ptHomeFix(c); c.partner.chem = 57; delete c.partner.cp;
  const snap = JSON.stringify(c); const P0 = A.ptCp(c); A.ptSides(c); A.ptMatchFx(c, 0, false);
  check(P0.com === 57 && P0.tru === 57 && P0.rhy === 57 && JSON.stringify(c) === snap, 'an older save reads its one chemistry number as all three parts, and reading changes nothing');
  check(A.ptCpFix(c) === true && c.partner.cp.tru === 57 && (c.sideP === 'L' || c.sideP === 'R') && A.ptCpFix(c) === false, 'the repair saves the parts and Lily\'s side once');
  // equal parts play as one chemistry number did before steps, at the value of the step they stand on (Round 2, Stage 5:
  // steps cut the smooth rule, they add nothing): under 30 as 0 did, 30 to 59 as 33, 60 to 89 as 67, 90 and up as 100
  const old = (x, fit) => { const fb = fit + Math.floor(x / 25); return { mental: fb, set: Math.round(fb * 0.75), pass: Math.round(fb * 0.5), hit: 0 }; };
  const stepV = (x) => (x >= 90 ? 100 : x >= 60 ? 67 : x >= 30 ? 33 : 0);
  let same = true;
  for (const x of [0, 10, 24, 29.9, 30, 40, 49.5, 59.9, 60, 77, 89.9, 90, 100]) for (const fit of [-4, 0, 4]) {
    const d = clone(c); d.partner.cp = { com: x, tru: x, rhy: x }; d.partner.chem = x; d.partner.cf = { l: 100, p: 100 };
    const F = A.ptMatchFx(d, fit, false), o = old(stepV(x), fit);
    if (F.com !== stepV(x) || F.p.some((q) => JSON.stringify(q) !== JSON.stringify(o))) same = false;
  }
  check(same, 'a pair with all three parts equal (and settled on their sides) gets the old chemistry and fit effects at its step: nothing under 30, and from 90 exactly what 100 gave');
  const F2 = A.ptMatchFx(Object.assign(clone(c), { partner: Object.assign(clone(c.partner), { cp: { com: 80, tru: 10, rhy: 50 } }) }), 0, false);
  check(F2.com === 67 && F2.p[0].mental === 0 && F2.p[0].set === Math.round(1 * 0.75) && F2.p[0].pass === Math.round(2 * 0.5), 'each part drives its own effect: Communication the calls and receive, Trust morale, Rhythm the set');
  const FS = A.ptMatchFx(c, 4, true); check(FS.com === 0 && FS.p.every((q) => !q.mental && !q.set && !q.pass && !q.hit), 'a stand-in partner gets no chemistry, fit or side effects');
  // rises and falls
  const m = clone(c); m.partner.cp = { com: 40, tru: 40, rhy: 40 }; m.partner.ls = 0;
  A.ptMatch(m, true); let Q = A.ptCp(m);
  check(Q.com === 40 + A.PT_CP.match.com && Q.rhy === 40 + A.PT_CP.match.rhy && Q.tru === 40 + A.PT_CP.match.win, 'a win: Communication +' + A.PT_CP.match.com + ', Rhythm +' + A.PT_CP.match.rhy + ', Trust +' + A.PT_CP.match.win);
  A.ptMatch(m, false); A.ptMatch(m, false); const t2 = A.ptCp(m).tru; A.ptMatch(m, false);
  check(Math.abs(A.ptCp(m).tru - (t2 + A.PT_CP.match.loss + A.PT_CP.runFall)) < 1e-9, 'from the ' + A.PT_CP.run + 'rd loss in a row, Trust falls');
  check(Math.abs(m.partner.chem - (A.ptCp(m).com + A.ptCp(m).tru + A.ptCp(m).rhy) / 3) < 0.01, 'the chemistry the rest of the game reads is the average of the three');
  const w = clone(c); w.partner.cp = { com: 40, tru: 40, rhy: 40 }; w.partner.lm = A.ptAbsW(w); w.inj = 0;
  A.ptWeek(w, 3); check(Math.abs(A.ptCp(w).rhy - (40 + 3 * A.PT_CP.day)) < 1e-9, 'three training days together: Rhythm +' + (3 * A.PT_CP.day).toFixed(1));
  A.ptWeek(w, 0); check(Math.abs(A.ptCp(w).rhy - (40 + 3 * A.PT_CP.day + A.PT_CP.apart)) < 1e-9, 'a training week apart: Rhythm fades');
  const r0 = A.ptCp(w).rhy; A.ptWeek(w, null); check(A.ptCp(w).rhy === r0, 'an event week leaves Rhythm alone');
  const com0 = A.ptCp(w).com; w.week += A.PT_CP.rust; A.ptWeek(w, null);
  check(Math.abs(A.ptCp(w).com - (com0 + A.PT_CP.week.com + A.PT_CP.rustFall)) < 1e-9, A.PT_CP.rust + ' weeks without a match together: Communication rusts');
  const gm = clone(c); gm.partner.cp = { com: 40, tru: 40, rhy: 40 }; A.ptGoalSet(gm, 'titles', 40); A.ptGoalEnd(gm, 40);
  check(A.ptCp(gm).tru === 40 + A.PT_CP.goalMiss, 'a missed season goal costs Trust');
  // court side
  const sd = clone(c); sd.partner.cf = {};
  check(A.ptPrefOf('w12') === A.ptPrefOf('w12') && ['L', 'R'].includes(A.ptPartSide0(sd)), 'each player has a fixed preferred side');
  const S0 = A.ptSides(sd); check(S0.l === sd.sideP && !S0.lo && S0.p !== S0.l, 'Lily plays her own side unless the pair chooses otherwise');
  A.ptSideSet(sd, sd.sideP === 'L' ? 'R' : 'L'); const S1 = A.ptSides(sd);
  check(S1.lo && A.ptSideFx(sd)[0] === A.PT_SIDE.max, 'switched: Lily is on her off side and loses ' + A.PT_SIDE.max + ' in passing and hitting');
  const F3 = A.ptMatchFx(sd, 0, false); check(F3.p[0].hit === -A.PT_SIDE.max && F3.p[0].pass === Math.round(Math.floor(57 / 25) * 0.5) - A.PT_SIDE.max, 'the off-side cost reaches the match');
  for (let i = 0; i < 13; i++) A.ptMatch(sd, true);
  check(sd.partner.cf.l === 13 * A.PT_SIDE.cf && A.ptSideFx(sd)[0] < A.PT_SIDE.max, 'comfort builds with matches there (' + sd.partner.cf.l + '%): the cost shrinks');
  for (let i = 0; i < 20; i++) A.ptMatch(sd, true); check(A.ptSideFx(sd)[0] === 0, 'fully comfortable: no cost');
  const pr = A.ptSides(sd); check(pr.po === (pr.p !== A.ptPartSide0(sd)), 'her partner\'s side is the other one, off side when it isn\'t hers');
}
// 14. Round 2, Stage 2 (docs/rivals.md): her scenes and her own story
{
  const mk = (chem) => ({ year: 2044, week: 20, age: 20, stage: 'college', s: { serve: 50, pass: 50, set: 50, hit: 50, block: 50, def: 50, mental: 50 },
    partner: { name: 'Ava Carter', chem, cp: { com: chem, tru: chem, rhy: chem }, h: { y0: 2044, w0: 2, w: 0, l: 0, sw: 0, sl: 0, t: 0 } } });
  const c = mk(10), d0 = A.dice();
  check(A.ptSceneDue(c) === 0, 'no scene below the first chemistry level (' + A.PT_LV.join(', ') + ')');
  c.partner.chem = 95;
  check(A.ptSceneDue(c) === 1, 'the scenes come in order, the first one first, even when chemistry is already high');
  A.ptSceneSeen(c);
  check(A.ptSceneDue(c) === 0 && c.partner.sc === 1, 'never two in a row: the next waits ' + A.PT_OWN.gap + ' weeks');
  c.week += A.PT_OWN.gap; check(A.ptSceneDue(c) === 2, 'then the second');
  A.ptSceneSeen(c); c.week += A.PT_OWN.gap; A.ptSceneSeen(c); c.week += 30;
  check(A.ptSceneDue(c) === 0 && c.partner.sc === A.PT_LV.length, 'one scene a level, then no more with this partner');
  const two = mk(95); two.scn = ['gl1'];
  check(A.ptSceneSeen(two, 'gl1') === false && two.partner.sc === 1 && two.partner.sat == null && A.ptSceneSeen(two, 'gl2') === true && two.scn.join() === 'gl1,gl2' && two.partner.sat != null, 'a scene Lily already had with an earlier partner of the same type is passed over without a question');
  const sub = mk(95); sub.partner.sub = 1; const none = mk(95); none.partner = null; const pend = mk(95); pend.pending = { type: 'x' };
  check(A.ptSceneDue(sub) === 0 && A.ptSceneDue(none) === 0 && A.ptSceneDue(pend) === 0 && A.ptOwnDue(sub) === null && A.ptOwnDue(none) === null, 'none with a stand-in, without a partner, or while something else waits');
  // her own story
  const o = mk(50); o.partner.sc = 3;
  const k1 = A.ptOwnDue(o);
  check(A.PT_OWN.k.includes(k1) && k1 !== 'slump' && A.ptOwnDue(o) === k1, 'her own story: the same career and year always give the same one (' + k1 + '), and no slump without one');
  A.ptOwnAsked(o, k1);
  check(A.ptOwnDue(o) === null && A.ptOwnEnds(o) === null, 'one a season, and no ending before Lily answers');
  A.ptOwnAnswer(o, 1); A.ptOwnAnswer(o, 0);
  check(o.partner.own.a === 1 && A.ptOwnEnds(o) === null, 'her first answer stands; the ending waits ' + A.PT_OWN.end + ' weeks');
  o.week += A.PT_OWN.end; const e1 = A.ptOwnEnds(o);
  check(e1 && e1.k === k1 && e1.done === 1 && A.ptOwnEnds(o) === null, 'the ending is told once');
  const line = A.cmOwnEndT(o, e1); check(/^Ava/.test(line) && line.indexOf('{n}') < 0, 'its line names her ("' + line + '")');
  const np = clone(o); np.partner = mk(50).partner; check(A.ptOwnDue(np) === null, 'a new partner in the same year brings no second story');
  o.year++; o.week = 20; const k2 = A.ptOwnDue(o);
  check(k2 && k2 !== k1, 'next season\'s story is another kind (' + k2 + ')');
  const sl = mk(50); sl.partner.h.sw = 2; sl.partner.h.sl = 6;
  check(A.ptOwnDue(sl) === 'slump', 'a real slump (2 wins in 8 since the pick) comes first');
  const lv = mk(50); lv.partner.lv = { why: 'chem', st: 'warn' };
  check(A.ptOwnDue(lv) === null, 'no story of her own while she is thinking of leaving');
  const off = mk(50); A.ptOwnAsked(off, 'offer'); A.ptOwnAnswer(off, 0); off.partner.lv = { why: 'chem', st: 'talk' };
  check(/hasn't answered/.test(A.cmOwnEndT(off, off.partner.own)), 'an offer stays open while she is thinking of leaving');
  check(A.dice() === d0, 'scenes and her own story draw no dice');
  // the words
  const types = A.PS_TYPES.map((T) => T.k);
  check(types.every((k) => A.PT_SCENE[k] && A.PT_SCENE[k].length === A.PT_LV.length && A.PT_SCENE[k].every((t) => t && t.length < 140)) && Object.keys(A.PT_SCENE).length === types.length, 'every personality type has a short scene for every level');
  const all = [].concat.apply([], A.PT_SCENE_O).concat([].concat.apply([], A.PT_OWN.k.map((k) => A.PT_OWN_T[k].o)));
  check(A.PT_SCENE_O.length === A.PT_LV.length && all.length === (A.PT_LV.length + A.PT_OWN.k.length) * 2 && all.every((x) => x[1].ch >= 2 && !x[1].inj && !(x[1].m < 0)), 'every scene and story has two fair answers: each builds Trust, none is a trap');
  check(A.PT_SCENE_O.concat(A.PT_OWN.k.map((k) => A.PT_OWN_T[k].o)).every((O) => O[0][1].ch > O[1][1].ch && (O[1][1].e > (O[0][1].e || 0) || O[1][1].x)), 'the first answer builds more Trust; the second gives Lily something instead');
  check(A.PT_OWN.k.every((k) => A.PT_OWN_T[k].end.length === 2 && A.PT_OWN_T[k].o[0][1].own === 0 && A.PT_OWN_T[k].o[1][1].own === 1), 'every story has an ending for each answer');
  const q = A.cmSceneQ(mk(95), 2), q2 = A.cmOwnQ(mk(50), 'goal');
  check(q.w === 'Partner' && q.o.length === 2 && q.ng === 1 && q2.o.length === 2 && q2.k === 43, 'they are asked as her partner\'s question');
  // asked only through the weekly story question, so a career gets no extra questions
  const callers = [];
  fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js')).forEach((f) => { src(f).split('\n').forEach((ln, i) => { if (/\b(cmSceneQ|cmOwnQ)\(c, /.test(ln) && !/^\s*function (cmSceneQ|cmOwnQ)\b/.test(ln)) callers.push(f + ':' + (i + 1)); }); });
  const cm = src('31-practice-story-body-ui.js'), body = cm.slice(cm.indexOf('function cmChoiceMaybe()'), cm.indexOf('function cmApplyFx'));
  check(callers.length === 2 && callers.every((x) => /^31-practice/.test(x)) && /cmSceneQ\(c, sc\)/.test(body) && /cmOwnQ\(c, ok\)/.test(body) && body.indexOf('rnd() > 0.13') < body.indexOf('ptSceneDue'), 'scenes and her story are asked only in place of a weekly story question (' + callers.join(', ') + ')');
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

// 15. Round 2, Stage 5: Lily's type, click and clash, named steps
{
  const mk = (seed) => { const c = oldCareer(seed); A.ptHomeFix(c); c.year = 2044; c.week = 20; c.partner.h = { y0: 2044, w0: 1, w: 0, l: 0, t: 0 }; return c; };
  const S0 = [31, 32, 33, 34, 35, 36, 37, 38, 39, 40].find((sd) => { const k = A.ptPsK(mk(sd)); return A.PS_TYPES.some((T) => A.psFit(T.k, k) === -1); });   // a partner whose type has a clash (Glue has none)
  const c = mk(S0), pk = A.ptPsK(c), wp = c.world.P.find((p) => p.i === c.partner.wid);
  check(pk === A.psOf(c.world, wp).k, 'her partner\'s type is her world player\'s');
  check(A.ptLilyPs(c) === null && A.ptFit(c) === 0, 'until Lily\'s type is chosen every match-up is neutral');
  const clickK = A.PS_TYPES.map((T) => T.k).find((k) => A.psFit(k, pk) === 1), clashK = A.PS_TYPES.map((T) => T.k).find((k) => A.psFit(k, pk) === -1);
  check(A.ptLilyPsSet(c, 'nope') === false && A.ptLilyPs(c) === null, 'a type that does not exist is not taken');
  check(A.ptLilyPsSet(c, clickK) === true && c.pty === clickK && A.ptFit(c) === 1, 'Lily\'s type is saved on the career (c.pty), and a neighbor on the ring clicks');
  check(A.ptLilyPsSet(c, 'gl') === false && c.pty === clickK, 'it is chosen once: a second choice changes nothing');
  { const d = mk(S0); d.partner.sub = 1; d.pty = clickK; check(A.ptFit(d) === 0, 'a stand-in is always neutral'); }
  // where chemistry starts
  const start = (pty) => { const d = mk(S0); if (pty) d.pty = pty; A.ptStartChem(d); return d.partner; };
  const s1 = start(clickK), s0 = start(null), F = A.PS_FIT;
  check(JSON.stringify(s1.cp) === JSON.stringify(F['1'].cp) && JSON.stringify(s0.cp) === JSON.stringify(F['0'].cp), 'a new partnership starts where the match-up puts it (the numbers Coach Mode\'s pairs use)');
  check(Math.abs(s1.chem - (F['1'].cp.com + F['1'].cp.tru + F['1'].cp.rhy) / 3) < 0.01 && JSON.stringify(s1.sn) === JSON.stringify({ com: 0, tru: 1, rhy: 0 }), 'chemistry is their average, and a step she starts on is not news');
  { const s2 = start(clashK); check(JSON.stringify(s2.cp) === JSON.stringify(F['-1'].cp) && s2.chem < s0.chem && s0.chem < s1.chem, 'a clash starts below neutral, a click above'); }
  // how fast it moves: the same step, paced by the match-up
  const moved = (pty, d0) => { const d = mk(S0); if (pty) d.pty = pty; d.partner.cp = { com: 50, tru: 50, rhy: 50 }; A.ptChemP(d, 'tru', d0); return d.partner.cp.tru - 50; };
  check(Math.abs(moved(clickK, 2) - 2 * F['1'].up) < 1e-9 && Math.abs(moved(clickK, -2) + 2 * F['1'].dn) < 1e-9 && moved(null, 2) === 2 && moved(null, -2) === -2, 'a pair that clicks gains 30% faster and loses 30% slower; a neutral pair moves as before');
  check(Math.abs(moved(clashK, 2) - 2 * F['-1'].up) < 1e-9 && Math.abs(moved(clashK, -2) + 2 * F['-1'].dn) < 1e-9, 'a pair that clashes gains slower and loses faster');
  // a draft card (no world id yet) shows a type from her name, and the same type goes with her into the world
  const card = { name: 'Rhea Quinn' }, ck = A.ptPsOf(c, card), q = A.wdAdd(c.world, 2018, 60, 'p', null); q.n = card.name;
  const other = A.PS_TYPES.map((T) => T.k).find((k) => k !== A.psOf(c.world, q).k);
  q.pk = other; check(A.psOf(c.world, q).k === other && A.psType(ck) !== null, 'a draft card has a type from her name, and a world player made from a card keeps the type her card showed (p.pk)');
  q.pk = 'nope'; check(A.psType(A.psOf(c.world, q).k) !== null, 'a type that does not exist on a world player is ignored');
  // named steps
  check(JSON.stringify(A.PT_LV) === '[30,60,90]' && [0, 29.9, 30, 59.9, 60, 89.9, 90, 100].map(A.ptStepN).join() === '0,0,1,1,2,2,3,3', 'three steps a part, at 30, 60 and 90');
  check(['com', 'tru', 'rhy'].every((k) => A.PT_STEP.n[k].length === 3 && A.PT_STEP.n[k].every((n) => typeof n === 'string' && n)) && new Set([].concat(A.PT_STEP.n.com, A.PT_STEP.n.tru, A.PT_STEP.n.rhy)).size === 9, 'every step has a name of its own');
  const fx = (k) => [1, 2, 3].map((n) => A.ptStepFx(k, n));
  const up = (L, f) => L[0][f] > 0 && L[0][f] <= L[1][f] && L[1][f] <= L[2][f] && L[2][f] > L[0][f];
  check(up(fx('tru'), 'mental') && up(fx('rhy'), 'set') && up(fx('com'), 'com') && up(fx('com'), 'pass') && fx('tru').every((o) => o.set === 0 && o.pass === 0 && o.com === 0) && fx('rhy').every((o) => o.mental === 0 && o.pass === 0),
    'each step is worth more than the last, in its own part only: Trust in Mental, Rhythm in Set, Communication in calls and Pass');
  const top = A.ptFxOf({ com: 100, tru: 100, rhy: 100 }, 0, null);
  check(fx('tru')[2].mental === top.p[0].mental && fx('rhy')[2].set === top.p[0].set && fx('com')[2].pass === top.p[0].pass && fx('com')[2].com === 100, 'the last step of each part is what a full part gave before steps: nothing is added on top');
  // told once
  const e = mk(33); e.partner.cp = { com: 10, tru: 10, rhy: 10 }; e.partner.chem = 10;
  check(A.ptStepUp(e).length === 0, 'no step, no news');
  e.partner.cp.com = 31; const u1 = A.ptStepUp(e);
  check(u1.length === 1 && u1[0].k === 'com' && u1[0].n === 1 && u1[0].name === A.PT_STEP.n.com[0] && e.partner.sn.com === 1, 'reaching a step is told with its name');
  check(A.ptStepUp(e).length === 0, 'and only once');
  e.partner.cp.com = 20; A.ptStepUp(e); e.partner.cp.com = 35; check(A.ptStepUp(e).length === 0, 'a step lost and reached again is not told again');
  e.partner.cp = { com: 95, tru: 61, rhy: 35 }; const u2 = A.ptStepUp(e);
  check(u2.length === 3 && u2.map((u) => u.k + u.n).join() === 'com3,tru2,rhy1', 'the highest step reached in each part is told');
  // an older save: where the pair stands is not news
  const g = mk(34); g.partner.cp = { com: 70, tru: 40, rhy: 95 }; delete g.partner.sn;
  check(A.ptStepFix(g) === true && JSON.stringify(g.partner.sn) === JSON.stringify({ com: 2, tru: 1, rhy: 3 }) && A.ptStepUp(g).length === 0 && A.ptStepFix(g) === false, 'an older save starts from the steps it stands on, once, with no news');
  // reading changes nothing
  const h = mk(35); h.pty = 'gl'; const snap = JSON.stringify(h);
  A.ptSteps(h); A.ptFit(h); A.ptPsK(h); A.ptLilyPs(h); A.ptStepFx('com', 2); A.ptCp(h);
  check(JSON.stringify(h) === snap, 'reading her type, the match-up and the steps never changes the save');
  // the moods are retired: no part of the game reads one in play
  const bad = [];
  fs.readdirSync(path.join(root, 'src')).filter((f) => f.endsWith('.js') && !/^(13|22|35|36|37)/.test(f)).forEach((f) => {
    src(f).split('\n').forEach((line, i) => { if (/partner\.trait\b|\btrait === '(critic|nervous|steady|hype|fiery)'|cmTraitOf\(/.test(line) && !/function cmTraitOf/.test(line)) bad.push(f + ':' + (i + 1)); });
  });
  check(bad.length === 0, 'no career rule reads a partner\'s old mood' + (bad.length ? ': ' + bad.join(', ') : ''));
  check(Object.keys(A.PT_SAY).every((k) => A.psType(k)) , 'between-point chatter is picked by her type');
}

console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\nAll partner checks passed.');
process.exit(fails.length ? 1 : 0);
