# Technical handoff

How the game's systems work, for anyone changing them. One self-contained HTML file, ES5 in one IIFE. Publishing to the live claude.ai page: see `CLAUDE.md`. Status and priorities: `docs/roadmap.md`.

## Stage looks: theme system and Train (Dec 4, #25)
Lily's career screens take the look of her stage (decided 2026-12-04, roadmap V6): **Beach club** (youth), **Varsity** in her school's colors (college), **Broadcast** (pro). Same layout and controls in all three; only the skin changes. Rec, the main menu and the Simulator keep the normal look.
- **How it's switched:** `#cmRoot` gets `data-look="youth|college|pro"` (`lookApply()`, called from `renderCM`). The chrome children (`#cmHud`, `#cmTick`, `#cmNav`, `#cmScreen`, `#cmInbox`) get class `lkS`, and the CSS block `[data-look="X"] > .lkS` sets the game's own variables (`--bg`, `--panel`, `--ink`, `--line`, `--ball`, `--sand`, `--leg`, fonts...) plus look tokens (`--lk-bar`, `--lk-acc`, `--lk-cell`...). Component variants are prefixed `#cmRoot[data-look="..."]`. The match arena, story scenes, overlays and toasts are left out on purpose, so matches keep the game look. `<html data-cmlook>` mirrors the look only while the career tab is open (`lookSync()`, also called from `setTab`), for the page background and the top tabs.
- **Which look:** `cmLook(c)` = the player's preference if set, else `CM.lk`.
  - Preference: localStorage `eli-look` (`auto`, `youth`, `college`, `pro`), set in Options > Look (cycles like Theme and Style). It sits with the other appearance preferences, not in the career save.
  - **`CM.lk`** (new saved field): the look of the current season. `cmNew` sets `'youth'`. `cmNewYear` sets `c.lk = c.stage` *after* the season closes, so a move up at season end (youth to college, or skipping college) switches the look then. Graduation (`cmTransitions`, week 22 of year 4) sets `c.lk = 'pro'` at once (Eli, Dec 7). Old saves without it, and pros still in varsity colors from before Dec 7, get `cmLookGuess(c)` (the look of her stage) in `migrate()`.
  - Each `CM.seasons[]` entry now stores `lk` (the look that season was played in), so highlights can later replay in their original look: wrap the replay in an element with `data-look` and give its children `lkS`.
