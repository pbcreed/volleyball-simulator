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
- **Lily's bar on a computer** (Dec 16, Frostpunk style; `cmHudWho`, `cmHudStats`, `cmSeasonStrip` in src/34): name, OVR and age; energy, health and money, each an icon, a number (the name in its tooltip) and a small bar. Energy fills to its level out of 100 and health to how far she is from injured (a fit Lily is full; each week out takes a fifth off). Money still shows its change since the week began, read from `c.wk0 = { w (absolute week), e energy, m money balance, inj }`, which `cmWk0` writes at each new week (a save without it, or last week's, shows no change); a strip of the season's 52 weeks that opens Calendar. Rank and record are on Home and Career. The phone keeps its stat strip. Test: `tests/top-bar.js`.
- **Tests:** `tests/stage-looks.js` also measures the top bar's contrast and checks the polish in every look on both layouts: hour gaps, equal cell widths, no spill past the row, no hour split across lines, borderless empty cells, the caption with strength maxed, an amber loss with a cause, the health value, and the inbox (5, then 30 with focus kept).

## Key Rallies, match dice, Legend and Volleyball IQ

Moved to [`key-rallies-systems.md`](key-rallies-systems.md) on Dec 8 (match-stats harness, match dice, spatial rally, key rally decisions, key rally screen and replay, Legend, Volleyball IQ).

## Key Moments and Manual coaching (retired Dec 7)
Eli retired Key Moments, Manual (blocks) and Manual (custom) on Dec 7 (choices 1B, 2A, 3A, 4A; `docs/decisions.md`). The Simulator plays every match automatically, and **Rallies: Manual** (Key Rallies) is how you play your own touches. Removed: the coaching setup and panel, `coachedMatch`, `touchDecision`, the opportunity gates (`KEY_MIN`, `mayCoach`), the once-per-skill tracking in `matchDriver`, `driver.timeout`, the scouting reads (`blockRead`, `serveRead`, `serveAimRead`, `coachAdvice`, `digRead`), the Key Moments review on the result screen and `tests/block-coaching.js`. Automatic matches play exactly as before (the match-stats baseline is unchanged). Kept, because key rally events and replays use them: `matchDriver`'s pause-and-resume (`pending`, `next(choice)`, `afterDecision`), the `coached` marks on events, `keyContactResult`, `showKeyAction`, `showKeyContact`, `drawKeyBeat` and `KEY_LOOK`, `SERVE_AIMS`, `COACH_NAMES`. The Simulator setup was never saved, so nothing needed migrating.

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
The running career clock, days, the week plan, daily rules and the live score box: see [`career-clock.md`](career-clock.md).

