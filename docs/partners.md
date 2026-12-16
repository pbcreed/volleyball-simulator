# Partner system

**Status:** the design is **approved** (Eli, 2026-12-09, his picks from the options page https://claude.ai/artifact/NXCkSdrN78obDECeiCZqTX). It is built in the stages in section 3, one pull request per stage, each on Eli's go. **Stages 0 to 4 are built** (`src/30a-partner.js`, checked by `tests/partners.js`): read the partner with `ptView(c)`, change her with the `pt*` functions there. What they save and how they work: sections 5 to 10.
**For Lily only.** Bare's Rec Career is retired.
**Round 2 (Eli, 2026-12-16):** scenes at each chemistry level, the partner's own story, named steps, one personality system shared with Coach Mode, and former partners as rivals are designed and staged in [`rivals.md`](rivals.md). Nothing here changes until those stages are built.

Read this before you change partner code, chemistry, the partner draft or the Team screen. How partners work today: `docs/handoff.md` and `docs/world.md`.

## 1. What Eli picked

| # | Topic | Decision |
|---|---|---|
| 1 | Chemistry | Three parts, each 0 to 100: **Communication** (block calls and seam calls), **Trust** (morale when behind, how errors land) and **Rhythm** (how well the set and the hit connect). Each can fall as well as rise. Communication builds from matches, Trust from how wins, losses and requests are handled, Rhythm from practice together. (1C) |
| 2 | The partner's voice | Every few weeks the partner asks for something that comes from the team's real state (her weakest skill, her energy, the schedule). Yes or no moves chemistry and sometimes the week's plan. (2B) At the start of each season the two agree a goal: develop, climb the ranking or chase titles. (2C) |
| 3 | Leaving | The partner can leave at season end when she is well ahead of Lily, results are poor or chemistry is low. A warning always shows weeks ahead, and Lily can respond. No midseason splits. (3B) |
| 4 | Finding a partner | In college and as a pro, Lily can ask any player at her level in the world. They answer from her ranking points, the fit and their own partner. (4C) This replaces the three-card draft there and the pro partner bonus (2026-12-07). Youth keeps the draft. |
| 5 | Court side | Each player has a preferred side, left or right. The pair chooses who plays where. The off side costs a little passing and hitting until comfort builds. (5B) |
| 6 | Signals | Before each serve in watched matches and Key Rallies, the blocker's call shows as a **small card** (not a drawn hand) with a tooltip. A lost call is named in the feed. Display only: no result changes. (6B) |
| 7 | Training together | Some weekly hours can be marked "with partner". They build Rhythm and help both players, and they grow skills **faster than the same hours alone** (Eli: solo training is usually weaker), but only for skills the two do together; serving and body work stay solo, and the partner's schedule caps the shared hours each week. (7B) Lily can ask her partner to work on one skill for a block of weeks; the partner may say no. (7C) |
| 8 | Money and coach | The prize split stays as it is. At pro level the pair can hire a shared coach for a share of winnings: faster chemistry, a scouting note, and settling disagreements. (8C) |
| 9 | History | A timeline on the Partner card (seasons, record, titles, firsts). Former partners stay in the world with their history, and a match against one gets a note. (9C) |

**Later, not in these stages** (Eli, same day): specialized partner training, and a rework of events (both the talk scenes and tournaments). Each gets its own options round first.

## 2. Rules for the build

- **One home for the partner.** Today she is stored twice: her own skill sheet on the career (`c.partner.s`) and a world player (`src/17`), synced each week. Stage 0 makes the world player the one source for who she is and how good she is. The career keeps only the relationship (chemistry, history, requests, goal).
- **Partner rules get their own source part** with a plain-Node check, as the world has (`tests/world.js`). They are pure: own inputs, no screen code, and only the career's dice.
- **Old saves always load.** Every new field has a default in `cleanC`/`migrate()`. The old chemistry number is copied into all three parts once. Each stage that adds a save shape adds a fixture.
- **Realism first.** Every new number that touches a match or growth gets a sourced entry in `docs/realism.md` before it is built. Where no good source exists, the entry says so and the effect stays small.
- **Balance.** A stage that moves match results or growth rewrites the stats baseline in its own pull request, says why, and reports the seeded career comparisons from `docs/handoff.md` before and after. It merges in a weekly re-tune slot, never during one.
- **Tooltips, two layouts.** No permanent explanatory text; everything works on computer and phone.

## 3. Stages

Each stage is one pull request and is done when its checks pass.

| Stage | What the player gets | Moves match results or growth? | Done when |
|---|---|---|---|
| 0 | Nothing visible: the tidy-up in section 2 | No | The stats baseline is identical. Every old save loads with the same partner, ratings and ranking. The new Node check passes. |
| 1 | History and former partners (9C). Requests and the season goal (2B, 2C). Signal cards (6B). | No | Baseline identical. A career closed and reopened keeps its history, open request and goal. Requests come at most once every few weeks and always have a fair "no". A seeded match is the same with cards on or off. |
| 2 | The partner can leave (3B). Ask anyone in the world (4C). | No engine change; pro results can move through who she partners with | A warning always comes at least 4 weeks before a partner leaves. Lily is never without a partner at an event. Pro win rate and OVR at 30 from the seeded careers are reported before and after, and stay near the values approved on 2026-12-07 or Eli accepts the change. |
| 3 | Three-part chemistry (1C). Court side (5B). | Yes | Sourced entries in `docs/realism.md`. A settled pair (all parts 40, both on their own side) plays exactly as today's baseline teams, so other teams' matches don't move. Baseline rewritten and explained. Old saves carry their chemistry over. |
| 4 | Shared hours (7B). Ask the partner to train a skill (7C). Team coach (8C). | Yes, growth and money | Seeded careers before and after. Solo hours still have a use (section 4, answer 2). Money at 30 stays positive in the seeded pro careers. |

## 4. Eli's answers (2026-12-09)

1. **Events rework** covers both the talk scenes with choices (Coach, Partner, family) and tournaments. It gets its own options round, after these stages.
2. **Shared hours** use both limits: a weekly cap set by the partner's own schedule, and the speed-up applies only to skills the two do together (passing, setting, hitting off her set, defense behind her block). Serving and body work stay solo.
3. **The three-card draft stays in youth**, where clubs pair players up. "Ask anyone" (4C) is for college and pro.

## 5. Stage 1 as built (2026-12-09)

- **History (9C).** `c.partner.h` = `{y0, w0, w, l, t, best, fw, late}`: since when, wins, losses, titles, best finish and first win together (`late: 1` = an older save, counted from the day it loaded). `ptMatch` and `ptEvent` fill it; Sub matches don't count. When Lily picks someone new, `ptEndHist` adds `{wid, n, y0, y1, w, l, t, best, gm, gn}` to `c.exes` (newest first, at most 12; `gm`/`gn` = goals met / set). Facing a former partner's team adds a news line.
- **Season goal (2C).** Asked right after every partner pick (new or kept): Develop together (team average OVR +3 in youth, +2 in college, +1 as a pro), Climb the ranking (a fifth higher), Chase titles (one title). Saved as `c.partner.goal`; settled at the next pick into `c.partner.gl` (last 12). Met: +6 chemistry.
- **Requests (2B).** On a week that already rolls a story question (about 1 in 8), and at least 6 weeks after her last request (or the start), half the time the question is hers instead: extra reps on Lily's weakest together-skill, an easy week when energy is low, swapping who blocks, or film after two recent losses. So the career gets no extra questions. Each has a fair no. Saved as `c.partner.rq` = `{at, n, yes}`; the open question itself sits in `c.pending.q` (and `c.storyAfter.q`), read through `cmChoiceQ`.
- **Signal cards (6B).** The blocker already flashes a little number card behind her back. The match ticker now shows the same card next to the call in words. Display only.

## 6. Stage 2 as built (2026-12-09)

- **Leaving (3B).** Between 4 and 8 weeks before the next partner pick (`cmPickIn`: youth at her birthday, college each January or at graduation, pros at week 10), once per pick, she checks her reasons (`ptLeaveWhy`): she is 6+ OVR above Lily, they won under 30% of 10+ matches since the last pick (`h.sw`/`h.sl`, reset when she is kept), or chemistry is under 25. Each reason gives a 35% chance (up to 80%) that she raises it. The warning is a question: **Talk it through** (+6 chemistry; at the pick she stays if her reason is gone, and otherwise still stays 25% + chemistry/200 of the time) or **Wish her well** (she leaves at the pick). Without a warning she never leaves. When she leaves, the pick has no "Stay together" card. Saved: `c.partner.lv = {why, st, y}` and `c.partner.lvAt` (the pick already checked).
- **Asking (4C).** In college and the pros the pick lists six real players from the world (`cmAskList`: about 6, 4, 2 and 0 OVR above Lily, 2 and 5 below; college looks at her school first). Each shows **Says yes: N%** with the reasons in a tooltip (`ptAskOdds`): 65%, +/- up to 25% for Lily's ranking, -6% per OVR above her (since the Dec 13 re-tune, Eli 3B: -4.5% in college and -10% as a pro, `PT_ASK.gapBy`), +/-10% for fit, -6% per year of a settled partnership of her own (up to 18%). Players 4+ below Lily always say yes, so Lily always finds someone. A no greys out that card; Lily asks someone else. Terms follow the gap (above her: the star's terms; near her: the grinder's; below: the project's) and growth follows age (23 and under rising, 29 and up peaked). This replaces the draft and the pro partner bonus there; youth keeps the three-card draft.
- **Seeded careers** (6 careers, 12 to 30, first option everywhere), before / after: win 34.3% / 33.7%, ages 23 to 30 win 36.5% / 36.6%, OVR at 22 56.9 / 57.2, at 30 69.2 / 69.6, money at 30 $46K / $54K.

