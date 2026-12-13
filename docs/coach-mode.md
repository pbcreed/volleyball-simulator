# Coach and manager mode

**Status:** the design is **approved** (Eli, 2026-12-13, his picks from the options page https://claude.ai/artifact/MLs5zrGMpStLY7Khb4ze6K). Eli said go on Stages 1 to 3 the same day (pick 10C). Later stages each wait for his go. Nothing here is built until its stage says so in section 6.

Read this before you change coach mode code (`src/36a-coach.js`, `src/36b-coach-screen.js`, names starting `co`) or the shared player rules it uses. How the world, the partner and the clock work today: `docs/world.md`, `docs/partners.md`, `docs/career-clock.md`.

## 1. What Eli picked

| # | Topic | Decision |
|---|---|---|
| 1 | Who you coach | **A coaching career ladder** (1E): start with one junior pair, get hired upward (club, college program, national team) as your name grows. |
| 2 | Your week | All four: the **practice planner** (2A), **pairings and lineups** (2B), **program management** (2C: budget, travel, sponsors, staff) and **opponent scouting and match prep** (2D). |
| 3 | Your voice in a match | **Real-rule windows, plus draw up a rally** (3C): you change the plan only when a real coach may speak (time-outs and set breaks, side switches in college), and at your time-out you play the next rally as a Key Rally. |
| 4 | Matches you aren't watching | **Full engine for all, shown as live score boxes** (4C); you enlarge one court. |
| 5 | Finding players | **An open partner market** (5D): players choose partners and coaches, pairs split, and you can lose a pair or be let go. |
| 6 | Link to Lily | **One living world, two seats** (6D): you switch between playing Lily and coaching inside the same running world. |
| 7 | What you chase | **Coach reputation and job offers** (7C) and **legacy** (7D: the players you developed, their titles, a hall of fame). |
| 8 | Whose game | **The world as it is** (8A). |
| 9 | Product | **In the base game at launch** (9A). |
| 10 | When | **First playable now** (10C): Stages 1 to 3 start right away. |

## 2. How the picks fit together

- **One world, one clock, two seats.** The coach seat lives inside Lily's career: her world (`c.world`) and her clock. Time passes once for both seats. When Lily's seat needs the player (an event, a choice), the clock stops as it does today; the coach seat adds its own stops. Nobody plays Lily for you.
- **The ladder comes in rungs.** The first rung is one junior pair. Each later rung (club, college, national) is its own stage with its own rules, sources and go. Picks that need several pairs wait for the rung that has them: lineups (2B), program management (2C), live boxes for many courts (4C).
- **The first pair** comes from the market in its smallest form: you ask two players in one age group who have no coach, and they answer from your reputation and their fit (the partner system's "ask anyone" rule from the other side). The full open market (5D: splits, being let go) arrives with the pro rung.
- **A coach-only game** ("play a career or coach one", 9A) needs the world and the clock to run without Lily. That is its own stage (7), because today both hang on her career. Until then the coach seat is opened from inside a Lily career.
- **Draw up a rally** (3C) waits for the Key Rallies update. Until then the match voice is the real-rule windows alone.

## 3. Rules for the build

- **One set of player rules.** How a player turns training into skill, tires and gets hurt is the code Lily uses today (`trCalc`, `cmGain`, `bodyWeek`, `cmAgeMult`, `cmNeed`). Coach mode calls those same functions with its own player. It never copies them. A balance change made for Lily reaches coached players by itself.
- **A full player is a world player with a sheet.** Lily's partner already works this way (`docs/partners.md`, Stage 0): skill sheet `s`, XP `xp`, body `bd` on her world player. A coached player is the same shape, made and removed by the same functions.
- **The match engine's door stays shut.** Coaching may change only what the engine already takes: the two teams' ratings (through training), the game plan, a time-out, the lineup. No hidden coaching bonus.
- **Its own dice.** Everything coach mode rolls uses its own fixed dice, saved with the coach seat. It never draws from Lily's career dice, the world's dice or a match's dice.
- **Its own home.** Source parts `src/36a-coach.js` (rules) and `src/36b-coach-screen.js` (screen), every name starting `co`. It reads Lily's career and the world through their existing functions and never writes Lily's fields. Career code never reads coach fields; the clock calls one coach hook per day.
- **The save.** One optional field, `c.coach`, with its own version number (shape in section 5). A career without it is exactly today's career. Old saves load unchanged; each stage that adds to the shape adds a fixture.
- **A career without a coach seat does not change.** The balance baseline and the seeded Lily careers stay identical through every stage. With a coach seat the world can differ (your pair wins matches someone else would have): that is the living world, and it is the only way the seats touch.
- **Realism first.** Every coaching rule and number gets a sourced entry in `docs/realism.md` before it is built. Where no good source exists the entry says so and the effect stays small.
- **Tooltips, two layouts.** No permanent explanatory text; everything works on computer and phone.

## 4. What is real, and what is not confirmed yet

- NCAA beach, 2026 rules: a dual is five pairs ranked 1 to 5 and the team that wins three courts wins; the lineup goes in an hour before play; a pair may move only one place up or down between events; coaches instruct only at time-outs, side changes and between sets, never during play, and use no electronic devices ([NCAA rules modifications 2026](https://ncaaorg.s3.amazonaws.com/championships/sports/volleyball/rules/beach/2026PRWSV_RulesMods.pdf)).
- European age-group and Nations Cup events, 2026: the coach sits in the team area and may instruct at warm-up, time-outs, technical time-outs and set breaks, never during rallies; the coach or the captain calls the time-out ([CEV coaching guidelines 2026](https://inside.cev.eu/media/dnchtleq/2026-cev-coaching-guidelines_nationscuppreliminaryfinal.pdf)).
- **Not confirmed:** whether coaches may sit with their pair on the senior pro tour in 2026; the international time-out counts (one per team per set and a technical time-out at 21 points in sets one and two, as the game plays today); current college scholarship and roster limits. Each is sourced into `docs/realism.md` before the stage that depends on it.

## 5. The save

`c.coach` (version 1, Stage 2) = `{ v, n (the coach's name), r (dice counter), rep (reputation, 0 for now), job ('pair'), y0 (first season), pairs: [{ a, b (world player ids), y0 }], yes: [ids who said yes and wait for a second], ask: { id: season asked }, last: { id, yes }, hist: [{ a, b, n, y0, y1, why }] }`. Who the players are stays on their world players: `s`, `xp`, `bd`, `g`, `cp` (ceilings), plus `co: 1` (a coach's player) and `k: 1` (kept). A career without `c.coach` is exactly today's career. Fixtures: `tests/fixtures/v125-lily-coach.json`, and `v126-lily-coach-week.json` with a pair's training week (section 9).

## 6. Stages

One stage at a time, each its own pull request, done when its checks pass. Stages 1 to 3 have Eli's go.

| Stage | What the player gets | Done when |
|---|---|---|
| 1 | Nothing visible: the shared player rules accept any full player, and any world player can be made full and turned back. | Seeded Lily careers and the balance baseline are identical. Every old save loads. The engine check is untouched. A plain-Node check covers the new functions. |
| 2 | The coach seat's shell: opened from Lily's career, its own save field and dice, asking a first junior pair, a roster screen. No training or matches yet. | A career without a coach seat is byte-for-byte today's career. A career with one reloads the same on computer and phone. New fixture and check. No coach name clashes with an existing name. |
| 3 | A season you can play with one junior pair: the practice planner, energy and injuries, entering their age group's events, their matches through the engine (watch, live box or skip), results in the world ranking. | The same seed and presses give the same season. A coach who only presses the clock gets results in line with what the world's formula expects for those two players, with the numbers reported. Clock speed and save size are measured and reported. Lily's own seeded careers are identical when no coach seat exists. |
| 4 | Your voice in matches (3C): the plan changes only in the real windows; opponent scouting and match prep (2D). Draw up a rally joins after the Key Rallies update. | Sourced rule table by level. Leaving every choice to the computer gives the computer's match. A match closed and reopened is the same match. |
| 5 | Reputation, job offers and legacy (7C, 7D); the pair can leave and you can be let go (5D, first part). | Repeatable. A warning always comes before a pair leaves. Being let go always leads to a next job. |
| 6 | The club rung: several pairs, pairings (2B), budget and travel (2C), live boxes for every court (4C). | Speed and save size measured with six pairs. Chemistry works for any two full players with the same rules Lily and her partner use. |
| 7 | A coach-only game from the main menu (9A): the world and the clock run without Lily. | Lily's careers identical. A coach-only season repeats exactly. |
| 8+ | The college rung, then the national rung. Each gets its own options round first. | Set in that round. |

## 7. Stage 1 as built (2026-12-13)

- **Full players** (`src/18-full-player.js`, checked by `tests/full-player.js`). `fpMake(W, p)` gives world player `p` a skill sheet at her rating and playing type (`cmGenSheet`, the partner generator's own sheet rule), skill ceilings `cp` (her skills scaled by potential ÷ rating, at most 97), XP at zero and a body for her age (`genBody`). It draws from whatever dice are in force, so the caller picks the dice. `fpDrop(p)` turns her back (Lily's partner leaving uses it: `ptDrop`). `fpSync(p)` sets her world rating from her sheet (the weekly partner sync uses it).
- **One growth rule.** `cmGain(x, mult, tgt)` grows Lily when `tgt` is left out, exactly as before. With `tgt` = `{ s, xp, cap, age, sch }` it grows that player at her own age. `fpGain(p, x, mult, age, sch)` is the call for a full player; a partner made before ceilings existed uses the partner rule's 86.
- **Save:** one new optional field on a world player, `cp`. Nothing makes it yet, so no save changes in this stage.

## 8. Stage 2 as built (2026-12-13)

- **The Coach tab** (`src/36b-coach-screen.js`) sits in Lily's career next to Team, on computer and phone. Without a seat it asks for a name. With a seat and no pair it lists an age group's free players to ask. With a pair it shows both players' cards (skills, with each ceiling in the tooltip) and former pairs.
- **Asking** (`src/36a-coach.js`, `coAsk`): Lily's own age group is left out, and so is everyone tied to her story (her partner, rivals, kept players). A player's chance of yes runs from 2 in 10 for the best of her age group to 9 in 10 for the lowest, plus 0.4 points per reputation point (`CO_ASK`; a game assumption, no source found). One answer per player per season. After a first yes, only players born the same year can join her, so the pair stays in one age group as it grows up; everyone can be asked again for that new question, and the last one left always says yes.
- **The pair** (`coPair`): both leave their old partners (who re-pair without dice), become full players on the seat's dice (`fpMake`), and are marked `co` and kept. The world never splits them by lot (`wdPair`).
- **The seat's dice** (`coDice`): each roll is seeded from the world's seed and the seat's own counter `c.coach.r`. Lily's career dice and the world's dice never move.
- **The week's hook** (`coWeek`, called from `cmWorldWeek`): a pair the world has parted (one stopped playing, or they reached different levels) ends: both are plain world players again and `hist` gets a line. Training joined it in Stage 3 (section 9); reputation waits for Stage 5.
- **Checked by** `tests/coach.js` (computer and phone).

## 9. Stage 3, first half, as built (2026-12-13): the training week

- **One plan for the pair** (`pr.tr`, the same hours shape as Lily's plan; `coPreset`, `coHours`): the Coach tab's Training week panel has Lily's five presets (Balanced to start; Skills leans on the pair's weakest skill) and half-hour steps. The weekly budget is Lily's own youth rule (`trBudgetCM`: 8 hours to age 13, 12 from 14), taken from the younger of the two. A preset follows the budget as they grow up; hours set by hand are left alone.
- **The week** (`coTrain`, from `coWeek`, after the world's events): each player trains by `fpTrainWeek` in `src/18-full-player.js`, which is Lily's weekly rules at the player's own age: skill XP (`trCalc` into `cmGain`), body (`bodyWeek`), energy, and the injury roll with Lily's injury lengths (`trInjWeeks`, now the one home of that draw). An injured player rests. In a week the pair played an event there is no training, only the event's body load and energy. Height growth uses Lily's spurt rule (`bodyGrowAt`, split out of `cmGrow`).
- **Dice:** one roll of the seat's dice a week (`coDice`). Lily's career dice and the world's dice never move.
- **One rating home:** a full player's rating comes from her skill sheet, so the world's yearly step (`wdSeason`) now skips full players. Lily's partner was already skipped.
- **Results panel:** the events the two played together (still decided by the world's formula) and each player's place in her age group.
- **The save:** a pair gains `tr`, `pk`, `B`, `st` (energy, weeks out, injuries per player) and `lw` (last week). A pair saved before this stage gets them at its first week. Fixture `v126-lily-coach-week.json`.
- **Known gap until the second half:** coached players get no match XP yet, so training alone grows a junior about 3 rating points a year (measured: 31.4 to 34.4 on Balanced), while the world's curve for an average junior is 5 to 6 a year. Lily gets the rest from her matches. The second half (their matches through the engine, with Lily's match XP rule) should close it; the stage's acceptance check measures it.
- **Checked by** `tests/coach.js` and `tests/full-player.js`.

## 10. Open questions for Eli

1. **Meeting Lily.** May your pair be in Lily's own age group, so the two seats can meet in a bracket? Stage 3 as planned keeps them in a different age group, which avoids one event having two watched matches at once.
2. **Who the coach is.** A named character with a look, or just "Coach"? Stage 2 uses a name you type and no look.
3. **Pro tour coaching.** If the real 2026 rule turns out to be "no coach at the court", should the pro rung follow it (prepare only), or keep the time-out windows as a game rule?
