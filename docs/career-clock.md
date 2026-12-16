# Career clock

How Lily's career runs day by day: the clock, career dice, days, the week plan, daily rules and the live score box. Moved out of [`handoff.md`](handoff.md) on Dec 9 so each doc stays small.

Eli's picks are in `decisions.md` (2026-12-09). The goal is a true daily simulation, built in steps so each one can be undone:

| Step | What | Numbers move? |
|---|---|---|
| 1 | The clock on today's weeks (below) | No |
| 2 | Each day gets its own fixed dice | New seeded baselines |
| 3 | Days exist: events on days, a midweek save shape, the "today" marker and Lily's day on Home | Meant to hold, with a check |
| 4 | The week planned day by day | If the day chosen matters, yes |
| 5 | Daily rules for energy, training load, injuries and growth | Yes: a full re-tune |
| 6 | The live score box | No |

**Step 1, how it works** (`src/34a-career-clock.js`):
- The clock holds no rules. `clkTick` (every 40 ms) counts seven days at `CLK_MS` per day (700, 250 or 80 ms), then `clkWeek` asks for one week of Continue: `cmStepWeek(c, s0, on)` in `src/34`, the same function `cmContinue` loops over (since step 3 both go day by day through `cmStepDay`). So a career played on the clock is the career Continue plays. Speed decides only when the next week is asked for.
- **Waiting** (`clkHeld`): a match, anything `cmNeedsYou` names, an event result, a specialization pick, a message, an open panel, the main menu or another mode. The clock stays on and carries on by itself when it clears. A press that is half way down also delays the week, because a redraw would swallow the click.
- **Stops** (`CLK_STOPS`, the player's list): injury or recovery, ability ready, low energy (all on), big news (off). These pause the clock. Continue ignores the list and stops for all but big news, as before.
- **Only the day is in the save** (step 3). Speed and stops live in localStorage `eli-cm-clock`. A career opens paused. A hidden page pauses the clock.
- **Saving:** `save(true)` after each clock week writes the device copy at once and the account copy at most every 4 seconds; pausing calls `save()`.
- Keys on the computer layout: Space runs or pauses, 1 to 3 set the speed. Test: `tests/career-clock.js`.

**Step 2, fixed dice** (`cmDice` in `src/30-lily-career.js`):
- A week (`cmWeek`), a press on Lily's career screens (`cmClick`) and a match result (`cmAfterMatch`) each run inside `cmDice(c, run)`. Inside it `rnd` is a stream seeded from the world's seed (`c.world.seed`), the week and `c.dk.n`, the number of dice-drawing steps the week has already had. The stream is made at the step's first draw, which is also when it takes its number, so a step that draws nothing changes nothing, and a week is the same week whether Continue or the clock asked for it.
- **New save field:** `c.dk = { w: week number, n: steps drawn this week }`. A save without it counts from 0. Test save: `v114-lily-fixed-dice.json`.
- A watched match's seed is one draw from these dice, so `cmPlay` saves right after launching it (the count must survive a reload mid-match). Matches keep their own dice (`matchCtx`).
- Rival ids no longer use the clock (`'r' + week number + ...`).
- Not covered: starting a career (it draws the world's seed from the page's dice).
- Since step 3 the key is the day (`cmAbsD`: week × 7 + day) and the field is `c.dk = { d, n }`; an older `{ w, n }` counts from 0. Test: `tests/career-dice.js`.

**Step 3, days exist** (`cmStepDay` in `src/34`, `cmDay`, `cmEvWaits` in `src/30`):
- **New save field:** `c.day`, 0 (Monday) to 6 (Sunday). Missing means Monday. Test save: `v115-lily-midweek.json`.
- Continue and the clock both move one day at a time with `cmStepDay`. Monday to Saturday only the day moves. When Sunday ends the week is played (`cmStepWeek`, then `cmWeek`), which also sets the day back to Monday. No rule runs on a single day yet, so the numbers are the weekly ones; daily rules are step 5.
- **Events are on Saturday** (`CM_EVDAY`). An event she can enter stops Continue and the clock on Saturday, not Monday. Enter and Skip work all week; entering early skips to Saturday. "Train 1 week" and "Until next event" still finish whole weeks, and stay blocked in a week with an event waiting (`cmWeekHeld`).
- **Home's week strip** (`cmDayPlan`, `cmDaysHtml` in `src/32`): seven days, a marker on today, and what Lily does each day. It is for show: this week's hours laid out over the days (sessions of about 1.5 hours, recovery on Sunday, the event on Saturday). The clock moves the marker in place (`cmDaysDraw`).
- The clock's step 1 notes above still hold, except that the day is now saved, so a career opens on the day it was left, paused.

**Step 4, the week plan** (removed from the screen Dec 15, 2026, Eli's 7A: every week is Steady and older saves' `c.wk7` is cleared on load; the day kinds below still shape `cmDayPlan`. Was Train > Week; `CM_DK`, `CM_WKP`, `cmWk7`, `cmDayPlan`, `cmWeekPlanHtml` in `src/32`):
- **New save field:** `c.wk7`, seven day kinds, Monday first: `hard`, `normal`, `easy` or `rest`. Missing or broken means Steady (Monday to Saturday normal, Sunday rest). Test save: `v116-lily-week-plan.json`.
- Presets: Steady, Hard and easy, Event week. A click on a day cycles Hard, Normal, Easy, Rest; a plan always keeps one training day besides Saturday.
- `cmDayPlan` cuts the week's hours (Train > Hours) into sessions of about 1.5 h and puts each on the training day furthest below its share of the week. Shares by kind: hard 1.6, normal 1, easy 0.5, rest 0. Recovery hours go on rest days. An event takes Saturday. Every hour is placed, so the week's total is unchanged.
- Since step 5 the plan shapes energy, injury risk and gains by the day (below).

**Step 5, first half: energy and injuries by day** (`cmDayRules`, `cmWkT`, `cmInjure` in `src/30`; called from `cmStepDay` in `src/34`):
- When a training day ends: energy `+ 20/7 − cost × share`, where `cost` is the week's training cost from `trCalc` and `share` is the day's part of the week's hours (`cmDayPlan`). Over a whole week that is the old weekly change (`dE = 20 − cost`), unless energy hits 0 or 100 on the way.
- The day's injury roll: `risk × share × √(day hours ÷ (week hours ÷ 6)) × 1.3 after another hard day (CM_B2B) × 3 while energy is under 25`, where `risk` is the week's `trCalc` risk without its low-energy factor. A Steady plan adds up to the old weekly risk; uneven plans and back-to-back hard days come out higher.
- **When Sunday ends** (`cmWeekRun`): any day not played one by one yet (Train 1 week, Until next event) gets its rules first, in order. Since the second half the gains come by the day (below); a week begun before that uses the energy she had on Monday (`c.wd.e0`). The weekly energy change and weekly injury roll are skipped when the days ran. Hurt mid-week, she gains only for the hours trained before it (`c.wd.hd` of the week's hours), and that week doesn't count down the injury.
- **No daily rules** in an event week (an event she can enter, or entered), a rest week (no hours) or while injured: those weeks are as before.
- Continue and the clock now stop mid-week for an injury or low energy (the clock's own Stops list still applies).
- **New save field:** `c.wd = { w: week number, e0, m: days done (bits), hd: hours done, inj: day hurt or −1 }` (plus `x`, `s0`, `b0` since the second half), only during a week, cleared when it ends. A save without it starts the week fresh.

**Step 5, second half: gains by day** (`cmDayGain`, `cmPracAuto` in `src/30`; `bodyWeek(..., fr)` in `src/11`):
- When a training day ends, each skill trained that day gets its part of the week's XP: `trCalc` for the week's hours at full energy (the weekly diminishing returns stay), times that day's hours of the skill over its week's hours. Then the day's multiplier: `clamp(energy that morning / 70, 0.45, 1.1)`, the coach perk and the critic trait. On a day with her partner the together-skills get `PT_SH.on`, alone `PT_SH.solo`.
- Her body takes a seventh of a week's step every day, toward the target the week's hours set (`bodyWeek` with `fr = 1/7`; weight keeps 0.01 kg so small daily drifts add up). Days lost to an injury rest the body.
- **Monthly practice was removed** (Eli, Dec 15, 2026): no grade, no XP swing, no carryover into matches. An old save's `c.form` is kept and never read.
- **When Sunday ends** (`cmWeekRun`): the training news and `c.lastWk` report what the days gave; abilities, partner, story and world stay weekly. Growth (`cmGrow`) now runs after the days, so a week grows the same whether it was played day by day or at once.
- A week played day by day and the same week played at once (Train 1 week) end identical (checked in `career-clock`).
- **Save field:** `c.wd` gains `x` (XP gained this week by skill), `s0` (skills on Monday) and `b0` (body on Monday). A `c.wd` without `x`, saved half way through a week before this change, finishes that week the old way. Test save: `v118-lily-daily-gains.json`.
- Seeded careers (24 seeds, 12 to 30, default plan), before and after: see the pull request.

**Step 6, the live score box** (`cmBoxStart`, `clkBoxTick`, `cmBoxEnd`, `cmBoxWatch`, `boxDraw` in `src/34a`; `cmPlay(c, 'box')` in `src/30`):
- With the clock running and Lily's next match due, the clock plays the match in a small box (bottom right; above the tabs on the phone) instead of stopping. `cmPlay` builds the match's recipe once (`L`), so the box, a watched match and a simulated one start from the same teams, plan and seed. The box simulates the whole match up front (`seededSim`, like `launchMatch`) and shows one rally per `BOX_MS` (1.5, 0.7 or 0.25 s by speed).
- Lily's abilities fire by themselves in the box (`autoFire`), as in a simulated match.
- **Watch from here** saves the box's rally into the watched-match record and opens it through `mresMaybe`, the reload path, so the arena opens at the same rally and score. **Skip** and the match ending count the result through the watched match's `onDone`. Either way it is the same match and the same career.
- Pausing the clock pauses the box. The match record (`eli-career-match`) is written each rally, so closing the game mid-box reopens the full match where the box was. A box whose career closed or whose event ended another way is dropped (`boxStale`).
- Continue still stops at a match ("Match day"). No new save field. Test: `tests/career-live-box.js`.