## 7. Stage 4 part: the team coach (8C, built 2026-12-09)

- **Pros only**, on the Team page: **Hire** or **Let her go** at any time. Saved on the partnership as `c.partner.tc = {y, w}`, so she leaves when the partnership ends (a news line says so).
- **Cost:** 10% of Lily's prize money from every event, after the partner split (`ptCoachFee`, taken in `cmFinishEvent`; `E.fee`).
- **What she does:** chemistry gains are 1.5x (losses unchanged); a scouting note before every match naming which of the two the opponents will serve, with the passing advice; after a talk about leaving, the partner stays 15 points more often.
- **Seeded careers** (6, 12 to 30, coach hired with every pro partner vs never): ages 23 to 30 win 31.1% / 35.4%, OVR at 30 68.4 / 69.1, money at 30 $33K / $31K (positive in all 6).

## 8. Stage 4 part: asking her to work on a skill (7C, built 2026-12-09)

- On the Team page, unless she has peaked: **Ask her to work on:** one of the seven skills. She says yes 45% + chemistry/200 of the time, +15 points with a team coach (`ptFocusOdds`, 10% to 95%). After a no, Lily waits 4 weeks to ask again.
- A yes lasts 8 weeks: her weekly XP in that skill is doubled and the others are 0.8x (`ptGrow`), so she improves where Lily asked rather than faster overall. Saved: `c.partner.fo = {k, until}`, `c.partner.foNo` (the week of the last no).