- **School colors:** `SCHOOL_COL` gives each school a primary and secondary color (`SCHOOL_ALT` covers unknown names). `lookSchool(s)` runs them through `conFit`, which darkens a color in 5% steps until text on it (and it on the paper background) passes 4.5:1. Changed by the check: Sunset State orange #C8551E → #ab491a, Pacific Tech teal → #1b7676, Gulf Coast #0E5A44/#C98A12 → #0d513d/#8c600d, Prairie A&M gold → #806529, Lakeshore #1D4E89/#4F8FBF → #1c4a82/#3d6f94. Red River needs no change. The crest (`lookCrestHtml`) shows the school's initial; locked to Varsity before college it uses the committed school, or "Lily" in default colors.
- **Contrast fixes inside the looks:** youth Continue uses a deeper coral #C4482D (foam on #E8664A was 3.1:1); youth bad/negative text #A83A22; pro name plate #C2362A (ice on #E84A3C was 3.4:1); pro bad text #FF6B5E.
- **Fonts:** `lookFonts(lk)` adds one Google Fonts link per look the first time it's shown (Lilita One + Nunito; Graduate + Source Sans 3; Barlow Condensed + Barlow). Every stack ends in system fonts, so offline play works, just plainer.
- **Half-hour blocks** (Lily's Train > Hours only; Rec keeps sliders): `hbHtml` draws one cell per 0.5 h up to that row's max, with − and +. It's a `role="slider"` with `aria-valuenow`/`aria-valuetext`. Mouse: click a cell to set the hours to that point (clicking the last filled cell takes it away), or drag. Touch: tap only, so swiping still scrolls. Keys on a focused row: arrows ±0.5 h, Page Up/Down ±2 h, Home/End. All changes go through `hbSet` → `trSet` → `trLive` → save, so budget, energy, injury risk, XP and presets update as before. − and + use `aria-disabled` at the ends so focus isn't lost. On phones (or any touch screen) − and + are 44 px; rows with more than 16 cells wrap onto two lines.
- **Caption strip:** the court scene on Train has a strip above it (`stripHtml` for `cm`), with the coach's note and, in Broadcast, a "Training cam" live dot. Nothing is drawn over the players. `stripLive` updates it as hours change. The caption logic changed in the Train polish below.
- **Per-look pieces:** Beach club: plank nav, pennant caption, pill tabs, rounded cells, the coach's note as a pinned paper note. Varsity: shield crest, school name in the header, a stripe under the header, square tabs on a rule line, square cells. Broadcast: score-bug status bar, slanted tabs and presets, a NOW strip with a live dot, skewed cells, the ticker as a news crawl (pauses on hover/focus). With reduced motion, the live dot and the crawl stop.
- **Tests:** `tests/stage-looks.js` (part of `npm test`):
  - Contrast: every visible text in the career chrome on Train > Hours, all three looks and all six schools, computer and phone, needs 4.5:1 (3:1 for large text). Lowest today: youth 4.61, college 4.55 (Lakeshore), pro 5.45.
  - Turning pro: a senior from `v107-lily-career.json` switches to Broadcast the week she graduates. `v107-lily-graduation-year.json` (old save, no `lk`, already a pro) shows Broadcast on load and after Continue crosses into 2048, with `lk: 'pro'` saved. `v108-lily-pro-look.json` is the new save shape.
  - Blocks: −, +, tapping, arrow keys; the phone page stays 390 px wide and + is at least 44 px.
- **Screenshots:** `docs/screenshots/stage-looks/`.
- **Not done yet:** Home, Calendar, Team and Career inherit the chrome but haven't had their own pass (the youth Home hero header looks low in contrast). Inside the career, the look overrides the Dark/Light theme. The graduation-year header subline still says "Pro tour" (N9).

## Highlights and Coach's Corner (Dec 4)
Lily's career only (Rec is out). Every finished career match, watched, simulated or skipped, already has full rally events (`M.rallies[].ev`), so recording works for all of them. Recording never touches the dice: the seeded career from 12 to 40 is identical with recording on, off and on `main` (`tests/highlights.js`, section 1).

**What is saved.** Never a match seed. A clip is the rally itself: `{s: set, p: score before the point, w: winning team, e: contact events, fl: sides switched at start, sp/mp/sw/tto, t: rally text}` plus the match meta: era, stage look `lk`, school colours `sch`, year/week/age, event name, round, opponents, partner (name, look, skills for the arena), result and set scores, opponent strength `ob`, match number `mn`, crowd, environment (venue, wind, sun, indoor), and the four players' looks and names. A Coach's Corner match keeps all its rallies (`rl`) plus a stat line `line {k, dig, ace, blk, gd}`.

**Shape (`hlClean`).** `HL = {v:1, eras:{youth, college, pro}, corner:[3 slots], last}`. Each era is `{cats:{<cat>:[{id, sc, ob, why}] up to 5}, clips:{<id>: clip}}`. Clips are shared between categories in the same era and pruned when no list points at them. Career best is worked out from the three eras when the page draws (`hlBestOf`); it is never stored. Old saves load with empty reels.

**Storage.** One key per part, not `eli-career`: `eli-hl-youth`, `eli-hl-college`, `eli-hl-pro`, `eli-hl-c0..c2` (Coach's Corner) and `eli-hl-last`. On claude.ai each part is its own db doc (`highlights/youth|college|pro`, `corner/slot1..3`, `corner/last`), written as `{v:1, d}` after a 0.7 s debounce, and listened to with onSnapshot. The claude.ai db limit is 256 KiB per document (25,000 docs, 100 MB total). After a full seeded career (12 to 40): youth 116 KB, college 100 KB, pro 125 KB; one Coach's Corner match is 22 to 50 KB. Every part stays well under the limit. Options > Save file export includes `highlights`, and import restores it.

**Categories and score (top 5 kept, higher is better, ties go to the stronger opponent).**
| Key | Name | Kind | Score |
|---|---|---|---|
| `rally` | Longest rally | moment | contacts (+0.01 per pressure level) |
| `dig` | Best dig | contact | dig value + 1 if her team won the point + 0.5 x pressure |
| `ace` | Aces | contact | 10 + 2 x pressure (+1 clean ace, no touch) |
| `stuff` | Stuff blocks | contact | 10 + 2 x pressure |
| `mpsave` | Match points saved | moment | facing match point: 10 (+3 if she then won the match) + 0.1 x play value |
| `comeback` | Comeback sets | moment | won a set after trailing by 4+ (3+ in a set to 15); clip = her last notable winning rally after the low point; score = deficit (+0.5 if it clinched the set) |
| `potm` | Play of the match | moment | one per match: best play value + 0.15 x contacts + 1.5 x pressure |
| `swing` | Hardest swing | contact | hidden until attack events carry a power number `pw` (see roadmap P5) |

Dig value = quality + hard-driven 2 + dive 1.5 + great 2 + pancake 2.5 + read early 0.5. Pressure = 1 when a set point is in play, +1 for match point.

**The notable rule (`hlPlays`).** Contact categories only count Lily's own contact. Moment categories count only when Lily's team wins the point **and** Lily made at least one notable play in that rally. A notable play is one of:
- a **kill**: her attack ends the rally (or the dig on it is lost), or she wins a joust at the net;
- an **ace**: her serve is an ace, or the receiver shanks it;
- a **stuff block**: her block with no cover;
- a **great dig**: a dig that isn't a shank, a touch or a free ball, and is great, a pancake, or a good dig (quality 1+) that was diving or on a hard-driven ball.
Her partner's play alone never counts.

**Replay.** `hlPlay(src, opts)` is the only new entry point. It builds the arena from the saved players and environment and runs the existing playback in `play.replay` mode (no logs, no XP, no save). The Stadium is wrapped in the clip's stage look (`hlBar`). Clips play at half speed, whole matches at 1x. `replayDone` and `endRally` hand off to `hlDone` and `hlLog` when `play.replay.hl` is set.

**Coach's Corner.** 3 slots plus `last` (the last match, cleared when the next match starts). Save from the result screen or the Career page. When all 3 are full, saving asks which slot to replace; removing takes two taps.
## Train polish (Dec 4)
- **Blocks read as hours:** `.hbc` is now a flex row. Each cell is `calc((100% - gaps) / --hbn)` wide, with `--hbg` (2 px, 3 px in Broadcast) between cells and an extra 4 px before each new hour (class `hp`, so about 6 px between hours). On a phone, rows over 16 cells break into two lines of whole hours (`per = 2 * ceil(n / 4)`, with an `s.hbr` line break). `hbSync` and `hbMax` count `i` cells, not children. Empty cells have no border and a faint fill (`--lk-off`).
- **Rules unchanged:** `trMax(B)` = max(8, round(B / 2)) still sets the cells: 16 in youth and high school (8 h), 20 in college (10 h), 26 as a pro (13 h). The fullest preset row is about 2.5 h (youth), 6 h (college) and 8 h (pro), and `trHe` gives 92% of a skill's weekly effect by 6 h and 96% by 8 h. A shorter display is proposed in `docs/suggestions.md`, not built.
- **Caption matches the scene:** `trSandTop(t)` picks the most hours among the on-sand keys (`SAND_K`: the six court skills, plyo, conditioning and sand speed). The caption ("Now drilling: <drill> · N h") and the animation (`stripStart`) both use it, so the scene and its words always match. If there's no sand work, the stretching (`rec`) scene plays. Weight room, film and recovery (`OFF_K`) go in an "Also:" note, biggest first (two at most on a phone). Rec's strip is unchanged.
- **Body losses:** `trGainHtml` wraps a negative body change (Lily only) in `.loss`: amber (`--lk-loss`: #8A4F00 on light looks, #FFB347 in Broadcast), with a real minus sign and a tooltip from `bodyWhy`. `bodyWhy` repeats `bodyWeek`'s maths. A trait falls when it sits above the level the week's work supports. Either the work is short (the tooltip gives the hours that hold today's value, by inverting `trHe`), or even full work can't hold it: age past 28 (`ageCapF`), a body still growing (`matF`), or, for the jump, too little strength for her weight (`relS`). Fatigue doesn't change body stats in the code, so it is never named.
- **Health cell:** the status bar shows "Health ● Healthy", or "Health <injury> · N wk". `cmInjName(c)` reads the injury's name back from the latest "Injury: …" inbox item from the last 10 weeks, otherwise it says "Injured". Nothing new is saved. The phone strip shows the same green dot.
- **Inbox:** Lily's inbox (`inboxHtml` with `m === 'cm'`) shows the newest five plus anything unread, then "See all (N)" / "Show fewer" (`ibAll`, not saved; focus stays on the button). Rec's inbox is unchanged.
- **Top bar:** `main[data-tab="cm"] > .tabs` (Menu, music, theme, Visuals) takes each look's button style while Lily's career is on screen: pills in Beach club, square outlines in Varsity, slanted plates in Broadcast. It has smaller padding on phones so all buttons fit.
- **Tests:** `tests/stage-looks.js` also measures the top bar's contrast and checks the polish in every look on both layouts: hour gaps, equal cell widths, no spill past the row, no hour split across lines, borderless empty cells, the caption with strength maxed, an amber loss with a cause, the health value, and the inbox (5, then 30 with focus kept).

## Key Rallies, match dice, Legend and Volleyball IQ

Moved to [`key-rallies-systems.md`](key-rallies-systems.md) on Dec 8 (match-stats harness, match dice, spatial rally, key rally decisions, key rally screen and replay, Legend, Volleyball IQ).

## Key Moments and Manual coaching (retired Dec 7)
Eli retired Key Moments, Manual (blocks) and Manual (custom) on Dec 7 (choices 1B, 2A, 3A, 4A; `docs/decisions.md`). The Simulator plays every match automatically, and **Take rally** (Key Rallies) is how you play your own touches. Removed: the coaching setup and panel, `coachedMatch`, `touchDecision`, the opportunity gates (`KEY_MIN`, `mayCoach`), the once-per-skill tracking in `matchDriver`, `driver.timeout`, the scouting reads (`blockRead`, `serveRead`, `serveAimRead`, `coachAdvice`, `digRead`), the Key Moments review on the result screen and `tests/block-coaching.js`. Automatic matches play exactly as before (the match-stats baseline is unchanged). Kept, because key rally events and replays use them: `matchDriver`'s pause-and-resume (`pending`, `next(choice)`, `afterDecision`), the `coached` marks on events, `keyContactResult`, `showKeyAction`, `showKeyContact`, `drawKeyBeat` and `KEY_LOOK`, `SERVE_AIMS`, `COACH_NAMES`. The Simulator setup was never saved, so nothing needed migrating.

## Block jump timing (playback only, Dec 3)
Before, the blocker's jump was cued from the end of the set (the hitter's contact), so the blocker peaked about 50 ms after contact and had usually landed before the ball got there. A stuff met the blocker on the sand.
- **Where:** `blockJump()` in `buildSegs()`, called from the attack branch. `blockCue()` now only does the fake slide (fake3/fake4).
- **Rule:** takeoff = (when the ball reaches the block) − rise time `lead(hgt)`, but never sooner than `BLOCK_READ` (60 ms) after the hitter's takeoff (`hitCue`, at −(lead(J) + 10) from contact). Heights are unchanged: 14 for stuffs and touches, 10 otherwise.
- **When the ball reaches the block:** the end of the attack flight when it finishes at the block (stuff, block touch, tool, antenna, hitter into the net). Otherwise the moment it crosses the net, from `netT()`, which flies the ball the way `step()` does, including beach wind (`windX()`, now shared with `step()`).
- **Which segment:** if takeoff falls before contact, the cue sits on the segment that ends on contact (set, option pass, overpass dig or overset) and uses an estimate of where the ball is going (seeded zones, no playback randomness). If it falls after contact, the cue sits on the attack segment and uses the real flight, read on its first frame. If the contact segment was played in an earlier coaching build (a dig decision), the blocker jumps on the attack segment, at the start at the latest.
- Placed kills cache the landing spot when the approach cue first needs it. The jump cue, ball flight, and defender's chase use that spot. The candidate spots are seeded by rally and contact, independent of court-effect random draws. This fixes the case where a shorter poke crossed the net after the blocker had already reached the top of the jump.
- **Cues** can now give `at` as a function. `step()` evaluates it each frame until the cue fires.
- **Unchanged:** match results, rally events, scores and stats (simulation code untouched). Pull calls and blockers who drop off to dig still don't jump.
- **Measured** with `tests/block-timing.js` (seeded doubles, frame by frame at 1×). The test replays the poke from seed 1, rally index 92 with three court-effect seeds and checks the ball target and block height. Run with `--report --file <old copy>` to measure another version.

## Older UI work (v107 overhaul, Dec 2 fixes)

Shipped; details moved to [`docs/archive/handoff-ui-v107.md`](archive/handoff-ui-v107.md). The code is the source of truth for layout (`LAY()`), Continue, tooltips and Esc.

## Player world, ranking and tour (Dec 6)
The player world (`src/17-world.js`, `src/30b-lily-world.js`), the world ranking, the real pro tour and Lily's calendar: see [`world.md`](world.md).

## Career clock (Dec 9)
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
- **Waiting** (`clkHeld`): a match, anything `cmNeedsYou` names, an event result, a specialization pick, a message, a drill, an open panel, the main menu or another mode. The clock stays on and carries on by itself when it clears. A press that is half way down also delays the week, because a redraw would swallow the click.
- **Stops** (`CLK_STOPS`, the player's list): injury or recovery, ability ready, low energy (all on), big news (off). These pause the clock. Continue ignores the list and stops for all but big news, as before.
- **Only the day is in the save** (step 3). Speed and stops live in localStorage `eli-cm-clock`. A career opens paused. A hidden page pauses the clock.
- **Saving:** `save(true)` after each clock week writes the device copy at once and the account copy at most every 4 seconds; pausing calls `save()`.
- Keys on the computer layout: Space runs or pauses, 1 to 3 set the speed. Test: `tests/career-clock.js`.

**Step 2, fixed dice** (`cmDice` in `src/30-lily-career.js`):
- A week (`cmWeek`), a press on Lily's career screens (`cmClick`) and a match result (`cmAfterMatch`) each run inside `cmDice(c, run)`. Inside it `rnd` is a stream seeded from the world's seed (`c.world.seed`), the week and `c.dk.n`, the number of dice-drawing steps the week has already had. The stream is made at the step's first draw, which is also when it takes its number, so a step that draws nothing changes nothing, and a week is the same week whether Continue or the clock asked for it.
- **New save field:** `c.dk = { w: week number, n: steps drawn this week }`. A save without it counts from 0. Test save: `v114-lily-fixed-dice.json`.
- A watched match's seed is one draw from these dice, so `cmPlay` saves right after launching it (the count must survive a reload mid-match). Matches keep their own dice (`matchCtx`).
- Rival ids no longer use the clock (`'r' + week number + ...`).
- Not covered: starting a career (it draws the world's seed from the page's dice) and the drill mini-game's timing.
- Since step 3 the key is the day (`cmAbsD`: week × 7 + day) and the field is `c.dk = { d, n }`; an older `{ w, n }` counts from 0. Test: `tests/career-dice.js`.

**Step 3, days exist** (`cmStepDay` in `src/34`, `cmDay`, `cmEvWaits` in `src/30`):
- **New save field:** `c.day`, 0 (Monday) to 6 (Sunday). Missing means Monday. Test save: `v115-lily-midweek.json`.
- Continue and the clock both move one day at a time with `cmStepDay`. Monday to Saturday only the day moves. When Sunday ends the week is played (`cmStepWeek`, then `cmWeek`), which also sets the day back to Monday. No rule runs on a single day yet, so the numbers are the weekly ones; daily rules are step 5.
- **Events are on Saturday** (`CM_EVDAY`). An event she can enter stops Continue and the clock on Saturday, not Monday. Enter and Skip work all week; entering early skips to Saturday. "Train 1 week" and "Until next event" still finish whole weeks, and stay blocked in a week with an event waiting (`cmWeekHeld`).
- **Home's week strip** (`cmDayPlan`, `cmDaysHtml` in `src/32`): seven days, a marker on today, and what Lily does each day. It is for show: this week's hours laid out over the days (sessions of about 1.5 hours, recovery on Sunday, the event on Saturday). The clock moves the marker in place (`cmDaysDraw`).
- The clock's step 1 notes above still hold, except that the day is now saved, so a career opens on the day it was left, paused.

**Step 4, the week plan** (Train > Week; `CM_DK`, `CM_WKP`, `cmWk7`, `cmDayPlan`, `cmWeekPlanHtml` in `src/32`):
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
- When a training day ends, each skill trained that day gets its part of the week's XP: `trCalc` for the week's hours at full energy (the weekly diminishing returns stay), times that day's hours of the skill over its week's hours. Then the day's multiplier: `clamp(energy that morning / 70, 0.45, 1.1)`, the month's practice grade once it has been played, the coach perk and the critic trait. On a day with her partner the together-skills get `PT_SH.on`, alone `PT_SH.solo`.
- Her body takes a seventh of a week's step every day, toward the target the week's hours set (`bodyWeek` with `fr = 1/7`; weight keeps 0.01 kg so small daily drifts add up). Days lost to an injury rest the body.
- **The month's practice** is played on the month's first training day (`cmPracAuto`), so its grade counts from that day on. Watching it first (Train > Practice) still works and still finishes the week.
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

## Where data lives
- Career save: localStorage `eli-career` and (on claude.ai only) db doc `career/main`. Without `window.claude` the game saves to localStorage only ("Saved on this device only"), which is what the desktop builds use.
- **`savedAt`** (Dec 6, audit R2): every `save()` stamps `C.savedAt` (ms). When `career/main` first arrives, the copy with the newer `savedAt` wins; the device copy is judged by the value it had at page load (`bootAt`), so repair saves during start-up don't make it look newer. A newer device copy is written up to the account. With no `savedAt` on either side the account wins, as before. Highlights docs still take the account copy.
- **Save warning** (`saveWarn`, `lsPut`): if this device refuses a write (`eli-career` or an `eli-hl-*` part), a small "Not saved on this device" bar shows at the top, with a tooltip pointing to Options > Save file, until a later write to that key works. Test: `tests/save-safety.js`.
- A watched career match in progress: localStorage `eli-career-match`, apart from the career save (see `docs/key-rallies-systems.md`, "Saved watched match").
- Simulator's Eli stats: db doc `stats/eli` (claude.ai only).
- Highlights and Coach's Corner: localStorage `eli-hl-*` and db docs `highlights/*`, `corner/*` (see Highlights above).
- Real-life sync: db doc `reallife/latest` (claude.ai only). It holds dates for logs, weigh-ins, and per-game 1-5 ratings. No notes and no chip answers. The page listens with onSnapshot.
- **Save repairs** (`migrate()`, Dec 6, audit R4): every fix an older save needs (Lily's body numbers and training hours, `yr0`, abilities, the old-partner fix and offers, the partner's move onto her world player (`ptHomeFix`), rivals and goals, the stage look; Bare's abilities and body) runs once, after a save is loaded, synced from the account, imported, or a career starts, and is saved at once if anything changed (`migrateAndSave`). `renderCM` and `renderEC` never repair or save (they still run the gameplay checks `specMaybe` and `ecAchSync`). The save carries a version, `C.sv` (`SAVE_V` = 2; missing = 1). A future repair that depends on the version reads `C.sv` before `migrate()` sets it. Test: `tests/save-migrate.js`.

## v106: physicality update
- **Body model**: height, standing reach (1.33 × height), vertical, strength, speed, conditioning, weight and build. Everything is judged against `refBody(g, tv, age)`, a typical player at that level. The gap turns into match modifiers for hit, block, dig, pass, set, serve, power and fatigue rate. Fatigue builds with rallies played. Nets: men 243 cm, women 224 cm, youth 213/224.
- **Training in hours**: weekly budgets are youth 8, high school 12, college 20, pro 25. Rec hours depend on the life plan (beach 9, balanced 6, family 2.5, work 2, rest 0; +25% in summer). Sliders cover the 7 skills plus strength, plyo, conditioning, sand speed and recovery. Returns diminish (2.4 h constant), weekly skill XP is capped (XMAX 71), energy cost scales with load, and injury risk scales with hours over budget. Body traits drift toward what the week's work supports. Presets (`trPreset`: Balanced, Skill, Athletic, Taper, Rest) never plan more than the budget: `trFit` scales a preset down if it's over, rounds to half hours, then trims the biggest rows (Dec 6). Players can still add hours past the budget by hand.
- **Lily**: a "choose her past" start with no archetype stat boost. She has a growth curve, knee and shoulder injuries, and 11 specializations in tiers I to III, offered as a decision with "Decide later". Specs can run on Auto or Manual; Manual means 2.5× strength for 8 rallies once a set, with a Fire button in watched matches. Scouting shows opponents' bodies and specs.
- **Rec is hidden** (Dec 6): `bareShow()` shows the Rec Career menu entry, the Rec tab and the Bare chip only when the save already has a Bare career (`C.ec`). `setTab('ec')` falls back to Lily's career otherwise. Existing Bare careers play on unchanged.
- **Rec**: logged real weeks play out as Eli actually lived them. Hours over budget cost family and work. Game ratings give temporary form nudges. League night is Wednesday.
- **Other**: an ask-once sheet confirms Eli's and Lily's body numbers. Opponents have gender, bodies and team colors. Idle Tour is hidden.

## Abilities: try early, steady slowly (Dec 9)
Code: `src/10` (`ABIL`, `abTry`, `abFrac`, `abCap`, `abRate`, `abGate`, `autoAb`, `abLearn`, `abWeek`, `abDayDraw`, `abDayApply`), the serve pick `serveSafe` in `src/15`, `cmServes` in `src/30`. Decision: `docs/decisions.md`, 2026-12-09.
- **Levels.** Each ability has its steady level `lv`. Techniques also have a try level `tl` (float 12, sky 24, zone 30, jump float 38, topspin 50, hand 18, jump set 42, line 18, pokey 30, high line 34, cut 44, block 3 32, block 4 38). Jump float and jump set need age 14, topspin age 14 and a sand jump of 30 cm (`ag`, `sj`). Abilities without `tl` work as before.
- **Below `lv`:** with `f` = (skill − tl) / (lv − tl), reliability can't pass `0.4 + 0.6 f` and each rep counts `0.25 + 0.75 f`. Values already above the ceiling are kept, not lowered (old saves, 8A). No new save fields.
- **Reps:** match uses as before (max 8 a match, practice matches half). Lily's training week also adds `min(3, hours on the skill) × 0.5` use-equivalents (`abWeek`'s `hrs`). Bare passes no hours.
- **Made-up players** (`autoAb`): steady 0.6–1 as before; tried early `0.3 + 0.3 f`. They lead with their newest steady serve and shot (`abPrep`, `cmServes`) and try a shaky one on the 15% random serve pick.
- **Day form (3C):** at match start, one draw per player per technique below `lv` and under 100% (`S.day`, saved in the match state so a resume plays the same day): reliability ± up to 35% of what's missing.
- **Shaky serve:** besides the old error and ace terms, the pass gets `+5 × (1 − m)`. **Serve pick (6C):** a serve under 75% is swapped for the hardest serve at 75%+ when the point is tight and late (`PRESS.on`) or the server's team trails by 3+.

## Specialization tiers
Picking the same spec again (up to III): ability strength ×1 / ×1.5 / ×1.9, XP in its skills +20% / +28% / +36%, skill ceiling +4 / +8 / +12. Picks need the spec's value at 41 / 51 / 63 (one pick at 16, one in college, one as a pro). Win-rate effects of tiers II and III have not been measured yet.

## Balance (seeded, 6 Lily careers from 12 to 30)
| Plan | Win % | OVR at 22 / 30 | Injuries per year |
|---|---|---|---|
| v105 baseline | 41 | 62 / 70.7 | 0.37 |
| Half the hours | 30 | 58 / 68.8 | 0.22 |
| Balanced | 47 | 63.7 / 73.3 | 0.31 |
| Weakest-skill focus | 52 | 66.5 / 74.9 | |
| Body-heavy | 40 | 60.4 / 71.4 | best vertical and strength |
| Smart plan (taper, energy-aware, body block at 15-16) | 49 | 64.6 / 73.9 | |
| 1.5× hours | 15 | 51.4 / 61.2 | 1.8 |
| 2× hours | 12 | | 4.9 |

**Rec (Eli at 30, 3 seasons):** balanced is about +3.9 OVR and 42% wins. 1.6× hours gives 2.1 injuries a year and energy around 6.

**Spec tier I, change in win %:** Read & Erase +4.5, Third-Set Legs +4.1, Perfect Feed +3.8, Trouble Ball +3.0, Steal +3.0, Target Lock +2.6, No-Look +2.1, Lost Cause +1.8, Wind Whisperer +1.5 (with wind; its ability does nothing while `WXOFF.wind` is on), Lockdown +1.2, Double Up +0.8.

## Eli's item art (Dec 5)
- **Human-made**, in `art/items/` (Aseprite sources plus PNGs). `PIXC` holds the colored 16x16 icons: `trophy`, `trophy2` (major titles: Nationals, NCAA, Finals, Olympics champions; shelf `fin`) and `medal`. `icon()` draws a `PIXC` entry in its own colors, and the 8x8 `PIX` set otherwise.
- **Ball:** the Ball setting's new first (default) option, `hand-drawn`, draws `ELI_BALL_PX` (4x4), turned a quarter per spin step. Saves that picked another ball keep it, and no save field changed.
## Court camera (Dec 5)
- `CZ` (0.75) in `game/index.html` shrinks ground positions in `proj` toward the court's center (`CZY`). Heights (`z`, jumps, `NETH`) and sprite sizes are not scaled, so a player (24 tall) is about 1.85 m and the net (30) about 2.3 m against the 16 m court. Every court drawing goes through `proj`, so changing `CZ` is the one knob. Gameplay is untouched.

## Mannequin placeholder characters (Dec 4)
- **Placeholder art** until the human-made final art. Source and build: `art/mannequin/` (README there). `python3 art/mannequin/build-game-sheet.py` builds twelve layers (body; tops: tank, pro, crop, sun shirt; bottoms: shorts, pro, leggings, bike shorts; hair: ponytail, short, long), side by side in one picture, and embeds it as base64 in `MQS.src` (`MQ_LAYER` is the order). The pro top, pro bottom, short hair and long hair are trimmed from the approved tank, shorts and ponytail (Dec 9); the crop top is the tank cut at the midriff, and leggings and bike shorts carry the shorts' colors down the legs the builder finds on the body (`legs_of`). The builder checks that every combination stacks to the same picture it draws in one piece.
- **Each player wears her own look (Dec 9).** `mqLook(look, J)` turns a saved look and the team color into what the mannequin wears: hair (`MQ_HAIRSTYLE`: the 22 classic hairs as ponytail, short or long), top (`sports bra` is the pro top, `crop top` the crop top, `long sleeve` the sun shirt, anything else the tank), bottom (`slen` `brief` or `short` is the pro bottom, `compression` bike shorts, `leggings` leggings, anything else shorts), and 15 colors from the palette ramps `MQ_SKIN` (`sk`), `MQ_HAIR` (`hc`) and `MQ_CLOTH` (`topc`, or the team color: `team`, else the side's color; `shorts`). `mqSheet(spec)` stacks the layers, recolors the key colors (`MQK`: skin 3, hair 4 + scrunchie, top 4, shorts 3) and caches the sheet per look. No new saved fields: `slen` gained the value `brief` (mannequin only; the classic sprite draws it as regular shorts). `MQC`, the four fixed color sets, is only the fallback for a slot drawn before its player has been.
- **Under 18, no pro kit.** `mqYouth()`: a match on screen goes by its plan's age, a highlight by the age it was played at, every other screen by Lily's age. The Wardrobe locks the two pro pieces and `mqLook` draws tank and shorts in their place. The crop top, leggings and bike shorts are for every age.
- **Wardrobe.** With Characters on mannequin, Lily's Wardrobe (and her partner's, by the buttons in its header) is `WD_MQ`: Hair, Skin, Top, Bottom, previewed on the mannequin. It writes the same look fields (`hair`, `hc`, `sk`, `top`, `topc`, `team`, `slen`, `shorts`). With Characters on classic, and for Bare and Prez, the classic Wardrobe is unchanged. Check: `tests/wardrobe.js`.
- **Who is who:** court slot = side x 2 + (index in side mod 2): 0 Lily (or whoever is first on our side), 1 partner, 2 and 3 the opponents (`mqSlot`, `mqSlotOfP`). Bigger formats repeat the pairs.
- **Bare stays classic** (Eli, 2026-12-04): any match with Bare on court (`mqEli()`: rec matches, and Simulator matches where Bare plays; Lily is also marked `isEli` in her own matches, so `mqEli` skips her by name) draws everyone classic, and so do Eli's own screens (home scene, training strip, talk scenes).
- **Where:** `player(slot, ...)` wraps `sprite()`. It's used for match players (and the indoor floor reflection), scoreboard portraits, the career home training scene, the training strips, and the talk scenes' Lily/Eli and partner. Also Lily's own portraits (top bar, player card, menu, stat strip; `sprC(..., f, 0)`), her current partner's card (slot 1) and the rival pair (2, 3). Portraits drawn before the sheet loads are redrawn when it has (`MQS.wait`). The referee, fans, Prez, coaches, family, Eli's own screens, partner-draft and opponent scouting cards (several people would look identical), roster previews and the look editor stay classic (the mannequin can't wear the look options).
- **Poses:** `MQP` maps game poses to sheet cells; unknown poses use idle. `brush` and `hold` (retired frames) borrow hands-on-knees and hands-on-hips.
- **Size:** `MQ_H` = 24 world pixels for the 32-pixel idle frame, about the classic sprites' height. The coaching highlight outline is one sheet pixel wide.
- **Human-made frames:** `set` and `set-finish` are Eli's own drawings (2026-12-04, `art/mannequin/eli/`; json `"made": "human ..."`). Their heads sit where the hair offsets already were (set `[1,2]`, set-finish `[0,0]`). `SET_ARM_OVER_HAIR` in the builder lists the forearm pixels that go in front of the hair; it replaced `SET_ARM_OVER_FRINGE`, which held coordinates for the old frames.
- **Setting:** Visuals > Characters (`C.scene.chars`): `mannequin` (default) or `classic`. Old saves with no value or a retired value (`16-bit`, `atlas (test)`) get the default. Fixtures: `scene-classic-characters.json`, `scene-retired-16bit-setting.json`.

## Tuning knobs
- `SPEC_T [41,51,63]`; conditioning thresholds [74,82,89]; vertical [34,44,51]; Sand Hound = skill threshold + 3.
- Lily `cap.vj` 52. Bare's vertical cap = vj/0.85 + 4, so his current routine holds about 27".
- `WXOFF` `{wind, drizzle}`, both `true` (Eli, Dec 5): weather is switched off. `newEnv` still draws the same dice in the same order, then sets wind strength to 0 and turns drizzle into overcast, so heat and sun come up as often as before. Every wind and drizzle rule is still in the code; setting both to `false` brings the weather back exactly (the stats harness is exact against the old baseline). While wind is off, Wind Whisperer's ability does nothing, and `specOpen` hides it from new picks: Lily's pick screen and new opponents' and partners' specializations (Eli, Dec 6). Players who already have it keep it; its tooltip says the ability is off, and its serve and pass XP and caps still count. The harness's forced `wind` and `drizzle` cells still measure the switched-off rules.

## Known open points
- Body-heavy training underperforms balanced, which is realistic but could be debated.
- A partial real week fills the rest with the chosen plan.
- Simulator on a phone is still one stacked page (no sub-tabs yet). Player cards in the Simulator keep some of the older, heavier borders.
- Calendar, Team and Career screens got the clean look and some notes moved into tooltips, but no new table layouts.
- Fonts load from Google Fonts; offline desktop builds fall back to system fonts until the fonts are bundled.
