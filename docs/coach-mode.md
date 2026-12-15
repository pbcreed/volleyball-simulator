# Coach and manager mode

**Status:** the design is **approved** (Eli, 2026-12-13, his picks from the options page https://claude.ai/artifact/MLs5zrGMpStLY7Khb4ze6K). Eli said go on Stages 1 to 3 the same day (pick 10C). Later stages each wait for his go. Nothing here is built until its stage says so in section 6.

**Changed 2026-12-13 (Eli):** coach mode is **an entirely separate game mode** with a **fully separate world**, not a tab inside Lily's career. Section 13 says how it is built today. Where sections 7 to 12 say "the Coach tab", "Lily's career", "her clock" or `c.coach` on Lily's save, read Coach Mode, the coach's own career `C.co` and its own calendar.

Read this before you change coach mode code (`src/36a-coach.js`, `src/36b-coach-screen.js`, `src/36c-coach-mode.js`, names starting `co`) or the shared player rules it uses. How the world, the partner and the clock work today: `docs/world.md`, `docs/partners.md`, `docs/career-clock.md`.

## 1. What Eli picked

| # | Topic | Decision |
|---|---|---|
| 1 | Who you coach | **A coaching career ladder** (1E): start with one junior pair, get hired upward (club, college program, national team) as your name grows. |
| 2 | Your week | All four: the **practice planner** (2A), **pairings and lineups** (2B), **program management** (2C: budget, travel, sponsors, staff) and **opponent scouting and match prep** (2D). |
| 3 | Your voice in a match | **Real-rule windows, plus draw up a rally** (3C): you change the plan only when a real coach may speak (time-outs and set breaks, side switches in college), and at your time-out you play the next rally as a Key Rally. |
| 4 | Matches you aren't watching | **Full engine for all, shown as live score boxes** (4C); you enlarge one court. |
| 5 | Finding players | **An open partner market** (5D): players choose partners and coaches, pairs split, and you can lose a pair or be let go. |
| 6 | Link to Lily | First **one living world, two seats** (6D). **Replaced by Eli on 2026-12-13: an entirely separate game mode with a fully separate world.** Lily is not in the coach's world and the two modes never touch. |
| 7 | What you chase | **Coach reputation and job offers** (7C) and **legacy** (7D: the players you developed, their titles, a hall of fame). |
| 8 | Whose game | **The world as it is** (8A). |
| 9 | Product | **In the base game at launch** (9A). |
| 10 | When | **First playable now** (10C): Stages 1 to 3 start right away. |

## 2. How the picks fit together

- **Its own mode, world and calendar.** Coach Mode is opened from the main menu. The coach's career (`C.co`) has its own player world and its own calendar; Lily's career (`C.cm`) is never read or written by it.
- **The ladder comes in rungs.** The first rung is one junior pair. Each later rung (club, college, national) is its own stage with its own rules, sources and go. Picks that need several pairs wait for the rung that has them: lineups (2B), program management (2C), live boxes for many courts (4C).
- **The first pair** comes from the market in its smallest form: you ask two players in one age group who have no coach, and they answer from your reputation and their fit (the partner system's "ask anyone" rule from the other side). The full open market (5D: splits, being let go) arrives with the pro rung.
- **A coach-only game** ("play a career or coach one", 9A) is how the mode works from the start (section 13); the old Stage 7 is done.
- **Draw up a rally** (3C) waits for the Key Rallies update. Until then the match voice is the real-rule windows alone.

## 3. Rules for the build

- **One set of player rules.** How a player turns training into skill, tires and gets hurt is the code Lily uses today (`trCalc`, `cmGain`, `bodyWeek`, `cmAgeMult`, `cmNeed`). Coach mode calls those same functions with its own player. It never copies them. A balance change made for Lily reaches coached players by itself.
- **A full player is a world player with a sheet.** Lily's partner already works this way (`docs/partners.md`, Stage 0): skill sheet `s`, XP `xp`, body `bd` on her world player. A coached player is the same shape, made and removed by the same functions.
- **The match engine's door stays shut.** Coaching may change only what the engine already takes: the two teams' ratings (through training), the game plan, a time-out, the lineup. No hidden coaching bonus.
- **Its own dice.** Everything coach mode rolls uses its own fixed dice, saved with the coach seat. It never draws from Lily's career dice, the world's dice or a match's dice.
- **Its own home.** Source parts `src/36a-coach.js` (rules) and `src/36b-coach-screen.js` (screen), every name starting `co`. `src/36c-coach-mode.js` is the mode itself (the coach's career, calendar and screen). It never reads or writes Lily's career, and career code never reads coach fields.
- **The save.** One optional top-level field, `C.co` (the coach's career, section 13), which holds the seat `coach` with its own version number (shape in section 5). A save without it is exactly today's save. Old saves load unchanged; each stage that adds to the shape adds a fixture.
- **Lily's career does not change.** The balance baseline and the seeded Lily careers stay identical through every stage, with or without a coach's career in the save.
- **Realism first.** Every coaching rule and number gets a sourced entry in `docs/realism.md` before it is built. Where no good source exists the entry says so and the effect stays small.
- **Tooltips, two layouts.** No permanent explanatory text; everything works on computer and phone.

## 4. What is real, and what is not confirmed yet

- NCAA beach, 2026 rules: a dual is five pairs ranked 1 to 5 and the team that wins three courts wins; the lineup goes in an hour before play; a pair may move only one place up or down between events; coaches instruct only at time-outs, side changes and between sets, never during play, and use no electronic devices ([NCAA rules modifications 2026](https://ncaaorg.s3.amazonaws.com/championships/sports/volleyball/rules/beach/2026PRWSV_RulesMods.pdf)).
- European age-group and Nations Cup events, 2026: the coach sits in the team area and may instruct at warm-up, time-outs, technical time-outs and set breaks, never during rallies; the coach or the captain calls the time-out ([CEV coaching guidelines 2026](https://inside.cev.eu/media/dnchtleq/2026-cev-coaching-guidelines_nationscuppreliminaryfinal.pdf)).
- **Not confirmed:** whether coaches may sit with their pair on the senior pro tour in 2026; the international time-out counts (one per team per set and a technical time-out at 21 points in sets one and two, as the game plays today); current college scholarship and roster limits. Each is sourced into `docs/realism.md` before the stage that depends on it.

## 5. The save

`c.coach` (version 1, Stage 2) = `{ v, n (the coach's name), r (dice counter), rep (reputation, 0 for now), job ('pair'), y0 (first season), pairs: [{ a, b (world player ids), y0 }], focus (the key `a:b` of the pair in focus, when there is one), yes: [ids signed and waiting to be paired], hist: [{ a, b, n, y0, y1, why }] }`. Who the players are stays on their world players: `s`, `xp`, `bd`, `g`, `cp` (ceilings), plus `co: 1` (a coach's player) and `k: 1` (kept). A career without `c.coach` is exactly today's career. Fixtures: `tests/fixtures/v125-lily-coach.json`, `v126-lily-coach-week.json` with a pair's training week (section 9) and `v127-lily-coach-matches.json` with its matches (section 10).

## 6. Stages

One stage at a time, each its own pull request, done when its checks pass. Stages 1 to 3 have Eli's go.

| Stage | What the player gets | Done when |
|---|---|---|
| 1 | Nothing visible: the shared player rules accept any full player, and any world player can be made full and turned back. | Seeded Lily careers and the balance baseline are identical. Every old save loads. The engine check is untouched. A plain-Node check covers the new functions. |
| 2 | The coach seat's shell: opened from Lily's career, its own save field and dice, asking a first junior pair, a roster screen. No training or matches yet. | A career without a coach seat is byte-for-byte today's career. A career with one reloads the same on computer and phone. New fixture and check. No coach name clashes with an existing name. |
| 3 | A season you can play with one junior pair: the practice planner, energy and injuries, entering their age group's events, their matches through the engine, results in the world ranking. (Watching them, and the live box, moved to Stage 4: see section 10.) | The same seed and presses give the same season. A coach who only presses the clock gets results in line with what the world's formula expects for those two players, with the numbers reported. Clock speed and save size are measured and reported. Lily's own seeded careers are identical when no coach seat exists. |
| 4 | Watching the pair's matches (watch, live box or skip). Your voice in matches (3C): the plan changes only in the real windows; opponent scouting and match prep (2D). Draw up a rally joins after the Key Rallies update. | Sourced rule table by level. Leaving every choice to the computer gives the computer's match. A match closed and reopened is the same match. |
| 5 | Reputation, job offers and legacy (7C, 7D); the pair can leave and you can be let go (5D, first part). | Repeatable. A warning always comes before a pair leaves. Being let go always leads to a next job. |
| 6 | The club rung: several pairs, pairings (2B), budget and travel (2C), live boxes for every court (4C). | Speed and save size measured with six pairs. Chemistry works for any two full players with the same rules Lily and her partner use. |
| 7 | A coach-only game from the main menu (9A): the world and the calendar run without Lily. **Built 2026-12-13 (section 13).** | Lily's careers identical. A coach-only season repeats exactly. |
| 8+ | The college rung, then the national rung. Each gets its own options round first. | Set in that round. |

## 7. Stage 1 as built (2026-12-13)

- **Full players** (`src/18-full-player.js`, checked by `tests/full-player.js`). `fpMake(W, p)` gives world player `p` a skill sheet at her rating and playing type (`cmGenSheet`, the partner generator's own sheet rule), skill ceilings `cp` (her skills scaled by potential ÷ rating, at most 97), XP at zero and a body for her age (`genBody`). It draws from whatever dice are in force, so the caller picks the dice. `fpDrop(p)` turns her back (Lily's partner leaving uses it: `ptDrop`). `fpSync(p)` sets her world rating from her sheet (the weekly partner sync uses it).
- **One growth rule.** `cmGain(x, mult, tgt)` grows Lily when `tgt` is left out, exactly as before. With `tgt` = `{ s, xp, cap, age, sch }` it grows that player at her own age. `fpGain(p, x, mult, age, sch)` is the call for a full player; a partner made before ceilings existed uses the partner rule's 86.
- **Save:** one new optional field on a world player, `cp`. Nothing makes it yet, so no save changes in this stage.

## 8. Stage 2 as built (2026-12-13)

- **The Coach tab** (`src/36b-coach-screen.js`) sits in Lily's career next to Team, on computer and phone. Without a seat it asks for a name. With a seat and no pair it lists an age group's free players to ask. With a pair it shows both players' cards (skills, with each ceiling in the tooltip) and former pairs.
- **Asking** (replaced on December 14 by recruiting by interest, section 14 Stage 3; `coAsk` is gone): Lily's own age group is left out, and so is everyone tied to her story (her partner, rivals, kept players). A player's chance of yes runs from 2 in 10 for the best of her age group to 9 in 10 for the lowest, plus 0.4 points per reputation point (`CO_ASK`; a game assumption, no source found). One answer per player per season. After a first yes, only players born the same year can join her, so the pair stays in one age group as it grows up; everyone can be asked again for that new question, and the last one left always says yes.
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
- **Match XP and talent** came with the second half (section 10).
- **Checked by** `tests/coach.js` and `tests/full-player.js`.

## 10. Stage 3, second half, as built (2026-12-13): the pair's matches

- **Their matches are played by the match engine** (`coMatch` in `src/36a-coach.js`). In their age group's events the world's bracket (`wdBracket`) asks a caller's `play` function who won each match; the coach seat answers for its own pair's matches and the formula plays everyone else's. The formula's roll is still drawn every time, so the world's dice are the same with or without a coach. Each match has its own seeded dice (world seed, event, round, opponent); the career's, the world's and the seat's dice never move.
- **The two teams:** the pair play with their own skill sheets, bodies and looks (`coAsPlayer`; tired legs cost them what they cost Lily). The other team is made like Lily's world opponents: `makeOpp` at the team's rating, with each player's habits and a team identity.
- **Match XP by Lily's rule:** what each player did in the match (`xpStepsAt`, split out of `xpSteps` in `src/37-match-xp.js`), times how strong the other team was. A match costs 7 energy, as for Lily.
- **Talent** (`fpTalent`, `FP_TAL` in `src/18-full-player.js`): a world player has a curve, her potential at her age. A coach's player below her curve learns faster and above it slower (x1.6 on the curve, e-fold every 4 points, limits x0.5 to x4). Without it every junior grew about 3.5 points a year whatever her talent. It applies to a coach's players only, never to Lily or her partner. **These numbers are a first setting for Eli to review.**
- **Athletic ceilings** (`fpBodyCap`): a full player's body gets ceilings for jump, strength and speed, taken from an adult body at her potential. Without them a body's ceiling followed its own numbers down (a measured junior's jump fell from 19 to 16 cm over five years of training). A pair made earlier gets them at its next week.
- **Measured** (8 seeded careers, a coach who leaves the pair on Balanced from 14U to 18U): at 17 to 18 the players were within about 2 points of their world curves, and the pairs won 153 of 280 matches where the formula expected 145. A pair of generic players at the same rating won 98 of 189 against an expected 98.
- **On the Coach tab:** the Results panel shows their match record and their last six matches with set scores (round, opponent, ratings and what went up in the tooltip), above their finishes.
- **The save:** a pair gains `w`, `l` and `ms` (its last 14 matches). Fixture `v127-lily-coach-matches.json`.
- **Not in this stage:** watching these matches or a live score box. Both need the match screen to carry a second team's match beside Lily's, which is the same work as the match voice, so they move to Stage 4.
- **Checked by** `tests/coach.js` and `tests/full-player.js`.

## 11. Stage 4, first part, as built (2026-12-13): match days and watching

- **The switch:** "Stop for their matches" on the Coach tab's Results panel (`c.coach.stop`, off by default). Off: their matches are played at the week's end, exactly as in Stage 3.
- **On:** on Saturday the clock, Continue and Go to it wait at each of the pair's matches ("Your pair plays: ..."), before Lily's own event that day. The Coach tab opens on a **Match day** panel: the event, the round, the other team, both ratings, the chance the ratings give, and **Watch**, **Skip this match**, **Skip the day**.
- **Watch** plays the match on the real match screen as a match to watch (the coach's voice is section 12). The match is decided by its own seeded dice before the first serve, so Watch and Skip give the same match, point for point. Closing the game in the middle of a watched match starts that match again from the first serve, the same match.
- **How the day works** (`coWaits`, `coProbe`, `coAnswer`, `coCommit` in `src/36a-coach.js`): the world's bracket can't pause, so the seat looks ahead. It runs the week's events for the pair's age group on a copy of the world and stops at the pair's first match without a result. Each result is kept in `c.coach.md.ans` and applied to the pair at once (XP, energy, record). When no match is left, the events are run once for real with those results (`wdWeek`'s new `only` argument plays one level's events alone) and the week's end skips them. The pair's ratings are held at their start-of-day values for the bracket, so the field and seeds can't move between matches.
- **Order of the day:** nothing else may move the world's dice during a match day, so the pair's day comes before Lily's event (pressing Enter for her event takes you to the Coach tab first). If Lily's event was entered early in the week, the pair's matches are played at the week's end that week.
- **Dice:** a match moves neither the career's nor the world's dice. With the switch on, the pair's events run on Saturday instead of at the week's end, so the world's later draws that week differ from a career with the switch off: both are valid worlds, each repeatable.
- **The save:** `c.coach.stop` and `c.coach.md` (`{ wk, o, ans, done }`, cleared at the week's end; the overhaul's Stage 4 in section 14 adds to it). Fixture `v128-lily-coach-match-day.json` is saved in the middle of a match day.
- **Not yet:** the live score box for the pair's matches.
- **Checked by** `tests/coach-match-day.js`.

## 12. Stage 4, second part, as built (2026-12-13): the coach's voice

- **The windows** (section 4's sources; the pair plays youth events for now, so one rule set):

  | Window | Real rule | In the game |
  |---|---|---|
  | A time-out the coach calls | Coach or captain calls it (CEV); instruct at time-outs (NCAA, CEV) | The **Timeout** button in a watched match of the pair: one a set, as the engine plays today |
  | A time-out the pair calls itself | Instruct at time-outs | The talk opens when the pair's own time-out comes up |
  | Between sets | Instruct between sets (NCAA, CEV) | The talk opens before the first serve of the next set |
  | Side changes | Allowed in NCAA duals | Not a window yet: every 7 points is too many stops for a watched match |
  | The other team's time-out, technical time-out | Allowed (CEV) | Not a window yet |
  | During a rally | Never | Never: nothing can be changed while the ball is in play |

- **The talk** (`coTalk`, `coTalkDue`, `coTalkEnd` in `src/36b-coach-screen.js`): the match holds and a sheet offers three instructions, each one of the engine's own game plan words: **Serve** (`plan.serve`: tough, normal, safe), **Attack** (`plan.off`: power, mix, placement), **On two** (`plan.opt`: never, sometimes, often). No new engine rule and no bonus: the coach picks among plans the computer could have picked.
- **What a talk does:** the plan changes from the next rally on, and the rest of the match is played again from there by the one re-simulation rule (`matchResim`, `src/30c`), on dice from the match's seed, the rally and the kind of window. The rallies already played never change. The same talks at the same rallies give the same match.
- **No talk, no change:** "No change" (or Cancel) leaves the match exactly as it was, so a watched match with nothing said is still the match Skip gives. A called time-out with nothing changed is only the time-out, as in Lily's matches.
- **The match's recipe is untouched:** the watched match plays on a copy of the plan. The pair's record, XP and energy come from the match as it was played.
- **The save:** nothing new. A watched match closed in the middle still starts again from the first serve, the same match; talks given before closing are given again by the player.
- **Not measured yet:** how much a good or bad instruction moves a match. It uses the same plan knobs as the computer's own plan, so it can't leave the engine's range; the weekly re-tune can measure it.
- **Checked by** `tests/coach-voice.js`.

## 13. Coach Mode as its own mode (2026-12-13)

Eli: "It shouldn't be in a tab in Lily's career, it should be an entirely separate game mode", then "Fully separate world".

- **Where:** **Coach Mode** on the main menu, next to Lily's Career and the Simulator. Its screen is `#coRoot`; Lily's career has no Coach tab.
- **The coach's career** is `C.co = { v, year, week, day, seed, world, coach }` (`coNew` in `src/36c-coach-mode.js`): a fresh player world from its own seed (`cmWorldMake`, last season played out so rankings and entry lists have history), a calendar, and the seat `coach` (section 5's shape). Lily is not in this world. The rules in `src/36a-coach.js` take a career with a world, a date and a seat, so they run on `C.co` unchanged.
- **The calendar** (`coStepDay`, `coStepWeek`): **Next day** and **Next week**. Events are played on Saturday. At the end of Sunday the world plays the week's events (`wdWeek`, the pair's own matches by the engine), then the pair's training week is counted (`coWeek`); after week 52 the season rolls (`wdSeason`). With "Stop for their matches" on, the calendar waits at each of the pair's matches (section 11) and the talk works as in section 12. On a Saturday with the stop on and no match for the pair, their age group's events are still played then (`coSettle`), from the same world dice the look-ahead used: left to Sunday they would be drawn after the other levels, from other dice, and could hold a match the calendar never stopped for.
- **All four junior age groups** can be asked (there is no Lily age group to leave out).
- **Start over** (pressed twice) erases the coach's career. Lily's career is untouched.
- **Repeatable:** the same seed and the same choices give the same seasons, whatever the page's own dice do.
- **Older saves:** a coach seat saved inside a Lily career by the builds of December 13 is ended once on load (`coSeatOut`, from `migrate`): the pair are plain world players again and Lily's career is kept. Fixtures `v125` to `v128` are such saves. `v129-coach-mode.json` is a coach's career two seasons in with no Lily career; `v130-coach-match-day.json` is one in the middle of a match day.
- **Not yet:** more than one coach save, a coach character with a look. (The running clock arrived with the overhaul's Stage 1, section 15.)
- **Checked by** `tests/coach.js`, `tests/coach-match-day.js`, `tests/coach-voice.js`.

## 14. The overhaul (2026-12-14)

Eli: "Overhaul coaching mode like it's a standalone game. No holds. Take inspiration from some of the top sports management games. Right now it feels extremely bare. I want complete control and depth over the players, the coach, if I'm coaching multiple pairs I want to be able to watch all of their matches at once, or focus in on one. Make each and every character an individual with personality types that match well like pokemon. Make asking to be your pair much less arbitrary. Make the ui look nice. Match it with lily's career."

The plan Eli was shown (with mock-ups): https://claude.ai/artifact/CLcMZ4EtimKQAHBWVRPKNq. Six stages, each its own pull request, merged when its checks pass and then published. Lily's career, her saves and the balance baseline stay identical in every stage; the match engine is not touched.

| Stage | What it adds | New in the save |
|---|---|---|
| 1. The look | Lily's frame, six tabs, the inbox, a running clock, Continue | `C.co.news`, `nid`, `seenId` |
| 2. Individuals | Eight personality types with a match-up chart, five traits, a page per player, coach creation, chemistry for coached pairs | the coach's sheet, pair chemistry, morale |
| 3. Recruiting | Interest against a bar you can see (no dice), scouting, pitches, a squad you pair up yourself | the squad, what is scouted |
| 4. The club | Several pairs; match day with every court at once or one in focus | `coach.focus`; the match day record keeps each court's place |
| 5. The coach's career | Levels and attributes, reputation, money, season goals, the first job up the ladder, legacy | coach progress, money, goals, history |
| 6. Deeper control | A focus for each player, event entry, a standing match plan with a scouting report, talks and promises | `pr.ent`, `pr.fo`, `pr.gp`; talks and promises on a player's state |

Design points settled in the plan (Eli can overturn any before its stage):

- **Types (Stage 2):** Firebrand, Ice, General, Workhorse, Perfectionist, Competitor, Free spirit, Glue, in that order around a ring. Neighbors click. Clashes: Firebrand with Firebrand and Perfectionist; Ice with Ice; General with General, Free spirit and Competitor; Workhorse with Free spirit; Perfectionist with Free spirit. Everything else is neutral. A type is worked out from who the player is (no save cost).
- **A match-up sets chemistry,** not a separate match bonus: starting chemistry and how fast it grows, fed to matches through the partner chemistry rule (`src/30a`), so there is one chemistry rule.
- **Traits** (Drive, Composure, Work ethic, Loyalty, Voice) act only on players the coach has, by a few percent, so the world's own growth does not move.
- **Coach attributes** (Technical, Physical, Tactical, Motivation, Scouting): each is a multiplier from 0.95 (at 1) through 1 (an ordinary 6) to 1.15 (at 20). Lily's private coach (+10%) is the anchor. How each one acts is under Stage 2 as built; the sizes are game assumptions (`docs/realism.md` section 6h).
- **Lily's partner moods** (`CM_TRAITS`: Fiery, Steady, Nervous, Hype, Critic) stay as they are. The types are built as a shared player rule so Lily's career can adopt them later, if Eli decides so.
- **Match day (Stage 4):** every court advances one rally at a time, in step; the coach talks only at the court in focus. Fallback if the group view is not smooth: one court in focus and a score line for the rest.

### Stage 1 as built: the look

- **The frame** is Lily's shell (`shEnsure('co')`, `src/34`): `#coHud` (top bar), `#coNav` (tabs and watch list), `#coScreen`, `#coInbox`, `#coArenaSlot`. Lily's style rules name both roots (`:is(#cmRoot, #coRoot)` and so on in `src/03` to `src/06`), so there is one set of shell styles. `#coRoot` carries `data-look="youth"`; `lookSync` puts the look on the page while Coach Mode is open.
- **Tabs** (`coTab`, not saved; `src/36b`): **Home** (match day when one waits, the pair on the beach, this week, latest matches; the inbox too on the phone), **Squad** (the two players, results, former pairs), **Train** (the week plan), **Recruit** (Find a pair), **Calendar** (the date, Next day and Next week, the "Stop for their matches" switch, the season's events), **Office** (the coach, Start over). A new coach lands on Recruit; when the pair forms the screen goes Home.
- **The inbox** is `C.co.news` (`coNews` in `src/36a`; newest first, 40 kept, the shape of Lily's news): the welcome, each yes, the pair formed, each week's training gains and injuries, each match, each finish, a pair ending. No dice.
- **The clock** (`COK`, `cokTick` in `src/36c`): pause and three speeds, Lily's markup and speeds (`CLK_MS`). It holds no rules: a tick is one `coStepDay`, the step the Next day button takes. It opens paused, waits while a match day or a match needs the coach or the menu is open, and stops when the game is hidden. On a match day it brings Home up once. Space pauses; 1 to 3 set the speed. The speed is kept on the device (`eli-co-clock`).
- **Continue** (`coContinue`): week by week to the pair's next event, a match day, an injury, a pair ending or the new season, whichever is first.
- **Reputation** exists in the save (`coach.rep`) but nothing raises it yet, so it is not shown. It arrives with Stage 5.
- **Fixture:** `v131-coach-inbox.json` (a coach two seasons in, with an inbox). Coach saves from before the inbox (`v129`, `v130`) load with an empty one.
- **Checked by** `tests/coach.js` (the frame, tabs, inbox, the clock against the button byte for byte, the menu and hidden-page holds, Continue, an older save) and `tests/coach-match-day.js` (the running clock waits at a match).

### Stage 2 as built: individuals

- **Personalities** are a shared player rule, `src/18a-personality.js` (plain Node, checked by `tests/personality.js`). `psOf(W, p)` gives a world player her type and five traits from the world's seed and her id alone: nothing is saved, nothing changes over her career, no dice move. `psFit(a, b)` is the chart (1 click, 0 neutral, -1 clash) and `PS_FIT` says what a match-up does to chemistry: where it starts (click 25 / 30 / 20 for Communication / Trust / Rhythm, neutral 12 each, clash 6 / 0 / 8) and its pace (click 1.3 times up and 0.7 down, clash the reverse). Traits run 1 to 20 (two dice around 10, plus the type's leaning). Only Coach Mode reads personalities today.
- **One chemistry rule.** The partner rule's formula moved into `ptFxOf(P, fit, sides)` in `src/30a` (`ptMatchFx` for Lily calls it; `ptFxApply` puts it on the two match players; `ptCpAdd` moves one part). A coached pair holds `pr.cp = { com, tru, rhy }` and moves by the partner rule's own steps (`PT_CP`: a match, a week, training days together, a losing run), times the match-up's pace; the two players' Voice paces Communication, their Loyalty and the coach's Motivation pace Trust (`coChem`, `src/36a`). The playing-style fit is the partner rule's `cmFit` (+4 or -4). A pair without `cp` reads as its match-up's start (`coCp`, read only).
- **The coach's sheet:** `coach.at = { tec, phy, tac, mot, sco }`, `coach.bg`, `coach.ls` (look seed), set once by `coSetup` from a background (`CO_BG`, base 6 each plus 4 and 2) and 6 free points, no attribute past 14 at the start. A coach without a sheet (saves before Stage 2, and `coNew` without one) reads as 6 in everything (`coAt`), which changes nothing; Office offers to set it up once.
- **Why a lift and not a plain multiplier.** A coached player's growth is pulled toward her own curve (`fpTalent`), so a few percent more XP was swallowed: measured over 48 pairs and two seasons, Technical 14 gave +0.2 rating points. So a coach's multiplier `m` now moves where she settles: `fpTalent(p, age, lift)` with `lift = CO_LIFT * (m - 1)`, `CO_LIFT = 13` (the best coach, +15%, is about +2 points; the worst about -0.65). `fpTrainWeek` takes `{ lift, risk, tire }`; left out, the week is exactly as before.
- **What each attribute does:** Technical lifts training (`coTrainMul`: Technical, her Work ethic, her morale). Tactical lifts what matches teach (`coMatchMul`: Tactical, her Drive). Physical cuts training injuries (`coRisk`: none at 6, about -40% at 20, +13% at 1) and tiredness. Motivation sets where morale rests (55, plus 1.5 for each point above 6) and paces Trust. Scouting narrows the rating range shown for players you do not coach (`coSeen`: within 2 x w points, w from 5 at Scouting 1 to 0 at 20; the range always holds the true rating; fixed per player, no dice).
- **What each trait does:** Work ethic and Drive are 0.94 to 1.06 on training and match learning (through the lift). Composure is up to 2 Mental either way in a match and scales what a loss costs her morale. Loyalty and Voice pace Trust and Communication (0.85 to 1.15, the two players averaged).
- **Morale** (`st.mo`, 0 to 100, 60 when not saved): +5 for a win, -5 times (1.5 - Composure / 20) for a loss, +8 for a title, -6 when hurt, -3 in a week under 30 energy, and each week 8% of the way back to its resting level. It moves Mental in a match by up to 3 and training by `1 + (morale - 60) / 400`.
- **Measured (48 pairs, two seasons, a coach who changes nothing):** an ordinary sheet (6 in everything) wins 56.9% of its matches against 55.2% expected from ratings, gains 7.7 rating points, has 63 training injuries and ends at morale 55 and chemistry 70. Before Stage 2 the same pairs won 58.2% against 55.4% expected and gained 7.8 points, so chemistry and morale leave an ordinary coach where he was. A typical new coach (Technical 14, Tactical 8, Motivation 8): 62.5% against 58.1%, +8.5 points. Motivation 20 alone: morale 76, +8.0 points. Everything at 20: 63.6% against 60.5%, +9.7 points, 44 injuries, morale 77. Everything at 1: 53.8% against 52.1%, +7.1 points, 74 injuries, morale 47. So the whole range of coaches is about 2.6 rating points over two seasons and 30 injuries in 96 player-seasons. Win rates are within about 2 points of noise at this sample.
- **Screens** (`src/36b`): the start screen makes the coach (`coMakeHtml`, draft in `coDraft`, not saved until Start coaching); Recruit rows show the personality, the match-up with a first yes, and the rating as this coach sees it; Squad has the Chemistry panel and a page button for each player; a player's page (`coView`, `coPlayerHtml`) has the ring of types (`coRingSvg`), traits, skills with ceiling marks, Lily's body card (`bodyHtml`) and her results; Office has the coach's sheet.
- **New in the save:** `coach.at`, `coach.bg`, `coach.ls`; `pair.cp`, `pair.ls` (losses in a row); `st.mo` on each player's state. All read with defaults, so an older coach save loads unchanged and gains them as weeks pass. Fixture `v132-coach-individuals.json`.
- **Checked by** `tests/personality.js` (the shared rule) and `tests/coach-individuals.js` (making a coach, the sheet's rules, Recruit, Squad, a player's page, chemistry and morale by the weeks, an older save, computer and phone from one seed).
- **Not in Stage 2:** asking still works by place in the age group (Stage 3 replaces it with interest); one pair only (Stage 4); attributes do not grow yet (Stage 5).

### Stage 3 as built: recruiting by interest

Eli: "Make asking to be your pair much less arbitrary." The old asking rule (a roll against odds set by her place in the age group, section 8) is gone. Recruiting has no dice at all.

- **Interest against a bar** (`coInterest`, `src/36a`, reads only). A free junior signs when her interest in you reaches what she needs. What she needs comes from her place in her age group: 78 for the best, 36 for the lowest (`CO_REC.barHi`, `barLo`). Her interest is a sum of named lines, and the screen shows every one:
  - a coach is asking: 30;
  - your reputation: 0.4 a point (nothing raises reputation until Stage 5);
  - the attribute her type looks for (`CO_WANT`: Firebrand and Free spirit Motivation, Ice and General Tactical, Workhorse and Competitor Physical, Perfectionist and Glue Technical): 2 for each point above 6;
  - your pair's results, once it has played ten matches: from -8 to +12;
  - you came to watch her: 6;
  - your pitch: 2 for each point her trait is above 10, from -6 to +14 (`CO_PITCH`: "We will win" speaks to Drive, "You will get better" to Work ethic, "You will have a home here" to Loyalty);
  - a signed player born her year whose type clicks with hers: +8, or -8 for a clash (the best one counts);
  - a player who has a partner weighs her Loyalty: 1 a point either side of 10.
- **Scouting time** (`coach.ap = { w, n }`): three pieces a week, counted against the week so it refills by itself. Watching a player (`coScout`) takes one, once a season: it shows her five traits and her exact rating. A pitch (`coPitch`) takes one, one pitch per player a season. Notes are `coach.sc = { id: { y, s, p } }` and last the season.
- **The squad** is `coach.yes`: up to four signed players (`CO_REC.sq`) who wait. Signing (`coSign`) changes nothing in the world: she is still a world junior with her partner until she is paired. `coRelease` frees a place. Each week (`coSquadWeek`) a signed player who is no longer a free junior leaves by herself, and older seasons' notes are dropped.
- **Pairing is yours** (`coPairUp`, on Squad): any two signed players born the same year, so the pair stays in one age group. Squad shows each pair you could make with its match-up and its playing-style fit before you choose. Up to three pairs (Stage 4); signing goes on while a pair plays.
- **How far a new coach reaches** (seeded world, 56 free juniors in each age group): an ordinary sheet (6 in everything) can sign nobody without work and 10 to 12 with a watch and the right pitch; a new Teacher (Motivation 14, Tactical 8) can sign 2 to 4 at once and 16 to 21 with work. The top of each age group is out of reach until reputation and results arrive (Stage 5). Two signings and a pair take one or two weeks of scouting time.
- **Screens** (`src/36b`): Recruit rows are buttons with her interest bar and the mark she needs (`coMeter`), "Ready" or "Signed" when she is; a prospect's page (`coProspectHtml`) has the lines, Watch her play, the three pitches, Sign her, her ring, her traits once watched, and her match-up with each signed player; Squad has the Signed players panel (`coBenchHtml`) with "Pairs you could make".
- **New in the save:** `coach.sc`, `coach.ap`. `coach.yes` now means signed and waiting; a player who had said yes under the old rule simply counts as signed. The old rule's `coach.ask` and `coach.last` are dropped at the next week. Fixture `v133-coach-recruiting.json` (a pair, two signed players waiting, scouting notes, time used).
- **Checked by** `tests/coach-recruiting.js` (the rules, the screen on computer and phone from one seed, an older save). The other coach checks make their pair through the same rules (`tests/coach-helpers.js`).
- **Not in Stage 3:** rival coaches do not compete for players, and a signed player never changes her mind while she waits. Both belong with reputation in Stage 5.

### Stage 4 as built: several pairs and the match day center

Eli: "if I'm coaching multiple pairs I want to be able to watch all of their matches at once, or focus in on one."

- **Several pairs:** up to three at once (`CO_PAIRS`, `src/36a`). A second and third pair are made on Squad like the first, from signed players born the same year. Home, Squad, Train and Calendar show one pair at a time, chosen with the pair picker above them (`coSel`, screen state); Office lists them all. Each pair has its own plan, chemistry, morale, record and matches, as before.
- **The coach's week is shared** (`coShare`, `coAt(c, pr)`). One pair gets all of the coach, exactly as before this stage. With several, what each attribute is above or below an ordinary 6 reaches a pair by its share of him: an even split, or 60% (`CO_SHARE`) for one pair in focus with the rest split between the others (`coach.focus`, set under **Your time** on Train). Scouting is his own and is not shared. So a Motivation of 14 reaches each of two pairs as 10. The split cannot be changed, and no pair made, while a match of theirs waits or a match day is on (`coDayHeld`): the courts' matches are made with the shares the day began with.
- **Courts** (`coRound`). With "Stop for their matches" on (the switch is now on Home as well as Calendar), every match of the coach's pairs that can be played now is a court, at most one a pair. The look-ahead of section 11 now runs every level his pairs play at, one level at a time in the week's order (`coLvls`), on a copy of the world, and collects each match whose two teams are settled. A pair whose next opponent hangs on a match not played yet waits for that court. This is safe because the world rolls its own die for every bracket match whoever plays it (`wdBracket`, `src/17`), so one level's results never move another's dice, and a result on one court never changes the match on another. The day is the same day whichever court finishes first.
- **Two of his own pairs meeting** is one match (`coMatchSet` with `pr2`): the second pair plays as itself, with its own sheets, energy and chemistry, and the result is counted for both, mirrored (`coMatchApply`).
- **The match day center** (Home, `coCenterHtml` in `src/36b`): a card a court with the event, the round, both teams, the score, the set and **Watch** and **Skip this match**; under them **Play the courts** and **Skip the day**. A court's match is simulated once on its own dice; the court only shows how far into it you are.
  - **Play the courts** moves every court one rally at a time, together, at the clock's speed (1.5 s, 0.7 s or 0.25 s a rally, `CO_LIVE_MS`), from the clock's own timer (`coLiveTick`). A finished court shows its result for three more steps, then it is counted and the pair's next match, if it has one, takes a court.
  - **Watch** opens one court in the full match view from the rally it has reached (`mresSkipTo`). While you watch, the other courts move one rally for each rally of yours, and a strip in the match view (`#coCourts`) shows their scores. **All courts** steps back with the match left where it is; a press on another court's line watches that one instead. The coach's voice (section 12) speaks only to the court in focus.
  - However a match is shown, it is the same match: watched, played in its card, left and reopened, or skipped.
- **Kept with the day** (`coach.md`): `o` is now `{ player id: rating as the day began }` for every coached player (a day begun before this stage kept two numbers for the one pair, still read: `coMdO`), `n: { pair key: matches played today }`, `live: { match key: rallies shown }` and `acts: { match key: [{ k, t, plan }] }`, what the coach changed at a time-out or between sets, replayed the way a watched match of Lily's replays them (`coCourtSim`, `matchResim`). So a reload opens on the same courts at the same rallies, and a court reopened after an instruction is the match as he changed it. `live` and `acts` for a match go when its result is counted.
- **A stale day:** a match day left open with nothing waiting (a save whose bracket was drawn by an older build) is closed at the next step of the calendar (`coStepDay`).
- **New in the save:** `coach.focus`, and `md.o` as a map, `md.n`, `md.live`, `md.acts`. Fixture `v134-coach-courts.json` (three pairs, one in focus, saved with two courts part played).
- **Checked by** `tests/coach-courts.js` (the shares, the round, two own pairs meeting, kept instructions, the center on computer and phone from one seed, older saves). `coach-match-day` and `coach-voice` still pass unchanged: with one pair the center is one court.
- **Not in Stage 4:** more than three pairs, a wage or cost for a bigger stable (Stage 5), entering pairs in events yourself (every pair still plays its age group's events; Stage 6), and talking to a court you are not watching.

### Stage 5 as built: the coach's own career

The plan: levels, reputation in three steps, money, season goals, a job ladder and a legacy. Rules are in `src/36d-coach-career.js`, the screens in `src/36e-coach-office.js`. Nothing in this stage rolls dice or touches the world: it reads what the pairs did and keeps the coach's books. Every size is in one table, `CO_CAR`.

- **Levels** (`coXp`, `coLvOf`). Experience: 2 for each pair's week, 1 a match and 2 more for a win, a tenth of the ranking points a finish is worth (`wdPtsOf`, `src/17`: the game's one table for what a finish is worth), and 3 for every whole rating point a player gains with him. Level L to L+1 takes 60 + 40 x L, to level 25. Each level is one attribute point, spent on Office (`coSpend`, an attribute tops out at 20).
- **Reputation** (`coach.rep`, 0 to 100; it existed but nothing raised it): Local, Regional from 30, National from 65. A finish worth 30 ranking points or more (a local quarterfinal up) adds 1% of its points, so a local title is 1, a regional title 1.8, the national title 3. A season's goal met is +3, missed -3. It fades 0.15 a week, never below his level (30 at most). It feeds recruiting as before (0.4 interest a point) and sets the fee.
- **Money** (`coach.cash`, starting $2,000; this season's books in `coach.led`). In: a weekly fee for each pair, $120, $180 or $260 by reputation step. Out: the coach's own trip to each event a pair plays ($40 local, $250 regional, $900 nationals). Court time is not a cost: in real life the family pays for the court on top of the lesson. Juniors play for no prize money. The sources and what is assumed are in `docs/realism.md` 6h.
- **An assistant coach** (`coach.asst`, hired on Office): $300 a week, needs $1,200 in hand to hire. He adds half a coach to what the pairs share (`coStaff`, read by Stage 4's `coShare`): two pairs get 75% each instead of 50%, three get 50% instead of a third. One pair already has all of the coach. He leaves the week the cash goes below zero. Not changed while a match waits.
- **Season goals** (`pr.goal = { y, s }`): set when a pair is made and each new season, from where the pair stands among the teams of its age group (`coStand`, `CO_GOALBY`): the top tenth must reach a nationals semifinal, then a regional final, a local title, a local final, and for the lower half a local semifinal. A finish worth as many ranking points or more meets it (`pr.sb` is the season's best). At the turn of the season (`coCarYear`): met, reputation and the pair's morale rise; missed, reputation drops; **missed two seasons running, the pair leaves** for another coach (`coEnd` with `left`). This is the first piece of "you can lose a pair" from pick 5D.
- **The job ladder** (`CO_JOBS`): Private coach, then **Club director**, offered once reputation is Regional and the coach is level 5 (inbox and Office; turned down, it comes again next season). A club director is paid $350 a week on top of the fees, has an assistant on the staff at no cost (a paid one can be added), and may have five pairs and a squad of six (`coPairsMax`, `coSquadMax`). College assistant, college head coach and pro pair coach are listed but not open: they wait for Eli's answers on the real coaching rules and money at those levels (section 15).
- **Legacy**: the record book (`coach.book`: matches, titles by tier, best finish, goals met, a line a season) and every player he coached (`coach.leg`, added when a pair ends: her rating when she came and when she left, titles). Where she is now is read from the world as it stands, not saved.
- **Second thoughts** (the open point from Stage 3): each week a signed player who waits weighs the coach again; more than 8 under what she needs, she leaves the squad. A watch and a pitch last the season, so a player signed on the strength of them should be paired before the season ends.
- **Screens**: Office is the coach's page (job, level, reputation, money with the assistant switch, his sheet with + buttons while he has points, season goals, jobs, record book, players, former pairs). The top bar shows level, reputation and cash. Home shows the selected pair's goal.
- **A coach who does nothing** (seeded, 10 coaches, 5 seasons): with one pair he is level 5 with reputation about 6 and has banked about $26,000; with three pairs level 10, reputation about 20 (one in ten touches Regional) and about $80,000. About two goals in three are met, and a three-pair coach loses about one pair in five seasons to missed goals.
- **New in the save**, all optional (an older coach is level 1 with the starting cash): `coach.xp`, `pts`, `cash`, `asst`, `led`, `offer`, `since`, `leg`, `book`; on a pair `o0`, `hi`, `sb`, `bf`, `t`, `goal`, `miss`. Fixture `v135-coach-career.json` (a club director with an assistant, two pairs with goals, a season in the book).
- **Checked by** `tests/coach-career.js`.
- **Not in Stage 5:** rival coaches who compete for players, being let go from a job, and the college and pro jobs. Money has few uses yet beyond the assistant and the trips to events a coach now chooses (Stage 6).

### Stage 6 as built: the coach's control

The plan: individual training, event entry, match prep, talks and promises. Rules are in `src/36f-coach-control.js`, the screens in `src/36g-coach-control-screen.js`, sizes in one table, `CO_CTL`. None of it rolls dice. A coach who sets none of it gets the weeks and matches he got before, with one new rule that needs no choice (the week's load, below).

- **Entries** (`pr.ent = { event key: 1 enter, -1 sit out }`, set on Calendar). The world still draws a junior field from the teams near the event's level (`wdField`, `src/17`). **Enter** puts the pair in a Local or Regional event ahead of that draw: it takes one of the field's places, so the field is the same size. **Sit out** keeps both players out of any event and they train that week. **Draw** is the world's own rule, as before. Nationals cannot be entered: a place there is earned. An entry is open until the event's Saturday and never while a match waits. The trip is paid when they play (Stage 5's travel), so entering is where money goes. How it reaches the world: `wdWeek` takes one more optional argument, a function that names who to add and who to leave out for an event (`coEntFn`), passed the same way at all four places a coach's week is played (the week's end, the look-ahead, `coSettle`, `coCommit`). No entries, and the function is not passed at all.
- **A focus for each player** (`pr.fo = [skill or '', skill or '']`, on Train). The pair still trains one plan together. A focus moves 2 of her skill hours a week onto one skill, taken from her other skills in proportion (`coFoPlan`). Her load, energy and injury risk are the plan's, and her partner's week is untouched.
- **The week's load by type** (`coLoadMo`): in a training week a Workhorse gains 0.5 morale on a full week (90% of the hours budget or more) and loses 0.5 on a light one (60% or less); a Free spirit is the other way round. The other six types do not mind. Morale drifts back each week, so this settles at about 6 points either way. This is the one rule of the stage that acts without a choice.
- **The standing match plan** (`pr.gp = { serve, off, opt }`, on Train): the coach's talk settings (`CO_TALK`), chosen ahead. Every match of the pair starts on it, watched, skipped or played at the week's end (`coGpApply` in `coMatchSet`). A setting left on "Their call" is the pair's own plan, as before. It is a plan the engine plays point by point and never a bonus. Locked while a match waits. When two of the coach's pairs meet, the match is played on the plan of the pair the engine calls "us" (the other plays by itself), as it was in Stage 4.
- **The scouting report** (`coReport`, on a waiting court): what the coach knows about the other team by his Scouting. Under 6: the ratings only. From 6: each player's best skill. From 10: her weakest too, and which of them passes worse. From 14: the numbers. It reads the opponents the match will be played against; it changes nothing.
- **Talks** (`coChat`, on a player's page): Praise, Challenge or Listen, one talk a player every 4 weeks. How it lands is her type's (`CO_CHATFX`): each type has one talk that lands (+4 morale), one that is fine (+1) and one that falls flat (-3). Praise lands with Firebrands and Free spirits and falls flat with Ice and Perfectionists; Challenge lands with Workhorses, Perfectionists and Competitors and falls flat with Firebrands, Generals, Free spirits and Glue; Listen lands with Ice, Generals and Glue and falls flat with Workhorses and Competitors. Each button's tip names its types, so nothing is a guess.
- **Promises** (`coPromise`): one open promise a player, a new one 8 weeks after the last was made. **A regional start**: she plays the next Regional event (+4 morale when made, +3 kept, -10 broken). **A light week**: a training week at 60% of the hours or less within three weeks, this one included (+3, +2, -8). A broken promise also costs a point of reputation. Kept and broken are counted on her page and reported in the inbox (`coCtlWeek`, at the end of the pair's training week).
- **Also**: the Recruit list can be ordered by who is closest to signing (a view, not saved), and the strip of other courts no longer sits over the scoreboard on a computer.
- **New in the save**, all optional: on a pair `ent`, `fo`, `gp`; on a player's state `tk` (week of her last talk), `tl` (which talk and how it landed), `pm` (the open promise), `pw` (week it was made), `pk`, `pb` (kept and broken). Fixture `v136-coach-control.json` (a pair with a focus, a match plan and a promise, its entered match waiting on Saturday).
- **Checked by** `tests/coach-control.js`.
- **Assumptions, not measurements:** every size in `CO_CTL` and the talk chart (see `docs/realism.md` 6h). How much a changed match plan moves a result has still not been measured (it is the engine's own serve, attack and on-two settings).
- **Not in Stage 6:** entering Nationals by earning a bid, a separate plan for each opponent, promises about playing time or partners, and talks between two players.

## 15. Open questions for Eli

1. **Meeting Lily.** Settled 2026-12-13: Lily is not in the coach's world.
2. **Who the coach is.** A named character with a look, or just "Coach"? Stage 2 uses a name you type and no look.
3. **Pro tour coaching.** Found 2026-12-14: the AVP's 2026 player handbook lets a coach "offer instruction to their team from when the ball is dead until the next serve is authorized", walk and talk at side changes and call time-outs. That is far more voice than the game's time-outs and set breaks. For the pro job: (a) follow it, so the talk can open before any rally; (b) keep today's windows at every level; (c) follow each tour's own rule (the international tour's rule is not confirmed yet).
4. **Money above juniors.** No public numbers were found for what a pro pair pays its coach, and college salaries vary widely by school. The college and pro jobs need either (a) round game numbers marked as assumptions, or (b) to wait for real figures Eli trusts.
6. **How much talks and promises should matter.** Stage 6's sizes are first guesses: a talk is worth 4 morale at best and a broken promise costs 10 and a point of reputation (`CO_CTL`). Morale moves training by a few percent and Mental in a match by up to 3.
5. **How much a missed goal should cost.** Stage 5 makes a pair leave after two missed season goals in a row. Softer (three misses, or only reputation) and harder (one miss) are each one number (`CO_CAR.leave`).