## 9. Stage 4 part: training with her partner (7B, built 2026-12-09; by skill since 2026-12-15)

- Eli's Dec 15 picks (5A, 6A, 7A) replaced the partner days on Train > Week with a check by each together-skill on Train > Hours (the Week tab is gone; every week is Steady). Her own schedule caps the checks: 2 in youth, 3 in college, 4 as a pro. `ptShareCap`, `ptShareSk`, `ptShareSet` in src/30a.
- A checked skill (passing, setting, hitting, defense or blocking) gives 1.1x XP all week; an unchecked one of those five, 0.85x. Serving, mental and body work are unchanged and have no check. `ptShareX`; `cmXpM` in src/30 combines it with specializations for the week and the Train preview, and `cmDayGain` uses it each day.
- Auto (the default, `c.ptK` null) checks the together-skills with the most hours, up to the cap. The player's own checks are saved as `c.ptK` (a list of skills). No partner, or a stand-in, changes nothing. A day that trains a checked skill counts as a day together (`ptShareDays`): Rhythm and the Home week strip's dot. Older saves' `c.wkP` (and `c.wk7`) are cleared on load.
- Real-volleyball note and sources: docs/realism.md section 6b.

## 10. Stage 3: chemistry parts and court side (1C, 5B, built 2026-12-10)

- **Three parts**, each 0 to 100, saved as `c.partner.cp = {com, tru, rhy}`. `c.partner.chem` stays as their average: leaving, the asking odds, the team coach and the season recap read it. A save from before Stage 3 starts all three at its one number (`ptCpFix` in `migrate`).
- **What each does in a match** (`ptMatchFx`, used by `cmPlay`): Communication is the match plan's `chem` (block-call and seam-call misses) and adds `round(fb * 0.5)` to passing; Trust adds `fb` to Mental (morale); Rhythm adds `round(fb * 0.75)` to setting; `fb` = fit (+4 great, -4 poor) + floor(v / 25), where v is the value of the named step the part stands on (0, 33, 67 or 100 for under 30, 30, 60 and 90: [`rivals.md`](rivals.md), section 11). A part at 90 or more gives exactly what 100 gave under the one-number rule, so a settled pair plays as before and other teams' matches don't move. The practice match uses Communication.
- **Rises and falls** (`PT_CP`): a match together, Communication +3 and Rhythm +2, Trust +3 for a win and +1 for a loss, and -2 from the 3rd loss in a row; a training week, Communication and Trust +0.2 each, Rhythm +0.2 a training day together (7B) or -0.5 for a training week apart; Communication -0.5 a week after 6 weeks with no match together; season goal met Trust +6, missed -4; story choices and her requests move Trust. A team coach still makes gains 1.5x.
- **Court side** (`PT_SIDE`): each player prefers left or right, Lily's saved as `c.sideP`, a partner's from her world player. The pair's choice is `c.partner.sd` (Lily's side; default her own). On her off side a player passes and hits up to 3 points worse, less by 4% comfort a match played there (`c.partner.cf = {l, p}`, kept for the partnership). Team page: **Switch sides**.
- **Team page:** the chemistry bar, the three parts under it, and the sides row, each with a tooltip (`com`, `tru`, `rhy`, `cside`).
- Real-volleyball notes and sources: docs/realism.md section 6c.