## Where data lives
- Career save: localStorage `eli-career` and (on claude.ai only) db doc `career/main`. Without `window.claude` the game saves to localStorage only ("Saved on this device only"), which is what the desktop builds use.
- **`savedAt`** (Dec 6, audit R2): every `save()` stamps `C.savedAt` (ms). When `career/main` first arrives, the copy with the newer `savedAt` wins; the device copy is judged by the value it had at page load (`bootAt`), so repair saves during start-up don't make it look newer. A newer device copy is written up to the account. With no `savedAt` on either side the account wins, as before. Highlights docs still take the account copy.
- **Save warning** (`saveWarn`, `lsPut`): if this device refuses a write (`eli-career` or an `eli-hl-*` part), a small "Not saved on this device" bar shows at the top, with a tooltip pointing to Options > Save file, until a later write to that key works. Test: `tests/save-safety.js`.
- A watched career match in progress: localStorage `eli-career-match`, apart from the career save (see `docs/key-rallies-systems.md`, "Saved watched match").
- Simulator's Eli stats: db doc `stats/eli` (claude.ai only).
- Highlights and Coach's Corner: localStorage `eli-hl-*` and db docs `highlights/*`, `corner/*` (see Highlights above).
- Real-life sync: db doc `reallife/latest` (claude.ai only). It holds dates for logs, weigh-ins, and per-game 1-5 ratings. No notes and no chip answers. The page listens with onSnapshot.
- **Save repairs** (`migrate()`, Dec 6, audit R4): every fix an older save needs (Lily's body numbers and training hours, `yr0`, abilities, the old-partner fix and offers, the partner's move onto her world player (`ptHomeFix`), her rivals' names and looks onto theirs (`rvHomeFix`), her rival pairs' move to rivalries with a person and the naming of her lifelong rival (`rvPeopleFix`), the named steps her partnership already stands on (`ptStepFix`, with one inbox line about choosing Lily's personality; a save without `c.pty` or `c.fr` needs no repair: both read as "none yet"), rivals and goals, the stage look) runs once, after a save is loaded, synced from the account, imported, or a career starts, and is saved at once if anything changed (`migrateAndSave`). `renderCM` and `renderEC` never repair or save (they still run the gameplay checks `specMaybe` and `ecAchSync`). The save carries a version, `C.sv` (`SAVE_V` = 2; missing = 1). A future repair that depends on the version reads `C.sv` before `migrate()` sets it. Test: `tests/save-migrate.js`.

## v106: physicality update
- **Body model**: height, standing reach (1.33 × height), vertical, strength, speed, conditioning, weight and build. Everything is judged against `refBody(g, tv, age)`, a typical player at that level. The gap turns into match modifiers for hit, block, dig, pass, set, serve, power and fatigue rate. Fatigue builds with rallies played. Nets: men 243 cm, women 224 cm, youth 213/224.
- **Training in hours**: weekly budgets are youth 8, high school 12, college 20, pro 25. Rec hours depend on the life plan (beach 9, balanced 6, family 2.5, work 2, rest 0; +25% in summer). Sliders cover the 7 skills plus strength, plyo, conditioning, sand speed and recovery. Returns diminish (2.4 h constant), weekly skill XP is capped (XMAX 71), energy cost scales with load, and injury risk scales with hours over budget. Body traits drift toward what the week's work supports. Lily's Train > Hours has one preset button, Rest; the rest are **saved workouts** (Dec 15): `c.wo` holds up to 6 named copies of the hour rows (`{id:'w1', n, t}`, `cmWoSave`/`cmWoLoad`/`cmWoDel` in `src/30`), and `c.woEv` says what the week before an event runs (`''` usual hours, `'taper'` the built-in light week, or a workout id; `cmWkT`). Older saves: `trTaper` true becomes `'taper'`. `trPreset` (Balanced, Skill, Athletic, Taper, Rest) still makes new careers' first week, Coach Mode's weeks and the bot's plans, and never plans more than the budget: `trFit` scales a preset down if it's over, rounds to half hours, then trims the biggest rows (Dec 6). Players can still add hours past the budget by hand.
- **Lily**: a "choose her past" start with no archetype stat boost. She has a growth curve, knee and shoulder injuries, and 11 specializations in tiers I to III, offered as a decision with "Decide later". Specs can run on Auto or Manual. Both are always on at full strength (Dec 16, 5A). On Manual, five abilities can also be pressed in a key rally's menu when the ball fits (`KR_PRESS` in `src/13`: Target Lock on her serve, No-Look on her attack, Trouble Ball on her attack off an off or tight set, Perfect Feed on her set, Read & Erase on her block after the hitter repeated a shot): ×3 for that one ball (`SPM.ball`, cleared at her next decision and each rally), 3 presses a match (`KR_POOL.pr`, kept in the match save). Target Lock is 3 a stack, up to 4 stacks, 36 in all with a press (`KR_LOCK`, `src/16a`; making it stronger waits for the weekly re-tune), and her serve menu shows the stacks. The old 8-rally Fire is gone; an older match save's fire act changes nothing. Scouting shows opponents' bodies and specs.
  - **Specializations on the court** (Eli, Dec 15): the engine writes which ability made a play on the rally, `r.spx` (`[{ k, s, i }]`, from `spUse`, no dice): Lost Cause saves, a Read & Erase stuff, a No-Look, Trouble Ball or Perfect Feed kill, a Target Lock or Wind Whisperer ace or shank, Lockdown's switched serve, Steal. In a watched match, a point won by one gets Legend's card in red with the ability's name, a flash and rays, Hype or not (`specCard`; an always-on one at most every 4 rallies), firing one (the button or Auto) gets its own card, and the scoreboard and score bug list every ability as a chip (passive ones always on, a fired one with its rallies left, a flash when it just made a play). Looks only.
- **Rec is retired** (Dec 9, Eli; hidden since Dec 6): Bare's rec career code is removed. A save that has one keeps `C.ec` exactly as saved (`save-reload` and `save-migrate` check it), with no menu entry or tab. Real-week logs still set Bare's weight; the real-week training plan went with the rec career.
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

## Challenge settings (Dec 11, career extras stage 1)
- Picked on the career start screen (`PAST.inj/opp/gro`, panel in `cmStartHtml`), fixed for the career. Table `CM_DIFF` in src/30; `cmDiff(c, k)` gives the value, Real when missing.
- **Injuries** Off / Fewer / Real: the day's and the week's injury roll × 0, 0.5, 1 (the dice are still drawn, so the rest of the career's dice stay in order). **Opponents** Easier / Real / Harder: her own match opponents' level −3, 0, +3 OVR (`cmNextOppDraw`); the world's other results and the ranking don't change. **Skill growth** Slower / Real / Faster: Lily's skill XP × 0.75, 1, 1.33 in `cmGain` (her partner's isn't touched).
- Save: `c.diff` = `{inj, opp, gro}` with only the non-Real ones, and only when there is one, so Real careers and old saves are unchanged (fixture `v120-lily-challenge.json`). Check: `tests/challenge.js`.
- Seeded to 14 (seed 9): Real 12-21, 2 injuries; Off 0 injuries; Easier 22-16, Harder 8-18; OVR Real 27, Faster 28.9, Slower 23.3.

## Coed 4s and skills contests (Dec 11, career extras stage 2)
- Part `src/30d-career-extras.js` (`xc*`, table `XC`, contests `XC_CT`). Optional, Lily only: a card under the training week on Home (`xcHtml`, from `cmWeekPanel`). Never on a week with a calendar event (`xcCalW`), never holds the week or stops the clock, draws no dice until Play (`data-act="xplay"`, inside the press's career dice).
- **Coed 4s** every 4th free week: Lily + one girl + two boys (local players near her OVR; youth her age), three games of one set to 21 on `xcNet` (200/212/224 cm by age group, 243 from 17), sand gym in winter weeks. Each game: skill XP from her stats × `XC.coedXp` 2.2 (4s share the ball) + the bonus, Mental bonus × 2, energy +4. No ranking points, not in `c.rec`, world untouched. Watch = a replay of a played game from memory (`xcLast`, not saved; `current.view` turns off timeouts and abilities).
- **Contests** serve w15, hit w25, block w37, def w43, each moved to the next free week. 8 entrants at the season's field level (`xcFieldLv`), 10 tries each, `xcTry` from her rating; sudden death for the lead. XP 8 in the skill (+4 top 3, +3 Mental for a win), a win pays $25 club budget / $100 NIL / $1,500 prize money, energy −3.
- Save (optional): `c.xw` week of the last extra (`cmAbsW`), `c.xr` its result card, `c.xc` record `{coed: [w, l], serve: [wins, entries], ...}`. Fixture `v121-lily-extras.json`. Check: `tests/career-extras.js`.

## Richer school offers (Dec 11, career extras stage 3)
- `cmOffers` (src/30) passes each college offer through `cmOfferX`: no dice, everything from a hash of the world seed and the school, so the rest of the career's draws don't move.
- **Scholarship share** `o.sch` (0.1 to 1, in 5% steps): Elite 0.3, Strong 0.5, Solid 0.7, +0.3 for the top 8% of her age group or +0.15 for the top 20%, ±0.1 by school. Each college year starts with `sch × CM_SCHOLAR` ($1,000) added to her NIL budget.
- **Coach** `o.cs`, one of `CM_COACH` (def, serve, off, film), each with two skills that get ×`CM_COACHX` (1.1) XP for Lily in `cmGain` while she is at that school (`cmCoachX`). Her partner's growth isn't touched.
- **Teammate** `o.tm` = `{wid, n, a, o}`: the world player at that school now, 19 or younger, closest to her OVR (`cmOfferMate`). Freshman year: `cmOfferMateAsk` puts her first on the ask list with a sure yes (if she is still there). `cmAskOff` builds one ask-list offer from a world player (also used by `cmAskList`).
- **Visit**: the letters screen (`cmOffersHtml`, src/32) opens `cmVisitHtml`: the coach's pitch and up to three questions. Screen state only (`cmVisit`), never saved, no dice.
- Old offers and schools have none of these fields and play as before (fixture `v122-lily-offer-extras.json`). Check: `tests/school-offers.js`.
- Seeded to 22 (seeds 1 to 6, first choice everywhere): OVR at 22 57.2 before, 57.7 after; college record 41-221 (16%) before, 71-251 (22%) after, mostly from the teammate pick; NIL left at 22 $1,680 before, $3,690 after.

## Reputation and the feed (Dec 11, career extras stage 4)
- Part `src/30e-reputation-feed.js`, table `REP`. `c.rep` 0 to 100, no dice: a new career starts at 5; an older save gets `cmRepGuess` once in `migrate()` (10 + 40 × (1 − ranking fraction) + 4 a title in the last two seasons).
- **Up:** each finish (`cmRepFin`, from `cmFinishEvent`): `REP.fin` (champ 10, final 6, semi 4, qf 2, else 0.5) × `REP.tier` (local 1 … nationals 3, elite 3, worlds 4, olympics 5), shrinking as it nears 100 (× (1 − rep/120)); a win over a team 3+ OVR above her +1.2 (`cmRepWin`).
- **Down:** weekly ×0.985 (`cmRepWeek`, from `cmWeekRun`), never below `REP.floor[stage]` × (1 − ranking fraction) (youth 25, college 40, pro 70); ×0.7 when she starts college or turns pro (`cmRepStage`).
- **a. Money** every week: pro `(rep − 25)² × 0.45` (rep 60 is about $25K a year, rep 90 about $90K) to `c.money`, college `(rep − 25) × 3` to `c.nil`; a news line from "Sponsor" when she passes 40, 60, 80 (`c.repLv`).
- **b. Wildcard** (`cmWcOk`, `cmWcCan`, from `cmEventNow`): from 50, one a season (`c.wc = {y, n}`), into an event she missed by ranking (youth), wins (college) or a full tour entry list (`lily.wc` in `wdTourEntry`: the last qualifier place, as the Futures federation place, so every other team keeps its place). Money and rest limits still apply. Today's world rarely fills a Challenge or Elite16 list, so the tour wildcard is rare.
- **c. Partner odds** (`cmRepAsk`, in `cmAskOff`): + (rep − 40) / 250, with a line in the odds' tooltip.
- **Feed** (`cmFeed`, `cmFeedRival`): a fans' post after every event (by finish), her partner's after a title, the rival's after a rivalry match; picked by a hash of the event, the next in the list when it would repeat the last post. Senders in `cmWho` (Fans, Sponsor, the partner, "<name> (rival)").
- Shown on the Career screen's player card with a tooltip (`cmRepTip`). Fixture `v123-lily-reputation.json`. Check: `tests/reputation.js`.
- **Seeded comparison** (six careers to 30, before and after this stage): money at 30 $85K → $163K (sponsors; a first try at × 1.2 gave $362K and was cut to × 0.45); pro record 836-1237 (40 %) → 752-1193 (39 %, different careers once money and wildcards differ); partner OVR 75 → 74; her OVR 71 → 71; reputation at 30 about 55.

## Dialogue on Home's cards (Dec 17)
- Eli's item 7 picks (3A to 3D, 4A, 4C): part `src/30h-dialogue.js`, check `tests/dialogue.js`. No save field, no dice, no rule reads it.
- **Where:** one line on cards Home already shows: the match-day card (`dlPre`: after a win or a loss in the event, a big round, a college dual, or her partner in her type's voice), the result card (`dlAfter`: the partner by type, then a coach, a parent or her old club coach by finish), the event card before she enters (`dlEvent`), and the training or recovery week card (`dlWeek`, taking turns each week between training, home and school, and what she overhears between her partner, the friend on tour and a rival pair). Not the inbox, never a question or a stop (4A).
- **Who:** the partner by personality type, the coach (not on tour without a coach), Mom and Dad (on the phone after youth), a teacher and a school friend (youth only), a college recruiter (15 to 17, not committed), a roommate, professor and teammate (college), her old club coach.
- **Which line:** `dlPick` walks a list with a fixed stride from the world seed and the place, so a card never shows the same line twice in a row and every line comes round. The counter is the week, matches played or events finished, so the line holds still while Home is redrawn. `dlFacts(c)` is the only part that reads the career.
- **Text:** all AI-written until Eli rewrites it (4C, [`human-text.md`](human-text.md)).

## Playable drills (removed Dec 15)
- Eli removed drills on Dec 15 (playtest: "Drills are pointless"). `src/30f-drills.js` and `tests/drills.js` are gone. Old saves keep `c.dr` untouched and unread; a drill played in the week a save was made no longer raises that week's gains.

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
